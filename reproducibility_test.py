"""
Reproducibility Test - Execute pipeline again and compare results
"""

import sys
import os
import shutil
import json

# Backup current outputs
print("=" * 80)
print("REPRODUCIBILITY TEST")
print("=" * 80)

print("\n1. Backing up current outputs...")
if os.path.exists('phase2_model_training_outputs_backup'):
    shutil.rmtree('phase2_model_training_outputs_backup')
shutil.copytree('phase2_model_training_outputs', 'phase2_model_training_outputs_backup')
print("   Backup created: phase2_model_training_outputs_backup/")

# Load original metrics
print("\n2. Loading original metrics...")
original_metrics = {}
for model_name in ['logistic_regression', 'random_forest', 'decision_tree', 'knn']:
    with open(f'phase2_model_training_outputs_backup/metrics/{model_name}_metrics.json', 'r') as f:
        original_metrics[model_name] = json.load(f)
print(f"   Loaded metrics for {len(original_metrics)} models")

# Execute pipeline again
print("\n3. Executing pipeline again (this will take ~10 seconds)...")
print("-" * 80)

exit_code = os.system('python src/train_all.py > reproducibility_log.txt 2>&1')

if exit_code != 0:
    print(f"   ERROR: Pipeline execution failed with exit code {exit_code}")
    print("   Check reproducibility_log.txt for details")
    sys.exit(1)

print("\n4. Comparing metrics...")
print("-" * 80)

new_metrics = {}
for model_name in ['logistic_regression', 'random_forest', 'decision_tree', 'knn']:
    with open(f'phase2_model_training_outputs/metrics/{model_name}_metrics.json', 'r') as f:
        new_metrics[model_name] = json.load(f)

all_match = True

for model_name in original_metrics.keys():
    orig = original_metrics[model_name]
    new = new_metrics[model_name]
    
    # Compare key metrics
    metrics_to_compare = ['accuracy', 'precision_class_1', 'recall_class_1', 
                         'f1_class_1', 'roc_auc', 'pr_auc']
    
    matches = all(abs(orig[m] - new[m]) < 1e-10 for m in metrics_to_compare)
    
    print(f"{model_name}:")
    print(f"  Accuracy:    {orig['accuracy']:.6f} -> {new['accuracy']:.6f} [{'MATCH' if abs(orig['accuracy'] - new['accuracy']) < 1e-10 else 'DIFFER'}]")
    print(f"  F1 (class 1): {orig['f1_class_1']:.6f} -> {new['f1_class_1']:.6f} [{'MATCH' if abs(orig['f1_class_1'] - new['f1_class_1']) < 1e-10 else 'DIFFER'}]")
    print(f"  ROC-AUC:     {orig['roc_auc']:.6f} -> {new['roc_auc']:.6f} [{'MATCH' if abs(orig['roc_auc'] - new['roc_auc']) < 1e-10 else 'DIFFER'}]")
    
    if not matches:
        all_match = False

print("\n5. Result:")
print("-" * 80)
if all_match:
    print("PASS: All metrics reproduced exactly (RANDOM_STATE=42 working)")
else:
    print("FAIL: Some metrics differ (non-deterministic behavior detected)")

print("\n6. Restoring original outputs...")
shutil.rmtree('phase2_model_training_outputs')
shutil.move('phase2_model_training_outputs_backup', 'phase2_model_training_outputs')
print("   Original outputs restored")

print("\n" + "=" * 80)
print(f"Reproducibility test: {'PASS' if all_match else 'FAIL'}")
print("=" * 80)
