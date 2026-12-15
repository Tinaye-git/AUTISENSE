"""
Continue Phase 3 Optimization - Remaining Models
Run RF, DT, KNN with optimized settings
"""

import sys
sys.path.insert(0, 'src')

from optimization.optimization_pipeline import OptimizationPipeline
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Create pipeline
pipeline = OptimizationPipeline(random_state=42, n_splits=5)

# Load data
X_train, y_train, groups_train, X_test, y_test, groups_test, preprocessor = \
    pipeline.load_and_prepare_data()

# Track optimizers
optimizers = {}

# LR already complete - load from results
logger.info("Logistic Regression already optimized - skipping")

# Continue with remaining models
logger.info("\n" + "=" * 80)
logger.info("Optimizing Random Forest (30 iterations)")
logger.info("=" * 80)
optimizers['rf'] = pipeline.optimize_random_forest(X_train, y_train, groups_train)

logger.info("\n" + "=" * 80)
logger.info("Optimizing Decision Tree (30 iterations)")
logger.info("=" * 80)
optimizers['dt'] = pipeline.optimize_decision_tree(X_train, y_train, groups_train)

logger.info("\n" + "=" * 80)
logger.info("Optimizing KNN")
logger.info("=" * 80)
optimizers['knn'] = pipeline.optimize_knn(X_train, y_train, groups_train)

logger.info("\n" + "=" * 80)
logger.info("Remaining optimizations completed!")
logger.info("=" * 80)
