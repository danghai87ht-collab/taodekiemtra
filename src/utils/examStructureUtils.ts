import { ExamStructure, LevelConfig, CustomStructureTemplate } from '../types/exam';

export type QuestionPartKey = 'multipleChoice' | 'trueFalse' | 'shortAnswer' | 'essay';
export type CognitiveLevelKey = 'recognition' | 'comprehension' | 'application';

const CUSTOM_STRUCTURE_TEMPLATES_KEY = 'cv7991_custom_structure_templates_v1';

/**
 * Lấy thang điểm tối đa của cấu trúc đề (mặc định 10.0 điểm nếu chưa cấu hình thang điểm riêng)
 */
export function getStructureMaxScore(structure?: ExamStructure | null): number {
  const raw = Number(structure?.maxScore);
  return Number.isFinite(raw) && raw > 0 ? Number(raw.toFixed(2)) : 10.0;
}

/**
 * Format số điểm (ví dụ 10 -> "10,0", 20 -> "20,0", 12.5 -> "12,5")
 */
export function formatScoreComma(score: number): string {
  const n = Number(score) || 0;
  return (Math.round(n * 100) / 100 === Math.round(n * 10) / 10 ? n.toFixed(1) : n.toFixed(2)).replace('.', ',');
}

/**
 * Lấy đơn giá điểm/câu mặc định hoặc tùy chỉnh theo từng dạng câu hỏi
 */
export function getPartUnitScore(structure: ExamStructure | undefined, part: QuestionPartKey): number {
  if (structure?.unitScores && typeof structure.unitScores[part] === 'number' && structure.unitScores[part] >= 0) {
    return Number(structure.unitScores[part]);
  }
  const partObj = structure?.[part];
  if (partObj && partObj.questions > 0 && partObj.score > 0) {
    return Number((partObj.score / partObj.questions).toFixed(4));
  }
  switch (part) {
    case 'multipleChoice':
      return 0.25;
    case 'trueFalse':
      return 1.0;
    case 'shortAnswer':
      return 0.5;
    case 'essay':
      return 1.5;
  }
}

/**
 * Kiểm tra một phần câu hỏi có đang bật trong cấu trúc hay không
 */
export function isPartEnabled(structure: ExamStructure | undefined, part: QuestionPartKey): boolean {
  if (structure?.partEnabled && typeof structure.partEnabled[part] === 'boolean') {
    return structure.partEnabled[part];
  }
  return true;
}

/**
 * Danh sách các môn học thường không sử dụng câu hỏi trắc nghiệm dạng trả lời ngắn
 * theo hướng dẫn chuyên môn và Công văn 7991/BGDĐT cấp THCS.
 */
export const SUBJECTS_WITHOUT_SHORT_ANSWER = [
  'Ngữ văn',
  'Lịch sử và Địa lí',
  'Lịch sử (Phân môn)',
  'Địa lí (Phân môn)',
  'Lịch sử',
  'Địa lí',
  'Giáo dục công dân',
  'Ngoại ngữ 1',
  'Nghệ thuật',
  'Giáo dục thể chất',
  'Hoạt động trải nghiệm, hướng nghiệp',
  'Nội dung giáo dục địa phương',
];

export function isSubjectWithoutShortAnswerByDefault(subject: string): boolean {
  if (!subject) return false;
  const sLower = subject.trim().toLowerCase();
  return (
    SUBJECTS_WITHOUT_SHORT_ANSWER.some((s) => s.toLowerCase() === sLower) ||
    sLower.includes('lịch sử') ||
    sLower.includes('địa lí') ||
    sLower.includes('địa lý') ||
    sLower.includes('ngữ văn') ||
    sLower.includes('văn') ||
    sLower.includes('giáo dục công dân') ||
    sLower.includes('gdcd')
  );
}

/**
 * Tính toán lại tổng điểm, tỉ lệ và số câu/lệnh hỏi của cấu trúc đề
 */
