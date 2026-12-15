# Phase 3: Model Optimization - Technical Specification

**Project:** Autism Assistive Monitoring System  
**Phase:** Model Optimization  
**Version:** 1.0  
**Date:** December 15, 2026  
**Status:** AWAITING APPROVAL

---

## Executive Summary

This specification details the systematic optimization of four baseline classifiers (Logistic Regression, Random Forest, Decision Tree, KNN) using hyperparameter tuning, class imbalance strategies, and threshold optimization while maintaining rigorous experimental methodology.

**Key Requirements:**
- Participant-aware cross-validation (GroupKFold)
- Preserve held-out test set (5 participants, never used for optimization)
- Prevent preprocessing and resampling leakage
- Laptop-friendly computational constraints
- Comprehensive comparison with baseline

**Baseline Performance to Improve:**
- Logistic Regression: F1=0.1571, PR-AUC=0.3155
- Random Forest: F1=0.1791 (highest baseline F1)
- Decision Tree: F1=0.1093
- KNN: F1=0.0000 (needs any positive detection)

---

## Implementation Overview

### 1. Hyperparameter Optimization

**Logistic Regression:**
- C: [0.001, 0.01, 0.1, 1.0, 10.0, 100.0]
- penalty: ['l1', 'l2']
- solver: ['liblinear', 'saga']
- class_weight: ['balanced', None]
- **24 configurations, GridSearchCV, metric: PR-AUC**

**Random Forest:**
- n_estimators: [50, 100, 200]
- max_depth: [5, 10, 15, 20, None]
- min_samples_split: [10, 50, 100]
- min_samples_leaf: [5, 10, 20]
- class_weight: ['balanced', 'balanced_subsample', None]
- max_features: ['sqrt', 'log2']
- **RandomizedSearchCV, 50 iterations, metric: F1-Score**

**Decision Tree:**
- max_depth: [3, 5, 7, 10, 15, 20]
- min_samples_split: [10, 20, 50, 100]
- min_samples_leaf: [5, 10, 20, 30]
- class_weight: ['balanced', None]
- criterion: ['gini', 'entropy']
- ccp_alpha: [0.0, 0.001, 0.01]
- **RandomizedSearchCV, 50 iterations, metric: F1-Score**

**K-Nearest Neighbors:**
- n_neighbors: [3, 5, 7, 11, 15, 21, 31]
- weights: ['uniform', 'distance']
- metric: ['euclidean', 'manhattan', 'minkowski']
- p: [1, 2]
- **42 configurations, GridSearchCV, metric: Recall**

### 2. Cross-Validation Strategy

**GroupKFold with 5 folds:**
- Grouping variable: `participant_group`
- 19 training participants split into 5 folds
- Each fold: ~15 training participants, ~4 validation participants
- No participant appears in both train and validation within a fold

**Leakage Prevention:**
```python
for train_idx, val_idx in group_kfold.split(X, y, groups):
    # 1. Split by participant
    # 2. Fit scaler on fold training data only
    # 3. Apply resampling to fold training data only
    # 4. Train model
    # 5. Evaluate on original validation data
```

### 3. Class Imbalance Strategies

**Three approaches to compare:**
1. **Class Weighting** (baseline, no data modification)
2. **Random Oversampling** (duplicate minority samples)
3. **SMOTE** (synthetic minority samples)

**CRITICAL:** All resampling occurs **inside CV folds**, applied to training portion only.

### 4. Threshold Optimization

**Process:**
- Generate probability predictions on validation data
- Evaluate thresholds: [0.1, 0.15, 0.2, ..., 0.9]
- Compute precision, recall, F1 for each threshold
- Select threshold maximizing F1 (or based on clinical priorities)
- **Test set used only for final reporting**

### 5. Evaluation Metrics

**Primary Metrics:**
- F1-Score (balance precision/recall)
- PR-AUC (imbalanced data performance)
- Recall (distress detection rate)

**Secondary Metrics:**
- ROC-AUC (overall discrimination)
- Precision (alert accuracy)
- Accuracy (overall correctness, less important)

---

## Directory Structure

```
phase3_model_optimization/
├── configs/                     # Search space definitions
│   ├── logistic_regression_search_space.json
│   ├── random_forest_search_space.json
│   ├── decision_tree_search_space.json
│   └── knn_search_space.json
├── results/
│   ├── cv_results/              # Cross-validation results
│   ├── best_params/             # Best hyperparameters
│   └── threshold_analysis/      # Threshold curves
├── models/                      # Optimized models
├── visualizations/              # Comparison plots
└── reports/                     # Documentation
    ├── optimization_report.md
    └── hyperparameter_analysis.md
```

---

## Modules to Implement

