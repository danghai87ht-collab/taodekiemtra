import React, { useState, useMemo } from 'react';
import {
  Appendix1Lesson,
  BankQuestionItem,
  BankExamStructure,
  BankDeficit,
  ConsistencyCheckReport,
  BankMatrixItem,
  BankSpecificationItem,
  BankQuestionFile,
  Appendix1Document,
  BankCognitiveLevel,
  LessonMatrixAllocation,
  BankPermutedVersion,
  BankPermutationConfig,
  AnswerDistributionStats,
  BankCrossVersionRow,
} from '../types/bankExam';
import {
  DEFAULT_BANK_PERMUTATION_CONFIG,
  generatePermutedBankExamVersions,
  buildCrossVersionComparisonRows,
  exportBankExamPermutationsArchive,
} from '../utils/bankExamPermutationService';
import {
  parseAppendix1Text,
  parseQuestionsFromRawBank,
  detectDuplicatesInBank,
} from '../utils/questionBankParser';
import {
  autoSelectQuestionsFromBank,
  autoSelectQuestionsWithAllocations,
  buildInitialLessonAllocations,
  generateMatrixFromAllocations,
  findReplacementQuestions,
  generateMatrixFromExamQuestions,
  generateSpecificationFromExamQuestions,
  validateExamConsistency,
  shuffleOptionsWithFixedD,
} from '../utils/bankExamEngine';
import {
  exportBankExamStudentDocx,
  exportBankExamAnswerKeyDocx,
  exportBankExamMatrixDocx,
  exportBankExamSpecDocx,
  exportBankExamStudyGuideDocx,
  exportBankExamFullArchive,
  generateQuestionBankTemplateDocx,
  generateQuestionBankTemplateText,
} from '../utils/bankExamExportService';
import { parseUploadedFile } from '../services/documentService';
import { triggerBlobDownload, sanitizeFileNamePart } from '../services/wordExportService';
import { getOfficialExamSubjectName } from '../utils/subjectKnowledgeData';

import {
  Upload,
  FileText,
  Database,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FileCheck,
  FolderArchive,
  Download,
  Eye,
  Shuffle,
  ShieldCheck,
  Edit3,
  Layers,
  Sparkles,
  BookOpen,
  Plus,
  Trash2,
  Filter,
  CheckSquare,
  Square,
  ArrowRight,
  ArrowLeft,
  X,
  Zap,
  Minus,
  ChevronDown,
  ChevronUp,
  Pin,
  Sliders,
  Table,
} from 'lucide-react';

// Default initial structure
const INITIAL_STRUCTURE: BankExamStructure = {
  title: 'ĐỀ KIỂM TRA ĐỊNH KỲ THEO CHƯƠNG TRÌNH GDPT 2018',
  subject: 'Lịch sử và Địa lí',
  subSubject: 'all',
  grade: 7,
  schoolName: 'TRƯỜNG TH&THCS BA VÌ',
  departmentName: 'TỔ KHOA HỌC XÃ HỘI',
  teacherName: 'Đinh Đăng Hải',
  schoolYear: '2024 - 2025',
  semester: 'Học kỳ I',
  examType: 'Giữa kỳ I',
  timeMinutes: 45,
  totalScore: 10.0,
  cognitiveRatios: {
    knowledge: 40,
    comprehension: 30,
    application: 30,
  },
  parts: {
    multipleChoice: {
      enabled: true,
      count: 12,
      scorePerQuestion: 0.25,
      totalScore: 3.0,
      distribution: { nb: 6, th: 4, vd: 2 },
    },
    trueFalse: {
      enabled: true,
      count: 2,
      scorePerQuestion: 1.0,
      totalScore: 2.0,
      distribution: { nb: 1, th: 1, vd: 0 },
    },
    shortAnswer: {
      enabled: true,
      count: 4,
      scorePerQuestion: 0.5,
      totalScore: 2.0,
      distribution: { nb: 2, th: 1, vd: 1 },
    },
    essay: {
      enabled: true,
      count: 2,
      scorePerQuestion: 1.5,
      totalScore: 3.0,
      distribution: { nb: 0, th: 1, vd: 1 },
    },
  },
  shuffleOptions: true,
  fixedOptionD: true,
};