export function recalculateExamStructureSummary(structure: ExamStructure): ExamStructure {
  const updated: ExamStructure = JSON.parse(JSON.stringify(structure));
  updated.maxScore = getStructureMaxScore(updated);

  const parts: QuestionPartKey[] = ['multipleChoice', 'trueFalse', 'shortAnswer', 'essay'];
  for (const part of parts) {
    if (updated.partEnabled && updated.partEnabled[part] === false) {
      updated[part] = {
        questions: 0,
        prompts: 0,
        score: 0,
        recognition: { questions: 0, prompts: 0, score: 0 },
        comprehension: { questions: 0, prompts: 0, score: 0 },
        application: { questions: 0, prompts: 0, score: 0 },
      };
    }
  }

  const mcScore = Number(updated.multipleChoice.score) || 0;
  const tfScore = Number(updated.trueFalse.score) || 0;
  const saScore = Number(updated.shortAnswer.score) || 0;
  const essayScore = Number(updated.essay.score) || 0;

  const totalScore = Number((mcScore + tfScore + saScore + essayScore).toFixed(2));

  const totalQuestions =
    (Number(updated.multipleChoice.questions) || 0) +
    (Number(updated.trueFalse.questions) || 0) +
    (Number(updated.shortAnswer.questions) || 0) +
    (Number(updated.essay.questions) || 0);

  const totalPrompts =
    (Number(updated.multipleChoice.prompts) || 0) +
    (Number(updated.trueFalse.prompts) || 0) +
    (Number(updated.shortAnswer.prompts) || 0) +
    (Number(updated.essay.prompts) || 0);

  // Sum scores by cognitive level
  const recScore = Number(
    (
      (Number(updated.multipleChoice.recognition.score) || 0) +
      (Number(updated.trueFalse.recognition.score) || 0) +
      (Number(updated.shortAnswer.recognition.score) || 0) +
      (Number(updated.essay.recognition.score) || 0)
    ).toFixed(2)
  );

  const compScore = Number(
    (
      (Number(updated.multipleChoice.comprehension.score) || 0) +
      (Number(updated.trueFalse.comprehension.score) || 0) +
      (Number(updated.shortAnswer.comprehension.score) || 0) +
      (Number(updated.essay.comprehension.score) || 0)
    ).toFixed(2)
  );

  const appScore = Number(
    (
      (Number(updated.multipleChoice.application.score) || 0) +
      (Number(updated.trueFalse.application.score) || 0) +
      (Number(updated.shortAnswer.application.score) || 0) +
      (Number(updated.essay.application.score) || 0)
    ).toFixed(2)
  );

  let recPercent = totalScore > 0 ? Math.round((recScore / totalScore) * 100) : 0;
  let compPercent = totalScore > 0 ? Math.round((compScore / totalScore) * 100) : 0;
  let appPercent = totalScore > 0 ? Math.round((appScore / totalScore) * 100) : 0;

  // Đảm bảo tổng % bằng đúng 100% khi có làm tròn
  const percentSum = recPercent + compPercent + appPercent;
  if (totalScore > 0 && percentSum !== 100) {
    const diff = 100 - percentSum;
    // Bù vào phần trăm có điểm lớn nhất
    if (compPercent >= recPercent && compPercent >= appPercent) {
      compPercent += diff;
    } else if (recPercent >= appPercent) {
      recPercent += diff;
    } else {
      appPercent += diff;
    }
  }

  updated.summary = {
    totalQuestions,
    totalPrompts,
    totalScore,
    recognitionScore: recScore,
    recognitionPercent: recPercent,
    comprehensionScore: compScore,
    comprehensionPercent: compPercent,
    applicationScore: appScore,
    applicationPercent: appPercent,
  };

  return updated;
}

/**
 * Quy đổi toàn bộ điểm số trong cấu trúc sang thang điểm mới (tùy chọn)
 * giữ nguyên số lượng câu hỏi và tỉ lệ mức độ.
 */
