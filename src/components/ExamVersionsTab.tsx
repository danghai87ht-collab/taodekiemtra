import React, { useState } from 'react';
import {
  ProjectState,
  ExamVersion,
  ShuffleConfig,
  Question,
} from '../types/exam';
import { getStructureMaxScore, formatScoreComma } from '../utils/examStructureUtils';
import {
  generateExamVersions,
  validateExamVersion,
  buildVersionComparisonTable,
  DEFAULT_SHUFFLE_CONFIG,
} from '../utils/versionGenerator';
import {
  Shuffle,
  Layers,
  Settings2,
  CheckCircle2,
  AlertCircle,
  FileText,
  Table,
  Download,
  Eye,
  Lock,
} from 'lucide-react';
import {
  exportStudentExamToWord,
  exportAnswerKeyToWord,
  exportAllExamVersionsArchive,
  triggerBlobDownload,
  sanitizeFileNamePart,
  getOfficialExamSubjectName,
} from '../services/wordExportService';
import { FolderArchive } from 'lucide-react';

interface ExamVersionsTabProps {
  project: ProjectState;
  onUpdateVersions: (versions: ExamVersion[]) => void;
}

export const ExamVersionsTab: React.FC<ExamVersionsTabProps> = ({
  project,
  onUpdateVersions,
}) => {
  const [numVersions, setNumVersions] = useState<number>(4);
  const [customCodes, setCustomCodes] = useState<string[]>(['101', '102', '103', '104']);
  const [shuffleConfig, setShuffleConfig] = useState<ShuffleConfig>(DEFAULT_SHUFFLE_CONFIG);
  const [activeVersionCode, setActiveVersionCode] = useState<string>('101');
  const [showComparisonModal, setShowComparisonModal] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [notification, setNotification] = useState<string | null>(null);

  const versions = project.examVersions || [];
  const baseQuestions = project.questions || [];

  const handleNumVersionsChange = (n: number) => {
    setNumVersions(n);
    const newCodes = Array.from({ length: n }, (_, i) => String(101 + i));
    setCustomCodes(newCodes);
  };

  const handleCodeChange = (index: number, val: string) => {
    const updated = [...customCodes];
    updated[index] = val.trim();
    setCustomCodes(updated);
  };

  // Run generation
  const handleGenerateVersions = () => {
    const codes = customCodes.slice(0, numVersions);
    const generated = generateExamVersions(baseQuestions, codes, shuffleConfig, project.id);

    // Validate all generated versions
    const allErrors: string[] = [];
    for (const v of generated) {
      const val = validateExamVersion(v, baseQuestions);
      if (!val.valid) {
        allErrors.push(...val.errors);
      }
    }

    setValidationErrors(allErrors);

    if (allErrors.length === 0) {
      onUpdateVersions(generated);
      setActiveVersionCode(generated[0]?.code || '101');
      setNotification(`Đã tạo thành công ${generated.length} mã đề (${codes.join(', ')}).`);
      setTimeout(() => setNotification(null), 4000);
    }
  };

  const activeVersion = versions.find((v) => v.code === activeVersionCode) || versions[0];
  const comparisonRows = buildVersionComparisonTable(baseQuestions, versions);

  // Export single version
  const handleExportSingle = async (code: string, type: 'exam' | 'answer') => {
    const target = versions.find((v) => v.code === code);
    if (!target) return;

    try {
      if (type === 'exam') {
        const blob = await exportStudentExamToWord(project.examConfig, target.questions, code);
        triggerBlobDownload(blob, `De_${code}.docx`);
      } else {
        const blob = await exportAnswerKeyToWord(
          project.examConfig,
          target.answerKey,
          code,
          target.questions
        );
        triggerBlobDownload(blob, `DapAn_${code}.docx`);
      }
      setNotification(`Đã tạo file Word mã ${code} thành công.`);
      setTimeout(() => setNotification(null), 3500);
    } catch (e: any) {
      alert('Lỗi xuất file: ' + e.message);
    }
  };

  const [isExportingRar, setIsExportingRar] = useState(false);

  const handleExportAllVersionsRar = async () => {
    try {
      setIsExportingRar(true);
      const blob = await exportAllExamVersionsArchive(project);
      const officialSubject = getOfficialExamSubjectName(project.examConfig.subject);
      const mon = sanitizeFileNamePart(officialSubject);
      const lop = sanitizeFileNamePart(project.examConfig.grade);
      const loaiDe = sanitizeFileNamePart(project.examConfig.examType);
      triggerBlobDownload(blob, `TatCaMaDeThi_${mon}_${lop}_${loaiDe}.rar`);
      setNotification(`Đã xuất thành công file nén RAR cho tất cả các mã đề thi.`);
      setTimeout(() => setNotification(null), 4000);
    } catch (e: any) {
      alert('Lỗi nén mã đề: ' + e.message);
    } finally {
      setIsExportingRar(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Box */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Shuffle className="w-5 h-5 text-indigo-600" />
              TẠO CÁC MÃ ĐỀ THI (HOÁN VỊ & TỰ ĐỘNG ĐỒNG BỘ ĐÁP ÁN)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ma trận, bản đặc tả và tổng điểm giữ nguyên 100%. Đáp án trắc nghiệm được ánh xạ lại chính xác tuyệt đối.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {versions.length > 0 && (
              <>
                <button
                  onClick={() => setShowComparisonModal(true)}
                  className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-indigo-200 flex items-center gap-1.5"
                >
                  <Table className="w-4 h-4" />
                  So sánh các mã
                </button>

                <button
                  onClick={handleExportAllVersionsRar}
                  disabled={isExportingRar}
                  className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5 active:scale-98"
                  title="Tải toàn bộ các mã đề và đáp án dưới dạng 1 file nén .rar duy nhất"
                >
                  <FolderArchive className="w-4 h-4 text-slate-950" />
                  {isExportingRar ? 'Đang nén...' : 'Xuất tất cả mã đề (.rar)'}
                </button>
              </>
            )}

            <button
              onClick={handleGenerateVersions}
              className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-500/20 transition-all cursor-pointer flex items-center gap-2 active:scale-98"
            >
              <Shuffle className="w-4 h-4" />
              {versions.length > 0 ? 'Tạo lại mã đề' : 'Bắt đầu tạo mã đề'}
            </button>
          </div>
        </div>

        {notification && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {notification}
          </div>
        )}

        {validationErrors.length > 0 && (
          <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs font-semibold space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              Lỗi kiểm tra tính toàn vẹn của mã đề:
            </div>
            <ul className="list-disc pl-5 space-y-0.5 font-normal">
              {validationErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Configuration grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
          {/* Left: Số lượng mã & Tên mã */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                1. SỐ LƯỢNG MÃ ĐỀ CẦN TẠO
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleNumVersionsChange(num)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      numVersions === num
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {num} mã đề
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                2. KÝ HIỆU CÁC MÃ ĐỀ (CÓ THỂ SỬA)
              </label>
              <div className="flex items-center gap-2">
                {Array.from({ length: numVersions }).map((_, idx) => (
                  <div key={idx} className="flex-1">
                    <input
                      type="text"
                      value={customCodes[idx] || String(101 + idx)}
                      onChange={(e) => handleCodeChange(idx, e.target.value)}
                      className="w-full text-center px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      placeholder={`Mã ${idx + 1}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Tùy chọn đảo */}
          <div className="space-y-2.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-1">
              <Settings2 className="w-3.5 h-3.5 text-slate-500" />
              3. TÙY CHỌN ĐẢO ĐỀ THEO CHUYÊN MÔN
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleConfig.shuffleMultipleChoiceQuestions}
                onChange={(e) =>
                  setShuffleConfig({
                    ...shuffleConfig,
                    shuffleMultipleChoiceQuestions: e.target.checked,
                  })
                }
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              Đảo thứ tự câu nhiều lựa chọn (Phần I)
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleConfig.shuffleOptions}
                onChange={(e) =>
                  setShuffleConfig({
                    ...shuffleConfig,
                    shuffleOptions: e.target.checked,
                  })
                }
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              Đảo phương án A / B / C / D (Tự động chuyển đáp án đúng)
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleConfig.shuffleTrueFalseQuestions}
                onChange={(e) =>
                  setShuffleConfig({
                    ...shuffleConfig,
                    shuffleTrueFalseQuestions: e.target.checked,
                  })
                }
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              Đảo thứ tự câu Đúng/Sai (Phần II)
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleConfig.shuffleShortAnswerQuestions}
                onChange={(e) =>
                  setShuffleConfig({
                    ...shuffleConfig,
                    shuffleShortAnswerQuestions: e.target.checked,
                  })
                }
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              Đảo câu trả lời ngắn (Phần III)
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleConfig.shuffleEssayQuestions}
                onChange={(e) =>
                  setShuffleConfig({
                    ...shuffleConfig,
                    shuffleEssayQuestions: e.target.checked,
                  })
                }
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <span>Đảo câu tự luận (Mặc định: không đảo)</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1 border-t border-slate-200">
              <input
                type="checkbox"
                checked={shuffleConfig.preserveGroups}
                onChange={(e) =>
                  setShuffleConfig({
                    ...shuffleConfig,
                    preserveGroups: e.target.checked,
                  })
                }
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <span className="font-semibold text-slate-800">
                Giữ các câu chung ngữ liệu/hình ảnh đi cùng nhau
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Generated Versions Viewer */}
      {versions.length > 0 && (
        <div className="space-y-4">
          {/* Tabs for each version */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2">
              {versions.map((v) => {
                const isActive = activeVersionCode === v.code;
                return (
                  <button
                    key={v.id}
                    onClick={() => setActiveVersionCode(v.code)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>MÃ {v.code}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        isActive ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {v.questions.length} câu
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick Export for active version */}
            {activeVersion && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExportSingle(activeVersion.code, 'exam')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                  title="Xuất file Word Đề học sinh"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  Xuất Đề ({activeVersion.code})
                </button>
                <button
                  onClick={() => handleExportSingle(activeVersion.code, 'answer')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                  title="Xuất file Word Đáp án"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  Xuất Đáp án ({activeVersion.code})
                </button>
              </div>
            )}
          </div>

          {/* Active Version Content Preview */}
          {activeVersion && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    XEM TRƯỚC ĐỀ THI – MÃ ĐỀ: {activeVersion.code}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Môn: {getOfficialExamSubjectName(project.examConfig.subject)} • Lớp: {project.examConfig.grade} • Tổng số câu: {activeVersion.questions.length} • Tổng điểm: {formatScoreComma(getStructureMaxScore(project.examStructure))}đ
                  </p>
                </div>
              </div>

              {/* Questions List of the version */}
              <div className="space-y-4">
                {activeVersion.questions.map((q) => (
                  <div
                    key={q.originalQuestionId}
                    className="p-4 rounded-xl border border-slate-200/80 space-y-2 bg-slate-50/40"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs bg-slate-200 px-2.5 py-0.5 rounded">
                          Câu {q.versionOrder}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          (Gốc: Câu {q.originalOrder})
                        </span>
                        <span className="text-xs font-semibold text-blue-700">{q.score}đ</span>
                      </div>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Đáp án mã {activeVersion.code}: {q.correctAnswer}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-slate-800 leading-relaxed">
                      {q.content}
                    </div>

                    {/* Options */}
                    {q.options && q.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                        {q.options.map((opt) => {
                          const isCorrect = opt.label === q.correctAnswer;
                          return (
                            <div
                              key={opt.label}
                              className={`p-2 rounded-lg border text-xs ${
                                isCorrect
                                  ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-900'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              <span className="font-bold mr-1">{opt.label}.</span>
                              {opt.text}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Comparison Modal ("SO SÁNH CÁC MÃ") */}
      {showComparisonModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Table className="w-5 h-5 text-indigo-600" />
                  BẢNG SO SÁNH THỨ TỰ CÂU HỎI & ĐÁP ÁN GIỮA CÁC MÃ ĐỀ
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dùng để kiểm soát chéo thứ tự hoán vị và đáp án tương ứng của từng mã đề.
                </p>
              </div>
              <button
                onClick={() => setShowComparisonModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 text-xs font-bold"
              >
                ✕ Đóng
              </button>
            </div>

            <div className="overflow-x-auto flex-1 pr-1">
              <table className="w-full text-center border-collapse text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0">
                  <tr className="border-b border-slate-300">
                    <th className="p-2 border-r border-slate-200">Câu gốc</th>
                    <th className="p-2 border-r border-slate-200 text-left">Nội dung tóm tắt</th>
                    <th className="p-2 border-r border-slate-200">Đáp án gốc</th>
                    {versions.map((v) => (
                      <th key={v.code} className="p-2 border-r border-slate-200 bg-blue-50 text-blue-900">
                        Mã {v.code}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {comparisonRows.map((row) => {
                    const origQ = baseQuestions.find((q) => q.id === row.originalQuestionId);
                    return (
                      <tr key={row.originalOrder} className="hover:bg-slate-50">
                        <td className="p-2 font-bold border-r border-slate-200">
                          Câu {row.originalOrder}
                        </td>
                        <td className="p-2 text-left truncate max-w-xs border-r border-slate-200" title={origQ?.content}>
                          {origQ?.content}
                        </td>
                        <td className="p-2 font-bold text-slate-900 border-r border-slate-200">
                          {row.originalAnswer}
                        </td>
                        {versions.map((v) => {
                          const mapping = row.mappings[v.code];
                          return (
                            <td key={v.code} className="p-2 border-r border-slate-200 font-medium">
                              {mapping ? (
                                <div className="space-y-0.5">
                                  <div className="font-bold text-blue-700">Câu {mapping.newOrder}</div>
                                  <div className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-1 rounded">
                                    Đ/A: {mapping.newAnswer}
                                  </div>
                                </div>
                              ) : (
                                '--'
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end shrink-0">
              <button
                onClick={() => setShowComparisonModal(false)}
                className="px-5 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-slate-900"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
