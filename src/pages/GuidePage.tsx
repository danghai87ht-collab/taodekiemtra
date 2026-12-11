import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Layers,
  FileText,
  Upload,
  Sparkles,
  Shuffle,
  Download,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';

export const GuidePage: React.FC = () => {
  const steps = [
    {
      num: 1,
      title: 'Bước 1 – Nhập thông tin hành chính',
      icon: <FileText className="w-5 h-5 text-blue-600" />,
      desc: 'Điền tên trường THCS, tổ chuyên môn, tên giáo viên, năm học, loại kỳ thi (Giữa kỳ I, Cuối kỳ I, Giữa kỳ II, Cuối kỳ II), khối lớp (6, 7, 8, 9), môn học và thời gian làm bài.',
    },
    {
      num: 2,
      title: 'Bước 2 – Cấu hình cấu trúc đề 10 điểm',
      icon: <Layers className="w-5 h-5 text-indigo-600" />,
      desc: 'Thiết lập số câu, số lệnh hỏi, số điểm cho 4 dạng câu: Trắc nghiệm nhiều lựa chọn, Đúng/Sai, Trả lời ngắn, và Tự luận. Hệ thống tự động tính tỉ lệ NB/TH/VD và bắt buộc tổng điểm đúng 10.0.',
    },
    {
      num: 3,
      title: 'Bước 3 – Tải Phụ lục 3 & Tự động kết nối SGK 2026',
      icon: <Upload className="w-5 h-5 text-amber-600" />,
      desc: 'Tải Phụ lục 3 (Kế hoạch bài dạy / CV 5512). AI phân tích văn bản, tự động nhận dạng các bài học đã dạy và Yêu cầu cần đạt. Cơ sở dữ liệu SGK Kết nối tri thức (Bộ dùng chung 2026) được tích hợp tự động, giáo viên không cần tải file SGK thủ công.',
    },
    {
      num: 4,
      title: 'Bước 4 – Xác nhận phạm vi kiểm tra',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
      desc: 'Giáo viên kiểm tra danh mục bài học được AI tự động nhận dạng từ Phụ lục 3. Đánh dấu chọn bài học sẽ kiểm tra trong đợt này.',
    },
    {
      num: 5,
      title: 'Bước 5 – Tạo Ma trận đề kiểm tra',
      icon: <Sparkles className="w-5 h-5 text-purple-600" />,
      desc: 'AI phân bổ số câu, lệnh hỏi và điểm vào từng ô ma trận chuẩn khung Công văn 7991/BGDĐT. Điểm và số câu được thẩm định bằng mã code.',
    },
    {
      num: 6,
      title: 'Bước 6 – Tạo Bản đặc tả đề kiểm tra',
      icon: <FileText className="w-5 h-5 text-teal-600" />,
      desc: 'Bản đặc tả được sinh khớp chính xác 100% với từng ô của Ma trận, thể hiện rõ yêu cầu cần đạt cho từng mức độ nhận thức.',
    },
    {
      num: 7,
      title: 'Bước 7 – Tự động biên soạn câu hỏi từ SGK Kết nối tri thức 2026',
      icon: <BookOpen className="w-5 h-5 text-blue-700" />,
      desc: 'AI kết hợp các bài học đã xác nhận từ Phụ lục 3 với tra cứu SGK Kết nối tri thức với cuộc sống (Bộ dùng chung năm 2026) để tự động tạo câu hỏi, phương án và hướng dẫn chấm chuẩn xác kèm trích dẫn nguồn.',
    },
    {
      num: 8,
      title: 'Bước 8 – Duyệt đề và chỉnh sửa chuyên môn',
      icon: <ShieldCheck className="w-5 h-5 text-rose-600" />,
      desc: 'Giáo viên kiểm tra từng câu hỏi trong chế độ "Duyệt đề", có thể sửa nội dung, thay thế câu từ Ngân hàng câu hỏi, hoặc yêu cầu AI tạo lại từng câu.',
    },
    {
      num: 9,
      title: 'Bước 9 – Tạo nhiều mã đề (101, 102, 103, 104)',
      icon: <Shuffle className="w-5 h-5 text-amber-700" />,
      desc: 'Thuật toán đảo câu và đảo phương án bằng mã nguồn (deterministic PRNG), tự động cập nhật lại đáp án đúng chính xác tuyệt đối mà không làm thay đổi ma trận, bản đặc tả và tổng điểm.',
    },
    {
      num: 10,
      title: 'Bước 10 – Xuất kết quả ra file Microsoft Word (.docx)',
      icon: <Download className="w-5 h-5 text-emerald-700" />,
      desc: 'Xuất linh hoạt theo 4 chế độ: Đề học sinh sạch đẹp, Đáp án & Hướng dẫn chấm, Hồ sơ đầy đủ 4 phần (Ma trận, Bản đặc tả xoay ngang, Đề thi, Đáp án xoay dọc), hoặc tải tất cả mã đề.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Title */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              HƯỚNG DẪN QUY TRÌNH XÂY DỰNG ĐỀ KIỂM TRA THEO CÔNG VĂN 7991/BGDĐT
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Tài liệu hướng dẫn 10 bước chuẩn hóa công tác khảo thí cấp Trung học cơ sở
            </p>
          </div>
        </div>

        {/* Legal Disclaimer Box */}
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 leading-relaxed font-medium">
              <strong className="font-bold text-amber-950 block mb-0.5">
                NGUYÊN TẮC TRÁCH NHIỆM CHUYÊN MÔN:
              </strong>
              AI là công cụ hỗ trợ. Giáo viên chịu trách nhiệm kiểm tra nội dung chuyên môn, đáp án, mức độ nhận thức và sự phù hợp của đề trước khi sử dụng.
            </div>
          </div>
        </div>
      </div>

      {/* 10 Step Cards */}
      <div className="space-y-4">
        {steps.map((st) => (
          <div
            key={st.num}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:border-blue-300 transition-all flex items-start gap-4"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center font-black text-slate-700 text-sm shrink-0">
              {st.num}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {st.icon}
                <h3 className="text-sm font-bold text-slate-900">{st.title}</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{st.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* FAQ / Notes */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-blue-600" />
          CÁC CÂU HỎI THƯỜNG GẶP
        </h2>

        <div className="space-y-3 text-xs text-slate-700">
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="font-bold text-slate-900 mb-1">
              1. Tại sao Ma trận và Bản đặc tả phải giữ nguyên khi tạo các mã đề khác nhau?
            </div>
            <p className="text-slate-600">
              Theo quy chuẩn khảo thí của Bộ GD&ĐT, các mã đề của một kỳ thi chỉ được đảo thứ tự câu hỏi và phương án trả lời để chống nhìn bài giữa các học sinh liền kề. Cấu trúc ma trận, bản đặc tả, chuẩn kiến thức kỹ năng và thang điểm bắt buộc phải hoàn toàn tương đương nhau.
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="font-bold text-slate-900 mb-1">
              2. Làm thế nào để đảm bảo sau khi đảo phương án, đáp án chấm vẫn chính xác?
            </div>
            <p className="text-slate-600">
              Hệ thống sử dụng thuật toán đảo hoán vị trong mã nguồn máy khách kèm bảng ánh xạ nguyên tử (Atomic Answer Remapping). Khi phương án đúng ban đầu (ví dụ: B - Nước cất) bị đảo sang vị trí mới (ví dụ: C), hệ thống lập tức cập nhật đáp án của mã đề đó thành C, tuyệt đối không gửi yêu cầu đảo cho AI suy luận lại.
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="font-bold text-slate-900 mb-1">
              3. Dự án đề kiểm tra được lưu ở đâu?
            </div>
            <p className="text-slate-600">
              Dự án và Ngân hàng câu hỏi được lưu trực tiếp và bảo mật trong bộ nhớ trình duyệt của máy bạn (LocalStorage & IndexedDB). Bạn cũng có thể nhấn "Sao lưu JSON" để lưu trữ file về máy tính cá nhân và khôi phục lại bất kỳ lúc nào.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
