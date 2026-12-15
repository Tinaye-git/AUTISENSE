"""
Decision Tree Trainer Module for ML Model Training System
Trains interpretable decision tree classifier.
"""

import numpy as np
import joblib
import json
import logging
from datetime import datetime
from pathlib import Path
from sklearn.tree import DecisionTreeClassifier
from typing import Dict

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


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
        self.is_trained = False
        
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
        logger.info("=" * 70)
        logger.info("TRAINING DECISION TREE")
        logger.info("=" * 70)
        logger.info(f"Hyperparameters: {self.metadata}")
        logger.info(f"Training data shape: {X_train.shape}")
        logger.info(f"Class distribution: {np.bincount(y_train)}")
        
        self.model.fit(X_train, y_train)
        self.is_trained = True
        
        self.metadata['training_timestamp'] = datetime.now().isoformat()
        self.metadata['n_samples'] = len(X_train)
        self.metadata['n_features'] = X_train.shape[1]
        self.metadata['actual_tree_depth'] = self.get_tree_depth()
        
        logger.info(f"✓ Decision Tree training completed (actual depth: {self.metadata['actual_tree_depth']})")
        logger.info("=" * 70)
        
    def predict(self, X: np.ndarray) -> np.ndarray:
        """Generate class predictions."""
        if not self.is_trained:
            raise ValueError("Model not trained. Call train() first.")
        return self.model.predict(X)
    
    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        """Generate probability predictions."""
        if not self.is_trained:
            raise ValueError("Model not trained. Call train() first.")
        return self.model.predict_proba(X)[:, 1]
    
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
        if not self.is_trained:
            raise ValueError("Model not trained. Cannot save untrained model.")
        
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)
        
        model_path = output_dir / "decision_tree_model.pkl"
        joblib.dump(self.model, model_path)
        logger.info(f"✓ Model saved to: {model_path}")
        
        metadata_path = output_dir / "decision_tree_metadata.json"
        with open(metadata_path, 'w') as f:
            json.dump(self.metadata, f, indent=2)
        logger.info(f"✓ Metadata saved to: {metadata_path}")
    
    def get_tree_depth(self) -> int:
        """
        Get actual tree depth after training.
        
        Returns:
            Maximum depth of trained tree
        """
        if not self.is_trained:
            return 0
        return self.model.tree_.max_depth
    
    def get_model_info(self) -> Dict:
        """Get model information including tree structure."""
        if not self.is_trained:
            return self.metadata
        
        info = self.metadata.copy()
        info['n_leaves'] = self.model.tree_.n_leaves
        info['n_node_samples'] = int(self.model.tree_.n_node_samples[0])
        
        return info


if __name__ == "__main__":
    from data_loader import DataLoader
    from preprocessing import FeaturePreprocessor
    
    loader = DataLoader("Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv")
    df = loader.load_dataset()
    train_df, test_df = loader.get_split_data(df)
    
    preprocessor = FeaturePreprocessor(random_state=42)
    X_train, y_train, X_test, y_test = preprocessor.prepare_features_and_target(train_df, test_df)
    preprocessor.fit_scaler(X_train)
    X_train_scaled, X_test_scaled = preprocessor.transform_features(X_train, X_test)
    
    trainer = DecisionTreeTrainer(max_depth=10, min_samples_split=50, random_state=42, class_weight='balanced')
    trainer.train(X_train_scaled, y_train)
    
    y_pred = trainer.predict(X_test_scaled)
    y_proba = trainer.predict_proba(X_test_scaled)
    
    trainer.save_model("models")
    
    print(f"\n✓ DecisionTreeTrainer module test completed successfully!")