export function applyCustomScaleToStructure(
  structure: ExamStructure,
  newMaxScore: number
): ExamStructure {
  const safeNewMax = Number.isFinite(newMaxScore) && newMaxScore > 0 ? Number(newMaxScore.toFixed(2)) : 10.0;
  const updated: ExamStructure = JSON.parse(JSON.stringify(structure));
  const currentTotal = Number(updated.summary?.totalScore) || getStructureMaxScore(updated) || 10.0;
  const ratio = currentTotal > 0 ? safeNewMax / currentTotal : 1;

  const parts: QuestionPartKey[] = ['multipleChoice', 'trueFalse', 'shortAnswer', 'essay'];
  const levels: CognitiveLevelKey[] = ['recognition', 'comprehension', 'application'];

  let runningTotal = 0;
  const activeParts = parts.filter((p) => (updated[p]?.questions || 0) > 0 || (updated[p]?.score || 0) > 0);

  parts.forEach((p) => {
    const partObj = updated[p];
    if (!partObj) return;
    if (!activeParts.includes(p)) {
      partObj.score = 0;
      levels.forEach((lvl) => {
        partObj[lvl].score = 0;
      });
      return;
    }

    levels.forEach((lvl) => {
      partObj[lvl].score = Number(((partObj[lvl].score || 0) * ratio).toFixed(2));
    });
    const partSum = Number(
      (partObj.recognition.score + partObj.comprehension.score + partObj.application.score).toFixed(2)
    );
    partObj.score = partSum > 0 ? partSum : Number(((partObj.score || 0) * ratio).toFixed(2));
    runningTotal = Number((runningTotal + partObj.score).toFixed(2));
  });

  // Bù sai số làm tròn vào phần lớn nhất đang bật
  const diff = Number((safeNewMax - runningTotal).toFixed(2));
  if (diff !== 0 && activeParts.length > 0) {
    const targetPartKey = activeParts[activeParts.length - 1];
    const targetPart = updated[targetPartKey];
    targetPart.score = Number(Math.max(0, targetPart.score + diff).toFixed(2));
    const maxLvl =
      targetPart.application.score >= targetPart.comprehension.score &&
      targetPart.application.score >= targetPart.recognition.score
        ? 'application'
        : targetPart.comprehension.score >= targetPart.recognition.score
        ? 'comprehension'
        : 'recognition';
    targetPart[maxLvl].score = Number(Math.max(0, targetPart[maxLvl].score + diff).toFixed(2));
  }

  // Cập nhật đơn giá điểm/câu tương ứng
  updated.unitScores = {
    multipleChoice:
      updated.multipleChoice.questions > 0
        ? Number((updated.multipleChoice.score / updated.multipleChoice.questions).toFixed(4))
        : getPartUnitScore(updated, 'multipleChoice'),
    trueFalse:
      updated.trueFalse.questions > 0
        ? Number((updated.trueFalse.score / updated.trueFalse.questions).toFixed(4))
        : getPartUnitScore(updated, 'trueFalse'),
    shortAnswer:
      updated.shortAnswer.questions > 0
        ? Number((updated.shortAnswer.score / updated.shortAnswer.questions).toFixed(4))
        : getPartUnitScore(updated, 'shortAnswer'),
    essay:
      updated.essay.questions > 0
        ? Number((updated.essay.score / updated.essay.questions).toFixed(4))
        : getPartUnitScore(updated, 'essay'),
  };

  updated.maxScore = safeNewMax;
  updated.isCustom = true;

  return recalculateExamStructureSummary(updated);
}

/**
 * Đồng bộ số câu tổng & điểm tổng của một dạng câu hỏi từ 3 mức độ nhận thức
 */
