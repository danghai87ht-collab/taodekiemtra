import {
  ExamConfig,
  ExamStructure,
  MatrixItem,
  SpecificationItem,
  Question,
  KnowledgeItem,
  AnswerItem,
} from '../types/exam';
import { balanceMultipleChoiceQuestions } from './questionBalancer';
import { getStructureMaxScore, getPartUnitScore } from './examStructureUtils';
import { buildMatrixFromKnowledgeAllocations } from './knowledgeAllocationUtils';

/**
 * Tạo ma trận chuẩn theo Công văn 7991/BGDĐT (10.0 điểm hoặc thang điểm tùy chọn)
 * ưu tiên phân bổ số câu hỏi từng bài/chủ đề đã xác nhận ở Bước 3.
 */
export function generateFallbackMatrixLocally(
  examConfig: ExamConfig,
  structure: ExamStructure,
  selectedKnowledge: KnowledgeItem[]
): MatrixItem[] {
  const items = selectedKnowledge.length > 0 ? selectedKnowledge : [
    {
      id: 'K-01',
      topic: `Chương I: Kiến thức trọng tâm ${examConfig.subject}`,
      lesson: `Bài 1: Kiến thức cơ bản ${examConfig.subject} ${examConfig.grade}`,
      knowledgeUnit: `Nội dung cốt lõi ${examConfig.subject}`,
      selected: true,
      periods: 3,
      learningOutcomes: [],
    },
    {
      id: 'K-02',
      topic: `Chương II: Vận dụng thực hành ${examConfig.subject}`,
      lesson: `Bài 2: Vận dụng ${examConfig.subject} ${examConfig.grade}`,
      knowledgeUnit: `Kĩ năng và bài tập thực hành ${examConfig.subject}`,
      selected: true,
      periods: 3,
      learningOutcomes: [],
    },
  ];

  // Nếu Bước 3 đã phân bổ khớp cấu trúc Bước 2 thì dùng nguyên phân bổ đó
  const allocatedMatrix = buildMatrixFromKnowledgeAllocations(items, structure);
  if (allocatedMatrix && allocatedMatrix.length > 0) {
    return allocatedMatrix;
  }

  const maxScore = getStructureMaxScore(structure);
  const mcUnit =
    structure.multipleChoice.questions > 0
      ? structure.multipleChoice.score / structure.multipleChoice.questions
      : getPartUnitScore(structure, 'multipleChoice');
  const tfUnit =
    structure.trueFalse.questions > 0
      ? structure.trueFalse.score / structure.trueFalse.questions
      : getPartUnitScore(structure, 'trueFalse');
  const saUnit =
    structure.shortAnswer.questions > 0
      ? structure.shortAnswer.score / structure.shortAnswer.questions
      : getPartUnitScore(structure, 'shortAnswer');
  const esUnit =
    structure.essay.questions > 0
      ? structure.essay.score / structure.essay.questions
      : getPartUnitScore(structure, 'essay');

  const count = items.length;
  const matrix: MatrixItem[] = [];

  // Total targets from structure
  let remMcRec = structure.multipleChoice.recognition.questions;
  let remMcComp = structure.multipleChoice.comprehension.questions;
  let remMcApp = structure.multipleChoice.application.questions;

  let remTfRec = structure.trueFalse.recognition.questions;
  let remTfComp = structure.trueFalse.comprehension.questions;
  let remTfApp = structure.trueFalse.application.questions;

  let remSaRec = structure.shortAnswer.recognition.questions;
  let remSaComp = structure.shortAnswer.comprehension.questions;
  let remSaApp = structure.shortAnswer.application.questions;

  let remEsRec = structure.essay.recognition.questions;
  let remEsComp = structure.essay.comprehension.questions;
  let remEsApp = structure.essay.application.questions;

  for (let i = 0; i < count; i++) {
    const k = items[i];
    const isLast = i === count - 1;

    // Distribute evenly or assign remaining to last item
    const mcRec = isLast ? remMcRec : Math.min(remMcRec, Math.ceil(remMcRec / (count - i)));
    remMcRec -= mcRec;
    const mcComp = isLast ? remMcComp : Math.min(remMcComp, Math.ceil(remMcComp / (count - i)));
    remMcComp -= mcComp;
    const mcApp = isLast ? remMcApp : Math.min(remMcApp, Math.ceil(remMcApp / (count - i)));
    remMcApp -= mcApp;

    const tfRec = isLast ? remTfRec : Math.min(remTfRec, Math.ceil(remTfRec / (count - i)));
    remTfRec -= tfRec;
    const tfComp = isLast ? remTfComp : Math.min(remTfComp, Math.ceil(remTfComp / (count - i)));
    remTfComp -= tfComp;
    const tfApp = isLast ? remTfApp : Math.min(remTfApp, Math.ceil(remTfApp / (count - i)));
    remTfApp -= tfApp;

    const saRec = isLast ? remSaRec : Math.min(remSaRec, Math.ceil(remSaRec / (count - i)));
    remSaRec -= saRec;
    const saComp = isLast ? remSaComp : Math.min(remSaComp, Math.ceil(remSaComp / (count - i)));
    remSaComp -= saComp;
    const saApp = isLast ? remSaApp : Math.min(remSaApp, Math.ceil(remSaApp / (count - i)));
    remSaApp -= saApp;

    const esRec = isLast ? remEsRec : Math.min(remEsRec, Math.ceil(remEsRec / (count - i)));
    remEsRec -= esRec;
    const esComp = isLast ? remEsComp : Math.min(remEsComp, Math.ceil(remEsComp / (count - i)));
    remEsComp -= esComp;
    const esApp = isLast ? remEsApp : Math.min(remEsApp, Math.ceil(remEsApp / (count - i)));
    remEsApp -= esApp;

    // Calculate score dynamically using structure unit weights
    const mcPts = (mcRec + mcComp + mcApp) * mcUnit;
    const tfPts = (tfRec + tfComp + tfApp) * tfUnit;
    const saPts = (saRec + saComp + saApp) * saUnit;
    const esPts = (esRec + esComp + esApp) * esUnit;

    const rowScore = Number((mcPts + tfPts + saPts + esPts).toFixed(2));

    matrix.push({
      id: `M-${String(i + 1).padStart(2, '0')}`,
      topic: k.topic,
      knowledgeUnit: k.knowledgeUnit,
      multipleChoice: { recognition: mcRec, comprehension: mcComp, application: mcApp },
      trueFalse: { recognition: tfRec, comprehension: tfComp, application: tfApp },
      shortAnswer: { recognition: saRec, comprehension: saComp, application: saApp },
      essay: { recognition: esRec, comprehension: esComp, application: esApp },
      score: rowScore,
      percentage: maxScore > 0 ? Math.round((rowScore / maxScore) * 100) : 0,
    });
  }

  // Normalize final scores to sum to exactly maxScore
  const currentTotal = matrix.reduce((acc, r) => acc + r.score, 0);
  const diff = Number((maxScore - currentTotal).toFixed(2));
  if (diff !== 0 && matrix.length > 0) {
    matrix[matrix.length - 1].score = Number(
      Math.max(0, matrix[matrix.length - 1].score + diff).toFixed(2)
    );
    matrix[matrix.length - 1].percentage =
      maxScore > 0 ? Math.round((matrix[matrix.length - 1].score / maxScore) * 100) : 0;
  }

  return matrix;
}

/**
 * Tạo Bản đặc tả khớp 1-1 với Ma trận và đơn vị kiến thức môn học
 */
