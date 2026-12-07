from pathlib import Path
import joblib

MODEL_PATH = Path(__file__).resolve().parent / "artifacts" / "placement_model.joblib"
FEATURES = ["cgpa", "aptitude_score", "coding_score", "projects", "internships"]

def predict_placement(values: dict):
    if not MODEL_PATH.exists():
        raise RuntimeError("ML model is not trained yet. Run: python -m app.ml.train")
    model = joblib.load(MODEL_PATH)
    row = [[float(values[name]) for name in FEATURES]]
    pred = int(model.predict(row)[0])
    probability = float(model.predict_proba(row)[0][1]) * 100
    return {
        "prediction": "Higher likelihood in this demo model" if pred else "Needs further preparation",
        "probability": round(probability, 1),
        "warning": "Experimental estimate trained on synthetic demo data. Not a guarantee or hiring decision."
    }
