# Model Card: TabularRiskMLP & Conventional Baseline

## 1. Model Details
- **Primary Model**: `TabularRiskMLP` (Deep Tabular Multi-Layer Perceptron)
- **Baseline Model**: `BaselineNeuralModel` (Shallow Tabular Neural Network)
- **Framework**: Scikit-Learn Neural Network Engine (`MLPClassifier`)
- **Version**: 1.0.0
- **Input Dimensions**: 10 normalized continuous and discrete domain features
- **Output Classes**: 4 discrete categories (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
- **Artifact Path**: `backend/artifacts/neural_mlp_model.pkl`

---

## 2. Model Architecture & Hyperparameters

### Primary Neural Model (`TabularRiskMLP`):
- **Hidden Layers**: $(64, 32)$ dense units
- **Activation**: Rectified Linear Unit (ReLU)
- **Solver / Optimizer**: Adam ($\beta_1=0.9, \beta_2=0.999$)
- **Learning Rate**: Initial $\eta = 0.003$
- **L2 Regularization ($\alpha$)**: $0.0005$
- **Batch Size**: 64
- **Early Stopping**: True (patience = 15 iterations)
- **Max Iterations**: 400

### Conventional Baseline Model:
- **Hidden Layers**: $(16)$ units
- **Activation**: Hyperbolic Tangent ($\tanh$)
- **Solver**: Adam
- **L2 Regularization ($\alpha$)**: $0.01$
- **Learning Rate**: $0.01$

---

## 3. Training & Validation
- **Training Data**: 3,467 records from Chicago Historical Safety & Crime Dataset (Train Split).
- **Validation Data**: 743 records (Validation Split).
- **Test Data**: 744 records (Held-out Test Split).
- **Feature Scaling**: `StandardScaler` fitted strictly on Training split to prevent data leakage.

---

## 4. Empirical Evaluation Metrics (Held-out Test Split)

| Metric | Primary Neural Model | Baseline Neural Model |
| :--- | :--- | :--- |
| **Accuracy** | 95.97% | 98.79% |
| **F1 Score (Weighted)** | 95.80% | 98.67% |
| **Precision (Weighted)** | 95.82% | 98.81% |
| **Recall (Weighted)** | 95.97% | 98.79% |
| **Average Softmax Confidence** | 96.24% | 97.78% |

---

## 5. Local & Global Explainability
- **Local Feature Attribution**: Local perturbation sensitivity $\frac{\partial P(\hat{y})}{\partial x_i}$ computed during inference.
- **Global Feature Importance**: Calculated via Permutation Importance on held-out test records ($n=10$ repeats):
  1. `lighting_level`
  2. `location_vulnerability_score`
  3. `crime_density_score`
  4. `violent_crime_ratio`
  5. `emergency_response_time_min`

---

## 6. Intended Use & Limitations
- **Intended Domain**: Personal safety, pedestrian routing, dynamic risk decision support.
- **Limitations**:
  - The neural model alone does not provide hard mathematical guarantees against failure in high-hazard edge cases; hence it is strictly paired with the Symbolic Safety Rule Engine in the Hybrid Decision Architecture.
  - Inferences are grounded in municipal Chicago open crime reports and should be re-calibrated when deployed to new geographic municipalities.
