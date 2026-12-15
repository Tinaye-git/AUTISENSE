"""
Base Hyperparameter Optimizer with Participant-Aware Cross-Validation
"""

import numpy as np
import pandas as pd
import logging
from typing import Dict, List, Tuple, Optional, Any
from abc import ABC, abstractmethod
from sklearn.model_selection import GroupKFold
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, average_precision_score
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class BaseOptimizer(ABC):
    """
    Base class for hyperparameter optimization with participant-aware CV.
    
    Ensures:
    - Participant-level splitting (no leakage through participant overlap)
    - Preprocessing fitted on training fold only
    - Resampling applied inside folds only
    """
    
    def __init__(
        self,
        model_name: str,
        n_splits: int = 5,
        random_state: int = 42,
        n_jobs: int = -1
    ):
        """
        Initialize optimizer.
        
        Args:
            model_name: Name of model being optimized
            n_splits: Number of GroupKFold splits
            random_state: Random seed for reproducibility
            n_jobs: Number of parallel jobs (-1 = use all cores)
        """
        self.model_name = model_name
        self.n_splits = n_splits
        self.random_state = random_state
        self.n_jobs = n_jobs
        
        self.best_params = None
        self.best_score = None
        self.cv_results = []
        
        logger.info(f"Initialized {model_name} optimizer with {n_splits}-fold CV")
    
    @abstractmethod
    def get_param_grid(self) -> Dict:
        """Return hyperparameter search space."""
        pass
    
    @abstractmethod
    def create_model(self, **params) -> Any:
        """Create model instance with given parameters."""
        pass
    
    @abstractmethod
    def get_optimization_metric(self) -> str:
        """Return metric to optimize (e.g., 'f1', 'pr_auc')."""
        pass
    
    def compute_metrics(
        self,
        y_true: np.ndarray,
        y_pred: np.ndarray,
        y_proba: Optional[np.ndarray] = None
    ) -> Dict[str, float]:
        """
        Compute comprehensive metrics.
        
        Args:
            y_true: True labels
            y_pred: Predicted labels
            y_proba: Predicted probabilities for positive class
            
        Returns:
            Dictionary of metrics
        """
        metrics = {
            'accuracy': accuracy_score(y_true, y_pred),
            'precision': precision_score(y_true, y_pred, zero_division=0),
            'recall': recall_score(y_true, y_pred, zero_division=0),
            'f1': f1_score(y_true, y_pred, zero_division=0)
        }
        
        if y_proba is not None:
            try:
                metrics['roc_auc'] = roc_auc_score(y_true, y_proba)
            except:
                metrics['roc_auc'] = 0.5
            
            try:
                metrics['pr_auc'] = average_precision_score(y_true, y_proba)
            except:
                metrics['pr_auc'] = y_true.mean()
        
        return metrics
    
    def cross_validate_params(
        self,
        X: np.ndarray,
        y: np.ndarray,
        groups: np.ndarray,
        params: Dict
    ) -> Dict[str, float]:
        """
        Evaluate hyperparameters using participant-aware cross-validation.
        
        Args:
            X: Feature matrix (unscaled)
            y: Target labels
            groups: Participant group identifiers
            params: Hyperparameters to evaluate
            
        Returns:
            Dictionary of aggregated metrics (mean and std)
        """
        gkf = GroupKFold(n_splits=self.n_splits)
        fold_metrics = []
        
        for fold_idx, (train_idx, val_idx) in enumerate(gkf.split(X, y, groups)):
            # Split data by participant
            X_train_fold, X_val_fold = X[train_idx], X[val_idx]
            y_train_fold, y_val_fold = y[train_idx], y[val_idx]
            
            # Verify no participant overlap
            train_participants = set(groups[train_idx])
            val_participants = set(groups[val_idx])
            assert len(train_participants & val_participants) == 0, \
                f"Fold {fold_idx}: Participant leakage detected!"
            
            # Fit scaler on training fold only
            scaler = StandardScaler()
            X_train_scaled = scaler.fit_transform(X_train_fold)
            X_val_scaled = scaler.transform(X_val_fold)
            
            # Train model with given parameters
            model = self.create_model(**params)
            model.fit(X_train_scaled, y_train_fold)
            
            # Predict on validation fold
            y_pred = model.predict(X_val_scaled)
            
            # Get probabilities if available
            try:
                y_proba = model.predict_proba(X_val_scaled)[:, 1]
            except:
                y_proba = None
            
            # Compute metrics
            metrics = self.compute_metrics(y_val_fold, y_pred, y_proba)
            fold_metrics.append(metrics)
        
        # Aggregate across folds
        aggregated = {}
        for metric_name in fold_metrics[0].keys():
            values = [m[metric_name] for m in fold_metrics]
            aggregated[f'{metric_name}_mean'] = np.mean(values)
            aggregated[f'{metric_name}_std'] = np.std(values)
        
        return aggregated
    
    def grid_search(
        self,
        X: np.ndarray,
        y: np.ndarray,
        groups: np.ndarray,
        param_grid: Dict
    ) -> Tuple[Dict, float]:
        """
        Exhaustive grid search over hyperparameter space.
        
        Args:
            X: Feature matrix
            y: Target labels
            groups: Participant identifiers
            param_grid: Dictionary of hyperparameter lists
            
        Returns:
            Tuple of (best_params, best_score)
        """
        from itertools import product
        
        # Generate all parameter combinations
        keys = list(param_grid.keys())
        values = list(param_grid.values())
        param_combinations = [dict(zip(keys, v)) for v in product(*values)]
        
        logger.info(f"Grid search: {len(param_combinations)} combinations")
        
        optimization_metric = self.get_optimization_metric()
        best_score = -np.inf
        best_params = None
        
        for idx, params in enumerate(param_combinations):
            logger.info(f"Evaluating {idx + 1}/{len(param_combinations)}: {params}")
            
            # Cross-validate
            cv_metrics = self.cross_validate_params(X, y, groups, params)
            score = cv_metrics[f'{optimization_metric}_mean']
            
            # Store results
            result = {'params': params, **cv_metrics}
            self.cv_results.append(result)
            
            # Update best
            if score > best_score:
                best_score = score
                best_params = params
                logger.info(f"  New best {optimization_metric}: {best_score:.4f}")
        
        self.best_params = best_params
        self.best_score = best_score
        
        logger.info(f"Grid search complete. Best {optimization_metric}: {best_score:.4f}")
        logger.info(f"Best params: {best_params}")
        
        return best_params, best_score
    
    def randomized_search(
        self,
        X: np.ndarray,
        y: np.ndarray,
        groups: np.ndarray,
        param_distributions: Dict,
        n_iter: int = 50
    ) -> Tuple[Dict, float]:
        """
        Randomized search over hyperparameter space.
        
        Args:
            X: Feature matrix
            y: Target labels
            groups: Participant identifiers
            param_distributions: Dictionary of hyperparameter lists
            n_iter: Number of random samples to try
            
        Returns:
            Tuple of (best_params, best_score)
        """
        from itertools import product
        
        # Generate all possible combinations
        keys = list(param_distributions.keys())
        values = list(param_distributions.values())
        all_combinations = [dict(zip(keys, v)) for v in product(*values)]
        
        # Random sample
        n_iter = min(n_iter, len(all_combinations))
        np.random.seed(self.random_state)
        indices = np.random.choice(len(all_combinations), size=n_iter, replace=False)
        param_combinations = [all_combinations[i] for i in indices]
        
        logger.info(f"Randomized search: {n_iter} samples from {len(all_combinations)} combinations")
        
        optimization_metric = self.get_optimization_metric()
        best_score = -np.inf
        best_params = None
        
        for idx, params in enumerate(param_combinations):
            logger.info(f"Evaluating {idx + 1}/{n_iter}: {params}")
            
            # Cross-validate
            cv_metrics = self.cross_validate_params(X, y, groups, params)
            score = cv_metrics[f'{optimization_metric}_mean']
            
            # Store results
            result = {'params': params, **cv_metrics}
            self.cv_results.append(result)
            
            # Update best
            if score > best_score:
                best_score = score
                best_params = params
                logger.info(f"  New best {optimization_metric}: {best_score:.4f}")
        
        self.best_params = best_params
        self.best_score = best_score
        
        logger.info(f"Randomized search complete. Best {optimization_metric}: {best_score:.4f}")
        logger.info(f"Best params: {best_params}")
        
        return best_params, best_score
    
    def save_cv_results(self, output_path: str):
        """Save cross-validation results to CSV."""
        import pandas as pd
        
        # Flatten params dictionary
        flattened_results = []
        for result in self.cv_results:
            flat_result = {**result['params'], **{k: v for k, v in result.items() if k != 'params'}}
            flattened_results.append(flat_result)
        
        df = pd.DataFrame(flattened_results)
        df = df.sort_values(by=f'{self.get_optimization_metric()}_mean', ascending=False)
        df.to_csv(output_path, index=False)
        
        logger.info(f"CV results saved to: {output_path}")
    
    def save_best_params(self, output_path: str):
        """Save best parameters to JSON."""
        import json
        
        output = {
            'model_name': self.model_name,
            'best_params': self.best_params,
            'best_score': self.best_score,
            'optimization_metric': self.get_optimization_metric(),
            'n_splits': self.n_splits,
            'random_state': self.random_state
        }
        
        with open(output_path, 'w') as f:
            json.dump(output, f, indent=2)
        
        logger.info(f"Best params saved to: {output_path}")
