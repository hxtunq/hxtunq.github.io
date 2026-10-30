---
id: "shotgun-host-depletion"
bookId: "shotgun-metagenomics"
parentId: "shotgun-quality-control"
title: "2.2 Loại bỏ trình tự vật chủ (Host Depletion)"
order: 2.2
---

[^note: Host DNA Contamination: Các đoạn đọc bắt nguồn từ hệ gen nhân thực của vật chủ (người, chuột, cây trồng, vật nuôi...) bị giải trình tự lẫn cùng DNA vi sinh vật.]

### 1. Tầm quan trọng của việc Loại bỏ DNA Vật chủ

Trong nghiên cứu hệ vi sinh vật trên người (Human Microbiome) hoặc các sinh vật chủ khác:
- Các mẫu như mô sinh thiết ruột, nước bọt, phết cổ tử cung hoặc đờm có thể chứa đến $90\% - 99\%$ bản đọc thuộc về hệ gen người.
- Nếu không loại bỏ các bản đọc này, chúng có thể dẫn đến hiện tượng dương tính giả (false positives) trong các phân tích định danh phân loại, làm lãng phí tài nguyên tính toán khi lắp ráp metagenome và gây vi phạm các quy định về bảo mật dữ liệu di truyền cá nhân (GDPR / HIPAA).

---

### 2. Xây dựng Index và Lọc trình tự vật chủ bằng Bowtie2

Quy trình sử dụng **Bowtie2** để căn chỉnh (mapping) các bản đọc vào hệ gen tham chiếu của vật chủ (ví dụ: `GRCh38` đối với người), sau đó chỉ giữ lại những bản đọc **không ánh xạ** (unmapped reads):

```bash
# 1. Tải hệ gen tham chiếu người GRCh38 và xây dựng chỉ mục (index)
mkdir -p ref_host
cd ref_host
wget https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/000/001/405/GCA_000001405.15_GRCh38/seqs_for_alignment_pipelines.ucsc_ids/GCA_000001405.15_GRCh38_no_alt_analysis_set.fna.gz
gunzip GCA_000001405.15_GRCh38_no_alt_analysis_set.fna.gz

# Tạo chỉ mục Bowtie2 (hoặc tải trực tiếp bộ pre-built index từ AWS/NCBI)
bowtie2-build --threads 16 GCA_000001405.15_GRCh38_no_alt_analysis_set.fna GRCh38_bt2_index
cd ..
```

Thực thi lọc bỏ host và trích xuất unmapped reads:

```bash
mkdir -p 03_dehosted_reads

bowtie2 \
  -x ref_host/GRCh38_bt2_index \
  -1 02_trimmed_reads/SampleA_clean_R1.fastq.gz \
  -2 02_trimmed_reads/SampleA_clean_R2.fastq.gz \
  --very-sensitive-local \
  --un-conc-gz 03_dehosted_reads/SampleA_microbial_R%.fastq.gz \
  --threads 16 \
  -S /dev/null

# Kết quả đầu ra:
# 03_dehosted_reads/SampleA_microbial_R1.fastq.gz
# 03_dehosted_reads/SampleA_microbial_R2.fastq.gz
```

*Giải thích các tham số:*
- `--very-sensitive-local`: Thiết lập độ nhạy cao nhất để phát hiện cả các đoạn căn chỉnh cục bộ ngắn của vật chủ.
- `--un-conc-gz`: Chỉ ghi lại các cặp bản đọc (paired-end reads) đồng thời không ánh xạ vào hệ gen vật chủ ở định dạng nén `.fastq.gz`.
- `-S /dev/null`: Chuyển hướng file SAM đầu ra vào `/dev/null` để tiết kiệm dung lượng ổ cứng.

---

### 3. Quy trình tự động hóa với KneadData

**`KneadData`** (từ nhóm nghiên cứu Huttenhower Lab, Harvard T.H. Chan School of Public Health) là một công cụ tích hợp sẵn `Trimmomatic/fastp`, `Bowtie2`, và các thuật toán kiểm tra tandem repeat (TRF) vào một dòng lệnh duy nhất:

```bash
# Cài đặt qua Conda
conda install -c bioconda kneaddata

# Chạy KneadData
kneaddata \
  --input1 raw_reads/SampleA_R1.fastq.gz \
  --input2 raw_reads/SampleA_R2.fastq.gz \
  --reference-db ref_host/GRCh38_bt2_index \
  --output 03_kneaddata_out/SampleA \
  --threads 16 \
  --fastqc fastqc \
  --trimmomatic /path/to/trimmomatic/ \
  --trimmomatic-options "SLIDINGWINDOW:4:20 MINLEN:50"

# Tổng hợp bảng số lượng đọc qua từng bước lọc
kneaddata_read_count_table \
  --input 03_kneaddata_out/ \
  --output 03_kneaddata_out/kneaddata_read_counts.tsv
```

Bảng `kneaddata_read_counts.tsv` sẽ cung cấp chi tiết số lượng reads ban đầu, số reads bị loại do chất lượng kém, số reads bị loại do thuộc về vật chủ, và số reads vi sinh vật sạch cuối cùng sẵn sàng cho phân tích.
