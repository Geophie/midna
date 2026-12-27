import fs from "node:fs";
import path from "node:path";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/pyodideClient", () => ({
  getPyodideApi: () => ({ inspectAnalysisCrs: async () => ({ valid: true, isGeographic: true }) }),
}));

import { ModelSelector } from "@/components/ModelSelector";
import { ParamsForm } from "@/components/ParamsForm";
import { ResultsPanel } from "@/components/ResultsPanel";
import { RunBar } from "@/components/RunBar";
import { OutputTab } from "@/components/tabs/OutputTab";
import { STRINGS } from "@/lib/i18n";
import { JTC_DEFAULTS, JTC_MODELS, JTC_MODEL_IDS, describeJtcParams, jtcFields } from "@/lib/jtcModels";
import { paramsSchemaFor } from "@/lib/paramsSchema";
import { DEFAULT_PARAMS, useAppStore, type RunResult } from "@/lib/store";

const EN = STRINGS.en;

function runResult(over: Partial<RunResult>): RunResult {
  return {
    status: "done", model: "jtc_normal", jtcParams: { jtc_normal_mean_miles: 5, jtc_normal_sd_miles: 4.6, jtc_normal_coefficient: 29.5 },
    b: null, nCells: 1, cellsX: 1, cellsY: 1, nCrimes: 3, nCrimesTotal: 3, outliersRemoved: 0,
    baselineGini: 0.1, enhancedGini: null, baselineLorenz: { x: [0, 1], y: [0, 1] }, enhancedLorenz: null,
    baselineEval: null, enhancedEval: null, boundaryDiagnostics: null,
    baselineGeoJson: JSON.stringify({ features: [{ properties: { cell_id: 0, rank: 1, score: 1, Longitude: 0, Latitude: 0 }, geometry: null }] }),
    enhancedGeoJson: null,
    ...over,
  };
}

// Recharts needs ResizeObserver, which jsdom lacks.
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

beforeEach(() => {
  useAppStore.setState({ lang: "en", status: "idle", modelFamily: "rossmo", params: DEFAULT_PARAMS, result: null });
});
afterEach(cleanup);

describe("JTC model table", () => {
  it("has the same models, fields, order, rules and defaults as core/jtc.py", () => {
    const py = fs.readFileSync(path.resolve(__dirname, "../../public/py/core/jtc.py"), "utf8");
    const defaults = Object.fromEntries([...py.matchAll(/^ {4}(jtc_\w+): float = (-?[\d.]+)$/gm)].map((m) => [m[1], Number(m[2])]));
    expect(defaults).toEqual(JTC_DEFAULTS);
    const table = py.slice(py.indexOf("MODELS = {"), py.indexOf("_RULES = {"));
    const pairs = [...table.matchAll(/"(jtc_\w+)": "(\w+)"/g)].map((m) => [m[1], m[2]]);
    expect(pairs).toEqual(JTC_MODEL_IDS.flatMap((id) => jtcFields(id).map((f) => [f.key, f.rule])));
    expect([...table.matchAll(/"(jtc_\w+)": \(/g)].map((m) => m[1])).toEqual(JTC_MODEL_IDS);
  });

  it("has every label in both languages", () => {
    for (const strings of [STRINGS.it, STRINGS.en]) {
      for (const id of JTC_MODEL_IDS) {
        expect(strings[`model_${id}`]).toBeTruthy();
        expect(strings[`help_${id}`]).toBeTruthy();
        for (const { key } of JTC_MODELS[id].fields) expect(strings[`param_${key}`]).toBeTruthy();
      }
    }
  });
});

describe("validation by model family", () => {
  it("ignores the hidden family's invalid values and rejects its own", () => {
    const badRossmo = { ...DEFAULT_PARAMS, f: NaN };
    expect(paramsSchemaFor("jtc").safeParse(badRossmo).success).toBe(true);
    expect(paramsSchemaFor("rossmo").safeParse(badRossmo).success).toBe(false);

    const badJtc = { ...DEFAULT_PARAMS, jtc: { ...JTC_DEFAULTS, jtc_a: 0 } };
    expect(paramsSchemaFor("rossmo").safeParse(badJtc).success).toBe(true);
    expect(paramsSchemaFor("jtc").safeParse(badJtc).error?.issues[0].message).toBe("error_jtc_params");
    // Same bad value, but another JTC function is selected.
    expect(paramsSchemaFor("jtc").safeParse({ ...badJtc, jtcModel: "jtc_linear" }).success).toBe(true);
  });
});

describe("model selection", () => {
  it("switches family, swaps the form fields and keeps the choice after an edit", () => {
    const screen = render(<><ModelSelector disabled={false} /><ParamsForm /></>);
    const rossmo = screen.getByRole("button", { name: EN.model_family_rossmo });
    const jtc = screen.getByRole("button", { name: EN.model_family_jtc });
    expect(rossmo.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByLabelText(EN.param_f)).not.toBeNull();
    expect(screen.queryByRole("alert")).not.toBeNull();

    fireEvent.click(jtc);
    expect(jtc.getAttribute("aria-pressed")).toBe("true");
    for (const label of [EN.param_f, EN.param_g, EN.param_k, EN.param_engine_label]) {
      expect(screen.queryByLabelText(label)).toBeNull();
    }
    expect(screen.queryByRole("alert")).toBeNull();

    fireEvent.change(screen.getByLabelText(EN.jtc_function_label), { target: { value: "jtc_normal" } });
    fireEvent.change(screen.getByLabelText(/^μ — peak distance/), { target: { value: "5,5" } });
    expect(useAppStore.getState().modelFamily).toBe("jtc");
    expect(useAppStore.getState().params.jtcModel).toBe("jtc_normal");
    expect(useAppStore.getState().params.jtc.jtc_normal_mean_miles).toBe(5.5);
    expect(screen.container.textContent).toContain("8.85 km");

    // A cleared field is invalid, not zero.
    fireEvent.change(screen.getByLabelText(/^μ — peak distance/), { target: { value: "" } });
    expect(paramsSchemaFor("jtc").safeParse(useAppStore.getState().params).success).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: EN.jtc_reset_defaults }));
    expect(useAppStore.getState().params.jtc).toEqual(JTC_DEFAULTS);

    fireEvent.click(rossmo);
    expect(screen.queryByLabelText(EN.param_f)).not.toBeNull();
    expect(screen.queryByLabelText(EN.jtc_function_label)).toBeNull();
  });

  it("cannot be changed while an analysis is running", () => {
    const screen = render(<ModelSelector disabled />);
    fireEvent.click(screen.getByRole("button", { name: EN.model_family_jtc }));
    expect(useAppStore.getState().modelFamily).toBe("rossmo");
  });
});

