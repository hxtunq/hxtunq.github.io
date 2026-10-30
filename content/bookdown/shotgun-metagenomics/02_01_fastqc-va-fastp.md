---
id: "shotgun-fastqc-fastp"
bookId: "shotgun-metagenomics"
parentId: "shotgun-quality-control"
title: "2.1 Đánh giá chất lượng và cắt lọc với FastQC & fastp"
order: 2.1
---

[^note: Phred Quality Score (Q score): Thang đo logarit biểu diễn xác suất gọi sai một bazơ: $Q = -10 \log_{10}(P)$. Ví dụ: Q20 tương ứng độ chính xác 99% (tỷ lệ lỗi 1/100), Q30 tương ứng độ chính xác 99.9% (tỷ lệ lỗi 1/1000).]

### 1. Đánh giá Chất lượng Dữ liệu Thô với FastQC

Trước khi tiến hành bất kỳ thao tác xử lý nào, công cụ **FastQC** được sử dụng để kiểm tra phân bố chất lượng:
- **Per base sequence quality:** Điểm Q-score trung bình dọc theo chiều dài bản đọc. Thông thường, chất lượng sẽ giảm dần về phía đuôi $3'$ của read.
- **Per sequence GC content:** Phổ GC của mẫu. Ở metagenomics, biểu đồ này thường có dạng đa đỉnh (multi-modal) do đại diện cho nhiều loài vi sinh vật khác nhau với tỷ lệ %GC đa dạng (khác với mẫu đơn loài dạng phân phối chuẩn hình chuông).
- **Adapter Content:** Tỷ lệ phần trăm các bản đọc bị sót chuỗi adapter của Illumina (như Universal Adapter, Nextera, TruSeq).

```bash
# Tạo thư mục lưu trữ kết quả
mkdir -p 01_qc_raw

# Chạy FastQC cho toàn bộ các file fastq
fastqc -t 8 raw_reads/*_R1.fastq.gz raw_reads/*_R2.fastq.gz -o 01_qc_raw/

# Tổng hợp toàn bộ báo cáo bằng MultiQC
multiqc 01_qc_raw/ -o 01_qc_raw/multiqc_report
```

---

### 2. Cắt lọc Adapter và Base Kém Chất lượng với fastp

**`fastp`** là công cụ tiền xử lý siêu nhanh viết bằng C++, thực hiện đồng thời nhiều chức năng:
1. Tự động nhận diện chuỗi adapter ở đầu $3'$ của paired-end reads mà không cần người dùng nhập thủ công chuỗi adapter.
2. Cắt lọc các base có điểm chất lượng thấp ở cả hai đầu $5'$ và $3'$ bằng thuật toán cửa sổ trượt (sliding window).
3. Sửa chữa các base không khớp (mismatch correction) tại vùng chồng lấn giữa read 1 và read 2.
4. Lọc bỏ các read có độ phức tạp thấp (low complexity sequences, ví dụ chuỗi poly-A/poly-T).
5. Loại bỏ các read sau khi cắt lọc ngắn hơn một ngưỡng xác định (thường là $< 50$ bp).

```bash
# Tạo thư mục chứa dữ liệu sạch
mkdir -p 02_trimmed_reads 02_trimmed_reports

# Thực thi fastp cho cặp paired-end reads
fastp \
  --in1 raw_reads/SampleA_R1.fastq.gz \
  --in2 raw_reads/SampleA_R2.fastq.gz \
  --out1 02_trimmed_reads/SampleA_clean_R1.fastq.gz \
  --out2 02_trimmed_reads/SampleA_clean_R2.fastq.gz \
  --json 02_trimmed_reports/SampleA_fastp.json \
  --html 02_trimmed_reports/SampleA_fastp.html \
  --cut_front \
  --cut_tail \
  --cut_window_size 4 \
  --cut_mean_quality 20 \
  --qualified_quality_phred 20 \
  --unqualified_percent_limit 40 \
  --length_required 50 \
  --correction \
  --thread 16
```

### 3. Tự động hóa xử lý hàng loạt bằng Bash Script

Khi làm việc với hàng chục hoặc hàng trăm mẫu, ta có thể viết vòng lặp xử lý song song:

```bash
#!/usr/bin/env bash
set -euo pipefail

RAW_DIR="raw_reads"
OUT_DIR="02_trimmed_reads"
REPORT_DIR="02_trimmed_reports"
THREADS=8

mkdir -p "${OUT_DIR}" "${REPORT_DIR}"

for r1 in ${RAW_DIR}/*_R1.fastq.gz; do
    sample=$(basename "${r1}" _R1.fastq.gz)
    r2="${RAW_DIR}/${sample}_R2.fastq.gz"
    
    echo "Processing sample: ${sample}"
    fastp \
        --in1 "${r1}" \
        --in2 "${r2}" \
        --out1 "${OUT_DIR}/${sample}_clean_R1.fastq.gz" \
        --out2 "${OUT_DIR}/${sample}_clean_R2.fastq.gz" \
        --html "${REPORT_DIR}/${sample}.html" \
        --json "${REPORT_DIR}/${sample}.json" \
        --cut_front --cut_tail \
        --qualified_quality_phred 20 \
        --length_required 50 \
        --correction \
        --thread "${THREADS}"
done

echo "Tất cả các mẫu đã được tiền xử lý thành công!"
```
