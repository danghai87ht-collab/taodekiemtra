import { Question } from '../types/exam';
import { isAllOfAboveOption } from './versionGenerator';

export interface MCAnswerDistributionStats {
  total: number;
  counts: { A: number; B: number; C: number; D: number };
  percentages: { A: number; B: number; C: number; D: number };
  isBalanced: boolean;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;
type KeyLetter = (typeof LETTERS)[number];

/**
 * Strips prefix like "A. ", "B. ", "A) ", "B) ", "Đ. " from option string
 */
export function cleanOptionText(text: string): string {
  return (text || '').replace(/^[A-DĐa-dđ][\.\)\:\s\-]+/, '').trim();
}

/**
 * Normalizes an answer string to standard 'A' | 'B' | 'C' | 'D'
 */
export function normalizeMCAnswerKey(raw: string | undefined): KeyLetter {
  if (!raw) return 'A';
  const clean = raw.trim().toUpperCase();
  if (clean.startsWith('Đ') || clean.startsWith('D')) return 'D';
  if (clean.startsWith('A')) return 'A';
  if (clean.startsWith('B')) return 'B';
  if (clean.startsWith('C')) return 'C';
  return 'A';
}

/**
 * Calculates current distribution statistics of Multiple Choice questions
 */
export function calculateMCAnswerStats(questions: Question[]): MCAnswerDistributionStats {
  const mcQuestions = (questions || []).filter((q) => q.type === 'MULTIPLE_CHOICE');
  const total = mcQuestions.length;
  const counts: { A: number; B: number; C: number; D: number } = { A: 0, B: 0, C: 0, D: 0 };

  for (const q of mcQuestions) {
    const key = normalizeMCAnswerKey(q.correctAnswer);
    counts[key]++;
  }

  const percentages = {
    A: total > 0 ? Math.round((counts.A / total) * 100) : 0,
    B: total > 0 ? Math.round((counts.B / total) * 100) : 0,
    C: total > 0 ? Math.round((counts.C / total) * 100) : 0,
    D: total > 0 ? Math.round((counts.D / total) * 100) : 0,
  };

  const expectedBase = Math.floor(total / 4);
  const isBalanced =
    total > 0 &&
    Math.abs(counts.A - expectedBase) <= 1 &&
    Math.abs(counts.B - expectedBase) <= 1 &&
    Math.abs(counts.C - expectedBase) <= 1 &&
    Math.abs(counts.D - expectedBase) <= 1;

  return { total, counts, percentages, isBalanced };
}

/**
 * Enforces strictly balanced 25% A, 25% B, 25% C, 25% D across all MULTIPLE_CHOICE questions.
 * Preserves question semantic correctness by cleanly swapping the correct statement option
 * with the target option letter, while respecting locked questions.
 */
