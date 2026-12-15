# Final Technical Validation Report

**Validation date:** 2026-12-15
**Scope:** Independent read-only inspection of existing datasets, source artifacts, saved models, metrics, visualizations, and reports.
**Restrictions respected:** No training, optimization, package installation, dataset/model/report/source modification, deletion, overwrite, move, or expensive pipeline execution was performed.

## 1. Executive Summary

The project has substantial and internally organized deliverables. The documented participant-level split, 23 model features, severe class imbalance, and leakage-resistant baseline and Phase-3 preprocessing are supported by the model-ready CSV and source code.

Key remaining concerns are:

- Random Forest and Decision Tree `.pkl` files could not be loaded under scikit-learn 1.10.0, but all four load successfully under the separate scikit-learn 1.9.1 compatibility environment.
- The project environment uses scikit-learn 1.10.0, while the artifact-loading warnings show that saved estimators were created with scikit-learn 1.9.1.
- The previous technical audit production/deployment wording has been corrected.
- The reproducibility rerun report shows a logging Unicode/encoding failure after the pipeline completed.
- Threshold optimization and SMOTE remain documented/planned rather than fully implemented experimental deliverables.

## 2. Dataset Integrity Results

| Check | Status | Evidence |
|---|---|---|
| Raw dataset readable | PASS | `autism_assistive_monitoring_raw.csv`: 24,224 rows x 21 columns |
| Cleaned dataset readable | PASS | `Cleaned and model ready dataset/autism_assistive_monitoring_cleaned.csv`: 24,192 rows x 23 columns, 0 missing values |
| Model-ready dataset readable | PASS | `Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv`: 24,192 rows x 27 columns, 0 missing values |
| Data dictionary readable | PASS | `data_dictionary.csv`: 21 rows x 4 columns |
| Documented model-ready dimensions | PASS | The 24,192 x 27 dimensions match project documentation |
| Train/test row counts | PASS | 19,152 training rows and 5,040 test rows |
| Participant counts | PASS | 19 training participants and 5 test participants |
| Participant overlap | PASS | 0 overlap between `participant_group` values |
| Class distributions | PASS | Training: 18,394 negative / 758 positive (96.04% / 3.96%); test: 4,882 negative / 158 positive (96.87% / 3.13%) |
| Expected feature count | PASS | 23 model features were identified; metadata, split, record ID, participant group, and target were excluded |

The raw-to-cleaned row reduction is consistent with preprocessing duplicate removal: 24,224 raw rows become 24,192 cleaned rows. The cleaned and model-ready datasets have no missing values.

## 3. Preprocessing and Leakage Assessment

| Check | Status | Evidence |
|---|---|---|
| Baseline scaler fit on training data only | PASS | `src/preprocessing.py` calls `fit_scaler(X_train)` and later calls `transform(X_test)` |
| Baseline test transform uses training parameters | PASS | `src/preprocessing.py:fit_scaler()` and `transform_features()` implement fit-then-transform correctly |
| Independent test scaling behavior | PASS | Independent recomputation produced training mean range about -8.53e-17 to 5.94e-17, training standard-deviation range 1.0; test mean range -1.393337645 to 1.132011039 and test standard-deviation range 0.811481133 to 1.225083049 |
| Participant-aware split | PASS | Independent CSV analysis found 19/5 participant groups and 0 overlap |
| Phase-3 fold-level scaler isolation | PASS | `src/optimization/base_optimizer.py` creates a new `StandardScaler` inside every `GroupKFold` training fold and transforms the validation fold |
| Imputation leakage | NOT VERIFIED / PASS at documented output level | The notebook performs hierarchical imputation before the split, but the medians are based on same-participant/same-activity or same-participant values; the notebook reports no remaining gaps and 0 global-median uses for Step 2. The available code/artifacts do not establish a full fold-safe imputation rerun if preprocessing were reapplied within each future CV fold |

