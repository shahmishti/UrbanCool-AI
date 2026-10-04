import os
import ee
import numpy as np
import pandas as pd
from app.core.config import GEE_PROJECT_ID, MUMBAI_AOI_BOUNDS, MUMBAI_STUDY_AREA_NAME

_ee_initialized = False
_cache_lst = {}
_cache_indices = {}
_cache_hotspots = {}
_ml_features_df = None


def _get_ml_features_df():
    global _ml_features_df
    if _ml_features_df is None:
        csv_path = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
            "data", "processed", "mumbai_ml_features.csv"
        )
        if os.path.exists(csv_path):
            _ml_features_df = pd.read_csv(csv_path)
    return _ml_features_df


def get_mumbai_aoi() -> ee.Geometry:
    """Returns the Earth Engine Geometry for the Mumbai study area MVP bounding box."""
    return ee.Geometry.BBox(*MUMBAI_AOI_BOUNDS)


def get_mumbai_admin_boundary() -> ee.Geometry:
    """
    Returns the official Mumbai Administrative Boundary geometry
    (Mumbai City + Mumbai Suburban) from FAO GAUL 2015 Level 2 dataset.
    """
    return (
        ee.FeatureCollection('FAO/GAUL/2015/level2')
        .filter(ee.Filter.inList('ADM2_NAME', ['Mumbai Suburban', 'Mumbai city']))
        .geometry()
    )


def get_land_mask() -> ee.Image:
    """
    Returns a permanent land mask (excluding open ocean/water bodies)
    using JRC Global Surface Water occurrence (occurrence <= 10%).
    """
    return ee.Image('JRC/GSW1_4/GlobalSurfaceWater').select('occurrence').unmask(0).lte(10)


def initialize_earth_engine() -> None:
    """Initializes Google Earth Engine using existing system credentials and GEE_PROJECT_ID."""
    global _ee_initialized
    if not _ee_initialized:
        ee.Initialize(project=GEE_PROJECT_ID)
        _ee_initialized = True


def get_earth_engine_status() -> dict:
    """
    Initializes Earth Engine, executes a lightweight query over the Mumbai AOI,
    and returns a status dictionary.
    """
    try:
        initialize_earth_engine()
        
        # Execute lightweight real Earth Engine operation on Mumbai AOI
        mumbai_geometry = get_mumbai_aoi()
        area_sq_km = mumbai_geometry.area(maxError=1).divide(1e6).getInfo()

        return {
            "status": "connected",
            "project": GEE_PROJECT_ID,
            "study_area": MUMBAI_STUDY_AREA_NAME,
            "earth_engine": True,
            "details": {
                "aoi_bounds": MUMBAI_AOI_BOUNDS,
                "aoi_area_sq_km": round(area_sq_km, 2)
            }
        }
    except Exception as err:
        return {
            "status": "error",
            "project": GEE_PROJECT_ID,
            "study_area": MUMBAI_STUDY_AREA_NAME,
            "earth_engine": False,
            "error": str(err)
        }


def mask_landsat_c2_l2(image: ee.Image) -> ee.Image:
    """Masks clouds and cloud shadows in Landsat Collection 2 Level 2 imagery using QA_PIXEL."""
    qa = image.select('QA_PIXEL')
    cloud_shadow_mask = qa.bitwiseAnd(1 << 4).eq(0)
    clouds_mask = qa.bitwiseAnd(1 << 3).eq(0)
    dilated_cloud_mask = qa.bitwiseAnd(1 << 1).eq(0)
    mask = cloud_shadow_mask.And(clouds_mask).And(dilated_cloud_mask)
    return image.updateMask(mask)


def convert_st_to_celsius(image: ee.Image) -> ee.Image:
    """Converts Landsat Collection 2 L2 ST_B10 band from raw values to Degrees Celsius."""
    # Scale factor: 0.00341802, Offset: 149.0 (Kelvin) -> Subtract 273.15 for Celsius
    lst_c = image.select('ST_B10').multiply(0.00341802).add(149.0).subtract(273.15)
    return lst_c.rename('LST_C')


