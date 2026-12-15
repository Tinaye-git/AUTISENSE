# Project Status: Autism Assistive Monitoring System

**Inspection date:** 2026-12-15

This file records the current state of the existing workspace. It is based on file inventory and static review only. No training, optimization, package installation, or execution of expensive pipelines was performed.

## 1. Existing Project Structure

- `.kiro/specs/ml-model-training/`
  - Kiro requirements, design, tasks, and task metadata.
- `src/`
  - `data_loader.py`
  - `preprocessing.py`
  - `logistic_regression.py`
  - `random_forest.py`
  - `decision_tree.py`
  - `knn.py`
  - `evaluation.py`
  - `train_all.py`
- `src/optimization/`
  - `base_optimizer.py`
  - `lr_optimizer.py`
  - `rf_optimizer.py`
  - `dt_optimizer.py`
  - `knn_optimizer.py`
  - `threshold_optimizer.py`
  - `optimization_pipeline.py`
- Root preprocessing, audit, investigation, and execution scripts.
- `phase2_model_training_outputs/`
  - Baseline models, metrics, metadata, reports, training log, and visualizations.
- `phase3_model_optimization/`
  - Optimized models, cross-validation results, best parameters, test results, report, and comparison visualization.
- `reports/`
  - Data-leakage and SMOTE documentation.
- `models/`
  - Separate feature-scaler copy.
- `.venv/` and `.venv-1/`
  - Local Python virtual environments. These are not project source and contain package/test data.

## 2. Datasets

| Dataset | Location | Purpose | Status |
|---|---|---|---|
| Raw dataset | `autism_assistive_monitoring_raw.csv` | Source data | Local only; excluded from Git |
| Data dictionary | `data_dictionary.csv` | Column documentation | Local only; excluded from Git |
| Cleaned dataset | `Cleaned and model ready dataset/autism_assistive_monitoring_cleaned.csv` | Cleaned phase-1 output | Local only; excluded from Git |
| Model-ready dataset | `Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv` | 24,192-row, 27-column training input | Local only; excluded from Git |
| Preprocessing notebook | `02_Data_Preprocessing.ipynb` | Phase-1 preprocessing implementation | Present |
| Preprocessing archive | `Phase1_Preprocessing_Outputs.zip` | Bundled phase-1 outputs | Local only; excluded from Git |

The dataset files are available in the local working copy under `machine-learning/` but are intentionally not included in the public repository. The model-ready data has 19,152 training rows / 19 participants and 5,040 test rows / 5 participants. The project reports zero participant overlap.

## 3. Completed Components

### Preprocessing and data handling

- Raw, cleaned, and model-ready datasets are present.
- `src/data_loader.py` loads and validates the model-ready dataset.
- `src/preprocessing.py` identifies 23 feature columns and uses `StandardScaler` fitted on training data only.
- The dataset has participant-level train/test separation.
- `02_Data_Preprocessing.ipynb` documents and executes the phase-1 workflow.

### Baseline models

The following four baseline trainers are implemented in `src/`:

1. Logistic Regression: `src/logistic_regression.py`
2. Random Forest: `src/random_forest.py`
3. Decision Tree: `src/decision_tree.py`
4. K-Nearest Neighbors: `src/knn.py`

The baseline orchestrator is `src/train_all.py`. Saved baseline models are under `phase2_model_training_outputs/models/`.

### Baseline evaluation

- `src/evaluation.py` computes metrics and generates confusion matrices, ROC curves, PR curves, and feature-importance output.
- Metrics are stored as JSON under `phase2_model_training_outputs/metrics/`.
- The baseline comparison report is `phase2_model_training_outputs/reports/model_comparison_report.md`.
- Random Forest feature importance is present as both CSV and PNG.

### Hyperparameter optimization

`src/optimization/` contains:

