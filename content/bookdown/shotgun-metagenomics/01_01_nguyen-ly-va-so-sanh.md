---
id: "shotgun-principles-vs-16s"
bookId: "shotgun-metagenomics"
parentId: "shotgun-metagenomics-overview"
title: "1.1 Nguyên lý Shotgun & So sánh với 16S rRNA Amplicon"
order: 1.1
---

[^note: Shotgun Metagenomics: Kỹ thuật giải trình tự ngẫu nhiên toàn bộ hệ gen của quần xã vi sinh vật không qua bước PCR khuếch đại gen chỉ thị.]

### 1. Nguyên lý Kỹ thuật Shotgun Metagenomics

Thuật ngữ "Shotgun" (bắn đạn ghém) bắt nguồn từ phương pháp giải trình tự hệ gen ngẫu nhiên được tiên phong bởi Frederick Sanger và Craig Venter. Trong nghiên cứu metagenomics:
1. **Phân lập DNA tổng số (Total Community DNA):** Toàn bộ DNA từ mẫu môi trường (đất, nước biển, phân, sinh thiết mô...) được chiết xuất đồng thời.
2. **Cắt đoạn ngẫu nhiên (Fragmentation):** Các chuỗi DNA dài được cắt nhỏ ngẫu nhiên thành các đoạn ngắn (khoảng 300 - 500 bp đối với Short-read NGS như Illumina, hoặc giữ nguyên độ dài vài chục kb đối với Long-read TGS như PacBio/Nanopore).
3. **Tạo thư viện & Giải trình tự:** Gắn adapter, chỉ số nhận diện (barcodes/indexes) và đưa vào máy giải trình tự để tạo ra hàng triệu đến hàng tỷ bản đọc (reads).
4. **Phân tích Tin sinh học:** Dữ liệu FASTQ thô được ánh xạ trực tiếp tới cơ sở dữ liệu tham chiếu (Reference-based profiling) hoặc được ghép nối de novo thành các contig dài (De novo assembly).

[^note: 16S Amplicon: Sử dụng mồi phổ quát (universal primers) khuếch đại vùng siêu biến (V1-V9) của gen 16S rRNA ở vi khuẩn và vi khuẩn cổ.]

---

### 2. So sánh Toàn diện: Shotgun Metagenomics vs. 16S rRNA Amplicon

Bảng dưới đây tổng hợp các tiêu chí cốt lõi giữa hai phương pháp tiếp cận phổ biến nhất hiện nay:

| Tiêu chí | 16S rRNA Amplicon Sequencing | Shotgun Metagenomics |
| :--- | :--- | :--- |
| **Mục tiêu giải trình tự** | Vùng siêu biến gen 16S rRNA (thường là V3-V4 hoặc V4) | Toàn bộ hệ gen của mọi sinh vật trong mẫu |
| **Đối tượng sinh học bao phủ** | Chỉ vi khuẩn (Bacteria) và Cổ khuẩn (Archaea) | Vi khuẩn, Cổ khuẩn, Virus/Phage, Nấm, Động vật nguyên sinh và Ký sinh trùng |
| **Độ phân giải phân loại** | Thường chỉ dừng lại ở cấp Chi (Genus) hoặc Họ (Family) | Đạt cấp Loài (Species) và biến thể Chủng (Strain-level resolution) |
| **Phân tích chức năng gen** | Dự đoán gián tiếp từ cây phát sinh (PICRUSt2, Tax4Fun2) với độ tin cậy hạn chế | Chú giải trực tiếp các gen thực tế hiện diện (Functional Profiling & Metabolic Pathways) |
| **Lắp ráp hệ gen mới (MAGs)** | Không thể thực hiện | Phục hồi hoàn chỉnh các hệ gen chưa từng nuôi cấy (MAGs) |
| **Sai lệch PCR (PCR bias)** | Rất cao (do tính tương thích của cặp mồi và số bản sao 16S khác nhau giữa các loài) | Rất thấp (hầu như không bị bias do mồi, phản ánh tỷ lệ tự nhiên tốt hơn) |
| **Nhiễm DNA vật chủ (Host DNA)** | Hầu như không ảnh hưởng (mồi không bắt cặp với DNA nhân thực của vật chủ) | Rất nhạy cảm (mẫu mô/máu có thể chứa > 90% DNA vật chủ, đòi hỏi chi phí giải trình tự cao) |
| **Chi phí & Yêu cầu tính toán** | Thấp, dễ xử lý trên máy tính cá nhân | Cao hơn, đòi hỏi hệ thống máy chủ tính toán hiệu năng cao (HPC/Cloud) |

---

### 3. Khi nào nên lựa chọn Shotgun Metagenomics?

Bạn nên ưu tiên sử dụng Shotgun Metagenomics khi:
- Cần khảo sát tương tác đa giới (Inter-kingdom interactions) bao gồm vi khuẩn, thực khuẩn thể (phage), virus và vi nấm.
- Cần xác định chính xác các chủng vi sinh vật cụ thể, theo dõi dịch tễ học và các biến thể đột biến gen liên quan đến độc lực hoặc tính trạng mong muốn.
- Cần phân tích trực tiếp mạng lưới gen kháng kháng sinh (Resistome), các cụm gen sinh tổng hợp chất chuyển hóa thứ cấp (BGCs), hoặc enzyme phân giải sinh học (CAZymes).
- Muốn khám phá các dòng vi sinh vật mới thông qua việc phục hồi các bộ gen MAGs chất lượng cao.
