import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  AlignmentType,
  WidthType,
  BorderStyle,
  PageOrientation,
  HeadingLevel,
} from 'docx';
import JSZip from 'jszip';
import {
  ProjectState,
  ExamConfig,
  Question,
  AnswerItem,
  VersionQuestion,
  VersionAnswer,
  ExamVersion,
  MatrixItem,
  SpecificationItem,
  ExamStructure,
} from '../types/exam';
import {
  buildVersionComparisonTable,
  generateExamVersions,
  DEFAULT_SHUFFLE_CONFIG,
} from '../utils/versionGenerator';
import { getOfficialExamSubjectName } from '../utils/subjectKnowledgeData';
import { getStructureMaxScore, formatScoreComma } from '../utils/examStructureUtils';

export { getOfficialExamSubjectName };

const FONT_FAMILY = 'Times New Roman';
const BODY_FONT_SIZE = 26; // 13pt
const HEADER_FONT_SIZE = 28; // 14pt
const TITLE_FONT_SIZE = 30; // 15pt
const TABLE_FONT_SIZE = 22; // 11pt

const TABLE_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: '444444',
};

const CELL_BORDERS = {
  top: TABLE_BORDER,
  bottom: TABLE_BORDER,
  left: TABLE_BORDER,
  right: TABLE_BORDER,
};

const NO_BORDER = {
  style: BorderStyle.NONE,
  size: 0,
  color: 'auto',
};

const NO_TABLE_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER,
};

const NO_CELL_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
};

export function sanitizeFileNamePart(str: string): string {
  if (!str) return 'ChuaDatTen';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Downloads a Blob and safely revokes the ObjectURL to avoid memory leaks.
 */
export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function createCell(
  text: string,
  align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT,
  isHeader = false,
  widthPercent = 10,
  rowSpan?: number,
  colSpan?: number,
  customFontSize = TABLE_FONT_SIZE,
  italic = false
): TableCell {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    borders: CELL_BORDERS,
    rowSpan,
    columnSpan: colSpan,
    shading: isHeader ? { fill: 'F1F5F9' } : undefined,
    children: [
      new Paragraph({
        alignment: align,
        children: [
          new TextRun({
            text,
            font: FONT_FAMILY,
            size: customFontSize,
            bold: isHeader,
            italics: italic,
          }),
        ],
      }),
    ],
  });
}

function buildExamHeaderTable(
  config: ExamConfig,
  examCode?: string,
  subTitle = '(Đề thi chính thức)'
): Table {
  const leftItems: { text: string; bold: boolean; italic: boolean }[] = [];
  if (config.governingBody) {
    leftItems.push({ text: config.governingBody.toUpperCase(), bold: false, italic: false });
  }
  leftItems.push({ text: config.schoolName.toUpperCase(), bold: true, italic: false });
  leftItems.push({ text: config.departmentName.toUpperCase(), bold: true, italic: false });
  if (subTitle) {
    leftItems.push({ text: subTitle, bold: true, italic: true });
  }
  if (config.showTeacherNameOnExam && config.teacherName) {
    leftItems.push({ text: `GV: ${config.teacherName}`, bold: false, italic: true });
  }

  const officialSubject = getOfficialExamSubjectName(config.subject);
  const rightLines: string[] = [
    `ĐỀ KIỂM TRA ${config.examType.toUpperCase()}`,
    `NĂM HỌC ${config.schoolYear}`,
    `MÔN: ${officialSubject.toUpperCase()} – LỚP: ${config.grade.toUpperCase()}`,
    `Thời gian làm bài: ${config.durationMinutes} phút (không kể thời gian phát đề)`,
  ];

  if (examCode) {
    rightLines.push(`MÃ ĐỀ THI: ${examCode}`);
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_TABLE_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 45, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: leftItems.map(
              (item) =>
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: item.text,
                      font: FONT_FAMILY,
                      size: BODY_FONT_SIZE,
                      bold: item.bold,
                      italics: item.italic,
                    }),
                  ],
                })
            ),
          }),
          new TableCell({
            width: { size: 55, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: rightLines.map(
              (line, i) =>
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: line,
                      font: FONT_FAMILY,
                      size: BODY_FONT_SIZE,
                      bold: i === 0 || line.startsWith('MÃ ĐỀ THI'),
                      italics: line.startsWith('Thời gian làm bài'),
                    }),
                  ],
                })
            ),
          }),
        ],
      }),
    ],
  });
}

/**
 * Phần đầu cho Ma trận và Bản đặc tả:
 * - Bên Trái: Tên trường và Tổ chuyên môn
 * - Bên Phải: Quốc hiệu và Tiêu ngữ Việt Nam
 */
