# Implementation Plan: ML Model Training System

## Overview

This implementation plan converts the ML Model Training design into discrete coding tasks. The system implements a binary classification pipeline that fixes data leakage issues, trains four classifiers (Logistic Regression, Random Forest, Decision Tree, KNN), and generates comprehensive evaluation artifacts. The implementation follows a modular Python architecture with 8 core components organized in a src/ directory.

## Tasks

- [x] 1. Set up project structure and dependencies
  - Create directory structure: src/, models/, evaluation/classification_reports/, visualizations/{confusion_matrices,roc_curves,pr_curves,feature_importance,charts}/, reports/
  - Create requirements.txt with dependencies: pandas>=1.3.0, numpy>=1.21.0, scikit-learn>=1.0.0, matplotlib>=3.4.0, seaborn>=0.11.0, joblib>=1.0.0
  - Create __init__.py files for Python package structure
  - Verify datasets/model_ready/autism_assistive_monitoring_model_ready.csv exists
  - _Requirements: 1.1, 14.1, 14.2_

- [x] 2. Implement Data Loader Module
  - [x] 2.1 Create DataLoader class in src/data_loader.py
    - Implement __init__(dataset_path: str) method
    - Implement load_dataset() method to read CSV with pandas
    - Implement validate_structure() to check 24,192 rows, 27 columns, split values, target values
    - Implement check_participant_overlap() to verify no participant in both train and test
    - Implement get_split_data() to separate train and test DataFrames
    - Implement log_statistics() to report dataset counts and class distributions
    - Add error handling for FileNotFoundError, ValueError with descriptive messages
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 18.1, 18.2, 18.3, 18.4, 18.5, 18.6_

- [x] 3. Implement Feature Preprocessing Module
  - [x] 3.1 Create FeaturePreprocessor class in src/preprocessing.py
    - Implement __init__(random_state: int = 42) with StandardScaler initialization
    - Implement identify_feature_columns() to get 23 features (exclude split, record_id, participant_group, distress_event_label)
    - Implement prepare_features_and_target() to extract X_train, y_train, X_test, y_test
    - Implement fit_scaler() to fit StandardScaler on training data ONLY
    - Implement transform_features() to scale both train and test with training parameters
    - Implement save_scaler() to persist scaler with joblib
    - Implement get_scaler_metadata() to document fitted parameters
    - Add validation for missing values in features
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 15.1, 15.2, 15.3_

- [x] 4. Implement Logistic Regression Trainer Module
  - [x] 4.1 Create LogisticRegressionTrainer class in src/logistic_regression.py
    - Implement __init__ with LogisticRegression(max_iter=1000, random_state=42, class_weight='balanced')
    - Implement train(X_train, y_train) method to fit the model
    - Implement predict(X) and predict_proba(X) methods
    - Implement save_model(output_dir) to save model and metadata with joblib
    - Implement get_model_info() to return model details
    - Add logging for training start, completion, and hyperparameters
    - Save metadata JSON with model_name, hyperparameters, training_timestamp, feature_list
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 20.1, 20.2, 20.3, 20.4_

- [x] 5. Implement Random Forest Trainer Module
  - [x] 5.1 Create RandomForestTrainer class in src/random_forest.py
    - Implement __init__ with RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, class_weight='balanced')
    - Implement train(X_train, y_train) method to fit the ensemble
    - Implement extract_feature_importance(feature_names) to get importance scores
    - Implement predict(X) and predict_proba(X) methods
    - Implement save_model(output_dir) to save model, metadata, and feature_importance.csv
    - Implement get_model_info() to return model details
    - Add logging for training progress and feature importance extraction
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 20.1, 20.2, 20.3_

- [x] 6. Implement Decision Tree Trainer Module
  - [x] 6.1 Create DecisionTreeTrainer class in src/decision_tree.py
    - Implement __init__ with DecisionTreeClassifier(max_depth=10, min_samples_split=50, random_state=42, class_weight='balanced')
    - Implement train(X_train, y_train) method to fit the tree
    - Implement predict(X) and predict_proba(X) methods
    - Implement save_model(output_dir) to save model and metadata
    - Implement get_tree_depth() to return actual tree depth
    - Implement get_model_info() to return model details
    - Add logging for training completion
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 20.1, 20.2, 20.3_