**Core Optimization:**
1. `src/optimization/hyperparameter_tuner.py` - Base class
2. `src/optimization/lr_optimizer.py` - Logistic Regression
3. `src/optimization/rf_optimizer.py` - Random Forest
4. `src/optimization/dt_optimizer.py` - Decision Tree
5. `src/optimization/knn_optimizer.py` - KNN
6. `src/optimization/threshold_optimizer.py` - Threshold analysis
7. `src/optimization/imbalance_handler.py` - SMOTE/oversampling
8. `src/optimization/optimization_pipeline.py` - Orchestration

---

## Execution Phases

### Phase 3A: Setup (30 min)
- Create directory structure
- Validate data loading
- Verify participant-based CV splits

### Phase 3B: Hyperparameter Optimization (90 min)
- Optimize each model with GridSearch/RandomizedSearch
- Record best parameters and CV scores

### Phase 3C: Class Imbalance Experiments (60 min)
- Test SMOTE vs random oversampling
- Compare with class weighting baseline

### Phase 3D: Threshold Optimization (30 min)
- Analyze precision-recall curves
- Select optimal thresholds

### Phase 3E: Final Evaluation (15 min)
- Retrain on full training set with best params
- Evaluate on held-out test set (once only)

### Phase 3F: Reporting (60 min)
- Generate comparison tables
- Create visualizations
- Document findings

**Total Estimated Time:** 4-6 hours

---

## Expected Improvements

### Realistic Targets

| Model | Baseline F1 | Target F1 | Rationale |
|-------|-------------|-----------|-----------|
| Logistic Regression | 0.1571 | 0.17-0.20 | Moderate improvement via C tuning |
| Random Forest | 0.1791 | 0.19-0.22 | Incremental gains |
| Decision Tree | 0.1093 | 0.12-0.15 | Significant room for improvement |
| KNN | 0.0000 | 0.05-0.10 | Any detection is improvement |

**Note:** Improvements constrained by 96% class imbalance. Dramatic improvements unlikely without external data or feature engineering.

---

## Quality Assurance

### Validation Checklist

**Before Optimization:**
- [ ] Baseline results reproduced
- [ ] GroupKFold splits verified (no participant leakage)
- [ ] Preprocessing pipeline tested

**During Optimization:**
- [ ] Scaler fitted on fold training data only
- [ ] Resampling applied inside folds only
- [ ] Validation data never used for fitting

**After Optimization:**
- [ ] Best parameters recorded
- [ ] CV scores aggregated (mean ± std)
- [ ] Test set evaluated once only
- [ ] Improvements documented

### Sanity Checks

1. **Participant Leakage:** No participant in both train and val within fold
2. **Resampling Verification:** Training size increases, validation/test unchanged
3. **Preprocessing Leakage:** Validation means ≠ 0 (independent scaling)

---

## Deliverables

### Code
1. ✓ Optimization module suite (8 modules)
2. ✓ Configuration files (4 JSON)
3. ✓ Orchestration script

### Results
1. ✓ CV results (4 CSV files)
2. ✓ Best hyperparameters (4 JSON files)
3. ✓ Optimized models (4 PKL files)
4. ✓ Threshold analysis (4 PNG files)

### Documentation
1. ✓ Optimization report (Markdown)
2. ✓ Hyperparameter analysis (Markdown)
3. ✓ Baseline vs optimized comparison table
4. ✓ Updated visualizations

### Preservation
1. ✓ Original baseline models unchanged
2. ✓ Original baseline metrics unchanged
3. ✓ Original datasets unchanged
4. ✓ Original train/test split preserved

---

## Success Criteria

### Minimum
- [ ] All 4 models optimized without errors
- [ ] Participant-level CV implemented (no leakage)
- [ ] Best hyperparameters identified
- [ ] Test set evaluation completed
- [ ] Optimization report generated

### Ideal
- [ ] 3/4 models show improvement over baseline
- [ ] KNN achieves F1 > 0
- [ ] LR or RF achieves F1 > 0.20
- [ ] Comprehensive class imbalance analysis
- [ ] Actionable threshold insights

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| No improvement | Document null result, analyze why |
| Overfitting | Use 5-fold CV, report std deviation |
| Excessive computation time | Use RandomizedSearchCV, limit iterations |
| KNN remains F1=0 | Try aggressive threshold, document limitation |

---

## Approval Required

**Status:** DRAFT - AWAITING USER APPROVAL

**Review Checklist:**
- [ ] All baseline results preserved
- [ ] Methodological requirements addressed
- [ ] Computational constraints respected
- [ ] Deliverables clearly defined

**Please review and approve before implementation begins.**

---

**END OF SPECIFICATION**
