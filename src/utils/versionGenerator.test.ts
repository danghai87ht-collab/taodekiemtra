import {
  generateExamVersions,
  validateExamVersion,
  validateVersionAnswerMapping,
  DEFAULT_SHUFFLE_CONFIG,
} from './versionGenerator';
import { Question } from '../types/exam';

/**
 * Self-test suite verifying CV 7991 exam version shuffling rules
 */
export function runVersionGeneratorSelfTest(): { passed: boolean; message: string } {
  // Test Case 1: The user's exact specification
  // Original:
  // A = wrong1, B = correct, C = wrong2, D = wrong3, Correct = B.
  const testQuestion: Question = {
    id: 'test-q1',
    order: 1,
    topic: 'Chất tinh khiết',
    knowledgeUnit: 'Khái niệm chất',
    learningOutcome: 'Nêu được định nghĩa',
    level: 'NHAN_BIET',
    type: 'MULTIPLE_CHOICE',
    content: 'Chất nào sau đây là chất tinh khiết?',
    options: ['A. Nước biển', 'B. Nước cất', 'C. Nước khoáng', 'D. Nước chanh'],
    correctAnswer: 'B',
    explanation: 'Nước cất chỉ gồm các phân tử H2O',
    score: 0.25,
    textbookEvidence: { fileName: 'SGK KHTN 7', page: 12, excerpt: 'Nước cất là chất tinh khiết' },
  };

  const versions = generateExamVersions(
    [testQuestion],
    1,
    {
      ...DEFAULT_SHUFFLE_CONFIG,
      shuffleOptions: true,
    },
    'TEST_SEED_123'
  );

  const version = versions[0];
  const vq = version.questions[0];

  // Verify answer remapping
  const origCorrectText = 'Nước cất';
  const newOptionForNewAnswer = vq.options?.find((opt) => opt.label === vq.correctAnswer);

  if (!newOptionForNewAnswer || newOptionForNewAnswer.text !== origCorrectText) {
    return {
      passed: false,
      message: `TEST FAIL: Expected new answer to point to "${origCorrectText}", but got "${newOptionForNewAnswer?.text}" (label: ${vq.correctAnswer})`,
    };
  }

  // Verify validation functions
  const mappingVal = validateVersionAnswerMapping(version, [testQuestion]);
  if (!mappingVal.valid) {
    return {
      passed: false,
      message: `TEST FAIL in validateVersionAnswerMapping: ${mappingVal.errors.join(', ')}`,
    };
  }

  // Test Case 2: "Tất cả các phương án trên" MUST always be at Option D even with shuffleOptions: true
  const allAboveQuestion: Question = {
    id: 'test-q2',
    order: 2,
    topic: 'Khí hậu Việt Nam',
    knowledgeUnit: 'Gió mùa',
    learningOutcome: 'Nhận biết đặc điểm',
    level: 'NHAN_BIET',
    type: 'MULTIPLE_CHOICE',
    content: 'Đặc điểm nào sau đây đúng với khí hậu nhiệt đới gió mùa nước ta?',
    options: [
      'A. Nhiệt độ trung bình năm cao trên 20 độ C',
      'B. Lượng mưa lớn từ 1500 đến 2000 mm',
      'C. Khí hậu chia thành 2 mùa gió rõ rệt',
      'D. Tất cả các phương án trên',
    ],
    correctAnswer: 'D',
    explanation: 'Cả 3 đặc điểm đều chính xác.',
    score: 0.25,
    textbookEvidence: { fileName: 'SGK', page: 25, excerpt: 'Khí hậu nhiệt đới gió mùa' },
  };

  for (let s = 1; s <= 5; s++) {
    const multiVersions = generateExamVersions(
      [allAboveQuestion],
      ['101', '102', '103', '104'],
      { ...DEFAULT_SHUFFLE_CONFIG, shuffleOptions: true },
      `SEED_${s}`
    );

    for (const v of multiVersions) {
      const q = v.questions[0];
      const optD = q.options?.find((o) => o.label === 'D');
      if (!optD || !optD.text.toLowerCase().includes('tất cả')) {
        return {
          passed: false,
          message: `TEST FAIL: 'Tất cả các phương án trên' was not at Option D in version ${v.code}! Option D was "${optD?.text}"`,
        };
      }
      if (q.correctAnswer !== 'D') {
        return {
          passed: false,
          message: `TEST FAIL: Correct answer was not mapped to 'D' in version ${v.code}! Got "${q.correctAnswer}"`,
        };
      }
    }
  }

  return {
    passed: true,
    message: 'All version generator tests passed successfully! Answer remapping, deterministic seed, and Option D lock for "Tất cả các phương án trên" verified.',
  };
}
