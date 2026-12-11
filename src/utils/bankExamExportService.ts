import JSZip from 'jszip';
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
import {
  BankQuestionItem,
  BankExamStructure,
  BankMatrixItem,
  BankSpecificationItem,
  Appendix1Lesson,
} from '../types/bankExam';
import {
  ExamConfig,
  Question,
  AnswerItem,
  MatrixItem,
  SpecificationItem,
} from '../types/exam';
import {
  exportStudentExamToWord,
  exportAnswerKeyToWord,
  exportMatrixToWord,
  exportSpecificationToWord,
  exportStudyGuideToWord,
  triggerBlobDownload,
  sanitizeFileNamePart,
} from '../services/wordExportService';
import { getOfficialExamSubjectName } from '../utils/subjectKnowledgeData';

const FONT_FAMILY = 'Times New Roman';
const TITLE_FONT_SIZE = 30; // 15pt
const HEADER_FONT_SIZE = 28; // 14pt
const BODY_FONT_SIZE = 26; // 13pt
const TABLE_FONT_SIZE = 22; // 11pt

/**
 * Chuyển đổi BankQuestionItem sang Question chuẩn của hệ thống để tái sử dụng Word export chất lượng cao
 */
export function convertBankQuestionToExamQuestion(
  bq: BankQuestionItem,
  index: number
): Question {
  let level: 'NHAN_BIET' | 'THONG_HIEU' | 'VAN_DUNG' = 'NHAN_BIET';
  if (bq.cognitiveLevel === 'THONG_HIEU') level = 'THONG_HIEU';
  else if (bq.cognitiveLevel === 'VAN_DUNG' || (bq.cognitiveLevel as string) === 'VAN_DUNG_CAO') level = 'VAN_DUNG';

  return {
    id: bq.id,
    order: bq.questionNumber || index + 1,
    topic: bq.chapter || 'Chủ đề',
    knowledgeUnit: bq.lessonName || 'Đơn vị kiến thức',
    learningOutcome: `Kiến thức trọng tâm bài ${bq.lessonName} theo GDPT 2018`,
    level,
    type: bq.questionType,
    content: bq.content,
    options: bq.options,
    statements: bq.statements?.map((s) => ({
      id: s.id,
      label: s.id,
      text: s.text,
      correct: s.isCorrect,
    })),
    correctAnswer: bq.correctAnswer,
    expectedAnswer: bq.correctAnswer,
    explanation: bq.explanation || 'Đối chiếu kiến thức sách giáo khoa.',
    score: bq.score,
    textbookEvidence: {
      fileName: bq.sourceFile || 'NganHangCauHoi.docx',
      page: 1,
      excerpt: bq.originalCode ? `Mã gốc: ${bq.originalCode}` : `Trích từ: ${bq.sourceFile}`,
    },
    reviewStatus: 'APPROVED',
  };
}

/**
 * Chuyển đổi sang AnswerItem cho Đáp án & Hướng dẫn chấm
 */
export function convertBankQuestionToAnswerItem(
  bq: BankQuestionItem,
  index: number
): AnswerItem {
  let level: 'NHAN_BIET' | 'THONG_HIEU' | 'VAN_DUNG' = 'NHAN_BIET';
  if (bq.cognitiveLevel === 'THONG_HIEU') level = 'THONG_HIEU';
  else if (bq.cognitiveLevel === 'VAN_DUNG' || (bq.cognitiveLevel as string) === 'VAN_DUNG_CAO') level = 'VAN_DUNG';

  return {
    questionId: bq.id,
    order: bq.questionNumber || index + 1,
    type: bq.questionType,
    score: bq.score,
    level,
    answerKey: bq.correctAnswer,
    explanation: bq.explanation || 'Đối chiếu chuẩn kiến thức kỹ năng GDPT 2018.',
  };
}

/**
 * Chuyển đổi cấu trúc BankExamStructure sang ExamConfig
 */
