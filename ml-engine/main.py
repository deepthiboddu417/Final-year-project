import os
import io
import pandas as pd
import numpy as np
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uvicorn
import logging

from optimizer import train_hybrid_swarm_model

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Hybrid Swarm-Optimized Defect Prediction ML Engine")

# CORS setup for direct frontend testing if needed, though Spring Boot acts as a reverse proxy/orchestrator.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables to hold active model details
model_cache = {
    "model": None,
    "selected_feature_indices": [],
    "selected_feature_names": [],
    "all_features": [],
    "metrics": None
}

class CodeModuleMetrics(BaseModel):
    file_name: str
    loc: float
    v_g: float
    ev_g: float
    iv_g: float
    n: float
    v: float
    l: float
    d: float
    e: float
    b: float
    t: float
    lOComment: float
    lOBlank: float
    locCodeAndComment: float
    uniq_Op: float
    uniq_Opnd: float
    total_Op: float
    total_Opnd: float
    branchCount: float

class ScanRequest(BaseModel):
    modules: List[CodeModuleMetrics]

def bootstrap_model():
    """
    Check if default dataset is present, train baseline model.
    """
    dataset_path = os.path.join(os.path.dirname(__file__), "data", "nasa_kc1_sample.csv")
    if not os.path.exists(dataset_path):
        logger.warning(f"Default dataset not found at {dataset_path}. Startup without active model.")
        return
    
    try:
        df = pd.read_csv(dataset_path)
        # Separate features and target
        if "defects" not in df.columns:
            logger.error("Default dataset does not contain 'defects' column.")
            return
            
        feature_cols = [c for c in df.columns if c != "defects"]
        X = df[feature_cols].values
        # Encode target if necessary
        y = df["defects"].map({"yes": 1, "no": 0, "true": 1, "false": 0, 1: 1, 0: 0, True: 1, False: 0}).values
        
        logger.info(f"Bootstrapping model with dataset shape: {df.shape}")
        indices, names, model, params, metrics = train_hybrid_swarm_model(X, y, feature_cols)
        
        model_cache["model"] = model
        model_cache["selected_feature_indices"] = indices
        model_cache["selected_feature_names"] = names
        model_cache["all_features"] = feature_cols
        model_cache["metrics"] = metrics
        logger.info("Bootstrap model training complete.")
    except Exception as e:
        logger.error(f"Error during bootstrap training: {e}")

@app.on_event("startup")
def startup_event():
    bootstrap_model()

@app.get("/api/ml/health")
def health_check():
    has_model = model_cache["model"] is not None
    return {
        "status": "healthy",
        "model_loaded": has_model,
        "selected_features": model_cache["selected_feature_names"] if has_model else [],
        "metrics": model_cache["metrics"] if has_model else None
    }

@app.post("/api/ml/train")
async def train_model(file: UploadFile = File(...)):
    """
    Upload a new CSV training dataset, perform feature selection and classifier training.
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
        
    try:
        contents = await file.read()
        df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
        
        if "defects" not in df.columns:
            raise HTTPException(status_code=400, detail="CSV must contain a 'defects' column as target.")
            
        feature_cols = [c for c in df.columns if c != "defects"]
        X = df[feature_cols].values
        
        # map binary target (supports multiple representations)
        y = df["defects"].map({"yes": 1, "no": 0, "true": 1, "false": 0, 1: 1, 0: 0, True: 1, False: 0}).fillna(0).values
        
        logger.info(f"Retraining model with uploaded dataset shape: {df.shape}")
        indices, names, model, params, metrics = train_hybrid_swarm_model(X, y, feature_cols)
        
        model_cache["model"] = model
        model_cache["selected_feature_indices"] = indices
        model_cache["selected_feature_names"] = names
        model_cache["all_features"] = feature_cols
        model_cache["metrics"] = metrics
        
        # Save uploaded file to cache folder for persistence
        data_dir = os.path.join(os.path.dirname(__file__), "data")
        os.makedirs(data_dir, exist_ok=True)
        dest_path = os.path.join(data_dir, "nasa_kc1_sample.csv")
        with open(dest_path, "wb") as f:
            f.write(contents)
            
        return {
            "message": "Model retrained and cached successfully.",
            "selected_features": names,
            "metrics": metrics
        }
    except Exception as e:
        logger.error(f"Error during custom model training: {e}")
        raise HTTPException(status_code=500, detail=f"Training failed: {str(e)}")

@app.post("/api/ml/scan")
def scan_code(req: ScanRequest):
    """
    Receive software metrics, run defect prediction using the Swarm-Optimized model.
    """
    if model_cache["model"] is None:
        raise HTTPException(status_code=400, detail="No ML model has been trained yet. Please upload a training dataset first.")
        
    model = model_cache["model"]
    selected_indices = model_cache["selected_feature_indices"]
    selected_features = model_cache["selected_feature_names"]
    
    results = []
    
    for mod in req.modules:
        # Construct feature vector based on all features expected by dataset
        # We need to map CodeModuleMetrics pydantic model to a dict, then select keys
        mod_dict = mod.dict()
        
        # Build features array matching original training features list order
        vector = []
        for feat in model_cache["all_features"]:
            # Match columns. In Pydantic we have names like loc, v_g, ev_g.
            # In NASA MDP they might be 'loc', 'v(g)', 'ev(g)', etc.
            # We map database naming conventions (alphanumeric/underscore) to CSV columns.
            val = 0.0
            
            # Map common variations
            feat_lower = feat.lower().replace("(", "_").replace(")", "")
            
            if feat_lower in mod_dict:
                val = mod_dict[feat_lower]
            elif feat == "v(g)" or feat == "vg":
                val = mod_dict.get("v_g", 0.0)
            elif feat == "ev(g)" or feat == "evg":
                val = mod_dict.get("ev_g", 0.0)
            elif feat == "iv(g)" or feat == "ivg":
                val = mod_dict.get("iv_g", 0.0)
            else:
                # Try exact lookup or standard default fallback
                val = mod_dict.get(feat, 0.0)
                
            vector.append(val)
            
        vector_np = np.array(vector).reshape(1, -1)
        
        # Filter to selected features only
        vector_selected = vector_np[:, selected_indices]
        
        # Run classification
        prob = float(model.predict_proba(vector_selected)[0][1])
        is_vulnerable = bool(model.predict(vector_selected)[0] == 1)
        
        # Security Risk Categorization (Vulnerability Risk Profiling)
        if prob >= 0.7:
            risk_level = "HIGH"
        elif prob >= 0.35:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"
            
        # Cyber Security testing resource optimizer score
        # Priority score = Defect probability * Complexity metric (like v_g or Halstead Difficulty d)
        # High complexity & high vulnerability probability represents the absolute highest risk.
        complexity = max(mod.v_g, 1.0)
        priority_score = round(prob * complexity, 3)
        
        results.append({
            "file_name": mod.file_name,
            "loc": mod.loc,
            "v_g": mod.v_g,
            "ev_g": mod.ev_g,
            "iv_g": mod.iv_g,
            "halstead_volume": mod.v,
            "halstead_difficulty": mod.d,
            "defect_probability": round(prob, 4),
            "is_vulnerable": is_vulnerable,
            "risk_level": risk_level,
            "priority_score": priority_score
        })
        
    return {
        "metrics": model_cache["metrics"],
        "selected_features": selected_features,
        "results": results
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