export function buildMatrixAndSpecHeaderTable(config: ExamConfig): Table {
  const leftLines: { text: string; bold: boolean }[] = [];
  if (config.governingBody) {
    leftLines.push({ text: config.governingBody.toUpperCase(), bold: false });
  }
  leftLines.push({ text: config.schoolName.toUpperCase(), bold: true });
  leftLines.push({ text: config.departmentName.toUpperCase(), bold: true });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_TABLE_BORDERS,
    rows: [
      new TableRow({
        children: [
          // Bên trái: Tên trường và tổ chuyên môn
          new TableCell({
            width: { size: 45, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: [
              ...leftLines.map(
                (item) =>
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: item.text,
                        font: FONT_FAMILY,
                        size: BODY_FONT_SIZE,
                        bold: item.bold,
                      }),
                    ],
                  })
              ),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '------------------',
                    font: FONT_FAMILY,
                    size: TABLE_FONT_SIZE,
                    color: '555555',
                  }),
                ],
              }),
            ],
          }),
          // Bên phải: Quốc hiệu và tiêu ngữ Việt Nam
          new TableCell({
            width: { size: 55, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
                    font: FONT_FAMILY,
                    size: BODY_FONT_SIZE,
                    bold: true,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Độc lập - Tự do - Hạnh phúc',
                    font: FONT_FAMILY,
                    size: BODY_FONT_SIZE,
                    bold: true,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '----------------------------------',
                    font: FONT_FAMILY,
                    size: TABLE_FONT_SIZE,
                    color: '555555',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/**
 * Phía cuối Ma trận và Bản đặc tả theo trình tự chuẩn:
 * 1. DUYỆT CỦA BGH
 * 2. DUYỆT CỦA TỔ CHUYÊN MÔN
 * 3. GIÁO VIÊN RA ĐỀ
 */
export function buildMatrixAndSpecSignaturesTable(config: ExamConfig): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_TABLE_BORDERS,
    rows: [
      // Dòng ngày tháng năm phía trên góc phải
      new TableRow({
        children: [
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: [new Paragraph({ text: '' })],
          }),
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: [new Paragraph({ text: '' })],
          }),
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '......, ngày ..... tháng ..... năm 202...',
                    font: FONT_FAMILY,
                    size: TABLE_FONT_SIZE,
                    italics: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      // Dòng 3 chức danh ký duyệt theo thứ tự (không dòng kẻ - no border)
      new TableRow({
        children: [
          // 1. BAN GIÁM HIỆU
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'BAN GIÁM HIỆU',
                    font: FONT_FAMILY,
                    size: BODY_FONT_SIZE,
                    bold: true,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '(Ký và ghi rõ họ tên)',
                    font: FONT_FAMILY,
                    size: TABLE_FONT_SIZE,
                    italics: true,
                  }),
                ],
              }),
              new Paragraph({ text: '' }),
              new Paragraph({ text: '' }),
              new Paragraph({ text: '' }),
              new Paragraph({ text: '' }),
            ],
          }),
          // 2. TỔ TRƯỞNG CHUYÊN MÔN
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'TỔ TRƯỞNG CHUYÊN MÔN',
                    font: FONT_FAMILY,
                    size: BODY_FONT_SIZE,
                    bold: true,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '(Ký và ghi rõ họ tên)',
                    font: FONT_FAMILY,
                    size: TABLE_FONT_SIZE,
                    italics: true,
                  }),
                ],
              }),
              new Paragraph({ text: '' }),
              new Paragraph({ text: '' }),
              new Paragraph({ text: '' }),
              new Paragraph({ text: '' }),
            ],
          }),
          // 3. NGƯỜI RA ĐỀ
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'NGƯỜI RA ĐỀ',
                    font: FONT_FAMILY,
                    size: BODY_FONT_SIZE,
                    bold: true,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '(Ký và ghi rõ họ tên)',
                    font: FONT_FAMILY,
                    size: TABLE_FONT_SIZE,
                    italics: true,
                  }),
                ],
              }),
              new Paragraph({ text: '' }),
              new Paragraph({ text: '' }),
              new Paragraph({ text: '' }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: config.teacherName || '',
                    font: FONT_FAMILY,
                    size: BODY_FONT_SIZE,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

// =========================================================================
// 1. MA TRẬN ĐỀ KIỂM TRA (Landscape - 19 Cột chuẩn MT_a7f1f0e8.png)
// =========================================================================
export function buildMatrixTable(matrix: MatrixItem[], structure?: ExamStructure): Table {
  const maxScore = getStructureMaxScore(structure);
  const matrixRows: TableRow[] = [
    // Header Row 1
    new TableRow({
      tableHeader: true,
      children: [
        createCell('TT', AlignmentType.CENTER, true, 3.5, 4),
        createCell('Chủ đề/Chương', AlignmentType.CENTER, true, 13, 4),
        createCell('Nội dung/đơn vị kiến thức', AlignmentType.CENTER, true, 16.5, 4),
        createCell('Mức độ đánh giá', AlignmentType.CENTER, true, 44, undefined, 12),
        createCell('Tổng', AlignmentType.CENTER, true, 14, 3, 3),
        createCell('Tỉ lệ % điểm', AlignmentType.CENTER, true, 9, 4),
      ],
    }),
    // Header Row 2
    new TableRow({
      tableHeader: true,
      children: [
        createCell('TNKQ', AlignmentType.CENTER, true, 33, undefined, 9),
        createCell('Tự luận', AlignmentType.CENTER, true, 11, 2, 3),
      ],
    }),
    // Header Row 3
    new TableRow({
      tableHeader: true,
      children: [
        createCell('Nhiều lựa chọn', AlignmentType.CENTER, true, 11, undefined, 3, TABLE_FONT_SIZE, true),
        createCell('“Đúng – Sai”', AlignmentType.CENTER, true, 11, undefined, 3, TABLE_FONT_SIZE, true),
        createCell('Trả lời ngắn', AlignmentType.CENTER, true, 11, undefined, 3, TABLE_FONT_SIZE, true),
      ],
    }),
    // Header Row 4: Levels
    new TableRow({
      tableHeader: true,
      children: [
        // Nhiều lựa chọn
        createCell('Biết', AlignmentType.CENTER, true, 3.6),
        createCell('Hiểu', AlignmentType.CENTER, true, 3.6),
        createCell('Vận dụng', AlignmentType.CENTER, true, 3.8),
        // Đúng - Sai
        createCell('Biết', AlignmentType.CENTER, true, 3.6),
        createCell('Hiểu', AlignmentType.CENTER, true, 3.6),
        createCell('Vận dụng', AlignmentType.CENTER, true, 3.8),
        // Trả lời ngắn
        createCell('Biết', AlignmentType.CENTER, true, 3.6),
        createCell('Hiểu', AlignmentType.CENTER, true, 3.6),
        createCell('Vận dụng', AlignmentType.CENTER, true, 3.8),
        // Tự luận
        createCell('Biết', AlignmentType.CENTER, true, 3.6),
        createCell('Hiểu', AlignmentType.CENTER, true, 3.6),
        createCell('Vận dụng', AlignmentType.CENTER, true, 3.8),
        // Tổng
        createCell('Biết', AlignmentType.CENTER, true, 4.5),
        createCell('Hiểu', AlignmentType.CENTER, true, 4.5),
        createCell('Vận dụng', AlignmentType.CENTER, true, 5),
      ],
    }),
  ];

  // Group items by topic to merge TT and Topic cells if consecutive
  const topicGroups: { topic: string; items: MatrixItem[] }[] = [];
  matrix.forEach((m) => {
    const lastGroup = topicGroups[topicGroups.length - 1];
    if (lastGroup && lastGroup.topic === m.topic) {
      lastGroup.items.push(m);
    } else {
      topicGroups.push({ topic: m.topic, items: [m] });
    }
  });

  const totals = {
    mcRec: 0, mcComp: 0, mcApp: 0,
    tfRec: 0, tfComp: 0, tfApp: 0,
    saRec: 0, saComp: 0, saApp: 0,
    esRec: 0, esComp: 0, esApp: 0,
    score: 0,
  };

  topicGroups.forEach((group, gIdx) => {
    group.items.forEach((m, itemIdx) => {
      const isFirst = itemIdx === 0;

      totals.mcRec += m.multipleChoice.recognition || 0;
      totals.mcComp += m.multipleChoice.comprehension || 0;
      totals.mcApp += m.multipleChoice.application || 0;

      totals.tfRec += m.trueFalse.recognition || 0;
      totals.tfComp += m.trueFalse.comprehension || 0;
      totals.tfApp += m.trueFalse.application || 0;

      totals.saRec += m.shortAnswer.recognition || 0;
      totals.saComp += m.shortAnswer.comprehension || 0;
      totals.saApp += m.shortAnswer.application || 0;

      totals.esRec += m.essay.recognition || 0;
      totals.esComp += m.essay.comprehension || 0;
      totals.esApp += m.essay.application || 0;

      totals.score += m.score || 0;

      const rowBiet =
        (m.multipleChoice.recognition || 0) +
        (m.trueFalse.recognition || 0) +
        (m.shortAnswer.recognition || 0) +
        (m.essay.recognition || 0);

      const rowHieu =
        (m.multipleChoice.comprehension || 0) +
        (m.trueFalse.comprehension || 0) +
        (m.shortAnswer.comprehension || 0) +
        (m.essay.comprehension || 0);

      const rowVD =
        (m.multipleChoice.application || 0) +
        (m.trueFalse.application || 0) +
        (m.shortAnswer.application || 0) +
        (m.essay.application || 0);

      const cells: TableCell[] = [];

      if (isFirst) {
        cells.push(createCell(String(gIdx + 1), AlignmentType.CENTER, false, 3.5, group.items.length));
        cells.push(createCell(group.topic, AlignmentType.LEFT, true, 13, group.items.length));
      }

      cells.push(createCell(m.knowledgeUnit, AlignmentType.LEFT, false, 16.5));

      // MC
      cells.push(createCell(m.multipleChoice.recognition ? String(m.multipleChoice.recognition) : '', AlignmentType.CENTER, false, 3.6));
      cells.push(createCell(m.multipleChoice.comprehension ? String(m.multipleChoice.comprehension) : '', AlignmentType.CENTER, false, 3.6));
      cells.push(createCell(m.multipleChoice.application ? String(m.multipleChoice.application) : '', AlignmentType.CENTER, false, 3.8));

      // TF
      cells.push(createCell(m.trueFalse.recognition ? String(m.trueFalse.recognition) : '', AlignmentType.CENTER, false, 3.6));
      cells.push(createCell(m.trueFalse.comprehension ? String(m.trueFalse.comprehension * 4) : '', AlignmentType.CENTER, false, 3.6));
      cells.push(createCell(m.trueFalse.application ? String(m.trueFalse.application) : '', AlignmentType.CENTER, false, 3.8));

      // SA
      cells.push(createCell(m.shortAnswer.recognition ? String(m.shortAnswer.recognition) : '', AlignmentType.CENTER, false, 3.6));
      cells.push(createCell(m.shortAnswer.comprehension ? String(m.shortAnswer.comprehension) : '', AlignmentType.CENTER, false, 3.6));
      cells.push(createCell(m.shortAnswer.application ? String(m.shortAnswer.application) : '', AlignmentType.CENTER, false, 3.8));

      // Essay
      cells.push(createCell(m.essay.recognition ? String(m.essay.recognition) : '', AlignmentType.CENTER, false, 3.6));
      cells.push(createCell(m.essay.comprehension ? String(m.essay.comprehension) : '', AlignmentType.CENTER, false, 3.6));
      cells.push(createCell(m.essay.application ? String(m.essay.application) : '', AlignmentType.CENTER, false, 3.8));

      // Tổng: Biết, Hiểu, Vận dụng
      cells.push(createCell(rowBiet > 0 ? String(rowBiet) : '', AlignmentType.CENTER, true, 4.5));
      cells.push(createCell(rowHieu > 0 ? String(rowHieu) : '', AlignmentType.CENTER, true, 4.5));
      cells.push(createCell(rowVD > 0 ? String(rowVD) : '', AlignmentType.CENTER, true, 5));

      // Tỉ lệ % điểm
      cells.push(createCell(`${m.percentage ?? (maxScore > 0 ? Math.round((m.score / maxScore) * 100) : 0)}`, AlignmentType.CENTER, true, 9));

      matrixRows.push(new TableRow({ children: cells }));
    });
  });

  const totalBietQ = totals.mcRec + totals.tfRec + totals.saRec + totals.esRec;
  const totalHieuQ = totals.mcComp + totals.tfComp + totals.saComp + totals.esComp;
  const totalVDQ = totals.mcApp + totals.tfApp + totals.saApp + totals.esApp;

  const mcScore = structure?.multipleChoice?.score ?? 3.0;
  const tfScore = structure?.trueFalse?.score ?? 2.0;
  const saScore = structure?.shortAnswer?.score ?? 2.0;
  const esScore = structure?.essay?.score ?? 3.0;

  const bietScore = structure?.summary?.recognitionScore ?? 4.0;
  const hieuScore = structure?.summary?.comprehensionScore ?? 3.0;
  const vdScore = structure?.summary?.applicationScore ?? 3.0;

  const mcPct = maxScore > 0 ? Math.round((mcScore / maxScore) * 100) : 0;
  const tfPct = maxScore > 0 ? Math.round((tfScore / maxScore) * 100) : 0;
  const saPct = maxScore > 0 ? Math.round((saScore / maxScore) * 100) : 0;
  const esPct = maxScore > 0 ? Math.round((esScore / maxScore) * 100) : 0;

  const bietPct = structure?.summary?.recognitionPercent ?? 40;
  const hieuPct = structure?.summary?.comprehensionPercent ?? 30;
  const ydPct = structure?.summary?.applicationPercent ?? 30;

  // FOOTER ROW 1: Tổng số câu
  matrixRows.push(
    new TableRow({
      children: [
        createCell('', AlignmentType.CENTER, true, 16.5, undefined, 2),
        createCell('Tổng số câu', AlignmentType.CENTER, true, 16.5),
        createCell(totals.mcRec ? String(totals.mcRec) : '', AlignmentType.CENTER, true, 3.6),
        createCell(totals.mcComp ? String(totals.mcComp) : '', AlignmentType.CENTER, true, 3.6),
        createCell(totals.mcApp ? String(totals.mcApp) : '', AlignmentType.CENTER, true, 3.8),
        createCell(totals.tfRec ? String(totals.tfRec) : '', AlignmentType.CENTER, true, 3.6),
        createCell(totals.tfComp ? String(totals.tfComp) : '', AlignmentType.CENTER, true, 3.6),
        createCell(totals.tfApp ? String(totals.tfApp) : '', AlignmentType.CENTER, true, 3.8),
        createCell(totals.saRec ? String(totals.saRec) : '', AlignmentType.CENTER, true, 3.6),
        createCell(totals.saComp ? String(totals.saComp) : '', AlignmentType.CENTER, true, 3.6),
        createCell(totals.saApp ? String(totals.saApp) : '', AlignmentType.CENTER, true, 3.8),
        createCell(totals.esRec ? String(totals.esRec) : '', AlignmentType.CENTER, true, 3.6),
        createCell(totals.esComp ? String(totals.esComp) : '', AlignmentType.CENTER, true, 3.6),
        createCell(totals.esApp ? String(totals.esApp) : '', AlignmentType.CENTER, true, 3.8),
        createCell(String(totalBietQ), AlignmentType.CENTER, true, 4.5),
        createCell(String(totalHieuQ), AlignmentType.CENTER, true, 4.5),
        createCell(String(totalVDQ), AlignmentType.CENTER, true, 5),
        createCell('', AlignmentType.CENTER, true, 9),
      ],
    })
  );

  // FOOTER ROW 2: Tổng số điểm
  matrixRows.push(
    new TableRow({
      children: [
        createCell('', AlignmentType.CENTER, true, 16.5, undefined, 2),
        createCell('Tổng số điểm', AlignmentType.CENTER, true, 16.5),
        createCell(mcScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 11, undefined, 3),
        createCell(tfScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 11, undefined, 3),
        createCell(saScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 11, undefined, 3),
        createCell(esScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 11, undefined, 3),
        createCell(bietScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 4.5),
        createCell(hieuScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 4.5),
        createCell(vdScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 5),
        createCell('', AlignmentType.CENTER, true, 9),
      ],
    })
  );

  // FOOTER ROW 3: Tỉ lệ %
  matrixRows.push(
    new TableRow({
      children: [
        createCell('', AlignmentType.CENTER, true, 16.5, undefined, 2),
        createCell('Tỉ lệ %', AlignmentType.CENTER, true, 16.5),
        createCell(String(mcPct), AlignmentType.CENTER, true, 11, undefined, 3),
        createCell(String(tfPct), AlignmentType.CENTER, true, 11, undefined, 3),
        createCell(String(saPct), AlignmentType.CENTER, true, 11, undefined, 3),
        createCell(String(esPct), AlignmentType.CENTER, true, 11, undefined, 3),
        createCell(String(bietPct), AlignmentType.CENTER, true, 4.5),
        createCell(String(hieuPct), AlignmentType.CENTER, true, 4.5),
        createCell(String(ydPct), AlignmentType.CENTER, true, 5),
        createCell('', AlignmentType.CENTER, true, 9),
      ],
    })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: matrixRows,
  });
}

