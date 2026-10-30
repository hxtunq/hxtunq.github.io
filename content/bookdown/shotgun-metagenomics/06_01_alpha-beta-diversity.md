---
id: "shotgun-diversity-analysis"
bookId: "shotgun-metagenomics"
parentId: "shotgun-statistical-analysis"
title: "6.1 Phân tích đa dạng loài Alpha & Beta Diversity"
order: 6.1
---

[^note: Compositional Data: Dữ liệu thành phần chỉ mang thông tin tương đối (tổng luôn bằng 100% hoặc 1.0), trong đó sự gia tăng giả định của một loài sẽ kéo theo sự sụt giảm nhân tạo của các loài còn lại.]

### 1. Nạp và Chuẩn bị Đối tượng phyloseq trong R

```r
# Cài đặt và nạp các gói phân tích
library(phyloseq)
library(vegan)
library(tidyverse)
library(ggpubr)

# 1. Nạp bảng đếm phong phú loài và metadata
otu_data <- read.delim("combined_species_abundance_matrix.tsv", row.names = 1, check.names = FALSE)
meta_data <- read.csv("metadata.csv", row.names = 1)
taxonomy_table <- read.delim("taxonomy_annotation.tsv", row.names = 1)

# 2. Khởi tạo đối tượng phyloseq
ps <- phyloseq(
  otu_table(as.matrix(otu_data), taxa_are_rows = TRUE),
  sample_data(meta_data),
  tax_table(as.matrix(taxonomy_table))
)

print(ps)
```

---

### 2. Phân tích Đa dạng Alpha (Alpha Diversity)

Chỉ số Alpha Diversity đo lường độ phong phú số lượng loài (Richness) và độ đồng đều phân bố (Evenness) bên trong từng mẫu:
- **Chao1:** Ước tính tổng số loài bao gồm cả các loài hiếm (chỉ dùng với dữ liệu đếm số nguyên - counts).
- **Shannon Index ($H'$):** Đo lường cả độ phong phú và tính đồng đều; nhạy cảm hơn với các loài phong phú trung bình.
- **Simpson Index ($1-D$):** Nhạy cảm với các loài chiếm ưu thế tuyệt đối.

```r
# Tính toán các chỉ số đa dạng
alpha_df <- estimate_richness(ps, measures = c("Observed", "Shannon", "Simpson"))
alpha_df$Group <- sample_data(ps)$Group

# Trực quan hóa và kiểm định thống kê phi tham số Wilcoxon / Kruskal-Wallis
ggplot(alpha_df, aes(x = Group, y = Shannon, fill = Group)) +
  geom_boxplot(outlier.shape = NA, alpha = 0.7, width = 0.5) +
  geom_jitter(width = 0.2, size = 2, alpha = 0.8) +
  stat_compare_means(method = "wilcox.test", label = "p.format") +
  theme_classic() +
  scale_fill_manual(values = c("#2b5c8f", "#d95f02")) +
  labs(title = "Đa dạng loài Shannon Index giữa các nhóm", y = "Chỉ số Shannon (H')", x = "")
```

---

### 3. Phân tích Đa dạng Beta (Beta Diversity)

Beta Diversity đo lường sự khác biệt về cấu trúc thành phần quần xã giữa các cá thể trong các nhóm xử lý:
- **Khoảng cách Bray-Curtis:** Dựa trên độ phong phú tương đối giữa các loài chung.
- **Biến đổi CLR (Centered Log-Ratio) & Khoảng cách Aitchison:** Phương pháp chuẩn mực xử lý dữ liệu compositional trong metagenomics.

```r
# Chuẩn hóa biến đổi CLR
ps_clr <- microbiome::transform(ps, "clr")

# Tính toán khoảng cách Euclidean trên dữ liệu CLR (Khoảng cách Aitchison)
dist_aitchison <- phyloseq::distance(ps_clr, method = "euclidean")

# Phân tích tọa độ chính PCoA
ord_pcoa <- ordinate(ps_clr, method = "PCoA", distance = dist_aitchison)

# Vẽ biểu đồ PCoA Plot với ellipse 95% tin cậy
plot_ordination(ps_clr, ord_pcoa, color = "Group") +
  geom_point(size = 3.5, alpha = 0.85) +
  stat_ellipse(type = "t", level = 0.95, linetype = 2) +
  theme_bw() +
  scale_color_manual(values = c("#2b5c8f", "#d95f02")) +
  labs(title = "PCoA dựa trên khoảng cách Aitchison (Metagenomics CLR)")

# Kiểm định PERMANOVA (adonis2) để đánh giá ý nghĩa thống kê của phân nhóm
metadata_df <- as(sample_data(ps), "data.frame")
permanova_res <- adonis2(dist_aitchison ~ Group + Age + Gender, data = metadata_df, permutations = 999)
print(permanova_res)
```

Kết quả `permanova_res` với $p < 0.05$ và giá trị $R^2$ chứng minh yếu tố nhóm nghiên cứu có tác động thực sự và có ý nghĩa thống kê lên cấu trúc quần xã vi sinh vật.
