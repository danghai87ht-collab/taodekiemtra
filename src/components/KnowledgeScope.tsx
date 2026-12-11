import React, { useState } from 'react';
import {
  KnowledgeItem,
  ExamStructure,
  KnowledgeQuestionAllocation,
} from '../types/exam';
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Edit2,
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  Wand2,
  Sliders,
  RotateCcw,
} from 'lucide-react';
import {
  getStructureMaxScore,
  formatScoreComma,
  QuestionPartKey,
  CognitiveLevelKey,
  PRESET_FULL_4_PARTS,
} from '../utils/examStructureUtils';
import {
  QUESTION_PARTS,
  COGNITIVE_LEVELS,
  createEmptyAllocation,
  normalizeAllocation,
  sumAllocationTotals,
  sumKnowledgeAllocations,
  estimateAllocationScore,
  compareAllocationWithStructure,
  distributeAllocationToKnowledge,
  distributeTopicAllocationToLessons,
} from '../utils/knowledgeAllocationUtils';

interface KnowledgeScopeProps {
  knowledgeList: KnowledgeItem[];
  examStructure?: ExamStructure;
  subject?: string;
  grade?: string;
  examType?: string;
  onResetToSubjectStandard?: () => void;
  onChangeKnowledge: (updated: KnowledgeItem[]) => void;
  onNext: () => void;
  onPrev: () => void;
}

