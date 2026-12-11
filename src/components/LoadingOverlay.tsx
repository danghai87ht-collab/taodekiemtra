import React from 'react';
import { Loader2, CheckCircle2, Clock } from 'lucide-react';

export interface PipelinePhase {
  id: number;
  label: string;
  desc: string;
}

export const PIPELINE_PHASES: PipelinePhase[] = [
  { id: 1, label: 'Đang phân tích cấu hình đề', desc: 'Kiểm tra phân bổ điểm và 3 mức độ nhận thức theo CV 7991' },
  { id: 2, label: 'Đang đọc phạm vi bài học đã chọn', desc: 'Đồng bộ danh sách bài học và yêu cầu cần đạt từ Phụ lục 3' },
  { id: 3, label: 'Đang đối chiếu Phụ lục 1 (KHDH)', desc: 'Xác thực thời lượng và phân phối chương trình môn học' },
  { id: 4, label: 'Đang phân tích Phụ lục 3 (KHBD)', desc: 'Tự động nhận dạng bài học và hoạt động học đã hoàn thành' },
  { id: 5, label: 'Đang tra cứu SGK Kết nối tri thức (Bộ 2026)', desc: 'AI tự động nạp tri thức chuẩn từ bộ SGK dùng chung năm 2026' },
  { id: 6, label: 'Đang tạo Ma trận đề kiểm tra', desc: 'Tính toán phân bổ số câu và điểm chính xác theo cấu trúc' },
  { id: 7, label: 'Đang kiểm tra Ma trận', desc: 'Rà soát tổng điểm, số lệnh hỏi theo chuẩn CV 7991' },
  { id: 8, label: 'Đang tạo Bản đặc tả từ Ma trận', desc: 'Viết mô tả hành vi học sinh cho từng ô kiến thức' },
  { id: 9, label: 'Đang kiểm tra Bản đặc tả', desc: 'Đối chiếu khớp 100% từng dòng với Ma trận' },
  { id: 10, label: 'Đang xây dựng câu hỏi từ SGK KNTT 2026', desc: 'Tự động biên soạn 4 dạng câu hỏi bám sát SGK Kết nối tri thức' },
  { id: 11, label: 'Đang tạo đáp án và hướng dẫn chấm', desc: 'Lập bảng đáp án trắc nghiệm và biểu điểm tự luận chi tiết' },
  { id: 12, label: 'Kiểm tra chéo toàn bộ đề thi', desc: 'Hoàn tất quy trình kiểm định chất lượng đề' },
];

interface LoadingOverlayProps {
  currentPhaseIndex: number; // 0 to 11
  statusText?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  currentPhaseIndex,
  statusText,
}) => {
  const currentPhase = PIPELINE_PHASES[currentPhaseIndex] || PIPELINE_PHASES[0];
  const progressPercent = Math.round(((currentPhaseIndex + 1) / PIPELINE_PHASES.length) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-6 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto shadow-sm">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            HỆ THỐNG AI ĐANG TIẾN HÀNH XÂY DỰNG ĐỀ THI
          </h3>
          <p className="text-xs text-slate-500">
            Quy trình tự động gồm 12 pha kiểm soát chặt chẽ theo Công văn 7991/BGDĐT.
          </p>
        </div>

        {/* Current phase banner */}
        <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 text-center">
          <div className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">
            Giai đoạn {currentPhase.id} / 12 ({progressPercent}%)
          </div>
          <div className="text-base font-bold text-slate-900">
            {statusText || currentPhase.label}...
          </div>
          <p className="text-xs text-slate-600 mt-1">{currentPhase.desc}</p>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
          <div
            style={{ width: `${progressPercent}%` }}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 h-2.5 rounded-full transition-all duration-300"
          />
        </div>

        {/* Mini phase checklist */}
        <div className="max-h-48 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-100 text-xs">
          {PIPELINE_PHASES.map((phase, idx) => {
            const isDone = idx < currentPhaseIndex;
            const isCurrent = idx === currentPhaseIndex;

            return (
              <div
                key={phase.id}
                className={`pt-2 flex items-center justify-between ${
                  isCurrent
                    ? 'text-blue-700 font-bold'
                    : isDone
                    ? 'text-slate-500 font-medium'
                    : 'text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : isCurrent ? (
                    <Clock className="w-4 h-4 text-blue-600 animate-pulse shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-slate-200 shrink-0" />
                  )}
                  <span className="truncate">
                    {phase.id}. {phase.label}
                  </span>
                </div>
                <span className="text-[10px] shrink-0">
                  {isDone ? 'Đã xong' : isCurrent ? 'Đang chạy...' : 'Chờ'}
                </span>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-center text-slate-400 italic">
          Vui lòng không tắt hoặc tải lại trang web trong quá trình AI xây dựng đề.
        </p>
      </div>
    </div>
  );
};