export function convertToExamConfig(structure: BankExamStructure): ExamConfig {
  const gradeLabel = (`Lớp ${structure.grade}` as 'Lớp 6' | 'Lớp 7' | 'Lớp 8' | 'Lớp 9') || 'Lớp 7';
  const examTypeLabel = (structure.examType as 'Giữa kỳ I' | 'Cuối kỳ I' | 'Giữa kỳ II' | 'Cuối kỳ II') || 'Giữa kỳ I';
  const officialSubject = getOfficialExamSubjectName(structure.subject, structure.subSubject);

  return {
    schoolName: structure.schoolName?.trim() || 'TRƯỜNG TH&THCS BA VÌ',
    departmentName: structure.departmentName?.trim() || 'TỔ KHOA HỌC XÃ HỘI',
    teacherName: structure.teacherName?.trim() || 'Đinh Đăng Hải',
    schoolYear: structure.schoolYear || '2024 - 2025',
    examType: examTypeLabel,
    grade: gradeLabel,
    subject: officialSubject,
    durationMinutes: structure.timeMinutes || 45,
    showTeacherNameOnExam: false, // Bỏ tên giáo viên ra đề ở nội dung xuất đề thi theo đúng yêu cầu và quy chế bảo mật đề thi
  };
}

/**
 * Xuất Đề thi Word (.docx)
 */
export async function exportBankExamStudentDocx(
  structure: BankExamStructure,
  questions: BankQuestionItem[],
  examCode = '101'
): Promise<Blob> {
  const config = {
    ...convertToExamConfig(structure),
    showTeacherNameOnExam: false, // Bảo đảm đề thi học sinh không có tên giáo viên ra đề
  };
  const examQuestions = questions.map((q, idx) => convertBankQuestionToExamQuestion(q, idx));
  return await exportStudentExamToWord(config, examQuestions, examCode);
}

/**
 * Xuất Đáp án & Hướng dẫn chấm Word (.docx)
 */
export async function exportBankExamAnswerKeyDocx(
  structure: BankExamStructure,
  questions: BankQuestionItem[],
  examCode = '101'
): Promise<Blob> {
  const config = convertToExamConfig(structure);
  const examQuestions = questions.map((q, idx) => convertBankQuestionToExamQuestion(q, idx));
  const answers = questions.map((q, idx) => convertBankQuestionToAnswerItem(q, idx));
  return await exportAnswerKeyToWord(config, answers, examCode, examQuestions);
}

/**
 * Xuất Ma trận đề thi Word (.docx - 19 Cột)
 */
export async function exportBankExamMatrixDocx(
  structure: BankExamStructure,
  matrix: BankMatrixItem[]
): Promise<Blob> {
  const config = convertToExamConfig(structure);
  const coreMatrix: MatrixItem[] = matrix.map((m) => ({
    id: m.id,
    topic: m.topic,
    knowledgeUnit: m.knowledgeUnit,
    multipleChoice: m.multipleChoice,
    trueFalse: m.trueFalse,
    shortAnswer: m.shortAnswer,
    essay: m.essay,
    score: m.score,
    percentage: m.percentage,
  }));
  return await exportMatrixToWord(config, coreMatrix);
}

/**
 * Xuất Bản đặc tả đề thi Word (.docx - 16 Cột)
 */
export async function exportBankExamSpecDocx(
  structure: BankExamStructure,
  spec: BankSpecificationItem[]
): Promise<Blob> {
  const config = convertToExamConfig(structure);
  const coreSpec: SpecificationItem[] = spec.map((s) => ({
    id: s.id,
    topic: s.topic,
    knowledgeUnit: s.knowledgeUnit,
    learningOutcomes: s.learningOutcomes || [s.achievementRequirement || ''],
    recognitionDescription: s.recognitionDescription || [],
    comprehensionDescription: s.comprehensionDescription || [],
    applicationDescription: s.applicationDescription || [],
    questionDistribution: s.questionDistribution,
  }));
  return await exportSpecificationToWord(config, coreSpec);
}

/**
 * Xuất Đề cương ôn tập Word (.docx)
 */
export async function exportBankExamStudyGuideDocx(
  structure: BankExamStructure,
  questions: BankQuestionItem[],
  selectedLessons: Appendix1Lesson[]
): Promise<Blob> {
  const config = convertToExamConfig(structure);
  const examQuestions = questions.map((q, idx) => convertBankQuestionToExamQuestion(q, idx));
  const answers = questions.map((q, idx) => convertBankQuestionToAnswerItem(q, idx));

  const mockProject: any = {
    examConfig: config,
    specification: selectedLessons.map((l, idx) => ({
      id: `spec_sg_${idx + 1}`,
      topic: l.chapter,
      knowledgeUnit: l.lessonName,
      recognitionDescription: [l.requiredAchievements],
      comprehensionDescription: [],
      applicationDescription: [],
      questionDistribution: {
        multipleChoice: { recognition: 1, comprehension: 1, application: 0 },
        trueFalse: { recognition: 0, comprehension: 0, application: 0 },
        shortAnswer: { recognition: 0, comprehension: 0, application: 0 },
        essay: { recognition: 0, comprehension: 0, application: 0 },
      },
    })),
    questions: examQuestions,
    answers: answers,
  };

  return await exportStudyGuideToWord(mockProject);
}

