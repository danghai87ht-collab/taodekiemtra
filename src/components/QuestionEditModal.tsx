import React, { useState } from 'react';
import { Question, CognitiveLevel } from '../types/exam';
import { X, Save } from 'lucide-react';

interface QuestionEditModalProps {
  question: Question | null;
  onClose: () => void;
  onSave: (updated: Question) => void;
}

export const QuestionEditModal: React.FC<QuestionEditModalProps> = ({
  question,
  onClose,
  onSave,
}) => {
  if (!question) return null;

  const [form, setForm] = useState<Question>({ ...question });

  const handleOptionChange = (idx: number, text: string) => {
    const opts = [...(form.options || [])];
    opts[idx] = text;
    setForm({ ...form, options: opts });
  };

  const handleStatementChange = (idx: number, text: string, correct: boolean) => {
    const stmts = [...(form.statements || [])];
    stmts[idx] = { ...stmts[idx], text, correct };
    setForm({ ...form, statements: stmts });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">
            CHỈNH SỬA CÂU {form.order} ({form.type})
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* Level and Score */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Mức độ nhận thức:
              </label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value as CognitiveLevel })}
                className="w-full px-3 py-2 border rounded-lg bg-slate-50"
              >
                <option value="NHAN_BIET">Nhận biết</option>
                <option value="THONG_HIEU">Thông hiểu</option>
                <option value="VAN_DUNG">Vận dụng</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Điểm số:
              </label>
              <input
                type="number"
                step={0.25}
                min={0}
                value={form.score}
                onChange={(e) => setForm({ ...form, score: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 border rounded-lg bg-slate-50 font-bold text-blue-600"
              />
            </div>
          </div>

          {/* Content */}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Nội dung câu hỏi:
            </label>
            <textarea
              rows={3}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-xs font-medium"
            />
          </div>

          {/* Options if Multiple Choice */}
          {form.type === 'MULTIPLE_CHOICE' && form.options && (
            <div className="space-y-2">
              <label className="block font-semibold text-slate-600">
                Các phương án lựa chọn:
              </label>
              {form.options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-lg text-xs"
                  />
                  <input
                    type="radio"
                    name="correctOption"
                    checked={form.correctAnswer === String.fromCharCode(65 + idx)}
                    onChange={() =>
                      setForm({ ...form, correctAnswer: String.fromCharCode(65 + idx) })
                    }
                    className="w-4 h-4 text-blue-600 cursor-pointer"
                    title="Đánh dấu đáp án đúng"
                  />
                </div>
              ))}
              <p className="text-[11px] text-slate-400">
                Tick nút tròn bên phải phương án là đáp án đúng.
              </p>
            </div>
          )}

          {/* Statements if True/False */}
          {form.type === 'TRUE_FALSE' && form.statements && (
            <div className="space-y-2">
              <label className="block font-semibold text-slate-600">
                4 lệnh hỏi con a, b, c, d:
              </label>
              {form.statements.map((st, idx) => (
                <div key={st.id || idx} className="flex items-center gap-2">
                  <span className="font-bold w-4 text-center">{st.label})</span>
                  <input
                    type="text"
                    value={st.text}
                    onChange={(e) =>
                      handleStatementChange(idx, e.target.value, st.correct)
                    }
                    className="w-full px-3 py-1.5 border rounded-lg text-xs"
                  />
                  <select
                    value={st.correct ? 'true' : 'false'}
                    onChange={(e) =>
                      handleStatementChange(idx, st.text, e.target.value === 'true')
                    }
                    className={`px-2 py-1.5 border rounded-lg font-bold text-xs ${
                      st.correct ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                    }`}
                  >
                    <option value="true">ĐÚNG</option>
                    <option value="false">SAI</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          {/* Explanation / Answer Key */}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Đáp án / Lời giải / Hướng dẫn chấm:
            </label>
            <textarea
              rows={2}
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-xs"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Hủy
          </button>
          <button
            onClick={() => {
              onSave(form);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
};
