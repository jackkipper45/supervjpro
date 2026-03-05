# supervjpro - PDF compare demo

Bản demo đầu tay để so sánh khác biệt nội dung giữa nhiều file PDF ngay trên trình duyệt.

## Cách chạy nhanh

```bash
python3 -m http.server 4173
```

Mở `http://localhost:4173` và tải lên từ 2 file PDF trở lên để so sánh.

## Tính năng demo hiện có

- Chọn nhiều PDF và chỉ định 1 file làm baseline.
- Trích xuất text từng file bằng PDF.js.
- So sánh câu thêm/xóa cơ bản giữa baseline và các file còn lại.
- Hiển thị kết quả tóm tắt theo từng file.

> Lưu ý: Đây là bản demo text-diff đơn giản, chưa có OCR và chưa so sánh layout/ảnh.
