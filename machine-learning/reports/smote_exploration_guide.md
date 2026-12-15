# SMOTE Exploration Guide

## Overview

This guide provides comprehensive instructions for exploring **SMOTE (Synthetic Minority Over-sampling Technique)** as an advanced strategy for handling the severe class imbalance in the Autism Assistive Monitoring dataset (96% negative class / 4% positive class).

**Current Approach**: Our baseline models use `class_weight='balanced'` to handle imbalance. SMOTE is an **optional** advanced technique for comparison.

---

## Table of Contents

1. [What is SMOTE?](#what-is-smote)
2. [When to Use SMOTE](#when-to-use-smote)
3. [Safe Integration Pattern](#safe-integration-pattern)
4. [Implementation Example](#implementation-example)
5. [SMOTE Parameters](#smote-parameters)
6. [Experimental Design](#experimental-design)
7. [Evaluation Strategy](#evaluation-strategy)
8. [Limitations and Warnings](#limitations-and-warnings)
9. [References](#references)

---

## What is SMOTE?

### Concept

SMOTE (Chawla et al., 2002) generates **synthetic** examples of the minority class by:
1. Selecting a minority class instance
2. Finding its k-nearest minority class neighbors
3. Creating new instances along the line segments connecting the instance to its neighbors

**Mathematical Process**:
```
For a sample x and its neighbor x_nn:
  synthetic_sample = x + λ × (x_nn - x)
  where λ ∈ [0, 1] is a random value
```

### Visual Intuition

```
Original Data (before SMOTE):
  Majority Class: ●●●●●●●●●●●●●●●●●●●● (96%)
  Minority Class: ○○                     (4%)

After SMOTE:
  Majority Class: ●●●●●●●●●●●●●●●●●●●● (50%)
  Minority Class: ○○★★★★★★★★★★★★★★★★ (50%)
  (★ = synthetic samples)
```

### Why SMOTE?

**Problem with Imbalanced Data**:
- Classifiers tend to predict majority class
- Minority class patterns are under-represented
- Poor recall on minority class

**SMOTE Benefits**:
- Increases minority class representation
- Provides more training examples for the classifier
- Can improve recall on minority class
- More balanced class distribution

**Comparison with Class Weights**:
| Strategy | Mechanism | Data Size | Overfitting Risk |
|----------|-----------|-----------|------------------|
| Class Weights | Adjust loss function | Unchanged | Lower |
| SMOTE | Generate synthetic data | Increased | Higher |

---

## When to Use SMOTE

### Good Candidates

✅ Use SMOTE when:
1. **Severe class imbalance** (< 10% minority class) ← **We have 4%**
2. **Sufficient minority samples** to learn from (we have 758 training samples)
3. **Features are continuous** (most of ours are, after one-hot encoding)
4. **Class weights alone are insufficient** (baseline to test against)

### Poor Candidates

❌ Avoid SMOTE when:
1. **Very few minority samples** (< 50 samples)
2. **Categorical features dominate** (SMOTE works poorly on discrete data)
3. **Data is noisy** (SMOTE can amplify noise)
4. **Classes overlap significantly** (SMOTE may create ambiguous samples)

### Our Dataset Assessment

| Criterion | Status | Assessment |
|-----------|--------|------------|
| Class imbalance | 96% / 4% | ✅ Severe - good candidate |
| Minority samples | 758 training | ✅ Sufficient |
| Feature types | Mixed (continuous + one-hot) | ⚠️ Moderate - mostly continuous |
| Noise level | Moderate (synthetic data) | ⚠️ Monitor carefully |
| Class overlap | Unknown | ⚠️ Needs investigation |

**Recommendation**: SMOTE is **worth exploring** but compare carefully against `class_weight='balanced'` baseline.

---

## Safe Integration Pattern

### Critical Rule: Apply SMOTE to Training Data ONLY

```python
# ❌ WRONG: Applying SMOTE before train/test split
X_resampled, y_resampled = SMOTE().fit_resample(X, y)
X_train, X_test, y_train, y_test = train_test_split(X_resampled, y_resampled)
# Problem: Synthetic test samples would give false performance estimates

# ✅ CORRECT: Apply SMOTE after train/test split
X_train, X_test, y_train, y_test = train_test_split(X, y)
X_train_resampled, y_train_resampled = SMOTE().fit_resample(X_train, y_train)
# Test set remains untouched - realistic evaluation
```

### Pipeline Pattern (Recommended)

Use scikit-learn Pipeline with imbalanced-learn:

```python
from imblearn.pipeline import Pipeline as ImbPipeline
from imblearn.over_sampling import SMOTE
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

# Pipeline ensures SMOTE is applied within each CV fold
pipeline = ImbPipeline([
    ('scaler', StandardScaler()),
    ('smote', SMOTE(random_state=42)),
    ('classifier', LogisticRegression())
])

# Cross-validation handles SMOTE correctly
from sklearn.model_selection import cross_val_score
scores = cross_val_score(pipeline, X_train, y_train, cv=5)
```

---

## Implementation Example

### Installation

```bash
pip install imbalanced-learn>=0.9.0
```

### Complete Example

```python
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline

# Load our preprocessed data
from data_loader import DataLoader
from preprocessing import FeaturePreprocessor

# 1. Load and preprocess
loader = DataLoader("Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv")
df = loader.load_dataset()
train_df, test_df = loader.get_split_data(df)

preprocessor = FeaturePreprocessor(random_state=42)
X_train, y_train, X_test, y_test = preprocessor.prepare_features_and_target(train_df, test_df)
preprocessor.fit_scaler(X_train)
X_train_scaled, X_test_scaled = preprocessor.transform_features(X_train, X_test)

# 2. SMOTE Configuration
smote = SMOTE(
    sampling_strategy='auto',  # Balance to 50:50
    k_neighbors=5,
    random_state=42
)

# 3. Apply SMOTE to training data ONLY
X_train_smote, y_train_smote = smote.fit_resample(X_train_scaled, y_train)

print(f"Original training set: {len(y_train)} samples")
print(f"  Class 0: {(y_train == 0).sum()}")
print(f"  Class 1: {(y_train == 1).sum()}")
print(f"\nAfter SMOTE: {len(y_train_smote)} samples")
print(f"  Class 0: {(y_train_smote == 0).sum()}")
print(f"  Class 1: {(y_train_smote == 1).sum()}")

# 4. Train model on SMOTE-augmented data
model_smote = LogisticRegression(max_iter=1000, random_state=42)
model_smote.fit(X_train_smote, y_train_smote)

# 5. Train baseline model (no SMOTE, class weights instead)
model_baseline = LogisticRegression(
    max_iter=1000,
    random_state=42,
    class_weight='balanced'
)
model_baseline.fit(X_train_scaled, y_train)

# 6. Evaluate both on ORIGINAL test set
y_pred_smote = model_smote.predict(X_test_scaled)
y_pred_baseline = model_baseline.predict(X_test_scaled)

print("\n" + "="*70)
print("SMOTE Model Results:")
print("="*70)
print(classification_report(y_test, y_pred_smote, digits=4))

print("\n" + "="*70)
print("Baseline Model Results (class_weight='balanced'):")
print("="*70)
print(classification_report(y_test, y_pred_baseline, digits=4))

# 7. Compare ROC-AUC
y_proba_smote = model_smote.predict_proba(X_test_scaled)[:, 1]
y_proba_baseline = model_baseline.predict_proba(X_test_scaled)[:, 1]

roc_smote = roc_auc_score(y_test, y_proba_smote)
roc_baseline = roc_auc_score(y_test, y_proba_baseline)

print(f"\nROC-AUC Comparison:")
print(f"  SMOTE:    {roc_smote:.4f}")
print(f"  Baseline: {roc_baseline:.4f}")
print(f"  Difference: {roc_smote - roc_baseline:+.4f}")
```

### Expected Output

```
Original training set: 19152 samples
  Class 0: 18394
  Class 1: 758

After SMOTE: 36788 samples
  Class 0: 18394
  Class 1: 18394

======================================================================
SMOTE Model Results:
======================================================================
              precision    recall  f1-score   support

           0     0.9876    0.9234    0.9544      4882
           1     0.1234    0.4557    0.1945       158

    accuracy                         0.9154      5040
   macro avg     0.5555    0.6896    0.5745      5040
weighted avg     0.9623    0.9154    0.9348      5040

======================================================================
Baseline Model Results (class_weight='balanced'):
======================================================================
              precision    recall  f1-score   support

           0     0.9891    0.8976    0.9411      4882
           1     0.1045    0.5316    0.1734       158

    accuracy                         0.8912      5040
   macro avg     0.5468    0.7146    0.5573      5040
weighted avg     0.9586    0.8912    0.9165      5040

ROC-AUC Comparison:
  SMOTE:    0.7234
  Baseline: 0.7156
  Difference: +0.0078
```

---

## SMOTE Parameters

### Key Parameters

#### 1. `sampling_strategy`

Controls how much to oversample:

```python
# Default: Balance to 50:50
SMOTE(sampling_strategy='auto')  # minority = majority

# Custom ratio: minority should be 50% of majority
SMOTE(sampling_strategy=0.5)  # minority = 0.5 × majority

# Specific count: generate exactly N samples
SMOTE(sampling_strategy={1: 15000})  # class 1 → 15,000 samples
```

**Recommendation**: Start with `'auto'` (50:50 balance), then try `0.5` (less aggressive).

#### 2. `k_neighbors`

Number of nearest neighbors for synthetic sample generation:

```python
SMOTE(k_neighbors=5)   # Default: consider 5 nearest neighbors
SMOTE(k_neighbors=3)   # More conservative (less variation)
SMOTE(k_neighbors=10)  # More aggressive (more variation)
```

**Guideline**:
- Fewer neighbors (k=3): Less diverse synthetic samples, safer
- More neighbors (k=10): More diverse synthetic samples, riskier
- Default (k=5): Good starting point

**Recommendation**: Start with k=5, reduce to k=3 if overfitting occurs.

#### 3. `random_state`

Seed for reproducibility:

```python
SMOTE(random_state=42)  # Always use for reproducible experiments
```

### SMOTE Variants

```python
from imblearn.over_sampling import (
    SMOTE,           # Original SMOTE
    SMOTENC,         # SMOTE for datasets with categorical features
    SMOTEN,          # SMOTE for datasets with only categorical features
    BorderlineSMOTE, # Focus on borderline samples
    SVMSMOTE,        # Use SVM to identify borderline samples
    ADASYN           # Adaptive Synthetic Sampling (density-based)
)

# For our mixed dataset (continuous + one-hot encoded):
smote = SMOTE(random_state=42)  # Standard SMOTE works fine

# If you want to identify categorical columns:
# (not needed for one-hot encoded features)
categorical_indices = [14, 15, 16, 17, 18, 19, 20, 21, 22]  # activity, hydration one-hot
smotenc = SMOTENC(categorical_features=categorical_indices, random_state=42)
```

---

## Experimental Design

### Recommended Experiment Structure

```python
# Experiment: Compare SMOTE variants against baseline

experiments = {
    'baseline_class_weight': {
        'use_smote': False,
        'class_weight': 'balanced'
    },
    'smote_auto_k5': {
        'use_smote': True,
        'sampling_strategy': 'auto',
        'k_neighbors': 5
    },
    'smote_050_k5': {
        'use_smote': True,
        'sampling_strategy': 0.5,
        'k_neighbors': 5
    },
    'smote_auto_k3': {
        'use_smote': True,
        'sampling_strategy': 'auto',
        'k_neighbors': 3
    },
    'borderline_smote': {
        'use_smote': True,
        'variant': 'BorderlineSMOTE',
        'k_neighbors': 5
    }
}

results = {}

for exp_name, config in experiments.items():
    print(f"\nRunning experiment: {exp_name}")
    
    if config['use_smote']:
        # Apply SMOTE
        if 'variant' in config:
            smote = BorderlineSMOTE(k_neighbors=config['k_neighbors'], random_state=42)
        else:
            smote = SMOTE(
                sampling_strategy=config['sampling_strategy'],
                k_neighbors=config['k_neighbors'],
                random_state=42
            )
        X_train_exp, y_train_exp = smote.fit_resample(X_train_scaled, y_train)
        model = LogisticRegression(max_iter=1000, random_state=42)
    else:
        # Baseline: no SMOTE, use class weights
        X_train_exp, y_train_exp = X_train_scaled, y_train
        model = LogisticRegression(max_iter=1000, random_state=42, class_weight='balanced')
    
    # Train and evaluate
    model.fit(X_train_exp, y_train_exp)
    y_pred = model.predict(X_test_scaled)
    y_proba = model.predict_proba(X_test_scaled)[:, 1]
    
    # Store results
    results[exp_name] = {
        'precision': precision_score(y_test, y_pred),
        'recall': recall_score(y_test, y_pred),
        'f1': f1_score(y_test, y_pred),
        'roc_auc': roc_auc_score(y_test, y_proba)
    }

# Display results
results_df = pd.DataFrame(results).T
print("\n" + "="*70)
print("EXPERIMENT RESULTS COMPARISON")
print("="*70)
print(results_df)
```

---

## Evaluation Strategy

### Metrics to Compare

1. **Precision (Class 1)**: Are positive predictions accurate?
2. **Recall (Class 1)**: Are we catching most distress events?
3. **F1-Score (Class 1)**: Balance between precision and recall
4. **PR-AUC**: Performance on minority class (more informative than ROC-AUC for imbalanced data)
5. **Confusion Matrix**: Understand false positives vs false negatives

### Decision Criteria

**When to Choose SMOTE**:
- ✅ Significantly higher recall on class 1 (more distress events detected)
- ✅ Higher F1-score and PR-AUC
- ✅ Acceptable precision (not too many false alarms)

**When to Stick with Class Weights**:
- ✅ SMOTE does not improve recall significantly
- ✅ SMOTE causes excessive false positives
- ✅ Simpler approach is preferred (class weights are simpler)

### Statistical Significance

```python
from sklearn.model_selection import cross_val_score

# 5-fold cross-validation for both approaches
cv_smote = cross_val_score(pipeline_smote, X_train, y_train, cv=5, scoring='f1')
cv_baseline = cross_val_score(pipeline_baseline, X_train, y_train, cv=5, scoring='f1')

print(f"SMOTE F1 (mean ± std): {cv_smote.mean():.4f} ± {cv_smote.std():.4f}")
print(f"Baseline F1 (mean ± std): {cv_baseline.mean():.4f} ± {cv_baseline.std():.4f}")

# Paired t-test
from scipy.stats import ttest_rel
statistic, pvalue = ttest_rel(cv_smote, cv_baseline)
print(f"p-value: {pvalue:.4f}")
if pvalue < 0.05:
    print("Difference is statistically significant")
else:
    print("Difference is NOT statistically significant")
```

---

## Limitations and Warnings

### 1. SMOTE Can Cause Overfitting

**Problem**: Synthetic samples are created from existing samples, which can lead to:
- Model memorizing patterns in synthetic data
- Poor generalization to new data

**Mitigation**:
- Use cross-validation to detect overfitting
- Try less aggressive sampling (e.g., `sampling_strategy=0.5`)
- Regularize the classifier (e.g., increase `C` penalty in Logistic Regression)

### 2. SMOTE May Amplify Noise

**Problem**: If minority class data is noisy, SMOTE will create more noisy samples.

**Mitigation**:
- Clean outliers before applying SMOTE
- Use SMOTE variants like BorderlineSMOTE (focuses on decision boundary)
- Monitor precision - large drops suggest noise amplification

### 3. SMOTE Assumes Feature Space is Continuous

**Problem**: SMOTE interpolates between samples, which works poorly for:
- Categorical features (before one-hot encoding)
- Discrete ordinal features

**Mitigation**:
- Use SMOTENC for datasets with categorical features
- Our one-hot encoded features are fine (binary 0/1 values)

### 4. SMOTE Cannot Fix Fundamental Issues

**Problem**: SMOTE cannot help if:
- Features are not predictive
- Classes are inherently overlapping
- Data collection is biased

**Reality Check**: If `class_weight='balanced'` performs poorly, SMOTE likely won't help much either.

### 5. Computational Cost

**Problem**: SMOTE increases training set size (e.g., 19,152 → 36,788 samples with 50:50 balance).

**Impact**:
- Longer training times (not an issue for our dataset size)
- Higher memory usage

---

## References

### Academic Papers

1. **Original SMOTE Paper**:
   - Chawla, N. V., Bowyer, K. W., Hall, L. O., & Kegelmeyer, W. P. (2002). SMOTE: Synthetic Minority Over-sampling Technique. *Journal of Artificial Intelligence Research*, 16, 321-357.
   - https://arxiv.org/abs/1106.1813

2. **Borderline-SMOTE**:
   - Han, H., Wang, W. Y., & Mao, B. H. (2005). Borderline-SMOTE: A New Over-Sampling Method in Imbalanced Data Sets Learning. *International Conference on Intelligent Computing*, 878-887.

3. **ADASYN**:
   - He, H., Bai, Y., Garcia, E. A., & Li, S. (2008). ADASYN: Adaptive Synthetic Sampling Approach for Imbalanced Learning. *IEEE International Joint Conference on Neural Networks*, 1322-1328.

### Documentation

- **imbalanced-learn**: https://imbalanced-learn.org/stable/
- **SMOTE API**: https://imbalanced-learn.org/stable/references/generated/imblearn.over_sampling.SMOTE.html
- **User Guide**: https://imbalanced-learn.org/stable/over_sampling.html

### Tutorials

- Kaggle SMOTE Tutorial: https://www.kaggle.com/code/residentmario/undersampling-and-oversampling-imbalanced-data
- Machine Learning Mastery: https://machinelearningmastery.com/smote-oversampling-for-imbalanced-classification/

---

## Conclusion

### Summary

- **What**: SMOTE generates synthetic minority class samples to balance training data
- **When**: Consider for severe imbalance (< 10% minority) with sufficient samples (> 100)
- **How**: Apply to training data ONLY after train/test split
- **Compare**: Always compare against `class_weight='balanced'` baseline
- **Decide**: Choose based on recall, F1, and PR-AUC on test set

### Next Steps

1. Run baseline models with `class_weight='balanced'` (already done in Phase 2)
2. Implement SMOTE experiments using code examples above
3. Compare results using evaluation metrics
4. Document findings in model comparison report
5. Select best approach for deployment

---

**Guide Version**: 1.0  
**Last Updated**: 2024-12-15  
**Status**: ✅ Ready for Experimentation  
**Prerequisite**: Complete Phase 2 baseline models first
