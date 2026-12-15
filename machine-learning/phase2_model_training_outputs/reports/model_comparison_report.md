# Model Comparison Report

## Overview

This report compares 4 machine learning models trained for distress event prediction:
- Logistic Regression
- Random Forest
- Decision Tree
- Knn

## Performance Comparison Table

| Model               |   Accuracy |   Precision (Class 1) |   Recall (Class 1) |   F1-Score (Class 1) |   ROC-AUC |   PR-AUC |
|:--------------------|-----------:|----------------------:|-------------------:|---------------------:|----------:|---------:|
| Logistic Regression |     0.7998 |                0.0905 |             0.5949 |               0.1571 |    0.7527 |   0.3155 |
| Random Forest       |     0.9673 |                0.4186 |             0.1139 |               0.1791 |    0.7155 |   0.1859 |
| Decision Tree       |     0.7899 |                0.0630 |             0.4114 |               0.1093 |    0.6305 |   0.1173 |
| Knn                 |     0.9683 |                0.0000 |             0.0000 |               0.0000 |    0.5554 |   0.0392 |

## Best Performing Models by Metric

- **Accuracy**: Knn (0.9683)
- **Precision**: Random Forest (0.4186)
- **Recall**: Logistic Regression (0.5949)
- **F1-Score**: Random Forest (0.1791)
- **ROC-AUC**: Logistic Regression (0.7527)
- **PR-AUC**: Logistic Regression (0.3155)

## Key Findings

### Class Imbalance Handling

The dataset has severe class imbalance (96% negative class). Three models use `class_weight='balanced'`:
- Logistic Regression
- Random Forest
- Decision Tree

K-Nearest Neighbors does not support class weights, which may impact its performance on the minority class.

### Evaluation Metrics

- **Precision (Class 1)**: Of predicted distress events, what percentage were actual distress events?
- **Recall (Class 1)**: Of actual distress events, what percentage did we detect?
- **F1-Score (Class 1)**: Harmonic mean of precision and recall
- **ROC-AUC**: Overall discrimination ability across all thresholds
- **PR-AUC**: Performance on imbalanced data (more informative than ROC-AUC for minority class)

## Model Selection Guidance

**No single model is universally superior.** Selection depends on project objectives:

### Option 1: Prioritize Distress Detection (Maximize Recall)
**Recommended Model**: Logistic Regression
- **Recall**: 0.5949 (detects 59.5% of distress events)
- **ROC-AUC**: 0.7527 (best overall discrimination)
- **PR-AUC**: 0.3155 (best performance on minority class)
- **Trade-off**: Higher false alarm rate (18.8% false positive rate)

### Option 2: Prioritize Alert Accuracy (Maximize Precision)
**Recommended Model**: Random Forest
- **F1-Score**: 0.1791 (highest balance of precision and recall)
- **Precision**: 0.4186 (41.9% of alerts are true distress)
- **Trade-off**: Lower detection rate (11.4% recall)

### Decision Framework

**Choose based on clinical priorities:**

| Priority | Model | Rationale |
|----------|-------|-----------|
| Detect maximum distress events | Logistic Regression | 59.5% recall, best PR-AUC |
| Minimize caregiver alert fatigue | Random Forest | 41.9% precision, highest F1 |
| Interpretable decision rules | Decision Tree | Transparent logic (lower performance) |

### Important Considerations

1. **False Positives vs False Negatives**: Consider the cost of each error type:
   - False Positive: Alert triggered when no distress (may cause alert fatigue)
   - False Negative: Missed distress event (may delay intervention)

2. **Clinical Validation Required**: This system is an experimentally validated research prototype. Real-world clinical effectiveness has not been established.

3. **KNN Status**: Retained as one of four assigned algorithms. F1=0 demonstrates limitations of distance-based methods on imbalanced data. Not recommended for inference.

4. **Threshold Tuning**: Classification thresholds can be optimized using validation data (not test data) to adjust precision/recall trade-offs.

5. **Hyperparameter Optimization**: All models use default parameters. Performance may improve with tuning on validation data.
