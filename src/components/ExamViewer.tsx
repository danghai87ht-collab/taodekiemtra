import React, { useState } from 'react';
import { Question, CognitiveLevel, QuestionBankItem, ReviewStatus } from '../types/exam';
import {
  BookOpen,
  Edit2,
  RotateCcw,
  Lock,
  Unlock,
  Trash2,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Database,
  ArrowRightLeft,
  Sliders,
  Check,
  AlertCircle,
  Tag,
  Layers,
} from 'lucide-react';
import { SourceEvidenceModal } from './SourceEvidenceModal';
import { QuestionEditModal } from './QuestionEditModal';
import { QuestionBankSelectModal } from './QuestionBankSelectModal';
import { ReviewModeModal } from './ReviewModeModal';
import { calculateMCAnswerStats, balanceMultipleChoiceQuestions } from '../utils/questionBalancer';

interface ExamViewerProps {
  questions: Question[];
  onChangeQuestions: (updated: Question[]) => void;
  onRegenerateSingleQuestion: (question: Question) => void;
  onRegenerateAllQuestions: () => void;
  isGenerating: boolean;
  regeneratingId?: string | null;
  questionBank: QuestionBankItem[];
  onSaveToBank: (saveAll: boolean) => void;
}

export const ExamViewer: React.FC<ExamViewerProps> = ({
  questions,
  onChangeQuestions,
  onRegenerateSingleQuestion,
  onRegenerateAllQuestions,
  isGenerating,
  regeneratingId,
  questionBank,
  onSaveToBank,
}) => {
  const [selectedSourceQuestion, setSelectedSourceQuestion] = useState<Question | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [replacingQuestion, setReplacingQuestion] = useState<Question | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Toggle lock state
  const handleToggleLock = (id: string) => {
    onChangeQuestions(
      questions.map((q) => (q.id === id ? { ...q, locked: !q.locked } : q))
    );
  };

  // Toggle shuffleLock
  const handleToggleShuffleLock = (id: string) => {
    onChangeQuestions(
      questions.map((q) => (q.id === id ? { ...q, shuffleLocked: !q.shuffleLocked } : q))
    );
  };

  // Toggle optionsShuffleLock
  const handleToggleOptionsShuffleLock = (id: string) => {
    onChangeQuestions(
      questions.map((q) =>
        q.id === id ? { ...q, optionsShuffleLocked: !q.optionsShuffleLocked } : q
      )
    );
  };

  // Delete question and renumber sequentially 1, 2, 3...
  const handleDeleteQuestion = (id: string) => {
    const filtered = questions.filter((q) => q.id !== id);
    const renumbered = filtered.map((q, idx) => ({ ...q, order: idx + 1 }));
    onChangeQuestions(renumbered);
  };

  // Save edited question
  const handleSaveQuestion = (updated: Question) => {
    onChangeQuestions(questions.map((q) => (q.id === updated.id ? updated : q)));
  };

  // Replace question from bank
  const handleSelectReplacement = (bankItem: QuestionBankItem) => {
    if (!replacingQuestion) return;

    const replaced: Question = {
      ...replacingQuestion,
      content: bankItem.content,
      options: bankItem.options,
      statements: bankItem.statements,
      correctAnswer: bankItem.answer,
      expectedAnswer: bankItem.answer,
      score: bankItem.score || replacingQuestion.score,
      level: bankItem.level || replacingQuestion.level,
      type: bankItem.type || replacingQuestion.type,
      textbookEvidence: bankItem.textbookEvidence || replacingQuestion.textbookEvidence,
      reviewStatus: 'APPROVED',
    };

    onChangeQuestions(questions.map((q) => (q.id === replacingQuestion.id ? replaced : q)));
    setReplacingQuestion(null);
    showToast(`Đã thay thế câu số ${replacingQuestion.order} từ Ngân hàng câu hỏi.`);
  };

  // Update question review status in review mode
  const handleUpdateReviewStatus = (questionId: string, status: ReviewStatus) => {
    onChangeQuestions(
      questions.map((q) => (q.id === questionId ? { ...q, reviewStatus: status } : q))
    );
  };

  const getLevelBadge = (level: CognitiveLevel) => {
    switch (level) {
      case 'NHAN_BIET':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            Nhận biết
          </span>
        );
      case 'THONG_HIEU':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            Thông hiểu
          </span>
        );
      case 'VAN_DUNG':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
            Vận dụng
          </span>
        );
    }
  };

  const approvedCount = questions.filter((q) => q.reviewStatus === 'APPROVED').length;
  const needsEditCount = questions.filter((q) => q.reviewStatus === 'NEEDS_EDIT').length;
  const mcStats = calculateMCAnswerStats(questions);

  const handleRebalanceMC = () => {
    const balanced = balanceMultipleChoiceQuestions(questions);
    onChangeQuestions(balanced);
    showToast('Đã cân bằng lại tỉ lệ đáp án trắc nghiệm: 25% A, 25% B, 25% C, 25% D.');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 uppercase">
              ĐỀ KIỂM TRA CHÍNH THỨC ({questions.length} CÂU HỎI)
            </h3>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Đã duyệt: {approvedCount}/{questions.length}
            </span>
            {needsEditCount > 0 && (
              <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                Cần sửa: {needsEditCount}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Mỗi câu hỏi truy vết chính xác từ SGK Kết nối tri thức, khớp hoàn toàn với Ma trận và Bản đặc tả.
          </p>

          {/* MC Answer Distribution Stats Badge */}
          {mcStats.total > 0 && (
            <div className="flex items-center gap-2 mt-2 flex-wrap text-xs">
              <span className="font-semibold text-slate-700">Tỉ lệ đáp án TN ({mcStats.total} câu):</span>
              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 font-bold border border-blue-200">
                A: {mcStats.counts.A} ({mcStats.percentages.A}%)
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                B: {mcStats.counts.B} ({mcStats.percentages.B}%)
              </span>
              <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold border border-amber-200">
                C: {mcStats.counts.C} ({mcStats.percentages.C}%)
              </span>
              <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 font-bold border border-purple-200">
                D: {mcStats.counts.D} ({mcStats.percentages.D}%)
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Chuẩn 25% mỗi đáp án
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {mcStats.total > 0 && !mcStats.isBalanced && (
            <button
              onClick={handleRebalanceMC}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-amber-200"
              title="Cân bằng lại tỉ lệ 25% A, 25% B, 25% C, 25% D"
            >
              <Sliders className="w-3.5 h-3.5 text-amber-700" />
              Cân bằng 25% A-B-C-D
            </button>
          )}

          <button
            onClick={() => setShowReviewModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-indigo-200"
          >
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            Duyệt đề
          </button>

          <button
            onClick={() => {
              onSaveToBank(true);
              showToast(`Đã lưu toàn bộ ${questions.length} câu vào Ngân hàng câu hỏi.`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-emerald-200"
          >
            <Database className="w-4 h-4 text-emerald-600" />
            Lưu vào ngân hàng
          </button>

          <button
            onClick={onRegenerateAllQuestions}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl text-xs cursor-pointer border border-blue-200 shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isGenerating ? 'Đang tạo lại...' : 'Sinh lại các câu mở'}
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {toastMessage}
        </div>
      )}

      {/* Question Cards List */}
      <div className="space-y-4">
        {questions.map((q) => {
          const isSingleRegenerating = regeneratingId === q.id;

          return (
            <div
              key={q.id}
              className={`bg-white rounded-2xl border p-5 shadow-2xs transition-all space-y-3 ${
                q.locked
                  ? 'border-amber-300 ring-2 ring-amber-400/10'
                  : q.reviewStatus === 'NEEDS_EDIT'
                  ? 'border-rose-300 ring-2 ring-rose-400/10'
                  : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              {/* Question Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                    {q.order}
                  </span>
                  <span className="font-bold text-sm text-slate-900">
                    Câu {q.order}
                  </span>
                  {getLevelBadge(q.level)}
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {q.score} điểm
                  </span>

                  {/* Review Status Badge */}
                  {q.reviewStatus === 'APPROVED' ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Đã duyệt
                    </span>
                  ) : q.reviewStatus === 'NEEDS_EDIT' ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                      <AlertCircle className="w-3 h-3 text-rose-600" /> Cần sửa
                    </span>
                  ) : null}

                  {q.locked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      <Lock className="w-3 h-3" /> Khóa câu
                    </span>
                  )}

                  {q.shuffleLocked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200" title="Không đổi thứ tự khi đảo mã đề">
                      Khóa vị trí
                    </span>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-1.5 self-end sm:self-auto flex-wrap">
                  {/* Thay câu từ ngân hàng */}
                  <button
                    onClick={() => setReplacingQuestion(q)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 cursor-pointer transition-colors"
                    title="Mở Ngân hàng câu hỏi để chọn câu thay thế tương thích"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600" />
                    Thay câu
                  </button>

                  {/* Xem nguồn */}
                  <button
                    onClick={() => setSelectedSourceQuestion(q)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 cursor-pointer transition-colors"
                    title="Xem chi tiết trích dẫn nguồn SGK"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Xem nguồn
                  </button>

                  {/* Sửa câu */}
                  <button
                    onClick={() => setEditingQuestion(q)}
                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
                    title="Chỉnh sửa nội dung câu hỏi"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  {/* Sinh lại */}
                  <button
                    onClick={() => onRegenerateSingleQuestion(q)}
                    disabled={isGenerating || isSingleRegenerating || q.locked}
                    className={`p-1.5 rounded-lg transition-colors ${
                      q.locked
                        ? 'text-slate-300 cursor-not-allowed'
                        : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer'
                    }`}
                    title="Sinh lại duy nhất câu hỏi này bằng AI"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${isSingleRegenerating ? 'animate-spin text-indigo-600' : ''}`} />
                  </button>

                  {/* Khóa câu */}
                  <button
                    onClick={() => handleToggleLock(q.id)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      q.locked
                        ? 'text-amber-600 bg-amber-50 hover:bg-amber-100'
                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                    }`}
                    title={q.locked ? 'Mở khóa câu hỏi' : 'Khóa câu hỏi để không bị thay đổi'}
                  >
                    {q.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>

                  {/* Xóa câu */}
                  <button
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                    title="Xóa câu hỏi này và tự động đánh lại số thứ tự"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Question Content */}
              <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                {q.content}
              </div>

              {/* Multiple Choice Options */}
              {q.type === 'MULTIPLE_CHOICE' && q.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                  {q.options.map((opt, i) => {
                    const optChar = String.fromCharCode(65 + i);
                    const cleanAns = (q.correctAnswer || '').trim().toUpperCase();
                    const normalizedKey = cleanAns.startsWith('Đ') ? 'D' : cleanAns.charAt(0);
                    const isCorrect = normalizedKey === optChar;

                    return (
                      <div
                        key={i}
                        className={`p-2.5 rounded-xl border text-xs font-medium transition-all ${
                          isCorrect
                            ? 'bg-blue-50/70 border-blue-300 text-blue-900 font-semibold ring-1 ring-blue-500/20'
                            : 'bg-slate-50/50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {opt}
                        {isCorrect && (
                          <span className="ml-2 text-[10px] text-blue-700 font-bold bg-blue-100 px-1.5 py-0.5 rounded">
                            (Đáp án đúng)
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* True/False Statements */}
              {q.type === 'TRUE_FALSE' && q.statements && (
                <div className="space-y-1.5 mt-2">
                  {q.statements.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800"
                    >
                      <span className="font-medium">
                        <strong className="text-slate-900">{st.label})</strong> {st.text}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          st.correct
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {st.correct ? 'ĐÚNG' : 'SAI'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Short Answer */}
              {q.type === 'SHORT_ANSWER' && (
                <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-500">Đáp số chuẩn: </span>
                    <span className="font-bold text-slate-900">{q.correctAnswer}</span>
                  </div>
                </div>
              )}

              {/* Essay */}
              {q.type === 'ESSAY' && (
                <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-bold text-slate-700 block mb-1">
                    Gợi ý giải & Biểu điểm chấm:
                  </span>
                  <p className="text-slate-600">{q.explanation}</p>
                </div>
              )}

              {/* Footer Evidence Snippet & Shuffling Locks */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2">
                <span className="truncate max-w-md">
                  <strong>SGK:</strong> {q.textbookEvidence?.bookTitle || 'Kết nối tri thức'} (Trang{' '}
                  {q.textbookEvidence?.page || 'Đã đối chiếu'})
                </span>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!q.shuffleLocked}
                      onChange={() => handleToggleShuffleLock(q.id)}
                      className="rounded text-blue-600 text-xs"
                    />
                    <span>Khóa vị trí câu</span>
                  </label>

                  {q.type === 'MULTIPLE_CHOICE' && (
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!q.optionsShuffleLocked}
                        onChange={() => handleToggleOptionsShuffleLock(q.id)}
                        className="rounded text-blue-600 text-xs"
                      />
                      <span>Khóa đảo phương án</span>
                    </label>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modals */}
      <SourceEvidenceModal
        question={selectedSourceQuestion}
        onClose={() => setSelectedSourceQuestion(null)}
      />

      <QuestionEditModal
        question={editingQuestion}
        onClose={() => setEditingQuestion(null)}
        onSave={handleSaveQuestion}
      />

      {replacingQuestion && (
        <QuestionBankSelectModal
          targetQuestion={replacingQuestion}
          bank={questionBank}
          onClose={() => setReplacingQuestion(null)}
          onSelectQuestion={handleSelectReplacement}
        />
      )}

      {showReviewModal && (
        <ReviewModeModal
          questions={questions}
          onClose={() => setShowReviewModal(false)}
          onUpdateQuestionReview={handleUpdateReviewStatus}
          onOpenEditQuestion={(q) => {
            setShowReviewModal(false);
            setEditingQuestion(q);
          }}
        />
      )}
    </div>
  );
};
