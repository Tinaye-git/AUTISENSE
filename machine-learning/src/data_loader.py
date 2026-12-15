"""
Data Loader Module for ML Model Training System
Loads and validates the model-ready dataset for distress event prediction.
"""

import pandas as pd
import logging
from typing import Tuple

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class DataLoader:
    """Loads and validates the model-ready dataset."""
    
    def __init__(self, dataset_path: str):
        """
        Initialize the data loader.
        
        Args:
            dataset_path: Path to model-ready CSV file
        """
        self.dataset_path = dataset_path
        self.df = None
        
    def load_dataset(self) -> pd.DataFrame:
        """
        Load the dataset from CSV.
        
        Returns:
            DataFrame containing all 24,192 observations
            
        Raises:
            FileNotFoundError: If dataset file does not exist
            ValueError: If file is empty or corrupted
        """
        try:
            logger.info(f"Loading dataset from: {self.dataset_path}")
            self.df = pd.read_csv(self.dataset_path)
            
            if self.df.empty:
                raise ValueError("Dataset file is empty")
                
            logger.info(f"Dataset loaded successfully: {self.df.shape[0]} rows, {self.df.shape[1]} columns")
            return self.df
            
        except FileNotFoundError:
            logger.error(f"Dataset file not found: {self.dataset_path}")
            raise FileNotFoundError(f"Dataset file does not exist: {self.dataset_path}")
        except pd.errors.EmptyDataError:
            logger.error("Dataset file is empty or corrupted")
            raise ValueError("Dataset file is empty or corrupted")
        except Exception as e:
            logger.error(f"Error loading dataset: {str(e)}")
            raise ValueError(f"Error loading dataset: {str(e)}")
    
    def validate_structure(self, df: pd.DataFrame) -> None:
        """
        Validate dataset structure and integrity.
        
        Args:
            df: Loaded DataFrame
            
        Raises:
            ValueError: If validation checks fail with descriptive message
            
        Validates:
            - Row count == 24,192
            - Column count == 27
            - Split column contains only 'train', 'test'
            - Target contains only 0, 1
            - Training set has 19,152 rows
            - Testing set has 5,040 rows
        """
        logger.info("Validating dataset structure...")
        
        # Check row count
        if df.shape[0] != 24192:
            raise ValueError(f"Expected 24,192 rows, found {df.shape[0]} rows")
        
        # Check column count
        if df.shape[1] != 27:
            raise ValueError(f"Expected 27 columns, found {df.shape[1]} columns")
        
        # Check split column
        if 'split' not in df.columns:
            raise ValueError("Missing required column: 'split'")
        
        split_values = df['split'].unique()
        if not set(split_values).issubset({'train', 'test'}):
            raise ValueError(f"Split column contains invalid values: {split_values}")
        
        # Check train/test sizes
        train_size = (df['split'] == 'train').sum()
        test_size = (df['split'] == 'test').sum()
        
        if train_size != 19152:
            raise ValueError(f"Expected 19,152 training rows, found {train_size}")
        
        if test_size != 5040:
            raise ValueError(f"Expected 5,040 testing rows, found {test_size}")
        
        # Check target column
        if 'distress_event_label' not in df.columns:
            raise ValueError("Missing required column: 'distress_event_label'")
        
        target_values = df['distress_event_label'].unique()
        if not set(target_values).issubset({0, 1}):
            raise ValueError(f"Target column contains invalid values: {target_values}")
        
        logger.info("✓ Dataset structure validation passed")
    
    def check_participant_overlap(self, df: pd.DataFrame) -> None:
        """
        Verify no participant appears in both train and test splits.
        
        Args:
            df: Loaded DataFrame
            
        Raises:
            ValueError: If any participant appears in both splits
            
        Logs:
            - Number of unique training participants (should be 19)
            - Number of unique testing participants (should be 5)
            - Confirmation of no overlap
        """
        logger.info("Checking participant overlap...")
        
        if 'participant_group' not in df.columns:
            raise ValueError("Missing required column: 'participant_group'")
        
        train_participants = set(df[df['split'] == 'train']['participant_group'].unique())
        test_participants = set(df[df['split'] == 'test']['participant_group'].unique())
        
        overlap = train_participants.intersection(test_participants)
        
        logger.info(f"Training participants: {len(train_participants)}")
        logger.info(f"Testing participants: {len(test_participants)}")
        
        if overlap:
            raise ValueError(f"Participant overlap detected: {sorted(overlap)}")
        
        logger.info("✓ No participant overlap - correct splitting!")
    
    def get_split_data(self, df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.DataFrame]:
        """
        Separate dataset into training and testing sets.
        
        Args:
            df: Loaded DataFrame
            
        Returns:
            Tuple of (train_df, test_df)
        """
        train_df = df[df['split'] == 'train'].copy()
        test_df = df[df['split'] == 'test'].copy()
        
        logger.info(f"Split data: {len(train_df)} training, {len(test_df)} testing rows")
        
        return train_df, test_df
    
    def log_statistics(self, df: pd.DataFrame) -> None:
        """
        Log dataset statistics for transparency.
        
        Args:
            df: Loaded DataFrame
            
        Logs:
            - Total observations
            - Training/testing split sizes
            - Overall class distribution (% positive)
            - Training set class distribution
            - Testing set class distribution
        """
        logger.info("=" * 70)
        logger.info("DATASET STATISTICS")
        logger.info("=" * 70)
        
        logger.info(f"Total observations: {len(df):,}")
        
        train_df = df[df['split'] == 'train']
        test_df = df[df['split'] == 'test']
        
        logger.info(f"Training set: {len(train_df):,} rows ({len(train_df)/len(df)*100:.1f}%)")
        logger.info(f"Testing set: {len(test_df):,} rows ({len(test_df)/len(df)*100:.1f}%)")
        
        # Overall class distribution
        overall_positive = df['distress_event_label'].mean()
        logger.info(f"Overall positive rate: {overall_positive:.2%}")
        
        # Training set class distribution
        train_positive = train_df['distress_event_label'].mean()
        train_counts = train_df['distress_event_label'].value_counts()
        logger.info(f"Training set - Positive: {train_counts.get(1, 0):,} ({train_positive:.2%}), Negative: {train_counts.get(0, 0):,} ({1-train_positive:.2%})")
        
        # Testing set class distribution
        test_positive = test_df['distress_event_label'].mean()
        test_counts = test_df['distress_event_label'].value_counts()
        logger.info(f"Testing set - Positive: {test_counts.get(1, 0):,} ({test_positive:.2%}), Negative: {test_counts.get(0, 0):,} ({1-test_positive:.2%})")
        
        logger.info("=" * 70)


if __name__ == "__main__":
    # Test the DataLoader
    loader = DataLoader("Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv")
    df = loader.load_dataset()
    loader.validate_structure(df)
    loader.check_participant_overlap(df)
    loader.log_statistics(df)
    train_df, test_df = loader.get_split_data(df)
    print(f"\n✓ DataLoader module test completed successfully!")
