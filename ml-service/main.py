"""
Predictive Geospatial Analytics Platform - ML Service
FastAPI service exposing Random Forest prediction endpoints.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator
from typing import Optional
import uvicorn
import os
from dotenv import load_dotenv

from model import RealEstateModel

load_dotenv()

app = FastAPI(
    title="Real Estate ML Service",
    description="ML predictions for geospatial real estate growth analytics",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load or train model on startup
model = RealEstateModel()
MODEL_PATH = os.getenv("MODEL_PATH", "./saved_model.pkl")

@app.on_event("startup")
async def startup():
    if os.path.exists(MODEL_PATH):
        model.load(MODEL_PATH)
        print(f"✅ Model loaded from {MODEL_PATH}")
    else:
        print("⚙️  No saved model found. Training on synthetic data...")
        model.train_on_synthetic()
        model.save(MODEL_PATH)
        print(f"✅ Model trained and saved to {MODEL_PATH}")


# ─── Schemas ──────────────────────────────────────────────────────────────────

class PredictRequest(BaseModel):
    price_trend: float = Field(..., ge=0, le=10, description="YoY price trend (0-10)")
    rental_yield: float = Field(..., ge=0, le=10, description="Annual rental yield (0-10)")
    infrastructure_score: float = Field(..., ge=0, le=10, description="Infrastructure score (0-10)")
    demand_score: float = Field(..., ge=0, le=10, description="Market demand score (0-10)")
    listing_density: float = Field(..., ge=0, le=10, description="Listing density (0-10)")

class PredictResponse(BaseModel):
    growth_score: float
    category: str
    confidence: Optional[float] = None
    feature_importances: Optional[dict] = None

class BatchPredictRequest(BaseModel):
    areas: list[PredictRequest]

class TrainRequest(BaseModel):
    retrain: bool = True


# ─── Endpoints ────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "healthy", "model_loaded": model.is_trained}


@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    """
    Predicts growth score (0-100) and category (Low/Medium/High)
    for a real estate area based on 5 input features.
    """
    if not model.is_trained:
        raise HTTPException(status_code=503, detail="Model not yet trained")

    features = [
        req.price_trend,
        req.rental_yield,
        req.infrastructure_score,
        req.demand_score,
        req.listing_density,
    ]

    result = model.predict(features)
    return result


@app.post("/predict/batch")
def predict_batch(req: BatchPredictRequest):
    """Batch prediction for multiple areas at once."""
    if not model.is_trained:
        raise HTTPException(status_code=503, detail="Model not yet trained")

    results = []
    for area in req.areas:
        features = [
            area.price_trend,
            area.rental_yield,
            area.infrastructure_score,
            area.demand_score,
            area.listing_density,
        ]
        results.append(model.predict(features))

    return {"predictions": results, "count": len(results)}


@app.post("/train")
def train(req: TrainRequest):
    """Retrains the model on synthetic data and saves it."""
    model.train_on_synthetic()
    model.save(MODEL_PATH)
    return {
        "success": True,
        "message": "Model retrained and saved",
        "metrics": model.metrics,
    }


@app.get("/model/info")
def model_info():
    """Returns model metadata and feature importances."""
    if not model.is_trained:
        return {"trained": False}
    return {
        "trained": True,
        "model_type": "RandomForestRegressor",
        "features": model.feature_names,
        "feature_importances": model.get_feature_importances(),
        "metrics": model.metrics,
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
