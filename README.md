# Phiên dịch trực tiếp

Trang web phiên dịch hai chiều bằng giọng nói, mặc định Việt – Anh, ưu tiên thuật ngữ y khoa. Mở bằng Safari trên iPhone hoặc Chrome trên máy tính, bấm nút tròn rồi nói. Bản dịch được đọc ra loa.

- Không có máy chủ. Trình duyệt gọi thẳng Google Gemini bằng khóa của người dùng.
- Lấy khóa miễn phí tại https://aistudio.google.com/apikey và dán vào phần Cài đặt. Khóa chỉ lưu trên máy đó. **Không ghi khóa vào kho mã này.**
- Câu có con số hoặc tên thuốc được hai mô hình nghe độc lập. Hai bên lệch nhau thì trang không đọc mà nhắc nói lại.
- Với bậc miễn phí, Google được dùng nội dung gửi lên để cải thiện sản phẩm. Không nói tên hay thông tin định danh của bệnh nhân.
- Bản dịch máy có thể sai. Với liều thuốc, dị ứng và đồng thuận điều trị, cần xác nhận lại.

## Tệp

| Tệp | Việc |
| --- | --- |
| `index.html`, `app.js` | Giao diện, micro, loa, nhận biết lúc nói xong |
| `dich.js` | Gọi Google, đối chiếu hai lần nghe |
| `so.js`, `y-khoa.js` | So con số, tên thuốc; danh sách thuật ngữ |
| `mp3.js` | Bộ nén MP3 lamejs, dùng LAME (https://lame.sourceforge.net), giấy phép LGPL trong `mp3-LICENSE.txt` |
| `ban.txt` | Số bản. Khi sửa, tăng số này cùng `BAN` trong `app.js` và `?v=` trong `index.html` |
