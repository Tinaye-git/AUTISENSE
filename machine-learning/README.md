# Autism Assistive Monitoring — ML Model Training System

## Overview

This project implements a **complete machine learning pipeline** for predicting distress events in an autism assistive monitoring context using a synthetic educational dataset. The system trains four classification algorithms (Logistic Regression, Random Forest, Decision Tree, K-Nearest Neighbors) and generates comprehensive evaluation reports.

**⚠️ Important**: This is a **fully synthetic educational dataset** for practicing machine learning workflows. No real patient data was used. Models trained on this data cannot validate medical, diagnostic, or safety-critical systems. This is for educational and research purposes only.

---

## Project Status

✅ **Phase 1 Complete**: Data preprocessing (cleaned dataset available)<br>
✅ **Phase 2 Complete**: ML model training system implemented

**Key Achievement**: Fixed critical data leakage from Phase 1 preprocessing<br>
**Models**: 4 classifiers trained with comprehensive evaluation

---

## Quick Start

Run the following commands from the `machine-learning/` directory.

### Prerequisites

```bash
# Python 3.8 or higher required
python --version

# Install dependencies
pip install -r requirements.txt
```

### Run Training Pipeline

```bash
# Execute complete training pipeline
python src/train_all.py
```

**Expected Output**: 24+ artifacts including trained models, metrics, visualizations, and reports.

**Execution Time**: ~2-5 minutes on standard laptop (no GPU required)

---

## System Architecture

### Component Overview

```
├── src/
│   ├── data_loader.py          # Dataset loading and validation
│   ├── preprocessing.py        # Feature scaling (leakage-free)
│   ├── logistic_regression.py  # Logistic Regression trainer
│   ├── random_forest.py        # Random Forest trainer + feature importance
│   ├── decision_tree.py        # Decision Tree trainer
│   ├── knn.py                  # K-Nearest Neighbors trainer
│   ├── evaluation.py           # Comprehensive evaluation module
│   └── train_all.py            # Main pipeline orchestrator
```

### Data Flow

```
Dataset (24,192 × 27)
        ↓
    Load & Validate
        ↓
    Split (train/test using existing 'split' column)
        ↓
    Fit Scaler on Training ONLY ← Fixes Phase 1 leakage!
        ↓
    Transform Both Sets
        ↓
    Train 4 Models in Parallel
        ↓
    Evaluate & Generate Reports
```

---

## Dataset Information

### Input Dataset

**File**: `Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv`

**Structure**:
- **Rows**: 24,192 observations
- **Columns**: 27 (23 features + metadata + target)
- **Train/Test Split**:
  - Training: 19,152 rows (79.2%), 19 participants
  - Testing: 5,040 rows (20.8%), 5 participants
  - **NO OVERLAP** between participants

### Features (23 total)

**Physiological Signals**:
- `heart_rate_bpm`, `hrv_rmssd_ms`, `skin_temp_c`

**Baselines**:
- `baseline_hr_bpm`, `baseline_hrv_rmssd_ms`

**Motion & Environment**:
- `movement_intensity`, `ambient_noise_db`, `ambient_light_lux`, `crowd_density_score`

**Context**:
- `sleep_hours_previous_night`, `hour_of_day`, `day_of_week`

**Profile**:
- `age_years`, `sensory_sensitivity_score`

**One-Hot Encoded**:
- `activity_context_*` (6 categories)
- `hydration_status_*` (3 categories)

### Target Variable

- **distress_event_label**: Binary (0 = No distress, 1 = Distress event)
- **Class Imbalance**: 96% negative / 4% positive (severe imbalance!)

---

## Models

### 1. Logistic Regression

**Purpose**: Linear baseline<br>
**Hyperparameters**:
- `max_iter=1000`
- `random_state=42`
- `class_weight='balanced'` ← Handles imbalance

**Strengths**: Fast, interpretable, probabilistic<br>
**Output**: Model + metadata

---

### 2. Random Forest

**Purpose**: Ensemble learning + feature importance<br>
**Hyperparameters**:
- `n_estimators=100`
- `max_depth=10`
- `random_state=42`
- `class_weight='balanced'`

**Strengths**: Handles non-linearity, provides feature importance<br>
**Output**: Model + metadata + feature importance CSV

---

### 3. Decision Tree

**Purpose**: Interpretable rule-based classifier<br>
**Hyperparameters**:
- `max_depth=10`
- `min_samples_split=50`
- `random_state=42`
- `class_weight='balanced'`

**Strengths**: Highly interpretable, explainable rules<br>
**Output**: Model + metadata

---

### 4. K-Nearest Neighbors

**Purpose**: Instance-based learning<br>
**Hyperparameters**:
- `n_neighbors=5`
- `metric='minkowski'`

**Note**: KNN does not support class weights (documented limitation)<br>
**Output**: Model + metadata

