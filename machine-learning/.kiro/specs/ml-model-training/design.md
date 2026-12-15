# Design Document: ML Model Training System

## Overview

The ML Model Training System implements a binary classification pipeline for predicting distress events in the Autism Assistive Monitoring project. The system addresses critical data leakage issues from preprocessing, trains four distinct classifiers (Logistic Regression, Random Forest, Decision Tree, K-Nearest Neighbors), and produces comprehensive evaluation artifacts including performance metrics, visualizations, and comparison reports.

### Core Design Principles

1. **Leakage Prevention**: Feature scaling uses training data statistics only, preventing test set information from influencing model training
2. **Modular Architecture**: Independent modules for data loading, preprocessing, model training, and evaluation enable maintainability and testing
3. **Participant-Level Separation**: Respects existing train/test split with 19 training participants and 5 testing participants to prevent identity leakage
4. **Class Imbalance Handling**: Uses balanced class weights to address 96% negative class distribution
5. **Reproducibility**: Fixed random seed (42) and comprehensive artifact tracking ensure reproducible experiments
6. **Comprehensive Evaluation**: Multiple metrics (precision, recall, F1, ROC-AUC, PR-AUC) provide balanced view of model performance

### Key Technical Decisions

**Decision 1: Preserve Existing Split vs. New Random Split**
- **Choice**: Use existing split column from model-ready dataset
- **Rationale**: The preprocessing phase already created participant-aware splits using GroupShuffleSplit. Creating new splits would invalidate preprocessing work and risk different participant assignments.
- **Impact**: Maintains consistency across project phases and honors participant-level separation

**Decision 2: Re-scale Features vs. Use Preprocessed Features**
- **Choice**: Re-scale features using training data only
- **Rationale**: Phase 1 preprocessing scaled features on combined train+test data, causing data leakage. Training set statistics (mean, std) were influenced by test set values.
- **Impact**: Eliminates leakage, ensures valid model evaluation, provides fair performance assessment

**Decision 3: Class Weights vs. SMOTE for Imbalance**
- **Choice**: Primary approach uses class_weight='balanced'; SMOTE as optional exploration
- **Rationale**: Class weights are simpler, don't modify training distribution, work with all scikit-learn classifiers. SMOTE requires careful pipeline integration and can introduce artifacts.
- **Impact**: Baseline models use proven approach; SMOTE guidance enables advanced experimentation

**Decision 4: Modular Python Scripts vs. Monolithic Notebook**
- **Choice**: Modular src/ directory with independent Python modules
- **Rationale**: Enables unit testing, code reuse, and parallel development within an experimental pipeline
- **Impact**: Better software engineering practices, easier maintenance, clearer separation of concerns

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph Input
        A[Model-Ready Dataset<br/>24,192 × 27 columns]
    end
    
    subgraph Data Pipeline
        B[Data Loader Module<br/>data_loader.py]
        C[Preprocessing Module<br/>preprocessing.py]
    end
    
    subgraph Training Pipeline
        D1[Logistic Regression<br/>logistic_regression.py]
        D2[Random Forest<br/>random_forest.py]
        D3[Decision Tree<br/>decision_tree.py]
        D4[KNN<br/>knn.py]
    end
    
    subgraph Evaluation Pipeline
        E[Evaluation Module<br/>evaluation.py]
    end
    
    subgraph Orchestration
        F[Training Orchestrator<br/>train_all.py]
    end
    
    subgraph Outputs
        G1[Trained Models<br/>models/]
        G2[Performance Metrics<br/>evaluation/]
        G3[Visualizations<br/>visualizations/]
        G4[Reports<br/>reports/]
    end
    
    A --> B
    B --> C
    C --> D1
    C --> D2
    C --> D3
    C --> D4
    
    D1 --> E
    D2 --> E
    D3 --> E
    D4 --> E
    
    E --> G2
    E --> G3
    E --> G4
    
    D1 --> G1
    D2 --> G1
    D3 --> G1
    D4 --> G1
    
    F -.orchestrates.-> B
    F -.orchestrates.-> C
    F -.orchestrates.-> D1
    F -.orchestrates.-> D2
    F -.orchestrates.-> D3
    F -.orchestrates.-> D4
    F -.orchestrates.-> E
    
    style A fill:#e1f5ff
    style G1 fill:#d4edda
    style G2 fill:#d4edda
    style G3 fill:#d4edda
    style G4 fill:#d4edda
    style F fill:#fff3cd
```

### Data Flow Architecture

```mermaid
flowchart TD
    Start([Start Training Pipeline]) --> Load[Load Dataset<br/>Split: train/test]
    
    Load --> Validate{Validate Dataset<br/>24,192 rows?<br/>27 columns?}
    Validate -->|Invalid| Error1[Raise Validation Error]
    Validate -->|Valid| Separate[Separate Features<br/>X: 23 features<br/>y: target]
    
    Separate --> CheckPart{Check Participant<br/>Overlap}
    CheckPart -->|Overlap Found| Error2[Raise Overlap Error]
    CheckPart -->|No Overlap| FitScaler[Fit StandardScaler<br/>on X_train ONLY]
    
    FitScaler --> TransformTrain[Transform X_train]
    TransformTrain --> TransformTest[Transform X_test<br/>with training params]
    
    TransformTest --> SaveScaler[Save Scaler<br/>models/feature_scaler.pkl]
    
    SaveScaler --> TrainLR[Train Logistic Regression<br/>class_weight='balanced']
    SaveScaler --> TrainRF[Train Random Forest<br/>class_weight='balanced']
    SaveScaler --> TrainDT[Train Decision Tree<br/>class_weight='balanced']
    SaveScaler --> TrainKNN[Train KNN<br/>n_neighbors=5]
    
    TrainLR --> SaveLR[Save Model + Metadata]
    TrainRF --> SaveRF[Save Model + Metadata]
    TrainDT --> SaveDT[Save Model + Metadata]
    TrainKNN --> SaveKNN[Save Model + Metadata]
    
    SaveLR --> EvalLR[Evaluate LR<br/>Metrics + Confusion Matrix]
    SaveRF --> EvalRF[Evaluate RF<br/>Metrics + Feature Importance]
    SaveDT --> EvalDT[Evaluate DT<br/>Metrics + Confusion Matrix]
    SaveKNN --> EvalKNN[Evaluate KNN<br/>Metrics + Confusion Matrix]
    
    EvalLR --> CompareModels[Compare All Models<br/>ROC Curves<br/>PR Curves<br/>Metric Table]
    EvalRF --> CompareModels
    EvalDT --> CompareModels
    EvalKNN --> CompareModels
    
    CompareModels --> GenerateReports[Generate Reports<br/>- Model Comparison<br/>- Leakage Resolution<br/>- SMOTE Guidance]
    
    GenerateReports --> End([Pipeline Complete])
    
    style Start fill:#d4edda
    style End fill:#d4edda
    style Error1 fill:#f8d7da
    style Error2 fill:#f8d7da
    style FitScaler fill:#fff3cd
    style TransformTest fill:#fff3cd
```

### Module Dependency Diagram

```mermaid
graph LR
    subgraph Core Modules
        A[data_loader.py]
        B[preprocessing.py]
        C[evaluation.py]
    end
    
    subgraph Model Modules
        D1[logistic_regression.py]
        D2[random_forest.py]
        D3[decision_tree.py]
        D4[knn.py]
    end
    
    subgraph Orchestration
        E[train_all.py]
    end
    
    subgraph External Dependencies
        F[pandas]
        G[numpy]
        H[scikit-learn]
        I[matplotlib]
        J[seaborn]
    end
    
    E --> A
    E --> B
    E --> D1
    E --> D2
    E --> D3
    E --> D4
    E --> C
    
    A --> F
    A --> G
    
    B --> G
    B --> H
    
    D1 --> H
    D2 --> H
    D3 --> H
    D4 --> H
    
    C --> H
    C --> I
    C --> J
    C --> G
    
    style E fill:#fff3cd
    style A fill:#e1f5ff
    style B fill:#e1f5ff
    style C fill:#e1f5ff
