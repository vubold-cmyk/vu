# Medical PDF Translator

Website dịch PDF tiếng Anh sang tiếng Việt bằng Gemini AI, tối ưu thuật ngữ Chẩn đoán hình ảnh và Giải phẫu học. Giao diện responsive cho điện thoại và máy tính. Hiển thị PDF gốc bên trái và bản dịch song ngữ bên phải; có thể in/lưu bản dịch thành PDF.

## Yêu cầu
- Node.js 20.19+ hoặc 22.12+
- Tài khoản Cloudflare (gói Free)
- Gemini API key từ Google AI Studio: https://aistudio.google.com/app/apikey

## Chạy thử trên máy tính
1. Giải nén thư mục.
2. Mở terminal tại thư mục dự án.
3. Chạy `npm install`.
4. Chạy `npm run dev` để xem giao diện tại địa chỉ Vite cung cấp.

Để thử chức năng AI và API Pages Function trên máy local, cài Wrangler bằng `npm install -D wrangler`, tạo file `.dev.vars`:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-3.1-flash-lite
```

Thêm script vào package.json: `"dev:cf": "vite build && wrangler pages dev dist"`, sau đó chạy `npx wrangler pages dev dist`. Không đưa `.dev.vars` lên GitHub.

## Triển khai miễn phí lên Cloudflare Pages

### A. Tạo API key
1. Mở https://aistudio.google.com/app/apikey.
2. Đăng nhập Google, tạo API key.
3. Sao chép key và giữ riêng tư. Không dán key vào mã frontend hoặc commit lên GitHub.

### B. Đưa mã nguồn lên GitHub
1. Tạo repository mới trên https://github.com.
2. Upload toàn bộ nội dung thư mục dự án lên repository (không upload `node_modules`, `.env`, `.dev.vars`).
3. Đảm bảo `package.json`, `index.html`, `src/` và `functions/` nằm ở thư mục gốc repository.

### C. Kết nối Cloudflare Pages
1. Đăng nhập https://dash.cloudflare.com/.
2. Chọn **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Chọn repository vừa tạo.
4. Framework preset chọn **Vite** (hoặc None).
5. Build command: `npm run build`.
6. Build output directory: `dist`.
7. Deploy. Cloudflare Pages tự nhận thư mục `functions/` làm Pages Functions cho endpoint `/api/translate`.

### D. Thêm API key bí mật
1. Mở dự án Pages → **Settings** → **Variables and Secrets** (hoặc Environment variables).
2. Thêm biến cho môi trường Production:
   - `GEMINI_API_KEY` = API key vừa tạo (đánh dấu Secret nếu giao diện có lựa chọn).
   - `GEMINI_MODEL` = `gemini-3.1-flash-lite` (không bắt buộc; có thể bỏ để dùng mặc định).
3. Lưu và vào **Deployments** → **Retry deployment** để triển khai lại.
4. Mở tên miền `*.pages.dev` được cấp và thử tải một PDF có thể chọn/copy văn bản.

Nếu có Preview deployments, thêm biến môi trường cho Preview nếu muốn thử trên link preview.

## Cách sử dụng
1. Chọn file PDF (tối đa 30 MB trong giao diện mẫu).
2. Chọn chuyên ngành, phong cách dịch và tùy chọn giữ thuật ngữ tiếng Anh.
3. Nhấn **Dịch tài liệu bằng AI**.
4. Đọc PDF gốc và bản dịch song ngữ theo trang.
5. Chọn **Xuất PDF song ngữ** rồi chọn Save as PDF trong hộp thoại in của trình duyệt.

## Giới hạn của bản 1.0
- PDF cần có lớp văn bản. PDF scan/chụp ảnh chưa có OCR; giao diện sẽ báo khi không trích xuất được chữ.
- Hình ảnh, sơ đồ và bảng biểu vẫn xem được trong PDF gốc ở khung bên trái; bản dịch hiện tại xử lý phần văn bản trích xuất, chưa tự dịch chữ nằm bên trong hình.
- Bản xuất PDF dùng chức năng Print của trình duyệt; bố cục song ngữ là dạng đối chiếu hai cột, không phải thay chữ trực tiếp lên từng trang PDF gốc.
- Giới hạn 80 đoạn cho một lần dịch để tránh yêu cầu quá lớn. Có thể chia PDF thành các phần nhỏ.
- Cần bổ sung giới hạn tốc độ, xác thực người dùng và kiểm soát chi phí trước khi mở công khai cho nhiều người.

## Bảo mật và dữ liệu y tế
- API key chỉ nằm ở Pages Function dưới dạng secret, không gửi xuống trình duyệt.
- Không tải lên tài liệu có thông tin định danh bệnh nhân, hồ sơ bệnh án hoặc dữ liệu mật nếu chưa có cơ sở pháp lý và thỏa thuận bảo mật phù hợp.
- Theo trang giá Gemini, nội dung gửi qua một số mức miễn phí có thể được sử dụng để cải thiện sản phẩm. Hãy đọc điều khoản dữ liệu hiện hành trước khi gửi tài liệu nhạy cảm.
- Bản dịch AI có thể sai. Không dùng làm căn cứ duy nhất cho chẩn đoán, điều trị hoặc quyết định lâm sàng.

## Cấu trúc

```text
medical-pdf-translator/
├── functions/
│   └── api/
│       └── translate.js   # Cloudflare Pages Function gọi Gemini
├── src/
│   ├── main.js            # Đọc PDF, chia đoạn, hiển thị song ngữ
│   └── style.css          # Giao diện responsive + in PDF
├── index.html
├── package.json
└── README.md
```
