import {
  ExamConfig,
  ExamStructure,
  KnowledgeItem,
  MatrixItem,
  SpecificationItem,
  Question,
  AnswerItem,
  DocumentChunk,
} from '../types/exam';

export async function extractCurriculumApi(
  examConfig: ExamConfig,
  documentContent: string
): Promise<{ topics: KnowledgeItem[] }> {
  const res = await fetch('/api/gemini/extract-curriculum', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ examConfig, documentContent }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi trích xuất phạm vi kiến thức từ tài liệu');
  }
  return res.json();
}

export async function analyzeAppendix1Api(
  examConfig: ExamConfig,
  documentContent: string,
  fileName: string
): Promise<{ topics: KnowledgeItem[] }> {
  const res = await fetch('/api/gemini/analyze-appendix-1', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ examConfig, documentContent, fileName }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi phân tích Phụ lục 1 với Gemini');
  }
  return res.json();
}

export async function analyzeAppendix3Api(
  examConfig: ExamConfig,
  appendix1Topics: KnowledgeItem[],
  appendix3Content: string,
  fileName: string
): Promise<{ implementedLessons: { lesson: string; status: string; evidence: string }[] }> {
  const res = await fetch('/api/gemini/analyze-appendix-3', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ examConfig, appendix1Topics, appendix3Content, fileName }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi đối chiếu Phụ lục 3 với Gemini');
  }
  return res.json();
}

export async function matchTextbookEvidenceApi(
  knowledgeItems: KnowledgeItem[],
  textbookChunks: DocumentChunk[]
): Promise<{
  matchedEvidence: {
    knowledgeId: string;
    sourceFile: string;
    page: number | null;
    excerpt: string;
    chunkId: string;
    sourceStatus: 'FOUND' | 'NOT_FOUND';
    reviewRequired: boolean;
  }[];
}> {
  const res = await fetch('/api/gemini/match-textbook-evidence', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ knowledgeItems, textbookChunks }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi đối chiếu Sách giáo khoa');
  }
  return res.json();
}

export async function generateMatrixApi(
  examConfig: ExamConfig,
  examStructure: ExamStructure,
  selectedKnowledge: KnowledgeItem[]
): Promise<{ matrix: MatrixItem[] }> {
  const res = await fetch('/api/gemini/generate-matrix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ examConfig, examStructure, selectedKnowledge }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi tạo Ma trận');
  }
  return res.json();
}

export async function generateSpecificationApi(
  examConfig: ExamConfig,
  matrix: MatrixItem[],
  selectedKnowledge: KnowledgeItem[]
): Promise<{ specification: SpecificationItem[] }> {
  const res = await fetch('/api/gemini/generate-specification', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ examConfig, matrix, selectedKnowledge }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi tạo Bản đặc tả');
  }
  return res.json();
}

export async function generateQuestionsApi(
  examConfig: ExamConfig,
  matrix: MatrixItem[],
  specification: SpecificationItem[],
  existingQuestions?: Question[],
  textbookChunks?: DocumentChunk[],
  examStructure?: ExamStructure
): Promise<{ questions: Question[] }> {
  const res = await fetch('/api/gemini/generate-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      examConfig,
      matrix,
      specification,
      existingQuestions,
      textbookChunks,
      examStructure,
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi sinh câu hỏi');
  }
  return res.json();
}

export async function regenerateQuestionApi(
  question: Question,
  matrixItem: MatrixItem | undefined,
  specItem: SpecificationItem | undefined,
  examConfig: ExamConfig,
  textbookChunks?: DocumentChunk[]
): Promise<{ question: Question }> {
  const res = await fetch('/api/gemini/regenerate-question', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, matrixItem, specItem, examConfig, textbookChunks }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi tạo lại câu hỏi này');
  }
  return res.json();
}

export async function generateAnswersApi(
  questions: Question[],
  examConfig: ExamConfig
): Promise<{ answers: AnswerItem[] }> {
  const res = await fetch('/api/gemini/generate-answers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questions, examConfig }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Lỗi khi lập đáp án và hướng dẫn chấm');
  }
  return res.json();
}
