import React, { useState, useMemo } from 'react';
import { Question, QuestionBankItem } from '../types/exam';
import {
  Database,
  Search,
  Check,
  X,
  Sparkles,
  BookOpen,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

interface QuestionBankSelectModalProps {
  targetQuestion: Question;
  bank: QuestionBankItem[];
  onClose: () => void;
  onSelectQuestion: (bankItem: QuestionBankItem) => void;
}

export const QuestionBankSelectModal: React.FC<QuestionBankSelectModalProps> = ({
  targetQuestion,
  bank,
  onClose,
  onSelectQuestion,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterExactMatch, setFilterExactMatch] = useState(true);

  // Filter bank items: Prioritize compatible questions
  const sortedAndFiltered = useMemo(() => {
    return bank
      .map((item) => {
        // Calculate match score
        let score = 0;
        if (item.type === targetQuestion.type) score += 30;
        if (item.level === targetQuestion.level) score += 25;
        if (Math.abs(item.score - targetQuestion.score) < 0.01) score += 20;
        if (item.topic === targetQuestion.topic) score += 15;
        if (item.knowledgeUnit === targetQuestion.knowledgeUnit) score += 10;
        return { item, score };
      })
      .filter(({ item, score }) => {
        if (filterExactMatch && (item.type !== targetQuestion.type || item.level !== targetQuestion.level)) {
          return false;
        }

        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          const matchContent = item.content.toLowerCase().includes(q);
          const matchTopic = item.topic.toLowerCase().includes(q);
          const matchUnit = item.knowledgeUnit.toLowerCase().includes(q);
          if (!matchContent && !matchTopic && !matchUnit) return false;
        }
        return true;
      })
      .sort((a, b) => b.score - a.score);
  }, [bank, targetQuestion, searchTerm, filterExactMatch]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl flex flex-col overflow-hidden max-h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-600" />
              CHỌN CÂU HỎI THAY THẾ TỪ NGÂN HÀNG
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Đang thay cho <strong>Câu {targetQuestion.order}</strong> ({targetQuestion.type} - {targetQuestion.level} - {targetQuestion.score}đ)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Toggle */}
        <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm câu hỏi trong ngân hàng..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={filterExactMatch}
              onChange={(e) => setFilterExactMatch(e.target.checked)}
              className="rounded text-blue-600"
            />
            Chỉ hiện câu cùng dạng & cùng mức độ
          </label>
        </div>

        {/* List of candidate questions */}
        <div className="p-5 overflow-y-auto space-y-3 flex-1">
          {sortedAndFiltered.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs space-y-1">
              <p className="font-semibold text-slate-600">Không tìm thấy câu hỏi tương thích trong ngân hàng.</p>
              <p>Hãy thử bỏ tick "Chỉ hiện câu cùng dạng" hoặc dùng thanh tìm kiếm.</p>
            </div>
          ) : (
            sortedAndFiltered.map(({ item, score }) => {
              const isPerfectMatch = score >= 75;

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-blue-400 transition-all space-y-2.5 bg-white shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isPerfectMatch && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                          <Sparkles className="w-3 h-3 text-emerald-600" /> Tương thích cao ({score}%)
                        </span>
                      )}
                      <span className="text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                        {item.level}
                      </span>
                      <span className="text-xs text-blue-700 font-bold">{item.score} điểm</span>
                    </div>

                    <button
                      onClick={() => onSelectQuestion(item)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Thay câu này
                    </button>
                  </div>

                  <div className="text-xs font-medium text-slate-900 leading-relaxed">
                    {item.content}
                  </div>

                  {item.options && (
                    <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-600">
                      {item.options.map((opt, i) => (
                        <div key={i} className="p-1.5 bg-slate-50 rounded border border-slate-100 truncate">
                          {opt}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                    <span>Chủ đề: {item.topic}</span>
                    <span className="font-semibold text-emerald-700">Đáp án: {item.answer}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
