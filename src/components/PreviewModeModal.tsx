import React, { useState } from 'react';
import { ProjectState, MatrixItem, SpecificationItem, Question, AnswerItem } from '../types/exam';
import {
  exportStudentExamToWord,
  exportAnswerKeyToWord,
  exportMatrixToWord,
  exportSpecificationToWord,
  exportFullDossierCombinedDocx,
  exportFullDossierArchive,
  exportStudyGuideToWord,
  triggerBlobDownload,
  sanitizeFileNamePart,
  getOfficialExamSubjectName,
} from '../services/wordExportService';
import { getStructureMaxScore, formatScoreComma } from '../utils/examStructureUtils';
import {
  Eye,
  X,
  Printer,
  FileText,
  FileCheck,
  FolderArchive,
  Table as TableIcon,
  ListFilter,
  Download,
  FileArchive,
  BookOpen,
} from 'lucide-react';

interface PreviewModeModalProps {
  project: ProjectState;
  onClose: () => void;
}

type PreviewTab = 'student' | 'answers' | 'matrix' | 'specification' | 'studyGuide' | 'full';

export const PreviewModeModal: React.FC<PreviewModeModalProps> = ({
  project,
  onClose,
}) => {
  const [previewMode, setPreviewMode] = useState<PreviewTab>('student');
  const { examConfig, questions, answers, matrix, specification, examStructure } = project;

  const handlePrint = () => {
    window.print();
  };

  const officialSubject = getOfficialExamSubjectName(examConfig.subject);
  const mon = sanitizeFileNamePart(officialSubject);
  const lop = sanitizeFileNamePart(examConfig.grade);
  const loaiDe = sanitizeFileNamePart(examConfig.examType);

  const handleDownloadActive = async () => {
    if (previewMode === 'student') {
      const blob = await exportStudentExamToWord(examConfig, questions, '101');
      triggerBlobDownload(blob, `DeHocSinh_${mon}_${lop}_101.docx`);
    } else if (previewMode === 'answers') {
      const blob = await exportAnswerKeyToWord(examConfig, answers, '101', questions);
      triggerBlobDownload(blob, `DapAn_${mon}_${lop}_101.docx`);
    } else if (previewMode === 'matrix') {
      const blob = await exportMatrixToWord(examConfig, matrix, examStructure);
      triggerBlobDownload(blob, `1_MaTran_${mon}_${lop}.docx`);
    } else if (previewMode === 'specification') {
      const blob = await exportSpecificationToWord(examConfig, specification, examStructure);
      triggerBlobDownload(blob, `2_BanDacTa_${mon}_${lop}.docx`);
    } else if (previewMode === 'studyGuide') {
      const blob = await exportStudyGuideToWord(project);
      triggerBlobDownload(blob, `DeCuongOnTap_${mon}_${lop}_${loaiDe}.docx`);
    } else {
      // Full dossier: export RAR containing all parts
      const blob = await exportFullDossierArchive(project, '101');
      triggerBlobDownload(blob, `HoSoKiemTra_DayDu_${mon}_${lop}_${loaiDe}.rar`);
    }
  };

  const handleDownloadCombinedDocx = async () => {
    const blob = await exportFullDossierCombinedDocx(project, '101');
    triggerBlobDownload(blob, `HoSoKiemTra_DayDu_4Trong1_${mon}_${lop}_${loaiDe}.docx`);
  };

  const mcQuestions = questions.filter((q) => q.type === 'MULTIPLE_CHOICE');
  const tfQuestions = questions.filter((q) => q.type === 'TRUE_FALSE');
  const saQuestions = questions.filter((q) => q.type === 'SHORT_ANSWER');
  const essayQuestions = questions.filter((q) => q.type === 'ESSAY');

  // Matrix grouping & totals
  const matrixTopicGroups: { topic: string; items: { item: MatrixItem; originalIndex: number }[] }[] = [];
  matrix.forEach((m, idx) => {
    const lastGroup = matrixTopicGroups[matrixTopicGroups.length - 1];
    if (lastGroup && lastGroup.topic === m.topic) {
      lastGroup.items.push({ item: m, originalIndex: idx });
    } else {
      matrixTopicGroups.push({ topic: m.topic, items: [{ item: m, originalIndex: idx }] });
    }
  });

  const matrixTotals = matrix.reduce(
    (acc, m) => {
      acc.mcRec += m.multipleChoice.recognition || 0;
      acc.mcComp += m.multipleChoice.comprehension || 0;
      acc.mcApp += m.multipleChoice.application || 0;

      acc.tfRec += m.trueFalse.recognition || 0;
      acc.tfComp += m.trueFalse.comprehension || 0;
      acc.tfApp += m.trueFalse.application || 0;

      acc.saRec += m.shortAnswer.recognition || 0;
      acc.saComp += m.shortAnswer.comprehension || 0;
      acc.saApp += m.shortAnswer.application || 0;

      acc.esRec += m.essay.recognition || 0;
      acc.esComp += m.essay.comprehension || 0;
      acc.esApp += m.essay.application || 0;

      acc.score += m.score || 0;
      acc.percentage += m.percentage || 0;
      return acc;
    },
    {
      mcRec: 0, mcComp: 0, mcApp: 0,
      tfRec: 0, tfComp: 0, tfApp: 0,
      saRec: 0, saComp: 0, saApp: 0,
      esRec: 0, esComp: 0, esApp: 0,
      score: 0, percentage: 0,
    }
  );

  const totalBietQ = matrixTotals.mcRec + matrixTotals.tfRec + matrixTotals.saRec + matrixTotals.esRec;
  const totalHieuQ = matrixTotals.mcComp + matrixTotals.tfComp + matrixTotals.saComp + matrixTotals.esComp;
  const totalVDQ = matrixTotals.mcApp + matrixTotals.tfApp + matrixTotals.saApp + matrixTotals.esApp;

  const maxScore = getStructureMaxScore(examStructure);
  const maxScoreLabel = formatScoreComma(maxScore);

  const mcScore = examStructure?.multipleChoice?.score ?? 3.0;
  const tfScore = examStructure?.trueFalse?.score ?? 4.0;
  const saScore = examStructure?.shortAnswer?.score ?? 2.0;
  const esScore = examStructure?.essay?.score ?? 1.0;

  const bietScore = examStructure?.summary?.recognitionScore ?? 4.0;
  const hieuScore = examStructure?.summary?.comprehensionScore ?? 3.0;
  const vdScore = examStructure?.summary?.applicationScore ?? 3.0;

  const bietPct = examStructure?.summary?.recognitionPercent ?? (maxScore > 0 ? Math.round((bietScore / maxScore) * 100) : 0);
  const hieuPct = examStructure?.summary?.comprehensionPercent ?? (maxScore > 0 ? Math.round((hieuScore / maxScore) * 100) : 0);
  const vdPct = examStructure?.summary?.applicationPercent ?? (maxScore > 0 ? Math.round((vdScore / maxScore) * 100) : 0);

  // Specification grouping & totals
  const specTopicGroups: { topic: string; items: { item: SpecificationItem; originalIndex: number }[] }[] = [];
  specification.forEach((s, idx) => {
    const lastGroup = specTopicGroups[specTopicGroups.length - 1];
    if (lastGroup && lastGroup.topic === s.topic) {
      lastGroup.items.push({ item: s, originalIndex: idx });
    } else {
      specTopicGroups.push({ topic: s.topic, items: [{ item: s, originalIndex: idx }] });
    }
  });

  const specTotals = specification.reduce(
    (acc, s) => {
      const qd = s.questionDistribution || {
        multipleChoice: { recognition: 0, comprehension: 0, application: 0 },
        trueFalse: { recognition: 0, comprehension: 0, application: 0 },
        shortAnswer: { recognition: 0, comprehension: 0, application: 0 },
        essay: { recognition: 0, comprehension: 0, application: 0 },
      };

      acc.mcRec += qd.multipleChoice?.recognition || 0;
      acc.mcComp += qd.multipleChoice?.comprehension || 0;
      acc.mcApp += qd.multipleChoice?.application || 0;

      acc.tfRec += qd.trueFalse?.recognition || 0;
      acc.tfComp += qd.trueFalse?.comprehension || 0;
      acc.tfApp += qd.trueFalse?.application || 0;

      acc.saRec += qd.shortAnswer?.recognition || 0;
      acc.saComp += qd.shortAnswer?.comprehension || 0;
      acc.saApp += qd.shortAnswer?.application || 0;

      acc.esRec += qd.essay?.recognition || 0;
      acc.esComp += qd.essay?.comprehension || 0;
      acc.esApp += qd.essay?.application || 0;
      return acc;
    },
    {
      mcRec: 0, mcComp: 0, mcApp: 0,
      tfRec: 0, tfComp: 0, tfApp: 0,
      saRec: 0, saComp: 0, saApp: 0,
      esRec: 0, esComp: 0, esApp: 0,
    }
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white">
      <div className="bg-white rounded-3xl max-w-6xl w-full shadow-2xl flex flex-col overflow-hidden max-h-[94vh] print:max-h-none print:shadow-none print:rounded-none">
        {/* Top Control Bar (Hidden on print) */}
        <div className="p-3 sm:p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">XEM TRƯỚC VĂN BẢN (PREVIEW)</h3>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Chuẩn thể thức Công văn 7991/BGDĐT trước khi xuất file Word hoặc In.
              </p>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1 bg-slate-200/80 p-1 rounded-xl text-xs font-bold overflow-x-auto">
            <button
              onClick={() => setPreviewMode('student')}
              className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                previewMode === 'student'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Đề thi
            </button>
            <button
              onClick={() => setPreviewMode('answers')}
              className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                previewMode === 'answers'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" /> Đáp án
            </button>
            <button
              onClick={() => setPreviewMode('matrix')}
              className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                previewMode === 'matrix'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" /> Ma trận (19 cột)
            </button>
            <button
              onClick={() => setPreviewMode('specification')}
              className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                previewMode === 'specification'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" /> Bản đặc tả (16 cột)
            </button>
            <button
              onClick={() => setPreviewMode('studyGuide')}
              className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                previewMode === 'studyGuide'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Đề cương ôn tập
            </button>
            <button
              onClick={() => setPreviewMode('full')}
              className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                previewMode === 'full'
                  ? 'bg-white text-purple-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderArchive className="w-3.5 h-3.5" /> Hồ sơ đầy đủ
            </button>
          </div>

          {/* Actions: Print, Download, Close */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 hover:bg-slate-200 text-slate-600 rounded-xl cursor-pointer"
              title="In trực tiếp"
            >
              <Printer className="w-4 h-4" />
            </button>
            {previewMode === 'full' && (
              <button
                onClick={handleDownloadCombinedDocx}
                className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer hidden md:flex items-center gap-1.5 shadow-xs"
                title="Tải 1 file Word duy nhất gộp cả 4 phần"
              >
                <FileText className="w-3.5 h-3.5" /> Tải gộp (.docx)
              </button>
            )}
            <button
              onClick={handleDownloadActive}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              {previewMode === 'full' ? (
                <>
                  <FileArchive className="w-3.5 h-3.5" /> Tải hồ sơ (.rar)
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" /> Tải Word (.docx)
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Paper Container */}
        <div className="p-4 sm:p-8 overflow-y-auto flex-1 font-serif text-slate-900 bg-white leading-relaxed">
          {/* SECTION 1: MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ (Matching MT_a7f1f0e8.png) */}
          {(previewMode === 'matrix' || previewMode === 'full') && (
            <div className="space-y-4 mb-10 pb-8 border-b-2 border-slate-300">
              {/* Header: Trái (Trường & Tổ), Phải (Quốc hiệu) */}
              <div className="grid grid-cols-2 text-center text-xs pb-2 border-b border-slate-200">
                <div className="space-y-0.5">
                  {examConfig.governingBody && (
                    <div className="uppercase text-slate-600 font-semibold">{examConfig.governingBody}</div>
                  )}
                  <div className="font-bold uppercase text-slate-900">{examConfig.schoolName}</div>
                  <div className="font-bold uppercase text-slate-900">{examConfig.departmentName}</div>
                  <div className="text-slate-400 text-[10px]">------------------</div>
                </div>
                <div className="space-y-0.5">
                  <div className="font-bold uppercase text-slate-900">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                  <div className="font-bold text-slate-900">Độc lập - Tự do - Hạnh phúc</div>
                  <div className="text-slate-400 text-[10px]">----------------------------------</div>
                </div>
              </div>

              <div className="text-center">
                <h2 className="font-bold text-base uppercase text-slate-900">
                  1. MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ
                </h2>
                <p className="text-xs italic text-slate-600 pt-0.5">
                  Môn: {officialSubject} – Lớp: {examConfig.grade} | Năm học: {examConfig.schoolYear} | Thời gian làm bài: {examConfig.durationMinutes} phút
                </p>
              </div>

              {/* Exact 19-Column Matrix Table */}
              <div className="overflow-x-auto text-[11px]">
                <table className="w-full text-center border-collapse border border-slate-400">
                  <thead>
                    {/* Header Row 1 */}
                    <tr className="bg-slate-50 font-bold border-b border-slate-400">
                      <th rowSpan={4} className="border border-slate-400 p-1 w-8">TT</th>
                      <th rowSpan={4} className="border border-slate-400 p-1 text-left min-w-28">Chủ đề/Chương</th>
                      <th rowSpan={4} className="border border-slate-400 p-1 text-left min-w-36">Nội dung/đơn vị kiến thức</th>
                      <th colSpan={12} className="border border-slate-400 p-1">Mức độ đánh giá</th>
                      <th colSpan={3} rowSpan={3} className="border border-slate-400 p-1 bg-slate-100">Tổng</th>
                      <th rowSpan={4} className="border border-slate-400 p-1 w-14">Tỉ lệ % điểm</th>
                    </tr>

                    {/* Header Row 2 */}
                    <tr className="bg-slate-50 font-bold border-b border-slate-400">
                      <th colSpan={9} className="border border-slate-400 p-1">TNKQ</th>
                      <th colSpan={3} rowSpan={2} className="border border-slate-400 p-1">Tự luận</th>
                    </tr>

                    {/* Header Row 3 */}
                    <tr className="bg-slate-50 font-medium italic border-b border-slate-400 text-[10px]">
                      <th colSpan={3} className="border border-slate-400 p-1">Nhiều lựa chọn</th>
                      <th colSpan={3} className="border border-slate-400 p-1">“Đúng – Sai”</th>
                      <th colSpan={3} className="border border-slate-400 p-1">Trả lời ngắn</th>
                    </tr>

                    {/* Header Row 4 */}
                    <tr className="bg-slate-100 font-bold border-b-2 border-slate-400 text-[10px]">
                      <th className="border border-slate-400 p-1 w-8">Biết</th>
                      <th className="border border-slate-400 p-1 w-8">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9">VD</th>

                      <th className="border border-slate-400 p-1 w-8">Biết</th>
                      <th className="border border-slate-400 p-1 w-8">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9">VD</th>

                      <th className="border border-slate-400 p-1 w-8">Biết</th>
                      <th className="border border-slate-400 p-1 w-8">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9">VD</th>

                      <th className="border border-slate-400 p-1 w-8">Biết</th>
                      <th className="border border-slate-400 p-1 w-8">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9">VD</th>

                      <th className="border border-slate-400 p-1 w-8 bg-slate-200">Biết</th>
                      <th className="border border-slate-400 p-1 w-8 bg-slate-200">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9 bg-slate-200">VD</th>
                    </tr>
                  </thead>

                  <tbody>
                    {matrixTopicGroups.map((group, gIdx) =>
                      group.items.map((entry, itemIdx) => {
                        const row = entry.item;
                        const isFirst = itemIdx === 0;

                        const rowBiet =
                          (row.multipleChoice.recognition || 0) +
                          (row.trueFalse.recognition || 0) +
                          (row.shortAnswer.recognition || 0) +
                          (row.essay.recognition || 0);

                        const rowHieu =
                          (row.multipleChoice.comprehension || 0) +
                          (row.trueFalse.comprehension || 0) +
                          (row.shortAnswer.comprehension || 0) +
                          (row.essay.comprehension || 0);

                        const rowVD =
                          (row.multipleChoice.application || 0) +
                          (row.trueFalse.application || 0) +
                          (row.shortAnswer.application || 0) +
                          (row.essay.application || 0);

                        return (
                          <tr key={entry.originalIndex} className="hover:bg-slate-50">
                            {isFirst && (
                              <>
                                <td rowSpan={group.items.length} className="border border-slate-400 p-1 font-bold">
                                  {gIdx + 1}
                                </td>
                                <td rowSpan={group.items.length} className="border border-slate-400 p-1 text-left font-bold">
                                  {group.topic}
                                </td>
                              </>
                            )}
                            <td className="border border-slate-400 p-1 text-left">{row.knowledgeUnit}</td>

                            {/* MC */}
                            <td className="border border-slate-400 p-1">{row.multipleChoice.recognition || ''}</td>
                            <td className="border border-slate-400 p-1">{row.multipleChoice.comprehension || ''}</td>
                            <td className="border border-slate-400 p-1">{row.multipleChoice.application || ''}</td>

                            {/* TF */}
                            <td className="border border-slate-400 p-1">{row.trueFalse.recognition || ''}</td>
                            <td className="border border-slate-400 p-1 font-medium">
                              {row.trueFalse.comprehension ? row.trueFalse.comprehension * 4 : ''}
                            </td>
                            <td className="border border-slate-400 p-1">{row.trueFalse.application || ''}</td>

                            {/* SA */}
                            <td className="border border-slate-400 p-1">{row.shortAnswer.recognition || ''}</td>
                            <td className="border border-slate-400 p-1">{row.shortAnswer.comprehension || ''}</td>
                            <td className="border border-slate-400 p-1">{row.shortAnswer.application || ''}</td>

                            {/* Essay */}
                            <td className="border border-slate-400 p-1">{row.essay.recognition || ''}</td>
                            <td className="border border-slate-400 p-1">{row.essay.comprehension || ''}</td>
                            <td className="border border-slate-400 p-1">{row.essay.application || ''}</td>

                            {/* Tổng */}
                            <td className="border border-slate-400 p-1 bg-slate-50 font-bold">{rowBiet || ''}</td>
                            <td className="border border-slate-400 p-1 bg-slate-50 font-bold">{rowHieu || ''}</td>
                            <td className="border border-slate-400 p-1 bg-slate-50 font-bold">{rowVD || ''}</td>

                            {/* Tỉ lệ % điểm */}
                            <td className="border border-slate-400 p-1 font-bold">
                              {row.percentage ? `${row.percentage}%` : ''}
                            </td>
                          </tr>
                        );
                      })
                    )}

                    {/* FOOTER ROW 1: Tổng số câu */}
                    <tr className="bg-slate-100 font-bold border-t-2 border-slate-400">
                      <td colSpan={3} className="border border-slate-400 p-1.5 text-center">
                        Tổng số câu
                      </td>
                      <td className="border border-slate-400 p-1">{matrixTotals.mcRec || ''}</td>
                      <td className="border border-slate-400 p-1">{matrixTotals.mcComp || ''}</td>
                      <td className="border border-slate-400 p-1">{matrixTotals.mcApp || ''}</td>

                      <td className="border border-slate-400 p-1">{matrixTotals.tfRec || ''}</td>
                      <td className="border border-slate-400 p-1">
                        {matrixTotals.tfComp ? matrixTotals.tfComp * 4 : ''}
                      </td>
                      <td className="border border-slate-400 p-1">{matrixTotals.tfApp || ''}</td>

                      <td className="border border-slate-400 p-1">{matrixTotals.saRec || ''}</td>
                      <td className="border border-slate-400 p-1">{matrixTotals.saComp || ''}</td>
                      <td className="border border-slate-400 p-1">{matrixTotals.saApp || ''}</td>

                      <td className="border border-slate-400 p-1">{matrixTotals.esRec || ''}</td>
                      <td className="border border-slate-400 p-1">{matrixTotals.esComp || ''}</td>
                      <td className="border border-slate-400 p-1">{matrixTotals.esApp || ''}</td>

                      <td className="border border-slate-400 p-1 bg-slate-200">{totalBietQ}</td>
                      <td className="border border-slate-400 p-1 bg-slate-200">{totalHieuQ}</td>
                      <td className="border border-slate-400 p-1 bg-slate-200">{totalVDQ}</td>
                      <td className="border border-slate-400 p-1"></td>
                    </tr>

                    {/* FOOTER ROW 2: Tổng số điểm */}
                    <tr className="bg-slate-100 font-bold border-t border-slate-400">
                      <td colSpan={3} className="border border-slate-400 p-1.5 text-center">
                        Tổng số điểm
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {mcScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {tfScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {saScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {esScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td className="border border-slate-400 p-1 bg-slate-200">
                        {bietScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td className="border border-slate-400 p-1 bg-slate-200">
                        {hieuScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td className="border border-slate-400 p-1 bg-slate-200">
                        {vdScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td className="border border-slate-400 p-1">{maxScoreLabel}</td>
                    </tr>

                    {/* FOOTER ROW 3: Tỉ lệ % */}
                    <tr className="bg-slate-100 font-bold border-t border-slate-400">
                      <td colSpan={3} className="border border-slate-400 p-1.5 text-center">
                        Tỉ lệ %
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {maxScore > 0 ? Math.round((mcScore / maxScore) * 100) : 0}%
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {maxScore > 0 ? Math.round((tfScore / maxScore) * 100) : 0}%
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {maxScore > 0 ? Math.round((saScore / maxScore) * 100) : 0}%
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {maxScore > 0 ? Math.round((esScore / maxScore) * 100) : 0}%
                      </td>
                      <td className="border border-slate-400 p-1 bg-slate-200">{bietPct}%</td>
                      <td className="border border-slate-400 p-1 bg-slate-200">{hieuPct}%</td>
                      <td className="border border-slate-400 p-1 bg-slate-200">{vdPct}%</td>
                      <td className="border border-slate-400 p-1">100%</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Signatures: BGH -> TỔ CHUYÊN MÔN -> GV RA ĐỀ */}
              <div className="pt-4 text-xs">
                <div className="text-right italic text-slate-600 mb-2">
                  ......, ngày ..... tháng ..... năm 202...
                </div>
                <div className="grid grid-cols-3 text-center gap-2">
                  <div className="space-y-1">
                    <div className="font-bold uppercase">DUYỆT CỦA BGH</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold uppercase">DUYỆT CỦA TỔ CHUYÊN MÔN</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold uppercase">GIÁO VIÊN RA ĐỀ</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                    <div className="font-bold">{examConfig.teacherName || ''}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: BẢN ĐẶC TẢ ĐỀ KIỂM TRA ĐỊNH KÌ (Matching BDT_0e9b4f75.png) */}
          {(previewMode === 'specification' || previewMode === 'full') && (
            <div className="space-y-4 mb-10 pb-8 border-b-2 border-slate-300">
              {/* Header: Trái (Trường & Tổ), Phải (Quốc hiệu) */}
              <div className="grid grid-cols-2 text-center text-xs pb-2 border-b border-slate-200">
                <div className="space-y-0.5">
                  {examConfig.governingBody && (
                    <div className="uppercase text-slate-600 font-semibold">{examConfig.governingBody}</div>
                  )}
                  <div className="font-bold uppercase text-slate-900">{examConfig.schoolName}</div>
                  <div className="font-bold uppercase text-slate-900">{examConfig.departmentName}</div>
                  <div className="text-slate-400 text-[10px]">------------------</div>
                </div>
                <div className="space-y-0.5">
                  <div className="font-bold uppercase text-slate-900">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                  <div className="font-bold text-slate-900">Độc lập - Tự do - Hạnh phúc</div>
                  <div className="text-slate-400 text-[10px]">----------------------------------</div>
                </div>
              </div>

              <div className="text-center">
                <h2 className="font-bold text-base uppercase text-slate-900">
                  2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA ĐỊNH KÌ
                </h2>
                <p className="text-xs italic text-slate-600 pt-0.5">
                  Môn: {officialSubject} – Lớp: {examConfig.grade} | Năm học: {examConfig.schoolYear} | Thời gian làm bài: {examConfig.durationMinutes} phút
                </p>
              </div>

              {/* Exact 16-Column Specification Table with 3 Sub-rows */}
              <div className="overflow-x-auto text-[11px]">
                <table className="w-full text-center border-collapse border border-slate-400">
                  <thead>
                    {/* Header Row 1 */}
                    <tr className="bg-slate-50 font-bold border-b border-slate-400">
                      <th rowSpan={4} className="border border-slate-400 p-1 w-8">TT</th>
                      <th rowSpan={4} className="border border-slate-400 p-1 text-left min-w-28">Chủ đề/Chương</th>
                      <th rowSpan={4} className="border border-slate-400 p-1 text-left min-w-36">Nội dung/đơn vị kiến thức</th>
                      <th rowSpan={4} className="border border-slate-400 p-1 text-left min-w-64">Yêu cầu cần đạt</th>
                      <th colSpan={12} className="border border-slate-400 p-1">Số câu hỏi ở các mức độ đánh giá</th>
                    </tr>

                    {/* Header Row 2 */}
                    <tr className="bg-slate-50 font-bold border-b border-slate-400">
                      <th colSpan={9} className="border border-slate-400 p-1">TNKQ</th>
                      <th colSpan={3} rowSpan={2} className="border border-slate-400 p-1">Tự luận</th>
                    </tr>

                    {/* Header Row 3 */}
                    <tr className="bg-slate-50 font-medium italic border-b border-slate-400 text-[10px]">
                      <th colSpan={3} className="border border-slate-400 p-1">Nhiều lựa chọn</th>
                      <th colSpan={3} className="border border-slate-400 p-1">“Đúng – Sai”</th>
                      <th colSpan={3} className="border border-slate-400 p-1">Trả lời ngắn</th>
                    </tr>

                    {/* Header Row 4 */}
                    <tr className="bg-slate-100 font-bold border-b-2 border-slate-400 text-[10px]">
                      <th className="border border-slate-400 p-1 w-8">Biết</th>
                      <th className="border border-slate-400 p-1 w-8">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9">VD</th>

                      <th className="border border-slate-400 p-1 w-8">Biết</th>
                      <th className="border border-slate-400 p-1 w-8">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9">VD</th>

                      <th className="border border-slate-400 p-1 w-8">Biết</th>
                      <th className="border border-slate-400 p-1 w-8">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9">VD</th>

                      <th className="border border-slate-400 p-1 w-8">Biết</th>
                      <th className="border border-slate-400 p-1 w-8">Hiểu</th>
                      <th className="border border-slate-400 p-1 w-9">VD</th>
                    </tr>
                  </thead>

                  <tbody>
                    {specTopicGroups.map((group, gIdx) =>
                      group.items.map((entry, itemIdx) => {
                        const s = entry.item;
                        const isFirst = itemIdx === 0;
                        const totalTopicSubRows = group.items.length * 3;

                        const qd = s.questionDistribution || {
                          multipleChoice: { recognition: 0, comprehension: 0, application: 0 },
                          trueFalse: { recognition: 0, comprehension: 0, application: 0 },
                          shortAnswer: { recognition: 0, comprehension: 0, application: 0 },
                          essay: { recognition: 0, comprehension: 0, application: 0 },
                        };

                        const bietText =
                          s.recognitionDescription && s.recognitionDescription.length > 0
                            ? s.recognitionDescription.join('; ')
                            : s.learningOutcomes?.[0] || 'Nhận biết các khái niệm, định nghĩa, kiến thức cơ bản.';
                        const hieuText =
                          s.comprehensionDescription && s.comprehensionDescription.length > 0
                            ? s.comprehensionDescription.join('; ')
                            : s.learningOutcomes?.[1] || 'Thông hiểu và giải thích các hiện tượng, tính chất liên quan.';
                        const vdText =
                          s.applicationDescription && s.applicationDescription.length > 0
                            ? s.applicationDescription.join('; ')
                            : s.learningOutcomes?.[2] || 'Vận dụng kiến thức giải quyết vấn đề thực tiễn.';

                        return (
                          <React.Fragment key={entry.originalIndex}>
                            {/* Sub-row 1: Biết */}
                            <tr className="hover:bg-slate-50">
                              {isFirst && (
                                <>
                                  <td rowSpan={totalTopicSubRows} className="border border-slate-400 p-1 font-bold">
                                    {gIdx + 1}
                                  </td>
                                  <td rowSpan={totalTopicSubRows} className="border border-slate-400 p-1 text-left font-bold">
                                    {group.topic}
                                  </td>
                                </>
                              )}
                              <td rowSpan={3} className="border border-slate-400 p-1 text-left font-medium">
                                {s.knowledgeUnit}
                              </td>

                              <td className="border border-slate-400 p-1 text-left">
                                <span className="font-bold text-blue-900">- Biết...</span> {bietText}
                              </td>

                              <td className="border border-slate-400 p-1">{qd.multipleChoice?.recognition || ''}</td>
                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1"></td>

                              <td className="border border-slate-400 p-1">{qd.trueFalse?.recognition || ''}</td>
                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1"></td>

                              <td className="border border-slate-400 p-1">{qd.shortAnswer?.recognition || ''}</td>
                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1"></td>

                              <td className="border border-slate-400 p-1">{qd.essay?.recognition || ''}</td>
                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1"></td>
                            </tr>

                            {/* Sub-row 2: Hiểu */}
                            <tr className="hover:bg-slate-50">
                              <td className="border border-slate-400 p-1 text-left">
                                <span className="font-bold text-emerald-900">- Hiểu...</span> {hieuText}
                              </td>

                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1">{qd.multipleChoice?.comprehension || ''}</td>
                              <td className="border border-slate-400 p-1"></td>

                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1 font-medium leading-tight">
                                {qd.trueFalse?.comprehension ? qd.trueFalse.comprehension * 4 : ''}
                              </td>
                              <td className="border border-slate-400 p-1"></td>

                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1">{qd.shortAnswer?.comprehension || ''}</td>
                              <td className="border border-slate-400 p-1"></td>

                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1">{qd.essay?.comprehension || ''}</td>
                              <td className="border border-slate-400 p-1"></td>
                            </tr>

                            {/* Sub-row 3: Vận dụng */}
                            <tr className="hover:bg-slate-50">
                              <td className="border border-slate-400 p-1 text-left">
                                <span className="font-bold text-amber-900">- VD...</span> {vdText}
                              </td>

                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1">{qd.multipleChoice?.application || ''}</td>

                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1">{qd.trueFalse?.application || ''}</td>

                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1">{qd.shortAnswer?.application || ''}</td>

                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1"></td>
                              <td className="border border-slate-400 p-1">{qd.essay?.application || ''}</td>
                            </tr>
                          </React.Fragment>
                        );
                      })
                    )}

                    {/* FOOTER ROW 1: Tổng số câu */}
                    <tr className="bg-slate-100 font-bold border-t-2 border-slate-400">
                      <td colSpan={4} className="border border-slate-400 p-1.5 text-center">
                        Tổng số câu
                      </td>
                      <td className="border border-slate-400 p-1">{specTotals.mcRec || ''}</td>
                      <td className="border border-slate-400 p-1">{specTotals.mcComp || ''}</td>
                      <td className="border border-slate-400 p-1">{specTotals.mcApp || ''}</td>

                      <td className="border border-slate-400 p-1">{specTotals.tfRec || ''}</td>
                      <td className="border border-slate-400 p-1">
                        {specTotals.tfComp ? `(${specTotals.tfComp * 4})` : ''}
                      </td>
                      <td className="border border-slate-400 p-1">{specTotals.tfApp || ''}</td>

                      <td className="border border-slate-400 p-1">{specTotals.saRec || ''}</td>
                      <td className="border border-slate-400 p-1">{specTotals.saComp || ''}</td>
                      <td className="border border-slate-400 p-1">{specTotals.saApp || ''}</td>

                      <td className="border border-slate-400 p-1">{specTotals.esRec || ''}</td>
                      <td className="border border-slate-400 p-1">{specTotals.esComp || ''}</td>
                      <td className="border border-slate-400 p-1">{specTotals.esApp || ''}</td>
                    </tr>

                    {/* FOOTER ROW 2: Tổng số điểm */}
                    <tr className="bg-slate-100 font-bold border-t border-slate-400">
                      <td colSpan={4} className="border border-slate-400 p-1.5 text-center">
                        Tổng số điểm
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {mcScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {tfScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {saScore.toFixed(1).replace('.', ',')}
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {esScore.toFixed(1).replace('.', ',')}
                      </td>
                    </tr>

                    {/* FOOTER ROW 3: Tỉ lệ % */}
                    <tr className="bg-slate-100 font-bold border-t border-slate-400">
                      <td colSpan={4} className="border border-slate-400 p-1.5 text-center">
                        Tỉ lệ %
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {maxScore > 0 ? Math.round((mcScore / maxScore) * 100) : 0}%
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {maxScore > 0 ? Math.round((tfScore / maxScore) * 100) : 0}%
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {maxScore > 0 ? Math.round((saScore / maxScore) * 100) : 0}%
                      </td>
                      <td colSpan={3} className="border border-slate-400 p-1">
                        {maxScore > 0 ? Math.round((esScore / maxScore) * 100) : 0}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Signatures: BGH -> TỔ CHUYÊN MÔN -> GV RA ĐỀ */}
              <div className="pt-4 text-xs">
                <div className="text-right italic text-slate-600 mb-2">
                  ......, ngày ..... tháng ..... năm 202...
                </div>
                <div className="grid grid-cols-3 text-center gap-2">
                  <div className="space-y-1">
                    <div className="font-bold uppercase">DUYỆT CỦA BGH</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold uppercase">DUYỆT CỦA TỔ CHUYÊN MÔN</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold uppercase">GIÁO VIÊN RA ĐỀ</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                    <div className="font-bold">{examConfig.teacherName || ''}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: ĐỀ THI HỌC SINH (Student & Full) */}
          {(previewMode === 'student' || previewMode === 'full') && (
            <div className="space-y-4 mb-10 pb-8 border-b-2 border-slate-300">
              {/* Header Standard Exam */}
              <div className="grid grid-cols-2 text-center text-xs pb-3 border-b border-slate-300">
                <div className="space-y-0.5">
                  {examConfig.governingBody && (
                    <div className="uppercase font-semibold">{examConfig.governingBody}</div>
                  )}
                  <div className="font-bold uppercase">{examConfig.schoolName}</div>
                  <div className="font-semibold uppercase">{examConfig.departmentName}</div>
                  <div className="font-bold italic text-xs text-slate-800">(Đề thi chính thức)</div>
                  {examConfig.showTeacherNameOnExam && examConfig.teacherName && (
                    <div className="text-[11px] italic">GV: {examConfig.teacherName}</div>
                  )}
                </div>

                <div className="space-y-0.5">
                  <div className="font-bold uppercase">
                    ĐỀ KIỂM TRA {examConfig.examType.toUpperCase()} - NĂM HỌC {examConfig.schoolYear}
                  </div>
                  <div className="font-bold">
                    MÔN: {officialSubject.toUpperCase()} – LỚP: {examConfig.grade.toUpperCase()}
                  </div>
                  <div className="text-[11px] italic">
                    Thời gian làm bài: {examConfig.durationMinutes} phút (không kể thời gian phát đề)
                  </div>
                  <div className="font-bold pt-0.5">MÃ ĐỀ THI: 101</div>
                </div>
              </div>

              {/* Student Info Bar */}
              <div className="py-2 text-xs italic text-slate-700 flex justify-between">
                <span>Họ và tên thí sinh: ............................................................................</span>
                <span>Lớp: ..............</span>
                <span>SBD: .............</span>
              </div>

              <div className="space-y-6 pt-2 text-xs">
                {/* Part I: MC */}
                {mcQuestions.length > 0 && (
                  <div className="space-y-3">
                    <div className="font-bold text-sm uppercase border-b border-slate-200 pb-1">
                      PHẦN I. CÂU TRẮC NGHIỆM NHIỀU LỰA CHỌN
                    </div>
                    <div className="italic text-slate-500 text-[11px]">
                      Thí sinh trả lời từ câu 1 đến câu {mcQuestions.length}. Mỗi câu hỏi chỉ chọn một phương án.
                    </div>
                    <div className="space-y-3">
                      {mcQuestions.map((q) => (
                        <div key={q.id} className="space-y-1">
                          <div>
                            <strong>Câu {q.order}:</strong> {q.content}
                          </div>
                          {q.options && (
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 pl-4">
                              {q.options.map((opt, i) => (
                                <div key={i}>{opt}</div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Part II: TF */}
                {tfQuestions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="font-bold text-sm uppercase border-b border-slate-200 pb-1">
                      PHẦN II. CÂU TRẮC NGHIỆM ĐÚNG / SAI
                    </div>
                    <div className="italic text-slate-500 text-[11px]">
                      Thí sinh trả lời trong từng ý a), b), c), d). Chọn Đúng (Đ) hoặc Sai (S).
                    </div>
                    <div className="space-y-3">
                      {tfQuestions.map((q) => (
                        <div key={q.id} className="space-y-1">
                          <div>
                            <strong>Câu {q.order}:</strong> {q.content}
                          </div>
                          {q.statements && (
                            <div className="space-y-0.5 pl-4">
                              {q.statements.map((st) => (
                                <div key={st.id}>
                                  <strong>{st.label})</strong> {st.text}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Part III: Short Answer */}
                {saQuestions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="font-bold text-sm uppercase border-b border-slate-200 pb-1">
                      PHẦN III. CÂU TRẢ LỜI NGẮN
                    </div>
                    <div className="space-y-3">
                      {saQuestions.map((q) => (
                        <div key={q.id}>
                          <strong>Câu {q.order}:</strong> {q.content}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Part IV or Part III: Essay */}
                {essayQuestions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="font-bold text-sm uppercase border-b border-slate-200 pb-1">
                      {saQuestions.length > 0 ? 'PHẦN IV. TỰ LUẬN' : 'PHẦN III. TỰ LUẬN'}
                    </div>
                    <div className="space-y-3">
                      {essayQuestions.map((q) => (
                        <div key={q.id}>
                          <strong>Câu {q.order} ({q.score} điểm):</strong> {q.content}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-center font-bold text-xs pt-4">---------- HẾT ----------</div>
              </div>
            </div>
          )}

          {/* SECTION 4: ĐÁP ÁN & HƯỚNG DẪN CHẤM (Answers & Full) */}
          {(previewMode === 'answers' || previewMode === 'full') && (
            <div className="space-y-5 pt-4 text-xs">
              <div className="text-center">
                <h2 className="font-bold text-sm uppercase">
                  ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM ĐỀ KIỂM TRA {examConfig.examType.toUpperCase()}
                </h2>
                <p className="text-[11px] italic text-slate-500">
                  Môn: {officialSubject} – Lớp: {examConfig.grade} | Mã đề: 101
                </p>
              </div>

              {/* Answers Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse border border-slate-400">
                  <thead className="bg-slate-100 font-bold">
                    <tr>
                      <th className="border border-slate-400 p-1.5 w-12">Câu</th>
                      <th className="border border-slate-400 p-1.5 text-left">Dạng câu hỏi</th>
                      <th className="border border-slate-400 p-1.5 w-20">Mức độ</th>
                      <th className="border border-slate-400 p-1.5 text-left">Đáp án đúng / Hướng dẫn chấm</th>
                      <th className="border border-slate-400 p-1.5 w-16">Điểm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {answers.map((ans) => (
                      <tr key={ans.questionId}>
                        <td className="border border-slate-400 p-1.5 font-bold">Câu {ans.order}</td>
                        <td className="border border-slate-400 p-1.5 text-left">
                          {ans.type === 'MULTIPLE_CHOICE'
                            ? 'Nhiều lựa chọn'
                            : ans.type === 'TRUE_FALSE'
                            ? 'Đúng/Sai'
                            : ans.type === 'SHORT_ANSWER'
                            ? 'Trả lời ngắn'
                            : 'Tự luận'}
                        </td>
                        <td className="border border-slate-400 p-1.5">{ans.level}</td>
                        <td className="border border-slate-400 p-1.5 text-left font-bold text-emerald-800">
                          {ans.answerKey}
                        </td>
                        <td className="border border-slate-400 p-1.5 font-bold">{ans.score}đ</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Signatures for answers */}
              <div className="pt-6 text-xs">
                <div className="text-right italic text-slate-600 mb-2">
                  ......, ngày ..... tháng ..... năm 202...
                </div>
                <div className="grid grid-cols-3 text-center gap-2">
                  <div className="space-y-1">
                    <div className="font-bold uppercase">DUYỆT CỦA BGH</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold uppercase">DUYỆT CỦA TỔ CHUYÊN MÔN</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold uppercase">GIÁO VIÊN RA ĐỀ</div>
                    <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                    <div className="h-16"></div>
                    <div className="font-bold">{examConfig.teacherName || ''}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: ĐỀ CƯƠNG ÔN TẬP KIỂM TRA (Study Guide) */}
          {previewMode === 'studyGuide' && (
            <div className="space-y-6 mb-10 pb-8">
              {/* Header: Trái (Trường & Tổ), Phải (Quốc hiệu) */}
              <div className="grid grid-cols-2 text-center text-xs pb-3 border-b border-slate-300">
                <div className="space-y-0.5">
                  {examConfig.governingBody && (
                    <div className="uppercase text-slate-600 font-semibold">{examConfig.governingBody}</div>
                  )}
                  <div className="font-bold uppercase text-slate-900">{examConfig.schoolName}</div>
                  <div className="font-bold uppercase text-slate-900">{examConfig.departmentName}</div>
                  <div className="text-slate-400 text-[10px]">------------------</div>
                </div>
                <div className="space-y-0.5">
                  <div className="font-bold uppercase text-slate-900">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                  <div className="font-bold text-slate-900">Độc lập - Tự do - Hạnh phúc</div>
                  <div className="text-slate-400 text-[10px]">----------------------------------</div>
                </div>
              </div>

              {/* Title */}
              <div className="text-center space-y-1 py-2">
                <h1 className="text-base sm:text-lg font-black uppercase text-slate-900">
                  ĐỀ CƯƠNG ÔN TẬP KIỂM TRA {examConfig.examType.toUpperCase()}
                </h1>
                <div className="text-sm font-bold text-slate-800">
                  NĂM HỌC {examConfig.schoolYear} - MÔN: {officialSubject.toUpperCase()} {examConfig.grade.toUpperCase()}
                </div>
                <div className="text-xs italic text-slate-600">
                  (Bộ sách giáo khoa: Kết nối tri thức với cuộc sống - Bộ dùng chung năm 2026)
                </div>
              </div>

              {/* Phần A: Mục tiêu và định hướng ôn tập */}
              <div className="space-y-2 text-xs">
                <h2 className="font-bold uppercase text-slate-900 text-sm border-b border-slate-200 pb-1">
                  A. MỤC TIÊU VÀ ĐỊNH HƯỚNG ÔN TẬP
                </h2>
                <ul className="list-disc list-inside space-y-1 text-slate-700">
                  <li><strong>Kiến thức:</strong> Củng cố, hệ thống hóa toàn bộ kiến thức trọng tâm môn {officialSubject} lớp {examConfig.grade} theo Chương trình GDPT 2018 và SGK Kết nối tri thức với cuộc sống.</li>
                  <li><strong>Năng lực:</strong> Rèn luyện năng lực nhận thức và tư duy khoa học, tìm hiểu thực tiễn và vận dụng kiến thức, kĩ năng vào giải quyết tình huống thực tế.</li>
                  <li><strong>Thời gian và hình thức:</strong> Thời gian làm bài {examConfig.durationMinutes} phút, kết hợp hài hòa trắc nghiệm khách quan và tự luận.</li>
                </ul>
              </div>

              {/* Phần B: Phạm vi kiến thức & YCCĐ */}
              <div className="space-y-2 text-xs">
                <h2 className="font-bold uppercase text-slate-900 text-sm border-b border-slate-200 pb-1">
                  B. PHẠM VI KIẾN THỨC VÀ YÊU CẦU CẦN ĐẠT TRỌNG TÂM
                </h2>
                <div className="overflow-x-auto border border-slate-300 rounded-lg">
                  <table className="w-full border-collapse text-[11px] text-center">
                    <thead className="bg-slate-100 font-bold border-b border-slate-300">
                      <tr>
                        <th className="border border-slate-300 p-1.5 w-10">TT</th>
                        <th className="border border-slate-300 p-1.5 w-1/4">Chủ đề / Bài học</th>
                        <th className="border border-slate-300 p-1.5 w-1/4">Đơn vị kiến thức</th>
                        <th className="border border-slate-300 p-1.5 text-left">Yêu cầu cần đạt trọng tâm</th>
                      </tr>
                    </thead>
                    <tbody>
                      {specification.map((s, idx) => (
                        <tr key={s.id || idx} className="hover:bg-slate-50">
                          <td className="border border-slate-300 p-1.5 font-semibold">{idx + 1}</td>
                          <td className="border border-slate-300 p-1.5 text-left font-bold">{s.topic}</td>
                          <td className="border border-slate-300 p-1.5 text-left">{s.knowledgeUnit}</td>
                          <td className="border border-slate-300 p-1.5 text-left space-y-1">
                            {s.recognitionDescription && s.recognitionDescription.length > 0 && (
                              <div className="text-slate-800"><span className="font-semibold text-blue-800">• Nhận biết:</span> {s.recognitionDescription.join('; ')}</div>
                            )}
                            {s.comprehensionDescription && s.comprehensionDescription.length > 0 && (
                              <div className="text-slate-800"><span className="font-semibold text-amber-800">• Thông hiểu:</span> {s.comprehensionDescription.join('; ')}</div>
                            )}
                            {s.applicationDescription && s.applicationDescription.length > 0 && (
                              <div className="text-slate-800"><span className="font-semibold text-emerald-800">• Vận dụng:</span> {s.applicationDescription.join('; ')}</div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Phần C: Cấu trúc bài kiểm tra */}
              <div className="space-y-2 text-xs">
                <h2 className="font-bold uppercase text-slate-900 text-sm border-b border-slate-200 pb-1">
                  C. CẤU TRÚC ĐỊNH HƯỚNG BÀI KIỂM TRA
                </h2>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5 text-slate-700">
                  <div className="font-bold text-slate-900">• Tổng điểm: {maxScoreLabel} điểm | Thời gian làm bài: {examConfig.durationMinutes} phút.</div>
                  <div>• Tỉ lệ nhận thức: Nhận biết {bietPct}% ({formatScoreComma(bietScore)} điểm); Thông hiểu {hieuPct}% ({formatScoreComma(hieuScore)} điểm); Vận dụng {vdPct}% ({formatScoreComma(vdScore)} điểm).</div>
                  <div>• Phần I (Trắc nghiệm nhiều lựa chọn): {mcQuestions.length} câu ({mcScore} điểm), chọn 1 trong 4 phương án A, B, C, D.</div>
                  {tfQuestions.length > 0 && <div>• Phần II (Trắc nghiệm Đúng/Sai): {tfQuestions.length} câu ({tfScore} điểm), mỗi câu 4 lệnh hỏi a, b, c, d.</div>}
                  {saQuestions.length > 0 && <div>• Phần III (Trả lời ngắn): {saQuestions.length} câu ({saScore} điểm).</div>}
                  <div>• Phần Tự luận: {essayQuestions.length} câu ({esScore} điểm), phân tích, giải thích và vận dụng kiến thức thực tiễn.</div>
                </div>
              </div>

              {/* Phần D: Hệ thống câu hỏi và bài tập ôn tập */}
              <div className="space-y-4 text-xs">
                <h2 className="font-bold uppercase text-slate-900 text-sm border-b border-slate-200 pb-1">
                  D. HỆ THỐNG CÂU HỎI VÀ BÀI TẬP ÔN TẬP MINH HỌA
                </h2>

                {/* Multiple choice */}
                {mcQuestions.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-bold text-slate-900 uppercase">I. Trắc nghiệm nhiều lựa chọn</h3>
                    {mcQuestions.map((q) => (
                      <div key={q.id} className="pl-2 border-l-2 border-blue-400 space-y-1">
                        <div className="font-bold text-slate-900">Câu {q.order}: {q.content}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-slate-700 pl-3">
                          {q.options?.map((opt, oIdx) => (
                            <div key={oIdx}>{opt}</div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* True/False */}
                {tfQuestions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="font-bold text-slate-900 uppercase">II. Trắc nghiệm Đúng / Sai</h3>
                    {tfQuestions.map((q) => (
                      <div key={q.id} className="pl-2 border-l-2 border-amber-400 space-y-1">
                        <div className="font-bold text-slate-900">Câu {q.order}: {q.content}</div>
                        <div className="space-y-1 pl-3 text-slate-700">
                          {q.statements?.map((st) => (
                            <div key={st.id}>{st.label}) {st.text}</div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Short answer */}
                {saQuestions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="font-bold text-slate-900 uppercase">III. Trả lời ngắn</h3>
                    {saQuestions.map((q) => (
                      <div key={q.id} className="pl-2 border-l-2 border-sky-400 space-y-1">
                        <div className="font-bold text-slate-900">Câu {q.order}: {q.content}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Essay */}
                {essayQuestions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="font-bold text-slate-900 uppercase">IV. Tự luận</h3>
                    {essayQuestions.map((q) => (
                      <div key={q.id} className="pl-2 border-l-2 border-purple-400 space-y-1">
                        <div className="font-bold text-slate-900">Câu {q.order} ({q.score} điểm): {q.content}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Phần E: Bảng đáp án gợi ý và hướng dẫn ôn tập */}
              <div className="space-y-3 text-xs pt-2">
                <h2 className="font-bold uppercase text-slate-900 text-sm border-b border-slate-200 pb-1">
                  E. BẢNG ĐÁP ÁN GỢI Ý VÀ HƯỚNG DẪN TỰ ÔN TẬP
                </h2>
                {/* Answers table */}
                <div className="overflow-x-auto border border-slate-300 rounded-lg">
                  <table className="w-full border-collapse text-center text-xs">
                    <thead className="bg-slate-100 font-bold border-b border-slate-300">
                      <tr>
                        <th className="border border-slate-300 p-1.5">Câu</th>
                        <th className="border border-slate-300 p-1.5">Dạng câu</th>
                        <th className="border border-slate-300 p-1.5 text-left">Đáp án gợi ý</th>
                        <th className="border border-slate-300 p-1.5">Điểm</th>
                      </tr>
                    </thead>
                    <tbody>
                      {answers.map((ans, aIdx) => (
                        <tr key={ans.questionId || aIdx} className="hover:bg-slate-50">
                          <td className="border border-slate-300 p-1 font-bold">{ans.order}</td>
                          <td className="border border-slate-300 p-1 text-slate-600">
                            {ans.type === 'MULTIPLE_CHOICE'
                              ? 'Nhiều lựa chọn'
                              : ans.type === 'TRUE_FALSE'
                              ? 'Đúng/Sai'
                              : ans.type === 'SHORT_ANSWER'
                              ? 'Trả lời ngắn'
                              : 'Tự luận'}
                          </td>
                          <td className="border border-slate-300 p-1 text-left font-bold text-emerald-800">
                            {ans.answerKey}
                          </td>
                          <td className="border border-slate-300 p-1 font-semibold">{ans.score}đ</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Signatures */}
                <div className="pt-6 text-xs">
                  <div className="text-right italic text-slate-600 mb-2">
                    Ba Vì, ngày ..... tháng ..... năm 202...
                  </div>
                  <div className="grid grid-cols-3 text-center gap-2">
                    <div className="space-y-1">
                      <div className="font-bold uppercase">DUYỆT CỦA BGH</div>
                      <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                      <div className="h-16"></div>
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold uppercase">TỔ TRƯỞNG CHUYÊN MÔN</div>
                      <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                      <div className="h-16"></div>
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold uppercase">GIÁO VIÊN BIÊN SOẠN</div>
                      <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                      <div className="h-16"></div>
                      <div className="font-bold">{examConfig.teacherName || 'Đinh Đăng Hải'}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
