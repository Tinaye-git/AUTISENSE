export type OptimizedMetric = {
  accuracy: number
  precision: number
  recall: number
  f1: number
  rocAuc: number
  prAuc: number
}

export type Algorithm = {
  name: string
  shortName: string
  description: string
  rationale: string
  interpretation: string
  limitation: string
  metrics: OptimizedMetric
  images: { src: string; alt: string; stage: 'Baseline' }[]
}

export const algorithms: Algorithm[] = [
  {
    name: 'Logistic Regression',
    shortName: 'LR',
    description:
      'A linear probabilistic classifier used as an interpretable baseline for binary distress-event prediction.',
    rationale:
      'It provides a transparent reference point and estimates class probabilities across a linear decision boundary.',
    interpretation:
      'Optimisation raised precision to 64.71% while recall fell to 6.96%. It should not be interpreted as more clinically useful overall.',
    limitation:
      'The optimised model predicts positive events conservatively and detects only a small fraction of positive test observations.',
    metrics: { accuracy: 0.9696, precision: 0.6471, recall: 0.0696, f1: 0.1257, rocAuc: 0.7529, prAuc: 0.3122 },
    images: [{ src: '/assets/results/logistic-regression/logistic_regression_confusion_matrix.png', alt: 'Logistic Regression baseline confusion matrix', stage: 'Baseline' }],
  },
  {
    name: 'Random Forest',
    shortName: 'RF',
    description:
      'An ensemble of decision trees that combines many non-linear decision paths and provides feature-importance estimates.',
    rationale:
      'It was evaluated for non-linear relationships, robustness, precision, and interpretability through feature importance.',
    interpretation:
      'It achieved the highest optimised F1-score at 0.1905 and precision at 58.06%, while retaining 11.39% recall.',
    limitation:
      'The high accuracy is strongly influenced by the negative majority class; positive-event recall remains low.',
    metrics: { accuracy: 0.9696, precision: 0.5806, recall: 0.1139, f1: 0.1905, rocAuc: 0.7070, prAuc: 0.2054 },
    images: [
      { src: '/assets/results/random-forest/random_forest_confusion_matrix.png', alt: 'Random Forest baseline confusion matrix', stage: 'Baseline' },
      { src: '/assets/results/random-forest/random_forest_feature_importance.png', alt: 'Random Forest baseline feature importance', stage: 'Baseline' },
    ],
  },
  {
    name: 'Decision Tree',
    shortName: 'DT',
    description:
      'A rule-based classifier that splits the feature space through sequences of interpretable threshold decisions.',
    rationale:
      'It was evaluated for transparent rule structure and as a comparison against ensemble and linear methods.',
    interpretation:
      'It achieved the highest optimised recall among the four models at 40.51%, but precision was only 6.49%.',
    limitation:
      'The large number of false positives limits practical alert usefulness and may create alert fatigue.',
    metrics: { accuracy: 0.7984, precision: 0.0649, recall: 0.4051, f1: 0.1119, rocAuc: 0.6157, prAuc: 0.0684 },
    images: [{ src: '/assets/results/decision-tree/decision_tree_confusion_matrix.png', alt: 'Decision Tree baseline confusion matrix', stage: 'Baseline' }],
  },
  {
    name: 'K-Nearest Neighbours',
    shortName: 'KNN',
    description:
      'An instance-based classifier that assigns a class using the nearest neighbouring observations in feature space.',
    rationale:
      'It was evaluated as a non-parametric comparison and for sensitivity to scaled distance-based features.',
    interpretation:
      'Optimised performance improved over baseline F1 but remained low: F1 0.0240 and recall 1.27%.',
    limitation:
      'Positive-class detection remains weak under severe class imbalance, with only 2 true positive test observations.',
    metrics: { accuracy: 0.9677, precision: 0.2222, recall: 0.0127, f1: 0.0240, rocAuc: 0.5581, prAuc: 0.0427 },
    images: [{ src: '/assets/results/knn/knn_confusion_matrix.png', alt: 'K-Nearest Neighbours baseline confusion matrix', stage: 'Baseline' }],
  },
]

export const baselineStats = [
  { model: 'Logistic Regression', accuracy: 0.7998, precision: 0.0905, recall: 0.5949, f1: 0.1571, rocAuc: 0.7527, prAuc: 0.3155 },
  { model: 'Random Forest', accuracy: 0.9673, precision: 0.4186, recall: 0.1139, f1: 0.1791, rocAuc: 0.7155, prAuc: 0.1859 },
  { model: 'Decision Tree', accuracy: 0.7899, precision: 0.0630, recall: 0.4114, f1: 0.1093, rocAuc: 0.6305, prAuc: 0.1173 },
  { model: 'KNN', accuracy: 0.9683, precision: 0.0, recall: 0.0, f1: 0.0, rocAuc: 0.5554, prAuc: 0.0392 },
]
