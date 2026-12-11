import React from 'react';
import { AnswerItem, Question } from '../types/exam';
import { CheckCircle2, FileText, Sparkles } from 'lucide-react';
import { calculateMCAnswerStats } from '../utils/questionBalancer';

interface AnswerViewerProps {
  answers: AnswerItem[];
  questions: Question[];
  onRegenerateAnswers: () => void;
  isGenerating: boolean;
}

export const AnswerViewer: React.FC<AnswerViewerProps> = ({
  answers,
  questions,
  onRegenerateAnswers,
  isGenerating,
}) => {
  const objectiveAnswers = answers.filter((a) => a.type !== 'ESSAY');
  const essayAnswers = answers.filter((a) => a.type === 'ESSAY');
  const mcStats = calculateMCAnswerStats(questions);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase">
            ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM THI CHUẨN
          </h3>
          <p className="text-xs text-slate-500">
            Bao gồm bảng đáp án trắc nghiệm khách quan (A, Đ/S, Trả lời ngắn) và Hướng dẫn chấm tự luận chia bước.
          </p>
        </div>

        <button
          onClick={onRegenerateAnswers}
          disabled={isGenerating}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg text-xs cursor-pointer border border-blue-200 shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isGenerating ? 'ĐANG CẬP NHẬT...' : 'CẬP NHẬT LẠI ĐÁP ÁN'}
        </button>
      </div>

      {/* Part 1: Bảng đáp án trắc nghiệm khách quan */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            <h4 className="text-sm font-bold text-slate-900 uppercase">
              I. BẢNG ĐÁP ÁN TRẮC NGHIỆM KHÁCH QUAN ({objectiveAnswers.length} CÂU)
            </h4>
          </div>

          {mcStats.total > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              <span className="text-slate-500 font-semibold text-[11px]">Tỉ lệ đáp án:</span>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold border border-blue-200 text-[11px]">
                A: {mcStats.counts.A} ({mcStats.percentages.A}%)
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 text-[11px]">
                B: {mcStats.counts.B} ({mcStats.percentages.B}%)
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold border border-amber-200 text-[11px]">
                C: {mcStats.counts.C} ({mcStats.percentages.C}%)
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-bold border border-purple-200 text-[11px]">
                D: {mcStats.counts.D} ({mcStats.percentages.D}%)
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {objectiveAnswers.map((ans) => {
            const relatedQ = questions.find((q) => q.id === ans.questionId);

            return (
              <div
                key={ans.questionId}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center shadow-2xs hover:border-blue-300 transition-colors"
              >
                <div className="text-[11px] font-bold text-slate-500">
                  CÂU {ans.order}
                </div>
                <div className="text-base font-extrabold text-blue-700 mt-1 break-words">
                  {ans.answerKey || relatedQ?.correctAnswer || '-'}
                </div>
                <div className="text-[10px] text-slate-500 font-medium mt-1">
                  {ans.score} điểm
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Part 2: Hướng dẫn chấm tự luận chi tiết */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileText className="w-4 h-4 text-indigo-600" />
          <h4 className="text-sm font-bold text-slate-900 uppercase">
            II. HƯỚNG DẪN CHẤM VÀ BIỂU ĐIỂM TỰ LUẬN
          </h4>
        </div>

        {essayAnswers.length === 0 ? (
          <p className="text-xs text-slate-500 italic">Đề thi không có câu tự luận.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-300">
                  <th className="p-3 border-r border-slate-300 w-16 text-center">Câu</th>
                  <th className="p-3 border-r border-slate-300 w-28 text-center">Bước / Ý</th>
                  <th className="p-3 border-r border-slate-300">
                    Nội dung yêu cầu cần đạt (Đáp án chi tiết)
                  </th>
                  <th className="p-3 w-20 text-center">Điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {essayAnswers.map((ans) => {
                  const rubrics = ans.rubric || [
                    { step: 'Toàn câu', content: ans.explanation || 'Theo hướng dẫn chung', score: ans.score },
                  ];

                  return (
                    <React.Fragment key={ans.questionId}>
                      {rubrics.map((r, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/60">
                          {rIdx === 0 && (
                            <td
                              rowSpan={rubrics.length}
                              className="p-3 border-r border-slate-200 text-center font-bold text-slate-900 align-top bg-slate-50/40"
                            >
                              Câu {ans.order}
                              <span className="block text-[10px] text-blue-700 mt-1 font-semibold">
                                ({ans.score}đ)
                              </span>
                            </td>
                          )}
                          <td className="p-3 border-r border-slate-200 font-semibold text-slate-700 text-center">
                            {r.step}
                          </td>
                          <td className="p-3 border-r border-slate-200 leading-relaxed text-slate-800">
                            {r.content}
                          </td>
                          <td className="p-3 text-center font-bold text-blue-700">
                            {r.score.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