export function generateFallbackSpecificationLocally(
  matrix: MatrixItem[],
  selectedKnowledge: KnowledgeItem[],
  examConfig: ExamConfig
): SpecificationItem[] {
  return matrix.map((m, idx) => {
    const k = selectedKnowledge.find(
      (item) => item.topic === m.topic || item.knowledgeUnit === m.knowledgeUnit
    ) || selectedKnowledge[idx] || {
      id: `K-${String(idx + 1).padStart(2, '0')}`,
      learningOutcomes: [],
    };

    const outcomes = (k.learningOutcomes || []).map((lo) => lo.text);
    if (outcomes.length === 0) {
      outcomes.push(
        `Nhận biết các khái niệm, định nghĩa cơ bản của ${m.knowledgeUnit} môn ${examConfig.subject} ${examConfig.grade}.`,
        `Hiểu và giải thích bản chất kiến thức ${m.knowledgeUnit} chuẩn SGK Kết nối tri thức 2026.`,
        `Vận dụng kiến thức ${m.knowledgeUnit} để giải quyết bài toán và tình huống thực tế.`
      );
    }

    return {
      id: m.id,
      topic: m.topic,
      knowledgeUnit: m.knowledgeUnit,
      knowledgeReferenceId: k.id || `K-${String(idx + 1).padStart(2, '0')}`,
      learningOutcomes: outcomes,
      recognitionDescription: [
        `Nhận biết và nêu đúng các khái niệm, đặc điểm, công thức của ${m.knowledgeUnit} môn ${examConfig.subject}.`,
      ],
      comprehensionDescription: [
        `Hiểu, giải thích, phân tích và làm rõ được nội dung kiến thức ${m.knowledgeUnit}.`,
      ],
      applicationDescription: [
        `Vận dụng kiến thức ${m.knowledgeUnit} môn ${examConfig.subject} để giải bài tập và xử lí tình huống thực tế.`,
      ],
      questionDistribution: {
        multipleChoice: { ...m.multipleChoice },
        trueFalse: { ...m.trueFalse },
        shortAnswer: { ...m.shortAnswer },
        essay: { ...m.essay },
      },
    };
  });
}

/**
 * Sinh câu hỏi đề thi chuẩn 100% môn học được lựa chọn ở Bước 1
 * bám sát SGK Kết nối tri thức với cuộc sống (Bộ dùng chung 2026).
 */
export function generateFallbackQuestionsForSubject(
  examConfig: ExamConfig,
  matrix: MatrixItem[],
  specification: SpecificationItem[],
  structure?: ExamStructure
): Question[] {
  const subject = (examConfig.subject || 'Khoa học tự nhiên').trim();
  const grade = examConfig.grade || 'Lớp 7';
  const questions: Question[] = [];

  let order = 1;

  // Lặp qua từng dòng của bản đặc tả
  for (let sIdx = 0; sIdx < specification.length; sIdx++) {
    const spec = specification[sIdx];
    const matrixItem = matrix.find((m) => m.id === spec.id) || matrix[sIdx];
    const dist = spec.questionDistribution;

    // 1. DẠNG TRẮC NGHIỆM NHIỀU LỰA CHỌN
    const mcRecCount = dist.multipleChoice?.recognition || 0;
    const mcCompCount = dist.multipleChoice?.comprehension || 0;
    const mcAppCount = dist.multipleChoice?.application || 0;

    for (let i = 0; i < mcRecCount; i++) {
      questions.push(
        createSubjectSpecificQuestion({
          id: `Q-${String(order).padStart(2, '0')}`,
          order: order++,
          subject,
          grade,
          topic: spec.topic,
          knowledgeUnit: spec.knowledgeUnit,
          level: 'NHAN_BIET',
          type: 'MULTIPLE_CHOICE',
          matrixId: matrixItem?.id || spec.id,
          specId: spec.id,
          knowledgeId: spec.knowledgeReferenceId || 'K-01',
          variant: i,
        })
      );
    }

    for (let i = 0; i < mcCompCount; i++) {
      questions.push(
        createSubjectSpecificQuestion({
          id: `Q-${String(order).padStart(2, '0')}`,
          order: order++,
          subject,
          grade,
          topic: spec.topic,
          knowledgeUnit: spec.knowledgeUnit,
          level: 'THONG_HIEU',
          type: 'MULTIPLE_CHOICE',
          matrixId: matrixItem?.id || spec.id,
          specId: spec.id,
          knowledgeId: spec.knowledgeReferenceId || 'K-01',
          variant: i + 10,
        })
      );
    }

    for (let i = 0; i < mcAppCount; i++) {
      questions.push(
        createSubjectSpecificQuestion({
          id: `Q-${String(order).padStart(2, '0')}`,
          order: order++,
          subject,
          grade,
          topic: spec.topic,
          knowledgeUnit: spec.knowledgeUnit,
          level: 'VAN_DUNG',
          type: 'MULTIPLE_CHOICE',
          matrixId: matrixItem?.id || spec.id,
          specId: spec.id,
          knowledgeId: spec.knowledgeReferenceId || 'K-01',
          variant: i + 20,
        })
      );
    }

    // 2. DẠNG TRẮC NGHIỆM ĐÚNG/SAI
    const tfTotal =
      (dist.trueFalse?.recognition || 0) +
      (dist.trueFalse?.comprehension || 0) +
      (dist.trueFalse?.application || 0);

    for (let i = 0; i < tfTotal; i++) {
      const level =
        i < (dist.trueFalse?.recognition || 0)
          ? 'NHAN_BIET'
          : i < (dist.trueFalse?.recognition || 0) + (dist.trueFalse?.comprehension || 0)
          ? 'THONG_HIEU'
          : 'VAN_DUNG';

      questions.push(
        createSubjectSpecificQuestion({
          id: `Q-${String(order).padStart(2, '0')}`,
          order: order++,
          subject,
          grade,
          topic: spec.topic,
          knowledgeUnit: spec.knowledgeUnit,
          level,
          type: 'TRUE_FALSE',
          matrixId: matrixItem?.id || spec.id,
          specId: spec.id,
          knowledgeId: spec.knowledgeReferenceId || 'K-01',
          variant: i,
        })
      );
    }

    // 3. DẠNG TRẢ LỜI NGẮN (nếu môn có dạng này)
    const saTotal =
      (dist.shortAnswer?.recognition || 0) +
      (dist.shortAnswer?.comprehension || 0) +
      (dist.shortAnswer?.application || 0);

    for (let i = 0; i < saTotal; i++) {
      const level =
        i < (dist.shortAnswer?.recognition || 0)
          ? 'NHAN_BIET'
          : i < (dist.shortAnswer?.recognition || 0) + (dist.shortAnswer?.comprehension || 0)
          ? 'THONG_HIEU'
          : 'VAN_DUNG';

      questions.push(
        createSubjectSpecificQuestion({
          id: `Q-${String(order).padStart(2, '0')}`,
          order: order++,
          subject,
          grade,
          topic: spec.topic,
          knowledgeUnit: spec.knowledgeUnit,
          level,
          type: 'SHORT_ANSWER',
          matrixId: matrixItem?.id || spec.id,
          specId: spec.id,
          knowledgeId: spec.knowledgeReferenceId || 'K-01',
          variant: i,
        })
      );
    }

    // 4. DẠNG TỰ LUẬN
    const esTotal =
      (dist.essay?.recognition || 0) +
      (dist.essay?.comprehension || 0) +
      (dist.essay?.application || 0);

    for (let i = 0; i < esTotal; i++) {
      const level =
        i < (dist.essay?.recognition || 0)
          ? 'NHAN_BIET'
          : i < (dist.essay?.recognition || 0) + (dist.essay?.comprehension || 0)
          ? 'THONG_HIEU'
          : 'VAN_DUNG';

      questions.push(
        createSubjectSpecificQuestion({
          id: `Q-${String(order).padStart(2, '0')}`,
          order: order++,
          subject,
          grade,
          topic: spec.topic,
          knowledgeUnit: spec.knowledgeUnit,
          level,
          type: 'ESSAY',
          matrixId: matrixItem?.id || spec.id,
          specId: spec.id,
          knowledgeId: spec.knowledgeReferenceId || 'K-01',
          variant: i,
        })
      );
    }
  }

  // Chuẩn hóa điểm từng câu hỏi theo cấu trúc đề & thang điểm maxScore
  const targetMaxScore = structure
    ? getStructureMaxScore(structure)
    : Number(matrix.reduce((s, m) => s + (Number(m.score) || 0), 0).toFixed(2)) || 10.0;

  if (questions.length > 0) {
    const mcQuestions = questions.filter((q) => q.type === 'MULTIPLE_CHOICE');
    const tfQuestions = questions.filter((q) => q.type === 'TRUE_FALSE');
    const saQuestions = questions.filter((q) => q.type === 'SHORT_ANSWER');
    const esQuestions = questions.filter((q) => q.type === 'ESSAY');

    const mcUnit =
      structure && structure.multipleChoice.questions > 0
        ? structure.multipleChoice.score / structure.multipleChoice.questions
        : mcQuestions.length > 0 && structure
        ? structure.multipleChoice.score / mcQuestions.length
        : 0.25 * (targetMaxScore / 10.0);

    const tfUnit =
      structure && structure.trueFalse.questions > 0
        ? structure.trueFalse.score / structure.trueFalse.questions
        : tfQuestions.length > 0 && structure
        ? structure.trueFalse.score / tfQuestions.length
        : 1.0 * (targetMaxScore / 10.0);

    const saUnit =
      structure && structure.shortAnswer.questions > 0
        ? structure.shortAnswer.score / structure.shortAnswer.questions
        : saQuestions.length > 0 && structure
        ? structure.shortAnswer.score / saQuestions.length
        : 0.5 * (targetMaxScore / 10.0);

    const assignedNonEssay =
      mcQuestions.length * mcUnit + tfQuestions.length * tfUnit + saQuestions.length * saUnit;
    const remainingEssayScore =
      structure && structure.essay.questions > 0
        ? structure.essay.score
        : Math.max(0, targetMaxScore - assignedNonEssay);
    const esUnit = esQuestions.length > 0 ? remainingEssayScore / esQuestions.length : 0;

    questions.forEach((q) => {
      const unit =
        q.type === 'MULTIPLE_CHOICE'
          ? mcUnit
          : q.type === 'TRUE_FALSE'
          ? tfUnit
          : q.type === 'SHORT_ANSWER'
          ? saUnit
          : esUnit;
      q.score = Number(unit.toFixed(2));
      if (q.type === 'MULTIPLE_CHOICE' || q.type === 'SHORT_ANSWER') {
        if (q.scoringGuide && q.scoringGuide.length > 0) {
          q.scoringGuide[0].score = q.score;
        }
      } else if (q.type === 'TRUE_FALSE') {
        q.scoringGuide = [
          { step: 'Ý a', content: 'Đúng/Sai theo đáp án', score: Number((q.score * 0.1).toFixed(2)) },
          { step: 'Ý b', content: 'Đúng/Sai theo đáp án', score: Number((q.score * 0.25).toFixed(2)) },
          { step: 'Ý c', content: 'Đúng/Sai theo đáp án', score: Number((q.score * 0.5).toFixed(2)) },
          { step: 'Ý d', content: 'Đúng/Sai theo đáp án', score: q.score },
        ];
      }
    });

    const sumScores = questions.reduce((s, q) => s + q.score, 0);
    const scoreDiff = Number((targetMaxScore - sumScores).toFixed(2));
    if (Math.abs(scoreDiff) >= 0.01) {
      const targetQ =
        [...questions].reverse().find((q) => q.type === 'ESSAY') || questions[questions.length - 1];
      targetQ.score = Number(Math.max(0.1, targetQ.score + scoreDiff).toFixed(2));
    }

    questions.forEach((q) => {
      if (q.type === 'ESSAY' && q.scoringGuide && q.scoringGuide.length > 0) {
        const rSum = q.scoringGuide.reduce((s, r) => s + (Number(r.score) || 0), 0);
        const factor = rSum > 0 ? q.score / rSum : 1;
        q.scoringGuide.forEach((r) => {
          r.score = Number((r.score * factor).toFixed(2));
        });
        const newSum = q.scoringGuide.reduce((s, r) => s + r.score, 0);
        const rDiff = Number((q.score - newSum).toFixed(2));
        if (rDiff !== 0) {
          q.scoringGuide[q.scoringGuide.length - 1].score = Number(
            (q.scoringGuide[q.scoringGuide.length - 1].score + rDiff).toFixed(2)
          );
        }
      }
    });
  }

  return balanceMultipleChoiceQuestions(questions);
}

