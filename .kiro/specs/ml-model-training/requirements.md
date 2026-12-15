# Requirements Document

## Introduction

This requirements document defines the ML Model Training system for the Autism Assistive Monitoring project. The system implements four classification algorithms to predict distress events from wearable sensor and environmental data. The system must address data leakage issues in the existing preprocessing pipeline, properly standardize features, and handle severe class imbalance while generating comprehensive performance metrics for model comparison.

## Glossary

- **Model_Training_System**: The complete machine learning pipeline that loads data, fixes preprocessing issues, trains classifiers, and evaluates performance
- **Feature_Scaler**: The StandardScaler component that normalizes feature values using training data statistics only
- **Classifier**: A binary classification model that predicts distress events (Logistic Regression, Random Forest, Decision Tree, or KNN)
- **Model_Ready_Dataset**: The preprocessed CSV file containing 24,192 observations with train/test split assignments, 23 feature columns, and the target label
- **Training_Set**: The subset of observations where split='train' (19,152 rows, 19 participants)
- **Testing_Set**: The subset of observations where split='test' (5,040 rows, 5 participants)
- **Target_Variable**: The distress_event_label binary column (0=no distress, 1=distress event)
- **Feature_Columns**: The 23 predictor columns including physiological sensors, environmental context, and one-hot encoded categories
- **Metadata_Columns**: Non-predictor columns (split, record_id, participant_group) excluded from model input
- **Performance_Metrics**: Quantitative evaluation measures including precision, recall, F1-score, ROC-AUC, and PR-AUC
- **Confusion_Matrix**: A 2×2 matrix showing true positives, true negatives, false positives, and false negatives
- **Class_Imbalance**: The uneven distribution where 96% of observations are negative class (no distress)
- **Data_Leakage**: The contamination where test set information influences training, specifically through scaling on combined train+test data
- **Visualization_Artifacts**: PNG image files showing model performance comparisons, confusion matrices, and ROC curves

## Requirements

### Requirement 1: Load and Validate Model-Ready Dataset

**User Story:** As a data scientist, I want to load the model-ready dataset and validate its structure, so that I can ensure the data is correct before training models.

#### Acceptance Criteria

1. WHEN the model-ready dataset file path is provided, THE Model_Training_System SHALL load the CSV file into memory
2. THE Model_Training_System SHALL verify that the dataset contains exactly 24,192 rows
3. THE Model_Training_System SHALL verify that the dataset contains exactly 27 columns (23 features + split + record_id + participant_group + distress_event_label)
4. THE Model_Training_System SHALL verify that the split column contains only 'train' and 'test' values
5. THE Model_Training_System SHALL verify that the Training_Set contains 19,152 rows and the Testing_Set contains 5,040 rows
6. THE Model_Training_System SHALL verify that the Target_Variable contains only 0 and 1 values
7. IF any validation check fails, THEN THE Model_Training_System SHALL raise a descriptive error message and halt execution

### Requirement 2: Separate Features from Target and Metadata

**User Story:** As a data scientist, I want to properly separate feature columns from the target variable and metadata, so that only valid predictors are used for training.

#### Acceptance Criteria

1. THE Model_Training_System SHALL identify the 23 Feature_Columns by excluding split, record_id, participant_group, and distress_event_label
2. THE Model_Training_System SHALL extract the Target_Variable (distress_event_label) as a separate array for both Training_Set and Testing_Set
3. THE Model_Training_System SHALL extract Feature_Columns as separate matrices X_train (19,152 × 23) and X_test (5,040 × 23)
4. THE Model_Training_System SHALL verify that Feature_Columns contain no missing values
5. THE Model_Training_System SHALL log the class distribution showing percentage of positive and negative samples in both Training_Set and Testing_Set

### Requirement 3: Fix Data Leakage Through Proper Feature Scaling

**User Story:** As a data scientist, I want to re-standardize features using only training data statistics, so that I can eliminate data leakage from the preprocessing pipeline.

#### Acceptance Criteria

1. THE Feature_Scaler SHALL fit its parameters (mean and standard deviation) using only the Training_Set Feature_Columns
2. THE Feature_Scaler SHALL transform the Training_Set Feature_Columns using the fitted parameters
3. THE Feature_Scaler SHALL transform the Testing_Set Feature_Columns using the same fitted parameters from Training_Set
4. WHEN Feature_Scaler processes any feature column, THE Feature_Scaler SHALL produce transformed values with approximately zero mean and unit standard deviation for the Training_Set
5. THE Model_Training_System SHALL verify that no Testing_Set information influenced the Feature_Scaler parameters
6. THE Model_Training_System SHALL save the fitted Feature_Scaler to disk for future use

### Requirement 4: Train Logistic Regression Classifier

**User Story:** As a data scientist, I want to train a Logistic Regression model, so that I can establish a linear baseline for distress event prediction.

