/**
 * Types & Data Models for CV 7991/BGDĐT Exam Builder
 */

export type CognitiveLevel = 'NHAN_BIET' | 'THONG_HIEU' | 'VAN_DUNG';

export type QuestionType =
  | 'MULTIPLE_CHOICE'
  | 'TRUE_FALSE'
  | 'SHORT_ANSWER'
  | 'ESSAY';

export type DocumentType = 'PL1' | 'PL3' | 'SGK';

export type DocumentCategory = 'APPENDIX_1' | 'APPENDIX_3' | 'TEXTBOOK';

export type DocumentStatus =
  | 'UNPROCESSED'
  | 'PROCESSING'
  | 'PROCESSED'
  | 'ERROR';

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'NEEDS_EDIT';

export type ProjectStatus =
  | 'DRAFT'
  | 'GENERATING'
  | 'NEEDS_REVIEW'
  | 'VALID'
  | 'EXPORTED';

export interface UploadedDocument {
  id: string;
  name: string;
  size: number;
  type: DocumentType;
  category: DocumentCategory;
  status: DocumentStatus;
  uploadDate: string;
  content?: string;
  contentSnippet?: string;
  fullText?: string;
  errorMessage?: string;
}

export interface LearningOutcomeItem {
  id: string;
  code?: string;
  text: string;
  level: CognitiveLevel;
  selected?: boolean;
}

export interface CognitiveQuestionCount {
  recognition: number;
  comprehension: number;
  application: number;
}

export interface KnowledgeQuestionAllocation {
  multipleChoice: CognitiveQuestionCount;
  trueFalse: CognitiveQuestionCount;
  shortAnswer: CognitiveQuestionCount;
  essay: CognitiveQuestionCount;
}

export interface KnowledgeItem {
  id: string;
  topic: string;
  lesson: string;
  knowledgeUnit: string;
  periods?: number | null;
  time?: string | null;
  equipment?: string | null;
  location?: string | null;
  learningOutcomes: LearningOutcomeItem[];
  selected: boolean;
  questionAllocation?: KnowledgeQuestionAllocation;
  sourceFile?: string;
  page?: number | null;
  evidence?: string;
  chunkId?: string;
  sourceStatus?: 'FOUND' | 'NOT_FOUND' | 'SOURCE_NOT_FOUND';
  locked?: boolean;
  isCustomEdited?: boolean;
}

export interface ExamConfig {
  governingBody?: string; // Tên cơ quan chủ quản (VD: PHÒNG GIÁO DỤC VÀ ĐÀO TẠO QUẬN...)
  schoolName: string;
  departmentName: string;
  teacherName: string;
  schoolYear: string;
  examType: 'Giữa kỳ I' | 'Cuối kỳ I' | 'Giữa kỳ II' | 'Cuối kỳ II';
  grade: 'Lớp 6' | 'Lớp 7' | 'Lớp 8' | 'Lớp 9';
  subject: string;
  durationMinutes: number;
  schoolLogo?: string; // Base64 optional image
  showTeacherNameOnExam?: boolean; // Mặc định false
}

export interface LevelConfig {
  questions: number;
  prompts: number;
  score: number;
}

