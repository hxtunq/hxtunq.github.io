---
id: "shotgun-amr-cazy"
bookId: "shotgun-metagenomics"
parentId: "shotgun-functional-profiling"
title: "4.2 Chú giải gen kháng kháng sinh (AMR) & Enzyme CAZymes"
order: 4.2
---

[^note: Resistome: Toàn bộ tập hợp các gen kháng kháng sinh (Antibiotic Resistance Genes - ARGs) và các yếu tố tiền kháng hiện diện trong một mẫu metagenome.]

Bên cạnh các con đường chuyển hóa năng lượng và trao đổi chất cơ bản, hai nhóm chức năng chuyên biệt nhận được sự quan tâm đặc biệt trong các nghiên cứu vi sinh tễ học và dinh dưỡng học là:
1. **Hệ gen đề kháng kháng sinh (Resistome / ARGs)**.
2. **Hệ enzyme hoạt tính carbohydrate (CAZymes)**.

---

### 1. Phân tích Gen kháng kháng sinh (ARGs) với RGI & CARD

**CARD (Comprehensive Antibiotic Resistance Database)** là cơ sở dữ liệu curated chất lượng cao nhất về các cơ chế kháng thuốc (bơm tống thuốc, biến đổi đích tác động, enzyme phân hủy kháng sinh).

Công cụ **RGI (Resistance Gene Identifier)** cho phép phân tích trực tiếp từ các contig lắp ráp hoặc từ protein dự đoán:

```bash
# Cài đặt qua Bioconda
conda install -c bioconda rgi

# Tải và nạp cơ sở dữ liệu CARD mới nhất
rgi load --card_json /path/to/card.json --local

# Chạy phân tích RGI trên các contig lắp ráp (FASTA)
rgi main \
  --input_sequence 06_assembly/SampleA_megahit_final_contigs.fa \
  --output_file 05_functional_amr/SampleA_CARD_AMR \
  --input_type contig \
  --alignment_tool diamond \
  --clean \
  --num_threads 16 \
  --include_loose
```

*Phân loại mức độ tương đồng của RGI:*
- **Perfect:** Khớp 100% không sai khác với biến thể đã được chứng minh trong lâm sàng.
- **Strict:** Khớp với mô hình sinh học phân tử (protein homolog model hoặc SNP model) vượt qua ngưỡng bitscore xác thực.
- **Loose:** Các gen tương đồng xa, hữu ích trong việc phát hiện các họ gen kháng mới trong môi trường tự nhiên.

#### Phân tích trực tiếp từ Short Reads bằng DeepARG hoặc ARGs-OAP

Nếu không qua bước lắp ráp, ta có thể ánh xạ trực tiếp các bản đọc vào cơ sở dữ liệu ARGs bằng **DeepARG** (ứng dụng Deep Learning) hoặc **ARGs-OAP v3.0** để chuẩn hóa nồng độ theo số bản sao $16\text{S rRNA}$ hoặc số lượng tế bào vi khuẩn.

---

### 2. Chú giải Enzyme Phân giải Carbohydrate (CAZymes) với dbCAN3

Hệ enzyme **CAZymes (Carbohydrate-Active enZymes)** đóng vai trò trung tâm trong quá trình tiêu hóa chất xơ hòa tan trong đường ruột người và chuyển hóa sinh khối thực vật (lignocellulose) trong môi trường đất/nước:
- **GH (Glycoside Hydrolases):** Thủy phân liên kết glycosidic.
- **GT (GlycosylTransferases):** Xúc tác hình thành liên kết đường.
- **PL (Polysaccharide Lyases):** Cắt mạch polysaccharide không qua thủy phân.
- **CE (Carbohydrate Esterases):** Cắt liên kết ester của đường.
- **CBM (Carbohydrate-Binding Modules):** Miền gắn kết đặc hiệu với cơ chất đường.

Quy trình sử dụng **dbCAN3** kết hợp 3 công cụ độc lập: **HMMER** (tìm kiếm miền bảo tồn dbCAN HMM), **DIAMOND** (so sánh với cơ sở dữ liệu CAZy đã xác thực thực nghiệm), và **dbCAN-sub** (phân nhóm phụ theo cơ chất):

```bash
# Chạy dự đoán khung đọc mở (ORF/Proteins) bằng Prodigal
prodigal \
  -i 06_assembly/SampleA_megahit_final_contigs.fa \
  -a 05_functional_cazy/SampleA_proteins.faa \
  -p meta

# Chạy chú giải dbCAN3
run_dbcan \
  05_functional_cazy/SampleA_proteins.faa \
  protein \
  --out_dir 05_functional_cazy/SampleA_dbcan_results \
  --db_dir /data/databases/dbCAN_v4 \
  --tools all \
  --dia_cpu 16 \
  --hmm_cpu 16
```

Kết quả tổng hợp từ `overview.txt` sẽ cung cấp danh sách các enzyme CAZyme được đồng thuận bởi ít nhất 2 trong 3 công cụ, mang lại độ tin cậy khoa học cao cho các bài báo quốc tế.
