import path from "node:path";
import { expect, test } from "@playwright/test";

const fixtures = path.join(process.cwd(), "tests", "e2e", "fixtures");

test("JTC runs in the real Worker with its own parameters and layers", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto("/");

  // crimes.csv spans about 3 miles: a peak 4.2 miles away lands on the grid edge.
  await page.setInputFiles('input[type="file"]', path.join(fixtures, "crimes.csv"));

  // An active layer must produce an Enhanced JTC model.
  await page.getByRole("tab", { name: "Layers" }).click();
  await page.getByRole("button", { name: "Exclusion" }).click();
  await page.setInputFiles('input[type="file"]', {
    name: "zone.geojson",
    mimeType: "application/geo+json",
    buffer: Buffer.from(JSON.stringify({
      type: "FeatureCollection",
      features: [{
        type: "Feature", properties: {},
        geometry: { type: "Polygon", coordinates: [[[-84.4, 33.7], [-84.38, 33.7], [-84.38, 33.8], [-84.4, 33.8], [-84.4, 33.7]]] },
      }],
    })),
  });
  await expect(page.getByText(/zone\.geojson/)).toBeVisible();

  await page.getByRole("button", { name: "Journey-to-Crime (JTC)" }).click();
  await page.getByRole("tab", { name: "Parameters" }).click();
  await page.getByLabel("JTC distance function").selectOption("jtc_normal");
  await page.getByLabel("Cells X").fill("20");
  await page.getByLabel("Cells Y").fill("20");
  await page.getByRole("button", { name: "Run analysis" }).click();

  await expect(page.getByText(/5 crimes used.*grid of 400 cells\.$/)).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText("Model: JTC — Normal (μ = 4.2, σ = 4.6, A = 29.5)")).toBeVisible();
  await expect(page.getByText(/highest score falls on the edge/)).toBeVisible();

  await expect(page.getByText("Results — enhanced model")).toBeVisible();
  await expect(page.getByRole("button", { name: "Export enhanced (GeoJSON)" })).toBeVisible();

  // A flat surface is reported in words, not as a Python traceback.
  await page.getByRole("tab", { name: "Parameters" }).click();
  await page.getByLabel("JTC distance function").selectOption("jtc_linear");
  await page.getByLabel(/^m \(slope/).fill("0");
  await page.getByRole("button", { name: "Run analysis" }).click();
  await page.getByRole("tab", { name: "Output" }).click();
  await expect(page.getByText(/^Error: With these parameters the JTC model gives every cell the same score/)).toBeVisible({ timeout: 60_000 });

  // Rossmo is untouched by whatever JTC was left with.
  await page.getByRole("button", { name: "Rossmo (CGT)" }).click();
  await page.getByRole("button", { name: "Run analysis" }).click();
  await expect(page.getByText(/grid of 400 cells, B = 0\.0100\.$/)).toBeVisible({ timeout: 60_000 });
  expect(pageErrors).toEqual([]);
});
