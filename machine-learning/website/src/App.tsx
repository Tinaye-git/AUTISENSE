import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Database,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { algorithms, baselineStats } from './data'

const navItems = [
  ['Home', 'home'],
  ['About', 'about'],
  ['Project stages', 'methodology'],
  ['Dataset', 'dataset'],
  ['Algorithms', 'algorithms'],
  ['Comparison', 'comparison'],
  ['Team', 'team'],
  ['Limitations', 'limitations'],
] as const

const metricLabels = [
  ['accuracy', 'Accuracy'],
  ['precision', 'Precision'],
  ['recall', 'Recall'],
  ['f1', 'F1-score'],
  ['rocAuc', 'ROC-AUC'],
  ['prAuc', 'PR-AUC'],
] as const

const baselineMetricLabels = [
  ['accuracy', 'Accuracy'],
  ['precision', 'Precision'],
  ['recall', 'Recall'],
  ['f1', 'F1-score'],
  ['rocAuc', 'ROC-AUC'],
  ['prAuc', 'PR-AUC'],
] as const

function formatMetric(value: number) {
  return value.toFixed(4)
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target.id) setActiveSection(visible.target.id)
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: [0.1, 0.25, 0.5] },
    )
    navItems.forEach(([, id]) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [])

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="AAMS project home" onClick={closeMenu}>
          <span className="brand-mark"><Activity size={20} /></span>
          <span>
            <strong>AAMS</strong>
            <small>Research Project</small>
          </span>
        </a>
        <button className="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav className={menuOpen ? 'nav open' : 'nav'} aria-label="Main navigation">
          {navItems.map(([label, id]) => (
            <a key={id} href={`#${id}`} className={activeSection === id ? 'active' : ''} onClick={closeMenu}>
              {label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        <section id="home" className="hero-section section">
          <div className="hero-grid page-width">
            <div className="hero-copy">
              <div className="eyebrow"><Sparkles size={15} /> Academic Research Project · 2026</div>
              <h1>Autism Assistive Monitoring System</h1>
              <p className="hero-lead">
                A machine-learning research project exploring whether synthetic physiological and environmental observations can support the comparative study of distress-event classification.
              </p>
              <div className="institution">
                <strong>Manav Rachna University</strong>
                <span>Department of Computer Science and Engineering</span>
              </div>
              <div className="hero-actions">
                <a className="button primary" href="#methodology">Explore project stages <ArrowRight size={17} /></a>
                <a className="button secondary" href="#comparison">View results</a>
              </div>
              <div className="prototype-disclaimer">
                <ShieldCheck size={18} />
                <span><strong>Educational/Research Prototype</strong> — Not Clinically or Operationally Validated</span>
              </div>
            </div>
            <div className="workflow-card" aria-label="Research workflow summary">
              <div className="workflow-header">
                <span>Research workflow</span>
                <small>Verified stages</small>
              </div>
              <div className="workflow-list">
                {[
                  ['01', 'Prepare', 'Clean and engineer features'],
                  ['02', 'Separate', '19 training / 5 test participants'],
                  ['03', 'Scale', 'Training-fitted StandardScaler'],
                  ['04', 'Evaluate', 'Four held-out test models'],
                ].map(([number, title, detail]) => (
                  <div className="workflow-step" key={number}>
                    <span className="step-number">{number}</span>
                    <div><strong>{title}</strong><small>{detail}</small></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="section">
          <div className="page-width">
            <div className="section-heading">
              <span className="section-kicker">About the project</span>
              <h2>Research motivation</h2>
            </div>
            <div className="about-grid">
              <article className="feature-card feature-card-large">
                <div className="icon-box"><BrainCircuit /></div>
                <h3>What AAMS explores</h3>
                <p>
                  AAMS is an educational machine-learning study of possible distress-event classification using synthetic wearable and environmental observations. It is not a diagnostic or real-time caregiver system.
                </p>
              </article>
              <article className="feature-card">
                <div className="icon-box"><Activity /></div>
                <h3>Research context</h3>
                <p>The dataset variables include heart-rate, HRV, temperature, movement, noise, light, crowding and hydration context.</p>
              </article>
              <article className="feature-card">
                <div className="icon-box"><Users /></div>
                <h3>Participant-aware study</h3>
                <p>Whole participants were separated before evaluation to reduce repeated-measures leakage and test generalisation to unseen people.</p>
              </article>
              <article className="feature-card">
                <div className="icon-box"><ShieldCheck /></div>
                <h3>Careful interpretation</h3>
                <p>Potential caregiver-support applications are future research directions, not implemented monitoring features.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="methodology" className="section section-tinted">
          <div className="page-width">
            <div className="section-heading">
              <span className="section-kicker">Project stages</span>
              <h2>How the research moved from data to evaluation</h2>
              <p>This walkthrough describes the work documented in the existing preprocessing notebook, training outputs, optimization results, and validation reports. The dataset is synthetic and the results are research-only.</p>
            </div>
            <div className="pipeline">
              {[
                ['1', 'Inspect source data', '24,224 records · 24 participants'],
                ['2', 'Clean and impute', 'Invalid zeros, gaps, duplicates'],
                ['3', 'Explore and engineer', 'EDA · outliers · derived features'],
                ['4', 'Prepare the split', '19 train / 5 held-out participants'],
                ['5', 'Fit baseline models', 'Four classifiers · Phase 2'],
                ['6', 'Tune parameters', 'Participant-aware 5-fold CV'],
                ['7', 'Evaluate once', 'Held-out test · Phase 3'],
                ['8', 'Audit artifacts', 'Metrics, figures, compatibility'],
              ].map(([step, title, detail]) => (
                <div className="pipeline-item" key={step}>
                  <span>{step}</span>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </div>
              ))}
            </div>

            <div className="stage-stack">
              <article className="stage-panel">
                <div className="stage-panel-heading">
                  <span className="stage-label">Phase 1</span>
                  <div>
                    <h3>Dataset analysis, preprocessing and exploratory analysis</h3>
                    <p>The raw file was profiled, cleaned, transformed, and prepared for the later model comparison.</p>
                  </div>
                </div>
                <div className="stage-panel-grid">
                  <div className="stage-detail-list">
                    <div className="stage-detail">
                      <span>01</span>
                      <div><h4>Profile the source</h4><p>The synthetic source contains 24,224 observations and 21 columns from 24 participant groups. Timestamps cover seven days at ten-minute intervals. The raw target contains 917 positive and 23,307 negative labels.</p></div>
                    </div>
                    <div className="stage-detail">
                      <span>02</span>
                      <div><h4>Inspect missing and invalid values</h4><p>There were 3,115 native missing cells. The notebook also identified 48 zero heart-rate readings and 48 zero HRV readings as invalid sensor values, giving 3,211 cells to impute across 3,024 affected rows. Valid zero-valued movement or crowd scores were retained.</p></div>
                    </div>
                    <div className="stage-detail">
                      <span>03</span>
                      <div><h4>Impute with participant context</h4><p>The documented hierarchy uses the participant-and-activity median first, then the participant median, and a global median only as a last resort. The cleaned artifact has no remaining missing values. The preprocessing occurred before the model split; a complete fold-safe imputation rerun has not been independently verified.</p></div>
                    </div>
                    <div className="stage-detail">
                      <span>04</span>
                      <div><h4>Remove exact duplicates and check quality</h4><p>Thirty-two exact duplicate rows were removed (24,224 → 24,192). The notebook reports 1,008 records per participant after removal. IQR analysis flagged extreme measurements for review; the notebook says these observations were retained rather than automatically removed.</p></div>
                    </div>
                    <div className="stage-detail">
                      <span>05</span>
                      <div><h4>Engineer features and prepare the split</h4><p>Four categorical inputs were encoded; additional features describe personal-baseline deviations, HR/HRV balance, sensory load, cyclic time, and past-only short-term changes. The model-ready file has 24,192 rows, 27 columns, and 23 model features. Nineteen participants (19,152 rows) are in training; five (5,040 rows) are held out, with zero participant overlap.</p></div>
                    </div>
                    <div className="stage-fact">
                      <Database size={18} />
                      <p><strong>Exploratory finding:</strong> The cleaned target remains imbalanced: 916 positive labels versus 23,276 negative labels. That is why later sections report minority-class precision, recall, F1 and PR-AUC rather than relying on accuracy alone.</p>
                    </div>
                  </div>
                  <div className="stage-figures">
                    <figure className="stage-figure">
                      <img src="/assets/stages/data-profile.png" alt="Raw dataset profile, feature summary, participant count and class distribution" loading="lazy" />
                      <figcaption>Phase 1 source-data profile: feature definitions and raw dataset summary.</figcaption>
                    </figure>
                    <figure className="stage-figure">
                      <img src="/assets/stages/missing-values.png" alt="Missing-value percentages by feature, including invalid sensor zeros converted to missing" loading="lazy" />
                      <figcaption>Missingness by feature before imputation; the chart combines native gaps and invalid heart-rate/HRV zeros.</figcaption>
                    </figure>
                  </div>
                </div>
                <div className="stage-stat-row">
                  <div><strong>24,224 → 24,192</strong><span>Rows after duplicate removal</span></div>
                  <div><strong>3,211</strong><span>Cells imputed</span></div>
                  <div><strong>23</strong><span>Model input features</span></div>
                  <div><strong>0</strong><span>Participants shared across split</span></div>
                </div>
              </article>

              <article className="stage-panel">
                <div className="stage-panel-heading">
                  <span className="stage-label">Phase 2</span>
                  <div>
                    <h3>Baseline model training and evaluation</h3>
                    <p>Four classifiers established the reference results before Phase 3 hyperparameter searches.</p>
                  </div>
                </div>
                <div className="stage-detail-list stage-detail-list-wide">
                  <div className="stage-detail">
                    <span>01</span>
                    <div><h4>Keep the test participants separate</h4><p>The baseline pipeline uses the fixed participant-level split. StandardScaler is fitted on training features only; the held-out test features are transformed with that fitted scaler. Three baseline classifiers use class weights to account for imbalance; KNN does not expose class weighting in the same way.</p></div>
                  </div>
                  <div className="stage-detail">
                    <span>02</span>
                    <div><h4>Compare four complementary approaches</h4><p>Logistic Regression provides a linear probability baseline; Random Forest combines decision trees and reports feature importance; Decision Tree offers explicit threshold rules; K-Nearest Neighbours compares distance-based classification after scaling.</p></div>
                  </div>
                  <div className="stage-detail">
                    <span>03</span>
                    <div><h4>Measure more than overall accuracy</h4><p>Each model was evaluated on the same held-out test participants using accuracy, positive-class precision and recall, F1, ROC-AUC and PR-AUC. Confusion matrices and ROC/precision-recall plots are baseline visualizations.</p></div>
                  </div>
                </div>
                <div className="stage-table-wrap">
                  <table className="stage-table">
                    <caption>Phase 2 baseline metrics on the held-out test set</caption>
                    <thead><tr><th>Model</th>{baselineMetricLabels.map(([, label]) => <th key={label}>{label}</th>)}</tr></thead>
                    <tbody>
                      {baselineStats.map((model) => (
                        <tr key={model.model}>
                          <th>{model.model}</th>
                          {baselineMetricLabels.map(([key]) => <td key={key}>{formatMetric(model[key])}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="stage-figure-grid">
                  <figure className="stage-figure">
                    <img src="/assets/results/comparisons/all_models_confusion_matrices.png" alt="Baseline confusion matrices for Logistic Regression, Random Forest, Decision Tree and KNN" loading="lazy" />
                    <figcaption>Baseline confusion matrices; they show the false-positive and false-negative trade-offs at the evaluated decision thresholds.</figcaption>
                  </figure>
                  <figure className="stage-figure">
                    <img src="/assets/results/comparisons/roc_curves_comparison.png" alt="Baseline ROC curves for the four classifiers" loading="lazy" />
                    <figcaption>Baseline ROC curve comparison.</figcaption>
                  </figure>
                  <figure className="stage-figure">
                    <img src="/assets/results/comparisons/precision_recall_curves_comparison.png" alt="Baseline precision-recall curves for the four classifiers" loading="lazy" />
                    <figcaption>Baseline precision-recall curves, informative under class imbalance.</figcaption>
                  </figure>
                </div>
                <div className="stage-fact">
                  <BarChart3 size={18} />
                  <p><strong>Baseline takeaway:</strong> Logistic Regression had the highest recall (0.5949) and PR-AUC (0.3155); Random Forest had the highest F1 (0.1791). Baseline KNN predicted no positive test cases, so its F1 and recall were both 0.0000. These are experimental results, not evidence of clinical utility.</p>
                </div>
              </article>

              <article className="stage-panel">
                <div className="stage-panel-heading">
                  <span className="stage-label">Phase 3</span>
                  <div>
                    <h3>Participant-aware hyperparameter optimization</h3>
                    <p>Searches used training participants only; the five held-out participants remained reserved for final evaluation.</p>
                  </div>
                </div>
                <div className="search-grid">
                  {[
                    ['Logistic Regression', 'Grid search · 24 configurations', 'PR-AUC'],
                    ['Random Forest', 'Randomized search · 30 iterations', 'F1-score'],
                    ['Decision Tree', 'Randomized search · 30 iterations', 'F1-score'],
                    ['K-Nearest Neighbours', 'Grid search · 42 configurations', 'Recall'],
                  ].map(([model, search, objective]) => (
                    <div className="search-card" key={model}>
                      <strong>{model}</strong><span>{search}</span><small>Selected by {objective}</small>
                    </div>
                  ))}
                </div>
                <div className="stage-detail stage-detail-standalone">
                  <span>CV</span>
                  <div><h4>Use participant groups in every fold</h4><p>GroupKFold created five validation folds from the 19 training participants. A participant was kept within one fold at a time, fold scalers were fitted on each fold’s training portion, and the five test participants were not used for hyperparameter selection.</p></div>
                </div>
                <div className="stage-table-wrap">
                  <table className="stage-table">
                    <caption>Phase 3 optimized metrics and baseline-to-optimized F1 comparison</caption>
                    <thead><tr><th>Model</th><th>Objective</th><th>Baseline F1</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>Optimized F1</th><th>ROC-AUC</th><th>PR-AUC</th></tr></thead>
                    <tbody>
                      {algorithms.map((model, index) => {
                        const baseline = baselineStats[index]
                        const objectives = ['PR-AUC', 'F1-score', 'F1-score', 'Recall']
                        return (
                          <tr key={model.name}>
                            <th>{model.name}</th>
                            <td>{objectives[index]}</td>
                            <td>{formatMetric(baseline.f1)}</td>
                            <td>{formatMetric(model.metrics.accuracy)}</td>
                            <td>{formatMetric(model.metrics.precision)}</td>
                            <td>{formatMetric(model.metrics.recall)}</td>
                            <td>{formatMetric(model.metrics.f1)}</td>
                            <td>{formatMetric(model.metrics.rocAuc)}</td>
                            <td>{formatMetric(model.metrics.prAuc)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <figure className="stage-figure stage-comparison-figure">
                  <img src="/assets/results/comparisons/baseline_vs_optimized_comparison.png" alt="Baseline versus optimized model metrics" loading="lazy" />
                  <figcaption>Baseline-versus-optimized comparison; not every metric improved for every model.</figcaption>
                </figure>
                <div className="stage-fact">
                  <Activity size={18} />
                  <p><strong>Trade-offs matter:</strong> Optimized Logistic Regression precision increased from 0.0905 to 0.6471 while recall fell from 0.5949 to 0.0696. Random Forest had the highest optimized F1 (0.1905); Decision Tree had the highest optimized recall (0.4051) but precision was 0.0649. No model is best on every measure.</p>
                </div>
              </article>

              <article className="stage-panel">
                <div className="stage-panel-heading">
                  <span className="stage-label">Final review</span>
                  <div>
                    <h3>Artifact checks, interpretation and limitations</h3>
                    <p>Reports and saved results were checked for consistency before this educational project was presented.</p>
                  </div>
                </div>
                <div className="stage-outcome-grid">
                  <div><ShieldCheck size={20} /><h4>Results cross-checked</h4><p>Baseline JSON metrics and optimized JSON/CSV/Markdown results were compared. Confusion-matrix figures on this site are explicitly labeled as baseline unless stated otherwise.</p></div>
                  <div><Database size={20} /><h4>Artifacts and versions</h4><p>All eight baseline/optimized model artifacts were verified as loadable with scikit-learn 1.9.1. Four Random Forest/Decision Tree artifacts are incompatible with the current 1.10.0 environment; no models were retrained or resaved during this check.</p></div>
                  <div><ShieldCheck size={20} /><h4>Preprocessing caveat retained</h4><p>Historical median imputation was applied before the participant split. Although it uses participant/activity context, a complete fold-safe imputation rerun has not been independently demonstrated.</p></div>
                  <div><Users size={20} /><h4>Research-only conclusion</h4><p>The dataset is synthetic, the positive class is rare, and there is no clinical or operational validation. The results do not establish diagnosis, safety, real-time monitoring, or deployment readiness.</p></div>
                </div>
                <div className="method-note">
                  <ShieldCheck size={20} />
                  <p><strong>Interpret carefully:</strong> Accuracy is dominated by the negative majority. The project is an <strong>Educational/Research Prototype — Not Clinically or Operationally Validated.</strong></p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="dataset" className="section">
          <div className="page-width">
            <div className="section-heading">
              <span className="section-kicker">Dataset</span>
              <h2>Verified dataset summary</h2>
            </div>
            <div className="dataset-grid">
              <div className="dataset-stats">
                {[
                  ['24,224', 'Raw records', '21 columns'],
                  ['24,192', 'Cleaned records', '23 columns'],
                  ['24,192', 'Model-ready records', '27 columns'],
                  ['23', 'Model features', 'Metadata excluded'],
                ].map(([value, label, detail]) => (
                  <article className="stat-card" key={label}>
                    <strong>{value}</strong><span>{label}</span><small>{detail}</small>
                  </article>
                ))}
              </div>
              <div className="balance-card">
                <div className="balance-header"><div><span>Training class distribution</span><strong>758 positive / 18,394 negative</strong></div><small>3.96% positive</small></div>
                <div className="balance-bar" aria-label="Training data is 96.04 percent negative and 3.96 percent positive">
                  <span className="negative" style={{ width: '96.04%' }} />
                  <span className="positive" style={{ width: '3.96%' }} />
                </div>
                <div className="legend"><span><i className="negative-dot" /> Negative 96.04%</span><span><i className="positive-dot" /> Positive 3.96%</span></div>
                <hr />
                <div className="balance-header"><div><span>Held-out test distribution</span><strong>158 positive / 4,882 negative</strong></div><small>3.13% positive</small></div>
                <div className="balance-bar" aria-label="Test data is 96.87 percent negative and 3.13 percent positive">
                  <span className="negative" style={{ width: '96.87%' }} />
                  <span className="positive" style={{ width: '3.13%' }} />
                </div>
                <div className="legend"><span><i className="negative-dot" /> Negative 96.87%</span><span><i className="positive-dot" /> Positive 3.13%</span></div>
              </div>
            </div>
            <div className="participant-note">
              <Database size={20} />
              <div><strong>Participant-level split</strong><p>19 participants / 19,152 observations in training and 5 participants / 5,040 observations in testing. There is no participant overlap.</p></div>
            </div>
          </div>
        </section>

        <section id="algorithms" className="section section-tinted">
          <div className="page-width">
            <div className="section-heading">
              <span className="section-kicker">Algorithms and results</span>
              <h2>Optimised held-out test performance</h2>
              <p>Metrics below are from the optimised test evaluation. Confusion matrices and feature importance shown here are baseline visualisations unless explicitly labelled otherwise.</p>
            </div>
            <div className="algorithm-grid">
              {algorithms.map((algorithm) => (
                <article className="algorithm-card" key={algorithm.name}>
                  <div className="algorithm-head">
                    <span className="algorithm-short">{algorithm.shortName}</span>
                    <div><h3>{algorithm.name}</h3><span>Optimised test metrics</span></div>
                  </div>
                  <p>{algorithm.description}</p>
                  <div className="metric-grid">
                    {metricLabels.map(([key, label]) => (
                      <div className="metric" key={key}>
                        <span>{label}</span>
                        <strong>{formatMetric(algorithm.metrics[key])}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="interpretation">
                    <strong>Interpretation</strong>
                    <p>{algorithm.interpretation}</p>
                  </div>
                  <div className="image-stack">
                    {algorithm.images.map((image) => (
                      <figure key={image.src}>
                        <img src={image.src} alt={image.alt} loading="lazy" />
                        <figcaption><span>{image.stage} result</span> {image.alt}</figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="limitation-inline"><ShieldCheck size={16} /><span>{algorithm.limitation}</span></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="comparison" className="section">
          <div className="page-width">
            <div className="section-heading">
              <span className="section-kicker">Model comparison</span>
              <h2>What each metric says</h2>
              <p>No model performs best across every metric. Optimisation changed precision and recall trade-offs.</p>
            </div>
            <div className="comparison-table-wrap">
              <table className="comparison-table">
                <thead><tr><th>Model</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th><th>ROC-AUC</th><th>PR-AUC</th></tr></thead>
                <tbody>
                  {algorithms.map((algorithm) => (
                    <tr key={algorithm.name}>
                      <th>{algorithm.name}</th>
                      {metricLabels.map(([key]) => <td key={key}>{formatMetric(algorithm.metrics[key])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="metric-explainer-grid">
              {[
                ['Precision', 'Among predicted positive events, how many were actually positive?'],
                ['Recall', 'Among actual positive events, how many were detected?'],
                ['F1-score', 'The balance between precision and recall.'],
                ['ROC-AUC', 'Ranking ability across classification thresholds.'],
                ['PR-AUC', 'Performance on the positive minority class.'],
                ['Accuracy', 'Overall correctness, but misleading under severe imbalance.'],
              ].map(([title, text]) => (
                <article key={title}><strong>{title}</strong><p>{text}</p></article>
              ))}
            </div>
            <div className="comparison-images">
              <figure>
                <img src="/assets/results/comparisons/roc_curves_comparison.png" alt="Baseline ROC curve comparison for four classifiers" loading="lazy" />
                <figcaption><span>Baseline result</span> ROC curve comparison across the four classifiers.</figcaption>
              </figure>
              <figure>
                <img src="/assets/results/comparisons/precision_recall_curves_comparison.png" alt="Baseline precision-recall curve comparison for four classifiers" loading="lazy" />
                <figcaption><span>Baseline result</span> Precision-recall curve comparison across the four classifiers.</figcaption>
              </figure>
              <figure className="wide-figure">
                <img src="/assets/results/comparisons/baseline_vs_optimized_comparison.png" alt="Baseline versus optimised model comparison chart" loading="lazy" />
                <figcaption><span>Baseline vs optimised result</span> Accuracy, precision, recall, F1 and ranking metrics vary by model and objective.</figcaption>
              </figure>
            </div>
            <div className="comparison-findings">
              <article><strong>Highest optimised F1</strong><span>Random Forest · 0.1905</span></article>
              <article><strong>Highest optimised precision</strong><span>Logistic Regression · 0.6471</span></article>
              <article><strong>Highest optimised recall</strong><span>Decision Tree · 0.4051</span></article>
              <article><strong>KNN limitation</strong><span>F1 · 0.0240</span></article>
            </div>
          </div>
        </section>

        <section id="team" className="section section-tinted">
          <div className="page-width">
            <div className="section-heading">
              <span className="section-kicker">Project team</span>
              <h2>Academic research team</h2>
            </div>
            <div className="team-grid">
              {['Anthony Makoni', 'Nelford Gamarian', 'Charmaine Mukwena', 'Munyaradzi T Ruwo'].map((name) => (
                <article className="team-card" key={name}>
                  <div className="avatar" aria-hidden="true">{name.split(' ').map((part) => part[0]).join('')}</div>
                  <h3>{name}</h3>
                  <p>Project contributor</p>
                </article>
              ))}
            </div>
            <div className="institution-card">
              <div className="institution-seal"><BarChart3 /></div>
              <div><strong>Manav Rachna University</strong><span>Department of Computer Science and Engineering</span></div>
            </div>
          </div>
        </section>

        <section id="limitations" className="section">
          <div className="page-width">
            <div className="section-heading">
              <span className="section-kicker">Limitations and future work</span>
              <h2>What remains unresolved</h2>
            </div>
            <div className="limitations-grid">
              <article><span>01</span><h3>Severe class imbalance</h3><p>Only 3.13% of held-out test observations are positive, limiting positive-class certainty.</p></article>
              <article><span>02</span><h3>Low positive recall</h3><p>Several optimised models detect only a small fraction of positive test events.</p></article>
              <article><span>03</span><h3>Imputation validation</h3><p>The complete fold-safe imputation rerun described in the validation report remains outstanding.</p></article>
              <article><span>04</span><h3>No clinical validation</h3><p>The synthetic dataset cannot establish diagnostic, clinical or operational effectiveness.</p></article>
              <article><span>05</span><h3>Future sensor research</h3><p>Real sensor integration and caregiver interfaces are future research directions, not implemented systems.</p></article>
              <article><span>06</span><h3>Further evaluation</h3><p>Threshold, confidence interval, nested-CV and external-participant testing should be investigated before operational consideration.</p></article>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="page-width footer-grid">
          <div><strong>Autism Assistive Monitoring System</strong><p>Educational and research prototype</p></div>
          <div><span>Manav Rachna University</span><small>Department of Computer Science and Engineering</small></div>
          <div><strong>Academic Research Project · 2026</strong><small>Educational/Research Prototype — Not Clinically or Operationally Validated</small></div>
        </div>
      </footer>
    </div>
  )
}

export default App
