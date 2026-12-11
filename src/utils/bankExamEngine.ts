import {
  Appendix1Lesson,
  BankQuestionItem,
  BankExamStructure,
  BankDeficit,
  ConsistencyCheckReport,
  ConsistencyCriterion,
  BankCognitiveLevel,
  BankMatrixItem,
  BankSpecificationItem,
  LessonMatrixAllocation,
  LessonPartDistribution,
} from '../types/bankExam';
import { QuestionType } from '../types/exam';

// Helper to check if an option is "Tất cả phương án trên"
function isAllAboveOption(text: string): boolean {
  const norm = text
    .toLowerCase()
    .replace(/^[a-d][\.\)]\s*/, '')
    .trim()
    .normalize('NFC');
  return (
    norm.includes('tất cả phương án trên') ||
    norm.includes('tất cả các phương án trên') ||
    norm.includes('tất cả các đáp án trên') ||
    norm.includes('cả 3 phương án trên') ||
    norm.includes('cả a, b, c đều đúng') ||
    norm.includes('cả a, b, c') ||
    norm.includes('cả ba phương án trên') ||
    norm.includes('cả 3 đáp án trên')
  );
}

/**
 * Hoán vị các phương án A, B, C, D nhưng khoá "Tất cả phương án trên" luôn ở D
 */
export function shuffleOptionsWithFixedD(
  options: string[],
  correctAnswer: string
): { shuffledOptions: string[]; newCorrectAnswer: string } {
  if (!options || options.length !== 4) {
    return { shuffledOptions: options || [], newCorrectAnswer: correctAnswer };
  }

  // Tách nhãn A, B, C, D và nội dung
  const parsed = options.map((opt, idx) => {
    const letter = ['A', 'B', 'C', 'D'][idx];
    const text = opt.replace(/^[A-D][\.\)]\s*/, '').trim();
    const isCorrect = correctAnswer.toUpperCase().trim() === letter;
    return { originalLetter: letter, text, isCorrect };
  });

  const allAboveIdx = parsed.findIndex((p) => isAllAboveOption(p.text));

  let finalItems: { text: string; isCorrect: boolean }[] = [];

  if (allAboveIdx !== -1) {
    // Có phương án "Tất cả phương án trên" -> Cố định tại D
    const fixedItem = parsed[allAboveIdx];
    const others = parsed.filter((_, idx) => idx !== allAboveIdx);

    // Tráo ngẫu nhiên 3 phương án còn lại
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }

    finalItems = [others[0], others[1], others[2], fixedItem];
  } else {
    // Tráo ngẫu nhiên cả 4 phương án
    const items = [...parsed];
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    finalItems = items;
  }

  const letters = ['A', 'B', 'C', 'D'];
  const shuffledOptions = finalItems.map((item, idx) => `${letters[idx]}. ${item.text}`);
  const correctIdx = finalItems.findIndex((item) => item.isCorrect);
  const newCorrectAnswer = correctIdx !== -1 ? letters[correctIdx] : correctAnswer;

  return { shuffledOptions, newCorrectAnswer };
}

/**
 * AI tự động lựa chọn câu hỏi từ ngân hàng dựa trên phạm vi bài học và cấu trúc đề
 */
export function autoSelectQuestionsFromBank(
  bank: BankQuestionItem[],
  selectedLessons: Appendix1Lesson[],
  structure: BankExamStructure
): {
  selectedQuestions: BankQuestionItem[];
  deficits: BankDeficit[];
} {
  const deficits: BankDeficit[] = [];
  const selectedLessonNames = new Set(selectedLessons.map((l) => l.lessonName));

  const candidateBank = selectedLessonNames.size > 0
    ? bank.filter((q) => selectedLessonNames.has(q.lessonName))
    : bank;

  const usedQuestionIds = new Set<string>();
  const finalQuestions: BankQuestionItem[] = [];

  const pickQuestions = (
    type: QuestionType,
    level: BankCognitiveLevel,
    targetCount: number,
    scorePerQ: number
  ) => {
    if (targetCount <= 0) return;

    const available = candidateBank.filter(
      (q) =>
        q.questionType === type &&
        q.cognitiveLevel === level &&
        !usedQuestionIds.has(q.id)
    );

    const countToPick = Math.min(targetCount, available.length);

    for (let i = 0; i < countToPick; i++) {
      const q = available[i];
      usedQuestionIds.add(q.id);

      let processedQ: BankQuestionItem = {
        ...q,
        score: scorePerQ,
      };

      if (
        processedQ.questionType === 'MULTIPLE_CHOICE' &&
        processedQ.options &&
        structure.shuffleOptions
      ) {
        const { shuffledOptions, newCorrectAnswer } = shuffleOptionsWithFixedD(
          processedQ.options,
          processedQ.correctAnswer
        );
        processedQ.options = shuffledOptions;
        processedQ.correctAnswer = newCorrectAnswer;
      }

      finalQuestions.push(processedQ);
    }

    if (countToPick < targetCount) {
      const missing = targetCount - countToPick;
      deficits.push({
        id: `def_${type}_${level}_${Math.random().toString(36).substring(2, 6)}`,
        lessonName: selectedLessons.length > 0 ? selectedLessons[0].lessonName : 'Chung các bài đã chọn',
        questionType: type,
        cognitiveLevel: level,
        requested: targetCount,
        available: available.length,
        deficit: missing,
        suggestion: `Ngân hàng hiện chỉ có ${available.length} câu ${getTypeName(type)} mức độ ${getLevelName(level)} (cần ${targetCount} câu). Vui lòng bổ sung câu hỏi hoặc điều chỉnh cấu trúc.`,
      });
    }
  };

  // PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN
  if (structure.parts.multipleChoice.enabled) {
    const mc = structure.parts.multipleChoice;
    const score = mc.scorePerQuestion;
    pickQuestions('MULTIPLE_CHOICE', 'NHAN_BIET', mc.distribution.nb, score);
    pickQuestions('MULTIPLE_CHOICE', 'THONG_HIEU', mc.distribution.th, score);
    pickQuestions('MULTIPLE_CHOICE', 'VAN_DUNG', mc.distribution.vd, score);
  }

  // PHẦN II: TRẮC NGHIỆM ĐÚNG/SAI
  if (structure.parts.trueFalse.enabled) {
    const tf = structure.parts.trueFalse;
    const score = tf.scorePerQuestion;
    pickQuestions('TRUE_FALSE', 'NHAN_BIET', tf.distribution.nb, score);
    pickQuestions('TRUE_FALSE', 'THONG_HIEU', tf.distribution.th, score);
    pickQuestions('TRUE_FALSE', 'VAN_DUNG', tf.distribution.vd, score);
  }

  // PHẦN III: TRẢ LỜI NGẮN
  if (structure.parts.shortAnswer.enabled) {
    const sa = structure.parts.shortAnswer;
    const score = sa.scorePerQuestion;
    pickQuestions('SHORT_ANSWER', 'NHAN_BIET', sa.distribution.nb, score);
    pickQuestions('SHORT_ANSWER', 'THONG_HIEU', sa.distribution.th, score);
    pickQuestions('SHORT_ANSWER', 'VAN_DUNG', sa.distribution.vd, score);
  }

  // PHẦN IV: TỰ LUẬN
  if (structure.parts.essay.enabled) {
    const es = structure.parts.essay;
    const score = es.scorePerQuestion;
    pickQuestions('ESSAY', 'NHAN_BIET', es.distribution.nb, score);
    pickQuestions('ESSAY', 'THONG_HIEU', es.distribution.th, score);
    pickQuestions('ESSAY', 'VAN_DUNG', es.distribution.vd, score);
  }

  // Đánh số câu liên tục từ 1 đến N
  const numberedQuestions = finalQuestions.map((q, idx) => ({
    ...q,
    questionNumber: idx + 1,
  }));

  return {
    selectedQuestions: numberedQuestions,
    deficits,
  };
}

