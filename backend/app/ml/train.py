
from pathlib import Path

import pandas as pd
import joblib

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report
)


# --------------------------------------------------
# FILE PATHS
# --------------------------------------------------

BASE = Path(__file__).resolve().parent

DATA = BASE / "data" / "synthetic_placement_data.csv"

ARTIFACTS = BASE / "artifacts"

MODEL_PATH = ARTIFACTS / "placement_model.joblib"


# --------------------------------------------------
# FEATURES
# --------------------------------------------------

FEATURES = [
    "cgpa",
    "aptitude_score",
    "coding_score",
    "projects",
    "internships"
]


# --------------------------------------------------
# TRAINING
# --------------------------------------------------

def main():

    print("Starting PlacePrep AI model training...")

    if not DATA.exists():
        raise FileNotFoundError(
            f"Dataset not found: {DATA}"
        )

    # Load dataset
    df = pd.read_csv(DATA)

    required_columns = FEATURES + ["placed"]

    missing_columns = [
        column for column in required_columns
        if column not in df.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing dataset columns: {missing_columns}"
        )

    if df.empty:
        raise ValueError("Dataset is empty.")

    X = df[FEATURES]
    y = df["placed"]

    if y.nunique() < 2:
        raise ValueError(
            "Training requires both placed classes: 0 and 1."
        )

    # Split dataset
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.25,
        random_state=42,
        stratify=y
    )

    # Create Random Forest
    model = RandomForestClassifier(
        n_estimators=150,
        max_depth=6,
        random_state=42,
        class_weight="balanced"
    )

    # Train model
    model.fit(X_train, y_train)

    # Test model
    predictions = model.predict(X_test)

    # Evaluation
    print("\nMODEL EVALUATION")
    print("----------------------------")

    print(
        "Accuracy:",
        round(accuracy_score(y_test, predictions), 3)
    )

    print(
        "Precision:",
        round(
            precision_score(
                y_test,
                predictions,
                zero_division=0
            ),
            3
        )
    )

    print(
        "Recall:",
        round(
            recall_score(
                y_test,
                predictions,
                zero_division=0
            ),
            3
        )
    )

    print(
        "F1 Score:",
        round(
            f1_score(
                y_test,
                predictions,
                zero_division=0
            ),
            3
        )
    )

    print("\nClassification Report:")
    print(
        classification_report(
            y_test,
            predictions,
            zero_division=0
        )
    )

    # Save model
    ARTIFACTS.mkdir(
        parents=True,
        exist_ok=True
    )

    joblib.dump(model, MODEL_PATH)

    print("\nMODEL SAVED SUCCESSFULLY")
    print("Location:", MODEL_PATH)

    print(
        "\nNOTE: This dataset is synthetic. "
        "Evaluation metrics are for development practice only."
    )


if __name__ == "__main__":
    main()
