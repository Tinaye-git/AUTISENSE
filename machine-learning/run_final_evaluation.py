"""
Final Test Set Evaluation - Load all optimized models and evaluate
"""

import sys
sys.path.insert(0, 'src')

from optimization.optimization_pipeline import OptimizationPipeline
from optimization.lr_optimizer import LogisticRegressionOptimizer
from optimization.rf_optimizer import RandomForestOptimizer
from optimization.dt_optimizer import DecisionTreeOptimizer
from optimization.knn_optimizer import KNNOptimizer
import json
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Create pipeline
pipeline = OptimizationPipeline(random_state=42, n_splits=5)

# Load data
logger.info("Loading data...")
X_train, y_train, groups_train, X_test, y_test, groups_test, preprocessor = \
    pipeline.load_and_prepare_data()

# Load optimized parameters and create optimizers
optimizers = {}

# Logistic Regression
with open('phase3_model_optimization/results/best_params/lr_best_params.json', 'r') as f:
    lr_params = json.load(f)
lr_opt = LogisticRegressionOptimizer(n_splits=5, random_state=42)
lr_opt.best_params = lr_params['best_params']
lr_opt.best_score = lr_params['best_score']
optimizers['lr'] = lr_opt

# Random Forest
with open('phase3_model_optimization/results/best_params/rf_best_params.json', 'r') as f:
    rf_params = json.load(f)
rf_opt = RandomForestOptimizer(n_splits=5, random_state=42)
rf_opt.best_params = rf_params['best_params']
rf_opt.best_score = rf_params['best_score']
optimizers['rf'] = rf_opt

# Decision Tree
with open('phase3_model_optimization/results/best_params/dt_best_params.json', 'r') as f:
    dt_params = json.load(f)
dt_opt = DecisionTreeOptimizer(n_splits=5, random_state=42)
dt_opt.best_params = dt_params['best_params']
dt_opt.best_score = dt_params['best_score']
optimizers['dt'] = dt_opt

# KNN
with open('phase3_model_optimization/results/best_params/knn_best_params.json', 'r') as f:
    knn_params = json.load(f)
knn_opt = KNNOptimizer(n_splits=5, random_state=42)
knn_opt.best_params = knn_params['best_params']
knn_opt.best_score = knn_params['best_score']
optimizers['knn'] = knn_opt

# Evaluate all models on test set
logger.info("\n" + "=" * 80)
logger.info("FINAL TEST SET EVALUATION")
logger.info("=" * 80)

test_results = pipeline.evaluate_all_on_test(
    optimizers, X_train, y_train, X_test, y_test, preprocessor
)

# Generate comparison report
logger.info("\n" + "=" * 80)
logger.info("GENERATING COMPARISON REPORT")
logger.info("=" * 80)

pipeline.generate_comparison_report(optimizers)

logger.info("\n" + "=" * 80)
logger.info("PHASE 3 COMPLETE!")
logger.info("=" * 80)
logger.info("Results saved to: phase3_model_optimization/")
