# ML guide

## Resume match
The backend uses TF-IDF vectors and cosine similarity to estimate text similarity. A small skills dictionary also reports matched and missing skills. This is a baseline NLP feature, not a semantic understanding system.

## Placement prediction
`app/ml/train.py` trains a Random Forest classifier on `synthetic_placement_data.csv`. Run `python -m app.ml.train` from the backend folder. The script prints accuracy, precision, recall, and F1 and saves a model artifact.

The included dataset is synthetic and tiny. Metrics from it are not evidence of real-world performance. For a credible model:
- collect consented and de-identified historical data;
- define the target outcome precisely and avoid protected or proxy variables;
- remove direct identifiers and leakage features;
- split by time or cohort where appropriate;
- evaluate class balance, calibration, precision/recall and subgroup performance;
- document limitations and obtain institutional review before real deployment.

Do not use a prediction to deny opportunities or make automated high-impact decisions.
