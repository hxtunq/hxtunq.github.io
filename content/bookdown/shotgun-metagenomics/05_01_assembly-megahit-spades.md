---
id: "shotgun-assembly-tools"
bookId: "shotgun-metagenomics"
parentId: "shotgun-assembly-binning"
title: "5.1 Lắp ráp de novo với MEGAHIT và metaSPAdes"
order: 5.1
---

[^note: De Bruijn Graph: Cấu trúc đồ thị có hướng biểu diễn sự chồng lấn liên tiếp của các chuỗi k-mer có độ dài k-1, là xương sống của các thuật toán lắp ráp de novo thế hệ mới.]

### 1. Thách thức đặc thù của Lắp ráp Metagenome

Khác với việc lắp ráp hệ gen của một chủng vi khuẩn thuần khiết đơn lẻ (Isolate genome assembly), việc lắp ráp metagenome đối mặt với những thách thức to lớn:
1. **Độ sâu bao phủ biến thiên cực độ (Uneven Coverage Depth):** Loài chiếm ưu thế có thể đạt độ phủ $1000\times$, trong khi các loài hiếm chỉ đạt $< 2\times$.
2. **Hỗn hợp vi sinh vật đa dạng biến thể chủng (Strain Microdiversity):** Các chủng cùng loài có trình tự hệ gen tương đồng $95\% - 99\%$, tạo ra các cấu trúc phình/bong bóng (bubbles) phức tạp trong đồ thị De Bruijn.
3. **Các vùng lặp lại liên loài (Inter-species Repeats):** Các đoạn gen bảo tồn cao (như operon rRNA, transposon, plasmid) làm rối loạn và đứt gãy đường đi lắp ráp.

---

### 2. So sánh MEGAHIT vs. metaSPAdes

| Tiêu chí | MEGAHIT | metaSPAdes |
| :--- | :--- | :--- |
| **Thuật toán đồ thị** | Succinct de Bruijn Graph (SdBG) | Multi-sized De Bruijn Graph with error removal |
| **Tiêu thụ RAM** | **Rất thấp** (16 - 64 GB cho hàng trăm triệu reads) | **Rất cao** (128 - 512+ GB) |
| **Tốc độ xử lý** | Rất nhanh (phù hợp cho co-assembly dữ liệu lớn) | Chậm hơn |
| **Chất lượng Contig (N50)** | Tốt, contig vừa phải | **Rất cao**, cho contig dài nhất và ít lỗi chắp nối nhất |
| **Mục đích khuyên dùng** | Mẫu đất, trầm tích phức tạp, hoặc ghép đồng thời nhiều mẫu (Co-assembly) | Mẫu đơn lẻ (Individual assembly), mẫu ruột có dung lượng vừa phải |

---

### 3. Thực thi Lắp ráp De Novo

#### Lắp ráp với MEGAHIT

```bash
mkdir -p 06_assembly_megahit

megahit \
  -1 03_dehosted_reads/SampleA_microbial_R1.fastq.gz \
  -2 03_dehosted_reads/SampleA_microbial_R2.fastq.gz \
  -o 06_assembly_megahit/SampleA \
  --k-min 21 \
  --k-max 141 \
  --k-step 12 \
  --min-contig-len 1000 \
  --num-cpu-threads 16
```

*Tệp kết quả chính:* `06_assembly_megahit/SampleA/final.contigs.fa`

#### Lắp ráp với metaSPAdes

```bash
mkdir -p 06_assembly_spades

spades.py \
  --meta \
  -1 03_dehosted_reads/SampleA_microbial_R1.fastq.gz \
  -2 03_dehosted_reads/SampleA_microbial_R2.fastq.gz \
  -o 06_assembly_spades/SampleA \
  -m 250 \
  -t 16
```

*Tệp kết quả chính:* `06_assembly_spades/SampleA/scaffolds.fasta`

---

### 4. Đánh giá chất lượng Lắp ráp với MetaQUAST

Công cụ **MetaQUAST** được sử dụng để tính toán các chỉ số thống kê lắp ráp (N50, L50, Tổng số contig, Contig dài nhất, tỷ lệ %GC):

```bash
metaquast.py \
  06_assembly_megahit/SampleA/final.contigs.fa \
  -o 06_assembly_qc/SampleA_quast \
  --threads 8
```

- **N50:** Độ dài của contig ngắn nhất trong tập hợp các contig dài nhất chiếm ít nhất 50% tổng kích thước lắp ráp. Giá trị N50 càng cao, hệ gen lắp ráp càng liền mạch.
