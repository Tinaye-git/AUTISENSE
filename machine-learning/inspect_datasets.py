import pandas as pd
import numpy as np

# Load all three datasets
print('='*70)
print('AUTISM ASSISTIVE MONITORING SYSTEM - DATASET INSPECTION')
print('='*70)

# 1. RAW DATASET
print('\n1. RAW DATASET')
print('-'*70)
df_raw = pd.read_csv('autism_assistive_monitoring_raw.csv')
print(f'Shape: {df_raw.shape[0]:,} rows x {df_raw.shape[1]} columns')
print(f'Missing values: {df_raw.isnull().sum().sum():,}')
print(f'Duplicate records: {df_raw.duplicated().sum()}')
print(f'Target balance:\n{df_raw["distress_event_label"].value_counts()}')
print(f'Target proportion: {df_raw["distress_event_label"].mean():.1%}')

# 2. CLEANED DATASET
print('\n2. CLEANED DATASET')
print('-'*70)
df_clean = pd.read_csv('Cleaned and model ready dataset/autism_assistive_monitoring_cleaned.csv')
print(f'Shape: {df_clean.shape[0]:,} rows x {df_clean.shape[1]} columns')
print(f'Missing values: {df_clean.isnull().sum().sum()}')
print(f'Duplicate records: {df_clean.duplicated().sum()}')
print(f'New columns added: {set(df_clean.columns) - set(df_raw.columns)}')

# 3. MODEL-READY DATASET
print('\n3. MODEL-READY DATASET')
print('-'*70)
df_model = pd.read_csv('Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv')
print(f'Shape: {df_model.shape[0]:,} rows x {df_model.shape[1]} columns')
print(f'Missing values: {df_model.isnull().sum().sum()}')
print(f'Duplicate records: {df_model.duplicated().sum()}')

# Check split column
print(f'\n4. TRAIN-TEST SPLIT ANALYSIS')
print('-'*70)
print('Split distribution:')
print(df_model['split'].value_counts())
print(f'\nRecords by split:')
print(f"  Training: {(df_model['split']=='train').sum():,}")
print(f"  Testing: {(df_model['split']=='test').sum():,}")
print(f'  Ratio: {(df_model["split"]=="train").sum() / len(df_model):.1%} train / {(df_model["split"]=="test").sum() / len(df_model):.1%} test')

# Participant overlap check
print(f'\n5. PARTICIPANT-LEVEL SPLITTING')
print('-'*70)
train_parts = set(df_model[df_model['split']=='train']['participant_group'].unique())
test_parts = set(df_model[df_model['split']=='test']['participant_group'].unique())
overlap = train_parts.intersection(test_parts)
print(f'Training participants: {len(train_parts)}')
print(f'Testing participants: {len(test_parts)}')
print(f'Overlapping participants: {len(overlap)}')
if overlap:
    print(f'WARNING: Participants in both sets: {sorted(overlap)}')
else:
    print('✓ No participant overlap - correct splitting!')

# Column analysis
print(f'\n6. FEATURE IDENTIFICATION')
print('-'*70)
all_cols = set(df_model.columns)
metadata_cols = {'split', 'record_id', 'participant_group'}
target_col = 'distress_event_label'
feature_cols = all_cols - metadata_cols - {target_col}
print(f'Total columns: {len(all_cols)}')
print(f'Metadata columns: {sorted(metadata_cols)}')
print(f'Target column: {target_col}')
print(f'Feature columns: {len(feature_cols)}')
print(f'Feature list: {sorted(feature_cols)}')

# Check for one-hot encoding
onehot_cols = [col for col in df_model.columns if '_' in col and col not in ['record_id', 'participant_group']]
print(f'\n7. ONE-HOT ENCODED COLUMNS ({len(onehot_cols)}):')
print('-'*70)
for col in sorted(onehot_cols):
    print(f'  - {col}')

# Check for scaling
print(f'\n8. DATA SCALING CHECK')
print('-'*70)
numeric_cols = df_model.select_dtypes(include=[np.number]).columns
numeric_cols = [c for c in numeric_cols if c not in ['split', 'distress_event_label']]
sample_stats = df_model[numeric_cols].describe().loc[['mean', 'std']].T
print('Sample of numeric feature statistics (mean, std):')
print(sample_stats.head(10))
print('\nChecking if standardized (mean≈0, std≈1):')
nearly_zero_mean = (sample_stats['mean'].abs() < 0.1).sum()
nearly_one_std = ((sample_stats['std'] - 1).abs() < 0.3).sum()
print(f'  Features with mean ≈ 0: {nearly_zero_mean}/{len(sample_stats)}')
print(f'  Features with std ≈ 1: {nearly_one_std}/{len(sample_stats)}')
if nearly_zero_mean > len(sample_stats) * 0.7:
    print('  ✓ Data appears to be standardized')
else:
    print('  ✗ Data does NOT appear to be standardized')

print('\n' + '='*70)
print('INSPECTION COMPLETE')
print('='*70)
