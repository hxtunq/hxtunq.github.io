---
id: "shotgun-binning-checkm"
bookId: "shotgun-metagenomics"
parentId: "shotgun-assembly-binning"
title: "5.2 Phân nhóm Contig (Binning) & Đánh giá MAGs bằng CheckM"
order: 5.2
---

[^note: Genome Binning: Quá trình gom nhóm các đoạn contig/scaffold lắp ráp có cùng nguồn gốc từ một loài hoặc chủng vi sinh vật cụ thể thành một cụm hệ gen duy nhất gọi là MAG (Metagenome-Assembled Genome).]

### 1. Nguyên lý Gom cụm Hệ gen (Binning)

Các thuật toán gom nhóm hiện đại tích hợp hai đặc tính sinh học cốt lõi:
1. **Tần số Oligonucleotide 4 ký tự (Tetranucleotide Frequency - TNF):** Mỗi hệ gen vi sinh vật có một "chữ ký" tần số tổ hợp 4 nucleotide đặc trưng do áp lực tiến hóa và enzyme sửa chữa DNA riêng.
2. **Độ sâu Bao phủ Vi sai qua nhiều mẫu (Differential Coverage Depth):** Các contig thuộc cùng một tế bào vi khuẩn sẽ có sự đồng biến thiên về độ sâu bao phủ (coverage) tỷ lệ thuận qua các mẫu sinh học khác nhau.

---

### 2. Quy trình Binning Thực chiến: Ánh xạ và Chạy MetaBAT2

#### Bước 1: Ánh xạ reads ngược lại contig để tính độ sâu bao phủ

```bash
mkdir -p 07_binning/mapping

# 1. Tạo chỉ mục Bowtie2 cho tập contig
bowtie2-build 06_assembly_megahit/SampleA/final.contigs.fa 07_binning/mapping/contigs_idx

# 2. Căn chỉnh reads vào contigs
bowtie2 \
  -x 07_binning/mapping/contigs_idx \
  -1 03_dehosted_reads/SampleA_microbial_R1.fastq.gz \
  -2 03_dehosted_reads/SampleA_microbial_R2.fastq.gz \
  --threads 16 | samtools sort -@ 8 -o 07_binning/mapping/SampleA.sorted.bam -

# 3. Tạo index cho file BAM
samtools index 07_binning/mapping/SampleA.sorted.bam
```

#### Bước 2: Tính bảng độ sâu bao phủ (Depth File) và Chạy MetaBAT2

```bash
# Sử dụng công cụ jgi_summarize_bam_contig_depths đi kèm MetaBAT2
jgi_summarize_bam_contig_depths \
  --outputDepth 07_binning/depth.txt \
  07_binning/mapping/*.sorted.bam

# Thực thi phân nhóm MetaBAT2
mkdir -p 07_binning/metabat2_bins

metabat2 \
  -i 06_assembly_megahit/SampleA/final.contigs.fa \
  -a 07_binning/depth.txt \
  -o 07_binning/metabat2_bins/bin \
  -m 1500 \
  --numThreads 16
```

---

### 3. Tinh chế Tổ hợp Binning với DAS Tool

Để đạt được số lượng và chất lượng MAGs tối ưu, thông thường ta chạy song song 3 công cụ binning (**MetaBAT2**, **MaxBin2**, **CONCOCT**) và sử dụng **DAS Tool** để chọn lọc phần giao thông minh nhất:

```bash
DAS_Tool \
  -i metabat2_scaffolds2bin.tsv,maxbin2_scaffolds2bin.tsv,concoct_scaffolds2bin.tsv \
  -l metabat,maxbin,concoct \
  -c 06_assembly_megahit/SampleA/final.contigs.fa \
  -o 07_binning/dastool_out/SampleA \
  --write_bins \
  -t 16
```

---

### 4. Đánh giá Chất lượng MAGs theo chuẩn MIMAGs với CheckM2

Tiêu chuẩn quốc tế **MIMAGs (Minimum Information about a Metagenome-Assembled Genome)** phân loại MAGs dựa trên hai chỉ số:
- **Độ đầy đủ (Completeness - C):** Tỷ lệ % các gen đơn bản sao bảo tồn (Single-Copy Core Genes - SCGs) được phát hiện trong MAG.
- **Độ nhiễm bẩn (Contamination - M):** Tỷ lệ % các gen đơn bản sao bị nhân đôi hoặc thừa trong MAG.

| Phân hạng MAG | Độ đầy đủ (Completeness) | Độ nhiễm bẩn (Contamination) | Tiêu chí bổ sung |
| :--- | :--- | :--- | :--- |
| **High-quality (HQ)** | $> 90\%$ | $< 5\%$ | Có đầy đủ 5S, 16S, 23S rRNA và $\ge 18$ tRNA |
| **Medium-quality (MQ)** | $\ge 50\%$ | $< 10\%$ | Đạt chất lượng nghiên cứu thông thường |
| **Low-quality (LQ)** | $< 50\%$ | $< 10\%$ | Loại bỏ khỏi phân tích |

#### Chạy CheckM2 (Ứng dụng Machine Learning thế hệ mới)

```bash
mkdir -p 08_checkm2_qc

checkm2 predict \
  --threads 16 \
  --input 07_binning/dastool_out/SampleA_DASTool_bins/ \
  -x fa \
  --output-directory 08_checkm2_qc/SampleA_eval
```

Tệp `quality_report.tsv` sẽ xuất đầy đủ bảng xếp hạng `Completeness`, `Contamination`, kích thước hệ gen và số lượng contig của từng MAG.