export async function exportMatrixToWord(
  config: ExamConfig,
  matrix: MatrixItem[],
  structure?: ExamStructure
): Promise<Blob> {
  const headerTable = buildMatrixAndSpecHeaderTable(config);
  const table = buildMatrixTable(matrix, structure);
  const signaturesTable = buildMatrixAndSpecSignaturesTable(config);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
          },
        },
        children: [
          headerTable,
          new Paragraph({ text: '' }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: '1. MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ',
                font: FONT_FAMILY,
                size: TITLE_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Môn: ${getOfficialExamSubjectName(config.subject).toUpperCase()} – Khối: ${config.grade.toUpperCase()} | Kì kiểm tra: ${config.examType} | Năm học: ${config.schoolYear}`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
                italics: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Thời gian làm bài: ${config.durationMinutes} phút | Tổng điểm: ${formatScoreComma(getStructureMaxScore(structure))} điểm`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          table,
          new Paragraph({ text: '' }),
          signaturesTable,
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

// =========================================================================
// 2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA (Landscape - 16 Cột chuẩn BDT_0e9b4f75.png)
// =========================================================================
export function buildSpecificationTable(
  specification: SpecificationItem[],
  structure?: ExamStructure
): Table {
  const specRows: TableRow[] = [
    // Header Row 1
    new TableRow({
      tableHeader: true,
      children: [
        createCell('TT', AlignmentType.CENTER, true, 4, 4),
        createCell('Chủ đề/Chương', AlignmentType.CENTER, true, 13, 4),
        createCell('Nội dung/đơn vị kiến thức', AlignmentType.CENTER, true, 16, 4),
        createCell('Yêu cầu cần đạt', AlignmentType.CENTER, true, 27, 4),
        createCell('Số câu hỏi ở các mức độ đánh giá', AlignmentType.CENTER, true, 40, undefined, 12),
      ],
    }),
    // Header Row 2
    new TableRow({
      tableHeader: true,
      children: [
        createCell('TNKQ', AlignmentType.CENTER, true, 30, undefined, 9),
        createCell('Tự luận', AlignmentType.CENTER, true, 10, 2, 3),
      ],
    }),
    // Header Row 3
    new TableRow({
      tableHeader: true,
      children: [
        createCell('Nhiều lựa chọn', AlignmentType.CENTER, true, 10, undefined, 3, TABLE_FONT_SIZE, true),
        createCell('“Đúng – Sai”', AlignmentType.CENTER, true, 10, undefined, 3, TABLE_FONT_SIZE, true),
        createCell('Trả lời ngắn', AlignmentType.CENTER, true, 10, undefined, 3, TABLE_FONT_SIZE, true),
      ],
    }),
    // Header Row 4: Levels
    new TableRow({
      tableHeader: true,
      children: [
        // Nhiều lựa chọn
        createCell('Biết', AlignmentType.CENTER, true, 3.33),
        createCell('Hiểu', AlignmentType.CENTER, true, 3.33),
        createCell('Vận dụng', AlignmentType.CENTER, true, 3.34),
        // Đúng - Sai
        createCell('Biết', AlignmentType.CENTER, true, 3.33),
        createCell('Hiểu', AlignmentType.CENTER, true, 3.33),
        createCell('Vận dụng', AlignmentType.CENTER, true, 3.34),
        // Trả lời ngắn
        createCell('Biết', AlignmentType.CENTER, true, 3.33),
        createCell('Hiểu', AlignmentType.CENTER, true, 3.33),
        createCell('Vận dụng', AlignmentType.CENTER, true, 3.34),
        // Tự luận
        createCell('Biết', AlignmentType.CENTER, true, 3.33),
        createCell('Hiểu', AlignmentType.CENTER, true, 3.33),
        createCell('Vận dụng', AlignmentType.CENTER, true, 3.34),
      ],
    }),
  ];

  const totals = {
    mcRec: 0, mcComp: 0, mcApp: 0,
    tfRec: 0, tfComp: 0, tfApp: 0,
    saRec: 0, saComp: 0, saApp: 0,
    esRec: 0, esComp: 0, esApp: 0,
  };

  // Group specification items by topic to handle rowSpan cleanly
  const topicGroups: { topic: string; items: SpecificationItem[] }[] = [];
  specification.forEach((s) => {
    const lastGroup = topicGroups[topicGroups.length - 1];
    if (lastGroup && lastGroup.topic === s.topic) {
      lastGroup.items.push(s);
    } else {
      topicGroups.push({ topic: s.topic, items: [s] });
    }
  });

  topicGroups.forEach((group, gIdx) => {
    const topicRowSpan = group.items.length * 3;

    group.items.forEach((s, itemIdx) => {
      const isFirstInTopic = itemIdx === 0;

      const qd = s.questionDistribution || {
        multipleChoice: { recognition: 0, comprehension: 0, application: 0 },
        trueFalse: { recognition: 0, comprehension: 0, application: 0 },
        shortAnswer: { recognition: 0, comprehension: 0, application: 0 },
        essay: { recognition: 0, comprehension: 0, application: 0 },
      };

      totals.mcRec += qd.multipleChoice?.recognition || 0;
      totals.mcComp += qd.multipleChoice?.comprehension || 0;
      totals.mcApp += qd.multipleChoice?.application || 0;

      totals.tfRec += qd.trueFalse?.recognition || 0;
      totals.tfComp += qd.trueFalse?.comprehension || 0;
      totals.tfApp += qd.trueFalse?.application || 0;

      totals.saRec += qd.shortAnswer?.recognition || 0;
      totals.saComp += qd.shortAnswer?.comprehension || 0;
      totals.saApp += qd.shortAnswer?.application || 0;

      totals.esRec += qd.essay?.recognition || 0;
      totals.esComp += qd.essay?.comprehension || 0;
      totals.esApp += qd.essay?.application || 0;

      const bietText =
        s.recognitionDescription && s.recognitionDescription.length > 0
          ? s.recognitionDescription.join('; ')
          : s.learningOutcomes?.[0] || 'Nhận biết các kiến thức, khái niệm trọng tâm';

      const hieuText =
        s.comprehensionDescription && s.comprehensionDescription.length > 0
          ? s.comprehensionDescription.join('; ')
          : s.learningOutcomes?.[1] || 'Hiểu và giải thích các nội dung, hiện tượng';

      const vdText =
        s.applicationDescription && s.applicationDescription.length > 0
          ? s.applicationDescription.join('; ')
          : s.learningOutcomes?.[2] || 'Vận dụng kiến thức vào thực tiễn';

      // Sub-row 1: Biết
      const row1Cells: TableCell[] = [];
      if (isFirstInTopic) {
        row1Cells.push(createCell(String(gIdx + 1), AlignmentType.CENTER, false, 4, topicRowSpan));
        row1Cells.push(createCell(group.topic, AlignmentType.LEFT, true, 13, topicRowSpan));
      }
      row1Cells.push(createCell(s.knowledgeUnit, AlignmentType.LEFT, false, 16, 3));
      row1Cells.push(createCell(`- Biết:\n${bietText}`, AlignmentType.LEFT, false, 27));

      // 12 columns for Biết
      row1Cells.push(createCell(qd.multipleChoice?.recognition ? String(qd.multipleChoice.recognition) : '', AlignmentType.CENTER, false, 3.33));
      row1Cells.push(createCell('', AlignmentType.CENTER, false, 3.33));
      row1Cells.push(createCell('', AlignmentType.CENTER, false, 3.34));

      row1Cells.push(createCell(qd.trueFalse?.recognition ? String(qd.trueFalse.recognition) : '', AlignmentType.CENTER, false, 3.33));
      row1Cells.push(createCell('', AlignmentType.CENTER, false, 3.33));
      row1Cells.push(createCell('', AlignmentType.CENTER, false, 3.34));

      row1Cells.push(createCell(qd.shortAnswer?.recognition ? String(qd.shortAnswer.recognition) : '', AlignmentType.CENTER, false, 3.33));
      row1Cells.push(createCell('', AlignmentType.CENTER, false, 3.33));
      row1Cells.push(createCell('', AlignmentType.CENTER, false, 3.34));

      row1Cells.push(createCell(qd.essay?.recognition ? String(qd.essay.recognition) : '', AlignmentType.CENTER, false, 3.33));
      row1Cells.push(createCell('', AlignmentType.CENTER, false, 3.33));
      row1Cells.push(createCell('', AlignmentType.CENTER, false, 3.34));

      specRows.push(new TableRow({ children: row1Cells }));

      // Sub-row 2: Hiểu
      specRows.push(
        new TableRow({
          children: [
            createCell(`- Hiểu:\n${hieuText}`, AlignmentType.LEFT, false, 27),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell(qd.multipleChoice?.comprehension ? String(qd.multipleChoice.comprehension) : '', AlignmentType.CENTER, false, 3.33),
            createCell('', AlignmentType.CENTER, false, 3.34),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell(qd.trueFalse?.comprehension ? String(qd.trueFalse.comprehension * 4) : '', AlignmentType.CENTER, false, 3.33),
            createCell('', AlignmentType.CENTER, false, 3.34),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell(qd.shortAnswer?.comprehension ? String(qd.shortAnswer.comprehension) : '', AlignmentType.CENTER, false, 3.33),
            createCell('', AlignmentType.CENTER, false, 3.34),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell(qd.essay?.comprehension ? String(qd.essay.comprehension) : '', AlignmentType.CENTER, false, 3.33),
            createCell('', AlignmentType.CENTER, false, 3.34),
          ],
        })
      );

      // Sub-row 3: Vận dụng
      specRows.push(
        new TableRow({
          children: [
            createCell(`- VD:\n${vdText}`, AlignmentType.LEFT, false, 27),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell(qd.multipleChoice?.application ? String(qd.multipleChoice.application) : '', AlignmentType.CENTER, false, 3.34),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell(qd.trueFalse?.application ? String(qd.trueFalse.application) : '', AlignmentType.CENTER, false, 3.34),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell(qd.shortAnswer?.application ? String(qd.shortAnswer.application) : '', AlignmentType.CENTER, false, 3.34),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell('', AlignmentType.CENTER, false, 3.33),
            createCell(qd.essay?.application ? String(qd.essay.application) : '', AlignmentType.CENTER, false, 3.34),
          ],
        })
      );
    });
  });

  const maxScore = getStructureMaxScore(structure);
  const mcScore = structure?.multipleChoice?.score ?? 3.0;
  const tfScore = structure?.trueFalse?.score ?? 2.0;
  const saScore = structure?.shortAnswer?.score ?? 2.0;
  const esScore = structure?.essay?.score ?? 3.0;

  const mcPct = maxScore > 0 ? Math.round((mcScore / maxScore) * 100) : 0;
  const tfPct = maxScore > 0 ? Math.round((tfScore / maxScore) * 100) : 0;
  const saPct = maxScore > 0 ? Math.round((saScore / maxScore) * 100) : 0;
  const esPct = maxScore > 0 ? Math.round((esScore / maxScore) * 100) : 0;

  // FOOTER ROW 1: Tổng số câu
  specRows.push(
    new TableRow({
      children: [
        createCell('', AlignmentType.CENTER, true, 33, undefined, 3),
        createCell('Tổng số câu', AlignmentType.CENTER, true, 27),
        createCell(totals.mcRec ? String(totals.mcRec) : '', AlignmentType.CENTER, true, 3.33),
        createCell(totals.mcComp ? String(totals.mcComp) : '', AlignmentType.CENTER, true, 3.33),
        createCell(totals.mcApp ? String(totals.mcApp) : '', AlignmentType.CENTER, true, 3.34),
        createCell(totals.tfRec ? String(totals.tfRec) : '', AlignmentType.CENTER, true, 3.33),
        createCell(totals.tfComp ? String(totals.tfComp) : '', AlignmentType.CENTER, true, 3.33),
        createCell(totals.tfApp ? String(totals.tfApp) : '', AlignmentType.CENTER, true, 3.34),
        createCell(totals.saRec ? String(totals.saRec) : '', AlignmentType.CENTER, true, 3.33),
        createCell(totals.saComp ? String(totals.saComp) : '', AlignmentType.CENTER, true, 3.33),
        createCell(totals.saApp ? String(totals.saApp) : '', AlignmentType.CENTER, true, 3.34),
        createCell(totals.esRec ? String(totals.esRec) : '', AlignmentType.CENTER, true, 3.33),
        createCell(totals.esComp ? String(totals.esComp) : '', AlignmentType.CENTER, true, 3.33),
        createCell(totals.esApp ? String(totals.esApp) : '', AlignmentType.CENTER, true, 3.34),
      ],
    })
  );

  // FOOTER ROW 2: Tổng số điểm
  specRows.push(
    new TableRow({
      children: [
        createCell('', AlignmentType.CENTER, true, 33, undefined, 3),
        createCell('Tổng số điểm', AlignmentType.CENTER, true, 27),
        createCell(mcScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 10, undefined, 3),
        createCell(tfScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 10, undefined, 3),
        createCell(saScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 10, undefined, 3),
        createCell(esScore.toFixed(1).replace('.', ','), AlignmentType.CENTER, true, 10, undefined, 3),
      ],
    })
  );

  // FOOTER ROW 3: Tỉ lệ %
  specRows.push(
    new TableRow({
      children: [
        createCell('', AlignmentType.CENTER, true, 33, undefined, 3),
        createCell('Tỉ lệ %', AlignmentType.CENTER, true, 27),
        createCell(String(mcPct), AlignmentType.CENTER, true, 10, undefined, 3),
        createCell(String(tfPct), AlignmentType.CENTER, true, 10, undefined, 3),
        createCell(String(saPct), AlignmentType.CENTER, true, 10, undefined, 3),
        createCell(String(esPct), AlignmentType.CENTER, true, 10, undefined, 3),
      ],
    })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: specRows,
  });
}

export async function exportSpecificationToWord(
  config: ExamConfig,
  specification: SpecificationItem[],
  structure?: ExamStructure
): Promise<Blob> {
  const headerTable = buildMatrixAndSpecHeaderTable(config);
  const table = buildSpecificationTable(specification, structure);
  const signaturesTable = buildMatrixAndSpecSignaturesTable(config);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
          },
        },
        children: [
          headerTable,
          new Paragraph({ text: '' }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: '2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA ĐỊNH KÌ',
                font: FONT_FAMILY,
                size: TITLE_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Môn: ${getOfficialExamSubjectName(config.subject).toUpperCase()} – Khối: ${config.grade.toUpperCase()} | Kì kiểm tra: ${config.examType} | Năm học: ${config.schoolYear}`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
                italics: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Thời gian làm bài: ${config.durationMinutes} phút`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          table,
          new Paragraph({ text: '' }),
          signaturesTable,
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

// =========================================================================
// 3. ĐỀ KIỂM TRA HỌC SINH (Portrait)
// =========================================================================
function buildStudentExamParagraphs(
  questions: (Question | VersionQuestion)[],
  examCode = '101'
): Paragraph[] {
  const paragraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      children: [
        new TextRun({
          text: 'Họ và tên thí sinh: .............................................................. Lớp: ............. SBD: ............',
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: '' }),
  ];

  const mcQuestions = questions.filter((q) => q.type === 'MULTIPLE_CHOICE');
  const tfQuestions = questions.filter((q) => q.type === 'TRUE_FALSE');
  const saQuestions = questions.filter((q) => q.type === 'SHORT_ANSWER');
  const essayQuestions = questions.filter((q) => q.type === 'ESSAY');

  const hasShortAnswer = saQuestions.length > 0;
  const essayPartTitle = hasShortAnswer ? 'PHẦN IV. TỰ LUẬN' : 'PHẦN III. TỰ LUẬN';

  // Part I: MC
  if (mcQuestions.length > 0) {
    paragraphs.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [
          new TextRun({
            text: 'PHẦN I. CÂU TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN',
            font: FONT_FAMILY,
            bold: true,
            size: HEADER_FONT_SIZE,
          }),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: `Thí sinh trả lời từ câu 1 đến câu ${mcQuestions.length}. Mỗi câu hỏi chỉ chọn một phương án chính xác nhất.`,
            font: FONT_FAMILY,
            italics: true,
            size: BODY_FONT_SIZE,
          }),
        ],
      }),
      new Paragraph({ text: '' })
    );

    mcQuestions.forEach((q) => {
      const order = 'versionOrder' in q ? q.versionOrder : q.order;
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Câu ${order}: `,
              font: FONT_FAMILY,
              bold: true,
              size: BODY_FONT_SIZE,
            }),
            new TextRun({
              text: q.content,
              font: FONT_FAMILY,
              size: BODY_FONT_SIZE,
            }),
          ],
        })
      );

      // Options
      if ('options' in q && q.options) {
        q.options.forEach((opt: any) => {
          const optText = typeof opt === 'string' ? opt : `${opt.label}. ${opt.text}`;
          paragraphs.push(
            new Paragraph({
              indent: { left: 720 },
              children: [
                new TextRun({
                  text: optText,
                  font: FONT_FAMILY,
                  size: BODY_FONT_SIZE,
                }),
              ],
            })
          );
        });
      }
      paragraphs.push(new Paragraph({ text: '' }));
    });
  }

  // Part II: TF
  if (tfQuestions.length > 0) {
    paragraphs.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [
          new TextRun({
            text: 'PHẦN II. CÂU TRẮC NGHIỆM ĐÚNG / SAI',
            font: FONT_FAMILY,
            bold: true,
            size: HEADER_FONT_SIZE,
          }),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: 'Thí sinh trả lời từng ý a), b), c), d) ở mỗi câu. Chọn Đúng (Đ) hoặc Sai (S).',
            font: FONT_FAMILY,
            italics: true,
            size: BODY_FONT_SIZE,
          }),
        ],
      }),
      new Paragraph({ text: '' })
    );

    tfQuestions.forEach((q) => {
      const order = 'versionOrder' in q ? q.versionOrder : q.order;
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Câu ${order}: `,
              font: FONT_FAMILY,
              bold: true,
              size: BODY_FONT_SIZE,
            }),
            new TextRun({
              text: q.content,
              font: FONT_FAMILY,
              size: BODY_FONT_SIZE,
            }),
          ],
        })
      );
      if (q.statements) {
        q.statements.forEach((st) => {
          paragraphs.push(
            new Paragraph({
              indent: { left: 720 },
              children: [
                new TextRun({
                  text: `${st.label}) ${st.text}`,
                  font: FONT_FAMILY,
                  size: BODY_FONT_SIZE,
                }),
              ],
            })
          );
        });
      }
      paragraphs.push(new Paragraph({ text: '' }));
    });
  }

  // Part III: Short Answer
  if (saQuestions.length > 0) {
    paragraphs.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [
          new TextRun({
            text: 'PHẦN III. CÂU TRẢ LỜI NGẮN',
            font: FONT_FAMILY,
            bold: true,
            size: HEADER_FONT_SIZE,
          }),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: 'Thí sinh điền kết quả ngắn gọn hoặc đáp số chính xác vào bài làm.',
            font: FONT_FAMILY,
            italics: true,
            size: BODY_FONT_SIZE,
          }),
        ],
      }),
      new Paragraph({ text: '' })
    );

    saQuestions.forEach((q) => {
      const order = 'versionOrder' in q ? q.versionOrder : q.order;
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Câu ${order}: `,
              font: FONT_FAMILY,
              bold: true,
              size: BODY_FONT_SIZE,
            }),
            new TextRun({
              text: q.content,
              font: FONT_FAMILY,
              size: BODY_FONT_SIZE,
            }),
          ],
        }),
        new Paragraph({ text: '' })
      );
    });
  }

  // Part IV (hoặc Part III nếu không có TL ngắn): Essay
  if (essayQuestions.length > 0) {
    paragraphs.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [
          new TextRun({
            text: essayPartTitle,
            font: FONT_FAMILY,
            bold: true,
            size: HEADER_FONT_SIZE,
          }),
        ],
      }),
      new Paragraph({ text: '' })
    );

    essayQuestions.forEach((q) => {
      const order = 'versionOrder' in q ? q.versionOrder : q.order;
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Câu ${order} (${q.score} điểm): `,
              font: FONT_FAMILY,
              bold: true,
              size: BODY_FONT_SIZE,
            }),
            new TextRun({
              text: q.content,
              font: FONT_FAMILY,
              size: BODY_FONT_SIZE,
            }),
          ],
        }),
        new Paragraph({ text: '' })
      );
    });
  }

  paragraphs.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: '---------- HẾT ----------',
          font: FONT_FAMILY,
          bold: true,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: '(Cán bộ coi thi không giải thích gì thêm)',
          font: FONT_FAMILY,
          italics: true,
          size: TABLE_FONT_SIZE,
        }),
      ],
    })
  );

  return paragraphs;
}