```

## Components and Interfaces

### Component 1: Data Loader Module (`data_loader.py`)

**Purpose**: Load and validate the model-ready dataset, ensuring structural integrity before training.

**Responsibilities**:
- Load CSV file from specified path
- Validate row count (24,192 rows)
- Validate column count (27 columns)
- Verify split column contains only 'train' and 'test'
- Verify target contains only 0 and 1
- Check participant overlap between splits
- Log class distribution statistics

**Interface Specification**:

```python
class DataLoader:
    """Loads and validates the model-ready dataset."""
    
    def __init__(self, dataset_path: str):
        """
        Initialize the data loader.
        
        Args:
            dataset_path: Path to model-ready CSV file
        """
        pass
    
    def load_dataset(self) -> pd.DataFrame:
        """
        Load the dataset from CSV.
        
        Returns:
            DataFrame containing all 24,192 observations
            
        Raises:
            FileNotFoundError: If dataset file does not exist
            ValueError: If file is empty or corrupted
        """
        pass
    
    def validate_structure(self, df: pd.DataFrame) -> None:
        """
        Validate dataset structure and integrity.
        
        Args:
            df: Loaded DataFrame
            
        Raises:
            ValueError: If validation checks fail with descriptive message
            
        Validates:
            - Row count == 24,192
            - Column count == 27
            - Split column contains only 'train', 'test'
            - Target contains only 0, 1
            - Training set has 19,152 rows
            - Testing set has 5,040 rows
        """
        pass
    
    def check_participant_overlap(self, df: pd.DataFrame) -> None:
        """
        Verify no participant appears in both train and test splits.
        
        Args:
            df: Loaded DataFrame
            
        Raises:
            ValueError: If any participant appears in both splits
            
        Logs:
            - Number of unique training participants (should be 19)
            - Number of unique testing participants (should be 5)
            - Confirmation of no overlap
        """
        pass
    
    def get_split_data(self, df: pd.DataFrame) -> tuple:
        """
        Separate dataset into training and testing sets.
        
        Args:
            df: Loaded DataFrame
            
        Returns:
            Tuple of (train_df, test_df)
        """
        pass
    
    def log_statistics(self, df: pd.DataFrame) -> None:
        """
        Log dataset statistics for transparency.
        
        Args:
            df: Loaded DataFrame
            
        Logs:
            - Total observations
            - Training/testing split sizes
            - Overall class distribution (% positive)
            - Training set class distribution
            - Testing set class distribution
        """
        pass
```

**Error Handling**:
- **FileNotFoundError**: Dataset file missing → Log error with expected path, halt execution
- **ValueError (Row Count)**: Not 24,192 rows → Log actual count, expected count, halt execution
- **ValueError (Column Count)**: Not 27 columns → Log actual columns, expected columns, halt execution
- **ValueError (Split Values)**: Invalid split values → Log invalid values found, halt execution
- **ValueError (Target Values)**: Invalid target values → Log invalid values found, halt execution
- **ValueError (Participant Overlap)**: Participants in both splits → Log overlapping IDs, halt execution

### Component 2: Preprocessing Module (`preprocessing.py`)

**Purpose**: Fix data leakage by re-standardizing features using only training data statistics.

**Responsibilities**:
- Identify feature columns (exclude metadata and target)
- Fit StandardScaler on training features only
- Transform training and testing features with same scaler
- Verify no missing values in features
- Save fitted scaler for future use
- Document leakage correction process

**Interface Specification**:

```python
class FeaturePreprocessor:
    """Handles feature scaling with leakage prevention."""
    
    def __init__(self, random_state: int = 42):
        """
        Initialize the preprocessor.
        
        Args:
            random_state: Random seed for reproducibility
        """
        self.scaler = StandardScaler()
        self.feature_columns = None
        self.random_state = random_state
    
    def identify_feature_columns(self, df: pd.DataFrame) -> List[str]:
        """
        Identify valid feature columns excluding metadata and target.
        
        Args:
            df: DataFrame with all columns
            
        Returns:
            List of 23 feature column names
            
        Excludes:
            - split
            - record_id
            - participant_group
            - distress_event_label
        """
        pass
    
    def prepare_features_and_target(self, 
                                   train_df: pd.DataFrame,
                                   test_df: pd.DataFrame) -> tuple:
        """
        Extract features and target from train/test DataFrames.
        
        Args:
            train_df: Training DataFrame
            test_df: Testing DataFrame
            
        Returns:
            Tuple of (X_train, y_train, X_test, y_test)
            - X_train: (19152, 23) numpy array
            - y_train: (19152,) numpy array
            - X_test: (5040, 23) numpy array
            - y_test: (5040,) numpy array
            
        Raises:
            ValueError: If any features contain missing values
        """
        pass
    
    def fit_scaler(self, X_train: np.ndarray) -> None:
        """
        Fit StandardScaler using ONLY training data.
        
        Args:
            X_train: Training features (19152, 23)
            
        Side Effects:
            - Computes mean and std for each feature from X_train
            - Stores parameters in self.scaler
            - Logs fitted parameters for transparency
        """
        pass
    
    def transform_features(self, 
                          X_train: np.ndarray,
                          X_test: np.ndarray) -> tuple:
        """
        Transform train and test features using fitted scaler.
        
        Args:
            X_train: Training features (19152, 23)
            X_test: Testing features (5040, 23)
            
        Returns:
            Tuple of (X_train_scaled, X_test_scaled)
            - Both have same shape as inputs
            - Training features have ~0 mean, ~1 std
            - Testing features use training statistics
            
        Requires:
            - fit_scaler() must be called first
        """
        pass
    
    def save_scaler(self, output_path: str) -> None:
        """
        Save fitted scaler to disk.
        
        Args:
            output_path: Path to save scaler (models/feature_scaler.pkl)
            
        Side Effects:
            - Saves scaler using joblib
            - Creates parent directory if needed
            - Logs save location
        """
        pass
    
    def get_scaler_metadata(self) -> dict:
        """
        Extract scaler metadata for documentation.
        
        Returns:
            Dictionary containing:
                - feature_names: List of feature columns
                - means: Mean for each feature (from training)
                - stds: Std deviation for each feature (from training)
                - n_samples_fitted: Number of training samples used
        """
        pass
