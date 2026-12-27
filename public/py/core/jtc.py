"""CrimeStat-style Journey-to-Crime (JTC) distance-decay surfaces.

The kernels and JTCConfig defaults are copied unchanged from a research
script, crimestat_jtc_functions.py, not included in this repository; the
golden test checks every surface against reference values computed with it.
They implement the published equations, not CrimeStat's executable, and no
equivalence with it is claimed.

Reference: Levine, N. (2013). Journey-to-Crime Estimation. CrimeStat IV,
chapter 13, pp. 13.12-13.20, equations 13.14-13.20 and 13.38-13.44.

Distances: WGS84 geodesic metres / 1609.344 (international mile), whatever
the analysis CRS is.
"""

import math
from dataclasses import dataclass

import geopandas as gpd
import numpy as np
from pyproj import Geod

import core.grid as grid

GEOD = Geod(ellps="WGS84")
METRES_PER_MILE = 1609.344


@dataclass(frozen=True)
class JTCConfig:
    jtc_a: float = 1.89
    jtc_b_per_mile: float = 0.06
    jtc_normal_mean_miles: float = 4.2
    jtc_normal_sd_miles: float = 4.6
    jtc_normal_coefficient: float = 29.5
    jtc_lognormal_mean: float = 4.2
    jtc_lognormal_sd: float = 4.6
    jtc_lognormal_coefficient: float = 8.6
    jtc_linear_intercept: float = 1.9
    jtc_linear_slope_per_mile: float = -0.06
    jtc_truncated_peak: float = 13.8
    jtc_truncated_peak_distance_miles: float = 0.4
    jtc_truncated_exponent_per_mile: float = -0.2


def jtc_negative_exponential_kernel(d: np.ndarray, a: float, b_per_mile: float) -> np.ndarray:
    return a * np.exp(-b_per_mile * np.asarray(d, dtype=float))


def jtc_normal_kernel(d: np.ndarray, mean: float, sd: float, a: float) -> np.ndarray:
    d = np.asarray(d, dtype=float)
    return (a / (sd * math.sqrt(2.0 * math.pi))) * np.exp(-0.5 * ((d - mean) / sd) ** 2)


def jtc_lognormal_kernel(d: np.ndarray, mean: float, sd: float, a: float) -> np.ndarray:
    """Published CrimeStat squared-distance equation, evaluated in log space.

    Mean and SD are the numerical values entered in the CrimeStat interface;
    they are not converted to conventional lognormal distribution parameters.
    At d=0 the analytic right-hand limit is zero. No arbitrary distance floor.
    """
    d = np.asarray(d, dtype=float)
    result = np.zeros_like(d)
    if a == 0.0:
        return result
    positive = d > 0.0
    log_d_squared = 2.0 * np.log(d[positive])
    log_score = (
        math.log(a) - math.log(sd) - 0.5 * math.log(2.0 * math.pi)
        - log_d_squared - 0.5 * ((log_d_squared - mean) / sd) ** 2
    )
    result[positive] = np.exp(log_score)
    return result


def jtc_linear_kernel(d: np.ndarray, intercept: float, slope: float) -> np.ndarray:
    """CrimeStat clips negative contributions to zero before aggregation."""
    return np.maximum(0.0, intercept + slope * np.asarray(d, dtype=float))


def jtc_truncated_negative_exponential_kernel(
    d: np.ndarray, peak: float, peak_distance: float, exponent: float,
) -> np.ndarray:
    """Continuous linear/exponential spline with a signed exponent (<=0)."""
    d = np.asarray(d, dtype=float)
    result = np.empty_like(d)
    near = d <= peak_distance
    result[near] = peak * d[near] / peak_distance
    result[~near] = peak * np.exp(exponent * (d[~near] - peak_distance))
    return result


# model -> (kernel, {config field: rule}), fields in kernel-argument order.
# Same rules as src/lib/jtcModels.ts.
MODELS = {
    "jtc_negative_exponential": (jtc_negative_exponential_kernel, {
        "jtc_a": "positive", "jtc_b_per_mile": "nonNegative",
    }),
    "jtc_normal": (jtc_normal_kernel, {
        "jtc_normal_mean_miles": "nonNegative", "jtc_normal_sd_miles": "positive",
        "jtc_normal_coefficient": "positive",
    }),
    "jtc_truncated_negative_exponential": (jtc_truncated_negative_exponential_kernel, {
        "jtc_truncated_peak": "positive", "jtc_truncated_peak_distance_miles": "positive",
        "jtc_truncated_exponent_per_mile": "nonPositive",
    }),
    "jtc_lognormal": (jtc_lognormal_kernel, {
        "jtc_lognormal_mean": "finite", "jtc_lognormal_sd": "positive",
        "jtc_lognormal_coefficient": "positive",
    }),
    "jtc_linear": (jtc_linear_kernel, {
        "jtc_linear_intercept": "positive", "jtc_linear_slope_per_mile": "nonPositive",
    }),
}

_RULES = {
    "positive": lambda v: v > 0,
    "nonNegative": lambda v: v >= 0,
    "nonPositive": lambda v: v <= 0,
    "finite": lambda v: True,
}


def modelParams(model: str, overrides: dict | None = None) -> dict:
    """The selected model's validated parameters, defaults filled in.

    Only that model's own fields are checked: a leftover invalid value typed
    for another model must not block this one.
    """
    if model not in MODELS:
        raise ValueError(f"Unknown distance model '{model}'.")
    config = JTCConfig(**(overrides or {}))
    values = {}
    for field, rule in MODELS[model][1].items():
        value = getattr(config, field)
        # bool is an int subclass: True must not pass as 1
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
            raise ValueError("error_jtc_params")
        if not _RULES[rule](value):
            raise ValueError("error_jtc_params")
        values[field] = float(value)
    return values


def jtcSurface(gridGdf: gpd.GeoDataFrame, crimesXy: np.ndarray, model: str, params: dict) -> gpd.GeoDataFrame:
    """
    Computes one additive JTC surface: the sum over crimes of the model's kernel.

    Parameters:
        gridGdf  : GeoDataFrame of grid cells with geometry and a CRS
        crimesXy : numpy array of shape (T, 2), crime coordinates in gridGdf's CRS
        model    : a key of MODELS
        params   : output of modelParams(model, ...)

    Returns:
        GeoDataFrame with an added raw 'score' column
    """
    # True centroids, not the Longitude/Latitude columns: on a custom grid
    # those may be user-supplied points that merely fall inside each cell.
    gridLon, gridLat = grid.computeLonlat(gridGdf)
    crimes = gpd.GeoSeries(gpd.points_from_xy(crimesXy[:, 0], crimesXy[:, 1]), crs=gridGdf.crs).to_crs("EPSG:4326")

    kernel = MODELS[model][0]
    scores = np.zeros(len(gridGdf), dtype=float)
    for crime in crimes:
        _, _, metres = GEOD.inv(gridLon, gridLat, np.full(gridLon.shape, crime.x), np.full(gridLat.shape, crime.y))
        scores += kernel(np.asarray(metres, dtype=float) / METRES_PER_MILE, *params.values())

    if not np.isfinite(scores).all():
        raise ValueError("error_jtc_params")
    # An all-zero or constant surface ties every cell: it would look like a
    # result while ranking nothing.
    if scores.max() <= 0 or (len(scores) > 1 and scores.max() == scores.min()):
        raise ValueError("error_jtc_flat_surface")

    result = gridGdf.copy()
    result["score"] = scores
    return result
