import { ExamConfig, MatrixItem, KnowledgeItem, SpecificationItem } from '../types/exam';
import { generateSpecificationApi } from './geminiService';
import { validateSpecification } from '../validators/examValidator';

export async function createSpecification(
  examConfig: ExamConfig,
  matrix: MatrixItem[],
  selectedKnowledge: KnowledgeItem[]
): Promise<{ specification: SpecificationItem[]; valid: boolean; errors: string[] }> {
  const res = await generateSpecificationApi(examConfig, matrix, selectedKnowledge);
  const specification = res.specification || [];
  const val = validateSpecification(specification, matrix);
  return {
    specification,
    valid: val.valid,
    errors: val.errors.map((e) => e.message),
  };
}

export function syncSpecificationWithMatrix(
  specification: SpecificationItem[],
  matrix: MatrixItem[]
): SpecificationItem[] {
  return matrix.map((mItem) => {
    const existing = specification.find((s) => s.id === mItem.id || (s.topic === mItem.topic && s.knowledgeUnit === mItem.knowledgeUnit));
    if (existing) {
      return {
        ...existing,
        id: mItem.id,
        topic: mItem.topic,
        knowledgeUnit: mItem.knowledgeUnit,
        questionDistribution: {
          multipleChoice: { ...mItem.multipleChoice },
          trueFalse: { ...mItem.trueFalse },
          shortAnswer: { ...mItem.shortAnswer },
          essay: { ...mItem.essay },
        },
      };
    }
    return {
      id: mItem.id,
      topic: mItem.topic,
      knowledgeUnit: mItem.knowledgeUnit,
      learningOutcomes: [],
      recognitionDescription: [],
      comprehensionDescription: [],
      applicationDescription: [],
      questionDistribution: {
        multipleChoice: { ...mItem.multipleChoice },
        trueFalse: { ...mItem.trueFalse },
        shortAnswer: { ...mItem.shortAnswer },
        essay: { ...mItem.essay },
      },
    };
  });
}