export async function exportStudentExamToWord(
  config: ExamConfig,
  questions: (Question | VersionQuestion)[],
  examCode = '101'
): Promise<Blob> {
  const headerTable = buildExamHeaderTable(config, examCode);
  const examParas = buildStudentExamParagraphs(questions, examCode);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.PORTRAIT },
            margin: { top: 1134, bottom: 1134, left: 1417, right: 1134 },
          },
        },
        children: [headerTable, new Paragraph({ text: '' }), ...examParas],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

// =========================================================================
// 4. ĐÁP ÁN & HƯỚNG DẪN CHẤM (Portrait)
// =========================================================================
function buildAnswerKeyParagraphsAndTables(
  config: ExamConfig,
  answers: (AnswerItem | VersionAnswer)[],
  examCode = '101',
  maxScoreOverride?: number
): (Paragraph | Table)[] {
  const computedTotal = Number(
    (answers || []).reduce((acc, a) => acc + (Number(a.score) || 0), 0).toFixed(2)
  );
  const totalLabel = formatScoreComma(maxScoreOverride || (computedTotal > 0 ? computedTotal : 10.0));

  const elements: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM ĐỀ KIỂM TRA (MÃ ĐỀ ${examCode})`,
          font: FONT_FAMILY,
          size: TITLE_FONT_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `MÔN: ${getOfficialExamSubjectName(config.subject).toUpperCase()} – LỚP: ${config.grade.toUpperCase()} (TỔNG: ${totalLabel} ĐIỂM)`,
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({ text: '' }),
  ];

  // Table for Multiple Choice, True/False, and Short Answer
  const tableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        createCell('Câu', AlignmentType.CENTER, true, 10),
        createCell('Dạng câu hỏi', AlignmentType.CENTER, true, 25),
        createCell('Mức độ', AlignmentType.CENTER, true, 15),
        createCell('Đáp án đúng / Nội dung', AlignmentType.LEFT, true, 35),
        createCell('Điểm', AlignmentType.CENTER, true, 15),
      ],
    }),
  ];

  answers.forEach((ans) => {
    const order = 'versionQuestionNumber' in ans ? ans.versionQuestionNumber : ans.order;
    const answerText =
      'answer' in ans
        ? Array.isArray(ans.answer)
          ? ans.answer.join(', ')
          : ans.answer
        : ans.answerKey || '';
    const typeLabel =
      ans.type === 'MULTIPLE_CHOICE'
        ? 'Nhiều lựa chọn'
        : ans.type === 'TRUE_FALSE'
        ? 'Đúng/Sai'
        : ans.type === 'SHORT_ANSWER'
        ? 'Trả lời ngắn'
        : 'Tự luận';

    tableRows.push(
      new TableRow({
        children: [
          createCell(`Câu ${order}`, AlignmentType.CENTER, true, 10),
          createCell(typeLabel, AlignmentType.CENTER, false, 25),
          createCell(ans.level, AlignmentType.CENTER, false, 15),
          createCell(String(answerText), AlignmentType.LEFT, false, 35),
          createCell(`${ans.score}đ`, AlignmentType.CENTER, true, 15),
        ],
      })
    );
  });

  const answerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: tableRows,
  });

  elements.push(answerTable);

  // Essay rubrics if any
  const essayAnswers = answers.filter((a) => a.type === 'ESSAY');
  const hasShortAnswerAnswers = answers.some((a) => a.type === 'SHORT_ANSWER');
  const essayRubricTitle = hasShortAnswerAnswers
    ? 'HƯỚNG DẪN CHẤM CHI TIẾT PHẦN IV - TỰ LUẬN'
    : 'HƯỚNG DẪN CHẤM CHI TIẾT PHẦN III - TỰ LUẬN';

  if (essayAnswers.length > 0) {
    elements.push(
      new Paragraph({ text: '' }),
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [
          new TextRun({
            text: essayRubricTitle,
            font: FONT_FAMILY,
            bold: true,
            size: HEADER_FONT_SIZE,
          }),
        ],
      })
    );

    essayAnswers.forEach((ans) => {
      const order = 'versionQuestionNumber' in ans ? ans.versionQuestionNumber : ans.order;
      const rubricItems = ans.rubric || [];

      elements.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Câu ${order} (${ans.score} điểm):`,
              font: FONT_FAMILY,
              bold: true,
              size: BODY_FONT_SIZE,
            }),
          ],
        })
      );

      if (rubricItems.length > 0) {
        const rubricRows: TableRow[] = [
          new TableRow({
            tableHeader: true,
            children: [
              createCell('Ý / Bước', AlignmentType.CENTER, true, 20),
              createCell('Nội dung yêu cầu cần đạt', AlignmentType.LEFT, true, 65),
              createCell('Điểm', AlignmentType.CENTER, true, 15),
            ],
          }),
        ];

        rubricItems.forEach((r) => {
          rubricRows.push(
            new TableRow({
              children: [
                createCell(r.step, AlignmentType.CENTER, false, 20),
                createCell(r.content, AlignmentType.LEFT, false, 65),
                createCell(`${r.score}đ`, AlignmentType.CENTER, true, 15),
              ],
            })
          );
        });

        elements.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: rubricRows,
          })
        );
      }
      elements.push(new Paragraph({ text: '' }));
    });
  }

  return elements;
}