export const KnowledgeScope: React.FC<KnowledgeScopeProps> = ({
  knowledgeList,
  examStructure = PRESET_FULL_4_PARTS,
  subject = 'Khoa học tự nhiên',
  grade = 'Lớp 7',
  examType = 'Cuối kỳ I',
  onResetToSubjectStandard,
  onChangeKnowledge,
  onNext,
  onPrev,
}) => {
  const [collapsedTopics, setCollapsedTopics] = useState<Record<string, boolean>>({});
  const [topicEditOpen, setTopicEditOpen] = useState<Record<string, boolean>>({});
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [newLesson, setNewLesson] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newOutcome, setNewOutcome] = useState('');
  const [newEvidence, setNewEvidence] = useState('');

  const maxScore = getStructureMaxScore(examStructure);
  const comparison = compareAllocationWithStructure(knowledgeList, examStructure);
  const currentAllocatedScore = estimateAllocationScore(comparison.currentAlloc, examStructure);

  // Active parts in ExamStructure (or any part that currently has > 0 allocated)
  const activeParts = QUESTION_PARTS.filter(
    (p) =>
      comparison.targetPartTotals[p.key] > 0 ||
      comparison.currentPartTotals[p.key] > 0 ||
      (examStructure[p.key]?.score || 0) > 0
  );

  const toggleTopicCollapse = (topic: string) => {
    setCollapsedTopics((prev) => ({ ...prev, [topic]: !prev[topic] }));
  };

  const toggleTopicEditor = (topic: string) => {
    setTopicEditOpen((prev) => ({ ...prev, [topic]: !prev[topic] }));
  };

  const handleSelectAll = (select: boolean) => {
    onChangeKnowledge(
      knowledgeList.map((item) => ({
        ...item,
        selected: select,
        questionAllocation: select ? item.questionAllocation || createEmptyAllocation() : createEmptyAllocation(),
        learningOutcomes: item.learningOutcomes.map((lo) => ({ ...lo, selected: select })),
      }))
    );
  };

  const handleToggleItem = (id: string) => {
    onChangeKnowledge(
      knowledgeList.map((item) => {
        if (item.id === id) {
          const newSelected = !item.selected;
          return {
            ...item,
            selected: newSelected,
            questionAllocation: newSelected
              ? item.questionAllocation || createEmptyAllocation()
              : createEmptyAllocation(),
            learningOutcomes: item.learningOutcomes.map((lo) => ({ ...lo, selected: newSelected })),
          };
        }
        return item;
      })
    );
  };

  const handleToggleOutcome = (itemId: string, outcomeId: string) => {
    onChangeKnowledge(
      knowledgeList.map((item) => {
        if (item.id === itemId) {
          const updatedOutcomes = item.learningOutcomes.map((lo) =>
            lo.id === outcomeId ? { ...lo, selected: lo.selected === false ? true : false } : lo
          );
          const hasAnySelected = updatedOutcomes.some((lo) => lo.selected !== false);
          return {
            ...item,
            selected: hasAnySelected,
            questionAllocation: hasAnySelected
              ? item.questionAllocation || createEmptyAllocation()
              : createEmptyAllocation(),
            learningOutcomes: updatedOutcomes,
          };
        }
        return item;
      })
    );
  };

  const handleToggleTopic = (topic: string, select: boolean) => {
    onChangeKnowledge(
      knowledgeList.map((item) =>
        item.topic === topic
          ? {
              ...item,
              selected: select,
              questionAllocation: select
                ? item.questionAllocation || createEmptyAllocation()
                : createEmptyAllocation(),
              learningOutcomes: item.learningOutcomes.map((lo) => ({ ...lo, selected: select })),
            }
          : item
      )
    );
  };

  const handleDeleteItem = (id: string) => {
    onChangeKnowledge(knowledgeList.filter((item) => item.id !== id));
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    onChangeKnowledge(
      knowledgeList.map((item) =>
        item.id === editingItem.id ? { ...editingItem, isCustomEdited: true } : item
      )
    );
    setEditingItem(null);
  };

  const handleAddManual = () => {
    if (!newTopic.trim() || !newUnit.trim()) return;
    const newItem: KnowledgeItem = {
      id: 'K-MANUAL-' + Date.now(),
      topic: newTopic.trim(),
      lesson: newLesson.trim() || newTopic.trim(),
      knowledgeUnit: newUnit.trim(),
      selected: true,
      periods: 2,
      questionAllocation: createEmptyAllocation(),
      learningOutcomes: [
        {
          id: 'LO-MANUAL-' + Date.now(),
          text: newOutcome.trim() || 'Nắm vững kiến thức trọng tâm của bài.',
          level: 'THONG_HIEU',
          selected: true,
        },
      ],
      evidence: newEvidence.trim() || 'Tài liệu SGK bổ sung',
      sourceStatus: 'FOUND',
      isCustomEdited: true,
    };
    onChangeKnowledge([...knowledgeList, newItem]);
    setShowAddModal(false);
    setNewTopic('');
    setNewLesson('');
    setNewUnit('');
    setNewOutcome('');
    setNewEvidence('');
  };

  // Update a single lesson's allocation cell
  const handleItemAllocationChange = (
    itemId: string,
    part: QuestionPartKey,
    level: CognitiveLevelKey,
    rawVal: number
  ) => {
    const val = Math.max(0, Math.floor(Number(rawVal) || 0));
    onChangeKnowledge(
      knowledgeList.map((item) => {
        if (item.id !== itemId) return item;
        const currAlloc = normalizeAllocation(item.questionAllocation);
        currAlloc[part][level] = val;
        return {
          ...item,
          selected: val > 0 ? true : item.selected,
          questionAllocation: currAlloc,
        };
      })
    );
  };

  // Update topic-level allocation cell & auto-distribute among selected lessons in that topic
  const handleTopicAllocationChange = (
    topic: string,
    topicCurrentAlloc: KnowledgeQuestionAllocation,
    part: QuestionPartKey,
    level: CognitiveLevelKey,
    rawVal: number
  ) => {
    const val = Math.max(0, Math.floor(Number(rawVal) || 0));
    const nextTopicAlloc = normalizeAllocation(topicCurrentAlloc);
    nextTopicAlloc[part][level] = val;
    const updated = distributeTopicAllocationToLessons(knowledgeList, topic, nextTopicAlloc);
    onChangeKnowledge(updated);
  };

  const handleAutoDistribute = (mode: 'byPeriods' | 'even') => {
    const updated = distributeAllocationToKnowledge(knowledgeList, examStructure, mode);
    onChangeKnowledge(updated);
  };

  const handleResetAllocations = () => {
    onChangeKnowledge(
      knowledgeList.map((item) => ({
        ...item,
        questionAllocation: createEmptyAllocation(),
      }))
    );
  };

  // Group by topic
  const groupedTopics: Record<string, KnowledgeItem[]> = {};
  knowledgeList.forEach((item) => {
    if (!groupedTopics[item.topic]) {
      groupedTopics[item.topic] = [];
    }
    groupedTopics[item.topic].push(item);
  });

  const selectedCount = knowledgeList.filter((k) => k.selected).length;
  const canProceed = selectedCount > 0 && comparison.matches;

  return (
    <div id="knowledge-scope-section" className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="border-b border-slate-100 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                XÁC NHẬN PHẠM VI KIẾN THỨC KIỂM TRA
              </h2>
              <span className="text-xs font-semibold text-slate-600">
                · {subject} – {grade} ({examType})
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Chọn các bài học trong phạm vi kiểm tra và phân bổ số câu hỏi cho từng{' '}
              <strong className="text-slate-700">Bài học / Chủ đề</strong> khớp chính xác với cấu trúc ma trận Bước 2.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onResetToSubjectStandard && (
              <button
                type="button"
                onClick={onResetToSubjectStandard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold cursor-pointer border border-indigo-200"
                title={`Nạp lại danh mục bài học chuẩn SGK Kết nối tri thức 2026 cho môn ${subject}`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Nạp chuẩn SGK {subject}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSelectAll(true)}
              className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold cursor-pointer border border-blue-200"
            >
              Chọn tất cả
            </button>
            <button
              type="button"
              onClick={() => handleSelectAll(false)}
              className="px-3 py-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Bỏ chọn tất cả
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm bài
            </button>
          </div>
        </div>

        {/* Status line */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="font-semibold text-slate-700 tabular-nums">
            Đã chọn: <strong className="text-blue-700">{selectedCount}</strong> / {knowledgeList.length} bài học
          </span>
          <span className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium">
            <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
            Đối soát chuẩn SGK Kết nối tri thức 2026 ({subject})
          </span>
        </div>
      </div>

      {/* BẢNG ĐỐI CHIẾU & PHÂN BỔ SỐ CÂU HỎI KHỚP MA TRẬN BƯỚC 2 */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-all ${
          comparison.matches
            ? 'bg-emerald-50/60 border-emerald-300'
            : 'bg-amber-50/60 border-amber-300'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              {comparison.matches ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 uppercase">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ĐÃ KHỚP 100% CẤU TRÚC MA TRẬN BƯỚC 2
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 uppercase">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  SỐ CÂU PHÂN BỔ CHƯA KHỚP CẤU TRÚC MA TRẬN
                </span>
              )}
              <span className="text-slate-300">·</span>
              <span className="text-xs font-semibold text-slate-700 tabular-nums">
                Đã phân bổ: <strong>{comparison.allocatedTotal}</strong> / {comparison.targetTotal} câu · Ước tính{' '}
                <strong>{formatScoreComma(currentAllocatedScore)}</strong> / {formatScoreComma(maxScore)} điểm
              </span>
            </div>

            {!comparison.matches && comparison.diffs.length > 0 && (
              <p className="text-xs text-amber-900 leading-relaxed tabular-nums">
                Chênh lệch cần chỉnh:{' '}
                {comparison.diffs
                  .slice(0, 6)
                  .map(
                    (d) =>
                      `${d.partLabel} (${d.levelLabel}): ${
                        d.delta > 0 ? `dư +${d.delta}` : `thiếu ${Math.abs(d.delta)}`
                      }`
                  )
                  .join(' · ')}
                {comparison.diffs.length > 6 ? ` (+${comparison.diffs.length - 6} ô khác)` : ''}
              </p>
            )}
            {comparison.hasPartMismatchOnly && (
              <p className="text-xs text-amber-900 tabular-nums">
                Tổng câu ở Bước 2 chưa khớp chi tiết 3 mức độ ({comparison.partLevelMismatches.join(', ')}). Vui lòng bấm "Khớp 3 mức" ở Bước 2.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleAutoDistribute('byPeriods')}
              disabled={selectedCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs"
              title="Tự động chia đều theo trọng số số tiết của các bài đã chọn"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Phân bổ khớp Ma trận (theo số tiết)
            </button>
            <button
              type="button"
              onClick={() => handleAutoDistribute('even')}
              disabled={selectedCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Chia đều các bài
            </button>
            <button
              type="button"
              onClick={handleResetAllocations}
              className="inline-flex items-center gap-1 px-2.5 py-2 bg-white hover:bg-rose-50 border border-slate-300 text-slate-600 hover:text-rose-700 rounded-xl text-xs font-medium cursor-pointer"
              title="Đặt toàn bộ số câu phân bổ về 0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Về 0
            </button>
          </div>
        </div>

        {/* Compact Comparison Matrix: Allocated vs Target */}
        {activeParts.length > 0 && (
          <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
            <table className="w-full text-xs border-collapse text-center tabular-nums">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <th className="p-2 text-left">Dạng câu hỏi</th>
                  <th className="p-2">Nhận biết (Đã chọn / Ma trận)</th>
                  <th className="p-2">Thông hiểu (Đã chọn / Ma trận)</th>
                  <th className="p-2">Vận dụng (Đã chọn / Ma trận)</th>
                  <th className="p-2 bg-slate-100/70">Tổng dạng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeParts.map((part) => {
                  const partTotalCurrent = comparison.currentPartTotals[part.key];
                  const partTotalTarget = comparison.targetPartTotals[part.key];
                  const partMatch = partTotalCurrent === partTotalTarget;
                  return (
                    <tr key={part.key}>
                      <td className="p-2 text-left font-semibold text-slate-800">{part.label}</td>
                      {COGNITIVE_LEVELS.map((lvl) => {
                        const cur = comparison.currentAlloc[part.key][lvl.key];
                        const tgt = comparison.targetAlloc[part.key][lvl.key];
                        const cellMatch = cur === tgt;
                        return (
                          <td
                            key={lvl.key}
                            className={`p-2 font-semibold ${
                              cellMatch
                                ? 'text-emerald-700'
                                : cur > tgt
                                ? 'text-rose-700 bg-rose-50/60'
                                : 'text-amber-800 bg-amber-50/60'
                            }`}
                          >
                            {cur} / {tgt}
                          </td>
                        );
                      })}
                      <td
                        className={`p-2 font-bold bg-slate-50 ${
                          partMatch ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {partTotalCurrent} / {partTotalTarget} câu
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tree view of Topics */}
      <div className="space-y-4">
        {Object.entries(groupedTopics).map(([topic, items]) => {
          const isCollapsed = collapsedTopics[topic];
          const isTopicEditorOpen = topicEditOpen[topic];
          const allTopicSelected = items.every((i) => i.selected);
          const someTopicSelected = items.some((i) => i.selected) && !allTopicSelected;
          const topicSelectedItems = items.filter((i) => i.selected);
          const topicAlloc = sumKnowledgeAllocations(items);
          const topicTotals = sumAllocationTotals(topicAlloc);
          const topicScore = estimateAllocationScore(topicAlloc, examStructure);
          const topicPercent = maxScore > 0 ? Math.round((topicScore / maxScore) * 100) : 0;

          return (
            <div
              key={topic}
              className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs"
            >
              {/* Topic Header */}
              <div className="bg-slate-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleTopicCollapse(topic)}
                    className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleTopic(topic, !allTopicSelected)}
                    className="flex items-center gap-2 cursor-pointer text-left min-w-0"
                  >
                    {allTopicSelected ? (
                      <CheckSquare className="w-4 h-4 text-blue-600 shrink-0" />
                    ) : someTopicSelected ? (
                      <div className="w-4 h-4 rounded bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                        -
                      </div>
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className="font-bold text-sm text-slate-900 truncate">
                      CHỦ ĐỀ: {topic}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 shrink-0 tabular-nums">
                  <span>
                    {topicSelectedItems.length}/{items.length} bài
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-bold text-slate-900">
                    {topicTotals.total} câu ({formatScoreComma(topicScore)}đ · {topicPercent}%)
                  </span>
                  {topicSelectedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleTopicEditor(topic)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                        isTopicEditorOpen
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                      }`}
                    >
                      <Sliders className="w-3 h-3" />
                      {isTopicEditorOpen ? 'Ẩn chỉnh Chủ đề' : 'Chỉnh theo Chủ đề'}
                    </button>
                  )}
                </div>
              </div>

              {/* Topic-level quick editor (distributes cleanly to selected lessons in this topic) */}
              {isTopicEditorOpen && topicSelectedItems.length > 0 && (
                <div className="bg-indigo-50/50 px-4 py-3 border-b border-indigo-200/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-indigo-900">
                    <span className="font-bold uppercase">
                      Phân bổ nhanh cho cả Chủ đề "{topic}"
                    </span>
                    <span>
                      Tự động chia đều theo số tiết xuống {topicSelectedItems.length} bài đã chọn
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {activeParts.map((part) => (
                      <div
                        key={part.key}
                        className="bg-white rounded-lg border border-indigo-200/80 p-2 text-[11px] space-y-1.5"
                      >
                        <div className="font-bold text-slate-800">{part.shortLabel}</div>
                        <div className="grid grid-cols-3 gap-1.5 tabular-nums">
                          {COGNITIVE_LEVELS.map((lvl) => (
                            <label key={lvl.key} className="block">
                              <span className="block text-[10px] text-slate-500 text-center">
                                {lvl.shortLabel}
                              </span>
                              <input
                                type="number"
                                min={0}
                                value={topicAlloc[part.key][lvl.key]}
                                onChange={(e) =>
                                  handleTopicAllocationChange(
                                    topic,
                                    topicAlloc,
                                    part.key,
                                    lvl.key,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full px-1 py-0.5 border border-slate-300 rounded text-center font-bold text-indigo-700"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Items in Topic */}
              {!isCollapsed && (
                <div className="divide-y divide-slate-100 bg-white">
                  {items.map((item) => {
                    const itemAlloc = normalizeAllocation(item.questionAllocation);
                    const itemTotals = sumAllocationTotals(itemAlloc);
                    const itemScore = estimateAllocationScore(itemAlloc, examStructure);

                    return (
                      <div
                        key={item.id}
                        className={`p-4 transition-colors ${
                          item.selected ? 'bg-white' : 'bg-slate-50/40 opacity-70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleToggleItem(item.id)}
                              className="mt-0.5 cursor-pointer text-slate-400 hover:text-blue-600 shrink-0"
                            >
                              {item.selected ? (
                                <CheckSquare className="w-4 h-4 text-blue-600" />
                              ) : (
                                <Square className="w-4 h-4" />
                              )}
                            </button>
                            <div className="flex-1 min-w-0 space-y-2.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-xs text-slate-900">
                                  {item.lesson}:
                                </span>
                                <span className="text-xs font-semibold text-slate-800">
                                  {item.knowledgeUnit}
                                </span>
                                <span className="text-[11px] text-slate-500 tabular-nums">
                                  {item.periods ? `· ${item.periods} tiết` : ''}
                                  {item.time ? ` · ${item.time}` : ''}
                                  {item.page ? ` · SGK KNTT Tr.${item.page}` : ''}
                                </span>
                                {item.isCustomEdited && (
                                  <span className="text-[11px] text-purple-700 font-semibold">
                                    · Đã chỉnh sửa
                                  </span>
                                )}
                              </div>

                              {/* Per-lesson Question Allocation Grid */}
                              {item.selected && activeParts.length > 0 && (
                                <div className="rounded-xl bg-slate-50/90 border border-slate-200 p-3 space-y-2">
                                  <div className="flex items-center justify-between flex-wrap gap-2 text-[11px]">
                                    <span className="font-bold text-slate-700 uppercase">
                                      Số câu cần tạo cho bài học này
                                    </span>
                                    <span className="font-bold text-blue-700 tabular-nums">
                                      Tổng bài: {itemTotals.total} câu (~{formatScoreComma(itemScore)}đ)
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                    {activeParts.map((part) => (
                                      <div
                                        key={part.key}
                                        className="bg-white rounded-lg border border-slate-200 p-2 text-[11px] space-y-1"
                                      >
                                        <div className="flex items-center justify-between">
                                          <span className="font-bold text-slate-700">
                                            {part.shortLabel}
                                          </span>
                                          <span className="text-[10px] text-slate-500 tabular-nums">
                                            {itemTotals.byPart[part.key]} câu
                                          </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-1 tabular-nums">
                                          {COGNITIVE_LEVELS.map((lvl) => (
                                            <label key={lvl.key} className="block">
                                              <span className="block text-[10px] text-slate-500 text-center">
                                                {lvl.shortLabel}
                                              </span>
                                              <input
                                                type="number"
                                                min={0}
                                                value={itemAlloc[part.key][lvl.key]}
                                                onChange={(e) =>
                                                  handleItemAllocationChange(
                                                    item.id,
                                                    part.key,
                                                    lvl.key,
                                                    Number(e.target.value)
                                                  )
                                                }
                                                className={`w-full px-1 py-0.5 border rounded text-center font-bold ${
                                                  itemAlloc[part.key][lvl.key] > 0
                                                    ? 'border-blue-300 bg-blue-50/40 text-blue-800'
                                                    : 'border-slate-200 text-slate-500'
                                                }`}
                                              />
                                            </label>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Learning Outcomes Checklist */}
                              <div className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-500 uppercase block">
                                  Yêu cầu cần đạt (YCCĐ):
                                </span>
                                {item.learningOutcomes?.map((lo) => {
                                  const isLoSelected = lo.selected !== false;
                                  return (
                                    <div
                                      key={lo.id}
                                      className="flex items-start gap-2 pl-2 text-xs py-1 rounded hover:bg-slate-50"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleToggleOutcome(item.id, lo.id)}
                                        className="mt-0.5 text-slate-400 hover:text-blue-600 cursor-pointer"
                                      >
                                        {isLoSelected ? (
                                          <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                                        ) : (
                                          <Square className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                      <span
                                        className={`flex-1 leading-relaxed ${
                                          isLoSelected ? 'text-slate-800' : 'text-slate-400 line-through'
                                        }`}
                                      >
                                        {lo.text}
                                      </span>
                                      <span className="text-[10px] text-slate-500 font-medium shrink-0">
                                        {lo.level}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Evidence snippet */}
                              {item.evidence && (
                                <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded border border-slate-100">
                                  <strong>Căn cứ SGK:</strong> &ldquo;{item.evidence}&rdquo;
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingItem(item)}
                              className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-blue-600 rounded-lg transition-colors cursor-pointer"
                              title="Chỉnh sửa nội dung"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item.id)}
                              className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                              title="Xóa nội dung này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">
              CHỈNH SỬA ĐƠN VỊ KIẾN THỨC
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tên chủ đề
              </label>
              <input
                type="text"
                value={editingItem.topic}
                onChange={(e) => setEditingItem({ ...editingItem, topic: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Bài học
                </label>
                <input
                  type="text"
                  value={editingItem.lesson}
                  onChange={(e) => setEditingItem({ ...editingItem, lesson: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Số tiết
                </label>
                <input
                  type="number"
                  min={1}
                  value={editingItem.periods || 2}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, periods: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-full px-3 py-2 border rounded-lg text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nội dung / Đơn vị kiến thức
              </label>
              <input
                type="text"
                value={editingItem.knowledgeUnit}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, knowledgeUnit: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Yêu cầu cần đạt chính
              </label>
              <textarea
                rows={3}
                value={editingItem.learningOutcomes?.[0]?.text || ''}
                onChange={(e) => {
                  const outcomes = [...(editingItem.learningOutcomes || [])];
                  if (outcomes.length > 0) {
                    outcomes[0] = { ...outcomes[0], text: e.target.value };
                  } else {
                    outcomes.push({
                      id: 'LO-' + Date.now(),
                      text: e.target.value,
                      level: 'THONG_HIEU',
                    });
                  }
                  setEditingItem({ ...editingItem, learningOutcomes: outcomes });
                }}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Căn cứ trích dẫn SGK
              </label>
              <textarea
                rows={2}
                value={editingItem.evidence || ''}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, evidence: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 border rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Manual Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              THÊM NỘI DUNG KIẾN THỨC MỚI
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tên chủ đề <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="VD: Chất và sự biến đổi của chất"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Bài học
              </label>
              <input
                type="text"
                placeholder="VD: Bài 4: Phân tử - Đơn chất - Hợp chất"
                value={newLesson}
                onChange={(e) => setNewLesson(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nội dung / Đơn vị kiến thức <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="VD: Khái niệm phân tử và tính khối lượng phân tử"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Yêu cầu cần đạt
              </label>
              <textarea
                rows={2}
                placeholder="VD: Nêu được khái niệm phân tử; tính được khối lượng phân tử theo đơn vị amu."
                value={newOutcome}
                onChange={(e) => setNewOutcome(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Căn cứ trích dẫn SGK
              </label>
              <input
                type="text"
                placeholder="VD: SGK KHTN 7 trang 24-26"
                value={newEvidence}
                onChange={(e) => setNewEvidence(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 border rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleAddManual}
                disabled={!newTopic.trim() || !newUnit.trim()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:bg-slate-300"
              >
                Thêm vào phạm vi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium rounded-xl transition-all cursor-pointer text-sm self-start sm:self-auto"
        >
          <ArrowLeft className="w-4 h-4" />
          QUAY LẠI BƯỚC 2
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {selectedCount > 0 && !comparison.matches && (
            <button
              type="button"
              onClick={() => handleAutoDistribute('byPeriods')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold rounded-xl text-xs cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Tự động khớp Ma trận ngay
            </button>
          )}

          <button
            type="button"
            onClick={onNext}
            disabled={!canProceed}
            className={`inline-flex items-center gap-2 px-6 py-2.5 font-medium rounded-xl shadow-md transition-all text-sm ${
              canProceed
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 cursor-pointer'
                : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
            }`}
            title={
              selectedCount === 0
                ? 'Cần chọn ít nhất 1 bài học'
                : !comparison.matches
                ? 'Số câu hỏi phân bổ ở các bài/chủ đề cần khớp với cấu trúc ma trận Bước 2'
                : ''
            }
          >
            TIẾP TỤC BƯỚC 4: TẠO ĐỀ &amp; XUẤT WORD ({selectedCount} ĐƠN VỊ · {comparison.allocatedTotal} CÂU)
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