- [x] 7. Implement KNN Trainer Module
  - [x] 7.1 Create KNNTrainer class in src/knn.py
    - Implement __init__ with KNeighborsClassifier(n_neighbors=5, metric='minkowski')
    - Implement train(X_train, y_train) method to store training instances
    - Implement predict(X) and predict_proba(X) methods
    - Implement save_model(output_dir) to save model and metadata
    - Implement get_model_info() to return model details
    - Add metadata note documenting class_weight_support: False
    - Add logging for training completion
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 20.1, 20.2, 20.3_

- [x] 8. Checkpoint - Ensure core modules are complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Implement Evaluation Module
  - [~] 9.1 Create ModelEvaluator class in src/evaluation.py
    - Implement __init__(output_dir) with directory creation for metrics/, visualizations/, reports/
    - Implement compute_metrics() to calculate precision, recall, F1, accuracy, ROC-AUC, PR-AUC, confusion matrix
    - Implement save_metrics() to save metrics as JSON files
    - Use scikit-learn metrics: classification_report, confusion_matrix, roc_auc_score, average_precision_score
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 14.5_
  
  - [~] 9.2 Add confusion matrix visualization methods
    - Implement plot_confusion_matrix() to create individual heatmaps with seaborn
    - Implement plot_all_confusion_matrices() to create 2×2 subplot grid
    - Save visualizations as 300-dpi PNG files in visualizations/confusion_matrices/
    - Add proper axis labels ("Predicted", "Actual") and color gradients
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 14.6_
  
  - [~] 9.3 Add ROC and PR curve visualization methods
    - Implement plot_roc_curves() to create multi-model ROC comparison with diagonal reference line
    - Implement plot_precision_recall_curves() to create multi-model PR comparison with baseline reference
    - Compute curve coordinates using roc_curve() and precision_recall_curve()
    - Label each curve with model name and AUC score
    - Save as 300-dpi PNG files in visualizations/roc_curves/ and visualizations/pr_curves/
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 14.6_
  
  - [~] 9.4 Add feature importance visualization method
    - Implement plot_feature_importance() to create horizontal bar chart for top 15 features
    - Sort features by importance score descending
    - Add axis labels and title
    - Save as 300-dpi PNG file in visualizations/feature_importance/
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 14.6_
  
  - [~] 9.5 Add comparison report generation methods
    - Implement create_comparison_table() to build DataFrame with all model metrics
    - Implement generate_comparison_report() to create markdown-formatted report with table, findings, recommendations
    - Implement save_comparison_report() to save report to reports/model_comparison_report.md
    - Highlight best-performing model for each metric
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 14.7_

- [ ] 10. Implement Training Orchestrator
  - [~] 10.1 Create TrainingPipeline class in src/train_all.py
    - Implement __init__(dataset_path, output_dir, random_state=42)
    - Initialize all component instances: DataLoader, FeaturePreprocessor, ModelEvaluator
    - Create storage dictionaries for model_trainers, model_metrics, model_predictions
    - Configure logging to file (reports/training_execution.log) and console
    - _Requirements: 16.1, 16.2, 14.8_
  
  - [~] 10.2 Implement pipeline orchestration methods
    - Implement run() method as main pipeline coordinator
    - Implement _load_data() to execute data loading and validation
    - Implement _preprocess_features() to execute feature scaling with leakage prevention
    - Implement _train_all_models() to train all 4 classifiers sequentially
    - Implement _evaluate_all_models() to compute metrics and generate all visualizations
    - Implement _generate_reports() to create comparison reports
    - Add try-except blocks with comprehensive error logging
    - _Requirements: 16.3, 16.4, 16.5, 16.6, 17.1, 17.2, 17.3, 17.4, 17.5_
  
  - [~] 10.3 Create main() entry point function
    - Set configuration constants: DATASET_PATH, OUTPUT_DIR, RANDOM_STATE=42
    - Instantiate TrainingPipeline with configuration
    - Execute pipeline.run()
    - Print completion summary with output directory locations
    - Add if __name__ == '__main__' guard
    - _Requirements: 14.3, 14.4, 14.7, 14.8_

