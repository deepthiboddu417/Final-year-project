import numpy as np
import pandas as pd
from sklearn.model_selection import cross_val_score
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import f1_score, accuracy_score, classification_report
import random
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class BinaryPSO:
    """
    Binary Particle Swarm Optimization (BPSO) for Feature Selection.
    Optimizes a binary vector where 1 means feature is selected, 0 means ignored.
    """
    def __init__(self, X, y, n_particles=15, max_iter=15, w=0.5, c1=1.5, c2=1.5, alpha=0.9):
        self.X = X
        self.y = y
        self.n_particles = n_particles
        self.max_iter = max_iter
        self.w = w      # Inertia weight
        self.c1 = c1    # Cognitive parameter
        self.c2 = c2    # Social parameter
        self.alpha = alpha  # Weight factor: balance between model performance (alpha) and feature reduction (1-alpha)
        
        self.n_features = X.shape[1]
        
        # Initialize positions (binary) and velocities (continuous)
        self.position = np.random.randint(2, size=(self.n_particles, self.n_features))
        self.velocity = np.random.uniform(-4, 4, size=(self.n_particles, self.n_features))
        
        # Personal best
        self.pbest_position = np.copy(self.position)
        self.pbest_fitness = np.zeros(self.n_particles)
        
        # Global best
        self.gbest_position = np.zeros(self.n_features)
        self.gbest_fitness = -1.0
        
        # Initial fitness evaluation
        for i in range(self.n_particles):
            fit = self._evaluate_fitness(self.position[i])
            self.pbest_fitness[i] = fit
            if fit > self.gbest_fitness:
                self.gbest_fitness = fit
                self.gbest_position = np.copy(self.position[i])

    def _evaluate_fitness(self, select_mask):
        """
        Fitness function: Evaluate feature subset using F1-score of Random Forest classifier.
        Formula: Fitness = alpha * F1_Score + (1 - alpha) * (1 - features_selected / total_features)
        """
        if np.sum(select_mask) == 0:
            return 0.0  # Force selecting at least one feature
        
        # Filter features
        selected_cols = np.where(select_mask == 1)[0]
        X_selected = self.X[:, selected_cols]
        
        # Evaluate using Random Forest with 3-fold cross validation (F1 macro-average for imbalanced defect data)
        clf = RandomForestClassifier(n_estimators=50, max_depth=5, random_state=42, n_jobs=-1)
        try:
            scores = cross_val_score(clf, X_selected, self.y, cv=3, scoring='f1_macro')
            f1 = np.mean(scores)
        except Exception as e:
            logger.error(f"Error evaluating features: {e}")
            f1 = 0.0
            
        # Ratio of features reduced
        reduction_ratio = 1.0 - (len(selected_cols) / self.n_features)
        
        # Combined fitness score
        fitness = self.alpha * f1 + (1.0 - self.alpha) * reduction_ratio
        return fitness

    def run(self):
        """
        Run Binary Particle Swarm Optimization
        """
        logger.info("Starting Binary PSO for Feature Selection...")
        for it in range(self.max_iter):
            for i in range(self.n_particles):
                # Update velocity
                r1 = np.random.rand(self.n_features)
                r2 = np.random.rand(self.n_features)
                
                cognitive = self.c1 * r1 * (self.pbest_position[i] - self.position[i])
                social = self.c2 * r2 * (self.gbest_position - self.position[i])
                
                self.velocity[i] = self.w * self.velocity[i] + cognitive + social
                
                # Apply velocity clamping to avoid saturation of sigmoid
                self.velocity[i] = np.clip(self.velocity[i], -6, 6)
                
                # Calculate probability using Sigmoid
                sigmoid = 1.0 / (1.0 + np.exp(-self.velocity[i]))
                
                # Update position based on probability
                rand_vals = np.random.rand(self.n_features)
                self.position[i] = np.where(rand_vals < sigmoid, 1, 0)
                
                # Calculate new fitness
                fit = self._evaluate_fitness(self.position[i])
                
                # Update personal best
                if fit > self.pbest_fitness[i]:
                    self.pbest_fitness[i] = fit
                    self.pbest_position[i] = np.copy(self.position[i])
                    
                # Update global best
                if fit > self.gbest_fitness:
                    self.gbest_fitness = fit
                    self.gbest_position = np.copy(self.position[i])
            
            selected_count = int(np.sum(self.gbest_position))
            logger.info(f"Iteration {it+1}/{self.max_iter} - GBest Fitness: {self.gbest_fitness:.4f}, Features Selected: {selected_count}/{self.n_features}")
            
        return self.gbest_position, self.gbest_fitness


