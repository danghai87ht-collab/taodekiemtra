import {
  Question,
  ExamVersion,
  VersionQuestion,
  VersionOption,
  VersionAnswer,
  ShuffleConfig,
  QuestionType,
} from '../types/exam';

export const DEFAULT_SHUFFLE_CONFIG: ShuffleConfig = {
  shuffleMultipleChoiceQuestions: true,
  shuffleOptions: true,
  shuffleTrueFalseQuestions: false,
  shuffleShortAnswerQuestions: false,
  shuffleEssayQuestions: false, // Mặc định không đảo tự luận
  preserveGroups: true, // Mặc định giữ các câu cùng groupId đi cùng nhau
  respectLocks: true, // Mặc định tôn trọng câu bị khóa vị trí
};

/**
 * Deterministic PRNG using Mulberry32
 */
export function createMulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Hash string to 32-bit integer seed
 */
export function stringToSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return hash;
}

/**
 * Seeded shuffle algorithm (Fisher-Yates)
 */
export function shuffleWithSeed<T>(array: T[], randomFn: () => number): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Kiểm tra phương án có nội dung kiểu "Tất cả các phương án trên" / "Cả A, B, C đều đúng"
 * để luôn cố định ở phương án D kể cả khi hoán vị đáp án theo yêu cầu.
 */
export function isAllOfAboveOption(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  const clean = text
    .replace(/^[A-Z][\.\)\:]\s*/i, '')
    .trim()
    .toLowerCase()
    .replace(/[.,:;!?"'“”‘’]/g, '')
    .replace(/\s+/g, ' ');

  const patterns = [
    /^tất cả (các )?(phương án|đáp án|ý|lựa chọn|câu trả lời) trên/,
    /^tất cả (các )?(phương án|đáp án|ý|lựa chọn) (đều )?(đúng|sai)/,
    /^tất cả đều (đúng|sai)/,
    /^cả (ba|3) (phương án|đáp án|ý|lựa chọn) trên/,
    /^cả (ba|3) (phương án|đáp án|ý|lựa chọn) (đều )?(đúng|sai)/,
    /^cả a,? b,? c (đều )?(đúng|sai)/,
    /^cả a,? b và c (đều )?(đúng|sai)/,
    /^cả ba đều (đúng|sai)/,
    /^cả 3 đều (đúng|sai)/,
    /^không có (phương án|đáp án|ý|lựa chọn) nào (đúng|sai|trên)/,
  ];

  return patterns.some((p) => p.test(clean));
}

/**
 * Strips prefix like "A. ", "B. ", "A) ", "B) "
 */
function cleanOptionContent(text: string): string {
  return text.replace(/^[A-Z][\.\)\:]\s*/i, '').trim();
}

/**
 * Resolves option index from answer string like "A", "B", "C", "D" or full text
 */
function getOriginalAnswerIndex(correctAnswer: string, options?: string[]): number {
  if (!options || options.length === 0) return -1;
  const cleanedAns = correctAnswer.trim().toUpperCase();

  // If answer is letter "A", "B", "C", "D"
  const letterMatch = cleanedAns.match(/^([A-D])/);
  if (letterMatch) {
    const idx = letterMatch[1].charCodeAt(0) - 65; // A=0, B=1, C=2, D=3
    if (idx >= 0 && idx < options.length) return idx;
  }

  // Fallback: match by option text
  for (let i = 0; i < options.length; i++) {
    const optText = cleanOptionContent(options[i]).toLowerCase();
    if (optText === cleanOptionContent(cleanedAns).toLowerCase()) {
      return i;
    }
  }

  return 0;
}

/**
 * Generates Exam Versions (101, 102, 103, 104...) deterministically
 */
