"""
Logistic Regression Hyperparameter Optimizer
"""

from typing import Dict
from sklearn.linear_model import LogisticRegression
from .base_optimizer import BaseOptimizer


class LogisticRegressionOptimizer(BaseOptimizer):
    """Optimize Logistic Regression hyperparameters."""
    
    def __init__(self, n_splits: int = 5, random_state: int = 42, n_jobs: int = -1):
        super().__init__(
            model_name='logistic_regression',
            n_splits=n_splits,
            random_state=random_state,
            n_jobs=n_jobs
        )
    
    def get_param_grid(self) -> Dict:
        """
        Return hyperparameter search space.
        
        Returns:
            Dictionary with parameter lists
        """
        return {
            'C': [0.001, 0.01, 0.1, 1.0, 10.0, 100.0],
            'penalty': ['l1', 'l2'],
            'solver': ['liblinear', 'saga'],
            'class_weight': ['balanced', None],
            'max_iter': [1000]
        }
    
    def create_model(self, **params) -> LogisticRegression:
        """
        Create Logistic Regression model with given parameters.
        
        Args:
            **params: Hyperparameters
            
        Returns:
            Configured LogisticRegression instance
        """
        # Ensure solver compatibility with penalty
        if params.get('penalty') == 'l1' and params.get('solver') not in ['liblinear', 'saga']:
            params['solver'] = 'liblinear'
        
        return LogisticRegression(
            random_state=self.random_state,
            **params
        )
    
    def get_optimization_metric(self) -> str:
        """Return metric to optimize."""
        return 'pr_auc'  # PR-AUC best for imbalanced data
