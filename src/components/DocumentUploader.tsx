import React, { useRef } from 'react';
import { UploadedDocument, DocumentType } from '../types/exam';
import {
  Upload,
  FileText,
  Trash2,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BookOpenCheck,
  FileSpreadsheet,
  Check,
  ShieldCheck,
} from 'lucide-react';

interface DocumentUploaderProps {
  documents: UploadedDocument[];
  onUploadFile: (file: File, type: DocumentType) => Promise<void>;
  onDeleteDocument: (id: string) => void;
  onAnalyzeDocuments: () => void;
  isAnalyzing: boolean;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({
  documents,
  onUploadFile,
  onDeleteDocument,
  onAnalyzeDocuments,
  isAnalyzing,
}) => {
  const pl3InputRef = useRef<HTMLInputElement>(null);
  const pl1InputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: DocumentType
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    for (let i = 0; i < files.length; i++) {
      await onUploadFile(files[i], type);
    }
    // reset input
    e.target.value = '';
  };

  const getStatusBadge = (status: UploadedDocument['status']) => {
    switch (status) {
      case 'PROCESSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Đã phân tích
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-blue-600" /> Đang phân tích...
          </span>
        );
      case 'ERROR':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> Lỗi
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            Chưa phân tích
          </span>
        );
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const getDocumentTypeName = (type: DocumentType) => {
    switch (type) {
      case 'PL3':
        return 'Phụ lục 3 (KHBD)';
      case 'PL1':
        return 'Phụ lục 1 (KHDH)';
      case 'SGK':
        return 'Sách giáo khoa (Tự động)';
      default:
        return type;
    }
  };

  const hasAppendix3 = documents.some((d) => d.type === 'PL3');

