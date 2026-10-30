---
id: "shotgun-quality-control"
bookId: "shotgun-metagenomics"
title: "2. Kiểm định chất lượng & Tiền xử lý dữ liệu thô"
order: 2
section: "Tiền xử lý dữ liệu"
---

Dữ liệu giải trình tự thô đầu ra từ các máy NGS (thường ở định dạng FASTQ nén `.fastq.gz`) luôn chứa các sai số ngẫu nhiên do quang học, adapter nhân tạo còn sót lại từ quá trình chuẩn bị thư viện, và lượng lớn DNA của sinh vật vật chủ.

Chương này hướng dẫn chi tiết quy trình xử lý dữ liệu tiền phân tích (Preprocessing Pipeline) nhằm đảm bảo chỉ những bản đọc chất lượng cao và hoàn toàn sạch trình tự ngoại lai mới được đưa vào các bước định danh và lắp ráp tiếp theo.

### Các nội dung trọng tâm:
1. Đánh giá chất lượng toàn diện với **FastQC** và tổng hợp báo cáo bằng **MultiQC**.
2. Cắt lọc adapter, loại bỏ base chất lượng thấp (low-quality bases), sửa chữa bắt cặp không hoàn hảo với **fastp**.
3. Xây dựng chỉ mục hệ gen vật chủ và lọc triệt để các read bắt nguồn từ vật chủ bằng **Bowtie2** và **KneadData**.
