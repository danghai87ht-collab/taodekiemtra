import React from 'react';
import { ProjectState, QuestionBankItem } from '../types/exam';
import { formatVNDate } from '../utils/storage';
import { getOfficialExamSubjectName } from '../utils/subjectKnowledgeData';
import { getStructureMaxScore, formatScoreComma } from '../utils/examStructureUtils';
import {
  Sparkles,
  PlusCircle,
  Clock,
  Database,
  FolderKanban,
  BarChart3,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  School,
  FileText,
  Layers,
} from 'lucide-react';

interface DashboardProps {
  currentProject: ProjectState;
  projectsList: ProjectState[];
  questionBank: QuestionBankItem[];
  onStartNewExam: () => void;
  onOpenProject: (projectId: string) => void;
  onNavigateTab: (tab: 'dashboard' | 'builder' | 'bankExam' | 'bank' | 'projects' | 'guide') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  currentProject,
  projectsList,
  questionBank,
  onStartNewExam,
  onOpenProject,
  onNavigateTab,
}) => {
  const recentProjects = [...projectsList]
    .sort((a, b) => new Date(b.updatedAt || b.lastUpdated || 0).getTime() - new Date(a.updatedAt || a.lastUpdated || 0).getTime())
    .slice(0, 4);

  // Stats from current project
  const matrix = currentProject.matrix || [];
  const totalQuestions = currentProject.questions.length;
  const summary = currentProject.examStructure.summary;

  const topicStats = matrix.map((m) => {
    const qCount =
      (m.multipleChoice.recognition || 0) +
      (m.multipleChoice.comprehension || 0) +
      (m.multipleChoice.application || 0) +
      (m.trueFalse.recognition || 0) +
      (m.trueFalse.comprehension || 0) +
      (m.trueFalse.application || 0) +
      (m.shortAnswer.recognition || 0) +
      (m.shortAnswer.comprehension || 0) +
      (m.shortAnswer.application || 0) +
      (m.essay.recognition || 0) +
      (m.essay.comprehension || 0) +
      (m.essay.application || 0);
    return {
      topic: m.topic,
      questions: qCount,
      score: m.score,
      percentage: m.percentage,
    };
  });

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'VALID':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3" /> Hợp lệ
          </span>
        );
      case 'EXPORTED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
            Đã xuất Word
          </span>
        );
      case 'NEEDS_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
            Cần kiểm tra
          </span>
        );
      case 'GENERATING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 animate-pulse">
            Đang tạo
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
            Bản nháp
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none flex items-center justify-end pr-10">
          <School className="w-96 h-96 text-white" />
        </div>

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-xs text-white">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Hệ thống Khảo thí & Soạn đề chuẩn GDPT 2018
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white uppercase leading-tight drop-shadow-xs">
            TẠO ĐỀ KIỂM TRA THEO CÔNG VĂN 7991/BGDĐT
          </h1>

          <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
            Hỗ trợ giáo viên THCS tự động nhận dạng bài học từ Phụ lục 3, kết hợp tra cứu SGK Kết nối tri thức (Bộ dùng chung 2026) để biên soạn Ma trận, Bản đặc tả, Đề kiểm tra và Đáp án biểu điểm chuẩn Công văn 7991/BGDĐT.
            <span className="block mt-2 text-xs sm:text-sm font-semibold text-amber-200/95 italic">
              (Sản phẩm được phát triển bởi Đinh Đăng Hải - Giáo viên trường TH&THCS Ba Vì)
            </span>
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigateTab('bankExam')}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-emerald-500/25 transition-all cursor-pointer active:scale-98"
            >
              <Sparkles className="w-5 h-5 text-slate-950" />
              TẠO ĐỀ TỪ NGÂN HÀNG CÂU HỎI (MỚI)
            </button>

            <button
              onClick={onStartNewExam}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/25 transition-all cursor-pointer active:scale-98"
            >
              <PlusCircle className="w-5 h-5 text-slate-950" />
              TẠO ĐỀ KIỂM TRA MỚI (CV 7991)
            </button>

            <button
              onClick={() => onNavigateTab('builder')}
              className="inline-flex items-center gap-2 px-5 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl backdrop-blur-xs transition-colors cursor-pointer border border-white/20"
            >
              <BookOpen className="w-4 h-4" />
              Tiếp tục dự án đang mở
            </button>
          </div>
        </div>
      </div>

      {/* Danh mục các mục chức năng chính - Bố trí từ trên xuống dưới */}
      <div className="flex flex-col space-y-4">
        {/* MỤC MỚI: TẠO ĐỀ TỪ NGÂN HÀNG CÂU HỎI (5 BƯỚC KHÉP KÍN) */}
        <div
          onClick={() => onNavigateTab('bankExam')}
          className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-2xl border-2 border-indigo-400/80 p-5 sm:p-6 shadow-md hover:shadow-xl hover:border-indigo-300 transition-all cursor-pointer group flex flex-col space-y-3.5 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none -mr-10 -mt-10" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-300 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0 group-hover:scale-105 transition-transform font-black">
                <Sparkles className="w-6 h-6 text-slate-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
                    MÔ-ĐUN MỚI • 5 BƯỚC KHÉP KÍN
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/30">
                    AI Đối chiếu Phụ lục 1 & Ngân hàng
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white group-hover:text-amber-300 transition-colors mt-0.5">
                  AI TẠO ĐỀ THI TỰ ĐỘNG TỪ NGÂN HÀNG CÂU HỎI
                </h3>
              </div>
            </div>

            <div className="shrink-0 flex items-center">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black shadow-xs transition-colors">
                BẮT ĐẦU TẠO ĐỀ 5 BƯỚC <ArrowRight className="w-4 h-4 text-slate-950" />
              </span>
            </div>
          </div>

          <p className="text-xs text-blue-100/90 leading-relaxed relative z-10">
            Tải lên Phụ lục 1 và Ngân hàng câu hỏi; AI tự động đối chiếu và lựa chọn câu hỏi theo đúng phạm vi bài học và cấu trúc thang điểm 10.0. Tự động sinh Ma trận 19 cột và Bản đặc tả 16 cột khớp 100%, bảo lưu câu hỏi gốc và khóa phương án "Tất cả phương án trên" ở D.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-blue-800/60 text-[11px] text-blue-200 relative z-10">
            <span className="flex items-center gap-1 font-semibold"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> B1: Tải PL1 & Ngân hàng</span>
            <span className="text-blue-400">•</span>
            <span className="flex items-center gap-1 font-semibold"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> B2: Chọn bài học</span>
            <span className="text-blue-400">•</span>
            <span className="flex items-center gap-1 font-semibold"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> B3: Cấu trúc 10.0</span>
            <span className="text-blue-400">•</span>
            <span className="flex items-center gap-1 font-semibold"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> B4: AI chọn câu & Đổi câu</span>
            <span className="text-blue-400">•</span>
            <span className="flex items-center gap-1 font-semibold"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> B5: Ma trận, Bản đặc tả & Xuất .RAR</span>
          </div>
        </div>
        {/* Mục 1: Tạo đề mới (Selected Element) */}
        <div
          onClick={onStartNewExam}
          className="bg-white rounded-2xl border-2 border-blue-500/80 p-5 sm:p-6 shadow-sm hover:shadow-lg hover:border-blue-600 transition-all cursor-pointer group flex flex-col space-y-3.5 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full -z-0 opacity-70 group-hover:scale-110 transition-transform pointer-events-none" />

          {/* Phần 1 trên cùng: Icon + Tiêu đề + Badge quy trình */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0 group-hover:scale-105 transition-transform">
                <PlusCircle className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                    MỤC 1 • QUY TRÌNH CHÍNH
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Khuyến nghị
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-blue-700 transition-colors mt-0.5">
                  TẠO ĐỀ KIỂM TRA MỚI (CHUẨN CÔNG VĂN 7991/BGDĐT)
                </h3>
              </div>
            </div>

            <div className="shrink-0 flex items-center">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 group-hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors">
                <span>Bắt đầu tạo đề ngay</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </div>

          {/* Phần 2 ở giữa: Mô tả chi tiết */}
          <div className="relative z-10 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-4xl">
            Khởi tạo quy trình khảo thí 4 bước toàn diện: Thiết lập thông tin hành chính, cấu trúc ma trận 10.0 điểm, tải Phụ lục 3 nhận dạng bài học tự động kết nối SGK Kết nối tri thức (Bộ dùng chung 2026), thẩm định ngân hàng câu hỏi và xuất trọn bộ hồ sơ Word & file nén RAR.
          </div>

          {/* Phần 3 dưới cùng: Trình tự các bước thực hiện */}
          <div className="relative z-10 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-semibold">Trình tự thực hiện:</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium text-slate-700">1. Thông tin trường, môn, lớp</span>
            <span className="text-slate-300">→</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium text-slate-700">2. Cấu trúc điểm 10.0</span>
            <span className="text-slate-300">→</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium text-slate-700">3. Nhận dạng PL3 & SGK</span>
            <span className="text-slate-300">→</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium text-slate-700">4. Tạo đề & Đóng gói RAR</span>
          </div>
        </div>

        {/* Mục 2: Đề gần đây */}
        <div
          onClick={() => onNavigateTab('projects')}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer group flex flex-col space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                    MỤC 2 • ĐỀ KIỂM TRA ĐANG XỬ LÝ
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {projectsList.length} đề trong hệ thống
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors mt-0.5">
                  ĐỀ KIỂM TRA GẦN ĐÂY: {getOfficialExamSubjectName(currentProject.examConfig.subject)} – {currentProject.examConfig.grade} ({currentProject.examConfig.examType})
                </h3>
              </div>
            </div>

            <div className="shrink-0 flex items-center">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-50 group-hover:bg-indigo-600 text-indigo-700 group-hover:text-white rounded-xl text-xs font-bold transition-all">
                <span>Xem danh sách đề</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </div>

          <div className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Tiếp tục biên soạn hoặc chỉnh sửa đề thi đang mở. Quản lý trạng thái thẩm định, ma trận phân bổ, bảng đặc tả chi tiết và các mã đề hoán vị.
          </div>
        </div>

        {/* Mục 3: Ngân hàng câu hỏi */}
        <div
          onClick={() => onNavigateTab('bank')}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all cursor-pointer group flex flex-col space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                    MỤC 3 • NGUỒN NGỮ LIỆU CHUẨN
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {questionBank.length} câu hỏi lưu trữ
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors mt-0.5">
                  NGÂN HÀNG CÂU HỎI THẨM ĐỊNH SGK KẾT NỐI TRI THỨC
                </h3>
              </div>
            </div>

            <div className="shrink-0 flex items-center">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-50 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white rounded-xl text-xs font-bold transition-all">
                <span>Mở ngân hàng</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </div>

          <div className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Tra cứu và tái sử dụng các câu hỏi trắc nghiệm nhiều lựa chọn, đúng/sai, trả lời ngắn và tự luận có trích dẫn trang sách giáo khoa, hướng dẫn chấm và bảng phân tích mức độ chuẩn GDPT 2018.
          </div>
        </div>

        {/* Mục 4: Quản lý dự án */}
        <div
          onClick={() => onNavigateTab('projects')}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs hover:border-purple-400 hover:shadow-md transition-all cursor-pointer group flex flex-col space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <FolderKanban className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-100">
                    MỤC 4 • LƯU TRỮ VÀ SAO LƯU
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    Sao lưu JSON & khôi phục
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-purple-700 transition-colors mt-0.5">
                  QUẢN LÝ TẤT CẢ DỰ ÁN & HỒ SƠ ĐỀ THI
                </h3>
              </div>
            </div>

            <div className="shrink-0 flex items-center">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-50 group-hover:bg-purple-600 text-purple-700 group-hover:text-white rounded-xl text-xs font-bold transition-all">
                <span>Quản lý dự án</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </div>

          <div className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Quản trị các hồ sơ đề kiểm tra đã lưu: nhân bản đề thi theo khối lớp, đổi tên, xuất file sao lưu dự phòng JSON và phục hồi nhanh chóng khi chuyển đổi thiết bị.
          </div>
        </div>
      </div>

      {/* Two Column Layout: Recent Projects & Active Exam Structure Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Recent Projects (2 cols on lg) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              DỰ ÁN ĐỀ KIỂM TRA GẦN ĐÂY
            </h2>
            <button
              onClick={() => onNavigateTab('projects')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Xem tất cả ({projectsList.length}) →
            </button>
          </div>

          <div className="space-y-3">
            {recentProjects.map((proj) => (
              <div
                key={proj.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:border-blue-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
                      {proj.examConfig.subject} – {proj.examConfig.grade}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {proj.examConfig.examType} ({proj.examConfig.schoolYear})
                    </span>
                    {getStatusBadge(proj.status)}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {proj.title || `Đề kiểm tra ${proj.examConfig.subject}`}
                  </h3>
                  <div className="text-[11px] text-slate-400 flex items-center gap-3">
                    <span>Trường: {proj.examConfig.schoolName}</span>
                    <span>•</span>
                    <span>Cập nhật: {formatVNDate(proj.updatedAt || proj.lastUpdated)}</span>
                    <span>•</span>
                    <span>{proj.questions?.length || 0} câu ({proj.examConfig.durationMinutes}p)</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onOpenProject(proj.id)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
                  >
                    Mở đề thi
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Active Exam Structure Statistics */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              THỐNG KÊ CẤU TRÚC ĐỀ HIỆN TẠI
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {getOfficialExamSubjectName(currentProject.examConfig.subject)} - {currentProject.examConfig.grade} ({currentProject.examConfig.examType})
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500">TỔNG SỐ CÂU</div>
              <div className="text-xl font-black text-slate-900 mt-0.5">{totalQuestions}</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500">TỔNG ĐIỂM</div>
              <div className="text-xl font-black text-blue-700 mt-0.5 tabular-nums">
                {summary.totalScore.toFixed(1)} / {formatScoreComma(getStructureMaxScore(currentProject.examStructure))}
              </div>
            </div>
          </div>

          {/* Cognitive Level Breakdown */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Phân bố mức độ nhận thức
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between items-center text-slate-600 font-medium">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Nhận biết
                </span>
                <span className="font-bold text-slate-900">
                  {summary.recognitionScore}đ ({summary.recognitionPercent}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full"
                  style={{ width: `${summary.recognitionPercent}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-slate-600 font-medium pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Thông hiểu
                </span>
                <span className="font-bold text-slate-900">
                  {summary.comprehensionScore}đ ({summary.comprehensionPercent}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${summary.comprehensionPercent}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-slate-600 font-medium pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Vận dụng
                </span>
                <span className="font-bold text-slate-900">
                  {summary.applicationScore}đ ({summary.applicationPercent}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 rounded-full"
                  style={{ width: `${summary.applicationPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Topic Distribution Table calculated directly from Matrix */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Chủ đề & Trọng số kiểm tra
            </div>
            {topicStats.length === 0 ? (
              <div className="text-xs text-slate-400 py-2">Chưa có dữ liệu ma trận.</div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {topicStats.map((t, idx) => (
                  <div key={idx} className="bg-slate-50 p-2.5 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-slate-800">
                      <span className="truncate max-w-[180px]">{t.topic}</span>
                      <span className="text-blue-700 shrink-0">{t.score}đ ({t.percentage}%)</span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex justify-between">
                      <span>Số câu: {t.questions}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
