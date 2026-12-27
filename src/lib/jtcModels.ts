// Single table behind the JTC form, its validation and its defaults. Field
// names, defaults and rules are those of public/py/core/jtc.py, so the values
// cross into Python without a mapping step.

export type FieldRule = "positive" | "nonNegative" | "nonPositive" | "finite";

export const JTC_DEFAULTS = {
  jtc_a: 1.89,
  jtc_b_per_mile: 0.06,
  jtc_normal_mean_miles: 4.2,
  jtc_normal_sd_miles: 4.6,
  jtc_normal_coefficient: 29.5,
  jtc_truncated_peak: 13.8,
  jtc_truncated_peak_distance_miles: 0.4,
  jtc_truncated_exponent_per_mile: -0.2,
  jtc_lognormal_mean: 4.2,
  jtc_lognormal_sd: 4.6,
  jtc_lognormal_coefficient: 8.6,
  jtc_linear_intercept: 1.9,
  jtc_linear_slope_per_mile: -0.06,
};

export type JtcField = keyof typeof JTC_DEFAULTS;
export type JtcParams = Record<JtcField, number>;

interface JtcFieldDef {
  key: JtcField;
  symbol: string;
  rule: FieldRule;
  // Set only for real distances: the form then shows the km equivalent.
  miles?: true;
}

export const JTC_MODELS = {
  jtc_negative_exponential: {
    formula: "f(d) = A · exp(−b·d)",
    fields: [
      { key: "jtc_a", symbol: "A", rule: "positive" },
      { key: "jtc_b_per_mile", symbol: "b", rule: "nonNegative" },
    ],
  },
  jtc_normal: {
    formula: "f(d) = A / (σ·√(2π)) · exp(−0.5·((d − μ)/σ)²)",
    fields: [
      { key: "jtc_normal_mean_miles", symbol: "μ", rule: "nonNegative", miles: true },
      { key: "jtc_normal_sd_miles", symbol: "σ", rule: "positive", miles: true },
      { key: "jtc_normal_coefficient", symbol: "A", rule: "positive" },
    ],
  },
  jtc_truncated_negative_exponential: {
    formula: "f(d) = P·d/dp  (d ≤ dp);  P · exp(C·(d − dp))  (d > dp)",
    fields: [
      { key: "jtc_truncated_peak", symbol: "P", rule: "positive" },
      { key: "jtc_truncated_peak_distance_miles", symbol: "dp", rule: "positive", miles: true },
      { key: "jtc_truncated_exponent_per_mile", symbol: "C", rule: "nonPositive" },
    ],
  },
  jtc_lognormal: {
    formula: "f(d) = A / (d²·σ·√(2π)) · exp(−(ln(d²) − μ)² / (2σ²))",
    fields: [
      { key: "jtc_lognormal_mean", symbol: "μ", rule: "finite" },
      { key: "jtc_lognormal_sd", symbol: "σ", rule: "positive" },
      { key: "jtc_lognormal_coefficient", symbol: "A", rule: "positive" },
    ],
  },
  jtc_linear: {
    formula: "f(d) = max(0, I + m·d)",
    fields: [
      { key: "jtc_linear_intercept", symbol: "I", rule: "positive" },
      { key: "jtc_linear_slope_per_mile", symbol: "m", rule: "nonPositive" },
    ],
  },
} satisfies Record<string, { formula: string; fields: JtcFieldDef[] }>;

export type JtcModel = keyof typeof JTC_MODELS;
export type ModelFamily = "rossmo" | "jtc";
export type ModelId = "rossmo" | JtcModel;

export const JTC_MODEL_IDS = Object.keys(JTC_MODELS) as JtcModel[];

export function jtcFields(model: JtcModel): JtcFieldDef[] {
  return JTC_MODELS[model].fields;
}

export const KM_PER_MILE = 1.609344;

const RULES: Record<FieldRule, (v: number) => boolean> = {
  positive: (v) => v > 0,
  nonNegative: (v) => v >= 0,
  nonPositive: (v) => v <= 0,
  finite: () => true,
};

/** Checks only the selected model's fields, so a leftover invalid value typed
 * for another model never blocks a run. */
export function jtcParamsValid(model: JtcModel, params: JtcParams): boolean {
  return jtcFields(model).every(({ key, rule }) => Number.isFinite(params[key]) && RULES[rule](params[key]));
}

/** "μ = 4.2, σ = 4.6, A = 29.5" for the parameters a run actually used. */
export function describeJtcParams(model: JtcModel, params: Partial<JtcParams>): string {
  return jtcFields(model)
    .map(({ key, symbol }) => `${symbol} = ${params[key]}`)
    .join(", ");
}
