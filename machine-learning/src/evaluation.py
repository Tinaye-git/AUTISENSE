"""
Model Evaluation Module for ML Model Training System
Comprehensive evaluation including metrics, visualizations, and comparisons.
"""

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import json
import logging
from pathlib import Path
from typing import Dict, List, Tuple
from sklearn.metrics import (
    classification_report, confusion_matrix, 
    roc_auc_score, average_precision_score,
    roc_curve, precision_recall_curve,
    accuracy_score, precision_score, recall_score, f1_score
)

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Set matplotlib style
plt.style.use('seaborn-v0_8-darkgrid')
sns.set_palette("husl")


class ModelEvaluator:
    """Comprehensive model evaluation and visualization."""
    
    def __init__(self, output_dir: str = 'phase2_model_training_outputs'):
        """
        Initialize evaluator.
        
        Args:
            output_dir: Root directory for all outputs
        """
        self.output_dir = Path(output_dir)
        self.metrics_dir = self.output_dir / 'metrics'
        self.viz_dir = self.output_dir / 'visualizations'
        self.reports_dir = self.output_dir / 'reports'
        
        # Subdirectories for visualizations
        self.cm_dir = self.viz_dir / 'confusion_matrices'
        self.roc_dir = self.viz_dir / 'roc_curves'
        self.pr_dir = self.viz_dir / 'pr_curves'
        self.fi_dir = self.viz_dir / 'feature_importance'
        
        self._create_directories()
        
        # Storage for model results
        self.all_metrics = {}
        self.all_predictions = {}
        
    def _create_directories(self) -> None:
        """Create all required output directories."""
        for directory in [self.metrics_dir, self.cm_dir, self.roc_dir, 
                         self.pr_dir, self.fi_dir, self.reports_dir]:
            directory.mkdir(parents=True, exist_ok=True)
        logger.info("✓ Output directories created")
    
    def compute_metrics(self,
                       y_true: np.ndarray,
                       y_pred: np.ndarray,
                       y_proba: np.ndarray,
                       model_name: str) -> Dict:
        """
        Compute comprehensive performance metrics.
        
        Args:
            y_true: True labels
            y_pred: Predicted labels
            y_proba: Predicted probabilities for positive class
            model_name: Name of model being evaluated
            
        Returns:
            Dictionary containing all computed metrics
        """
        logger.info(f"Computing metrics for {model_name}...")
        
        # Classification report
        report = classification_report(y_true, y_pred, output_dict=True, zero_division=0)
        
        # Confusion matrix
        cm = confusion_matrix(y_true, y_pred)
        
        # Individual metrics for positive class (class 1)
        precision_pos = precision_score(y_true, y_pred, zero_division=0)
        recall_pos = recall_score(y_true, y_pred, zero_division=0)
        f1_pos = f1_score(y_true, y_pred, zero_division=0)
        
        # ROC-AUC and PR-AUC
        try:
            roc_auc = roc_auc_score(y_true, y_proba)
        except:
            roc_auc = 0.5  # Default for single class
            
        try:
            pr_auc = average_precision_score(y_true, y_proba)
        except:
            pr_auc = y_true.mean()  # Baseline
        
        # Accuracy
        accuracy = accuracy_score(y_true, y_pred)
        
        # Compile metrics
        metrics = {
            'model_name': model_name,
            'accuracy': accuracy,
            'precision_class_0': report['0']['precision'],
            'recall_class_0': report['0']['recall'],
            'f1_class_0': report['0']['f1-score'],
            'precision_class_1': precision_pos,
            'recall_class_1': recall_pos,
            'f1_class_1': f1_pos,
            'roc_auc': roc_auc,
            'pr_auc': pr_auc,
            'confusion_matrix': {
                'tn': int(cm[0, 0]),
                'fp': int(cm[0, 1]),
                'fn': int(cm[1, 0]),
                'tp': int(cm[1, 1])
            },
            'support_class_0': int(report['0']['support']),
            'support_class_1': int(report['1']['support'])
        }
        
        self.all_metrics[model_name] = metrics
        
        logger.info(f"  Accuracy: {accuracy:.4f}")
        logger.info(f"  Precision (class 1): {precision_pos:.4f}")
        logger.info(f"  Recall (class 1): {recall_pos:.4f}")
        logger.info(f"  F1 (class 1): {f1_pos:.4f}")
        logger.info(f"  ROC-AUC: {roc_auc:.4f}")
        logger.info(f"  PR-AUC: {pr_auc:.4f}")
        
        return metrics
    
    def save_metrics(self, model_name: str) -> None:
        """
        Save metrics to JSON file.
        
        Args:
            model_name: Name of model
        """
        if model_name not in self.all_metrics:
            raise ValueError(f"No metrics found for {model_name}")
        
        metrics_path = self.metrics_dir / f"{model_name}_metrics.json"
        with open(metrics_path, 'w') as f:
            json.dump(self.all_metrics[model_name], f, indent=2)
        
        logger.info(f"✓ Metrics saved to: {metrics_path}")
    
    def plot_confusion_matrix(self,
                             y_true: np.ndarray,
                             y_pred: np.ndarray,
                             model_name: str) -> None:
        """
        Create individual confusion matrix heatmap.
        
        Args:
            y_true: True labels
            y_pred: Predicted labels
            model_name: Name of model
        """
        cm = confusion_matrix(y_true, y_pred)
        
        fig, ax = plt.subplots(figsize=(8, 6), facecolor='white')
        
        sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', 
                   xticklabels=['No Distress (0)', 'Distress (1)'],
                   yticklabels=['No Distress (0)', 'Distress (1)'],
                   cbar_kws={'label': 'Count'},
                   ax=ax)
        
        ax.set_xlabel('Predicted', fontsize=12, fontweight='bold')
        ax.set_ylabel('Actual', fontsize=12, fontweight='bold')
        ax.set_title(f'Confusion Matrix - {model_name.replace("_", " ").title()}', 
                    fontsize=14, fontweight='bold', pad=20)
        
        plt.tight_layout()
        
        output_path = self.cm_dir / f"{model_name}_confusion_matrix.png"
        fig.savefig(output_path, dpi=300, bbox_inches='tight', facecolor='white')
        plt.close(fig)
        
        logger.info(f"✓ Confusion matrix saved to: {output_path}")
    
    def plot_all_confusion_matrices(self) -> None:
        """
        Create combined 2×2 subplot grid of all confusion matrices.
        """
        model_names = list(self.all_metrics.keys())
        
        if len(model_names) == 0:
            logger.warning("No models to plot")
            return
        
        # Determine grid size
        n_models = len(model_names)
        n_cols = 2
        n_rows = (n_models + 1) // 2
        
        fig, axes = plt.subplots(n_rows, n_cols, figsize=(14, 6*n_rows), facecolor='white')
        
        if n_models == 1:
            axes = np.array([axes])
        axes = axes.flatten()
        
        for idx, model_name in enumerate(model_names):
            metrics = self.all_metrics[model_name]
            cm_data = metrics['confusion_matrix']
            cm = np.array([[cm_data['tn'], cm_data['fp']], 
                          [cm_data['fn'], cm_data['tp']]])
            
            ax = axes[idx]
            sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
                       xticklabels=['No Distress (0)', 'Distress (1)'],
                       yticklabels=['No Distress (0)', 'Distress (1)'],
                       cbar_kws={'label': 'Count'},
                       ax=ax)
            
            ax.set_xlabel('Predicted', fontsize=10, fontweight='bold')
            ax.set_ylabel('Actual', fontsize=10, fontweight='bold')
            ax.set_title(f'{model_name.replace("_", " ").title()}', 
                        fontsize=12, fontweight='bold')
        
        # Hide unused subplots
        for idx in range(n_models, len(axes)):
            axes[idx].axis('off')
        
        plt.suptitle('Confusion Matrices - All Models', fontsize=16, fontweight='bold', y=1.0)
        plt.tight_layout()
        
        output_path = self.cm_dir / "all_models_confusion_matrices.png"
        fig.savefig(output_path, dpi=300, bbox_inches='tight', facecolor='white')
        plt.close(fig)
        
        logger.info(f"✓ Combined confusion matrices saved to: {output_path}")
    
    def plot_roc_curves(self,
                       models_data: Dict[str, Tuple[np.ndarray, np.ndarray]]) -> None:
        """
        Create ROC curve comparison for all models.
        
        Args:
            models_data: Dict mapping model_name to (y_true, y_proba) tuples
        """
        fig, ax = plt.subplots(figsize=(10, 8), facecolor='white')
        
        colors = plt.cm.Set2(np.linspace(0, 1, len(models_data)))
        
        for idx, (model_name, (y_true, y_proba)) in enumerate(models_data.items()):
            fpr, tpr, _ = roc_curve(y_true, y_proba)
            roc_auc = self.all_metrics[model_name]['roc_auc']
            
            ax.plot(fpr, tpr, color=colors[idx], lw=2, 
                   label=f'{model_name.replace("_", " ").title()} (AUC = {roc_auc:.4f})')
        
        # Diagonal reference line (random classifier)
        ax.plot([0, 1], [0, 1], 'k--', lw=2, label='Random Chance (AUC = 0.5000)')
        
        ax.set_xlabel('False Positive Rate', fontsize=12, fontweight='bold')
        ax.set_ylabel('True Positive Rate', fontsize=12, fontweight='bold')
        ax.set_title('ROC Curve Comparison', fontsize=14, fontweight='bold', pad=20)
        ax.legend(loc='lower right', fontsize=10)
        ax.grid(True, alpha=0.3)
        
        plt.tight_layout()
        
        output_path = self.roc_dir / "roc_curves_comparison.png"
        fig.savefig(output_path, dpi=300, bbox_inches='tight', facecolor='white')
        plt.close(fig)
        
        logger.info(f"✓ ROC curves saved to: {output_path}")
    
    def plot_precision_recall_curves(self,
                                     models_data: Dict[str, Tuple[np.ndarray, np.ndarray]],
                                     baseline_rate: float = 0.0313) -> None:
        """
        Create Precision-Recall curve comparison for all models.
        
        Args:
            models_data: Dict mapping model_name to (y_true, y_proba) tuples
            baseline_rate: Baseline positive rate (default 3.13%)
        """
        fig, ax = plt.subplots(figsize=(10, 8), facecolor='white')
        
        colors = plt.cm.Set2(np.linspace(0, 1, len(models_data)))
        
        for idx, (model_name, (y_true, y_proba)) in enumerate(models_data.items()):
            precision, recall, _ = precision_recall_curve(y_true, y_proba)
            pr_auc = self.all_metrics[model_name]['pr_auc']
            
            ax.plot(recall, precision, color=colors[idx], lw=2,
                   label=f'{model_name.replace("_", " ").title()} (AUC = {pr_auc:.4f})')
        
        # Baseline reference line
        ax.axhline(y=baseline_rate, color='k', linestyle='--', lw=2,
                  label=f'Baseline (Positive Rate = {baseline_rate:.4f})')
        
        ax.set_xlabel('Recall', fontsize=12, fontweight='bold')
        ax.set_ylabel('Precision', fontsize=12, fontweight='bold')
        ax.set_title('Precision-Recall Curve Comparison', fontsize=14, fontweight='bold', pad=20)
        ax.legend(loc='best', fontsize=10)
        ax.grid(True, alpha=0.3)
        ax.set_xlim([0.0, 1.0])
        ax.set_ylim([0.0, 1.05])
        
        plt.tight_layout()
        
        output_path = self.pr_dir / "precision_recall_curves_comparison.png"
        fig.savefig(output_path, dpi=300, bbox_inches='tight', facecolor='white')
        plt.close(fig)
        
        logger.info(f"✓ PR curves saved to: {output_path}")
    
    def plot_feature_importance(self,
                               feature_importance_df: pd.DataFrame,
                               model_name: str = 'random_forest',
                               top_n: int = 15) -> None:
        """
        Create feature importance visualization.
        
        Args:
            feature_importance_df: DataFrame with 'feature' and 'importance' columns
            model_name: Name of model (for title)
            top_n: Number of top features to display
        """
        # Get top N features
        top_features = feature_importance_df.head(top_n).copy()
        top_features = top_features.sort_values('importance', ascending=True)
        
        fig, ax = plt.subplots(figsize=(10, 8), facecolor='white')
        
        bars = ax.barh(range(len(top_features)), top_features['importance'], 
                      color='steelblue', edgecolor='navy', linewidth=1.5)
        
        ax.set_yticks(range(len(top_features)))
        ax.set_yticklabels(top_features['feature'], fontsize=10)
        ax.set_xlabel('Importance Score', fontsize=12, fontweight='bold')
        ax.set_ylabel('Feature', fontsize=12, fontweight='bold')
        ax.set_title(f'{model_name.replace("_", " ").title()} Feature Importance - Top {top_n} Features', 
                    fontsize=14, fontweight='bold', pad=20)
        ax.grid(True, alpha=0.3, axis='x')
        
        # Add value labels on bars
        for idx, (bar, value) in enumerate(zip(bars, top_features['importance'])):
            ax.text(value, idx, f' {value:.4f}', va='center', fontsize=9)
        
        plt.tight_layout()
        
        output_path = self.fi_dir / f"{model_name}_feature_importance.png"
        fig.savefig(output_path, dpi=300, bbox_inches='tight', facecolor='white')
        plt.close(fig)
        
        logger.info(f"✓ Feature importance plot saved to: {output_path}")
    
    def create_comparison_table(self) -> pd.DataFrame:
        """
        Create DataFrame comparing all models.
        
        Returns:
            DataFrame with model comparison metrics
        """
        comparison_data = []
        
        for model_name, metrics in self.all_metrics.items():
            comparison_data.append({
                'Model': model_name.replace('_', ' ').title(),
                'Accuracy': metrics['accuracy'],
                'Precision (Class 1)': metrics['precision_class_1'],
                'Recall (Class 1)': metrics['recall_class_1'],
                'F1-Score (Class 1)': metrics['f1_class_1'],
                'ROC-AUC': metrics['roc_auc'],
                'PR-AUC': metrics['pr_auc']
            })
        
        df = pd.DataFrame(comparison_data)
        
        return df
    
    def generate_comparison_report(self) -> None:
        """
        Generate comprehensive markdown-formatted comparison report.
        """
        comparison_df = self.create_comparison_table()
        
        # Find best models for each metric
        best_models = {
            'Accuracy': comparison_df.loc[comparison_df['Accuracy'].idxmax(), 'Model'],
            'Precision': comparison_df.loc[comparison_df['Precision (Class 1)'].idxmax(), 'Model'],
            'Recall': comparison_df.loc[comparison_df['Recall (Class 1)'].idxmax(), 'Model'],
            'F1-Score': comparison_df.loc[comparison_df['F1-Score (Class 1)'].idxmax(), 'Model'],
            'ROC-AUC': comparison_df.loc[comparison_df['ROC-AUC'].idxmax(), 'Model'],
            'PR-AUC': comparison_df.loc[comparison_df['PR-AUC'].idxmax(), 'Model']
        }
        
        # Generate markdown report
        report = []
        report.append("# Model Comparison Report")
        report.append("")
        report.append("## Overview")
        report.append("")
        report.append(f"This report compares {len(self.all_metrics)} machine learning models trained for distress event prediction:")
        for model_name in self.all_metrics.keys():
            report.append(f"- {model_name.replace('_', ' ').title()}")
        report.append("")
        
        report.append("## Performance Comparison Table")
        report.append("")
        report.append(comparison_df.to_markdown(index=False, floatfmt=".4f"))
        report.append("")
        
        report.append("## Best Performing Models by Metric")
        report.append("")
        for metric, model in best_models.items():
            value = comparison_df[comparison_df['Model'] == model].iloc[0]
            if metric == 'Accuracy':
                val = value['Accuracy']
            elif metric == 'Precision':
                val = value['Precision (Class 1)']
            elif metric == 'Recall':
                val = value['Recall (Class 1)']
            elif metric == 'F1-Score':
                val = value['F1-Score (Class 1)']
            elif metric == 'ROC-AUC':
                val = value['ROC-AUC']
            elif metric == 'PR-AUC':
                val = value['PR-AUC']
            report.append(f"- **{metric}**: {model} ({val:.4f})")
        report.append("")
        
        report.append("## Key Findings")
        report.append("")
        report.append("### Class Imbalance Handling")
        report.append("")
        report.append("The dataset has severe class imbalance (96% negative class). Three models use `class_weight='balanced'`:")
        report.append("- Logistic Regression")
        report.append("- Random Forest")
        report.append("- Decision Tree")
        report.append("")
        report.append("K-Nearest Neighbors does not support class weights, which may impact its performance on the minority class.")
        report.append("")
        
        report.append("### Evaluation Metrics")
        report.append("")
        report.append("- **Precision (Class 1)**: Of predicted distress events, what percentage were actual distress events?")
        report.append("- **Recall (Class 1)**: Of actual distress events, what percentage did we detect?")
        report.append("- **F1-Score (Class 1)**: Harmonic mean of precision and recall")
        report.append("- **ROC-AUC**: Overall discrimination ability across all thresholds")
        report.append("- **PR-AUC**: Performance on imbalanced data (more informative than ROC-AUC for minority class)")
        report.append("")
        
        report.append("## Recommendations")
        report.append("")
        
        # Determine overall best model based on F1 and PR-AUC
        comparison_df['Combined_Score'] = (comparison_df['F1-Score (Class 1)'] + comparison_df['PR-AUC']) / 2
        best_overall = comparison_df.loc[comparison_df['Combined_Score'].idxmax(), 'Model']
        
        report.append(f"**Recommended Model for Deployment**: {best_overall}")
        report.append("")
        report.append("This recommendation balances:")
        report.append("- F1-Score (class 1): Balance between precision and recall for distress detection")
        report.append("- PR-AUC: Performance specifically on the minority class (distress events)")
        report.append("")
        
        report.append("### Considerations")
        report.append("")
        report.append("1. **False Positives vs False Negatives**: Consider the cost of each error type:")
        report.append("   - False Positive: Alert triggered when no distress (may cause alert fatigue)")
        report.append("   - False Negative: Missed distress event (may delay intervention)")
        report.append("")
        report.append("2. **Interpretability**: Decision Tree offers the most interpretable rules")
        report.append("3. **Feature Importance**: Random Forest provides insights into which features drive predictions")
        report.append("4. **Threshold Tuning**: Consider adjusting classification thresholds based on deployment requirements")
        report.append("")
        
        report_text = "\n".join(report)
        
        # Save report
        report_path = self.reports_dir / "model_comparison_report.md"
        with open(report_path, 'w') as f:
            f.write(report_text)
        
        logger.info(f"✓ Comparison report saved to: {report_path}")
        
        # Also print to console
        print("\n" + "="*70)
        print("MODEL COMPARISON SUMMARY")
        print("="*70)
        print(comparison_df.to_string(index=False, float_format=lambda x: f'{x:.4f}'))
        print("="*70)


if __name__ == "__main__":
    # Test the ModelEvaluator
    logger.info("ModelEvaluator module loaded successfully")
    logger.info("Use this module within the training pipeline for comprehensive evaluation")