export interface ExamStructure {
  maxScore?: number; // Thang điểm tối đa tùy chọn (mặc định 10.0)
  isCustom?: boolean; // Đánh dấu cấu trúc ma trận tùy chọn (cấu trúc riêng)
  customName?: string; // Tên cấu trúc riêng
  partEnabled?: {
    multipleChoice: boolean;
    trueFalse: boolean;
    shortAnswer: boolean;
    essay: boolean;
  };
  unitScores?: {
    multipleChoice: number;
    trueFalse: number;
    shortAnswer: number;
    essay: number;
  };
  targetCognitiveRatio?: {
    recognition: number;
    comprehension: number;
    application: number;
  };
  hasNoShortAnswer?: boolean; // Theo CV 7991: Môn học không có câu hỏi trả lời ngắn -> dồn sang Đúng/Sai
  savedShortAnswerConfig?: {
    questions: number;
    prompts: number;
    score: number;
    recognition: LevelConfig;
    comprehension: LevelConfig;
    application: LevelConfig;
  };
  multipleChoice: {
    questions: number;
    prompts: number;
    score: number;
    recognition: LevelConfig;
    comprehension: LevelConfig;
    application: LevelConfig;
  };
  trueFalse: {
    questions: number;
    prompts: number; // số lệnh hỏi / ý (thường 4 ý/câu)
    score: number;
    recognition: LevelConfig;
    comprehension: LevelConfig;
    application: LevelConfig;
  };
  shortAnswer: {
    questions: number;
    prompts: number;
    score: number;
    recognition: LevelConfig;
    comprehension: LevelConfig;
    application: LevelConfig;
  };
  essay: {
    questions: number;
    prompts: number;
    score: number;
    recognition: LevelConfig;
    comprehension: LevelConfig;
    application: LevelConfig;
  };
  summary: {
    totalQuestions: number;
    totalPrompts: number;
    totalScore: number;
    recognitionScore: number;
    recognitionPercent: number;
    comprehensionScore: number;
    comprehensionPercent: number;
    applicationScore: number;
    applicationPercent: number;
  };
}

export interface CustomStructureTemplate {
  id: string;
  name: string;
  createdAt: string;
  structure: ExamStructure;
}

export interface MatrixItem {
  id: string;
  topic: string;
  knowledgeUnit: string;
  multipleChoice: {
    recognition: number;
    comprehension: number;
    application: number;
  };
  trueFalse: {
    recognition: number;
    comprehension: number;
    application: number;
  };
  shortAnswer: {
    recognition: number;
    comprehension: number;
    application: number;
  };
  essay: {
    recognition: number;
    comprehension: number;
    application: number;
  };
  score: number;
  percentage: number;
}

export interface SpecificationItem {
  id: string;
  topic: string;
  knowledgeUnit: string;
  knowledgeReferenceId?: string;
  learningOutcomes: string[];
  learningOutcomeIds?: string[];
  recognitionDescription: string[];
  comprehensionDescription: string[];
  applicationDescription: string[];
  questionDistribution: {
    multipleChoice: {
      recognition: number;
      comprehension: number;
      application: number;
    };
    trueFalse: {
      recognition: number;
      comprehension: number;
      application: number;
    };
    shortAnswer: {
      recognition: number;
      comprehension: number;
      application: number;
    };
    essay: {
      recognition: number;
      comprehension: number;
      application: number;
    };
  };
  isCustomEdited?: boolean;
}

export interface StatementItem {
  id: string;
  label: string; // 'a', 'b', 'c', 'd'
  text: string;
  correct: boolean;
}

export interface TextbookEvidence {
  fileName: string;
  page?: number | null;
  excerpt?: string;
  chunkId?: string;
  bookTitle?: string;
}

export interface ScoringRubricItem {
  step: string;
  content: string;
  score: number;
}

export interface Question {
  id: string;
  order: number;
  topic: string;
  knowledgeUnit: string;
  learningOutcome: string;
  level: CognitiveLevel;
  type: QuestionType;
  content: string;
  options?: string[]; // Cho Multiple Choice (A, B, C, D)
  statements?: StatementItem[]; // Cho Đúng/Sai
  correctAnswer: string;
  expectedAnswer?: string;
  explanation: string;
  score: number;
  scoringGuide?: ScoringRubricItem[];
  textbookEvidence: TextbookEvidence;
  matrixReferenceId?: string;
  specificationReferenceId?: string;
  knowledgeReferenceId?: string;
  locked?: boolean;
  reviewRequired?: boolean;
  reviewStatus?: ReviewStatus; // 'PENDING' | 'APPROVED' | 'NEEDS_EDIT'
  groupId?: string; // Dùng chung ngữ liệu/hình ảnh/tình huống
  keepTogether?: boolean; // Đi cùng nhóm khi đảo
  shuffleLocked?: boolean; // Không đảo vị trí câu
  optionsShuffleLocked?: boolean; // Không đảo thứ tự các phương án A,B,C,D
}

