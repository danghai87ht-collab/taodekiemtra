import {
  ExamStructure,
  KnowledgeItem,
  KnowledgeQuestionAllocation,
  CognitiveQuestionCount,
  MatrixItem,
} from '../types/exam';
import {
  QuestionPartKey,
  CognitiveLevelKey,
  getPartUnitScore,
  getStructureMaxScore,
} from './examStructureUtils';

export const QUESTION_PARTS: { key: QuestionPartKey; label: string; shortLabel: string }[] = [
  { key: 'multipleChoice', label: 'Trắc nghiệm nhiều lựa chọn', shortLabel: 'TNKQ' },
  { key: 'trueFalse', label: 'Trắc nghiệm Đúng/Sai', shortLabel: 'Đ/S' },
  { key: 'shortAnswer', label: 'Trả lời ngắn', shortLabel: 'TL ngắn' },
  { key: 'essay', label: 'Tự luận', shortLabel: 'Tự luận' },
];

export const COGNITIVE_LEVELS: { key: CognitiveLevelKey; label: string; shortLabel: string }[] = [
  { key: 'recognition', label: 'Nhận biết', shortLabel: 'NB' },
  { key: 'comprehension', label: 'Thông hiểu', shortLabel: 'TH' },
  { key: 'application', label: 'Vận dụng', shortLabel: 'VD' },
];

export function createEmptyCognitiveCount(): CognitiveQuestionCount {
  return { recognition: 0, comprehension: 0, application: 0 };
}

export function createEmptyAllocation(): KnowledgeQuestionAllocation {
  return {
    multipleChoice: createEmptyCognitiveCount(),
    trueFalse: createEmptyCognitiveCount(),
    shortAnswer: createEmptyCognitiveCount(),
    essay: createEmptyCognitiveCount(),
  };
}

export function normalizeAllocation(
  alloc?: Partial<KnowledgeQuestionAllocation> | null
): KnowledgeQuestionAllocation {
  return {
    multipleChoice: {
      recognition: Math.max(0, Math.floor(Number(alloc?.multipleChoice?.recognition) || 0)),
      comprehension: Math.max(0, Math.floor(Number(alloc?.multipleChoice?.comprehension) || 0)),
      application: Math.max(0, Math.floor(Number(alloc?.multipleChoice?.application) || 0)),
    },
    trueFalse: {
      recognition: Math.max(0, Math.floor(Number(alloc?.trueFalse?.recognition) || 0)),
      comprehension: Math.max(0, Math.floor(Number(alloc?.trueFalse?.comprehension) || 0)),
      application: Math.max(0, Math.floor(Number(alloc?.trueFalse?.application) || 0)),
    },
    shortAnswer: {
      recognition: Math.max(0, Math.floor(Number(alloc?.shortAnswer?.recognition) || 0)),
      comprehension: Math.max(0, Math.floor(Number(alloc?.shortAnswer?.comprehension) || 0)),
      application: Math.max(0, Math.floor(Number(alloc?.shortAnswer?.application) || 0)),
    },
    essay: {
      recognition: Math.max(0, Math.floor(Number(alloc?.essay?.recognition) || 0)),
      comprehension: Math.max(0, Math.floor(Number(alloc?.essay?.comprehension) || 0)),
      application: Math.max(0, Math.floor(Number(alloc?.essay?.application) || 0)),
    },
  };
}

export function getStructureTargetAllocation(structure: ExamStructure): KnowledgeQuestionAllocation {
  return {
    multipleChoice: {
      recognition: Math.max(0, Math.floor(Number(structure.multipleChoice?.recognition?.questions) || 0)),
      comprehension: Math.max(0, Math.floor(Number(structure.multipleChoice?.comprehension?.questions) || 0)),
      application: Math.max(0, Math.floor(Number(structure.multipleChoice?.application?.questions) || 0)),
    },
    trueFalse: {
      recognition: Math.max(0, Math.floor(Number(structure.trueFalse?.recognition?.questions) || 0)),
      comprehension: Math.max(0, Math.floor(Number(structure.trueFalse?.comprehension?.questions) || 0)),
      application: Math.max(0, Math.floor(Number(structure.trueFalse?.application?.questions) || 0)),
    },
    shortAnswer: {
      recognition: Math.max(0, Math.floor(Number(structure.shortAnswer?.recognition?.questions) || 0)),
      comprehension: Math.max(0, Math.floor(Number(structure.shortAnswer?.comprehension?.questions) || 0)),
      application: Math.max(0, Math.floor(Number(structure.shortAnswer?.application?.questions) || 0)),
    },
    essay: {
      recognition: Math.max(0, Math.floor(Number(structure.essay?.recognition?.questions) || 0)),
      comprehension: Math.max(0, Math.floor(Number(structure.essay?.comprehension?.questions) || 0)),
      application: Math.max(0, Math.floor(Number(structure.essay?.application?.questions) || 0)),
    },
  };
}

