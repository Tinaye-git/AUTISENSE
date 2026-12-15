# Environment and Artifact Compatibility

**Investigation date:** 2026-12-15

## Existing Environment

| Item | Version or Value | Evidence |
|---|---|---|
| Original Python | Not verifiable exactly | The preprocessing notebook identifies a Python 3 notebook kernel, but the saved notebook does not contain an exact interpreter patch version |
| Original scikit-learn | 1.9.1 | `02_Data_Preprocessing.ipynb` reports `scikit-learn 1.9.1`; model load warnings also identify estimator creation under 1.9.1 |
| Original pandas | 3.0.6 | Reported in the preprocessing notebook output |
| Original numpy | 2.5.4 | Reported in the preprocessing notebook output |
| Original matplotlib | 3.11.2 | Reported in the preprocessing notebook output |
| Current Python | 3.13.7 | `.venv/pyvenv.cfg` and direct environment inspection |
| Current scikit-learn | 1.10.0 | Direct `.venv` package inspection |
| Current numpy | 2.5.5 | Direct `.venv` package inspection |
| Current pandas | 3.1.2 | Direct `.venv` package inspection |
| Current joblib | 1.6.0 | Direct `.venv` package inspection |
| Current matplotlib | 3.11.2 | Direct `.venv` package inspection |

The notebook environment and current `.venv` are not identical: the notebook was recorded with scikit-learn 1.9.1 and 1.9.1-era artifacts, while `.venv` currently has scikit-learn 1.10.0.

## Existing Dependency Declaration

`requirements.txt` contains minimum-version constraints:

```text
pandas>=1.3.0
numpy>=1.21.0
scikit-learn>=1.0.0
matplotlib>=3.4.0
seaborn>=0.11.0
joblib>=1.0.0
tabulate>=0.8.0
```

These constraints do not pin an exact environment and do not by themselves reproduce the artifact creation environment.

## Compatible Environment Created

A separate environment named `.venv-compat` was created for investigation. It does not replace or modify `.venv`, `.venv-1`, datasets, source files, or model artifacts.

Verified compatibility environment:

- Python: 3.13.7
- scikit-learn: 1.9.1
- numpy: 2.5.5
- scipy: 1.18.1
- joblib: 1.6.0
- threadpoolctl: 3.8.0
- cloudpickle: 3.1.3

The environment was created with:

```powershell
py -3.13 -m venv .venv-compat
.venv-compat\Scripts\python.exe -m pip install scikit-learn==1.9.1 joblib
```

## Artifact Compatibility Results

The following four artifacts were loaded only; no predictions, training, fitting, retraining, resaving, or overwrite operations were performed.

| Artifact | Current 1.10.0 Environment | `.venv-compat` with 1.9.1 |
|---|---|---|
| `phase2_model_training_outputs/models/random_forest_model.pkl` | Failed to load with tree deserialization `TypeError` | Loaded as `RandomForestClassifier` |
| `phase2_model_training_outputs/models/decision_tree_model.pkl` | Failed to load with tree deserialization `TypeError` | Loaded as `DecisionTreeClassifier` |
| `phase3_model_optimization/models/random_forest_optimized.pkl` | Failed to load with tree deserialization `TypeError` | Loaded as `RandomForestClassifier` |
| `phase3_model_optimization/models/decision_tree_optimized.pkl` | Failed to load with tree deserialization `TypeError` | Loaded as `DecisionTreeClassifier` |

The baseline and optimized Logistic Regression and KNN artifacts load in the current 1.10.0 environment.

## Reproduction Instructions

From the project root:

```powershell
py -3.13 -m venv .venv-compat
.venv-compat\Scripts\python.exe -m pip install scikit-learn==1.9.1 joblib
.venv-compat\Scripts\python.exe -c "import joblib, sklearn; print(sklearn.__version__); [joblib.load(p) for p in ['phase2_model_training_outputs/models/random_forest_model.pkl','phase2_model_training_outputs/models/decision_tree_model.pkl','phase3_model_optimization/models/random_forest_optimized.pkl','phase3_model_optimization/models/decision_tree_optimized.pkl']]"
```

No retraining or model resaving is required for loading verification.

## Unresolved Compatibility Problems

- `.venv` remains on scikit-learn 1.10.0 and cannot load the four tree artifacts from the 1.9.1 environment.
- `requirements.txt` is not pinned to scikit-learn 1.9.1 or the exact package set verified above.
- Exact original Python patch version is not documented separately from the notebook's Python 3 kernel record.
- The compatibility environment demonstrates artifact loading, not complete end-to-end pipeline or prediction reproducibility.
- Future submissions may use the compatibility environment explicitly or pin and resave artifacts in one exact documented environment.

## Reproducibility Status

Compatibility is demonstrated for loading the four affected artifacts. Full numerical reproducibility across clean environments was not claimed or rerun.