export interface AnswerItem {
  questionId: string;
  order: number;
  type: QuestionType;
  score: number;
  level: CognitiveLevel;
  answerKey: string;
  explanation: string;
  rubric?: ScoringRubricItem[];
}

export interface ValidationErrorItem {
  code: string;
  message: string;
  target?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationErrorItem[];
  warnings: ValidationErrorItem[];
  checkedItems: {
    totalScoreValid: boolean;
    percentageValid: boolean;
    matrixValid: boolean;
    specMatchesMatrix: boolean;
    questionCountsMatch: boolean;
    knowledgeScopeValid: boolean;
    sourcesValid: boolean;
    answersComplete: boolean;
    noDuplicateQuestions: boolean;
  };
}

export interface ShuffleConfig {
  shuffleMultipleChoiceQuestions: boolean;
  shuffleOptions: boolean;
  shuffleTrueFalseQuestions: boolean;
  shuffleShortAnswerQuestions: boolean;
  shuffleEssayQuestions: boolean; // Mặc định false
  preserveGroups: boolean; // Mặc định true
  respectLocks: boolean; // Mặc định true
}

export interface VersionOption {
  label: string; // 'A', 'B', 'C', 'D'
  text: string;
  originalIndex: number;
}

export interface VersionStatement {
  id: string;
  label: string; // 'a', 'b', 'c', 'd'
  text: string;
  correct: boolean;
}

export interface VersionQuestion {
  originalQuestionId: string;
  versionOrder: number;
  originalOrder: number;
  content: string;
  type: QuestionType;
  level: CognitiveLevel;
  topic: string;
  knowledgeUnit: string;
  learningOutcome: string;
  score: number;
  options?: VersionOption[];
  statements?: VersionStatement[];
  correctAnswer: string;
  expectedAnswer?: string;
  explanation: string;
  scoringGuide?: ScoringRubricItem[];
  textbookEvidence?: TextbookEvidence;
  groupId?: string;
  keepTogether?: boolean;
  shuffleLocked?: boolean;
}

export interface VersionAnswer {
  originalQuestionId: string;
  versionQuestionNumber: number;
  answer: string | string[];
  score: number;
  type: QuestionType;
  level: CognitiveLevel;
  explanation?: string;
  rubric?: ScoringRubricItem[];
}

export interface ExamVersion {
  id: string;
  code: string; // '101', '102', '103', '104'
  baseExamId: string;
  questions: VersionQuestion[];
  answerKey: VersionAnswer[];
  createdAt: string;
}

export interface QuestionBankItem {
  id: string;
  subject: string;
  grade: string;
  topic: string;
  knowledgeUnit: string;
  learningOutcome: string;
  type: QuestionType;
  level: CognitiveLevel;
  content: string;
  options?: string[];
  statements?: StatementItem[];
  answer: string;
  score: number;
  scoringGuide?: ScoringRubricItem[];
  textbookEvidence: TextbookEvidence;
  sourceProjectId?: string;
  createdAt: string;
  updatedAt: string;
  usageCount: number;
  favorite: boolean;
  locked?: boolean;
}

export interface ProjectState {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  status: ProjectStatus;
  currentStep: number;
  examConfig: ExamConfig;
  examStructure: ExamStructure;
  documents: UploadedDocument[];
  extractedKnowledge: KnowledgeItem[];
  matrix: MatrixItem[];
  specification: SpecificationItem[];
  questions: Question[];
  answers: AnswerItem[];
  examVersions?: ExamVersion[];
  validation: ValidationResult;
  lastUpdated?: string;
  needsRegeneration?: boolean;
}

export interface ProjectBackup {
  schemaVersion: string; // "1.0"
  exportedAt: string;
  project: ProjectState;
}

export interface DocumentChunk {
  chunkId: string;
  fileName: string;
  category: DocumentCategory;
  page?: number | null;
  text: string;
}
