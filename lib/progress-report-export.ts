import jsPDF from 'jspdf'
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import type { ProgressReportResult, ProgressReportStudent } from '@/components/results/ProgressReport'

interface ProgressReportExportData {
  student: ProgressReportStudent
  className: string
  results: ProgressReportResult[]
}

function value(text?: string | number | null) {
  if (text === null || text === undefined || text === '') return '—'
  return String(text)
}

function addressOf(student: ProgressReportStudent) {
  return [
    student.address?.street,
    student.address?.city,
    student.address?.state,
    student.address?.pincode,
  ].filter(Boolean).join(', ')
}

function studentDetails({ student, className }: ProgressReportExportData) {
  return [
    ['Student name', student.name],
    ['Student number', student.studentNumber],
    ['Admission number', student.admissionNumber],
    ['Roll number', student.rollNumber],
    ['Class & section', className],
    ['Academic session', student.session],
    ['Date of birth', student.dateOfBirth],
    ['Age', student.age],
    ['Gender', student.gender],
    ['Blood group', student.bloodGroup],
    ['Religion', student.religion],
    ['Category', student.category],
    ['Phone', student.phone],
    ['Address', addressOf(student)],
    ['Guardian name', student.guardian?.name],
    ['Guardian relation', student.guardian?.relation],
    ['Guardian phone', student.guardian?.phone],
    ['Guardian email', student.guardian?.email],
    ['Guardian occupation', student.guardian?.occupation],
    ['Guardian annual income', student.guardian?.annualIncome],
    ['Previous school', student.previousSchool],
    ['Admission date', student.admissionDate],
    ['Student status', student.status],
    ['Fee status', student.feeStatus],
    ['Notes', student.notes],
  ] as const
}

function filename(student: ProgressReportStudent, extension: string) {
  const safeName = student.name.trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'student'
  return `${safeName}-progress-report.${extension}`
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function downloadProgressReportPdf(data: ProgressReportExportData) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 15
  const usableWidth = pageWidth - margin * 2
  let y = margin

  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - margin) {
      pdf.addPage()
      y = margin
    }
  }
  const writeLine = (text: string, options: { size?: number; bold?: boolean; indent?: number } = {}) => {
    const size = options.size ?? 9
    pdf.setFont('helvetica', options.bold ? 'bold' : 'normal')
    pdf.setFontSize(size)
    const lines = pdf.splitTextToSize(text, usableWidth - (options.indent ?? 0))
    const height = lines.length * (size * 0.42) + 2
    ensureSpace(height)
    pdf.text(lines, margin + (options.indent ?? 0), y)
    y += height
  }
  const writeTable = (headers: string[], rows: string[][], widths: number[]) => {
    const drawRow = (cells: string[], header: boolean) => {
      pdf.setFont('helvetica', header ? 'bold' : 'normal')
      pdf.setFontSize(7.5)
      const wrapped = cells.map((cell, index) =>
        pdf.splitTextToSize(value(cell).replace(/—/g, '-'), usableWidth * widths[index] - 2),
      )
      const rowHeight = Math.max(7, ...wrapped.map((lines) => lines.length * 3.2 + 3))
      ensureSpace(rowHeight)
      let x = margin
      cells.forEach((cell, index) => {
        const width = usableWidth * widths[index]
        if (header) pdf.setFillColor(234, 240, 246)
        else pdf.setFillColor(255, 255, 255)
        pdf.rect(x, y - 4, width, rowHeight, 'FD')
        pdf.text(wrapped[index] ?? ['-'], x + 1, y)
        x += width
      })
      y += rowHeight
    }
    drawRow(headers, true)
    rows.forEach((row) => drawRow(row, false))
    y += 3
  }

  pdf.setTextColor(24, 49, 83)
  writeLine('A.R. PUBLIC SCHOOL', { size: 17, bold: true })
  writeLine('Bhikaripur, Pilibhit, Uttar Pradesh', { size: 9 })
  writeLine('FOUNDATION STAGE PROGRESS REPORT', { size: 11, bold: true })
  writeLine('')
  writeLine('STUDENT PROFILE', { size: 11, bold: true })
  pdf.setTextColor(23, 32, 51)
  writeTable(
    ['Student detail', 'Information'],
    studentDetails(data).map(([label, detail]) => [label, value(detail)]),
    [0.35, 0.65],
  )

  writeLine('SCHOLASTIC PERFORMANCE — ALL RECORDED ASSESSMENTS', { size: 11, bold: true })
  writeTable(
    ['Exam', 'Subject', 'Marks', 'Grade', 'Remarks'],
    data.results.map((result) => [
      result.exam,
      result.subject,
      `${result.marks}/${result.maxMarks}`,
      result.grade,
      result.remarks || '—',
    ]),
    [0.23, 0.22, 0.14, 0.12, 0.29],
  )
  writeLine('Attendance: Not recorded in the results data.', { size: 8 })
  writeLine('Co-scholastic grades, teacher remarks and promotion details: Not recorded in the results data.', { size: 8 })
  pdf.save(filename(data.student, 'pdf'))
}

