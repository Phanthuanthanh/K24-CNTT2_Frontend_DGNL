# BÀI LÀM – ĐÁNH GIÁ NĂNG LỰC FRONTEND (K24)

- **Mã đề:** 01
- **Họ tên:** Phan Thuận Thành
- **Lớp:** K24-CNTT2
- **Link repository:** https://github.com/Phanthuanthanh/K24-CNTT2_Frontend_DGNL
- **Hệ điều hành (Windows/macOS):** Windows
- **Mã commit P2 đã nộp trước phút 90 (gõ `git log --oneline -1`):** 958c899
- **Phiên bản Node.js (gõ `node -v`):** v22.19.0

## 4.1. Giao diện danh sách sản phẩm

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục officemart_admin. Đánh dấu `[x]` vào các mục đã làm để tự kiểm tra.

- [x] 4.1.1. Bố cục trang
- [x] 4.1.2. Bảng sản phẩm
- [x] 4.1.3. Định dạng dữ liệu
- [x] 4.1.4. Hiển thị trên điện thoại

## 4.2. Thêm, sửa, xoá sản phẩm qua API

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục officemart_admin.

- [x] 4.2.1. Tải danh sách
- [x] 4.2.2. Form thêm sản phẩm
- [x] 4.2.3. Gửi form
- [x] 4.2.4. Sửa sản phẩm
- [x] 4.2.5. Xoá sản phẩm

## 4.3. Tìm kiếm, lọc và phân trang

> Pha 2 – mức AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).

> Mục 4.3.1 đến 4.3.3 và ý c của Mục 4.3.4 chấm trực tiếp trên mã nguồn.

- [x] 4.3.1. Tìm kiếm và lọc
- [x] 4.3.2. Phân trang
- [x] 4.3.3. Đồng bộ URL

### 4.3.4. Phản biện mã do AI sinh

#### a) Thao tác làm danh sách hiển thị sai

Các bước thao tác:

```text
1. Chạy mock API ở chế độ chậm (`npm run api:cham`) và mở trang `/products`.
2. Gõ từ khoá "ban" vào ô tìm kiếm (request GET /api/products?q=ban bị server làm trễ 2,5 giây).
3. Ngay lập tức (trước khi hết 2,5 giây) đổi từ khoá sang "chuot" (request này chỉ trễ 0,1 giây).
```

Kết quả hiển thị:

```text
Sau khoảng 0,1 giây, danh sách hiển thị đúng các sản phẩm của từ khoá "chuot". Tuy nhiên đến khoảng giây thứ 2,5, danh sách bị nhảy ngược lại thành kết quả của từ khoá "ban" dù ô tìm kiếm vẫn đang là "chuot".
```

Kết quả đúng:

```text
Danh sách phải giữ đúng kết quả ứng với từ khoá mới nhất là "chuot", không bị request "ban" trả về muộn ghi đè lên.
```

#### b) Vì sao hook hiển thị sai

Hook `src/ai/useProductSearch_ai.js` bị lỗi race condition vì không huỷ request cũ bằng `AbortController` và không có cờ kiểm tra trong cleanup của `useEffect` để bỏ qua kết quả khi `params` đã đổi. Vì vậy request gửi trước nhưng trả về chậm hơn vẫn gọi `setData` và `setTotal`, ghi đè lên kết quả mới nhất (ngoài ra `finally` cũng gọi `setLoading(false)` đè trạng thái tải và dependency array thiếu `params.limit`).

#### c) Hook đã sửa

> Chấm trực tiếp trên file src/hooks/useProductSearch.js và trang danh sách.

### 4.3.5. Nhật ký dùng AI (giữ – sửa – loại bỏ)

> Ghi ít nhất 2 lần dùng AI có ảnh hưởng đến mã nộp. Không dùng AI trong Pha 2 thì xoá bảng và ghi "Không sử dụng AI trong Pha 2".

| Lần | Câu lệnh chính gửi cho AI | Đoạn mã hoặc ý AI đưa ra (file) | Quyết định (giữ/sửa/loại bỏ) | Lý do | Bằng chứng kiểm chứng (chạy thử gì, kết quả) |
|---|---|---|---|---|---|
| 1 | Sửa hook tìm kiếm sản phẩm để tránh lỗi race condition khi gõ nhanh ở chế độ API chậm | Tạo `src/hooks/useProductSearch.js` dùng `AbortController` (`signal`) và cờ `cancelled` trong cleanup `useEffect`, bỏ qua lỗi `axios.isCancel` | Sửa và giữ | Cần thêm `limit` vào dependency array, trim `q` trước khi gọi API và bổ sung hàm `reload` để tải lại sau khi xoá hoặc bấm Thử lại | Chạy `npm run api:cham`, gõ `"ban"` rồi đổi nhanh sang `"chuot"`: tab Network thấy request `"ban"` bị cancel và danh sách giữ đúng kết quả `"chuot"` |
| 2 | Hỗ trợ viết tìm kiếm debounce 400 ms, lọc danh mục/trạng thái, phân trang và đồng bộ URL bằng `useSearchParams` | Logic đọc/ghi `q`, `category`, `status`, `page` trong `src/pages/ProductListPage.jsx` | Sửa và giữ | Chỉnh `page-current` hiển thị đúng dạng `"{page} / {totalPages}"`, reset `page` về 1 khi đổi bộ lọc, xử lý biên `page=-3` và `page=999` | Chạy `npm run api` + `npm run dev`, gõ `"ban"` kiểm tra Network chỉ gửi 1 request sau 400 ms; mở thẳng `/products?q=chuot&category=mouse&status=active&page=2`, F5 và Back/Forward đều hiển thị đúng |

## Ghi chú (không tính điểm)

- Từ khoá `q` chỉ có khoảng trắng (ví dụ `"   "`): được `.trim()` trước khi lưu lên URL và gửi API nên không gửi tham số rỗng.
- Số trang trên URL không hợp lệ (ví dụ `page=-3`, `page=0`, `page=abc`): `parsePage` đưa về trang `1` và cập nhật lại URL sạch.
- Số trang vượt quá tổng số trang (ví dụ `page=999`): sau khi tải xong và `total > 0`, tự động điều chỉnh về `totalPages` (`replace: true`) để không bị kẹt ở trang trống.
- Xoá sản phẩm cuối cùng ở trang lớn hơn 1: tự động lùi về `page - 1`.
