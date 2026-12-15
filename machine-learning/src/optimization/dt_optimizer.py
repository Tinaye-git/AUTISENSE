"""
Decision Tree Hyperparameter Optimizer
"""

from typing import Dict
from sklearn.tree import DecisionTreeClassifier
from .base_optimizer import BaseOptimizer


class DecisionTreeOptimizer(BaseOptimizer):
    """Optimize Decision Tree hyperparameters."""
    
    def __init__(self, n_splits: int = 5, random_state: int = 42, n_jobs: int = -1):
        super().__init__(
            model_name='decision_tree',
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
            'max_depth': [3, 5, 7, 10, 15, 20],
            'min_samples_split': [10, 20, 50, 100],
            'min_samples_leaf': [5, 10, 20, 30],
            'class_weight': ['balanced', None],
            'criterion': ['gini', 'entropy'],
            'ccp_alpha': [0.0, 0.001, 0.01]
        }
    
    def create_model(self, **params) -> DecisionTreeClassifier:
        """
        Create Decision Tree model with given parameters.
        
        Args:
            **params: Hyperparameters
            
        Returns:
            Configured DecisionTreeClassifier instance
        """
        return DecisionTreeClassifier(
            random_state=self.random_state,
            **params
        )
    
    def get_optimization_metric(self) -> str:
        """Return metric to optimize."""
        return 'f1'  # F1-Score for balanced precision/recall
