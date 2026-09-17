import os
import json
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple
from sklearn.cluster import KMeans
from sklearn.model_selection import GroupKFold, KFold
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score
import joblib

try:
    import xgboost as xgb
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False
    from sklearn.ensemble import HistGradientBoostingRegressor

# Paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE_DIR, "data", "processed", "mumbai_ml_features.csv")
MODEL_DIR = os.path.join(BASE_DIR, "ml", "models")
MODEL_SAVE_PATH = os.path.join(MODEL_DIR, "best_lst_model.joblib")
METADATA_SAVE_PATH = os.path.join(MODEL_DIR, "model_metadata.json")


def load_dataset(csv_path: str = DATA_PATH) -> pd.DataFrame:
    """Loads the Mumbai ML tabular dataset from CSV."""
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"Dataset not found at {csv_path}")
    df = pd.read_csv(csv_path)
    return df


def construct_spatial_blocks(df: pd.DataFrame, n_blocks: int = 5, random_state: int = 42) -> np.ndarray:
    """
    Constructs contiguous spatial blocks/groups using KMeans clustering on geographic coordinates (lat, lon).
    This ensures that neighboring grid cells are grouped into the same spatial block, preventing spatial data leakage.
    """
    coords = df[['latitude', 'longitude']].values
    # Standardize coordinates for balanced spatial clustering
    coords_std = (coords - coords.mean(axis=0)) / coords.std(axis=0)
    kmeans = KMeans(n_clusters=n_blocks, random_state=random_state, n_init=10)
    spatial_blocks = kmeans.fit_predict(coords_std)
    return spatial_blocks


def evaluate_model_cv(
    model_factory,
    X: np.ndarray,
    y: np.ndarray,
    cv_splitter,
    groups: np.ndarray = None
) -> Dict[str, Any]:
    """
    Evaluates a regression model using cross-validation.
    Returns mean and std for MAE (°C), RMSE (°C), and R2 score.
    """
    maes, rmses, r2s = [], [], []

    splits = cv_splitter.split(X, y, groups=groups) if groups is not None else cv_splitter.split(X, y)

    for train_idx, val_idx in splits:
        X_train, X_val = X[train_idx], X[val_idx]
        y_train, y_val = y[train_idx], y[val_idx]

        model = model_factory()
        model.fit(X_train, y_train)
        y_pred = model.predict(X_val)

        maes.append(mean_absolute_error(y_val, y_pred))
        rmses.append(root_mean_squared_error(y_val, y_pred))
        r2s.append(r2_score(y_val, y_pred))

    return {
        "mae_mean": float(np.mean(maes)),
        "mae_std": float(np.std(maes)),
        "rmse_mean": float(np.mean(rmses)),
        "rmse_std": float(np.std(rmses)),
        "r2_mean": float(np.mean(r2s)),
        "r2_std": float(np.std(r2s)),
        "fold_maes": [float(m) for m in maes],
        "fold_rmses": [float(r) for r in rmses],
        "fold_r2s": [float(r) for r in r2s]
    }


