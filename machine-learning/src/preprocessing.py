"""
Feature Preprocessing Module for ML Model Training System
Handles feature scaling with leakage prevention - fits scaler on training data only.
"""

import numpy as np
import pandas as pd
import joblib
import logging
from typing import Tuple, List, Dict
from sklearn.preprocessing import StandardScaler
from pathlib import Path

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class FeaturePreprocessor:
    """Handles feature scaling with leakage prevention."""
    
    def __init__(self, random_state: int = 42):
        """
        Initialize the preprocessor.
        
        Args:
            random_state: Random seed for reproducibility
        """
        self.scaler = StandardScaler()
        self.feature_columns = None
        self.random_state = random_state
        self.is_fitted = False
        
    def identify_feature_columns(self, df: pd.DataFrame) -> List[str]:
        """
        Identify valid feature columns excluding metadata and target.
        
        Args:
            df: DataFrame with all columns
            
        Returns:
            List of 23 feature column names
            
        Excludes:
            - split
            - record_id
            - participant_group
            - distress_event_label
        """
        exclude_columns = ['split', 'record_id', 'participant_group', 'distress_event_label']
        feature_cols = [col for col in df.columns if col not in exclude_columns]
        
        self.feature_columns = feature_cols
        logger.info(f"Identified {len(feature_cols)} feature columns")
        logger.info(f"Features: {feature_cols}")
        
        return feature_cols
    
    def prepare_features_and_target(self, 
                                   train_df: pd.DataFrame,
                                   test_df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        """
        Extract features and target from train/test DataFrames.
        
        Args:
            train_df: Training DataFrame
            test_df: Testing DataFrame
            
        Returns:
            Tuple of (X_train, y_train, X_test, y_test)
            - X_train: (19152, 23) numpy array
            - y_train: (19152,) numpy array
            - X_test: (5040, 23) numpy array
            - y_test: (5040,) numpy array
            
        Raises:
            ValueError: If any features contain missing values
        """
        if self.feature_columns is None:
            self.identify_feature_columns(train_df)
        
        logger.info("Preparing features and target...")
        
        # Extract features
        X_train = train_df[self.feature_columns].values
        X_test = test_df[self.feature_columns].values
        
        # Extract target
        y_train = train_df['distress_event_label'].values
        y_test = test_df['distress_event_label'].values
        
        # Check for missing values
        if np.isnan(X_train).any():
            nan_cols = [self.feature_columns[i] for i in range(len(self.feature_columns)) 
                       if np.isnan(X_train[:, i]).any()]
            raise ValueError(f"Training features contain missing values in columns: {nan_cols}")
        
        if np.isnan(X_test).any():
            nan_cols = [self.feature_columns[i] for i in range(len(self.feature_columns)) 
                       if np.isnan(X_test[:, i]).any()]
            raise ValueError(f"Testing features contain missing values in columns: {nan_cols}")
        
        logger.info(f"X_train shape: {X_train.shape}")
        logger.info(f"y_train shape: {y_train.shape}")
        logger.info(f"X_test shape: {X_test.shape}")
        logger.info(f"y_test shape: {y_test.shape}")
        
        return X_train, y_train, X_test, y_test
    
    def fit_scaler(self, X_train: np.ndarray) -> None:
        """
        Fit StandardScaler using ONLY training data.
        
        Args:
            X_train: Training features (19152, 23)
            
        Side Effects:
            - Computes mean and std for each feature from X_train
            - Stores parameters in self.scaler
            - Logs fitted parameters for transparency
        """
        logger.info("Fitting StandardScaler on training data ONLY...")
        
        self.scaler.fit(X_train)
        self.is_fitted = True
        
        logger.info("✓ Scaler fitted on training data")
        logger.info(f"Training data statistics:")
        logger.info(f"  Mean (first 5 features): {self.scaler.mean_[:5]}")
        logger.info(f"  Std (first 5 features): {np.sqrt(self.scaler.var_[:5])}")
    
    def transform_features(self, 
                          X_train: np.ndarray,
                          X_test: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """
        Transform train and test features using fitted scaler.
        
        Args:
            X_train: Training features (19152, 23)
            X_test: Testing features (5040, 23)
            
        Returns:
            Tuple of (X_train_scaled, X_test_scaled)
            - Both have same shape as inputs
            - Training features have ~0 mean, ~1 std
            - Testing features use training statistics
            
        Requires:
            - fit_scaler() must be called first
        """
        if not self.is_fitted:
            raise ValueError("Scaler not fitted. Call fit_scaler() first.")
        
        logger.info("Transforming features...")
        
        X_train_scaled = self.scaler.transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        
        # Verify training set statistics
        train_mean = X_train_scaled.mean(axis=0)
        train_std = X_train_scaled.std(axis=0)
        
        logger.info("Post-scaling statistics:")
        logger.info(f"  Training set mean (first 5): {train_mean[:5]}")
        logger.info(f"  Training set std (first 5): {train_std[:5]}")
        
        # Check test set statistics (should be different - confirms no leakage)
        test_mean = X_test_scaled.mean(axis=0)
        test_std = X_test_scaled.std(axis=0)
        logger.info(f"  Testing set mean (first 5): {test_mean[:5]}")
        logger.info(f"  Testing set std (first 5): {test_std[:5]}")
        
        logger.info("✓ Features transformed successfully")
        logger.info("✓ Data leakage prevented - scaler fitted on training data only")
        
        return X_train_scaled, X_test_scaled
    
    def save_scaler(self, output_path: str) -> None:
        """
        Save fitted scaler to disk.
        
        Args:
            output_path: Path to save scaler (models/feature_scaler.pkl)
            
        Side Effects:
            - Saves scaler using joblib
            - Creates parent directory if needed
            - Logs save location
        """
        if not self.is_fitted:
            raise ValueError("Scaler not fitted. Cannot save unfitted scaler.")
        
        # Create parent directory if needed
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        joblib.dump(self.scaler, output_path)
        logger.info(f"✓ Scaler saved to: {output_path}")
    
    def get_scaler_metadata(self) -> Dict:
        """
        Extract scaler metadata for documentation.
        
        Returns:
            Dictionary containing:
                - feature_names: List of feature columns
                - means: Mean for each feature (from training)
                - stds: Std deviation for each feature (from training)
                - n_samples_fitted: Number of training samples used
        """
        if not self.is_fitted:
            raise ValueError("Scaler not fitted. No metadata available.")
        
        metadata = {
            'feature_names': self.feature_columns,
            'means': self.scaler.mean_.tolist(),
            'stds': np.sqrt(self.scaler.var_).tolist(),
            'n_samples_fitted': self.scaler.n_samples_seen_,
            'n_features': len(self.feature_columns)
        }
        
        return metadata


if __name__ == "__main__":
    # Test the FeaturePreprocessor
    from data_loader import DataLoader
    
    # Load data
    loader = DataLoader("Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv")
    df = loader.load_dataset()
    train_df, test_df = loader.get_split_data(df)
    
    # Test preprocessor
    preprocessor = FeaturePreprocessor(random_state=42)
    
    # Identify features
    feature_cols = preprocessor.identify_feature_columns(train_df)
    
    # Prepare features and target
    X_train, y_train, X_test, y_test = preprocessor.prepare_features_and_target(train_df, test_df)
    
    # Fit scaler on training data only
    preprocessor.fit_scaler(X_train)
    
    # Transform both sets
    X_train_scaled, X_test_scaled = preprocessor.transform_features(X_train, X_test)
    
    # Save scaler
    preprocessor.save_scaler("models/feature_scaler.pkl")
    
    # Get metadata
    metadata = preprocessor.get_scaler_metadata()
    print(f"\n✓ FeaturePreprocessor module test completed successfully!")
    print(f"✓ Processed {metadata['n_features']} features from {metadata['n_samples_fitted']} training samples")
