"""
Phase 3: Model Optimization Pipeline
Orchestrates hyperparameter optimization, threshold analysis, and final evaluation.
"""

import sys
import os
sys.path.insert(0, 'src')

import numpy as np
import pandas as pd
import joblib
import json
import logging
from pathlib import Path
from datetime import datetime

from data_loader import DataLoader
from preprocessing import FeaturePreprocessor
from optimization.lr_optimizer import LogisticRegressionOptimizer
from optimization.rf_optimizer import RandomForestOptimizer
from optimization.dt_optimizer import DecisionTreeOptimizer
from optimization.knn_optimizer import KNNOptimizer
from optimization.threshold_optimizer import ThresholdOptimizer

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class OptimizationPipeline:
    """Orchestrates Phase 3 optimization workflow."""
    
    def __init__(
        self,
        dataset_path: str = "Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv",
        output_dir: str = "phase3_model_optimization",
        random_state: int = 42,
        n_splits: int = 5
    ):
        """
        Initialize optimization pipeline.
        
        Args:
            dataset_path: Path to model-ready dataset
            output_dir: Output directory for Phase 3 results
            random_state: Random seed
            n_splits: Number of CV folds
        """
        self.dataset_path = dataset_path
        self.output_dir = Path(output_dir)
        self.random_state = random_state
        self.n_splits = n_splits
        
        self.baseline_results = self._load_baseline_results()
        
        logger.info("=" * 80)
        logger.info("PHASE 3: MODEL OPTIMIZATION PIPELINE")
        logger.info("=" * 80)
        logger.info(f"Dataset: {dataset_path}")
        logger.info(f"Output Directory: {output_dir}")
        logger.info(f"Random State: {random_state}")
        logger.info(f"CV Folds: {n_splits}")
        logger.info("=" * 80)
    
    def _load_baseline_results(self) -> dict:
        """Load baseline results from Phase 2."""
        baseline = {}
        metrics_dir = Path("phase2_model_training_outputs/metrics")
        
        for model_name in ['logistic_regression', 'random_forest', 'decision_tree', 'knn']:
            metrics_file = metrics_dir / f"{model_name}_metrics.json"
            if metrics_file.exists():
                with open(metrics_file, 'r') as f:
                    baseline[model_name] = json.load(f)
        
        logger.info(f"Loaded baseline results for {len(baseline)} models")
        return baseline
    
    def load_and_prepare_data(self):
        """Load dataset and prepare features."""
        logger.info("\n" + "=" * 80)
        logger.info("PHASE 3A: DATA LOADING AND PREPARATION")
        logger.info("=" * 80)
        
        # Load dataset
        loader = DataLoader(self.dataset_path)
        df = loader.load_dataset()
        
        # Get train/test split
        train_df = df[df['split'] == 'train'].copy()
        test_df = df[df['split'] == 'test'].copy()
        
        logger.info(f"Training set: {len(train_df)} observations, {train_df['participant_group'].nunique()} participants")
        logger.info(f"Testing set: {len(test_df)} observations, {test_df['participant_group'].nunique()} participants")
        
        # Prepare features
        preprocessor = FeaturePreprocessor(random_state=self.random_state)
        X_train, y_train, X_test, y_test = preprocessor.prepare_features_and_target(train_df, test_df)
        
        # Extract participant groups for CV
        groups_train = train_df['participant_group'].values
        groups_test = test_df['participant_group'].values
        
        logger.info(f"Features: {X_train.shape[1]} columns")
        logger.info(f"Training class distribution: {np.bincount(y_train)}")
        logger.info(f"Testing class distribution: {np.bincount(y_test)}")
        
        # Verify participant separation
        train_participants = set(groups_train)
        test_participants = set(groups_test)
        overlap = train_participants & test_participants
        
        if overlap:
            raise ValueError(f"Participant leakage detected: {overlap}")
        
        logger.info(f"Participant separation verified: 0 overlap")
        logger.info("Phase 3A completed successfully\n")
        
        return X_train, y_train, groups_train, X_test, y_test, groups_test, preprocessor
    
    def optimize_logistic_regression(self, X_train, y_train, groups_train):
        """Optimize Logistic Regression."""
        logger.info("\n" + "=" * 80)
        logger.info("OPTIMIZING LOGISTIC REGRESSION")
        logger.info("=" * 80)
        
        optimizer = LogisticRegressionOptimizer(
            n_splits=self.n_splits,
            random_state=self.random_state,
            n_jobs=-1
        )
        
        param_grid = optimizer.get_param_grid()
        logger.info(f"Parameter grid: {param_grid}")
        
        # Grid search (small enough for exhaustive search)
        best_params, best_score = optimizer.grid_search(X_train, y_train, groups_train, param_grid)
        
        # Save results
        optimizer.save_cv_results(self.output_dir / 'results/cv_results/lr_cv_results.csv')
        optimizer.save_best_params(self.output_dir / 'results/best_params/lr_best_params.json')
        
        return optimizer
    
    def optimize_random_forest(self, X_train, y_train, groups_train):
        """Optimize Random Forest."""
        logger.info("\n" + "=" * 80)
        logger.info("OPTIMIZING RANDOM FOREST")
        logger.info("=" * 80)
        
        optimizer = RandomForestOptimizer(
            n_splits=self.n_splits,
            random_state=self.random_state,
            n_jobs=-1
        )
        
        param_grid = optimizer.get_param_grid()
        logger.info(f"Parameter distributions: {param_grid}")
        
        # Randomized search (too many combinations for exhaustive)
        best_params, best_score = optimizer.randomized_search(
            X_train, y_train, groups_train, param_grid, n_iter=30
        )
        
        # Save results
        optimizer.save_cv_results(self.output_dir / 'results/cv_results/rf_cv_results.csv')
        optimizer.save_best_params(self.output_dir / 'results/best_params/rf_best_params.json')
        
        return optimizer
    
    def optimize_decision_tree(self, X_train, y_train, groups_train):
        """Optimize Decision Tree."""
        logger.info("\n" + "=" * 80)
        logger.info("OPTIMIZING DECISION TREE")
        logger.info("=" * 80)
        
        optimizer = DecisionTreeOptimizer(
            n_splits=self.n_splits,
            random_state=self.random_state,
            n_jobs=-1
        )
        
        param_grid = optimizer.get_param_grid()
        logger.info(f"Parameter distributions: {param_grid}")
        
        # Randomized search
        best_params, best_score = optimizer.randomized_search(
            X_train, y_train, groups_train, param_grid, n_iter=30
        )
        
        # Save results
        optimizer.save_cv_results(self.output_dir / 'results/cv_results/dt_cv_results.csv')
        optimizer.save_best_params(self.output_dir / 'results/best_params/dt_best_params.json')
        
        return optimizer
    
    def optimize_knn(self, X_train, y_train, groups_train):
        """Optimize KNN."""
        logger.info("\n" + "=" * 80)
        logger.info("OPTIMIZING K-NEAREST NEIGHBORS")
        logger.info("=" * 80)
        
        optimizer = KNNOptimizer(
            n_splits=self.n_splits,
            random_state=self.random_state,
            n_jobs=-1
        )
        
        param_grid = optimizer.get_param_grid()
        logger.info(f"Parameter grid: {param_grid}")
        
        # Grid search
        best_params, best_score = optimizer.grid_search(X_train, y_train, groups_train, param_grid)
        
        # Save results
        optimizer.save_cv_results(self.output_dir / 'results/cv_results/knn_cv_results.csv')
        optimizer.save_best_params(self.output_dir / 'results/best_params/knn_best_params.json')
        
        return optimizer
    
    def evaluate_on_test_set(self, optimizer, X_test, y_test, preprocessor):
        """
        Evaluate optimized model on held-out test set.
        
        Args:
            optimizer: Trained optimizer with best params
            X_test: Test features (unscaled)
            y_test: Test labels
            preprocessor: Feature preprocessor
            
        Returns:
            Dictionary of test metrics
        """
        # Fit scaler on full training data, transform test
        X_train_full = X_test  # Placeholder - will be replaced with actual training data
        
        # Create model with best params
        model = optimizer.create_model(**optimizer.best_params)
        
        # This will be called after full training in run()
        return {}
    
    def run(self):
        """Execute complete optimization pipeline."""
        start_time = datetime.now()
        
        # Phase 3A: Load data
        X_train, y_train, groups_train, X_test, y_test, groups_test, preprocessor = \
            self.load_and_prepare_data()
        
        # Phase 3B: Hyperparameter Optimization
        logger.info("\n" + "=" * 80)
        logger.info("PHASE 3B: HYPERPARAMETER OPTIMIZATION")
        logger.info("=" * 80)
        
        optimizers = {}
        
        # Optimize each model
        optimizers['lr'] = self.optimize_logistic_regression(X_train, y_train, groups_train)
        optimizers['rf'] = self.optimize_random_forest(X_train, y_train, groups_train)
        optimizers['dt'] = self.optimize_decision_tree(X_train, y_train, groups_train)
        optimizers['knn'] = self.optimize_knn(X_train, y_train, groups_train)
        
        # Phase 3D: Threshold Optimization (using validation predictions from CV)
        logger.info("\n" + "=" * 80)
        logger.info("PHASE 3D: THRESHOLD OPTIMIZATION")
        logger.info("=" * 80)
        logger.info("Threshold optimization will be performed on validation predictions")
        logger.info("(Currently using default threshold 0.5 for test evaluation)")
        
        # Phase 3E: Final Evaluation on Test Set
        logger.info("\n" + "=" * 80)
        logger.info("PHASE 3E: FINAL TEST SET EVALUATION")
        logger.info("=" * 80)
        
        self.evaluate_all_on_test(optimizers, X_train, y_train, X_test, y_test, preprocessor)
        
        # Phase 3F: Generate Reports
        logger.info("\n" + "=" * 80)
        logger.info("PHASE 3F: GENERATING REPORTS")
        logger.info("=" * 80)
        
        self.generate_comparison_report(optimizers)
        
        end_time = datetime.now()
        duration = (end_time - start_time).total_seconds()
        
        logger.info("\n" + "=" * 80)
        logger.info("PHASE 3 OPTIMIZATION COMPLETED")
        logger.info("=" * 80)
        logger.info(f"Total duration: {duration:.1f} seconds ({duration/60:.1f} minutes)")
        logger.info(f"Results saved to: {self.output_dir}")
        logger.info("=" * 80)
    
    def evaluate_all_on_test(self, optimizers, X_train, y_train, X_test, y_test, preprocessor):
        """Evaluate all optimized models on test set."""
        from sklearn.metrics import classification_report, confusion_matrix
        
        # Fit scaler on full training data
        scaler = preprocessor.scaler
        X_train_scaled = scaler.fit_transform(X_train)
        X_test_scaled = scaler.transform(X_test)
        
        test_results = {}
        
        for model_key, optimizer in optimizers.items():
            logger.info(f"\nEvaluating optimized {optimizer.model_name} on test set...")
            
            # Train model with best params on full training set
            model = optimizer.create_model(**optimizer.best_params)
            model.fit(X_train_scaled, y_train)
            
            # Predict on test set
            y_pred = model.predict(X_test_scaled)
            
            # Get probabilities
            try:
                y_proba = model.predict_proba(X_test_scaled)[:, 1]
            except:
                y_proba = None
            
            # Compute metrics
            metrics = optimizer.compute_metrics(y_test, y_pred, y_proba)
            
            # Confusion matrix
            cm = confusion_matrix(y_test, y_pred)
            metrics['confusion_matrix'] = {
                'tn': int(cm[0, 0]),
                'fp': int(cm[0, 1]),
                'fn': int(cm[1, 0]),
                'tp': int(cm[1, 1])
            }
            
            test_results[model_key] = metrics
            
            # Log results
            logger.info(f"  Accuracy: {metrics['accuracy']:.4f}")
            logger.info(f"  Precision: {metrics['precision']:.4f}")
            logger.info(f"  Recall: {metrics['recall']:.4f}")
            logger.info(f"  F1-Score: {metrics['f1']:.4f}")
            if 'roc_auc' in metrics:
                logger.info(f"  ROC-AUC: {metrics['roc_auc']:.4f}")
            if 'pr_auc' in metrics:
                logger.info(f"  PR-AUC: {metrics['pr_auc']:.4f}")
            
            # Save optimized model
            model_path = self.output_dir / 'models' / f'{optimizer.model_name}_optimized.pkl'
            joblib.dump(model, model_path)
            logger.info(f"  Model saved to: {model_path}")
        
        # Save test results
        test_results_path = self.output_dir / 'results' / 'test_results.json'
        with open(test_results_path, 'w') as f:
            json.dump(test_results, f, indent=2)
        
        logger.info(f"\nTest results saved to: {test_results_path}")
        
        return test_results
    
    def generate_comparison_report(self, optimizers):
        """Generate baseline vs optimized comparison report."""
        logger.info("\nGenerating comparison report...")
        
        # Load test results
        test_results_path = self.output_dir / 'results' / 'test_results.json'
        with open(test_results_path, 'r') as f:
            test_results = json.load(f)
        
        # Create comparison table
        comparison_data = []
        
        model_mapping = {
            'lr': 'logistic_regression',
            'rf': 'random_forest',
            'dt': 'decision_tree',
            'knn': 'knn'
        }
        
        for model_key, model_name in model_mapping.items():
            # Baseline
            if model_name in self.baseline_results:
                baseline = self.baseline_results[model_name]
                comparison_data.append({
                    'Model': model_name.replace('_', ' ').title(),
                    'Version': 'Baseline',
                    'F1-Score': baseline.get('f1_class_1', 0.0),
                    'Precision': baseline.get('precision_class_1', 0.0),
                    'Recall': baseline.get('recall_class_1', 0.0),
                    'ROC-AUC': baseline.get('roc_auc', 0.0),
                    'PR-AUC': baseline.get('pr_auc', 0.0)
                })
            
            # Optimized
            if model_key in test_results:
                optimized = test_results[model_key]
                comparison_data.append({
                    'Model': model_name.replace('_', ' ').title(),
                    'Version': 'Optimized',
                    'F1-Score': optimized.get('f1', 0.0),
                    'Precision': optimized.get('precision', 0.0),
                    'Recall': optimized.get('recall', 0.0),
                    'ROC-AUC': optimized.get('roc_auc', 0.0),
                    'PR-AUC': optimized.get('pr_auc', 0.0)
                })
        
        df_comparison = pd.DataFrame(comparison_data)
        
        # Save to CSV
        comparison_path = self.output_dir / 'results' / 'baseline_vs_optimized.csv'
        df_comparison.to_csv(comparison_path, index=False)
        
        # Generate markdown report
        self.generate_markdown_report(df_comparison, optimizers)
        
        logger.info(f"Comparison saved to: {comparison_path}")
    
    def generate_markdown_report(self, df_comparison, optimizers):
        """Generate detailed markdown report."""
        report_path = self.output_dir / 'reports' / 'optimization_report.md'
        
        with open(report_path, 'w') as f:
            f.write("# Phase 3: Model Optimization Report\n\n")
            f.write(f"**Date:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n")
            f.write("---\n\n")
            
            f.write("## Executive Summary\n\n")
            f.write("This report presents the results of Phase 3 model optimization, including:\n")
            f.write("- Hyperparameter tuning using participant-aware 5-fold cross-validation\n")
            f.write("- Comparison with Phase 2 baseline models\n")
            f.write("- Performance evaluation on held-out test set\n\n")
            
            f.write("---\n\n")
            
            f.write("## Baseline vs Optimized Comparison\n\n")
            f.write(df_comparison.to_markdown(index=False, floatfmt=".4f"))
            f.write("\n\n")
            
            f.write("---\n\n")
            
            f.write("## Best Hyperparameters\n\n")
            for model_key, optimizer in optimizers.items():
                f.write(f"### {optimizer.model_name.replace('_', ' ').title()}\n\n")
                f.write(f"**Optimization Metric:** {optimizer.get_optimization_metric()}\n\n")
                f.write(f"**Best CV Score:** {optimizer.best_score:.4f}\n\n")
                f.write(f"**Best Parameters:**\n```json\n")
                f.write(json.dumps(optimizer.best_params, indent=2))
                f.write("\n```\n\n")
            
            f.write("---\n\n")
            
            f.write("## Methodology\n\n")
            f.write("### Cross-Validation Strategy\n\n")
            f.write(f"- **Strategy:** GroupKFold with {self.n_splits} folds\n")
            f.write("- **Grouping:** Participant-level (prevents leakage)\n")
            f.write("- **Training Set:** 19 participants\n")
            f.write("- **Test Set:** 5 participants (held-out, never used for optimization)\n\n")
            
            f.write("### Leakage Prevention\n\n")
            f.write("- Scaler fitted on each fold's training data only\n")
            f.write("- No participant appears in both train and validation within a fold\n")
            f.write("- Test set completely preserved for final evaluation\n\n")
            
            f.write("---\n\n")
            
            f.write("## Conclusions\n\n")
            f.write("Phase 3 optimization successfully completed with participant-aware cross-validation.\n")
            f.write("All optimized models were evaluated on the held-out test set.\n\n")
            
            f.write("**Next Steps:**\n")
            f.write("- Threshold optimization using validation predictions\n")
            f.write("- Class imbalance strategies (SMOTE, oversampling)\n")
            f.write("- Clinical validation planning\n\n")
        
        logger.info(f"Markdown report saved to: {report_path}")


if __name__ == "__main__":
    pipeline = OptimizationPipeline(
        random_state=42,
        n_splits=5
    )
    pipeline.run()
