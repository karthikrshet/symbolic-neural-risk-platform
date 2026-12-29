# Evaluation

There are two evaluations. Only the second one says something about the world.

## 1. Agreement with the formula

The risk levels are not observed. `assign_risk_class` in [`preprocess.py`](../backend/ml_pipeline/preprocess.py) calculates them:

```text
score = 0.25 · density / 100 + 0.25 · violent share + 0.20 · kind of place
      + 0.15 · darkness + 0.15 · min(response time / 15, 1)
```

All five values are features of the model. On the 744 test rows, the formula alone gives the right level in 99.7% of the cases ([test](../backend/tests/test_real_outcome.py)). A random split does not help against this, and neither does a scaler that was fitted on the training rows only.

| Agreement with the formula, 744 rows | Network | Network and rules |
| --- | ---: | ---: |
| Accuracy | 98.79% | 86.42% |
| F1, weighted | 98.67% | 89.00% |
| Rows that a rule raised | | 78 (10.48%) |

```text
Network            LOW  MEDIUM  HIGH  CRITICAL        Network and rules  LOW  MEDIUM  HIGH  CRITICAL
LOW                 91       2     0         0        LOW                 89       4     0         0
MEDIUM               0     469     3         0        MEDIUM               5     415    47         5
HIGH                 0       1   174         0        HIGH                 0       1   138        36
CRITICAL             0       0     3         1        CRITICAL             0       0     2         2
```

What follows from it: a network can learn this formula, and the rules often disagree with it. What does not follow: that either of them recognises danger, or that the rules prevent harm. Lighting and response times are estimated from the hour and the kind of place too. They were not measured.

## 2. A real outcome

**Question.** Was a reported incident violent, given only when and where it was? Violent means homicide, assault, battery, robbery, criminal sexual assault or kidnapping.

**Data.** 4,967 reports from 19 to 27 September 2026. Trained on the first seven days (4,300), tested on the last two (667, of which 32.7% are violent).

**Against leaks.** The split is by time. The history of a police beat counts earlier days only. Whether somebody was arrested, and whether it was domestic, are known only afterwards and are not used.

| Model | ROC AUC | 95% interval | Average precision | Brier score |
| --- | ---: | ---: | ---: | ---: |
| Always the average | 0.500 | | 0.327 | 0.220 |
| Average of the kind of place | 0.679 | 0.635 – 0.721 | 0.457 | 0.204 |
| Logistic regression | 0.673 | 0.628 – 0.717 | 0.470 | 0.203 |
| Gradient boosting | 0.688 | 0.645 – 0.730 | 0.500 | 0.200 |
| Neural network (64, 32) | 0.554 | 0.511 – 0.599 | 0.379 | 0.219 |

The intervals come from 1,000 random draws of the test rows. They do not contain the difference between one week and another. No model was tuned.

**Limits.** It does not say how likely an incident is, only what kind it was once one was reported. Reports are not crimes: some places are reported and patrolled more than others. And nine days are few.
