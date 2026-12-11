import React from 'react';
import { SpecificationItem, ExamStructure } from '../types/exam';
import { getStructureMaxScore } from '../utils/examStructureUtils';

interface SpecificationViewerProps {
  specification: SpecificationItem[];
  structure?: ExamStructure;
  onChangeSpecification: (updated: SpecificationItem[]) => void;
  onRegenerateSpecification: () => void;
  isGenerating: boolean;
}

export const SpecificationViewer: React.FC<SpecificationViewerProps> = ({
  specification,
  structure,
  onChangeSpecification,
  onRegenerateSpecification,
  isGenerating,
}) => {
  // Group specification items by topic to support proper rowSpans
  const topicGroups: { topic: string; items: { item: SpecificationItem; originalIndex: number }[] }[] = [];
  specification.forEach((s, idx) => {
    const lastGroup = topicGroups[topicGroups.length - 1];
    if (lastGroup && lastGroup.topic === s.topic) {
      lastGroup.items.push({ item: s, originalIndex: idx });
    } else {
      topicGroups.push({ topic: s.topic, items: [{ item: s, originalIndex: idx }] });
    }
  });

  // Calculate totals per level for the 12 columns
  const totals = specification.reduce(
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
    }
  );

  // Scores and percentages
  const maxScore = getStructureMaxScore(structure);
  const mcScore = structure?.multipleChoice?.score ?? 3.0;
  const tfScore = structure?.trueFalse?.score ?? 2.0;
  const saScore = structure?.shortAnswer?.score ?? 2.0;
  const esScore = structure?.essay?.score ?? 3.0;

  const mcPct = maxScore > 0 ? Math.round((mcScore / maxScore) * 100) : 0;
  const tfPct = maxScore > 0 ? Math.round((tfScore / maxScore) * 100) : 0;
  const saPct = maxScore > 0 ? Math.round((saScore / maxScore) * 100) : 0;
  const esPct = maxScore > 0 ? Math.round((esScore / maxScore) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase">
            2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA ĐỊNH KÌ
          </h3>
          <p className="text-xs text-slate-500">
            Khung bản đặc tả 16 cột chuẩn mẫu Công văn 7991/BGDĐT, phân tách chi tiết theo 3 mức độ Biết – Hiểu – Vận dụng.
          </p>
        </div>
        <button
          onClick={onRegenerateSpecification}
          disabled={isGenerating}
          className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg text-xs cursor-pointer border border-blue-200 shrink-0"
        >
          {isGenerating ? 'ĐANG TẠO LẠI...' : 'SINH LẠI BẢN ĐẶC TẢ'}
        </button>
      </div>

      {/* Main Table Matching BDT_0e9b4f75.png */}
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
              <th rowSpan={4} className="border border-slate-400 p-2 min-w-64 text-center">
                Yêu cầu cần đạt
              </th>
              <th colSpan={12} className="border border-slate-400 p-2 text-center">
                Số câu hỏi ở các mức độ đánh giá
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
            </tr>
          </thead>

          <tbody className="text-slate-800">
            {topicGroups.map((group, gIdx) => {
              return group.items.map((entry, itemIdx) => {
                const s = entry.item;
                const idx = entry.originalIndex;
                const qd = s.questionDistribution || {
                  multipleChoice: { recognition: 0, comprehension: 0, application: 0 },
                  trueFalse: { recognition: 0, comprehension: 0, application: 0 },
                  shortAnswer: { recognition: 0, comprehension: 0, application: 0 },
                  essay: { recognition: 0, comprehension: 0, application: 0 },
                };

                const bietText =
                  s.recognitionDescription && s.recognitionDescription.length > 0
                    ? s.recognitionDescription.join('; ')
                    : s.learningOutcomes?.[0] || 'Nhận biết các kiến thức, khái niệm trọng tâm';

                const hieuText =
                  s.comprehensionDescription && s.comprehensionDescription.length > 0
                    ? s.comprehensionDescription.join('; ')
                    : s.learningOutcomes?.[1] || 'Hiểu và giải thích các nội dung, hiện tượng';

                const vdText =
                  s.applicationDescription && s.applicationDescription.length > 0
                    ? s.applicationDescription.join('; ')
                    : s.learningOutcomes?.[2] || 'Vận dụng kiến thức vào thực tiễn';

                return (
                  <React.Fragment key={s.id || idx}>
                    {/* Sub-row 1: Biết */}
                    <tr className="hover:bg-blue-50/20">
                      {itemIdx === 0 && (
                        <>
                          <td
                            rowSpan={group.items.length * 3}
                            className="border border-slate-400 p-2 font-bold text-center align-middle"
                          >
                            {gIdx + 1}
                          </td>
                          <td
                            rowSpan={group.items.length * 3}
                            className="border border-slate-400 p-2 text-left font-bold text-slate-900 align-middle"
                          >
                            {group.topic}
                          </td>
                        </>
                      )}

                      {/* Nội dung/đơn vị kiến thức (rowSpan 3) */}
                      <td rowSpan={3} className="border border-slate-400 p-2 text-left text-slate-800 align-middle">
                        {s.knowledgeUnit}
                      </td>

                      {/* Yêu cầu cần đạt: Biết */}
                      <td className="border border-slate-400 p-2 text-left">
                        <div className="font-bold text-slate-900 mb-0.5">- Biết...</div>
                        <div className="text-slate-700 leading-relaxed pl-2">{bietText}</div>
                      </td>

                      {/* Biết question counts */}
                      <td className="border border-slate-400 p-1.5 font-medium">{qd.multipleChoice?.recognition || ''}</td>
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />

                      <td className="border border-slate-400 p-1.5 font-medium">{qd.trueFalse?.recognition || ''}</td>
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />

                      <td className="border border-slate-400 p-1.5 font-medium">{qd.shortAnswer?.recognition || ''}</td>
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />

                      <td className="border border-slate-400 p-1.5 font-medium">{qd.essay?.recognition || ''}</td>
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                    </tr>

                    {/* Sub-row 2: Hiểu */}
                    <tr className="hover:bg-blue-50/20">
                      {/* Yêu cầu cần đạt: Hiểu */}
                      <td className="border border-slate-400 p-2 text-left">
                        <div className="font-bold text-slate-900 mb-0.5">- Hiểu...</div>
                        <div className="text-slate-700 leading-relaxed pl-2">{hieuText}</div>
                      </td>

                      {/* Hiểu question counts */}
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 font-medium">{qd.multipleChoice?.comprehension || ''}</td>
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />

                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 font-medium">
                        {qd.trueFalse?.comprehension ? qd.trueFalse.comprehension * 4 : ''}
                      </td>
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />

                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 font-medium">{qd.shortAnswer?.comprehension || ''}</td>
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />

                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 font-medium">{qd.essay?.comprehension || ''}</td>
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                    </tr>

                    {/* Sub-row 3: Vận dụng */}
                    <tr className="hover:bg-blue-50/20 border-b border-slate-400">
                      {/* Yêu cầu cần đạt: Vận dụng */}
                      <td className="border border-slate-400 p-2 text-left">
                        <div className="font-bold text-slate-900 mb-0.5">- VD...</div>
                        <div className="text-slate-700 leading-relaxed pl-2">{vdText}</div>
                      </td>

                      {/* Vận dụng question counts */}
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 font-medium">{qd.multipleChoice?.application || ''}</td>

                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 font-medium">{qd.trueFalse?.application || ''}</td>

                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 font-medium">{qd.shortAnswer?.application || ''}</td>

                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 bg-slate-50/50" />
                      <td className="border border-slate-400 p-1.5 font-medium">{qd.essay?.application || ''}</td>
                    </tr>
                  </React.Fragment>
                );
              });
            })}

            {/* FOOTER ROW 1: Tổng số câu */}
            <tr className="bg-white font-bold text-slate-900 border-t-2 border-slate-400">
              <td colSpan={3} className="border border-slate-400 p-1 bg-slate-50" />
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
            </tr>

            {/* FOOTER ROW 2: Tổng số điểm */}
            <tr className="bg-white font-bold text-slate-900 border-b border-slate-400">
              <td colSpan={3} className="border border-slate-400 p-1 bg-slate-50" />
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
            </tr>

            {/* FOOTER ROW 3: Tỉ lệ % */}
            <tr className="bg-white font-bold text-slate-900 border-b border-slate-400">
              <td colSpan={3} className="border border-slate-400 p-1 bg-slate-50" />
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
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