- [ ] 11. Create documentation reports
  - [~] 11.1 Generate data leakage resolution documentation
    - Create reports/data_leakage_resolution.md
    - Document original problem: scaling on combined train+test data
    - Provide evidence with code examples showing the issue
    - Explain correction approach: fit scaler on training only
    - Include verification steps with statistical checks
    - Add best practices section
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_
  
  - [~] 11.2 Generate SMOTE exploration guidance
    - Create reports/smote_exploration_guide.md
    - Explain what SMOTE is and when to use it
    - Document safe SMOTE integration using imbalanced-learn Pipeline
    - Provide code examples for correct application (training only)
    - Explain SMOTE parameters and sampling strategies
    - Document experimental design for baseline vs SMOTE comparison
    - Add warnings about limitations and when SMOTE may not help
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 19.6_

- [ ] 12. Create project README
  - [~] 12.1 Write comprehensive README.md
    - Add project title and overview
    - Document system architecture and components
    - Provide installation instructions
    - Document usage examples for running pipeline
    - Explain output directory structure
    - Add troubleshooting guide for common issues
    - Document reproducibility requirements
    - Include references to requirements and design documents
    - _Requirements: 1.1, 14.1, 16.1_

- [ ] 13. Execute end-to-end pipeline and validate outputs
  - [~] 13.1 Run complete training pipeline
    - Execute: python src/train_all.py
    - Verify pipeline completes without errors
    - Check all 4 models train successfully
    - Monitor execution log for warnings
    - _Requirements: 16.5, 16.6_
  
  - [~] 13.2 Validate all output artifacts
    - Verify models/ contains 4 model .pkl files and 4 metadata .json files plus feature_scaler.pkl
    - Verify evaluation/classification_reports/ contains 4 metrics JSON files
    - Verify visualizations/ contains all confusion matrices, ROC curves, PR curves, feature importance plots
    - Verify reports/ contains model_comparison_report.md, data_leakage_resolution.md, smote_exploration_guide.md, training_execution.log
    - Check all PNG files are 300 DPI resolution
    - _Requirements: 14.3, 14.4, 14.5, 14.6, 14.7, 14.8_
  
  - [~] 13.3 Verify correctness and reproducibility
    - Verify no participant overlap between train/test (should be logged)
    - Verify training set has ~0 mean, ~1 std after scaling
    - Verify testing set has different statistics (leakage fixed)
    - Verify all models achieve ROC-AUC > 0.5 (better than random)
    - Re-run pipeline with same random_state=42 and verify metrics match
    - Review model comparison report for reasonableness
    - _Requirements: 3.5, 18.6, 17.1, 17.2_

- [~] 14. Final checkpoint - Review and documentation
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- All model training tasks (4-7) are independent and can be developed in parallel after the data pipeline is complete
- The evaluation module (task 9) depends on model trainer interfaces being defined but can be developed in parallel
- Use Python 3.8+ with scikit-learn for all implementations
- All models use random_state=42 for reproducibility
- Class weights ('balanced') automatically handle 96% vs 4% class imbalance
- Feature scaling uses ONLY training data to prevent data leakage
- All visualizations must be saved at 300 DPI resolution
- Comprehensive logging throughout pipeline execution tracks progress and errors
- Testing tasks verify data leakage is fixed and no participant overlap exists
- The orchestrator (task 10) wires all components together in correct execution order

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3.1"] },
    { "id": 2, "tasks": ["4.1", "5.1", "6.1", "7.1"] },
    { "id": 3, "tasks": ["9.1", "9.2", "9.3", "9.4", "9.5"] },
    { "id": 4, "tasks": ["10.1", "10.2", "10.3"] },
    { "id": 5, "tasks": ["11.1", "11.2", "12.1"] },
    { "id": 6, "tasks": ["13.1"] },
    { "id": 7, "tasks": ["13.2", "13.3"] }
  ]
}
```