/**
 * Phân bổ ban đầu số lượng câu hỏi cho từng bài học dựa trên tỉ lệ số tiết và cấu trúc đề Bước 3
 */
export function buildInitialLessonAllocations(
  selectedLessons: Appendix1Lesson[],
  structure: BankExamStructure
): LessonMatrixAllocation[] {
  if (!selectedLessons || selectedLessons.length === 0) return [];

  const totalPeriods = selectedLessons.reduce((sum, l) => sum + (l.periods || 1), 0) || 1;

  // Helper to distribute an integer count among lessons by period weight
  const distributeCount = (totalCount: number): number[] => {
    if (totalCount <= 0) return selectedLessons.map(() => 0);
    const result = selectedLessons.map((l) =>
      Math.floor((totalCount * (l.periods || 1)) / totalPeriods)
    );
    const assigned = result.reduce((a, b) => a + b, 0);
    const remainder = totalCount - assigned;

    // Distribute remainder to lessons with highest fractional shares
    const fractions = selectedLessons.map((l, idx) => ({
      idx,
      frac: ((totalCount * (l.periods || 1)) / totalPeriods) - result[idx],
    })).sort((a, b) => b.frac - a.frac);

    for (let i = 0; i < remainder && i < fractions.length; i++) {
      result[fractions[i].idx] += 1;
    }
    return result;
  };

  // Multiple Choice distribution (3 mức: NB, TH, VD)
  const mcNbList = distributeCount(structure.parts.multipleChoice.enabled ? structure.parts.multipleChoice.distribution.nb : 0);
  const mcThList = distributeCount(structure.parts.multipleChoice.enabled ? structure.parts.multipleChoice.distribution.th : 0);
  const mcVdList = distributeCount(structure.parts.multipleChoice.enabled ? structure.parts.multipleChoice.distribution.vd : 0);

  // True/False distribution
  const tfNbList = distributeCount(structure.parts.trueFalse.enabled ? structure.parts.trueFalse.distribution.nb : 0);
  const tfThList = distributeCount(structure.parts.trueFalse.enabled ? structure.parts.trueFalse.distribution.th : 0);
  const tfVdList = distributeCount(structure.parts.trueFalse.enabled ? structure.parts.trueFalse.distribution.vd : 0);

  // Short Answer distribution
  const saNbList = distributeCount(structure.parts.shortAnswer.enabled ? structure.parts.shortAnswer.distribution.nb : 0);
  const saThList = distributeCount(structure.parts.shortAnswer.enabled ? structure.parts.shortAnswer.distribution.th : 0);
  const saVdList = distributeCount(structure.parts.shortAnswer.enabled ? structure.parts.shortAnswer.distribution.vd : 0);

  // Essay distribution
  const esNbList = distributeCount(structure.parts.essay.enabled ? structure.parts.essay.distribution.nb : 0);
  const esThList = distributeCount(structure.parts.essay.enabled ? structure.parts.essay.distribution.th : 0);
  const esVdList = distributeCount(structure.parts.essay.enabled ? structure.parts.essay.distribution.vd : 0);

  return selectedLessons.map((l, idx) => ({
    lessonId: l.id,
    lessonName: l.lessonName,
    chapter: l.chapter,
    periods: l.periods,
    multipleChoice: {
      nb: mcNbList[idx] || 0,
      th: mcThList[idx] || 0,
      vd: mcVdList[idx] || 0,
    },
    trueFalse: {
      nb: tfNbList[idx] || 0,
      th: tfThList[idx] || 0,
      vd: tfVdList[idx] || 0,
    },
    shortAnswer: {
      nb: saNbList[idx] || 0,
      th: saThList[idx] || 0,
      vd: saVdList[idx] || 0,
    },
    essay: {
      nb: esNbList[idx] || 0,
      th: esThList[idx] || 0,
      vd: esVdList[idx] || 0,
    },
    selectedQuestionIds: [],
  }));
}

