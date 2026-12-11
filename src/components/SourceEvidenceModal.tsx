import React from 'react';
import { Question } from '../types/exam';
import { BookOpen, FileText, CheckCircle2, X, Tag, Award } from 'lucide-react';

interface SourceEvidenceModalProps {
  question: Question | null;
  onClose: () => void;
}

export const SourceEvidenceModal: React.FC<SourceEvidenceModalProps> = ({
  question,
  onClose,
}) => {
  if (!question) return null;

  const getLevelBadge = (level: string) => {
    switch (level) {
      case 'NHAN_BIET':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">Nhận biết</span>;
      case 'THONG_HIEU':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">Thông hiểu</span>;
      case 'VAN_DUNG':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">Vận dụng</span>;
      default:
        return <span>{level}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                TRUY VẾT CĂN CỨ SÁCH GIÁO KHOA
              </h3>
              <p className="text-xs text-slate-500">
                Câu {question.order} • {question.type} • {question.score} điểm
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Traceability Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div>
            <span className="text-slate-400 block font-medium">Mức độ nhận thức:</span>
            <div className="mt-1">{getLevelBadge(question.level)}</div>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Mã dòng Ma trận:</span>
            <span className="font-mono font-bold text-slate-800 mt-1 block">
              {question.matrixReferenceId || 'M-01'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Mã Bản đặc tả:</span>
            <span className="font-mono font-bold text-slate-800 mt-1 block">
              {question.specificationReferenceId || 'S-01'}
            </span>
          </div>
        </div>

        {/* Content details */}
        <div className="space-y-3 text-xs">
          <div>
            <span className="font-bold text-slate-700 uppercase tracking-wide block mb-1">
              Chủ đề & Đơn vị kiến thức:
            </span>
            <p className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 font-semibold text-slate-900">
              {question.topic} → {question.knowledgeUnit}
            </p>
          </div>

          <div>
            <span className="font-bold text-slate-700 uppercase tracking-wide block mb-1">
              Yêu cầu cần đạt chuẩn (Chương trình GDPT 2018):
            </span>
            <p className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-200 text-blue-900 font-medium">
              {question.learningOutcome}
            </p>
          </div>

          <div>
            <span className="font-bold text-slate-700 uppercase tracking-wide block mb-1">
              Tài liệu Sách giáo khoa làm căn cứ:
            </span>
            <div className="bg-emerald-50/60 p-3 rounded-lg border border-emerald-200 space-y-1.5 text-emerald-950">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <FileText className="w-4 h-4 text-emerald-600" />
                {question.textbookEvidence?.bookTitle || 'Sách giáo khoa Kết nối tri thức với cuộc sống'}
              </div>
              <div className="text-emerald-800 text-[11px]">
                <strong>Tệp nguồn:</strong> {question.textbookEvidence?.fileName || 'SGK_Chuan.pdf'}
                {question.textbookEvidence?.page && (
                  <span className="ml-3 font-bold text-emerald-900">
                    Trang: {question.textbookEvidence.page}
                  </span>
                )}
              </div>
              <div className="pt-2 border-t border-emerald-200/80">
                <span className="font-bold text-emerald-900 text-[11px] block mb-0.5">
                  Đoạn trích dẫn nguyên văn làm bằng chứng:
                </span>
                <p className="italic text-slate-700 bg-white/80 p-2 rounded border border-emerald-100">
                  "{question.textbookEvidence?.excerpt || 'Không tìm thấy trích dẫn cụ thể'}"
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
