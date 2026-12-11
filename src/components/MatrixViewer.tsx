import React from 'react';
import { MatrixItem, ExamStructure } from '../types/exam';
import { getStructureMaxScore } from '../utils/examStructureUtils';

interface MatrixViewerProps {
  matrix: MatrixItem[];
  structure: ExamStructure;
  onChangeMatrix: (updated: MatrixItem[]) => void;
  onRegenerateMatrix: () => void;
  isGenerating: boolean;
}

export const MatrixViewer: React.FC<MatrixViewerProps> = ({
  matrix,
  structure,
  onChangeMatrix,
  onRegenerateMatrix,
  isGenerating,
}) => {
  const maxScore = getStructureMaxScore(structure);

  const handleScoreChange = (index: number, newScore: number) => {
    const updated = [...matrix];
    updated[index].score = newScore;
    updated[index].percentage = maxScore > 0 ? Math.round((newScore / maxScore) * 100) : 0;
    onChangeMatrix(updated);
  };

  const handleCountChange = (
    index: number,
    type: 'multipleChoice' | 'trueFalse' | 'shortAnswer' | 'essay',
    level: 'recognition' | 'comprehension' | 'application',
    val: number
  ) => {
    const updated = [...matrix];
    updated[index][type][level] = val;
    onChangeMatrix(updated);
  };

  // Group matrix items by topic to handle rowSpan cleanly
  const topicGroups: { topic: string; items: { item: MatrixItem; originalIndex: number }[] }[] = [];
  matrix.forEach((m, idx) => {
    const lastGroup = topicGroups[topicGroups.length - 1];
    if (lastGroup && lastGroup.topic === m.topic) {
      lastGroup.items.push({ item: m, originalIndex: idx });
    } else {
      topicGroups.push({ topic: m.topic, items: [{ item: m, originalIndex: idx }] });
    }
  });

  // Totals calculations
  const totals = matrix.reduce(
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
      acc.percent += m.percentage || 0;
      return acc;
    },
    {
      mcRec: 0,
      mcComp: 0,
      mcApp: 0,
      tfRec: 0,
      tfComp: 0,
      tfApp: 0,
      saRec: 0,
      saComp: 0,
      saApp: 0,
      esRec: 0,
      esComp: 0,
      esApp: 0,
      score: 0,
      percent: 0,
    }
  );

  const totalBiet = totals.mcRec + totals.tfRec + totals.saRec + totals.esRec;
  const totalHieu = totals.mcComp + totals.tfComp + totals.saComp + totals.esComp;
  const totalVD = totals.mcApp + totals.tfApp + totals.saApp + totals.esApp;

  // Scores from structure or dynamic fallback
  const mcScore = structure?.multipleChoice?.score ?? 3.0;
  const tfScore = structure?.trueFalse?.score ?? 2.0;
  const saScore = structure?.shortAnswer?.score ?? 2.0;
  const esScore = structure?.essay?.score ?? 3.0;

  const bietScore = structure?.summary?.recognitionScore ?? 4.0;
  const hieuScore = structure?.summary?.comprehensionScore ?? 3.0;
  const vdScore = structure?.summary?.applicationScore ?? 3.0;

  const mcPct = maxScore > 0 ? Math.round((mcScore / maxScore) * 100) : 0;
  const tfPct = maxScore > 0 ? Math.round((tfScore / maxScore) * 100) : 0;
  const saPct = maxScore > 0 ? Math.round((saScore / maxScore) * 100) : 0;
  const esPct = maxScore > 0 ? Math.round((esScore / maxScore) * 100) : 0;

  const bietPct = structure?.summary?.recognitionPercent ?? 40;
  const hieuPct = structure?.summary?.comprehensionPercent ?? 30;
  const ydPct = structure?.summary?.applicationPercent ?? 30;

  return (
    <div className="space-y-4">
      {/* Top Banner & Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase">
            1. MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ
          </h3>
          <p className="text-xs text-slate-500">
            Khung ma trận 19 cột chuẩn mẫu Công văn 7991/BGDĐT (TNKQ Nhiều lựa chọn, Đúng – Sai, Trả lời ngắn, Tự luận và cột Tổng).
          </p>
        </div>
        <button
          onClick={onRegenerateMatrix}
          disabled={isGenerating}
          className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg text-xs cursor-pointer border border-blue-200 shrink-0"
        >
          {isGenerating ? 'ĐANG TẠO LẠI...' : 'SINH LẠI MA TRẬN'}
        </button>
      </div>

      {/* Main Table Matching MT_a7f1f0e8.png */}
      <div className="overflow-x-auto bg-white rounded-xl border border-slate-300 shadow-2xs">
        <table className="w-full text-center border-collapse text-xs border border-slate-400">
          <thead>
            {/* Header Row 1 */}
            <tr className="bg-slate-50 text-slate-800 font-bold border-b border-slate-400">
              <th rowSpan={4} className="border border-slate-400 p-2 w-9">TT</th>
              <th rowSpan={4} className="border border-slate-400 p-2 min-w-32 text-center">
                Chủ đề/Chương
              </th>
              <th rowSpan={4} className="border border-slate-400 p-2 min-w-44 text-center">
                Nội dung/đơn vị kiến thức
              </th>
              <th colSpan={12} className="border border-slate-400 p-2 text-center">
                Mức độ đánh giá
              </th>
              <th colSpan={3} rowSpan={3} className="border border-slate-400 p-2 text-center bg-slate-100/70">
                Tổng
              </th>
              <th rowSpan={4} className="border border-slate-400 p-2 w-16 text-center">
                Tỉ lệ % điểm
              </th>
            </tr>

            {/* Header Row 2 */}
            <tr className="bg-slate-50 text-slate-800 font-bold border-b border-slate-400">
              <th colSpan={9} className="border border-slate-400 p-1.5 text-center">
                TNKQ
              </th>
              <th colSpan={3} rowSpan={2} className="border border-slate-400 p-1.5 text-center">
                Tự luận
              </th>
            </tr>

            {/* Header Row 3 */}
            <tr className="bg-slate-50 text-slate-800 font-medium italic border-b border-slate-400 text-[11px]">
              <th colSpan={3} className="border border-slate-400 p-1 text-center">
                Nhiều lựa chọn
              </th>
              <th colSpan={3} className="border border-slate-400 p-1 text-center">
                “Đúng – Sai”
              </th>
              <th colSpan={3} className="border border-slate-400 p-1 text-center">
                Trả lời ngắn
              </th>
            </tr>

            {/* Header Row 4: Levels */}
            <tr className="bg-slate-100/60 text-slate-800 font-bold border-b-2 border-slate-400 text-[11px]">
              {/* Nhiều lựa chọn */}
              <th className="border border-slate-400 p-1 w-9 text-slate-900">Biết</th>
              <th className="border border-slate-400 p-1 w-9 text-slate-900">Hiểu</th>
              <th className="border border-slate-400 p-1 w-11 text-slate-900 leading-tight">Vận dụng</th>

              {/* Đúng - Sai */}
              <th className="border border-slate-400 p-1 w-9 text-slate-900">Biết</th>
              <th className="border border-slate-400 p-1 w-9 text-slate-900">Hiểu</th>
              <th className="border border-slate-400 p-1 w-11 text-slate-900 leading-tight">Vận dụng</th>

              {/* Trả lời ngắn */}
              <th className="border border-slate-400 p-1 w-9 text-slate-900">Biết</th>
              <th className="border border-slate-400 p-1 w-9 text-slate-900">Hiểu</th>
              <th className="border border-slate-400 p-1 w-11 text-slate-900 leading-tight">Vận dụng</th>

              {/* Tự luận */}
              <th className="border border-slate-400 p-1 w-9 text-slate-900">Biết</th>
              <th className="border border-slate-400 p-1 w-9 text-slate-900">Hiểu</th>
              <th className="border border-slate-400 p-1 w-11 text-slate-900 leading-tight">Vận dụng</th>

              {/* Tổng */}
              <th className="border border-slate-400 p-1 w-9 bg-slate-100 text-slate-900 font-black">Biết</th>
              <th className="border border-slate-400 p-1 w-9 bg-slate-100 text-slate-900 font-black">Hiểu</th>
              <th className="border border-slate-400 p-1 w-11 bg-slate-100 text-slate-900 font-black leading-tight">Vận dụng</th>
            </tr>
          </thead>

          <tbody className="text-slate-800">
            {topicGroups.map((group, gIdx) => {
              return group.items.map((entry, itemIdx) => {
                const row = entry.item;
                const idx = entry.originalIndex;
                const isFirstInTopic = itemIdx === 0;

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
                  <tr key={row.id || idx} className="hover:bg-blue-50/30">
                    {/* TT (rowspan per topic if grouped) */}
                    {isFirstInTopic && (
                      <td
                        rowSpan={group.items.length}
                        className="border border-slate-400 p-2 font-bold text-center align-middle"
                      >
                        {gIdx + 1}
                      </td>
                    )}

                    {/* Chủ đề/Chương (rowspan per topic) */}
                    {isFirstInTopic && (
                      <td
                        rowSpan={group.items.length}
                        className="border border-slate-400 p-2 text-left font-bold text-slate-900 align-middle"
                      >
                        {group.topic}
                      </td>
                    )}

                    {/* Nội dung/đơn vị kiến thức */}
                    <td className="border border-slate-400 p-2 text-left text-slate-800">
                      {row.knowledgeUnit}
                    </td>

                    {/* Nhiều lựa chọn: Biết, Hiểu, Vận dụng */}
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.multipleChoice.recognition || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'multipleChoice', 'recognition', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.multipleChoice.comprehension || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'multipleChoice', 'comprehension', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.multipleChoice.application || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'multipleChoice', 'application', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>

                    {/* Đúng - Sai: Biết, Hiểu, Vận dụng */}
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.trueFalse.recognition || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'trueFalse', 'recognition', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>
                    <td className="border border-slate-400 p-1 relative">
                      <input
                        type="number"
                        min={0}
                        value={row.trueFalse.comprehension || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'trueFalse', 'comprehension', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                      {row.trueFalse.comprehension > 0 && (
                        <div className="text-[10px] text-slate-500 font-semibold pointer-events-none">
                          ({row.trueFalse.comprehension * 4})
                        </div>
                      )}
                    </td>
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.trueFalse.application || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'trueFalse', 'application', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>

                    {/* Trả lời ngắn: Biết, Hiểu, Vận dụng */}
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.shortAnswer.recognition || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'shortAnswer', 'recognition', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.shortAnswer.comprehension || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'shortAnswer', 'comprehension', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.shortAnswer.application || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'shortAnswer', 'application', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>

                    {/* Tự luận: Biết, Hiểu, Vận dụng */}
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.essay.recognition || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'essay', 'recognition', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.essay.comprehension || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'essay', 'comprehension', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>
                    <td className="border border-slate-400 p-1">
                      <input
                        type="number"
                        min={0}
                        value={row.essay.application || ''}
                        placeholder=""
                        onChange={(e) =>
                          handleCountChange(idx, 'essay', 'application', Number(e.target.value) || 0)
                        }
                        className="w-full text-center bg-transparent border-0 font-medium"
                      />
                    </td>

                    {/* Tổng: Biết, Hiểu, Vận dụng */}
                    <td className="border border-slate-400 p-1 bg-slate-50 font-bold text-slate-900">
                      {rowBiet || ''}
                    </td>
                    <td className="border border-slate-400 p-1 bg-slate-50 font-bold text-slate-900">
                      {rowHieu || ''}
                    </td>
                    <td className="border border-slate-400 p-1 bg-slate-50 font-bold text-slate-900">
                      {rowVD || ''}
                    </td>

                    {/* Tỉ lệ % điểm */}
                    <td className="border border-slate-400 p-1 font-semibold text-slate-800">
                      <input
                        type="number"
                        min={0}
                        value={row.percentage}
                        onChange={(e) => handleScoreChange(idx, (Number(e.target.value) / 100) * maxScore)}
                        className="w-full text-center bg-transparent border-0 font-bold text-blue-700"
                      />
                    </td>
                  </tr>
                );
              });
            })}

            {/* FOOTER ROW 1: Tổng số câu */}
            <tr className="bg-white font-bold text-slate-900 border-t-2 border-slate-400">
              <td colSpan={2} className="border border-slate-400 p-1 bg-slate-50" />
              <td className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                Tổng số câu
              </td>
              {/* MC */}
              <td className="border border-slate-400 p-1.5">{totals.mcRec || ''}</td>
              <td className="border border-slate-400 p-1.5">{totals.mcComp || ''}</td>
              <td className="border border-slate-400 p-1.5">{totals.mcApp || ''}</td>
              {/* TF */}
              <td className="border border-slate-400 p-1.5">{totals.tfRec || ''}</td>
              <td className="border border-slate-400 p-1.5">{totals.tfComp || ''}</td>
              <td className="border border-slate-400 p-1.5">{totals.tfApp || ''}</td>
              {/* SA */}
              <td className="border border-slate-400 p-1.5">{totals.saRec || ''}</td>
              <td className="border border-slate-400 p-1.5">{totals.saComp || ''}</td>
              <td className="border border-slate-400 p-1.5">{totals.saApp || ''}</td>
              {/* Essay */}
              <td className="border border-slate-400 p-1.5">{totals.esRec || ''}</td>
              <td className="border border-slate-400 p-1.5">{totals.esComp || ''}</td>
              <td className="border border-slate-400 p-1.5">{totals.esApp || ''}</td>
              {/* Tổng: Biết, Hiểu, Vận dụng */}
              <td className="border border-slate-400 p-1.5 bg-slate-50 font-black">{totalBiet}</td>
              <td className="border border-slate-400 p-1.5 bg-slate-50 font-black">{totalHieu}</td>
              <td className="border border-slate-400 p-1.5 bg-slate-50 font-black">{totalVD}</td>
              {/* Tỉ lệ % điểm */}
              <td className="border border-slate-400 p-1 bg-slate-50" />
            </tr>

            {/* FOOTER ROW 2: Tổng số điểm */}
            <tr className="bg-white font-bold text-slate-900 border-b border-slate-400">
              <td colSpan={2} className="border border-slate-400 p-1 bg-slate-50" />
              <td className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                Tổng số điểm
              </td>
              {/* MC (merged 3 cols) */}
              <td colSpan={3} className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                {mcScore.toFixed(1).replace('.', ',')}
              </td>
              {/* TF (merged 3 cols) */}
              <td colSpan={3} className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                {tfScore.toFixed(1).replace('.', ',')}
              </td>
              {/* SA (merged 3 cols) */}
              <td colSpan={3} className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                {saScore.toFixed(1).replace('.', ',')}
              </td>
              {/* Essay (merged 3 cols) */}
              <td colSpan={3} className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                {esScore.toFixed(1).replace('.', ',')}
              </td>
              {/* Tổng: Biết, Hiểu, Vận dụng điểm */}
              <td className="border border-slate-400 p-2 text-center font-black bg-slate-50">
                {bietScore.toFixed(1).replace('.', ',')}
              </td>
              <td className="border border-slate-400 p-2 text-center font-black bg-slate-50">
                {hieuScore.toFixed(1).replace('.', ',')}
              </td>
              <td className="border border-slate-400 p-2 text-center font-black bg-slate-50">
                {vdScore.toFixed(1).replace('.', ',')}
              </td>
              {/* Tỉ lệ % điểm */}
              <td className="border border-slate-400 p-1 bg-slate-50" />
            </tr>

            {/* FOOTER ROW 3: Tỉ lệ % */}
            <tr className="bg-white font-bold text-slate-900 border-b border-slate-400">
              <td colSpan={2} className="border border-slate-400 p-1 bg-slate-50" />
              <td className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                Tỉ lệ %
              </td>
              {/* MC (merged 3 cols) */}
              <td colSpan={3} className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                {mcPct}
              </td>
              {/* TF (merged 3 cols) */}
              <td colSpan={3} className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                {tfPct}
              </td>
              {/* SA (merged 3 cols) */}
              <td colSpan={3} className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                {saPct}
              </td>
              {/* Essay (merged 3 cols) */}
              <td colSpan={3} className="border border-slate-400 p-2 text-center font-bold text-slate-900">
                {esPct}
              </td>
              {/* Tổng: Biết, Hiểu, Vận dụng % */}
              <td className="border border-slate-400 p-2 text-center font-black bg-slate-50">
                {bietPct}
              </td>
              <td className="border border-slate-400 p-2 text-center font-black bg-slate-50">
                {hieuPct}
              </td>
              <td className="border border-slate-400 p-2 text-center font-black bg-slate-50">
                {ydPct}
              </td>
              {/* Tỉ lệ % điểm */}
              <td className="border border-slate-400 p-1 bg-slate-50" />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
