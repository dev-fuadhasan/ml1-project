import json
import math
import os
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

folder = Path(__file__).resolve().parent
model = joblib.load(folder / "best_model.pkl")
metadata = json.loads((folder / "model_metadata.json").read_text())
if list(model.classes_) != [0, 1, 2] or set(metadata["classes"]) != {"0", "1", "2"}:
    raise RuntimeError("Multiclass model and metadata must both contain classes 0, 1 and 2.")

app = FastAPI(title="Anxiety Classifier API")
origins = [origin.strip().rstrip("/") for origin in os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
).split(",") if origin.strip()]
# The public production frontend is explicitly allowed; extra origins are configurable.
origins = list(dict.fromkeys([*origins, "https://anxiety-classifier.vercel.app"]))
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

@app.get("/")
@app.get("/health")
def health():
    return {"status": "ok", "model": metadata["model_name"], "model_version": "multiclass-v1", "classes": metadata["classes"]}

@app.get("/features")
def features():
    return metadata

@app.post("/predict")
def predict(data: dict):
    values = {}
    for feature in metadata["features"]:
        if feature not in data:
            raise HTTPException(422, f"Missing input: {feature}")
        value = data[feature]
        if feature in metadata["numeric_ranges"]:
            low, high = metadata["numeric_ranges"][feature]
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise HTTPException(422, f"Enter a number for {feature}")
            if not math.isfinite(value) or not low <= value <= high:
                raise HTTPException(422, f"{feature} must be between {low} and {high}")
        elif value not in metadata["categorical_options"][feature]:
            raise HTTPException(422, f"Invalid choice for {feature}")
        values[feature] = value

    inputs = pd.DataFrame([values], columns=metadata["features"])
    prediction = int(model.predict(inputs)[0])
    return {"prediction": prediction,
            "classification": metadata["classes"][str(prediction)],
            "model_version": "multiclass-v1"}