The apparent training leakage concern is not confirmed: test rows do not appear to influence the historical baseline scaler. The imputation design avoids cross-participant flow for the 3,211 documented imputed cells, but future reruns should apply imputation inside the split/CV protocol rather than pre-impute across the full dataset.

## 4. Model Artifact Verification

| Artifact | Status | Evidence |
|---|---|---|
| Baseline Logistic Regression | PASS | `phase2_model_training_outputs/models/logistic_regression_model.pkl` exists and loaded/predicted in the available environment |
| Baseline Random Forest | PASS in 1.9.1 / INCOMPATIBLE in 1.10.0 | `phase2_model_training_outputs/models/random_forest_model.pkl` loaded successfully as `RandomForestClassifier` in `.venv-compat`; the original 1.10.0 environment raised `TypeError: __cinit__() takes exactly 4 positional arguments (3 given)` |
| Baseline Decision Tree | PASS in 1.9.1 / INCOMPATIBLE in 1.10.0 | `phase2_model_training_outputs/models/decision_tree_model.pkl` loaded successfully as `DecisionTreeClassifier` in `.venv-compat` |
| Baseline KNN | PASS | `phase2_model_training_outputs/models/knn_model.pkl` exists and loaded/predicted in the available environment |
| Optimized Logistic Regression | PASS | `phase3_model_optimization/models/logistic_regression_optimized.pkl` exists and loaded/predicted |
| Optimized Random Forest | PASS in 1.9.1 / INCOMPATIBLE in 1.10.0 | `phase3_model_optimization/models/random_forest_optimized.pkl` loaded successfully as `RandomForestClassifier` in `.venv-compat` |
| Optimized Decision Tree | PASS in 1.9.1 / INCOMPATIBLE in 1.10.0 | `phase3_model_optimization/models/decision_tree_optimized.pkl` loaded successfully as `DecisionTreeClassifier` in `.venv-compat` |
| Optimized KNN | PASS | `phase3_model_optimization/models/knn_optimized.pkl` exists and loaded/predicted |

The load failure is tied to environment/version mismatch. The available `.venv` has scikit-learn 1.10.0, and load attempts warned that saved estimators were created with scikit-learn 1.9.1. This makes all eight artifact paths present, but only four independently loadable in the validation environment.

## 5. Baseline Results Consistency

### 5.1 Recomputed where loadable

The following model predictions exactly matched their JSON metrics and confusion matrices:

- Logistic Regression: all six numeric metrics had 0.0 maximum difference; confusion matrix was TN=3937, FP=945, FN=64, TP=94.
- KNN: all six numeric metrics had 0.0 maximum difference; confusion matrix was TN=4880, FP=2, FN=158, TP=0.

### 5.2 Cross-file consistency for Random Forest and Decision Tree

| Check | Status | Evidence |
|---|---|---|
| Random Forest JSON present | PASS | `phase2_model_training_outputs/metrics/random_forest_metrics.json` |
| Random Forest Markdown/JSON agreement | PASS | JSON F1 0.1791044776, precision 0.4186046512, recall 0.1139240506; Markdown report rounds to 0.1791, 0.4186, 0.1139 |
| Decision Tree JSON present | PASS | `phase2_model_training_outputs/metrics/decision_tree_metrics.json` |
| Decision Tree Markdown/JSON agreement | PASS | JSON F1 0.1093355761, precision 0.0630455868, recall 0.4113924051; Markdown report rounds to 0.1093, 0.0630, 0.4114 |
| Baseline confusion matrices internally sum to 5,040 | PASS | RF: 4,857+25+140+18=5,040; DT: 3,916+966+93+65=5,040 |
| Independent reload/recomputation | PASS in 1.9.1 compatibility environment | All four RF/DT files loaded successfully as their expected estimator types in `.venv-compat`; metric recomputation was not performed |

The baseline metrics JSON files agree with the baseline Markdown report. Independent reload verification was possible only for LR and KNN in this environment.

## 6. Optimized Results Consistency

