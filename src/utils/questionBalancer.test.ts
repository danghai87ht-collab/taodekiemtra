import { balanceMultipleChoiceQuestions, calculateMCAnswerStats } from './questionBalancer';
import { Question } from '../types/exam';

export function runQuestionBalancerSelfTest(): { passed: boolean; message: string } {
  // Create 12 questions with all 'A' as initial answers
  const mockQuestions: Question[] = Array.from({ length: 12 }, (_, i) => ({
    id: `Q-${i + 1}`,
    order: i + 1,
    topic: 'Chương 1',
    knowledgeUnit: `Bài ${i + 1}`,
    learningOutcome: 'YCCĐ',
    level: 'NHAN_BIET',
    type: 'MULTIPLE_CHOICE',
    content: `Nội dung câu hỏi số ${i + 1}`,
    options: [
      `A. Phương án đúng câu ${i + 1}`,
      `B. Phương án sai 1 câu ${i + 1}`,
      `C. Phương án sai 2 câu ${i + 1}`,
      `D. Phương án sai 3 câu ${i + 1}`,
    ],
    correctAnswer: 'A',
    explanation: `Chọn phương án A vì chính xác nhất`,
    score: 0.25,
    textbookEvidence: { fileName: 'SGK', page: 10, excerpt: 'Trích dẫn' },
  }));

  const balanced = balanceMultipleChoiceQuestions(mockQuestions);
  const stats = calculateMCAnswerStats(balanced);

  if (stats.counts.A !== 3 || stats.counts.B !== 3 || stats.counts.C !== 3 || stats.counts.D !== 3) {
    return {
      passed: false,
      message: `Failed: Expected 3 A, 3 B, 3 C, 3 D (25% each). Got: A=${stats.counts.A}, B=${stats.counts.B}, C=${stats.counts.C}, D=${stats.counts.D}`,
    };
  }

  // Verify that the correct content moved with the option letter
  for (let i = 0; i < balanced.length; i++) {
    const q = balanced[i];
    const letter = q.correctAnswer;
    const opt = q.options?.find((o) => o.startsWith(letter + '.'));
    const expectedStatement = `Phương án đúng câu ${i + 1}`;
    if (!opt || !opt.includes(expectedStatement)) {
      return {
        passed: false,
        message: `Failed: Question ${i + 1} with answer ${letter} does not have correct option text: "${opt}"`,
      };
    }
  }

  // Test Case 2: Ensure that an option with "Tất cả các phương án trên" stays strictly at D
  const mixedQuestions: Question[] = [
    {
      id: 'Q-AllAbove',
      order: 1,
      topic: 'Lịch sử',
      knowledgeUnit: 'Văn minh Đại Việt',
      learningOutcome: 'YCCĐ',
      level: 'NHAN_BIET',
      type: 'MULTIPLE_CHOICE',
      content: 'Thành tựu văn minh Đại Việt bao gồm:',
      options: [
        'A. Văn học chữ Hán và chữ Nôm',
        'B. Giáo dục và khoa cử Nho học',
        'C. Kiến trúc và điêu khắc độc đáo',
        'D. Tất cả các phương án trên',
      ],
      correctAnswer: 'D',
      explanation: 'Tất cả đều là thành tựu văn minh Đại Việt',
      score: 0.25,
      textbookEvidence: { fileName: 'SGK', page: 40, excerpt: 'Văn minh Đại Việt' },
    },
    ...mockQuestions.slice(0, 11),
  ];

  const balancedMixed = balanceMultipleChoiceQuestions(mixedQuestions);
  const firstQ = balancedMixed[0];
  const optD = firstQ.options?.find((o) => o.startsWith('D.'));
  if (!optD || !optD.toLowerCase().includes('tất cả')) {
    return {
      passed: false,
      message: `Failed: Option D in balancedMixed was modified: "${optD}" instead of "Tất cả các phương án trên"`,
    };
  }

  return {
    passed: true,
    message: 'Question Balancer self-test passed: exactly 25% A, 25% B, 25% C, 25% D and Option D lock verified!',
  };
}