```

**Error Handling**:
- **ValueError (Missing Values)**: Features contain NaN → Log columns with missing values, halt execution
- **ValueError (Scaler Not Fitted)**: Transform called before fit → Raise descriptive error
- **IOError (Save Failed)**: Cannot save scaler → Log error, suggest checking permissions

### Component 3: Logistic Regression Module (`logistic_regression.py`)

**Purpose**: Train and persist logistic regression classifier with balanced class weights.

**Responsibilities**:
- Initialize LogisticRegression with appropriate hyperparameters
- Train on scaled features
- Generate predictions and probabilities
- Save trained model and metadata
- Return training artifacts

**Interface Specification**:

```python
class LogisticRegressionTrainer:
    """Trains logistic regression classifier for distress prediction."""
    
    def __init__(self, 
                 max_iter: int = 1000,
                 random_state: int = 42,
                 class_weight: str = 'balanced'):
        """
        Initialize logistic regression trainer.
        
        Args:
            max_iter: Maximum iterations for convergence
            random_state: Random seed for reproducibility
            class_weight: Class weight strategy ('balanced' or None)
        """
        self.model = LogisticRegression(
            max_iter=max_iter,
            random_state=random_state,
            class_weight=class_weight
        )
        self.metadata = {
            'model_name': 'logistic_regression',
            'max_iter': max_iter,
            'random_state': random_state,
            'class_weight': class_weight
        }
    
    def train(self, X_train: np.ndarray, y_train: np.ndarray) -> None:
        """
        Train logistic regression model.
        
        Args:
            X_train: Scaled training features (19152, 23)
            y_train: Training labels (19152,)
            
        Side Effects:
            - Fits model parameters
            - Logs training start and completion
            - Updates metadata with training timestamp
        """
        pass
    
    def predict(self, X: np.ndarray) -> np.ndarray:
        """
        Generate class predictions.
        
        Args:
            X: Scaled features
            
        Returns:
            Binary predictions (0 or 1)
        """
        pass
    
    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        """
        Generate probability predictions.
        
        Args:
            X: Scaled features
            
        Returns:
            Probabilities for class 1 (distress event)
        """
        pass
    
    def save_model(self, output_dir: str) -> None:
        """
        Save trained model and metadata.
        
        Args:
            output_dir: Directory to save artifacts (models/)
            
        Side Effects:
            - Saves model to logistic_regression_model.pkl
            - Saves metadata to logistic_regression_metadata.json
            - Logs save locations
        """
        pass
    
    def get_model_info(self) -> dict:
        """
        Get model information for reporting.
        
        Returns:
            Dictionary with model name, hyperparameters, coefficients
        """
        pass
```

**Error Handling**:
- **ConvergenceWarning**: Model doesn't converge → Log warning, suggest increasing max_iter
- **ValueError (Shape Mismatch)**: X and y shapes incompatible → Log shapes, halt execution
- **IOError (Save Failed)**: Cannot save model → Log error, suggest checking permissions

### Component 4: Random Forest Module (`random_forest.py`)

**Purpose**: Train random forest classifier and extract feature importance.

**Responsibilities**:
- Initialize RandomForestClassifier with tuned hyperparameters
- Train on scaled features
- Extract and rank feature importance
- Save model, metadata, and feature importance
- Generate predictions and probabilities

**Interface Specification**:

```python
class RandomForestTrainer:
    """Trains random forest classifier for distress prediction."""
    
    def __init__(self,
                 n_estimators: int = 100,
                 max_depth: int = 10,
                 random_state: int = 42,
                 class_weight: str = 'balanced'):
        """
        Initialize random forest trainer.
        
        Args:
            n_estimators: Number of trees in forest
            max_depth: Maximum tree depth
            random_state: Random seed for reproducibility
            class_weight: Class weight strategy
        """
        self.model = RandomForestClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            random_state=random_state,
            class_weight=class_weight
        )
        self.feature_importance = None
        self.metadata = {
            'model_name': 'random_forest',
            'n_estimators': n_estimators,
            'max_depth': max_depth,
            'random_state': random_state,
            'class_weight': class_weight
        }
    
    def train(self, X_train: np.ndarray, y_train: np.ndarray) -> None:
        """
        Train random forest model.
        
        Args:
            X_train: Scaled training features (19152, 23)
            y_train: Training labels (19152,)
            
        Side Effects:
            - Fits ensemble of decision trees
            - Logs training progress
            - Updates metadata with training timestamp
        """
        pass
    
    def extract_feature_importance(self, feature_names: List[str]) -> pd.DataFrame:
        """
        Extract and rank feature importance scores.
        
        Args:
            feature_names: List of 23 feature column names
            
        Returns:
            DataFrame with columns ['feature', 'importance'] sorted by importance
            
        Requires:
            - train() must be called first
        """
        pass
    
    def predict(self, X: np.ndarray) -> np.ndarray:
        """Generate class predictions."""
        pass
    
    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        """Generate probability predictions."""
        pass
    
    def save_model(self, output_dir: str) -> None:
        """
        Save trained model, metadata, and feature importance.
        
        Args:
            output_dir: Directory to save artifacts (models/)
            
        Side Effects:
            - Saves model to random_forest_model.pkl
            - Saves metadata to random_forest_metadata.json
            - Saves feature importance to random_forest_feature_importance.csv
            - Logs save locations
        """
        pass
    
    def get_model_info(self) -> dict:
        """Get model information including tree count and depth."""
        pass
```

**Error Handling**:
- **ValueError (Not Fitted)**: Feature importance requested before training → Raise descriptive error
- **MemoryError**: Forest too large for available memory → Log error, suggest reducing n_estimators
- **IOError (Save Failed)**: Cannot save artifacts → Log error, suggest checking permissions

### Component 5: Decision Tree Module (`decision_tree.py`)

**Purpose**: Train interpretable decision tree classifier with constraints.

**Responsibilities**:
- Initialize DecisionTreeClassifier with depth and split constraints
- Train on scaled features
- Save model and metadata
- Generate predictions and probabilities

**Interface Specification**:

```python
class DecisionTreeTrainer:
    """Trains decision tree classifier for distress prediction."""
    
    def __init__(self,
                 max_depth: int = 10,
                 min_samples_split: int = 50,
                 random_state: int = 42,
                 class_weight: str = 'balanced'):
        """
        Initialize decision tree trainer.
        
        Args:
            max_depth: Maximum tree depth (prevents overfitting)
            min_samples_split: Minimum samples required to split node
            random_state: Random seed for reproducibility
            class_weight: Class weight strategy
        """
        self.model = DecisionTreeClassifier(
            max_depth=max_depth,
            min_samples_split=min_samples_split,
            random_state=random_state,
            class_weight=class_weight
        )
        self.metadata = {
            'model_name': 'decision_tree',
            'max_depth': max_depth,
            'min_samples_split': min_samples_split,
            'random_state': random_state,
            'class_weight': class_weight
        }
    
    def train(self, X_train: np.ndarray, y_train: np.ndarray) -> None:
        """
        Train decision tree model.
        
        Args:
            X_train: Scaled training features (19152, 23)
            y_train: Training labels (19152,)
            
        Side Effects:
            - Grows decision tree with constraints
            - Logs training completion
            - Updates metadata with training timestamp
        """
        pass
    
    def predict(self, X: np.ndarray) -> np.ndarray:
        """Generate class predictions."""
        pass
    
    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        """Generate probability predictions."""
        pass
    
    def save_model(self, output_dir: str) -> None:
        """
        Save trained model and metadata.
        
        Args:
            output_dir: Directory to save artifacts (models/)
            
        Side Effects:
            - Saves model to decision_tree_model.pkl
            - Saves metadata to decision_tree_metadata.json
            - Logs save locations
        """
        pass
    
    def get_tree_depth(self) -> int:
        """
        Get actual tree depth after training.
        
        Returns:
            Maximum depth of trained tree
        """
        pass
    
    def get_model_info(self) -> dict:
        """Get model information including tree structure."""
        pass