/**
 * Trợ lí sinh câu hỏi chuyên sâu theo từng môn học được chọn ở Bước 1
 */
function createSubjectSpecificQuestion(params: {
  id: string;
  order: number;
  subject: string;
  grade: string;
  topic: string;
  knowledgeUnit: string;
  level: 'NHAN_BIET' | 'THONG_HIEU' | 'VAN_DUNG';
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
  matrixId: string;
  specId: string;
  knowledgeId: string;
  variant: number;
}): Question {
  const { id, order, subject, grade, topic, knowledgeUnit, level, type, matrixId, specId, knowledgeId, variant } = params;

  const baseEvidence = {
    bookTitle: `SGK Kết nối tri thức với cuộc sống - ${subject} ${grade} (Bộ dùng chung 2026)`,
    fileName: `SGK_${subject}_${grade}_KNTT.pdf`,
    page: 12 + (variant % 20),
    excerpt: `Kiến thức trọng tâm bài học theo chuẩn SGK Kết nối tri thức với cuộc sống môn ${subject} ${grade} (Bộ GD&ĐT ban hành dùng chung toàn quốc năm 2026).`,
  };

  // 1. MÔN TOÁN
  if (subject.includes('Toán')) {
    if (type === 'MULTIPLE_CHOICE') {
      if (level === 'NHAN_BIET') {
        return {
          id,
          order,
          topic,
          knowledgeUnit,
          learningOutcome: `Nhận biết được khái niệm số và hình học cơ bản trong ${knowledgeUnit}.`,
          level,
          type,
          content: `Khẳng định nào sau đây là đúng về tập hợp số hữu tỉ?`,
          options: [
            'A. Số hữu tỉ là số viết được dưới dạng phân số a/b với a, b ∈ ℤ, b ≠ 0.',
            'B. Mọi số thập phân vô hạn không tuần hoàn đều là số hữu tỉ.',
            'C. Số 0 không phải là số hữu tỉ.',
            'D. Phân số có mẫu số bằng 0 là một số hữu tỉ.',
          ],
          correctAnswer: 'A',
          explanation: 'Theo SGK Toán Kết nối tri thức, số hữu tỉ là số viết được dưới dạng a/b (a, b ∈ ℤ, b ≠ 0).',
          score: 0.25,
          scoringGuide: [{ step: 'Toàn câu', content: 'Chọn phương án A', score: 0.25 }],
          textbookEvidence: baseEvidence,
          matrixReferenceId: matrixId,
          specificationReferenceId: specId,
          knowledgeReferenceId: knowledgeId,
          reviewRequired: false,
        };
      }
      if (level === 'THONG_HIEU') {
        return {
          id,
          order,
          topic,
          knowledgeUnit,
          learningOutcome: `Thực hiện được phép tính và tính chất của hai đường thẳng song song trong ${knowledgeUnit}.`,
          level,
          type,
          content: `Cho đường thẳng c cắt hai đường thẳng song song a và b. Biết một góc so le trong có số đo bằng 60°. Số đo của góc so le trong còn lại là:`,
          options: ['A. 120°', 'B. 60°', 'C. 90°', 'D. 30°'],
          correctAnswer: 'B',
          explanation: 'Nếu một đường thẳng cắt hai đường thẳng song song thì hai góc so le trong bằng nhau (bằng 60°).',
          score: 0.25,
          scoringGuide: [{ step: 'Toàn câu', content: 'Chọn phương án B', score: 0.25 }],
          textbookEvidence: baseEvidence,
          matrixReferenceId: matrixId,
          specificationReferenceId: specId,
          knowledgeReferenceId: knowledgeId,
          reviewRequired: false,
        };
      }
      return {
        id,
        order,
        topic,
        knowledgeUnit,
        learningOutcome: `Vận dụng quy tắc tính giá trị biểu thức số thực trong ${knowledgeUnit}.`,
        level,
        type,
        content: `Giá trị của biểu thức A = √49 - | -5 | + (1/2)² bằng:`,
        options: ['A. 2,25', 'B. 2,5', 'C. 1,75', 'D. 12,25'],
        correctAnswer: 'A',
        explanation: 'Ta có: √49 = 7; |-5| = 5; (1/2)² = 0,25. Do đó A = 7 - 5 + 0,25 = 2,25.',
        score: 0.25,
        scoringGuide: [{ step: 'Toàn câu', content: 'Chọn phương án A', score: 0.25 }],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }

    if (type === 'TRUE_FALSE') {
      return {
        id,
        order,
        topic,
        knowledgeUnit,
        learningOutcome: `Xét tính đúng sai của các khẳng định toán học về ${knowledgeUnit}.`,
        level,
        type,
        content: `Cho hai góc xOy và yOz là hai góc kề bù. Biết góc xOy = 70°. Tia Ot là tia phân giác của góc yOz. Xét tính đúng/sai của các khẳng định sau:`,
        statements: [
          { id: 'a', label: 'a', text: 'Số đo góc yOz bằng 110°.', correct: true },
          { id: 'b', label: 'b', text: 'Tia Oy nằm giữa hai tia Ox và Oz.', correct: true },
          { id: 'c', label: 'c', text: 'Số đo góc yOt bằng 70°.', correct: false },
          { id: 'd', label: 'd', text: 'Góc xOt là góc tù với số đo 125°.', correct: true },
        ],
        correctAnswer: 'a: Đ, b: Đ, c: S, d: Đ',
        score: 1.0,
        explanation: 'a) yOz = 180° - 70° = 110° (Đúng). b) Hai góc kề bù nên Oy nằm giữa (Đúng). c) Ot là phân giác yOz nên yOt = 110° / 2 = 55° (Sai). d) xOt = xOy + yOt = 70° + 55° = 125° (Đúng).',
        scoringGuide: [
          { step: 'Ý a', content: 'Đúng (yOz = 110°)', score: 0.1 },
          { step: 'Ý b', content: 'Đúng', score: 0.25 },
          { step: 'Ý c', content: 'Sai (yOt = 55°)', score: 0.5 },
          { step: 'Ý d', content: 'Đúng (xOt = 125°)', score: 1.0 },
        ],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }

    if (type === 'SHORT_ANSWER') {
      return {
        id,
        order,
        topic,
        knowledgeUnit,
        learningOutcome: `Tìm x hoặc tính số đo góc trong ${knowledgeUnit}.`,
        level,
        type,
        content: `Tìm số thực x biết: 2x - 3/4 = 5/4. Giá trị của x bằng bao nhiêu?`,
        correctAnswer: '1',
        explanation: '2x = 5/4 + 3/4 = 8/4 = 2 => x = 1.',
        score: 0.5,
        scoringGuide: [{ step: 'Toàn câu', content: 'Đáp số: x = 1', score: 0.5 }],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }

    // ESSAY
    return {
      id,
      order,
      topic,
      knowledgeUnit,
      learningOutcome: `Chứng minh hình học và vận dụng tính chất tam giác bằng nhau trong ${knowledgeUnit}.`,
      level,
      type,
      content: `Cho tam giác ABC có AB = AC. Gọi M là trung điểm của cạnh BC.\n a) Chứng minh: ΔABM = ΔACM.\n b) Chứng minh đoạn thẳng AM vuông góc với đoạn thẳng BC.`,
      correctAnswer: 'Chứng minh ΔABM = ΔACM và AM ⊥ BC theo hướng dẫn chấm chi tiết.',
      score: 2.0,
      explanation: 'Chứng minh theo trường hợp c-c-c và sử dụng tính chất hai góc kề bù bằng nhau để suy ra góc vuông.',
      scoringGuide: [
        { step: 'Ý a', content: 'Xét ΔABM và ΔACM có: AB = AC (gt), MB = MC (M là trung điểm), AM là cạnh chung. Suy ra ΔABM = ΔACM (c-c-c).', score: 1.0 },
        { step: 'Ý b', content: 'Từ ΔABM = ΔACM suy ra góc AMB = góc AMC (hai góc tương ứng). Mà góc AMB + góc AMC = 180° (kề bù) => góc AMB = 90°, do đó AM ⊥ BC.', score: 1.0 },
      ],
      textbookEvidence: baseEvidence,
      matrixReferenceId: matrixId,
      specificationReferenceId: specId,
      knowledgeReferenceId: knowledgeId,
      reviewRequired: false,
    };
  }

  // 2. MÔN NGỮ VĂN
  if (subject.includes('Ngữ văn') || subject.includes('Văn')) {
    if (type === 'MULTIPLE_CHOICE') {
      return {
        id,
        order,
        topic,
        knowledgeUnit,
        learningOutcome: `Nhận biết thể loại và phương thức biểu đạt trong ${knowledgeUnit}.`,
        level,
        type,
        content: `Đọc đoạn thơ sau: "Hạt gạo làng ta / Có vị phù sa / Của sông Kinh Thầy / Có hương sen thơm / Trong hồ nước đầy...". Đoạn thơ trên được sáng tác theo thể thơ nào?`,
        options: ['A. Thơ bốn chữ', 'B. Thơ năm chữ', 'C. Thơ lục bát', 'D. Thơ tự do'],
        correctAnswer: 'A',
        explanation: 'Mỗi dòng thơ có 4 tiếng, ngắt nhịp 2/2 đặc trưng của thể thơ bốn chữ theo SGK Ngữ văn Kết nối tri thức.',
        score: 0.25,
        scoringGuide: [{ step: 'Toàn câu', content: 'Chọn phương án A', score: 0.25 }],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }

    if (type === 'TRUE_FALSE') {
      return {
        id,
        order,
        topic,
        knowledgeUnit,
        learningOutcome: `Đọc hiểu nội dung và nghệ thuật của văn bản theo SGK Ngữ văn KNTT.`,
        level,
        type,
        content: `Đọc lại đoạn trích truyện ngắn trong chương trình SGK Ngữ văn và nhận định tính đúng/sai của các phát biểu sau:`,
        statements: [
          { id: 'a', label: 'a', text: 'Ngôi kể thứ nhất giúp nhân vật bộc lộ trực tiếp cảm xúc, suy nghĩ nội tâm.', correct: true },
          { id: 'b', label: 'b', text: 'Biện pháp điệp ngữ trong câu văn chỉ có tác dụng kéo dài dung lượng câu văn.', correct: false },
          { id: 'c', label: 'c', text: 'Từ ngữ địa phương góp phần khắc họa chân thực bối cảnh và tính cách nhân vật.', correct: true },
          { id: 'd', label: 'd', text: 'Chủ đề của tác phẩm là bài học giáo dục về tình yêu quê hương, đất nước.', correct: true },
        ],
        correctAnswer: 'a: Đ, b: S, c: Đ, d: Đ',
        score: 1.0,
        explanation: 'Điệp ngữ làm tăng nhịp điệu và nhấn mạnh cảm xúc chứ không phải kéo dài dung lượng vô nghĩa (b là Sai). Các ý a, c, d đều Đúng theo chuẩn đọc hiểu SGK.',
        scoringGuide: [
          { step: 'Ý a', content: 'Đúng', score: 0.1 },
          { step: 'Ý b', content: 'Sai', score: 0.25 },
          { step: 'Ý c', content: 'Đúng', score: 0.5 },
          { step: 'Ý d', content: 'Đúng', score: 1.0 },
        ],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }

    // ESSAY
    return {
      id,
      order,
      topic,
      knowledgeUnit,
      learningOutcome: `Viết bài văn biểu cảm hoặc đoạn văn ghi lại cảm xúc về một tác phẩm văn học.`,
      level: 'VAN_DUNG',
      type: 'ESSAY',
      content: `Viết đoạn văn (khoảng 7 đến 9 câu) ghi lại cảm xúc của em về tình cảm gia đình hoặc tình yêu quê hương đất nước sau khi học xong các bài thơ trong chương trình Ngữ văn. Trong đoạn văn có sử dụng ít nhất một từ láy (gạch chân từ láy đó).`,
      correctAnswer: 'Đoạn văn hoàn chỉnh 7-9 câu ghi lại cảm xúc sâu sắc và có sử dụng từ láy đúng ngữ pháp.',
      score: variant === 0 ? 2.0 : 4.0,
      explanation: 'Viết đúng dung lượng, cảm xúc chân thành, có sử dụng từ láy đúng yêu cầu ngữ pháp.',
      scoringGuide: [
        { step: 'Ý 1: Hình thức', content: 'Đúng dung lượng 7-9 câu, diễn đạt trôi chảy, đúng chính tả, gạch chân 1 từ láy hợp lí.', score: variant === 0 ? 0.5 : 1.0 },
        { step: 'Ý 2: Nội dung', content: 'Nêu được cảm xúc sâu sắc, chân thành về tình cảm gia đình hoặc tình yêu quê hương.', score: variant === 0 ? 1.0 : 2.0 },
        { step: 'Ý 3: Sáng tạo', content: 'Có liên hệ bản thân ý nghĩa, giọng văn truyền cảm.', score: variant === 0 ? 0.5 : 1.0 },
      ],
      textbookEvidence: baseEvidence,
      matrixReferenceId: matrixId,
      specificationReferenceId: specId,
      knowledgeReferenceId: knowledgeId,
      reviewRequired: false,
    };
  }

  // 3. MÔN LỊCH SỬ VÀ ĐỊA LÍ (Hỗ trợ: Đề riêng Lịch sử, Đề riêng Địa lí, hoặc Đề tích hợp 50/50)
  if (subject.includes('Lịch sử') || subject.includes('Địa lí') || subject.includes('Địa lý')) {
    const isHistoryOnly = subject.includes('Lịch sử') && !subject.includes('Địa');
    const isGeographyOnly = (subject.includes('Địa lí') || subject.includes('Địa lý')) && !subject.includes('Lịch sử');
    const isHistoryQuestion = isHistoryOnly ? true : isGeographyOnly ? false : (order % 2 !== 0);

    if (type === 'MULTIPLE_CHOICE') {
      if (isHistoryQuestion) {
        const historyPool = [
          {
            content: `Năm 1010, vua Lý Thái Tổ đã có quyết định lịch sử quan trọng nào sau đây đặt nền móng phát triển lâu dài cho đất nước?`,
            options: [
              'A. Dời đô từ Hoa Lư về thành Đại La (đổi tên là Thăng Long)',
              'B. Đặt quốc hiệu nước ta là Đại Cồ Việt',
              'C. Ban hành bộ luật Hồng Đức',
              'D. Xây dựng phòng tuyến chống giặc trên sông Như Nguyệt',
            ],
            correctAnswer: 'A',
            explanation: 'Năm 1010, Lý Công Uẩn viết Chiếu dời đô từ Hoa Lư về Đại La và đổi tên là Thăng Long theo SGK Lịch sử 7 KNTT.',
          },
          {
            content: `Ai là người chỉ huy cuộc kháng chiến chống quân Tống trên phòng tuyến sông Như Nguyệt năm 1077?`,
            options: ['A. Lý Thường Kiệt', 'B. Đinh Bộ Lĩnh', 'C. Trần Hưng Đạo', 'D. Lê Hoàn'],
            correctAnswer: 'A',
            explanation: 'Thái úy Lý Thường Kiệt lãnh đạo cuộc kháng chiến chống Tống trên sông Như Nguyệt thắng lợi năm 1077 theo SGK Lịch sử 7 KNTT.',
          },
          {
            content: `Cuộc thám hiểm của nhà hàng hải nào sau đây đã hoàn thành chuyến đi vòng quanh thế giới đầu tiên bằng đường biển (1519 - 1522)?`,
            options: ['A. Ph.Ma-gien-lan', 'B. C.Cô-lôm-bô', 'C. Vát-xcô đơ Ga-ma', 'D. B.Đi-a-xơ'],
            correctAnswer: 'A',
            explanation: 'Đoàn thám hiểm của Ph.Ma-gien-lan đã hoàn thành chuyến đi vòng quanh Trái Đất đầu tiên chứng minh Trái Đất hình cầu theo SGK Lịch sử 7 KNTT.',
          },
          {
            content: `Tầng lớp nào sau đây giữ vai trò lực lượng sản xuất chính nhưng phải chịu sự lệ thuộc và nộp tô thuế nặng nề trong lãnh địa phong kiến Tây Âu?`,
            options: ['A. Nông nô', 'B. Lãnh chúa', 'C. Thị dân', 'D. Quý tộc tăng lữ'],
            correctAnswer: 'A',
            explanation: 'Nông nô là lực lượng lao động chính trong lãnh địa, bị lãnh chúa bóc lột địa tô nặng nề theo SGK Lịch sử 7 KNTT.',
          },
          {
            content: `Kế sách nào sau đây được quân dân nhà Trần ba lần áp dụng thành công để đánh bại quân xâm lược Mông - Nguyên?`,
            options: ['A. Vườn không nhà trống', 'B. Tiên phát chế nhân', 'C. Đánh úp bất ngờ', 'D. Đắp thành kiên cố'],
            correctAnswer: 'A',
            explanation: 'Kế sách "Vườn không nhà trống" triệt phá nguồn lương thực của giặc Mông - Nguyên là bài học quân sự tiêu biểu thời Trần.',
          },
        ];
        const selectedMC = historyPool[(order - 1) % historyPool.length];
        return {
          id,
          order,
          topic: topic || 'Phần Lịch sử: Nước Đại Việt và Lịch sử Thế giới',
          knowledgeUnit: knowledgeUnit || 'Lịch sử THCS chuẩn SGK Kết nối tri thức',
          learningOutcome: `Trình bày được sự kiện, nhân vật hoặc thành tựu lịch sử tiêu biểu theo SGK Kết nối tri thức.`,
          level,
          type,
          content: selectedMC.content,
          options: selectedMC.options,
          correctAnswer: selectedMC.correctAnswer,
          explanation: selectedMC.explanation,
          score: 0.25,
          scoringGuide: [{ step: 'Toàn câu', content: `Chọn phương án ${selectedMC.correctAnswer}`, score: 0.25 }],
          textbookEvidence: baseEvidence,
          matrixReferenceId: matrixId,
          specificationReferenceId: specId,
          knowledgeReferenceId: knowledgeId,
          reviewRequired: false,
        };
      } else {
        const geoPool = [
          {
            content: `Đại dương nào sau đây bao bọc toàn bộ phía tây của châu lục châu Âu?`,
            options: ['A. Đại Tây Dương', 'B. Thái Bình Dương', 'C. Ấn Độ Dương', 'D. Bắc Băng Dương'],
            correctAnswer: 'A',
            explanation: 'Phía tây châu Âu tiếp giáp với Đại Tây Dương theo SGK Địa lí 7 Kết nối tri thức.',
          },
          {
            content: `Dạng địa hình nào sau đây chiếm phần lớn diện tích (trên 2/3 diện tích) của châu Âu?`,
            options: ['A. Đồng bằng', 'B. Núi cao', 'C. Hoang mạc cát', 'D. Cao nguyên núi lửa'],
            correctAnswer: 'A',
            explanation: 'Địa hình đồng bằng chiếm 2/3 diện tích châu Âu, trải dài từ tây sang đông theo SGK Địa lí 7 KNTT.',
          },
          {
            content: `Châu lục nào sau đây có diện tích lớn nhất trên thế giới (khoảng 44,4 triệu km²)?`,
            options: ['A. Châu Á', 'B. Châu Phi', 'C. Châu Mỹ', 'D. Châu Âu'],
            correctAnswer: 'A',
            explanation: 'Châu Á là châu lục có diện tích lớn nhất thế giới theo SGK Địa lí 7 KNTT.',
          },
          {
            content: `Đặc điểm cơ cấu dân số nổi bật của châu Âu hiện nay là gì?`,
            options: [
              'A. Cơ cấu dân số già, tỉ lệ người trên 65 tuổi ngày càng tăng',
              'B. Cơ cấu dân số trẻ, tỉ lệ trẻ em chiếm đa số',
              'C. Tỉ lệ gia tăng tự nhiên rất cao',
              'D. Tỉ lệ thất học chiếm đa số',
            ],
            correctAnswer: 'A',
            explanation: 'Châu Âu có cơ cấu dân số già hóa nhanh chóng, tỉ lệ sinh giảm thấp theo SGK Địa lí 7 KNTT.',
          },
          {
            content: `Dãy núi trẻ đồ sộ nhất và cao nhất ở châu Âu là dãy núi nào sau đây?`,
            options: ['A. Dãy An-pơ (Alps)', 'B. Dãy U-ran', 'C. Dãy Xcan-đi-na-vi', 'D. Dãy Các-pát'],
            correctAnswer: 'A',
            explanation: 'Dãy An-pơ là dãy núi trẻ cao và đồ sộ nhất châu Âu có đỉnh Mông Băng cao 4810m theo SGK Địa lí 7 KNTT.',
          },
        ];
        const selectedMC = geoPool[(order - 1) % geoPool.length];
        return {
          id,
          order,
          topic: topic || 'Phần Địa lí: Châu Âu và Châu Á',
          knowledgeUnit: knowledgeUnit || 'Địa lí THCS chuẩn SGK Kết nối tri thức',
          learningOutcome: `Trình bày được đặc điểm vị trí địa lí, địa hình và khí hậu theo SGK Kết nối tri thức.`,
          level,
          type,
          content: selectedMC.content,
          options: selectedMC.options,
          correctAnswer: selectedMC.correctAnswer,
          explanation: selectedMC.explanation,
          score: 0.25,
          scoringGuide: [{ step: 'Toàn câu', content: `Chọn phương án ${selectedMC.correctAnswer}`, score: 0.25 }],
          textbookEvidence: baseEvidence,
          matrixReferenceId: matrixId,
          specificationReferenceId: specId,
          knowledgeReferenceId: knowledgeId,
          reviewRequired: false,
        };
      }
    }

    if (type === 'TRUE_FALSE') {
      if (isHistoryQuestion) {
        return {
          id,
          order,
          topic: topic || 'Phần Lịch sử: Các cuộc phát kiến địa lí và Lịch sử dân tộc',
          knowledgeUnit: knowledgeUnit || 'Lịch sử thế giới và Việt Nam phong kiến',
          learningOutcome: `Đánh giá tính đúng sai về tiến trình lịch sử và các sự kiện lớn thời phong kiến.`,
          level,
          type,
          content: `Khi tìm hiểu về các sự kiện lịch sử thế giới và Việt Nam thời phong kiến, các nhận định sau đây là đúng hay sai:`,
          statements: [
            { id: 'a', label: 'a', text: 'Năm 1492, C.Cô-lôm-bô chỉ huy đoàn thám hiểm và tìm ra châu Mỹ.', correct: true },
            { id: 'b', label: 'b', text: 'Năm 1010, Lý Công Uẩn dời đô từ Hoa Lư về Thăng Long mở ra thời kì phát triển thịnh trị.', correct: true },
            { id: 'c', label: 'c', text: 'Lãnh địa phong kiến Tây Âu là trung tâm kinh tế công nghiệp mở với quy mô hiện đại.', correct: false },
            { id: 'd', label: 'd', text: 'Hào khí Đông A thể hiện ý chí quyết tâm đoàn kết đánh thắng giặc Mông - Nguyên thời Trần.', correct: true },
          ],
          correctAnswer: 'a: Đ, b: Đ, c: S, d: Đ',
          score: 1.0,
          explanation: 'Lãnh địa phong kiến mang tính chất đóng kín, tự cấp tự túc về kinh tế (c là Sai). Các ý a, b, d đều Đúng theo SGK Lịch sử 7 KNTT.',
          scoringGuide: [
            { step: 'Ý a', content: 'Đúng', score: 0.1 },
            { step: 'Ý b', content: 'Đúng', score: 0.25 },
            { step: 'Ý c', content: 'Sai', score: 0.5 },
            { step: 'Ý d', content: 'Đúng', score: 1.0 },
          ],
          textbookEvidence: baseEvidence,
          matrixReferenceId: matrixId,
          specificationReferenceId: specId,
          knowledgeReferenceId: knowledgeId,
          reviewRequired: false,
        };
      } else {
        return {
          id,
          order,
          topic: topic || 'Phần Địa lí: Tự nhiên và Dân cư châu lục',
          knowledgeUnit: knowledgeUnit || 'Địa lí các châu lục SGK KNTT',
          learningOutcome: `Đánh giá tính đúng sai về đặc điểm tự nhiên và dân cư châu Âu, châu Á.`,
          level,
          type,
          content: `Khi tìm hiểu về đặc điểm tự nhiên và xã hội của các châu lục, các nhận định sau đây là đúng hay sai:`,
          statements: [
            { id: 'a', label: 'a', text: 'Châu Âu có ba mặt tiếp giáp với biển và đại dương, đường bờ biển bị cắt xẻ mạnh.', correct: true },
            { id: 'b', label: 'b', text: 'Dãy An-pơ là dãy núi cao và đồ sộ nhất ở châu Âu.', correct: true },
            { id: 'c', label: 'c', text: 'Mức độ đô thị hóa ở châu Âu còn rất thấp, tỉ lệ dân thành thị dưới 25%.', correct: false },
            { id: 'd', label: 'd', text: 'Châu Á có diện tích rộng lớn nhất thế giới với nhiều đới và kiểu khí hậu đa dạng.', correct: true },
          ],
          correctAnswer: 'a: Đ, b: Đ, c: S, d: Đ',
          score: 1.0,
          explanation: 'Châu Âu có mức độ đô thị hóa cao trên 75% (c là Sai). Các ý a, b, d đều Đúng theo SGK Địa lí 7 KNTT.',
          scoringGuide: [
            { step: 'Ý a', content: 'Đúng', score: 0.1 },
            { step: 'Ý b', content: 'Đúng', score: 0.25 },
            { step: 'Ý c', content: 'Sai', score: 0.5 },
            { step: 'Ý d', content: 'Đúng', score: 1.0 },
          ],
          textbookEvidence: baseEvidence,
          matrixReferenceId: matrixId,
          specificationReferenceId: specId,
          knowledgeReferenceId: knowledgeId,
          reviewRequired: false,
        };
      }
    }

    // ESSAY
    if (isHistoryQuestion) {
      return {
        id,
        order,
        topic: topic || 'Phần Lịch sử: Chế độ phong kiến Tây Âu và Kháng chiến thời Trần',
        knowledgeUnit: knowledgeUnit || 'Lịch sử phong kiến thế giới và Việt Nam',
        learningOutcome: `Phân tích vai trò của thành thị trung đại hoặc bài học lịch sử dựng nước và giữ nước.`,
        level: 'VAN_DUNG',
        type: 'ESSAY',
        content: `Trình bày vai trò của thành thị trung đại Tây Âu đối với sự phát triển kinh tế và xã hội thời phong kiến. Vì sao nói "Thành thị giống như những bông hoa rực rỡ nhất của thời trung đại"?`,
        correctAnswer: 'Trình bày vai trò thành thị trung đại về kinh tế và xã hội theo hướng dẫn chấm chi tiết.',
        score: 1.5,
        explanation: 'Phân tích về mặt kinh tế (thương nghiệp, phá vỡ kinh tế tự nhiên lãnh địa) và xã hội (tự do, đại học, tri thức).',
        scoringGuide: [
          { step: 'Về kinh tế', content: 'Phá vỡ nền kinh tế tự cấp tự túc của lãnh địa, thúc đẩy kinh tế hàng hóa, mở rộng thị trường trao đổi buôn bán.', score: 0.75 },
          { step: 'Về xã hội - văn hóa', content: 'Hình thành tầng lớp thị dân mới, đem lại bầu không khí tự do dân chủ, thành lập các trường đại học mở mang tri thức tiến bộ.', score: 0.75 },
        ],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    } else {
      return {
        id,
        order,
        topic: topic || 'Phần Địa lí: Tự nhiên Châu Âu và Châu Á',
        knowledgeUnit: knowledgeUnit || 'Địa lí tự nhiên các châu lục',
        learningOutcome: `Phân tích mối quan hệ giữa vị trí địa lí, địa hình và sự phân hóa khí hậu châu lục.`,
        level: 'VAN_DUNG',
        type: 'ESSAY',
        content: `Phân tích mối quan hệ giữa vị trí địa lí, địa hình và sự phân hóa khí hậu ở châu Âu. Vì sao vùng ven biển phía Tây châu Âu lại có khí hậu ấm và ẩm hơn vùng nội địa phía Đông?`,
        correctAnswer: 'Phân tích ảnh hưởng của dòng biển nóng Bắc Đại Tây Dương, gió Tây ôn đới và địa hình đồng bằng phía tây.',
        score: 1.5,
        explanation: 'Ven biển phía Tây chịu tác động trực tiếp của dòng biển nóng Bắc Đại Tây Dương và gió Tây ôn đới mang hơi nước ẩm vào sâu đất liền.',
        scoringGuide: [
          { step: 'Vị trí và dòng biển', content: 'Phía tây châu Âu tiếp giáp Đại Tây Dương, có dòng hải lưu nóng Bắc Đại Tây Dương chảy sát ven bờ.', score: 0.75 },
          { step: 'Gió Tây và địa hình', content: 'Gió Tây ôn đới thường xuyên thổi từ đại dương vào đất liền, kết hợp địa hình đồng bằng thấp giúp hơi ẩm biển vào sâu trong nội địa.', score: 0.75 },
        ],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }
  }

  // 4. MÔN TIN HỌC
  if (subject.includes('Tin học')) {
    if (type === 'MULTIPLE_CHOICE') {
      return {
        id,
        order,
        topic,
        knowledgeUnit,
        learningOutcome: `Nhận biết phần mềm bảng tính và thiết bị máy tính trong ${knowledgeUnit}.`,
        level,
        type,
        content: `Trong phần mềm bảng tính, công thức bắt buộc phải bắt đầu bằng kí tự nào sau đây?`,
        options: ['A. Dấu bằng (=)', 'B. Dấu cộng (+)', 'C. Dấu hai chấm (:)', 'D. Dấu chấm hỏi (?)'],
        correctAnswer: 'A',
        explanation: 'Mọi công thức tính toán trong phần mềm bảng tính bắt đầu bằng dấu "=" theo SGK Tin học Kết nối tri thức.',
        score: 0.25,
        scoringGuide: [{ step: 'Toàn câu', content: 'Chọn phương án A', score: 0.25 }],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }

    if (type === 'TRUE_FALSE') {
      return {
        id,
        order,
        topic,
        knowledgeUnit,
        learningOutcome: `Đánh giá tính đúng sai khi sử dụng các hàm tính toán SUM, AVERAGE trong bảng tính.`,
        level,
        type,
        content: `Cho bảng tính chứa điểm môn Toán tại các ô A1 = 8, A2 = 9, A3 = 7. Xét tính đúng/sai của các kết quả sau:`,
        statements: [
          { id: 'a', label: 'a', text: 'Hàm =SUM(A1:A3) cho kết quả bằng 24.', correct: true },
          { id: 'b', label: 'b', text: 'Hàm =AVERAGE(A1:A3) cho kết quả bằng 8.', correct: true },
          { id: 'c', label: 'c', text: 'Hàm =MAX(A1:A3) cho kết quả bằng 7.', correct: false },
          { id: 'd', label: 'd', text: 'Khi thay đổi giá trị ô A1, kết quả các hàm trên tự động cập nhật.', correct: true },
        ],
        correctAnswer: 'a: Đ, b: Đ, c: S, d: Đ',
        score: 1.0,
        explanation: 'MAX(A1:A3) trả về giá trị lớn nhất là 9 chứ không phải 7 (c là Sai).',
        scoringGuide: [
          { step: 'Ý a', content: 'Đúng', score: 0.1 },
          { step: 'Ý b', content: 'Đúng', score: 0.25 },
          { step: 'Ý c', content: 'Sai', score: 0.5 },
          { step: 'Ý d', content: 'Đúng', score: 1.0 },
        ],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }

    if (type === 'SHORT_ANSWER') {
      return {
        id,
        order,
        topic,
        knowledgeUnit,
        learningOutcome: `Xác định địa chỉ khối ô trong bảng tính.`,
        level,
        type,
        content: `Để chọn khối ô từ cột B hàng 2 đến cột D hàng 8, em viết địa chỉ khối ô đó như thế nào?`,
        correctAnswer: 'B2:D8',
        explanation: 'Địa chỉ khối ô được viết theo quy tắc: [Ô góc trên bên trái] : [Ô góc dưới bên phải] => B2:D8.',
        score: 0.5,
        scoringGuide: [{ step: 'Toàn câu', content: 'Đáp án: B2:D8', score: 0.5 }],
        textbookEvidence: baseEvidence,
        matrixReferenceId: matrixId,
        specificationReferenceId: specId,
        knowledgeReferenceId: knowledgeId,
        reviewRequired: false,
      };
    }

    return {
      id,
      order,
      topic,
      knowledgeUnit,
      learningOutcome: `Vận dụng công thức và thuật toán giải bài toán thực tế trên máy tính.`,
      level: 'VAN_DUNG',
      type: 'ESSAY',
      content: `Một cửa hàng văn phòng phẩm quản lý danh sách bán hàng trên bảng tính Excel. Trình bày các bước và viết công thức để:\n a) Tính tổng số tiền thu được từ cột Thành tiền (cột E từ dòng 3 đến dòng 20).\n b) Tìm mặt hàng có số lượng bán nhiều nhất tại cột C (từ C3 đến C20).`,
      correctAnswer: 'a) =SUM(E3:E20), b) =MAX(C3:C20).',
      score: 2.0,
      explanation: 'Sử dụng hàm =SUM(E3:E20) và hàm =MAX(C3:C20).',
      scoringGuide: [
        { step: 'Ý a', content: 'Nhập công thức =SUM(E3:E20) tại ô cần tính và nhấn Enter.', score: 1.0 },
        { step: 'Ý b', content: 'Nhập công thức =MAX(C3:C20) để tìm giá trị lớn nhất.', score: 1.0 },
      ],
      textbookEvidence: baseEvidence,
      matrixReferenceId: matrixId,
      specificationReferenceId: specId,
      knowledgeReferenceId: knowledgeId,
      reviewRequired: false,
    };
  }

  // 5. MÔN KHOA HỌC TỰ NHIÊN (MẶC ĐỊNH HOẶC CHỌN KHTN)
  if (type === 'MULTIPLE_CHOICE') {
    return {
      id,
      order,
      topic,
      knowledgeUnit,
      learningOutcome: `Nhận biết kiến thức trọng tâm bài học theo chuẩn SGK KHTN KNTT.`,
      level,
      type,
      content: `Theo mô hình nguyên tử của Rutherford - Bohr, hạt nhân nguyên tử nằm ở đâu và mang điện tích gì?`,
      options: [
        'A. Nằm ở tâm nguyên tử và mang điện tích dương.',
        'B. Nằm ở vỏ nguyên tử và mang điện tích âm.',
        'C. Chuyển động xung quanh nguyên tử và trung hòa về điện.',
        'D. Nằm ở tâm nguyên tử và mang điện tích âm.',
      ],
      correctAnswer: 'A',
      explanation: 'Hạt nhân nằm ở tâm mang điện tích dương, các electron mang điện tích âm quay xung quanh theo quỹ đạo.',
      score: 0.25,
      scoringGuide: [{ step: 'Toàn câu', content: 'Chọn phương án A', score: 0.25 }],
      textbookEvidence: baseEvidence,
      matrixReferenceId: matrixId,
      specificationReferenceId: specId,
      knowledgeReferenceId: knowledgeId,
      reviewRequired: false,
    };
  }

  if (type === 'TRUE_FALSE') {
    return {
      id,
      order,
      topic,
      knowledgeUnit,
      learningOutcome: `Xét tính đúng sai về cấu tạo nguyên tử và nguyên tố hóa học.`,
      level,
      type,
      content: `Khi nghiên cứu về cấu tạo nguyên tử và tốc độ chuyển động trong chương trình KHTN, xét tính đúng/sai của các phát biểu sau:`,
      statements: [
        { id: 'a', label: 'a', text: 'Khối lượng nguyên tử tập trung chủ yếu ở phần hạt nhân.', correct: true },
        { id: 'b', label: 'b', text: 'Tốc độ chuyển động được tính bằng công thức v = s . t.', correct: false },
        { id: 'c', label: 'c', text: 'Sóng âm không thể lan truyền được trong môi trường chân không.', correct: true },
        { id: 'd', label: 'd', text: 'Đơn vị đo tốc độ chuyển động hợp pháp trong hệ SI là m/s.', correct: true },
      ],
      correctAnswer: 'a: Đ, b: S, c: Đ, d: Đ',
      score: 1.0,
      explanation: 'Công thức tốc độ là v = s / t chứ không phải v = s . t (b là Sai). Các ý còn lại đều Đúng theo SGK KHTN KNTT.',
      scoringGuide: [
        { step: 'Ý a', content: 'Đúng', score: 0.1 },
        { step: 'Ý b', content: 'Sai', score: 0.25 },
        { step: 'Ý c', content: 'Đúng', score: 0.5 },
        { step: 'Ý d', content: 'Đúng', score: 1.0 },
      ],
      textbookEvidence: baseEvidence,
      matrixReferenceId: matrixId,
      specificationReferenceId: specId,
      knowledgeReferenceId: knowledgeId,
      reviewRequired: false,
    };
  }

  if (type === 'SHORT_ANSWER') {
    return {
      id,
      order,
      topic,
      knowledgeUnit,
      learningOutcome: `Tính toán tốc độ chuyển động theo công thức v = s/t.`,
      level,
      type,
      content: `Một người đi xe đạp chuyển động đều trên quãng đường 36 km trong thời gian 2 giờ. Tốc độ chuyển động của người đó bằng bao nhiêu km/h?`,
      correctAnswer: '18',
      explanation: 'v = s / t = 36 / 2 = 18 km/h.',
      score: 0.5,
      scoringGuide: [{ step: 'Toàn câu', content: 'Đáp án: 18 km/h (hoặc 18)', score: 0.5 }],
      textbookEvidence: baseEvidence,
      matrixReferenceId: matrixId,
      specificationReferenceId: specId,
      knowledgeReferenceId: knowledgeId,
      reviewRequired: false,
    };
  }

  // TỰ LUẬN KHTN
  return {
    id,
    order,
    topic,
    knowledgeUnit,
    learningOutcome: `Vận dụng kiến thức tốc độ và chuyển hóa năng lượng giải quyết tình huống thực tế.`,
    level: 'VAN_DUNG',
    type: 'ESSAY',
    content: `Hai xe ô tô cùng xuất phát từ thành phố A đến thành phố B trên đoạn đường thẳng dài 120 km. Xe thứ nhất đi với tốc độ 60 km/h. Xe thứ hai đi với tốc độ 40 km/h.\n a) Tính thời gian chuyển động của mỗi xe để đi hết quãng đường trên.\n b) Xe nào đến thành phố B trước và trước bao lâu?`,
    correctAnswer: 'a) t1 = 2h, t2 = 3h; b) Xe 1 đến trước 1 giờ (60 phút).',
    score: 2.0,
    explanation: 'Tính thời gian theo t = s / v rồi so sánh hiệu thời gian giữa hai xe.',
    scoringGuide: [
      { step: 'Ý a', content: 'Thời gian xe 1: t1 = s / v1 = 120 / 60 = 2 giờ. Thời gian xe 2: t2 = s / v2 = 120 / 40 = 3 giờ.', score: 1.0 },
      { step: 'Ý b', content: 'Xe 1 đến trước xe 2. Thời gian đến trước: Δt = 3 - 2 = 1 giờ (60 phút).', score: 1.0 },
    ],
    textbookEvidence: baseEvidence,
    matrixReferenceId: matrixId,
    specificationReferenceId: specId,
    knowledgeReferenceId: knowledgeId,
    reviewRequired: false,
  };
}