#### Acceptance Criteria

1. THE Model_Training_System SHALL initialize a Logistic Regression Classifier with max_iter=1000, random_state=42, and class_weight='balanced'
2. WHEN the scaled Training_Set is provided, THE Classifier SHALL fit its parameters to predict the Target_Variable
3. THE Classifier SHALL generate probability predictions for both Training_Set and Testing_Set
4. THE Classifier SHALL generate binary class predictions for both Training_Set and Testing_Set
5. THE Model_Training_System SHALL save the trained Classifier to disk with filename 'logistic_regression_model.pkl'

### Requirement 5: Train Random Forest Classifier

**User Story:** As a data scientist, I want to train a Random Forest model, so that I can capture non-linear patterns and feature interactions in distress prediction.

#### Acceptance Criteria

1. THE Model_Training_System SHALL initialize a Random Forest Classifier with n_estimators=100, max_depth=10, random_state=42, and class_weight='balanced'
2. WHEN the scaled Training_Set is provided, THE Classifier SHALL fit its parameters to predict the Target_Variable
3. THE Classifier SHALL generate probability predictions for both Training_Set and Testing_Set
4. THE Classifier SHALL generate binary class predictions for both Training_Set and Testing_Set
5. THE Model_Training_System SHALL extract and save feature importance scores ranked from highest to lowest
6. THE Model_Training_System SHALL save the trained Classifier to disk with filename 'random_forest_model.pkl'

### Requirement 6: Train Decision Tree Classifier

**User Story:** As a data scientist, I want to train a Decision Tree model, so that I can create an interpretable rule-based classifier for distress events.

#### Acceptance Criteria

1. THE Model_Training_System SHALL initialize a Decision Tree Classifier with max_depth=10, min_samples_split=50, random_state=42, and class_weight='balanced'
2. WHEN the scaled Training_Set is provided, THE Classifier SHALL fit its parameters to predict the Target_Variable
3. THE Classifier SHALL generate probability predictions for both Training_Set and Testing_Set
4. THE Classifier SHALL generate binary class predictions for both Training_Set and Testing_Set
5. THE Model_Training_System SHALL save the trained Classifier to disk with filename 'decision_tree_model.pkl'

### Requirement 7: Train K-Nearest Neighbors Classifier

**User Story:** As a data scientist, I want to train a KNN model, so that I can evaluate instance-based learning for distress prediction.

#### Acceptance Criteria

1. THE Model_Training_System SHALL initialize a K-Nearest Neighbors Classifier with n_neighbors=5 and metric='minkowski'
2. WHEN the scaled Training_Set is provided, THE Classifier SHALL fit its parameters to predict the Target_Variable
3. THE Classifier SHALL generate probability predictions for both Training_Set and Testing_Set
4. THE Classifier SHALL generate binary class predictions for both Training_Set and Testing_Set
5. THE Model_Training_System SHALL save the trained Classifier to disk with filename 'knn_model.pkl'

### Requirement 8: Compute Classification Performance Metrics

**User Story:** As a data scientist, I want to calculate comprehensive performance metrics for each model, so that I can quantitatively compare their effectiveness.

#### Acceptance Criteria

1. WHEN a Classifier generates predictions on the Testing_Set, THE Model_Training_System SHALL compute precision, recall, and F1-score for both classes
2. THE Model_Training_System SHALL compute the Confusion_Matrix showing true positives, true negatives, false positives, and false negatives
3. THE Model_Training_System SHALL compute ROC-AUC score using probability predictions
4. THE Model_Training_System SHALL compute PR-AUC (Precision-Recall Area Under Curve) score using probability predictions
5. THE Model_Training_System SHALL compute accuracy score for reference
6. THE Model_Training_System SHALL organize all Performance_Metrics into a structured summary for each Classifier
7. THE Model_Training_System SHALL save Performance_Metrics to a JSON file named 'model_performance_metrics.json'

### Requirement 9: Generate Confusion Matrix Visualizations

**User Story:** As a data scientist, I want to see confusion matrices for all models, so that I can understand their prediction patterns and error types.

#### Acceptance Criteria

1. WHEN a Classifier completes training and evaluation, THE Model_Training_System SHALL generate a confusion matrix heatmap visualization
2. THE Model_Training_System SHALL create a 2×2 grid visualization showing all four Confusion_Matrix values with counts
3. THE Model_Training_System SHALL label the confusion matrix axes as "Predicted" and "Actual" with class labels (0=No Distress, 1=Distress)
4. THE Model_Training_System SHALL use a color gradient to indicate the magnitude of counts in each cell
5. THE Model_Training_System SHALL save each confusion matrix as a 300-dpi PNG file named '{model_name}_confusion_matrix.png'
6. THE Model_Training_System SHALL create a combined visualization showing all four confusion matrices in a 2×2 subplot grid
7. THE Model_Training_System SHALL save the combined visualization as 'all_models_confusion_matrices.png'