export function sumAllocationTotals(alloc?: KnowledgeQuestionAllocation | null) {
  const norm = normalizeAllocation(alloc);
  const byPart = {
    multipleChoice:
      norm.multipleChoice.recognition +
      norm.multipleChoice.comprehension +
      norm.multipleChoice.application,
    trueFalse:
      norm.trueFalse.recognition + norm.trueFalse.comprehension + norm.trueFalse.application,
    shortAnswer:
      norm.shortAnswer.recognition + norm.shortAnswer.comprehension + norm.shortAnswer.application,
    essay: norm.essay.recognition + norm.essay.comprehension + norm.essay.application,
  };
  const byLevel = {
    recognition:
      norm.multipleChoice.recognition +
      norm.trueFalse.recognition +
      norm.shortAnswer.recognition +
      norm.essay.recognition,
    comprehension:
      norm.multipleChoice.comprehension +
      norm.trueFalse.comprehension +
      norm.shortAnswer.comprehension +
      norm.essay.comprehension,
    application:
      norm.multipleChoice.application +
      norm.trueFalse.application +
      norm.shortAnswer.application +
      norm.essay.application,
  };
  const total = byPart.multipleChoice + byPart.trueFalse + byPart.shortAnswer + byPart.essay;
  return { byPart, byLevel, total };
}

export function sumKnowledgeAllocations(items: KnowledgeItem[]): KnowledgeQuestionAllocation {
  const sum = createEmptyAllocation();
  for (const item of items) {
    if (!item.selected) continue;
    const norm = normalizeAllocation(item.questionAllocation);
    for (const part of QUESTION_PARTS) {
      for (const lvl of COGNITIVE_LEVELS) {
        sum[part.key][lvl.key] += norm[part.key][lvl.key];
      }
    }
  }
  return sum;
}

export function estimateAllocationScore(
  alloc: KnowledgeQuestionAllocation,
  structure: ExamStructure
): number {
  const totals = sumAllocationTotals(alloc);
  const mcUnit = getPartUnitScore(structure, 'multipleChoice');
  const tfUnit = getPartUnitScore(structure, 'trueFalse');
  const saUnit = getPartUnitScore(structure, 'shortAnswer');
  const esUnit = getPartUnitScore(structure, 'essay');
  const raw =
    totals.byPart.multipleChoice * mcUnit +
    totals.byPart.trueFalse * tfUnit +
    totals.byPart.shortAnswer * saUnit +
    totals.byPart.essay * esUnit;
  return Number(raw.toFixed(2));
}

export interface AllocationCellDiff {
  part: QuestionPartKey;
  partLabel: string;
  level: CognitiveLevelKey;
  levelLabel: string;
  target: number;
  allocated: number;
  delta: number; // allocated - target
}

export interface AllocationComparisonResult {
  matches: boolean;
  selectedCount: number;
  hasAnyAllocated: boolean;
  targetTotal: number;
  allocatedTotal: number;
  targetAlloc: KnowledgeQuestionAllocation;
  currentAlloc: KnowledgeQuestionAllocation;
  targetPartTotals: Record<QuestionPartKey, number>;
  currentPartTotals: Record<QuestionPartKey, number>;
  targetLevelTotals: Record<CognitiveLevelKey, number>;
  currentLevelTotals: Record<CognitiveLevelKey, number>;
  diffs: AllocationCellDiff[];
  partLevelMismatches: string[];
  hasPartMismatchOnly: boolean;
}