```

**Error Handling**:
- **ValueError (Shape Mismatch)**: X and y shapes incompatible → Log shapes, halt execution
- **ValueError (Not Fitted)**: Predictions requested before training → Raise descriptive error
- **IOError (Save Failed)**: Cannot save model → Log error, suggest checking permissions

### Component 6: K-Nearest Neighbors Module (`knn.py`)

**Purpose**: Train instance-based KNN classifier.

**Responsibilities**:
- Initialize KNeighborsClassifier with appropriate parameters
- Train (store training instances)
- Generate predictions and probabilities
- Save model and metadata
- Document class weight limitation

**Interface Specification**:

```python
class KNNTrainer:
    """Trains K-Nearest Neighbors classifier for distress prediction."""
    
    def __init__(self,
                 n_neighbors: int = 5,
                 metric: str = 'minkowski'):
        """
        Initialize KNN trainer.
        
        Args:
            n_neighbors: Number of neighbors to consider
            metric: Distance metric for neighbor search
            
        Note:
            KNN does not support class_weight parameter.
            Performance on imbalanced data may be limited.
        """
        self.model = KNeighborsClassifier(
            n_neighbors=n_neighbors,
            metric=metric
        )
        self.metadata = {
            'model_name': 'knn',
            'n_neighbors': n_neighbors,
            'metric': metric,
            'class_weight_support': False
        }
    
    def train(self, X_train: np.ndarray, y_train: np.ndarray) -> None:
        """
        Train KNN model (stores training instances).
        
        Args:
            X_train: Scaled training features (19152, 23)
            y_train: Training labels (19152,)
            
        Side Effects:
            - Stores training instances for neighbor search
            - Logs training completion
            - Updates metadata with training timestamp
        """
        pass
    
    def predict(self, X: np.ndarray) -> np.ndarray:
        """Generate class predictions."""
        pass
    
    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        """Generate probability predictions."""
        pass
    
    def save_model(self, output_dir: str) -> None:
        """
        Save trained model and metadata.
        
        Args:
            output_dir: Directory to save artifacts (models/)
            
        Side Effects:
            - Saves model to knn_model.pkl
            - Saves metadata to knn_metadata.json
            - Logs save locations
        """
        pass
    
    def get_model_info(self) -> dict:
        """Get model information including neighbor count."""
        pass
```

**Error Handling**:
- **ValueError (Shape Mismatch)**: X and y shapes incompatible → Log shapes, halt execution
- **ValueError (Invalid k)**: n_neighbors > training samples → Log error, suggest reducing k
- **MemoryError**: Training set too large → Log error, suggest feature selection or sampling

### Component 7: Evaluation Module (`evaluation.py`)

**Purpose**: Compute comprehensive performance metrics and generate visualizations.

**Responsibilities**:
- Calculate precision, recall, F1-score for each class
- Compute confusion matrices
- Calculate ROC-AUC and PR-AUC scores
- Generate confusion matrix visualizations
- Create ROC curve comparisons
- Create Precision-Recall curve comparisons
- Generate feature importance visualizations
- Create model comparison tables
- Save all metrics and visualizations

**Interface Specification**:

```python
class ModelEvaluator:
    """Comprehensive model evaluation and visualization."""
    
    def __init__(self, output_dir: str = 'phase2_model_training_outputs'):
        """
        Initialize evaluator.
        
        Args:
            output_dir: Root directory for all outputs
        """
        self.output_dir = output_dir
        self.metrics_dir = os.path.join(output_dir, 'metrics')
        self.viz_dir = os.path.join(output_dir, 'visualizations')
        self.reports_dir = os.path.join(output_dir, 'reports')
        self._create_directories()
    
    def compute_metrics(self,
                       y_true: np.ndarray,
                       y_pred: np.ndarray,
                       y_proba: np.ndarray,
                       model_name: str) -> dict:
        """
        Compute comprehensive performance metrics.
        
        Args:
            y_true: True labels
            y_pred: Predicted labels
            y_proba: Predicted probabilities for positive class
            model_name: Name of model being evaluated
            
        Returns:
            Dictionary containing:
                - precision_class_0: Precision for no distress
                - precision_class_1: Precision for distress
                - recall_class_0: Recall for no distress
                - recall_class_1: Recall for distress
                - f1_class_0: F1-score for no distress
                - f1_class_1: F1-score for distress
                - accuracy: Overall accuracy
                - roc_auc: ROC-AUC score
                - pr_auc: Precision-Recall AUC score
                - confusion_matrix: 2x2 numpy array
        """
        pass
    
    def save_metrics(self, metrics: dict, model_name: str) -> None:
        """
        Save metrics to JSON file.
        
        Args:
            metrics: Dictionary of computed metrics
            model_name: Name of model
            
        Side Effects:
            - Saves to metrics/{model_name}_metrics.json
        """
        pass
    
    def plot_confusion_matrix(self,
                             confusion_matrix: np.ndarray,
                             model_name: str) -> None:
        """
        Generate and save confusion matrix heatmap.
        
        Args:
            confusion_matrix: 2x2 confusion matrix
            model_name: Name of model
            
        Side Effects:
            - Creates heatmap visualization
            - Saves to visualizations/confusion_matrices/{model_name}_confusion_matrix.png
            - 300 DPI resolution
        """
        pass
    
    def plot_all_confusion_matrices(self, 
                                   model_metrics: dict) -> None:
        """
        Create combined visualization of all confusion matrices.
        
        Args:
            model_metrics: Dictionary mapping model names to their metrics
            
        Side Effects:
            - Creates 2x2 subplot grid
            - Saves to visualizations/all_models_confusion_matrices.png
            - 300 DPI resolution
        """
        pass
    
    def plot_roc_curves(self,
                       model_predictions: dict,
                       y_true: np.ndarray) -> None:
        """
        Generate ROC curve comparison for all models.
        
        Args:
            model_predictions: Dict mapping model names to their y_proba
            y_true: True labels
            
        Side Effects:
            - Creates single plot with all ROC curves
            - Includes diagonal reference line (random chance)
            - Labels each curve with model name and AUC
            - Saves to visualizations/roc_curves/roc_curves_comparison.png
            - 300 DPI resolution
        """
        pass
    
    def plot_precision_recall_curves(self,
                                    model_predictions: dict,
                                    y_true: np.ndarray,
                                    baseline_rate: float) -> None:
        """
        Generate Precision-Recall curve comparison for all models.
        
        Args:
            model_predictions: Dict mapping model names to their y_proba
            y_true: True labels
            baseline_rate: Positive class rate (3.13% for this dataset)
            
        Side Effects:
            - Creates single plot with all PR curves
            - Includes horizontal baseline at positive rate
            - Labels each curve with model name and PR-AUC
            - Saves to visualizations/pr_curves/precision_recall_curves_comparison.png
            - 300 DPI resolution
        """
        pass
    
    def plot_feature_importance(self,
                               feature_importance: pd.DataFrame,
                               top_n: int = 15) -> None:
        """
        Generate feature importance visualization for Random Forest.
        
        Args:
            feature_importance: DataFrame with 'feature' and 'importance' columns
            top_n: Number of top features to display
            
        Side Effects:
            - Creates horizontal bar chart
            - Saves to visualizations/feature_importance/feature_importance_random_forest.png
            - 300 DPI resolution
        """
        pass
    
    def create_comparison_table(self, model_metrics: dict) -> pd.DataFrame:
        """
        Create model comparison table.
        
        Args:
            model_metrics: Dictionary mapping model names to their metrics
            
        Returns:
            DataFrame with columns:
                - Model: model name
                - Precision: precision for positive class
                - Recall: recall for positive class
                - F1-Score: F1-score for positive class
                - ROC-AUC: ROC-AUC score
                - PR-AUC: Precision-Recall AUC score
            Rows sorted by F1-Score descending
        """
        pass
    
    def generate_comparison_report(self, 
                                  comparison_table: pd.DataFrame) -> str:
        """
        Generate markdown-formatted comparison report.
        
        Args:
            comparison_table: Model comparison DataFrame
            
        Returns:
            Markdown-formatted report string containing:
                - Introduction
                - Comparison table
                - Best model for each metric
                - Key findings
                - Recommendations
        """
        pass
    
    def save_comparison_report(self, report: str) -> None:
        """
        Save comparison report to file.
        
        Args:
            report: Markdown-formatted report
            
        Side Effects:
            - Saves to reports/model_comparison_report.md
        """
        pass
    
    def _create_directories(self) -> None:
        """Create output directory structure."""
        pass
