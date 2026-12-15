"""
Random Forest Trainer Module for ML Model Training System
Trains random forest classifier and extracts feature importance.
"""

import numpy as np
import pandas as pd
import joblib
import json
import logging
from datetime import datetime
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from typing import Dict, List

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class RandomForestTrainer:
    """Trains random forest classifier for distress prediction."""
    
    def __init__(self,
                 n_estimators: int = 100,
                 max_depth: int = 10,
                 random_state: int = 42,
                 class_weight: str = 'balanced'):
        """
        Initialize random forest trainer.
        
        Args:
            n_estimators: Number of trees in forest
            max_depth: Maximum tree depth
            random_state: Random seed for reproducibility
            class_weight: Class weight strategy
        """
        self.model = RandomForestClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            random_state=random_state,
            class_weight=class_weight
        )
        self.feature_importance = None
        self.metadata = {
            'model_name': 'random_forest',
            'n_estimators': n_estimators,
            'max_depth': max_depth,
            'random_state': random_state,
            'class_weight': class_weight
        }
        self.is_trained = False
        
    def train(self, X_train: np.ndarray, y_train: np.ndarray) -> None:
        """
        Train random forest model.
        
        Args:
            X_train: Scaled training features (19152, 23)
            y_train: Training labels (19152,)
            
        Side Effects:
            - Fits ensemble of decision trees
            - Logs training progress
            - Updates metadata with training timestamp
        """
        logger.info("=" * 70)
        logger.info("TRAINING RANDOM FOREST")
        logger.info("=" * 70)
        logger.info(f"Hyperparameters: {self.metadata}")
        logger.info(f"Training data shape: {X_train.shape}")
        logger.info(f"Class distribution: {np.bincount(y_train)}")
        
        self.model.fit(X_train, y_train)
        self.is_trained = True
        
        self.metadata['training_timestamp'] = datetime.now().isoformat()
        self.metadata['n_samples'] = len(X_train)
        self.metadata['n_features'] = X_train.shape[1]
        
        logger.info("✓ Random Forest training completed")
        logger.info("=" * 70)
        
    def extract_feature_importance(self, feature_names: List[str]) -> pd.DataFrame:
        """
        Extract and rank feature importance scores.
        
        Args:
            feature_names: List of 23 feature column names
            
        Returns:
            DataFrame with columns ['feature', 'importance'] sorted by importance
            
        Requires:
            - train() must be called first
        """
        if not self.is_trained:
            raise ValueError("Model not trained. Call train() first.")
        
        importance_scores = self.model.feature_importances_
        
        self.feature_importance = pd.DataFrame({
            'feature': feature_names,
            'importance': importance_scores
        }).sort_values('importance', ascending=False)
        
        logger.info("Feature importance extracted:")
        logger.info(f"Top 5 features:")
        for idx, row in self.feature_importance.head(5).iterrows():
            logger.info(f"  {row['feature']}: {row['importance']:.4f}")
        
        return self.feature_importance
    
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
        Save trained model, metadata, and feature importance.
        
        Args:
            output_dir: Directory to save artifacts (models/)
            
        Side Effects:
            - Saves model to random_forest_model.pkl
            - Saves metadata to random_forest_metadata.json
            - Saves feature importance to random_forest_feature_importance.csv
            - Logs save locations
        """
        if not self.is_trained:
            raise ValueError("Model not trained. Cannot save untrained model.")
        
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)
        
        # Save model
        model_path = output_dir / "random_forest_model.pkl"
        joblib.dump(self.model, model_path)
        logger.info(f"✓ Model saved to: {model_path}")
        
        # Save metadata
        metadata_path = output_dir / "random_forest_metadata.json"
        with open(metadata_path, 'w') as f:
            json.dump(self.metadata, f, indent=2)
        logger.info(f"✓ Metadata saved to: {metadata_path}")
        
        # Save feature importance if extracted
        if self.feature_importance is not None:
            importance_path = output_dir / "random_forest_feature_importance.csv"
            self.feature_importance.to_csv(importance_path, index=False)
            logger.info(f"✓ Feature importance saved to: {importance_path}")
    
    def get_model_info(self) -> Dict:
        """Get model information including tree count and depth."""
        if not self.is_trained:
            return self.metadata
        
        info = self.metadata.copy()
        info['actual_n_trees'] = len(self.model.estimators_)
        
        return info


if __name__ == "__main__":
    from data_loader import DataLoader
    from preprocessing import FeaturePreprocessor
    
    loader = DataLoader("Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv")
    df = loader.load_dataset()
    train_df, test_df = loader.get_split_data(df)
    
    preprocessor = FeaturePreprocessor(random_state=42)
    feature_cols = preprocessor.identify_feature_columns(train_df)
    X_train, y_train, X_test, y_test = preprocessor.prepare_features_and_target(train_df, test_df)
    preprocessor.fit_scaler(X_train)
    X_train_scaled, X_test_scaled = preprocessor.transform_features(X_train, X_test)
    
    trainer = RandomForestTrainer(n_estimators=100, max_depth=10, random_state=42, class_weight='balanced')
    trainer.train(X_train_scaled, y_train)
    
    importance_df = trainer.extract_feature_importance(feature_cols)
    
    y_pred = trainer.predict(X_test_scaled)
    y_proba = trainer.predict_proba(X_test_scaled)
    
    trainer.save_model("models")
    
    print(f"\n✓ RandomForestTrainer module test completed successfully!")
