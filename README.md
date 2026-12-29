# Symbolic Neural Risk Platform

[![CI](https://github.com/karthikrshet/symbolic-neural-risk-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/karthikrshet/symbolic-neural-risk-platform/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A study of one question: what do you gain when written rules can overrule a neural network, and how do you notice when a good-looking result means nothing?

It is a web app that rates how risky a place and time look, shows which rule or feature led to the result, and compares routes. The data are 4,967 real incident reports from the City of Chicago.

> **For learning only.** Do not use it to decide where it is safe to go. The risk levels are a formula that was written for this project, and nobody has checked them against reality. The app cannot call for help either: it shows emergency numbers, and you have to dial.

## What the evaluation found

### The first result was too good

A small network reached **98.79%** accuracy on the risk levels `LOW` to `CRITICAL`. That says nothing. The levels are calculated in [`preprocess.py`](backend/ml_pipeline/preprocess.py) from the same features that the network gets, and the formula alone reproduces 99.7% of them. The network found the formula again.

The hybrid of network and rules agrees with the formula in 86.42% of the cases, because its rules raise some levels on purpose. Whether that is better cannot be said, since no outcome was measured.

### So here is a question with a real answer

*Was a reported incident violent, if you only know when and where it was?* Trained on seven days, tested on the two days after them:

| Model | ROC AUC | 95% interval | Average precision |
| --- | ---: | ---: | ---: |
| Always the average | 0.500 | | 0.327 |
| Average of the kind of place (street, flat, shop …) | 0.679 | 0.635 – 0.721 | 0.457 |
| Logistic regression | 0.673 | 0.628 – 0.717 | 0.470 |
| Gradient boosting | **0.688** | 0.645 – 0.730 | **0.500** |
| Neural network (64, 32) | 0.554 | 0.511 – 0.599 | 0.379 |

- Time and place carry some information, and not much.
- One average per kind of place is as good as the models, within the uncertainty. The network is clearly worse. None of the models was tuned.
- Nine days are too few to say anything about seasons, weekdays or change.
- These are *reported* incidents. Where more is reported or patrolled, more is found.

```bash
cd backend && python -m ml_pipeline.real_outcome
```

[Tests](backend/tests/test_real_outcome.py) change the answers and check that no feature moves, so that the outcome cannot leak into them.

## How a rating is made

```mermaid
flowchart LR
    A[Place and time] --> N[Network]
    A --> R[Rules]
    N --> V{Do they agree?}
    R --> V
    V -->|yes| D[Rating]
    V -->|a hard rule fired| O[The rule wins]
    O --> D
    D --> E[Which rule, which feature]
```

- **Rules** are data and can be changed while the app runs. They are parsed into a tree and never executed as code.
- **Five steps**, called agents in the code, run one after the other, and each one is saved with its input, output and time.
- **Explanations** are sentences built from the rules that fired and the features that mattered. No language model writes them.
- **Routes** come from OpenStreetMap (OSRM). Every section gets the same formula.

## Start

```bash
git clone https://github.com/karthikrshet/symbolic-neural-risk-platform
cd symbolic-neural-risk-platform
cp .env.example .env      # set ADMIN_PASSWORD and JWT_SECRET_KEY
docker compose up --build
```

The app is on <http://localhost:3000>, the API on <http://localhost:8000/docs>.

Without Docker you need Python 3.11 and Node.js 20 or newer:

```bash
cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload
cd frontend && npm install && npm run dev
```

Without `ADMIN_PASSWORD`, a random one is printed at the first start. New accounts have no special rights, and an administrator can give them more.

## Test

```bash
cd backend && python -m pytest
cd frontend && npm run build
```

## Read more

[Evaluation](docs/EVALUATION.md) · [Model card](docs/MODEL_CARD.md) · [Data](docs/DATASET.md) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Setup](docs/SETUP.md)

Built with FastAPI, SQLAlchemy, scikit-learn, Next.js and Leaflet. [MIT](LICENSE)