export function compareAllocationWithStructure(
  items: KnowledgeItem[],
  structure: ExamStructure
): AllocationComparisonResult {
  const selectedItems = items.filter((k) => k.selected);
  const targetAlloc = getStructureTargetAllocation(structure);
  const currentAlloc = sumKnowledgeAllocations(items);

  const targetSummary = sumAllocationTotals(targetAlloc);
  const currentSummary = sumAllocationTotals(currentAlloc);

  // Also check top-level structure part totals in case user only changed top-level `questions`
  const targetPartTotals: Record<QuestionPartKey, number> = {
    multipleChoice: Number(structure.multipleChoice?.questions) || 0,
    trueFalse: Number(structure.trueFalse?.questions) || 0,
    shortAnswer: Number(structure.shortAnswer?.questions) || 0,
    essay: Number(structure.essay?.questions) || 0,
  };
  const targetTotalFromParts =
    targetPartTotals.multipleChoice +
    targetPartTotals.trueFalse +
    targetPartTotals.shortAnswer +
    targetPartTotals.essay;

  const diffs: AllocationCellDiff[] = [];
  for (const p of QUESTION_PARTS) {
    for (const lvl of COGNITIVE_LEVELS) {
      const target = targetAlloc[p.key][lvl.key];
      const allocated = currentAlloc[p.key][lvl.key];
      if (target !== allocated) {
        diffs.push({
          part: p.key,
          partLabel: p.shortLabel,
          level: lvl.key,
          levelLabel: lvl.shortLabel,
          target,
          allocated,
          delta: allocated - target,
        });
      }
    }
  }

  const partLevelMismatches: string[] = [];
  for (const p of QUESTION_PARTS) {
    if (currentSummary.byPart[p.key] !== targetPartTotals[p.key]) {
      partLevelMismatches.push(
        `${p.shortLabel}: ${currentSummary.byPart[p.key]}/${targetPartTotals[p.key]} câu`
      );
    }
  }

  const matches =
    selectedItems.length > 0 &&
    diffs.length === 0 &&
    partLevelMismatches.length === 0 &&
    currentSummary.total === targetTotalFromParts;

  return {
    matches,
    selectedCount: selectedItems.length,
    hasAnyAllocated: currentSummary.total > 0,
    targetTotal: targetTotalFromParts,
    allocatedTotal: currentSummary.total,
    targetAlloc,
    currentAlloc,
    targetPartTotals,
    currentPartTotals: currentSummary.byPart,
    targetLevelTotals: targetSummary.byLevel,
    currentLevelTotals: currentSummary.byLevel,
    diffs,
    partLevelMismatches,
    hasPartMismatchOnly: diffs.length === 0 && partLevelMismatches.length > 0,
  };
}

/**
 * Chia một số nguyên `total` cho `weights.length` phần tử theo phương pháp số dư lớn nhất (Hamilton),
 * đảm bảo tổng kết quả luôn bằng chính xác `total`.
 */
function distributeIntegerByWeights(total: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0 || total <= 0) return new Array(n).fill(0);

  const safeWeights = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 1));
  const sumW = safeWeights.reduce((a, b) => a + b, 0) || n;

  const exact = safeWeights.map((w) => (total * w) / sumW);
  const floors = exact.map((val) => Math.floor(val));
  let remainder = total - floors.reduce((a, b) => a + b, 0);

  const remainders = exact
    .map((val, idx) => ({ idx, rem: val - floors[idx], weight: safeWeights[idx] }))
    .sort((a, b) => (b.rem !== a.rem ? b.rem - a.rem : b.weight - a.weight));

  for (let i = 0; i < remainder; i++) {
    floors[remainders[i % n].idx] += 1;
  }

  return floors;
}

/**
 * Đồng bộ cấu trúc mục tiêu để đảm bảo 3 mức độ trong structure khớp tổng câu từng dạng
 */
