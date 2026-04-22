# Ứng dụng Face ID cho Bé (Vercel + Supabase)

Ứng dụng web nhận diện khuôn mặt và điểm danh cho học sinh tiểu học.

## Cấu trúc dự án
- `frontend/`: Toàn bộ mã nguồn React (Vite). Đây là thư mục chính để deploy.
- `backend/`: (Đã cũ) Chứa code SQLite, không dùng cho bản Vercel.

## Cách  Deploy lên Vercel
1. Đẩy toàn bộ thư mục này lên GitHub.
2. Trên Vercel, chọn Import dự án này.
3. Trong phần **Framework Preset**, chọn **Vite**.
4. Trong phần **Root Directory**, chọn **frontend**.
5. Thêm các biến môi trường (Environment Variables) từ file `.env`.
