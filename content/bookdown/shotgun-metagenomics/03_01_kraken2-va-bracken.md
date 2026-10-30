---
id: "shotgun-kraken2-bracken"
bookId: "shotgun-metagenomics"
parentId: "shotgun-taxonomic-profiling"
title: "3.1 Phương pháp K-mer: Kraken2 và Bracken"
order: 3.1
---

[^note: Lowest Common Ancestor (LCA): Thuật toán gán đơn vị phân loại cho bản đọc tại nút phân nhánh chung thấp nhất trên cây phả hệ khi bản đọc đó chứa các k-mer trùng khớp với nhiều loài khác nhau.]

### 1. Nguyên lý hoạt động của Kraken2

**Kraken2** chia mỗi bản đọc (read) thành các chuỗi $k$-mer (thường $k=35$) và tra cứu trong cơ sở dữ liệu đã được nén bằng bảng băm Compact Hash Table:
- Mỗi $k$-mer được gán một TaxID tương ứng.
- Nếu một $k$-mer xuất hiện ở nhiều loài trong cùng một chi hoặc họ (vùng bảo tồn), nó sẽ được gán TaxID của tổ tiên chung gần nhất (LCA).
- Kraken2 tính toán đường đi có trọng số cao nhất trên cây phân loại của NCBI để đưa ra gán phân loại cuối cùng cho toàn bộ read.

**Hạn chế của Kraken2 thuần túy:** Do các vùng bảo tồn được gán ở cấp cao hơn (Chi, Họ, Bộ), một tỷ lệ lớn bản đọc bị giữ lại ở các cấp phân loại cao thay vì rơi vào cấp Loài (Species). Điều này dẫn đến sự sai lệch nghiêm trọng nếu tính trực tiếp độ phong phú tương đối ở cấp loài từ báo cáo của Kraken2.

---

### 2. Tái ước lượng Bayesian với Bracken

**Bracken** (Bayesian Reestimation of Abundance with Kraken) giải quyết triệt để vấn đề trên bằng cách sử dụng mô hình xác suất Bayes kết hợp với cơ sở dữ liệu phân bố $k$-mer lý thuyết của các hệ gen tham chiếu:
- Bracken tái phân phối các bản đọc ở cấp Chi/Họ/Bộ xuống các loài con cụ thể dựa trên xác suất tương đối của các bản đọc đã được gán đơn loài.
- Cung cấp bảng ước lượng số lượng bản đọc thực tế (estimated read counts) và tỷ lệ phần trăm chính xác ở cấp độ phân loại mong muốn (Domain, Phylum, Class, Order, Family, Genus, Species).

---

### 3. Thực thi Kraken2 và Bracken từng bước

#### Bước 1: Chạy phân loại với Kraken2

```bash
mkdir -p 04_taxonomic_kraken

# Thực thi Kraken2 với cơ sở dữ liệu Standard hoặc PlusPF
kraken2 \
  --db /data/databases/kraken2_standard \
  --threads 16 \
  --paired \
  --confidence 0.1 \
  --report 04_taxonomic_kraken/SampleA_kraken2.report \
  --output 04_taxonomic_kraken/SampleA_kraken2.out \
  03_dehosted_reads/SampleA_microbial_R1.fastq.gz \
  03_dehosted_reads/SampleA_microbial_R2.fastq.gz
```

*Tham số `--confidence 0.1`:* Đặt ngưỡng tin cậy tối thiểu 10% các k-mer hợp lệ phải cùng ủng hộ một nhánh phân loại, giúp giảm đáng kể tỷ lệ gán sai (false positives).

#### Bước 2: Chạy tái ước lượng với Bracken ở cấp loài (Species - S)

```bash
bracken \
  -d /data/databases/kraken2_standard \
  -i 04_taxonomic_kraken/SampleA_kraken2.report \
  -o 04_taxonomic_kraken/SampleA_bracken_species.tsv \
  -w 04_taxonomic_kraken/SampleA_bracken_species.report \
  -r 150 \
  -l S \
  -t 10
```

*Tham số:*
- `-r 150`: Độ dài trung bình của bản đọc (150 bp).
- `-l S`: Cấp độ phân loại cần ước lượng (`S` cho Species, `G` cho Genus, `F` cho Family).
- `-t 10`: Ngưỡng số lượng read tối thiểu để giữ lại đơn vị phân loại (loại bỏ nhiễu).

---

### 4. Tổng hợp bảng phân loại cho nhiều mẫu với KrakenTools

Sau khi chạy cho tất cả các mẫu, ta sử dụng bộ công cụ **KrakenTools** (`combine_bracken_outputs.py`) để tạo ma trận phong phú loài tổng thể:

```bash
python combine_bracken_outputs.py \
  --files 04_taxonomic_kraken/*_bracken_species.tsv \
  --output 04_taxonomic_kraken/combined_species_abundance_matrix.tsv
```

Ma trận đầu ra này có thể trực tiếp nạp vào R (`phyloseq` hoặc `vegan`) để thực hiện các phân tích đa dạng sinh học tiếp theo.