function resolveTargetAllocationForDistribution(
  structure: ExamStructure
): KnowledgeQuestionAllocation {
  const target = getStructureTargetAllocation(structure);
  for (const p of QUESTION_PARTS) {
    const partTargetTotal = Math.max(0, Math.floor(Number(structure[p.key]?.questions) || 0));
    const levelSum = target[p.key].recognition + target[p.key].comprehension + target[p.key].application;
    if (levelSum !== partTargetTotal) {
      const diff = partTargetTotal - levelSum;
      if (diff > 0) {
        if (p.key === 'multipleChoice') target[p.key].recognition += diff;
        else if (p.key === 'essay') target[p.key].application += diff;
        else target[p.key].comprehension += diff;
      } else {
        let toRemove = -diff;
        for (const lvl of ['application', 'comprehension', 'recognition'] as CognitiveLevelKey[]) {
          const take = Math.min(toRemove, target[p.key][lvl]);
          target[p.key][lvl] -= take;
          toRemove -= take;
        }
      }
    }
  }
  return target;
}

/**
 * Tự động phân bổ số câu hỏi từ Ma trận Bước 2 xuống các bài học được chọn ở Bước 3
 * theo tỷ lệ số tiết ('byPeriods') hoặc chia đều ('even').
 * Đảm bảo tổng số câu mọi dạng & mọi mức độ khớp 100% cấu trúc Ma trận.
 */
export function distributeAllocationToKnowledge(
  items: KnowledgeItem[],
  structure: ExamStructure,
  mode: 'byPeriods' | 'even' = 'byPeriods'
): KnowledgeItem[] {
  const selectedIndices: number[] = [];
  items.forEach((item, idx) => {
    if (item.selected) selectedIndices.push(idx);
  });

  if (selectedIndices.length === 0) {
    return items.map((item) => ({
      ...item,
      questionAllocation: createEmptyAllocation(),
    }));
  }

  const weights = selectedIndices.map((idx) =>
    mode === 'byPeriods' ? Math.max(1, Number(items[idx].periods) || 1) : 1
  );

  const target = resolveTargetAllocationForDistribution(structure);
  const newAllocations: KnowledgeQuestionAllocation[] = selectedIndices.map(() =>
    createEmptyAllocation()
  );

  // Rotate starting offset per cell so remainder 1-question items spread across different lessons
  let cellCounter = 0;
  for (const p of QUESTION_PARTS) {
    for (const lvl of COGNITIVE_LEVELS) {
      const cellTarget = target[p.key][lvl.key];
      if (cellTarget <= 0) continue;

      const n = selectedIndices.length;
      const offset = cellCounter % n;
      const rotatedWeights = weights.map((_, i) => weights[(i + offset) % n]);
      const rotatedDist = distributeIntegerByWeights(cellTarget, rotatedWeights);
      rotatedDist.forEach((val, i) => {
        newAllocations[(i + offset) % n][p.key][lvl.key] = val;
      });
      cellCounter++;
    }
  }

  const next = items.map((item) => ({
    ...item,
    questionAllocation: createEmptyAllocation(),
  }));

  selectedIndices.forEach((origIdx, selPos) => {
    next[origIdx].questionAllocation = newAllocations[selPos];
  });

  return next;
}

/**
 * Khi giáo viên chỉnh số câu theo cả CHỦ ĐỀ (Topic), tự động phân bổ xuống các bài học đã chọn trong Chủ đề đó.
 */
export function distributeTopicAllocationToLessons(
  items: KnowledgeItem[],
  topic: string,
  targetTopicAlloc: KnowledgeQuestionAllocation
): KnowledgeItem[] {
  const topicSelectedIndices: number[] = [];
  items.forEach((item, idx) => {
    if (item.topic === topic && item.selected) {
      topicSelectedIndices.push(idx);
    }
  });

  if (topicSelectedIndices.length === 0) return items;

  const weights = topicSelectedIndices.map((idx) => Math.max(1, Number(items[idx].periods) || 1));
  const normTopic = normalizeAllocation(targetTopicAlloc);
  const allocated = topicSelectedIndices.map(() => createEmptyAllocation());

  let cellCounter = 0;
  for (const p of QUESTION_PARTS) {
    for (const lvl of COGNITIVE_LEVELS) {
      const count = normTopic[p.key][lvl.key];
      if (count <= 0) continue;
      const n = topicSelectedIndices.length;
      const offset = cellCounter % n;
      const rotatedWeights = weights.map((_, i) => weights[(i + offset) % n]);
      const dist = distributeIntegerByWeights(count, rotatedWeights);
      dist.forEach((val, i) => {
        allocated[(i + offset) % n][p.key][lvl.key] = val;
      });
      cellCounter++;
    }
  }

  return items.map((item, idx) => {
    const pos = topicSelectedIndices.indexOf(idx);
    if (pos !== -1) {
      return { ...item, questionAllocation: allocated[pos] };
    }
    return item;
  });
}