### Requirement 10: Generate ROC Curve Comparison Visualization

**User Story:** As a data scientist, I want to compare ROC curves for all models, so that I can visually assess their discrimination ability across different thresholds.

#### Acceptance Criteria

1. WHEN all Classifiers complete evaluation, THE Model_Training_System SHALL compute ROC curve coordinates (false positive rate, true positive rate) for each Classifier
2. THE Model_Training_System SHALL create a single plot showing all four ROC curves on the same axes
3. THE Model_Training_System SHALL plot a diagonal reference line representing random chance (AUC=0.5)
4. THE Model_Training_System SHALL label each ROC curve with the Classifier name and its ROC-AUC score
5. THE Model_Training_System SHALL add a legend, axis labels ("False Positive Rate", "True Positive Rate"), and title ("ROC Curve Comparison")
6. THE Model_Training_System SHALL save the ROC comparison visualization as a 300-dpi PNG file named 'roc_curves_comparison.png'

### Requirement 11: Generate Precision-Recall Curve Visualization

**User Story:** As a data scientist, I want to compare Precision-Recall curves for all models, so that I can assess their performance on the imbalanced dataset.

#### Acceptance Criteria

1. WHEN all Classifiers complete evaluation, THE Model_Training_System SHALL compute Precision-Recall curve coordinates (recall, precision) for each Classifier
2. THE Model_Training_System SHALL create a single plot showing all four PR curves on the same axes
3. THE Model_Training_System SHALL plot a horizontal reference line representing the baseline positive rate (3.13%)
4. THE Model_Training_System SHALL label each PR curve with the Classifier name and its PR-AUC score
5. THE Model_Training_System SHALL add a legend, axis labels ("Recall", "Precision"), and title ("Precision-Recall Curve Comparison")
6. THE Model_Training_System SHALL save the PR curve comparison visualization as a 300-dpi PNG file named 'precision_recall_curves_comparison.png'

### Requirement 12: Generate Feature Importance Visualization

**User Story:** As a data scientist, I want to see which features are most important for the Random Forest model, so that I can understand what drives distress predictions.

#### Acceptance Criteria

1. WHEN the Random Forest Classifier completes training, THE Model_Training_System SHALL extract feature importance scores for all 23 Feature_Columns
2. THE Model_Training_System SHALL sort features by importance score in descending order
3. THE Model_Training_System SHALL create a horizontal bar chart showing the top 15 most important features
4. THE Model_Training_System SHALL label each bar with the feature name and its importance score
5. THE Model_Training_System SHALL add axis labels ("Importance Score", "Feature") and title ("Random Forest Feature Importance - Top 15 Features")
6. THE Model_Training_System SHALL save the feature importance visualization as a 300-dpi PNG file named 'feature_importance_random_forest.png'

### Requirement 13: Generate Model Comparison Summary Report

**User Story:** As a data scientist, I want a comprehensive summary report comparing all models, so that I can make informed decisions about which model to deploy.

#### Acceptance Criteria

1. WHEN all Classifiers complete training and evaluation, THE Model_Training_System SHALL create a comparison table with rows for each Classifier
2. THE Model_Training_System SHALL include columns for Precision, Recall, F1-Score (for positive class), ROC-AUC, and PR-AUC
3. THE Model_Training_System SHALL highlight the best-performing model for each metric
4. THE Model_Training_System SHALL generate a markdown-formatted report including the comparison table, key findings, and recommendations
5. THE Model_Training_System SHALL save the summary report as 'model_comparison_report.md'
6. THE Model_Training_System SHALL print the comparison table to console output for immediate review

### Requirement 14: Create Reproducible Output Directory Structure

**User Story:** As a data scientist, I want all training artifacts organized in a standard directory structure, so that I can easily locate models, metrics, and visualizations.

#### Acceptance Criteria

1. THE Model_Training_System SHALL create a root output directory named 'phase2_model_training_outputs'
2. THE Model_Training_System SHALL create subdirectories: 'models', 'metrics', 'visualizations', and 'reports'
3. THE Model_Training_System SHALL save all trained Classifier files to 'models/' subdirectory
4. THE Model_Training_System SHALL save the fitted Feature_Scaler to 'models/' subdirectory with filename 'feature_scaler.pkl'
5. THE Model_Training_System SHALL save all Performance_Metrics JSON files to 'metrics/' subdirectory
6. THE Model_Training_System SHALL save all Visualization_Artifacts PNG files to 'visualizations/' subdirectory
7. THE Model_Training_System SHALL save all report files to 'reports/' subdirectory
8. THE Model_Training_System SHALL log the full path of each saved artifact to console output