def compute_mumbai_lst(start_date: str = "2023-01-01", end_date: str = "2024-12-31") -> dict:
    """
    Computes real Land Surface Temperature (LST) over Mumbai using Landsat 8/9 Collection 2 L2 data.
    Returns LST statistics (mean, min, max) and Earth Engine map tile URL for visualization.
    """
    cache_key = f"{start_date}_{end_date}"
    if cache_key in _cache_lst and _cache_lst[cache_key].get("status") == "success":
        return _cache_lst[cache_key]

    try:
        initialize_earth_engine()
        mumbai_aoi = get_mumbai_aoi()

        # Query Landsat 8 and Landsat 9 Collection 2 Level 2 Surface Temperature
        l8 = (
            ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
            .filterBounds(mumbai_aoi)
            .filterDate(start_date, end_date)
            .filter(ee.Filter.lt('CLOUD_COVER', 30))
            .map(mask_landsat_c2_l2)
        )
        
        l9 = (
            ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
            .filterBounds(mumbai_aoi)
            .filterDate(start_date, end_date)
            .filter(ee.Filter.lt('CLOUD_COVER', 30))
            .map(mask_landsat_c2_l2)
        )

        collection = l8.merge(l9)
        image_count = collection.size().getInfo()

        if image_count == 0:
            return {
                "status": "no_data",
                "study_area": MUMBAI_STUDY_AREA_NAME,
                "data_source": "Landsat 8 & 9 Collection 2 Level 2 (ST_B10)",
                "date_range": {"start": start_date, "end": end_date},
                "image_count": 0,
                "error": "No cloud-free Landsat imagery found for specified date range."
            }

        # Convert ST band to Celsius for each image
        lst_collection = collection.map(convert_st_to_celsius)
        
        # Create median LST composite over study area
        lst_composite = lst_collection.median().clip(mumbai_aoi)

        # Reduce region to get min, max, and mean LST in degrees Celsius
        stats = lst_composite.reduceRegion(
            reducer=ee.Reducer.mean().combine(ee.Reducer.minMax(), '', True),
            geometry=mumbai_aoi,
            scale=100,
            maxPixels=1e9
        ).getInfo()

        mean_lst = round(stats.get('LST_C_mean', 0.0), 2)
        min_lst = round(stats.get('LST_C_min', 0.0), 2)
        max_lst = round(stats.get('LST_C_max', 0.0), 2)

        # Generate Earth Engine map layer visualization tile URL
        vis_params = {
            'min': 20.0,
            'max': 45.0,
            'palette': ['0000ff', '00ffff', 'ffff00', 'ff7800', 'ff0000']
        }
        map_id_dict = lst_composite.getMapId(vis_params)
        tile_url = map_id_dict['tile_fetcher'].url_format

        res = {
            "status": "success",
            "study_area": MUMBAI_STUDY_AREA_NAME,
            "data_source": "Landsat 8 & 9 Collection 2 Level 2 (ST_B10)",
            "date_range": {
                "start": start_date,
                "end": end_date
            },
            "mean_lst_c": mean_lst,
            "min_lst_c": min_lst,
            "max_lst_c": max_lst,
            "image_count": image_count,
            "map_layer": {
                "tile_url": tile_url,
                "mapid": map_id_dict.get("mapid"),
                "token": map_id_dict.get("token"),
                "vis_params": vis_params
            }
        }
        _cache_lst[cache_key] = res
        return res
    except Exception as err:
        return {
            "status": "error",
            "study_area": MUMBAI_STUDY_AREA_NAME,
            "data_source": "Landsat 8 & 9 Collection 2 Level 2 (ST_B10)",
            "error": str(err)
        }


def mask_sentinel2_sr(image: ee.Image) -> ee.Image:
    """Masks clouds and cloud shadows in Sentinel-2 SR Harmonized using SCL band."""
    scl = image.select('SCL')
    # Exclude 3: Cloud Shadows, 8: Cloud Medium Prob, 9: Cloud High Prob, 10: Thin Cirrus
    mask = scl.neq(3).And(scl.neq(8)).And(scl.neq(9)).And(scl.neq(10))
    return image.updateMask(mask)