export function generateExamVersions(
  baseQuestions: Question[],
  codesOrCount: string[] | number,
  config: ShuffleConfig = DEFAULT_SHUFFLE_CONFIG,
  baseSeed = 'CV7991_SEED'
): ExamVersion[] {
  const codes: string[] = Array.isArray(codesOrCount)
    ? codesOrCount
    : Array.from({ length: codesOrCount }, (_, i) => String(101 + i));

  return codes.map((code) => {
    const seed = stringToSeed(`${baseSeed}_${code}`);
    const randomFn = createMulberry32(seed);

    // Group questions by section/type to keep exam pedagogical flow:
    // 1. Multiple Choice
    // 2. True/False
    // 3. Short Answer
    // 4. Essay
    const mcQuestions = baseQuestions.filter((q) => q.type === 'MULTIPLE_CHOICE');
    const tfQuestions = baseQuestions.filter((q) => q.type === 'TRUE_FALSE');
    const saQuestions = baseQuestions.filter((q) => q.type === 'SHORT_ANSWER');
    const essayQuestions = baseQuestions.filter((q) => q.type === 'ESSAY');

    // Helper: shuffle section questions while respecting groups and locks
    const shuffleSection = (items: Question[], shouldShuffle: boolean): Question[] => {
      if (!shouldShuffle || items.length <= 1) return [...items];

      // Cluster items by groupId if preserveGroups is true
      if (config.preserveGroups) {
        type Cluster = { isGroup: boolean; groupId?: string; items: Question[] };
        const clusters: Cluster[] = [];
        const visitedGroup = new Set<string>();

        for (const item of items) {
          if (item.groupId && item.keepTogether) {
            if (!visitedGroup.has(item.groupId)) {
              visitedGroup.add(item.groupId);
              const groupItems = items.filter((q) => q.groupId === item.groupId);
              clusters.push({ isGroup: true, groupId: item.groupId, items: groupItems });
            }
          } else {
            clusters.push({ isGroup: false, items: [item] });
          }
        }

        // Separate locked clusters from movable clusters
        const movableIndices: number[] = [];
        const movableClusters: Cluster[] = [];

        clusters.forEach((cluster, idx) => {
          const hasLock = config.respectLocks && cluster.items.some((q) => q.shuffleLocked);
          if (!hasLock) {
            movableIndices.push(idx);
            movableClusters.push(cluster);
          }
        });

        const shuffledMovable = shuffleWithSeed(movableClusters, randomFn);
        const resultClusters = [...clusters];
        movableIndices.forEach((pos, i) => {
          resultClusters[pos] = shuffledMovable[i];
        });

        return resultClusters.flatMap((c) => c.items);
      } else {
        // Direct question-level shuffle with respect to locks
        const movableIndices: number[] = [];
        const movableQuestions: Question[] = [];

        items.forEach((q, idx) => {
          if (!config.respectLocks || !q.shuffleLocked) {
            movableIndices.push(idx);
            movableQuestions.push(q);
          }
        });

        const shuffledMovable = shuffleWithSeed(movableQuestions, randomFn);
        const result = [...items];
        movableIndices.forEach((pos, i) => {
          result[pos] = shuffledMovable[i];
        });

        return result;
      }
    };

    const shuffledMC = shuffleSection(mcQuestions, config.shuffleMultipleChoiceQuestions);
    const shuffledTF = shuffleSection(tfQuestions, config.shuffleTrueFalseQuestions);
    const shuffledSA = shuffleSection(saQuestions, config.shuffleShortAnswerQuestions);
    const shuffledEssay = shuffleSection(essayQuestions, config.shuffleEssayQuestions);

    const orderedQuestions: Question[] = [
      ...shuffledMC,
      ...shuffledTF,
      ...shuffledSA,
      ...shuffledEssay,
    ];

    // Build VersionQuestion and VersionAnswer
    const versionQuestions: VersionQuestion[] = [];
    const versionAnswers: VersionAnswer[] = [];

    orderedQuestions.forEach((origQ, vIdx) => {
      const versionOrder = vIdx + 1;

      // Handle Multiple Choice options shuffle & answer remapping
      if (origQ.type === 'MULTIPLE_CHOICE' && origQ.options && origQ.options.length > 0) {
        const origOptions = origQ.options.map((opt, oIdx) => ({
          originalIndex: oIdx,
          cleanText: cleanOptionContent(opt),
        }));

        let finalOptionsData = origOptions;
        const allAboveIdx = origOptions.findIndex((item) => isAllOfAboveOption(item.cleanText));

        if (allAboveIdx !== -1 && origOptions.length >= 4) {
          // Quy tắc bắt buộc: "Tất cả phương án trên" LUÔN CỐ ĐỊNH Ở PHƯƠNG ÁN D dù có hoán vị đáp án
          const allAboveItem = origOptions[allAboveIdx];
          const otherOptions = origOptions.filter((_, idx) => idx !== allAboveIdx);
          let shuffledOthers = otherOptions;
          if (config.shuffleOptions && !origQ.optionsShuffleLocked && otherOptions.length > 1) {
            shuffledOthers = shuffleWithSeed(otherOptions, randomFn);
          }
          finalOptionsData = [...shuffledOthers, allAboveItem];
        } else if (config.shuffleOptions && !origQ.optionsShuffleLocked && origOptions.length > 1) {
          finalOptionsData = shuffleWithSeed(origOptions, randomFn);
        }

        const vOptions: VersionOption[] = finalOptionsData.map((item, idx) => ({
          label: OPTION_LABELS[idx] || String(idx + 1),
          text: item.cleanText,
          originalIndex: item.originalIndex,
        }));

        // Determine new correct answer letter:
        const originalAnswerIdx = getOriginalAnswerIndex(origQ.correctAnswer, origQ.options);
        const newAnswerPos = vOptions.findIndex((vo) => vo.originalIndex === originalAnswerIdx);
        const newCorrectLetter =
          newAnswerPos >= 0 ? vOptions[newAnswerPos].label : origQ.correctAnswer;

        versionQuestions.push({
          originalQuestionId: origQ.id,
          versionOrder,
          originalOrder: origQ.order,
          content: origQ.content,
          type: origQ.type,
          level: origQ.level,
          topic: origQ.topic,
          knowledgeUnit: origQ.knowledgeUnit,
          learningOutcome: origQ.learningOutcome,
          score: origQ.score,
          options: vOptions,
          correctAnswer: newCorrectLetter,
          expectedAnswer: newCorrectLetter,
          explanation: origQ.explanation,
          scoringGuide: origQ.scoringGuide,
          textbookEvidence: origQ.textbookEvidence,
          groupId: origQ.groupId,
          keepTogether: origQ.keepTogether,
          shuffleLocked: origQ.shuffleLocked,
        });

        versionAnswers.push({
          originalQuestionId: origQ.id,
          versionQuestionNumber: versionOrder,
          answer: newCorrectLetter,
          score: origQ.score,
          type: origQ.type,
          level: origQ.level,
          explanation: origQ.explanation,
          rubric: origQ.scoringGuide,
        });
      } else if (origQ.type === 'TRUE_FALSE') {
        // True/False
        const statements = (origQ.statements || []).map((s) => ({
          id: s.id,
          label: s.label,
          text: s.text,
          correct: s.correct,
        }));

        const answerSummary = statements.map((s) => `${s.label}) ${s.correct ? 'Đ' : 'S'}`).join('; ');

        versionQuestions.push({
          originalQuestionId: origQ.id,
          versionOrder,
          originalOrder: origQ.order,
          content: origQ.content,
          type: origQ.type,
          level: origQ.level,
          topic: origQ.topic,
          knowledgeUnit: origQ.knowledgeUnit,
          learningOutcome: origQ.learningOutcome,
          score: origQ.score,
          statements,
          correctAnswer: answerSummary,
          expectedAnswer: answerSummary,
          explanation: origQ.explanation,
          scoringGuide: origQ.scoringGuide,
          textbookEvidence: origQ.textbookEvidence,
          groupId: origQ.groupId,
          keepTogether: origQ.keepTogether,
          shuffleLocked: origQ.shuffleLocked,
        });

        versionAnswers.push({
          originalQuestionId: origQ.id,
          versionQuestionNumber: versionOrder,
          answer: answerSummary,
          score: origQ.score,
          type: origQ.type,
          level: origQ.level,
          explanation: origQ.explanation,
          rubric: origQ.scoringGuide,
        });
      } else {
        // Short Answer or Essay
        versionQuestions.push({
          originalQuestionId: origQ.id,
          versionOrder,
          originalOrder: origQ.order,
          content: origQ.content,
          type: origQ.type,
          level: origQ.level,
          topic: origQ.topic,
          knowledgeUnit: origQ.knowledgeUnit,
          learningOutcome: origQ.learningOutcome,
          score: origQ.score,
          correctAnswer: origQ.correctAnswer,
          expectedAnswer: origQ.expectedAnswer || origQ.correctAnswer,
          explanation: origQ.explanation,
          scoringGuide: origQ.scoringGuide,
          textbookEvidence: origQ.textbookEvidence,
          groupId: origQ.groupId,
          keepTogether: origQ.keepTogether,
          shuffleLocked: origQ.shuffleLocked,
        });

        versionAnswers.push({
          originalQuestionId: origQ.id,
          versionQuestionNumber: versionOrder,
          answer: origQ.correctAnswer,
          score: origQ.score,
          type: origQ.type,
          level: origQ.level,
          explanation: origQ.explanation,
          rubric: origQ.scoringGuide,
        });
      }
    });

    return {
      id: `version-${code}-${Date.now()}`,
      code,
      baseExamId: baseQuestions[0]?.matrixReferenceId || 'BASE',
      questions: versionQuestions,
      answerKey: versionAnswers,
      createdAt: new Date().toISOString(),
    };
  });
}

