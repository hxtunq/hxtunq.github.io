---
id: "shotgun-experimental-design"
bookId: "shotgun-metagenomics"
parentId: "shotgun-metagenomics-overview"
title: "1.2 Thiết kế thí nghiệm & Lựa chọn độ sâu giải trình tự"
order: 1.2
---

[^note: Sequencing Depth (Độ sâu giải trình tự): Tổng lượng dữ liệu bazơ (Gb/Gbp) hoặc số triệu bản đọc (Million paired-end reads - M reads) thu được cho mỗi mẫu.]

Thành công của một dự án Shotgun Metagenomics phụ thuộc quyết định vào khâu thiết kế thí nghiệm, kiểm soát sai lệch trong khâu tiền phân tích và tính toán độ sâu giải trình tự tương thích với câu hỏi nghiên cứu.

### 1. Thu mẫu và Tách chiết DNA (DNA Extraction)

- **Đồng nhất hóa và Phá vỡ màng tế bào (Cell Lysis):** Quần xã vi sinh vật bao gồm nhiều nhóm có cấu trúc thành tế bào rất cứng (vi khuẩn Gram dương, bào tử, nấm men). Phương pháp phá vỡ cơ học bằng bi lắc (Bead Beating) kết hợp hóa chất (enzymatic/chemical lysis) là tiêu chuẩn vàng để tránh thiên lệch (bias) chỉ thu được vi khuẩn Gram âm dễ vỡ màng.
- **Mẫu đối chứng âm và dương (Controls):** Luôn đưa vào mẫu đối chứng âm tách chiết (Extraction Blank / Negative Control) để phát hiện DNA nhiễm từ hóa chất phòng thí nghiệm (Kitome / Splashome), và mẫu chuẩn vi sinh vật nhân tạo (Mock Community / Positive Control) như ZymoBIOMICS Microbial Community Standard nhằm đánh giá độ chính xác của toàn bộ quy trình.
- **Độ tinh sạch của DNA:** Tỷ lệ $A_{260}/A_{280} \approx 1.8 - 2.0$ và $A_{260}/A_{230} > 2.0$ (đo bằng NanoDrop/Qubit) để đảm bảo không bị lẫn muối chaotropic hay phenol/ethanol ức chế phản ứng chuẩn bị thư viện.

---

### 2. Ước tính Độ sâu Giải trình tự (Sequencing Depth)

Độ sâu giải trình tự cần thiết phụ thuộc vào 3 yếu tố cốt lõi:
1. **Độ phức tạp sinh thái của mẫu (Community Complexity / Alpha Diversity):** Mẫu đất nông nghiệp hoặc trầm tích biển có độ phong phú loài cao hơn gấp nhiều lần so với mẫu đường ruột người hay nước hồ chua cực hạn.
2. **Tỷ lệ nhiễm DNA vật chủ (Host DNA Contamination):** Các mẫu sinh thiết mô, dịch rửa phế quản, hoặc nước bọt có thể chứa từ 70% đến 99% DNA vật chủ. Nếu không áp dụng các biện pháp loại bỏ tế bào vật chủ trước khi tách chiết (Host depletion kits), bạn sẽ cần tăng độ sâu giải trình tự lên gấp nhiều lần để thu đủ tín hiệu của vi sinh vật.
3. **Mục tiêu nghiên cứu (Profiling vs. Assembly/MAGs):**

| Mục tiêu nghiên cứu | Mẫu đường ruột người (Human Gut) | Mẫu đất / Trầm tích (Soil / Sediment) | Mẫu dịch cơ thể / Sinh thiết (Tissue / Biofluid) |
| :--- | :--- | :--- | :--- |
| **Định danh phân loại & Chức năng cơ bản (Profiling)** | 2 – 5 Gb (~10 – 20M reads) | 5 – 10 Gb (~20 – 50M reads) | 10 – 20 Gb (phụ thuộc tỷ lệ host) |
| **Phân tích biến thể chủng & Chú giải sâu (Strain profiling)** | 5 – 10 Gb (~20 – 40M reads) | 10 – 20 Gb (~50 – 100M reads) | > 20 Gb |
| **Lắp ráp de novo & Phục hồi MAGs chất lượng cao** | 10 – 20 Gb (~50 – 100M reads) | 20 – 50+ Gb (> 100M reads) | Rất khó khả thi nếu không loại host |

---

### 3. Lựa chọn Công nghệ Giải trình tự

- **Short-read NGS (Illumina NovaSeq X Plus / NextSeq / DNBSEQ-T7):** Đem lại sản lượng dữ liệu khổng lồ với chi phí thấp nhất trên mỗi Gbp, độ chính xác đơn bazơ cực cao (> 99.9% / Q30). Rất thích hợp cho phân tích định danh phân loại, định lượng hàm lượng gen và profiling chức năng.
- **Long-read TGS (PacBio HiFi / Oxford Nanopore ONT):** Đọc được các đoạn phân tử đơn lẻ dài hàng chục kb, dễ dàng vượt qua các vùng lặp lại phức tạp, operon rRNA, và các yếu tố di truyền vận động (MGEs/Plasmids), giúp lắp ráp các bộ gen MAGs vi sinh vật hoàn chỉnh dạng vòng tròn (Circularized Complete Genomes).
- **Chiến lược lai ghép (Hybrid Sequencing):** Kết hợp độ chính xác cao của short-reads để sửa lỗi (polishing) với cấu trúc contig dài của long-reads.
