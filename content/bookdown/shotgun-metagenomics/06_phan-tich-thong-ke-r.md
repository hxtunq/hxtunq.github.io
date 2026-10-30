---
id: "shotgun-statistical-analysis"
bookId: "shotgun-metagenomics"
title: "6. Thống kê sinh thái & Trực quan hóa dữ liệu trong R"
order: 6
section: "Phân tích Thống kê"
---

Sau khi thu được các ma trận phong phú phân loại (từ Kraken2/Bracken hoặc MetaPhlAn 4) và ma trận hồ sơ chức năng (từ HUMAnN 3.0), bước tiếp theo là chuyển đổi các dữ liệu này thành các kết luận sinh học có giá trị thông qua phân tích thống kê và đồ họa trong ngôn ngữ R.

Chương này cung cấp hướng dẫn thực hành hoàn chỉnh:
1. **Phân tích Đa dạng Sinh thái (Ecological Diversity):** Tính toán và kiểm định chỉ số đa dạng nội mẫu (Alpha Diversity) và đa dạng cấu trúc giữa các mẫu (Beta Diversity) với `phyloseq` và `vegan`.
2. **Phân tích Sai khác Độ phong phú (Differential Abundance Analysis):** Ứng dụng các mô hình thống kê chuyên biệt cho dữ liệu thành phần (Compositional Data) như **ANCOM-BC2** và **MaAsLin2** để tìm ra các biomarker sinh học đặc trưng mà không bị ảnh hưởng bởi các yếu tố gây nhiễu (confounding factors).