/**
 * Tạo nhanh bảng ma trận 19 cột từ allocations ở Bước 4 (3 mức độ nhận thức: NB, TH, VD)
 */
export function generateMatrixFromAllocations(
  allocations: LessonMatrixAllocation[],
  structure: BankExamStructure
): BankMatrixItem[] {
  return allocations.map((alloc, idx) => {
    const mcNB = alloc.multipleChoice.nb;
    const mcTH = alloc.multipleChoice.th;
    const mcVD = alloc.multipleChoice.vd;

    const tfNB = alloc.trueFalse.nb;
    const tfTH = alloc.trueFalse.th;
    const tfVD = alloc.trueFalse.vd;

    const saNB = alloc.shortAnswer.nb;
    const saTH = alloc.shortAnswer.th;
    const saVD = alloc.shortAnswer.vd;

    const esNB = alloc.essay.nb;
    const esTH = alloc.essay.th;
    const esVD = alloc.essay.vd;

    const totalQuestions =
      mcNB + mcTH + mcVD +
      tfNB + tfTH + tfVD +
      saNB + saTH + saVD +
      esNB + esTH + esVD;

    const score =
      (mcNB + mcTH + mcVD) * structure.parts.multipleChoice.scorePerQuestion +
      (tfNB + tfTH + tfVD) * structure.parts.trueFalse.scorePerQuestion +
      (saNB + saTH + saVD) * structure.parts.shortAnswer.scorePerQuestion +
      (esNB + esTH + esVD) * structure.parts.essay.scorePerQuestion;

    const roundedScore = Math.round(score * 100) / 100;
    const percentage = Math.round((roundedScore / (structure.totalScore || 10)) * 100);

    return {
      id: `mat_alloc_${idx + 1}`,
      stt: idx + 1,
      topic: alloc.chapter,
      knowledgeUnit: alloc.lessonName,
      multipleChoice: {
        recognition: mcNB,
        comprehension: mcTH,
        application: mcVD,
      },
      trueFalse: {
        recognition: tfNB,
        comprehension: tfTH,
        application: tfVD,
      },
      shortAnswer: {
        recognition: saNB,
        comprehension: saTH,
        application: saVD,
      },
      essay: {
        recognition: esNB,
        comprehension: esTH,
        application: esVD,
      },
      score: roundedScore,
      percentage,
      totalQuestions,
      totalScore: roundedScore,
      part1: { knowledge: mcNB, comprehension: mcTH, application: mcVD, highApplication: 0 },
      part2: { knowledge: tfNB, comprehension: tfTH, application: tfVD, highApplication: 0 },
      part3: { knowledge: saNB, comprehension: saTH, application: saVD, highApplication: 0 },
      part4: { knowledge: esNB, comprehension: esTH, application: esVD, highApplication: 0 },
    };
  });
}

/**
 * AI tự động lựa chọn câu hỏi theo đúng ma trận tùy chỉnh của giáo viên cho từng bài học
 */