```

**Error Handling**:
- **ValueError (Metric Computation)**: Invalid inputs for metric calculation → Log error details
- **IOError (Visualization Save)**: Cannot save plot → Log error, suggest checking permissions
- **ValueError (Empty Predictions)**: No predictions provided → Raise descriptive error

### Component 8: Training Orchestrator (`train_all.py`)

**Purpose**: Orchestrate the entire training pipeline from data loading to report generation.

**Responsibilities**:
- Initialize all components
- Execute pipeline in correct order
- Handle cross-component data flow
- Aggregate results for comparison
- Generate comprehensive reports
- Implement logging and error recovery

**Interface Specification**:

```python
class TrainingPipeline:
    """Orchestrates the complete model training pipeline."""
    
    def __init__(self, 
                 dataset_path: str,
                 output_dir: str = 'phase2_model_training_outputs',
                 random_state: int = 42):
        """
        Initialize training pipeline.
        
        Args:
            dataset_path: Path to model-ready dataset
            output_dir: Root directory for outputs
            random_state: Random seed for reproducibility
        """
        self.dataset_path = dataset_path
        self.output_dir = output_dir
        self.random_state = random_state
        self.logger = self._setup_logging()
        
        # Initialize components
        self.data_loader = DataLoader(dataset_path)
        self.preprocessor = FeaturePreprocessor(random_state)
        self.evaluator = ModelEvaluator(output_dir)
        
        # Storage for results
        self.model_trainers = {}
        self.model_metrics = {}
        self.model_predictions = {}
    
    def run(self) -> None:
        """
        Execute complete training pipeline.
        
        Pipeline Steps:
            1. Load and validate dataset
            2. Preprocess features (fix leakage)
            3. Train all classifiers
            4. Evaluate all models
            5. Generate comparisons and reports
            
        Side Effects:
            - Creates all output artifacts
            - Logs progress throughout
            - Saves execution log
        """
        try:
            self.logger.info("=" * 60)
            self.logger.info("Starting ML Model Training Pipeline")
            self.logger.info("=" * 60)
            
            # Step 1: Load and validate
            self._load_data()
            
            # Step 2: Preprocess features
            self._preprocess_features()
            
            # Step 3: Train models
            self._train_all_models()
            
            # Step 4: Evaluate models
            self._evaluate_all_models()
            
            # Step 5: Generate reports
            self._generate_reports()
            
            self.logger.info("=" * 60)
            self.logger.info("Pipeline Completed Successfully")
            self.logger.info("=" * 60)
            
        except Exception as e:
            self.logger.error(f"Pipeline failed: {str(e)}")
            raise
    
    def _load_data(self) -> None:
        """Load and validate dataset."""
        pass
    
    def _preprocess_features(self) -> None:
        """Preprocess features and fix leakage."""
        pass
    
    def _train_all_models(self) -> None:
        """Train all four classifiers."""
        pass
    
    def _evaluate_all_models(self) -> None:
        """Evaluate all models and generate visualizations."""
        pass
    
    def _generate_reports(self) -> None:
        """Generate comprehensive comparison reports."""
        pass
    
    def _setup_logging(self) -> logging.Logger:
        """Configure logging for pipeline execution."""
        pass


def main():
    """Main entry point for training pipeline."""
    # Configuration
    DATASET_PATH = 'datasets/model_ready/autism_assistive_monitoring_model_ready.csv'
    OUTPUT_DIR = 'phase2_model_training_outputs'
    RANDOM_STATE = 42
    
    # Initialize and run pipeline
    pipeline = TrainingPipeline(
        dataset_path=DATASET_PATH,
        output_dir=OUTPUT_DIR,
        random_state=RANDOM_STATE
    )
    
    pipeline.run()
    
    print("\nTraining pipeline completed successfully!")
    print(f"All outputs saved to: {OUTPUT_DIR}/")
    print(f"- Models: {OUTPUT_DIR}/models/")
    print(f"- Metrics: {OUTPUT_DIR}/metrics/")
    print(f"- Visualizations: {OUTPUT_DIR}/visualizations/")
    print(f"- Reports: {OUTPUT_DIR}/reports/")


if __name__ == '__main__':
    main()
```

**Error Handling**:
- **Pipeline-level Exception Handling**: Catch all exceptions, log full traceback, save partial results
- **Component Failure Recovery**: Log component failures, attempt to continue with remaining components
- **Validation Failures**: Halt pipeline immediately with clear error message
- **Resource Cleanup**: Ensure logging is finalized even on failure

## Data Models

### Dataset Schema

**Input: Model-Ready Dataset (CSV)**
```
Dimensions: 24,192 rows × 27 columns
File: datasets/model_ready/autism_assistive_monitoring_model_ready.csv

Columns:
├── Metadata (3 columns)
│   ├── split: str ('train' | 'test')
│   ├── record_id: str (format: 'PXXX_NNNN')
│   └── participant_group: str (format: 'PXXX')
│
├── Features (23 columns)
│   ├── Demographic (1)
│   │   └── age_years: float (standardized)
│   ├── Baseline Profiles (4)
│   │   ├── sensory_sensitivity_score: float (standardized)
│   │   ├── baseline_hr_bpm: float (standardized)
│   │   └── baseline_hrv_rmssd_ms: float (standardized)
│   ├── Physiological Sensors (4)
│   │   ├── heart_rate_bpm: float (standardized)
│   │   ├── hrv_rmssd_ms: float (standardized)
│   │   ├── skin_temp_c: float (standardized)
│   │   └── movement_intensity: float (standardized)
│   ├── Environmental Sensors (3)
│   │   ├── ambient_noise_db: float (standardized)
│   │   ├── ambient_light_lux: float (standardized)
│   │   └── crowd_density_score: float (standardized)
│   ├── Contextual Features (2)
│   │   ├── sleep_hours_previous_night: float (standardized)
│   │   ├── hour_of_day: float (standardized)
│   │   └── day_of_week: float (standardized)
│   └── One-Hot Encoded Categories (9)
│       ├── activity_context_Eating: int (0 | 1)
│       ├── activity_context_Learning: int (0 | 1)
│       ├── activity_context_Play: int (0 | 1)
│       ├── activity_context_Resting: int (0 | 1)
│       ├── activity_context_Transit: int (0 | 1)
│       ├── activity_context_Walking: int (0 | 1)
│       ├── hydration_status_High: int (0 | 1)
│       ├── hydration_status_Low: int (0 | 1)
│       └── hydration_status_Normal: int (0 | 1)
│
└── Target (1 column)
    └── distress_event_label: int (0 | 1)

Split Distribution:
├── Training: 19,152 rows (79.2%)
│   ├── Participants: 19 unique
│   └── Positive Rate: ~3.13%
└── Testing: 5,040 rows (20.8%)
    ├── Participants: 5 unique
    └── Positive Rate: ~3.13%
