import React from 'react';
import { Info, Layers, FileText, CheckCircle2 } from 'lucide-react';
import { formatScoreComma } from '../utils/examStructureUtils';

interface StepNavigationProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
  isStep2Valid: boolean;
  isStep3Valid?: boolean;
  maxScore?: number;
}

export const StepNavigation: React.FC<StepNavigationProps> = ({
  currentStep,
  onSelectStep,
  isStep2Valid,
  maxScore = 10,
}) => {
  const steps = [
    { number: 1, label: 'THÔNG TIN ĐỀ', icon: Info, desc: 'Trường, môn, khối lớp' },
    { number: 2, label: 'CẤU TRÚC ĐỀ', icon: Layers, desc: `Thang điểm ${formatScoreComma(maxScore)}` },
    { number: 3, label: 'TÀI LIỆU & PHẠM VI', icon: FileText, desc: 'PL1, PL3 & SGK' },
    { number: 4, label: 'TẠO ĐỀ & XUẤT WORD', icon: CheckCircle2, desc: 'Ma trận, đặc tả, đề & đáp án' },
  ];

  const progressPercent = ((currentStep - 1) / (steps.length - 1)) * 100;

  return (
    <div className="bg-white border-b border-slate-200 py-3 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Progress Bar Line */}
        <div className="relative mb-3">
          <div className="overflow-hidden h-1.5 text-xs flex rounded-full bg-slate-100">
            <div
              style={{ width: `${progressPercent}%` }}
              className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-blue-600 transition-all duration-300"
            />
          </div>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
          {steps.map((s) => {
            const Icon = s.icon;
            const isActive = currentStep === s.number;
            const isCompleted = currentStep > s.number;

            return (
              <button
                key={s.number}
                onClick={() => onSelectStep(s.number)}
                className={`flex items-center gap-3 p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-blue-50/80 border-blue-300 ring-2 ring-blue-500/20 shadow-xs'
                    : isCompleted
                    ? 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                    : 'bg-transparent border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Bước {s.number}
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate">{s.label}</div>
                  <div className="text-[11px] text-slate-500 truncate hidden sm:block">{s.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
