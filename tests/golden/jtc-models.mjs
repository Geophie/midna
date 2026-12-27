// JTC models: guide values, reference values from the original script, CRS
// independence, and pipeline behaviour (no B, layers, errors, Rossmo default).
import { loadPyodide } from "pyodide";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const core = path.join(root, "public", "py", "core");

async function main() {
  const pyodide = await loadPyodide();
  await pyodide.loadPackage(["numpy", "pandas", "geopandas", "shapely", "fiona"]);
  pyodide.FS.mkdirTree("/core");
  pyodide.FS.mkdirTree("/webcore");
  for (const file of fs.readdirSync(core).filter((f) => f.endsWith(".py"))) {
    pyodide.FS.writeFile(`/core/${file}`, fs.readFileSync(path.join(core, file), "utf8"));
  }
  pyodide.FS.writeFile("/webcore/pipeline.py", fs.readFileSync(path.join(root, "public/py/webcore/pipeline.py"), "utf8"));
  pyodide.FS.writeFile("/atlanta.csv", fs.readFileSync(path.join(root, "tests/e2e/fixtures/atlanta-crimes-26.csv"), "utf8"));
  // Every location has a coincident twin: automatic B is undefined here.
  pyodide.FS.writeFile("/twins.csv", "Latitude,Longitude\n33.70,-84.50\n33.70,-84.50\n33.80,-84.30\n33.80,-84.30\n");

  await pyodide.runPythonAsync(`
import sys
for p in ("/", "/webcore"):
    if p not in sys.path:
        sys.path.insert(0, p)
import json
import math
import numpy as np
import geopandas as gpd
from shapely.geometry import box
import core.aoi as aoi
import core.grid as grid
import core.jtc as jtc
import pipeline

def close(got, want, tol):
    assert abs(got - want) <= tol, (got, want)

# --- Values printed in the mathematical guide --------------------------------
d = lambda *v: np.array(v, dtype=float)
close(jtc.jtc_negative_exponential_kernel(d(0), 1.89, 0.06)[0], 1.89, 1e-12)
close(jtc.jtc_negative_exponential_kernel(d(math.log(2) / 0.06), 1.89, 0.06)[0], 1.89 / 2, 1e-12)
close(jtc.jtc_normal_kernel(d(4.2), 4.2, 4.6, 29.5)[0], 2.558, 5e-4)
close(jtc.jtc_normal_kernel(d(0), 4.2, 4.6, 29.5)[0], 1.686, 5e-4)
near, join, after = jtc.jtc_truncated_negative_exponential_kernel(d(0, 0.4, 0.4 + 1e-9), 13.8, 0.4, -0.2)
close(near, 0, 0); close(join, 13.8, 1e-12); close(after, 13.8, 1e-6)
mode = math.exp((4.2 - 4.6 ** 2) / 2)
close(mode * jtc.METRES_PER_MILE, 0.334, 5e-4)
below, peak, above = jtc.jtc_lognormal_kernel(d(mode * 0.9, mode, mode * 1.1), 4.2, 4.6, 8.6)
assert peak > below and peak > above
close(jtc.jtc_lognormal_kernel(d(0), 4.2, 4.6, 8.6)[0], 0, 0)
close(jtc.jtc_linear_kernel(d(1.9 / 0.06), 1.9, -0.06)[0], 0, 1e-12)
close(jtc.jtc_linear_kernel(d(40), 1.9, -0.06)[0], 0, 0)
print("ok: kernels match the guide")

# --- Same surfaces as the original script, in any analysis CRS -----------------
# (min, max, sum, best cell) of the raw scores on the 40x40 Atlanta grid with
# the default parameters, computed with crimestat_jtc_functions.py.
REFERENCE = {
    "jtc_negative_exponential": (10.424573510649164, 32.04935640714819, 35951.854293802535, 696),
    "jtc_normal": (0.35064880111001295, 46.485574799227315, 32913.89452031935, 695),
    "jtc_truncated_negative_exponential": (3.7043569432735413, 118.31549364883553, 79927.39789630406, 777),
    "jtc_lognormal": (0.02902311201897729, 38.01323581751891, 826.995018886775, 293),
    "jtc_linear": (8.940803617611818, 37.22263553623742, 42536.68836338583, 696),
}
df = aoi.loadCrimesCsv("/atlanta.csv")
crimes = gpd.GeoDataFrame(geometry=gpd.points_from_xy(df["Longitude"], df["Latitude"]), crs="EPSG:4326")
cells = grid.createGrid(aoi.computeAoiFromGdf(crimes), 40, 40)
xy = lambda g: np.array([(p.x, p.y) for p in g.geometry])
assert set(REFERENCE) == set(jtc.MODELS)
for model, (low, high, total, best) in REFERENCE.items():
    got = jtc.jtcSurface(cells, xy(crimes), model, jtc.modelParams(model))["score"].to_numpy()
    np.testing.assert_allclose([got.min(), got.max(), got.sum()], [low, high, total], rtol=1e-11, err_msg=model)
    assert got.argmax() == best, model
    # Same cells and crimes expressed in UTM metres and US survey feet.
    for crs in ("EPSG:32616", "EPSG:2240"):
        moved = jtc.jtcSurface(cells.to_crs(crs), xy(crimes.to_crs(crs)), model, jtc.modelParams(model))
        np.testing.assert_allclose(moved["score"], got, rtol=1e-3, err_msg=f"{model} {crs}")
print("ok: surfaces match the reference values and do not depend on the CRS")

# --- Pipeline -----------------------------------------------------------------
stages = []
async def no_cancel(_frac, stage):
    stages.append(stage)
    return False

BASE = {
    "crimes_csv_path": "/atlanta.csv", "lat_col": "Latitude", "lon_col": "Longitude",
    "input_crs": "EPSG:4326", "analysis_crs": "EPSG:4326",
    "cells_x": 20, "cells_y": 20, "aoi_padding_pct": 10,
    "f": 1.2, "g": 1.2, "k": 1.0, "b_auto": True, "b_value": 0,
    "engine": "numpy", "use_outliers": False, "outlier_threshold_multiplier": 2.0,
    "use_normalize": True, "use_gini": True, "layers": [],
    "anchor_lat": 33.75, "anchor_lon": -84.45,
}

async def error_of(**over):
    try:
        await pipeline.run({**BASE, **over}, no_cancel)
    except ValueError as exc:
        return str(exc)
    return None

implicit = await pipeline.run(BASE, no_cancel)
explicit = await pipeline.run({**BASE, "model": "rossmo", "jtc": {"jtc_a": -1}}, no_cancel)
assert implicit == explicit and implicit["model"] == "rossmo"
assert implicit["b"] > 0 and implicit["jtc_params"] is None and "jtc" not in stages

stages.clear()
for model in jtc.MODELS:
    out = await pipeline.run({**BASE, "model": model}, no_cancel)
    assert out["model"] == model and out["b"] is None, model
    assert out["jtc_params"] == jtc.modelParams(model), model
    assert out["baseline_geojson"] != implicit["baseline_geojson"], model
    assert out["baseline_eval"]["status"] == "valid" and out["baseline_gini"] > 0, model
assert "jtc" in stages and "rossmo" not in stages

twins = {"crimes_csv_path": "/twins.csv", "anchor_lat": None, "anchor_lon": None}
assert "Automatic B" in (await error_of(**twins))
assert (await error_of(**twins, model="jtc_linear")) is None

# A peak beyond the study area pushes the best cell onto the grid boundary.
far = await pipeline.run({**BASE, "model": "jtc_normal", "jtc": {"jtc_normal_mean_miles": 80.0}}, no_cancel)
assert far["boundary_diagnostics"]["edge_peak_ratio"] == 1.0

# Layers multiply a JTC baseline exactly as they do a Rossmo one.
gpd.GeoDataFrame(geometry=[box(-84.45, 33.6, -84.2, 33.9)], crs="EPSG:4326").to_file("/zone.geojson", driver="GeoJSON")
zone = {"type": "exclusion", "name": "z", "path": "/zone.geojson", "intersectWeight": 0.25, "noIntersectWeight": 1}
rows = json.loads((await pipeline.run({**BASE, "model": "jtc_normal", "layers": [zone]}, no_cancel))["enhanced_geojson"])["features"]
props = [f["properties"] for f in rows]
assert {p["effective_weight"] for p in props} == {0.25, 1.0}
for p in props:
    close(p["score_enhanced_raw"], p["score_raw"] * p["effective_weight"], 1e-12)
print("ok: pipeline runs every model, with layers and without B")

# --- Rejected inputs ----------------------------------------------------------
for model, bad in [
    ("jtc_negative_exponential", {"jtc_a": 0}), ("jtc_negative_exponential", {"jtc_b_per_mile": -0.1}),
    ("jtc_normal", {"jtc_normal_sd_miles": 0}), ("jtc_normal", {"jtc_normal_mean_miles": -1}),
    ("jtc_truncated_negative_exponential", {"jtc_truncated_exponent_per_mile": 0.2}),
    ("jtc_truncated_negative_exponential", {"jtc_truncated_peak_distance_miles": 0}),
    ("jtc_lognormal", {"jtc_lognormal_mean": math.nan}), ("jtc_lognormal", {"jtc_lognormal_sd": True}),
    ("jtc_linear", {"jtc_linear_slope_per_mile": 0.06}), ("jtc_linear", {"jtc_linear_intercept": math.inf}),
]:
    assert (await error_of(model=model, jtc=bad)) == "error_jtc_params", (model, bad)
# An invalid value left over in another model's field is ignored.
assert (await error_of(model="jtc_linear", jtc={"jtc_normal_sd_miles": math.nan})) is None
assert (await error_of(model="jtc_linear", jtc={"jtc_linear_slope_per_mile": -1e6})) == "error_jtc_flat_surface"
assert (await error_of(model="jtc_linear", jtc={"jtc_linear_slope_per_mile": 0})) == "error_jtc_flat_surface"
assert "Unknown distance model" in (await error_of(model="jtc_typo"))
print("ok: invalid parameters and flat surfaces are rejected")
`);
  console.log("JTC MODELS TEST PASSED");
}

main().catch((error) => { console.error("test crashed:", error); process.exit(1); });
