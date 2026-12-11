import { useMemo } from 'react'

export interface ProgressReportStudent {
  name: string
  rollNumber?: string
  studentNumber?: string
  admissionNumber?: string
  dateOfBirth?: string
  gender?: string
  photo?: string | null
  phone?: string
  address?: { street?: string; city?: string; state?: string; pincode?: string } | null
  guardian?: { name?: string; relation?: string; phone?: string }
  session?: string
}

export interface ProgressReportResult {
  exam: string
  subject: string
  marks: number
  maxMarks: number
  grade: string
  remarks?: string
}

interface ProgressReportProps {
  student: ProgressReportStudent
  className: string
  results: ProgressReportResult[]
}

type Term = 'term1' | 'term2' | 'other'

function termForExam(exam: string): Term {
  const normalized = exam.toLowerCase()
  if (/\bterm[\s-]*(?:1|i|one)\b|\bfirst\s+term\b|half[\s-]*year|mid[\s-]*term/.test(normalized)) return 'term1'
  if (/\bterm[\s-]*(?:2|ii|two)\b|\bsecond\s+term\b|annual|final\s+term/.test(normalized)) return 'term2'
  return 'other'
}

function display(value?: string | null) {
  return value?.trim() || '—'
}

function dateLabel(value?: string) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
}

function score(result: ProgressReportResult) {
  return `${result.marks}/${result.maxMarks}`
}