export async function exportAnswerKeyToWord(
  config: ExamConfig,
  answers: (AnswerItem | VersionAnswer)[],
  examCode = '101',
  questions?: (Question | VersionQuestion)[]
): Promise<Blob> {
  const headerTable = buildExamHeaderTable(config, examCode);
  const elements = buildAnswerKeyParagraphsAndTables(config, answers, examCode);
  const signaturesTable = buildMatrixAndSpecSignaturesTable(config);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.PORTRAIT },
            margin: { top: 1134, bottom: 1134, left: 1417, right: 1134 },
          },
        },
        children: [
          headerTable,
          new Paragraph({ text: '' }),
          ...elements,
          new Paragraph({ text: '' }),
          signaturesTable,
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

// =========================================================================
// 5. BẢNG SO SÁNH ĐỐI CHIẾU CÁC MÃ ĐỀ (Portrait)
// =========================================================================
export async function exportVersionComparisonToWord(
  baseQuestions: Question[],
  versions: ExamVersion[],
  config: ExamConfig
): Promise<Blob> {
  const comparisonRows = buildVersionComparisonTable(baseQuestions, versions);

  const headerTable = buildExamHeaderTable(config);

  const versionsCount = Math.max(1, versions.length);

  const tableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        createCell('Câu gốc', AlignmentType.CENTER, true, 12),
        createCell('Đ/A gốc', AlignmentType.CENTER, true, 12),
        ...versions.map((v) =>
          createCell(`Mã ${v.code}`, AlignmentType.CENTER, true, Math.floor(76 / versionsCount))
        ),
      ],
    }),
  ];

  comparisonRows.forEach((row) => {
    tableRows.push(
      new TableRow({
        children: [
          createCell(`Câu ${row.originalOrder}`, AlignmentType.CENTER, true, 12),
          createCell(row.originalAnswer || '', AlignmentType.CENTER, false, 12),
          ...versions.map((v) => {
            const m = row.mappings[v.code];
            const text = m ? `Câu ${m.newOrder} (Đ/A: ${m.newAnswer})` : '--';
            return createCell(text, AlignmentType.CENTER, false, Math.floor(76 / versionsCount));
          }),
        ],
      })
    );
  });

  const comparisonTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: tableRows,
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.PORTRAIT },
            margin: { top: 1134, bottom: 1134, left: 1417, right: 1134 },
          },
        },
        children: [
          headerTable,
          new Paragraph({ text: '' }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: 'BẢNG ĐỐI CHIẾU THỨ TỰ CÂU HỎI & ĐÁP ÁN GIỮA CÁC MÃ ĐỀ THI',
                font: FONT_FAMILY,
                size: TITLE_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Môn: ${getOfficialExamSubjectName(config.subject).toUpperCase()} – Lớp: ${config.grade.toUpperCase()} | Kì kiểm tra: ${config.examType}`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
                italics: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          comparisonTable,
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

// =========================================================================
// 6. HỒ SƠ ĐỀ KIỂM TRA ĐẦY ĐỦ 4-TRONG-1 (FILE WORD GỘP TẤT CẢ 4 PHẦN)
// =========================================================================
export async function exportFullDossierCombinedDocx(
  project: ProjectState,
  examCode = '101'
): Promise<Blob> {
  const { examConfig, matrix, specification, questions, answers } = project;

  const matrixTable = buildMatrixTable(matrix, project.examStructure);
  const specTable = buildSpecificationTable(specification, project.examStructure);

  const targetVersion = project.examVersions?.find((v) => v.code === examCode);
  const questionsToExport = targetVersion ? targetVersion.questions : questions;
  const answersToExport = targetVersion ? targetVersion.answerKey : answers;

  const examHeader = buildExamHeaderTable(examConfig, examCode);
  const examParas = buildStudentExamParagraphs(questionsToExport, examCode);

  const answerHeader = buildExamHeaderTable(examConfig, examCode);
  const answerElements = buildAnswerKeyParagraphsAndTables(examConfig, answersToExport, examCode);

  const doc = new Document({
    sections: [
      // PHẦN I: MA TRẬN (Landscape)
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
          },
        },
        children: [
          buildMatrixAndSpecHeaderTable(examConfig),
          new Paragraph({ text: '' }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: '1. MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ',
                font: FONT_FAMILY,
                size: TITLE_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Môn: ${getOfficialExamSubjectName(examConfig.subject)} - ${examConfig.grade} | Năm học: ${examConfig.schoolYear} | Thời gian: ${examConfig.durationMinutes} phút`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
                italics: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          matrixTable,
          new Paragraph({ text: '' }),
          buildMatrixAndSpecSignaturesTable(examConfig),
        ],
      },
      // PHẦN II: BẢN ĐẶC TẢ (Landscape)
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
          },
        },
        children: [
          buildMatrixAndSpecHeaderTable(examConfig),
          new Paragraph({ text: '' }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: '2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA ĐỊNH KÌ',
                font: FONT_FAMILY,
                size: TITLE_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Môn: ${getOfficialExamSubjectName(examConfig.subject)} - ${examConfig.grade} | Năm học: ${examConfig.schoolYear}`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
                italics: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          specTable,
          new Paragraph({ text: '' }),
          buildMatrixAndSpecSignaturesTable(examConfig),
        ],
      },
      // PHẦN III: ĐỀ KIỂM TRA CHÍNH THỨC (Portrait)
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.PORTRAIT },
            margin: { top: 1134, bottom: 1134, left: 1417, right: 1134 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: '3. ĐỀ KIỂM TRA ĐỊNH KÌ',
                font: FONT_FAMILY,
                size: TITLE_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          examHeader,
          new Paragraph({ text: '' }),
          ...examParas,
        ],
      },
      // 4. ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM (Portrait)
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.PORTRAIT },
            margin: { top: 1134, bottom: 1134, left: 1417, right: 1134 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: '4. ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM ĐỀ KIỂM TRA',
                font: FONT_FAMILY,
                size: TITLE_FONT_SIZE,
                bold: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          answerHeader,
          new Paragraph({ text: '' }),
          ...answerElements,
          new Paragraph({ text: '' }),
          buildMatrixAndSpecSignaturesTable(examConfig),
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

// Alias for backwards compatibility
export const exportFullDossierToWord = exportFullDossierCombinedDocx;
export const exportExamToWord = exportFullDossierCombinedDocx;

// =========================================================================
// 6. XUẤT ĐỀ CƯƠNG ÔN TẬP KIỂM TRA (.DOCX)
// Chuẩn SGK Kết nối tri thức với cuộc sống & Công văn 7991/BGDĐT
// =========================================================================
export async function exportStudyGuideToWord(project: ProjectState): Promise<Blob> {
  const { examConfig, specification, questions, answers } = project;
  const officialSubject = getOfficialExamSubjectName(examConfig.subject);

  const headerTable = buildMatrixAndSpecHeaderTable(examConfig);
  const elements: (Paragraph | Table)[] = [];

  // Tiêu đề đề cương
  elements.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `ĐỀ CƯƠNG ÔN TẬP KIỂM TRA ${examConfig.examType.toUpperCase()}`,
          font: FONT_FAMILY,
          size: TITLE_FONT_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `NĂM HỌC ${examConfig.schoolYear} - MÔN: ${officialSubject.toUpperCase()} ${examConfig.grade.toUpperCase()}`,
          font: FONT_FAMILY,
          size: HEADER_FONT_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: '(Bộ sách giáo khoa: Kết nối tri thức với cuộc sống - Bộ dùng chung năm 2026)',
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: '' })
  );

  // A. MỤC TIÊU VÀ ĐỊNH HƯỚNG ÔN TẬP
  elements.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'A. MỤC TIÊU VÀ ĐỊNH HƯỚNG ÔN TẬP',
          font: FONT_FAMILY,
          bold: true,
          size: HEADER_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `1. Kiến thức: Củng cố, hệ thống hóa toàn bộ kiến thức trọng tâm môn ${officialSubject} lớp ${examConfig.grade} theo Chương trình GDPT 2018 và bộ SGK Kết nối tri thức với cuộc sống.`,
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '2. Năng lực & Phẩm chất: Rèn luyện năng lực nhận thức và tư duy khoa học, năng lực tìm hiểu thực tiễn và vận dụng kiến thức, kĩ năng đã học vào giải quyết các vấn đề đời sống.',
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `3. Hình thức và thời gian làm bài: Thời gian làm bài ${examConfig.durationMinutes} phút, kết hợp hài hòa trắc nghiệm khách quan và tự luận.`,
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({ text: '' })
  );

  // B. PHẠM VI KIẾN THỨC VÀ YÊU CẦU CẦN ĐẠT TRỌNG TÂM
  elements.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'B. PHẠM VI KIẾN THỨC VÀ YÊU CẦU CẦN ĐẠT TRỌNG TÂM',
          font: FONT_FAMILY,
          bold: true,
          size: HEADER_FONT_SIZE,
        }),
      ],
    })
  );

  if (specification && specification.length > 0) {
    const specRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          createCell('TT', AlignmentType.CENTER, true, 6),
          createCell('Chủ đề / Bài học', AlignmentType.CENTER, true, 26),
          createCell('Đơn vị kiến thức trọng tâm', AlignmentType.CENTER, true, 28),
          createCell('Yêu cầu cần đạt trọng tâm (SGK Kết nối tri thức)', AlignmentType.CENTER, true, 40),
        ],
      }),
    ];

    specification.forEach((s, idx) => {
      const outcomes: string[] = [];
      if (s.recognitionDescription && s.recognitionDescription.length > 0) {
        outcomes.push(`• Nhận biết: ${s.recognitionDescription.join('; ')}`);
      }
      if (s.comprehensionDescription && s.comprehensionDescription.length > 0) {
        outcomes.push(`• Thông hiểu: ${s.comprehensionDescription.join('; ')}`);
      }
      if (s.applicationDescription && s.applicationDescription.length > 0) {
        outcomes.push(`• Vận dụng: ${s.applicationDescription.join('; ')}`);
      }
      const outcomeText = outcomes.length > 0 ? outcomes.join('\n') : 'Thực hiện đầy đủ chuẩn yêu cầu cần đạt theo SGK Kết nối tri thức.';

      specRows.push(
        new TableRow({
          children: [
            createCell(String(idx + 1), AlignmentType.CENTER, false, 6),
            createCell(s.topic || 'Chủ đề', AlignmentType.LEFT, true, 26),
            createCell(s.knowledgeUnit || '', AlignmentType.LEFT, false, 28),
            createCell(outcomeText, AlignmentType.LEFT, false, 40),
          ],
        })
      );
    });

    elements.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: specRows,
      }),
      new Paragraph({ text: '' })
    );
  }

  // C. CẤU TRÚC ĐỊNH HƯỚNG BÀI KIỂM TRA
  const mcQList = questions.filter((q) => q.type === 'MULTIPLE_CHOICE');
  const tfQList = questions.filter((q) => q.type === 'TRUE_FALSE');
  const saQList = questions.filter((q) => q.type === 'SHORT_ANSWER');
  const esQList = questions.filter((q) => q.type === 'ESSAY');

  const maxScore = getStructureMaxScore(project.examStructure);
  const maxScoreLabel = formatScoreComma(maxScore);
  const recScore = project.examStructure?.summary?.recognitionScore ?? 4.0;
  const compScore = project.examStructure?.summary?.comprehensionScore ?? 3.0;
  const appScore = project.examStructure?.summary?.applicationScore ?? 3.0;
  const recPct = project.examStructure?.summary?.recognitionPercent ?? (maxScore > 0 ? Math.round((recScore / maxScore) * 100) : 0);
  const compPct = project.examStructure?.summary?.comprehensionPercent ?? (maxScore > 0 ? Math.round((compScore / maxScore) * 100) : 0);
  const appPct = project.examStructure?.summary?.applicationPercent ?? (maxScore > 0 ? Math.round((appScore / maxScore) * 100) : 0);

  const mcTotalScore = mcQList.reduce((acc, q) => acc + (q.score || 0), 0);
  const mcUnitScore = mcQList.length > 0 ? mcTotalScore / mcQList.length : 0.25;
  const tfTotalScore = tfQList.reduce((acc, q) => acc + (q.score || 0), 0);
  const tfUnitScore = tfQList.length > 0 ? tfTotalScore / tfQList.length : 1.0;

  elements.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'C. CẤU TRÚC ĐỊNH HƯỚNG BÀI KIỂM TRA',
          font: FONT_FAMILY,
          bold: true,
          size: HEADER_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `• Tổng điểm: ${maxScoreLabel} điểm. Thời gian làm bài: ${examConfig.durationMinutes} phút.`,
          font: FONT_FAMILY,
          bold: true,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `• Tỉ lệ các mức độ nhận thức: Nhận biết: ${recPct}% (${formatScoreComma(recScore)} điểm); Thông hiểu: ${compPct}% (${formatScoreComma(compScore)} điểm); Vận dụng: ${appPct}% (${formatScoreComma(appScore)} điểm).`,
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `• Phần I (Trắc nghiệm nhiều lựa chọn): Gồm ${mcQList.length} câu hỏi (mỗi câu ${formatScoreComma(mcUnitScore)} điểm, tổng ${formatScoreComma(mcTotalScore)} điểm). Thí sinh chọn duy nhất 1 phương án đúng trong 4 phương án A, B, C, D.`,
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    ...(tfQList.length > 0
      ? [
          new Paragraph({
            children: [
              new TextRun({
                text: `• Phần II (Trắc nghiệm Đúng / Sai): Gồm ${tfQList.length} câu hỏi (mỗi câu tối đa ${formatScoreComma(tfUnitScore)} điểm, tổng ${formatScoreComma(tfTotalScore)} điểm). Mỗi câu có 4 lệnh hỏi a, b, c, d, yêu cầu xác định Đúng hoặc Sai.`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
              }),
            ],
          }),
        ]
      : []),
    ...(saQList.length > 0
      ? [
          new Paragraph({
            children: [
              new TextRun({
                text: `• Phần III (Trắc nghiệm trả lời ngắn): Gồm ${saQList.length} câu hỏi. Thí sinh điền kết quả ngắn gọn hoặc số liệu chính xác.`,
                font: FONT_FAMILY,
                size: BODY_FONT_SIZE,
              }),
            ],
          }),
        ]
      : []),
    new Paragraph({
      children: [
        new TextRun({
          text: `• Phần Tự luận: Gồm ${esQList.length} câu hỏi (tổng ${formatScoreComma(esQList.reduce((acc, q) => acc + (q.score || 0), 0))} điểm). Yêu cầu trình bày lập luận, phân tích, giải thích và vận dụng kiến thức vào thực tế.`,
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({ text: '' })
  );

  // D. HỆ THỐNG CÂU HỎI VÀ BÀI TẬP ÔN TẬP MINH HỌA
  elements.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'D. HỆ THỐNG CÂU HỎI VÀ BÀI TẬP ÔN TẬP MINH HỌA',
          font: FONT_FAMILY,
          bold: true,
          size: HEADER_FONT_SIZE,
        }),
      ],
    })
  );

  // Embed questions
  const examParas = buildStudentExamParagraphs(questions);
  elements.push(...examParas);

  // E. BẢNG ĐÁP ÁN GỢI Ý VÀ HƯỚNG DẪN TỰ ÔN TẬP
  elements.push(
    new Paragraph({ text: '' }),
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'E. BẢNG ĐÁP ÁN GỢI Ý VÀ HƯỚNG DẪN TỰ ÔN TẬP',
          font: FONT_FAMILY,
          bold: true,
          size: HEADER_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Học sinh đối chiếu kết quả làm bài tập tự luyện với bảng đáp án và hướng dẫn giải dưới đây:',
          font: FONT_FAMILY,
          italics: true,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({ text: '' })
  );

  const answerElements = buildAnswerKeyParagraphsAndTables(examConfig, answers, '101');
  elements.push(...answerElements);

  // Lời khuyên phương pháp học
  elements.push(
    new Paragraph({ text: '' }),
    new Paragraph({
      heading: HeadingLevel.HEADING_3,
      children: [
        new TextRun({
          text: 'LỜI KHUYÊN VÀ PHƯƠNG PHÁP ÔN TẬP HIỆU QUẢ:',
          font: FONT_FAMILY,
          bold: true,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '1. Nắm chắc kiến thức cốt lõi trong SGK Kết nối tri thức với cuộc sống; vẽ sơ đồ tư duy cho từng bài học.',
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '2. Khi làm trắc nghiệm, đọc kỹ đề bài, áp dụng phương pháp loại trừ các phương án sai để chọn đáp án tối ưu nhất.',
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '3. Với câu hỏi tự luận, phân tích từ khóa yêu cầu (nêu, giải thích, phân tích, chứng minh, liên hệ thực tế); trình bày gạch đầu dòng rõ ràng, logic.',
          font: FONT_FAMILY,
          size: BODY_FONT_SIZE,
        }),
      ],
    }),
    new Paragraph({ text: '' }),
    buildMatrixAndSpecSignaturesTable(examConfig)
  );

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: FONT_FAMILY, size: BODY_FONT_SIZE },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.PORTRAIT },
            margin: { top: 1134, bottom: 1134, left: 1417, right: 1134 },
          },
        },
        children: [headerTable, new Paragraph({ text: '' }), ...elements],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

// =========================================================================
// 7. XUẤT HỒ SƠ KIỂM TRA ĐẦY ĐỦ NÉN THÀNH FILE RAR (ZIP/RAR CONTAINER)
// Bắt buộc có đủ 5 phần: Ma Trận, Bản đặc tả, Đề thi, Đáp án & Đề cương ôn tập trong file nén
// =========================================================================
export async function exportFullDossierArchive(
  project: ProjectState,
  examCode = '101'
): Promise<Blob> {
  const { examConfig, matrix, specification, questions, answers } = project;
  const officialSubject = getOfficialExamSubjectName(examConfig.subject);
  const mon = sanitizeFileNamePart(officialSubject);
  const lop = sanitizeFileNamePart(examConfig.grade);
  const loaiDe = sanitizeFileNamePart(examConfig.examType);

  const zip = new JSZip();

  // 1. Ma trận đề thi (.docx)
  const matrixBlob = await exportMatrixToWord(examConfig, matrix, project.examStructure);
  zip.file(`1_MaTran_${mon}_${lop}.docx`, matrixBlob);

  // 2. Bản đặc tả đề thi (.docx)
  const specBlob = await exportSpecificationToWord(examConfig, specification, project.examStructure);
  zip.file(`2_BanDacTa_${mon}_${lop}.docx`, specBlob);

  // Target version questions or base questions
  const targetVersion = project.examVersions?.find((v) => v.code === examCode);
  const questionsToExport =
    targetVersion && targetVersion.questions.length === questions.length
      ? targetVersion.questions
      : questions;
  const answersToExport =
    targetVersion && targetVersion.answerKey.length === answers.length
      ? targetVersion.answerKey
      : answers;

  // 3. Đề thi học sinh (.docx)
  const studentBlob = await exportStudentExamToWord(examConfig, questionsToExport, examCode);
  zip.file(`3_DeThiChinhThuc_${mon}_${lop}_${examCode}.docx`, studentBlob);

  // 4. Đáp án và Hướng dẫn chấm (.docx)
  const answerBlob = await exportAnswerKeyToWord(
    examConfig,
    answersToExport,
    examCode,
    questionsToExport
  );
  zip.file(`4_DapAn_HuongDanCham_${mon}_${lop}_${examCode}.docx`, answerBlob);

  // 5. Đề cương ôn tập (.docx)
  const studyGuideBlob = await exportStudyGuideToWord(project);
  zip.file(`5_DeCuongOnTap_${mon}_${lop}_${loaiDe}.docx`, studyGuideBlob);

  // 6. File word gộp đầy đủ các phần (4 trong 1)
  const fullCombinedBlob = await exportFullDossierCombinedDocx(project, examCode);
  zip.file(`HoSoKiemTra_DayDu_4Trong1_${mon}_${lop}_${loaiDe}.docx`, fullCombinedBlob);

  // 7. Readme hướng dẫn
  const readmeContent = `==================================================================
HỒ SƠ ĐỀ KIỂM TRA ĐẦY ĐỦ THEO CÔNG VĂN 7991/BGDĐT
==================================================================
Môn học      : ${officialSubject}
Khối lớp     : ${examConfig.grade}
Kì kiểm tra  : ${examConfig.examType}
Năm học      : ${examConfig.schoolYear}
Thời gian    : ${examConfig.durationMinutes} phút
Đơn vị       : ${examConfig.schoolName} - ${examConfig.departmentName}
Thời gian tạo: ${new Date().toLocaleString('vi-VN')}

DANH MỤC CÁC TÀI LIỆU TRONG HỒ SƠ:
1. 1_MaTran_${mon}_${lop}.docx               : Bảng ma trận thang điểm ${formatScoreComma(getStructureMaxScore(project.examStructure))} chuẩn CV 7991
2. 2_BanDacTa_${mon}_${lop}.docx             : Bản đặc tả câu hỏi và yêu cầu cần đạt (YCCĐ) SGK
3. 3_DeThiChinhThuc_${mon}_${lop}_${examCode}.docx      : Đề thi học sinh làm bài (Mã đề ${examCode})
4. 4_DapAn_HuongDanCham_${mon}_${lop}_${examCode}.docx  : Đáp án trắc nghiệm và thang điểm chi tiết tự luận
5. 5_DeCuongOnTap_${mon}_${lop}_${loaiDe}.docx          : Đề cương ôn tập kiểm tra (Phạm vi kiến thức, cấu trúc, bài tập, đáp án gợi ý)
6. HoSoKiemTra_DayDu_4Trong1_${mon}_${lop}_${loaiDe}.docx: Tài liệu tổng hợp hồ sơ kiểm tra trong 1 file Word duy nhất

Tất cả các tài liệu được căn chỉnh chuẩn font Times New Roman, cỡ chữ 13pt/14pt, canh lề theo Nghị định 30/2020/NĐ-CP và Công văn 7991/BGDĐT.
==================================================================`;
  zip.file('README_HuongDanHoSo.txt', readmeContent);

  // Generate compressed archive (compatible with WinRAR / 7-Zip)
  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

// =========================================================================
// 8. XUẤT TẤT CẢ MÃ ĐỀ THI NÉN THÀNH FILE RAR (ZIP/RAR CONTAINER)
// Bao gồm: Đề thi & Đáp án của từng mã đề + Bảng so sánh đối chiếu giữa các mã
// =========================================================================
export async function exportAllExamVersionsArchive(project: ProjectState): Promise<Blob> {
  const { examConfig, questions } = project;
  const officialSubject = getOfficialExamSubjectName(examConfig.subject);
  const mon = sanitizeFileNamePart(officialSubject);
  const lop = sanitizeFileNamePart(examConfig.grade);
  const loaiDe = sanitizeFileNamePart(examConfig.examType);

  // If versions not yet generated or question count changed, auto-generate standard 4 versions 101, 102, 103, 104
  let versions = project.examVersions || [];
  if (
    versions.length === 0 ||
    versions.some((v) => v.questions.length !== questions.length)
  ) {
    versions = generateExamVersions(
      questions,
      ['101', '102', '103', '104'],
      DEFAULT_SHUFFLE_CONFIG,
      project.id || 'CV7991_SEED'
    );
  }

  const zip = new JSZip();

  // Export each version's Student Exam and Answer Key
  for (const v of versions) {
    const studentBlob = await exportStudentExamToWord(examConfig, v.questions, v.code);
    zip.file(`DeThi_Ma_${v.code}.docx`, studentBlob);

    const answerBlob = await exportAnswerKeyToWord(
      examConfig,
      v.answerKey,
      v.code,
      v.questions
    );
    zip.file(`DapAn_Ma_${v.code}.docx`, answerBlob);
  }

  // Comparison Matrix Word doc between all versions
  if (versions.length > 1) {
    const comparisonBlob = await exportVersionComparisonToWord(questions, versions, examConfig);
    zip.file(`BangDoiChieu_CacMaDe.docx`, comparisonBlob);
  }

  // Readme
  const readmeContent = `==================================================================
BỘ CÁC MÃ ĐỀ THI VÀ ĐÁP ÁN (HOÁN VỊ THEO CÔNG VĂN 7991/BGDĐT)
==================================================================
Môn học      : ${officialSubject}
Khối lớp     : ${examConfig.grade}
Kì kiểm tra  : ${examConfig.examType}
Số lượng mã  : ${versions.length} mã đề (${versions.map((v) => v.code).join(', ')})
Năm học      : ${examConfig.schoolYear}
Thời gian tạo: ${new Date().toLocaleString('vi-VN')}

DANH MỤC TÀI LIỆU:
${versions
  .map(
    (v) =>
      `• Mã ${v.code}: DeThi_Ma_${v.code}.docx (Đề thi) & DapAn_Ma_${v.code}.docx (Đáp án tương ứng)`
  )
  .join('\n')}
• BangDoiChieu_CacMaDe.docx: Bảng ma trận đối chiếu thứ tự câu và đáp án đúng giữa các mã để hỗ trợ chấm thi nhanh.

Tất cả các mã đề thi đều bảo lưu 100% ma trận, bản đặc tả và thang điểm ${formatScoreComma(getStructureMaxScore(project.examStructure))} điểm.
==================================================================`;
  zip.file('README_CacMaDeThi.txt', readmeContent);

  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