```

### Model Metadata Schema

**Saved with each trained model (JSON)**
```json
{
  "model_name": "string",
  "model_type": "string (LogisticRegression | RandomForest | DecisionTree | KNN)",
  "hyperparameters": {
    "parameter_name": "value"
  },
  "training_timestamp": "ISO 8601 datetime",
  "random_state": 42,
  "feature_list": ["list", "of", "23", "feature", "names"],
  "training_samples": 19152,
  "class_distribution": {
    "class_0": "count",
    "class_1": "count"
  },
  "scikit_learn_version": "string",
  "class_weight_strategy": "string (balanced | None)"
}
```

### Performance Metrics Schema

**Saved for each model (JSON)**
```json
{
  "model_name": "string",
  "evaluation_timestamp": "ISO 8601 datetime",
  "metrics": {
    "precision_class_0": "float",
    "precision_class_1": "float",
    "recall_class_0": "float",
    "recall_class_1": "float",
    "f1_class_0": "float",
    "f1_class_1": "float",
    "accuracy": "float",
    "roc_auc": "float",
    "pr_auc": "float"
  },
  "confusion_matrix": {
    "true_negative": "int",
    "false_positive": "int",
    "false_negative": "int",
    "true_positive": "int"
  },
  "test_set_size": 5040,
  "test_set_positive_rate": "float"
}
```

### Feature Scaler Metadata Schema

**Saved with fitted scaler (JSON)**
```json
{
  "scaler_type": "StandardScaler",
  "fitted_timestamp": "ISO 8601 datetime",
  "n_samples_fitted": 19152,
  "n_features": 23,
  "feature_statistics": {
    "feature_name_1": {
      "mean": "float (computed from training data)",
      "std": "float (computed from training data)"
    }
  },
  "leakage_corrected": true,
  "notes": "Fitted on training data only to prevent data leakage"
}
```

## Error Handling

### Error Handling Strategy

**Layered Error Handling Approach**:

1. **Input Validation Layer** (Data Loader)
   - Validates dataset structure before processing
   - Provides specific error messages for each validation failure
   - Prevents pipeline execution with invalid data

2. **Preprocessing Layer** (Feature Preprocessor)
   - Checks for missing values
   - Verifies scaler is fitted before transformation
   - Validates array shapes and types

3. **Training Layer** (Model Trainers)
   - Handles convergence issues
   - Manages memory constraints
   - Validates model fitting

4. **Evaluation Layer** (Evaluator)
   - Handles metric computation errors
   - Manages visualization failures
   - Validates prediction arrays

5. **Orchestration Layer** (Pipeline)
   - Catches all component exceptions
   - Logs detailed error context
   - Attempts graceful degradation where possible

### Error Categories and Handling

**Category 1: Data Validation Errors** (Fail Fast)
```
Error: Row count mismatch
Expected: 24,192 rows
Found: X rows
Action: Log error, halt execution
Rationale: Invalid data prevents meaningful training
```

**Category 2: Data Quality Errors** (Fail Fast)
```
Error: Missing values detected in features
Columns: [list of columns with NaN]
Action: Log columns, halt execution
Rationale: Preprocessing Phase 1 should have handled missing values
```

**Category 3: Leakage Validation Errors** (Fail Fast)
```
Error: Participant overlap between train and test splits
Overlapping IDs: [list of participant IDs]
Action: Log IDs, halt execution
Rationale: Violates participant-level separation requirement
```

**Category 4: Model Training Warnings** (Log and Continue)
```
Warning: Logistic Regression did not converge
Suggested Fix: Increase max_iter parameter
Action: Log warning, continue with best achieved model
Rationale: Partial convergence may still produce usable model
```

**Category 5: Visualization Errors** (Log and Continue)
```
Error: Failed to save confusion matrix plot
Cause: Permission denied or disk full
Action: Log error, continue with remaining visualizations
Rationale: Visualization failure shouldn't halt entire pipeline
```

**Category 6: Resource Errors** (Fail with Guidance)
```
Error: MemoryError during Random Forest training
Cause: Insufficient RAM for model size
Action: Log error with suggestions (reduce n_estimators, free memory)
Rationale: User needs guidance to adjust resources or parameters
```

### Error Logging Format

```python
# Error log structure
{
    "timestamp": "ISO 8601 datetime",
    "level": "ERROR | WARNING | INFO",
    "component": "component name (e.g., DataLoader, RandomForestTrainer)",
    "error_type": "error class name",
    "message": "human-readable error description",
    "details": {
        "expected": "expected value or state",
        "actual": "actual value or state",
        "suggestion": "recommended action"
    },
    "traceback": "full Python traceback (for ERROR level)"
}
```

### Recovery Strategies

**Strategy 1: Checkpoint Recovery**
- Save each trained model immediately after training
- If pipeline fails during evaluation, models are preserved
- Can manually run evaluation on saved models

**Strategy 2: Partial Results**
- Collect metrics for successfully evaluated models
- Generate comparison reports with available models only
- Document which models failed and why

**Strategy 3: Fallback Visualizations**
- If combined visualizations fail, individual plots may succeed
- Prioritize most important metrics (confusion matrix, ROC curves)
- Save partial results before attempting complex multi-model plots

## Testing Strategy

### Property-Based Testing Applicability Assessment

**PBT is NOT appropriate for this feature.**

**Rationale:**

1. **ML Training is Not Pure Functions**: Model training involves stochastic optimization, file I/O, and state management - not pure input/output transformations suitable for PBT
   
2. **Testing External Library Behavior**: We're using scikit-learn's battle-tested implementations (RandomForest, LogisticRegression). PBT should test OUR code's logic, not scikit-learn's correctness.

3. **Fixed Dataset Evaluation**: Performance metrics are computed on a single fixed test set (5,040 observations). PBT requires testing across many generated inputs - we have one specific dataset.

4. **Side-Effect Dominant Operations**: Most operations (saving models, generating plots, writing logs) are side-effects without meaningful return values to assert properties on.

5. **Configuration and Infrastructure**: Much of this system involves setup, orchestration, and artifact management - not algorithmic transformations with universal properties.

**Testing Approach:**
- **Unit tests** for specific scenarios and components
- **Integration tests** for end-to-end pipeline execution
- **Validation tests** to ensure models perform better than random baseline
- **Example-based tests** with known inputs and expected outputs

### Unit Testing

**test_data_loader.py**:
- Test valid dataset loading
- Test row count validation (expect 24,192)
- Test column count validation (expect 27)
- Test split column validation (only 'train', 'test')
- Test target validation (only 0, 1)
- Test participant overlap detection (expect no overlap)
- Test class distribution logging
- Test error messages for invalid inputs

**test_preprocessing.py**:
- Test feature column identification (expect 23 features)
- Test feature extraction with known dataset
- Test scaler fitting on training data
- Test transformation produces ~0 mean, ~1 std for training
- Test transformation uses training stats for testing
- Test missing value detection
- Test scaler save and load
- Test metadata extraction

**test_logistic_regression.py**:
- Test model initialization with correct hyperparameters
- Test training with known data
- Test predictions have correct shape
- Test probabilities sum to 1
- Test model save and load
- Test metadata generation

**test_random_forest.py**:
- Test model initialization
- Test training completes without errors
- Test feature importance extraction (23 features)
- Test feature importance sums to 1.0
- Test predictions and probabilities
- Test model save and load

**test_decision_tree.py**:
- Test model initialization with constraints
- Test training with known data
- Test tree depth respects max_depth
- Test predictions and probabilities
- Test model save and load

**test_knn.py**:
- Test model initialization
- Test training (instance storage)
- Test predictions with known neighbors
- Test probabilities calculation
- Test model save and load
- Test class weight limitation documentation

**test_evaluation.py**:
- Test metric computation with known predictions
- Test confusion matrix generation (2×2 shape)
- Test ROC-AUC calculation
- Test PR-AUC calculation
- Test visualization generation (file creation)
- Test comparison table creation
- Test report generation (markdown format)

**test_pipeline.py**:
- Test pipeline initialization
- Test component orchestration order
- Test error propagation
- Test logging configuration
- Test output directory creation
- Test partial failure recovery

### Integration Testing

**test_end_to_end.py**:
- Test complete pipeline with small synthetic dataset
- Verify all models train successfully
- Verify all metrics are computed
- Verify all visualizations are created
- Verify all reports are generated
- Verify correct file structure in output directory

**test_leakage_correction.py**:
- Create dataset with known leakage (scaled on train+test)
- Run preprocessing pipeline
- Verify scaler uses only training statistics
- Verify test set statistics differ from 0 mean, 1 std
- Compare with correct approach to demonstrate difference

**test_participant_separation.py**:
- Verify no participant appears in both train and test
- Verify correct participant counts (19 train, 5 test)
- Test with dataset containing intentional overlap (should fail)

### Performance Testing

**test_performance.py**:
- Measure pipeline execution time on full dataset
- Verify memory usage stays within reasonable bounds
- Test on different hardware configurations
- Benchmark individual model training times

### Validation Testing

**test_model_comparison.py**:
- Verify Random Forest outperforms DummyClassifier
- Verify class weights improve recall on minority class
- Compare performance with published baselines (if available)
- Verify ROC-AUC > 0.5 for all models (better than random)

### Manual Testing Checklist

- [ ] Run pipeline on full dataset
- [ ] Inspect confusion matrices visually
- [ ] Review feature importance rankings
- [ ] Read comparison report for reasonableness
- [ ] Verify data leakage resolution documentation
- [ ] Check all file outputs exist with correct names
- [ ] Verify 300 DPI resolution on visualizations
- [ ] Review execution log for warnings
- [ ] Confirm reproducibility with same random seed
- [ ] Test with different random seeds for stability

## Deployment Considerations

### Environment Requirements

**Python Environment**:
```
Python Version: 3.8+
Package Manager: pip or conda