/**
 * Chuyển đổi phân bổ từ Matrix có sẵn sang `questionAllocation` trên từng `KnowledgeItem`
 */
export function deriveAllocationFromMatrix(
  items: KnowledgeItem[],
  matrix: MatrixItem[]
): KnowledgeItem[] {
  if (!Array.isArray(matrix) || matrix.length === 0) return items;

  return items.map((item, idx) => {
    const m =
      matrix.find((row) => row.knowledgeUnit === item.knowledgeUnit) ||
      matrix.find((row) => row.topic === item.topic && idx < matrix.length) ||
      matrix[idx];
    if (!m || !item.selected) {
      return {
        ...item,
        questionAllocation: item.questionAllocation || createEmptyAllocation(),
      };
    }
    return {
      ...item,
      questionAllocation: normalizeAllocation({
        multipleChoice: m.multipleChoice,
        trueFalse: m.trueFalse,
        shortAnswer: m.shortAnswer,
        essay: m.essay,
      }),
    };
  });
}

/**
 * Khởi tạo/bổ sung phân bổ nếu danh sách bài học chưa có phân bổ nào
 */
export function ensureKnowledgeAllocationInitialized(
  items: KnowledgeItem[],
  structure: ExamStructure
): KnowledgeItem[] {
  const hasSelected = items.some((i) => i.selected);
  if (!hasSelected) return items;
  const current = sumKnowledgeAllocations(items);
  const currentTotal = sumAllocationTotals(current).total;
  if (currentTotal === 0) {
    return distributeAllocationToKnowledge(items, structure, 'byPeriods');
  }
  return items;
}

/**
 * Xây dựng Ma trận trực tiếp từ `questionAllocation` đã được xác nhận ở Bước 3
 * (nếu khớp với cấu trúc đề ở Bước 2), đảm bảo điểm số tính chính xác theo thang điểm `maxScore`.
 */
export function buildMatrixFromKnowledgeAllocations(
  selectedKnowledge: KnowledgeItem[],
  structure: ExamStructure
): MatrixItem[] | null {
  const comparison = compareAllocationWithStructure(selectedKnowledge, structure);
  if (!comparison.matches) return null;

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

  const activeRows = selectedKnowledge.filter((k) => {
    if (!k.selected) return false;
    return sumAllocationTotals(k.questionAllocation).total > 0;
  });

  if (activeRows.length === 0) return null;

  const matrix: MatrixItem[] = activeRows.map((k, idx) => {
    const alloc = normalizeAllocation(k.questionAllocation);
    const mcCount = alloc.multipleChoice.recognition + alloc.multipleChoice.comprehension + alloc.multipleChoice.application;
    const tfCount = alloc.trueFalse.recognition + alloc.trueFalse.comprehension + alloc.trueFalse.application;
    const saCount = alloc.shortAnswer.recognition + alloc.shortAnswer.comprehension + alloc.shortAnswer.application;
    const esCount = alloc.essay.recognition + alloc.essay.comprehension + alloc.essay.application;

    const rowScore = Number(
      (mcCount * mcUnit + tfCount * tfUnit + saCount * saUnit + esCount * esUnit).toFixed(2)
    );

    return {
      id: `M-${String(idx + 1).padStart(2, '0')}`,
      topic: k.topic,
      knowledgeUnit: k.knowledgeUnit,
      multipleChoice: { ...alloc.multipleChoice },
      trueFalse: { ...alloc.trueFalse },
      shortAnswer: { ...alloc.shortAnswer },
      essay: { ...alloc.essay },
      score: rowScore,
      percentage: maxScore > 0 ? Math.round((rowScore / maxScore) * 100) : 0,
    };
  });

  // Normalize exact total to maxScore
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
