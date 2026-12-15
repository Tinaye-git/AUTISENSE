"""
Classification Threshold Optimizer
"""

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import logging
from typing import Dict, Tuple
from sklearn.metrics import precision_score, recall_score, f1_score

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class ThresholdOptimizer:
    """Optimize classification threshold using validation predictions."""
    
    def __init__(self, model_name: str):
        """
        Initialize threshold optimizer.
        
        Args:
            model_name: Name of model
        """
        self.model_name = model_name
        self.threshold_results = []
        self.best_threshold = 0.5
        self.best_f1 = 0.0
    
    def analyze_thresholds(
        self,
        y_true: np.ndarray,
        y_proba: np.ndarray,
        thresholds: np.ndarray = None
    ) -> pd.DataFrame:
        """
        Evaluate precision, recall, F1 across multiple thresholds.
        
        Args:
            y_true: True labels
            y_proba: Predicted probabilities for positive class
            thresholds: Array of thresholds to evaluate
            
        Returns:
            DataFrame with threshold analysis results
        """
        if thresholds is None:
            thresholds = np.arange(0.1, 1.0, 0.05)
        
        logger.info(f"Analyzing {len(thresholds)} thresholds for {self.model_name}")
        
        results = []
        for threshold in thresholds:
            y_pred = (y_proba >= threshold).astype(int)
            
            # Compute metrics
            precision = precision_score(y_true, y_pred, zero_division=0)
            recall = recall_score(y_true, y_pred, zero_division=0)
            f1 = f1_score(y_true, y_pred, zero_division=0)
            
            # Count predictions
            n_positive_pred = (y_pred == 1).sum()
            
            results.append({
                'threshold': threshold,
                'precision': precision,
                'recall': recall,
                'f1': f1,
                'n_positive_pred': n_positive_pred
            })
        
        df_results = pd.DataFrame(results)
        self.threshold_results = df_results
        
        # Find best threshold (maximize F1)
        best_idx = df_results['f1'].idxmax()
        self.best_threshold = df_results.loc[best_idx, 'threshold']
        self.best_f1 = df_results.loc[best_idx, 'f1']
        
        logger.info(f"Best threshold: {self.best_threshold:.2f} (F1: {self.best_f1:.4f})")
        
        return df_results
    
    def plot_threshold_curves(self, output_path: str):
        """
        Plot precision, recall, F1 vs threshold.
        
        Args:
            output_path: Path to save plot
        """
        if len(self.threshold_results) == 0:
            logger.warning("No threshold results to plot")
            return
        
        df = self.threshold_results
        
        fig, axes = plt.subplots(2, 1, figsize=(10, 10))
        
        # Plot 1: Precision, Recall, F1
        ax1 = axes[0]
        ax1.plot(df['threshold'], df['precision'], 'b-', label='Precision', linewidth=2)
        ax1.plot(df['threshold'], df['recall'], 'g-', label='Recall', linewidth=2)
        ax1.plot(df['threshold'], df['f1'], 'r-', label='F1-Score', linewidth=2)
        ax1.axvline(self.best_threshold, color='k', linestyle='--', 
                   label=f'Best Threshold ({self.best_threshold:.2f})')
        ax1.set_xlabel('Classification Threshold', fontsize=12)
        ax1.set_ylabel('Score', fontsize=12)
        ax1.set_title(f'{self.model_name.replace("_", " ").title()}: Metrics vs Threshold', fontsize=14)
        ax1.legend(fontsize=10)
        ax1.grid(True, alpha=0.3)
        ax1.set_xlim(0, 1)
        ax1.set_ylim(0, 1)
        
        # Plot 2: Number of positive predictions
        ax2 = axes[1]
        ax2.plot(df['threshold'], df['n_positive_pred'], 'purple', linewidth=2)
        ax2.axvline(self.best_threshold, color='k', linestyle='--', 
                   label=f'Best Threshold ({self.best_threshold:.2f})')
        ax2.set_xlabel('Classification Threshold', fontsize=12)
        ax2.set_ylabel('Number of Positive Predictions', fontsize=12)
        ax2.set_title('Positive Predictions vs Threshold', fontsize=14)
        ax2.legend(fontsize=10)
        ax2.grid(True, alpha=0.3)
        ax2.set_xlim(0, 1)
        
        plt.tight_layout()
        plt.savefig(output_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        logger.info(f"Threshold curves saved to: {output_path}")
    
    def get_best_threshold(self) -> Tuple[float, float]:
        """
        Get best threshold and corresponding F1-score.
        
        Returns:
            Tuple of (best_threshold, best_f1)
        """
        return self.best_threshold, self.best_f1
