"""
Logistic Regression Trainer Module for ML Model Training System
Trains logistic regression classifier for distress event prediction.
"""

import numpy as np
import joblib
import json
import logging
from datetime import datetime
from pathlib import Path
from sklearn.linear_model import LogisticRegression
from typing import Dict

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class LogisticRegressionTrainer:
    """Trains logistic regression classifier for distress prediction."""
    
    def __init__(self, 
                 max_iter: int = 1000,
                 random_state: int = 42,
                 class_weight: str = 'balanced'):
        """
        Initialize logistic regression trainer.
        
        Args:
            max_iter: Maximum iterations for convergence
            random_state: Random seed for reproducibility
            class_weight: Class weight strategy ('balanced' or None)
        """
        self.model = LogisticRegression(
            max_iter=max_iter,
            random_state=random_state,
            class_weight=class_weight
        )
        self.metadata = {
            'model_name': 'logistic_regression',
            'max_iter': max_iter,
            'random_state': random_state,
            'class_weight': class_weight
        }
        self.is_trained = False
        
    def train(self, X_train: np.ndarray, y_train: np.ndarray) -> None:
        """
        Train logistic regression model.
        
        Args:
            X_train: Scaled training features (19152, 23)
            y_train: Training labels (19152,)
            
        Side Effects:
            - Fits model parameters
            - Logs training start and completion
            - Updates metadata with training timestamp
        """
        logger.info("=" * 70)
        logger.info("TRAINING LOGISTIC REGRESSION")
        logger.info("=" * 70)
        logger.info(f"Hyperparameters: {self.metadata}")
        logger.info(f"Training data shape: {X_train.shape}")
        logger.info(f"Class distribution: {np.bincount(y_train)}")
        
        self.model.fit(X_train, y_train)
        self.is_trained = True
        
        self.metadata['training_timestamp'] = datetime.now().isoformat()
        self.metadata['n_samples'] = len(X_train)
        self.metadata['n_features'] = X_train.shape[1]
        
        logger.info("✓ Logistic Regression training completed")
        logger.info("=" * 70)
        
    def predict(self, X: np.ndarray) -> np.ndarray:
        """
        Generate class predictions.
        
        Args:
            X: Scaled features
            
        Returns:
            Binary predictions (0 or 1)
        """
        if not self.is_trained:
            raise ValueError("Model not trained. Call train() first.")
        return self.model.predict(X)
    
    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        """
        Generate probability predictions.
        
        Args:
            X: Scaled features
            
        Returns:
            Probabilities for class 1 (distress event)
        """
        if not self.is_trained:
            raise ValueError("Model not trained. Call train() first.")
        return self.model.predict_proba(X)[:, 1]
    
    def save_model(self, output_dir: str) -> None:
        """
        Save trained model and metadata.
        
        Args:
            output_dir: Directory to save artifacts (models/)
            
        Side Effects:
            - Saves model to logistic_regression_model.pkl
            - Saves metadata to logistic_regression_metadata.json
            - Logs save locations
        """
        if not self.is_trained:
            raise ValueError("Model not trained. Cannot save untrained model.")
        
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)
        
        # Save model
        model_path = output_dir / "logistic_regression_model.pkl"
        joblib.dump(self.model, model_path)
        logger.info(f"✓ Model saved to: {model_path}")
        
        # Save metadata
        metadata_path = output_dir / "logistic_regression_metadata.json"
        with open(metadata_path, 'w') as f:
            json.dump(self.metadata, f, indent=2)
        logger.info(f"✓ Metadata saved to: {metadata_path}")
    
    def get_model_info(self) -> Dict:
        """
        Get model information for reporting.
        
        Returns:
            Dictionary with model name, hyperparameters, coefficients
        """
        if not self.is_trained:
            return self.metadata
        
        info = self.metadata.copy()
        info['n_coefficients'] = len(self.model.coef_[0])
        info['intercept'] = float(self.model.intercept_[0])
        
        return info


if __name__ == "__main__":
    # Test the LogisticRegressionTrainer
    from data_loader import DataLoader
    from preprocessing import FeaturePreprocessor
    
    # Load and preprocess data
    loader = DataLoader("Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv")
    df = loader.load_dataset()
    train_df, test_df = loader.get_split_data(df)
    
    preprocessor = FeaturePreprocessor(random_state=42)
    X_train, y_train, X_test, y_test = preprocessor.prepare_features_and_target(train_df, test_df)
    preprocessor.fit_scaler(X_train)
    X_train_scaled, X_test_scaled = preprocessor.transform_features(X_train, X_test)
    
    # Train model
    trainer = LogisticRegressionTrainer(max_iter=1000, random_state=42, class_weight='balanced')
    trainer.train(X_train_scaled, y_train)
    
    # Test predictions
    y_pred = trainer.predict(X_test_scaled)
    y_proba = trainer.predict_proba(X_test_scaled)
    
    print(f"\n✓ Predictions shape: {y_pred.shape}")
    print(f"✓ Probabilities shape: {y_proba.shape}")
    print(f"✓ Predicted classes: {np.unique(y_pred)}")
    
    # Save model
    trainer.save_model("models")
    
    print(f"\n✓ LogisticRegressionTrainer module test completed successfully!")