def compute_sentinel2_indices(image: ee.Image) -> ee.Image:
    """
    Calculates Sentinel-2 environmental driver indices:
    - NDVI = (B8 - B4) / (B8 + B4)  [Vegetation Index]
    - NDBI = (B11 - B8) / (B11 + B8) [Built-up Index]
    - NDWI = (B3 - B8) / (B3 + B8)   [Water Index]
    """
    ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
    ndbi = image.normalizedDifference(['B11', 'B8']).rename('NDBI')
    ndwi = image.normalizedDifference(['B3', 'B8']).rename('NDWI')
    return image.addBands([ndvi, ndbi, ndwi])


def compute_mumbai_indices(start_date: str = "2023-01-01", end_date: str = "2024-12-31") -> dict:
    """
    Computes real environmental driver indices (NDVI, NDBI, NDWI) over Mumbai using Sentinel-2 SR Harmonized imagery.
    Returns index statistics (mean, min, max) and Earth Engine map tile URLs for each layer.
    """
    cache_key = f"{start_date}_{end_date}"
    if cache_key in _cache_indices and _cache_indices[cache_key].get("status") == "success":
        return _cache_indices[cache_key]

    try:
        initialize_earth_engine()
        mumbai_aoi = get_mumbai_aoi()

        # Query Sentinel-2 Surface Reflectance Harmonized
        collection = (
            ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
            .filterBounds(mumbai_aoi)
            .filterDate(start_date, end_date)
            .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
            .map(mask_sentinel2_sr)
        )

        image_count = collection.size().getInfo()

        if image_count == 0:
            return {
                "status": "no_data",
                "study_area": MUMBAI_STUDY_AREA_NAME,
                "data_source": "Sentinel-2 Surface Reflectance Harmonized",
                "date_range": {"start": start_date, "end": end_date},
                "image_count": 0,
                "error": "No cloud-free Sentinel-2 imagery found for specified date range."
            }

        # Calculate indices for each image
        indices_collection = collection.map(compute_sentinel2_indices)
        
        # Create median composite over study area for NDVI, NDBI, NDWI
        composite = indices_collection.select(['NDVI', 'NDBI', 'NDWI']).median().clip(mumbai_aoi)

        # Reduce region to compute mean, min, max for all 3 indices
        stats = composite.reduceRegion(
            reducer=ee.Reducer.mean().combine(ee.Reducer.minMax(), '', True),
            geometry=mumbai_aoi,
            scale=100,
            maxPixels=1e9
        ).getInfo()

        mean_ndvi = round(stats.get('NDVI_mean', 0.0), 4)
        min_ndvi = round(stats.get('NDVI_min', 0.0), 4)
        max_ndvi = round(stats.get('NDVI_max', 0.0), 4)

        mean_ndbi = round(stats.get('NDBI_mean', 0.0), 4)
        min_ndbi = round(stats.get('NDBI_min', 0.0), 4)
        max_ndbi = round(stats.get('NDBI_max', 0.0), 4)

        mean_ndwi = round(stats.get('NDWI_mean', 0.0), 4)
        min_ndwi = round(stats.get('NDWI_min', 0.0), 4)
        max_ndwi = round(stats.get('NDWI_max', 0.0), 4)

        # Visualization parameters & map tile generation for each layer
        ndvi_vis = {'min': -0.1, 'max': 0.8, 'palette': ['0000ff', 'ffffff', '008000']}
        ndbi_vis = {'min': -0.3, 'max': 0.4, 'palette': ['008000', 'ffffff', '8b4513']}
        ndwi_vis = {'min': -0.5, 'max': 0.5, 'palette': ['8b4513', 'ffffff', '0000ff']}

        ndvi_map = composite.select('NDVI').getMapId(ndvi_vis)
        ndbi_map = composite.select('NDBI').getMapId(ndbi_vis)
        ndwi_map = composite.select('NDWI').getMapId(ndwi_vis)

        res = {
            "status": "success",
            "study_area": MUMBAI_STUDY_AREA_NAME,
            "data_source": "Sentinel-2 Surface Reflectance Harmonized",
            "date_range": {
                "start": start_date,
                "end": end_date
            },
            "image_count": image_count,
            "ndvi": {
                "mean": mean_ndvi,
                "min": min_ndvi,
                "max": max_ndvi
            },
            "ndbi": {
                "mean": mean_ndbi,
                "min": min_ndbi,
                "max": max_ndbi
            },
            "ndwi": {
                "mean": mean_ndwi,
                "min": min_ndwi,
                "max": max_ndwi
            },
            "map_layers": {
                "ndvi": {
                    "tile_url": ndvi_map['tile_fetcher'].url_format,
                    "mapid": ndvi_map.get("mapid"),
                    "vis_params": ndvi_vis
                },
                "ndbi": {
                    "tile_url": ndbi_map['tile_fetcher'].url_format,
                    "mapid": ndbi_map.get("mapid"),
                    "vis_params": ndbi_vis
                },
                "ndwi": {
                    "tile_url": ndwi_map['tile_fetcher'].url_format,
                    "mapid": ndwi_map.get("mapid"),
                    "vis_params": ndwi_vis
                }
            }
        }
        _cache_indices[cache_key] = res
        return res
    except Exception as err:
        return {
            "status": "error",
            "study_area": MUMBAI_STUDY_AREA_NAME,
            "data_source": "Sentinel-2 Surface Reflectance Harmonized",
            "error": str(err)
        }


