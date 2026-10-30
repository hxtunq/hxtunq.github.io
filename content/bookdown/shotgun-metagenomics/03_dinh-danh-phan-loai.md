---
id: "shotgun-taxonomic-profiling"
bookId: "shotgun-metagenomics"
title: "3. Định danh & Phân loại học (Taxonomic Profiling)"
order: 3
section: "Định danh phân loại"
---

Xác định thành phần loài và ước tính độ phong phú tương đối (Relative Abundance) của từng đơn vị phân loại trong mẫu vi sinh vật là một trong những mục tiêu trọng tâm nhất của metagenomics.

Trong dữ liệu Shotgun, hai trường phái thuật toán chính đang thống trị các đường dẫn phân tích hiện nay:
1. **Phương pháp tiếp cận dựa trên K-mer (K-mer-based / Exact Match):** Tiêu biểu là **Kraken2** kết hợp **Bracken**, phân loại từng bản đọc cực kỳ nhanh chóng dựa trên toàn bộ các chuỗi nucleotide độ dài $k$ trong cơ sở dữ liệu hệ gen tham chiếu.
2. **Phương pháp tiếp cận dựa trên gen chỉ thị đặc hiệu (Marker-gene-based):** Tiêu biểu là **MetaPhlAn 4**, chỉ căn chỉnh các bản đọc vào hàng triệu gen chỉ thị duy nhất (clade-specific markers) để định lượng chính xác độ phong phú tương đối chuẩn hóa theo kích thước hệ gen.

Chương này sẽ phân tích chi tiết cơ chế hoạt động, hướng dẫn thực thi và so sánh ưu nhược điểm của hai phương pháp này.
