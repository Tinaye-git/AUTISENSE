# Phase 3: Model Optimization - Quick Summary

**Status:** ✓ COMPLETED  
**Date:** December 15, 2026

---

## Results at a Glance

| Model | Baseline F1 | Optimized F1 | Change | Status |
|-------|-------------|--------------|--------|--------|
| **Random Forest** | 0.1791 | **0.1905** | ↑ 6.3% | ✓ **Best Overall** |
| Logistic Regression | 0.1571 | 0.1257 | ↓ 20.0% | ⚠️ Precision-Recall Tradeoff |
| Decision Tree | 0.1093 | 0.1119 | ↑ 2.3% | ✓ Modest Improvement |
| KNN | 0.0000 | 0.0240 | ↑ ∞ | ✓ **Achieved Detection!** |

---

## Key Achievements

1. ✓ All 4 models optimized with participant-aware 5-fold CV
2. ✓ Zero test data leakage (5 participants held-out)
3. ✓ Random Forest improved F1 by 6.3% (best performer)
4. ✓ KNN now detects positive class (baseline F1=0 → 0.024)
5. ✓ Logistic Regression precision jumped from 9% to 65%

---

## Best Model: Random Forest (Optimized)

**Performance:**
- F1-Score: 0.1905 (highest)
- Precision: 58.1% (+38.7% vs baseline)
- Recall: 11.4% (maintained)
- PR-AUC: 0.2054 (+10.4%)

**Hyperparameters:**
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

---

## Interesting Finding: Logistic Regression Tradeoff

**Optimization shifted strategy dramatically:**

**Baseline:** High recall, low precision
- Precision: 9.0%
- Recall: 59.5%
- Predicted 1,039 positives (many false alarms)

**Optimized:** High precision, low recall
- Precision: 64.7% (+615%)
- Recall: 7.0% (-88%)
- Predicted 11 positives (very conservative)

**Explanation:** Removing `class_weight='balanced'` shifted decision boundary to favor precision over recall.

**Implication:** Different hyperparameters suit different clinical priorities (detect more vs reduce false alarms).

---

## Methodology Highlights

✓ **GroupKFold:** 5 folds, participant-level grouping  
✓ **Leakage Prevention:** Scaler fitted per fold, test set untouched  
✓ **Hyperparameter Search:**
- Logistic Regression: GridSearchCV (24 configs)
- Random Forest: RandomizedSearchCV (30 iterations)
- Decision Tree: RandomizedSearchCV (30 iterations)
- KNN: GridSearchCV (42 configs)

✓ **Optimization Metrics:**
- Logistic Regression: PR-AUC
- Random Forest: F1-Score
- Decision Tree: F1-Score
- KNN: Recall

---

## Files Generated

**Configuration & Results:**
- `phase3_model_optimization/results/best_params/*.json` (4 files)
- `phase3_model_optimization/results/cv_results/*.csv` (4 files)
- `phase3_model_optimization/results/test_results.json`
- `phase3_model_optimization/results/baseline_vs_optimized.csv`

**Models:**
- `phase3_model_optimization/models/*_optimized.pkl` (4 models)

**Documentation:**
- `phase3_model_optimization/reports/optimization_report.md`
- `phase3_model_optimization/visualizations/baseline_vs_optimized_comparison.png`

---

## Recommendations

### Candidate for Further Research: Random Forest (Optimized)
The optimized model has the highest F1-score (0.1905) and the strongest precision-recall balance among the reported experimental results.

### Consider Logistic Regression Baseline
If recall-prioritized (detect most events), use baseline LR with 59.5% recall.

### KNN Requires Further Investigation
F1=0.024 remains too low to support operational use and requires further research before any practical consideration.

---

## Next Steps

1. **Threshold Optimization:** Find optimal classification thresholds using validation data
2. **SMOTE Experimentation:** Try synthetic minority oversampling
3. **Ensemble Methods:** Combine RF + LR for complementary strengths

---

## Computation Details

- **Total Time:** ~20 minutes
- **Hardware:** Standard laptop with parallelization
- **Reproducibility:** random_state=42 throughout

---

**Phase 3 Complete!** All deliverables generated successfully.

For detailed analysis, see: `phase3_model_optimization/reports/optimization_report.md`
