"""
Real Estate Growth Prediction Model
Uses RandomForestRegressor with feature scaling and synthetic data generation.
"""

import numpy as np
import joblib
import os
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import mean_squared_error, r2_score
from typing import Dict, Any, List


class RealEstateModel:
    """
    Encapsulates training, prediction, saving, and loading of the
    real estate growth prediction model.
    """

    FEATURE_NAMES = [
        "price_trend",
        "rental_yield",
        "infrastructure_score",
        "demand_score",
        "listing_density",
    ]

    # Scoring thresholds
    HIGH_THRESHOLD = 70.0
    MEDIUM_THRESHOLD = 45.0

    def __init__(self):
        self.pipeline: Pipeline | None = None
        self.is_trained: bool = False
        self.metrics: Dict[str, Any] = {}
        self.feature_names = self.FEATURE_NAMES

    # ─── Synthetic Data Generation ─────────────────────────────────────────

    def _generate_synthetic_data(self, n_samples: int = 2000):
        """
        Generates realistic synthetic training data using domain-knowledge rules.
        Growth score is computed as a weighted combination of features + noise.
        """
        np.random.seed(42)

        # Generate features with realistic distributions
        price_trend = np.random.uniform(1, 10, n_samples)
        rental_yield = np.random.uniform(2, 10, n_samples)
        infrastructure_score = np.random.uniform(3, 10, n_samples)
        demand_score = np.random.uniform(2, 10, n_samples)
        listing_density = np.random.uniform(1, 10, n_samples)

        X = np.column_stack([
            price_trend,
            rental_yield,
            infrastructure_score,
            demand_score,
            listing_density,
        ])

        # Domain-driven target: high price trend + infra + demand → high growth
        # Low listing density (scarce supply) boosts growth
        supply_scarcity = 10 - listing_density  # invert: scarce = valuable

        growth_raw = (
            price_trend         * 0.28 +
            rental_yield        * 0.15 +
            infrastructure_score * 0.27 +
            demand_score        * 0.22 +
            supply_scarcity     * 0.08
        )

        # Scale to 0-100 with noise
        noise = np.random.normal(0, 2.5, n_samples)
        y = np.clip((growth_raw / 10) * 100 + noise, 0, 100)

        return X, y

    # ─── Training ──────────────────────────────────────────────────────────

    def train_on_synthetic(self) -> None:
        """Trains the model on generated synthetic data."""
        X, y = self._generate_synthetic_data(n_samples=3000)
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

        self.pipeline = Pipeline([
            ("scaler", StandardScaler()),
            ("model", RandomForestRegressor(
                n_estimators=200,
                max_depth=10,
                min_samples_split=5,
                min_samples_leaf=2,
                random_state=42,
                n_jobs=-1,
            )),
        ])

        self.pipeline.fit(X_train, y_train)

        # Evaluate
        y_pred = self.pipeline.predict(X_test)
        rmse = np.sqrt(mean_squared_error(y_test, y_pred))
        r2 = r2_score(y_test, y_pred)
        cv_scores = cross_val_score(self.pipeline, X, y, cv=5, scoring="r2")

        self.metrics = {
            "rmse": round(rmse, 4),
            "r2": round(r2, 4),
            "cv_r2_mean": round(cv_scores.mean(), 4),
            "cv_r2_std": round(cv_scores.std(), 4),
            "n_train": len(X_train),
            "n_test": len(X_test),
        }

        self.is_trained = True
        print(f"✅ Model trained | RMSE: {rmse:.2f} | R²: {r2:.4f} | CV R²: {cv_scores.mean():.4f}")

    # ─── Prediction ────────────────────────────────────────────────────────

    def predict(self, features: List[float]) -> Dict[str, Any]:
        """
        Predicts growth score and category for a single area.

        Args:
            features: [price_trend, rental_yield, infrastructure_score,
                       demand_score, listing_density]

        Returns:
            dict with growth_score, category, confidence, feature_importances
        """
        if not self.is_trained or self.pipeline is None:
            raise RuntimeError("Model not trained. Call train_on_synthetic() first.")

        X = np.array(features).reshape(1, -1)
        growth_score = float(np.clip(self.pipeline.predict(X)[0], 0, 100))
        growth_score = round(growth_score, 2)

        category = (
            "High"   if growth_score >= self.HIGH_THRESHOLD else
            "Medium" if growth_score >= self.MEDIUM_THRESHOLD else
            "Low"
        )

        # Confidence: how far from nearest threshold (normalized 0-1)
        if category == "High":
            confidence = min(1.0, (growth_score - self.HIGH_THRESHOLD) / 30 + 0.7)
        elif category == "Medium":
            mid = (self.HIGH_THRESHOLD + self.MEDIUM_THRESHOLD) / 2
            confidence = 0.5 + abs(growth_score - mid) / (self.HIGH_THRESHOLD - self.MEDIUM_THRESHOLD)
        else:
            confidence = min(1.0, (self.MEDIUM_THRESHOLD - growth_score) / 45 + 0.6)

        return {
            "growth_score": growth_score,
            "category": category,
            "confidence": round(min(1.0, confidence), 3),
            "feature_importances": self.get_feature_importances(),
        }

    # ─── Feature Importances ───────────────────────────────────────────────

    def get_feature_importances(self) -> Dict[str, float]:
        """Returns feature importances from the underlying RF model."""
        if not self.is_trained:
            return {}
        rf = self.pipeline.named_steps["model"]
        importances = rf.feature_importances_
        return {
            name: round(float(imp), 4)
            for name, imp in zip(self.FEATURE_NAMES, importances)
        }

    # ─── Persistence ───────────────────────────────────────────────────────

    def save(self, path: str) -> None:
        """Saves pipeline and metadata to disk using joblib."""
        payload = {
            "pipeline": self.pipeline,
            "metrics": self.metrics,
            "feature_names": self.feature_names,
        }
        joblib.dump(payload, path)
        print(f"💾 Model saved to {path}")

    def load(self, path: str) -> None:
        """Loads pipeline and metadata from disk."""
        payload = joblib.load(path)
        self.pipeline = payload["pipeline"]
        self.metrics = payload.get("metrics", {})
        self.feature_names = payload.get("feature_names", self.FEATURE_NAMES)
        self.is_trained = True
        print(f"📦 Model loaded from {path}")