class ContinuousPSO:
    """
    Continuous Particle Swarm Optimization for Random Forest Hyperparameter Tuning.
    Tunes:
    - n_estimators: [10, 200]
    - max_depth: [2, 20]
    - min_samples_split: [2, 10]
    """
    def __init__(self, X, y, n_particles=10, max_iter=10, w=0.5, c1=1.5, c2=1.5):
        self.X = X
        self.y = y
        self.n_particles = n_particles
        self.max_iter = max_iter
        self.w = w
        self.c1 = c1
        self.c2 = c2
        
        # Bounds: [n_estimators, max_depth, min_samples_split]
        self.bounds_min = np.array([10.0, 2.0, 2.0])
        self.bounds_max = np.array([200.0, 20.0, 10.0])
        
        # Initialize positions and velocities
        self.position = np.zeros((self.n_particles, 3))
        self.velocity = np.zeros((self.n_particles, 3))
        
        for i in range(self.n_particles):
            self.position[i] = np.random.uniform(self.bounds_min, self.bounds_max)
            self.velocity[i] = np.random.uniform(-10, 10, size=3)
            
        self.pbest_position = np.copy(self.position)
        self.pbest_fitness = np.zeros(self.n_particles)
        
        self.gbest_position = np.zeros(3)
        self.gbest_fitness = -1.0
        
        # Initial evaluation
        for i in range(self.n_particles):
            fit = self._evaluate_fitness(self.position[i])
            self.pbest_fitness[i] = fit
            if fit > self.gbest_fitness:
                self.gbest_fitness = fit
                self.gbest_position = np.copy(self.position[i])

    def _evaluate_fitness(self, pos):
        """
        Evaluate Random Forest performance using cross-validation F1-score.
        """
        # Decode position values to discrete hyperparameters
        n_estimators = int(np.round(pos[0]))
        max_depth = int(np.round(pos[1]))
        min_samples_split = int(np.round(pos[2]))
        
        # Ensure values are within bounds
        n_estimators = max(10, min(200, n_estimators))
        max_depth = max(2, min(20, max_depth))
        min_samples_split = max(2, min(10, min_samples_split))
        
        clf = RandomForestClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            min_samples_split=min_samples_split,
            random_state=42,
            n_jobs=-1
        )
        
        try:
            scores = cross_val_score(clf, self.X, self.y, cv=3, scoring='f1_macro')
            return np.mean(scores)
        except Exception as e:
            logger.error(f"Error evaluating hyperparameters: {e}")
            return 0.0

    def run(self):
        """
        Run Continuous PSO to find best parameters.
        """
        logger.info("Starting Continuous PSO for Hyperparameter Optimization...")
        for it in range(self.max_iter):
            for i in range(self.n_particles):
                r1 = np.random.rand(3)
                r2 = np.random.rand(3)
                
                cognitive = self.c1 * r1 * (self.pbest_position[i] - self.position[i])
                social = self.c2 * r2 * (self.gbest_position - self.position[i])
                
                self.velocity[i] = self.w * self.velocity[i] + cognitive + social
                self.position[i] = self.position[i] + self.velocity[i]
                
                # Clip to bounds
                self.position[i] = np.clip(self.position[i], self.bounds_min, self.bounds_max)
                
                fit = self._evaluate_fitness(self.position[i])
                
                # Update pbest
                if fit > self.pbest_fitness[i]:
                    self.pbest_fitness[i] = fit
                    self.pbest_position[i] = np.copy(self.position[i])
                    
                # Update gbest
                if fit > self.gbest_fitness:
                    self.gbest_fitness = fit
                    self.gbest_position = np.copy(self.position[i])
            
            params = {
                "n_estimators": int(np.round(self.gbest_position[0])),
                "max_depth": int(np.round(self.gbest_position[1])),
                "min_samples_split": int(np.round(self.gbest_position[2]))
            }
            logger.info(f"Iteration {it+1}/{self.max_iter} - Best CV F1-Score: {self.gbest_fitness:.4f}, Params: {params}")
            
        # Return best parameters
        best_params = {
            "n_estimators": int(np.round(self.gbest_position[0])),
            "max_depth": int(np.round(self.gbest_position[1])),
            "min_samples_split": int(np.round(self.gbest_position[2]))
        }
        return best_params, self.gbest_fitness


def train_hybrid_swarm_model(X_train, y_train, feature_names):
    """
    Combines BPSO for feature selection and Continuous PSO for model tuning.
    Returns:
        selected_feature_indices: Indices of features selected by BPSO
        selected_feature_names: Names of features selected by BPSO
        best_model: Trained RF model with optimized hyperparameters
        best_params: The optimized parameters
        metrics: Dictionary containing model metrics
    """
    # 1. Feature Selection via Binary PSO
    bpso = BinaryPSO(X_train, y_train)
    gbest_features_mask, bpso_score = bpso.run()
    
    selected_indices = np.where(gbest_features_mask == 1)[0]
    selected_features = [feature_names[idx] for idx in selected_indices]
    
    X_train_selected = X_train[:, selected_indices]
    
    # 2. Hyperparameter Tuning on Selected Features
    cpso = ContinuousPSO(X_train_selected, y_train)
    best_params, cpso_score = cpso.run()
    
    # 3. Final model training
    best_model = RandomForestClassifier(
        n_estimators=best_params["n_estimators"],
        max_depth=best_params["max_depth"],
        min_samples_split=best_params["min_samples_split"],
        random_state=42,
        n_jobs=-1
    )
    best_model.fit(X_train_selected, y_train)
    
    # Evaluate model locally
    y_pred = best_model.predict(X_train_selected)
    train_acc = accuracy_score(y_train, y_pred)
    train_f1 = f1_score(y_train, y_pred, average='macro')
    
    logger.info(f"Final Model Trained. Selected {len(selected_features)} features. Train Accuracy: {train_acc:.4f}, Train F1-Score: {train_f1:.4f}")
    
    metrics = {
        "accuracy": train_acc,
        "f1_score": train_f1,
        "selected_features_count": len(selected_features),
        "params": best_params
    }
    
    return selected_indices, selected_features, best_model, best_params, metrics
