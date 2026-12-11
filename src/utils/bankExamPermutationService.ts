import JSZip from 'jszip';
import {
  BankQuestionItem,
  BankExamStructure,
  BankMatrixItem,
  BankSpecificationItem,
  Appendix1Lesson,
  BankPermutedVersion,
  BankPermutationConfig,
  AnswerDistributionStats,
  BankCrossVersionRow,
} from '../types/bankExam';
import { Question, ExamVersion, ExamConfig } from '../types/exam';
import {
  convertBankQuestionToExamQuestion,
  convertBankQuestionToAnswerItem,
  convertToExamConfig,
  exportBankExamStudentDocx,
  exportBankExamAnswerKeyDocx,
  exportBankExamMatrixDocx,
  exportBankExamSpecDocx,
  exportBankExamStudyGuideDocx,
} from './bankExamExportService';
import {
  exportVersionComparisonToWord,
  sanitizeFileNamePart,
} from '../services/wordExportService';
import { getOfficialExamSubjectName } from './subjectKnowledgeData';

export const DEFAULT_BANK_PERMUTATION_CONFIG: BankPermutationConfig = {
  versionCount: 4,
  customCodes: '101, 102, 103, 104',
  shuffleQuestionsWithinParts: true,
  shuffleOptions: true,
  balance25Percent: true,
  lockOptionDForSpecial: true,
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
    hash |= 0;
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

/**
 * Kiểm tra phương án có nội dung kiểu "Tất cả các phương án trên" / "Cả A, B, C đều đúng"
 * để luôn cố định ở phương án D kể cả khi hoán vị đáp án theo quy chuẩn sư phạm.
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
 * Làm sạch chuỗi phương án, loại bỏ tiền tố như "A. ", "B. ", "A) ", v.v.
 */
export function cleanOptionText(text: string): string {
  if (!text) return '';
  return text.replace(/^[A-Z][\.\)\:]\s*/i, '').trim();
}

/**
 * Xác định vị trí (0, 1, 2, 3) của đáp án đúng ban đầu
 */
export function getCorrectAnswerIndex(correctAnswer: string, options?: string[]): number {
  if (!options || options.length === 0) return 0;
  const cleanAns = (correctAnswer || '').trim().toUpperCase();

  const letterMatch = cleanAns.match(/^([A-D])/);
  if (letterMatch) {
    const idx = letterMatch[1].charCodeAt(0) - 65;
    if (idx >= 0 && idx < options.length) return idx;
  }

  for (let i = 0; i < options.length; i++) {
    if (cleanOptionText(options[i]).toLowerCase() === cleanOptionText(cleanAns).toLowerCase()) {
      return i;
    }
  }

  return 0;
}

/**
 * Phân tích danh sách mã đề tùy chọn từ chuỗi nhập vào
 */
export function parsePermutationCodes(count: number, customCodesStr: string): string[] {
  const rawParts = (customCodesStr || '')
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const result: string[] = [];
  const used = new Set<string>();

  for (const p of rawParts) {
    if (!used.has(p) && result.length < count) {
      result.push(p);
      used.add(p);
    }
  }

  // Nếu giáo viên nhập ít hơn số lượng đề yêu cầu, tự động bổ sung theo số thứ tự
  let fallbackSeed = 101;
  while (result.length < count) {
    const candidate = String(fallbackSeed);
    if (!used.has(candidate)) {
      result.push(candidate);
      used.add(candidate);
    }
    fallbackSeed++;
  }

  return result;
}

/**
 * Tính toán thống kê phân bổ đáp án đúng (A, B, C, D) cho câu trắc nghiệm nhiều lựa chọn
 */
