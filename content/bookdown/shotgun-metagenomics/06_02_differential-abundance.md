---
id: "shotgun-diff-abundance"
bookId: "shotgun-metagenomics"
parentId: "shotgun-statistical-analysis"
title: "6.2 Phân tích độ phong phú vi sinh vật khác biệt (Differential Abundance)"
order: 6.2
---

[^note: Differential Abundance Analysis: Phân tích thống kê nhằm xác định các loài vi sinh vật hoặc các con đường chuyển hóa có sự thay đổi độ phong phú đáng kể giữa các nhóm đối chứng và can thiệp.]

### 1. Thách thức Thống kê trong Dữ liệu Metagenomics

Dữ liệu Shotgun Metagenomics có các đặc tính phức tạp:
1. **Tính chất thành phần (Compositionality):** Tổng độ phong phú bị giới hạn bởi công suất giải trình tự máy móc.
2. **Dữ liệu thưa thớt chứa nhiều số 0 (Zero-inflation):** Rất nhiều loài chỉ hiện diện ở một số ít mẫu do độ sâu giải trình tự chưa đủ hoặc sinh thái đặc thù.
3. **Phân tán quá mức (Overdispersion):** Phương sai lớn hơn rất nhiều so với giá trị trung bình.
4. **Các yếu tố gây nhiễu lâm sàng/môi trường (Confounding variables):** Tuổi, giới tính, chỉ số BMI, chế độ ăn, hoặc kỹ thuật viên lấy mẫu.

Do đó, các kiểm định cổ điển như $t$-test hoặc Mann-Whitney $U$ trên tỷ lệ phần trăm thô thường cho tỷ lệ dương tính giả (FDR) rất cao. Hai công cụ được khuyến cáo sử dụng hiện nay là **ANCOM-BC2** và **MaAsLin2**.

---

### 2. Phân tích với ANCOM-BC2 (Analysis of Compositions of Microbiomes with Bias Correction)

**ANCOM-BC2** ước lượng và hiệu chỉnh hệ số sai lệch lấy mẫu (sampling fraction bias) cho từng mẫu, đồng thời kiểm soát tỷ lệ phát hiện sai (False Discovery Rate - FDR):

```r
library(ANCOMBC)

# Chạy ANCOM-BC2
ancombc_out <- ancombc2(
  data = ps,
  tax_level = "Species",
  fix_formula = "Group + Age + Gender",
  p_adj_method = "holm",
  pseudo_sens = TRUE,
  prv_cut = 0.10, # Giữ lại các loài xuất hiện ở ít nhất 10% số mẫu
  lib_cut = 1000,
  group = "Group",
  struc_zero = TRUE,
  neg_lb = TRUE
)

# Trích xuất bảng kết quả sai khác
res_df <- ancombc_out$res
head(res_df)
```

Các loài có cột `diff_GroupTreatment == TRUE` là các biomarker có sự khác biệt có ý nghĩa thống kê bền vững.

---

### 3. Phân tích với MaAsLin2 (Microbiome Multivariable Association with Linear Models)

**MaAsLin2** áp dụng các mô hình hồi quy tuyến tính tổng quát đa biến, cho phép kiểm soát đồng thời nhiều biến số liên tục và biến số phân loại:

```r
library(Maaslin2)

# Chuẩn bị ma trận đầu vào từ phyloseq
features_df <- as.data.frame(t(otu_table(ps)))
metadata_df <- as.data.frame(sample_data(ps))

# Chạy MaAsLin2
fit_data <- Maaslin2(
  input_data = features_df,
  input_metadata = metadata_df,
  output = "maaslin2_output",
  fixed_effects = c("Group", "Age", "BMI"),
  random_effects = c("Subject_ID"), # Nếu có thiết kế đo lặp lại theo thời gian
  normalization = "TSS",            # Total Sum Scaling
  transform = "LOG",
  analysis_method = "LM",
  min_abundance = 0.001,
  min_prevalence = 0.1,
  plot_scatter = TRUE,
  plot_heatmap = TRUE
)
```

---

### 4. Trực quan hóa Biểu đồ Volcano Plot (Publication-Ready)

```r
# Đọc kết quả từ MaAsLin2
results <- read.delim("maaslin2_output/significant_results.tsv")

# Tạo biểu đồ Volcano Plot
results$Significance <- "Not Significant"
results$Significance[results$qval < 0.05 & results$coef > 0] <- "Tăng ở Nhóm Bệnh (Enriched)"
results$Significance[results$qval < 0.05 & results$coef < 0] <- "Giảm ở Nhóm Bệnh (Depleted)"

ggplot(results, aes(x = coef, y = -log10(qval), color = Significance)) +
  geom_point(alpha = 0.8, size = 2.5) +
  scale_color_manual(values = c("#2b5c8f", "grey70", "#d95f02")) +
  geom_hline(yintercept = -log10(0.05), linetype = "dashed", color = "red") +
  theme_minimal() +
  labs(
    title = "Các loài vi sinh vật sai khác đặc trưng (Volcano Plot)",
    x = "Hệ số tương quan (Effect Size / Log2 Fold Change)",
    y = "-log10 (FDR q-value)"
  )
```

Biểu đồ này giúp trực quan hóa rõ nét những đơn vị phân loại vi sinh vật chủ chốt hoặc các con đường chuyển hóa bị rối loạn trong hệ vi sinh vật của đối tượng nghiên cứu.
