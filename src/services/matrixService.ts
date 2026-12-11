import { ExamConfig, ExamStructure, KnowledgeItem, MatrixItem } from '../types/exam';
import { generateMatrixApi } from './geminiService';
import { validateMatrix } from '../validators/examValidator';

export async function createMatrix(
  examConfig: ExamConfig,
  examStructure: ExamStructure,
  selectedKnowledge: KnowledgeItem[]
): Promise<{ matrix: MatrixItem[]; valid: boolean; errors: string[] }> {
  const res = await generateMatrixApi(examConfig, examStructure, selectedKnowledge);
  const matrix = res.matrix || [];
  const val = validateMatrix(matrix, examStructure);
  return {
    matrix,
    valid: val.valid,
    errors: val.errors.map((e) => e.message),
  };
}

export function calculateMatrixTotals(matrix: MatrixItem[]) {
  let totalScore = 0;
  let totalPercentage = 0;
  let totalQuestions = 0;

  for (const item of matrix) {
    totalScore += Number(item.score) || 0;
    totalPercentage += Number(item.percentage) || 0;

    const mcCount =
      (item.multipleChoice?.recognition || 0) +
      (item.multipleChoice?.comprehension || 0) +
      (item.multipleChoice?.application || 0);
    const tfCount =
      (item.trueFalse?.recognition || 0) +
      (item.trueFalse?.comprehension || 0) +
      (item.trueFalse?.application || 0);
    const saCount =
      (item.shortAnswer?.recognition || 0) +
      (item.shortAnswer?.comprehension || 0) +
      (item.shortAnswer?.application || 0);
    const essayCount =
      (item.essay?.recognition || 0) +
      (item.essay?.comprehension || 0) +
      (item.essay?.application || 0);

    totalQuestions += mcCount + tfCount + saCount + essayCount;
  }

  return {
    totalScore: Number(totalScore.toFixed(2)),
    totalPercentage: Math.round(totalPercentage),
    totalQuestions,
  };
}
