import pandas as pd
import numpy as np

print('='*70)
print('DATA LEAKAGE INVESTIGATION')
print('='*70)

df_model = pd.read_csv('Cleaned and model ready dataset/autism_assistive_monitoring_model_ready.csv')

# Check if scaling was done on combined or separate data
print('\n1. CHECKING FOR SCALING LEAKAGE')
print('-'*70)

train_data = df_model[df_model['split'] == 'train']
test_data = df_model[df_model['split'] == 'test']

# Check a few key numeric features
numeric_features = ['heart_rate_bpm', 'hrv_rmssd_ms', 'ambient_noise_db', 'movement_intensity']

print('Feature statistics by split:')
print(f'\n{"Feature":<25} {"Train Mean":<12} {"Test Mean":<12} {"Train Std":<12} {"Test Std":<12}')
print('-'*70)
for feat in numeric_features:
    train_mean = train_data[feat].mean()
    test_mean = test_data[feat].mean()
    train_std = train_data[feat].std()
    test_std = test_data[feat].std()
    print(f'{feat:<25} {train_mean:>11.4f} {test_mean:>11.4f} {train_std:>11.4f} {test_std:>11.4f}')

print('\n2. TARGET BALANCE BY SPLIT')
print('-'*70)
print('Training set:')
print(train_data['distress_event_label'].value_counts())
print(f'Positive rate: {train_data["distress_event_label"].mean():.2%}')
print('\nTesting set:')
print(test_data['distress_event_label'].value_counts())
print(f'Positive rate: {test_data["distress_event_label"].mean():.2%}')

print('\n3. PARTICIPANTS IN EACH SPLIT')
print('-'*70)
train_participants = sorted(train_data['participant_group'].unique())
test_participants = sorted(test_data['participant_group'].unique())
print(f'Training participants ({len(train_participants)}): {train_participants}')
print(f'Testing participants ({len(test_participants)}): {test_participants}')

print('\n4. RECORDS PER PARTICIPANT')
print('-'*70)
participant_counts = df_model.groupby(['participant_group', 'split']).size().unstack(fill_value=0)
print(participant_counts)

print('\n5. POTENTIAL DATA LEAKAGE ISSUES')
print('-'*70)

issues = []

# Check 1: If scaling used combined statistics
all_mean = df_model[numeric_features].mean()
all_std = df_model[numeric_features].std()
if all(abs(all_mean) < 0.15) and all(abs(all_std - 1) < 0.2):
    issues.append('✗ POSSIBLE LEAKAGE: Features appear standardized using COMBINED train+test statistics')
    issues.append('  This is a leakage issue because test statistics influenced the scaling')
else:
    issues.append('✓ Features do NOT appear to be standardized using combined statistics')

# Check 2: Participant overlap
if len(set(train_participants).intersection(test_participants)) > 0:
    issues.append('✗ CRITICAL LEAKAGE: Participants appear in both training and testing sets')
else:
    issues.append('✓ No participant overlap between train and test')

# Check 3: Missing categorical columns
if 'communication_preference' not in df_model.columns:
    issues.append('✓ Categorical preference columns excluded (correct - avoid identity leakage)')

for issue in issues:
    print(issue)

print('\n6. MISSING VALUES ANALYSIS')
print('-'*70)
print(f'Model-ready dataset missing values: {df_model.isnull().sum().sum()}')
print('This suggests imputation was performed.')
print('CRITICAL: Was imputation done BEFORE or AFTER splitting?')
print('  - If BEFORE splitting: LEAKAGE (test statistics influenced train imputation)')
print('  - If AFTER splitting: CORRECT (no leakage)')

print('\n' + '='*70)
print('LEAKAGE INVESTIGATION COMPLETE')
print('='*70)
