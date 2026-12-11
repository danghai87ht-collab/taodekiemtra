import React, { useState, useEffect } from 'react';
import { ExamStructure, CustomStructureTemplate } from '../types/exam';
import {
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  ArrowRightLeft,
  Sparkles,
  Layers,
  Info,
  RefreshCw,
  SlidersHorizontal,
  BookmarkPlus,
  Trash2,
  Scale,
  Check,
  Calculator,
} from 'lucide-react';
import {
  transferShortAnswerToTrueFalse,
  restoreShortAnswerFromTrueFalse,
  recalculateExamStructureSummary,
  isSubjectWithoutShortAnswerByDefault,
  getStructureMaxScore,
  formatScoreComma,
  getPartUnitScore,
  isPartEnabled,
  applyCustomScaleToStructure,
  applyUnitScoreToPart,
  syncPartTotalsFromLevels,
  autoBalanceCustomStructureToMaxScore,
  loadCustomStructureTemplates,
  saveCustomStructureTemplate,
  deleteCustomStructureTemplate,
  QuestionPartKey,
  CognitiveLevelKey,
  PRESET_FULL_4_PARTS,
  PRESET_NO_SHORT_ANSWER_CV7991,
  PRESET_NGU_VAN_CV7991,
  PRESET_XA_HOI_CV7991,
} from '../utils/examStructureUtils';

interface ExamStructureProps {
  structure: ExamStructure;
  subject?: string;
  onChange: (updated: ExamStructure) => void;
  onNext: () => void;
  onPrev: () => void;
}

const SCALE_PRESETS = [5, 10, 20, 50, 100];

const RATIO_PRESETS = [
  { label: '40% - 30% - 30%', recognition: 40, comprehension: 30, application: 30 },
  { label: '30% - 40% - 30%', recognition: 30, comprehension: 40, application: 30 },
  { label: '50% - 30% - 20%', recognition: 50, comprehension: 30, application: 20 },
  { label: '40% - 40% - 20%', recognition: 40, comprehension: 40, application: 20 },
];

