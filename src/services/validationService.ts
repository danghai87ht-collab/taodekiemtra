import {
  ProjectState,
  ValidationResult,
  ExamStructure,
  MatrixItem,
  SpecificationItem,
  Question,
  AnswerItem,
} from '../types/exam';
import {
  validateWholeExam,
  validateExamStructure,
  validateMatrix,
  validateSpecification,
  validateQuestions,
  validateAnswerKey,
} from '../validators/examValidator';

export const validationService = {
  validateProject: (project: ProjectState): ValidationResult => {
    return validateWholeExam(project);
  },
  validateStructure: (structure: ExamStructure) => {
    return validateExamStructure(structure);
  },
  validateMatrixData: (matrix: MatrixItem[], structure: ExamStructure) => {
    return validateMatrix(matrix, structure);
  },
  validateSpecData: (specification: SpecificationItem[], matrix: MatrixItem[]) => {
    return validateSpecification(specification, matrix);
  },
  validateQuestionsData: (
    questions: Question[],
    matrix: MatrixItem[],
    spec: SpecificationItem[],
    structure: ExamStructure,
    selectedKnowledgeUnits?: string[]
  ) => {
    return validateQuestions(questions, matrix, spec, structure, selectedKnowledgeUnits);
  },
  validateAnswersData: (answers: AnswerItem[], questions: Question[]) => {
    return validateAnswerKey(answers, questions);
  },
};

export {
  validateWholeExam,
  validateExamStructure,
  validateMatrix,
  validateSpecification,
  validateQuestions,
  validateAnswerKey,
};
