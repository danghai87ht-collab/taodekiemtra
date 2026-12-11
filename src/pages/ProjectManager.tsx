import React, { useState, useRef } from 'react';
import { ProjectState } from '../types/exam';
import {
  formatVNDate,
  exportProjectToJson,
  validateAndParseProjectBackup,
} from '../utils/storage';
import {
  FolderKanban,
  PlusCircle,
  FileDown,
  Upload,
  MoreVertical,
  Edit2,
  Copy,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Download,
  School,
  Clock,
  Calendar,
  Layers,
} from 'lucide-react';
import {
  exportFullDossierToWord,
  triggerBlobDownload,
  getOfficialExamSubjectName,
} from '../services/wordExportService';

interface ProjectManagerProps {
  projects: ProjectState[];
  currentProjectId: string;
  onOpenProject: (id: string) => void;
  onCreateNewProject: () => void;
  onDuplicateProject: (id: string) => void;
  onRenameProject: (id: string, newTitle: string) => void;
  onDeleteProject: (id: string) => void;
  onImportProject: (importedProject: ProjectState) => void;
}

export const ProjectManager: React.FC<ProjectManagerProps> = ({
  projects,
  currentProjectId,
  onOpenProject,
  onCreateNewProject,
  onDuplicateProject,
  onRenameProject,
  onDeleteProject,
  onImportProject,
}) => {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleStartRename = (proj: ProjectState) => {
    setRenamingId(proj.id);
    setRenameInput(proj.title || '');
    setActiveMenuId(null);
  };

  const handleSaveRename = (id: string) => {
    if (renameInput.trim()) {
      onRenameProject(id, renameInput.trim());
      showNotification('success', 'Đã đổi tên dự án thành công.');
    }
    setRenamingId(null);
  };

  const handleExportJson = (proj: ProjectState) => {
    const jsonStr = exportProjectToJson(proj);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const dateStr = new Date().toISOString().slice(0, 10);
    const mon = proj.examConfig.subject.replace(/\s+/g, '_');
    const lop = proj.examConfig.grade.replace(/\s+/g, '_');
    const fileName = `DuAnDeKiemTra_${mon}_${lop}_${dateStr}.json`;
    triggerBlobDownload(blob, fileName);
    showNotification('success', `Đã xuất dự án "${proj.title}" dạng JSON.`);
    setActiveMenuId(null);
  };

  const handleExportWord = async (proj: ProjectState) => {
    try {
      const blob = await exportFullDossierToWord(proj);
      const officialSubject = getOfficialExamSubjectName(proj.examConfig.subject);
      const fileName = `HoSoDeKiemTra_${officialSubject.replace(/\s+/g, '_')}_${proj.examConfig.grade}.docx`;
      triggerBlobDownload(blob, fileName);
      showNotification('success', 'Đã tạo file Word thành công.');
    } catch (err: any) {
      showNotification('error', 'Lỗi xuất file Word: ' + err.message);
    }
    setActiveMenuId(null);
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = validateAndParseProjectBackup(content);
      if (res.valid && res.project) {
        onImportProject(res.project);
        showNotification('success', `Đã khôi phục thành công dự án "${res.project.title}".`);
      } else {
        showNotification('error', res.error || 'Dữ liệu file JSON không đúng cấu trúc quy chuẩn.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'VALID':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> Hợp lệ
          </span>
        );
      case 'EXPORTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
            Đã xuất Word
          </span>
        );
      case 'NEEDS_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
            Cần kiểm tra
          </span>
        );
      case 'GENERATING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 animate-pulse">
            Đang tạo
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            Bản nháp
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-blue-600" />
            QUẢN LÝ DỰ ÁN ĐỀ KIỂM TRA
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Lưu trữ, sao chép, đổi tên và sao lưu/khôi phục toàn bộ hồ sơ đề thi của bạn. Mọi thay đổi quan trọng đều được tự động lưu.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportJsonFile}
            accept=".json"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-slate-200"
          >
            <Upload className="w-4 h-4" />
            Khôi phục (JSON)
          </button>

          <button
            onClick={onCreateNewProject}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Tạo đề mới
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
              : 'bg-rose-50 text-rose-800 border border-rose-300'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          {notification.message}
        </div>
      )}

      {/* Projects Grid / List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map((proj) => {
          const isActive = proj.id === currentProjectId;
          const isRenaming = renamingId === proj.id;
          const isDeleting = deleteConfirmId === proj.id;

          return (
            <div
              key={proj.id}
              className={`bg-white rounded-2xl border transition-all flex flex-col justify-between p-5 relative shadow-xs ${
                isActive
                  ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-md'
                  : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              {/* Card Header */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100">
                    {getOfficialExamSubjectName(proj.examConfig.subject)} – {proj.examConfig.grade}
                  </span>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(proj.status)}

                    {/* Action Menu */}
                    <div className="relative">
                      <button
                        onClick={() =>
                          setActiveMenuId(activeMenuId === proj.id ? null : proj.id)
                        }
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                        title="Tùy chọn"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {activeMenuId === proj.id && (
                        <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-30 animate-in fade-in">
                          <button
                            onClick={() => {
                              onOpenProject(proj.id);
                              setActiveMenuId(null);
                            }}
                            className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-2 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                            Mở dự án
                          </button>
                          <button
                            onClick={() => handleStartRename(proj)}
                            className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-2 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-slate-600" />
                            Đổi tên đề
                          </button>
                          <button
                            onClick={() => {
                              onDuplicateProject(proj.id);
                              setActiveMenuId(null);
                              showNotification('success', 'Đã nhân bản dự án thành công.');
                            }}
                            className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-2 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-indigo-600" />
                            Sao chép đề
                          </button>
                          <button
                            onClick={() => handleExportWord(proj)}
                            className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-2 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-600" />
                            Xuất file Word
                          </button>
                          <button
                            onClick={() => handleExportJson(proj)}
                            className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-2 cursor-pointer"
                          >
                            <FileDown className="w-3.5 h-3.5 text-purple-600" />
                            Sao lưu JSON
                          </button>
                          <div className="border-t border-slate-100 my-1" />
                          <button
                            onClick={() => {
                              setDeleteConfirmId(proj.id);
                              setActiveMenuId(null);
                            }}
                            className="w-full text-left px-3.5 py-2 hover:bg-rose-50 text-xs font-medium text-rose-600 flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                            Xóa dự án
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Title or Renaming Input */}
                {isRenaming ? (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={renameInput}
                      onChange={(e) => setRenameInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-bold border border-blue-400 rounded-lg focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleSaveRename(proj.id)}
                      className="px-2.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Lưu
                    </button>
                    <button
                      onClick={() => setRenamingId(null)}
                      className="px-2 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs cursor-pointer shrink-0"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <h3
                    onClick={() => onOpenProject(proj.id)}
                    className="text-sm font-bold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer line-clamp-2"
                  >
                    {proj.title || `Đề kiểm tra ${proj.examConfig.subject}`}
                  </h3>
                )}

                {/* Info Metadata */}
                <div className="space-y-1.5 text-xs text-slate-500 pt-1">
                  <div className="flex items-center gap-1.5">
                    <School className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{proj.examConfig.schoolName}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {proj.examConfig.examType} • {proj.examConfig.schoolYear}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {proj.examConfig.durationMinutes} phút • {proj.questions?.length || 0} câu (
                      {proj.examStructure?.summary?.totalScore || 10}đ)
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <div>Cập nhật: {formatVNDate(proj.updatedAt || proj.lastUpdated)}</div>

                {isActive ? (
                  <span className="font-bold text-blue-600 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                    Đang mở
                  </span>
                ) : (
                  <button
                    onClick={() => onOpenProject(proj.id)}
                    className="font-bold text-slate-700 hover:text-blue-600 cursor-pointer"
                  >
                    Mở đề →
                  </button>
                )}
              </div>

              {/* Delete Confirmation Modal / Banner */}
              {isDeleting && (
                <div className="absolute inset-0 bg-white/95 backdrop-blur-2xs rounded-2xl p-4 flex flex-col justify-center items-center text-center space-y-3 z-40 animate-in fade-in">
                  <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Xác nhận xóa dự án?</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs">
                      Hành động này không thể hoàn tác. Toàn bộ ma trận và câu hỏi của đề này sẽ bị xóa.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setDeleteConfirmId(null)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      onClick={() => {
                        onDeleteProject(proj.id);
                        setDeleteConfirmId(null);
                        showNotification('success', 'Đã xóa dự án.');
                      }}
                      className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg cursor-pointer shadow-xs"
                    >
                      Xác nhận xóa
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