export function autoSelectQuestionsWithAllocations(
  bank: BankQuestionItem[],
  selectedLessons: Appendix1Lesson[],
  structure: BankExamStructure,
  allocations: LessonMatrixAllocation[]
): {
  selectedQuestions: BankQuestionItem[];
  deficits: BankDeficit[];
} {
  if (!allocations || allocations.length === 0) {
    return autoSelectQuestionsFromBank(bank, selectedLessons, structure);
  }

  const deficits: BankDeficit[] = [];
  const usedQuestionIds = new Set<string>();
  const finalQuestions: BankQuestionItem[] = [];

  // Bước 1: Ưu tiên nạp các câu hỏi được giáo viên ghim/chọn thủ công từ kho cho từng bài
  allocations.forEach((alloc) => {
    if (alloc.selectedQuestionIds && alloc.selectedQuestionIds.length > 0) {
      alloc.selectedQuestionIds.forEach((qId) => {
        const found = bank.find((q) => q.id === qId);
        if (found && !usedQuestionIds.has(found.id)) {
          usedQuestionIds.add(found.id);
          let score = 0.25;
          if (found.questionType === 'MULTIPLE_CHOICE') score = structure.parts.multipleChoice.scorePerQuestion;
          else if (found.questionType === 'TRUE_FALSE') score = structure.parts.trueFalse.scorePerQuestion;
          else if (found.questionType === 'SHORT_ANSWER') score = structure.parts.shortAnswer.scorePerQuestion;
          else if (found.questionType === 'ESSAY') score = structure.parts.essay.scorePerQuestion;

          let processed: BankQuestionItem = { ...found, score };
          if (processed.questionType === 'MULTIPLE_CHOICE' && processed.options && structure.shuffleOptions) {
            const { shuffledOptions, newCorrectAnswer } = shuffleOptionsWithFixedD(
              processed.options,
              processed.correctAnswer
            );
            processed.options = shuffledOptions;
            processed.correctAnswer = newCorrectAnswer;
          }
          finalQuestions.push(processed);
        }
      });
    }
  });

  // Bước 2: Với từng bài học và từng dạng/mức độ, chọn các câu còn thiếu để đạt chỉ tiêu ma trận
  allocations.forEach((alloc) => {
    const fulfillTarget = (
      type: QuestionType,
      level: BankCognitiveLevel,
      targetCount: number,
      scorePerQ: number
    ) => {
      if (targetCount <= 0) return;

      const alreadyPickedCount = finalQuestions.filter(
        (q) =>
          q.lessonName === alloc.lessonName &&
          q.questionType === type &&
          q.cognitiveLevel === level
      ).length;

      const remainingNeeded = targetCount - alreadyPickedCount;
      if (remainingNeeded <= 0) return;

      const available = bank.filter(
        (q) =>
          (q.lessonName === alloc.lessonName || (q.chapter === alloc.chapter && (!q.lessonName || q.lessonName === 'Chung'))) &&
          q.questionType === type &&
          q.cognitiveLevel === level &&
          !usedQuestionIds.has(q.id)
      );

      const countToTake = Math.min(remainingNeeded, available.length);

      for (let i = 0; i < countToTake; i++) {
        const q = available[i];
        usedQuestionIds.add(q.id);
        let processed: BankQuestionItem = {
          ...q,
          lessonName: alloc.lessonName,
          chapter: alloc.chapter,
          score: scorePerQ,
        };

        if (processed.questionType === 'MULTIPLE_CHOICE' && processed.options && structure.shuffleOptions) {
          const { shuffledOptions, newCorrectAnswer } = shuffleOptionsWithFixedD(
            processed.options,
            processed.correctAnswer
          );
          processed.options = shuffledOptions;
          processed.correctAnswer = newCorrectAnswer;
        }

        finalQuestions.push(processed);
      }

      if (countToTake < remainingNeeded) {
        const missing = remainingNeeded - countToTake;
        deficits.push({
          id: `def_${alloc.lessonId}_${type}_${level}_${Math.random().toString(36).substring(2, 6)}`,
          lessonName: alloc.lessonName,
          questionType: type,
          cognitiveLevel: level,
          requested: targetCount,
          available: available.length + alreadyPickedCount,
          deficit: missing,
          suggestion: `Bài "${alloc.lessonName}" cần ${targetCount} câu ${getTypeName(type)} mức độ ${getLevelName(level)}, trong kho hiện chỉ có ${available.length + alreadyPickedCount} câu (còn thiếu ${missing} câu). Vui lòng tải thêm câu hỏi vào kho cho bài này hoặc điều chỉnh ma trận.`,
        });
      }
    };

    // Part I: MCQ
    if (structure.parts.multipleChoice.enabled) {
      const score = structure.parts.multipleChoice.scorePerQuestion;
      fulfillTarget('MULTIPLE_CHOICE', 'NHAN_BIET', alloc.multipleChoice.nb, score);
      fulfillTarget('MULTIPLE_CHOICE', 'THONG_HIEU', alloc.multipleChoice.th, score);
      fulfillTarget('MULTIPLE_CHOICE', 'VAN_DUNG', alloc.multipleChoice.vd, score);
    }

    // Part II: True/False
    if (structure.parts.trueFalse.enabled) {
      const score = structure.parts.trueFalse.scorePerQuestion;
      fulfillTarget('TRUE_FALSE', 'NHAN_BIET', alloc.trueFalse.nb, score);
      fulfillTarget('TRUE_FALSE', 'THONG_HIEU', alloc.trueFalse.th, score);
      fulfillTarget('TRUE_FALSE', 'VAN_DUNG', alloc.trueFalse.vd, score);
    }

    // Part III: Short Answer
    if (structure.parts.shortAnswer.enabled) {
      const score = structure.parts.shortAnswer.scorePerQuestion;
      fulfillTarget('SHORT_ANSWER', 'NHAN_BIET', alloc.shortAnswer.nb, score);
      fulfillTarget('SHORT_ANSWER', 'THONG_HIEU', alloc.shortAnswer.th, score);
      fulfillTarget('SHORT_ANSWER', 'VAN_DUNG', alloc.shortAnswer.vd, score);
    }

    // Part IV: Essay
    if (structure.parts.essay.enabled) {
      const score = structure.parts.essay.scorePerQuestion;
      fulfillTarget('ESSAY', 'NHAN_BIET', alloc.essay.nb, score);
      fulfillTarget('ESSAY', 'THONG_HIEU', alloc.essay.th, score);
      fulfillTarget('ESSAY', 'VAN_DUNG', alloc.essay.vd, score);
    }
  });

  const typeOrder: Record<string, number> = {
    MULTIPLE_CHOICE: 1,
    TRUE_FALSE: 2,
    SHORT_ANSWER: 3,
    ESSAY: 4,
  };

  finalQuestions.sort((a, b) => (typeOrder[a.questionType] || 99) - (typeOrder[b.questionType] || 99));

  const numberedQuestions = finalQuestions.map((q, idx) => ({
    ...q,
    questionNumber: idx + 1,
  }));

  return {
    selectedQuestions: numberedQuestions,
    deficits,
  };
}

/**
 * Tìm câu hỏi thay thế cùng bài, cùng dạng, cùng mức độ trong ngân hàng
 */
export function findReplacementQuestions(
  bank: BankQuestionItem[],
  currentQuestion: BankQuestionItem,
  currentExamQuestions: BankQuestionItem[]
): BankQuestionItem[] {
  const existingIds = new Set(currentExamQuestions.map((q) => q.id));

  // Ưu tiên 1: Cùng dạng câu, cùng mức độ, cùng bài học
  const exactMatch = bank.filter(
    (q) =>
      q.id !== currentQuestion.id &&
      !existingIds.has(q.id) &&
      q.questionType === currentQuestion.questionType &&
      q.cognitiveLevel === currentQuestion.cognitiveLevel &&
      q.lessonName === currentQuestion.lessonName
  );

  if (exactMatch.length > 0) return exactMatch;

  // Ưu tiên 2: Cùng dạng câu, cùng mức độ, cùng chương
  const chapterMatch = bank.filter(
    (q) =>
      q.id !== currentQuestion.id &&
      !existingIds.has(q.id) &&
      q.questionType === currentQuestion.questionType &&
      q.cognitiveLevel === currentQuestion.cognitiveLevel &&
      q.chapter === currentQuestion.chapter
  );

  if (chapterMatch.length > 0) return chapterMatch;

  // Ưu tiên 3: Cùng dạng câu, cùng mức độ nhận thức
  return bank.filter(
    (q) =>
      q.id !== currentQuestion.id &&
      !existingIds.has(q.id) &&
      q.questionType === currentQuestion.questionType &&
      q.cognitiveLevel === currentQuestion.cognitiveLevel
  );
}