export function calculateAnswerDistribution(questions: BankQuestionItem[]): AnswerDistributionStats {
  const mcQuestions = questions.filter((q) => q.questionType === 'MULTIPLE_CHOICE');
  const total = mcQuestions.length;

  let countA = 0;
  let countB = 0;
  let countC = 0;
  let countD = 0;

  mcQuestions.forEach((q) => {
    const ans = (q.correctAnswer || '').trim().toUpperCase();
    if (ans.startsWith('A')) countA++;
    else if (ans.startsWith('B')) countB++;
    else if (ans.startsWith('C')) countC++;
    else if (ans.startsWith('D')) countD++;
  });

  const pctA = total > 0 ? Math.round((countA / total) * 1000) / 10 : 0;
  const pctB = total > 0 ? Math.round((countB / total) * 1000) / 10 : 0;
  const pctC = total > 0 ? Math.round((countC / total) * 1000) / 10 : 0;
  const pctD = total > 0 ? Math.round((countD / total) * 1000) / 10 : 0;

  // Tiêu chuẩn 25%: Chênh lệch giữa số lượng câu nhiều nhất và ít nhất không vượt quá 1 (nếu chia hết cho 4 thì 100% bằng nhau 25%)
  const counts = [countA, countB, countC, countD];
  const maxCount = Math.max(...counts);
  const minCount = Math.min(...counts);
  const isBalanced25 = total === 0 || maxCount - minCount <= 1;

  let balanceNote = `Cân bằng lý tưởng ~25% (A:${countA}, B:${countB}, C:${countC}, D:${countD})`;
  if (total % 4 === 0) {
    balanceNote = `Chính xác 25% mỗi đáp án (A:${countA}, B:${countB}, C:${countC}, D:${countD})`;
  } else {
    balanceNote = `Cân bằng tối ưu theo dư số học (chênh lệch max-min = ${maxCount - minCount} câu)`;
  }

  return {
    A: countA,
    B: countB,
    C: countC,
    D: countD,
    total,
    pctA,
    pctB,
    pctC,
    pctD,
    isBalanced25,
    balanceNote,
  };
}

/**
 * THUẬT TOÁN SINH BỘ ĐỀ HOÁN VỊ BẢO ĐẢM 25% ĐÁP ÁN (BGD&ĐT)
 * - Tách riêng từng phần thi: Phần I (TN), Phần II (Đ/S), Phần III (TLN), Phần IV (TL).
 * - Phân bổ đáp án đúng A, B, C, D của Phần I theo đúng tỉ lệ 25% (hoặc chia đều nhất có thể).
 * - Khóa phương án "Tất cả các phương án trên" luôn ở vị trí D.
 * - Tái lập đáp án (Atomic Answer Remapping) 100% chính xác, không sai lệch nội dung gốc.
 */