Core Dependencies:
├── pandas >= 1.3.0
├── numpy >= 1.21.0
├── scikit-learn >= 1.0.0
├── matplotlib >= 3.4.0
├── seaborn >= 0.11.0
└── joblib >= 1.0.0 (for model serialization)

Development Dependencies:
├── pytest >= 6.2.0
├── pytest-cov >= 2.12.0
└── black >= 21.0 (code formatting)
```

**Hardware Requirements**:
- CPU: Dual-core processor (2+ GHz)
- RAM: 4 GB minimum, 8 GB recommended
- Storage: 500 MB for dataset and outputs
- No GPU required (CPU-optimized scikit-learn)

**Operating System**:
- Windows, macOS, Linux (platform-independent)
- Python standard library compatibility

### Installation Instructions

```bash
# Step 1: Clone repository and navigate to project
cd autism-project

# Step 2: Create virtual environment
python -m venv venv

# Step 3: Activate virtual environment
# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

# Step 4: Install dependencies
pip install -r requirements.txt

# Step 5: Verify dataset location
ls datasets/model_ready/autism_assistive_monitoring_model_ready.csv

# Step 6: Run training pipeline
python src/train_all.py

# Step 7: Review outputs
ls phase2_model_training_outputs/
```

### Execution Modes

**Mode 1: Full Pipeline Execution**
```bash
python src/train_all.py
```
- Trains all 4 models
- Generates all visualizations
- Creates comprehensive reports
- Estimated time: 5-10 minutes on standard laptop

**Mode 2: Individual Model Training**
```python
# Example: Train only Random Forest
from src.data_loader import DataLoader
from src.preprocessing import FeaturePreprocessor
from src.random_forest import RandomForestTrainer

loader = DataLoader('datasets/model_ready/...')
preprocessor = FeaturePreprocessor()
trainer = RandomForestTrainer()
# ... (training code)
```

**Mode 3: Evaluation Only**
```python
# If models already trained, re-run evaluation
from src.evaluation import ModelEvaluator
# ... (evaluation code)
```

### Output Management

**Directory Structure**:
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
├── metrics/
│   ├── logistic_regression_metrics.json
│   ├── random_forest_metrics.json
│   ├── decision_tree_metrics.json
│   └── knn_metrics.json
├── visualizations/
│   ├── confusion_matrices/
│   │   ├── logistic_regression_confusion_matrix.png
│   │   ├── random_forest_confusion_matrix.png
│   │   ├── decision_tree_confusion_matrix.png
│   │   ├── knn_confusion_matrix.png
│   │   └── all_models_confusion_matrices.png
│   ├── roc_curves/
│   │   └── roc_curves_comparison.png
│   ├── pr_curves/
│   │   └── precision_recall_curves_comparison.png
│   └── feature_importance/
│       └── feature_importance_random_forest.png
├── reports/
│   ├── model_comparison_report.md
│   ├── data_leakage_resolution.md
│   ├── smote_exploration_guide.md
│   └── training_execution.log
└── training_summary.txt
```

### Model Persistence and Loading

**Saving Models**:
```python
import joblib

# Save model
joblib.dump(model, 'models/model_name.pkl')

# Save metadata
import json
with open('models/model_name_metadata.json', 'w') as f:
    json.dump(metadata, f, indent=2)
```

**Loading Models for Inference**:
```python
import joblib
import json

# Load model
model = joblib.load('models/random_forest_model.pkl')

# Load metadata
with open('models/random_forest_metadata.json', 'r') as f:
    metadata = json.load(f)

# Load scaler
scaler = joblib.load('models/feature_scaler.pkl')

# Make prediction on new data
X_new_scaled = scaler.transform(X_new)
predictions = model.predict(X_new_scaled)
probabilities = model.predict_proba(X_new_scaled)
```

### Reproducibility Guidelines

**Ensuring Reproducible Results**:

1. **Fixed Random Seed**: All components use `random_state=42`
2. **Version Locking**: Pin dependency versions in requirements.txt
3. **Dataset Integrity**: Verify dataset checksum before training
4. **Deterministic Algorithms**: Scikit-learn default algorithms are deterministic with fixed seed
5. **Environment Documentation**: Document exact Python version and package versions

**Validation Checklist**:
- [ ] Exact same dataset file (verify checksum)
- [ ] Same Python version (3.8+ but specific version recommended)
- [ ] Same package versions (from requirements.txt)
- [ ] Same random_state value (42)
- [ ] Same train/test split (from split column)
- [ ] Expected: Identical metrics ±1e-6 (floating point precision)

### Monitoring and Logging

**Logging Configuration**:
```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('phase2_model_training_outputs/reports/training_execution.log'),
        logging.StreamHandler()  # Also print to console
    ]
)
```

**Logged Information**:
- Pipeline start and end timestamps
- Component initialization
- Data loading and validation status
- Preprocessing steps and scaler parameters
- Model training start and completion
- Training hyperparameters
- Evaluation metrics for each model
- File save confirmations
- Warnings and errors
- Total execution time

### Troubleshooting Guide

**Problem 1: "Dataset not found" error**
- **Cause**: Incorrect file path
- **Solution**: Verify dataset location, update path in train_all.py

**Problem 2: "Row count mismatch" error**
- **Cause**: Wrong dataset file or corrupted file
- **Solution**: Re-download model-ready dataset from preprocessing phase

**Problem 3: Logistic Regression convergence warning**
- **Cause**: max_iter=1000 insufficient for convergence
- **Solution**: Increase max_iter to 2000 or 5000

**Problem 4: Memory error during Random Forest training**
- **Cause**: Insufficient RAM
- **Solution**: Reduce n_estimators from 100 to 50, or close other applications

**Problem 5: Visualizations not saved**
- **Cause**: Permission issues or disk full
- **Solution**: Check write permissions on output directory, verify disk space

**Problem 6: Different metrics on repeated runs**
- **Cause**: random_state not set consistently
- **Solution**: Verify all components use random_state=42

**Problem 7: ImportError for dependencies**
- **Cause**: Missing packages
- **Solution**: Run `pip install -r requirements.txt`

## Appendix: Data Leakage Resolution

### Problem Statement

**Original Issue**: Phase 1 preprocessing scaled features using combined train+test data, causing data leakage.

**Evidence of Leakage**:
```python
# Phase 1 Preprocessing (INCORRECT)
from sklearn.preprocessing import StandardScaler

# This creates leakage!
scaler = StandardScaler()
scaler.fit(df[feature_columns])  # Fits on ALL data (train + test)
df[feature_columns] = scaler.transform(df[feature_columns])

# Then split is assigned
df['split'] = assign_split(...)

# Problem: Test set statistics influenced the scaler's mean and std
```

**Impact**:
- Test set feature values influenced training data standardization
- Model saw "leaks" of test distribution during training
- Evaluation metrics are optimistically biased
- Cannot trust reported performance as valid estimate

### Correct Approach