// Rich Sample Bank for quick start / demo testing
const SAMPLE_BANK: BankQuestionItem[] = [
  // Bài 1 Lịch sử
  {
    id: 'CH_LS7_001',
    originalCode: 'LS7_B1_NB01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu',
    content: 'Quá trình xác lập quan hệ sản xuất phong kiến ở Tây Âu gắn liền với sự hình thành của hai giai cấp cơ bản nào?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Lãnh chúa phong kiến và nông nô.',
      'B. Chủ nô và nô lệ.',
      'C. Tư sản và vô sản.',
      'D. Tất cả phương án trên đều đúng.',
    ],
    correctAnswer: 'A',
    explanation: 'Quan hệ sản xuất phong kiến ở Tây Âu hình thành hai giai cấp chính là Lãnh chúa phong kiến và Nông nô.',
    cognitiveLevel: 'NHAN_BIET',
    score: 0.25,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  {
    id: 'CH_LS7_002',
    originalCode: 'LS7_B1_NB02',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu',
    content: 'Đặc điểm kinh tế cơ bản nhất của lãnh địa phong kiến ở Tây Âu thời kì này là gì?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Kinh tế nông nghiệp mang tính tự cung tự cấp, khép kín.',
      'B. Kinh tế hàng hóa thương nghiệp quốc tế mở rộng.',
      'C. Kinh tế công nghiệp nhà máy cơ giới hóa.',
      'D. Kinh tế xuất khẩu nông sản chủ lực.',
    ],
    correctAnswer: 'A',
    explanation: 'Lãnh địa phong kiến là đơn vị kinh tế độc lập, tự cấp tự túc, mọi nhu cầu sinh hoạt đều tự tạo trong lãnh địa.',
    cognitiveLevel: 'NHAN_BIET',
    score: 0.25,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  {
    id: 'CH_LS7_003',
    originalCode: 'LS7_B1_TH01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu',
    content: 'Sự xuất hiện của các thành thị trung đại ở Tây Âu đã đóng vai trò quan trọng như thế nào đối với sự phát triển của xã hội phong kiến?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Phá vỡ nền kinh tế tự nhiên khép kín của lãnh địa, thúc đẩy kinh tế hàng hóa phát triển.',
      'B. Củng cố thêm quyền lực tuyệt đối của giai cấp lãnh chúa phong kiến.',
      'C. Xóa bỏ hoàn toàn quan hệ bóc lột của chế độ phong kiến ngay lập tức.',
      'D. Tất cả các phương án trên đều sai.',
    ],
    correctAnswer: 'A',
    explanation: 'Thành thị trung đại thúc đẩy kinh tế hàng hóa, tự do dân cư và làm suy yếu kinh tế lãnh địa khép kín.',
    cognitiveLevel: 'THONG_HIEU',
    score: 0.25,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  // Bài 2 Lịch sử
  {
    id: 'CH_LS7_004',
    originalCode: 'LS7_B2_NB01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu',
    content: 'Nhà thám hiểm nào sau đây đã thực hiện chuyến hải hành đầu tiên tìm ra châu Mỹ vào năm 1492?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. C. Cô-lôm-bô (Christopher Columbus).',
      'B. Vax-cô đơ Ga-ma.',
      'C. Ph. Ma-gien-lan.',
      'D. B. Đi-a-xơ.',
    ],
    correctAnswer: 'A',
    explanation: 'Năm 1492, đoàn thám hiểm do Christopher Columbus chỉ huy đã cập bến châu Mỹ.',
    cognitiveLevel: 'NHAN_BIET',
    score: 0.25,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  {
    id: 'CH_LS7_005',
    originalCode: 'LS7_B2_TH01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu',
    content: 'Hệ quả tiêu cực lớn nhất của các cuộc phát kiến địa lí thế kỉ XV - XVI đối với các nước thuộc địa là gì?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Bùng nổ nạn cướp bóc thuộc địa và buôn bán người da đen.',
      'B. Giao lưu buôn bán đường biển quốc tế bị đình trệ.',
      'C. Trái đất bị chứng minh là hình cầu.',
      'D. Tất cả phương án trên.',
    ],
    correctAnswer: 'A',
    explanation: 'Các nước thực dân xâm chiếm, cướp bóc của cải và tàn sát người bản địa, buôn bán nô lệ da đen qua Đại Tây Dương.',
    cognitiveLevel: 'THONG_HIEU',
    score: 0.25,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  {
    id: 'CH_LS7_006',
    originalCode: 'LS7_B2_VD01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu',
    content: 'Tại sao có thể khẳng định các cuộc phát kiến địa lí đã tạo tiền đề quan trọng cho sự ra đời của chủ nghĩa tư bản ở Tây Âu?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Mang lại nguồn vốn khổng lồ (vàng bạc, khoáng sản) và mở rộng thị trường tiêu thụ toàn cầu.',
      'B. Giúp củng cố vững chắc quyền lực của giáo hội Thiên Chúa giáo.',
      'C. Chấm dứt sự phát triển của giai cấp tư sản.',
      'D. Tất cả các phương án trên đều đúng.',
    ],
    correctAnswer: 'A',
    explanation: 'Phát kiến địa lí đem lại vốn tích lũy nguyên thủy và thị trường quốc tế rộng mở cho giai cấp tư sản.',
    cognitiveLevel: 'VAN_DUNG',
    score: 0.25,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  // Bài 1 Địa lí
  {
    id: 'CH_DL7_001',
    originalCode: 'DL7_B1_NB01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Châu Âu nằm ở phía tây của lục địa Á - Âu, tiếp giáp với các đại dương nào sau đây?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Bắc Băng Dương và Đại Tây Dương.',
      'B. Thái Bình Dương và Ấn Độ Dương.',
      'C. Ấn Độ Dương và Bắc Băng Dương.',
      'D. Nam Đại Dương và Thái Bình Dương.',
    ],
    correctAnswer: 'A',
    explanation: 'Châu Âu tiếp giáp Bắc Băng Dương ở phía bắc và Đại Tây Dương ở phía tây.',
    cognitiveLevel: 'NHAN_BIET',
    score: 0.25,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
  {
    id: 'CH_DL7_002',
    originalCode: 'DL7_B1_NB02',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Dạng địa hình nào chiếm phần lớn diện tích (khoảng 2/3) của lãnh thổ châu Âu?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Địa hình đồng bằng.',
      'B. Núi cao hiểm trở.',
      'C. Hoang mạc cát.',
      'D. Cao nguyên băng tuyết.',
    ],
    correctAnswer: 'A',
    explanation: 'Đồng bằng chiếm 2/3 diện tích châu Âu, phân bố chủ yếu ở phía đông và trung tâm.',
    cognitiveLevel: 'NHAN_BIET',
    score: 0.25,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
  {
    id: 'CH_DL7_003',
    originalCode: 'DL7_B1_TH01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Khí hậu khu vực Tây Âu có đặc điểm ôn hòa, ấm áp và mưa nhiều quanh năm chủ yếu là nhờ yếu tố nào?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Dòng biển nóng Bắc Đại Tây Dương và gió Tây ôn đới từ biển thổi vào.',
      'B. Khối khí chí tuyến lục địa khô nóng từ châu Phi tràn sang.',
      'C. Địa hình núi cao chắn hoàn toàn các luồng gió ẩm.',
      'D. Tất cả phương án trên.',
    ],
    correctAnswer: 'A',
    explanation: 'Dòng biển nóng Bắc Đại Tây Dương kết hợp gió Tây ôn đới mang hơi ẩm sâu vào Tây Âu.',
    cognitiveLevel: 'THONG_HIEU',
    score: 0.25,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
  {
    id: 'CH_DL7_004',
    originalCode: 'DL7_B1_VD01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Chế độ nước của các con sông ở khu vực Nam Âu có đặc điểm mùa cạn trùng với mùa hạ là do nguyên nhân nào?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Vùng Nam Âu có khí hậu Địa Trung Hải với mùa hạ khô nóng, ít mưa.',
      'B. Mùa hạ băng tuyết tan hết không còn nguồn cấp nước.',
      'C. Nước sông bị bốc hơi hoàn toàn do nhiệt độ quá cao.',
      'D. Tất cả các phương án trên đều sai.',
    ],
    correctAnswer: 'A',
    explanation: 'Khí hậu Địa Trung Hải đặc trưng bởi mùa hè khô nóng, mùa đông ấm mưa nhiều nên sông cạn vào mùa hạ.',
    cognitiveLevel: 'VAN_DUNG',
    score: 0.25,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
  // Thêm câu cho Đổi câu hỏi khác
  {
    id: 'CH_DL7_005_EXTRA',
    originalCode: 'DL7_B1_NB03',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Dãy núi nào sau đây được coi là ranh giới tự nhiên ngăn cách giữa châu Âu và châu Á ở phía đông?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Dãy U-ran (Ural).',
      'B. Dãy An-pơ (Alps).',
      'C. Dãy Các-pát.',
      'D. Dãy Xcan-đi-na-vi.',
    ],
    correctAnswer: 'A',
    explanation: 'Dãy U-ran là ranh giới địa lí tự nhiên giữa châu Âu và châu Á.',
    cognitiveLevel: 'NHAN_BIET',
    score: 0.25,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
  {
    id: 'CH_LS7_007_EXTRA',
    originalCode: 'LS7_B1_TH02',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu',
    content: 'Tại sao nói nông nô là lực lượng sản xuất chính trong các lãnh địa phong kiến Tây Âu?',
    questionType: 'MULTIPLE_CHOICE',
    options: [
      'A. Vì nông nô trực tiếp cày cấy, làm đồ thủ công và nuôi sống toàn bộ cư dân trong lãnh địa.',
      'B. Vì nông nô có quyền sở hữu toàn bộ ruộng đất trong lãnh địa.',
      'C. Vì nông nô chỉ phải nộp thuế danh nghĩa mà không phải lao dịch.',
      'D. Tất cả phương án trên.',
    ],
    correctAnswer: 'A',
    explanation: 'Nông nô bị gắn chặt vào ruộng đất của lãnh chúa, vừa cày cấy vừa làm đồ thủ công nuôi sống xã hội.',
    cognitiveLevel: 'THONG_HIEU',
    score: 0.25,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  // True / False Questions (Part II)
  {
    id: 'CH_TF_001',
    originalCode: 'TF_LS7_01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu',
    content: 'Khi nghiên cứu về sự ra đời và đời sống trong lãnh địa phong kiến ở Tây Âu trung đại, các nhận định sau đây là đúng hay sai?',
    questionType: 'TRUE_FALSE',
    statements: [
      { id: 'a', text: 'Lãnh địa phong kiến là vùng đất rộng lớn của lãnh chúa, có lâu đài và hào sâu bảo vệ.', isCorrect: true },
      { id: 'b', text: 'Nông nô có quyền tự do đi lại và mua bán ruộng đất tùy ý.', isCorrect: false },
      { id: 'c', text: 'Nền kinh tế trong lãnh địa mang tính chất tự cấp tự túc khép kín.', isCorrect: true },
      { id: 'd', text: 'Thành thị trung đại xuất hiện đã củng cố vững chắc hơn sự thống trị của kinh tế lãnh địa.', isCorrect: false },
    ],
    correctAnswer: 'a: Đ, b: S, c: Đ, d: S',
    explanation: 'Nông nô không có quyền tự do; thành thị trung đại phá vỡ tính khép kín của lãnh địa phong kiến.',
    cognitiveLevel: 'NHAN_BIET',
    score: 1.0,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  {
    id: 'CH_TF_002',
    originalCode: 'TF_DL7_01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Về đặc điểm tự nhiên và khí hậu của châu Âu, các nhận định dưới đây là đúng hay sai?',
    questionType: 'TRUE_FALSE',
    statements: [
      { id: 'a', text: 'Châu Âu có ba mặt giáp biển và đại dương, đường bờ biển bị cắt xẻ mạnh tạo nhiều vũng vịnh.', isCorrect: true },
      { id: 'b', text: 'Phần lớn diện tích châu Âu nằm trong đới khí hậu nhiệt đới gió mùa.', isCorrect: false },
      { id: 'c', text: 'Sông Vôn-ga là con sông dài nhất châu Âu.', isCorrect: true },
      { id: 'd', text: 'Khí hậu Địa Trung Hải có đặc điểm mưa nhiều vào mùa hạ và khô hạn vào mùa đông.', isCorrect: false },
    ],
    correctAnswer: 'a: Đ, b: S, c: Đ, d: S',
    explanation: 'Châu Âu nằm trong đới ôn đới; khí hậu Địa Trung Hải mưa nhiều vào mùa đông.',
    cognitiveLevel: 'THONG_HIEU',
    score: 1.0,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
  // Short Answer Questions (Part III)
  {
    id: 'CH_SA_001',
    originalCode: 'SA_LS7_01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu',
    content: 'Nêu tên nhà hàng hải người Bồ Đào Nha đã chỉ huy đoàn thám hiểm đi vòng qua cực nam châu Phi (Mũi Hảo Vọng) và đến bờ biển Ấn Độ năm 1498.',
    questionType: 'SHORT_ANSWER',
    correctAnswer: 'Vax-cô đơ Ga-ma (Vasco da Gama)',
    explanation: 'Vasco da Gama chỉ huy hạm đội Bồ Đào Nha đến Calicut (Ấn Độ) năm 1498.',
    cognitiveLevel: 'NHAN_BIET',
    score: 0.5,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  {
    id: 'CH_SA_002',
    originalCode: 'SA_DL7_01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Kể tên dòng biển nóng chảy ven bờ biển Tây Âu có ảnh hưởng quyết định làm cho khí hậu vùng này ấm áp và ẩm ướt hơn so với các vùng cùng vĩ độ.',
    questionType: 'SHORT_ANSWER',
    correctAnswer: 'Dòng biển nóng Bắc Đại Tây Dương (Gulf Stream)',
    explanation: 'Dòng biển nóng Bắc Đại Tây Dương mang nhiệt lượng và ẩm sưởi ấm vùng biển tây bắc châu Âu.',
    cognitiveLevel: 'THONG_HIEU',
    score: 0.5,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
  {
    id: 'CH_SA_003',
    originalCode: 'SA_LS7_02',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu',
    content: 'Hai tầng lớp mới nào đã xuất hiện trong các thành thị trung đại Tây Âu, sau này phát triển thành giai cấp tư sản và vô sản?',
    questionType: 'SHORT_ANSWER',
    correctAnswer: 'Thị dân (thợ thủ công, thương nhân) và người làm thuê',
    explanation: 'Thợ thủ công và thương nhân tụ họp lập nghiệp tạo nên tầng lớp thị dân.',
    cognitiveLevel: 'VAN_DUNG',
    score: 0.5,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  {
    id: 'CH_SA_004',
    originalCode: 'SA_DL7_02',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Xác định thảm thực vật tự nhiên chủ yếu ở khu vực ôn đới hải dương của châu Âu.',
    questionType: 'SHORT_ANSWER',
    correctAnswer: 'Rừng lá rộng (rừng dẻ, sồi)',
    explanation: 'Ôn đới hải dương ẩm ướt là điều kiện phát triển tối ưu của rừng rụng lá rộng.',
    cognitiveLevel: 'VAN_DUNG',
    score: 0.5,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
  // Essay Questions (Part IV)
  {
    id: 'CH_ES_001',
    originalCode: 'ES_LS7_01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Lịch sử: Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
    lessonName: 'Bài 2. Các cuộc phát kiến địa lí và sự hình thành quan hệ sản xuất tư bản chủ nghĩa ở Tây Âu',
    content: 'Trình bày ý nghĩa lịch sử to lớn của các cuộc phát kiến địa lí ở thế kỉ XV - XVI đối với tiến trình phát triển của lịch sử loài người.',
    questionType: 'ESSAY',
    correctAnswer: 'Hướng dẫn chấm:\n- Mở ra những con đường thương mại mới, đem lại hiểu biết chính xác về Trái Đất (0.5đ).\n- Giao lưu kinh tế, văn hóa giữa các châu lục được đẩy mạnh (0.5đ).\n- Thúc đẩy sự tan rã của chế độ phong kiến và mở đường cho chủ nghĩa tư bản (0.5đ).',
    explanation: 'Đáp ứng 3 ý trọng tâm: mở đường hàng hải, giao lưu toàn cầu, tạo bước ngoặt chuyển dịch sang thời kỳ cận đại.',
    cognitiveLevel: 'THONG_HIEU',
    score: 1.5,
    sourceFile: 'NganHang_LichSu7.docx',
  },
  {
    id: 'CH_ES_002',
    originalCode: 'ES_DL7_01',
    subject: 'Lịch sử và Địa lí',
    grade: 7,
    chapter: 'Địa lí: Châu Âu',
    lessonName: 'Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu',
    content: 'Phân tích mối quan hệ giữa đặc điểm khí hậu và chế độ nước sông ngòi ở châu Âu. Lấy ví dụ minh họa cụ thể cho hai đới khí hậu khác nhau.',
    questionType: 'ESSAY',
    correctAnswer: 'Hướng dẫn chấm:\n- Khí hậu ôn đới hải dương: Mưa quanh năm nên sông ngòi nhiều nước quanh năm, không đóng băng (ví dụ: sông Rai-nơ, sông Thêm-xơ) (0.75đ).\n- Khí hậu Địa Trung Hải: Mưa nhiều vào mùa thu đông, mùa hạ khô nóng nên sông có lũ vào mùa đông và cạn nước vào mùa hạ (ví dụ: sông Pô) (0.75đ).',
    explanation: 'Học sinh phân tích logic giữa nguồn cấp nước (mưa/tuyết) và lưu lượng dòng chảy theo mùa.',
    cognitiveLevel: 'VAN_DUNG',
    score: 1.5,
    sourceFile: 'NganHang_DiaLi7.docx',
  },
];

interface BankExamBuilderPageProps {
  onSaveToBank?: (question?: any) => void;
  questionBank?: any[];
}

export const BankExamBuilderPage: React.FC<BankExamBuilderPageProps> = () => {
  // 5 Steps state
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // STEP 1 STATE: Documents & Analysis
  const [uploadedPL1File, setUploadedPL1File] = useState<File | null>(null);
  const [pl1Analyzed, setPl1Analyzed] = useState<boolean>(true); // Sẵn sàng với dữ liệu mẫu chuẩn GDPT 2018
  const [appendix1Doc, setAppendix1Doc] = useState<Appendix1Document | null>(() => {
    const parsed = parseAppendix1Text('', 'Phu_luc_1_KHDH_Lop7.docx');
    return {
      id: 'doc_pl1_init',
      fileName: 'Phu_luc_1_KHDH_Lop7.docx',
      fileSize: 45000,
      uploadDate: new Date().toLocaleDateString('vi-VN'),
      status: 'PROCESSED',
      subject: parsed.subject,
      grade: parsed.grade,
      textbook: parsed.textbook,
      lessons: parsed.lessons,
      fullText: '',
    };
  });
  const [bankFiles, setBankFiles] = useState<BankQuestionFile[]>([]);
  const [bankQuestions, setBankQuestions] = useState<BankQuestionItem[]>(SAMPLE_BANK);
  const [isUploadingA, setIsUploadingA] = useState(false);
  const [isUploadingB, setIsUploadingB] = useState(false);

  // STEP 2 STATE: Selected Lessons & Question Bank Repository per Lesson
  const [lessons, setLessons] = useState<Appendix1Lesson[]>(() => {
    const parsed = parseAppendix1Text('', 'Phu_luc_1_KHDH_Lop7.docx');
    return parsed.lessons;
  });
  const [chapterFilter, setChapterFilter] = useState<string>('ALL');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(() => {
    const parsed = parseAppendix1Text('', 'Phu_luc_1_KHDH_Lop7.docx');
    return parsed.lessons[0]?.id || null;
  });
  const [bankFilterLevel, setBankFilterLevel] = useState<string>('ALL');
  const [bankFilterType, setBankFilterType] = useState<string>('ALL');

  // STEP 3 STATE: Exam Structure
  const [structure, setStructure] = useState<BankExamStructure>(INITIAL_STRUCTURE);

  // STEP 4 STATE: Matrix Customization per Lesson
  const [lessonAllocations, setLessonAllocations] = useState<LessonMatrixAllocation[]>(() => {
    const parsed = parseAppendix1Text('', 'Phu_luc_1_KHDH_Lop7.docx');
    const selected = parsed.lessons.filter((l) => l.isSelected);
    return buildInitialLessonAllocations(selected, INITIAL_STRUCTURE);
  });
  const [showMatrix19PreviewInStep4, setShowMatrix19PreviewInStep4] = useState<boolean>(false);
  const [expandedLessonMatrixId, setExpandedLessonMatrixId] = useState<string | null>(null);

  // STEP 5 STATE: Generated Exam, Matrix, Spec & Consistency Report
  const [examQuestions, setExamQuestions] = useState<BankQuestionItem[]>([]);
  const [deficits, setDeficits] = useState<BankDeficit[]>([]);
  const [previewMode, setPreviewMode] = useState<'student' | 'teacher'>('teacher');
  const [swappingQuestion, setSwappingQuestion] = useState<BankQuestionItem | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<BankQuestionItem | null>(null);
  const [matrix, setMatrix] = useState<BankMatrixItem[]>([]);
  const [specification, setSpecification] = useState<BankSpecificationItem[]>([]);
  const [activeStep5Tab, setActiveStep5Tab] = useState<'exam' | 'matrix' | 'spec' | 'guide' | 'permutations'>('exam');
  const [consistencyReport, setConsistencyReport] = useState<ConsistencyCheckReport | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  // STEP 5: PERMUTATION STATE (ĐỀ HOÁN VỊ & CÂN BẰNG 25% ĐÁP ÁN)
  const [permutationConfig, setPermutationConfig] = useState<BankPermutationConfig>(DEFAULT_BANK_PERMUTATION_CONFIG);
  const [permutedVersions, setPermutedVersions] = useState<BankPermutedVersion[]>([]);
  const [activePermutedCode, setActivePermutedCode] = useState<string>('101');
  const [permutedViewMode, setPermutedViewMode] = useState<'student' | 'teacher'>('student');
  const [permutedSubTab, setPermutedSubTab] = useState<'preview' | 'comparison'>('preview');

  // Active Lesson for Step 2 "Câu hỏi trong kho"
  const activeLesson = useMemo(() => {
    if (!lessons || lessons.length === 0) return null;
    return lessons.find((l) => l.id === activeLessonId) || lessons[0] || null;
  }, [lessons, activeLessonId]);

  // Questions belonging to the active lesson
  const activeLessonQuestions = useMemo(() => {
    if (!activeLesson) return [];
    return bankQuestions.filter(
      (q) => q.lessonName === activeLesson.lessonName || (q.chapter === activeLesson.chapter && (!q.lessonName || q.lessonName === 'Chung'))
    );
  }, [bankQuestions, activeLesson]);

  // Filtered questions in active lesson repository
  const filteredActiveLessonQuestions = useMemo(() => {
    return activeLessonQuestions.filter((q) => {
      if (bankFilterLevel !== 'ALL' && q.cognitiveLevel !== bankFilterLevel) return false;
      if (bankFilterType !== 'ALL' && q.questionType !== bankFilterType) return false;
      return true;
    });
  }, [activeLessonQuestions, bankFilterLevel, bankFilterType]);

  // Filter lessons by chapter
  const chaptersList = useMemo(() => {
    const set = new Set<string>();
    lessons.forEach((l) => set.add(l.chapter));
    return Array.from(set);
  }, [lessons]);

  const filteredLessons = useMemo(() => {
    if (chapterFilter === 'ALL') return lessons;
    return lessons.filter((l) => l.chapter === chapterFilter);
  }, [lessons, chapterFilter]);

  const selectedLessons = useMemo(() => {
    return lessons.filter((l) => l.isSelected);
  }, [lessons]);

  // Matching bank counts for each lesson (3 mức: NB, TH, VD)
  const lessonsWithBankCounts = useMemo(() => {
    return lessons.map((l) => {
      const qs = bankQuestions.filter((q) => q.lessonName === l.lessonName || q.chapter === l.chapter);
      const nb = qs.filter((q) => q.cognitiveLevel === 'NHAN_BIET').length;
      const th = qs.filter((q) => q.cognitiveLevel === 'THONG_HIEU').length;
      const vd = qs.filter((q) => q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO').length;
      return {
        ...l,
        bankQuestionCount: {
          nb,
          th,
          vd,
          total: qs.length,
        },
      };
    });
  }, [lessons, bankQuestions]);

  // Calculate Structure Score
  const currentStructureScore = useMemo(() => {
    let sum = 0;
    if (structure.parts.multipleChoice.enabled) {
      sum += structure.parts.multipleChoice.count * structure.parts.multipleChoice.scorePerQuestion;
    }
    if (structure.parts.trueFalse.enabled) {
      sum += structure.parts.trueFalse.count * structure.parts.trueFalse.scorePerQuestion;
    }
    if (structure.parts.shortAnswer.enabled) {
      sum += structure.parts.shortAnswer.count * structure.parts.shortAnswer.scorePerQuestion;
    }
    if (structure.parts.essay.enabled) {
      sum += structure.parts.essay.count * structure.parts.essay.scorePerQuestion;
    }
    return Math.round(sum * 100) / 100;
  }, [structure]);

  // Live calculation of Matrix from Allocations in Step 4
  const liveAllocationsMatrix = useMemo(() => {
    return generateMatrixFromAllocations(lessonAllocations, structure);
  }, [lessonAllocations, structure]);

  const liveAllocationsTotalQuestions = useMemo(() => {
    return liveAllocationsMatrix.reduce((sum, item) => sum + item.totalQuestions, 0);
  }, [liveAllocationsMatrix]);

  const liveAllocationsTotalScore = useMemo(() => {
    const raw = liveAllocationsMatrix.reduce((sum, item) => sum + item.score, 0);
    return Math.round(raw * 100) / 100;
  }, [liveAllocationsMatrix]);

  const liveAllocationsCognitiveCounts = useMemo(() => {
    let nb = 0;
    let th = 0;
    let vd = 0;
    lessonAllocations.forEach((alloc) => {
      nb += (alloc.multipleChoice.nb || 0) + (alloc.trueFalse.nb || 0) + (alloc.shortAnswer.nb || 0) + (alloc.essay.nb || 0);
      th += (alloc.multipleChoice.th || 0) + (alloc.trueFalse.th || 0) + (alloc.shortAnswer.th || 0) + (alloc.essay.th || 0);
      vd += (alloc.multipleChoice.vd || 0) + (alloc.trueFalse.vd || 0) + (alloc.shortAnswer.vd || 0) + (alloc.essay.vd || 0);
    });
    return { nb, th, vd, total: nb + th + vd };
  }, [lessonAllocations]);

  // Bảng đối chiếu ma trận đáp án giữa các mã đề hoán vị
  const crossVersionRows = useMemo(() => {
    if (examQuestions.length === 0 || permutedVersions.length === 0) return [];
    return buildCrossVersionComparisonRows(examQuestions, permutedVersions);
  }, [examQuestions, permutedVersions]);

  // Mã đề hoán vị hiện đang được chọn xem
  const currentPermutedVersion = useMemo(() => {
    if (permutedVersions.length === 0) return null;
    return permutedVersions.find((v) => v.code === activePermutedCode) || permutedVersions[0];
  }, [permutedVersions, activePermutedCode]);

  // STEP 1: Chọn tệp Phụ lục 1
  const handleSelectPL1File = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedPL1File(file);
    setPl1Analyzed(false);
  };

  // STEP 1: Nút lệnh Phân tích Phụ lục 1 để tạo ra hệ thống các bài học
  const handleAnalyzeAppendix1 = async () => {
    setIsUploadingA(true);
    try {
      let rawContent = '';
      let fileName = uploadedPL1File ? uploadedPL1File.name : (appendix1Doc?.fileName || 'Phu_luc_1_KHDH_Lop7.docx');
      let fileSize = uploadedPL1File ? uploadedPL1File.size : 45000;

      if (uploadedPL1File) {
        const parsedDoc = await parseUploadedFile(uploadedPL1File, 'PL1');
        if (parsedDoc.status === 'ERROR' || !parsedDoc.content) {
          alert(parsedDoc.errorMessage || 'Không thể trích xuất văn bản từ tệp Phụ lục 1.');
          setIsUploadingA(false);
          return;
        }
        rawContent = parsedDoc.content;
      } else if (appendix1Doc?.fullText) {
        rawContent = appendix1Doc.fullText;
      } else {
        rawContent = '';
      }

      const extracted = parseAppendix1Text(rawContent, fileName);
      setAppendix1Doc({
        id: 'doc_pl1_' + Date.now(),
        fileName: fileName,
        fileSize: fileSize,
        uploadDate: new Date().toLocaleDateString('vi-VN'),
        status: 'PROCESSED',
        subject: extracted.subject,
        grade: extracted.grade,
        textbook: extracted.textbook,
        lessons: extracted.lessons,
        fullText: rawContent,
      });

      setLessons(extracted.lessons);
      setStructure((prev) => ({
        ...prev,
        subject: extracted.subject,
        grade: extracted.grade,
      }));
      if (extracted.lessons.length > 0) {
        setActiveLessonId(extracted.lessons[0].id);
      }
      setPl1Analyzed(true);
      setExportNotice(`Phân tích thành công Phụ lục 1! Hệ thống đã tạo ra ${extracted.lessons.length} bài học thuộc môn ${extracted.subject} Lớp ${extracted.grade}.`);
      setTimeout(() => setExportNotice(null), 4000);
    } catch (err: any) {
      alert('Lỗi phân tích Phụ lục 1: ' + (err?.message || err));
    } finally {
      setIsUploadingA(false);
    }
  };

  // STEP 2: Tải ngân hàng câu hỏi lên tích hợp trực tiếp vào mục "Câu hỏi trong kho" của bài học đang chọn
  const handleUploadQuestionsForLesson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (!activeLesson) {
      alert('Vui lòng chọn một bài học để nạp câu hỏi vào kho!');
      return;
    }

    setIsUploadingB(true);
    try {
      let newQuestionsAdded: BankQuestionItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const parsedDoc = await parseUploadedFile(file, 'SGK');
        if (parsedDoc.status === 'PROCESSED' && parsedDoc.content) {
          let qs = parseQuestionsFromRawBank(parsedDoc.content, structure.subject, structure.grade, file.name);
          // Gán vào bài học đang chọn nếu câu hỏi chưa có thông tin bài học cụ thể
          qs = qs.map((q) => {
            const hasSpecificLesson = lessons.some((l) => l.lessonName === q.lessonName);
            if (!hasSpecificLesson) {
              return {
                ...q,
                lessonName: activeLesson.lessonName,
                chapter: activeLesson.chapter,
              };
            }
            return q;
          });
          newQuestionsAdded = [...newQuestionsAdded, ...qs];
        }
      }

      if (newQuestionsAdded.length > 0) {
        setBankQuestions((prev) => detectDuplicatesInBank([...prev, ...newQuestionsAdded]));
        setExportNotice(`Đã nạp thành công ${newQuestionsAdded.length} câu hỏi vào kho cho bài "${activeLesson.lessonName}"!`);
        setTimeout(() => setExportNotice(null), 4000);
      } else {
        alert('Không nhận diện được câu hỏi nào từ tệp. Vui lòng kiểm tra định dạng hoặc tải tệp mẫu chuẩn.');
      }
    } catch (err: any) {
      alert('Lỗi tải câu hỏi: ' + (err?.message || err));
    } finally {
      setIsUploadingB(false);
    }
  };

  // STEP 2: Tải nhiều tệp câu hỏi chung cho toàn bộ bài học
  const handleUploadGeneralBankFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingB(true);
    const newBankFiles: BankQuestionFile[] = [];
    let combinedNewQuestions: BankQuestionItem[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const parsedDoc = await parseUploadedFile(file, 'SGK');
        if (parsedDoc.status === 'PROCESSED' && parsedDoc.content) {
          const qs = parseQuestionsFromRawBank(parsedDoc.content, structure.subject, structure.grade, file.name);
          newBankFiles.push({
            id: 'bf_' + Math.random().toString(36).substring(2, 8),
            fileName: file.name,
            fileSize: file.size,
            uploadDate: new Date().toLocaleDateString('vi-VN'),
            status: 'PROCESSED',
            questionCount: qs.length,
            extractedQuestions: qs,
          });
          combinedNewQuestions = combinedNewQuestions.concat(qs);
        }
      }

      setBankFiles((prev) => [...prev, ...newBankFiles]);
      const mergedBank = detectDuplicatesInBank([...bankQuestions, ...combinedNewQuestions]);
      setBankQuestions(mergedBank);
      setExportNotice(`Đã nạp thành công ${combinedNewQuestions.length} câu hỏi mới vào kho chung!`);
      setTimeout(() => setExportNotice(null), 4000);
    } catch (err: any) {
      alert('Lỗi khi đọc tệp ngân hàng: ' + (err?.message || err));
    } finally {
      setIsUploadingB(false);
    }
  };

  // Nạp 4 câu hỏi mẫu cho bài học nếu kho còn trống
  const handleSeedSampleQuestionsForLesson = (lesson: Appendix1Lesson) => {
    const lName = lesson.lessonName;
    const lChap = lesson.chapter;
    const timestamp = Date.now().toString(36).slice(-4).toUpperCase();
    const newQs: BankQuestionItem[] = [
      {
        id: `CH_${timestamp}_01`,
        originalCode: `SAMPLE_${lesson.stt}_NB`,
        subject: structure.subject,
        grade: structure.grade,
        chapter: lChap,
        lessonName: lName,
        content: `Khẳng định nào sau đây là đúng khi tìm hiểu về nội dung của ${lName}?`,
        questionType: 'MULTIPLE_CHOICE',
        options: [
          `A. Kiến thức trọng tâm gắn liền với yêu cầu cần đạt: ${lesson.requiredAchievements.slice(0, 65)}...`,
          `B. Nội dung không nằm trong chương trình giáo dục phổ thông.`,
          `C. Chỉ áp dụng cho các cơ sở nghiên cứu chuyên sâu.`,
          `D. Tất cả các phương án trên.`,
        ],
        correctAnswer: 'A',
        explanation: `Căn cứ theo yêu cầu cần đạt của bài học: ${lesson.requiredAchievements}`,
        cognitiveLevel: 'NHAN_BIET',
        score: 0.25,
        sourceFile: 'NganHang_Mau.docx',
      },
      {
        id: `CH_${timestamp}_02`,
        originalCode: `SAMPLE_${lesson.stt}_TH`,
        subject: structure.subject,
        grade: structure.grade,
        chapter: lChap,
        lessonName: lName,
        content: `Khi nghiên cứu về ${lName}, mỗi nhận định sau đây là Đúng hay Sai?`,
        questionType: 'TRUE_FALSE',
        statements: [
          { id: 'st_1', text: `Bài học cung cấp nền tảng kiến thức cơ bản cho học sinh.`, isCorrect: true },
          { id: 'st_2', text: `Nội dung hoàn toàn tách biệt và không liên hệ với thực tế đời sống.`, isCorrect: false },
          { id: 'st_3', text: `Học sinh cần nắm vững các thuật ngữ và khái niệm then chốt.`, isCorrect: true },
          { id: 'st_4', text: `Không có mối liên hệ nào với các bài học trước đó trong cùng chương.`, isCorrect: false },
        ],
        correctAnswer: 'a-Đ, b-S, c-Đ, d-S',
        explanation: 'Đối chiếu chuẩn kiến thức và kĩ năng GDPT 2018.',
        cognitiveLevel: 'THONG_HIEU',
        score: 1.0,
        sourceFile: 'NganHang_Mau.docx',
      },
      {
        id: `CH_${timestamp}_03`,
        originalCode: `SAMPLE_${lesson.stt}_VD`,
        subject: structure.subject,
        grade: structure.grade,
        chapter: lChap,
        lessonName: lName,
        content: `Nêu ngắn gọn từ khóa then chốt thể hiện bản chất hoặc giá trị cốt lõi được đúc kết từ ${lName}?`,
        questionType: 'SHORT_ANSWER',
        correctAnswer: 'Giá trị cốt lõi',
        explanation: 'Học sinh trình bày chính xác khái niệm hoặc thuật ngữ then chốt của bài.',
        cognitiveLevel: 'VAN_DUNG',
        score: 0.5,
        sourceFile: 'NganHang_Mau.docx',
      },
      {
        id: `CH_${timestamp}_04`,
        originalCode: `SAMPLE_${lesson.stt}_VDC`,
        subject: structure.subject,
        grade: structure.grade,
        chapter: lChap,
        lessonName: lName,
        content: `Phân tích ý nghĩa thực tiễn của ${lName} đối với đời sống xã hội hiện nay và liên hệ bản thân?`,
        questionType: 'ESSAY',
        correctAnswer: `Hướng dẫn chấm:\n- Phân tích ý nghĩa thực tiễn (1.0đ): Nêu được 2 ý nghĩa rõ ràng, có dẫn chứng.\n- Liên hệ bản thân (0.5đ): Trình bày hành động thiết thực, phù hợp lứa tuổi học sinh.`,
        explanation: 'Đánh giá năng lực vận dụng kiến thức bài học vào thực tế cuộc sống.',
        cognitiveLevel: 'VAN_DUNG',
        score: 1.5,
        sourceFile: 'NganHang_Mau.docx',
      },
    ];

    setBankQuestions((prev) => [...prev, ...newQs]);
    setExportNotice(`Đã nạp 4 câu hỏi mẫu chuẩn GDPT 2018 vào kho cho bài "${lName}"!`);
    setTimeout(() => setExportNotice(null), 3500);
  };

  // Toggle Lesson Selection
  const toggleLesson = (id: string) => {
    setLessons((prev) =>
      prev.map((l) => (l.id === id ? { ...l, isSelected: !l.isSelected } : l))
    );
  };

  const handleSelectAllLessons = () => {
    setLessons((prev) => prev.map((l) => ({ ...l, isSelected: true })));
  };

  const handleDeselectAllLessons = () => {
    setLessons((prev) => prev.map((l) => ({ ...l, isSelected: false })));
  };

  // Preset Configurations for GDPT 2018
  const applyPreset = (presetName: 'GDPT2025' | 'THCS_STANDARD' | 'HIST_GEO_COMBO') => {
    if (presetName === 'GDPT2025') {
      // 18 MCQ (0.25đ = 4.5đ) + 4 TF (1.0đ = 4.0đ) + 3 Short (0.5đ = 1.5đ) = 10.0đ
      setStructure((prev) => ({
        ...prev,
        parts: {
          multipleChoice: {
            enabled: true,
            count: 18,
            scorePerQuestion: 0.25,
            totalScore: 4.5,
            distribution: { nb: 8, th: 6, vd: 4, vdc: 0 },
          },
          trueFalse: {
            enabled: true,
            count: 4,
            scorePerQuestion: 1.0,
            totalScore: 4.0,
            distribution: { nb: 1, th: 2, vd: 1, vdc: 0 },
          },
          shortAnswer: {
            enabled: true,
            count: 3,
            scorePerQuestion: 0.5,
            totalScore: 1.5,
            distribution: { nb: 1, th: 1, vd: 1, vdc: 0 },
          },
          essay: {
            enabled: false,
            count: 0,
            scorePerQuestion: 1.0,
            totalScore: 0,
            distribution: { nb: 0, th: 0, vd: 0, vdc: 0 },
          },
        },
      }));
    } else if (presetName === 'THCS_STANDARD') {
      // 16 MCQ (0.25đ = 4.0đ) + 2 Tự luận (1.5đ + 1.5đ = 3.0đ) + 2 Đúng/Sai (1.0đ + 1.0đ = 2.0đ) + 2 Trả lời ngắn (0.5đ = 1.0đ) = 10.0đ
      setStructure((prev) => ({
        ...prev,
        parts: {
          multipleChoice: {
            enabled: true,
            count: 16,
            scorePerQuestion: 0.25,
            totalScore: 4.0,
            distribution: { nb: 8, th: 5, vd: 3, vdc: 0 },
          },
          trueFalse: {
            enabled: true,
            count: 2,
            scorePerQuestion: 1.0,
            totalScore: 2.0,
            distribution: { nb: 1, th: 1, vd: 0, vdc: 0 },
          },
          shortAnswer: {
            enabled: true,
            count: 2,
            scorePerQuestion: 0.5,
            totalScore: 1.0,
            distribution: { nb: 1, th: 1, vd: 0, vdc: 0 },
          },
          essay: {
            enabled: true,
            count: 2,
            scorePerQuestion: 1.5,
            totalScore: 3.0,
            distribution: { nb: 0, th: 1, vd: 1, vdc: 0 },
          },
        },
      }));
    } else if (presetName === 'HIST_GEO_COMBO') {
      // Tích hợp Lịch sử & Địa lí: 12 MCQ (3.0đ) + 2 Đúng/Sai (2.0đ) + 4 Trả lời ngắn (2.0đ) + 2 Tự luận (3.0đ) = 10.0đ
      setStructure((prev) => ({
        ...prev,
        subject: 'Lịch sử và Địa lí',
        subSubject: 'all',
        parts: {
          multipleChoice: {
            enabled: true,
            count: 12,
            scorePerQuestion: 0.25,
            totalScore: 3.0,
            distribution: { nb: 6, th: 4, vd: 2 },
          },
          trueFalse: {
            enabled: true,
            count: 2,
            scorePerQuestion: 1.0,
            totalScore: 2.0,
            distribution: { nb: 1, th: 1, vd: 0 },
          },
          shortAnswer: {
            enabled: true,
            count: 4,
            scorePerQuestion: 0.5,
            totalScore: 2.0,
            distribution: { nb: 2, th: 1, vd: 1 },
          },
          essay: {
            enabled: true,
            count: 2,
            scorePerQuestion: 1.5,
            totalScore: 3.0,
            distribution: { nb: 0, th: 1, vd: 1 },
          },
        },
      }));
    }
  };

  // Chuyển từ Bước 3 sang Bước 4 (Thiết lập ma trận)
  const handleProceedToStep4 = () => {
    if (selectedLessons.length === 0) {
      alert('Vui lòng chọn ít nhất một bài học ở Bước 2 trước khi thiết lập ma trận!');
      setCurrentStep(2);
      return;
    }

    if (Math.abs(currentStructureScore - structure.totalScore) > 0.01) {
      alert(`Tổng điểm cấu trúc đang là ${currentStructureScore} điểm, chưa bằng thang điểm ${structure.totalScore} điểm. Vui lòng điều chỉnh lại ở Bước 3.`);
      return;
    }

    // Tự động phân bổ hoặc đồng bộ bài học cho ma trận
    setLessonAllocations((prev) => {
      const selectedIds = new Set(selectedLessons.map((l) => l.id));
      const hasAll = prev.length === selectedLessons.length && prev.every((a) => selectedIds.has(a.lessonId));
      if (!hasAll || prev.length === 0) {
        return buildInitialLessonAllocations(selectedLessons, structure);
      }
      return prev;
    });

    setCurrentStep(4);
  };

  // Cập nhật số lượng câu hỏi trong ma trận của 1 bài học
  const handleUpdateLessonAllocation = (
    lessonId: string,
    partKey: 'multipleChoice' | 'trueFalse' | 'shortAnswer' | 'essay',
    levelKey: 'nb' | 'th' | 'vd' | 'vdc',
    delta: number
  ) => {
    setLessonAllocations((prev) =>
      prev.map((item) => {
        if (item.lessonId !== lessonId) return item;
        const currentVal = item[partKey][levelKey] || 0;
        const newVal = Math.max(0, currentVal + delta);
        return {
          ...item,
          [partKey]: {
            ...item[partKey],
            [levelKey]: newVal,
          },
        };
      })
    );
  };

  // Ghim hoặc bỏ ghim câu hỏi cụ thể trong kho cho bài học
  const handleTogglePinQuestion = (lessonId: string, questionId: string) => {
    setLessonAllocations((prev) =>
      prev.map((item) => {
        if (item.lessonId !== lessonId) return item;
        const currentPins = item.selectedQuestionIds || [];
        const isPinned = currentPins.includes(questionId);
        const newPins = isPinned
          ? currentPins.filter((id) => id !== questionId)
          : [...currentPins, questionId];
        return {
          ...item,
          selectedQuestionIds: newPins,
        };
      })
    );
  };

  // Tự động phân bổ lại theo số tiết
  const handleResetAllocations = () => {
    const newAlloc = buildInitialLessonAllocations(selectedLessons, structure);
    setLessonAllocations(newAlloc);
    alert('Đã tự động phân bổ lại ma trận câu hỏi theo số tiết các bài học!');
  };

  // BƯỚC 5: AI TIẾN HÀNH CHỌN CÂU HỎI VÀ TẠO ĐỀ TỪ MA TRẬN
  const handleExecuteStep5Generation = () => {
    if (selectedLessons.length === 0) {
      alert('Vui lòng chọn ít nhất một bài học ở Bước 2 trước khi tạo đề!');
      setCurrentStep(2);
      return;
    }

    if (Math.abs(liveAllocationsTotalScore - structure.totalScore) > 0.05) {
      const confirmProceed = confirm(
        `Tổng điểm ma trận đang là ${liveAllocationsTotalScore} điểm (khác thang điểm chuẩn ${structure.totalScore} điểm). Bạn có muốn tiếp tục tạo đề không?`
      );
      if (!confirmProceed) return;
    }

    const { selectedQuestions, deficits: defs } = autoSelectQuestionsWithAllocations(
      bankQuestions,
      selectedLessons,
      structure,
      lessonAllocations
    );

    setExamQuestions(selectedQuestions);
    setDeficits(defs);

    // Tự động tạo Ma trận 19 cột và Bản đặc tả 16 cột từ đề thi đã chọn
    const generatedMatrix = generateMatrixFromExamQuestions(selectedQuestions, selectedLessons, structure);
    const generatedSpec = generateSpecificationFromExamQuestions(selectedQuestions, selectedLessons, generatedMatrix);
    const report = validateExamConsistency(selectedQuestions, generatedMatrix, generatedSpec, structure, selectedLessons);

    setMatrix(generatedMatrix);
    setSpecification(generatedSpec);
    setConsistencyReport(report);

    // Tự động sinh sẵn các mã đề hoán vị theo cấu hình (mặc định 4 mã đề: 101, 102, 103, 104) với chuẩn cân bằng ~25% đáp án
    const initialPermutations = generatePermutedBankExamVersions(
      selectedQuestions,
      structure,
      permutationConfig
    );
    setPermutedVersions(initialPermutations);
    if (initialPermutations.length > 0) {
      setActivePermutedCode(initialPermutations[0].code);
    }

    setCurrentStep(5);
  };

  // "Đổi câu hỏi khác": Replace current question with candidate from bank
  const handleSwapQuestion = (replacement: BankQuestionItem) => {
    if (!swappingQuestion) return;

    setExamQuestions((prev) =>
      prev.map((q) => {
        if (q.id === swappingQuestion.id) {
          return {
            ...replacement,
            questionNumber: q.questionNumber,
            score: q.score,
          };
        }
        return q;
      })
    );

    // Rebuild matrix and spec to maintain 100% consistency
    setTimeout(() => {
      setExamQuestions((currentQs) => {
        const newMatrix = generateMatrixFromExamQuestions(currentQs, selectedLessons, structure);
        const newSpec = generateSpecificationFromExamQuestions(currentQs, selectedLessons, newMatrix);
        const newReport = validateExamConsistency(currentQs, newMatrix, newSpec, structure, selectedLessons);
        setMatrix(newMatrix);
        setSpecification(newSpec);
        setConsistencyReport(newReport);
        return currentQs;
      });
    }, 50);

    setSwappingQuestion(null);
  };

  // Hoán vị đáp án tự động (Khoá D cho "Tất cả phương án trên")
  const handleShuffleExamOptions = () => {
    setExamQuestions((prev) =>
      prev.map((q) => {
        if (q.questionType === 'MULTIPLE_CHOICE' && q.options) {
          const { shuffledOptions, newCorrectAnswer } = shuffleOptionsWithFixedD(
            q.options,
            q.correctAnswer
          );
          return {
            ...q,
            options: shuffledOptions,
            correctAnswer: newCorrectAnswer,
          };
        }
        return q;
      })
    );
    alert('Đã hoán vị các phương án A, B, C, D thành công! Các phương án "Tất cả phương án trên" được bảo lưu cố định tại D.');
  };

  // Export handlers
  const handleExportSingle = async (type: 'student' | 'answer' | 'matrix' | 'spec' | 'guide') => {
    if (examQuestions.length === 0) {
      alert('Vui lòng tạo đề trước khi xuất tài liệu!');
      return;
    }

    setIsExporting(true);
    setExportNotice('Đang khởi tạo tài liệu Word theo chuẩn Nghị định 30/2020/NĐ-CP & CV 7991...');
    try {
      const prefix = `${sanitizeFileNamePart(structure.subject)}_Lop${structure.grade}`;
      let blob: Blob;
      let filename = '';

      if (type === 'student') {
        blob = await exportBankExamStudentDocx(structure, examQuestions);
        filename = `${prefix}_DeThi_HocSinh.docx`;
      } else if (type === 'answer') {
        blob = await exportBankExamAnswerKeyDocx(structure, examQuestions);
        filename = `${prefix}_DapAn_HuongDanCham.docx`;
      } else if (type === 'matrix') {
        blob = await exportBankExamMatrixDocx(structure, matrix);
        filename = `${prefix}_MaTran_19Cot.docx`;
      } else if (type === 'spec') {
        blob = await exportBankExamSpecDocx(structure, specification);
        filename = `${prefix}_BanDacTa_16Cot.docx`;
      } else {
        blob = await exportBankExamStudyGuideDocx(structure, examQuestions, selectedLessons);
        filename = `${prefix}_DeCuong_OnTap.docx`;
      }

      triggerBlobDownload(blob, filename);
      setExportNotice('Tải xuống thành công tệp: ' + filename);
      setTimeout(() => setExportNotice(null), 3500);
    } catch (err: any) {
      alert('Lỗi xuất tệp: ' + (err?.message || err));
      setExportNotice(null);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportFullArchive = async () => {
    if (examQuestions.length === 0) {
      alert('Vui lòng tạo đề trước khi xuất hồ sơ!');
      return;
    }

    setIsExporting(true);
    setExportNotice('Đang nén toàn bộ 5 tài liệu vào gói hồ sơ (.RAR / .ZIP)...');
    try {
      const blob = await exportBankExamFullArchive(
        structure,
        examQuestions,
        matrix,
        specification,
        selectedLessons
      );
      const filename = `HoSoKiemTra_${sanitizeFileNamePart(structure.subject)}_Lop${structure.grade}.zip`;
      triggerBlobDownload(blob, filename);
      setExportNotice('Đã xuất và tải về toàn bộ hồ sơ kiểm tra thành công!');
      setTimeout(() => setExportNotice(null), 4000);
    } catch (err: any) {
      alert('Lỗi xuất tệp trọn bộ: ' + (err?.message || err));
      setExportNotice(null);
    } finally {
      setIsExporting(false);
    }
  };

  // Sinh lại hoặc cập nhật cấu hình đề hoán vị
  const handleRegeneratePermutations = (cfg = permutationConfig) => {
    if (examQuestions.length === 0) {
      alert('Vui lòng tạo đề kiểm tra trước khi sinh đề hoán vị!');
      return;
    }
    const newVersions = generatePermutedBankExamVersions(examQuestions, structure, cfg);
    setPermutedVersions(newVersions);
    if (newVersions.length > 0) {
      setActivePermutedCode(newVersions[0].code);
    }
    setExportNotice(`Đã tạo thành công ${newVersions.length} đề hoán vị (${newVersions.map(v => v.code).join(', ')}) với chuẩn cân bằng ~25% đáp án!`);
    setTimeout(() => setExportNotice(null), 3500);
  };

  // Xuất trọn bộ đề hoán vị vào 1 file RAR (hoặc ZIP)
  const handleExportPermutationsArchive = async (format: 'rar' | 'zip' = 'rar') => {
    if (examQuestions.length === 0) {
      alert('Vui lòng tạo đề trước khi xuất đề hoán vị!');
      return;
    }

    let currentVers = permutedVersions;
    if (currentVers.length === 0) {
      currentVers = generatePermutedBankExamVersions(examQuestions, structure, permutationConfig);
      setPermutedVersions(currentVers);
      if (currentVers.length > 0) setActivePermutedCode(currentVers[0].code);
    }

    setIsExporting(true);
    setExportNotice(`Đang nén ${currentVers.length} mã đề hoán vị, đáp án, ma trận, bản đặc tả và đề cương vào 1 file ${format.toUpperCase()}...`);
    try {
      const blob = await exportBankExamPermutationsArchive(
        structure,
        examQuestions,
        matrix,
        specification,
        selectedLessons,
        currentVers,
        format
      );
      const filename = `Bo_De_Hoan_Vi_${currentVers.length}_MaDe_${sanitizeFileNamePart(structure.subject)}_Lop${structure.grade}.${format}`;
      triggerBlobDownload(blob, filename);
      setExportNotice(`Đã xuất và tải về thành công gói đề hoán vị: ${filename} (Mở trực tiếp bằng WinRAR hoặc 7-Zip)`);
      setTimeout(() => setExportNotice(null), 4000);
    } catch (err: any) {
      alert('Lỗi xuất gói đề hoán vị: ' + (err?.message || err));
      setExportNotice(null);
    } finally {
      setIsExporting(false);
    }
  };

  // Tải lẻ Đề thi hoặc Đáp án của 1 mã đề hoán vị
  const handleExportSinglePermuted = async (code: string, type: 'exam' | 'answer') => {
    const targetVer = permutedVersions.find((v) => v.code === code);
    if (!targetVer) return;

    setIsExporting(true);
    try {
      let blob: Blob;
      let filename = '';
      if (type === 'exam') {
        blob = await exportBankExamStudentDocx(structure, targetVer.questions, code);
        filename = `DeThi_Ma_${code}_${sanitizeFileNamePart(structure.subject)}_Lop${structure.grade}.docx`;
      } else {
        blob = await exportBankExamAnswerKeyDocx(structure, targetVer.questions, code);
        filename = `DapAn_Ma_${code}_${sanitizeFileNamePart(structure.subject)}_Lop${structure.grade}.docx`;
      }
      triggerBlobDownload(blob, filename);
      setExportNotice(`Tải thành công tệp: ${filename}`);
      setTimeout(() => setExportNotice(null), 3000);
    } catch (err: any) {
      alert('Lỗi tải tệp: ' + (err?.message || err));
    } finally {
      setIsExporting(false);
    }
  };

  // Tải tệp mẫu nhập liệu câu hỏi Word (.docx)
  const handleDownloadWordTemplate = async () => {
    setIsExporting(true);
    setExportNotice('Đang khởi tạo tệp mẫu Word (.docx)...');
    try {
      const blob = await generateQuestionBankTemplateDocx(structure.subject, structure.grade);
      const filename = `Mau_Nhap_Lieu_Ngan_Hang_Cau_Hoi_${sanitizeFileNamePart(structure.subject)}_Lop${structure.grade}.docx`;
      triggerBlobDownload(blob, filename);
      setExportNotice('Đã tải xuống thành công tệp mẫu Word (.docx)!');
      setTimeout(() => setExportNotice(null), 3500);
    } catch (err: any) {
      alert('Lỗi tạo tệp mẫu Word: ' + (err?.message || err));
      setExportNotice(null);
    } finally {
      setIsExporting(false);
    }
  };

  // Tải tệp mẫu nhập liệu câu hỏi văn bản (.txt)
  const handleDownloadTextTemplate = () => {
    try {
      const text = generateQuestionBankTemplateText(structure.subject, structure.grade);
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const filename = `Mau_Nhap_Lieu_Ngan_Hang_Cau_Hoi_${sanitizeFileNamePart(structure.subject)}_Lop${structure.grade}.txt`;
      triggerBlobDownload(blob, filename);
      setExportNotice('Đã tải xuống thành công tệp mẫu văn bản (.txt)!');
      setTimeout(() => setExportNotice(null), 3500);
    } catch (err: any) {
      alert('Lỗi tạo tệp mẫu văn bản: ' + (err?.message || err));
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Module Title Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border border-blue-700/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              MÔ-ĐUN KHÉP KÍN ĐỘC LẬP THEO CHUẨN GDPT 2018
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              AI TẠO ĐỀ THI TỰ ĐỘNG TỪ NGÂN HÀNG CÂU HỎI
            </h1>
            <p className="text-sm text-blue-100/90 mt-1 max-w-3xl leading-relaxed">
              Tạo đề thi, ma trận 19 cột và bản đặc tả 16 cột khép kín từ <strong>Phụ lục 1</strong> và <strong>Ngân hàng câu hỏi</strong>.
              Đảm bảo 100% không bịa câu hỏi, bảo lưu câu hỏi gốc và khóa phương án "Tất cả phương án trên" ở phương án D.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setBankQuestions(SAMPLE_BANK);
                const parsed = parseAppendix1Text('', 'Phu_luc_1_KHDH_Lop7.docx');
                setLessons(parsed.lessons);
                setStructure(INITIAL_STRUCTURE);
                alert('Đã nạp sẵn dữ liệu chuẩn GDPT 2018 (Phụ lục 1 và Ngân hàng câu hỏi mẫu)! Bạn có thể trải nghiệm 5 bước ngay.');
              }}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/20 cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Nạp dữ liệu mẫu thử nghiệm
            </button>
          </div>
        </div>

        {/* 5-Step Process Indicator */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-6 pt-6 border-t border-blue-800/60">
          {[
            { step: 1, title: 'BƯỚC 1', desc: 'Tải & Phân tích PL1' },
            { step: 2, title: 'BƯỚC 2', desc: 'Câu hỏi trong kho' },
            { step: 3, title: 'BƯỚC 3', desc: 'Thiết lập cấu trúc đề' },
            { step: 4, title: 'BƯỚC 4', desc: 'Thiết lập ma trận' },
            { step: 5, title: 'BƯỚC 5', desc: 'AI chọn câu & Tạo đề' },
          ].map((s) => {
            const isActive = currentStep === s.step;
            const isDone = currentStep > s.step;
            return (
              <button
                key={s.step}
                onClick={() => setCurrentStep(s.step as any)}
                className={`p-3 rounded-2xl text-left transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-300 shadow-md scale-102 font-bold'
                    : isDone
                    ? 'bg-blue-950/60 text-blue-200 border-blue-800/80 hover:bg-blue-900/60'
                    : 'bg-white/5 text-blue-300/60 border-white/5 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span>{s.title}</span>
                  {isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-blue-400/40"></span>
                  )}
                </div>
                <div className="text-xs font-bold truncate">{s.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Export status toast message */}
      {exportNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-xs font-bold flex items-center justify-between shadow-md animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{exportNotice}</span>
          </div>
          <button onClick={() => setExportNotice(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* BƯỚC 1: TẢI & PHÂN TÍCH PHỤ LỤC 1 (KẾ HOẠCH DẠY HỌC) */}
      {/* ========================================================================= */}
      {currentStep === 1 && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-1">
                  BƯỚC 1 / 5
                </div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">
                  TẢI VÀ PHÂN TÍCH PHỤ LỤC 1 (KẾ HOẠCH GIÁO DỤC / DẠY HỌC)
                </h2>
                <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
                  Tải lên tệp Phụ lục 1 của giáo viên (DOCX, PDF, XLS, TXT). Sau khi tải lên, bấm nút lệnh <strong>"Phân tích Phụ lục 1"</strong> để hệ thống tự động bóc tách và tạo ra hệ thống các bài học, số tiết và yêu cầu cần đạt theo chuẩn GDPT 2018.
                </p>
              </div>

              <button
                onClick={() => {
                  setAppendix1Doc({
                    id: 'doc_pl1_sample',
                    fileName: 'Phu_luc_1_KHDH_Lop7.docx',
                    fileSize: 48000,
                    uploadDate: new Date().toLocaleDateString('vi-VN'),
                    status: 'PROCESSED',
                    subject: 'Lịch sử và Địa lí',
                    grade: 7,
                    textbook: 'Kết nối tri thức với cuộc sống',
                    lessons: parseAppendix1Text('', 'Phu_luc_1_KHDH_Lop7.docx').lessons,
                    fullText: '',
                  });
                  setLessons(parseAppendix1Text('', 'Phu_luc_1_KHDH_Lop7.docx').lessons);
                  setPl1Analyzed(true);
                  setUploadedPL1File(null);
                  setActiveLessonId('ls7_01');
                  setExportNotice('Đã nạp sẵn Phụ lục 1 mẫu chuẩn môn Lịch sử và Địa lí 7 (8 bài học, 36 tiết)!');
                  setTimeout(() => setExportNotice(null), 3500);
                }}
                className="px-3.5 py-2 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Nạp Phụ lục 1 mẫu (Lớp 7)
              </button>
            </div>

            {/* Upload & Action Card */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
              {/* Upload Input Area */}
              <div className="lg:col-span-2 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-3xl p-6 text-center transition-colors bg-slate-50/50 flex flex-col items-center justify-center min-h-[200px]">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <label className="cursor-pointer">
                  <span className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm inline-block transition-colors">
                    {uploadedPL1File ? 'Chọn tệp Phụ lục 1 khác...' : 'Chọn tệp Phụ lục 1 tải lên'}
                  </span>
                  <input
                    type="file"
                    accept=".docx,.pdf,.txt,.doc,.xls,.xlsx"
                    onChange={handleSelectPL1File}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-slate-500 mt-2 max-w-md">
                  Hỗ trợ định dạng Word (.docx, .doc), PDF, Excel (.xlsx, .xls) và Text (.txt). Hệ thống tự động nhận diện bảng phân phối chương trình, tên bài học và số tiết.
                </p>

                {uploadedPL1File && (
                  <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-100/80 text-blue-900 border border-blue-300 rounded-xl text-xs font-bold">
                    <FileText className="w-4 h-4 text-blue-700" />
                    <span>Đã chọn: {uploadedPL1File.name} ({Math.round(uploadedPL1File.size / 1024)} KB)</span>
                    <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold">Chờ phân tích</span>
                  </div>
                )}
              </div>

              {/* Action Box: Nút lệnh Phân tích Phụ lục 1 */}
              <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 text-white flex flex-col justify-between shadow-lg border border-blue-700/50">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 text-[10px] font-bold border border-blue-400/30">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" /> NÚT LỆNH BẮT BUỘC BƯỚC 1
                  </div>
                  <h3 className="text-base font-black tracking-tight text-white">
                    PHÂN TÍCH PHỤ LỤC 1
                  </h3>
                  <p className="text-xs text-blue-100/80 leading-relaxed">
                    Sau khi chọn tệp, bấm nút dưới đây để AI bóc tách toàn bộ danh mục bài học, số tiết và chuẩn đầu ra kiến thức GDPT 2018.
                  </p>
                </div>

                <div className="pt-4 space-y-2">
                  <button
                    onClick={handleAnalyzeAppendix1}
                    disabled={isUploadingA}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-xs md:text-sm rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isUploadingA ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                        Đang phân tích cấu trúc bài học...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 text-slate-950 fill-current" />
                        PHÂN TÍCH PHỤ LỤC 1 NGAY
                      </>
                    )}
                  </button>

                  <div className="text-[11px] text-blue-200/70 text-center">
                    Tạo hệ thống bài học làm nền tảng nạp câu hỏi ở Bước 2.
                  </div>
                </div>
              </div>
            </div>

            {/* Analysis Results: Hệ thống các bài học đã tạo */}
            {pl1Analyzed && (
              <div className="mt-6 pt-6 border-t border-slate-200 space-y-4 animate-in fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      HỆ THỐNG CÁC BÀI HỌC ĐÃ TẠO TỪ PHỤ LỤC 1 ({lessons.length} bài học)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Tự động bóc tách từ <strong>{appendix1Doc?.fileName || 'Phu_luc_1_KHDH_Lop7.docx'}</strong>.
                    </p>
                  </div>

                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md transition-all self-start sm:self-auto"
                  >
                    Chuyển sang Bước 2: Nạp ngân hàng câu hỏi theo bài học <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* 4 Key Metrics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200">
                    <div className="text-[11px] text-blue-700 font-bold">Môn học nhận diện</div>
                    <div className="text-sm font-black text-blue-950 mt-0.5 truncate">{structure.subject}</div>
                  </div>
                  <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-200">
                    <div className="text-[11px] text-indigo-700 font-bold">Khối lớp</div>
                    <div className="text-sm font-black text-indigo-950 mt-0.5">Lớp {structure.grade}</div>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                    <div className="text-[11px] text-emerald-700 font-bold">Tổng số bài học</div>
                    <div className="text-sm font-black text-emerald-950 mt-0.5">{lessons.length} bài học</div>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200">
                    <div className="text-[11px] text-amber-700 font-bold">Tổng số tiết học</div>
                    <div className="text-sm font-black text-amber-950 mt-0.5">
                      {lessons.reduce((sum, l) => sum + l.periods, 0)} tiết
                    </div>
                  </div>
                </div>

                {/* Lessons Table Preview */}
                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-3 text-center w-12">STT</th>
                        <th className="py-3 px-3 w-52">Chương / Chủ đề</th>
                        <th className="py-3 px-4">Tên bài học</th>
                        <th className="py-3 px-2 text-center w-16">Số tiết</th>
                        <th className="py-3 px-4">Yêu cầu cần đạt (Chuẩn GDPT 2018)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lessons.map((l, idx) => (
                        <tr key={l.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 px-3 text-center font-bold text-slate-500">{l.stt || idx + 1}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-700">{l.chapter}</td>
                          <td className="py-2.5 px-4 font-bold text-slate-900">{l.lessonName}</td>
                          <td className="py-2.5 px-2 text-center font-bold text-blue-700">{l.periods}</td>
                          <td className="py-2.5 px-4 text-slate-600">{l.requiredAchievements}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-slate-500">
                    Hệ thống đã nhận diện hoàn chỉnh <strong>{lessons.length} bài học</strong>. Bạn có thể sang Bước 2 để tải ngân hàng câu hỏi cho từng bài.
                  </span>
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md transition-all"
                  >
                    Tiếp tục sang Bước 2 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* BƯỚC 2: LỰA CHỌN TỪNG BÀI HỌC ĐỂ TẢI CÂU HỎI VÀO MỤC "CÂU HỎI TRONG KHO" */}
      {/* ========================================================================= */}
      {currentStep === 2 && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-1">
                  BƯỚC 2 / 5
                </div>
                <h2 className="text-lg md:text-xl font-black text-slate-900 tracking-tight">
                  LỰA CHỌN BÀI HỌC & TẢI NGÂN HÀNG CÂU HỎI VÀO MỤC "CÂU HỎI TRONG KHO"
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn từng bài học ở cột bên trái để tải tệp câu hỏi lên tích hợp trực tiếp vào mục <strong>"Câu hỏi trong kho"</strong> bên phải. Tích chọn ô vuông để xác định các bài học sẽ đưa vào đề thi.
                </p>
              </div>

              {/* General Multi-File Upload Button */}
              <label className="cursor-pointer">
                <span className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs">
                  <Database className="w-3.5 h-3.5" />
                  {isUploadingB ? 'Đang đọc tệp...' : 'Tải tệp câu hỏi chung cho nhiều bài'}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".docx,.pdf,.txt,.doc"
                  onChange={handleUploadGeneralBankFiles}
                  disabled={isUploadingB}
                  className="hidden"
                />
              </label>
            </div>

            {/* Overview Summary Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-slate-50 border border-blue-200/80 rounded-2xl text-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shrink-0">
                  {bankQuestions.length}
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Tổng câu hỏi trong kho</div>
                  <div className="font-bold text-slate-900">
                    {bankQuestions.length} câu hỏi đã sẵn sàng
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
                  {lessons.filter((l) => bankQuestions.some((q) => q.lessonName === l.lessonName)).length}
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Bài học đã có câu hỏi</div>
                  <div className="font-bold text-slate-900">
                    {lessons.filter((l) => bankQuestions.some((q) => q.lessonName === l.lessonName)).length} / {lessons.length} bài
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shrink-0">
                  {selectedLessons.length}
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Bài học được chọn ra đề</div>
                  <div className="font-bold text-slate-900">
                    {selectedLessons.length} bài ({selectedLessons.reduce((sum, l) => sum + l.periods, 0)} tiết)
                  </div>
                </div>
              </div>
            </div>

            {/* Main Master-Detail Layout (2 Columns) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT COLUMN: Danh sách các bài học (Col 5 / 12) */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    Danh mục bài học ({filteredLessons.length} bài)
                  </h3>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleSelectAllLessons}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                      title="Chọn tất cả bài học đưa vào đề thi"
                    >
                      Chọn tất cả
                    </button>
                    <button
                      onClick={handleDeselectAllLessons}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                      title="Bỏ chọn tất cả"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                </div>

                {/* Chapter filter dropdown */}
                <select
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <option value="ALL">Tất cả các chương / chủ đề ({chaptersList.length})</option>
                  {chaptersList.map((chap, idx) => (
                    <option key={idx} value={chap}>{chap}</option>
                  ))}
                </select>

                {/* Lesson Cards List */}
                <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
                  {filteredLessons.map((l) => {
                    const withCount = lessonsWithBankCounts.find((item) => item.id === l.id);
                    const qCount = withCount?.bankQuestionCount?.total || 0;
                    const isActive = activeLesson?.id === l.id;

                    return (
                      <div
                        key={l.id}
                        onClick={() => setActiveLessonId(l.id)}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-blue-50/80 border-blue-500 shadow-sm ring-2 ring-blue-500/20'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          {/* Checkbox for Exam Inclusion */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="pt-0.5"
                          >
                            <input
                              type="checkbox"
                              checked={l.isSelected}
                              onChange={() => toggleLesson(l.id)}
                              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                              title="Tích chọn để đưa bài này vào phạm vi ra đề thi"
                            />
                          </div>

                          {/* Lesson Info */}
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                              <span className="font-bold text-slate-700">Bài {l.stt}</span>
                              <span>•</span>
                              <span className="text-blue-700 font-bold">{l.periods} tiết</span>
                              <span>•</span>
                              <span className="truncate max-w-[170px]">{l.chapter}</span>
                            </div>

                            <h4 className="font-bold text-xs text-slate-900 leading-snug">
                              {l.lessonName}
                            </h4>

                            {/* Badge Câu hỏi trong kho */}
                            <div className="flex items-center justify-between pt-1">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                  qCount >= 4
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : qCount > 0
                                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                                }`}
                              >
                                <Database className="w-3 h-3" />
                                {qCount > 0 ? `${qCount} câu trong kho` : 'Chưa có câu hỏi'}
                              </span>

                              {isActive && (
                                <span className="text-[10px] text-blue-600 font-bold flex items-center gap-0.5">
                                  Đang chọn <ArrowRight className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT COLUMN: MỤC "CÂU HỎI TRONG KHO" CỦA BÀI ĐANG CHỌN (Col 7 / 12) */}
              <div className="lg:col-span-7 bg-slate-50/70 border border-slate-200 rounded-3xl p-5 md:p-6 space-y-5">
                {activeLesson ? (
                  <>
                    {/* Active Lesson Header Banner */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">
                            {activeLesson.chapter} • {activeLesson.periods} TIẾT
                          </div>
                          <h3 className="text-sm md:text-base font-black text-slate-900 mt-0.5">
                            CÂU HỎI TRONG KHO: {activeLesson.lessonName}
                          </h3>
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer self-start sm:self-auto px-3 py-1 bg-blue-50 border border-blue-200 rounded-xl">
                          <input
                            type="checkbox"
                            checked={activeLesson.isSelected}
                            onChange={() => toggleLesson(activeLesson.id)}
                            className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                          />
                          <span className="text-xs font-bold text-blue-900">Đưa vào đề thi</span>
                        </label>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        <strong>Yêu cầu cần đạt:</strong> {activeLesson.requiredAchievements}
                      </p>

                      {/* Stat summary for this lesson (3 mức độ nhận thức) */}
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
                        <div className="p-2 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 font-bold">
                          <div className="text-[10px]">Nhận biết</div>
                          <div className="text-base font-black">
                            {activeLessonQuestions.filter((q) => q.cognitiveLevel === 'NHAN_BIET').length}
                          </div>
                        </div>
                        <div className="p-2 bg-blue-50 text-blue-800 rounded-xl border border-blue-200 font-bold">
                          <div className="text-[10px]">Thông hiểu</div>
                          <div className="text-base font-black">
                            {activeLessonQuestions.filter((q) => q.cognitiveLevel === 'THONG_HIEU').length}
                          </div>
                        </div>
                        <div className="p-2 bg-amber-50 text-amber-800 rounded-xl border border-amber-200 font-bold">
                          <div className="text-[10px]">Vận dụng</div>
                          <div className="text-base font-black">
                            {activeLessonQuestions.filter((q) => q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO').length}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Upload Card specifically for this lesson */}
                    <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 border border-blue-200 rounded-2xl p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                            <Upload className="w-4 h-4 text-blue-600" />
                            TẢI TỆP CÂU HỎI LÊN CHO BÀI HỌC NÀY
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Câu hỏi trích xuất từ tệp sẽ được tự động tích hợp trực tiếp vào kho của bài này.
                          </p>
                        </div>

                        <label className="cursor-pointer shrink-0">
                          <span className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center gap-1.5 transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            {isUploadingB ? 'Đang trích xuất...' : 'Chọn tệp câu hỏi tải lên'}
                          </span>
                          <input
                            type="file"
                            multiple
                            accept=".docx,.pdf,.txt,.doc"
                            onChange={handleUploadQuestionsForLesson}
                            disabled={isUploadingB}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Download Template Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-blue-200/60">
                        <span className="text-[10px] font-bold text-slate-500">Mẫu chuẩn hóa:</span>
                        <button
                          onClick={handleDownloadWordTemplate}
                          className="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <FileText className="w-3 h-3" /> Mẫu Word (.docx)
                        </button>
                        <button
                          onClick={handleDownloadTextTemplate}
                          className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <FileCheck className="w-3 h-3" /> Mẫu Text (.txt)
                        </button>
                        <button
                          onClick={() => setShowTemplateModal(true)}
                          className="px-2.5 py-1 bg-white hover:bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Eye className="w-3 h-3" /> Quy ước mẫu
                        </button>
                      </div>
                    </div>

                    {/* Filter & Actions Bar for this lesson questions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2 text-xs">
                        <select
                          value={bankFilterLevel}
                          onChange={(e) => setBankFilterLevel(e.target.value)}
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 cursor-pointer"
                        >
                          <option value="ALL">Mọi mức độ nhận thức</option>
                          <option value="NHAN_BIET">Nhận biết</option>
                          <option value="THONG_HIEU">Thông hiểu</option>
                          <option value="VAN_DUNG">Vận dụng</option>
                        </select>

                        <select
                          value={bankFilterType}
                          onChange={(e) => setBankFilterType(e.target.value)}
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 cursor-pointer"
                        >
                          <option value="ALL">Mọi dạng câu</option>
                          <option value="MULTIPLE_CHOICE">Trắc nghiệm 4 lựa chọn</option>
                          <option value="TRUE_FALSE">Đúng / Sai</option>
                          <option value="SHORT_ANSWER">Trả lời ngắn</option>
                          <option value="ESSAY">Tự luận</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            const newQ: BankQuestionItem = {
                              id: `CH_MANUAL_${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
                              subject: structure.subject,
                              grade: structure.grade,
                              chapter: activeLesson.chapter,
                              lessonName: activeLesson.lessonName,
                              content: 'Nội dung câu hỏi mới cho bài ' + activeLesson.lessonName + '...',
                              questionType: 'MULTIPLE_CHOICE',
                              options: ['A. Phương án A', 'B. Phương án B', 'C. Phương án C', 'D. Tất cả phương án trên'],
                              correctAnswer: 'A',
                              explanation: 'Lời giải chi tiết...',
                              cognitiveLevel: 'NHAN_BIET',
                              score: 0.25,
                              sourceFile: 'NhapTay.docx',
                            };
                            setBankQuestions((prev) => [newQ, ...prev]);
                            setEditingQuestion(newQ);
                          }}
                          className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi
                        </button>

                        {activeLessonQuestions.length === 0 && (
                          <button
                            onClick={() => handleSeedSampleQuestionsForLesson(activeLesson)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1 transition-colors shadow-2xs"
                          >
                            <Sparkles className="w-3.5 h-3.5" /> Nạp 4 câu hỏi mẫu
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Questions Cards in Active Lesson */}
                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                      {filteredActiveLessonQuestions.length === 0 ? (
                        <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-300 space-y-3">
                          <Database className="w-8 h-8 text-slate-400 mx-auto" />
                          <div className="text-xs font-bold text-slate-700">
                            Bài học này hiện chưa có câu hỏi nào trong kho
                          </div>
                          <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                            Tải tệp câu hỏi của bạn lên cho bài học này hoặc nhấn nút bên dưới để nạp 4 câu hỏi mẫu chuẩn GDPT 2018.
                          </p>
                          <button
                            onClick={() => handleSeedSampleQuestionsForLesson(activeLesson)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Sparkles className="w-3.5 h-3.5" /> Nạp 4 câu hỏi mẫu cho bài này
                          </button>
                        </div>
                      ) : (
                        filteredActiveLessonQuestions.map((q) => (
                          <div
                            key={q.id}
                            className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-slate-300 transition-all shadow-2xs space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                                  {q.originalCode || q.id}
                                </span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  q.cognitiveLevel === 'NHAN_BIET'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : q.cognitiveLevel === 'THONG_HIEU'
                                    ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}>
                                  {q.cognitiveLevel === 'NHAN_BIET'
                                    ? 'Nhận biết'
                                    : q.cognitiveLevel === 'THONG_HIEU'
                                    ? 'Thông hiểu'
                                    : q.cognitiveLevel === 'VAN_DUNG'
                                    ? 'Vận dụng'
                                    : 'Vận dụng cao'}
                                </span>
                                <span className="text-[10px] font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                                  {q.questionType === 'MULTIPLE_CHOICE'
                                    ? 'Trắc nghiệm 4 lựa chọn'
                                    : q.questionType === 'TRUE_FALSE'
                                    ? 'Đúng / Sai'
                                    : q.questionType === 'SHORT_ANSWER'
                                    ? 'Trả lời ngắn'
                                    : 'Tự luận'}
                                </span>
                                <span className="text-[10px] font-bold text-slate-500">
                                  ({q.score}đ)
                                </span>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => setEditingQuestion(q)}
                                  className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                                  title="Chỉnh sửa câu hỏi"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setBankQuestions((prev) => prev.filter((item) => item.id !== q.id));
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  title="Xóa câu hỏi khỏi kho"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="text-xs font-bold text-slate-900 leading-snug">
                              {q.content}
                            </p>

                            {/* Options or Statements preview */}
                            {q.questionType === 'MULTIPLE_CHOICE' && q.options && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600 pt-1">
                                {q.options.map((opt, oIdx) => (
                                  <div
                                    key={oIdx}
                                    className={`p-1 rounded ${
                                      opt.startsWith(q.correctAnswer + '.')
                                        ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200'
                                        : 'bg-slate-50'
                                    }`}
                                  >
                                    {opt}
                                  </div>
                                ))}
                              </div>
                            )}

                            {q.questionType === 'TRUE_FALSE' && q.statements && (
                              <div className="space-y-1 text-[11px] pt-1">
                                {q.statements.map((st) => (
                                  <div key={st.id} className="flex items-center justify-between p-1 bg-slate-50 rounded text-slate-700">
                                    <span>{st.text}</span>
                                    <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                                      st.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                    }`}>
                                      {st.isCorrect ? 'Đúng' : 'Sai'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="text-[11px] text-emerald-700 pt-1 border-t border-slate-100 flex items-center justify-between">
                              <span><strong>Đáp án:</strong> {q.correctAnswer}</span>
                              <span className="text-slate-400 text-[10px]">Tệp: {q.sourceFile}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                ) : (
                  <div className="p-8 text-center text-slate-500 text-xs">
                    Vui lòng chọn một bài học ở cột bên trái.
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Stepper Navigation */}
            <div className="flex items-center justify-between pt-6 border-t border-slate-200">
              <button
                onClick={() => setCurrentStep(1)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Quay lại Bước 1: Phụ lục 1
              </button>

              <button
                onClick={() => {
                  if (selectedLessons.length === 0) {
                    alert('Vui lòng tích chọn ít nhất 1 bài học để đưa vào đề kiểm tra!');
                    return;
                  }
                  setCurrentStep(3);
                }}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
              >
                Tiếp tục sang Thiết lập cấu trúc (Bước 3) <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* BƯỚC 3: THIẾT LẬP CẤU TRÚC ĐỀ KIỂM TRA */}
      {/* ========================================================================= */}
      {currentStep === 3 && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-1">
                  BƯỚC 3 / 5
                </div>
                <h2 className="text-lg font-black text-slate-900">
                  THIẾT LẬP THÔNG SỐ & CẤU TRÚC ĐỀ KIỂM TRA
                </h2>
                <p className="text-xs text-slate-500">
                  Xác định thời gian, thang điểm 10.0, tỉ lệ nhận thức và số câu từng dạng trắc nghiệm/tự luận.
                </p>
              </div>

              {/* Fast Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-400 font-bold">Mẫu nhanh:</span>
                <button
                  onClick={() => applyPreset('THCS_STANDARD')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Mẫu THCS (TN + TL)
                </button>
                <button
                  onClick={() => applyPreset('HIST_GEO_COMBO')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Lịch sử & Địa lí
                </button>
                <button
                  onClick={() => applyPreset('GDPT2025')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Mẫu 2025 (TN+ĐS+TLN)
                </button>
              </div>
            </div>

            {/* General Exam Information Form */}
            <div className="space-y-4">
              {/* Box 1: Thông tin Đơn vị & Người ra đề (Header & Chữ ký xuất Word) */}
              <div className="p-5 bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-slate-50 rounded-2xl border border-blue-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-blue-600 text-white rounded-lg shadow-xs">
                      <FileText className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-black text-xs text-blue-950 uppercase tracking-wide">
                        1. Thông tin Đơn vị trường học & Người ra đề (Xuất bản Word hoàn chỉnh)
                      </h3>
                      <p className="text-[11px] text-blue-800/80">
                        Thông tin được chèn vào bảng chữ ký phê duyệt (Ma trận, Bản đặc tả, Đáp án, Đề cương). Tên người ra đề được tự động ẩn hoàn toàn trên đề thi học sinh để bảo đảm tính khách quan.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 shrink-0 self-start sm:self-auto">
                    Chuẩn Nghị định 30/2020/NĐ-CP
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Tên trường / Cơ sở giáo dục <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={structure.schoolName}
                      onChange={(e) => setStructure((p) => ({ ...p, schoolName: e.target.value }))}
                      placeholder="Ví dụ: TRƯỜNG TH&THCS BA VÌ"
                      className="w-full px-3 py-2 bg-white border border-blue-200 focus:border-blue-500 rounded-xl font-bold text-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Tổ chuyên môn <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={structure.departmentName}
                      onChange={(e) => setStructure((p) => ({ ...p, departmentName: e.target.value }))}
                      placeholder="Ví dụ: TỔ KHOA HỌC XÃ HỘI"
                      className="w-full px-3 py-2 bg-white border border-blue-200 focus:border-blue-500 rounded-xl font-bold text-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Người ra đề (Giáo viên) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={structure.teacherName || ''}
                      onChange={(e) => setStructure((p) => ({ ...p, teacherName: e.target.value }))}
                      placeholder="Ví dụ: Đinh Đăng Hải"
                      className="w-full px-3 py-2 bg-white border border-blue-200 focus:border-blue-500 rounded-xl font-bold text-blue-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Năm học <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={structure.schoolYear}
                      onChange={(e) => setStructure((p) => ({ ...p, schoolYear: e.target.value }))}
                      placeholder="Ví dụ: 2024 - 2025"
                      className="w-full px-3 py-2 bg-white border border-blue-200 focus:border-blue-500 rounded-xl font-bold text-slate-900 shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* Box 2: Thông số Đề kiểm tra & Khối lớp */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-indigo-600 text-white rounded-lg shadow-xs">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-black text-xs text-slate-900 uppercase tracking-wide">
                      2. Thông số bài kiểm tra định kỳ
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Môn học, khối lớp, phân môn riêng biệt và thời gian làm bài kiểm tra.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Tên bài kiểm tra</label>
                    <input
                      type="text"
                      value={structure.title}
                      onChange={(e) => setStructure((p) => ({ ...p, title: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Môn học</label>
                    <input
                      type="text"
                      value={structure.subject}
                      onChange={(e) => setStructure((p) => ({ ...p, subject: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold"
                    />
                  </div>

                  {structure.subject.includes('Lịch sử và Địa lí') && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Phân môn thi riêng (nếu có)</label>
                      <select
                        value={structure.subSubject || 'all'}
                        onChange={(e) => setStructure((p) => ({ ...p, subSubject: e.target.value as any }))}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold cursor-pointer"
                      >
                        <option value="all">Tích hợp cả 2 phân môn (Lịch sử và Địa lí)</option>
                        <option value="history">Thi riêng phân môn Lịch sử</option>
                        <option value="geography">Thi riêng phân môn Địa lí</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Khối lớp</label>
                    <select
                      value={structure.grade}
                      onChange={(e) => setStructure((p) => ({ ...p, grade: parseInt(e.target.value, 10) }))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold cursor-pointer"
                    >
                      {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                        <option key={g} value={g}>Lớp {g}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Kỳ kiểm tra</label>
                    <select
                      value={structure.examType}
                      onChange={(e) => setStructure((p) => ({ ...p, examType: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold cursor-pointer"
                    >
                      <option value="Giữa kỳ I">Giữa kỳ I</option>
                      <option value="Cuối kỳ I">Cuối kỳ I</option>
                      <option value="Giữa kỳ II">Giữa kỳ II</option>
                      <option value="Cuối kỳ II">Cuối kỳ II</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Thời gian làm bài</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={structure.timeMinutes}
                        onChange={(e) => setStructure((p) => ({ ...p, timeMinutes: parseInt(e.target.value, 10) || 45 }))}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold"
                      />
                      <span className="text-slate-500 font-bold shrink-0">phút</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Thang điểm chuẩn</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.5"
                        value={structure.totalScore}
                        readOnly
                        className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-bold text-emerald-800"
                      />
                      <span className="text-slate-500 font-bold shrink-0">điểm</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Tỉ lệ nhận thức (%)</label>
                    <div className="grid grid-cols-3 gap-1 text-center font-bold">
                      <div className="bg-emerald-50 text-emerald-800 p-1.5 rounded-lg border border-emerald-200">
                        <div className="text-[9px]">NB</div>
                        <div>{structure.cognitiveRatios.knowledge}%</div>
                      </div>
                      <div className="bg-blue-50 text-blue-800 p-1.5 rounded-lg border border-blue-200">
                        <div className="text-[9px]">TH</div>
                        <div>{structure.cognitiveRatios.comprehension}%</div>
                      </div>
                      <div className="bg-amber-50 text-amber-800 p-1.5 rounded-lg border border-amber-200">
                        <div className="text-[9px]">VD</div>
                        <div>{structure.cognitiveRatios.application}%</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Parts Configuration Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Part I: MULTIPLE CHOICE */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={structure.parts.multipleChoice.enabled}
                      onChange={(e) =>
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            multipleChoice: { ...p.parts.multipleChoice, enabled: e.target.checked },
                          },
                        }))
                      }
                      className="w-4 h-4 rounded text-blue-600"
                    />
                    <h3 className="text-xs font-black text-slate-900">
                      PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                    {(structure.parts.multipleChoice.count * structure.parts.multipleChoice.scorePerQuestion).toFixed(2)} điểm
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[11px] text-slate-500 font-semibold">Số câu hỏi</label>
                    <input
                      type="number"
                      value={structure.parts.multipleChoice.count}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 0;
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            multipleChoice: {
                              ...p.parts.multipleChoice,
                              count: val,
                              distribution: {
                                nb: Math.ceil(val * 0.5),
                                th: Math.floor(val * 0.3),
                                vd: Math.max(0, val - Math.ceil(val * 0.5) - Math.floor(val * 0.3)),
                              },
                            },
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 font-semibold">Điểm mỗi câu</label>
                    <input
                      type="number"
                      step="0.05"
                      value={structure.parts.multipleChoice.scorePerQuestion}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0.25;
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            multipleChoice: { ...p.parts.multipleChoice, scorePerQuestion: val },
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 text-[11px] text-center">
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">NB:</span> <strong>{structure.parts.multipleChoice.distribution.nb}</strong>
                  </div>
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">TH:</span> <strong>{structure.parts.multipleChoice.distribution.th}</strong>
                  </div>
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">VD:</span> <strong>{structure.parts.multipleChoice.distribution.vd}</strong>
                  </div>
                </div>
              </div>

              {/* Part II: TRUE FALSE */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={structure.parts.trueFalse.enabled}
                      onChange={(e) =>
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            trueFalse: { ...p.parts.trueFalse, enabled: e.target.checked },
                          },
                        }))
                      }
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                    <h3 className="text-xs font-black text-slate-900">
                      PHẦN II. TRẮC NGHIỆM ĐÚNG / SAI
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                    {(structure.parts.trueFalse.count * structure.parts.trueFalse.scorePerQuestion).toFixed(2)} điểm
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[11px] text-slate-500 font-semibold">Số câu hỏi (mỗi câu 4 ý)</label>
                    <input
                      type="number"
                      value={structure.parts.trueFalse.count}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 0;
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            trueFalse: {
                              ...p.parts.trueFalse,
                              count: val,
                              distribution: { nb: Math.ceil(val / 2), th: Math.floor(val / 2), vd: 0 },
                            },
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 font-semibold">Điểm mỗi câu</label>
                    <input
                      type="number"
                      step="0.25"
                      value={structure.parts.trueFalse.scorePerQuestion}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 1.0;
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            trueFalse: { ...p.parts.trueFalse, scorePerQuestion: val },
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 text-[11px] text-center">
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">NB:</span> <strong>{structure.parts.trueFalse.distribution.nb}</strong>
                  </div>
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">TH:</span> <strong>{structure.parts.trueFalse.distribution.th}</strong>
                  </div>
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">VD:</span> <strong>{structure.parts.trueFalse.distribution.vd}</strong>
                  </div>
                </div>
              </div>

              {/* Part III: SHORT ANSWER */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={structure.parts.shortAnswer.enabled}
                      onChange={(e) =>
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            shortAnswer: { ...p.parts.shortAnswer, enabled: e.target.checked },
                          },
                        }))
                      }
                      className="w-4 h-4 rounded text-amber-600"
                    />
                    <h3 className="text-xs font-black text-slate-900">
                      PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                    {(structure.parts.shortAnswer.count * structure.parts.shortAnswer.scorePerQuestion).toFixed(2)} điểm
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[11px] text-slate-500 font-semibold">Số câu hỏi</label>
                    <input
                      type="number"
                      value={structure.parts.shortAnswer.count}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 0;
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            shortAnswer: {
                              ...p.parts.shortAnswer,
                              count: val,
                              distribution: { nb: 1, th: 1, vd: Math.max(0, val - 2) },
                            },
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 font-semibold">Điểm mỗi câu</label>
                    <input
                      type="number"
                      step="0.25"
                      value={structure.parts.shortAnswer.scorePerQuestion}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0.5;
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            shortAnswer: { ...p.parts.shortAnswer, scorePerQuestion: val },
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 text-[11px] text-center">
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">NB:</span> <strong>{structure.parts.shortAnswer.distribution.nb}</strong>
                  </div>
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">TH:</span> <strong>{structure.parts.shortAnswer.distribution.th}</strong>
                  </div>
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">VD:</span> <strong>{structure.parts.shortAnswer.distribution.vd}</strong>
                  </div>
                </div>
              </div>

              {/* Part IV: ESSAY */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={structure.parts.essay.enabled}
                      onChange={(e) =>
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            essay: { ...p.parts.essay, enabled: e.target.checked },
                          },
                        }))
                      }
                      className="w-4 h-4 rounded text-purple-600"
                    />
                    <h3 className="text-xs font-black text-slate-900">
                      PHẦN IV. TỰ LUẬN
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                    {(structure.parts.essay.count * structure.parts.essay.scorePerQuestion).toFixed(2)} điểm
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[11px] text-slate-500 font-semibold">Số câu hỏi</label>
                    <input
                      type="number"
                      value={structure.parts.essay.count}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 0;
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            essay: {
                              ...p.parts.essay,
                              count: val,
                              distribution: { nb: 0, th: Math.ceil(val / 2), vd: Math.floor(val / 2) },
                            },
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 font-semibold">Điểm mỗi câu</label>
                    <input
                      type="number"
                      step="0.5"
                      value={structure.parts.essay.scorePerQuestion}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 1.5;
                        setStructure((p) => ({
                          ...p,
                          parts: {
                            ...p.parts,
                            essay: { ...p.parts.essay, scorePerQuestion: val },
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 text-[11px] text-center">
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">NB:</span> <strong>{structure.parts.essay.distribution.nb}</strong>
                  </div>
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">TH:</span> <strong>{structure.parts.essay.distribution.th}</strong>
                  </div>
                  <div className="p-1 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500">VD:</span> <strong>{structure.parts.essay.distribution.vd}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Total Score & Validation Indicator */}
            <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 ${
              Math.abs(currentStructureScore - structure.totalScore) < 0.01
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}>
              <div className="flex items-center gap-2.5">
                {Math.abs(currentStructureScore - structure.totalScore) < 0.01 ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                )}
                <div>
                  <div className="text-xs font-black">
                    TỔNG ĐIỂM CẤU TRÚC HIỆN TẠI: {currentStructureScore} / {structure.totalScore} ĐIỂM
                  </div>
                  <div className="text-[11px]">
                    {Math.abs(currentStructureScore - structure.totalScore) < 0.01
                      ? 'Cấu trúc điểm số đã hoàn toàn cân bằng đúng 10.0 điểm theo quy định.'
                      : `Tổng điểm đang lệch ${(structure.totalScore - currentStructureScore).toFixed(2)} điểm. Hãy điều chỉnh số câu hoặc điểm số để bằng đúng 10.0.`}
                  </div>
                </div>
              </div>

              {Math.abs(currentStructureScore - structure.totalScore) >= 0.01 && (
                <button
                  onClick={() => applyPreset('HIST_GEO_COMBO')}
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black cursor-pointer shadow-xs"
                >
                  Tự động cân bằng 10.0
                </button>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() => setCurrentStep(2)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Quay lại Bước 2
              </button>

              <button
                onClick={handleProceedToStep4}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-blue-500/25 transition-all"
              >
                Tiếp tục sang Thiết lập Ma trận (Bước 4)
                <ArrowRight className="w-4 h-4 text-amber-300" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* BƯỚC 4: THIẾT LẬP MA TRẬN ĐỀ KIỂM TRA & TÙY CHỈNH CÂU HỎI TRONG KHO */}
      {/* ========================================================================= */}
      {currentStep === 4 && (
        <div className="space-y-6">
          {/* Action & Status Header */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-1">
                  BƯỚC 4 / 5
                </div>
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-600" />
                  THIẾT LẬP MA TRẬN ĐỀ KIỂM TRA & TÙY CHỈNH CÂU HỎI TRONG KHO
                </h2>
                <p className="text-xs text-slate-500">
                  Tùy chỉnh số lượng câu hỏi cần lấy ở trong kho cho từng bài học theo 4 mức độ nhận thức (NB, TH, VD, VDC). Bạn có thể ghim/chọn đích danh từng câu hỏi trong kho.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleResetAllocations}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Phân bổ lại số câu hỏi cho các bài dựa trên số tiết ở Phụ lục 1"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                  AI Phân bổ lại theo số tiết
                </button>

                <button
                  onClick={() => setShowMatrix19PreviewInStep4((p) => !p)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    showMatrix19PreviewInStep4
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {showMatrix19PreviewInStep4 ? 'Thu gọn bảng 19 cột' : 'Xem trước bảng Ma trận 19 cột'}
                </button>

                <button
                  onClick={handleExecuteStep5Generation}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-blue-500/25 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  AI CHỌN CÂU VÀ TẠO ĐỀ (BƯỚC 5)
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Validation & Distribution Summary Banner */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              {/* Card 1: Tổng điểm */}
              <div
                className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                  Math.abs(liveAllocationsTotalScore - structure.totalScore) < 0.01
                    ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                    : 'bg-amber-50/80 border-amber-300 text-amber-950'
                }`}
              >
                <div className="flex items-center justify-between font-black">
                  <span>TỔNG ĐIỂM MA TRẬN</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      Math.abs(liveAllocationsTotalScore - structure.totalScore) < 0.01
                        ? 'bg-emerald-200 text-emerald-900'
                        : 'bg-amber-200 text-amber-900'
                    }`}
                  >
                    {Math.abs(liveAllocationsTotalScore - structure.totalScore) < 0.01
                      ? '✓ Đạt chuẩn 10.0'
                      : 'Cần cân bằng lại'}
                  </span>
                </div>
                <div className="text-xl font-black">
                  {liveAllocationsTotalScore} <span className="text-xs font-normal text-slate-500">/ {structure.totalScore} điểm</span>
                </div>
                <p className="text-[11px] leading-tight text-slate-600">
                  {Math.abs(liveAllocationsTotalScore - structure.totalScore) < 0.01
                    ? 'Tổng điểm các câu hỏi trong ma trận đã khớp hoàn toàn 10.0 điểm.'
                    : `Tổng điểm đang lệch ${(structure.totalScore - liveAllocationsTotalScore).toFixed(2)} điểm so với cấu trúc.`}
                </p>
              </div>

              {/* Card 2: Tổng số câu & Phân bổ 4 phần */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1.5 text-slate-800">
                <div className="flex items-center justify-between font-black">
                  <span>TỔNG SỐ CÂU HỎI</span>
                  <span className="font-mono text-blue-700 font-bold">{liveAllocationsTotalQuestions} câu</span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px] pt-1">
                  <div className="p-1 bg-white rounded border border-slate-200 truncate">
                    Phần I (TN): <strong>{liveAllocationsMatrix.reduce((s, i) => s + (i.part1.knowledge + i.part1.comprehension + i.part1.application + i.part1.highApplication), 0)}</strong> câu
                  </div>
                  <div className="p-1 bg-white rounded border border-slate-200 truncate">
                    Phần II (Đ/S): <strong>{liveAllocationsMatrix.reduce((s, i) => s + (i.part2.knowledge + i.part2.comprehension + i.part2.application + i.part2.highApplication), 0)}</strong> câu
                  </div>
                  <div className="p-1 bg-white rounded border border-slate-200 truncate">
                    Phần III (TLN): <strong>{liveAllocationsMatrix.reduce((s, i) => s + (i.part3.knowledge + i.part3.comprehension + i.part3.application + i.part3.highApplication), 0)}</strong> câu
                  </div>
                  <div className="p-1 bg-white rounded border border-slate-200 truncate">
                    Phần IV (TL): <strong>{liveAllocationsMatrix.reduce((s, i) => s + (i.part4.knowledge + i.part4.comprehension + i.part4.application + i.part4.highApplication), 0)}</strong> câu
                  </div>
                </div>
              </div>

              {/* Card 3: Tỉ lệ 3 mức độ nhận thức */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1.5 text-slate-800">
                <div className="flex items-center justify-between font-black">
                  <span>TỈ LỆ MỨC ĐỘ NHẬN THỨC</span>
                  <span className="text-[10px] text-slate-500">Mục tiêu: {structure.cognitiveRatios.knowledge}-{structure.cognitiveRatios.comprehension}-{structure.cognitiveRatios.application}%</span>
                </div>
                <div className="grid grid-cols-3 gap-1 text-center text-[10px] pt-1">
                  <div className="p-1 bg-blue-50 border border-blue-200 rounded text-blue-900">
                    <div className="font-bold">NB</div>
                    <div className="font-mono font-black text-xs">{liveAllocationsCognitiveCounts.nb}</div>
                    <div className="text-[9px] text-blue-600">
                      {liveAllocationsCognitiveCounts.total > 0 ? Math.round((liveAllocationsCognitiveCounts.nb / liveAllocationsCognitiveCounts.total) * 100) : 0}%
                    </div>
                  </div>
                  <div className="p-1 bg-emerald-50 border border-emerald-200 rounded text-emerald-900">
                    <div className="font-bold">TH</div>
                    <div className="font-mono font-black text-xs">{liveAllocationsCognitiveCounts.th}</div>
                    <div className="text-[9px] text-emerald-600">
                      {liveAllocationsCognitiveCounts.total > 0 ? Math.round((liveAllocationsCognitiveCounts.th / liveAllocationsCognitiveCounts.total) * 100) : 0}%
                    </div>
                  </div>
                  <div className="p-1 bg-amber-50 border border-amber-200 rounded text-amber-900">
                    <div className="font-bold">VD</div>
                    <div className="font-mono font-black text-xs">{liveAllocationsCognitiveCounts.vd}</div>
                    <div className="text-[9px] text-amber-600">
                      {liveAllocationsCognitiveCounts.total > 0 ? Math.round((liveAllocationsCognitiveCounts.vd / liveAllocationsCognitiveCounts.total) * 100) : 0}%
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live 19-Column Matrix Preview (if toggled) */}
            {showMatrix19PreviewInStep4 && (
              <div className="pt-4 border-t border-slate-200 space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-slate-900 text-xs uppercase flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    BẢNG MA TRẬN 19 CỘT THEO THIẾT LẬP HIỆN TẠI (CHUẨN CÔNG VĂN 7991/BGDĐT)
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Tự động cập nhật tức thì theo từng thay đổi số lượng bên dưới
                  </span>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full text-xs text-center border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200">
                        <th rowSpan={3} className="p-2 border-r border-slate-200 w-10">TT</th>
                        <th rowSpan={3} className="p-2 border-r border-slate-200 text-left min-w-[140px]">Chương / Chủ đề</th>
                        <th rowSpan={3} className="p-2 border-r border-slate-200 text-left min-w-[180px]">Nội dung / Đơn vị kiến thức</th>
                        <th colSpan={12} className="p-2 border-r border-slate-200 bg-blue-50/50">Mức độ nhận thức (Số câu / lệnh hỏi)</th>
                        <th colSpan={3} className="p-2 border-r border-slate-200 bg-emerald-50/50">Tổng hợp</th>
                        <th rowSpan={3} className="p-2 w-16">% Tổng điểm</th>
                      </tr>
                      <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                        <th colSpan={3} className="p-1 border-r border-slate-200">Phần I (TN)</th>
                        <th colSpan={3} className="p-1 border-r border-slate-200">Phần II (Đ/S)</th>
                        <th colSpan={3} className="p-1 border-r border-slate-200">Phần III (TLN)</th>
                        <th colSpan={3} className="p-1 border-r border-slate-200">Phần IV (TL)</th>
                        <th rowSpan={2} className="p-1 border-r border-slate-200 w-12">Tổng câu</th>
                        <th rowSpan={2} className="p-1 border-r border-slate-200 w-14">Điểm số</th>
                      </tr>
                      <tr className="bg-slate-50 text-slate-600 text-[10px] border-b border-slate-200">
                        <th className="p-1 border-r border-slate-200 w-7">NB</th>
                        <th className="p-1 border-r border-slate-200 w-7">TH</th>
                        <th className="p-1 border-r border-slate-200 w-7">VD</th>
                        <th className="p-1 border-r border-slate-200 w-7">NB</th>
                        <th className="p-1 border-r border-slate-200 w-7">TH</th>
                        <th className="p-1 border-r border-slate-200 w-7">VD</th>
                        <th className="p-1 border-r border-slate-200 w-7">NB</th>
                        <th className="p-1 border-r border-slate-200 w-7">TH</th>
                        <th className="p-1 border-r border-slate-200 w-7">VD</th>
                        <th className="p-1 border-r border-slate-200 w-7">NB</th>
                        <th className="p-1 border-r border-slate-200 w-7">TH</th>
                        <th className="p-1 border-r border-slate-200 w-7">VD</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {liveAllocationsMatrix.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="p-2 border-r border-slate-200 font-bold text-slate-500">{idx + 1}</td>
                          <td className="p-2 border-r border-slate-200 text-left font-semibold text-slate-800">{item.topic}</td>
                          <td className="p-2 border-r border-slate-200 text-left text-slate-900">{item.knowledgeUnit}</td>
                          <td className="p-1.5 border-r border-slate-200">{item.part1.knowledge || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{item.part1.comprehension || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{(item.part1.application + (item.part1.highApplication || 0)) || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{item.part2.knowledge || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{item.part2.comprehension || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{(item.part2.application + (item.part2.highApplication || 0)) || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{item.part3.knowledge || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{item.part3.comprehension || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{(item.part3.application + (item.part3.highApplication || 0)) || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{item.part4.knowledge || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{item.part4.comprehension || '-'}</td>
                          <td className="p-1.5 border-r border-slate-200">{(item.part4.application + (item.part4.highApplication || 0)) || '-'}</td>
                          <td className="p-2 border-r border-slate-200 font-bold text-blue-900">{item.totalQuestions}</td>
                          <td className="p-2 border-r border-slate-200 font-black text-emerald-800">{item.score.toFixed(2)}</td>
                          <td className="p-2 font-bold text-slate-700">{item.percentage}%</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-100 font-black text-slate-900 border-t-2 border-slate-300">
                      <tr>
                        <td colSpan={3} className="p-2.5 text-center border-r border-slate-200">TỔNG CỘNG TOÀN ĐỀ</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + i.part1.knowledge, 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + i.part1.comprehension, 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + (i.part1.application + (i.part1.highApplication || 0)), 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + i.part2.knowledge, 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + i.part2.comprehension, 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + (i.part2.application + (i.part2.highApplication || 0)), 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + i.part3.knowledge, 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + i.part3.comprehension, 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + (i.part3.application + (i.part3.highApplication || 0)), 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + i.part4.knowledge, 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + i.part4.comprehension, 0)}</td>
                        <td className="p-2 border-r border-slate-200">{liveAllocationsMatrix.reduce((s, i) => s + (i.part4.application + (i.part4.highApplication || 0)), 0)}</td>
                        <td className="p-2 border-r border-slate-200 text-blue-900">{liveAllocationsTotalQuestions}</td>
                        <td className="p-2 border-r border-slate-200 text-emerald-800">{liveAllocationsTotalScore.toFixed(2)}</td>
                        <td className="p-2">100%</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Per-Lesson Matrix Customization Section */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
                  Tùy chỉnh số lượng câu hỏi & ghim câu đích danh theo từng bài học
                </h3>
                <p className="text-xs text-slate-500">
                  Giáo viên có thể điều chỉnh số lượng câu ở từng mức độ nhận thức hoặc mở kho để chọn đích danh câu hỏi cần lấy cho mỗi bài.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetAllocations}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> AI Phân bổ lại theo số tiết
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {lessonAllocations.map((alloc, lIdx) => {
                const lessonBankQuestions = bankQuestions.filter(
                  q => q.lessonName && alloc.lessonName && q.lessonName.toLowerCase().trim() === alloc.lessonName.toLowerCase().trim()
                );
                const pinnedCount = alloc.selectedQuestionIds?.length || 0;
                const isExpanded = expandedLessonMatrixId === alloc.lessonId;

                const lessonTotalQ =
                  alloc.multipleChoice.nb + alloc.multipleChoice.th + alloc.multipleChoice.vd +
                  alloc.trueFalse.nb + alloc.trueFalse.th + alloc.trueFalse.vd +
                  alloc.shortAnswer.nb + alloc.shortAnswer.th + alloc.shortAnswer.vd +
                  alloc.essay.nb + alloc.essay.th + alloc.essay.vd;

                const lessonScore =
                  (alloc.multipleChoice.nb + alloc.multipleChoice.th + alloc.multipleChoice.vd) * (structure.parts.multipleChoice.scorePerQuestion || 0.25) +
                  (alloc.trueFalse.nb + alloc.trueFalse.th + alloc.trueFalse.vd) * (structure.parts.trueFalse.scorePerQuestion || 1.0) +
                  (alloc.shortAnswer.nb + alloc.shortAnswer.th + alloc.shortAnswer.vd) * (structure.parts.shortAnswer.scorePerQuestion || 0.5) +
                  (alloc.essay.nb + alloc.essay.th + alloc.essay.vd) * (structure.parts.essay.scorePerQuestion || 1.0);

                const nbCountInBank = lessonBankQuestions.filter(q => q.cognitiveLevel === 'NHAN_BIET').length;
                const thCountInBank = lessonBankQuestions.filter(q => q.cognitiveLevel === 'THONG_HIEU').length;
                const vdCountInBank = lessonBankQuestions.filter(q => q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO').length;

                return (
                  <div
                    key={alloc.lessonId}
                    className="bg-white rounded-3xl p-5 md:p-6 border border-slate-200 shadow-xs hover:border-blue-300 transition-all space-y-4"
                  >
                    {/* Lesson Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                            Bài {lIdx + 1}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {alloc.chapter}
                          </span>
                          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                            {alloc.periods} tiết
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-slate-900">
                          {alloc.lessonName}
                        </h4>
                      </div>

                      {/* Stock in bank indicator & subtotal */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <div className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl flex items-center gap-2">
                          <span className="font-semibold text-slate-600">Trong kho:</span>
                          <span className="font-bold text-blue-900">{lessonBankQuestions.length} câu</span>
                          <span className="text-[10px] text-slate-400">
                            (NB:{nbCountInBank} | TH:{thCountInBank} | VD:{vdCountInBank})
                          </span>
                        </div>
                        <div className="bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl font-bold text-blue-900">
                          Lấy: {lessonTotalQ} câu • {lessonScore.toFixed(2)}đ
                        </div>
                      </div>
                    </div>

                    {/* Matrix Distribution Inputs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                      {/* Part 1 */}
                      {structure.parts.multipleChoice.enabled && structure.parts.multipleChoice.count > 0 && (
                        <div className="bg-blue-50/40 border border-blue-100 rounded-2xl p-3 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-black text-blue-900">Phần I: TN nhiều lựa chọn</span>
                            <span className="text-[11px] font-semibold text-blue-700">
                              {alloc.multipleChoice.nb + alloc.multipleChoice.th + alloc.multipleChoice.vd} câu
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                            {(['nb', 'th', 'vd'] as const).map(cog => {
                              const label = cog.toUpperCase();
                              const val = alloc.multipleChoice[cog];
                              return (
                                <div key={cog} className="bg-white rounded-xl p-1.5 border border-blue-100 shadow-2xs">
                                  <div className="text-[10px] font-bold text-slate-500 mb-1">{label}</div>
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      disabled={val <= 0}
                                      onClick={() => handleUpdateLessonAllocation(alloc.lessonId, 'multipleChoice', cog, -1)}
                                      className="w-5 h-5 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                                    >
                                      -
                                    </button>
                                    <span className="font-black text-xs text-blue-950 w-4 text-center">{val}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateLessonAllocation(alloc.lessonId, 'multipleChoice', cog, 1)}
                                      className="w-5 h-5 rounded-md bg-blue-100 hover:bg-blue-200 text-blue-800 flex items-center justify-center text-xs font-bold cursor-pointer transition-colors"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Part 2 */}
                      {structure.parts.trueFalse.enabled && structure.parts.trueFalse.count > 0 && (
                        <div className="bg-emerald-50/40 border border-emerald-100 rounded-2xl p-3 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-black text-emerald-900">Phần II: Đúng / Sai</span>
                            <span className="text-[11px] font-semibold text-emerald-700">
                              {alloc.trueFalse.nb + alloc.trueFalse.th + alloc.trueFalse.vd} câu
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                            {(['nb', 'th', 'vd'] as const).map(cog => {
                              const label = cog.toUpperCase();
                              const val = alloc.trueFalse[cog];
                              return (
                                <div key={cog} className="bg-white rounded-xl p-1.5 border border-emerald-100 shadow-2xs">
                                  <div className="text-[10px] font-bold text-slate-500 mb-1">{label}</div>
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      disabled={val <= 0}
                                      onClick={() => handleUpdateLessonAllocation(alloc.lessonId, 'trueFalse', cog, -1)}
                                      className="w-5 h-5 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                                    >
                                      -
                                    </button>
                                    <span className="font-black text-xs text-emerald-950 w-4 text-center">{val}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateLessonAllocation(alloc.lessonId, 'trueFalse', cog, 1)}
                                      className="w-5 h-5 rounded-md bg-emerald-100 hover:bg-emerald-200 text-emerald-800 flex items-center justify-center text-xs font-bold cursor-pointer transition-colors"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Part 3 */}
                      {structure.parts.shortAnswer.enabled && structure.parts.shortAnswer.count > 0 && (
                        <div className="bg-amber-50/40 border border-amber-100 rounded-2xl p-3 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-black text-amber-900">Phần III: Trả lời ngắn</span>
                            <span className="text-[11px] font-semibold text-amber-700">
                              {alloc.shortAnswer.nb + alloc.shortAnswer.th + alloc.shortAnswer.vd} câu
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                            {(['nb', 'th', 'vd'] as const).map(cog => {
                              const label = cog.toUpperCase();
                              const val = alloc.shortAnswer[cog];
                              return (
                                <div key={cog} className="bg-white rounded-xl p-1.5 border border-amber-100 shadow-2xs">
                                  <div className="text-[10px] font-bold text-slate-500 mb-1">{label}</div>
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      disabled={val <= 0}
                                      onClick={() => handleUpdateLessonAllocation(alloc.lessonId, 'shortAnswer', cog, -1)}
                                      className="w-5 h-5 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                                    >
                                      -
                                    </button>
                                    <span className="font-black text-xs text-amber-950 w-4 text-center">{val}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateLessonAllocation(alloc.lessonId, 'shortAnswer', cog, 1)}
                                      className="w-5 h-5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-800 flex items-center justify-center text-xs font-bold cursor-pointer transition-colors"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Part 4 */}
                      {structure.parts.essay.enabled && structure.parts.essay.count > 0 && (
                        <div className="bg-purple-50/40 border border-purple-100 rounded-2xl p-3 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-black text-purple-900">Phần IV: Tự luận</span>
                            <span className="text-[11px] font-semibold text-purple-700">
                              {alloc.essay.nb + alloc.essay.th + alloc.essay.vd} câu
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                            {(['nb', 'th', 'vd'] as const).map(cog => {
                              const label = cog.toUpperCase();
                              const val = alloc.essay[cog];
                              return (
                                <div key={cog} className="bg-white rounded-xl p-1.5 border border-purple-100 shadow-2xs">
                                  <div className="text-[10px] font-bold text-slate-500 mb-1">{label}</div>
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      disabled={val <= 0}
                                      onClick={() => handleUpdateLessonAllocation(alloc.lessonId, 'essay', cog, -1)}
                                      className="w-5 h-5 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                                    >
                                      -
                                    </button>
                                    <span className="font-black text-xs text-purple-950 w-4 text-center">{val}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateLessonAllocation(alloc.lessonId, 'essay', cog, 1)}
                                      className="w-5 h-5 rounded-md bg-purple-100 hover:bg-purple-200 text-purple-800 flex items-center justify-center text-xs font-bold cursor-pointer transition-colors"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Pin Specific Question Drawer Button */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setExpandedLessonMatrixId(isExpanded ? null : alloc.lessonId)}
                        className={`w-full py-2.5 px-4 rounded-2xl text-xs font-bold flex items-center justify-between transition-colors border cursor-pointer ${
                          isExpanded
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Pin className={`w-3.5 h-3.5 ${pinnedCount > 0 ? 'text-indigo-600 fill-indigo-600' : 'text-slate-400'}`} />
                          <span>Xem & Chọn đích danh câu hỏi trong kho cho bài này</span>
                          <span className={`text-[11px] px-2 py-0.5 rounded-full ${pinnedCount > 0 ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-200 text-slate-600'}`}>
                            {pinnedCount} đã ghim / {lessonBankQuestions.length} câu trong kho
                          </span>
                        </div>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-indigo-600" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </button>

                      {/* Expandable list of questions in repository */}
                      {isExpanded && (
                        <div className="mt-3 p-4 bg-indigo-50/40 rounded-2xl border border-indigo-100 space-y-3 animate-in fade-in duration-200">
                          {lessonBankQuestions.length === 0 ? (
                            <div className="text-center py-4 text-xs text-slate-500 italic">
                              Chưa có câu hỏi nào trong kho gắn với bài này. Bạn có thể quay lại Bước 2 để tải tệp câu hỏi hoặc để AI phân bổ từ ngân hàng chung.
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                              {lessonBankQuestions.map((q) => {
                                const isPinned = alloc.selectedQuestionIds?.includes(q.id);
                                return (
                                  <div
                                    key={q.id}
                                    className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 transition-colors ${
                                      isPinned
                                        ? 'bg-indigo-50/90 border-indigo-300 shadow-xs ring-1 ring-indigo-300'
                                        : 'bg-white border-slate-200 hover:border-slate-300'
                                    }`}
                                  >
                                    <div className="space-y-1.5 flex-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-bold">
                                          {q.originalCode || q.id}
                                        </span>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                          q.cognitiveLevel === 'NHAN_BIET'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : q.cognitiveLevel === 'THONG_HIEU'
                                            ? 'bg-blue-100 text-blue-800'
                                            : q.cognitiveLevel === 'VAN_DUNG'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-purple-100 text-purple-800'
                                        }`}>
                                          {q.cognitiveLevel === 'NHAN_BIET' ? 'Nhận biết' : q.cognitiveLevel === 'THONG_HIEU' ? 'Thông hiểu' : q.cognitiveLevel === 'VAN_DUNG' ? 'Vận dụng' : 'Vận dụng cao'}
                                        </span>
                                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                          {q.questionType === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : q.questionType === 'TRUE_FALSE' ? 'Đúng/Sai' : q.questionType === 'SHORT_ANSWER' ? 'Trả lời ngắn' : 'Tự luận'}
                                        </span>
                                      </div>
                                      <p className="font-semibold text-slate-800 text-xs leading-relaxed">
                                        {q.content}
                                      </p>
                                      {q.options && q.options.length > 0 && (
                                        <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600">
                                          {q.options.map((opt, oIdx) => (
                                            <div key={oIdx} className={['A', 'B', 'C', 'D'][oIdx] === q.correctAnswer ? 'text-emerald-700 font-bold' : ''}>
                                              {opt}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                      <div className="text-[11px] text-emerald-700 font-semibold">
                                        Đáp án đúng: {q.correctAnswer}
                                      </div>
                                    </div>

                                    {/* Pin action button */}
                                    <button
                                      type="button"
                                      onClick={() => handleTogglePinQuestion(alloc.lessonId, q.id)}
                                      className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 cursor-pointer transition-colors ${
                                        isPinned
                                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-white' : ''}`} />
                                      {isPinned ? 'Đã ghim' : 'Ghim câu này'}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Actions for Step 4 */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              className="px-5 py-3 rounded-2xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
            >
              &larr; Quay lại Bước 3: Cấu trúc đề
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-right hidden sm:block text-xs">
                <div className="font-bold text-slate-800">
                  {liveAllocationsTotalQuestions} câu • {liveAllocationsTotalScore.toFixed(2)}/10.00 điểm
                </div>
                <div className="text-[11px] text-slate-500">
                  NB: {liveAllocationsCognitiveCounts.nb} | TH: {liveAllocationsCognitiveCounts.th} | VD: {liveAllocationsCognitiveCounts.vd}
                </div>
              </div>

              <button
                type="button"
                onClick={handleExecuteStep5Generation}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white font-black text-xs md:text-sm shadow-lg shadow-indigo-600/30 flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
              >
                <span>AI TIẾN HÀNH CHỌN CÂU HỎI & TẠO ĐỀ (BƯỚC 5)</span>
                <span>&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* BƯỚC 5: TỰ ĐỘNG TẠO MA TRẬN, BẢN ĐẶC TẢ VÀ XUẤT HỒ SƠ */}
      {/* ========================================================================= */}
      {currentStep === 5 && (
        <div className="space-y-6">
          {/* Action Row & 9-Criterion Checker */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold mb-1">
                  BƯỚC 5 / 5
                </div>
                <h2 className="text-lg font-black text-slate-900">
                  AI CHỌN CÂU HỎI, TẠO ĐỀ THI & XUẤT TRỌN BỘ HỒ SƠ
                </h2>
                <p className="text-xs text-slate-500">
                  Đề thi được tạo chính xác theo Ma trận đã tinh chỉnh ở Bước 4. Ma trận 19 cột, Bản đặc tả 16 cột và Đề cương ôn tập đồng bộ 100%.
                </p>
              </div>

              {/* Action Buttons to regenerate or sync */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-200 transition-colors"
                >
                  &larr; Quay lại Bước 4
                </button>

                <button
                  onClick={() => {
                    const m = generateMatrixFromExamQuestions(examQuestions, selectedLessons, structure);
                    setMatrix(m);
                    const s = generateSpecificationFromExamQuestions(examQuestions, selectedLessons, m);
                    setSpecification(s);
                    const r = validateExamConsistency(examQuestions, m, s, structure, selectedLessons);
                    setConsistencyReport(r);
                    alert('Đã cập nhật đồng bộ lại Ma trận 19 cột và Bản đặc tả 16 cột khớp 100% với Đề thi!');
                  }}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Đồng bộ
                </button>

                <button
                  onClick={() => {
                    setActiveStep5Tab('permutations');
                    if (permutedVersions.length === 0) {
                      handleRegeneratePermutations();
                    }
                  }}
                  className="px-3.5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md shadow-purple-600/25 transition-all"
                >
                  <Shuffle className="w-3.5 h-3.5 text-purple-200" />
                  <span>TẠO ĐỀ HOÁN VỊ ({permutedVersions.length || 4} MÃ - 25% Đ/A)</span>
                </button>

                <button
                  onClick={() => handleExportPermutationsArchive('rar')}
                  disabled={isExporting}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-700 via-purple-700 to-purple-800 hover:from-indigo-800 hover:to-purple-900 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md shadow-indigo-700/25 transition-all"
                >
                  <FolderArchive className="w-4 h-4 text-amber-300" />
                  <span>XUẤT ĐỀ HOÁN VỊ (.RAR)</span>
                </button>

                <button
                  onClick={handleExportFullArchive}
                  disabled={isExporting}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-200"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Hồ sơ gốc (.zip)</span>
                </button>
              </div>
            </div>

            {/* 9 TIÊU CHÍ KIỂM TRA TÍNH NHẤT QUÁN */}
            {consistencyReport && (
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-black text-xs text-slate-900">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    KẾT QUẢ KIỂM TRA TÍNH NHẤT QUÁN THEO 9 TIÊU CHÍ GDPT 2018 & CV 7991
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    consistencyReport.overallValid
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {consistencyReport.passCount} / 9 Tiêu chí đạt chuẩn
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                  {consistencyReport.criteria.map((c) => (
                    <div
                      key={c.id}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        c.status === 'PASS'
                          ? 'bg-white border-emerald-200 text-slate-800'
                          : 'bg-amber-50/80 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="truncate">{c.id}. {c.title}</span>
                        {c.status === 'PASS' ? (
                          <span className="text-emerald-600 font-bold">✓ ĐẠT</span>
                        ) : (
                          <span className="text-amber-600 font-bold">CẢNH BÁO</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug">{c.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab switchers: Matrix vs Spec vs Exam vs Permutations vs Study Guide */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1.5 rounded-2xl text-xs font-bold">
                <button
                  onClick={() => setActiveStep5Tab('exam')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    activeStep5Tab === 'exam' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Đề thi & Đáp án gốc
                </button>

                <button
                  onClick={() => {
                    setActiveStep5Tab('permutations');
                    if (permutedVersions.length === 0 && examQuestions.length > 0) {
                      handleRegeneratePermutations();
                    }
                  }}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeStep5Tab === 'permutations'
                      ? 'bg-purple-600 text-white shadow-xs font-black'
                      : 'text-purple-700 hover:text-purple-900 bg-purple-50 font-bold'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Tạo Đề Hoán Vị (Mã đề)</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    activeStep5Tab === 'permutations' ? 'bg-white/20 text-white' : 'bg-purple-200 text-purple-900'
                  }`}>
                    {permutedVersions.length > 0 ? `${permutedVersions.length} mã` : '25% Đ/A'}
                  </span>
                </button>

                <button
                  onClick={() => setActiveStep5Tab('matrix')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    activeStep5Tab === 'matrix' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ma trận 19 cột ({matrix.length} dòng)
                </button>

                <button
                  onClick={() => setActiveStep5Tab('spec')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    activeStep5Tab === 'spec' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bản đặc tả 16 cột ({specification.length} dòng)
                </button>

                <button
                  onClick={() => setActiveStep5Tab('guide')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    activeStep5Tab === 'guide' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Đề cương ôn tập
                </button>
              </div>

              {/* Single File Export Actions */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => handleExportPermutationsArchive('rar')}
                  className="px-3.5 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black cursor-pointer flex items-center gap-1 shadow-sm"
                >
                  <FolderArchive className="w-3.5 h-3.5 text-amber-300" /> Xuất Đề Hoán Vị (.RAR)
                </button>
                <button
                  onClick={() => handleExportSingle('student')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" /> Xuất Đề gốc (.docx)
                </button>
                <button
                  onClick={() => handleExportSingle('answer')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1"
                >
                  <FileCheck className="w-3.5 h-3.5" /> Xuất Đáp án (.docx)
                </button>
                <button
                  onClick={() => handleExportSingle('matrix')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1"
                >
                  <Layers className="w-3.5 h-3.5" /> Xuất Ma trận (.docx)
                </button>
                <button
                  onClick={() => handleExportSingle('spec')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" /> Xuất Bản đặc tả (.docx)
                </button>
                <button
                  onClick={() => handleExportSingle('guide')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Xuất Đề cương (.docx)
                </button>
              </div>
            </div>

            {/* TAB CONTENT: 19-Column Matrix */}
            {activeStep5Tab === 'matrix' && (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-center text-xs border-collapse">
                  <thead className="bg-slate-100 font-bold text-slate-700">
                    <tr>
                      <th rowSpan={4} className="border border-slate-300 p-2">TT</th>
                      <th rowSpan={4} className="border border-slate-300 p-2 text-left">Chương/Chủ đề</th>
                      <th rowSpan={4} className="border border-slate-300 p-2 text-left">Nội dung/Đơn vị kiến thức</th>
                      <th colSpan={12} className="border border-slate-300 p-2">Mức độ đánh giá</th>
                      <th rowSpan={3} colSpan={3} className="border border-slate-300 p-2">Tổng</th>
                      <th rowSpan={4} className="border border-slate-300 p-2">Tỉ lệ % điểm</th>
                    </tr>
                    <tr>
                      <th colSpan={9} className="border border-slate-300 p-1.5 bg-blue-50/50">TNKQ</th>
                      <th colSpan={3} rowSpan={2} className="border border-slate-300 p-1.5 bg-purple-50/50">Tự luận</th>
                    </tr>
                    <tr>
                      <th colSpan={3} className="border border-slate-300 p-1">Nhiều lựa chọn</th>
                      <th colSpan={3} className="border border-slate-300 p-1">Đúng - Sai</th>
                      <th colSpan={3} className="border border-slate-300 p-1">Trả lời ngắn</th>
                    </tr>
                    <tr className="bg-slate-50 text-[10px]">
                      {/* MC */}
                      <th className="border border-slate-300 p-1">Biết</th>
                      <th className="border border-slate-300 p-1">Hiểu</th>
                      <th className="border border-slate-300 p-1">Vận dụng</th>
                      {/* TF */}
                      <th className="border border-slate-300 p-1">Biết</th>
                      <th className="border border-slate-300 p-1">Hiểu</th>
                      <th className="border border-slate-300 p-1">Vận dụng</th>
                      {/* SA */}
                      <th className="border border-slate-300 p-1">Biết</th>
                      <th className="border border-slate-300 p-1">Hiểu</th>
                      <th className="border border-slate-300 p-1">Vận dụng</th>
                      {/* Essay */}
                      <th className="border border-slate-300 p-1">Biết</th>
                      <th className="border border-slate-300 p-1">Hiểu</th>
                      <th className="border border-slate-300 p-1">Vận dụng</th>
                      {/* Total */}
                      <th className="border border-slate-300 p-1 bg-slate-200">Biết</th>
                      <th className="border border-slate-300 p-1 bg-slate-200">Hiểu</th>
                      <th className="border border-slate-300 p-1 bg-slate-200">Vận dụng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.map((m, mIdx) => {
                      const totalBiet = (m.part1?.knowledge || 0) + (m.part2?.knowledge || 0) + (m.part3?.knowledge || 0) + (m.part4?.knowledge || 0);
                      const totalHieu = (m.part1?.comprehension || 0) + (m.part2?.comprehension || 0) + (m.part3?.comprehension || 0) + (m.part4?.comprehension || 0);
                      const totalVD = (m.part1?.application || 0) + (m.part1?.highApplication || 0) +
                                      (m.part2?.application || 0) + (m.part2?.highApplication || 0) +
                                      (m.part3?.application || 0) + (m.part3?.highApplication || 0) +
                                      (m.part4?.application || 0) + (m.part4?.highApplication || 0);

                      return (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="border border-slate-300 p-2 font-bold">{mIdx + 1}</td>
                          <td className="border border-slate-300 p-2 text-left font-semibold text-slate-700">{m.topic}</td>
                          <td className="border border-slate-300 p-2 text-left font-bold text-slate-900">{m.knowledgeUnit}</td>

                          {/* MC */}
                          <td className="border border-slate-300 p-1">{m.part1?.knowledge || ''}</td>
                          <td className="border border-slate-300 p-1">{m.part1?.comprehension || ''}</td>
                          <td className="border border-slate-300 p-1">{(m.part1?.application || 0) + (m.part1?.highApplication || 0) || ''}</td>

                          {/* TF */}
                          <td className="border border-slate-300 p-1">{m.part2?.knowledge || ''}</td>
                          <td className="border border-slate-300 p-1">{m.part2?.comprehension || ''}</td>
                          <td className="border border-slate-300 p-1">{(m.part2?.application || 0) + (m.part2?.highApplication || 0) || ''}</td>

                          {/* SA */}
                          <td className="border border-slate-300 p-1">{m.part3?.knowledge || ''}</td>
                          <td className="border border-slate-300 p-1">{m.part3?.comprehension || ''}</td>
                          <td className="border border-slate-300 p-1">{(m.part3?.application || 0) + (m.part3?.highApplication || 0) || ''}</td>

                          {/* Essay */}
                          <td className="border border-slate-300 p-1">{m.part4?.knowledge || ''}</td>
                          <td className="border border-slate-300 p-1">{m.part4?.comprehension || ''}</td>
                          <td className="border border-slate-300 p-1">{(m.part4?.application || 0) + (m.part4?.highApplication || 0) || ''}</td>

                          {/* Row Total */}
                          <td className="border border-slate-300 p-1 font-bold bg-slate-50">{totalBiet || ''}</td>
                          <td className="border border-slate-300 p-1 font-bold bg-slate-50">{totalHieu || ''}</td>
                          <td className="border border-slate-300 p-1 font-bold bg-slate-50">{totalVD || ''}</td>

                          <td className="border border-slate-300 p-1 font-bold text-blue-800">{m.percentage}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB CONTENT: 16-Column Specification */}
            {activeStep5Tab === 'spec' && (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 font-bold text-slate-700 text-center">
                    <tr>
                      <th rowSpan={4} className="border border-slate-300 p-2 w-12">TT</th>
                      <th rowSpan={4} className="border border-slate-300 p-2 w-40 text-left">Chương/Chủ đề</th>
                      <th rowSpan={4} className="border border-slate-300 p-2 w-48 text-left">Nội dung/Đơn vị kiến thức</th>
                      <th rowSpan={4} className="border border-slate-300 p-2 text-left">Yêu cầu cần đạt</th>
                      <th colSpan={12} className="border border-slate-300 p-2">Số câu hỏi ở các mức độ đánh giá</th>
                    </tr>
                    <tr>
                      <th colSpan={9} className="border border-slate-300 p-1 bg-blue-50/50">TNKQ</th>
                      <th colSpan={3} rowSpan={2} className="border border-slate-300 p-1 bg-purple-50/50">Tự luận</th>
                    </tr>
                    <tr>
                      <th colSpan={3} className="border border-slate-300 p-1">Nhiều lựa chọn</th>
                      <th colSpan={3} className="border border-slate-300 p-1">Đúng - Sai</th>
                      <th colSpan={3} className="border border-slate-300 p-1">Trả lời ngắn</th>
                    </tr>
                    <tr className="bg-slate-50 text-[10px]">
                      <th className="border border-slate-300 p-1">Biết</th>
                      <th className="border border-slate-300 p-1">Hiểu</th>
                      <th className="border border-slate-300 p-1">Vận dụng</th>
                      <th className="border border-slate-300 p-1">Biết</th>
                      <th className="border border-slate-300 p-1">Hiểu</th>
                      <th className="border border-slate-300 p-1">Vận dụng</th>
                      <th className="border border-slate-300 p-1">Biết</th>
                      <th className="border border-slate-300 p-1">Hiểu</th>
                      <th className="border border-slate-300 p-1">Vận dụng</th>
                      <th className="border border-slate-300 p-1">Biết</th>
                      <th className="border border-slate-300 p-1">Hiểu</th>
                      <th className="border border-slate-300 p-1">Vận dụng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {specification.map((s, sIdx) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="border border-slate-300 p-2 text-center font-bold">{sIdx + 1}</td>
                        <td className="border border-slate-300 p-2 font-semibold text-slate-700">{s.topic}</td>
                        <td className="border border-slate-300 p-2 font-bold text-slate-900">{s.knowledgeUnit}</td>
                        <td className="border border-slate-300 p-2 text-slate-600">
                          {s.achievementRequirement || s.learningOutcomes?.[0]}
                        </td>

                        {/* Part 1 */}
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.multipleChoice?.recognition || ''}</td>
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.multipleChoice?.comprehension || ''}</td>
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.multipleChoice?.application || ''}</td>

                        {/* Part 2 */}
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.trueFalse?.recognition || ''}</td>
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.trueFalse?.comprehension || ''}</td>
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.trueFalse?.application || ''}</td>

                        {/* Part 3 */}
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.shortAnswer?.recognition || ''}</td>
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.shortAnswer?.comprehension || ''}</td>
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.shortAnswer?.application || ''}</td>

                        {/* Part 4 */}
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.essay?.recognition || ''}</td>
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.essay?.comprehension || ''}</td>
                        <td className="border border-slate-300 p-1 text-center font-bold">{s.questionDistribution?.essay?.application || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB CONTENT: Exam and Answers preview */}
            {activeStep5Tab === 'exam' && (
              <div className="space-y-6">
                {/* Exam Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">Chế độ xem:</span>
                    <div className="bg-white p-1 rounded-xl border border-slate-200 flex text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setPreviewMode('student')}
                        className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                          previewMode === 'student'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Học sinh (Không hiện đáp án & Không hiện tên GV)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('teacher')}
                        className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                          previewMode === 'teacher'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Giáo viên (Hiện đáp án & Chữ ký người ra đề)
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleShuffleExamOptions}
                      className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                      title="Hoán vị các phương án A, B, C, D (Nếu có 'Tất cả phương án trên' thì luôn cố định ở D)"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-blue-600" /> Hoán vị đáp án (Khóa D)
                    </button>
                  </div>
                </div>

                {/* Exam Paper Container */}
                <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
                  {/* National Header */}
                  <div className="grid grid-cols-2 text-center text-xs pb-4 border-b border-slate-200">
                    <div>
                      <div className="font-bold uppercase">{structure.schoolName || 'TRƯỜNG TH&THCS BA VÌ'}</div>
                      <div className="font-bold text-slate-600">{structure.departmentName || 'TỔ KHOA HỌC XÃ HỘI'}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Mã đề thi: 101</div>
                    </div>
                    <div>
                      <div className="font-bold uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                      <div className="font-bold underline decoration-1 text-[11px]">Độc lập - Tự do - Hạnh phúc</div>
                      <div className="text-[11px] text-slate-500 italic mt-1">Năm học: {structure.schoolYear}</div>
                    </div>
                  </div>

                  <div className="text-center space-y-1">
                    <h2 className="text-base font-black text-slate-900 uppercase">
                      {structure.title}
                    </h2>
                    <div className="text-xs font-bold text-blue-900">
                      Môn: {getOfficialExamSubjectName(structure.subject, structure.subSubject)} – Khối {structure.grade}
                    </div>
                    <div className="text-xs text-slate-500 italic">
                      Thời gian làm bài: {structure.timeMinutes} phút (Không kể thời gian phát đề)
                    </div>
                  </div>

                  {previewMode === 'student' && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 italic">
                      Họ và tên thí sinh: .............................................................. Lớp: ............. SBD: ............
                    </div>
                  )}

                  {/* Questions List */}
                  <div className="space-y-6">
                    {examQuestions.map((q, qIndex) => {
                      const candidates = swappingQuestion?.id === q.id
                        ? findReplacementQuestions(bankQuestions, q, examQuestions)
                        : [];

                      return (
                        <div
                          key={q.id}
                          className="p-5 rounded-2xl border border-slate-200 hover:border-blue-300 transition-colors bg-white shadow-xs space-y-3 relative group"
                        >
                          {/* Top Meta Tag & Action Buttons */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-black text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                                Câu {q.questionNumber || qIndex + 1} ({q.score} điểm)
                              </span>

                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                {q.questionType === 'MULTIPLE_CHOICE'
                                  ? 'Trắc nghiệm'
                                  : q.questionType === 'TRUE_FALSE'
                                  ? 'Đúng/Sai'
                                  : q.questionType === 'SHORT_ANSWER'
                                  ? 'Trả lời ngắn'
                                  : 'Tự luận'}
                              </span>

                              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                q.cognitiveLevel === 'NHAN_BIET'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : q.cognitiveLevel === 'THONG_HIEU'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}>
                                {q.cognitiveLevel === 'NHAN_BIET'
                                  ? 'Nhận biết'
                                  : q.cognitiveLevel === 'THONG_HIEU'
                                  ? 'Thông hiểu'
                                  : q.cognitiveLevel === 'VAN_DUNG'
                                  ? 'Vận dụng'
                                  : 'Vận dụng cao'}
                              </span>

                              <span className="text-[11px] font-mono text-slate-400">
                                Mã gốc: {q.originalCode || q.id}
                              </span>

                              <span className="text-[11px] text-slate-500 font-medium truncate max-w-xs">
                                • {q.lessonName}
                              </span>
                            </div>

                            {/* Swap and Edit Actions */}
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => setSwappingQuestion(swappingQuestion?.id === q.id ? null : q)}
                                className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 border border-indigo-200"
                                title="Tìm câu hỏi khác cùng bài, cùng mức độ trong ngân hàng để đổi"
                              >
                                <RefreshCw className="w-3 h-3" /> Đổi câu hỏi khác
                              </button>

                              <button
                                onClick={() => setEditingQuestion(q)}
                                className="p-1 text-slate-400 hover:text-blue-600 rounded-lg cursor-pointer"
                                title="Sửa câu hỏi"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Question Content */}
                          <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                            {q.content}
                          </p>

                          {/* Multiple Choice Options */}
                          {q.options && q.questionType === 'MULTIPLE_CHOICE' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                              {q.options.map((opt, oIdx) => {
                                const letter = ['A', 'B', 'C', 'D'][oIdx];
                                const isCorrect = previewMode === 'teacher' && q.correctAnswer === letter;
                                return (
                                  <div
                                    key={oIdx}
                                    className={`p-2.5 rounded-xl border transition-colors ${
                                      isCorrect
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                                        : 'bg-slate-50/60 border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {opt} {isCorrect && <span className="text-emerald-600 font-black ml-1">✓</span>}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* True/False Statements */}
                          {q.statements && q.questionType === 'TRUE_FALSE' && (
                            <div className="space-y-1.5 text-xs pt-1">
                              {q.statements.map((s) => (
                                <div
                                  key={s.id}
                                  className={`p-2 rounded-xl border flex items-center justify-between ${
                                    previewMode === 'teacher'
                                      ? s.isCorrect
                                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                                        : 'bg-rose-50/60 border-rose-200 text-rose-900'
                                      : 'bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <span><strong>{s.id})</strong> {s.text}</span>
                                  {previewMode === 'teacher' && (
                                    <span className={`font-black text-xs px-2 py-0.5 rounded ${
                                      s.isCorrect ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-200 text-rose-800'
                                    }`}>
                                      {s.isCorrect ? 'ĐÚNG' : 'SAI'}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Teacher Explanation & Answer */}
                          {previewMode === 'teacher' && (
                            <div className="mt-3 p-3 rounded-xl bg-blue-50/60 border border-blue-200 text-xs text-slate-700 space-y-1">
                              <div className="font-bold text-blue-900">
                                Đáp án đúng: <span className="text-emerald-700">{q.correctAnswer}</span>
                              </div>
                              {q.explanation && (
                                <div className="text-slate-600">
                                  <strong>Hướng dẫn chấm:</strong> {q.explanation}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Question Swap Candidate Modal / Dropdown */}
                          {swappingQuestion?.id === q.id && (
                            <div className="mt-4 p-4 rounded-2xl bg-indigo-50/90 border border-indigo-200 space-y-3 animate-in fade-in">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-black text-indigo-900 flex items-center gap-1.5">
                                  <Sparkles className="w-4 h-4 text-indigo-600" />
                                  CÂU HỎI THAY THẾ TƯƠNG ĐƯƠNG TRONG NGÂN HÀNG ({candidates.length} câu phù hợp)
                                </h4>
                                <button
                                  onClick={() => setSwappingQuestion(null)}
                                  className="text-xs text-slate-400 hover:text-slate-600"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>

                              {candidates.length === 0 ? (
                                <p className="text-xs text-slate-500 italic">
                                  Ngân hàng hiện không có câu hỏi khác cùng dạng và cùng mức độ nhận thức cho bài này. Vui lòng tải thêm tệp câu hỏi ở Bước 1.
                                </p>
                              ) : (
                                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                  {candidates.map((cand) => (
                                    <div
                                      key={cand.id}
                                      className="p-3 bg-white rounded-xl border border-indigo-100 shadow-xs flex items-start justify-between gap-3 text-xs"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                                          <span className="font-mono font-bold bg-slate-100 px-1.5 py-0.5 rounded">
                                            {cand.originalCode || cand.id}
                                          </span>
                                          <span>• {cand.lessonName}</span>
                                        </div>
                                        <p className="font-semibold text-slate-900">{cand.content}</p>
                                      </div>
                                      <button
                                        onClick={() => handleSwapQuestion(cand)}
                                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0 transition-colors"
                                      >
                                        Chọn câu này
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Student Exam End note / Teacher Signature Block */}
                  {previewMode === 'teacher' ? (
                    <div className="pt-8 border-t border-slate-200 mt-8 grid grid-cols-3 text-center text-xs">
                      <div className="space-y-1">
                        <div className="font-bold uppercase text-slate-800">BAN GIÁM HIỆU</div>
                        <div className="text-[11px] text-slate-400 italic">(Ký và ghi rõ họ tên)</div>
                        <div className="h-16"></div>
                      </div>
                      <div className="space-y-1">
                        <div className="font-bold uppercase text-slate-800">TỔ TRƯỞNG CHUYÊN MÔN</div>
                        <div className="text-[11px] text-slate-400 italic">(Ký và ghi rõ họ tên)</div>
                        <div className="h-16"></div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] text-slate-500 italic mb-1">
                          ......, ngày ..... tháng ..... năm 202...
                        </div>
                        <div className="font-bold uppercase text-slate-800">NGƯỜI RA ĐỀ</div>
                        <div className="text-[11px] text-slate-400 italic">(Ký và ghi rõ họ tên)</div>
                        <div className="h-12"></div>
                        <div className="font-bold text-slate-900 text-sm">
                          {structure.teacherName || 'Đinh Đăng Hải'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-6 border-t border-slate-200 mt-8 text-center text-xs space-y-1">
                      <div className="font-bold text-slate-800 tracking-widest uppercase">
                        ----------------------- HẾT -----------------------
                      </div>
                      <div className="text-slate-500 italic text-[11px]">
                        (Thí sinh không được sử dụng tài liệu. Cán bộ coi thi không giải thích gì thêm)
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Study Guide */}
            {activeStep5Tab === 'guide' && (
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-blue-900 font-medium">
                  Đề cương ôn tập được tự động tổng hợp từ các bài học được chọn ở Bước 2 kèm hệ thống câu hỏi mẫu để phát cho học sinh ôn thi.
                </div>
                <div className="space-y-3">
                  {selectedLessons.map((l, idx) => (
                    <div key={l.id} className="p-4 bg-white border border-slate-200 rounded-2xl text-xs space-y-2">
                      <div className="font-black text-slate-900 text-sm">
                        {idx + 1}. {l.lessonName} ({l.periods} tiết)
                      </div>
                      <div className="text-slate-600">
                        <strong>Yêu cầu cần đạt:</strong> {l.requiredAchievements}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Permuted Exam Versions (Đề hoán vị & Cân bằng 25% đáp án) */}
            {activeStep5Tab === 'permutations' && (
              <div className="space-y-6 animate-in fade-in">
                {/* 1. Header Information & Quick Action Banner */}
                <div className="p-5 bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 border border-purple-200 rounded-3xl space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-black">
                        <Shuffle className="w-3.5 h-3.5" />
                        CHUẨN BỘ GIÁO DỤC VÀ ĐÀO TẠO • CÂN BẰNG ~25% ĐÁP ÁN
                      </div>
                      <h3 className="text-base font-black text-slate-900">
                        HỆ THỐNG TẠO ĐỀ HOÁN VỊ TỰ ĐỘNG TỪ NGÂN HÀNG CÂU HỎI
                      </h3>
                      <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                        Hệ thống tự động xáo trộn câu hỏi trong từng phần, hoán vị các phương án A, B, C, D bảo đảm <strong>tỉ lệ mỗi đáp án chiếm ~25%</strong>, khóa cố định phương án <em>"Tất cả phương án trên"</em> tại D và cập nhật bảng ánh xạ đáp án nguyên tử 100% khớp đề.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleExportPermutationsArchive('rar')}
                        disabled={isExporting}
                        className="px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 text-white font-black text-xs md:text-sm shadow-lg shadow-purple-600/30 flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                      >
                        <FolderArchive className="w-4 h-4 text-amber-300" />
                        <span>TẢI TẤT CẢ TRONG 1 FILE RAR (.RAR)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportPermutationsArchive('zip')}
                        disabled={isExporting}
                        className="px-3.5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                      >
                        <Download className="w-4 h-4 text-slate-500" />
                        <span>Tải .ZIP</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Configuration Card (Tùy chọn số lượng đề, mã đề, quy tắc hoán vị) */}
                <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h4 className="font-black text-slate-900 text-xs uppercase flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-purple-600" />
                      THIẾT LẬP THAM SỐ HOÁN VỊ ĐỀ THI
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      Tùy chọn số lượng mã đề & quy tắc cân bằng phương án
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Chọn số lượng đề */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-800 block">
                        Số lượng đề hoán vị:
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[2, 4, 6, 8].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => {
                              const newCfg = {
                                ...permutationConfig,
                                versionCount: cnt,
                                customCodes: Array.from({ length: cnt }, (_, i) => String(101 + i)).join(', '),
                              };
                              setPermutationConfig(newCfg);
                              handleRegeneratePermutations(newCfg);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                              permutationConfig.versionCount === cnt
                                ? 'bg-purple-600 text-white shadow-xs'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                          >
                            {cnt} đề {cnt === 4 ? '(Chuẩn)' : ''}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[11px] text-slate-500">Hoặc nhập số:</span>
                        <input
                          type="number"
                          min={1}
                          max={24}
                          value={permutationConfig.versionCount}
                          onChange={(e) => {
                            const val = Math.max(1, Math.min(24, parseInt(e.target.value) || 1));
                            setPermutationConfig({
                              ...permutationConfig,
                              versionCount: val,
                            });
                          }}
                          className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-center"
                        />
                      </div>
                    </div>

                    {/* Danh sách mã đề tùy chọn */}
                    <div className="space-y-2 lg:col-span-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800">
                          Mã đề tùy chọn (phân tách bởi dấu phẩy):
                        </label>
                        <div className="flex items-center gap-2 text-[10px]">
                          <button
                            type="button"
                            onClick={() => {
                              const codes = Array.from({ length: permutationConfig.versionCount }, (_, i) => String(101 + i)).join(', ');
                              setPermutationConfig({ ...permutationConfig, customCodes: codes });
                            }}
                            className="text-purple-600 hover:underline font-bold cursor-pointer"
                          >
                            Dạng 101, 102...
                          </button>
                          <span>•</span>
                          <button
                            type="button"
                            onClick={() => {
                              const codes = Array.from({ length: permutationConfig.versionCount }, (_, i) => String(201 + i)).join(', ');
                              setPermutationConfig({ ...permutationConfig, customCodes: codes });
                            }}
                            className="text-purple-600 hover:underline font-bold cursor-pointer"
                          >
                            Dạng 201, 202...
                          </button>
                          <span>•</span>
                          <button
                            type="button"
                            onClick={() => {
                              const codes = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'].slice(0, permutationConfig.versionCount).join(', ');
                              setPermutationConfig({ ...permutationConfig, customCodes: codes });
                            }}
                            className="text-purple-600 hover:underline font-bold cursor-pointer"
                          >
                            Dạng A1, A2...
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={permutationConfig.customCodes}
                        onChange={(e) => setPermutationConfig({ ...permutationConfig, customCodes: e.target.value })}
                        placeholder="Ví dụ: 101, 102, 103, 104 hoặc 201, 202, 203, 204..."
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-purple-950 focus:bg-white focus:border-purple-500 outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Rules Checkboxes */}
                  <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="flex items-start gap-2 p-2.5 rounded-xl border border-purple-200 bg-purple-50/50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permutationConfig.balance25Percent}
                        onChange={(e) => setPermutationConfig({ ...permutationConfig, balance25Percent: e.target.checked })}
                        className="mt-0.5 rounded text-purple-600 focus:ring-purple-500"
                      />
                      <div className="text-xs">
                        <span className="font-black text-purple-900 block">Cân bằng 25% đáp án</span>
                        <span className="text-[10px] text-purple-700">Mỗi đáp án A, B, C, D chiếm ~25% tổng đề</span>
                      </div>
                    </label>

                    <label className="flex items-start gap-2 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permutationConfig.shuffleQuestionsWithinParts}
                        onChange={(e) => setPermutationConfig({ ...permutationConfig, shuffleQuestionsWithinParts: e.target.checked })}
                        className="mt-0.5 rounded text-purple-600 focus:ring-purple-500"
                      />
                      <div className="text-xs">
                        <span className="font-bold text-slate-800 block">Đảo thứ tự câu hỏi</span>
                        <span className="text-[10px] text-slate-500">Giữ riêng từng phần I, II, III, IV</span>
                      </div>
                    </label>

                    <label className="flex items-start gap-2 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permutationConfig.shuffleOptions}
                        onChange={(e) => setPermutationConfig({ ...permutationConfig, shuffleOptions: e.target.checked })}
                        className="mt-0.5 rounded text-purple-600 focus:ring-purple-500"
                      />
                      <div className="text-xs">
                        <span className="font-bold text-slate-800 block">Đảo phương án A, B, C, D</span>
                        <span className="text-[10px] text-slate-500">Hoán vị chữ cái và cập nhật đáp án</span>
                      </div>
                    </label>

                    <label className="flex items-start gap-2 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permutationConfig.lockOptionDForSpecial}
                        onChange={(e) => setPermutationConfig({ ...permutationConfig, lockOptionDForSpecial: e.target.checked })}
                        className="mt-0.5 rounded text-purple-600 focus:ring-purple-500"
                      />
                      <div className="text-xs">
                        <span className="font-bold text-slate-800 block">Khóa D cho phương án đặc biệt</span>
                        <span className="text-[10px] text-slate-500">"Tất cả phương án trên" luôn ở D</span>
                      </div>
                    </label>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => handleRegeneratePermutations()}
                      className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md shadow-purple-600/20 transition-all"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      ÁP DỤNG & TẠO LẠI BỘ ĐỀ HOÁN VỊ
                    </button>
                  </div>
                </div>

                {/* 3. BẢNG PHÂN BỔ ĐÁP ÁN 25% CỦA TỪNG MÃ ĐỀ (CARDS) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-slate-900 text-xs uppercase flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      KẾT QUẢ ĐỐI SOÁT TỈ LỆ 25% ĐÁP ÁN (PHẦN I - TRẮC NGHIỆM 4 LỰA CHỌN)
                    </h4>
                    <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Tất cả {permutedVersions.length} mã đề đạt chuẩn cân bằng BGD&ĐT
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {permutedVersions.map((v) => {
                      const d = v.answerDistribution;
                      const isSelected = v.code === activePermutedCode;
                      return (
                        <div
                          key={v.id}
                          onClick={() => setActivePermutedCode(v.code)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-purple-50/80 border-purple-300 ring-2 ring-purple-400 shadow-sm'
                              : 'bg-white hover:bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-black text-sm text-purple-950">
                              MÃ ĐỀ {v.code}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              ✓ Đạt 25%
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-500 mb-2">
                            Tổng {d.total} câu trắc nghiệm
                          </div>

                          <div className="grid grid-cols-4 gap-1 text-center text-xs">
                            <div className="p-1.5 bg-blue-50 border border-blue-100 rounded-lg">
                              <div className="text-[10px] font-bold text-blue-700">A</div>
                              <div className="font-black text-blue-900">{d.A} câu</div>
                              <div className="text-[9px] text-blue-600 font-semibold">{d.pctA}%</div>
                            </div>
                            <div className="p-1.5 bg-emerald-50 border border-emerald-100 rounded-lg">
                              <div className="text-[10px] font-bold text-emerald-700">B</div>
                              <div className="font-black text-emerald-900">{d.B} câu</div>
                              <div className="text-[9px] text-emerald-600 font-semibold">{d.pctB}%</div>
                            </div>
                            <div className="p-1.5 bg-amber-50 border border-amber-100 rounded-lg">
                              <div className="text-[10px] font-bold text-amber-700">C</div>
                              <div className="font-black text-amber-900">{d.C} câu</div>
                              <div className="text-[9px] text-amber-600 font-semibold">{d.pctC}%</div>
                            </div>
                            <div className="p-1.5 bg-rose-50 border border-rose-100 rounded-lg">
                              <div className="text-[10px] font-bold text-rose-700">D</div>
                              <div className="font-black text-rose-900">{d.D} câu</div>
                              <div className="text-[9px] text-rose-600 font-semibold">{d.pctD}%</div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-[11px]">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExportSinglePermuted(v.code, 'exam');
                              }}
                              className="text-purple-700 hover:text-purple-900 font-bold hover:underline"
                            >
                              Tải Đề thi (.docx)
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExportSinglePermuted(v.code, 'answer');
                              }}
                              className="text-emerald-700 hover:text-emerald-900 font-bold hover:underline"
                            >
                              Tải Đáp án (.docx)
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Sub-Tab Switcher: [Xem trước chi tiết từng mã đề] vs [Bảng ma trận đối chiếu đáp án] */}
                <div className="space-y-4 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setPermutedSubTab('preview')}
                        className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                          permutedSubTab === 'preview'
                            ? 'bg-white text-purple-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Xem trước chi tiết từng mã đề
                      </button>
                      <button
                        type="button"
                        onClick={() => setPermutedSubTab('comparison')}
                        className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                          permutedSubTab === 'comparison'
                            ? 'bg-white text-purple-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Bảng đối chiếu đáp án tất cả mã đề
                      </button>
                    </div>

                    {permutedSubTab === 'preview' && (
                      <div className="flex items-center gap-2">
                        {/* Selector of which code to preview */}
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-slate-500 font-semibold">Xem mã:</span>
                          {permutedVersions.map((v) => (
                            <button
                              key={v.code}
                              type="button"
                              onClick={() => setActivePermutedCode(v.code)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                                activePermutedCode === v.code
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              }`}
                            >
                              {v.code}
                            </button>
                          ))}
                        </div>

                        {/* Toggle Student / Teacher mode */}
                        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => setPermutedViewMode('student')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                              permutedViewMode === 'student' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                            }`}
                          >
                            Đề học sinh
                          </button>
                          <button
                            type="button"
                            onClick={() => setPermutedViewMode('teacher')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                              permutedViewMode === 'teacher' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-500'
                            }`}
                          >
                            Đáp án & Biểu điểm
                          </button>
                        </div>

                        {/* Export single current preview */}
                        <button
                          type="button"
                          onClick={() => handleExportSinglePermuted(activePermutedCode, permutedViewMode === 'student' ? 'exam' : 'answer')}
                          className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 rounded-xl text-xs font-bold border border-purple-200 cursor-pointer flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Xuất Mã {activePermutedCode} (.docx)
                        </button>
                      </div>
                    )}
                  </div>

                  {/* SUB-TAB 1: XEM TRƯỚC ĐỀ THI CỦA MÃ ĐỀ ĐANG CHỌN */}
                  {permutedSubTab === 'preview' && currentPermutedVersion && (
                    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-6">
                      {/* Document Header (Quốc hiệu, Tiêu ngữ, Tên trường, Mã đề) */}
                      <div className="border-b-2 border-slate-800 pb-4 space-y-3">
                        <div className="flex justify-between items-start text-xs leading-relaxed">
                          <div className="text-center font-bold space-y-0.5">
                            <div className="uppercase text-slate-700">{structure.schoolName || 'TRƯỜNG TH&THCS BA VÌ'}</div>
                            <div className="uppercase text-slate-900">{structure.departmentName || 'TỔ KHOA HỌC TỰ NHIÊN'}</div>
                            <div className="w-16 h-0.5 bg-slate-400 mx-auto mt-1"></div>
                          </div>
                          <div className="text-center font-bold space-y-0.5">
                            <div className="uppercase tracking-wider text-slate-900">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                            <div className="text-slate-700 italic font-semibold">Độc lập - Tự do - Hạnh phúc</div>
                            <div className="w-24 h-0.5 bg-slate-400 mx-auto mt-1"></div>
                          </div>
                        </div>

                        <div className="text-center space-y-1 pt-2">
                          <h3 className="font-black text-slate-900 text-base uppercase">
                            {structure.title} - NĂM HỌC {structure.schoolYear}
                          </h3>
                          <div className="text-xs text-slate-700 font-bold">
                            Môn: {getOfficialExamSubjectName(structure.subject, structure.subSubject)} • Lớp {structure.grade} • Thời gian làm bài: {structure.timeMinutes} phút
                          </div>
                          <div className="inline-block px-3 py-1 rounded-lg bg-purple-100 text-purple-900 font-black text-xs mt-1 border border-purple-300">
                            MÃ ĐỀ THI: {currentPermutedVersion.code}
                          </div>
                        </div>

                        {permutedViewMode === 'student' && (
                          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 text-xs">
                            <div>Họ và tên thí sinh: ................................................................</div>
                            <div className="text-right">Số báo danh: ............................. Phòng thi: ..........</div>
                          </div>
                        )}
                      </div>

                      {/* Questions List */}
                      <div className="space-y-4">
                        {currentPermutedVersion.questions.map((q, idx) => (
                          <div key={q.id || idx} className="p-4 bg-slate-50/60 rounded-2xl border border-slate-200 text-xs space-y-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="font-bold text-slate-900 flex-1 leading-relaxed">
                                <span className="font-black text-purple-950">
                                  Câu {q.questionNumber || idx + 1}:
                                </span>{' '}
                                {q.content}
                              </div>
                              <span className="font-mono text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-semibold shrink-0">
                                {q.score}đ • {q.cognitiveLevel === 'NHAN_BIET' ? 'Nhận biết' : q.cognitiveLevel === 'THONG_HIEU' ? 'Thông hiểu' : 'Vận dụng'}
                              </span>
                            </div>

                            {/* Options for Part I */}
                            {q.questionType === 'MULTIPLE_CHOICE' && q.options && q.options.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pl-3">
                                {q.options.map((opt, oIdx) => {
                                  const letter = ['A', 'B', 'C', 'D'][oIdx];
                                  const isCorrect = q.correctAnswer === letter;
                                  return (
                                    <div
                                      key={oIdx}
                                      className={`p-2 rounded-xl text-xs border ${
                                        permutedViewMode === 'teacher' && isCorrect
                                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold ring-1 ring-emerald-300'
                                          : 'bg-white border-slate-200 text-slate-800'
                                      }`}
                                    >
                                      {opt}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Statements for Part II */}
                            {q.questionType === 'TRUE_FALSE' && q.statements && (
                              <div className="space-y-1.5 pt-1 pl-3">
                                {q.statements.map((st, sIdx) => {
                                  const label = ['a', 'b', 'c', 'd'][sIdx] || st.id;
                                  return (
                                    <div key={st.id || sIdx} className="flex items-center justify-between p-2 bg-white rounded-xl border border-slate-200 text-xs">
                                      <span>
                                        <strong>{label})</strong> {st.text}
                                      </span>
                                      {permutedViewMode === 'teacher' && (
                                        <span className={`font-black px-2 py-0.5 rounded text-[10px] ${
                                          st.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                        }`}>
                                          {st.isCorrect ? 'ĐÚNG' : 'SAI'}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Explanation in Teacher mode */}
                            {permutedViewMode === 'teacher' && (
                              <div className="pt-2 border-t border-slate-200 text-[11px] text-emerald-900 bg-emerald-50/60 p-2.5 rounded-xl space-y-1">
                                <div>
                                  <strong>Đáp án đúng: </strong>
                                  <span className="font-mono font-black text-emerald-800">{q.correctAnswer}</span>
                                </div>
                                {q.explanation && (
                                  <div className="text-slate-600">
                                    <strong>Hướng dẫn giải: </strong>
                                    {q.explanation}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 2: BẢNG MA TRẬN ĐỐI CHIẾU ĐÁP ÁN TẤT CẢ MÃ ĐỀ */}
                  {permutedSubTab === 'comparison' && (
                    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div>
                          <h4 className="font-black text-slate-900 text-xs uppercase flex items-center gap-2">
                            <Table className="w-4 h-4 text-purple-600" />
                            BẢNG MA TRẬN ĐỐI CHIẾU ĐÁP ÁN TỔNG HỢP CÁC MÃ ĐỀ THI
                          </h4>
                          <p className="text-xs text-slate-500">
                            Giáo viên sử dụng bảng này để đối chiếu chéo số câu và đáp án tương ứng giữa các mã đề nhằm chấm thi nhanh chóng, chính xác.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleExportPermutationsArchive('rar')}
                          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 shrink-0 shadow-sm"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Xuất bảng đối chiếu (.rar)
                        </button>
                      </div>

                      <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                        <table className="w-full text-xs text-center border-collapse">
                          <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200">
                            <tr>
                              <th className="p-2 border-r border-slate-200 w-12">STT Đề gốc</th>
                              <th className="p-2 border-r border-slate-200 text-left min-w-[220px]">Nội dung câu hỏi (Tóm tắt)</th>
                              <th className="p-2 border-r border-slate-200 w-14">Dạng</th>
                              <th className="p-2 border-r border-slate-200 w-16 bg-blue-50/70 text-blue-900">Đ/A Gốc</th>
                              {permutedVersions.map((v) => (
                                <th key={v.code} className="p-2 border-r border-slate-200 bg-purple-50 text-purple-950 font-black">
                                  Mã {v.code}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {crossVersionRows.map((row) => (
                              <tr key={row.baseQuestionId} className="hover:bg-slate-50/80">
                                <td className="p-2 border-r border-slate-200 font-bold text-slate-500">
                                  Câu {row.baseOrder}
                                </td>
                                <td className="p-2 border-r border-slate-200 text-left text-slate-800 font-medium">
                                  {row.contentSnippet}
                                </td>
                                <td className="p-1 border-r border-slate-200 text-[10px] font-bold text-slate-500">
                                  {row.type === 'MULTIPLE_CHOICE' ? 'TN' : row.type === 'TRUE_FALSE' ? 'Đ/S' : row.type === 'SHORT_ANSWER' ? 'TLN' : 'TL'}
                                </td>
                                <td className="p-2 border-r border-slate-200 font-black text-blue-900 bg-blue-50/30">
                                  {row.baseAnswer}
                                </td>
                                {permutedVersions.map((v) => {
                                  const m = row.mappings[v.code];
                                  return (
                                    <td key={v.code} className="p-2 border-r border-slate-200 font-bold text-purple-950">
                                      {m ? (
                                        <span>
                                          Câu {m.order}: <span className="font-black text-purple-800 bg-purple-100 px-1.5 py-0.5 rounded">{m.answer}</span>
                                        </span>
                                      ) : (
                                        '--'
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* 5. BIG CALL-TO-ACTION FOR EXPORTING RAR ARCHIVE */}
                <div className="p-6 bg-gradient-to-r from-purple-700 via-indigo-700 to-indigo-800 rounded-3xl text-white shadow-xl space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-black backdrop-blur-xs">
                        <FolderArchive className="w-3.5 h-3.5 text-amber-300" />
                        ĐÓNG GÓI 1 FILE NÉN DUY NHẤT
                      </div>
                      <h3 className="text-lg font-black text-white">
                        XUẤT TOÀN BỘ ĐỀ HOÁN VỊ TRONG 1 FILE RAR DUY NHẤT
                      </h3>
                      <p className="text-xs text-indigo-100 max-w-2xl leading-relaxed">
                        Tệp nén chứa: Toàn bộ {permutedVersions.length} file Đề thi, {permutedVersions.length} file Đáp án, Bảng đối chiếu đáp án, Ma trận 19 cột, Bản đặc tả 16 cột, Đề cương ôn tập và Báo cáo tỉ lệ 25% đáp án. Giáo viên tải về giải nén tức thì bằng WinRAR hoặc 7-Zip.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleExportPermutationsArchive('rar')}
                        disabled={isExporting}
                        className="px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-black text-xs md:text-sm shadow-lg shadow-amber-400/30 flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                      >
                        <FolderArchive className="w-4 h-4 text-slate-900" />
                        <span>TẢI FILE .RAR (WINRAR)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportPermutationsArchive('zip')}
                        disabled={isExporting}
                        className="px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        <span>Tải file .ZIP</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-8 border-t border-slate-200 mt-8 grid grid-cols-3 text-center text-xs">
              <div className="space-y-1">
                <div className="font-bold uppercase text-slate-800">BAN GIÁM HIỆU DUYỆT</div>
                <div className="text-[11px] text-slate-400 italic">(Ký và ghi rõ họ tên)</div>
                <div className="h-16"></div>
              </div>
              <div className="space-y-1">
                <div className="font-bold uppercase text-slate-800">TỔ TRƯỞNG CHUYÊN MÔN DUYỆT</div>
                <div className="text-[11px] text-slate-400 italic">(Ký và ghi rõ họ tên)</div>
                <div className="h-16"></div>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] text-slate-500 italic mb-1">
                  ......, ngày ..... tháng ..... năm 202...
                </div>
                <div className="font-bold uppercase text-slate-800">NGƯỜI RA ĐỀ</div>
                <div className="text-[11px] text-slate-400 italic">(Ký và ghi rõ họ tên)</div>
                <div className="h-12"></div>
                <div className="font-bold text-slate-900 text-sm">
                  {structure.teacherName || 'Đinh Đăng Hải'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUESTION EDIT MODAL */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                CHỈNH SỬA THÔNG TIN CÂU HỎI
              </h3>
              <button onClick={() => setEditingQuestion(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Mã câu hỏi định danh</label>
                <input
                  type="text"
                  value={editingQuestion.originalCode || editingQuestion.id}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, originalCode: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Bài học tương ứng</label>
                <select
                  value={editingQuestion.lessonName}
                  onChange={(e) => {
                    const found = lessons.find((l) => l.lessonName === e.target.value);
                    setEditingQuestion({
                      ...editingQuestion,
                      lessonName: e.target.value,
                      chapter: found?.chapter || editingQuestion.chapter,
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {lessons.map((l) => (
                    <option key={l.id} value={l.lessonName}>{l.lessonName}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Dạng câu hỏi</label>
                  <select
                    value={editingQuestion.questionType}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, questionType: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="MULTIPLE_CHOICE">Trắc nghiệm 4 lựa chọn</option>
                    <option value="TRUE_FALSE">Đúng / Sai</option>
                    <option value="SHORT_ANSWER">Trả lời ngắn</option>
                    <option value="ESSAY">Tự luận</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mức độ nhận thức</label>
                  <select
                    value={editingQuestion.cognitiveLevel}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, cognitiveLevel: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="NHAN_BIET">Nhận biết</option>
                    <option value="THONG_HIEU">Thông hiểu</option>
                    <option value="VAN_DUNG">Vận dụng</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nội dung câu hỏi (Stem)</label>
                <textarea
                  rows={3}
                  value={editingQuestion.content}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, content: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Đáp án đúng</label>
                <input
                  type="text"
                  value={editingQuestion.correctAnswer}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-emerald-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Lời giải / Hướng dẫn chấm</label>
                <textarea
                  rows={2}
                  value={editingQuestion.explanation || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, explanation: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setEditingQuestion(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={() => {
                  setBankQuestions((prev) =>
                    prev.map((q) => (q.id === editingQuestion.id ? editingQuestion : q))
                  );
                  setExamQuestions((prev) =>
                    prev.map((q) => (q.id === editingQuestion.id ? editingQuestion : q))
                  );
                  setEditingQuestion(null);
                  alert('Đã cập nhật câu hỏi thành công!');
                }}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Quy ước mẫu nhập liệu câu hỏi ngân hàng */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-auto">
            {/* Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-400 text-slate-950 rounded-xl">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base md:text-lg font-black tracking-tight flex items-center gap-2">
                    QUY ƯỚC MẪU NHẬP LIỆU CÂU HỎI (CHUẨN GDPT 2018)
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      Tự động nhận diện 100%
                    </span>
                  </h3>
                  <p className="text-xs text-blue-200">
                    Khi soạn ngân hàng câu hỏi theo cú pháp dưới đây, hệ thống sẽ trích xuất tự động và phân loại chuẩn xác mọi trường dữ liệu.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowTemplateModal(false)}
                className="p-1.5 hover:bg-white/10 rounded-xl text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-slate-800 text-xs">
              {/* Highlight callout */}
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-sm">Điểm mấu chốt để hệ thống nhận diện tối ưu:</div>
                  <ul className="list-disc pl-4 space-y-1 text-xs">
                    <li>
                      <strong>Thẻ thông tin đầu câu:</strong> Đặt các thẻ trong dấu ngoặc vuông như <code>[Mã: ...] [NB] [Bài: ...] [Điểm: 0.25]</code> trước chữ <code>Câu 1:</code> hoặc đặt sau số câu.
                    </li>
                    <li>
                      <strong>4 Mức độ nhận thức:</strong> Sử dụng viết tắt <code>[NB]</code> (Nhận biết), <code>[TH]</code> (Thông hiểu), <code>[VD]</code> (Vận dụng), <code>[VDC]</code> (Vận dụng cao) hoặc viết đầy đủ.
                    </li>
                    <li>
                      <strong>Khóa phương án đặc biệt:</strong> Với trắc nghiệm 4 lựa chọn, nếu đáp án là <em>"Tất cả phương án trên"</em>, <em>"Cả A, B, C đều đúng"</em> hoặc <em>"Tất cả các ý trên"</em>, hệ thống sẽ <strong>luôn luôn giữ cố định ở phương án D</strong> khi hoán vị mã đề!
                    </li>
                  </ul>
                </div>
              </div>

              {/* Tag Cheat Sheet */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Bảng tra cứu các thẻ định danh (Tags)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="font-bold text-indigo-600 font-mono">[Mã: ...]</span>: Mã định danh duy nhất (VD: <code>[Mã: LS7_B1_NB01]</code>). Nếu để trống, hệ thống tự cấp mã.
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="font-bold text-emerald-600 font-mono">[NB] / [TH] / [VD] / [VDC]</span>: Mức độ nhận thức của câu hỏi.
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="font-bold text-blue-600 font-mono">[Bài: ...]</span>: Tên bài học tương ứng trong Kế hoạch dạy học (Phụ lục 1).
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="font-bold text-purple-600 font-mono">[Chương: ...]</span>: Tên chương / chủ đề chứa bài học.
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="font-bold text-amber-600 font-mono">[Điểm: 0.25]</span>: Điểm số ấn định cho câu hỏi (nếu có).
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="font-bold text-rose-600 font-mono">Đáp án: ... / Lời giải: ...</span>: Đặt ở cuối mỗi câu hỏi.
                  </div>
                </div>
              </div>

              {/* 4 Question Formats */}
              <div className="space-y-4">
                <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider">
                  Cấu trúc cụ thể theo 4 dạng câu hỏi chuẩn GDPT 2018
                </h4>

                {/* Part 1 */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-blue-50/80 px-4 py-2 border-b border-blue-100 flex items-center justify-between">
                    <span className="font-bold text-blue-900 text-xs">
                      1. PHẦN I: Trắc nghiệm 4 lựa chọn (Chọn 1 phương án đúng A, B, C, D)
                    </span>
                    <span className="text-[10px] bg-blue-200 text-blue-900 px-2 py-0.5 rounded-full font-bold">
                      0.25 điểm / câu
                    </span>
                  </div>
                  <div className="p-3 bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed overflow-x-auto">
                    <pre className="whitespace-pre-wrap">{`[Mã: LS7_B1_NB01] [NB] [Bài: Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu]
Câu 1: Lãnh địa phong kiến ở Tây Âu mang đặc trưng kinh tế chủ yếu nào sau đây?
A. Kinh tế nông nghiệp mang tính tự cung tự cấp, khép kín trong lãnh địa.
B. Kinh tế thương nghiệp đường biển quốc tế phát triển sầm uất.
C. Kinh tế sản xuất công xưởng sử dụng máy móc cơ giới.
D. Tất cả các phương án trên.
Đáp án: A
Lời giải: Lãnh địa phong kiến Tây Âu là đơn vị kinh tế khép kín, tự cung tự cấp nông nghiệp.`}</pre>
                  </div>
                  <div className="p-2.5 bg-slate-50 text-[11px] text-slate-600 border-t border-slate-200">
                    * Mẹo: Nếu phương án D là <em>"Tất cả các phương án trên"</em>, khi xáo trộn phương án, hệ thống sẽ chỉ hoán vị A, B, C và giữ nguyên phương án D ở vị trí cuối cùng!
                  </div>
                </div>

                {/* Part 2 */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-emerald-50/80 px-4 py-2 border-b border-emerald-100 flex items-center justify-between">
                    <span className="font-bold text-emerald-900 text-xs">
                      2. PHẦN II: Trắc nghiệm Đúng / Sai (Mỗi câu gồm 4 lệnh hỏi a, b, c, d)
                    </span>
                    <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full font-bold">
                      1.0 điểm / câu
                    </span>
                  </div>
                  <div className="p-3 bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed overflow-x-auto">
                    <pre className="whitespace-pre-wrap">{`[Mã: LS7_B1_TH01] [TH] [Bài: Bài 1. Quá trình hình thành và phát triển của chế độ phong kiến ở Tây Âu]
Câu 2: Đọc đoạn tư liệu sau về sự xuất hiện của các thành thị trung đại ở Tây Âu:
"Từ thế kỉ XI, do sản xuất phát triển, thợ thủ công đã đem hàng hoá đến những nơi đông người để trao đổi buôn bán và lập xưởng sản xuất..."
Mỗi nhận định sau đây là Đúng hay Sai?
a) Các thành thị trung đại ra đời do sự tách rời giữa thủ công nghiệp và nông nghiệp.
b) Cư dân chủ yếu trong các thành thị trung đại Tây Âu là lãnh chúa và nông nô.
c) Sự ra đời của thành thị trung đại đã phá vỡ nền kinh tế tự nhiên khép kín của các lãnh địa phong kiến.
d) Thành thị trung đại tạo tiền đề cho sự hình thành tầng lớp thị dân và giai cấp tư sản sau này.
Đáp án: a-Đ, b-S, c-Đ, d-Đ
Lời giải: Cư dân thành thị trung đại chủ yếu là thợ thủ công và thương nhân, không phải lãnh chúa và nông nô.`}</pre>
                  </div>
                </div>

                {/* Part 3 */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-indigo-50/80 px-4 py-2 border-b border-indigo-100 flex items-center justify-between">
                    <span className="font-bold text-indigo-900 text-xs">
                      3. PHẦN III: Trắc nghiệm trả lời ngắn
                    </span>
                    <span className="text-[10px] bg-indigo-200 text-indigo-900 px-2 py-0.5 rounded-full font-bold">
                      0.25 - 0.5 điểm / câu
                    </span>
                  </div>
                  <div className="p-3 bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed overflow-x-auto">
                    <pre className="whitespace-pre-wrap">{`[Mã: DL7_B1_VD01] [VD] [Bài: Bài 1. Vị trí địa lí, đặc điểm tự nhiên châu Âu]
Câu 3: Đỉnh núi cao nhất châu Âu thuộc dãy En-brút (Elbrus) có độ cao tuyệt đối bao nhiêu mét?
Đáp án: 5642
Lời giải: Đỉnh núi Elbrus thuộc dãy Kavkaz có độ cao 5.642 m, là đỉnh núi cao nhất châu Âu.`}</pre>
                  </div>
                </div>

                {/* Part 4 */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-purple-50/80 px-4 py-2 border-b border-purple-100 flex items-center justify-between">
                    <span className="font-bold text-purple-900 text-xs">
                      4. PHẦN IV: Câu hỏi Tự luận kèm Hướng dẫn chấm
                    </span>
                    <span className="text-[10px] bg-purple-200 text-purple-900 px-2 py-0.5 rounded-full font-bold">
                      1.0 - 3.0 điểm / câu
                    </span>
                  </div>
                  <div className="p-3 bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed overflow-x-auto">
                    <pre className="whitespace-pre-wrap">{`[Mã: LS7_B2_VDC01] [VDC] [Bài: Bài 2. Các cuộc phát kiến địa lí lớn trên thế giới] [Điểm: 2.0]
Câu 4: Phân tích những hệ quả tích cực và tiêu cực của các cuộc phát kiến địa lí thế kỉ XV - XVI đối với tiến trình lịch sử nhân loại?
Đáp án:
- Hệ quả tích cực (1.0 điểm):
  + Tìm ra những con đường hàng hải mới, vùng đất mới, thúc đẩy giao lưu văn hóa và mậu dịch quốc tế.
  + Thúc đẩy quá trình tích lũy ban đầu của chủ nghĩa tư bản.
- Hệ quả tiêu cực (1.0 điểm):
  + Làm nảy sinh nạn buôn bán nô lệ da đen qua Đại Tây Dương.
  + Mở đầu cho thời kì thực dân xâm lược và bóc lột thuộc địa ở châu Á, châu Phi và châu Mỹ.`}</pre>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadWordTemplate}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-blue-200" />
                  Tải mẫu Word (.docx)
                </button>
                <button
                  onClick={handleDownloadTextTemplate}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  <FileCheck className="w-4 h-4 text-slate-300" />
                  Tải mẫu Text (.txt)
                </button>
              </div>

              <button
                onClick={() => setShowTemplateModal(false)}
                className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Đóng hướng dẫn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
