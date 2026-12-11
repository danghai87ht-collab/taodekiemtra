import {
  ExamConfig,
  MatrixItem,
  SpecificationItem,
  Question,
  AnswerItem,
  DocumentChunk,
  ExamStructure,
  ValidationErrorItem,
} from '../types/exam';
import {
  generateQuestionsApi,
  regenerateQuestionApi,
  generateAnswersApi,
} from './geminiService';
import { validateQuestions, validateAnswerKey } from '../validators/examValidator';
import { balanceMultipleChoiceQuestions } from '../utils/questionBalancer';

export async function createQuestions(
  examConfig: ExamConfig,
  matrix: MatrixItem[],
  specification: SpecificationItem[],
  structure: ExamStructure,
  existingQuestions?: Question[],
  textbookChunks?: DocumentChunk[]
): Promise<{ questions: Question[]; valid: boolean; errors: string[] }> {
  const res = await generateQuestionsApi(
    examConfig,
    matrix,
    specification,
    existingQuestions,
    textbookChunks,
    structure
  );
  const rawQuestions = res.questions || [];
  const questions = balanceMultipleChoiceQuestions(rawQuestions);
  const val = validateQuestions(questions, matrix, specification, structure);
  return {
    questions,
    valid: val.valid,
    errors: val.errors.map((e: ValidationErrorItem) => e.message),
  };
}

export async function regenerateSingleQuestion(
  question: Question,
  matrixItem: MatrixItem | undefined,
  specItem: SpecificationItem | undefined,
  examConfig: ExamConfig,
  textbookChunks?: DocumentChunk[]
): Promise<Question> {
  const res = await regenerateQuestionApi(
    question,
    matrixItem,
    specItem,
    examConfig,
    textbookChunks
  );
  return res.question;
}

export async function createAnswers(
  questions: Question[],
  examConfig: ExamConfig,
  structure?: ExamStructure
): Promise<{ answers: AnswerItem[]; valid: boolean; errors: string[] }> {
  const res = await generateAnswersApi(questions, examConfig);
  const answers = res.answers || [];
  const val = validateAnswerKey(answers, questions, structure);
  return {
    answers,
    valid: val.valid,
    errors: val.errors.map((e: ValidationErrorItem) => e.message),
  };
}