export function syncPartTotalsFromLevels(
  structure: ExamStructure,
  part: QuestionPartKey
): ExamStructure {
  const updated: ExamStructure = JSON.parse(JSON.stringify(structure));
  const p = updated[part];
  const isTF = part === 'trueFalse';
  const mult = isTF ? 4 : 1;

  p.recognition.prompts = p.recognition.questions * mult;
  p.comprehension.prompts = p.comprehension.questions * mult;
  p.application.prompts = p.application.questions * mult;

  p.questions =
    (Number(p.recognition.questions) || 0) +
    (Number(p.comprehension.questions) || 0) +
    (Number(p.application.questions) || 0);
  p.prompts = p.questions * mult;
  p.score = Number(
    (
      (Number(p.recognition.score) || 0) +
      (Number(p.comprehension.score) || 0) +
      (Number(p.application.score) || 0)
    ).toFixed(2)
  );

  if (part === 'shortAnswer') {
    updated.hasNoShortAnswer = p.questions === 0 && p.score === 0;
  }

  return recalculateExamStructureSummary(updated);
}

/**
 * Tính lại điểm các mức độ & điểm phần theo đơn giá điểm/câu (unitScore)
 */
export function applyUnitScoreToPart(
  structure: ExamStructure,
  part: QuestionPartKey,
  unitScore: number
): ExamStructure {
  const updated: ExamStructure = JSON.parse(JSON.stringify(structure));
  const safeUnit = Math.max(0, Number(unitScore) || 0);
  updated.unitScores = {
    multipleChoice: getPartUnitScore(updated, 'multipleChoice'),
    trueFalse: getPartUnitScore(updated, 'trueFalse'),
    shortAnswer: getPartUnitScore(updated, 'shortAnswer'),
    essay: getPartUnitScore(updated, 'essay'),
    [part]: safeUnit,
  };

  const p = updated[part];
  p.recognition.score = Number((p.recognition.questions * safeUnit).toFixed(2));
  p.comprehension.score = Number((p.comprehension.questions * safeUnit).toFixed(2));
  p.application.score = Number((p.application.questions * safeUnit).toFixed(2));

  return syncPartTotalsFromLevels(updated, part);
}

/**
 * Tự động cân bằng điểm các phần đang bật để đạt chính xác thang điểm maxScore
 */
export function autoBalanceCustomStructureToMaxScore(structure: ExamStructure): ExamStructure {
  const updated: ExamStructure = JSON.parse(JSON.stringify(structure));
  const maxScore = getStructureMaxScore(updated);
  const parts: QuestionPartKey[] = ['multipleChoice', 'trueFalse', 'shortAnswer', 'essay'];
  const levels: CognitiveLevelKey[] = ['recognition', 'comprehension', 'application'];

  // Sync each part from levels first
  let working = updated;
  for (const part of parts) {
    working = syncPartTotalsFromLevels(working, part);
  }

  const currentTotal = working.summary.totalScore;
  const activeParts = parts.filter(
    (p) => isPartEnabled(working, p) && working[p].questions > 0
  );

  if (activeParts.length === 0) {
    return recalculateExamStructureSummary(working);
  }

  if (currentTotal <= 0) {
    // Assign equal score per question across active parts
    const totalQ = activeParts.reduce((s, p) => s + working[p].questions, 0);
    const perQ = totalQ > 0 ? Number((maxScore / totalQ).toFixed(2)) : 0;
    activeParts.forEach((p) => {
      levels.forEach((lvl) => {
        working[p][lvl].score = Number((working[p][lvl].questions * perQ).toFixed(2));
      });
      working = syncPartTotalsFromLevels(working, p);
    });
  } else {
    working = applyCustomScaleToStructure(working, maxScore);
  }

  working.maxScore = maxScore;
  return recalculateExamStructureSummary(working);
}

/**
 * Quản lý danh sách mẫu cấu trúc tùy chọn lưu trong localStorage
 */