---

## Critical Issue Fixed: Data Leakage

### Problem Discovered

Phase 1 preprocessing scaled features on **combined** train+test data, causing data leakage:

```python
# WRONG (Phase 1):
scaler.fit_transform(all_data)  # Test statistics influenced scaler
```

**Evidence**: Both train and test sets had mean≈0, std≈1 (suspicious!)

### Solution Implemented

Phase 2 fits scaler on **training data ONLY**:

```python
# CORRECT (Phase 2):
scaler.fit(X_train)              # Only training data
X_train_scaled = scaler.transform(X_train)
X_test_scaled = scaler.transform(X_test)  # Uses training parameters
```

**Verification**: Test set now has mean≠0, std≠1 (expected behavior!)

📄 **Full Documentation**: `reports/data_leakage_resolution.md`

---

## Output Artifacts

### Directory Structure

```
phase2_model_training_outputs/
├── models/
│   ├── logistic_regression_model.pkl
│   ├── logistic_regression_metadata.json
│   ├── random_forest_model.pkl
│   ├── random_forest_metadata.json
│   ├── random_forest_feature_importance.csv
│   ├── decision_tree_model.pkl
│   ├── decision_tree_metadata.json
│   ├── knn_model.pkl
│   ├── knn_metadata.json
│   └── feature_scaler.pkl
│
├── metrics/
│   ├── logistic_regression_metrics.json
│   ├── random_forest_metrics.json
│   ├── decision_tree_metrics.json
│   └── knn_metrics.json
│
├── visualizations/
│   ├── confusion_matrices/
│   │   ├── logistic_regression_confusion_matrix.png (300 DPI)
│   │   ├── random_forest_confusion_matrix.png
│   │   ├── decision_tree_confusion_matrix.png
│   │   ├── knn_confusion_matrix.png
│   │   └── all_models_confusion_matrices.png
│   ├── roc_curves/
│   │   └── roc_curves_comparison.png (300 DPI)
│   ├── pr_curves/
│   │   └── precision_recall_curves_comparison.png (300 DPI)
│   └── feature_importance/
│       └── random_forest_feature_importance.png (300 DPI)
│
└── reports/
    ├── model_comparison_report.md
    ├── data_leakage_resolution.md
    ├── smote_exploration_guide.md
    └── training_execution.log
```

**Total**: 24+ files

---

## Evaluation Metrics

### Primary Metrics

**Precision (Class 1)**: Of predicted distress events, what % were actual?<br>
**Recall (Class 1)**: Of actual distress events, what % did we detect?<br>
**F1-Score (Class 1)**: Harmonic mean of precision and recall<br>
**ROC-AUC**: Overall discrimination ability<br>
**PR-AUC**: Performance on imbalanced data (most important for minority class)

### Why PR-AUC?

With 96% negative class, accuracy is misleading (a model predicting all negatives gets 96% accuracy!). PR-AUC focuses specifically on the minority class (distress events), making it the most relevant metric.

---

## Class Imbalance Handling

### Strategy: Class Weights

Three models use `class_weight='balanced'`:
- Logistic Regression
- Random Forest<br>
- Decision Tree

**Mechanism**: Automatically adjusts loss function to penalize minority class errors more heavily.

**Formula**:
```
weight_class_1 = n_samples / (2 × n_samples_class_1)
weight_class_0 = n_samples / (2 × n_samples_class_0)
```

**For our data**:
- Training set: 18,394 negative, 758 positive
- Class 1 weight ≈ 12.6×
- Class 0 weight ≈ 0.52×

### Alternative: SMOTE (Optional)

SMOTE (Synthetic Minority Over-sampling Technique) can be explored as an alternative. See comprehensive guide:

📄 **SMOTE Guide**: `reports/smote_exploration_guide.md`

**Key Rule**: Apply SMOTE to **training data ONLY** after train/test split.

---

## Reproducibility

### Random Seed

All models use **`random_state=42`** for reproducibility:
- Feature scaling
- Model training (LR, RF, DT, KNN where applicable)
- Cross-validation (if used)

### Versioning

All models save metadata including:
- Training timestamp
- Hyperparameters
- Feature list
- Scikit-learn version
- Dataset dimensions

---

## Usage Examples

### Load and Use Trained Model

```python
import joblib
import pandas as pd
import numpy as np

# Load model
model = joblib.load('phase2_model_training_outputs/models/random_forest_model.pkl')

# Load scaler
scaler = joblib.load('phase2_model_training_outputs/models/feature_scaler.pkl')

# Prepare new data (same 23 features)
new_data = pd.DataFrame({
    'age_years': [15],
    'sensory_sensitivity_score': [7],
    # ... (all 23 features)
})

# Scale features
new_data_scaled = scaler.transform(new_data.values)

# Predict
prediction = model.predict(new_data_scaled)
probability = model.predict_proba(new_data_scaled)[:, 1]

print(f"Prediction: {prediction[0]} (0=No distress, 1=Distress)")
print(f"Probability: {probability[0]:.4f}")
```

