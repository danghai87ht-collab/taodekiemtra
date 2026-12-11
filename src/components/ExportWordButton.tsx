import React, { useState, useRef, useEffect } from 'react';
import { ProjectState } from '../types/exam';
import {
  exportStudentExamToWord,
  exportAnswerKeyToWord,
  exportMatrixToWord,
  exportSpecificationToWord,
  exportFullDossierCombinedDocx,
  exportFullDossierArchive,
  exportAllExamVersionsArchive,
  exportStudyGuideToWord,
  triggerBlobDownload,
  sanitizeFileNamePart,
  getOfficialExamSubjectName,
} from '../services/wordExportService';
import {
  Download,
  FileDown,
  Lock,
  CheckCircle2,
  ChevronDown,
  FileText,
  FileCheck,
  FolderArchive,
  Layers,
  AlertCircle,
  Table,
  FileCode,
  FileSpreadsheet,
  Zap,
  BookOpen,
} from 'lucide-react';
import {
  validateExamVersion,
  generateExamVersions,
  DEFAULT_SHUFFLE_CONFIG,
} from '../utils/versionGenerator';

interface ExportWordButtonProps {
  project: ProjectState;
  disabled?: boolean;
  onAutoFix?: () => void;
}

export const ExportWordButton: React.FC<ExportWordButtonProps> = ({
  project,
  disabled = false,
  onAutoFix,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const officialSubject = getOfficialExamSubjectName(project.examConfig.subject);
  const mon = sanitizeFileNamePart(officialSubject);
  const lop = sanitizeFileNamePart(project.examConfig.grade);
  const loaiDe = sanitizeFileNamePart(project.examConfig.examType);

  // 1. Export Full Dossier Archive (.RAR) -> BẮT BUỘC ĐỦ CẢ 4 PHẦN TRONG CÙNG 1 FILE RAR
  const handleExportFullDossierRar = async () => {
    if (disabled || isExporting) return;
    try {
      setIsExporting(true);
      setIsOpen(false);
      setErrorMessage(null);

      const blob = await exportFullDossierArchive(project, '101');
      const fileName = `HoSoKiemTra_DayDu_${mon}_${lop}_${loaiDe}.rar`;
      triggerBlobDownload(blob, fileName);

      setExportMessage('Đã nén thành công Hồ sơ kiểm tra đầy đủ (4 phần) vào file .rar');
      setTimeout(() => setExportMessage(null), 5000);
    } catch (error: any) {
      setErrorMessage('Không thể xuất Hồ sơ kiểm tra (.rar): ' + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  // 2. Export All Versions Archive (.RAR) -> NÉN TẤT CẢ MÃ ĐỀ THÀNH 1 FILE RAR
  const handleExportAllVersionsRar = async () => {
    if (disabled || isExporting) return;
    try {
      setIsExporting(true);
      setIsOpen(false);
      setErrorMessage(null);

      let versions = project.examVersions || [];
      // Auto-refresh versions if empty, length mismatched, or invalid
      let needRecreate =
        versions.length === 0 ||
        versions.some((v) => v.questions.length !== project.questions.length);

      if (!needRecreate) {
        for (const v of versions) {
          const val = validateExamVersion(v, project.questions);
          if (!val.valid) {
            needRecreate = true;
            break;
          }
        }
      }

      if (needRecreate) {
        versions = generateExamVersions(
          project.questions,
          ['101', '102', '103', '104'],
          DEFAULT_SHUFFLE_CONFIG,
          project.id || 'CV7991_SEED'
        );
      }

      const blob = await exportAllExamVersionsArchive({
        ...project,
        examVersions: versions,
      });
      const fileName = `TatCaMaDeThi_${mon}_${lop}_${loaiDe}.rar`;
      triggerBlobDownload(blob, fileName);

      setExportMessage('Đã nén thành công Tất cả các mã đề thi vào file .rar');
      setTimeout(() => setExportMessage(null), 5000);
    } catch (error: any) {
      setErrorMessage('Lỗi khi nén tất cả mã đề (.rar): ' + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  // 3. Export Student Exam (.DOCX)
  const handleExportStudentExam = async (examCode = '101') => {
    if (disabled || isExporting) return;
    try {
      setIsExporting(true);
      setIsOpen(false);
      setErrorMessage(null);

      const targetVersion = project.examVersions?.find((v) => v.code === examCode);
      const questionsToExport = targetVersion ? targetVersion.questions : project.questions;

      const blob = await exportStudentExamToWord(
        project.examConfig,
        questionsToExport,
        examCode
      );

      const fileName = `DeHocSinh_${mon}_${lop}_${examCode}.docx`;
      triggerBlobDownload(blob, fileName);

      setExportMessage('Đã xuất file Word Đề học sinh thành công.');
      setTimeout(() => setExportMessage(null), 4000);
    } catch (error: any) {
      setErrorMessage('Không thể xuất Đề học sinh: ' + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  // 4. Export Answer Key (.DOCX)
  const handleExportAnswerKey = async (examCode = '101') => {
    if (disabled || isExporting) return;
    try {
      setIsExporting(true);
      setIsOpen(false);
      setErrorMessage(null);

      const targetVersion = project.examVersions?.find((v) => v.code === examCode);
      const answersToExport = targetVersion ? targetVersion.answerKey : project.answers;

      const blob = await exportAnswerKeyToWord(
        project.examConfig,
        answersToExport,
        examCode,
        targetVersion?.questions || project.questions
      );

      const fileName = `DapAn_${mon}_${lop}_${examCode}.docx`;
      triggerBlobDownload(blob, fileName);

      setExportMessage('Đã xuất file Word Đáp án thành công.');
      setTimeout(() => setExportMessage(null), 4000);
    } catch (error: any) {
      setErrorMessage('Không thể xuất Đáp án: ' + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  // 5. Export Matrix (.DOCX)
  const handleExportMatrix = async () => {
    if (disabled || isExporting) return;
    try {
      setIsExporting(true);
      setIsOpen(false);
      setErrorMessage(null);

      const blob = await exportMatrixToWord(project.examConfig, project.matrix);
      const fileName = `MaTran_${mon}_${lop}.docx`;
      triggerBlobDownload(blob, fileName);

      setExportMessage('Đã xuất file Word Ma trận thành công.');
      setTimeout(() => setExportMessage(null), 4000);
    } catch (error: any) {
      setErrorMessage('Không thể xuất Ma trận: ' + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  // 6. Export Specification (.DOCX)
  const handleExportSpecification = async () => {
    if (disabled || isExporting) return;
    try {
      setIsExporting(true);
      setIsOpen(false);
      setErrorMessage(null);

      const blob = await exportSpecificationToWord(project.examConfig, project.specification);
      const fileName = `BanDacTa_${mon}_${lop}.docx`;
      triggerBlobDownload(blob, fileName);

      setExportMessage('Đã xuất file Word Bản đặc tả thành công.');
      setTimeout(() => setExportMessage(null), 4000);
    } catch (error: any) {
      setErrorMessage('Không thể xuất Bản đặc tả: ' + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  // 7. Export Combined 4-in-1 (.DOCX)
  const handleExportCombinedWord = async () => {
    if (disabled || isExporting) return;
    try {
      setIsExporting(true);
      setIsOpen(false);
      setErrorMessage(null);

      const blob = await exportFullDossierCombinedDocx(project, '101');
      const fileName = `HoSoKiemTra_DayDu_4Trong1_${mon}_${lop}_${loaiDe}.docx`;
      triggerBlobDownload(blob, fileName);

      setExportMessage('Đã xuất file Word gộp 4-trong-1 thành công.');
      setTimeout(() => setExportMessage(null), 4000);
    } catch (error: any) {
      setErrorMessage('Không thể xuất File Word gộp: ' + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  // 8. Export Study Guide (.DOCX)
  const handleExportStudyGuide = async () => {
    if (disabled || isExporting) return;
    try {
      setIsExporting(true);
      setIsOpen(false);
      setErrorMessage(null);

      const blob = await exportStudyGuideToWord(project);
      const fileName = `DeCuongOnTap_${mon}_${lop}_${loaiDe}.docx`;
      triggerBlobDownload(blob, fileName);

      setExportMessage('Đã xuất file Word Đề cương ôn tập thành công.');
      setTimeout(() => setExportMessage(null), 4000);
    } catch (error: any) {
      setErrorMessage('Không thể xuất Đề cương ôn tập: ' + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      {exportMessage && (
        <div className="absolute bottom-full mb-2 left-0 sm:left-auto sm:right-0 z-50 whitespace-nowrap inline-flex items-center gap-1.5 text-xs text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-300 font-semibold shadow-md animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {exportMessage}
        </div>
      )}

      {errorMessage && (
        <div className="absolute bottom-full mb-2 left-0 sm:left-auto sm:right-0 z-50 whitespace-nowrap inline-flex items-center gap-1.5 text-xs text-rose-800 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-300 font-semibold shadow-md animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600" />
          {errorMessage}
        </div>
      )}

      {/* Main Button */}
      <div className="inline-flex items-center gap-2">
        {disabled && onAutoFix && (
          <button
            onClick={onAutoFix}
            type="button"
            className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl font-black text-xs bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md active:scale-95 transition-all cursor-pointer border border-amber-300"
            title="Đề thi chưa đủ điều kiện xuất. Bấm để tự động rà soát và sửa toàn bộ lỗi!"
          >
            <Zap className="w-4 h-4 fill-current text-slate-950" />
            <span>Tự động sửa lỗi</span>
          </button>
        )}

        <div className="inline-flex rounded-xl shadow-md">
          <button
            onClick={() => {
              if (!disabled && !isExporting) {
                setIsOpen((prev) => !prev);
              }
            }}
            disabled={disabled || isExporting}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
              disabled
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none border border-slate-300'
                : isExporting
                ? 'bg-blue-400 text-white cursor-wait'
                : 'bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 hover:from-blue-800 hover:to-indigo-900 text-white shadow-blue-600/25 active:scale-98'
            }`}
            title={
              disabled
                ? 'Đề kiểm tra chưa đạt toàn bộ các điều kiện hợp lệ. Vui lòng bấm "Tự động sửa lỗi" hoặc kiểm tra tab "KIỂM TRA LỖI".'
                : 'Chọn chế độ xuất file Word hoặc nén RAR'
            }
          >
            {disabled ? (
              <Lock className="w-4 h-4 text-slate-400" />
            ) : isExporting ? (
              <FileDown className="w-4 h-4 animate-bounce" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{isExporting ? 'ĐANG ĐÓNG GÓI...' : 'XUẤT HỒ SƠ & MÃ ĐỀ'}</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* Dropdown Menu */}
      {isOpen && !disabled && (
        <div className="absolute right-0 bottom-full mb-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95">
          <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            <span>ĐÓNG GÓI HỒ SƠ (.RAR / .DOCX)</span>
            <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold">
              CV 7991
            </span>
          </div>

          {/* Option 1: Full Dossier Archive (.RAR) */}
          <button
            onClick={handleExportFullDossierRar}
            className="w-full text-left px-4 py-3 hover:bg-purple-50/70 flex items-start gap-3 transition-colors cursor-pointer group border-b border-slate-100"
          >
            <div className="p-2 bg-purple-100 text-purple-700 rounded-xl group-hover:bg-purple-600 group-hover:text-white transition-colors shrink-0 mt-0.5 shadow-xs">
              <FolderArchive className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-purple-950 group-hover:text-purple-700 flex items-center gap-1.5">
                1. XUẤT HỒ SƠ ĐẦY ĐỦ (.RAR)
                <span className="text-[10px] bg-purple-600 text-white px-1.5 py-0.2 rounded font-bold">
                  Bắt buộc
                </span>
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                Nén trọn bộ <strong>5 phần trong 1 file RAR</strong>: Ma Trận, Bản đặc tả, Đề thi, Đáp án và Đề cương ôn tập (gồm từng file Word riêng + file tổng hợp).
              </div>
            </div>
          </button>

          {/* Option 2: All Versions Archive (.RAR) */}
          <button
            onClick={handleExportAllVersionsRar}
            className="w-full text-left px-4 py-3 hover:bg-amber-50/70 flex items-start gap-3 transition-colors cursor-pointer group border-b border-slate-100"
          >
            <div className="p-2 bg-amber-100 text-amber-700 rounded-xl group-hover:bg-amber-600 group-hover:text-white transition-colors shrink-0 mt-0.5 shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-amber-950 group-hover:text-amber-700 flex items-center gap-1.5">
                2. XUẤT TẤT CẢ MÃ ĐỀ THI (.RAR)
                <span className="text-[10px] bg-amber-500 text-white px-1.5 py-0.2 rounded font-bold">
                  {project.examVersions?.length || 4} mã đề
                </span>
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                Nén tất cả Đề thi và Đáp án của từng mã đề (101, 102...) + Bảng ma trận đối chiếu vào <strong>1 file RAR duy nhất</strong>.
              </div>
            </div>
          </button>

          {/* Option 3: Combined 4-in-1 Word */}
          <button
            onClick={handleExportCombinedWord}
            className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-start gap-3 transition-colors cursor-pointer group"
          >
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0 mt-0.5">
              <FileCode className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800 group-hover:text-blue-700">
                3. File Word gộp cả 4 phần (.docx)
              </div>
              <div className="text-[11px] text-slate-500">
                Một file Word duy nhất gộp: Ma trận + Bản đặc tả + Đề + Đáp án.
              </div>
            </div>
          </button>

          <div className="px-4 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-y border-slate-100">
            XUẤT TỪNG PHẦN RIÊNG LẺ (.DOCX)
          </div>

          {/* Option 4: Student Exam */}
          <button
            onClick={() => handleExportStudentExam('101')}
            className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-start gap-3 transition-colors cursor-pointer group"
          >
            <div className="p-1.5 bg-sky-50 text-sky-600 rounded-lg group-hover:bg-sky-600 group-hover:text-white transition-colors shrink-0 mt-0.5">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800 group-hover:text-sky-700">
                4. Đề thi học sinh (.docx)
              </div>
              <div className="text-[11px] text-slate-500">
                Chỉ đề làm bài của học sinh (không có đáp án, ma trận).
              </div>
            </div>
          </button>

          {/* Option 5: Answer Key */}
          <button
            onClick={() => handleExportAnswerKey('101')}
            className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-start gap-3 transition-colors cursor-pointer group"
          >
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0 mt-0.5">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                5. Đáp án & Thang điểm (.docx)
              </div>
              <div className="text-[11px] text-slate-500">
                Bảng đáp án trắc nghiệm và biểu điểm chi tiết tự luận.
              </div>
            </div>
          </button>

          {/* Option 6: Matrix */}
          <button
            onClick={handleExportMatrix}
            className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-start gap-3 transition-colors cursor-pointer group"
          >
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors shrink-0 mt-0.5">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800 group-hover:text-indigo-700">
                6. Ma trận đề kiểm tra (.docx)
              </div>
              <div className="text-[11px] text-slate-500">
                Bảng ma trận 10 điểm ngang A4 theo mẫu Bộ GD&ĐT.
              </div>
            </div>
          </button>

          {/* Option 7: Specification */}
          <button
            onClick={handleExportSpecification}
            className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-start gap-3 transition-colors cursor-pointer group"
          >
            <div className="p-1.5 bg-teal-50 text-teal-600 rounded-lg group-hover:bg-teal-600 group-hover:text-white transition-colors shrink-0 mt-0.5">
              <Table className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800 group-hover:text-teal-700">
                7. Bản đặc tả đề kiểm tra (.docx)
              </div>
              <div className="text-[11px] text-slate-500">
                Bản đặc tả yêu cầu cần đạt chi tiết cho từng câu hỏi.
              </div>
            </div>
          </button>

          {/* Option 8: Study Guide (.DOCX) */}
          <button
            onClick={handleExportStudyGuide}
            className="w-full text-left px-4 py-2 hover:bg-emerald-50/70 flex items-start gap-3 transition-colors cursor-pointer group"
          >
            <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0 mt-0.5">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 flex items-center gap-1.5">
                8. Đề cương ôn tập kiểm tra (.docx)
                <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-bold">
                  Mới
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Phạm vi kiến thức YCCĐ SGK, cấu trúc, bài tập minh họa và gợi ý đáp án.
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};