/**
 * Validates a generated ExamVersion against the base exam.
 */
export function validateExamVersion(
  version: ExamVersion,
  baseQuestions: Question[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check question count
  if (version.questions.length !== baseQuestions.length) {
    errors.push(
      `Mã đề ${version.code}: Số câu (${version.questions.length}) không khớp với đề gốc (${baseQuestions.length}).`
    );
  }

  // Check total score
  const totalScore = version.questions.reduce((sum, q) => sum + (Number(q.score) || 0), 0);
  if (Math.abs(totalScore - 10.0) >= 0.001) {
    errors.push(
      `Mã đề ${version.code}: Tổng điểm (${totalScore.toFixed(2)}đ) không bằng 10.0 điểm chuẩn.`
    );
  }

  // Check that all original questions exist
  const versionOrigIds = new Set(version.questions.map((q) => q.originalQuestionId));
  for (const bq of baseQuestions) {
    if (!versionOrigIds.has(bq.id)) {
      errors.push(`Mã đề ${version.code}: Bị thiếu câu hỏi gốc số ${bq.order} (ID: ${bq.id}).`);
    }
  }

  // Check answer remapping
  const mappingVal = validateVersionAnswerMapping(version, baseQuestions);
  if (!mappingVal.valid) {
    errors.push(...mappingVal.errors.map((e) => `Mã đề ${version.code}: ${e}`));
  }

  // Check groups preservation
  const groupIndices: Record<string, number[]> = {};
  version.questions.forEach((q, idx) => {
    if (q.groupId && q.keepTogether) {
      if (!groupIndices[q.groupId]) groupIndices[q.groupId] = [];
      groupIndices[q.groupId].push(idx);
    }
  });

  for (const [gid, indices] of Object.entries(groupIndices)) {
    if (indices.length > 1) {
      // Check indices are contiguous
      for (let i = 0; i < indices.length - 1; i++) {
        if (indices[i + 1] !== indices[i] + 1) {
          errors.push(`Mã đề ${version.code}: Nhóm câu hỏi "${gid}" bị tách rời sau khi đảo.`);
          break;
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates accurate mapping from original correct answer -> shuffled option -> new correct answer.
 */
export function validateVersionAnswerMapping(
  version: ExamVersion,
  baseQuestions: Question[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const vq of version.questions) {
    if (vq.type === 'MULTIPLE_CHOICE' && vq.options && vq.options.length > 0) {
      const bq = baseQuestions.find((q) => q.id === vq.originalQuestionId);
      if (!bq || !bq.options) continue;

      const origAnswerIdx = getOriginalAnswerIndex(bq.correctAnswer, bq.options);
      const origCorrectText = cleanOptionContent(bq.options[origAnswerIdx] || '');

      // In version, find option corresponding to vq.correctAnswer
      const chosenOption = vq.options.find((opt) => opt.label === vq.correctAnswer);
      if (!chosenOption) {
        errors.push(
          `Câu ${vq.versionOrder}: Đáp án mới "${vq.correctAnswer}" không tồn tại trong danh sách phương án đảo.`
        );
        continue;
      }

      if (cleanOptionContent(chosenOption.text) !== origCorrectText) {
        errors.push(
          `Câu ${vq.versionOrder}: Sai lệch đáp án sau khi đảo phương án! Nội dung đáp án gốc là "${origCorrectText}", nhưng mã mới chỉ tới "${chosenOption.text}".`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Build cross-comparison matrix table between versions:
 * Returns row for each original question: { origOrder, origAnswer, codeMappings: { [code]: { newOrder, newAnswer } } }
 */
export interface VersionComparisonRow {
  originalOrder: number;
  originalQuestionId: string;
  originalAnswer: string;
  type: QuestionType;
  mappings: Record<string, { newOrder: number; newAnswer: string }>;
}

export function buildVersionComparisonTable(
  baseQuestions: Question[],
  versions: ExamVersion[]
): VersionComparisonRow[] {
  return baseQuestions.map((bq) => {
    const mappings: Record<string, { newOrder: number; newAnswer: string }> = {};

    for (const v of versions) {
      const vq = v.questions.find((q) => q.originalQuestionId === bq.id);
      if (vq) {
        mappings[v.code] = {
          newOrder: vq.versionOrder,
          newAnswer: vq.correctAnswer,
        };
      }
    }

    return {
      originalOrder: bq.order,
      originalQuestionId: bq.id,
      originalAnswer: bq.correctAnswer,
      type: bq.type,
      mappings,
    };
  });
}
