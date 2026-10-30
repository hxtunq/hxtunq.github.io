---
id: "shotgun-humann3"
bookId: "shotgun-metagenomics"
parentId: "shotgun-functional-profiling"
title: "4.1 Khảo sát con đường biến dưỡng với HUMAnN 3.0"
order: 4.1
---

[^note: HUMAnN 3.0: HMP Unified Metabolic Analysis Network 3.0 — Đường dẫn tin sinh học xác định sự hiện diện và độ phong phú của các gia đình gen (UniRef50/90) và con đường biến dưỡng (MetaCyc/KEGG).]

### 1. Kiến trúc phân tích 2 tầng của HUMAnN 3.0

HUMAnN 3.0 sử dụng quy trình tính toán đa cấp linh hoạt và tối ưu hóa tài nguyên:
1. **Tầng 1 - Căn chỉnh Nucleotide cục bộ (Tier 1: Fast Prescreen & Nucleotide Alignment):** 
   - Đầu tiên, HUMAnN gọi MetaPhlAn 4 để xác định danh sách các loài vi sinh vật có mặt trong mẫu.
   - Trích xuất nhanh các hệ gen đại diện tương ứng từ cơ sở dữ liệu **ChocoPhlAn**.
   - Căn chỉnh các bản đọc vào cơ sở dữ liệu hệ gen tùy biến này bằng Bowtie2. Những bản đọc khớp chính xác sẽ được gán trực tiếp vào các gia đình gen (UniRef) của loài đó.
2. **Tầng 2 - Căn chỉnh Dịch mã Protein (Tier 2: Translated Blast Search):**
   - Các bản đọc không ánh xạ ở Tầng 1 sẽ được dịch mã sang 6 khung đọc (6-frame translation) và căn chỉnh đối chiếu với cơ sở dữ liệu protein toàn diện **UniRef90** (hoặc **UniRef50**) bằng công cụ **Diamond BLASTX**.
3. **Tầng 3 - Tái cấu trúc Con đường Chuyển hóa (Pathway Reconstruction):**
   - Dựa trên sự phong phú của các họ gen UniRef, HUMAnN tính toán độ phong phú của con đường (`pathabundance`) và độ bao phủ của con đường (`pathcoverage` từ 0 đến 1) trong cơ sở dữ liệu MetaCyc.

---

### 2. Thực thi HUMAnN 3.0

```bash
mkdir -p 05_functional_humann

# Chạy HUMAnN 3.0 với các cơ sở dữ liệu ChocoPhlAn và UniRef90
humann \
  --input 03_dehosted_reads/SampleA_microbial_R1.fastq.gz \
  --output 05_functional_humann/SampleA \
  --nucleotide-database /data/databases/humann_db/chocophlan \
  --protein-database /data/databases/humann_db/uniref90 \
  --threads 16 \
  --remove-temp-output
```

*Các tệp tin đầu ra chính:*
- `SampleA_genefamilies.tsv`: Số lượng RPK (Reads Per Kilobase) cho từng họ gen UniRef.
- `SampleA_pathabundance.tsv`: Độ phong phú của các con đường chuyển hóa MetaCyc.
- `SampleA_pathcoverage.tsv`: Độ bao phủ (độ tin cậy của sự hiện diện đầy đủ các enzyme trong con đường, giá trị từ 0 đến 1).

---

### 3. Chuẩn hóa và Phân tầng Chức năng (Normalization & Stratification)

Giá trị RPK thô phụ thuộc vào độ sâu giải trình tự của từng mẫu. Cần chuẩn hóa sang đơn vị **CPM (Copies Per Million)** hoặc **Relative Abundance** trước khi so sánh giữa các mẫu:

```bash
# Chuẩn hóa gene families sang CPM
humann_renorm_table \
  --input 05_functional_humann/SampleA/SampleA_genefamilies.tsv \
  --output 05_functional_humann/SampleA/SampleA_genefamilies_cpm.tsv \
  --units cpm

# Chuẩn hóa pathabundance sang Relative Abundance
humann_renorm_table \
  --input 05_functional_humann/SampleA/SampleA_pathabundance.tsv \
  --output 05_functional_humann/SampleA/SampleA_pathabundance_relab.tsv \
  --units relab
```

#### Tách dữ liệu phân tầng (Stratified) và không phân tầng (Unstratified)

HUMAnN cung cấp giá trị tổng hợp của cả cộng đồng (`UNINTEGRATED` / `TOTAL`) và sự đóng góp chi tiết của từng loài vi khuẩn cụ thể (ví dụ: `g__Bacteroides.s__Bacteroides_thetaiotaomicron`):

```bash
# Tách riêng dữ liệu tổng hợp cộng đồng (Unstratified) để phân tích thống kê vĩ mô
humann_split_stratified_table \
  --input 05_functional_humann/SampleA/SampleA_pathabundance_relab.tsv \
  --output 05_functional_humann/SampleA/split_tables/
```

#### Chuyển đổi mã UniRef sang mã sinh hóa quen thuộc (KEGG KO, GO, PFAM, MetaCyc RXN)

```bash
# Chuyển đổi UniRef90 sang KEGG Orthology (KO)
humann_regroup_table \
  --input 05_functional_humann/SampleA/SampleA_genefamilies_cpm.tsv \
  --output 05_functional_humann/SampleA/SampleA_KO_cpm.tsv \
  --groups uniref90_ko

# Gán tên mô tả chi tiết cho từng mã KO
humann_rename_table \
  --input 05_functional_humann/SampleA/SampleA_KO_cpm.tsv \
  --output 05_functional_humann/SampleA/SampleA_KO_names.tsv \
  --names kegg-orthology
```
