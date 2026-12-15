"""
Training Pipeline Orchestrator for ML Model Training System
Coordinates the entire training workflow from data loading to report generation.
"""

import sys
import logging
from pathlib import Path
from datetime import datetime
import traceback

# Import all our modules
from data_loader import DataLoader
from preprocessing import FeaturePreprocessor
from logistic_regression import LogisticRegressionTrainer
from random_forest import RandomForestTrainer
from decision_tree import DecisionTreeTrainer
from knn import KNNTrainer
from evaluation import ModelEvaluator

# Configuration
DATASET_PATH = "Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv"
OUTPUT_DIR = "phase2_model_training_outputs"
RANDOM_STATE = 42

# Setup logging
LOG_DIR = Path(OUTPUT_DIR) / "reports"
LOG_DIR.mkdir(parents=True, exist_ok=True)
LOG_FILE = LOG_DIR / "training_execution.log"

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(LOG_FILE),
        logging.StreamHandler(sys.stdout)
    ]
)

logger = logging.getLogger(__name__)


class TrainingPipeline:
    """Orchestrates the complete ML training pipeline."""
    
    def __init__(self, 
                 dataset_path: str,
                 output_dir: str = OUTPUT_DIR,
                 random_state: int = RANDOM_STATE):
        """
        Initialize the training pipeline.
        
        Args:
            dataset_path: Path to model-ready dataset
            output_dir: Root output directory
            random_state: Random seed for reproducibility
        """
        self.dataset_path = dataset_path
        self.output_dir = output_dir
        self.random_state = random_state
        
        # Initialize components
        self.data_loader = DataLoader(dataset_path)
        self.preprocessor = FeaturePreprocessor(random_state=random_state)
        self.evaluator = ModelEvaluator(output_dir=output_dir)
        
        # Storage for models and results
        self.models = {}
        self.predictions = {}
        
        # Data storage
        self.train_df = None
        self.test_df = None
        self.X_train = None
        self.y_train = None
        self.X_test = None
        self.y_test = None
        self.X_train_scaled = None
        self.X_test_scaled = None
        self.feature_columns = None
        
        logger.info("=" * 70)
        logger.info("TRAINING PIPELINE INITIALIZED")
        logger.info("=" * 70)
        logger.info(f"Dataset: {dataset_path}")
        logger.info(f"Output Directory: {output_dir}")
        logger.info(f"Random State: {random_state}")
        logger.info(f"Log File: {LOG_FILE}")
        logger.info("=" * 70)
    
    def run(self) -> None:
        """Execute the complete training pipeline."""
        try:
            start_time = datetime.now()
            logger.info(f"\n{'='*70}")
            logger.info(f"PIPELINE EXECUTION STARTED: {start_time.strftime('%Y-%m-%d %H:%M:%S')}")
            logger.info(f"{'='*70}\n")
            
            # Phase 1: Data Loading and Validation
            self._load_data()
            
            # Phase 2: Feature Preprocessing
            self._preprocess_features()
            
            # Phase 3: Model Training
            self._train_all_models()
            
            # Phase 4: Model Evaluation
            self._evaluate_all_models()
            
            # Phase 5: Report Generation
            self._generate_reports()
            
            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()
            
            logger.info(f"\n{'='*70}")
            logger.info(f"PIPELINE EXECUTION COMPLETED: {end_time.strftime('%Y-%m-%d %H:%M:%S')}")
            logger.info(f"Total Duration: {duration:.2f} seconds ({duration/60:.2f} minutes)")
            logger.info(f"{'='*70}\n")
            
            self._print_completion_summary()
            
        except Exception as e:
            logger.error(f"\n{'='*70}")
            logger.error(f"PIPELINE EXECUTION FAILED")
            logger.error(f"{'='*70}")
            logger.error(f"Error: {str(e)}")
            logger.error(f"Traceback:\n{traceback.format_exc()}")
            raise
    
    def _load_data(self) -> None:
        """Load and validate the dataset."""
        logger.info("\n" + "="*70)
        logger.info("PHASE 1: DATA LOADING AND VALIDATION")
        logger.info("="*70 + "\n")
        
        # Load dataset
        df = self.data_loader.load_dataset()
        
        # Validate structure
        self.data_loader.validate_structure(df)
        
        # Check participant overlap
        self.data_loader.check_participant_overlap(df)
        
        # Log statistics
        self.data_loader.log_statistics(df)
        
        # Split into train and test
        self.train_df, self.test_df = self.data_loader.get_split_data(df)
        
        logger.info("\n✓ Phase 1 completed successfully\n")
    
    def _preprocess_features(self) -> None:
        """Preprocess features with leakage prevention."""
        logger.info("\n" + "="*70)
        logger.info("PHASE 2: FEATURE PREPROCESSING (LEAKAGE PREVENTION)")
        logger.info("="*70 + "\n")
        
        # Identify feature columns
        self.feature_columns = self.preprocessor.identify_feature_columns(self.train_df)
        
        # Prepare features and target
        self.X_train, self.y_train, self.X_test, self.y_test = \
            self.preprocessor.prepare_features_and_target(self.train_df, self.test_df)
        
        # Fit scaler on training data ONLY
        self.preprocessor.fit_scaler(self.X_train)
        
        # Transform both sets with training parameters
        self.X_train_scaled, self.X_test_scaled = \
            self.preprocessor.transform_features(self.X_train, self.X_test)
        
        # Save scaler
        scaler_path = Path(self.output_dir) / "models" / "feature_scaler.pkl"
        self.preprocessor.save_scaler(str(scaler_path))
        
        logger.info("\n✓ Phase 2 completed successfully")
        logger.info("✓ Data leakage prevented - scaler fitted on training data only\n")
    
    def _train_all_models(self) -> None:
        """Train all four classifiers."""
        logger.info("\n" + "="*70)
        logger.info("PHASE 3: MODEL TRAINING")
        logger.info("="*70 + "\n")
        
        models_dir = Path(self.output_dir) / "models"
        
        # 1. Logistic Regression
        logger.info("Training Model 1/4: Logistic Regression...")
        lr_trainer = LogisticRegressionTrainer(
            max_iter=1000,
            random_state=self.random_state,
            class_weight='balanced'
        )
        lr_trainer.train(self.X_train_scaled, self.y_train)
        lr_trainer.save_model(str(models_dir))
        self.models['logistic_regression'] = lr_trainer
        logger.info("✓ Logistic Regression completed\n")
        
        # 2. Random Forest
        logger.info("Training Model 2/4: Random Forest...")
        rf_trainer = RandomForestTrainer(
            n_estimators=100,
            max_depth=10,
            random_state=self.random_state,
            class_weight='balanced'
        )
        rf_trainer.train(self.X_train_scaled, self.y_train)
        rf_trainer.extract_feature_importance(self.feature_columns)
        rf_trainer.save_model(str(models_dir))
        self.models['random_forest'] = rf_trainer
        logger.info("✓ Random Forest completed\n")
        
        # 3. Decision Tree
        logger.info("Training Model 3/4: Decision Tree...")
        dt_trainer = DecisionTreeTrainer(
            max_depth=10,
            min_samples_split=50,
            random_state=self.random_state,
            class_weight='balanced'
        )
        dt_trainer.train(self.X_train_scaled, self.y_train)
        dt_trainer.save_model(str(models_dir))
        self.models['decision_tree'] = dt_trainer
        logger.info("✓ Decision Tree completed\n")
        
        # 4. K-Nearest Neighbors
        logger.info("Training Model 4/4: K-Nearest Neighbors...")
        knn_trainer = KNNTrainer(
            n_neighbors=5,
            metric='minkowski'
        )
        knn_trainer.train(self.X_train_scaled, self.y_train)
        knn_trainer.save_model(str(models_dir))
        self.models['knn'] = knn_trainer
        logger.info("✓ K-Nearest Neighbors completed\n")
        
        logger.info("✓ Phase 3 completed successfully - All 4 models trained\n")
    
    def _evaluate_all_models(self) -> None:
        """Evaluate all models and generate visualizations."""
        logger.info("\n" + "="*70)
        logger.info("PHASE 4: MODEL EVALUATION")
        logger.info("="*70 + "\n")
        
        # Store predictions for visualization
        models_data = {}
        
        for model_name, trainer in self.models.items():
            logger.info(f"Evaluating {model_name}...")
            
            # Get predictions
            y_pred = trainer.predict(self.X_test_scaled)
            y_proba = trainer.predict_proba(self.X_test_scaled)
            
            # Store for visualization
            self.predictions[model_name] = {
                'y_pred': y_pred,
                'y_proba': y_proba
            }
            models_data[model_name] = (self.y_test, y_proba)
            
            # Compute metrics
            self.evaluator.compute_metrics(
                self.y_test,
                y_pred,
                y_proba,
                model_name
            )
            
            # Save metrics
            self.evaluator.save_metrics(model_name)
            
            # Plot individual confusion matrix
            self.evaluator.plot_confusion_matrix(
                self.y_test,
                y_pred,
                model_name
            )
            
            logger.info(f"✓ {model_name} evaluation completed\n")
        
        # Combined visualizations
        logger.info("Generating combined visualizations...")
        
        # All confusion matrices
        self.evaluator.plot_all_confusion_matrices()
        
        # ROC curves
        self.evaluator.plot_roc_curves(models_data)
        
        # PR curves
        self.evaluator.plot_precision_recall_curves(models_data, baseline_rate=0.0313)
        
        # Feature importance (Random Forest)
        if 'random_forest' in self.models:
            rf_trainer = self.models['random_forest']
            if rf_trainer.feature_importance is not None:
                self.evaluator.plot_feature_importance(
                    rf_trainer.feature_importance,
                    model_name='random_forest',
                    top_n=15
                )
        
        logger.info("\n✓ Phase 4 completed successfully - All evaluations and visualizations generated\n")
    
    def _generate_reports(self) -> None:
        """Generate comparison reports and documentation."""
        logger.info("\n" + "="*70)
        logger.info("PHASE 5: REPORT GENERATION")
        logger.info("="*70 + "\n")
        
        # Generate comparison report
        self.evaluator.generate_comparison_report()
        
        logger.info("\n✓ Phase 5 completed successfully - Reports generated\n")
    
    def _print_completion_summary(self) -> None:
        """Print completion summary to console."""
        print("\n" + "="*70)
        print("TRAINING PIPELINE COMPLETED SUCCESSFULLY")
        print("="*70)
        print("\nOutput Directories:")
        print(f"  Models:          {Path(self.output_dir) / 'models'}")
        print(f"  Metrics:         {Path(self.output_dir) / 'metrics'}")
        print(f"  Visualizations:  {Path(self.output_dir) / 'visualizations'}")
        print(f"  Reports:         {Path(self.output_dir) / 'reports'}")
        print(f"\nLog File: {LOG_FILE}")
        print("\nArtifacts Generated:")
        print("  ✓ 4 trained models (.pkl)")
        print("  ✓ 4 model metadata files (.json)")
        print("  ✓ 1 feature scaler (.pkl)")
        print("  ✓ 4 metrics files (.json)")
        print("  ✓ 5 confusion matrix visualizations (.png)")
        print("  ✓ 1 ROC curve comparison (.png)")
        print("  ✓ 1 PR curve comparison (.png)")
        print("  ✓ 1 feature importance plot (.png)")
        print("  ✓ 1 model comparison report (.md)")
        print("  ✓ 1 execution log (.log)")
        print("\nNext Steps:")
        print("  1. Review the model comparison report")
        print("  2. Examine visualizations for insights")
        print("  3. Select best model for deployment")
        print("="*70 + "\n")


def main():
    """Main entry point for the training pipeline."""
    print("\n" + "="*70)
    print("AUTISM ASSISTIVE MONITORING SYSTEM")
    print("ML Model Training Pipeline")
    print("="*70 + "\n")
    
    # Initialize and run pipeline
    pipeline = TrainingPipeline(
        dataset_path=DATASET_PATH,
        output_dir=OUTPUT_DIR,
        random_state=RANDOM_STATE
    )
    
    pipeline.run()


if __name__ == "__main__":
    main()
