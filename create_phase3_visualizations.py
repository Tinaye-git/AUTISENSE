"""
Create Phase 3 Visualizations
"""

import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np

# Set style
plt.style.use('seaborn-v0_8-darkgrid')
sns.set_palette("husl")

# Load comparison data
df = pd.read_csv('phase3_model_optimization/results/baseline_vs_optimized.csv')

# Create figure with subplots
fig, axes = plt.subplots(2, 3, figsize=(18, 12))
fig.suptitle('Phase 3: Baseline vs Optimized Model Comparison', fontsize=16, fontweight='bold')

metrics = ['F1-Score', 'Precision', 'Recall', 'ROC-AUC', 'PR-AUC']
models = df['Model'].unique()

# Plot each metric
for idx, metric in enumerate(metrics):
    row = idx // 3
    col = idx % 3
    ax = axes[row, col]
    
    # Prepare data
    baseline_values = []
    optimized_values = []
    
    for model in models:
        baseline_val = df[(df['Model'] == model) & (df['Version'] == 'Baseline')][metric].values[0]
        optimized_val = df[(df['Model'] == model) & (df['Version'] == 'Optimized')][metric].values[0]
        baseline_values.append(baseline_val)
        optimized_values.append(optimized_val)
    
    x = np.arange(len(models))
    width = 0.35
    
    bars1 = ax.bar(x - width/2, baseline_values, width, label='Baseline', alpha=0.8)
    bars2 = ax.bar(x + width/2, optimized_values, width, label='Optimized', alpha=0.8)
    
    ax.set_xlabel('Model', fontsize=10)
    ax.set_ylabel(metric, fontsize=10)
    ax.set_title(f'{metric} Comparison', fontsize=12, fontweight='bold')
    ax.set_xticks(x)
    ax.set_xticklabels(models, rotation=45, ha='right', fontsize=9)
    ax.legend(fontsize=9)
    ax.grid(True, alpha=0.3, axis='y')
    
    # Add value labels on bars
    for bars in [bars1, bars2]:
        for bar in bars:
            height = bar.get_height()
            ax.text(bar.get_x() + bar.get_width()/2., height,
                   f'{height:.3f}',
                   ha='center', va='bottom', fontsize=8)

# Remove empty subplot
axes[1, 2].axis('off')

plt.tight_layout()
plt.savefig('phase3_model_optimization/visualizations/baseline_vs_optimized_comparison.png', 
            dpi=300, bbox_inches='tight')
plt.close()

print("Visualization saved: baseline_vs_optimized_comparison.png")

# Create improvement summary table
print("\n" + "=" * 80)
print("IMPROVEMENT SUMMARY")
print("=" * 80)

for model in models:
    print(f"\n{model}:")
    baseline_row = df[(df['Model'] == model) & (df['Version'] == 'Baseline')].iloc[0]
    optimized_row = df[(df['Model'] == model) & (df['Version'] == 'Optimized')].iloc[0]
    
    for metric in metrics:
        baseline_val = baseline_row[metric]
        optimized_val = optimized_row[metric]
        diff = optimized_val - baseline_val
        pct_change = (diff / baseline_val * 100) if baseline_val != 0 else np.inf
        
        symbol = "↑" if diff > 0 else "↓" if diff < 0 else "→"
        print(f"  {metric:12s}: {baseline_val:.4f} → {optimized_val:.4f} ({symbol} {abs(diff):.4f}, {pct_change:+.1f}%)")

print("\n" + "=" * 80)