| Check | Status | Evidence |
|---|---|---|
| Logistic Regression JSON/CSV/Markdown agreement | PASS | `test_results.json`, `baseline_vs_optimized.csv`, and `optimization_report.md` consistently report F1 0.1257, precision 0.6471, recall 0.0696, ROC-AUC 0.7529, PR-AUC 0.3122 |
| Random Forest JSON/CSV/Markdown agreement | PASS | All sources consistently report F1 0.1905, precision 0.5806, recall 0.1139, ROC-AUC 0.7070, PR-AUC 0.2054 |
| Decision Tree JSON/CSV/Markdown agreement | PASS | All sources consistently report F1 0.1119, precision 0.0649, recall 0.4051, ROC-AUC 0.6157, PR-AUC 0.0684 |
| KNN JSON/CSV/Markdown agreement | PASS | All sources consistently report F1 0.0240, precision 0.2222, recall 0.0127, ROC-AUC 0.5581, PR-AUC 0.0427 |
| Logistic Regression independent reload | PASS | Recomputed metrics and TN=4876/FP=6/FN=147/TP=11 exactly matched `test_results.json` |
| KNN independent reload | PASS | Recomputed metrics and TN=4875/FP=7/FN=156/TP=2 exactly matched `test_results.json` |
| RF/DT independent reload | PASS in 1.9.1 compatibility environment | The optimized RF/DT artifacts loaded successfully as their expected estimator types |

The `accuracy` field in `test_results.json` has no baseline-csv or baseline-markdown check issue because `baseline_vs_optimized.csv` omits accuracy, but the Phase-3 JSON values agree with the independent LR/KNN recomputations.

## 7. Confusion Matrix Verification

| Model | Stored/reported confusion matrix | Status |
|---|---|---|
| Baseline Logistic Regression | TN=3937, FP=945, FN=64, TP=94 | PASS |
| Baseline Random Forest | TN=4857, FP=25, FN=140, TP=18 | WARNING - mathematically internally consistent, but model reload failed |
| Baseline Decision Tree | TN=3916, FP=966, FN=93, TP=65 | WARNING - mathematically internally consistent, but model reload failed |
| Baseline KNN | TN=4880, FP=2, FN=158, TP=0 | PASS |
| Optimized Logistic Regression | TN=4876, FP=6, FN=147, TP=11 | PASS |
| Optimized Random Forest | TN=4869, FP=13, FN=140, TP=18 | WARNING - agrees across JSON/CSV/Markdown, but model reload failed |
| Optimized Decision Tree | TN=3960, FP=922, FN=94, TP=64 | WARNING - agrees across JSON/CSV/Markdown, but model reload failed |
| Optimized KNN | TN=4875, FP=7, FN=156, TP=2 | PASS |

The KNN discrepancy is not an actual contradiction in the primary artifacts: `phase2_model_training_outputs/metrics/knn_metrics.json`, `technical_audit_report.md`, and independent model prediction all report 2 false positives, 158 false negatives, 0 true positives.

One implementation-level caveat remains in `audit_verification.py`: its special branch prints that KNN predicted only class 0 if `np.unique(predictions['knn']) == [0]`. In the stored and independently validated result, KNN actually predicts 2 class-1 observations, so that branch is not the result of the current validation run. It is not itself a disagreement with the metrics, but it contains a conditional explanation that is not true for the current model/predictions and could confuse future readers.

## 8. Documentation Accuracy

