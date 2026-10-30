---
id: "shotgun-assembly-binning"
bookId: "shotgun-metagenomics"
title: "5. Lắp ráp Metagenome & Phục hồi MAGs (Genome Binning)"
order: 5
section: "Lắp ráp & Phục hồi MAGs"
---

Lắp ráp Metagenome (De Novo Metagenomic Assembly) và phân nhóm hệ gen (Genome Binning) đại diện cho đỉnh cao công nghệ tin sinh học trong việc giải mã thế giới vi sinh vật chưa từng nuôi cấy.

Thông qua quy trình này, chúng ta có thể chuyển hóa hàng triệu bản đọc ngắn, phân mảnh thành các hệ gen hoàn chỉnh đại diện cho từng vi sinh vật thể (Metagenome-Assembled Genomes - MAGs).

### Nội dung trong chương:
1. Thuật toán đồ thị De Bruijn và các công cụ lắp ráp metagenome hàng đầu: **MEGAHIT** và **metaSPAdes**.
2. Nguyên lý phân nhóm contig (Binning) kết hợp tần số oligonucleotide và độ phủ vi sai (Differential Coverage) bằng **MetaBAT2**, **MaxBin2**, **CONCOCT** và tinh chỉnh với **DAS Tool**.
3. Tiêu chuẩn đánh giá chất lượng MAGs quốc tế (MIMAGs) và công cụ thẩm định chất lượng ứng dụng Machine Learning **CheckM2**.
4. Định danh phân loại phát sinh chủng loại chuẩn hóa hệ gen với **GTDB-Tk**.