export function generatePermutedBankExamVersions(
  baseQuestions: BankQuestionItem[],
  structure: BankExamStructure,
  config: BankPermutationConfig = DEFAULT_BANK_PERMUTATION_CONFIG
): BankPermutedVersion[] {
  const codes = parsePermutationCodes(config.versionCount, config.customCodes);

  // Nhóm câu hỏi theo từng phần
  const mcList = baseQuestions.filter((q) => q.questionType === 'MULTIPLE_CHOICE');
  const tfList = baseQuestions.filter((q) => q.questionType === 'TRUE_FALSE');
  const saList = baseQuestions.filter((q) => q.questionType === 'SHORT_ANSWER');
  const esList = baseQuestions.filter((q) => q.questionType === 'ESSAY');

  const OPT_LETTERS = ['A', 'B', 'C', 'D'];

  return codes.map((code, codeIdx) => {
    const seed = stringToSeed(`BANK_EXAM_PERM_${code}_${structure.subject}_${baseQuestions.length}`);
    const randomFn = createMulberry32(seed);

    // =========================================================================
    // 1. XỬ LÝ PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN (BẢO ĐẢM QUY TẮC 25% ĐÁP ÁN)
    // =========================================================================
    const M = mcList.length;
    let permutedMC: BankQuestionItem[] = [];

    if (M > 0) {
      if (config.balance25Percent && config.shuffleOptions) {
        // Tính toán hạn ngạch chính xác 25% cho A, B, C, D
        const baseQuota = Math.floor(M / 4);
        const remainder = M % 4;

        // Xoay vòng các chữ cái nhận +1 theo chỉ số mã đề để phân bổ công bằng giữa các đề
        const shift = (codeIdx + Math.abs(stringToSeed(code))) % 4;
        const targetCounts: Record<string, number> = {
          A: baseQuota,
          B: baseQuota,
          C: baseQuota,
          D: baseQuota,
        };

        for (let r = 0; r < remainder; r++) {
          const ltr = OPT_LETTERS[(shift + r) % 4];
          targetCounts[ltr] += 1;
        }

        // Bước A: Xác định câu có phương án đặc biệt "Tất cả phương án trên"
        const assignedTargetLetters: (string | null)[] = new Array(M).fill(null);

        mcList.forEach((q, qIdx) => {
          if (!config.lockOptionDForSpecial) return;
          const opts = q.options || [];
          const origCorrectIdx = getCorrectAnswerIndex(q.correctAnswer, opts);
          const hasAllAboveAtD = opts.some((o) => isAllOfAboveOption(o));

          if (hasAllAboveAtD) {
            const allAboveIdx = opts.findIndex((o) => isAllOfAboveOption(o));
            // Nếu phương án "Tất cả..." là đáp án đúng -> Bắt buộc phải là D
            if (origCorrectIdx === allAboveIdx) {
              assignedTargetLetters[qIdx] = 'D';
              if (targetCounts.D > 0) targetCounts.D--;
            }
          }
        });

        // Bước B: Xếp các phương án còn lại vào giỏ và xáo trộn
        const letterPool: string[] = [];
        OPT_LETTERS.forEach((ltr) => {
          for (let k = 0; k < targetCounts[ltr]; k++) {
            letterPool.push(ltr);
          }
        });

        const shuffledPool = shuffleWithSeed(letterPool, randomFn);
        let poolIdx = 0;

        mcList.forEach((q, qIdx) => {
          if (assignedTargetLetters[qIdx] !== null) return;

          const opts = q.options || [];
          const hasAllAboveAtD = config.lockOptionDForSpecial && opts.some((o) => isAllOfAboveOption(o));

          if (hasAllAboveAtD) {
            // "Tất cả phương án trên" là phương án nhiễu, nó nằm cố định ở D -> đáp án đúng không thể là D!
            // Tìm chữ cái khác D trong pool
            let pickedIdx = -1;
            for (let i = poolIdx; i < shuffledPool.length; i++) {
              if (shuffledPool[i] !== 'D') {
                pickedIdx = i;
                break;
              }
            }

            if (pickedIdx !== -1) {
              const letter = shuffledPool[pickedIdx];
              shuffledPool.splice(pickedIdx, 1);
              assignedTargetLetters[qIdx] = letter;
            } else {
              assignedTargetLetters[qIdx] = 'A'; // fallback an toàn
            }
          } else {
            // Bình thường, lấy chữ cái kế tiếp trong pool
            if (poolIdx < shuffledPool.length) {
              assignedTargetLetters[qIdx] = shuffledPool[poolIdx++];
            } else {
              assignedTargetLetters[qIdx] = OPT_LETTERS[qIdx % 4];
            }
          }
        });

        // Bước C: Tái cấu trúc các phương án của từng câu theo Target Letter đã gán
        permutedMC = mcList.map((origQ, qIdx) => {
          const targetLetter = assignedTargetLetters[qIdx] || 'A';
          const targetIndex = targetLetter.charCodeAt(0) - 65; // A=0, B=1, C=2, D=3

          const origOptions = origQ.options || [];
          const origCorrectIdx = getCorrectAnswerIndex(origQ.correctAnswer, origOptions);
          const correctText = cleanOptionText(origOptions[origCorrectIdx] || '');

          const hasAllAbove = config.lockOptionDForSpecial && origOptions.some((o) => isAllOfAboveOption(o));
          const allAboveIdx = origOptions.findIndex((o) => isAllOfAboveOption(o));

          const newOptions: string[] = new Array(Math.max(4, origOptions.length)).fill('');

          if (hasAllAbove && allAboveIdx !== -1) {
            // Luôn đặt phương án "Tất cả..." ở vị trí D (index 3)
            const allAboveText = cleanOptionText(origOptions[allAboveIdx]);
            newOptions[3] = `D. ${allAboveText}`;

            if (targetLetter === 'D') {
              // Đáp án đúng là D
              const distractors = origOptions
                .filter((_, idx) => idx !== allAboveIdx)
                .map(cleanOptionText);
              const shuffledDistractors = shuffleWithSeed(distractors, randomFn);
              newOptions[0] = `A. ${shuffledDistractors[0] || ''}`;
              newOptions[1] = `B. ${shuffledDistractors[1] || ''}`;
              newOptions[2] = `C. ${shuffledDistractors[2] || ''}`;
            } else {
              // Đáp án đúng là targetIndex (0, 1 hoặc 2)
              newOptions[targetIndex] = `${targetLetter}. ${correctText}`;
              const otherPositions = [0, 1, 2].filter((p) => p !== targetIndex);
              const distractors = origOptions
                .filter((_, idx) => idx !== origCorrectIdx && idx !== allAboveIdx)
                .map(cleanOptionText);
              const shuffledDistractors = shuffleWithSeed(distractors, randomFn);
              otherPositions.forEach((pos, pIdx) => {
                newOptions[pos] = `${OPT_LETTERS[pos]}. ${shuffledDistractors[pIdx] || ''}`;
              });
            }
          } else {
            // Không có phương án đặc biệt: Đặt đáp án đúng vào vị trí targetIndex
            newOptions[targetIndex] = `${targetLetter}. ${correctText}`;
            const otherPositions = [0, 1, 2, 3].filter((p) => p !== targetIndex);
            const distractors = origOptions
              .filter((_, idx) => idx !== origCorrectIdx)
              .map(cleanOptionText);
            const shuffledDistractors = shuffleWithSeed(distractors, randomFn);
            otherPositions.forEach((pos, pIdx) => {
              newOptions[pos] = `${OPT_LETTERS[pos]}. ${shuffledDistractors[pIdx] || ''}`;
            });
          }

          return {
            ...origQ,
            options: newOptions,
            correctAnswer: targetLetter,
            originalCode: origQ.originalCode || origQ.id,
          };
        });
      } else if (config.shuffleOptions) {
        // Đảo phương án thông thường (không ép 25%)
        permutedMC = mcList.map((origQ) => {
          const origOptions = origQ.options || [];
          const origCorrectIdx = getCorrectAnswerIndex(origQ.correctAnswer, origOptions);
          const correctText = cleanOptionText(origOptions[origCorrectIdx] || '');

          const hasAllAbove = config.lockOptionDForSpecial && origOptions.some((o) => isAllOfAboveOption(o));
          const allAboveIdx = origOptions.findIndex((o) => isAllOfAboveOption(o));

          let finalCleanOptions: { text: string; isCorrect: boolean }[] = [];

          if (hasAllAbove && allAboveIdx !== -1) {
            const allAboveItem = { text: cleanOptionText(origOptions[allAboveIdx]), isCorrect: origCorrectIdx === allAboveIdx };
            const others = origOptions
              .filter((_, idx) => idx !== allAboveIdx)
              .map((text, idx) => {
                const actualOrigIdx = idx >= allAboveIdx ? idx + 1 : idx;
                return { text: cleanOptionText(text), isCorrect: actualOrigIdx === origCorrectIdx };
              });
            const shuffledOthers = shuffleWithSeed(others, randomFn);
            finalCleanOptions = [...shuffledOthers, allAboveItem];
          } else {
            const items = origOptions.map((text, idx) => ({
              text: cleanOptionText(text),
              isCorrect: idx === origCorrectIdx,
            }));
            finalCleanOptions = shuffleWithSeed(items, randomFn);
          }

          const newOptions = finalCleanOptions.map((item, idx) => `${OPT_LETTERS[idx]}. ${item.text}`);
          const newCorrectIdx = finalCleanOptions.findIndex((item) => item.isCorrect);
          const newCorrectLetter = OPT_LETTERS[newCorrectIdx >= 0 ? newCorrectIdx : 0];

          return {
            ...origQ,
            options: newOptions,
            correctAnswer: newCorrectLetter,
            originalCode: origQ.originalCode || origQ.id,
          };
        });
      } else {
        // Giữ nguyên phương án gốc
        permutedMC = mcList.map((q) => ({ ...q }));
      }

      // Đảo thứ tự câu hỏi trong Phần I nếu được bật
      if (config.shuffleQuestionsWithinParts) {
        permutedMC = shuffleWithSeed(permutedMC, randomFn);
      }
    }

    // =========================================================================
    // 2. XỬ LÝ PHẦN II: TRẮC NGHIỆM ĐÚNG / SAI
    // =========================================================================
    let permutedTF = tfList.map((q) => {
      // Giữ nguyên nội dung và các ý a, b, c, d
      const statements = q.statements ? [...q.statements] : [];
      return {
        ...q,
        statements,
        originalCode: q.originalCode || q.id,
      };
    });

    if (config.shuffleQuestionsWithinParts) {
      permutedTF = shuffleWithSeed(permutedTF, randomFn);
    }

    // =========================================================================
    // 3. XỬ LÝ PHẦN III: TRẢ LỜI NGẮN
    // =========================================================================
    let permutedSA = saList.map((q) => ({
      ...q,
      originalCode: q.originalCode || q.id,
    }));

    if (config.shuffleQuestionsWithinParts) {
      permutedSA = shuffleWithSeed(permutedSA, randomFn);
    }

    // =========================================================================
    // 4. XỬ LÝ PHẦN IV: TỰ LUẬN
    // =========================================================================
    let permutedES = esList.map((q) => ({
      ...q,
      originalCode: q.originalCode || q.id,
    }));

    // Tự luận thường giữ nguyên thứ tự sư phạm; nếu muốn đảo có thể bật
    // if (config.shuffleQuestionsWithinParts) permutedES = shuffleWithSeed(permutedES, randomFn);

    // =========================================================================
    // 5. GỘP CÁC PHẦN THEO ĐÚNG THỨ TỰ SƯ PHẠM VÀ ĐÁNH SỐ LIÊN TỤC
    // =========================================================================
    const fullOrderedQuestions: BankQuestionItem[] = [
      ...permutedMC,
      ...permutedTF,
      ...permutedSA,
      ...permutedES,
    ];

    const renumberedQuestions = fullOrderedQuestions.map((q, idx) => ({
      ...q,
      questionNumber: idx + 1,
    }));

    // Tính toán thống kê tỉ lệ 25% đáp án
    const answerDistribution = calculateAnswerDistribution(renumberedQuestions);

    // Xây dựng danh sách đáp án
    const answers = renumberedQuestions.map((q, idx) => ({
      questionNumber: idx + 1,
      originalQuestionId: q.id,
      originalOrder: q.questionNumber || idx + 1,
      answerKey: q.correctAnswer,
      questionType: q.questionType,
      score: q.score,
      explanation: q.explanation,
    }));

    return {
      id: `perm_${code}_${Date.now()}`,
      code,
      title: `${structure.title} - Mã đề ${code}`,
      questions: renumberedQuestions,
      answerDistribution,
      answers,
      createdAt: new Date().toISOString(),
    };
  });
}