/**
 * Xuất trọn bộ hồ sơ .RAR / .ZIP gồm 5 tệp
 */
export async function exportBankExamFullArchive(
  structure: BankExamStructure,
  questions: BankQuestionItem[],
  matrix: BankMatrixItem[],
  spec: BankSpecificationItem[],
  selectedLessons: Appendix1Lesson[]
): Promise<Blob> {
  const zip = new JSZip();

  const [examBlob, answerBlob, matrixBlob, specBlob, guideBlob] = await Promise.all([
    exportBankExamStudentDocx(structure, questions),
    exportBankExamAnswerKeyDocx(structure, questions),
    exportBankExamMatrixDocx(structure, matrix),
    exportBankExamSpecDocx(structure, spec),
    exportBankExamStudyGuideDocx(structure, questions, selectedLessons),
  ]);

  const prefix = `${sanitizeFileNamePart(structure.subject)}_Lop${structure.grade}`;

  zip.file(`${prefix}_01_DeThi_HocSinh.docx`, examBlob);
  zip.file(`${prefix}_02_DapAn_HuongDanCham.docx`, answerBlob);
  zip.file(`${prefix}_03_MaTran_19Cot.docx`, matrixBlob);
  zip.file(`${prefix}_04_BanDacTa_16Cot.docx`, specBlob);
  zip.file(`${prefix}_05_DeCuong_OnTap.docx`, guideBlob);

  const readme = `==================================================================
BỘ HỒ SƠ ĐỀ KIỂM TRA ĐƯỢC TẠO TỪ NGÂN HÀNG CÂU HỎI
Chuẩn Công văn 7991/BGDĐT & Nghị định 30/2020/NĐ-CP
==================================================================
Đơn vị: ${structure.schoolName || 'TRƯỜNG TH&THCS BA VÌ'}
Tổ chuyên môn: ${structure.departmentName || 'TỔ KHOA HỌC XÃ HỘI'}
Giáo viên / Người ra đề: ${structure.teacherName || 'Đinh Đăng Hải'}
Môn học: ${getOfficialExamSubjectName(structure.subject, structure.subSubject)}
Khối lớp: Lớp ${structure.grade}
Kỳ kiểm tra: ${structure.examType}
Năm học: ${structure.schoolYear}
Thời gian làm bài: ${structure.timeMinutes} phút
Thang điểm: ${structure.totalScore} điểm
Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}

DANH MỤC TÀI LIỆU TRONG HỒ SƠ:
1. ${prefix}_01_DeThi_HocSinh.docx: Đề kiểm tra học sinh làm bài
2. ${prefix}_02_DapAn_HuongDanCham.docx: Đáp án và biểu điểm chấm thi
3. ${prefix}_03_MaTran_19Cot.docx: Ma trận đề kiểm tra 19 cột chuẩn CV 7991
4. ${prefix}_04_BanDacTa_16Cot.docx: Bản đặc tả đề kiểm tra 16 cột khớp 100% đề thi
5. ${prefix}_05_DeCuong_OnTap.docx: Đề cương ôn tập kiểm tra theo từng bài

Đặc tính kỹ thuật:
- Mọi câu hỏi được trích xuất trực tiếp từ Ngân hàng câu hỏi giáo viên tải lên.
- Tự động khóa phương án "Tất cả phương án trên" tại phương án D.
- Khớp 100% giữa Đề thi, Ma trận và Bản đặc tả.
==================================================================`;
  zip.file('README_HoSoKiemTra.txt', readme);

  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

/**
 * TẠO TỆP VĂN BẢN MẪU NHẬP LIỆU CÂU HỎI (.TXT)
 */
export function generateQuestionBankTemplateText(
  subject = 'Lịch sử và Địa lí',
  grade = 7
): string {
  return `================================================================================
MẪU NHẬP LIỆU NGÂN HÀNG CÂU HỎI KIỂM TRA ĐÁNH GIÁ (CHUẨN GDPT 2018)
Áp dụng cho mọi môn học: Lịch sử và Địa lí, KHTN, Toán, Ngữ văn, Tiếng Anh...
Môn học: ${subject} - Khối lớp: Lớp ${grade}
================================================================================
QUY ƯỚC CÁC THẺ ĐỂ HỆ THỐNG TỰ ĐỘNG NHẬN DIỆN 100%:
• [Mã: ...]       : Mã định danh câu hỏi (VD: [Mã: CH01], [Mã: LS7_B1_01]). Không bắt buộc, nếu thiếu hệ thống sẽ tự sinh mã duy nhất.
• [Mức độ]        : [NB] (Nhận biết), [TH] (Thông hiểu), [VD] (Vận dụng), [VDC] (Vận dụng cao).
• [Bài: ...]      : Tên bài học (VD: [Bài: Bài 1. Quá trình hình thành chế độ phong kiến ở Tây Âu]).
• [Chương: ...]   : Tên chương/chủ đề (VD: [Chương: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI]).
• [Điểm: ...]     : Điểm số cho câu hỏi (VD: [0.25đ], [1.0đ], [1.5đ]).
• Đáp án:         : Dòng ghi đáp án đúng (VD: "Đáp án: A", "Đáp án: a: Đ, b: S, c: Đ, d: S", "Đáp án: Columbus").
• Lời giải:       : Hướng dẫn chấm / giải thích chi tiết.
* LƯU Ý ĐẶC BIỆT: Với câu trắc nghiệm có phương án "Tất cả phương án trên", hệ thống sẽ TỰ ĐỘNG KHÓA CỐ ĐỊNH TẠI PHƯƠNG ÁN D dù có hoán vị đề!
================================================================================

PHẦN I. CÂU HỎI TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (A, B, C, D)

[Mã: CH01] [NB] [Bài: Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu]
Câu 1: Quá trình xác lập quan hệ sản xuất phong kiến ở Tây Âu gắn liền với sự hình thành của hai giai cấp cơ bản nào?
A. Lãnh chúa phong kiến và nông nô.
B. Chủ nô và nô lệ.
C. Tư sản và vô sản.
D. Tất cả phương án trên đều đúng.
Đáp án: A
Lời giải: Quan hệ sản xuất phong kiến ở Tây Âu hình thành hai giai cấp chính là Lãnh chúa phong kiến và Nông nô.

[Mã: CH02] [TH] [Bài: Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu]
Câu 2: Sự xuất hiện của các thành thị trung đại ở Tây Âu đã đóng vai trò quan trọng như thế nào đối với sự phát triển của xã hội phong kiến?
A. Phá vỡ nền kinh tế tự nhiên khép kín của lãnh địa, thúc đẩy kinh tế hàng hóa phát triển.
B. Củng cố thêm quyền lực tuyệt đối của giai cấp lãnh chúa phong kiến.
C. Xóa bỏ hoàn toàn quan hệ bóc lột của chế độ phong kiến ngay lập tức.
D. Tất cả phương án trên.
Đáp án: A
Lời giải: Thành thị trung đại phá vỡ tính khép kín của lãnh địa, thúc đẩy kinh tế hàng hóa và tầng lớp thị dân.

[Mã: CH03] [VD] [Bài: Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu]
Câu 3: Các cuộc phát kiến địa lí thế kỉ XV - XVI đã tác động tích cực nhất đến sự ra đời của chủ nghĩa tư bản ở Tây Âu như thế nào?
A. Tạo ra nguồn tích lũy tư bản ban đầu khổng lồ và mở rộng thị trường buôn bán quốc tế.
B. Giúp củng cố vững chắc quyền thống trị của quý tộc phong kiến.
C. Chấm dứt các cuộc chiến tranh phong kiến ở châu Âu.
D. Xóa bỏ hoàn toàn khoảng cách giàu nghèo trong xã hội.
Đáp án: A
Lời giải: Mang lại nguồn vốn tích lũy ban đầu và mở rộng thị trường thế giới cho giai cấp tư sản Tây Âu.

PHẦN II. CÂU HỎI TRẮC NGHIỆM ĐÚNG / SAI (MỖI CÂU GỒM 4 Ý a, b, c, d)

[Mã: CH04] [TH] [Bài: Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu]
Câu 4: Khi tìm hiểu về đặc điểm kinh tế - xã hội trong lãnh địa phong kiến ở Tây Âu trung đại, các nhận định sau đây là đúng hay sai?
a) Lãnh địa phong kiến là một đơn vị kinh tế độc lập, khép kín mang tính tự cung tự cấp.
b) Nông nô là lực lượng lao động chính trong lãnh địa và được tự do di chuyển mua bán ruộng đất.
c) Lãnh chúa phong kiến nắm toàn bộ ruộng đất và có quyền xét xử người trong lãnh địa.
d) Sự ra đời của thành thị trung đại làm củng cố thêm vị thế khép kín của nền kinh tế lãnh địa.
Đáp án: a: Đ, b: S, c: Đ, d: S
Lời giải: Nông nô bị gắn chặt vào ruộng đất, không có quyền tự do đi lại; thành thị trung đại phá vỡ nền kinh tế tự nhiên khép kín của lãnh địa.

PHẦN III. CÂU HỎI TRẮC NGHIỆM TRẢ LỜI NGẮN

[Mã: CH05] [NB] [Bài: Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu]
Câu 5: Nêu tên nhà hàng hải người Bồ Đào Nha đã chỉ huy đoàn thám hiểm đi vòng qua cực nam châu Phi (Mũi Hảo Vọng) và đến bờ biển Ấn Độ năm 1498.
Đáp án: Vax-cô đơ Ga-ma (Vasco da Gama)
Lời giải: Vasco da Gama đã cập bến Calicut (Ấn Độ) vào năm 1498, mở ra tuyến đường biển trực tiếp đến châu Á.

[Mã: CH06] [VD] [Bài: Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu]
Câu 6: Kể tên dòng biển nóng chảy ven bờ biển Tây Âu giúp cho khí hậu khu vực này luôn ấm áp và ẩm ướt quanh năm.
Đáp án: Dòng biển nóng Bắc Đại Tây Dương (Gulf Stream)
Lời giải: Dòng biển nóng Bắc Đại Tây Dương kết hợp gió Tây ôn đới mang nhiệt và ẩm sưởi ấm vùng Tây Bắc châu Âu.

PHẦN IV. CÂU HỎI TỰ LUẬN

[Mã: CH07] [VD] [Bài: Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu] [1.5 điểm]
Câu 7: Trình bày ý nghĩa lịch sử to lớn của các cuộc phát kiến địa lí thế kỉ XV - XVI đối với tiến trình phát triển của lịch sử loài người.
Hướng dẫn chấm:
- Mở ra những con đường hàng hải mới, cung cấp tri thức chính xác về hình dáng Trái Đất và các châu lục (0.5 điểm).
- Thúc đẩy giao lưu kinh tế, văn hóa và trao đổi hàng hóa toàn cầu giữa các châu lục (0.5 điểm).
- Đem lại nguồn của cải khổng lồ, tạo tiền đề ra đời quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu (0.5 điểm).
`;
}

/**
 * TẠO TỆP WORD MẪU NHẬP LIỆU CÂU HỎI (.DOCX)
 * Chuẩn phông Times New Roman, định dạng rõ ràng, chuyên nghiệp cho giáo viên tải về
 */
export async function generateQuestionBankTemplateDocx(
  subject = 'Lịch sử và Địa lí',
  grade = 7
): Promise<Blob> {
  const paragraphs: Paragraph[] = [
    // Header
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'BỘ GIÁO DỤC VÀ ĐÀO TẠO — CHƯƠNG TRÌNH GDPT 2018',
          font: FONT_FAMILY,
          size: TABLE_FONT_SIZE,
          bold: true,
          color: '555555',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'TỆP MẪU NHẬP LIỆU NGÂN HÀNG CÂU HỎI KIỂM TRA',
          font: FONT_FAMILY,
          size: TITLE_FONT_SIZE,
          bold: true,
          color: '1E3A8A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `Môn: ${subject.toUpperCase()} — Khối ${grade}`,
          font: FONT_FAMILY,
          size: HEADER_FONT_SIZE,
          bold: true,
          color: '333333',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: '(Tải về, chỉnh sửa nội dung và tải lên hệ thống để tự động nhận diện 100% câu hỏi)',
          font: FONT_FAMILY,
          size: TABLE_FONT_SIZE,
          italics: true,
          color: '666666',
        }),
      ],
    }),
    new Paragraph({ text: '' }),

    // Bảng hướng dẫn quy ước các thẻ
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'HƯỚNG DẪN QUY ƯỚC NHẬP LIỆU CHUẨN ĐỂ HỆ THỐNG TỰ ĐỘNG BÓC TÁCH:',
          font: FONT_FAMILY,
          size: HEADER_FONT_SIZE,
          bold: true,
          color: '1E40AF',
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '1. Mã câu hỏi: ',
          font: FONT_FAMILY,
          bold: true,
        }),
        new TextRun({
          text: 'Đặt trong thẻ [Mã: ...] (ví dụ: [Mã: CH01], [Mã: LS7_01]). Nếu bỏ trống, hệ thống sẽ tự động cấp mã định danh.',
          font: FONT_FAMILY,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '2. Mức độ nhận thức: ',
          font: FONT_FAMILY,
          bold: true,
        }),
        new TextRun({
          text: 'Đặt trong thẻ [NB] (Nhận biết), [TH] (Thông hiểu), [VD] (Vận dụng), [VDC] (Vận dụng cao).',
          font: FONT_FAMILY,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '3. Bài học & Chương: ',
          font: FONT_FAMILY,
          bold: true,
        }),
        new TextRun({
          text: 'Đặt trong thẻ [Bài: ...] và [Chương: ...] để hệ thống phân loại đúng bài học theo Phụ lục 1.',
          font: FONT_FAMILY,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '4. Khóa phương án D: ',
          font: FONT_FAMILY,
          bold: true,
          color: 'B91C1C',
        }),
        new TextRun({
          text: 'Nếu câu hỏi có phương án "Tất cả phương án trên", hệ thống tự động khóa cố định tại D khi hoán vị!',
          font: FONT_FAMILY,
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: '' }),

    // PHẦN I
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'PHẦN I. CÂU TRẮC NGHIỆM NHIỀU LỰA CHỌN (A, B, C, D)',
          font: FONT_FAMILY,
          size: HEADER_FONT_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '[Mã: CH01] [NB] [Bài: Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu]',
          font: FONT_FAMILY,
          bold: true,
          color: '1E40AF',
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Câu 1: Quá trình xác lập quan hệ sản xuất phong kiến ở Tây Âu gắn liền với sự hình thành của hai giai cấp cơ bản nào?',
          font: FONT_FAMILY,
          bold: true,
        }),
      ],
    }),
    new Paragraph({ children: [new TextRun({ text: 'A. Lãnh chúa phong kiến và nông nô.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'B. Chủ nô và nô lệ.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'C. Tư sản và vô sản.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'D. Tất cả phương án trên đều đúng.', font: FONT_FAMILY })] }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Đáp án: A', font: FONT_FAMILY, bold: true, color: '047857' }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Lời giải: Quan hệ sản xuất phong kiến ở Tây Âu hình thành hai giai cấp chính là Lãnh chúa phong kiến và Nông nô.',
          font: FONT_FAMILY,
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: '' }),

    new Paragraph({
      children: [
        new TextRun({
          text: '[Mã: CH02] [TH] [Bài: Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu]',
          font: FONT_FAMILY,
          bold: true,
          color: '1E40AF',
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Câu 2: Sự xuất hiện của các thành thị trung đại ở Tây Âu đã đóng vai trò quan trọng như thế nào đối với sự phát triển của xã hội phong kiến?',
          font: FONT_FAMILY,
          bold: true,
        }),
      ],
    }),
    new Paragraph({ children: [new TextRun({ text: 'A. Phá vỡ nền kinh tế tự nhiên khép kín của lãnh địa, thúc đẩy kinh tế hàng hóa phát triển.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'B. Củng cố thêm quyền lực tuyệt đối của giai cấp lãnh chúa phong kiến.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'C. Xóa bỏ hoàn toàn quan hệ bóc lột của chế độ phong kiến ngay lập tức.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'D. Tất cả các phương án trên đều sai.', font: FONT_FAMILY })] }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Đáp án: A', font: FONT_FAMILY, bold: true, color: '047857' }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Lời giải: Thành thị trung đại phá vỡ tính khép kín của lãnh địa, thúc đẩy kinh tế hàng hóa và hình thành tầng lớp thị dân.',
          font: FONT_FAMILY,
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: '' }),

    // PHẦN II
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'PHẦN II. CÂU HỎI TRẮC NGHIỆM ĐÚNG / SAI (4 Ý a, b, c, d)',
          font: FONT_FAMILY,
          size: HEADER_FONT_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '[Mã: CH03] [TH] [Bài: Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu]',
          font: FONT_FAMILY,
          bold: true,
          color: '1E40AF',
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Câu 3: Khi tìm hiểu về đặc điểm kinh tế - xã hội trong lãnh địa phong kiến ở Tây Âu trung đại, các nhận định sau đây là đúng hay sai?',
          font: FONT_FAMILY,
          bold: true,
        }),
      ],
    }),
    new Paragraph({ children: [new TextRun({ text: 'a) Lãnh địa phong kiến là một đơn vị kinh tế độc lập, khép kín mang tính tự cung tự cấp.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'b) Nông nô là lực lượng lao động chính trong lãnh địa và được tự do di chuyển mua bán ruộng đất.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'c) Lãnh chúa phong kiến nắm toàn bộ ruộng đất và có quyền xét xử người trong lãnh địa.', font: FONT_FAMILY })] }),
    new Paragraph({ children: [new TextRun({ text: 'd) Sự ra đời của thành thị trung đại làm củng cố thêm vị thế khép kín của nền kinh tế lãnh địa.', font: FONT_FAMILY })] }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Đáp án: a: Đ, b: S, c: Đ, d: S', font: FONT_FAMILY, bold: true, color: '047857' }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Lời giải: Nông nô bị gắn chặt vào ruộng đất, không có quyền tự do đi lại; thành thị trung đại phá vỡ nền kinh tế tự nhiên khép kín của lãnh địa.',
          font: FONT_FAMILY,
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: '' }),

    // PHẦN III
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'PHẦN III. CÂU HỎI TRẮC NGHIỆM TRẢ LỜI NGẮN',
          font: FONT_FAMILY,
          size: HEADER_FONT_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '[Mã: CH04] [NB] [Bài: Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu]',
          font: FONT_FAMILY,
          bold: true,
          color: '1E40AF',
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Câu 4: Nêu tên nhà hàng hải người Bồ Đào Nha đã chỉ huy đoàn thám hiểm đi vòng qua cực nam châu Phi (Mũi Hảo Vọng) và đến bờ biển Ấn Độ năm 1498.',
          font: FONT_FAMILY,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Đáp án: Vax-cô đơ Ga-ma (Vasco da Gama)', font: FONT_FAMILY, bold: true, color: '047857' }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Lời giải: Vasco da Gama đã cập bến Calicut (Ấn Độ) vào năm 1498, mở ra tuyến đường biển trực tiếp đến châu Á.',
          font: FONT_FAMILY,
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: '' }),

    // PHẦN IV
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [
        new TextRun({
          text: 'PHẦN IV. CÂU HỎI TỰ LUẬN',
          font: FONT_FAMILY,
          size: HEADER_FONT_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '[Mã: CH05] [VD] [Bài: Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu] [1.5 điểm]',
          font: FONT_FAMILY,
          bold: true,
          color: '1E40AF',
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Câu 5: Trình bày ý nghĩa lịch sử to lớn của các cuộc phát kiến địa lí thế kỉ XV - XVI đối với tiến trình phát triển của lịch sử loài người.',
          font: FONT_FAMILY,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Hướng dẫn chấm:', font: FONT_FAMILY, bold: true, color: '047857' }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '- Mở ra những con đường hàng hải mới, cung cấp tri thức chính xác về hình dáng Trái Đất và các châu lục (0.5 điểm).',
          font: FONT_FAMILY,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '- Thúc đẩy giao lưu kinh tế, văn hóa và trao đổi hàng hóa toàn cầu giữa các châu lục (0.5 điểm).',
          font: FONT_FAMILY,
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '- Đem lại nguồn của cải khổng lồ, tạo tiền đề ra đời quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu (0.5 điểm).',
          font: FONT_FAMILY,
        }),
      ],
    }),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.PORTRAIT },
            margin: { top: 1134, bottom: 1134, left: 1417, right: 1134 },
          },
        },
        children: paragraphs,
      },
    ],
  });

  return await Packer.toBlob(doc);
}