export const ExamStructureComponent: React.FC<ExamStructureProps> = ({
  structure,
  subject = '',
  onChange,
  onNext,
  onPrev,
}) => {
  const maxScore = getStructureMaxScore(structure);
  const [configMode, setConfigMode] = useState<'standard' | 'custom'>(
    structure.isCustom || maxScore !== 10 ? 'custom' : 'standard'
  );
  const [customScaleInput, setCustomScaleInput] = useState<string>(String(maxScore));
  const [templateNameInput, setTemplateNameInput] = useState<string>('');
  const [savedTemplates, setSavedTemplates] = useState<CustomStructureTemplate[]>(() =>
    loadCustomStructureTemplates()
  );
  const [saveToast, setSaveToast] = useState<string | null>(null);

  useEffect(() => {
    setCustomScaleInput(String(maxScore));
  }, [maxScore]);

  useEffect(() => {
    if (structure.isCustom || maxScore !== 10) {
      setConfigMode('custom');
    }
  }, [structure.isCustom, maxScore]);

  // Recalculate summary whenever values change
  const updateStructure = (modifier: (curr: ExamStructure) => ExamStructure) => {
    const updated = modifier(JSON.parse(JSON.stringify(structure)));
    const recalculated = recalculateExamStructureSummary(updated);
    onChange(recalculated);
  };

  const isTotalScoreValid =
    maxScore > 0 && Math.abs(structure.summary.totalScore - maxScore) < 0.001;
  const isNoShortAnswer =
    structure.hasNoShortAnswer ||
    (structure.shortAnswer.questions === 0 && structure.shortAnswer.score === 0);

  const subjectSuggestsNoShortAnswer = isSubjectWithoutShortAnswerByDefault(subject);

  // Check if any part has level sum !== part total questions/score
  const partSumIssues: string[] = [];
  (
    [
      { key: 'multipleChoice', label: 'TNKQ Nhiều lựa chọn' },
      { key: 'trueFalse', label: 'Đúng / Sai' },
      { key: 'shortAnswer', label: 'Trả lời ngắn' },
      { key: 'essay', label: 'Tự luận' },
    ] as { key: QuestionPartKey; label: string }[]
  ).forEach(({ key, label }) => {
    const p = structure[key];
    const qSum = p.recognition.questions + p.comprehension.questions + p.application.questions;
    const sSum = Number(
      (p.recognition.score + p.comprehension.score + p.application.score).toFixed(2)
    );
    if (qSum !== p.questions || Math.abs(sSum - p.score) > 0.01) {
      partSumIssues.push(label);
    }
  });

  // Switch between Standard CV 7991 and Custom Matrix mode
  const handleSwitchMode = (mode: 'standard' | 'custom') => {
    setConfigMode(mode);
    if (mode === 'custom') {
      updateStructure((curr) => ({
        ...curr,
        isCustom: true,
        maxScore: getStructureMaxScore(curr),
        partEnabled: curr.partEnabled || {
          multipleChoice: curr.multipleChoice.questions > 0 || curr.multipleChoice.score > 0,
          trueFalse: curr.trueFalse.questions > 0 || curr.trueFalse.score > 0,
          shortAnswer: curr.shortAnswer.questions > 0 || curr.shortAnswer.score > 0,
          essay: curr.essay.questions > 0 || curr.essay.score > 0,
        },
        unitScores: curr.unitScores || {
          multipleChoice: getPartUnitScore(curr, 'multipleChoice'),
          trueFalse: getPartUnitScore(curr, 'trueFalse'),
          shortAnswer: getPartUnitScore(curr, 'shortAnswer'),
          essay: getPartUnitScore(curr, 'essay'),
        },
        targetCognitiveRatio: curr.targetCognitiveRatio || {
          recognition: 40,
          comprehension: 30,
          application: 30,
        },
      }));
    } else {
      updateStructure((curr) => ({
        ...curr,
        isCustom: false,
      }));
    }
  };

  // Chuyển toàn bộ câu hỏi và điểm Trả lời ngắn sang Đúng/Sai
  const handleTransferToTrueFalse = () => {
    const updated = transferShortAnswerToTrueFalse(structure);
    onChange(updated);
  };

  // Khôi phục lại dạng câu hỏi Trả lời ngắn
  const handleRestoreShortAnswer = () => {
    const updated = restoreShortAnswerFromTrueFalse(structure);
    onChange(updated);
  };

  // Áp dụng mẫu cấu trúc chuẩn
  const handleApplyPreset = (preset: ExamStructure) => {
    setConfigMode('standard');
    onChange({
      ...JSON.parse(JSON.stringify(preset)),
      maxScore: 10,
      isCustom: false,
    });
  };

  // Áp dụng thang điểm tùy chọn
  const handleSelectMaxScore = (newMax: number, scaleExistingScores = true) => {
    if (!Number.isFinite(newMax) || newMax <= 0) return;
    setCustomScaleInput(String(newMax));
    if (scaleExistingScores) {
      const scaled = applyCustomScaleToStructure(structure, newMax);
      onChange(scaled);
    } else {
      updateStructure((curr) => ({
        ...curr,
        maxScore: Number(newMax.toFixed(2)),
        isCustom: true,
      }));
    }
  };

  // Bật / tắt một dạng câu hỏi trong Cấu trúc tùy chọn
  const handleTogglePartEnabled = (part: QuestionPartKey) => {
    const currentlyEnabled = isPartEnabled(structure, part);
    const nextEnabled = !currentlyEnabled;
    updateStructure((curr) => {
      const nextPartEnabled = {
        multipleChoice: isPartEnabled(curr, 'multipleChoice'),
        trueFalse: isPartEnabled(curr, 'trueFalse'),
        shortAnswer: isPartEnabled(curr, 'shortAnswer'),
        essay: isPartEnabled(curr, 'essay'),
        [part]: nextEnabled,
      };
      curr.isCustom = true;
      curr.partEnabled = nextPartEnabled;

      if (!nextEnabled) {
        curr[part] = {
          questions: 0,
          prompts: 0,
          score: 0,
          recognition: { questions: 0, prompts: 0, score: 0 },
          comprehension: { questions: 0, prompts: 0, score: 0 },
          application: { questions: 0, prompts: 0, score: 0 },
        };
        if (part === 'shortAnswer') curr.hasNoShortAnswer = true;
      } else {
        // Restore sensible minimal defaults if part was 0
        const defaultUnit = getPartUnitScore(curr, part);
        if (curr[part].questions === 0) {
          const defaultQ = part === 'multipleChoice' ? 4 : 1;
          const mult = part === 'trueFalse' ? 4 : 1;
          curr[part].recognition = {
            questions: defaultQ,
            prompts: defaultQ * mult,
            score: Number((defaultQ * defaultUnit).toFixed(2)),
          };
          curr[part].questions = defaultQ;
          curr[part].prompts = defaultQ * mult;
          curr[part].score = Number((defaultQ * defaultUnit).toFixed(2));
        }
        if (part === 'shortAnswer') curr.hasNoShortAnswer = false;
      }
      return curr;
    });
  };

  // Cập nhật đơn giá điểm/câu và tính lại điểm phần đó
  const handleUnitScoreChange = (part: QuestionPartKey, newUnit: number) => {
    const updated = applyUnitScoreToPart(
      { ...structure, isCustom: true },
      part,
      Math.max(0, newUnit)
    );
    onChange(updated);
  };

  // Auto balance scores to match maxScore
  const handleAutoBalanceScores = () => {
    const balanced = autoBalanceCustomStructureToMaxScore(structure);
    onChange(balanced);
  };

  // Sync all part totals from levels
  const handleSyncPartLevels = (part: QuestionPartKey) => {
    const synced = syncPartTotalsFromLevels(structure, part);
    onChange(synced);
  };

  // Save custom template
  const handleSaveTemplate = () => {
    const name =
      templateNameInput.trim() ||
      `Cấu trúc riêng ${formatScoreComma(maxScore)}đ (${structure.summary.totalQuestions} câu)`;
    const updatedList = saveCustomStructureTemplate(name, structure);
    setSavedTemplates(updatedList);
    setTemplateNameInput('');
    setSaveToast(`Đã lưu mẫu "${name}"`);
    setTimeout(() => setSaveToast(null), 3000);
  };

  const handleApplySavedTemplate = (tpl: CustomStructureTemplate) => {
    setConfigMode('custom');
    const cloned = recalculateExamStructureSummary({
      ...JSON.parse(JSON.stringify(tpl.structure)),
      isCustom: true,
      customName: tpl.name,
    });
    onChange(cloned);
  };

  const handleDeleteTemplate = (id: string) => {
    const next = deleteCustomStructureTemplate(id);
    setSavedTemplates(next);
  };

  // Helper to update a single level's question count or score and optionally keep part total in sync
  const handleLevelCountChange = (
    part: QuestionPartKey,
    level: CognitiveLevelKey,
    val: number
  ) => {
    const safeVal = Math.max(0, Math.floor(Number(val) || 0));
    updateStructure((curr) => {
      const mult = part === 'trueFalse' ? 4 : 1;
      curr[part][level].questions = safeVal;
      curr[part][level].prompts = safeVal * mult;

      // In Custom mode, also auto-update level score using unit score and sync part total
      if (configMode === 'custom') {
        const unit = getPartUnitScore(curr, part);
        curr[part][level].score = Number((safeVal * unit).toFixed(2));
        return syncPartTotalsFromLevels(curr, part);
      }

      // In standard mode, sync total questions/prompts if levels exceed or update cleanly
      const levelTotalQ =
        curr[part].recognition.questions +
        curr[part].comprehension.questions +
        curr[part].application.questions;
      curr[part].questions = levelTotalQ;
      curr[part].prompts = levelTotalQ * mult;
      if (part === 'shortAnswer') {
        curr.hasNoShortAnswer = levelTotalQ === 0 && curr[part].score === 0;
      }
      return curr;
    });
  };

  const handleLevelScoreChange = (
    part: QuestionPartKey,
    level: CognitiveLevelKey,
    val: number
  ) => {
    const safeScore = Math.max(0, Number(val) || 0);
    updateStructure((curr) => {
      curr[part][level].score = safeScore;
      const levelScoreSum = Number(
        (
          curr[part].recognition.score +
          curr[part].comprehension.score +
          curr[part].application.score
        ).toFixed(2)
      );
      curr[part].score = levelScoreSum;
      return curr;
    });
  };

  const scaleDiff = Number((structure.summary.totalScore - maxScore).toFixed(2));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header + Mode Selector */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              BƯỚC 2: CẤU TRÚC ĐỀ KIỂM TRA &amp; MA TRẬN ĐIỂM
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Chọn mẫu chuẩn Công văn 7991/BGDĐT (10,0 điểm) hoặc thiết lập{' '}
              <strong className="text-slate-700">Cấu trúc ma trận tùy chọn</strong> với cấu trúc riêng và thang điểm linh hoạt.
            </p>
          </div>
          {subject && (
            <div className="text-xs font-semibold text-slate-600 shrink-0 self-start md:self-auto">
              Môn: <strong className="text-slate-900">{subject}</strong>
              {' · '}
              Thang điểm:{' '}
              <strong className="text-blue-700 tabular-nums">{formatScoreComma(maxScore)}đ</strong>
            </div>
          )}
        </div>

        {/* Mode Segmented Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => handleSwitchMode('standard')}
            className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              configMode === 'standard'
                ? 'bg-blue-50/70 border-blue-400 ring-2 ring-blue-500/15'
                : 'bg-slate-50/50 border-slate-200 hover:bg-slate-100/70'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                configMode === 'standard'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900 uppercase">
                  1. Chuẩn Công văn 7991 (10,0 điểm)
                </span>
                {configMode === 'standard' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Dùng các mẫu ma trận chuẩn Bộ GD&amp;ĐT (4 dạng câu hoặc chuyển Trả lời ngắn sang Đúng/Sai).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchMode('custom')}
            className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              configMode === 'custom'
                ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-500/15'
                : 'bg-slate-50/50 border-slate-200 hover:bg-slate-100/70'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                configMode === 'custom'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900 uppercase">
                  2. Cấu trúc Ma trận Tùy chọn (Cấu trúc riêng)
                </span>
                {configMode === 'custom' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Tùy chỉnh thang điểm (10, 20, 50, 100...), bật/tắt từng dạng câu, đặt điểm/câu và lưu mẫu riêng.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* PANEL: CẤU TRÚC MA TRẬN TÙY CHỌN (KHI Ở CHẾ ĐỘ CUSTOM) */}
      {configMode === 'custom' && (
        <div className="bg-white rounded-2xl border border-indigo-200/90 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase">
                  Thiết lập Cấu trúc riêng &amp; Thang điểm tùy chọn
                </h3>
                <p className="text-xs text-slate-500">
                  Mọi bảng Ma trận, Bản đặc tả, Đề thi và file Word xuất ra đều tự động quy đổi theo thang điểm đã chọn.
                </p>
              </div>
            </div>

            {!isTotalScoreValid && (
              <button
                type="button"
                onClick={handleAutoBalanceScores}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs shrink-0"
              >
                <Calculator className="w-3.5 h-3.5" />
                Tự cân bằng điểm về {formatScoreComma(maxScore)}đ
              </button>
            )}
          </div>

          {/* 1. Thang điểm tối đa + Tỉ lệ mức độ mục tiêu */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Thang điểm tùy chọn */}
            <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 uppercase">
                  Thang điểm tùy chọn (Tổng điểm tối đa)
                </span>
                <span className="text-xs font-bold text-indigo-700 tabular-nums">
                  Đang chọn: {formatScoreComma(maxScore)} điểm
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {SCALE_PRESETS.map((presetScale) => {
                  const active = Math.abs(maxScore - presetScale) < 0.001;
                  return (
                    <button
                      key={presetScale}
                      type="button"
                      onClick={() => handleSelectMaxScore(presetScale, true)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer tabular-nums ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-300 hover:bg-indigo-50/50'
                      }`}
                    >
                      Thang {presetScale}
                    </button>
                  );
                })}

                <div className="flex items-center gap-1.5 ml-auto">
                  <label htmlFor="custom-max-score-input" className="text-xs text-slate-600 font-medium">
                    Nhập khác:
                  </label>
                  <input
                    id="custom-max-score-input"
                    type="number"
                    min={1}
                    step={0.5}
                    value={customScaleInput}
                    onChange={(e) => setCustomScaleInput(e.target.value)}
                    onBlur={() => {
                      const val = Number(customScaleInput);
                      if (Number.isFinite(val) && val > 0 && Math.abs(val - maxScore) >= 0.001) {
                        handleSelectMaxScore(val, true);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const val = Number(customScaleInput);
                        if (Number.isFinite(val) && val > 0) {
                          handleSelectMaxScore(val, true);
                        }
                      }
                    }}
                    className="w-20 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-center font-bold text-xs text-indigo-700 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(customScaleInput);
                      if (Number.isFinite(val) && val > 0) {
                        handleSelectMaxScore(val, true);
                      }
                    }}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Áp dụng
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Khi đổi thang điểm, hệ thống tự động quy đổi điểm từng dạng câu và mức độ nhận thức theo đúng tỉ lệ.
              </p>
            </div>

            {/* Tỉ lệ mục tiêu NB - TH - VD */}
            <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 uppercase">
                  Định hướng tỉ lệ NB – TH – VD
                </span>
                <span className="text-xs font-semibold text-slate-600 tabular-nums">
                  Thực tế: {structure.summary.recognitionPercent}% /{' '}
                  {structure.summary.comprehensionPercent}% /{' '}
                  {structure.summary.applicationPercent}%
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {RATIO_PRESETS.map((rp) => {
                  const currentTarget = structure.targetCognitiveRatio;
                  const isActive =
                    currentTarget &&
                    currentTarget.recognition === rp.recognition &&
                    currentTarget.comprehension === rp.comprehension &&
                    currentTarget.application === rp.application;
                  return (
                    <button
                      key={rp.label}
                      type="button"
                      onClick={() =>
                        updateStructure((curr) => ({
                          ...curr,
                          isCustom: true,
                          targetCognitiveRatio: {
                            recognition: rp.recognition,
                            comprehension: rp.comprehension,
                            application: rp.application,
                          },
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer tabular-nums ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      {rp.label}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-500">
                Chọn tỉ lệ tham chiếu để theo dõi mức độ phân hóa của ma trận tùy chọn khi thêm/bớt câu hỏi ở các phần bên dưới.
              </p>
            </div>
          </div>

          {/* 2. Bảng cấu hình nhanh 4 dạng câu hỏi (Bật/Tắt + Đơn giá điểm/câu) */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 uppercase">
                Thành phần câu hỏi trong cấu trúc riêng
              </span>
              <span className="text-[11px] text-slate-500">
                Bật/tắt dạng câu hỏi và nhập đơn giá điểm/câu
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-white border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="p-2.5 text-left">Sử dụng</th>
                    <th className="p-2.5 text-left">Dạng câu hỏi</th>
                    <th className="p-2.5 text-center">Số câu</th>
                    <th className="p-2.5 text-center">Điểm / câu</th>
                    <th className="p-2.5 text-center">Tổng điểm phần</th>
                    <th className="p-2.5 text-center">Tỉ trọng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(
                    [
                      { key: 'multipleChoice', label: 'Trắc nghiệm nhiều lựa chọn (A, B, C, D)' },
                      { key: 'trueFalse', label: 'Trắc nghiệm Đúng / Sai (4 ý/câu)' },
                      { key: 'shortAnswer', label: 'Trắc nghiệm Trả lời ngắn' },
                      { key: 'essay', label: 'Tự luận tổng hợp' },
                    ] as { key: QuestionPartKey; label: string }[]
                  ).map(({ key, label }) => {
                    const enabled = isPartEnabled(structure, key);
                    const partObj = structure[key];
                    const unitVal = getPartUnitScore(structure, key);
                    const pct =
                      maxScore > 0 ? Math.round((partObj.score / maxScore) * 100) : 0;

                    return (
                      <tr
                        key={key}
                        className={enabled ? 'bg-white' : 'bg-slate-50/70 text-slate-400'}
                      >
                        <td className="p-2.5">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={() => handleTogglePartEnabled(key)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="font-semibold text-[11px]">
                              {enabled ? 'Bật' : 'Tắt'}
                            </span>
                          </label>
                        </td>
                        <td className="p-2.5 font-semibold text-slate-800">{label}</td>
                        <td className="p-2.5 text-center font-bold tabular-nums">
                          {partObj.questions}
                        </td>
                        <td className="p-2.5 text-center">
                          <input
                            type="number"
                            min={0}
                            step={0.05}
                            disabled={!enabled}
                            value={Number(unitVal.toFixed(2))}
                            onChange={(e) =>
                              handleUnitScoreChange(key, Number(e.target.value) || 0)
                            }
                            className="w-20 px-2 py-1 border border-slate-300 rounded-md text-center font-semibold text-indigo-700 tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
                          />
                        </td>
                        <td className="p-2.5 text-center font-bold text-slate-900 tabular-nums">
                          {formatScoreComma(partObj.score)}đ
                        </td>
                        <td className="p-2.5 text-center font-semibold text-slate-600 tabular-nums">
                          {pct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. Lưu & Tái sử dụng mẫu cấu trúc riêng */}
          <div className="p-4 rounded-xl bg-indigo-50/40 border border-indigo-200/70 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BookmarkPlus className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800 uppercase">
                  Lưu &amp; Tái sử dụng mẫu cấu trúc riêng
                </span>
              </div>
              {saveToast && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <Check className="w-3.5 h-3.5" /> {saveToast}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder={`VD: Kiểm tra 45 phút - Thang ${formatScoreComma(maxScore)}đ`}
                value={templateNameInput}
                onChange={(e) => setTemplateNameInput(e.target.value)}
                className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
              />
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer shrink-0"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Lưu cấu trúc này
              </button>
            </div>

            {savedTemplates.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                {savedTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-slate-200 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => handleApplySavedTemplate(tpl)}
                      className="text-left flex-1 min-w-0 cursor-pointer group"
                    >
                      <div className="font-bold text-slate-800 group-hover:text-indigo-700 truncate">
                        {tpl.name}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {tpl.structure.summary.totalQuestions} câu · Thang{' '}
                        {formatScoreComma(getStructureMaxScore(tpl.structure))}đ
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTemplate(tpl.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer shrink-0"
                      title="Xóa mẫu đã lưu"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* QUICK PRESETS CHO CÁC MÔN HỌC THEO CV 7991 */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Mẫu cấu trúc chuẩn Bộ GD&amp;ĐT (Áp dụng nhanh 1-Click)
          </span>
          <span className="text-xs text-slate-500">Các mẫu chuẩn dùng thang 10,0 điểm</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => handleApplyPreset(PRESET_FULL_4_PARTS)}
            className="p-3 text-left rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all cursor-pointer group"
          >
            <div className="font-bold text-xs text-slate-800 group-hover:text-blue-700">
              KHTN, Toán, Tin học
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Đầy đủ 4 dạng câu (có Trả lời ngắn 1.0đ)
            </div>
            <div className="text-[10px] text-blue-600 font-semibold mt-1 tabular-nums">
              12 TN (3đ) + 2 Đ/S (2đ) + 2 TLN (1đ) + 2 TL (4đ)
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset(PRESET_NO_SHORT_ANSWER_CV7991)}
            className="p-3 text-left rounded-xl border border-indigo-200 bg-indigo-50/30 hover:border-indigo-400 hover:bg-indigo-50 transition-all cursor-pointer group"
          >
            <div className="font-bold text-xs text-indigo-900 flex items-center gap-1">
              <span>Chuẩn CV 7991 (Không TL ngắn)</span>
            </div>
            <div className="text-[11px] text-indigo-700/80 mt-0.5">
              Điểm TL ngắn đã chuyển sang Đúng/Sai
            </div>
            <div className="text-[10px] text-indigo-600 font-semibold mt-1 tabular-nums">
              12 TN (3đ) + 3 Đ/S (3đ) + 2 TL (4đ)
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset(PRESET_NGU_VAN_CV7991)}
            className="p-3 text-left rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all cursor-pointer group"
          >
            <div className="font-bold text-xs text-slate-800 group-hover:text-emerald-700">
              Môn Ngữ văn THCS
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Đặc thù Đọc hiểu &amp; Viết (Không TL ngắn)
            </div>
            <div className="text-[10px] text-emerald-600 font-semibold mt-1 tabular-nums">
              8 TN (2đ) + 2 Đ/S (2đ) + 2 TL Viết (6đ)
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset(PRESET_XA_HOI_CV7991)}
            className="p-3 text-left rounded-xl border border-slate-200 hover:border-purple-300 hover:bg-purple-50/50 transition-all cursor-pointer group"
          >
            <div className="font-bold text-xs text-slate-800 group-hover:text-purple-700">
              Sử - Địa / GDCD / Ngoại ngữ
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              TNKQ (7.0đ) + Tự luận (3.0đ)
            </div>
            <div className="text-[10px] text-purple-600 font-semibold mt-1 tabular-nums">
              16 TN (4đ) + 3 Đ/S (3đ) + 2 TL (3đ)
            </div>
          </button>
        </div>
      </div>

      {/* BANNER ĐẶC THÙ CÔNG VĂN 7991 VỀ CÂU HỎI TRẢ LỜI NGẮN */}
      {configMode === 'standard' && (
        <div
          className={`rounded-2xl border p-5 sm:p-6 transition-all ${
            isNoShortAnswer
              ? 'bg-indigo-50/70 border-indigo-200 shadow-xs'
              : 'bg-amber-50/70 border-amber-200 shadow-2xs'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  QUY ĐỊNH CÔNG VĂN 7991/BGDĐT
                </span>
                <span className="text-slate-300">·</span>
                {isNoShortAnswer ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Đang áp dụng: Điểm trả lời ngắn đã chuyển sang Đúng/Sai
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 tabular-nums">
                    <Info className="w-3.5 h-3.5 text-amber-600" />
                    Đang có {structure.shortAnswer.questions} câu trả lời ngắn ({structure.shortAnswer.score} điểm)
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                Theo Công văn 7991/BGDĐT:{' '}
                <span className="text-slate-900 font-bold">
                  Nếu môn học không có câu hỏi trắc nghiệm dạng trả lời ngắn, toàn bộ số câu hỏi và điểm số của dạng này được chuyển cho phần câu hỏi trắc nghiệm Đúng/Sai.
                </span>
                {subjectSuggestsNoShortAnswer && (
                  <span className="block mt-1 text-xs text-indigo-700 font-semibold">
                    Gợi ý: Môn <strong className="underline">{subject}</strong> thường không sử dụng dạng trả lời ngắn theo hướng dẫn khảo thí cấp THCS.
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start md:self-auto flex-wrap">
              {!isNoShortAnswer ? (
                <button
                  type="button"
                  onClick={handleTransferToTrueFalse}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
                  title="Chuyển toàn bộ câu hỏi và điểm của phần Trả lời ngắn sang phần Đúng/Sai"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  CHUYỂN SANG ĐÚNG/SAI (CV 7991)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRestoreShortAnswer}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-indigo-300 text-indigo-700 font-semibold text-xs rounded-xl shadow-2xs transition-all cursor-pointer"
                  title="Khôi phục lại phần Trả lời ngắn"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-indigo-500" />
                  Khôi phục dạng Trả lời ngắn
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Real-time Dashboard Summary Banner */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 transition-all ${
          isTotalScoreValid
            ? 'bg-emerald-50/70 border-emerald-300'
            : 'bg-rose-50/70 border-rose-300'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {isTotalScoreValid ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 uppercase">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  CẤU TRÚC ĐỀ HỢP LỆ ({formatScoreComma(maxScore)} ĐIỂM)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 uppercase">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  CẤU TRÚC ĐỀ CHƯA HỢP LỆ
                </span>
              )}
              <span className="text-slate-300">·</span>
              <span className="text-xs text-slate-600">
                {structure.isCustom ? 'Chế độ cấu trúc tùy chọn' : 'Chuẩn CV 7991'}
              </span>
            </div>

            {!isTotalScoreValid && (
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <p className="text-rose-700 text-sm font-semibold tabular-nums">
                  Tổng điểm hiện tại là {formatScoreComma(structure.summary.totalScore)} điểm (
                  {scaleDiff > 0
                    ? `dư +${formatScoreComma(scaleDiff)}đ`
                    : `thiếu ${formatScoreComma(Math.abs(scaleDiff))}đ`}{' '}
                  so với thang {formatScoreComma(maxScore)} điểm).
                </p>
                <button
                  type="button"
                  onClick={handleAutoBalanceScores}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  Cân bằng về {formatScoreComma(maxScore)}đ
                </button>
              </div>
            )}

            {partSumIssues.length > 0 && (
              <p className="text-amber-800 text-xs font-medium">
                Lưu ý: Số câu hoặc điểm chi tiết ở 3 mức độ chưa khớp tổng phần tại:{' '}
                <strong>{partSumIssues.join(', ')}</strong>.
              </p>
            )}
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-white/90 rounded-xl p-2.5 border border-slate-200 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Tổng số câu</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {structure.summary.totalQuestions}
              </div>
            </div>
            <div className="bg-white/90 rounded-xl p-2.5 border border-slate-200 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Tổng lệnh hỏi</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {structure.summary.totalPrompts}
              </div>
            </div>
            <div className="bg-white/90 rounded-xl p-2.5 border border-slate-200 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Tổng điểm</div>
              <div
                className={`text-lg font-bold tabular-nums ${
                  isTotalScoreValid ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatScoreComma(structure.summary.totalScore)} / {formatScoreComma(maxScore)}
              </div>
            </div>
            <div className="bg-white/90 rounded-xl p-2.5 border border-slate-200 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Tỉ lệ NB/TH/VD</div>
              <div className="text-xs font-bold text-slate-800 mt-1 tabular-nums">
                {structure.summary.recognitionPercent}% - {structure.summary.comprehensionPercent}% -{' '}
                {structure.summary.applicationPercent}%
              </div>
            </div>
          </div>
        </div>

        {/* Cognitive Breakdown Progress Bar */}
        <div className="mt-4 pt-4 border-t border-slate-200/60">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5 flex-wrap gap-2 tabular-nums">
            <span className="flex items-center gap-1.5 text-blue-800">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
              Nhận biết: {formatScoreComma(structure.summary.recognitionScore)}đ (
              {structure.summary.recognitionPercent}%)
            </span>
            <span className="flex items-center gap-1.5 text-amber-800">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
              Thông hiểu: {formatScoreComma(structure.summary.comprehensionScore)}đ (
              {structure.summary.comprehensionPercent}%)
            </span>
            <span className="flex items-center gap-1.5 text-purple-800">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block" />
              Vận dụng: {formatScoreComma(structure.summary.applicationScore)}đ (
              {structure.summary.applicationPercent}%)
            </span>
            <span className="font-bold text-slate-900">
              THANG ĐIỂM: {formatScoreComma(maxScore)} điểm (100%)
            </span>
          </div>
          <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden flex">
            <div
              style={{ width: `${structure.summary.recognitionPercent}%` }}
              className="bg-blue-500 transition-all duration-300"
              title="Nhận biết"
            />
            <div
              style={{ width: `${structure.summary.comprehensionPercent}%` }}
              className="bg-amber-500 transition-all duration-300"
              title="Thông hiểu"
            />
            <div
              style={{ width: `${structure.summary.applicationPercent}%` }}
              className="bg-purple-500 transition-all duration-300"
              title="Vận dụng"
            />
          </div>
        </div>
      </div>

      {/* Part A: Trắc nghiệm khách quan */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              A. TRẮC NGHIỆM KHÁCH QUAN (TNKQ)
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              · {isNoShortAnswer ? '2 Dạng (không có Trả lời ngắn)' : '3 Dạng câu hỏi'}
            </span>
          </div>
        </div>

        {/* 1. Nhiều lựa chọn */}
        {isPartEnabled(structure, 'multipleChoice') ? (
          <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    1. Trắc nghiệm nhiều phương án lựa chọn (A, B, C, D)
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    ({formatScoreComma(getPartUnitScore(structure, 'multipleChoice'))}đ/câu)
                  </span>
                </div>
                <p className="text-xs text-slate-500">Mỗi câu chỉ chọn một phương án đúng duy nhất</p>
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Số câu:</span>
                  <input
                    type="number"
                    min={0}
                    value={structure.multipleChoice.questions}
                    onChange={(e) =>
                      updateStructure((curr) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        curr.multipleChoice.questions = val;
                        curr.multipleChoice.prompts = val;
                        return curr;
                      })
                    }
                    className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-sm tabular-nums"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Lệnh hỏi:</span>
                  <span className="font-bold text-sm text-slate-800 tabular-nums">
                    {structure.multipleChoice.prompts}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Tổng điểm:</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.multipleChoice.score}
                    onChange={(e) =>
                      updateStructure((curr) => {
                        curr.multipleChoice.score = Math.max(0, Number(e.target.value) || 0);
                        return curr;
                      })
                    }
                    className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-sm text-blue-600 tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSyncPartLevels('multipleChoice')}
                  className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                  title="Cộng tổng số câu và điểm từ 3 mức độ"
                >
                  Khớp 3 mức
                </button>
              </div>
            </div>

            {/* Level Distribution */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200/60 text-xs">
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-blue-700 font-medium">Nhận biết:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.multipleChoice.recognition.questions}
                    onChange={(e) =>
                      handleLevelCountChange('multipleChoice', 'recognition', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.multipleChoice.recognition.score}
                    onChange={(e) =>
                      handleLevelScoreChange('multipleChoice', 'recognition', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-blue-600"
                  />
                  <span>đ</span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-amber-700 font-medium">Thông hiểu:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.multipleChoice.comprehension.questions}
                    onChange={(e) =>
                      handleLevelCountChange('multipleChoice', 'comprehension', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.multipleChoice.comprehension.score}
                    onChange={(e) =>
                      handleLevelScoreChange('multipleChoice', 'comprehension', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-amber-600"
                  />
                  <span>đ</span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-purple-700 font-medium">Vận dụng:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.multipleChoice.application.questions}
                    onChange={(e) =>
                      handleLevelCountChange('multipleChoice', 'application', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.multipleChoice.application.score}
                    onChange={(e) =>
                      handleLevelScoreChange('multipleChoice', 'application', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-purple-600"
                  />
                  <span>đ</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
            <span>1. Trắc nghiệm nhiều lựa chọn đang tắt (0 câu · 0đ)</span>
            <button
              type="button"
              onClick={() => handleTogglePartEnabled('multipleChoice')}
              className="font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Bật lại phần này
            </button>
          </div>
        )}

        {/* 2. Đúng/Sai */}
        {isPartEnabled(structure, 'trueFalse') ? (
          <div
            className={`p-4 rounded-xl border transition-all ${
              isNoShortAnswer
                ? 'bg-indigo-50/40 border-indigo-200'
                : 'bg-slate-50/70 border-slate-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    2. Trắc nghiệm Đúng / Sai (Đ/S)
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    ({formatScoreComma(getPartUnitScore(structure, 'trueFalse'))}đ/câu)
                  </span>
                  {isNoShortAnswer && configMode === 'standard' && (
                    <span className="text-[11px] text-indigo-700 font-semibold">
                      · Đã gộp từ Trả lời ngắn
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">Mỗi câu có 4 lệnh hỏi con a, b, c, d</p>
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Số câu:</span>
                  <input
                    type="number"
                    min={0}
                    value={structure.trueFalse.questions}
                    onChange={(e) =>
                      updateStructure((curr) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        curr.trueFalse.questions = val;
                        curr.trueFalse.prompts = val * 4;
                        return curr;
                      })
                    }
                    className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-sm tabular-nums"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Lệnh hỏi (ý):</span>
                  <span className="font-bold text-sm text-slate-800 tabular-nums">
                    {structure.trueFalse.prompts}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Tổng điểm:</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.trueFalse.score}
                    onChange={(e) =>
                      updateStructure((curr) => {
                        curr.trueFalse.score = Math.max(0, Number(e.target.value) || 0);
                        return curr;
                      })
                    }
                    className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-sm text-blue-600 tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSyncPartLevels('trueFalse')}
                  className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  Khớp 3 mức
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200/60 text-xs">
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-blue-700 font-medium">Nhận biết:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.trueFalse.recognition.questions}
                    onChange={(e) =>
                      handleLevelCountChange('trueFalse', 'recognition', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.trueFalse.recognition.score}
                    onChange={(e) =>
                      handleLevelScoreChange('trueFalse', 'recognition', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-blue-600"
                  />
                  <span>đ</span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-amber-700 font-medium">Thông hiểu:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.trueFalse.comprehension.questions}
                    onChange={(e) =>
                      handleLevelCountChange('trueFalse', 'comprehension', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.trueFalse.comprehension.score}
                    onChange={(e) =>
                      handleLevelScoreChange('trueFalse', 'comprehension', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-amber-600"
                  />
                  <span>đ</span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-purple-700 font-medium">Vận dụng:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.trueFalse.application.questions}
                    onChange={(e) =>
                      handleLevelCountChange('trueFalse', 'application', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.trueFalse.application.score}
                    onChange={(e) =>
                      handleLevelScoreChange('trueFalse', 'application', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-purple-600"
                  />
                  <span>đ</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
            <span>2. Trắc nghiệm Đúng / Sai đang tắt (0 câu · 0đ)</span>
            <button
              type="button"
              onClick={() => handleTogglePartEnabled('trueFalse')}
              className="font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Bật lại phần này
            </button>
          </div>
        )}

        {/* 3. Trả lời ngắn */}
        {isPartEnabled(structure, 'shortAnswer') ? (
          <div
            className={`p-4 rounded-xl border transition-all ${
              isNoShortAnswer
                ? 'bg-slate-100/60 border-slate-300 opacity-90'
                : 'bg-slate-50/70 border-slate-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    3. Trắc nghiệm Trả lời ngắn (Short Answer)
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    ({formatScoreComma(getPartUnitScore(structure, 'shortAnswer'))}đ/câu)
                  </span>
                </div>
                <p className="text-xs text-slate-500">Học sinh điền từ hoặc số xác định từ nội dung bài học</p>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {configMode === 'standard' && !isNoShortAnswer && (
                  <button
                    type="button"
                    onClick={handleTransferToTrueFalse}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 cursor-pointer transition-colors"
                    title="Chuyển câu và điểm sang phần Đúng/Sai"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600" />
                    Chuyển sang Đúng/Sai
                  </button>
                )}

                {configMode === 'standard' && isNoShortAnswer && (
                  <button
                    type="button"
                    onClick={handleRestoreShortAnswer}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 rounded-lg border border-blue-200 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                    Khôi phục Trả lời ngắn
                  </button>
                )}

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-600 font-medium">Số câu:</span>
                    <input
                      type="number"
                      min={0}
                      value={structure.shortAnswer.questions}
                      onChange={(e) =>
                        updateStructure((curr) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          curr.shortAnswer.questions = val;
                          curr.shortAnswer.prompts = val;
                          if (val === 0) curr.hasNoShortAnswer = true;
                          return curr;
                        })
                      }
                      className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-sm tabular-nums"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-600 font-medium">Lệnh hỏi:</span>
                    <span className="font-bold text-sm text-slate-800 tabular-nums">
                      {structure.shortAnswer.prompts}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-600 font-medium">Tổng điểm:</span>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      value={structure.shortAnswer.score}
                      onChange={(e) =>
                        updateStructure((curr) => {
                          const v = Math.max(0, Number(e.target.value) || 0);
                          curr.shortAnswer.score = v;
                          if (v === 0 && curr.shortAnswer.questions === 0) {
                            curr.hasNoShortAnswer = true;
                          }
                          return curr;
                        })
                      }
                      className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-sm text-blue-600 tabular-nums"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSyncPartLevels('shortAnswer')}
                    className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Khớp 3 mức
                  </button>
                </div>
              </div>
            </div>

            {/* Level Distribution */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200/60 text-xs">
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-blue-700 font-medium">Nhận biết:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.shortAnswer.recognition.questions}
                    onChange={(e) =>
                      handleLevelCountChange('shortAnswer', 'recognition', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.shortAnswer.recognition.score}
                    onChange={(e) =>
                      handleLevelScoreChange('shortAnswer', 'recognition', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-blue-600"
                  />
                  <span>đ</span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-amber-700 font-medium">Thông hiểu:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.shortAnswer.comprehension.questions}
                    onChange={(e) =>
                      handleLevelCountChange('shortAnswer', 'comprehension', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.shortAnswer.comprehension.score}
                    onChange={(e) =>
                      handleLevelScoreChange('shortAnswer', 'comprehension', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-amber-600"
                  />
                  <span>đ</span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-purple-700 font-medium">Vận dụng:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.shortAnswer.application.questions}
                    onChange={(e) =>
                      handleLevelCountChange('shortAnswer', 'application', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={structure.shortAnswer.application.score}
                    onChange={(e) =>
                      handleLevelScoreChange('shortAnswer', 'application', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-purple-600"
                  />
                  <span>đ</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
            <span>3. Trắc nghiệm Trả lời ngắn đang tắt (0 câu · 0đ)</span>
            <button
              type="button"
              onClick={() => handleTogglePartEnabled('shortAnswer')}
              className="font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Bật lại phần này
            </button>
          </div>
        )}
      </div>

      {/* Part B: Tự luận */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">B. TỰ LUẬN (ESSAY)</h3>
            <span className="text-xs text-slate-500 font-medium">
              · Đánh giá năng lực giải quyết vấn đề
            </span>
          </div>
        </div>

        {isPartEnabled(structure, 'essay') ? (
          <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    Câu hỏi tự luận tổng hợp
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    ({formatScoreComma(getPartUnitScore(structure, 'essay'))}đ/câu)
                  </span>
                </div>
                <p className="text-xs text-slate-500">Phân ý và biểu điểm chấm chi tiết</p>
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Số câu:</span>
                  <input
                    type="number"
                    min={0}
                    value={structure.essay.questions}
                    onChange={(e) =>
                      updateStructure((curr) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        curr.essay.questions = val;
                        curr.essay.prompts = val;
                        return curr;
                      })
                    }
                    className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-sm tabular-nums"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Lệnh hỏi:</span>
                  <span className="font-bold text-sm text-slate-800 tabular-nums">
                    {structure.essay.prompts}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Tổng điểm:</span>
                  <input
                    type="number"
                    step={0.5}
                    min={0}
                    value={structure.essay.score}
                    onChange={(e) =>
                      updateStructure((curr) => {
                        curr.essay.score = Math.max(0, Number(e.target.value) || 0);
                        return curr;
                      })
                    }
                    className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-bold text-sm text-indigo-600 tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSyncPartLevels('essay')}
                  className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  Khớp 3 mức
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200/60 text-xs">
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-blue-700 font-medium">Nhận biết:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.essay.recognition.questions}
                    onChange={(e) =>
                      handleLevelCountChange('essay', 'recognition', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.5}
                    min={0}
                    value={structure.essay.recognition.score}
                    onChange={(e) =>
                      handleLevelScoreChange('essay', 'recognition', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-blue-600"
                  />
                  <span>đ</span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-amber-700 font-medium">Thông hiểu:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.essay.comprehension.questions}
                    onChange={(e) =>
                      handleLevelCountChange('essay', 'comprehension', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.5}
                    min={0}
                    value={structure.essay.comprehension.score}
                    onChange={(e) =>
                      handleLevelScoreChange('essay', 'comprehension', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-amber-600"
                  />
                  <span>đ</span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-purple-700 font-medium">Vận dụng:</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <input
                    type="number"
                    min={0}
                    value={structure.essay.application.questions}
                    onChange={(e) =>
                      handleLevelCountChange('essay', 'application', Number(e.target.value))
                    }
                    className="w-11 px-1 py-0.5 border rounded text-center"
                  />
                  <span>câu |</span>
                  <input
                    type="number"
                    step={0.5}
                    min={0}
                    value={structure.essay.application.score}
                    onChange={(e) =>
                      handleLevelScoreChange('essay', 'application', Number(e.target.value))
                    }
                    className="w-14 px-1 py-0.5 border rounded text-center font-semibold text-purple-600"
                  />
                  <span>đ</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
            <span>Phần Tự luận đang tắt (0 câu · 0đ)</span>
            <button
              type="button"
              onClick={() => handleTogglePartEnabled('essay')}
              className="font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Bật lại phần này
            </button>
          </div>
        )}
      </div>

      {/* Tooltip Guideline Info */}
      <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-200/60 text-xs text-blue-900 flex items-start gap-3">
        <HelpCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Hướng dẫn cấu hình ma trận &amp; thang điểm:</span>
          <p className="mt-1 text-slate-600 leading-relaxed">
            • <strong className="text-blue-700">Nhận biết:</strong> Tái hiện khái niệm, định lý, sự kiện trong SGK.
            <br />
            • <strong className="text-amber-700">Thông hiểu:</strong> Giải thích, đối chiếu, diễn giải bằng cách hiểu của học sinh.
            <br />
            • <strong className="text-purple-700">Vận dụng:</strong> Áp dụng giải quyết tình huống bài tập mới hoặc thực tế đời sống.
            <br />
            • <strong className="text-indigo-700 font-semibold">Cấu trúc ma trận tùy chọn:</strong> Hỗ trợ chọn thang điểm linh hoạt (10, 20, 50, 100 hoặc tự nhập), bật/tắt dạng câu hỏi và lưu lại mẫu riêng để tái sử dụng.
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-4">
        <button
          onClick={onPrev}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium rounded-xl transition-all cursor-pointer text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          QUAY LẠI BƯỚC 1
        </button>

        <button
          onClick={onNext}
          disabled={!isTotalScoreValid}
          className={`inline-flex items-center gap-2 px-6 py-2.5 font-medium rounded-xl shadow-md transition-all text-sm ${
            isTotalScoreValid
              ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 cursor-pointer'
              : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
          }`}
          title={
            !isTotalScoreValid
              ? `Tổng điểm phải bằng đúng ${formatScoreComma(maxScore)} điểm`
              : ''
          }
        >
          TIẾP TỤC BƯỚC 3: TÀI LIỆU &amp; PHẠM VI
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
