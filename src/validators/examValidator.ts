import {
  ProjectState,
  ValidationResult,
  ValidationErrorItem,
  MatrixItem,
  SpecificationItem,
  Question,
  AnswerItem,
  ExamStructure,
} from '../types/exam';
import { normalizeQuestionText } from '../utils/chunking';
import { calculateMCAnswerStats } from '../utils/questionBalancer';
import { getStructureMaxScore } from '../utils/examStructureUtils';
import { compareAllocationWithStructure } from '../utils/knowledgeAllocationUtils';

/**
 * Validates Exam Structure according to CV 7991 or custom scale:
 * Total score must equal getStructureMaxScore(structure) (tolerance 0.001).
 */
export function validateExamStructure(structure: ExamStructure): {
  valid: boolean;
  errors: ValidationErrorItem[];
  warnings: ValidationErrorItem[];
} {
  const errors: ValidationErrorItem[] = [];
  const warnings: ValidationErrorItem[] = [];

  const summary = structure.summary;
  const totalScore = summary.totalScore;
  const targetMaxScore = getStructureMaxScore(structure);

  if (Math.abs(totalScore - targetMaxScore) >= 0.001) {
    errors.push({
      code: 'ERR_TOTAL_SCORE',
      message: `Tổng điểm hiện tại là ${totalScore} điểm. Tổng điểm của đề kiểm tra phải bằng ${targetMaxScore} điểm.`,
      target: 'Cấu trúc đề',
    });
  }

  const sumPercent = summary.recognitionPercent + summary.comprehensionPercent + summary.applicationPercent;
  if (Math.abs(sumPercent - 100) > 1) {
    warnings.push({
      code: 'WARN_PERCENTAGE_SUM',
      message: `Tổng tỉ lệ phần trăm 3 mức độ là ${sumPercent}%, chuẩn khuyến nghị là 100%.`,
      target: 'Cấu trúc đề',
    });
  }

  // Check sub-scores match summary
  const calculatedTotal =
    structure.multipleChoice.score +
    structure.trueFalse.score +
    structure.shortAnswer.score +
    structure.essay.score;

  if (Math.abs(calculatedTotal - totalScore) > 0.01) {
    errors.push({
      code: 'ERR_TYPE_SCORE_MISMATCH',
      message: `Tổng điểm các dạng câu hỏi (${calculatedTotal.toFixed(2)}đ) không khớp tổng điểm khai báo (${totalScore}đ).`,
      target: 'Cấu trúc đề',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validates Matrix according to CV 7991 table rules.
 */
export function validateMatrix(
  matrix: MatrixItem[],
  structure: ExamStructure
): { valid: boolean; errors: ValidationErrorItem[]; warnings: ValidationErrorItem[] } {
  const errors: ValidationErrorItem[] = [];
  const warnings: ValidationErrorItem[] = [];

  if (!matrix || matrix.length === 0) {
    errors.push({
      code: 'ERR_MATRIX_EMPTY',
      message: 'Ma trận chưa có dữ liệu hoặc chưa được tạo.',
      target: 'Ma trận đề',
    });
    return { valid: false, errors, warnings };
  }

  // Code calculates exact totals (never blindly trusts AI returned sums)
  let totalScore = 0;
  let totalPercent = 0;
  let totalMCRecognition = 0;
  let totalMCComprehension = 0;
  let totalMCApplication = 0;

  let totalTFRecognition = 0;
  let totalTFComprehension = 0;
  let totalTFApplication = 0;

  let totalSARecognition = 0;
  let totalSAComprehension = 0;
  let totalSAApplication = 0;

  let totalEssayRecognition = 0;
  let totalEssayComprehension = 0;
  let totalEssayApplication = 0;

  for (const item of matrix) {
    totalScore += Number(item.score) || 0;
    totalPercent += Number(item.percentage) || 0;

    totalMCRecognition += item.multipleChoice?.recognition || 0;
    totalMCComprehension += item.multipleChoice?.comprehension || 0;
    totalMCApplication += item.multipleChoice?.application || 0;

    totalTFRecognition += item.trueFalse?.recognition || 0;
    totalTFComprehension += item.trueFalse?.comprehension || 0;
    totalTFApplication += item.trueFalse?.application || 0;

    totalSARecognition += item.shortAnswer?.recognition || 0;
    totalSAComprehension += item.shortAnswer?.comprehension || 0;
    totalSAApplication += item.shortAnswer?.application || 0;

    totalEssayRecognition += item.essay?.recognition || 0;
    totalEssayComprehension += item.essay?.comprehension || 0;
    totalEssayApplication += item.essay?.application || 0;
  }

  const targetMaxScore = getStructureMaxScore(structure);

  // 1. Total score must equal targetMaxScore
  if (Math.abs(totalScore - targetMaxScore) >= 0.05) {
    errors.push({
      code: 'ERR_MATRIX_SCORE_SUM',
      message: `Tổng điểm hiện tại trong Ma trận là ${totalScore.toFixed(2)} điểm. Tổng điểm bắt buộc phải bằng ${targetMaxScore.toFixed(1)} điểm.`,
      target: 'Ma trận đề',
    });
  }

  // 2. Total percentage must equal 100%
  if (Math.abs(totalPercent - 100) > 1.5) {
    warnings.push({
      code: 'WARN_MATRIX_PERCENT_SUM',
      message: `Tổng tỉ lệ phần trăm trong ma trận là ${totalPercent.toFixed(1)}%, khuyến nghị chuẩn là 100%.`,
      target: 'Ma trận đề',
    });
  }

  // 3. Question counts by question types
  const totalMC = totalMCRecognition + totalMCComprehension + totalMCApplication;
  if (totalMC !== structure.multipleChoice.questions) {
    errors.push({
      code: 'ERR_MATRIX_MC_COUNT',
      message: `Số câu Trắc nghiệm Nhiều lựa chọn trong ma trận (${totalMC}) không khớp với cấu hình (${structure.multipleChoice.questions}).`,
      target: 'Ma trận đề (TNKQ)',
    });
  }

  const totalTF = totalTFRecognition + totalTFComprehension + totalTFApplication;
  if (totalTF !== structure.trueFalse.questions) {
    errors.push({
      code: 'ERR_MATRIX_TF_COUNT',
      message: `Số câu Trắc nghiệm Đúng/Sai trong ma trận (${totalTF}) không khớp với cấu hình (${structure.trueFalse.questions}).`,
      target: 'Ma trận đề (Đúng/Sai)',
    });
  }

  const totalSA = totalSARecognition + totalSAComprehension + totalSAApplication;
  if (totalSA !== structure.shortAnswer.questions) {
    errors.push({
      code: 'ERR_MATRIX_SA_COUNT',
      message: `Số câu Trả lời ngắn trong ma trận (${totalSA}) không khớp với cấu hình (${structure.shortAnswer.questions}).`,
      target: 'Ma trận đề (Trả lời ngắn)',
    });
  }

  const totalEssay = totalEssayRecognition + totalEssayComprehension + totalEssayApplication;
  if (totalEssay !== structure.essay.questions) {
    errors.push({
      code: 'ERR_MATRIX_ESSAY_COUNT',
      message: `Số câu Tự luận trong ma trận (${totalEssay}) không khớp với cấu hình (${structure.essay.questions}).`,
      target: 'Ma trận đề (Tự luận)',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validates Specification against Matrix.
 */
export function validateSpecification(
  spec: SpecificationItem[],
  matrix: MatrixItem[]
): { valid: boolean; errors: ValidationErrorItem[]; warnings: ValidationErrorItem[] } {
  const errors: ValidationErrorItem[] = [];
  const warnings: ValidationErrorItem[] = [];

  if (!spec || spec.length === 0) {
    errors.push({
      code: 'ERR_SPEC_EMPTY',
      message: 'Bản đặc tả chưa có dữ liệu.',
      target: 'Bản đặc tả',
    });
    return { valid: false, errors, warnings };
  }

  for (const mItem of matrix) {
    const sItem = spec.find((s) => s.id === mItem.id || s.knowledgeUnit === mItem.knowledgeUnit);

    if (!sItem) {
      errors.push({
        code: 'ERR_SPEC_ROW_MISSING',
        message: `Bản đặc tả thiếu đơn vị kiến thức "${mItem.knowledgeUnit}" so với Ma trận.`,
        target: 'Bản đặc tả',
      });
      continue;
    }

    if (!sItem.learningOutcomes || sItem.learningOutcomes.length === 0) {
      warnings.push({
        code: 'WARN_SPEC_NO_YCCD',
        message: `Đơn vị kiến thức "${sItem.knowledgeUnit}" chưa có mô tả Yêu cầu cần đạt.`,
        target: `Bản đặc tả: ${sItem.knowledgeUnit}`,
      });
    }

    // Check count matching between matrix and specification
    const mDist = mItem.multipleChoice;
    const sDist = sItem.questionDistribution?.multipleChoice || { recognition: 0, comprehension: 0, application: 0 };
    if (
      mDist.recognition !== sDist.recognition ||
      mDist.comprehension !== sDist.comprehension ||
      mDist.application !== sDist.application
    ) {
      errors.push({
        code: 'ERR_SPEC_MC_MISMATCH',
        message: `Số câu Trắc nghiệm của "${mItem.knowledgeUnit}" trong Bản đặc tả không khớp với Ma trận.`,
        target: `Bản đặc tả: ${sItem.knowledgeUnit}`,
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Detects duplicate or near-duplicate questions.
 */
export function detectDuplicateQuestions(questions: Question[]): {
  duplicates: { q1: number; q2: number; content: string }[];
} {
  const duplicates: { q1: number; q2: number; content: string }[] = [];
  const seen: { order: number; text: string }[] = [];

  for (const q of questions) {
    const norm = normalizeQuestionText(q.content);
    if (!norm) continue;

    const matched = seen.find((s) => s.text === norm);
    if (matched) {
      duplicates.push({ q1: matched.order, q2: q.order, content: q.content });
    } else {
      seen.push({ order: q.order, text: norm });
    }
  }

  return { duplicates };
}

/**
 * Validates Questions against Matrix, Specification and Structure.
 */
export function validateQuestions(
  questions: Question[],
  matrix: MatrixItem[],
  spec: SpecificationItem[],
  structure: ExamStructure,
  selectedKnowledgeUnits?: string[]
): { valid: boolean; errors: ValidationErrorItem[]; warnings: ValidationErrorItem[] } {
  const errors: ValidationErrorItem[] = [];
  const warnings: ValidationErrorItem[] = [];

  if (!questions || questions.length === 0) {
    errors.push({
      code: 'ERR_QUESTIONS_EMPTY',
      message: 'Đề kiểm tra chưa có câu hỏi nào.',
      target: 'Đề kiểm tra',
    });
    return { valid: false, errors, warnings };
  }

  // 1. Total questions count
  const expectedTotal =
    structure.multipleChoice.questions +
    structure.trueFalse.questions +
    structure.shortAnswer.questions +
    structure.essay.questions;

  if (questions.length !== expectedTotal) {
    errors.push({
      code: 'ERR_QUESTIONS_TOTAL_COUNT',
      message: `Tổng số câu trong đề (${questions.length}) không khớp với cấu hình yêu cầu (${expectedTotal}).`,
      target: 'Đề kiểm tra',
    });
  }

  const targetMaxScore = getStructureMaxScore(structure);

  // 2. Total points calculation
  const totalScore = questions.reduce((sum, q) => sum + (Number(q.score) || 0), 0);
  if (Math.abs(totalScore - targetMaxScore) >= 0.05) {
    errors.push({
      code: 'ERR_QUESTIONS_SCORE_SUM',
      message: `Tổng điểm của các câu hỏi (${totalScore.toFixed(2)}đ) chưa bằng ${targetMaxScore.toFixed(1)} điểm.`,
      target: 'Đề kiểm tra',
    });
  }

  // 3. Inspect individual questions
  questions.forEach((q, index) => {
    const orderNum = q.order || index + 1;

    // Check empty content
    if (!q.content || q.content.trim().length < 5) {
      errors.push({
        code: 'ERR_QUESTION_EMPTY_CONTENT',
        message: `Câu số ${orderNum} có nội dung quá ngắn hoặc rỗng.`,
        target: `Câu ${orderNum}`,
      });
    }

    // Check scope
    if (
      selectedKnowledgeUnits &&
      selectedKnowledgeUnits.length > 0 &&
      !selectedKnowledgeUnits.includes(q.knowledgeUnit)
    ) {
      warnings.push({
        code: 'WARN_QUESTION_OUT_OF_SCOPE',
        message: `Câu số ${orderNum} ("${q.knowledgeUnit}") có thể nằm ngoài danh sách bài học đã chọn.`,
        target: `Câu ${orderNum}`,
      });
    }

    // Check learning outcome reference
    if (!q.learningOutcome || q.learningOutcome.trim().length === 0) {
      warnings.push({
        code: 'WARN_QUESTION_NO_YCCD',
        message: `Câu số ${orderNum} chưa gán Yêu cầu cần đạt.`,
        target: `Câu ${orderNum}`,
      });
    }

    // Check textbook evidence
    if (
      !q.textbookEvidence ||
      !q.textbookEvidence.fileName ||
      q.textbookEvidence.fileName.includes('CHUA_XAC_DINH') ||
      !q.textbookEvidence.excerpt
    ) {
      warnings.push({
        code: 'WARN_QUESTION_NO_SOURCE',
        message: `Câu số ${orderNum} chưa có trích dẫn cụ thể từ Sách giáo khoa.`,
        target: `Câu ${orderNum}`,
      });
    }

    // Check type-specific requirements
    if (q.type === 'MULTIPLE_CHOICE') {
      if (!q.options || q.options.length < 4) {
        errors.push({
          code: 'ERR_MC_OPTIONS_INCOMPLETE',
          message: `Câu số ${orderNum} (Trắc nghiệm) phải có đủ 4 phương án A, B, C, D.`,
          target: `Câu ${orderNum}`,
        });
      }
      if (!q.correctAnswer) {
        errors.push({
          code: 'ERR_MC_NO_ANSWER',
          message: `Câu số ${orderNum} chưa có đáp án đúng.`,
          target: `Câu ${orderNum}`,
        });
      }
    } else if (q.type === 'TRUE_FALSE') {
      if (!q.statements || q.statements.length !== 4) {
        errors.push({
          code: 'ERR_TF_STATEMENTS_INVALID',
          message: `Câu số ${orderNum} (Đúng/Sai) phải có đủ 4 lệnh hỏi con a, b, c, d.`,
          target: `Câu ${orderNum}`,
        });
      }
    } else if (q.type === 'ESSAY') {
      if (!q.score || q.score <= 0) {
        errors.push({
          code: 'ERR_ESSAY_NO_SCORE',
          message: `Câu số ${orderNum} (Tự luận) chưa được gán điểm số hợp lệ.`,
          target: `Câu ${orderNum}`,
        });
      }

      // Check scoringGuide sum equals question score
      if (q.scoringGuide && q.scoringGuide.length > 0) {
        const rubricSum = q.scoringGuide.reduce((s, r) => s + (Number(r.score) || 0), 0);
        if (Math.abs(rubricSum - q.score) > 0.05) {
          errors.push({
            code: 'ERR_ESSAY_RUBRIC_MISMATCH',
            message: `Câu tự luận số ${orderNum} có điểm câu là ${q.score}đ nhưng tổng biểu điểm các ý là ${rubricSum.toFixed(2)}đ.`,
            target: `Câu ${orderNum}`,
          });
        }
      }
    }

    // Check Reference IDs
    if (!q.matrixReferenceId || !q.specificationReferenceId) {
      warnings.push({
        code: 'WARN_QUESTION_MISSING_REF_ID',
        message: `Câu số ${orderNum} thiếu mã truy vết Ma trận hoặc Bản đặc tả.`,
        target: `Câu ${orderNum}`,
      });
    }
  });

  // Check duplicate questions
  const { duplicates } = detectDuplicateQuestions(questions);
  for (const dup of duplicates) {
    warnings.push({
      code: 'WARN_QUESTION_DUPLICATE',
      message: `Câu ${dup.q1} và Câu ${dup.q2} có nội dung tương đồng cao, có nguy cơ trùng lặp.`,
      target: `Câu ${dup.q2}`,
    });
  }

  // Check multiple-choice answer key distribution (25% A, 25% B, 25% C, 25% D)
  const mcStats = calculateMCAnswerStats(questions);
  if (mcStats.total >= 4 && !mcStats.isBalanced) {
    warnings.push({
      code: 'WARN_MC_ANSWER_DISTRIBUTION',
      message: `Tỉ lệ đáp án phần trắc nghiệm đang là: A: ${mcStats.percentages.A}%, B: ${mcStats.percentages.B}%, C: ${mcStats.percentages.C}%, D: ${mcStats.percentages.D}%. Chuẩn yêu cầu là 25% cho mỗi đáp án A, B, C, D (Đ).`,
      target: 'Phần I. Trắc nghiệm',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validates Answer Key against Questions.
 */
export function validateAnswerKey(
  answers: AnswerItem[],
  questions: Question[],
  structure?: ExamStructure
): { valid: boolean; errors: ValidationErrorItem[]; warnings: ValidationErrorItem[] } {
  const errors: ValidationErrorItem[] = [];
  const warnings: ValidationErrorItem[] = [];

  if (!answers || answers.length === 0) {
    errors.push({
      code: 'ERR_ANSWERS_EMPTY',
      message: 'Chưa có dữ liệu Đáp án và Hướng dẫn chấm.',
      target: 'Đáp án & Hướng dẫn chấm',
    });
    return { valid: false, errors, warnings };
  }

  if (answers.length !== questions.length) {
    errors.push({
      code: 'ERR_ANSWERS_COUNT_MISMATCH',
      message: `Số lượng đáp án (${answers.length}) không khớp với số lượng câu hỏi trong đề (${questions.length}).`,
      target: 'Đáp án & Hướng dẫn chấm',
    });
  }

  let totalAnswerScore = 0;
  for (const ans of answers) {
    totalAnswerScore += Number(ans.score) || 0;
    if (!ans.answerKey && (!ans.rubric || ans.rubric.length === 0)) {
      errors.push({
        code: 'ERR_ANSWER_ITEM_EMPTY',
        message: `Câu số ${ans.order} chưa có đáp án hoặc hướng dẫn chấm chi tiết.`,
        target: `Đáp án Câu ${ans.order}`,
      });
    }
  }

  const targetMaxScore = structure
    ? getStructureMaxScore(structure)
    : Number(questions.reduce((s, q) => s + (Number(q.score) || 0), 0).toFixed(2)) || 10.0;

  if (Math.abs(totalAnswerScore - targetMaxScore) >= 0.05) {
    warnings.push({
      code: 'WARN_ANSWERS_SCORE_SUM',
      message: `Tổng điểm trong bảng đáp án là ${totalAnswerScore.toFixed(2)}đ, cần đảm bảo bằng ${targetMaxScore.toFixed(1)} điểm.`,
      target: 'Đáp án & Hướng dẫn chấm',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Master validation: validates entire ProjectState before enabling Word export.
 */
export function validateWholeExam(project: ProjectState): ValidationResult {
  const allErrors: ValidationErrorItem[] = [];
  const allWarnings: ValidationErrorItem[] = [];

  // 1. Validate structure configuration
  const structVal = validateExamStructure(project.examStructure);
  allErrors.push(...structVal.errors);
  allWarnings.push(...structVal.warnings);

  // 2. Validate matrix
  const matrixVal = validateMatrix(project.matrix, project.examStructure);
  allErrors.push(...matrixVal.errors);
  allWarnings.push(...matrixVal.warnings);

  // 3. Validate specification
  const specVal = validateSpecification(project.specification, project.matrix);
  allErrors.push(...specVal.errors);
  allWarnings.push(...specVal.warnings);

  // Selected knowledge units
  const selectedUnits = project.extractedKnowledge
    .filter((k) => k.selected)
    .map((k) => k.knowledgeUnit);

  // 4. Validate questions
  const questVal = validateQuestions(
    project.questions,
    project.matrix,
    project.specification,
    project.examStructure,
    selectedUnits
  );
  allErrors.push(...questVal.errors);
  allWarnings.push(...questVal.warnings);

  // 5. Validate answers
  const ansVal = validateAnswerKey(project.answers, project.questions, project.examStructure);
  allErrors.push(...ansVal.errors);
  allWarnings.push(...ansVal.warnings);

  // Check Step 3 knowledge allocation consistency if user set allocations
  const allocCheck = compareAllocationWithStructure(
    project.extractedKnowledge || [],
    project.examStructure
  );
  if (allocCheck.hasAnyAllocated && !allocCheck.matches) {
    allWarnings.push({
      code: 'WARN_KNOWLEDGE_ALLOCATION_MISMATCH',
      message: `Phân bổ số câu ở Bước 3 (${allocCheck.allocatedTotal} câu) chưa khớp hoàn toàn với Ma trận Bước 2 (${allocCheck.targetTotal} câu).`,
      target: 'Bước 3 - Phạm vi kiến thức',
    });
  }

  // Check textbook source presence
  const questionsWithoutEvidence = project.questions.filter(
    (q) => !q.textbookEvidence || !q.textbookEvidence.excerpt
  );
  const sourcesValid = questionsWithoutEvidence.length === 0;

  // Check duplicate questions
  const { duplicates } = detectDuplicateQuestions(project.questions);
  const noDuplicates = duplicates.length === 0;

  // Check out of scope
  const hasSelectedKnowledge = project.extractedKnowledge.some((k) => k.selected);

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
    warnings: allWarnings,
    checkedItems: {
      totalScoreValid: structVal.valid,
      percentageValid: structVal.warnings.every((w) => w.code !== 'WARN_PERCENTAGE_SUM'),
      matrixValid: matrixVal.valid,
      specMatchesMatrix: specVal.valid,
      questionCountsMatch: questVal.valid,
      knowledgeScopeValid: hasSelectedKnowledge,
      sourcesValid,
      answersComplete: ansVal.valid,
      noDuplicateQuestions: noDuplicates,
    },
  };
}