export function loadCustomStructureTemplates(): CustomStructureTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_STRUCTURE_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomStructureTemplate(
  name: string,
  structure: ExamStructure
): CustomStructureTemplate[] {
  const cleanName = name.trim() || `Cấu trúc riêng (${getStructureMaxScore(structure)}đ)`;
  const list = loadCustomStructureTemplates();
  const clonedStructure: ExamStructure = recalculateExamStructureSummary({
    ...JSON.parse(JSON.stringify(structure)),
    isCustom: true,
    customName: cleanName,
  });

  const newTemplate: CustomStructureTemplate = {
    id: `CST-${Date.now()}`,
    name: cleanName,
    createdAt: new Date().toISOString(),
    structure: clonedStructure,
  };

  const next = [newTemplate, ...list].slice(0, 20);
  try {
    localStorage.setItem(CUSTOM_STRUCTURE_TEMPLATES_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function deleteCustomStructureTemplate(id: string): CustomStructureTemplate[] {
  const next = loadCustomStructureTemplates().filter((t) => t.id !== id);
  try {
    localStorage.setItem(CUSTOM_STRUCTURE_TEMPLATES_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

/**
 * Chuyển toàn bộ câu hỏi và điểm của phần Trả lời ngắn sang phần Đúng/Sai
 * theo quy định của Công văn 7991/BGDĐT.
 */
export function transferShortAnswerToTrueFalse(structure: ExamStructure): ExamStructure {
  const updated: ExamStructure = JSON.parse(JSON.stringify(structure));
  const sa = updated.shortAnswer;

  // Nếu phần Trả lời ngắn đã bằng 0, không cần chuyển
  if (sa.score <= 0 && sa.questions <= 0) {
    updated.hasNoShortAnswer = true;
    return recalculateExamStructureSummary(updated);
  }

  // Sao lưu lại cấu hình Trả lời ngắn trước khi chuyển (để có thể khôi phục lại khi cần)
  updated.savedShortAnswerConfig = JSON.parse(JSON.stringify(sa));

  const saScore = sa.score;
  const saRecScore = sa.recognition.score;
  const saCompScore = sa.comprehension.score;
  const saAppScore = sa.application.score;

  // Tính số câu Đúng/Sai được bổ sung từ điểm Trả lời ngắn
  // Chuẩn CV 7991: 1 câu Đúng/Sai = 1.0 điểm (với 4 lệnh hỏi a, b, c, d)
  // Nếu saScore = 1.0 điểm -> tăng 1 câu Đúng/Sai (4 lệnh hỏi)
  // Nếu saScore = 0.5 điểm -> cộng điểm vào câu Đ/S hiện có hoặc tăng câu tùy chọn
  const additionalTfQuestions = Math.max(1, Math.round(saScore / 1.0));
  const additionalTfPrompts = additionalTfQuestions * 4;

  // Cộng điểm và câu vào Đúng/Sai
  updated.trueFalse.score = Number((updated.trueFalse.score + saScore).toFixed(2));
  updated.trueFalse.questions += additionalTfQuestions;
  updated.trueFalse.prompts += additionalTfPrompts;

  // Phân bổ điểm nhận thức tương ứng từ Trả lời ngắn sang Đúng/Sai
  updated.trueFalse.recognition.score = Number(
    (updated.trueFalse.recognition.score + saRecScore).toFixed(2)
  );
  updated.trueFalse.comprehension.score = Number(
    (updated.trueFalse.comprehension.score + saCompScore).toFixed(2)
  );
  updated.trueFalse.application.score = Number(
    (updated.trueFalse.application.score + saAppScore).toFixed(2)
  );

  // Phân bổ số câu/lệnh hỏi Đúng/Sai theo mức nhận thức tương ứng
  if (saAppScore > 0 && saCompScore <= 0 && saRecScore <= 0) {
    updated.trueFalse.application.questions += additionalTfQuestions;
    updated.trueFalse.application.prompts += additionalTfPrompts;
  } else if (saCompScore > 0) {
    updated.trueFalse.comprehension.questions += additionalTfQuestions;
    updated.trueFalse.comprehension.prompts += additionalTfPrompts;
  } else {
    updated.trueFalse.recognition.questions += additionalTfQuestions;
    updated.trueFalse.recognition.prompts += additionalTfPrompts;
  }

  // Đặt phần Trả lời ngắn về 0
  updated.shortAnswer = {
    questions: 0,
    prompts: 0,
    score: 0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 0, prompts: 0, score: 0 },
    application: { questions: 0, prompts: 0, score: 0 },
  };

  updated.hasNoShortAnswer = true;
  return recalculateExamStructureSummary(updated);
}

/**
 * Khôi phục lại dạng câu hỏi Trả lời ngắn nếu giáo viên muốn dùng lại
 */
export function restoreShortAnswerFromTrueFalse(structure: ExamStructure): ExamStructure {
  const updated: ExamStructure = JSON.parse(JSON.stringify(structure));

  // Nếu có bản sao lưu trước đó thì khôi phục từ bản lưu
  if (updated.savedShortAnswerConfig && updated.savedShortAnswerConfig.score > 0) {
    const backup = updated.savedShortAnswerConfig;
    const restoreScore = backup.score;
    const restoreQuestions = backup.questions;
    const restorePrompts = backup.prompts;

    const tfQuestionsDeduct = Math.max(1, Math.round(restoreScore / 1.0));
    const tfPromptsDeduct = tfQuestionsDeduct * 4;

    updated.trueFalse.score = Number(Math.max(0, updated.trueFalse.score - restoreScore).toFixed(2));
    updated.trueFalse.questions = Math.max(1, updated.trueFalse.questions - tfQuestionsDeduct);
    updated.trueFalse.prompts = Math.max(4, updated.trueFalse.prompts - tfPromptsDeduct);

    updated.trueFalse.recognition.score = Number(
      Math.max(0, updated.trueFalse.recognition.score - backup.recognition.score).toFixed(2)
    );
    updated.trueFalse.comprehension.score = Number(
      Math.max(0, updated.trueFalse.comprehension.score - backup.comprehension.score).toFixed(2)
    );
    updated.trueFalse.application.score = Number(
      Math.max(0, updated.trueFalse.application.score - backup.application.score).toFixed(2)
    );

    if (updated.trueFalse.comprehension.questions >= tfQuestionsDeduct) {
      updated.trueFalse.comprehension.questions -= tfQuestionsDeduct;
      updated.trueFalse.comprehension.prompts -= tfPromptsDeduct;
    } else if (updated.trueFalse.application.questions >= tfQuestionsDeduct) {
      updated.trueFalse.application.questions -= tfQuestionsDeduct;
      updated.trueFalse.application.prompts -= tfPromptsDeduct;
    } else if (updated.trueFalse.recognition.questions >= tfQuestionsDeduct) {
      updated.trueFalse.recognition.questions -= tfQuestionsDeduct;
      updated.trueFalse.recognition.prompts -= tfPromptsDeduct;
    }

    updated.shortAnswer = backup;
  } else {
    // Khôi phục theo cấu hình mẫu tiêu chuẩn: 2 câu ngắn (1.0 điểm: 0.5đ TH, 0.5đ VD)
    const restoreScore = 1.0;
    const tfQuestionsDeduct = 1;
    const tfPromptsDeduct = 4;

    updated.trueFalse.score = Number(Math.max(0, updated.trueFalse.score - restoreScore).toFixed(2));
    updated.trueFalse.questions = Math.max(1, updated.trueFalse.questions - tfQuestionsDeduct);
    updated.trueFalse.prompts = Math.max(4, updated.trueFalse.prompts - tfPromptsDeduct);

    if (updated.trueFalse.comprehension.score >= 0.5) {
      updated.trueFalse.comprehension.score = Number((updated.trueFalse.comprehension.score - 0.5).toFixed(2));
    }
    if (updated.trueFalse.application.score >= 0.5) {
      updated.trueFalse.application.score = Number((updated.trueFalse.application.score - 0.5).toFixed(2));
    } else if (updated.trueFalse.recognition.score >= 0.5) {
      updated.trueFalse.recognition.score = Number((updated.trueFalse.recognition.score - 0.5).toFixed(2));
    }

    if (updated.trueFalse.comprehension.questions >= 1) {
      updated.trueFalse.comprehension.questions -= 1;
      updated.trueFalse.comprehension.prompts -= 4;
    }

    updated.shortAnswer = {
      questions: 2,
      prompts: 2,
      score: 1.0,
      recognition: { questions: 0, prompts: 0, score: 0 },
      comprehension: { questions: 1, prompts: 1, score: 0.5 },
      application: { questions: 1, prompts: 1, score: 0.5 },
    };
  }

  updated.hasNoShortAnswer = false;
  return recalculateExamStructureSummary(updated);
}

// ============================================================================
// CÁC MẪU CẤU TRÚC ĐỀ THEO CÔNG VĂN 7991/BGDĐT
// ============================================================================

/**
 * Mẫu 1: Đầy đủ 4 dạng câu (Áp dụng cho Khoa học tự nhiên, Toán, Tin học có trả lời ngắn)
 * Tổng: 10.0đ (Tỉ lệ 30% NB - 40% TH - 30% VD)
 */
export const PRESET_FULL_4_PARTS: ExamStructure = {
  hasNoShortAnswer: false,
  multipleChoice: {
    questions: 12,
    prompts: 12,
    score: 3.0,
    recognition: { questions: 8, prompts: 8, score: 2.0 },
    comprehension: { questions: 4, prompts: 4, score: 1.0 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  trueFalse: {
    questions: 2,
    prompts: 8,
    score: 2.0,
    recognition: { questions: 1, prompts: 4, score: 1.0 },
    comprehension: { questions: 1, prompts: 4, score: 1.0 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  shortAnswer: {
    questions: 2,
    prompts: 2,
    score: 1.0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 1, prompts: 1, score: 0.5 },
    application: { questions: 1, prompts: 1, score: 0.5 },
  },
  essay: {
    questions: 2,
    prompts: 2,
    score: 4.0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 1, prompts: 1, score: 1.5 },
    application: { questions: 1, prompts: 1, score: 2.5 },
  },
  summary: {
    totalQuestions: 18,
    totalPrompts: 24,
    totalScore: 10.0,
    recognitionScore: 3.0,
    recognitionPercent: 30,
    comprehensionScore: 4.0,
    comprehensionPercent: 40,
    applicationScore: 3.0,
    applicationPercent: 30,
  },
};

/**
 * Mẫu 2: Không có câu hỏi trả lời ngắn - Đã chuyển toàn bộ sang Đúng/Sai theo CV 7991
 * Đúng/Sai tăng từ 2 câu (2.0đ) lên 3 câu (3.0đ - 12 lệnh hỏi)
 * Trả lời ngắn = 0 câu (0.0đ)
 * Tổng: 10.0đ (Tỉ lệ 30% NB - 40% TH - 30% VD bảo toàn tuyệt đối)
 */
export const PRESET_NO_SHORT_ANSWER_CV7991: ExamStructure = {
  hasNoShortAnswer: true,
  savedShortAnswerConfig: {
    questions: 2,
    prompts: 2,
    score: 1.0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 1, prompts: 1, score: 0.5 },
    application: { questions: 1, prompts: 1, score: 0.5 },
  },
  multipleChoice: {
    questions: 12,
    prompts: 12,
    score: 3.0,
    recognition: { questions: 8, prompts: 8, score: 2.0 },
    comprehension: { questions: 4, prompts: 4, score: 1.0 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  trueFalse: {
    questions: 3,
    prompts: 12,
    score: 3.0, // Nhận thêm 1.0đ từ Trả lời ngắn
    recognition: { questions: 1, prompts: 4, score: 1.0 },
    comprehension: { questions: 2, prompts: 8, score: 1.5 }, // 1.0đ + 0.5đ từ SA
    application: { questions: 0, prompts: 0, score: 0.5 }, // 0.5đ từ SA
  },
  shortAnswer: {
    questions: 0,
    prompts: 0,
    score: 0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 0, prompts: 0, score: 0 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  essay: {
    questions: 2,
    prompts: 2,
    score: 4.0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 1, prompts: 1, score: 1.5 },
    application: { questions: 1, prompts: 1, score: 2.5 },
  },
  summary: {
    totalQuestions: 17,
    totalPrompts: 26,
    totalScore: 10.0,
    recognitionScore: 3.0,
    recognitionPercent: 30,
    comprehensionScore: 4.0,
    comprehensionPercent: 40,
    applicationScore: 3.0,
    applicationPercent: 30,
  },
};

/**
 * Mẫu 3: Môn Ngữ văn theo CV 7991 (Không dùng trả lời ngắn)
 * Đọc hiểu: 4.0đ (Nhiều lựa chọn + Đúng/Sai)
 * Viết: 6.0đ (Tự luận)
 * Tổng: 10.0đ (Tỉ lệ 30% NB - 40% TH - 30% VD)
 */
export const PRESET_NGU_VAN_CV7991: ExamStructure = {
  hasNoShortAnswer: true,
  multipleChoice: {
    questions: 8,
    prompts: 8,
    score: 2.0, // 0.25đ/câu
    recognition: { questions: 6, prompts: 6, score: 1.5 },
    comprehension: { questions: 2, prompts: 2, score: 0.5 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  trueFalse: {
    questions: 2,
    prompts: 8,
    score: 2.0, // 1.0đ/câu (4 lệnh hỏi con a,b,c,d)
    recognition: { questions: 1, prompts: 4, score: 1.0 },
    comprehension: { questions: 1, prompts: 4, score: 1.0 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  shortAnswer: {
    questions: 0,
    prompts: 0,
    score: 0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 0, prompts: 0, score: 0 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  essay: {
    questions: 2,
    prompts: 2,
    score: 6.0, // Câu 1 nghị luận xã hội/văn học (2.0đ), Câu 2 bài viết hoàn chỉnh (4.0đ)
    recognition: { questions: 0, prompts: 0, score: 0.5 },
    comprehension: { questions: 1, prompts: 1, score: 2.5 },
    application: { questions: 1, prompts: 1, score: 3.0 },
  },
  summary: {
    totalQuestions: 12,
    totalPrompts: 18,
    totalScore: 10.0,
    recognitionScore: 3.0,
    recognitionPercent: 30,
    comprehensionScore: 4.0,
    comprehensionPercent: 40,
    applicationScore: 3.0,
    applicationPercent: 30,
  },
};

/**
 * Mẫu 4: Môn Lịch sử & Địa lí, GDCD, Ngoại ngữ 1 theo CV 7991 (Không dùng trả lời ngắn)
 * Nhiều lựa chọn: 16 câu (4.0đ)
 * Đúng/Sai: 3 câu (3.0đ - 12 ý)
 * Tự luận: 2 câu (3.0đ)
 * Tổng: 10.0đ (Tỉ lệ 40% NB - 30% TH - 30% VD)
 */
export const PRESET_XA_HOI_CV7991: ExamStructure = {
  hasNoShortAnswer: true,
  multipleChoice: {
    questions: 16,
    prompts: 16,
    score: 4.0,
    recognition: { questions: 12, prompts: 12, score: 3.0 },
    comprehension: { questions: 4, prompts: 4, score: 1.0 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  trueFalse: {
    questions: 3,
    prompts: 12,
    score: 3.0,
    recognition: { questions: 1, prompts: 4, score: 1.0 },
    comprehension: { questions: 1, prompts: 4, score: 1.0 },
    application: { questions: 1, prompts: 4, score: 1.0 },
  },
  shortAnswer: {
    questions: 0,
    prompts: 0,
    score: 0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 0, prompts: 0, score: 0 },
    application: { questions: 0, prompts: 0, score: 0 },
  },
  essay: {
    questions: 2,
    prompts: 2,
    score: 3.0,
    recognition: { questions: 0, prompts: 0, score: 0 },
    comprehension: { questions: 1, prompts: 1, score: 1.0 },
    application: { questions: 1, prompts: 1, score: 2.0 },
  },
  summary: {
    totalQuestions: 21,
    totalPrompts: 30,
    totalScore: 10.0,
    recognitionScore: 4.0,
    recognitionPercent: 40,
    comprehensionScore: 3.0,
    comprehensionPercent: 30,
    applicationScore: 3.0,
    applicationPercent: 30,
  },
};