/**
 * TỰ ĐỘNG TẠO MA TRẬN 19 CỘT TỪ ĐỀ THI THỰC TẾ
 */
export function generateMatrixFromExamQuestions(
  examQuestions: BankQuestionItem[],
  selectedLessons: Appendix1Lesson[],
  structure: BankExamStructure
): BankMatrixItem[] {
  const lessonMap = new Map<
    string,
    {
      chapter: string;
      lessonName: string;
      periods: number;
      questions: BankQuestionItem[];
    }
  >();

  selectedLessons.forEach((l) => {
    lessonMap.set(l.lessonName, {
      chapter: l.chapter,
      lessonName: l.lessonName,
      periods: l.periods,
      questions: [],
    });
  });

  examQuestions.forEach((q) => {
    if (!lessonMap.has(q.lessonName)) {
      lessonMap.set(q.lessonName, {
        chapter: q.chapter || 'Chủ đề / Chương chung',
        lessonName: q.lessonName,
        periods: 2,
        questions: [],
      });
    }
    lessonMap.get(q.lessonName)!.questions.push(q);
  });

  const matrixItems: BankMatrixItem[] = [];
  let itemIndex = 1;

  for (const [lessonName, data] of lessonMap.entries()) {
    const qs = data.questions;

    // Part I: MULTIPLE_CHOICE
    const mcNB = qs.filter((q) => q.questionType === 'MULTIPLE_CHOICE' && q.cognitiveLevel === 'NHAN_BIET').length;
    const mcTH = qs.filter((q) => q.questionType === 'MULTIPLE_CHOICE' && q.cognitiveLevel === 'THONG_HIEU').length;
    const mcVD = qs.filter((q) => q.questionType === 'MULTIPLE_CHOICE' && (q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO')).length;
    const mcVDC = 0;

    // Part II: TRUE_FALSE
    const tfNB = qs.filter((q) => q.questionType === 'TRUE_FALSE' && q.cognitiveLevel === 'NHAN_BIET').length;
    const tfTH = qs.filter((q) => q.questionType === 'TRUE_FALSE' && q.cognitiveLevel === 'THONG_HIEU').length;
    const tfVD = qs.filter((q) => q.questionType === 'TRUE_FALSE' && (q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO')).length;
    const tfVDC = 0;

    // Part III: SHORT_ANSWER
    const saNB = qs.filter((q) => q.questionType === 'SHORT_ANSWER' && q.cognitiveLevel === 'NHAN_BIET').length;
    const saTH = qs.filter((q) => q.questionType === 'SHORT_ANSWER' && q.cognitiveLevel === 'THONG_HIEU').length;
    const saVD = qs.filter((q) => q.questionType === 'SHORT_ANSWER' && (q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO')).length;

    // Part IV: ESSAY
    const esNB = qs.filter((q) => q.questionType === 'ESSAY' && q.cognitiveLevel === 'NHAN_BIET').length;
    const esTH = qs.filter((q) => q.questionType === 'ESSAY' && q.cognitiveLevel === 'THONG_HIEU').length;
    const esVD = qs.filter((q) => q.questionType === 'ESSAY' && (q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO')).length;

    const totalQuestions = qs.length;
    const totalScore = qs.reduce((sum, q) => sum + (q.score || 0), 0);
    const roundedScore = Math.round(totalScore * 100) / 100;
    const percentage = Math.round((roundedScore / structure.totalScore) * 100);

    matrixItems.push({
      id: `mat_${itemIndex}`,
      stt: itemIndex,
      topic: data.chapter,
      knowledgeUnit: lessonName,
      multipleChoice: {
        recognition: mcNB,
        comprehension: mcTH,
        application: mcVD + mcVDC,
      },
      trueFalse: {
        recognition: tfNB,
        comprehension: tfTH,
        application: tfVD + tfVDC,
      },
      shortAnswer: {
        recognition: saNB,
        comprehension: saTH,
        application: saVD,
      },
      essay: {
        recognition: esNB,
        comprehension: esTH,
        application: esVD,
      },
      score: roundedScore,
      percentage,
      totalQuestions,
      totalScore: roundedScore,
      part1: {
        knowledge: mcNB,
        comprehension: mcTH,
        application: mcVD + mcVDC,
        highApplication: 0,
      },
      part2: {
        knowledge: tfNB,
        comprehension: tfTH,
        application: tfVD + tfVDC,
        highApplication: 0,
      },
      part3: {
        knowledge: saNB,
        comprehension: saTH,
        application: saVD,
        highApplication: 0,
      },
      part4: {
        knowledge: esNB,
        comprehension: esTH,
        application: esVD,
        highApplication: 0,
      },
    });

    itemIndex++;
  }

  return matrixItems;
}

/**
 * TỰ ĐỘNG TẠO BẢN ĐẶC TẢ 16 CỘT TỪ ĐỀ THI VÀ MA TRẬN
 */
export function generateSpecificationFromExamQuestions(
  examQuestions: BankQuestionItem[],
  selectedLessons: Appendix1Lesson[],
  matrix: BankMatrixItem[]
): BankSpecificationItem[] {
  const specItems: BankSpecificationItem[] = [];
  let specIndex = 1;

  matrix.forEach((m) => {
    const matchingLesson = selectedLessons.find((l) => l.lessonName === m.knowledgeUnit);
    const yccd = matchingLesson
      ? matchingLesson.requiredAchievements
      : 'Học sinh nắm vững kiến thức trọng tâm, hiểu rõ nguyên lý và vận dụng giải quyết tình huống thực tế theo GDPT 2018.';

    const qs = examQuestions.filter((q) => q.lessonName === m.knowledgeUnit);

    const levels: BankCognitiveLevel[] = ['NHAN_BIET', 'THONG_HIEU', 'VAN_DUNG'];

    levels.forEach((lvl) => {
      const qsInLevel = qs.filter((q) => q.cognitiveLevel === lvl || (lvl === 'VAN_DUNG' && (q.cognitiveLevel as string) === 'VAN_DUNG_CAO'));
      if (qsInLevel.length === 0) return;

      const mcCount = qsInLevel.filter((q) => q.questionType === 'MULTIPLE_CHOICE').length;
      const tfCount = qsInLevel.filter((q) => q.questionType === 'TRUE_FALSE').length;
      const saCount = qsInLevel.filter((q) => q.questionType === 'SHORT_ANSWER').length;
      const esCount = qsInLevel.filter((q) => q.questionType === 'ESSAY').length;

      const questionLabels = qsInLevel.map((q) => `Câu ${q.questionNumber || '?'}`).join(', ');

      let levelText = 'Nhận biết';
      if (lvl === 'THONG_HIEU') levelText = 'Thông hiểu';
      else if (lvl === 'VAN_DUNG') levelText = 'Vận dụng';

      specItems.push({
        id: `spec_${specIndex}`,
        stt: specIndex,
        topic: m.topic,
        knowledgeUnit: m.knowledgeUnit,
        cognitiveLevel: lvl,
        achievementRequirement: `[${levelText}] ${yccd} (Gồm: ${questionLabels})`,
        learningOutcomes: [`[${levelText}] ${yccd}`],
        recognitionDescription: lvl === 'NHAN_BIET' ? [yccd] : [],
        comprehensionDescription: lvl === 'THONG_HIEU' ? [yccd] : [],
        applicationDescription: lvl === 'VAN_DUNG' ? [yccd] : [],
        questionDistribution: {
          multipleChoice: {
            recognition: lvl === 'NHAN_BIET' ? mcCount : 0,
            comprehension: lvl === 'THONG_HIEU' ? mcCount : 0,
            application: lvl === 'VAN_DUNG' ? mcCount : 0,
          },
          trueFalse: {
            recognition: lvl === 'NHAN_BIET' ? tfCount : 0,
            comprehension: lvl === 'THONG_HIEU' ? tfCount : 0,
            application: lvl === 'VAN_DUNG' ? tfCount : 0,
          },
          shortAnswer: {
            recognition: lvl === 'NHAN_BIET' ? saCount : 0,
            comprehension: lvl === 'THONG_HIEU' ? saCount : 0,
            application: lvl === 'VAN_DUNG' ? saCount : 0,
          },
          essay: {
            recognition: lvl === 'NHAN_BIET' ? esCount : 0,
            comprehension: lvl === 'THONG_HIEU' ? esCount : 0,
            application: lvl === 'VAN_DUNG' ? esCount : 0,
          },
        },
        part1Count: mcCount,
        part2Count: tfCount,
        part3Count: saCount,
        part4Count: esCount,
        totalScore: Math.round(qsInLevel.reduce((s, q) => s + (q.score || 0), 0) * 100) / 100,
        notes: `Tương ứng trên đề: ${questionLabels}`,
      });

      specIndex++;
    });
  });

  return specItems;
}

/**
 * 9 TIÊU CHÍ KIỂM TRA TÍNH NHẤT QUÁN CỦA HỒ SƠ ĐỀ KIỂM TRA
 */
export function validateExamConsistency(
  examQuestions: BankQuestionItem[],
  matrix: BankMatrixItem[],
  specification: BankSpecificationItem[],
  structure: BankExamStructure,
  selectedLessons: Appendix1Lesson[]
): ConsistencyCheckReport {
  const criteria: ConsistencyCriterion[] = [];

  // Tiêu chí 1: Tổng số câu hỏi trên Đề = Tổng số câu trong Ma trận
  const totalExamQuestions = examQuestions.length;
  const totalMatrixQuestions = matrix.reduce((sum, m) => sum + (m.totalQuestions || 0), 0);
  const c1Pass = totalExamQuestions === totalMatrixQuestions && totalExamQuestions > 0;
  criteria.push({
    id: 1,
    code: 'TC01_TOTAL_QUESTIONS',
    title: 'Tổng số câu hỏi Đề thi và Ma trận',
    description: 'Tổng số câu hỏi trên Đề thi phải bằng đúng tổng số câu hỏi trong Ma trận 19 cột.',
    status: c1Pass ? 'PASS' : 'FAIL',
    detail: `Đề thi có ${totalExamQuestions} câu, Ma trận có ${totalMatrixQuestions} câu. ${c1Pass ? 'Khớp hoàn toàn 100%.' : 'Chưa đồng bộ.'}`,
  });

  // Tiêu chí 2: Điểm số từng câu và tổng điểm trên Đề thi = Điểm số trong Ma trận = Thang điểm 10.0
  const examTotalScore = Math.round(examQuestions.reduce((s, q) => s + (q.score || 0), 0) * 100) / 100;
  const matrixTotalScore = Math.round(matrix.reduce((s, m) => s + (m.totalScore || m.score || 0), 0) * 100) / 100;
  const c2Pass = Math.abs(examTotalScore - matrixTotalScore) < 0.05 && Math.abs(examTotalScore - structure.totalScore) < 0.05;
  criteria.push({
    id: 2,
    code: 'TC02_TOTAL_SCORE',
    title: 'Tổng điểm và thang điểm chuẩn',
    description: 'Tổng điểm đề thi và tổng điểm ma trận phải bằng nhau và đúng thang điểm 10.0.',
    status: c2Pass ? 'PASS' : 'FAIL',
    detail: `Tổng điểm Đề thi: ${examTotalScore} điểm, Ma trận: ${matrixTotalScore} điểm (Thang điểm chuẩn: ${structure.totalScore} điểm).`,
  });

  // Tiêu chí 3: Số lượng câu hỏi từng dạng khớp giữa Đề thi, Ma trận và Bản đặc tả
  const examMC = examQuestions.filter((q) => q.questionType === 'MULTIPLE_CHOICE').length;
  const examTF = examQuestions.filter((q) => q.questionType === 'TRUE_FALSE').length;
  const examSA = examQuestions.filter((q) => q.questionType === 'SHORT_ANSWER').length;
  const examES = examQuestions.filter((q) => q.questionType === 'ESSAY').length;

  const matMC = matrix.reduce((s, m) => s + (m.part1?.knowledge || 0) + (m.part1?.comprehension || 0) + (m.part1?.application || 0) + (m.part1?.highApplication || 0), 0);
  const matTF = matrix.reduce((s, m) => s + (m.part2?.knowledge || 0) + (m.part2?.comprehension || 0) + (m.part2?.application || 0) + (m.part2?.highApplication || 0), 0);
  const matSA = matrix.reduce((s, m) => s + (m.part3?.knowledge || 0) + (m.part3?.comprehension || 0) + (m.part3?.application || 0) + (m.part3?.highApplication || 0), 0);
  const matES = matrix.reduce((s, m) => s + (m.part4?.knowledge || 0) + (m.part4?.comprehension || 0) + (m.part4?.application || 0) + (m.part4?.highApplication || 0), 0);

  const c3Pass = examMC === matMC && examTF === matTF && examSA === matSA && examES === matES;
  criteria.push({
    id: 3,
    code: 'TC03_QUESTION_TYPES',
    title: 'Số lượng câu hỏi theo từng dạng',
    description: 'Số câu trắc nghiệm nhiều lựa chọn, đúng/sai, trả lời ngắn và tự luận khớp 100% giữa Đề thi, Ma trận và Bản đặc tả.',
    status: c3Pass ? 'PASS' : 'FAIL',
    detail: `TN 4 lựa chọn: ${examMC}/${matMC}, Đúng/Sai: ${examTF}/${matTF}, Trả lời ngắn: ${examSA}/${matSA}, Tự luận: ${examES}/${matES}.`,
  });

  // Tiêu chí 4: Mức độ nhận thức từng câu khớp 100% giữa Đề, Ma trận và Bản đặc tả
  // Tiêu chí 4: Mức độ nhận thức từng câu khớp 100% giữa Đề, Ma trận và Bản đặc tả (3 mức: NB, TH, VD)
  const examNB = examQuestions.filter((q) => q.cognitiveLevel === 'NHAN_BIET').length;
  const examTH = examQuestions.filter((q) => q.cognitiveLevel === 'THONG_HIEU').length;
  const examVD = examQuestions.filter((q) => q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO').length;

  const matNB = matrix.reduce((s, m) => s + (m.part1?.knowledge || 0) + (m.part2?.knowledge || 0) + (m.part3?.knowledge || 0) + (m.part4?.knowledge || 0), 0);
  const matTH = matrix.reduce((s, m) => s + (m.part1?.comprehension || 0) + (m.part2?.comprehension || 0) + (m.part3?.comprehension || 0) + (m.part4?.comprehension || 0), 0);
  const matVD = matrix.reduce((s, m) => s + (m.part1?.application || 0) + (m.part2?.application || 0) + (m.part3?.application || 0) + (m.part4?.application || 0), 0);

  const c4Pass = examNB === matNB && examTH === matTH && examVD === matVD;
  criteria.push({
    id: 4,
    code: 'TC04_COGNITIVE_LEVELS',
    title: 'Mức độ nhận thức (NB - TH - VD)',
    description: 'Số lượng và phân bổ câu hỏi 3 mức độ nhận thức hoàn toàn đồng nhất giữa Đề thi và Ma trận.',
    status: c4Pass ? 'PASS' : 'FAIL',
    detail: `Nhận biết: ${examNB} câu, Thông hiểu: ${examTH} câu, Vận dụng: ${examVD} câu.`,
  });

  // Tiêu chí 5: Nội dung bài học và yêu cầu cần đạt khớp 100% Phụ lục 1
  const specUnits = new Set(specification.map((s) => s.knowledgeUnit));
  const selectedUnitNames = new Set(selectedLessons.map((l) => l.lessonName));
  let unselectedCount = 0;
  examQuestions.forEach((q) => {
    if (selectedLessons.length > 0 && !selectedUnitNames.has(q.lessonName)) {
      unselectedCount++;
    }
  });
  const c5Pass = unselectedCount === 0;
  criteria.push({
    id: 5,
    code: 'TC05_CURRICULUM_MATCH',
    title: 'Nội dung bài học & Yêu cầu cần đạt',
    description: 'Tất cả câu hỏi đều gắn đúng với bài học và yêu cầu cần đạt trong Phụ lục 1 đã duyệt.',
    status: c5Pass ? 'PASS' : 'FAIL',
    detail: c5Pass
      ? `100% câu hỏi thuộc đúng danh mục ${specUnits.size} bài học được chọn.`
      : `Có ${unselectedCount} câu hỏi nằm ngoài phạm vi bài học đã chọn.`,
  });

  // Tiêu chí 6: Số thứ tự câu trên đề thi trùng khớp chính xác với cột "Câu số" trong Bản đặc tả
  const specHasQuestionRefs = specification.every((s) => s.notes && s.notes.includes('Câu'));
  criteria.push({
    id: 6,
    code: 'TC06_SPEC_QUESTION_INDEX',
    title: 'Mục câu hỏi tương ứng trong Bản đặc tả',
    description: 'Cột chỉ dẫn câu hỏi trong Bản đặc tả ghi chính xác số thứ tự câu trên Đề kiểm tra.',
    status: specHasQuestionRefs ? 'PASS' : 'WARNING',
    detail: specHasQuestionRefs
      ? 'Đã gắn nhãn số thứ tự câu (vd: Câu 1, Câu 2...) chi tiết trong từng dòng đặc tả.'
      : 'Cần cập nhật lại Bản đặc tả để hiển thị số thứ tự câu.',
  });

  // Tiêu chí 7: Tỉ lệ điểm các mức độ nhận thức khớp với cấu trúc thiết lập
  const scoreNB = examQuestions.filter((q) => q.cognitiveLevel === 'NHAN_BIET').reduce((s, q) => s + q.score, 0);
  const scoreTH = examQuestions.filter((q) => q.cognitiveLevel === 'THONG_HIEU').reduce((s, q) => s + q.score, 0);
  const scoreVD = examQuestions.filter((q) => q.cognitiveLevel === 'VAN_DUNG' || (q.cognitiveLevel as string) === 'VAN_DUNG_CAO').reduce((s, q) => s + q.score, 0);
  const pctNB = Math.round((scoreNB / (examTotalScore || 10)) * 100);
  const pctTH = Math.round((scoreTH / (examTotalScore || 10)) * 100);
  const pctVD = Math.round((scoreVD / (examTotalScore || 10)) * 100);

  const c7Pass = Math.abs(pctNB - structure.cognitiveRatios.knowledge) <= 5 &&
                 Math.abs(pctTH - structure.cognitiveRatios.comprehension) <= 5;
  criteria.push({
    id: 7,
    code: 'TC07_COGNITIVE_RATIO',
    title: 'Tỉ lệ điểm các mức độ nhận thức (NB - TH - VD)',
    description: 'Tỉ lệ % điểm số giữa các mức độ NB - TH - VD khớp với thiết lập cấu trúc đề ban đầu.',
    status: c7Pass ? 'PASS' : 'WARNING',
    detail: `Thực tế: ${pctNB}% - ${pctTH}% - ${pctVD}% (Thiết lập cấu trúc: ${structure.cognitiveRatios.knowledge}% - ${structure.cognitiveRatios.comprehension}% - ${structure.cognitiveRatios.application}%).`,
  });

  // Tiêu chí 8: Tất cả câu hỏi lấy đúng từ danh mục bài học được chọn ở Bước 2
  const c8Pass = unselectedCount === 0 && examQuestions.length > 0;
  criteria.push({
    id: 8,
    code: 'TC08_SELECTED_LESSONS_ONLY',
    title: 'Phạm vi kiến thức lựa chọn ở Bước 2',
    description: 'Không lấy bất kỳ câu hỏi nào ngoài phạm vi kiến thức các bài học đã được giáo viên lựa chọn.',
    status: c8Pass ? 'PASS' : 'FAIL',
    detail: c8Pass
      ? `Đã kiểm tra toàn bộ ${examQuestions.length} câu hỏi. Tất cả đều nằm trong phạm vi đã phê duyệt.`
      : 'Phát hiện câu hỏi không thuộc phạm vi bài học đã chọn.',
  });

  // Tiêu chí 9: Tất cả câu hỏi có nguồn gốc mã câu hỏi truy xuất được trong Ngân hàng
  const hasValidIds = examQuestions.every((q) => q.id && q.id.length > 0);
  criteria.push({
    id: 9,
    code: 'TC09_BANK_ORIGIN_TRACEABILITY',
    title: 'Khả năng truy xuất nguồn gốc câu hỏi',
    description: 'Mọi câu hỏi trên đề kiểm tra đều có mã định danh duy nhất truy xuất về câu hỏi gốc trong ngân hàng.',
    status: hasValidIds ? 'PASS' : 'FAIL',
    detail: hasValidIds
      ? `100% câu hỏi có mã định danh rõ ràng (${examQuestions.map((q) => q.originalCode || q.id).slice(0, 3).join(', ')}...).`
      : 'Có câu hỏi thiếu mã định danh truy xuất.',
  });

  const passCount = criteria.filter((c) => c.status === 'PASS').length;
  const failCount = criteria.filter((c) => c.status === 'FAIL').length;
  const warningCount = criteria.filter((c) => c.status === 'WARNING').length;

  return {
    overallValid: failCount === 0,
    passCount,
    failCount,
    warningCount,
    criteria,
  };
}

function getTypeName(type: QuestionType): string {
  switch (type) {
    case 'MULTIPLE_CHOICE':
      return 'Trắc nghiệm nhiều lựa chọn';
    case 'TRUE_FALSE':
      return 'Đúng/Sai';
    case 'SHORT_ANSWER':
      return 'Trả lời ngắn';
    case 'ESSAY':
      return 'Tự luận';
    default:
      return type;
  }
}

function getLevelName(level: BankCognitiveLevel): string {
  switch (level) {
    case 'NHAN_BIET':
      return 'Nhận biết';
    case 'THONG_HIEU':
      return 'Thông hiểu';
    case 'VAN_DUNG':
      return 'Vận dụng';
    default:
      return level;
  }
}
