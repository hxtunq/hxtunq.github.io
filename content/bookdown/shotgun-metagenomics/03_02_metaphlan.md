---
id: "shotgun-metaphlan"
bookId: "shotgun-metagenomics"
parentId: "shotgun-taxonomic-profiling"
title: "3.2 Phương pháp Marker Genes: MetaPhlAn 4"
order: 3.2
---

[^note: Clade-specific Marker Genes: Các gen chỉ xuất hiện duy nhất ở một nhóm đơn vị phân loại (clade) nhất định và không bao giờ xuất hiện ở bất kỳ nhóm sinh vật nào khác bên ngoài clade đó.]

### 1. Nguyên lý và Ưu thế của MetaPhlAn 4

**MetaPhlAn 4** (Metagenomic Phylogenetic Analysis) áp dụng một triết lý phân tích hoàn toàn khác biệt so với Kraken2:
- **Cơ sở dữ liệu Marker Genes khổng lồ:** MetaPhlAn 4 tích hợp hơn 5.1 triệu gen chỉ thị đặc hiệu được trích xuất từ gần 1 triệu hệ gen vi sinh vật (bao gồm cả các loài đã được nuôi cấy và các bộ gen MAGs chưa từng được định danh trước đây trong cơ sở dữ liệu SGB - Species-level Genome Bins).
- **Chuẩn hóa kích thước hệ gen (Genome Size Normalization):** Số lượng bản đọc căn chỉnh vào mỗi gen chỉ thị được chuẩn hóa theo độ dài gen và kích thước trung bình của hệ gen loài đó. Do đó, giá trị đầu ra của MetaPhlAn 4 là **độ phong phú tương đối thực tế của tế bào** (relative cell abundance / fractional abundance, tính theo %) thay vì chỉ là tỷ lệ đọc thuần túy.
- **Độ đặc hiệu cực cao:** Hầu như loại bỏ triệt để hiện tượng dương tính giả (false positive rate gần bằng 0) do các gen chỉ thị đã được lọc bỏ toàn bộ các vùng lặp hoặc tương đồng liên loài.

---

### 2. Thực thi MetaPhlAn 4

```bash
mkdir -p 04_taxonomic_metaphlan 04_taxonomic_metaphlan/bowtie2_out

# Chạy MetaPhlAn 4 cho mẫu paired-end
metaphlan \
  03_dehosted_reads/SampleA_microbial_R1.fastq.gz,03_dehosted_reads/SampleA_microbial_R2.fastq.gz \
  --input_type fastq \
  --bowtie2out 04_taxonomic_metaphlan/bowtie2_out/SampleA.bowtie2.bz2 \
  --nproc 16 \
  --output_file 04_taxonomic_metaphlan/SampleA_profile.tsv
```

*Cấu trúc kết quả `SampleA_profile.tsv`:*
Bảng kết quả bao gồm tên dòng phân loại phân tầng đầy đủ (`clade_name`) từ Kingdom tới Species/Strain, mã định danh `clade_taxid`, và tỷ lệ phần trăm phong phú tương đối (`relative_abundance` tổng bằng 100%):

```text
#clade_name	clade_taxid	relative_abundance	additional_levels
k__Bacteria	2	100.0	
k__Bacteria|p__Bacteroidota	976	62.45	
k__Bacteria|p__Bacteroidota|c__Bacteroidia	200643	62.45	
k__Bacteria|p__Bacteroidota|c__Bacteroidia|o__Bacteroidales	171549	62.45	
k__Bacteria|p__Bacteroidota|c__Bacteroidia|o__Bacteroidales|f__Bacteroidaceae	815	54.12	
k__Bacteria|p__Bacteroidota|c__Bacteroidia|o__Bacteroidales|f__Bacteroidaceae|g__Bacteroides	816	54.12	
k__Bacteria|p__Bacteroidota|c__Bacteroidia|o__Bacteroidales|f__Bacteroidaceae|g__Bacteroides|s__Bacteroides_uniformis	820	31.85	t__SGB1836
```

---

### 3. Hợp nhất bảng mẫu và Trích xuất cấp độ phân loại

Sau khi chạy xong tất cả các mẫu trong nghiên cứu, sử dụng script tiện ích của MetaPhlAn để ghép nối thành một bảng dữ liệu hợp nhất:

```bash
# Hợp nhất tất cả các bảng hồ sơ đơn lẻ
merge_metaphlan_tables.py \
  04_taxonomic_metaphlan/*_profile.tsv \
  > 04_taxonomic_metaphlan/merged_metaphlan_profiles.tsv

# Trích xuất riêng bảng độ phong phú ở cấp Loài (Species)
grep -E "s__|clade_name" 04_taxonomic_metaphlan/merged_metaphlan_profiles.tsv \
  | grep -v "t__" \
  | sed 's/^.*s__//' \
  > 04_taxonomic_metaphlan/metaphlan_species_only.tsv
```

---

### 4. So sánh: Khi nào dùng Kraken2/Bracken vs. MetaPhlAn 4?

- **Chọn Kraken2 / Bracken khi:** Bạn cần tốc độ phân loại tối đa trên các bộ dữ liệu khổng lồ (TB data), muốn tận dụng tối đa $100\%$ các bản đọc để đánh giá sinh khối, hoặc nghiên cứu các vi sinh vật nhân thực (nấm, tảo, ký sinh trùng) và virus/phage.
- **Chọn MetaPhlAn 4 khi:** Bạn cần độ chính xác cao nhất (publication standard), nghiên cứu vi sinh vật đường ruột người/động vật, muốn định lượng chính xác độ phong phú tương đối ở cấp loài/chủng và chuẩn bị đầu vào trực tiếp cho công cụ phân tích chức năng HUMAnN 3.0.
