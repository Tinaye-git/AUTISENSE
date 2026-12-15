"""
K-Nearest Neighbors Hyperparameter Optimizer
"""

from typing import Dict
from sklearn.neighbors import KNeighborsClassifier
from .base_optimizer import BaseOptimizer


class KNNOptimizer(BaseOptimizer):
    """Optimize KNN hyperparameters."""
    
    def __init__(self, n_splits: int = 5, random_state: int = 42, n_jobs: int = -1):
        super().__init__(
            model_name='knn',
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
            'n_neighbors': [3, 5, 7, 11, 15, 21, 31],
            'weights': ['uniform', 'distance'],
            'metric': ['euclidean', 'manhattan', 'minkowski'],
            'p': [1, 2]  # For minkowski distance
        }
    
    def create_model(self, **params) -> KNeighborsClassifier:
        """
        Create KNN model with given parameters.
        
        Args:
            **params: Hyperparameters
            
        Returns:
            Configured KNeighborsClassifier instance
        """
        # Only use p if metric is minkowski
        if params.get('metric') != 'minkowski' and 'p' in params:
            params = {k: v for k, v in params.items() if k != 'p'}
        
        return KNeighborsClassifier(
            n_jobs=1,  # Parallelization handled at CV level
            **params
        )
    
    def get_optimization_metric(self) -> str:
        """Return metric to optimize."""
        return 'recall'  # Focus on detecting any positive cases (baseline F1=0)