describe("results", () => {
  const edge = { peakRaw: 1, edgeMaxRaw: 1, edgeMeanRaw: 1, edgeP95Raw: 1, edgePeakRatio: 1 };

  it("omits B when the run had none and shows it for Rossmo", () => {
    useAppStore.setState({ status: "done", result: runResult({}) });
    const screen = render(<ResultsPanel />);
    expect(screen.container.textContent).toContain("grid of 1 cells.");
    expect(screen.container.textContent).not.toContain("B =");
    act(() => useAppStore.setState({ result: runResult({ model: "rossmo", jtcParams: null, b: 0.5 }) }));
    expect(screen.container.textContent).toContain("B = 0.5000");
  });

  it("describes the run's own model and warns only for a peak on the edge", () => {
    useAppStore.setState({ status: "done", result: runResult({ boundaryDiagnostics: edge }) });
    const screen = render(<OutputTab />);
    expect(describeJtcParams("jtc_normal", runResult({}).jtcParams!)).toBe("μ = 5, σ = 4.6, A = 29.5");
    expect(screen.container.textContent).toContain(`${EN.model_jtc_normal} (μ = 5, σ = 4.6, A = 29.5)`);
    expect(screen.queryByText(EN.edge_peak_warning)).not.toBeNull();
    act(() => useAppStore.setState({ result: runResult({ boundaryDiagnostics: { ...edge, edgePeakRatio: 0.99 } }) }));
    expect(screen.queryByText(EN.edge_peak_warning)).toBeNull();
  });

  it.each([["rossmo"], ["jtc_normal"]] as const)("names %s export files after the model", (model) => {
    const names: string[] = [];
    vi.stubGlobal("URL", { createObjectURL: () => "blob:x", revokeObjectURL: () => {} });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    useAppStore.setState({ status: "done", result: runResult({ model }) });
    const screen = render(<RunBar status="done" progressFrac={1} progressStage="done" canRun onRun={() => {}} onStop={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: EN.btn_export_csv }));
    fireEvent.click(screen.getByRole("button", { name: EN.btn_export_baseline_geojson }));
    expect(names).toEqual([`${model}_ranking.csv`, `${model}_ranking.csvt`, `${model}_ranking.prj`, `${model}_baseline.geojson`]);
    click.mockRestore();
  });
});
