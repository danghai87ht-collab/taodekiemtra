# HỆ THỐNG AI HỖ TRỢ GIÁO VIÊN XÂY DỰNG ĐỀ KIỂM TRA THEO CÔNG VĂN 7991/BGDĐT

Ứng dụng web hoàn chỉnh dành cho giáo viên cấp THCS tại Việt Nam, hỗ trợ tự động hóa và chuẩn hóa quy trình biên soạn đề kiểm tra bám sát **Công văn 7991/BGDĐT**, **Chương trình GDPT 2018** và bộ sách giáo khoa **Kết nối tri thức với cuộc sống**.

---

## 🌟 TÍNH NĂNG NỔI BẬT

1. **Tuân thủ tuyệt đối quy định Bộ GD&ĐT:**
   - Căn cứ **Phụ lục 1** để xác định kế hoạch dạy học, thời lượng, chủ đề, bài học và Yêu cầu cần đạt (YCCĐ).
   - Căn cứ **Phụ lục 3** để xác định phạm vi kế hoạch bài dạy đã thực hiện.
   - Sử dụng **Sách giáo khoa Kết nối tri thức với cuộc sống** làm nguồn ngữ liệu duy nhất để xây dựng câu hỏi, phương án, đáp án và biểu điểm.
   - Tuyệt đối không suy diễn ngoài tài liệu, cảnh báo `SOURCE_NOT_FOUND` nếu không tìm thấy căn cứ trong SGK.

2. **Cấu trúc đề chuẩn 4 dạng & 3 mức độ nhận thức:**
   - **Trắc nghiệm nhiều lựa chọn** (4 phương án A, B, C, D; chỉ 1 đáp án đúng).
   - **Trắc nghiệm Đúng/Sai** (câu dẫn + 4 ý độc lập a, b, c, d).
   - **Trắc nghiệm Trả lời ngắn** (điền từ hoặc số xác định từ bài học).
   - **Tự luận** (câu hỏi phân ý, biểu điểm chi tiết).
   - 3 Mức độ: **Nhận biết - Thông hiểu - Vận dụng**.
   - Kiểm tra ràng buộc tổng điểm bắt buộc bằng **10,0 điểm (100%)**.

3. **Pipeline 12 pha tự động với Gemini AI:**
   - Phase 1: Phân tích cấu hình đề
   - Phase 2: Đọc phạm vi kiến thức giáo viên đã xác nhận
   - Phase 3: Đối chiếu Phụ lục 1
   - Phase 4: Đối chiếu Phụ lục 3
   - Phase 5: Đối chiếu Sách giáo khoa
   - Phase 6: Xây dựng Ma trận đề kiểm tra
   - Phase 7: Kiểm định Ma trận
   - Phase 8: Xây dựng Bản đặc tả từ Ma trận
   - Phase 9: Kiểm định Bản đặc tả
   - Phase 10: Biên soạn câu hỏi bám sát SGK
   - Phase 11: Lập đáp án và hướng dẫn chấm chi tiết
   - Phase 12: Kiểm tra chéo toàn bộ đề

4. **Tính năng chuyên sâu cho giáo viên:**
   - Xem nguồn trích dẫn SGK cho từng câu hỏi (Tên sách, file nguồn, số trang, đoạn trích).
   - Khóa câu hỏi (không bị thay đổi khi sinh lại đề).
   - Sinh lại duy nhất một câu hỏi hoặc sinh lại toàn bộ đề.
   - Chỉnh sửa trực tiếp nội dung câu hỏi, phương án, điểm số.
   - Xóa câu hỏi (hệ thống tự động đánh lại số thứ tự từ 1 đến hết).
   - Kiểm định 9 tiêu chí hợp lệ: nếu chưa đạt chuẩn sẽ khóa nút xuất Word để bảo đảm an toàn sư phạm.
   - Tự động lưu tiến trình vào bộ nhớ trình duyệt (localStorage).

5. **Xuất file Microsoft Word (.docx) chuyên nghiệp:**
   - Khổ giấy **A4**, font chữ chuẩn **Times New Roman**.
   - Bảng biểu đầy đủ border theo mẫu Công văn 7991.
   - Đề thi dành cho học sinh hoàn toàn sạch sẽ (không lộ đáp án, giải thích, nguồn trích dẫn).
   - Bảng đáp án trắc nghiệm và Biểu điểm tự luận chia bước chấm.

---

## 🚀 HƯỚNG DẪN CÀI ĐẶT & CHẠY ỨNG DỤNG

### 1. Yêu cầu môi trường
- **Node.js**: Phiên bản 18 trở lên (Khuyến nghị Node.js 20 LTS).
- **Trình quản lý gói**: npm hoặc bun.

### 2. Cài đặt các gói phụ thuộc
```bash
npm install
```

