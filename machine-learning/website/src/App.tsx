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
import { algorithms } from './data'

const navItems = [
  ['Home', 'home'],
  ['About', 'about'],
  ['Methodology', 'methodology'],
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
                <a className="button primary" href="#methodology">Explore methodology <ArrowRight size={17} /></a>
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
              <span className="section-kicker">Methodology</span>
              <h2>From synthetic records to comparative evaluation</h2>
              <p>The existing pipeline uses a fixed participant-level split and leakage-conscious preprocessing.</p>
            </div>
            <div className="pipeline">
              {[
                ['1', 'Dataset inspection', '24,224 raw records'],
                ['2', 'Data cleaning', '24,192 cleaned records'],
                ['3', 'Missing-value handling', 'Hierarchical median imputation'],
                ['4', 'Feature preparation', '23 model features'],
                ['5', 'Participant split', '19 train / 5 test groups'],
                ['6', 'Feature scaling', 'Training-fitted scaler'],
                ['7', 'Model training', 'Four baseline algorithms'],
                ['8', 'Optimisation', 'Participant-aware 5-fold CV'],
                ['9', 'Evaluation', 'Held-out test metrics'],
              ].map(([step, title, detail]) => (
                <div className="pipeline-item" key={step}>
                  <span>{step}</span>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </div>
              ))}
            </div>
            <div className="method-note">
              <ShieldCheck size={20} />
              <p><strong>Outstanding validation point:</strong> A complete fold-safe imputation rerun was not independently verified. Future reruns should keep imputation inside the split or participant-aware cross-validation workflow.</p>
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