export function balanceMultipleChoiceQuestions<T extends Question>(questions: T[]): T[] {
  if (!Array.isArray(questions) || questions.length === 0) return questions;

  // Find all multiple-choice questions
  const mcIndices: number[] = [];
  questions.forEach((q, idx) => {
    if (q.type === 'MULTIPLE_CHOICE') {
      mcIndices.push(idx);
    }
  });

  const totalMC = mcIndices.length;
  if (totalMC === 0) return questions;

  // Target counts: 25% A, 25% B, 25% C, 25% D
  const baseCount = Math.floor(totalMC / 4);
  const remainder = totalMC % 4;
  const targetCounts: Record<KeyLetter, number> = {
    A: baseCount,
    B: baseCount,
    C: baseCount,
    D: baseCount,
  };
  // Distribute remainder one-by-one
  for (let i = 0; i < remainder; i++) {
    targetCounts[LETTERS[i]]++;
  }

  // Clone questions array to avoid mutating original objects directly
  const updatedQuestions = questions.map((q) => {
    if (q.type !== 'MULTIPLE_CHOICE') return { ...q };
    return {
      ...q,
      options: q.options ? [...q.options] : undefined,
      scoringGuide: q.scoringGuide ? q.scoringGuide.map((sg) => ({ ...sg })) : undefined,
    };
  }) as T[];

  // Normalize any question containing "Tất cả phương án trên" so that the option is always at D
  for (const idx of mcIndices) {
    const q = updatedQuestions[idx];
    if (Array.isArray(q.options) && q.options.length >= 4) {
      const allAboveIdx = q.options.findIndex((opt) => isAllOfAboveOption(cleanOptionText(opt)));
      if (allAboveIdx !== -1 && allAboveIdx !== 3) {
        const oldAnsKey = normalizeMCAnswerKey(q.correctAnswer);
        const oldAnsIdx = LETTERS.indexOf(oldAnsKey);

        const temp = q.options[3];
        q.options[3] = q.options[allAboveIdx];
        q.options[allAboveIdx] = temp;

        for (let j = 0; j < 4; j++) {
          const l = LETTERS[j];
          const ct = cleanOptionText(q.options[j]);
          q.options[j] = `${l}. ${ct}`;
        }

        if (oldAnsIdx === allAboveIdx) {
          q.correctAnswer = 'D';
        } else if (oldAnsIdx === 3) {
          q.correctAnswer = LETTERS[allAboveIdx];
        }
        if (q.expectedAnswer) q.expectedAnswer = q.correctAnswer;
      }
    }
  }

  // Track allocated counts
  const allocatedCounts: Record<KeyLetter, number> = { A: 0, B: 0, C: 0, D: 0 };
  const unlockedMCIndices: number[] = [];

  // Pass 1: Handle locked questions (including questions with 'Tất cả phương án trên' to protect option D)
  for (const idx of mcIndices) {
    const q = updatedQuestions[idx];
    const hasAllAbove = Array.isArray(q.options) && q.options.some((opt) => isAllOfAboveOption(cleanOptionText(opt)));
    const isLocked = q.locked || q.optionsShuffleLocked || hasAllAbove;
    const currentKey = normalizeMCAnswerKey(q.correctAnswer);

    if (isLocked) {
      allocatedCounts[currentKey]++;
    } else {
      unlockedMCIndices.push(idx);
    }
  }

  // Pass 2: Keep current answer for unlocked questions if quota is not yet filled
  const remainingIndicesToAssign: number[] = [];
  for (const idx of unlockedMCIndices) {
    const q = updatedQuestions[idx];
    const currentKey = normalizeMCAnswerKey(q.correctAnswer);

    if (allocatedCounts[currentKey] < targetCounts[currentKey]) {
      allocatedCounts[currentKey]++;
      q.correctAnswer = currentKey;
      if (q.expectedAnswer) q.expectedAnswer = currentKey;
    } else {
      remainingIndicesToAssign.push(idx);
    }
  }

  // Pass 3: Collect deficit letters needed to reach exactly 25% each
  const deficitPool: KeyLetter[] = [];
  for (const letter of LETTERS) {
    while (allocatedCounts[letter] < targetCounts[letter]) {
      deficitPool.push(letter);
      allocatedCounts[letter]++;
    }
  }

  // Assign deficit letters by swapping option contents
  for (let i = 0; i < remainingIndicesToAssign.length; i++) {
    const qIdx = remainingIndicesToAssign[i];
    const q = updatedQuestions[qIdx];
    const targetKey = deficitPool[i] || 'A';
    const oldKey = normalizeMCAnswerKey(q.correctAnswer);

    if (oldKey !== targetKey && Array.isArray(q.options) && q.options.length >= 4) {
      const oldIdx = LETTERS.indexOf(oldKey);
      const newIdx = LETTERS.indexOf(targetKey);

      if (oldIdx >= 0 && newIdx >= 0) {
        const cleanOld = cleanOptionText(q.options[oldIdx]);
        const cleanNew = cleanOptionText(q.options[newIdx]);

        q.options[oldIdx] = `${oldKey}. ${cleanNew}`;
        q.options[newIdx] = `${targetKey}. ${cleanOld}`;

        // Ensure all options have standard "A. ", "B. ", "C. ", "D. " format
        for (let j = 0; j < 4; j++) {
          const l = LETTERS[j];
          const ct = cleanOptionText(q.options[j]);
          q.options[j] = `${l}. ${ct}`;
        }
      }
    }

    q.correctAnswer = targetKey;
    if (q.expectedAnswer) q.expectedAnswer = targetKey;

    // Update explanation reference to match new option key
    if (q.explanation && typeof q.explanation === 'string') {
      q.explanation = q.explanation
        .replace(/phương án\s+[A-DĐ]/gi, `phương án ${targetKey}`)
        .replace(/đáp án\s+[A-DĐ]/gi, `đáp án ${targetKey}`);
    }

    // Update scoringGuide content if it specifies option
    if (Array.isArray(q.scoringGuide)) {
      q.scoringGuide = q.scoringGuide.map((sg) => ({
        ...sg,
        content: sg.content
          ? sg.content.replace(/phương án\s+[A-DĐ]/gi, `phương án ${targetKey}`).replace(/đáp án\s+[A-DĐ]/gi, `đáp án ${targetKey}`)
          : `Chọn phương án ${targetKey}`,
      }));
    }
  }

  // Pass 4: Avoid 3 consecutive identical answers (e.g., A, A, A in a row)
  for (let i = 2; i < mcIndices.length; i++) {
    const idx0 = mcIndices[i - 2];
    const idx1 = mcIndices[i - 1];
    const idx2 = mcIndices[i];

    const q0 = updatedQuestions[idx0];
    const q1 = updatedQuestions[idx1];
    const q2 = updatedQuestions[idx2];

    const ans0 = normalizeMCAnswerKey(q0.correctAnswer);
    const ans1 = normalizeMCAnswerKey(q1.correctAnswer);
    const ans2 = normalizeMCAnswerKey(q2.correctAnswer);

    const hasAllAbove2 = Array.isArray(q2.options) && q2.options.some((opt) => isAllOfAboveOption(cleanOptionText(opt)));
    if (ans0 === ans1 && ans1 === ans2 && !q2.locked && !q2.optionsShuffleLocked && !hasAllAbove2) {
      // Find a subsequent unlocked MC question with a different answer to swap with
      for (let j = i + 1; j < mcIndices.length; j++) {
        const idxTarget = mcIndices[j];
        const qTarget = updatedQuestions[idxTarget];
        const ansTarget = normalizeMCAnswerKey(qTarget.correctAnswer);
        const hasAllAboveT = Array.isArray(qTarget.options) && qTarget.options.some((opt) => isAllOfAboveOption(cleanOptionText(opt)));

        if (ansTarget !== ans2 && !qTarget.locked && !qTarget.optionsShuffleLocked && !hasAllAboveT) {
          // Swap target answers between q2 and qTarget
          const keyQ2 = ans2;
          const keyTarget = ansTarget;

          // Swap option contents for q2
          const oldIdx2 = LETTERS.indexOf(keyQ2);
          const newIdx2 = LETTERS.indexOf(keyTarget);
          if (Array.isArray(q2.options) && q2.options.length >= 4) {
            const cleanOld2 = cleanOptionText(q2.options[oldIdx2]);
            const cleanNew2 = cleanOptionText(q2.options[newIdx2]);
            q2.options[oldIdx2] = `${keyQ2}. ${cleanNew2}`;
            q2.options[newIdx2] = `${keyTarget}. ${cleanOld2}`;
          }
          q2.correctAnswer = keyTarget;
          if (q2.expectedAnswer) q2.expectedAnswer = keyTarget;

          // Swap option contents for qTarget:
          // cleanOldT (which is the correct answer at oldIdxT) moves to newIdxT
          const oldIdxT = LETTERS.indexOf(keyTarget);
          const newIdxT = LETTERS.indexOf(keyQ2);
          if (Array.isArray(qTarget.options) && qTarget.options.length >= 4) {
            const cleanOldT = cleanOptionText(qTarget.options[oldIdxT]);
            const cleanNewT = cleanOptionText(qTarget.options[newIdxT]);
            qTarget.options[oldIdxT] = `${keyTarget}. ${cleanNewT}`;
            qTarget.options[newIdxT] = `${keyQ2}. ${cleanOldT}`;
          }
          qTarget.correctAnswer = keyQ2;
          if (qTarget.expectedAnswer) qTarget.expectedAnswer = keyQ2;

          break;
        }
      }
    }
  }

  return updatedQuestions;
}
