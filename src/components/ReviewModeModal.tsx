import React, { useState } from 'react';
import { Question, ReviewStatus } from '../types/exam';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Edit2,
  Lock,
  Unlock,
  Check,
} from 'lucide-react';

interface ReviewModeModalProps {
  questions: Question[];
  onClose: () => void;
  onUpdateQuestionReview: (questionId: string, status: ReviewStatus, notes?: string) => void;
  onOpenEditQuestion: (q: Question) => void;
}

export const ReviewModeModal: React.FC<ReviewModeModalProps> = ({
  questions,
  onClose,
  onUpdateQuestionReview,
  onOpenEditQuestion,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!questions || questions.length === 0) return null;

  const currentQ = questions[currentIndex] || questions[0];
  const approvedCount = questions.filter((q) => q.reviewStatus === 'APPROVED').length;
  const needsEditCount = questions.filter((q) => q.reviewStatus === 'NEEDS_EDIT').length;
  const pendingCount = questions.filter((q) => !q.reviewStatus || q.reviewStatus === 'PENDING').length;

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleApprove = () => {
    onUpdateQuestionReview(currentQ.id, 'APPROVED');
    handleNext();
  };

  const handleNeedsEdit = () => {
    onUpdateQuestionReview(currentQ.id, 'NEEDS_EDIT');
    handleNext();
  };

  const formatLevel = (lvl: string) => {
    switch (lvl) {
      case 'NHAN_BIET':
        return 'Nhận biết';
      case 'THONG_HIEU':
        return 'Thông hiểu';
      case 'VAN_DUNG':
        return 'Vận dụng';
      default:
        return lvl;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                CHẾ ĐỘ DUYỆT ĐỀ TỪNG CÂU
              </h3>
              <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                <span className="text-emerald-700 font-bold">✓ Đã duyệt: {approvedCount}</span>
                <span>•</span>
                <span className="text-rose-700 font-bold">⚠ Cần sửa: {needsEditCount}</span>
                <span>•</span>
                <span className="text-slate-600 font-bold">Chưa duyệt: {pendingCount}</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-xl text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Question Counter Progress */}
        <div className="bg-slate-100 px-6 py-2 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600 shrink-0">
          <span className="font-bold">
            Câu {currentIndex + 1} / {questions.length} (Thứ tự đề: Câu {currentQ.order})
          </span>
          <div className="flex items-center gap-1.5">
            {questions.map((q, idx) => (
              <button
                key={q.id}
                onClick={() => setCurrentIndex(idx)}
                className={`w-6 h-6 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                  idx === currentIndex
                    ? 'ring-2 ring-blue-500 scale-110 font-black'
                    : ''
                } ${
                  q.reviewStatus === 'APPROVED'
                    ? 'bg-emerald-500 text-white'
                    : q.reviewStatus === 'NEEDS_EDIT'
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-300 text-slate-700'
                }`}
                title={`Câu ${idx + 1}: ${q.reviewStatus || 'PENDING'}`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Modal Body: Active Question */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Metadata badges */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-800">
                {currentQ.type === 'MULTIPLE_CHOICE'
                  ? 'Trắc nghiệm nhiều lựa chọn'
                  : currentQ.type === 'TRUE_FALSE'
                  ? 'Đúng/Sai'
                  : currentQ.type === 'SHORT_ANSWER'
                  ? 'Trả lời ngắn'
                  : 'Tự luận'}
              </span>
              <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                {formatLevel(currentQ.level)}
              </span>
              <span className="text-xs font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                {currentQ.score} điểm
              </span>
            </div>

            <div className="flex items-center gap-2">
              {currentQ.reviewStatus === 'APPROVED' ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ĐÃ DUYỆT
                </span>
              ) : currentQ.reviewStatus === 'NEEDS_EDIT' ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-800 bg-rose-100 px-2.5 py-1 rounded-lg">
                  <AlertCircle className="w-3.5 h-3.5" /> CẦN SỬA
                </span>
              ) : (
                <span className="text-xs text-slate-500 font-medium">CHƯA DUYỆT</span>
              )}

              <button
                onClick={() => onOpenEditQuestion(currentQ)}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                <Edit2 className="w-3.5 h-3.5 text-blue-600" /> Sửa câu
              </button>
            </div>
          </div>

          {/* Topic & YCCD */}
          <div className="text-xs text-slate-600 bg-slate-50/70 p-3 rounded-xl border border-slate-100 space-y-1">
            <div className="font-semibold text-slate-800">
              Chủ đề: {currentQ.topic} • Đơn vị kiến thức: {currentQ.knowledgeUnit}
            </div>
            <div className="text-[11px] text-slate-500">
              Yêu cầu cần đạt: <em>{currentQ.learningOutcome}</em>
            </div>
          </div>

          {/* Question Content */}
          <div className="text-sm font-semibold text-slate-900 leading-relaxed bg-white p-4 rounded-xl border border-slate-200">
            {currentQ.content}
          </div>

          {/* Options if MC */}
          {currentQ.type === 'MULTIPLE_CHOICE' && currentQ.options && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {currentQ.options.map((opt, oIdx) => {
                const isCorrect = currentQ.correctAnswer.startsWith(String.fromCharCode(65 + oIdx));
                return (
                  <div
                    key={oIdx}
                    className={`p-2.5 rounded-xl border ${
                      isCorrect
                        ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {opt}
                  </div>
                );
              })}
            </div>
          )}

          {/* Statements if TF */}
          {currentQ.type === 'TRUE_FALSE' && currentQ.statements && (
            <div className="space-y-1.5 text-xs">
              {currentQ.statements.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between p-2 bg-slate-50 rounded-xl border border-slate-200"
                >
                  <span>
                    <strong>{st.label})</strong> {st.text}
                  </span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded text-[11px] ${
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

          {/* Answer Key & Explanation */}
          <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 text-xs space-y-1">
            <div className="font-bold text-emerald-900">
              Đáp án chính xác: {currentQ.correctAnswer}
            </div>
            {currentQ.explanation && (
              <div className="text-[11px] text-slate-600">
                <strong>Giải thích:</strong> {currentQ.explanation}
              </div>
            )}
          </div>

          {/* SGK Evidence */}
          {currentQ.textbookEvidence && (
            <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-200 text-xs text-slate-600 space-y-1">
              <div className="font-bold text-blue-900 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                Căn cứ SGK: {currentQ.textbookEvidence.fileName}{' '}
                {currentQ.textbookEvidence.page ? `(Trang ${currentQ.textbookEvidence.page})` : ''}
              </div>
              {currentQ.textbookEvidence.excerpt && (
                <div className="text-[11px] text-slate-500 italic bg-white p-2 rounded border border-blue-100">
                  "{currentQ.textbookEvidence.excerpt}"
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Câu trước
            </button>
            <button
              onClick={handleNext}
              disabled={currentIndex === questions.length - 1}
              className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              Câu sau <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Action buttons: DUYỆT / CẦN SỬA */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleNeedsEdit}
              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-600" /> CẦN SỬA
            </button>

            <button
              onClick={handleApprove}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-500/20 cursor-pointer flex items-center gap-1.5 active:scale-98"
            >
              <Check className="w-4 h-4" /> DUYỆT CÂU NÀY
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
