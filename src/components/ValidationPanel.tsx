import React, { useState } from 'react';
import { ValidationResult, ProjectState } from '../types/exam';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Sparkles,
  FileCheck2,
  FolderArchive,
  Layers,
  FileText,
  Table,
  Check,
  ArrowRight,
  RefreshCw,
  Info,
  Scale,
  BookOpen,
} from 'lucide-react';
import {
  exportFullDossierArchive,
  exportAllExamVersionsArchive,
  exportFullDossierCombinedDocx,
  triggerBlobDownload,
  sanitizeFileNamePart,
  getOfficialExamSubjectName,
} from '../services/wordExportService';
import { getStructureMaxScore, formatScoreComma } from '../utils/examStructureUtils';

interface ValidationPanelProps {
  validation: ValidationResult;
  project?: ProjectState;
  onAutoFix?: () => void;
  isAutoFixing?: boolean;
  onNavigateTab?: (tab: 'matrix' | 'specification' | 'exam' | 'answers' | 'versions') => void;
}

export const ValidationPanel: React.FC<ValidationPanelProps> = ({
  validation,
  project,
  onAutoFix,
  isAutoFixing = false,
  onNavigateTab,
}) => {
  const { checkedItems, errors, warnings, valid } = validation;
  const [quickExporting, setQuickExporting] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Check multiple choice answer distribution if project is present
  const mcQuestions = project?.questions?.filter((q) => q.type === 'MULTIPLE_CHOICE') || [];
  const mcCount = mcQuestions.length;
  const aCount = mcQuestions.filter((q) => (q.correctAnswer || '').trim().toUpperCase() === 'A').length;
  const bCount = mcQuestions.filter((q) => (q.correctAnswer || '').trim().toUpperCase() === 'B').length;
  const cCount = mcQuestions.filter((q) => (q.correctAnswer || '').trim().toUpperCase() === 'C').length;
  const dCount = mcQuestions.filter((q) => (q.correctAnswer || '').trim().toUpperCase() === 'D').length;

  const isMcBalanced =
    mcCount === 0 ||
    (mcCount >= 4 &&
      Math.abs(aCount - mcCount / 4) <= 1 &&
      Math.abs(bCount - mcCount / 4) <= 1 &&
      Math.abs(cCount - mcCount / 4) <= 1 &&
      Math.abs(dCount - mcCount / 4) <= 1);

  const versionsCount = project?.examVersions?.length || 0;
  const has4Versions = versionsCount >= 4;

  const handleQuickExportDossier = async () => {
    if (!project || !valid || quickExporting) return;
    try {
      setQuickExporting('dossier');
      const officialSubject = getOfficialExamSubjectName(project.examConfig.subject);
      const mon = sanitizeFileNamePart(officialSubject);
      const lop = sanitizeFileNamePart(project.examConfig.grade);
      const loaiDe = sanitizeFileNamePart(project.examConfig.examType);
      const blob = await exportFullDossierArchive(project, '101');
      triggerBlobDownload(blob, `HoSoKiemTra_DayDu_${mon}_${lop}_${loaiDe}.rar`);
      setExportNotice('Đã xuất thành công Hồ sơ kiểm tra đầy đủ (.rar)');
      setTimeout(() => setExportNotice(null), 4000);
    } catch (e: any) {
      alert('Lỗi xuất file: ' + e.message);
    } finally {
      setQuickExporting(null);
    }
  };

  const handleQuickExportVersions = async () => {
    if (!project || !valid || quickExporting) return;
    try {
      setQuickExporting('versions');
      const officialSubject = getOfficialExamSubjectName(project.examConfig.subject);
      const mon = sanitizeFileNamePart(officialSubject);
      const lop = sanitizeFileNamePart(project.examConfig.grade);
      const loaiDe = sanitizeFileNamePart(project.examConfig.examType);
      const blob = await exportAllExamVersionsArchive(project);
      triggerBlobDownload(blob, `TatCaMaDeThi_${mon}_${lop}_${loaiDe}.rar`);
      setExportNotice('Đã xuất thành công Tất cả các mã đề thi (.rar)');
      setTimeout(() => setExportNotice(null), 4000);
    } catch (e: any) {
      alert('Lỗi xuất file: ' + e.message);
    } finally {
      setQuickExporting(null);
    }
  };

  const handleQuickExportCombined = async () => {
    if (!project || !valid || quickExporting) return;
    try {
      setQuickExporting('combined');
      const officialSubject = getOfficialExamSubjectName(project.examConfig.subject);
      const mon = sanitizeFileNamePart(officialSubject);
      const lop = sanitizeFileNamePart(project.examConfig.grade);
      const loaiDe = sanitizeFileNamePart(project.examConfig.examType);
      const blob = await exportFullDossierCombinedDocx(project, '101');
      triggerBlobDownload(blob, `HoSoKiemTra_4Trong1_${mon}_${lop}_${loaiDe}.docx`);
      setExportNotice('Đã xuất thành công File Word gộp 4-trong-1 (.docx)');
      setTimeout(() => setExportNotice(null), 4000);
    } catch (e: any) {
      alert('Lỗi xuất file: ' + e.message);
    } finally {
      setQuickExporting(null);
    }
  };

  const maxScoreLabel = formatScoreComma(getStructureMaxScore(project?.examStructure));

  // 5 Specialized Inspection Pillars
  const pillars = [
    {
      title: '1. CẤU TRÚC & THANG ĐIỂM',
      desc: `Tổng điểm bắt buộc ${maxScoreLabel}/${maxScoreLabel}, tổng tỉ lệ 100%, phân bổ Biết - Hiểu - Vận dụng`,
      pass: checkedItems.totalScoreValid && checkedItems.percentageValid,
      tab: 'matrix' as const,
      metrics: [
        { label: `Tổng điểm ${maxScoreLabel}`, pass: checkedItems.totalScoreValid },
        { label: 'Tỉ lệ 100%', pass: checkedItems.percentageValid },
      ],
    },
    {
      title: '2. MA TRẬN ĐỀ THI (19 CỘT)',
      desc: 'Ma trận chuẩn Công văn 7991, phân bố từng đơn vị kiến thức và số lượng câu hỏi',
      pass: checkedItems.matrixValid,
      tab: 'matrix' as const,
      metrics: [
        { label: 'Khung ma trận 19 cột', pass: checkedItems.matrixValid },
        { label: 'Phạm vi kiến thức', pass: checkedItems.knowledgeScopeValid },
      ],
    },
    {
      title: '3. BẢN ĐẶC TẢ ĐỀ THI (16 CỘT)',
      desc: 'Khớp 1-1 với từng ô của Ma trận và mô tả chi tiết Yêu cầu cần đạt (YCCĐ)',
      pass: checkedItems.specMatchesMatrix,
      tab: 'specification' as const,
      metrics: [
        { label: 'Khớp 1-1 với Ma trận', pass: checkedItems.specMatchesMatrix },
        { label: 'Yêu cầu cần đạt đầy đủ', pass: checkedItems.knowledgeScopeValid },
      ],
    },
    {
      title: '4. ĐỀ KIỂM TRA CHÍNH THỨC',
      desc: 'Đủ số lượng câu, cân bằng 25% A-B-C-D cho trắc nghiệm, trích dẫn SGK 2026',
      pass: checkedItems.questionCountsMatch && checkedItems.sourcesValid && checkedItems.noDuplicateQuestions,
      tab: 'exam' as const,
      metrics: [
        { label: 'Đủ số lượng câu hỏi', pass: checkedItems.questionCountsMatch },
        { label: 'Cân bằng 25% A/B/C/D', pass: isMcBalanced },
        { label: 'Căn cứ trích dẫn SGK', pass: checkedItems.sourcesValid },
        { label: 'Không trùng lặp câu', pass: checkedItems.noDuplicateQuestions },
      ],
    },
    {
      title: '5. ĐÁP ÁN & BIỂU ĐIỂM',
      desc: 'Đáp án chi tiết, biểu điểm từng bước chấm cho tự luận, khớp 100% đề thi',
      pass: checkedItems.answersComplete,
      tab: 'answers' as const,
      metrics: [
        { label: 'Đáp án đầy đủ 100%', pass: checkedItems.answersComplete },
        { label: 'Biểu điểm tự luận chi tiết', pass: checkedItems.answersComplete },
      ],
    },
  ];

  const passCount = Object.values(checkedItems).filter(Boolean).length;
  const totalCount = Object.values(checkedItems).length;

  return (
    <div className="space-y-6">
      {exportNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
        {/* Title Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                valid
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/20'
                  : 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-rose-500/20'
              }`}
            >
              {valid ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  RÀ SOÁT ĐIỀU KIỆN XUẤT HỒ SƠ & BỘ MÃ ĐỀ THI
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">
                  CV 7991/BGDĐT
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Kiểm định chéo toàn diện 5 thành phần: Cấu trúc, Ma trận 19 cột, Bản đặc tả 16 cột, Đề kiểm tra và Đáp án.
              </p>
            </div>
          </div>

          {/* Quick status pill */}
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Tiêu chí đạt chuẩn</div>
              <div className="text-sm font-black text-slate-800">
                {passCount} / {totalCount} tiêu chí
              </div>
            </div>
            <div>
              {valid ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ĐỦ ĐIỀU KIỆN XUẤT HỒ SƠ & MÃ ĐỀ
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black bg-rose-100 text-rose-800 border border-rose-200 shadow-xs animate-pulse">
                  <XCircle className="w-4 h-4 text-rose-600" />
                  CHƯA ĐỦ ĐIỀU KIỆN ({errors.length} LỖI CẦN SỬA)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 2 Main Readiness Cards: Hồ sơ đầy đủ & Bộ mã đề */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Hồ sơ kiểm tra đầy đủ */}
          <div
            className={`p-4 rounded-2xl border transition-all ${
              valid
                ? 'bg-gradient-to-br from-emerald-50/70 to-teal-50/50 border-emerald-200 text-emerald-950'
                : 'bg-gradient-to-br from-rose-50/70 to-orange-50/50 border-rose-200 text-rose-950'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    valid ? 'bg-emerald-600 text-white' : 'bg-rose-500 text-white'
                  }`}
                >
                  <FolderArchive className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wide">
                    1. HỒ SƠ KIỂM TRA ĐẦY ĐỦ (4 PHẦN)
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Ma trận + Bản đặc tả + Đề thi + Đáp án & Biểu điểm
                  </p>
                </div>
              </div>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                  valid ? 'bg-emerald-200 text-emerald-900' : 'bg-rose-200 text-rose-900'
                }`}
              >
                {valid ? 'Sẵn sàng' : 'Chưa đạt'}
              </span>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-200/60 grid grid-cols-2 gap-2 text-[11px]">
              <div className="flex items-center gap-1.5">
                {checkedItems.matrixValid ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-500" />
                )}
                <span>Ma trận {maxScoreLabel}đ (19 cột)</span>
              </div>
              <div className="flex items-center gap-1.5">
                {checkedItems.specMatchesMatrix ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-500" />
                )}
                <span>Bản đặc tả 1-1 (16 cột)</span>
              </div>
              <div className="flex items-center gap-1.5">
                {checkedItems.questionCountsMatch && checkedItems.sourcesValid ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-500" />
                )}
                <span>Đề thi đủ câu + trích dẫn</span>
              </div>
              <div className="flex items-center gap-1.5">
                {checkedItems.answersComplete ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-500" />
                )}
                <span>Đáp án & Biểu điểm khớp</span>
              </div>
            </div>
          </div>

          {/* Card 2: Bộ mã đề thi hoán vị */}
          <div
            className={`p-4 rounded-2xl border transition-all ${
              valid && has4Versions
                ? 'bg-gradient-to-br from-blue-50/70 to-indigo-50/50 border-blue-200 text-blue-950'
                : 'bg-gradient-to-br from-amber-50/70 to-orange-50/50 border-amber-200 text-amber-950'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    valid && has4Versions ? 'bg-blue-600 text-white' : 'bg-amber-500 text-white'
                  }`}
                >
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wide">
                    2. BỘ CÁC MÃ ĐỀ THI HOÁN VỊ
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Mã đề 101, 102, 103, 104 + Bảng đối chiếu đáp án
                  </p>
                </div>
              </div>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                  valid && has4Versions ? 'bg-blue-200 text-blue-900' : 'bg-amber-200 text-amber-900'
                }`}
              >
                {has4Versions ? `${versionsCount} Mã đề` : 'Cần khởi tạo'}
              </span>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-200/60 grid grid-cols-2 gap-2 text-[11px]">
              <div className="flex items-center gap-1.5">
                {has4Versions ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                )}
                <span>Mã đề 101, 102, 103, 104</span>
              </div>
              <div className="flex items-center gap-1.5">
                {isMcBalanced ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                )}
                <span>Cân bằng 25% A/B/C/D ({aCount}A, {bCount}B, {cCount}C, {dCount}D)</span>
              </div>
              <div className="flex items-center gap-1.5">
                {valid ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-500" />
                )}
                <span>Hoán vị câu & đáp án chuẩn</span>
              </div>
              <div className="flex items-center gap-1.5">
                {has4Versions ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                )}
                <span>Bảng ma trận đối chiếu</span>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            AUTO-FIX ACTION BANNER (WHEN NOT YET VALID)
            ========================================================================= */}
        {!valid && (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 p-6 text-white shadow-xl">
            {/* Background glowing decoration */}
            <div className="absolute top-0 right-0 -mt-6 -mr-6 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-1/3 -mb-8 w-44 h-44 rounded-full bg-blue-400/10 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/20 text-white text-[11px] font-black uppercase tracking-wider backdrop-blur-xs">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  CHỨC NĂNG TỰ ĐỘNG SỬA TOÀN BỘ LỖI HỒ SƠ
                </div>
                <h4 className="text-lg sm:text-xl font-black text-white leading-tight">
                  Chưa đủ điều kiện xuất đề? Bấm để tự động rà soát và khắc phục ngay!
                </h4>
                <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                  Hệ thống sẽ tự động rà soát đối chiếu toàn diện: chuẩn hóa Cấu trúc & Ma trận <strong>{maxScoreLabel} điểm</strong>, đồng bộ Bản đặc tả khớp 1-1, kiểm tra số lượng câu hỏi, <strong>cân bằng chuẩn 25% A / 25% B / 25% C / 25% D</strong>, trích dẫn SGK 2026, tái lập Đáp án 100% khớp đề và tạo sẵn <strong>4 mã đề hoán vị (101, 102, 103, 104)</strong> để mở khóa nút xuất hồ sơ.
                </p>
              </div>

              <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2">
                <button
                  onClick={onAutoFix}
                  disabled={isAutoFixing}
                  className={`px-6 py-4 rounded-xl font-black text-sm uppercase tracking-wide transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2.5 ${
                    isAutoFixing
                      ? 'bg-amber-400 text-slate-900 cursor-wait'
                      : 'bg-amber-400 hover:bg-amber-300 active:scale-98 text-slate-950 shadow-amber-400/30'
                  }`}
                >
                  {isAutoFixing ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>ĐANG TỰ ĐỘNG SỬA TOÀN DIỆN...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5 fill-current text-slate-950" />
                      <span>TỰ ĐỘNG SỬA LỖI & MỞ KHÓA XUẤT</span>
                    </>
                  )}
                </button>
                <span className="text-[11px] text-blue-200 text-center sm:text-right font-medium">
                  Rà soát toàn diện chỉ trong 1 thao tác duy nhất
                </span>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            QUICK EXPORT ACTION BANNER (WHEN VALID)
            ========================================================================= */}
        {valid && (
          <div className="rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-black">
                    HỒ SƠ VÀ BỘ MÃ ĐỀ ĐÃ ĐỦ ĐIỀU KIỆN XUẤT CHÍNH THỨC!
                  </h4>
                  <p className="text-xs text-emerald-100">
                    Toàn bộ 9 tiêu chí của Công văn 7991 đã đạt chuẩn 100%. Chọn định dạng để tải về:
                  </p>
                </div>
              </div>

              {onAutoFix && (
                <button
                  onClick={onAutoFix}
                  disabled={isAutoFixing}
                  className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
                  title="Chạy lại cân bằng 25% A/B/C/D và đồng bộ nếu bạn vừa chỉnh sửa đề thi"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isAutoFixing ? 'animate-spin' : ''}`} />
                  <span>Rà soát lại</span>
                </button>
              )}
            </div>

            {/* Quick Export Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <button
                onClick={handleQuickExportDossier}
                disabled={Boolean(quickExporting)}
                className="px-4 py-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 font-black text-xs transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 group"
              >
                <FolderArchive className="w-4 h-4 text-emerald-700 group-hover:scale-110 transition-transform" />
                <span>Xuất Hồ sơ đầy đủ (.RAR)</span>
              </button>

              <button
                onClick={handleQuickExportVersions}
                disabled={Boolean(quickExporting)}
                className="px-4 py-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 font-black text-xs transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 group"
              >
                <Layers className="w-4 h-4 text-emerald-700 group-hover:scale-110 transition-transform" />
                <span>Xuất Tất cả mã đề (.RAR)</span>
              </button>

              <button
                onClick={handleQuickExportCombined}
                disabled={Boolean(quickExporting)}
                className="px-4 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4 text-emerald-200" />
                <span>Xuất File Word 4-trong-1 (.DOCX)</span>
              </button>
            </div>
          </div>
        )}

        {/* 5 Specialized Inspection Pillars */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Scale className="w-4 h-4 text-blue-600" />
              CHI TIẾT 5 TRỤ CỘT KIỂM ĐỊNH CHUYÊN MÔN
            </h4>
            <span className="text-[11px] text-slate-500 font-medium">
              Bấm vào từng trụ cột để chuyển nhanh sang phần tương ứng
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pillars.map((pillar, idx) => (
              <div
                key={idx}
                onClick={() => onNavigateTab && onNavigateTab(pillar.tab)}
                className={`p-4 rounded-xl border transition-all cursor-pointer hover:shadow-md flex flex-col justify-between ${
                  pillar.pass
                    ? 'bg-slate-50/60 border-slate-200 hover:border-emerald-300'
                    : 'bg-rose-50/40 border-rose-200 hover:border-rose-400'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-black text-slate-900">{pillar.title}</span>
                    {pillar.pass ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                        <Check className="w-3 h-3 text-emerald-600" /> Đạt
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full shrink-0">
                        <XCircle className="w-3 h-3 text-rose-600" /> Cần sửa
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">{pillar.desc}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 space-y-1.5">
                  {pillar.metrics.map((m, mIdx) => (
                    <div key={mIdx} className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-600">{m.label}</span>
                      {m.pass ? (
                        <span className="text-emerald-600 font-bold">✓</span>
                      ) : (
                        <span className="text-rose-600 font-bold">✗</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Extra Card: Multiple Choice Balance (25% A/B/C/D) */}
            <div
              onClick={() => onNavigateTab && onNavigateTab('exam')}
              className={`p-4 rounded-xl border transition-all cursor-pointer hover:shadow-md flex flex-col justify-between ${
                isMcBalanced
                  ? 'bg-slate-50/60 border-slate-200 hover:border-emerald-300'
                  : 'bg-amber-50/40 border-amber-200 hover:border-amber-400'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-black text-slate-900">
                    CÂN BẰNG ĐÁP ÁN TRẮC NGHIỆM
                  </span>
                  {isMcBalanced ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                      <Check className="w-3 h-3 text-emerald-600" /> Chuẩn 25%
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full shrink-0">
                      <AlertTriangle className="w-3 h-3 text-amber-600" /> Cần cân bằng
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  Đảm bảo tỉ lệ: 25% đáp án A, 25% đáp án B, 25% đáp án C, 25% đáp án D
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/60 grid grid-cols-4 gap-1 text-center text-[10px] font-bold">
                <div className="p-1.5 rounded-lg bg-blue-50 text-blue-900 border border-blue-200">
                  <div>Đáp án A</div>
                  <div className="text-xs font-black">{aCount} câu</div>
                </div>
                <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200">
                  <div>Đáp án B</div>
                  <div className="text-xs font-black">{bCount} câu</div>
                </div>
                <div className="p-1.5 rounded-lg bg-purple-50 text-purple-900 border border-purple-200">
                  <div>Đáp án C</div>
                  <div className="text-xs font-black">{cCount} câu</div>
                </div>
                <div className="p-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
                  <div>Đáp án D</div>
                  <div className="text-xs font-black">{dCount} câu</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Errors List if any */}
        {errors.length > 0 && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-800 font-black text-xs uppercase">
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>DANH SÁCH {errors.length} LỖI CẦN SỬA ĐỂ MỞ KHÓA NÚT XUẤT:</span>
              </div>
              {onAutoFix && (
                <button
                  onClick={onAutoFix}
                  disabled={isAutoFixing}
                  className="text-xs font-bold text-rose-800 hover:text-rose-950 underline cursor-pointer flex items-center gap-1"
                >
                  <Zap className="w-3.5 h-3.5 text-rose-600" />
                  Tự động sửa toàn bộ các lỗi này
                </button>
              )}
            </div>

            <div className="space-y-2">
              {errors.map((err, i) => (
                <div
                  key={i}
                  className="p-3 bg-white/80 rounded-xl border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5"
                >
                  <span className="px-1.5 py-0.5 rounded bg-rose-200 text-rose-900 font-mono text-[10px] font-bold shrink-0 mt-0.5">
                    {err.code}
                  </span>
                  <div className="flex-1">
                    <div className="font-semibold">{err.message}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Cách khắc phục: Nhấn nút <strong>"Tự động sửa lỗi"</strong> ở trên hoặc chỉnh sửa trực tiếp tại tab chuyên môn tương ứng.
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Warnings list if any */}
        {warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-800 font-black text-xs uppercase">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>LƯU Ý VÀ CẢNH BÁO CHUYÊN MÔN ({warnings.length}):</span>
            </div>
            <ul className="space-y-1.5 pl-5 list-disc text-xs text-amber-800">
              {warnings.map((warn, i) => (
                <li key={i}>
                  <strong>[{warn.code}]:</strong> {warn.message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