  return (
    <div className="space-y-6">
      {/* 3 Information & Upload Zones */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* ZONE A: PHỤ LỤC 3 (TRỌNG TÂM CHÍNH) */}
        <div className="bg-gradient-to-b from-amber-50/50 to-white rounded-2xl border-2 border-dashed border-amber-300 p-5 hover:border-amber-500 transition-all flex flex-col justify-between shadow-2xs relative overflow-hidden group">
          <div className="absolute top-2 right-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white uppercase tracking-wider shadow-xs">
              Trọng tâm
            </span>
          </div>

          <div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 uppercase">
              A. TẢI PHỤ LỤC 3 – KẾ HOẠCH BÀI DẠY
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              AI phân tích văn bản Phụ lục 3, tự động nhận dạng các bài học đã dạy, số tiết và Yêu cầu cần đạt để xác nhận phạm vi kiểm tra.
            </p>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
              <span className="px-1.5 py-0.5 bg-white border border-amber-200 rounded font-medium">DOCX</span>
              <span className="px-1.5 py-0.5 bg-white border border-amber-200 rounded font-medium">PDF</span>
              <span className="px-1.5 py-0.5 bg-white border border-amber-200 rounded font-medium">DOC</span>
            </div>
          </div>

          <div className="mt-5">
            <input
              type="file"
              ref={pl3InputRef}
              onChange={(e) => handleFileChange(e, 'PL3')}
              accept=".pdf,.doc,.docx"
              className="hidden"
            />
            <button
              onClick={() => pl3InputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer shadow-xs shadow-amber-600/20"
            >
              <Upload className="w-4 h-4" />
              Chọn tệp Phụ lục 3 (.docx, .pdf)
            </button>
          </div>
        </div>

        {/* ZONE B: PHỤ LỤC 1 (TÙY CHỌN BỔ TRỢ) */}
        <div className="bg-white rounded-2xl border-2 border-dashed border-blue-200 p-5 hover:border-blue-400 transition-all flex flex-col justify-between shadow-2xs">
          <div>
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 uppercase">
              B. TẢI PHỤ LỤC 1 – KẾ HOẠCH DẠY HỌC
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Phân phối chương trình khung cả năm học (tùy chọn) giúp AI đối chiếu thời lượng và tiến độ học tập môn học.
            </p>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
              <span className="px-1.5 py-0.5 bg-slate-100 rounded">DOCX</span>
              <span className="px-1.5 py-0.5 bg-slate-100 rounded">PDF</span>
              <span className="px-1.5 py-0.5 bg-slate-100 rounded">Tùy chọn</span>
            </div>
          </div>

          <div className="mt-5">
            <input
              type="file"
              ref={pl1InputRef}
              onChange={(e) => handleFileChange(e, 'PL1')}
              accept=".pdf,.doc,.docx"
              className="hidden"
            />
            <button
              onClick={() => pl1InputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium rounded-xl text-xs transition-colors cursor-pointer border border-blue-200"
            >
              <Upload className="w-4 h-4" />
              Chọn tệp Phụ lục 1 (nếu có)
            </button>
          </div>
        </div>

        {/* ZONE C: BỘ SGK DÙNG CHUNG NĂM 2026 (TỰ ĐỘNG TÍCH HỢP) */}
        <div className="bg-gradient-to-br from-emerald-50 via-white to-teal-50/50 rounded-2xl border-2 border-emerald-300 p-5 flex flex-col justify-between shadow-2xs relative">
          <div className="absolute top-2 right-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white uppercase tracking-wider shadow-xs">
              <ShieldCheck className="w-3 h-3" /> Tự động nạp
            </span>
          </div>

          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
              <BookOpenCheck className="w-5 h-5 text-emerald-700" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 uppercase">
              C. SGK KẾT NỐI TRI THỨC VỚI CUỘC SỐNG
            </h3>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-md">
              <Check className="w-3 h-3" /> Bộ SGK dùng chung năm 2026
            </div>
            <p className="text-xs text-slate-600 mt-2">
              <strong>Không cần tải file SGK.</strong> Hệ thống AI tự động tra cứu cơ sở kiến thức chuẩn của bộ SGK Kết nối tri thức 2026 kết hợp với các bài học trong Phụ lục 3 để tạo câu hỏi và đáp án chuẩn xác.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-emerald-100 flex items-center justify-between text-xs text-emerald-800">
            <span className="font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Cơ sở tri thức SGK KNTT sẵn sàng
            </span>
            <span className="text-[11px] text-slate-400 font-mono">100% Tự động</span>
          </div>
        </div>
      </div>

      {/* Uploaded Documents List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              DANH SÁCH TÀI LIỆU NGUỒN ĐÃ TẢI LÊN ({documents.length})
            </h3>
            <p className="text-xs text-slate-500">
              Tải tệp Phụ lục 3 để AI quét và tự động nhận dạng các bài học vào Phạm vi kiến thức kiểm tra.
            </p>
          </div>

          <button
            onClick={onAnalyzeDocuments}
            disabled={isAnalyzing || documents.length === 0}
            className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold shadow-xs transition-all ${
              isAnalyzing || documents.length === 0
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-600 hover:from-blue-700 hover:to-amber-700 text-white cursor-pointer shadow-blue-500/20'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            {isAnalyzing
              ? 'ĐANG PHÂN TÍCH PHỤ LỤC 3 & NHẬN DẠNG BÀI HỌC...'
              : 'PHÂN TÍCH PHỤ LỤC 3 & NHẬN DẠNG BÀI HỌC VỚI AI'}
          </button>
        </div>

        {documents.length === 0 ? (
          <div className="text-center py-10 px-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3 border border-amber-200">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">Chưa có tệp Phụ lục 3 nào được tải lên</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
              Thầy/Cô hãy chọn tải lên tệp <strong>Phụ lục 3 (Kế hoạch bài dạy)</strong> ở khung màu vàng phía trên để AI tự động nhận dạng bài học.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Tên file</th>
                  <th className="py-2.5 px-3">Loại tài liệu</th>
                  <th className="py-2.5 px-3">Dung lượng</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                  <th className="py-2.5 px-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-medium text-slate-900 flex items-center gap-2 max-w-xs truncate">
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate" title={doc.name}>
                        {doc.name}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                          doc.type === 'PL3'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : doc.type === 'PL1'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {getDocumentTypeName(doc.type)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">{formatFileSize(doc.size)}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-col gap-1">
                        {getStatusBadge(doc.status)}
                        {doc.errorMessage && (
                          <span className="text-[10px] text-rose-600 font-medium">
                            {doc.errorMessage}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onDeleteDocument(doc.id)}
                        className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                        title="Xóa tài liệu"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Note about 2026 KNTT Textbook */}
            <div className="mt-4 p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 flex items-center gap-3 text-xs text-emerald-900">
              <BookOpenCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <strong>Cơ sở dữ liệu SGK Kết nối tri thức (Bộ dùng chung 2026):</strong> Tự động kích hoạt song hành cùng tài liệu của Thầy/Cô. AI sẽ tự động trích xuất kiến thức trọng tâm chuẩn SGK tương ứng với các bài học nhận dạng từ Phụ lục 3.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