| Check | Status | Evidence |
|---|---|---|
| Baseline best model by F1 identified | PASS | Baseline Markdown report correctly names Random Forest, F1=0.1791 |
| Optimized best model by F1 identified | PASS | Phase-3 summary/report identify optimized Random Forest, F1=0.1905 |
| Precision distinguished from recall | PASS | README, comparison report, and technical audit explain precision and recall separately |
| Severe imbalance acknowledged | PASS | README/report files state the 96%/4% imbalance |
| Clinical/non-clinical status acknowledged | PASS | README and technical audit state the data is synthetic and clinical effectiveness is not established |
| Unconditional clinical deployment avoided by main reports | PASS | `technical_audit_report.md` says real-world clinical deployment requires further validation |
| README production wording | PASS | `README.md` now uses "Educational/Research Prototype — Not Clinically or Operationally Validated" |
| Technical audit production wording | PASS | Production inference and deployment-ready phrasing was replaced with experimental/artifact and further-research wording |
| Phase-3 deployment recommendation | PASS | `PHASE3_SUMMARY.md` now presents Random Forest as a candidate for further research, not as deployed |
| Optimistic/no-critical-issues statements | WARNING | `technical_audit_report.md:626-641` says methodologically sound and "No Critical Methodological Issues Found," without acknowledging the later-discovered model serialization issue or reproducibility environment issue |

The core academic claims are mostly accurate. The remaining documentation problem is terminology: "production-ready," "production inference," "deployment-ready," and "Deploy" are ambiguous unless explicitly qualified as software/artifact readiness only. They should not be read as clinical or operational readiness.

## 9. Issues Identified

### Issue 1: RF/DT model serialization incompatibility

**Status: RESOLVED for load compatibility**

All four Random Forest/Decision Tree baseline and optimized artifacts load successfully in `.venv-compat` using scikit-learn 1.9.1. They remain incompatible with the current scikit-learn 1.10.0 environment.

### Issue 2: Environment version is not pinned

**Status: WARNING**

`requirements.txt` uses minimum constraints such as `scikit-learn>=1.0.0` rather than exact versions. The artifacts show model creation under 1.9.1 and validation under 1.10.0.

### Issue 3: Reproducibility rerun logging failure

**Status: WARNING**

`reproducibility_log.txt` shows the pipeline reached successful report generation and completion, then failed while printing Unicode check marks through a Windows console encoding (`charmap`). This is a script/UI issue, not evidence that metrics differed.

### Issue 4: Residual production/deployment wording

**Status: RESOLVED**

The README, technical audit, Phase-3 summary, and an additional data-leakage table now avoid misleading production/deployment claims.

### Issue 5: Threshold optimization incomplete

**Status: WARNING**

`src/optimization/threshold_optimizer.py` is present, but no integrated validation-threshold result or threshold visualization is part of the optimized deliverables. Phase-3 reports explicitly list threshold optimization as next work.

### Issue 6: SMOTE incomplete

**Status: WARNING**

`reports/smote_exploration_guide.md` is present, but no SMOTE implementation/output or comparative SMOTE results were identified.

### Issue 7: Reproducibility test is destructive

**Status: WARNING**

`reproducibility_test.py` copies, deletes, and restores `phase2_model_training_outputs`, rather than verifying outputs in an isolated or read-only location.

### Issue 8: Imputation rerun safety

**Status: NOT VERIFIED**

Historical Step 2 is documented as hierarchical participant/participant-activity median imputation, and no missing values remain. However, a rerun is required to prove full split-safe/CV-safe imputation rather than relying on the final model-ready artifact alone.

## 10. Final Submission Readiness

**Status: Ready for academic presentation**

The major numerical and participant-split findings are consistent, documentation now uses consistent prototype terminology, and all eight model artifact paths are resolved: four load in the current environment and all four load under the demonstrated 1.9.1 compatibility environment.

## 11. Recommended Actions

1. **Completed:** documentation now uses "Educational/Research Prototype — Not Clinically or Operationally Validated."
2. **Completed:** model compatibility is documented with a demonstrated scikit-learn 1.9.1 environment.
3. Pin exact package versions, especially scikit-learn, in `requirements.txt` or an environment lock file.
4. Remove or narrow the conditional KNN FP=0 explanation in `audit_verification.py`.
5. Replace Unicode check-mark printing or set encoding-safe logging, then verify the pipeline in an isolated environment.
6. Add threshold-optimization results only if independently rerun and validation-only.
7. Keep SMOTE as unimplemented future work; do not present the guide as an experimental result.

**Concise verdict:** Ready after minor corrections