### Requirement 15: Document Data Leakage Issue and Resolution

**User Story:** As a data scientist, I want clear documentation of the data leakage issue discovered and how it was fixed, so that future practitioners understand the preprocessing correction.

#### Acceptance Criteria

1. THE Model_Training_System SHALL generate a markdown document describing the original data leakage problem
2. THE Model_Training_System SHALL document the evidence of leakage (features standardized on combined train+test data)
3. THE Model_Training_System SHALL explain the correction approach (re-scaling using training data only)
4. THE Model_Training_System SHALL include code examples showing the correct scaling procedure
5. THE Model_Training_System SHALL document the impact of the correction on model performance if measurable
6. THE Model_Training_System SHALL save the documentation as 'data_leakage_resolution.md' in the reports subdirectory

### Requirement 16: Implement Execution Logging and Progress Tracking

**User Story:** As a data scientist, I want detailed logging during model training, so that I can monitor progress and diagnose issues.

#### Acceptance Criteria

1. WHEN the Model_Training_System starts execution, THE Model_Training_System SHALL log the start timestamp and configuration parameters
2. THE Model_Training_System SHALL log each major step: data loading, validation, feature scaling, model training, evaluation, and artifact saving
3. WHEN each Classifier begins training, THE Model_Training_System SHALL log the Classifier name and hyperparameters
4. WHEN each Classifier completes evaluation, THE Model_Training_System SHALL log key Performance_Metrics (Precision, Recall, F1, ROC-AUC)
5. THE Model_Training_System SHALL log the completion timestamp and total execution time
6. THE Model_Training_System SHALL save all logs to 'training_execution.log' in the reports subdirectory

### Requirement 17: Handle Class Imbalance Through Class Weights

**User Story:** As a data scientist, I want classifiers to account for the severe class imbalance, so that models don't simply predict the majority class.

#### Acceptance Criteria

1. WHEN initializing Logistic Regression, Random Forest, or Decision Tree Classifiers, THE Model_Training_System SHALL set class_weight='balanced'
2. THE Model_Training_System SHALL compute and log the effective class weights for the Training_Set
3. THE Model_Training_System SHALL document that class_weight='balanced' automatically adjusts weights inversely proportional to class frequencies
4. THE Model_Training_System SHALL note that KNN does not support class weights and should be evaluated with this limitation in mind
5. THE Model_Training_System SHALL include class weight strategy in the model comparison report

### Requirement 18: Validate No Participant Overlap Between Splits

**User Story:** As a data scientist, I want confirmation that no participant appears in both training and testing sets, so that I can trust the evaluation is unbiased.

#### Acceptance Criteria

1. THE Model_Training_System SHALL extract unique participant identifiers from Training_Set (participant_group column)
2. THE Model_Training_System SHALL extract unique participant identifiers from Testing_Set (participant_group column)
3. THE Model_Training_System SHALL compute the intersection of training and testing participant sets
4. THE Model_Training_System SHALL verify that the intersection is empty (no participant overlap)
5. THE Model_Training_System SHALL log the count of unique participants in each split (19 training, 5 testing)
6. IF any participant appears in both splits, THEN THE Model_Training_System SHALL raise an error and halt execution

### Requirement 19: Provide SMOTE Exploration Guidance

**User Story:** As a data scientist, I want guidance on optionally exploring SMOTE for handling class imbalance, so that I understand when and how to apply it safely.

#### Acceptance Criteria

1. THE Model_Training_System SHALL generate documentation explaining SMOTE (Synthetic Minority Over-sampling Technique)
2. THE Model_Training_System SHALL document that SMOTE must only be applied to Training_Set after train-test split
3. THE Model_Training_System SHALL provide code examples showing safe SMOTE integration using imbalanced-learn Pipeline
4. THE Model_Training_System SHALL document that SMOTE should be compared against class_weight='balanced' baseline
5. THE Model_Training_System SHALL note that SMOTE is optional and not required for initial model training
6. THE Model_Training_System SHALL save SMOTE guidance as 'smote_exploration_guide.md' in the reports subdirectory

### Requirement 20: Save Trained Models with Versioning Metadata

**User Story:** As a data scientist, I want trained models saved with version metadata, so that I can track model provenance and reproduce results.

#### Acceptance Criteria

1. WHEN saving each trained Classifier, THE Model_Training_System SHALL create a metadata JSON file alongside the model file
2. THE Model_Training_System SHALL include in metadata: model name, training timestamp, hyperparameters, feature list, random_state, and scikit-learn version
3. THE Model_Training_System SHALL save metadata with filename pattern '{model_name}_metadata.json'
4. THE Model_Training_System SHALL include the Feature_Scaler metadata documenting fitted mean and standard deviation for each feature
5. THE Model_Training_System SHALL log the location of each saved model and its corresponding metadata file
