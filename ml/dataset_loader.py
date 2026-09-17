import os
import csv
from typing import Tuple, List, Dict

DATASET_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "processed", "mumbai_ml_features.csv")


def load_mumbai_ml_dataset(filepath: str = DATASET_PATH) -> Tuple[List[Dict[str, float]], List[str]]:
    """
    Loads the processed Mumbai ML tabular dataset from CSV.
    Returns:
        tuple: (list of row dictionaries, list of feature column names)
    """
    if not os.path.exists(filepath):
        raise FileNotFoundError(f"ML dataset file not found at: {filepath}")

    data = []
    with open(filepath, "r") as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames or []
        for row in reader:
            parsed_row = {
                "cell_id": row["cell_id"],
                "latitude": float(row["latitude"]),
                "longitude": float(row["longitude"]),
                "LST_C": float(row["LST_C"]),
                "NDVI": float(row["NDVI"]),
                "NDBI": float(row["NDBI"]),
                "NDWI": float(row["NDWI"]),
                "MNDWI": float(row["MNDWI"]),
                "elevation": float(row["elevation"]),
                "slope": float(row["slope"]),
                "built_fraction": float(row["built_fraction"])
            }
            data.append(parsed_row)

    predictor_columns = ["NDVI", "NDBI", "NDWI", "MNDWI", "elevation", "slope", "built_fraction"]
    return data, predictor_columns


if __name__ == "__main__":
    dataset, predictors = load_mumbai_ml_dataset()
    print(f"Loaded {len(dataset)} grid cell samples for ML training.")
    print(f"Predictor features ({len(predictors)}): {predictors}")
    print(f"Sample target (LST_C): {dataset[0]['LST_C']} °C")
