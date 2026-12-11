'use client'
import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { apiRequest } from '@/lib/api';
import { classDisplayName } from '@/lib/classes';
import { Plus, X, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import ProgressReport, { type ProgressReportResult, type ProgressReportStudent } from '@/components/results/ProgressReport';


interface Exam {
  id: string;
  name: string;
  class: string;
  subject: string;
  date: string;
  maxMarks: number;
  status: string;
}
interface ApiExam {
  _id: string;
  name: string;
  class: string;
  subject: string;
  examDate: string;
  totalMarks: number;
  status: string;
}
interface ApiResult {
  _id: string;
  student: string | { _id?: string; name?: string };
  class: string | { _id?: string; name?: string; section?: string };
  exam: string | { _id?: string; name?: string };
  subject: string | { _id?: string; name?: string };
  marksObtained: number;
  totalMarks: number;
  grade: string;
  remarks?: string;
}
interface ResultRow {
  id: string;
  studentId: string;
  classId: string;
  examId: string;
  subjectId: string;
  student: string;
  class: string;
  exam: string;
  subject: string;
  marks: number;
  maxMarks: number;
  grade: string;
  remarks?: string;
}
interface ResultLookups {
  students: Array<ProgressReportStudent & {
    _id: string;
    rollNumber: string;
    class?: string | { _id?: string; name?: string; section?: string } | null;
  }>;
  classes: Array<{ _id: string; name: string; section?: string }>;
  subjects: Array<{ _id: string; name: string; code: string }>;
}
interface ResultForm {
  student: string;
  exam: string;
  class: string;
  subject: string;
  marksObtained: string;
  totalMarks: string;
  session: string;
  remarks: string;
}

const EMPTY_FORM = {
  name: '',
  class: 'NC',
  subject: '',
  date: '',
  maxMarks: 100,
  status: 'upcoming',
};

function mapApiExam(e: ApiExam): Exam {
  return {
    id: e._id,
    name: e.name,
    class: e.class,
    subject: e.subject,


    date: e.examDate ? new Date(e.examDate).toISOString().split('T')[0] : '',
    maxMarks: e.totalMarks,
    status: e.status,
  };
}
function label(value: string | { name?: string; section?: string }): string {
  if (typeof value === 'string') return value;
  return [value.name, value.section].filter(Boolean).join('-');
}
function mapApiResult(result: ApiResult): ResultRow {
  return {
    id: result._id,
    studentId: typeof result.student === 'string' ? result.student : result.student._id ?? '',
    classId: typeof result.class === 'string' ? result.class : result.class._id ?? '',
    examId: typeof result.exam === 'string' ? result.exam : result.exam._id ?? '',
    subjectId: typeof result.subject === 'string' ? result.subject : result.subject._id ?? '',
    student: label(result.student),
    class: label(result.class),
    exam: label(result.exam),
    subject: label(result.subject),
    marks: result.marksObtained,
    maxMarks: result.totalMarks,
    grade: result.grade,
    remarks: result.remarks,
  };
}

export default function ExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [classOptions, setClassOptions] = useState<Array<{ _id: string; name: string; section?: string; displayName?: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultLookups, setResultLookups] = useState<ResultLookups>({ students: [], classes: [], subjects: [] });
  const [resultModalOpen, setResultModalOpen] = useState(false);
  const [editingResult, setEditingResult] = useState<ResultRow | null>(null);
  const [resultSaving, setResultSaving] = useState(false);
  const [reportStudentId, setReportStudentId] = useState('');
  const [resultForm, setResultForm] = useState<ResultForm>({
    student: '', exam: '', class: '', subject: '', marksObtained: '', totalMarks: '100',
    session: new Date().getFullYear().toString(), remarks: '',
  });
  const [tab, setTab] = useState<'exams' | 'results'>('exams');
  const [modalMode, setModalMode] = useState<null | 'add' | 'edit'>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);
  const [deleting, setDeleting] = useState(false);

  const gradeColor: Record<string, string>={
    'A+': 'success',
    A: 'success',
    B: 'info',
    C: 'warning',
    D: 'danger',
    F: 'danger',
  };

  const fetchExams = async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await apiRequest<{ data?: ApiExam[] }>('/exams');
      const raw = json.data ?? [];
      setExams(raw.map(mapApiExam));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load exams');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExams(); }, []);
  useEffect(() => {
    apiRequest<{ data: Array<{ _id: string; name: string; section?: string; displayName?: string }> }>('/classes')
      .then(({ data }) => setClassOptions(data))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load classes'));
  }, []);
  const loadResults = useCallback(async () => {
    setResultsLoading(true);
    setError(null);
    try {
      const [resultsResponse, studentPage, classResponse, subjectResponse, examResponse] = await Promise.all([
        apiRequest<{ data?: ApiResult[] }>('/results'),
        apiRequest<{ data: ResultLookups['students']; pages: number }>('/students?page=1&limit=100'),
        apiRequest<{ data: ResultLookups['classes'] }>('/classes'),
        apiRequest<{ data: ResultLookups['subjects'] }>('/subjects'),
        apiRequest<{ data?: ApiExam[] }>('/exams'),
      ]);
      const remainingStudentPages = await Promise.all(
        Array.from({ length: Math.max(0, studentPage.pages - 1) }, (_, index) =>
          apiRequest<{ data: ResultLookups['students'] }>(`/students?page=${index + 2}&limit=100`)
        )
      );
      setResults((resultsResponse.data ?? []).map(mapApiResult));
      setExams((examResponse.data ?? []).map(mapApiExam));
      setResultLookups({
        students: [...studentPage.data, ...remainingStudentPages.flatMap((page) => page.data)],
        classes: classResponse.data,
        subjects: subjectResponse.data,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load results and lookup data');
    } finally {
      setResultsLoading(false);
    }
  }, []);
  useEffect(() => {
    if (tab === 'results') void loadResults();
  }, [tab, loadResults]);
  const openAddResult = () => {
    setEditingResult(null);
    setResultForm({
      student: '', exam: '', class: '', subject: '', marksObtained: '', totalMarks: '100',
      session: new Date().getFullYear().toString(), remarks: '',
    });
    setError(null);
    setResultModalOpen(true);
  };
  const openEditResult = (result: ResultRow) => {
    setEditingResult(result);
    setResultForm({
      student: result.studentId,
      exam: result.examId,
      class: result.classId,
      subject: result.subjectId,
      marksObtained: String(result.marks),
      totalMarks: String(result.maxMarks),
      session: new Date().getFullYear().toString(),
      remarks: result.remarks ?? '',
    });
    setError(null);
    setResultModalOpen(true);
  };
  const saveResult = async () => {
    const marksObtained = Number(resultForm.marksObtained);
    const totalMarks = Number(resultForm.totalMarks);
    if (!editingResult && (!resultForm.student || !resultForm.exam || !resultForm.class || !resultForm.subject)) {
      setError('Select a student, exam, class, and subject.')
      return
    }
    if (!Number.isFinite(marksObtained) || marksObtained < 0 || !Number.isFinite(totalMarks) || totalMarks <= 0 || marksObtained > totalMarks) {
      setError('Marks must be valid and cannot exceed total marks.')
      return
    }
    setResultSaving(true);
    setError(null);
    try {
      const response = await apiRequest<{ data?: ApiResult }>(
        editingResult ? `/results/${encodeURIComponent(editingResult.id)}` : '/results',
        {
          method: editingResult ? 'PUT' : 'POST',
          body: JSON.stringify(editingResult
            ? { marksObtained, totalMarks, remarks: resultForm.remarks }
            : {
              student: resultForm.student,
              exam: resultForm.exam,
              class: resultForm.class,
              subject: resultForm.subject,
              marksObtained,
              totalMarks,
              session: resultForm.session,
              remarks: resultForm.remarks,
            }),
        },
      );
      if (!response.data) throw new Error('The server did not return the saved result.')
      setResultModalOpen(false);
      await loadResults();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save result.')
    } finally {
      setResultSaving(false);
    }
  };
  const openAdd = () => {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
    setModalMode('add');
  };
  const openEdit = (exam: Exam) => {
    setForm({
      name: exam.name,
      class: exam.class,
      subject: exam.subject,
      date: exam.date,
      maxMarks: exam.maxMarks,
      status: exam.status,
    });
    setEditingId(exam.id);
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
  };

  const handleAdd = async () => {
    if (!form.name || !form.subject || !form.date) return;
    setSubmitting(true);
    setError(null);
    try {
      const json = await apiRequest<{ data?: ApiExam }>('/exams', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          class: form.class,
          subject: form.subject,
          examDate: form.date,
          totalMarks: Number(form.maxMarks),
          status: form.status,
        }),
      });
      const created = json.data;
      if (!created) throw new Error('The server did not return the created exam.');
      setExams((prev) => [...prev, mapApiExam(created)]);
      closeModal();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule exam');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingId || !form.name || !form.subject || !form.date) return;
    setSubmitting(true);
    setError(null);
    try {
      const json = await apiRequest<{ data?: ApiExam }>(`/exams/${encodeURIComponent(editingId)}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: form.name,
          class: form.class,
          subject: form.subject,
          examDate: form.date,
          totalMarks: Number(form.maxMarks),
          status: form.status,
        }),
      });
      const updated = json.data;
      if (!updated) throw new Error('The server did not return the updated exam.');
      setExams((prev) =>
        prev.map((e) => (e.id === editingId ? mapApiExam(updated) : e))
      );
      closeModal();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update exam');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = (exam: Exam) => setDeleteTarget(exam);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await apiRequest(`/exams/${encodeURIComponent(deleteTarget.id)}`, { method: 'DELETE' });
      setExams((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete exam');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const renderForm = () => (
    <div className="grid-2">
      <div className="form-group">
        <label className="form-label">Exam Name</label>
        <input
          className="form-control"
          placeholder="e.g. Unit Test 1"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Class</label>
        <select
          className="form-control"
          value={form.class}
          onChange={(e) => setForm({ ...form, class: e.target.value })}
        >
          {classOptions.map((item) => {
            const value = item.name + (item.section ? '-' + item.section : '');
            return <option key={item._id} value={value}>{classDisplayName(item, true)}</option>;
          })}
        </select>
      </div>
      <div className="form-group">
        <label className="form-label">Subject</label>
        <input
          className="form-control"
          placeholder="e.g. Mathematics"
          value={form.subject}
          onChange={(e) => setForm({...form, subject:e.target.value})}
        />
      </div>
      <div className="form-group">
        <label className="form-label">Date</label>
        <input
          className="form-control"
          type="date"
          value={form.date}
          onChange={(e) => setForm({...form,date:e.target.value})}
        />
      </div>
      <div className="form-group">
        <label className="form-label">Max Marks</label>
        <input
          className="form-control"
          type="number"
          value={form.maxMarks}
          onChange={(e) => setForm({...form,maxMarks:+e.target.value})}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Status</label>
        <select
          className="form-control"
          value={form.status}
          onChange={(e) => setForm({...form, status:e.target.value})}
        >
          <option value="upcoming">Upcoming</option>
          <option value="completed">Completed</option>
        </select>
      </div>
    </div>
  );

  return (
    <AppLayout title="Exams & Results" subtitle="Schedule exams and manage student results">
      <div
        style={{
          display:'flex',
          gap:4,
          background:'#f0f4f8',
          borderRadius:10,
          padding:4,
          marginBottom:20,
          width: 'fit-content',
        }}
      >
        {(['exams', 'results'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '8px 22px',
              borderRadius: 8,
              border: 'none',
              fontWeight: 600,
              fontSize: 13.5,
              cursor: 'pointer',
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              background: tab === t ? '#1e3a5f' : 'transparent',
              color: tab === t ? '#fff' : '#64748b',
              transition: 'all 0.2s',
            }}
          >
            {t === 'exams' ? '📝 Exams' : '🏆 Results'}
          </button>
        ))}
      </div>

      {/* Error banner */}
      {error && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fca5a5',
            color: '#b91c1c',
            borderRadius: 8,
            padding: '10px 16px',
            marginBottom: 16,
            fontSize: 13.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>⚠️ {error}</span>
          <button
            onClick={() => setError(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#b91c1c' }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── Exams Tab ── */}
      {tab === 'exams' && (
        <>
          <div className="toolbar">
            <div style={{ display: 'flex', gap: 10 }}>
              {['upcoming', 'completed'].map((s) => (
                <span
                  key={s}
                  className={`badge badge-${s === 'upcoming' ? 'info' : 'success'}`}
                  style={{ fontSize: 12, padding: '5px 12px' }}
                >
                  {s}: {exams.filter((e) => e.status === s).length}
                </span>
              ))}
            </div>
            <div style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={openAdd}>
              <Plus size={16} /> Schedule Exam
            </button>
          </div>

          <div className="card">
            {loading ? (
              <div style={{ padding: '32px', textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>
                Loading exams…
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Exam Name</th>
                      <th>Class</th>
                      <th>Subject</th>
                      <th>Date</th>
                      <th>Max Marks</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exams.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>
                          No exams found
                        </td>
                      </tr>
                    ) : (
                      exams.map((e, i) => (
                        <tr key={e.id}>
                          <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                          <td style={{ fontWeight: 600 }}>{e.name}</td>
                          <td>
                            <span className="badge badge-info">{e.class}</span>
                          </td>
                          <td>{e.subject}</td>
                          <td>{e.date}</td>
                          <td style={{ fontWeight: 600, color: '#1e3a5f' }}>{e.maxMarks}</td>
                          <td>
                            <span className={`badge badge-${e.status === 'upcoming' ? 'warning' : 'success'}`}>
                              {e.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                className="btn btn-outline btn-sm btn-icon"
                                title="Edit exam"
                                onClick={() => openEdit(e)}
                                style={{ color: '#1e3a5f', borderColor: '#cbd5e1' }}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                className="btn btn-outline btn-sm btn-icon"
                                title="Delete exam"
                                onClick={() => confirmDelete(e)}
                                style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Results Tab ── */}
      {tab === 'results' && (
        <>
          <div className="toolbar">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569', fontWeight: 600 }}>
              Progress report
              <select
                className="form-control"
                value={reportStudentId}
                onChange={(event) => setReportStudentId(event.target.value)}
                disabled={resultsLoading || resultLookups.students.length === 0}
                style={{ minWidth: 220 }}
              >
                <option value="">Select a student</option>
                {resultLookups.students
                  .filter((student) => results.some((result) => result.studentId === student._id))
                  .map((student) => <option key={student._id} value={student._id}>{student.name} · {student.rollNumber}</option>)}
              </select>
            </label>
            <div style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={openAddResult} disabled={resultsLoading || !resultLookups.students.length || !exams.length || !resultLookups.classes.length || !resultLookups.subjects.length}>
              <Plus size={16} /> Record Result
            </button>
          </div>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Student</th><th>Class</th><th>Exam</th><th>Subject</th><th>Marks</th><th>Grade</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {resultsLoading ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Loading results…</td></tr>
                  ) : results.length === 0 ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>No results have been recorded.</td></tr>
                  ) : results.map((r, i) => (
                    <tr key={r.id}>
                      <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                      <td style={{ fontWeight: 600 }}>{r.student}</td>
                      <td><span className="badge badge-info">{r.class}</span></td>
                      <td>{r.exam}</td>
                      <td>{r.subject}</td>
                      <td>
                        <strong>{r.marks}</strong><span style={{ color: '#94a3b8' }}>/{r.maxMarks}</span>
                        <div className="progress-bar" style={{ marginTop: 4, width: 60 }}>
                          <div className="progress-fill" style={{ width: `${(r.marks / r.maxMarks) * 100}%`, background: '#1e3a5f' }} />
                        </div>
                      </td>
                      <td><span className={`badge badge-${gradeColor[r.grade] || 'gray'}`}>{r.grade}</span></td>
                      <td>
                        <button className="btn btn-outline btn-sm btn-icon" title="Edit result" onClick={() => openEditResult(r)}>
                          <Pencil size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {reportStudentId && (() => {
            const student = resultLookups.students.find((item) => item._id === reportStudentId);
            if (!student) return null;
            const studentResults = results.filter((result) => result.studentId === student._id);
            const matchedClass = typeof student.class === 'string'
              ? resultLookups.classes.find((item) => item._id === student.class)
              : undefined;
            const studentClass = typeof student.class === 'object' && student.class?.name
              ? classDisplayName({ name: student.class.name, section: student.class.section }, true)
              : matchedClass
                ? classDisplayName(matchedClass, true)
                : studentResults[0]?.class ?? '—';
            return (
              <div className="progress-report-preview-wrap">
                <ProgressReport
                  student={student}
                  className={studentClass}
                  results={studentResults.map((result): ProgressReportResult => ({
                    exam: result.exam,
                    subject: result.subject,
                    marks: result.marks,
                    maxMarks: result.maxMarks,
                    grade: result.grade,
                    remarks: result.remarks,
                  }))}
                />
              </div>
            );
          })()}
        </>
      )}

      {/* ── Add / Edit Modal ── */}
      {modalMode && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <h3>{modalMode === 'add' ? '📝 Schedule Exam' : '✏️ Edit Exam'}</h3>
              <button className="btn btn-outline btn-sm btn-icon" onClick={closeModal}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">{renderForm()}</div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={closeModal} disabled={submitting}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={modalMode === 'add' ? handleAdd : handleUpdate}
                disabled={submitting}
              >
                {submitting
                  ? modalMode === 'add' ? 'Scheduling…' : 'Saving…'
                  : modalMode === 'add' ? 'Schedule' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {resultModalOpen && (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && !resultSaving && setResultModalOpen(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>{editingResult ? 'Edit Result' : 'Record Result'}</h3>
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => setResultModalOpen(false)} disabled={resultSaving}><X size={16} /></button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                {!editingResult && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Student</label>
                      <select className="form-control" value={resultForm.student} onChange={(event) => setResultForm({ ...resultForm, student: event.target.value })}>
                        <option value="">Select student</option>
                        {resultLookups.students.map((student) => <option key={student._id} value={student._id}>{student.name} · {student.rollNumber}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Exam</label>
                      <select className="form-control" value={resultForm.exam} onChange={(event) => setResultForm({ ...resultForm, exam: event.target.value })}>
                        <option value="">Select exam</option>
                        {exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.name} · {exam.class}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Class</label>
                      <select className="form-control" value={resultForm.class} onChange={(event) => setResultForm({ ...resultForm, class: event.target.value })}>
                        <option value="">Select class</option>
                        {resultLookups.classes.map((item) => <option key={item._id} value={item._id}>{classDisplayName(item, true)}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Subject</label>
                      <select className="form-control" value={resultForm.subject} onChange={(event) => setResultForm({ ...resultForm, subject: event.target.value })}>
                        <option value="">Select subject</option>
                        {resultLookups.subjects.map((subject) => <option key={subject._id} value={subject._id}>{subject.name} · {subject.code}</option>)}
                      </select>
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label className="form-label">Marks Obtained</label>
                  <input className="form-control" type="number" min="0" max={resultForm.totalMarks} value={resultForm.marksObtained} onChange={(event) => setResultForm({ ...resultForm, marksObtained: event.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Marks</label>
                  <input className="form-control" type="number" min="1" value={resultForm.totalMarks} onChange={(event) => setResultForm({ ...resultForm, totalMarks: event.target.value })} />
                </div>
                {!editingResult && (
                  <div className="form-group">
                    <label className="form-label">Session</label>
                    <input className="form-control" value={resultForm.session} onChange={(event) => setResultForm({ ...resultForm, session: event.target.value })} />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Remarks</label>
                  <input className="form-control" value={resultForm.remarks} onChange={(event) => setResultForm({ ...resultForm, remarks: event.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setResultModalOpen(false)} disabled={resultSaving}>Cancel</button>
              <button className="btn btn-primary" onClick={() => void saveResult()} disabled={resultSaving}>
                {resultSaving ? 'Saving…' : 'Save Result'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal ── */}
      {deleteTarget && (
        <div
          className="modal-overlay"
          onClick={(e) => e.target === e.currentTarget && setDeleteTarget(null)}
        >
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626' }}>
                <AlertTriangle size={18} /> Delete Exam
              </h3>
              <button
                className="btn btn-outline btn-sm btn-icon"
                onClick={() => setDeleteTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ margin: 0, fontSize: 14, color: '#374151', lineHeight: 1.6 }}>
                Are you sure you want to delete{' '}
                <strong>&quot;{deleteTarget.name}&quot;</strong> ({deleteTarget.subject},{' '}
                {deleteTarget.class})?
                <br/>
                <span style={{ color: '#dc2626', fontSize: 13 }}>This action cannot be undone.</span>
              </p>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-outline"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleDelete}
                disabled={deleting}
                style={{
                  background: '#dc2626',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 20px',
                  fontWeight: 600,
                  cursor: deleting ? 'not-allowed' : 'pointer',
                  opacity: deleting ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13.5,
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                }}
              >
                {deleting ? 'Deleting…' : <><Trash2 size={14} /> Delete</>}
              </button>
            </div>
          </div>
        </div>
      )}

    </AppLayout>
  );
}