### View Metrics

```python
import json

# Load metrics
with open('phase2_model_training_outputs/metrics/random_forest_metrics.json') as f:
    metrics = json.load(f)

print(f"Precision (Class 1): {metrics['precision_class_1']:.4f}")
print(f"Recall (Class 1): {metrics['recall_class_1']:.4f}")
print(f"F1-Score (Class 1): {metrics['f1_class_1']:.4f}")
print(f"ROC-AUC: {metrics['roc_auc']:.4f}")
print(f"PR-AUC: {metrics['pr_auc']:.4f}")
```

---

## Troubleshooting

### Issue: ModuleNotFoundError

**Symptom**: `ModuleNotFoundError: No module named 'data_loader'`

**Solution**: Run from project root directory:
```bash
cd /path/to/Autism-project
python src/train_all.py
```

Or add src to PYTHONPATH:
```bash
export PYTHONPATH="${PYTHONPATH}:/path/to/Autism-project/src"
```

---

### Issue: FileNotFoundError for dataset

**Symptom**: `FileNotFoundError: Dataset file does not exist`

**Solution**: Ensure dataset path is correct:
```python
# In train_all.py, update DATASET_PATH:
DATASET_PATH = "Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv"
```

---

### Issue: Low recall on positive class

**Symptom**: Models predict mostly negative class

**Cause**: Severe class imbalance (96% negative)

**Solutions**:
1. ✅ Already using `class_weight='balanced'`
2. Try SMOTE (see SMOTE guide)
3. Adjust classification threshold (default 0.5):
```python
# Lower threshold to increase recall
y_proba = model.predict_proba(X_test)[:, 1]
y_pred_custom = (y_proba > 0.3).astype(int)  # Threshold = 0.3
```

---

### Issue: ImportError for imbalanced-learn

**Symptom**: `ImportError: No module named 'imblearn'`

**Solution**: Install imbalanced-learn:
```bash
pip install imbalanced-learn>=0.9.0
```

---

## References

### Academic Papers

1. **Data Leakage in Machine Learning**:
   - Kaufman, S., Rosset, S., Perlich, C., & Stitelman, O. (2012). Leakage in data mining: Formulation, detection, and avoidance. *ACM Transactions on Knowledge Discovery from Data*, 6(4), 15.

2. **Handling Imbalanced Datasets**:
   - Chawla, N. V., Bowyer, K. W., Hall, L. O., & Kegelmeyer, W. P. (2002). SMOTE: Synthetic Minority Over-sampling Technique. *Journal of Artificial Intelligence Research*, 16, 321-357.

3. **Model Evaluation for Imbalanced Data**:
   - Saito, T., & Rehmsmeier, M. (2015). The Precision-Recall Plot Is More Informative than the ROC Plot When Evaluating Binary Classifiers on Imbalanced Datasets. *PLOS ONE*, 10(3), e0118432.

### Documentation

- **Scikit-learn**: https://scikit-learn.org/
- **Imbalanced-learn**: https://imbalanced-learn.org/
- **Data Leakage Prevention**: https://scikit-learn.org/stable/common_pitfalls.html#data-leakage

---

## Project Team

**Implementation**: ML Model Training Pipeline (Phase 2)<br>
**Dataset**: Autism Assistive Monitoring Synthetic Data (Phase 1)<br>
**Purpose**: Educational machine learning project

---

## License & Disclaimer

**Educational Use Only**: This project uses a fully synthetic dataset. No real patient data was involved. Models trained on this data:
- Cannot diagnose autism
- Cannot predict real distress events
- Should not be used in clinical or production settings
- Are for educational and research purposes only

**Data Source**: Synthetic data generated with fixed random seed `20261122`. All records, identities, signals, and labels are fictional.

---

## Citation

If you use this code or methodology in your research, please cite:

```
Autism Assistive Monitoring ML Model Training System
Phase 2: ML Model Training with Leakage Prevention
Educational Dataset for Machine Learning Practice
2024
```

---

## Contact & Support

For questions about the implementation, refer to:
- 📄 `reports/model_comparison_report.md` - Model performance analysis
- 📄 `reports/data_leakage_resolution.md` - Leakage issue details
- 📄 `reports/smote_exploration_guide.md` - Advanced imbalance handling
- 📄 `phase2_model_training_outputs/reports/training_execution.log` - Detailed logs

---

**Last Updated**: 2024-12-15<br>
**Version**: 2.0 (Phase 2 Complete)<br>
**Status**: Educational/Research Prototype — Not Clinically or Operationally Validated