- Participant-aware `GroupKFold` optimization in `base_optimizer.py`.
- Dedicated Logistic Regression, Random Forest, Decision Tree, and KNN optimizers.
- `optimization_pipeline.py` for orchestration and test-set evaluation.
- `threshold_optimizer.py` for threshold analysis.
- Execution helpers `run_remaining_optimization.py` and `run_final_evaluation.py`.

All four optimization result sets and CV result CSVs are present. The main Phase-3 artifacts are:

- `phase3_model_optimization/models/` — four optimized `.pkl` models.
- `phase3_model_optimization/results/best_params/` — four parameter JSON files.
- `phase3_model_optimization/results/cv_results/` — one CV CSV per model.
- `phase3_model_optimization/results/test_results.json`.
- `phase3_model_optimization/results/baseline_vs_optimized.csv`.
- `phase3_model_optimization/reports/optimization_report.md`.

### Auditing and reporting

Existing reports include:

- `technical_audit_report.md`
- `AUDIT_CORRECTIONS_SUMMARY.md`
- `PHASE3_SUMMARY.md`
- `reports/data_leakage_resolution.md`
- `reports/smote_exploration_guide.md`
- `phase2_model_training_outputs/reports/model_comparison_report.md`
- `phase3_model_optimization/reports/optimization_report.md`
- Kiro requirements, design, and task specifications under `.kiro/specs/ml-model-training/`.

## 4. Existing Experimental Results

### Baseline held-out test results

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC | PR-AUC |
|---|---:|---:|---:|---:|---:|---:|
| Logistic Regression | 0.7998 | 0.0905 | 0.5949 | 0.1571 | 0.7527 | 0.3155 |
| Random Forest | 0.9673 | 0.4186 | 0.1139 | 0.1791 | 0.7155 | 0.1859 |
| Decision Tree | 0.7899 | 0.0630 | 0.4114 | 0.1093 | 0.6305 | 0.1173 |
| KNN | 0.9683 | 0.0000 | 0.0000 | 0.0000 | 0.5554 | 0.0392 |

The baseline reports document the severe 96%/4% class imbalance and explain KNN's all-negative predictions.

### Optimized held-out test results

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC | PR-AUC |
|---|---:|---:|---:|---:|---:|---:|
| Logistic Regression | 0.9696 | 0.6471 | 0.0696 | 0.1257 | 0.7529 | 0.3122 |
| Random Forest | 0.9696 | 0.5806 | 0.1139 | 0.1905 | 0.7070 | 0.2054 |
| Decision Tree | 0.7984 | 0.0649 | 0.4051 | 0.1119 | 0.6157 | 0.0684 |
| KNN | 0.9677 | 0.2222 | 0.0127 | 0.0240 | 0.5581 | 0.0427 |

Selected Phase-3 parameters:

- Logistic Regression: `C=1.0`, `penalty=l1`, `solver=liblinear`, `class_weight=None`
- Random Forest: `n_estimators=200`, `max_depth=20`, `min_samples_split=50`, `min_samples_leaf=10`, `class_weight=balanced_subsample`, `max_features=sqrt`
- Decision Tree: `max_depth=5`, `min_samples_split=10`, `min_samples_leaf=20`, `class_weight=balanced`, `criterion=gini`, `ccp_alpha=0.01`
- KNN: `n_neighbors=3`, `weights=uniform`, `metric=euclidean`, `p=1`

## 5. Generated Visualizations

Located under `phase2_model_training_outputs/visualizations/`:

- Individual and combined confusion matrices.
- ROC curve comparison.
- Precision-recall curve comparison.
- Random Forest feature-importance chart.

Located under `phase3_model_optimization/visualizations/`:

- `baseline_vs_optimized_comparison.png`.

No project-specific per-model optimized ROC, PR, threshold, or CV-learning visualizations were identified.

## 6. Missing or Incomplete Deliverables

