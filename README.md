# AUTISENSE

This repository contains two related but separate project components:

1. **`app/`** — the AutiSense caregiver and child support app prototype, with its Flask account backend.
2. **`machine-learning/`** — the Autism Assistive Monitoring System (AAMS) research pipeline, saved experimental models, evaluation reports, and academic website.

The app and ML work are organized separately because they are distinct deliverables. The app does not currently use the models in the research project.

## App prototype

See [app/PROJECT_CONTEXT.md](app/PROJECT_CONTEXT.md) for app features, status, safety notes, and detailed setup instructions.

To serve the static frontend locally from the repository root:

```powershell
Set-Location app
py -m http.server 5500
```

Open `http://127.0.0.1:5500/index.html`. The Flask backend has separate setup steps in [app/backend/README.md](app/backend/README.md).

## Machine-learning research project

See [machine-learning/README.md](machine-learning/README.md) for methodology, datasets, model details, and training instructions. The project is an **Educational/Research Prototype — Not Clinically or Operationally Validated**.

The saved baseline and optimized artifacts are under:

- `machine-learning/phase2_model_training_outputs/models/`
- `machine-learning/phase3_model_optimization/models/`

The AAMS academic website is in `machine-learning/website/`. Its setup and build instructions are in [machine-learning/website/README.md](machine-learning/website/README.md).

## Data and generated files

Private/raw datasets, local virtual environments, caches, and generated build output are intentionally excluded from source control. Aggregate experimental results and the model artifacts listed above are included.
