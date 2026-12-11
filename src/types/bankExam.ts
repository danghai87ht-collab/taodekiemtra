import { CognitiveLevel, QuestionType, MatrixItem, SpecificationItem } from './exam';

export type BankCognitiveLevel = 'NHAN_BIET' | 'THONG_HIEU' | 'VAN_DUNG';

// Helper to convert to core exam CognitiveLevel
export function toCoreCognitiveLevel(lvl: BankCognitiveLevel): CognitiveLevel {
  if (lvl === 'NHAN_BIET') return 'NHAN_BIET';
  if (lvl === 'THONG_HIEU') return 'THONG_HIEU';
  return 'VAN_DUNG';
}

// Phụ lục 1: Kế hoạch dạy học
export interface Appendix1Lesson {
  id: string;
  stt: number;
  chapter: string; // Chương / Chủ đề
  lessonName: string; // Tên bài học
  periods: number; // Số tiết
  requiredAchievements: string; // Yêu cầu cần đạt
  order: number;
  isSelected: boolean;
  bankQuestionCount?: {
    nb: number;
    th: number;
    vd: number;
    total: number;
  };
}

export interface LessonPartDistribution {
  nb: number;
  th: number;
  vd: number;
  vdc?: number;
}

export interface LessonMatrixAllocation {
  lessonId: string;
  lessonName: string;
  chapter: string;
  periods: number;
  multipleChoice: LessonPartDistribution;
  trueFalse: LessonPartDistribution;
  shortAnswer: LessonPartDistribution;
  essay: LessonPartDistribution;
  selectedQuestionIds?: string[]; // IDs của các câu hỏi trong kho được giáo viên ghim/chọn cho bài này
}

export interface Appendix1Document {
  id: string;
  fileName: string;
  fileSize: number;
  uploadDate: string;
  status: 'PENDING' | 'PROCESSING' | 'PROCESSED' | 'ERROR';
  errorMessage?: string;
  subject: string;
  grade: number;
  textbook?: string;
  schoolYear?: string;
  lessons: Appendix1Lesson[];
  fullText?: string;
}

// Ngân hàng câu hỏi
export interface BankQuestionItem {
  id: string; // Mã câu hỏi (vd: BIST_LS7_001 hoặc CH_xxx)
  originalCode?: string;
  subject: string;
  grade: number;
  chapter: string;
  lessonName: string;
  content: string; // Nội dung câu hỏi
  questionType: QuestionType; // MULTIPLE_CHOICE | TRUE_FALSE | SHORT_ANSWER | ESSAY
  options?: string[]; // Phương án A, B, C, D (cho MULTIPLE_CHOICE)
  statements?: {
    id: string;
    text: string;
    isCorrect: boolean;
  }[]; // Lựa chọn a, b, c, d cho TRUE_FALSE
  correctAnswer: string; // Đáp án đúng
  explanation?: string; // Lời giải / Hướng dẫn chấm
  cognitiveLevel: BankCognitiveLevel; // NHAN_BIET | THONG_HIEU | VAN_DUNG | VAN_DUNG_CAO
  score: number;
  sourceFile: string;
  duplicateWarning?: boolean;
  duplicateOfId?: string;
  questionNumber?: number; // Thứ tự trên đề thi
  subQuestions?: {
    id: string;
    label: string;
    content: string;
    correctAnswer: string;
    score: number;
  }[];
}

export interface BankQuestionFile {
  id: string;
  fileName: string;
  fileSize: number;
  uploadDate: string;
  status: 'PENDING' | 'PROCESSING' | 'PROCESSED' | 'ERROR';
  errorMessage?: string;
  questionCount: number;
  extractedQuestions: BankQuestionItem[];
}

// Thiết lập cấu trúc đề
export interface BankExamStructure {
  title: string;
  subject: string;
  subSubject?: 'all' | 'history' | 'geography';
  grade: number;
  schoolName: string;
  departmentName: string;
  teacherName?: string; // Người ra đề / Giáo viên ra đề
  schoolYear: string;
  semester: string;
  examType: string;
  timeMinutes: number;
  totalScore: number;
  // Tỉ lệ nhận thức: ví dụ 40 - 30 - 30 (%) (3 mức: Nhận biết, Thông hiểu, Vận dụng)
  cognitiveRatios: {
    knowledge: number;
    comprehension: number;
    application: number;
    highApplication?: number;
  };
  // Cấu trúc 4 dạng câu
  parts: {
    multipleChoice: {
      enabled: boolean;
      count: number;
      scorePerQuestion: number;
      totalScore: number;
      distribution: { nb: number; th: number; vd: number; vdc?: number };
    };
    trueFalse: {
      enabled: boolean;
      count: number; // Số câu (mỗi câu 4 ý a,b,c,d)
      scorePerQuestion: number;
      totalScore: number;
      distribution: { nb: number; th: number; vd: number; vdc?: number };
    };
    shortAnswer: {
      enabled: boolean;
      count: number;
      scorePerQuestion: number;
      totalScore: number;
      distribution: { nb: number; th: number; vd: number; vdc?: number };
    };
    essay: {
      enabled: boolean;
      count: number;
      scorePerQuestion: number;
      totalScore: number;
      distribution: { nb: number; th: number; vd: number; vdc?: number };
    };
  };
  shuffleOptions: boolean;
  fixedOptionD: boolean; // "Tất cả phương án trên" luôn ở D
}