- No formal automated test suite or `tests/` directory was identified.
- No reproducibility-pass record was identified. `reproducibility_log.txt` shows the rerun pipeline reached report completion but then raised a Windows console/character-encoding error while printing the completion summary.
- Threshold optimization is implemented in `threshold_optimizer.py`, but no integrated threshold-search results or threshold-curves visualization are present.
- SMOTE is documented as an exploration guide only; no SMOTE experiment implementation or result artifacts are present.
- The optimization pipeline contains a placeholder `evaluate_on_test_set()` method. The actual `evaluate_all_on_test()` implementation is the method used for Phase-3 output.
- No independent external holdout, nested participant-aware validation, bootstrap confidence intervals, or uncertainty/error bars were identified.
- No deployment, model-serving, API, inference CLI, or clinical monitoring application was identified.
- No clinical-validation or real-world dataset evidence was identified.
- No package lock file or pinned environment file was identified. `requirements.txt` uses minimum-version constraints rather than exact versions.
- No project-level test configuration or CI workflow was identified.
- The audit helper contains a potentially contradictory KNN statement in `audit_verification.py`: the report states TN=4880, FP=2, FN=158, TP=0, while the local branch under the KNN investigation prints FP=0 for one class-only case. The confusion-matrix findings in the technical report and metrics files are internally consistent with FP=2.
- Some phase logs contain UTF-16 or escaped Unicode text and may be difficult to read in standard editors.

## 7. Potential Technical Problems

1. The baseline and optimization workflows both rely on a fixed pre-existing `split` column. This is useful only if the original split was generated correctly and remains documented in the preprocessing notebook.
2. The Phase-1 notebook appears to contain train/test handling and scaling; historical reports claim a combined-data scaling issue was corrected before model-ready reuse. The current model-ready file should be reverified in future checks because the raw notebook/result lineage is critical.
3. Imputation timing should be independently proven to occur inside the training side only. The project has leakage checks, but the static report does not replace a rerunnable, fold-safe preprocessing audit.
4. Phase-3 uses manual preprocessing plus model fitting. It does not package preprocessing and model fitting in a single scikit-learn `Pipeline`, so deployment could accidentally omit or repeat scaling.
5. Randomized-search coverage is limited to 30 samples for RF and DT. The saved CV CSVs should be interpreted as partial searches, not exhaustive optimization.
6. Optimized KNN and overall minority-class performance remain weak. Accuracy is dominated by the 96.87% negative test class.
7. Optimized Logistic Regression substantially improves precision but collapses recall, making the default-threshold choice inappropriate for recall-oriented distress detection.
8. `except:` and broad exception handling exist in parts of the optimization/evaluation code. These should be narrowed for reliable diagnostics.
9. Several scripts use relative paths and may fail when launched outside the project root.
10. The virtual environments contain many unrelated package files and should not be committed or treated as source deliverables.
11. The training/reproducibility helper removes and restores output directories during execution. This is not ideal for a future clean CI reproducibility check.

## 8. Recommended Remaining Tasks

1. Run a lightweight, read-only audit that validates the existing artifacts, CSV dimensions, metric consistency, participant overlap, and model loading without retraining.
2. Correct the `audit_verification.py` KNN message only if a future validation pass confirms the inconsistency.
3. Add a small reproducibility test that compares metrics and does not destructively back up/restore directories.
4. Resolve the Windows Unicode-printing failure in `src/train_all.py` and verify a complete rerun.
5. Add unit tests for data loading, split integrity, preprocessing, metric consistency, and each model trainer.
6. Package preprocessing and estimators into reusable pipelines for baseline and optimized models.
7. Add threshold analysis using validation-only predictions, plus threshold-curves and recommended operating points.
8. If scientifically justified, run SMOTE through participant-aware nested CV while keeping the held-out test set untouched.
9. Add confidence intervals or participant-level fold summaries for model performance.
10. Produce final model cards documenting intended use, limitations, excluded populations, error tradeoffs, and non-clinical status.
11. Add pinned dependency versions and a clean environment setup file for reproducible execution.
12. Keep the project explicitly framed as a synthetic educational/research prototype until real-world clinical validation exists.
