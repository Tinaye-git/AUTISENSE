"""
Random Forest Hyperparameter Optimizer
"""

from typing import Dict
from sklearn.ensemble import RandomForestClassifier
from .base_optimizer import BaseOptimizer


class RandomForestOptimizer(BaseOptimizer):
    """Optimize Random Forest hyperparameters."""
    
    def __init__(self, n_splits: int = 5, random_state: int = 42, n_jobs: int = -1):
        super().__init__(
            model_name='random_forest',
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
            'n_estimators': [50, 100, 200],
            'max_depth': [5, 10, 15, 20, None],
            'min_samples_split': [10, 50, 100],
            'min_samples_leaf': [5, 10, 20],
            'class_weight': ['balanced', 'balanced_subsample', None],
            'max_features': ['sqrt', 'log2']
        }
    
    def create_model(self, **params) -> RandomForestClassifier:
        """
        Create Random Forest model with given parameters.
        
        Args:
            **params: Hyperparameters
            
        Returns:
            Configured RandomForestClassifier instance
        """
        return RandomForestClassifier(
            random_state=self.random_state,
            n_jobs=1,  # Parallelization handled at CV level
            **params
        )
    
    def get_optimization_metric(self) -> str:
        """Return metric to optimize."""
        return 'f1'  # F1-Score for balanced precision/recall