/**
 * Xây dựng bảng ma trận đối chiếu đáp án liên mã đề (Cross-Version Comparison Table)
 */
export function buildCrossVersionComparisonRows(
  baseQuestions: BankQuestionItem[],
  versions: BankPermutedVersion[]
): BankCrossVersionRow[] {
  return baseQuestions.map((bq, idx) => {
    const baseOrder = bq.questionNumber || idx + 1;
    const mappings: Record<string, { order: number; answer: string }> = {};

    versions.forEach((v) => {
      const vq = v.questions.find((q) => q.id === bq.id || (q.originalCode && q.originalCode === bq.originalCode));
      if (vq) {
        mappings[v.code] = {
          order: vq.questionNumber || 0,
          answer: vq.correctAnswer,
        };
      }
    });

    // Cắt ngắn nội dung để hiển thị trên bảng
    const snippet = bq.content
      .replace(/<[^>]*>?/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
    const shortSnippet = snippet.length > 55 ? snippet.substring(0, 52) + '...' : snippet;

    return {
      baseOrder,
      baseQuestionId: bq.id,
      baseAnswer: bq.correctAnswer,
      contentSnippet: shortSnippet,
      type: bq.questionType,
      score: bq.score,
      mappings,
    };
  });
}

/**
 * XUẤT TẤT CẢ ĐỀ HOÁN VỊ THÀNH 1 FILE RAR (HOẶC ZIP)
 * Chứa trọn bộ:
 * - Đề thi của từng mã đề (.docx)
 * - Đáp án & Hướng dẫn chấm của từng mã đề (.docx)
 * - Bảng đối chiếu đáp án tất cả các mã đề (.docx)
 * - Ma trận đề kiểm tra 19 cột dùng chung (.docx)
 * - Bản đặc tả đề kiểm tra 16 cột dùng chung (.docx)
 * - Đề cương ôn tập (.docx)
 * - Báo cáo phân bổ 25% đáp án (.txt)
 */
export async function exportBankExamPermutationsArchive(
  structure: BankExamStructure,
  baseQuestions: BankQuestionItem[],
  matrix: BankMatrixItem[],
  spec: BankSpecificationItem[],
  selectedLessons: Appendix1Lesson[],
  versions: BankPermutedVersion[],
  archiveFormat: 'rar' | 'zip' = 'rar'
): Promise<Blob> {
  const zip = new JSZip();
  const subjectName = getOfficialExamSubjectName(structure.subject, structure.subSubject);
  const mon = sanitizeFileNamePart(subjectName);
  const lop = sanitizeFileNamePart(String(structure.grade));
  const loaiDe = sanitizeFileNamePart(structure.examType);

  // 1. Xuất file Đề thi và Đáp án cho từng mã đề hoán vị
  for (const v of versions) {
    const studentBlob = await exportBankExamStudentDocx(structure, v.questions, v.code);
    zip.file(`DeThi_Ma_${v.code}.docx`, studentBlob);

    const answerBlob = await exportBankExamAnswerKeyDocx(structure, v.questions, v.code);
    zip.file(`DapAn_Ma_${v.code}.docx`, answerBlob);
  }

  // 2. Xuất Bảng đối chiếu đáp án đa mã đề (.docx)
  if (versions.length > 1) {
    const config = convertToExamConfig(structure);
    const coreBaseQuestions: Question[] = baseQuestions.map((q, idx) =>
      convertBankQuestionToExamQuestion(q, idx)
    );
    const coreVersions: ExamVersion[] = versions.map((v) => ({
      id: v.id,
      code: v.code,
      baseExamId: 'BASE',
      questions: v.questions.map((q, idx) => {
        const eq = convertBankQuestionToExamQuestion(q, idx);
        return {
          ...eq,
          originalQuestionId: q.id,
          versionOrder: q.questionNumber || idx + 1,
          originalOrder: q.questionNumber || idx + 1,
        };
      }) as any,
      answerKey: v.answers.map((a) => ({
        originalQuestionId: a.originalQuestionId,
        versionQuestionNumber: a.questionNumber,
        answer: a.answerKey,
        score: a.score,
        type: a.questionType,
        level: 'NHAN_BIET' as const,
        explanation: a.explanation,
      })),
      createdAt: v.createdAt,
    }));

    const comparisonBlob = await exportVersionComparisonToWord(
      coreBaseQuestions,
      coreVersions,
      config
    );
    zip.file(`Bang_Doi_Chieu_Dap_An_Cac_Ma_De.docx`, comparisonBlob);
  }

  // 3. Xuất Ma trận 19 cột dùng chung
  const matrixBlob = await exportBankExamMatrixDocx(structure, matrix);
  zip.file(`Ma_Tran_De_Kiem_Tra_19Cot.docx`, matrixBlob);

  // 4. Xuất Bản đặc tả 16 cột dùng chung
  const specBlob = await exportBankExamSpecDocx(structure, spec);
  zip.file(`Ban_Dac_Ta_De_Kiem_Tra_16Cot.docx`, specBlob);

  // 5. Xuất Đề cương ôn tập
  const guideBlob = await exportBankExamStudyGuideDocx(structure, baseQuestions, selectedLessons);
  zip.file(`De_Cuong_On_Tap.docx`, guideBlob);

  // 6. Báo cáo phân tích cân bằng 25% đáp án
  const reportLines: string[] = [
    `==================================================================`,
    `BÁO CÁO ĐỐI SOÁT TỈ LỆ 25% ĐÁP ÁN ĐỀ THI HOÁN VỊ`,
    `Chuẩn đánh giá chất lượng GDPT 2018 & Công văn 7991/BGDĐT`,
    `==================================================================`,
    `Trường / Đơn vị : ${structure.schoolName || 'TRƯỜNG TH&THCS BA VÌ'}`,
    `Tổ bộ môn       : ${structure.departmentName || 'TỔ KHOA HỌC TỰ NHIÊN'}`,
    `Môn học         : ${subjectName}`,
    `Khối lớp        : Lớp ${structure.grade}`,
    `Kỳ kiểm tra     : ${structure.examType}`,
    `Năm học         : ${structure.schoolYear}`,
    `Thời gian tạo   : ${new Date().toLocaleString('vi-VN')}`,
    `Số lượng mã đề  : ${versions.length} mã đề (${versions.map((v) => v.code).join(', ')})`,
    ``,
    `------------------------------------------------------------------`,
    `KẾT QUẢ PHÂN BỔ ĐÁP ÁN PHẦN I (TRẮC NGHIỆM 4 LỰA CHỌN):`,
    `------------------------------------------------------------------`,
  ];

  versions.forEach((v) => {
    const d = v.answerDistribution;
    reportLines.push(
      `[MÃ ĐỀ ${v.code}]: Tổng ${d.total} câu trắc nghiệm nhiều lựa chọn`,
      `  • Đáp án A: ${d.A} câu (${d.pctA}%)`,
      `  • Đáp án B: ${d.B} câu (${d.pctB}%)`,
      `  • Đáp án C: ${d.C} câu (${d.pctC}%)`,
      `  • Đáp án D: ${d.D} câu (${d.pctD}%)`,
      `  => Đánh giá: ${d.isBalanced25 ? '✓ ĐẠT CHUẨN CÂN BẰNG ~25% ĐÁP ÁN' : 'Cần lưu ý'} (${d.balanceNote})`,
      ``
    );
  });

  reportLines.push(
    `------------------------------------------------------------------`,
    `DANH MỤC TÀI LIỆU TRONG TỆP NÉN:`,
    ...versions.map(
      (v) => `1. DeThi_Ma_${v.code}.docx & DapAn_Ma_${v.code}.docx: Đề và đáp án Mã ${v.code}`
    ),
    `2. Bang_Doi_Chieu_Dap_An_Cac_Ma_De.docx: Bảng ma trận đối chiếu câu hỏi & đáp án giữa các mã đề`,
    `3. Ma_Tran_De_Kiem_Tra_19Cot.docx: Ma trận 19 cột chuẩn CV 7991 dùng chung cho bộ đề`,
    `4. Ban_Dac_Ta_De_Kiem_Tra_16Cot.docx: Bản đặc tả 16 cột chuẩn CV 7991 dùng chung cho bộ đề`,
    `5. De_Cuong_On_Tap.docx: Đề cương ôn tập kiểm tra đồng bộ với ma trận và bản đặc tả`,
    `==================================================================`
  );

  zip.file(`Bao_Cao_Ty_Le_Dap_An_25PhanTram.txt`, reportLines.join('\n'));

  // Nén toàn bộ thành file lưu trữ
  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
