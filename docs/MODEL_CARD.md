# Model card

## The networks in the app

| | Main model | Smaller model |
| --- | --- | --- |
| Type | `MLPClassifier` (64, 32), ReLU, Adam | `MLPClassifier` (16), tanh, Adam |
| Learning rate, L2 | 0.003, 0.0005 | 0.01, 0.01 |
| Input | 10 features of a place and time | the same |
| Output | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` | the same |
| Agreement with the formula, 744 test rows | 95.97% | 98.79% |

**The labels are a formula of the features**, so these numbers do not show that a model recognises risk. See [Evaluation](EVALUATION.md).

Only 31 of 4,954 rows are `CRITICAL`, and 4 of them are in the test set. Nothing can be said about that level.

## Use

For learning how rules and a model can be combined, and how to look at a result critically.

**Not for** decisions about people or places: where to walk, where to patrol, whom to insure, what a flat is worth. The data show what was reported in one city in nine days. A model that is trained on it repeats who reported and who was patrolled.
