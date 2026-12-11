import React from 'react';
import {
  BookOpen,
  Sparkles,
  LayoutDashboard,
  FileSpreadsheet,
  Database,
  FolderKanban,
  HelpCircle,
  CheckCircle2,
  Clock,
  RotateCcw,
  Save,
} from 'lucide-react';

export type MainNavTab = 'dashboard' | 'builder' | 'bankExam' | 'bank' | 'projects' | 'guide';

interface HeaderProps {
  currentTab: MainNavTab;
  onSelectTab: (tab: MainNavTab) => void;
  onResetProject: () => void;
  onSaveProject: () => void;
  isAutoSaving?: boolean;
  lastUpdated?: string;
  projectTitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onResetProject,
  onSaveProject,
  isAutoSaving = false,
  lastUpdated,
  projectTitle,
}) => {
  const navItems: { id: MainNavTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'TRANG CHỦ', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'bankExam', label: 'TẠO ĐỀ TỪ NGÂN HÀNG', icon: <Sparkles className="w-4 h-4 text-amber-500" />, badge: 'MỚI' },
    { id: 'builder', label: 'TẠO ĐỀ (CV 7991)', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'bank', label: 'NGÂN HÀNG CÂU HỎI', icon: <Database className="w-4 h-4" /> },
    { id: 'projects', label: 'DỰ ÁN', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'guide', label: 'HƯỚNG DẪN', icon: <HelpCircle className="w-4 h-4" /> },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      {/* Top Banner Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div
              onClick={() => onSelectTab('dashboard')}
              className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 via-indigo-700 to-blue-800 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0 cursor-pointer hover:scale-105 transition-transform"
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-blue-600" /> Chuẩn CV 7991/BGDĐT
                </span>
                <span className="text-[11px] font-semibold text-slate-500">Chương trình GDPT 2018</span>
              </div>
              <h1
                onClick={() => onSelectTab('dashboard')}
                className="text-base sm:text-lg font-black text-slate-900 leading-tight cursor-pointer hover:text-blue-700 transition-colors"
              >
                HỆ THỐNG AI HỖ TRỢ GIÁO VIÊN XÂY DỰNG ĐỀ KIỂM TRA
              </h1>
            </div>
          </div>

          {/* Right Status & Controls */}
          <div className="flex items-center gap-2.5 self-end md:self-auto">
            {/* Auto-Save Indicator */}
            <div className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border">
              {isAutoSaving ? (
                <span className="text-amber-700 font-semibold flex items-center gap-1.5 animate-pulse">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  Đang lưu...
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Đã lưu
                </span>
              )}
            </div>

            <button
              onClick={onSaveProject}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              title="Lưu thủ công vào bộ nhớ trình duyệt"
            >
              <Save className="w-3.5 h-3.5" />
              Lưu
            </button>

            <button
              onClick={onResetProject}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors cursor-pointer"
              title="Tạo đề kiểm tra mới"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Đề mới
            </button>
          </div>
        </div>
      </div>

      {/* Main Top Navigation Tabs */}
      <div className="bg-slate-50/80 border-t border-slate-200/80 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-1 overflow-x-auto py-1">
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                    isActive ? 'bg-amber-400 text-slate-950' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
