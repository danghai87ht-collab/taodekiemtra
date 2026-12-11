import React from 'react';
import { ExamConfig } from '../types/exam';
import { School, User, Calendar, BookOpen, Clock, ArrowRight } from 'lucide-react';

interface ExamInformationProps {
  config: ExamConfig;
  onChange: (updated: Partial<ExamConfig>) => void;
  onNext: () => void;
}

const SUBJECTS = [
  'Khoa học tự nhiên',
  'Toán',
  'Ngữ văn',
  'Lịch sử và Địa lí',
  'Lịch sử (Phân môn)',
  'Địa lí (Phân môn)',
  'Ngoại ngữ 1',
  'Giáo dục công dân',
  'Tin học',
  'Công nghệ',
  'Giáo dục thể chất',
  'Nghệ thuật',
  'Hoạt động trải nghiệm, hướng nghiệp',
  'Nội dung giáo dục địa phương',
];

const EXAM_TYPES = ['Giữa kỳ I', 'Cuối kỳ I', 'Giữa kỳ II', 'Cuối kỳ II'] as const;
const GRADES = ['Lớp 6', 'Lớp 7', 'Lớp 8', 'Lớp 9'] as const;

export const ExamInformation: React.FC<ExamInformationProps> = ({
  config,
  onChange,
  onNext,
}) => {
  React.useEffect(() => {
    if (!config.schoolName || config.schoolName.trim() === '' || config.schoolName === 'THCS TRẦN PHÚ' || config.schoolName.includes('NGUYỄN TẤT THÀNH')) {
      onChange({ schoolName: 'TRƯỜNG TH&THCS BA VÌ' });
    }
  }, []);

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
      <div className="border-b border-slate-100 pb-5 mb-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <School className="w-5 h-5 text-blue-600" />
          BƯỚC 1: THIẾT LẬP THÔNG TIN ĐỀ KIỂM TRA
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Nhập các thông số hành chính của đề kiểm tra theo chuẩn hồ sơ chuyên môn của Bộ GD&ĐT.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tên cơ quan chủ quản */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
            Cơ quan chủ quản (Tùy chọn)
          </label>
          <input
            type="text"
            value={config.governingBody || ''}
            onChange={(e) => onChange({ governingBody: e.target.value })}
            placeholder="VD: PHÒNG GIÁO DỤC VÀ ĐÀO TẠO QUẬN 1"
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
          />
        </div>

        {/* Tên trường */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Tên trường (THCS / TH&THCS) <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => onChange({ schoolName: 'TRƯỜNG TH&THCS BA VÌ' })}
              className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
            >
              Mặc định: TRƯỜNG TH&THCS BA VÌ
            </button>
          </div>
          <div className="relative">
            <input
              type="text"
              value={config.schoolName || 'TRƯỜNG TH&THCS BA VÌ'}
              onChange={(e) => onChange({ schoolName: e.target.value })}
              placeholder="VD: TRƯỜNG TH&THCS BA VÌ"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm transition-all"
            />
          </div>
        </div>

        {/* Tổ chuyên môn */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
            Tổ chuyên môn <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={config.departmentName}
            onChange={(e) => onChange({ departmentName: e.target.value })}
            placeholder="VD: TỔ KHOA HỌC XÃ HỘI"
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm transition-all"
          />
        </div>

        {/* Giáo viên */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-slate-400" />
            Giáo viên ra đề / Tổ trưởng <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={config.teacherName}
            onChange={(e) => onChange({ teacherName: e.target.value })}
            placeholder="VD: Đinh Đăng Hải"
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm transition-all"
          />
          <label className="flex items-center gap-2 mt-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={!!config.showTeacherNameOnExam}
              onChange={(e) => onChange({ showTeacherNameOnExam: e.target.checked })}
              className="rounded text-blue-600 focus:ring-blue-500"
            />
            <span>In tên giáo viên trên góc tiêu đề đề thi học sinh (Mặc định: tắt)</span>
          </label>
        </div>

        {/* Năm học */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            Năm học <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={config.schoolYear}
            onChange={(e) => onChange({ schoolYear: e.target.value })}
            placeholder="VD: 2026 – 2027"
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
          />
        </div>

        {/* Loại đề */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
            Loại đề kiểm tra <span className="text-rose-500">*</span>
          </label>
          <select
            value={config.examType}
            onChange={(e) => onChange({ examType: e.target.value as any })}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
          >
            {EXAM_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Khối lớp */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
            Khối lớp <span className="text-rose-500">*</span>
          </label>
          <select
            value={config.grade}
            onChange={(e) => onChange({ grade: e.target.value as any })}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
          >
            {GRADES.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
        </div>

        {/* Môn học */}
        <div className="md:col-span-2 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-blue-600" />
            Môn học / Nội dung giáo dục THCS (Căn cứ sinh đề kiểm tra) <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <select
              value={config.subject}
              onChange={(e) => onChange({ subject: e.target.value })}
              className="w-full px-4 py-2.5 bg-white border border-blue-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm shadow-xs transition-all"
            >
              <option value="Khoa học tự nhiên">Khoa học tự nhiên</option>
              <option value="Toán">Toán</option>
              <option value="Ngữ văn">Ngữ văn</option>
              <optgroup label="── MÔN LỊCH SỬ VÀ ĐỊA LÍ (GDPT 2018) ──">
                <option value="Lịch sử và Địa lí">Lịch sử và Địa lí (Đề tích hợp cả 2 phân môn 50/50)</option>
                <option value="Lịch sử (Phân môn)">Lịch sử (Đề thi riêng Phân môn Lịch sử)</option>
                <option value="Địa lí (Phân môn)">Địa lí (Đề thi riêng Phân môn Địa lí)</option>
              </optgroup>
              <option value="Ngoại ngữ 1">Ngoại ngữ 1</option>
              <option value="Giáo dục công dân">Giáo dục công dân</option>
              <option value="Tin học">Tin học</option>
              <option value="Công nghệ">Công nghệ</option>
              <option value="Giáo dục thể chất">Giáo dục thể chất</option>
              <option value="Nghệ thuật">Nghệ thuật</option>
              <option value="Hoạt động trải nghiệm, hướng nghiệp">Hoạt động trải nghiệm, hướng nghiệp</option>
              <option value="Nội dung giáo dục địa phương">Nội dung giáo dục địa phương</option>
            </select>

            <div className="text-xs text-slate-600 bg-white/90 p-2.5 rounded-lg border border-blue-100 shadow-2xs">
              <span className="font-bold text-blue-800">Quy tắc sinh đề:</span>{' '}
              {config.subject === 'Lịch sử (Phân môn)' || config.subject === 'Lịch sử' ? (
                <>Toàn bộ câu hỏi được AI xây dựng <strong>100% bám sát phân môn Lịch sử</strong> (Tây Âu phong kiến, Phát kiến địa lí, Lịch sử Việt Nam thời Đinh - Tiền Lê - Lý - Trần) theo SGK Kết nối tri thức.</>
              ) : config.subject === 'Địa lí (Phân môn)' || config.subject === 'Địa lí' ? (
                <>Toàn bộ câu hỏi được AI xây dựng <strong>100% bám sát phân môn Địa lí</strong> (Vị trí tự nhiên Châu Âu, Châu Á, Khí hậu, Dân cư đô thị hóa) theo SGK Kết nối tri thức.</>
              ) : config.subject === 'Lịch sử và Địa lí' ? (
                <>Đề kiểm tra được AI xây dựng <strong>cân bằng chuẩn 50% câu hỏi Lịch sử và 50% câu hỏi Địa lí</strong> bám sát đúng phân phối chuyên môn CV 7991.</>
              ) : (
                <>Khi tạo đề, toàn bộ câu hỏi sẽ được AI xây dựng <strong>100% bám sát nội dung môn {config.subject}</strong> và đối chiếu SGK Kết nối tri thức với cuộc sống (Bộ dùng chung 2026).</>
              )}
            </div>
          </div>

          {/* Bộ chọn phân môn nhanh cho Lịch sử và Địa lí */}
          {(config.subject.includes('Lịch sử') || config.subject.includes('Địa lí') || config.subject.includes('Địa lý')) && (
            <div className="mt-3 pt-3 border-t border-blue-200/60">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                  Chế độ ra đề phân môn:
                </span>
                <span className="text-[11px] text-blue-700 font-medium">Bấm chọn để tạo đề tích hợp hoặc đề thi riêng</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onChange({ subject: 'Lịch sử và Địa lí' })}
                  className={`px-3 py-2 text-xs rounded-xl font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    config.subject === 'Lịch sử và Địa lí'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  <span>🏛️ Cả 2 phân môn (Tích hợp 50/50)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ subject: 'Lịch sử (Phân môn)' })}
                  className={`px-3 py-2 text-xs rounded-xl font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    config.subject === 'Lịch sử (Phân môn)' || config.subject === 'Lịch sử'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                      : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  <span>📜 Riêng phân môn Lịch sử</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ subject: 'Địa lí (Phân môn)' })}
                  className={`px-3 py-2 text-xs rounded-xl font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    config.subject === 'Địa lí (Phân môn)' || config.subject === 'Địa lí'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white text-slate-700 border-emerald-200 hover:bg-emerald-50'
                  }`}
                >
                  <span>🌍 Riêng phân môn Địa lí</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Thời gian làm bài */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Thời gian làm bài (phút) <span className="text-rose-500">*</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={15}
              max={180}
              step={5}
              value={config.durationMinutes}
              onChange={(e) => onChange({ durationMinutes: Number(e.target.value) || 45 })}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-semibold"
            />
            <div className="flex gap-1.5 shrink-0">
              {[45, 60, 90].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChange({ durationMinutes: m })}
                  className={`px-2.5 py-2 text-xs rounded-lg border font-medium cursor-pointer transition-colors ${
                    config.durationMinutes === m
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {m}p
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-5 border-t border-slate-100 flex justify-end">
        <button
          onClick={onNext}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-medium rounded-xl shadow-md shadow-blue-500/20 transition-all cursor-pointer text-sm"
        >
          TIẾP TỤC BƯỚC 2: CẤU TRÚC ĐỀ
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