// Báo cáo thiếu câu hỏi trong ngân hàng
export interface BankDeficit {
  id: string;
  lessonName: string;
  questionType: QuestionType;
  cognitiveLevel: BankCognitiveLevel;
  requested: number;
  available: number;
  deficit: number;
  suggestion: string;
}

// Tiêu chí kiểm tra tính nhất quán (9 tiêu chí theo yêu cầu)
export interface ConsistencyCriterion {
  id: number;
  code: string;
  title: string;
  description: string;
  status: 'PASS' | 'FAIL' | 'WARNING';
  detail: string;
}

export interface ConsistencyCheckReport {
  overallValid: boolean;
  passCount: number;
  failCount: number;
  warningCount: number;
  criteria: ConsistencyCriterion[];
}

// Ma trận mở rộng cho mô-đun ngân hàng câu hỏi
export interface BankMatrixItem extends MatrixItem {
  stt?: number;
  totalQuestions: number;
  totalScore: number;
  part1: { knowledge: number; comprehension: number; application: number; highApplication: number };
  part2: { knowledge: number; comprehension: number; application: number; highApplication: number };
  part3: { knowledge: number; comprehension: number; application: number; highApplication: number };
  part4: { knowledge: number; comprehension: number; application: number; highApplication: number };
}

// Bản đặc tả mở rộng cho mô-đun ngân hàng câu hỏi
export interface BankSpecificationItem extends SpecificationItem {
  stt?: number;
  notes?: string;
  totalScore?: number;
  cognitiveLevel?: BankCognitiveLevel;
  achievementRequirement?: string;
  part1Count?: number;
  part2Count?: number;
  part3Count?: number;
  part4Count?: number;
}

// Toàn bộ trạng thái module
export interface BankExamModuleState {
  currentStep: 1 | 2 | 3 | 4 | 5;
  appendix1: Appendix1Document | null;
  bankFiles: BankQuestionFile[];
  questionBank: BankQuestionItem[];
  selectedLessons: Appendix1Lesson[];
  structure: BankExamStructure;
  examQuestions: BankQuestionItem[];
  matrix: BankMatrixItem[];
  specification: BankSpecificationItem[];
  deficits: BankDeficit[];
  consistencyReport: ConsistencyCheckReport;
  lastGeneratedAt?: string;
}

// Cấu hình sinh đề hoán vị
export interface BankPermutationConfig {
  versionCount: number; // Số lượng đề hoán vị (ví dụ 2, 4, 6, 8)
  customCodes: string; // Chuỗi mã đề tùy chọn, ví dụ "101, 102, 103, 104"
  shuffleQuestionsWithinParts: boolean; // Đảo thứ tự câu trong cùng phần
  shuffleOptions: boolean; // Đảo thứ tự phương án A, B, C, D
  balance25Percent: boolean; // Cân bằng tỉ lệ 25% đáp án A, B, C, D
  lockOptionDForSpecial: boolean; // Giữ cố định "Tất cả phương án trên" tại D
}

// Thống kê phân bổ đáp án
export interface AnswerDistributionStats {
  A: number;
  B: number;
  C: number;
  D: number;
  total: number;
  pctA: number;
  pctB: number;
  pctC: number;
  pctD: number;
  isBalanced25: boolean;
  balanceNote: string;
}

// Bản ghi đề hoán vị
export interface BankPermutedVersion {
  id: string;
  code: string;
  title: string;
  questions: BankQuestionItem[];
  answerDistribution: AnswerDistributionStats;
  answers: {
    questionNumber: number;
    originalQuestionId: string;
    originalOrder: number;
    answerKey: string;
    questionType: QuestionType;
    score: number;
    explanation?: string;
  }[];
  createdAt: string;
}

// Bảng đối chiếu đáp án liên mã đề
export interface BankCrossVersionRow {
  baseOrder: number;
  baseQuestionId: string;
  baseAnswer: string;
  contentSnippet: string;
  type: QuestionType;
  score: number;
  mappings: Record<string, { order: number; answer: string }>;
}