function docxCell(text: string, header = false) {
  return new TableCell({
    children: [new Paragraph({
      children: [new TextRun({ text: value(text), bold: header, size: 18 })],
    })],
    shading: header ? { fill: 'EAF0F6' } : undefined,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: '8A9AAB' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: '8A9AAB' },
      left: { style: BorderStyle.SINGLE, size: 1, color: '8A9AAB' },
      right: { style: BorderStyle.SINGLE, size: 1, color: '8A9AAB' },
    },
  })
}

function docxTable(headers: string[], rows: string[][], columnWidths: number[]) {
  const makeRow = (values: string[], header = false) => new TableRow({
    children: values.map((entry) => docxCell(entry, header)),
  })
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths,
    rows: [makeRow(headers, true), ...rows.map((row) => makeRow(row))],
  })
}

export async function downloadProgressReportDocx(data: ProgressReportExportData) {
  const details = studentDetails(data)
  const resultRows = data.results.map((result) => [
    result.exam,
    result.subject,
    `${result.marks}/${result.maxMarks}`,
    result.grade,
    result.remarks || '—',
  ])
  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 720, right: 720, bottom: 720, left: 720 },
        },
      },
      children: [
        new Paragraph({
          text: 'A.R. PUBLIC SCHOOL',
          heading: HeadingLevel.TITLE,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: 'Bhikaripur, Pilibhit, Uttar Pradesh',
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: 'FOUNDATION STAGE PROGRESS REPORT',
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          spacing: { before: 160, after: 160 },
        }),
        new Paragraph({ text: 'STUDENT PROFILE', heading: HeadingLevel.HEADING_2 }),
        docxTable(
          ['Student detail', 'Information'],
          details.map(([label, detail]) => [label, value(detail)]),
          [3500, 6500],
        ),
        new Paragraph({
          text: 'SCHOLASTIC PERFORMANCE — ALL RECORDED ASSESSMENTS',
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
        }),
        docxTable(
          ['Exam', 'Subject', 'Marks', 'Grade', 'Remarks'],
          resultRows.length ? resultRows : [['—', 'No results recorded', '—', '—', '—']],
          [2200, 2200, 1400, 1200, 3000],
        ),
        new Paragraph({
          text: 'Attendance: Not recorded in the results data.',
          spacing: { before: 180 },
        }),
        new Paragraph({
          text: 'Co-scholastic grades, teacher remarks and promotion details: Not recorded in the results data.',
        }),
        new Paragraph({
          text: 'Class Teacher                         Parent / Guardian                         Principal',
          spacing: { before: 720 },
        }),
      ],
    }],
  })
  saveBlob(await Packer.toBlob(doc), filename(data.student, 'docx'))
}