def _percentile(lst: list, p: float) -> float:
    """Helper to calculate percentile value from a numeric list."""
    if not lst:
        return 0.0
    sorted_lst = sorted(lst)
    idx = min(int(len(sorted_lst) * p), len(sorted_lst) - 1)
    return sorted_lst[idx]


def _pearson_correlation(x: list, y: list) -> float:
    """Helper to compute Pearson correlation coefficient r between two numeric series."""
    import math
    n = len(x)
    if n < 2 or len(y) != n:
        return 0.0
    mean_x = sum(x) / n
    mean_y = sum(y) / n
    numerator = sum((xi - mean_x) * (yi - mean_y) for xi, yi in zip(x, y))
    denominator = math.sqrt(sum((xi - mean_x) ** 2 for xi in x) * sum((yi - mean_y) ** 2 for yi in y))
    if denominator == 0:
        return 0.0
    return round(numerator / denominator, 4)


def compute_mumbai_hotspots(start_date: str = "2023-01-01", end_date: str = "2024-12-31") -> dict:
    """
    Phase 2A Cleaned Spatial Analysis:
    Divides Mumbai AOI into a ~1.5 km (1500m) regular analysis grid, clipped to official Mumbai Administrative
    Boundaries (GAUL 2015 Level 2: Mumbai City + Mumbai Suburban) and filtered with a permanent land mask
    (JRC Global Surface Water occurrence <= 10%) to exclude open ocean/coastal water cells.
    
    Masking Rationale & Findings:
    Unmasked rectangular AOI sampling contained 640 total cells, including ocean pixels with low LST (~27.7°C)
    and negative NDVI (<0), creating an artificial positive correlation (r = +0.7044). Filtering to valid land cells
    (278 cells) reveals the true urban surface dynamics: NDVI correlates strongly negatively with LST (r = -0.8905),
    demonstrating a strong negative spatial association between NDVI and LST over the Mumbai land area.
    """
    cache_key = f"{start_date}_{end_date}"
    if cache_key in _cache_hotspots and _cache_hotspots[cache_key].get("status") == "success":
        return _cache_hotspots[cache_key]

    try:
        initialize_earth_engine()
        mumbai_bbox = get_mumbai_aoi()
        mumbai_admin = get_mumbai_admin_boundary()
        land_mask = get_land_mask()

        # 1. Landsat 8/9 LST Composite
        l8 = (
            ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
            .filterBounds(mumbai_bbox)
            .filterDate(start_date, end_date)
            .filter(ee.Filter.lt('CLOUD_COVER', 30))
            .map(mask_landsat_c2_l2)
        )
        l9 = (
            ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
            .filterBounds(mumbai_bbox)
            .filterDate(start_date, end_date)
            .filter(ee.Filter.lt('CLOUD_COVER', 30))
            .map(mask_landsat_c2_l2)
        )
        lst_composite = (
            l8.merge(l9)
            .map(convert_st_to_celsius)
            .median()
        )

        # 2. Sentinel-2 Indices Composite (NDVI, NDBI, NDWI)
        s2 = (
            ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
            .filterBounds(mumbai_bbox)
            .filterDate(start_date, end_date)
            .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
            .map(mask_sentinel2_sr)
        )
        s2_composite = (
            s2.map(compute_sentinel2_indices)
            .select(['NDVI', 'NDBI', 'NDWI'])
            .median()
        )

        # 3. Combine multi-band composite and apply land mask
        stacked_composite = lst_composite.addBands(s2_composite).updateMask(land_mask).clip(mumbai_bbox)

        # 4. Generate 1500m grid filtered to GAUL Mumbai Administrative Boundary
        grid = mumbai_bbox.coveringGrid(proj='EPSG:4326', scale=1500).filter(ee.Filter.bounds(mumbai_admin))
        reduced = (
            stacked_composite.reduceRegions(collection=grid, reducer=ee.Reducer.mean(), scale=100)
            .filter(ee.Filter.notNull(['LST_C', 'NDVI', 'NDBI', 'NDWI']))
            .getInfo()
        )

        features = reduced.get('features', [])
        total_valid_cells = len(features)

        if total_valid_cells == 0:
            return {
                "status": "no_data",
                "study_area": MUMBAI_STUDY_AREA_NAME,
                "error": "No valid land grid cell data computed."
            }

        # Extract values for distribution & correlation analysis
        cell_data = []
        lst_values = []
        ndvi_values = []
        ndbi_values = []
        ndwi_values = []

        for feat in features:
            props = feat.get('properties', {})
            geom = feat.get('geometry', {})
            
            lst_val = float(props.get('LST_C', 0.0))
            ndvi_val = float(props.get('NDVI', 0.0))
            ndbi_val = float(props.get('NDBI', 0.0))
            ndwi_val = float(props.get('NDWI', 0.0))

            # Compute centroid from polygon coordinates
            coords = geom.get('coordinates', [[]])[0]
            if coords:
                lons = [c[0] for c in coords]
                lats = [c[1] for c in coords]
                centroid_lon = round(sum(lons) / len(lons), 5)
                centroid_lat = round(sum(lats) / len(lats), 5)
            else:
                centroid_lon, centroid_lat = 0.0, 0.0

            lst_values.append(lst_val)
            ndvi_values.append(ndvi_val)
            ndbi_values.append(ndbi_val)
            ndwi_values.append(ndwi_val)

            cell_data.append({
                "lst_c": lst_val,
                "ndvi": ndvi_val,
                "ndbi": ndbi_val,
                "ndwi": ndwi_val,
                "centroid": {"lat": centroid_lat, "lon": centroid_lon},
                "geometry": geom
            })

        # Calculate LST, NDVI, NDBI, NDWI percentiles & thresholds
        lst_min = min(lst_values)
        lst_max = max(lst_values)
        lst_p75 = _percentile(lst_values, 0.75)

        ndvi_p25 = _percentile(ndvi_values, 0.25)
        ndbi_p75 = _percentile(ndbi_values, 0.75)
        ndwi_p25 = _percentile(ndwi_values, 0.25)

        # Calculate full Pearson correlation matrix across valid land cells
        r_lst_ndvi = _pearson_correlation(lst_values, ndvi_values)
        r_lst_ndbi = _pearson_correlation(lst_values, ndbi_values)
        r_lst_ndwi = _pearson_correlation(lst_values, ndwi_values)
        r_ndvi_ndbi = _pearson_correlation(ndvi_values, ndbi_values)
        r_ndvi_ndwi = _pearson_correlation(ndvi_values, ndwi_values)
        r_ndbi_ndwi = _pearson_correlation(ndbi_values, ndwi_values)

        # Filter hotspots (LST >= P75) and calculate severity & driver indicators
        hotspots = []
        hotspot_id_counter = 1

        ml_df = _get_ml_features_df()
        ml_coords = ml_df[['latitude', 'longitude']].values if ml_df is not None else None
        ml_cell_ids = ml_df['cell_id'].values if ml_df is not None else None

        for cell in cell_data:
            if cell["lst_c"] >= lst_p75:
                # Severity score: 0 to 100 normalized relative to Mumbai LST range
                score = round(((cell["lst_c"] - lst_min) / (lst_max - lst_min)) * 100, 1) if lst_max > lst_min else 50.0
                
                if score >= 90.0:
                    category = "Extreme Heat"
                elif score >= 80.0:
                    category = "High Heat"
                else:
                    category = "Moderate Hotspot"

                # Match to canonical cell_id from the ML dataset by spatial proximity
                assigned_cell_id = f"cell-{hotspot_id_counter:03d}"
                if ml_coords is not None and len(ml_coords) > 0:
                    dists = (ml_coords[:, 0] - cell["centroid"]["lat"])**2 + (ml_coords[:, 1] - cell["centroid"]["lon"])**2
                    closest_idx = int(np.argmin(dists))
                    assigned_cell_id = str(ml_cell_ids[closest_idx])

                hotspot = {
                    "id": assigned_cell_id,
                    "cell_id": assigned_cell_id,
                    "hotspot_rank": f"hotspot-{hotspot_id_counter:03d}",
                    "centroid": cell["centroid"],
                    "mean_lst_c": round(cell["lst_c"], 2),
                    "mean_ndvi": round(cell["ndvi"], 4),
                    "mean_ndbi": round(cell["ndbi"], 4),
                    "mean_ndwi": round(cell["ndwi"], 4),
                    "heat_severity_score": score,
                    "severity_category": category,
                    "driver_indicators": {
                        "low_vegetation": cell["ndvi"] <= ndvi_p25,
                        "high_built_up": cell["ndbi"] >= ndbi_p75,
                        "low_water_influence": cell["ndwi"] <= ndwi_p25
                    },
                    "geometry": cell["geometry"]
                }
                hotspots.append(hotspot)
                hotspot_id_counter += 1

        # Sort hotspots by temperature (hottest first)
        hotspots.sort(key=lambda x: x["mean_lst_c"], reverse=True)

        res = {
            "status": "success",
            "study_area": MUMBAI_STUDY_AREA_NAME,
            "methodology": {
                "grid_resolution": "1.5 km x 1.5 km (1500m scale grid)",
                "masking_applied": "GAUL 2015 Mumbai Administrative Boundary (Mumbai City + Suburban) + JRC Global Surface Water Occurrence <= 10% land mask",
                "hotspot_definition": f"Land grid cells where mean LST >= 75th percentile of Mumbai land distribution ({round(lst_p75, 2)} °C)",
                "driver_indicators": "Dataset-relative percentile flags (NDVI <= P25: low_vegetation, NDBI >= P75: high_built_up, NDWI <= P25: low_water_influence)",
                "disclaimer": "Correlations and driver flags represent spatial associations across the land study area and do not imply proven causal attribution."
            },
            "summary": {
                "total_valid_cells": total_valid_cells,
                "hotspot_count": len(hotspots),
                "hotspot_threshold_lst_c": round(lst_p75, 2),
                "overall_lst_range_c": {
                    "min": round(lst_min, 2),
                    "max": round(lst_max, 2)
                }
            },
            "correlations": {
                "lst_vs_ndvi": r_lst_ndvi,
                "lst_vs_ndbi": r_lst_ndbi,
                "lst_vs_ndwi": r_lst_ndwi,
                "ndvi_vs_ndbi": r_ndvi_ndbi,
                "ndvi_vs_ndwi": r_ndvi_ndwi,
                "ndbi_vs_ndwi": r_ndbi_ndwi
            },
            "hotspots": hotspots
        }
        _cache_hotspots[cache_key] = res
        return res
    except Exception as err:
        return {
            "status": "error",
            "study_area": MUMBAI_STUDY_AREA_NAME,
            "error": str(err)
        }