### 3. Cấu hình biến môi trường
Tạo file `.env` từ file `.env.example`:
```bash
cp .env.example .env
```
Mở file `.env` và điền Gemini API Key của bạn:
```env
GEMINI_API_KEY="AIzaSy..."
PORT=3000
```
> *Lưu ý:* Khi chạy trong Google AI Studio, API Key sẽ được tự động tiêm qua hệ thống Secrets mà không cần cấu hình thủ công. API Key được bảo mật an toàn ở phía máy chủ Express và không bị lộ ra phía client.

### 4. Khởi chạy chế độ phát triển (Development)
```bash
npm run dev
```
Mở trình duyệt tại địa chỉ: `http://localhost:3000`

### 5. Build ứng dụng Production
```bash
npm run build
npm start
```

---

## 📖 HƯỚNG DẪN QUY TRÌNH SỬ DỤNG 4 BƯỚC

### BƯỚC 1: THIẾT LẬP THÔNG TIN ĐỀ
- Nhập tên trường THCS, tổ chuyên môn, họ và tên giáo viên ra đề.
- Chọn năm học (VD: `2026 – 2027`).
- Chọn loại đề: `Giữa kỳ I`, `Cuối kỳ I`, `Giữa kỳ II` hoặc `Cuối kỳ II`.
- Chọn khối lớp: `Lớp 6`, `Lớp 7`, `Lớp 8` hoặc `Lớp 9`.
- Chọn môn học theo chương trình GDPT 2018 (Khoa học tự nhiên, Lịch sử và Địa lí, Toán, Ngữ văn...).
- Nhập thời gian làm bài (45 phút, 60 phút, 90 phút...).
- Bấm **TIẾP TỤC**.

### BƯỚC 2: CẤU TRÚC ĐỀ KIỂM TRA
- Thiết lập số câu, số lệnh hỏi và điểm số cho 4 dạng câu hỏi:
  - Nhiều lựa chọn (mặc định 0.25đ/câu).
  - Đúng/Sai (mặc định 4 lệnh hỏi con a, b, c, d; 1.0đ/câu).
  - Trả lời ngắn.
  - Tự luận.
- Phân bổ số câu và điểm cho 3 mức độ nhận thức: **Nhận biết**, **Thông hiểu**, **Vận dụng**.
- Theo dõi Dashboard tự động: Tổng điểm **bắt buộc phải bằng đúng 10.0 điểm (100%)**. Nếu khác 10 điểm, hệ thống sẽ cảnh báo đỏ và khóa chuyển bước.
- Bấm **TIẾP TỤC**.

### BƯỚC 3: TẢI TÀI LIỆU & XÁC NHẬN PHẠM VI
- **Vùng A:** Tải Phụ lục 1 (Kế hoạch dạy học) - Hỗ trợ PDF, DOC, DOCX.
- **Vùng B:** Tải Phụ lục 3 (Kế hoạch bài dạy) - Hỗ trợ PDF, DOC, DOCX.
- **Vùng C:** Tải Sách giáo khoa Kết nối tri thức - Hỗ trợ tệp PDF (có thể tải nhiều file).
- Bấm **PHÂN TÍCH TÀI LIỆU VỚI AI** để Gemini trích xuất cây kiến thức: Chủ đề → Bài học → Đơn vị kiến thức → Yêu cầu cần đạt.
- Giáo viên tick chọn các đơn vị kiến thức sẽ có trong phạm vi kiểm tra.
- Bấm **TIẾP TỤC**.

### BƯỚC 4: TẠO ĐỀ & XUẤT FILE WORD
- Bấm nút: **TẠO MA TRẬN – BẢN ĐẶC TẢ – ĐỀ KIỂM TRA**.
- Hệ thống sẽ chạy pipeline 12 pha hiển thị tiến trình chi tiết.
- Kiểm tra các tab kết quả:
  - **1. MA TRẬN**: Xem khung ma trận chuẩn CV 7991.
  - **2. BẢN ĐẶC TẢ**: Xem mô tả chi tiết Yêu cầu cần đạt và phân bổ câu hỏi.
  - **3. ĐỀ KIỂM TRA**: Xem danh sách câu hỏi, bấm "XEM NGUỒN" để tra cứu SGK, "CHỈNH SỬA" hoặc "KHÓA CÂU".
  - **4. ĐÁP ÁN & BIỂU ĐIỂM**: Bảng đáp án trắc nghiệm và Biểu điểm tự luận.
  - **5. KIỂM TRA LỖI**: Xem kết quả thẩm định 9 tiêu chí của đề thi.
- Khi toàn bộ 9 tiêu chí hợp lệ, nút **XUẤT TOÀN BỘ RA FILE WORD (.DOCX)** sẽ được mở khóa để tải về máy tính.

---

## 🔒 AN TOÀN VÀ BẢO MẬT DỮ LIỆU
- API Key được lưu trên server qua biến môi trường `process.env.GEMINI_API_KEY`, không bao giờ gửi ra trình duyệt người dùng.
- Không log toàn bộ tài liệu người dùng ra console production.
- Trạng thái đề thi được lưu cục bộ trên trình duyệt (LocalStorage).
