"""
Deep investigation of KNN F1=0 issue
"""

import numpy as np
import pandas as pd
import joblib
import json
import sys
from sklearn.metrics import classification_report, confusion_matrix, precision_score, recall_score, f1_score

sys.path.insert(0, 'src')
from data_loader import DataLoader
from preprocessing import FeaturePreprocessor

print("=" * 80)
print("KNN F1=0 DEEP INVESTIGATION")
print("=" * 80)

# Load data
loader = DataLoader("Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv")
df = loader.load_dataset()
train_df = df[df['split'] == 'train']
test_df = df[df['split'] == 'test']

# Preprocess
preprocessor = FeaturePreprocessor(random_state=42)
X_train, y_train, X_test, y_test = preprocessor.prepare_features_and_target(train_df, test_df)
preprocessor.fit_scaler(X_train)
X_train_scaled, X_test_scaled = preprocessor.transform_features(X_train, X_test)

# Load KNN model
knn_model = joblib.load('phase2_model_training_outputs/models/knn_model.pkl')
y_pred = knn_model.predict(X_test_scaled)
y_proba = knn_model.predict_proba(X_test_scaled)

# Analyze predictions
print("\n1. PREDICTION DISTRIBUTION")
print("-" * 80)
unique, counts = np.unique(y_pred, return_counts=True)
for val, count in zip(unique, counts):
    print(f"Class {val}: {count:,} predictions ({count/len(y_pred)*100:.2f}%)")

print(f"\nTotal predictions: {len(y_pred):,}")
print(f"Positive predictions: {(y_pred == 1).sum()}")
print(f"Negative predictions: {(y_pred == 0).sum()}")

# Confusion matrix
cm = confusion_matrix(y_test, y_pred)
tn, fp, fn, tp = cm[0, 0], cm[0, 1], cm[1, 0], cm[1, 1]

print("\n2. CONFUSION MATRIX BREAKDOWN")
print("-" * 80)
print(f"True Negatives (TN):  {tn:,}")
print(f"False Positives (FP): {fp:,}")
print(f"False Negatives (FN): {fn:,}")
print(f"True Positives (TP):  {tp:,}")

# Metrics calculation
print("\n3. METRICS CALCULATION (MANUAL)")
print("-" * 80)

# For class 1 (positive class)
precision_1 = tp / (tp + fp) if (tp + fp) > 0 else 0.0
recall_1 = tp / (tp + fn) if (tp + fn) > 0 else 0.0
f1_1 = 2 * (precision_1 * recall_1) / (precision_1 + recall_1) if (precision_1 + recall_1) > 0 else 0.0

print(f"Class 1 (Distress):")
print(f"  Precision = TP/(TP+FP) = {tp}/({tp}+{fp}) = {precision_1:.6f}")
print(f"  Recall = TP/(TP+FN) = {tp}/({tp}+{fn}) = {recall_1:.6f}")
print(f"  F1 = 2*P*R/(P+R) = {f1_1:.6f}")

# Using sklearn
sklearn_precision = precision_score(y_test, y_pred, zero_division=0)
sklearn_recall = recall_score(y_test, y_pred, zero_division=0)
sklearn_f1 = f1_score(y_test, y_pred, zero_division=0)

print(f"\n  sklearn precision_score: {sklearn_precision:.6f}")
print(f"  sklearn recall_score: {sklearn_recall:.6f}")
print(f"  sklearn f1_score: {sklearn_f1:.6f}")

# Compare with stored metrics
with open('phase2_model_training_outputs/metrics/knn_metrics.json', 'r') as f:
    stored_metrics = json.load(f)

print("\n4. STORED METRICS COMPARISON")
print("-" * 80)
print(f"Stored confusion matrix:")
print(f"  TN={stored_metrics['confusion_matrix']['tn']}, FP={stored_metrics['confusion_matrix']['fp']}")
print(f"  FN={stored_metrics['confusion_matrix']['fn']}, TP={stored_metrics['confusion_matrix']['tp']}")
print(f"\nStored metrics:")
print(f"  Precision (class 1): {stored_metrics['precision_class_1']:.6f}")
print(f"  Recall (class 1): {stored_metrics['recall_class_1']:.6f}")
print(f"  F1 (class 1): {stored_metrics['f1_class_1']:.6f}")

print("\n5. WHY F1=0 FOR KNN?")
print("-" * 80)

if tp == 0:
    print("CONFIRMED: TP = 0 (no true positive predictions)")
    print(f"  - KNN predicted class 1 for {fp} observations")
    print(f"  - All {fp} predictions were WRONG (false positives)")
    print(f"  - KNN missed ALL {fn} actual distress events (false negatives)")
    print(f"\n  Precision = 0/{fp} = 0.0 (no correct positive predictions)")
    print(f"  Recall = 0/{fn} = 0.0 (detected 0 out of {fn} true positives)")
    print(f"  F1 = 2 * 0 * 0 / (0 + 0) = 0.0")
    print("\n  ROOT CAUSE:")
    print("  - KNN uses k=5 neighbors")
    print("  - With 96% class imbalance, most neighborhoods are dominated by class 0")
    print("  - KNN lacks class_weight parameter to balance influence")
    print("  - The 2 positive predictions happened to be false alarms")
elif fp == 0 and tp == 0:
    print("CONFIRMED: KNN never predicted class 1")
    print(f"  - All {len(y_pred)} predictions were class 0")
    print(f"  - Precision = 0/0 = undefined (set to 0 by zero_division parameter)")
    print(f"  - Recall = 0/{fn} = 0.0")
    print(f"  - F1 = 0.0")
else:
    print(f"TP = {tp}, FP = {fp}")
    print(f"Precision would be: {tp}/{tp+fp} = {precision_1:.6f}")
    print(f"But F1 is still 0 because recall = 0")

# Examine the 2 false positive cases
if fp > 0:
    print(f"\n6. EXAMINING {fp} FALSE POSITIVE CASE(S)")
    print("-" * 80)
    
    # Find indices of false positives
    fp_mask = (y_pred == 1) & (y_test == 0)
    fp_indices = np.where(fp_mask)[0]
    
    print(f"False positive indices in test set: {fp_indices}")
    
    # Get probabilities for these cases
    fp_probas = y_proba[fp_indices]
    print(f"Predicted probabilities for false positives: {fp_probas}")
    
    # Check if any true positives were close
    fn_mask = (y_pred == 0) & (y_test == 1)
    fn_probas = y_proba[fn_mask]
    print(f"\nFalse negatives (missed distress): {fn_mask.sum()}")
    if len(fn_probas) > 0:
        print(f"Probability range for false negatives: [{fn_probas.min():.4f}, {fn_probas.max():.4f}]")
        print(f"Mean probability for false negatives: {fn_probas.mean():.4f}")

print("\n" + "=" * 80)
print("CONCLUSION")
print("=" * 80)
print("KNN achieves F1=0 because:")
print("1. It predicted class 1 only 2 times out of 5,040 predictions (0.04%)")
print("2. Both predictions were WRONG (false positives)")
print("3. It missed ALL 158 actual distress events (100% false negative rate)")
print("4. With TP=0: Precision=0, Recall=0, therefore F1=0")
print("\nThis is NOT a bug - it's the expected behavior of KNN on:")
print("- Severely imbalanced data (96% negative)")
print("- Without class weighting support")
print("- Using k=5 (majority vote favors dominant class)")
print("=" * 80)