def run_ml_pipeline():
    df = load_dataset()
    print(f"Loaded Mumbai ML dataset with {len(df)} rows.")

    # Target
    y = df['LST_C'].values

    # Predictor Sets
    full_features = ['NDVI', 'NDBI', 'NDWI', 'MNDWI', 'elevation', 'slope', 'built_fraction']
    reduced_features = ['NDVI', 'NDBI', 'elevation', 'built_fraction']

    # Spatial Blocks
    spatial_blocks = construct_spatial_blocks(df, n_blocks=5, random_state=42)
    df['spatial_block'] = spatial_blocks

    print("\nSpatial Block Cell Counts:")
    for b in range(5):
        count = (spatial_blocks == b).sum()
        print(f"  Block {b}: {count} cells")

    # Cross Validation Splitters
    spatial_cv = GroupKFold(n_splits=5)
    random_cv = KFold(n_splits=5, shuffle=True, random_state=42)

    # Model Factories (Conservative Hyperparameters for N=278)
    def rf_factory():
        return RandomForestRegressor(
            n_estimators=100,
            max_depth=5,
            min_samples_leaf=3,
            random_state=42
        )

    def xgb_factory():
        if HAS_XGBOOST:
            return xgb.XGBRegressor(
                n_estimators=50,
                max_depth=3,
                learning_rate=0.05,
                subsample=0.8,
                colsample_bytree=0.8,
                random_state=42
            )
        else:
            return HistGradientBoostingRegressor(
                max_depth=3,
                random_state=42
            )

    models = {
        "RandomForest": rf_factory,
        "XGBoost" if HAS_XGBOOST else "HistGradientBoosting": xgb_factory
    }

    feature_sets = {
        "Full": full_features,
        "Reduced": reduced_features
    }

    results = {}

    print("\n=== 1. SPATIAL CROSS-VALIDATION (PRIMARY EVALUATION) ===")
    for model_name, model_fact in models.items():
        for fset_name, fcols in feature_sets.items():
            X = df[fcols].values
            res = evaluate_model_cv(model_fact, X, y, cv_splitter=spatial_cv, groups=spatial_blocks)
            key = f"{model_name}_{fset_name}_Spatial"
            results[key] = res
            print(f"[{model_name} | {fset_name} Features | Spatial CV]")
            print(f"  MAE:  {res['mae_mean']:.4f} ± {res['mae_std']:.4f} °C")
            print(f"  RMSE: {res['rmse_mean']:.4f} ± {res['rmse_std']:.4f} °C")
            print(f"  R²:   {res['r2_mean']:.4f} ± {res['r2_std']:.4f}")

    print("\n=== 2. RANDOM CROSS-VALIDATION (DIAGNOSTIC COMPARISON ONLY) ===")
    for model_name, model_fact in models.items():
        for fset_name, fcols in feature_sets.items():
            X = df[fcols].values
            res = evaluate_model_cv(model_fact, X, y, cv_splitter=random_cv)
            key = f"{model_name}_{fset_name}_Random"
            results[key] = res
            print(f"[{model_name} | {fset_name} Features | Random CV]")
            print(f"  MAE:  {res['mae_mean']:.4f} ± {res['mae_std']:.4f} °C")
            print(f"  RMSE: {res['rmse_mean']:.4f} ± {res['rmse_std']:.4f} °C")
            print(f"  R²:   {res['r2_mean']:.4f} ± {res['r2_std']:.4f}")

    # Select Best Model based on Spatial CV RMSE & MAE
    best_key = None
    best_rmse = float('inf')

    spatial_keys = [k for k in results.keys() if k.endswith('_Spatial')]
    for k in spatial_keys:
        if results[k]['rmse_mean'] < best_rmse:
            best_rmse = results[k]['rmse_mean']
            best_key = k

    print(f"\nSELECTED MODEL CONFIGURATION: {best_key}")
    selected_model_name, selected_fset_name, _ = best_key.split('_')
    selected_fcols = feature_sets[selected_fset_name]
    selected_factory = models[selected_model_name]

    # Train selected final model on full dataset
    X_full = df[selected_fcols].values
    final_model = selected_factory()
    final_model.fit(X_full, y)

    # Compute full dataset residuals & predictions
    y_pred_full = final_model.predict(X_full)
    residuals = y - y_pred_full
    mae_full = mean_absolute_error(y, y_pred_full)
    rmse_full = root_mean_squared_error(y, y_pred_full)
    r2_full = r2_score(y, y_pred_full)

    print("\nFull Dataset Fit Diagnostics:")
    print(f"  Full MAE:       {mae_full:.4f} °C")
    print(f"  Full RMSE:      {rmse_full:.4f} °C")
    print(f"  Full R²:        {r2_full:.4f}")
    print(f"  Residual Mean:  {float(np.mean(residuals)):.4f} °C")
    print(f"  Residual Std:   {float(np.std(residuals)):.4f} °C")
    print(f"  Max Abs Error:  {float(np.max(np.abs(residuals))):.4f} °C")

    # Save model and metadata
    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(final_model, MODEL_SAVE_PATH)
    print(f"\nTrained model successfully saved to: {MODEL_SAVE_PATH}")

    metadata = {
        "selected_model": selected_model_name,
        "selected_feature_set": selected_fset_name,
        "features": selected_fcols,
        "n_samples": len(df),
        "spatial_block_count": 5,
        "spatial_cv_metrics": results[best_key],
        "all_results": results,
        "full_dataset_fit": {
            "mae": float(mae_full),
            "rmse": float(rmse_full),
            "r2": float(r2_full),
            "residual_mean": float(np.mean(residuals)),
            "residual_std": float(np.std(residuals)),
            "max_abs_residual": float(np.max(np.abs(residuals)))
        }
    }

    with open(METADATA_SAVE_PATH, "w") as f:
        json.dump(metadata, f, indent=2)
    print(f"Model metadata successfully saved to: {METADATA_SAVE_PATH}")

    return metadata


if __name__ == "__main__":
    run_ml_pipeline()
