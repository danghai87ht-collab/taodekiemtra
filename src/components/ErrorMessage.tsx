import React from 'react';
import { AlertCircle, X } from 'lucide-react';

interface ErrorMessageProps {
  message: string | null;
  onClear: () => void;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ message, onClear }) => {
  if (!message) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-md bg-rose-50 border border-rose-200 text-rose-900 p-4 rounded-2xl shadow-xl flex items-start gap-3 animate-in slide-in-from-bottom-4">
      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
      <div className="text-xs flex-1">
        <span className="font-bold block mb-0.5">THÔNG BÁO TỪ HỆ THỐNG:</span>
        <p className="leading-relaxed text-slate-700">{message}</p>
      </div>
      <button
        onClick={onClear}
        className="text-rose-400 hover:text-rose-700 p-1 rounded-lg cursor-pointer transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
