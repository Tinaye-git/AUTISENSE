# Phase 3: Model Optimization Report

**Date:** 2026-12-15 14:01:08

---

## Executive Summary

This report presents the results of Phase 3 model optimization, including:
- Hyperparameter tuning using participant-aware 5-fold cross-validation
- Comparison with Phase 2 baseline models
- Performance evaluation on held-out test set

---

## Baseline vs Optimized Comparison

| Model               | Version   |   F1-Score |   Precision |   Recall |   ROC-AUC |   PR-AUC |
|:--------------------|:----------|-----------:|------------:|---------:|----------:|---------:|
| Logistic Regression | Baseline  |     0.1571 |      0.0905 |   0.5949 |    0.7527 |   0.3155 |
| Logistic Regression | Optimized |     0.1257 |      0.6471 |   0.0696 |    0.7529 |   0.3122 |
| Random Forest       | Baseline  |     0.1791 |      0.4186 |   0.1139 |    0.7155 |   0.1859 |
| Random Forest       | Optimized |     0.1905 |      0.5806 |   0.1139 |    0.7070 |   0.2054 |
| Decision Tree       | Baseline  |     0.1093 |      0.0630 |   0.4114 |    0.6305 |   0.1173 |
| Decision Tree       | Optimized |     0.1119 |      0.0649 |   0.4051 |    0.6157 |   0.0684 |
| Knn                 | Baseline  |     0.0000 |      0.0000 |   0.0000 |    0.5554 |   0.0392 |
| Knn                 | Optimized |     0.0240 |      0.2222 |   0.0127 |    0.5581 |   0.0427 |

---

## Best Hyperparameters

### Logistic Regression

**Optimization Metric:** pr_auc

**Best CV Score:** 0.3585

**Best Parameters:**
```json
{
  "C": 1.0,
  "penalty": "l1",
  "solver": "liblinear",
  "class_weight": null,
  "max_iter": 1000
}
```

### Random Forest

**Optimization Metric:** f1

**Best CV Score:** 0.2473

**Best Parameters:**
```json
{
  "n_estimators": 200,
  "max_depth": 20,
  "min_samples_split": 50,
  "min_samples_leaf": 10,
  "class_weight": "balanced_subsample",
  "max_features": "sqrt"
}
```

### Decision Tree

**Optimization Metric:** f1

**Best CV Score:** 0.1430

**Best Parameters:**
```json
{
  "max_depth": 5,
  "min_samples_split": 10,
  "min_samples_leaf": 20,
  "class_weight": "balanced",
  "criterion": "gini",
  "ccp_alpha": 0.01
}
```

### Knn

**Optimization Metric:** recall

**Best CV Score:** 0.0254

**Best Parameters:**
```json
{
  "n_neighbors": 3,
  "weights": "uniform",
  "metric": "euclidean",
  "p": 1
}
```

---

## Methodology

### Cross-Validation Strategy

- **Strategy:** GroupKFold with 5 folds
- **Grouping:** Participant-level (prevents leakage)
- **Training Set:** 19 participants
- **Test Set:** 5 participants (held-out, never used for optimization)

### Leakage Prevention

- Scaler fitted on each fold's training data only
- No participant appears in both train and validation within a fold
- Test set completely preserved for final evaluation

---

## Conclusions

Phase 3 optimization successfully completed with participant-aware cross-validation.
All optimized models were evaluated on the held-out test set.

**Next Steps:**
- Threshold optimization using validation predictions
- Class imbalance strategies (SMOTE, oversampling)
- Clinical validation planning