**Phase 2 Solution**:
```python
# Step 1: Split FIRST (use existing split column)
train_df = df[df['split'] == 'train']
test_df = df[df['split'] == 'test']

# Step 2: Extract features
X_train = train_df[feature_columns].values
X_test = test_df[feature_columns].values

# Step 3: Fit scaler on training data ONLY
scaler = StandardScaler()
scaler.fit(X_train)  # Only training data!

# Step 4: Transform both sets with training parameters
X_train_scaled = scaler.transform(X_train)  # Mean ≈ 0, Std ≈ 1
X_test_scaled = scaler.transform(X_test)    # Mean ≠ 0, Std ≠ 1 (expected!)

# Step 5: Save scaler for future use
joblib.dump(scaler, 'models/feature_scaler.pkl')
```

**Key Principle**: Test set must be "invisible" during all training-related computations, including feature scaling.

### Verification

**How to Verify Leakage is Fixed**:

1. **Check Training Set Statistics**:
```python
# After transformation, training set should have:
print(f"X_train mean: {X_train_scaled.mean(axis=0)}")  # Should be ~0
print(f"X_train std: {X_train_scaled.std(axis=0)}")    # Should be ~1
```

2. **Check Testing Set Statistics**:
```python
# After transformation, testing set will NOT have 0 mean, 1 std:
print(f"X_test mean: {X_test_scaled.mean(axis=0)}")  # Will differ from 0
print(f"X_test std: {X_test_scaled.std(axis=0)}")    # Will differ from 1
```

3. **Verify Scaler Parameters**:
```python
# Scaler should be fitted on exactly 19,152 samples (training only)
assert scaler.n_samples_seen_ == 19152
```

### Documentation Requirements

The system MUST generate `data_leakage_resolution.md` report containing:

1. **Problem Description**: Explanation of original leakage issue
2. **Evidence**: Code examples showing the problem
3. **Solution**: Code examples showing correct approach
4. **Verification**: Statistical evidence that leakage is fixed
5. **Impact Statement**: Discussion of why this matters for model evaluation
6. **Recommendations**: Guidelines for future preprocessing work

### Best Practices

**General Rule**: The test set is "from the future" — it must not influence any training decisions.

**Violations to Avoid**:
- ❌ Scaling on combined train+test data
- ❌ Feature selection using combined data
- ❌ Imputation using combined statistics
- ❌ Encoding categories from combined data
- ❌ Any statistical computation on combined data

**Correct Approaches**:
- ✅ Fit preprocessing on training data only
- ✅ Apply same preprocessing to test data
- ✅ Use cross-validation within training set for tuning
- ✅ Save preprocessing artifacts (scalers, encoders)
- ✅ Document all preprocessing steps

## Appendix: SMOTE Exploration Guide

### What is SMOTE?

**Synthetic Minority Over-sampling Technique (SMOTE)** generates synthetic examples of the minority class to balance class distribution.

**How it works**:
1. For each minority class sample, find k nearest minority neighbors
2. Randomly select one neighbor
3. Create synthetic sample along line segment between sample and neighbor
4. Repeat until desired class balance achieved

**When to consider SMOTE**:
- Severe class imbalance (yes: 96% vs 4% in this dataset)
- Sufficient minority class samples to generate from (yes: ~600 distress events)
- After trying class weights as baseline (yes: required first step)

### Safe SMOTE Integration

**INCORRECT: Applying SMOTE before split**
```python
# DON'T DO THIS!
X_resampled, y_resampled = SMOTE().fit_resample(X_all, y_all)
X_train, X_test, y_train, y_test = train_test_split(X_resampled, y_resampled)
# Problem: Synthetic samples in training might be very similar to test samples!
```

**CORRECT: Applying SMOTE within training only**
```python
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

# Option 1: Manual application
X_train, y_train = SMOTE(random_state=42).fit_resample(X_train, y_train)
# Then train model on resampled training data

# Option 2: Pipeline (safer)
pipeline = ImbPipeline([
    ('scaler', StandardScaler()),
    ('smote', SMOTE(random_state=42)),
    ('classifier', LogisticRegression(random_state=42))
])
pipeline.fit(X_train, y_train)
```

**Critical Rule**: SMOTE must ONLY see training data. Never apply to test data.

### SMOTE Parameters

**Key Parameters**:
```python
SMOTE(
    sampling_strategy='auto',  # Balance to 50:50, or use float for ratio
    k_neighbors=5,              # Number of neighbors for synthesis
    random_state=42            # Reproducibility
)
```

**Sampling Strategy Options**:
- `'auto'`: Balance to 1:1 ratio (majority:minority)
- `0.5`: Make minority 50% of majority size
- `{1: 1500}`: Resample class 1 to exactly 1500 samples

### Experimental Design

**Baseline vs SMOTE Comparison**:

1. **Baseline** (Already implemented in main pipeline):
   - Logistic Regression with class_weight='balanced'
   - Random Forest with class_weight='balanced'
   - Decision Tree with class_weight='balanced'
   - KNN (no class weight support)

2. **SMOTE Experiment**:
   - Train same 4 models with SMOTE instead of class weights
   - Use same random_state=42
   - Compare metrics: Precision, Recall, F1, ROC-AUC, PR-AUC

3. **Evaluation Criteria**:
   - Does SMOTE improve recall on minority class?
   - Does precision drop significantly?
   - Is F1-score better than baseline?
   - Are results stable across CV folds?

### Implementation Example

```python
from imblearn.over_sampling import SMOTE
from sklearn.model_selection import cross_val_score
from sklearn.ensemble import RandomForestClassifier

# Load preprocessed training data (from main pipeline)
X_train_scaled = ...  # Already scaled
y_train = ...

# Apply SMOTE
smote = SMOTE(sampling_strategy='auto', random_state=42)
X_train_resampled, y_train_resampled = smote.fit_resample(X_train_scaled, y_train)

# Check class distribution
print(f"Original: {Counter(y_train)}")
print(f"After SMOTE: {Counter(y_train_resampled)}")

# Train model
model = RandomForestClassifier(
    n_estimators=100,
    max_depth=10,
    random_state=42
    # Note: Remove class_weight when using SMOTE
)
model.fit(X_train_resampled, y_train_resampled)

# Evaluate on ORIGINAL test set (never apply SMOTE to test!)
y_pred = model.predict(X_test_scaled)
y_proba = model.predict_proba(X_test_scaled)[:, 1]

# Compute metrics
# ... (use same evaluation code as main pipeline)
```

### Warnings and Limitations

**Potential Issues with SMOTE**:

1. **Overfitting**: Synthetic samples near decision boundary can cause overfitting
2. **Noise Amplification**: If minority samples contain noise, SMOTE amplifies it
3. **Not Always Better**: Class weights often perform comparably with less complexity
4. **Interpretability**: Harder to explain that model trained on synthetic data

**When SMOTE May Not Help**:
- If classes are not linearly separable
- If minority class is very noisy
- If feature space is very high-dimensional
- If computational cost is a concern (increases training data size)

### Recommendation

**Suggested Approach**:

1. **Start with class weights** (main pipeline implementation) ✓
2. **Evaluate baseline performance** ✓
3. **If recall on minority class is poor**, try SMOTE as experiment
4. **Compare baseline vs SMOTE** using same evaluation metrics
5. **Choose best approach** based on:
   - Recall on minority class (most important for distress detection)
   - Precision (minimize false alarms)
   - F1-score (balance)
   - Cross-validation stability

**Decision Criteria**:
- Use SMOTE if: Recall improves by ≥5% AND precision drop is ≤3%
- Use class weights if: Performance is comparable (simpler approach preferred)

### Documentation

**If you explore SMOTE, document**:
- SMOTE parameters used
- Class distribution before and after
- Comparison metrics (baseline vs SMOTE)
- Decision and rationale
- Save SMOTE comparison report to `reports/smote_comparison_report.md`
