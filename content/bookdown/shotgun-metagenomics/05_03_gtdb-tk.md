---
id: "shotgun-gtdbtk"
bookId: "shotgun-metagenomics"
parentId: "shotgun-assembly-binning"
title: "5.3 Định danh phát sinh loài MAGs với GTDB-Tk"
order: 5.3
---

[^note: GTDB (Genome Taxonomy Database): Hệ thống phân loại vi sinh vật dựa trên phát sinh chủng loại bộ gen chuẩn hóa, khắc phục các mâu thuẫn phân loại truyền thống của NCBI.]

### 1. Giới thiệu về GTDB và GTDB-Tk

Trước đây, hệ thống phân loại vi khuẩn và cổ khuẩn của NCBI dựa nhiều vào lịch sử phân lập hình thái và giải trình tự 16S đơn gen, dẫn đến nhiều chi/họ bị đa ngành (polyphyletic).

**Hệ thống phân loại GTDB** đã chuẩn hóa toàn bộ giới vi sinh vật dựa trên:
- 120 gen protein chỉ thị đơn bản sao phổ quát ở Vi khuẩn (`bac120`).
- 53 gen protein chỉ thị đơn bản sao phổ quát ở Cổ khuẩn (`ar53`).
- Thước đo **RED (Relative Evolutionary Divergence)** để thiết lập ranh giới nhất quán cho các bậc phân loại (Phylum, Class, Order, Family, Genus).
- Thước đo **ANI (Average Nucleotide Identity)** với ngưỡng chuẩn hóa $\ge 95\%$ để định danh cấp loài (Species).

**GTDB-Tk** là bộ công cụ dòng lệnh tiêu chuẩn để tự động gán vị trí phân loại học cho các bộ gen MAGs.

---

### 2. Thực thi Phân loại MAGs với GTDB-Tk

```bash
mkdir -p 09_gtdbtk_classify

# Thiết lập biến môi trường trỏ đến cơ sở dữ liệu GTDB-Tk
export GTDBTK_DATA_PATH=/data/databases/gtdbtk_r214_data

# Chạy toàn bộ đường dẫn phân loại tự động (classify_wf)
gtdbtk classify_wf \
  --genome_dir 07_binning/dastool_out/SampleA_DASTool_bins/ \
  --extension fa \
  --out_dir 09_gtdbtk_classify/SampleA \
  --cpus 16 \
  --pplacer_cpus 4
```

*Quy trình thực thi bên trong `classify_wf`:*
1. **Identify:** Sử dụng HMMER3 để tìm kiếm 120 (hoặc 53) gen protein chỉ thị trong mỗi MAG.
2. **Align:** Gióng hàng các chuỗi protein chỉ thị bằng HMMER và nối chuỗi thành một đa căn chỉnh dài (Multiple Sequence Alignment - MSA).
3. **Classify:** Đặt các MAG vào cây phát sinh chủng loại tham chiếu khổng lồ của GTDB bằng công cụ `pplacer`, tính toán giá trị RED và tính chỉ số ANI với các hệ gen tham chiếu gần nhất bằng FastANI.

---

### 3. Đọc và Diễn giải Kết quả Phân loại

Bảng kết quả tổng hợp chính nằm ở:
- `gtdbtk.bac120.summary.tsv` (dành cho Vi khuẩn)
- `gtdbtk.ar53.summary.tsv` (dành cho Cổ khuẩn)

*Các cột quan trọng cần lưu ý:*
- `user_genome`: Tên tệp tin MAG đầu vào (ví dụ: `bin.1.fa`).
- `classification`: Chuỗi phân loại đầy đủ theo chuẩn GTDB (ví dụ: `d__Bacteria;p__Bacteroidota;c__Bacteroidia;o__Bacteroidales;f__Bacteroidaceae;g__Phocaeicola;s__Phocaeicola vulgatus`).
- `fastani_reference`: Mã định danh hệ gen tham chiếu khớp nhất trong cơ sở dữ liệu.
- `fastani_ani`: Giá trị % tương đồng nucleotide trung bình. Nếu $\text{ANI} \ge 95\%$, MAG được xem là thuộc về loài tham chiếu đó. Nếu $\text{ANI} < 95\%$ nhưng được hỗ trợ bởi RED, MAG đại diện cho một **loài mới (Novel Species)** chưa từng được mô tả khoa học!
- `warnings`: Các cảnh báo về thiếu hụt gen chỉ thị hoặc phân loại chưa dứt khoát.
