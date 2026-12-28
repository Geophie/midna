// Search Area and Guess Distance are ground km2 and km, whatever the analysis
// CRS. A CRS in metres is not enough: EPSG:3857 stretches lengths by 1/cos(lat).
// Expected values come from WGS84 geodesics on the cells' own outlines.
import { loadPyodide } from "pyodide";
import fs from "node:fs";
import path from "node:path";

const core = path.resolve(import.meta.dirname, "..", "..", "public", "py", "core");

async function main() {
  const pyodide = await loadPyodide();
  await pyodide.loadPackage(["numpy", "pandas", "geopandas", "shapely"]);
  pyodide.FS.mkdirTree("/core");
  pyodide.FS.writeFile("/core/evaluation.py", fs.readFileSync(path.join(core, "evaluation.py"), "utf8"));

  const failures = await pyodide.runPythonAsync(`
import sys
sys.path.insert(0, "/")
import geopandas as gpd
from pyproj import Geod
from shapely.geometry import MultiPoint, Point, box
from core.evaluation import computeEligibleMetrics, computeHitScore, computeSearchArea

GEOD = Geod(ellps="WGS84")
failures = []

def check(label, got, want, rtol):
    if got is None or abs(got - want) > rtol * abs(want):
        failures.append(f"{label}: got {got}, expected {want}")

def lonlat(points, crs):
    return [(p.x, p.y) for p in gpd.GeoSeries(points, crs=crs).to_crs("EPSG:4326")]

def groundKm2(cells):
    west, _, east, _ = cells.geometry.iloc[0].bounds
    outlines = cells.geometry.segmentize((east - west) / 20).to_crs("EPSG:4326")
    return sum(abs(GEOD.geometry_area_perimeter(p)[0]) for p in outlines) / 1e6

def groundM(a, b, crs):
    (lonA, latA), (lonB, latB) = lonlat([a, b], crs)
    return GEOD.inv(lonA, latA, lonB, latB)[2]

# A 1 km x 1 km map square at 38 N covers about 0.620 km2 of ground.
c = gpd.GeoSeries([Point(13, 38)], crs="EPSG:4326").to_crs("EPSG:3857").iloc[0]
square = gpd.GeoDataFrame({"score": [1.0]}, geometry=[box(c.x - 500, c.y - 500, c.x + 500, c.y + 500)], crs="EPSG:3857")
check("EPSG:3857 1 km square at 38 N", computeSearchArea(square, 1.0)["search_area_km2"], 0.620, 1e-3)

# 4 x 3 cells, score 1..12, rank 12..1: the anchor is in the third cell and the
# best cell is the last one.
for crs, lon, lat, size in [
    ("EPSG:4326", -84.4, 33.75, 0.01),
    ("EPSG:3857", -84.4, 33.75, 1000),    # Web Mercator
    ("EPSG:3395", -84.4, 33.75, 1000),    # World Mercator
    ("EPSG:32616", -84.4, 33.75, 1000),   # UTM 16N
    ("EPSG:2240", -84.4, 33.75, 3000),    # Georgia West, US survey feet
    ("EPSG:27700", -0.12, 51.5, 1000),    # British National Grid, its own datum
    ("EPSG:3857", 25.0, 60.0, 1000),
    ("EPSG:3460", 180.0, -16.8, 1000),    # Fiji: the grid straddles the antimeridian
]:
    label = f"{crs} at {lat}"
    o = gpd.GeoSeries([Point(lon, lat)], crs="EPSG:4326").to_crs(crs).iloc[0]
    corners = [(o.x + (i - 2) * size, o.y + j * size) for j in range(3) for i in range(4)]
    cells = gpd.GeoDataFrame(
        {"score": [float(n) for n in range(1, 13)], "rank": list(range(12, 0, -1))},
        geometry=[box(x, y, x + size, y + size) for x, y in corners], crs=crs,
    )
    anchor = Point(o.x + 0.2 * size, o.y + 0.7 * size)
    hit = computeHitScore(cells, anchor)
    if hit["anchor_score"] != 3.0 or hit["anchor_rank"] != 10 or abs(hit["hit_score_pct"] - 100 * 10 / 12) > 1e-9:
        failures.append(f"{label}: wrong anchor cell {hit}")
    check(f"{label} guess distance", hit["home_guess_distance_m"], groundM(cells.geometry.iloc[-1].centroid, anchor, crs), 1e-4)

    # GIS exports often store a single point as a MultiPoint.
    try:
        if computeHitScore(cells, MultiPoint([anchor])) != hit:
            failures.append(f"{label}: MultiPoint anchor differs from the same Point")
    except AttributeError as exc:
        failures.append(f"{label}: MultiPoint anchor crashed: {exc}")

    priority = cells[cells["score"] >= 3.0]
    check(f"{label} search area", computeSearchArea(cells, 3.0)["search_area_km2"], groundKm2(priority), 1e-5)

    eligible = cells["score"] > 8
    metrics = computeEligibleMetrics(cells, 3.0, eligible)
    check(f"{label} eligible area", metrics["eligible_area_km2"], groundKm2(cells[eligible]), 1e-5)
    check(f"{label} eligible fraction", metrics["eligible_area_fraction"], groundKm2(cells[eligible]) / groundKm2(cells), 1e-5)

    outside = Point(o.x + 5 * size, o.y + 0.5 * size)
    miss = computeHitScore(cells, outside)
    outline = cells.geometry.iloc[3].exterior.segmentize(size / 1000)
    target = lonlat([outside], crs)[0]
    nearest = min(GEOD.inv(*p, *target)[2] for p in lonlat([Point(q) for q in outline.coords], crs))
    if miss["is_contained"]:
        failures.append(f"{label}: outside anchor reported inside the grid")
    check(f"{label} nearest cell", miss["distance_to_nearest_cell_m"], nearest, 1e-4)

    # Midpoints of the outer edges belong to the grid.
    for x, y in [(-1.5, 0), (-1.5, 3), (-2, 0.5), (2, 0.5)]:
        if not computeHitScore(cells, Point(o.x + x * size, o.y + y * size))["is_contained"]:
            failures.append(f"{label}: anchor on the outer edge ({x}, {y}) reported outside the grid")

"\\n".join(failures)
`);

  if (failures) {
    console.error(failures.replace(/^/gm, "FAIL: "));
    process.exit(1);
  }
  console.log("GROUND METRICS TEST PASSED");
}

main().catch((error) => { console.error("test crashed:", error); process.exit(1); });