export default function ProgressReport({ student, className, results }: ProgressReportProps) {
  const grouped = useMemo(() => {
    const subjects = new Map<string, { name: string; term1: ProgressReportResult[]; term2: ProgressReportResult[] }>()
    const other: ProgressReportResult[] = []

    for (const result of results) {
      const term = termForExam(result.exam)
      if (term === 'other') {
        other.push(result)
        continue
      }

      const key = result.subject.trim().toLowerCase()
      const row = subjects.get(key) ?? { name: result.subject, term1: [], term2: [] }
      row[term].push(result)
      subjects.set(key, row)
    }

    return {
      subjects: Array.from(subjects.values()).sort((a, b) => a.name.localeCompare(b.name)),
      other: [...other].sort((a, b) => a.exam.localeCompare(b.exam) || a.subject.localeCompare(b.subject)),
    }
  }, [results])

  const address = [
    student.address?.street,
    student.address?.city,
    student.address?.state,
    student.address?.pincode,
  ].filter(Boolean).join(', ')
  const term1Marks = grouped.subjects.flatMap((subject) => subject.term1)
  const term2Marks = grouped.subjects.flatMap((subject) => subject.term2)
  const total = (entries: ProgressReportResult[]) => entries.reduce((sum, entry) => sum + entry.marks, 0)
  const maximum = (entries: ProgressReportResult[]) => entries.reduce((sum, entry) => sum + entry.maxMarks, 0)

  return (
    <div className="progress-report">
      <article className="progress-report-page">
        <header className="progress-report-school">
          <img src="/images/ARPS_Public_School_logo.svg" alt="A.R. Public School emblem" />
          <div>
            <h1>A.R. PUBLIC SCHOOL</h1>
            <p>Bhikaripur, Pilibhit, Uttar Pradesh</p>
            <strong>FOUNDATION STAGE PROGRESS REPORT</strong>
          </div>
          <div className="progress-report-session">
            <span>ACADEMIC SESSION</span>
            <b>{display(student.session)}</b>
          </div>
        </header>

        <div className="progress-report-front-title">STUDENT PROFILE</div>
        <div className="progress-report-profile">
          <div className="progress-report-details">
            <div><span>Student&apos;s Name</span><b>{display(student.name)}</b></div>
            <div><span>Father / Guardian</span><b>{display(student.guardian?.name)}</b></div>
            <div><span>Class &amp; Section</span><b>{display(className)}</b></div>
            <div><span>Roll Number</span><b>{display(student.rollNumber)}</b></div>
            <div><span>Admission Number</span><b>{display(student.admissionNumber)}</b></div>
            <div><span>Date of Birth</span><b>{dateLabel(student.dateOfBirth)}</b></div>
            <div><span>Gender</span><b>{display(student.gender)}</b></div>
            <div><span>Parent / Guardian Contact</span><b>{display(student.guardian?.phone || student.phone)}</b></div>
            <div className="progress-report-address"><span>Address</span><b>{display(address)}</b></div>
          </div>
          <div className="progress-report-photo">
            {student.photo
              ? <img src={student.photo} alt={`${student.name} student portrait`} />
              : <span>STUDENT<br />PHOTO</span>}
          </div>
        </div>

        <section className="progress-report-note">
          <h2>Dear Parent / Guardian</h2>
          <p>
            This progress report records the student&apos;s academic performance and development.
            Please review it with your child and discuss any support needed with the class teacher.
          </p>
        </section>

        <div className="progress-report-front-footer">
          <span>Class Teacher&apos;s Signature</span>
          <span>Parent / Guardian&apos;s Signature</span>
        </div>
        <div className="progress-report-school-footer">A.R. Public School · Bhikaripur, Pilibhit</div>
      </article>

      <article className="progress-report-page">
        <header className="progress-report-back-header">
          <img src="/images/ARPS_Public_School_logo.svg" alt="" />
          <div>
            <h1>A.R. PUBLIC SCHOOL</h1>
            <p>FOUNDATION STAGE · LEARNING PROGRESS</p>
          </div>
          <div className="progress-report-back-student">
            <b>{display(student.name)}</b>
            <span>Class {display(className)} · Roll No. {display(student.rollNumber)}</span>
            <span>Session {display(student.session)}</span>
          </div>
        </header>

        <section className="progress-report-section">
          <h2>Scholastic Performance</h2>
          <table className="progress-report-table">
            <thead>
              <tr>
                <th rowSpan={2}>Subject</th>
                <th colSpan={2}>TERM - 1</th>
                <th colSpan={2}>TERM - 2</th>
              </tr>
              <tr>
                <th>Marks</th><th>Grade</th><th>Marks</th><th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {grouped.subjects.map((subject) => (
                <tr key={subject.name}>
                  <td>{subject.name}</td>
                  <td>{subject.term1.length ? subject.term1.map(score).join(', ') : '—'}</td>
                  <td>{subject.term1.length ? subject.term1.map((result) => result.grade || '—').join(', ') : '—'}</td>
                  <td>{subject.term2.length ? subject.term2.map(score).join(', ') : '—'}</td>
                  <td>{subject.term2.length ? subject.term2.map((result) => result.grade || '—').join(', ') : '—'}</td>
                </tr>
              ))}
              {grouped.subjects.length === 0 && (
                <tr><td colSpan={5} className="progress-report-empty">No Term 1 or Term 2 marks recorded.</td></tr>
              )}
              {grouped.subjects.length > 0 && (
                <tr className="progress-report-total">
                  <td>Total</td>
                  <td>{total(term1Marks)}/{maximum(term1Marks)}</td>
                  <td>—</td>
                  <td>{total(term2Marks)}/{maximum(term2Marks)}</td>
                  <td>—</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        {grouped.other.length > 0 && (
          <section className="progress-report-section progress-report-other">
            <h2>Other Recorded Assessments</h2>
            <table className="progress-report-table">
              <thead><tr><th>Exam</th><th>Subject</th><th>Marks</th><th>Grade</th></tr></thead>
              <tbody>
                {grouped.other.map((result, index) => (
                  <tr key={`${result.exam}-${result.subject}-${index}`}>
                    <td>{result.exam}</td><td>{result.subject}</td><td>{score(result)}</td><td>{display(result.grade)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section className="progress-report-section">
          <h2>Co-Scholastic Development</h2>
          <table className="progress-report-table progress-report-activities">
            <thead><tr><th>Activity</th><th>Term - 1 Grade</th><th>Term - 2 Grade</th></tr></thead>
            <tbody>
              {['Art & Craft', 'Music', 'Physical Education', 'Discipline & Participation'].map((activity) => (
                <tr key={activity}><td>{activity}</td><td></td><td></td></tr>
              ))}
            </tbody>
          </table>
        </section>
        <div className="progress-report-summary">
          <div><span>Attendance</span><b>Present: ______ / Working days: ______</b></div>
          <div><span>Teacher&apos;s Remarks</span><b className="progress-report-blank"></b></div>
          <div><span>Promotion to Class</span><b className="progress-report-blank"></b></div>
        </div>
        <footer className="progress-report-signatures">
          <span>Class Teacher</span><span>Parent / Guardian</span><span>Principal</span>
        </footer>
        <div className="progress-report-school-footer">A.R. Public School · Bhikaripur, Pilibhit</div>
      </article>
    </div>
  )
}
