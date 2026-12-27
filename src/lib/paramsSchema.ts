import { z } from "zod";
import { JTC_MODEL_IDS, jtcParamsValid, type JtcParams, type ModelFamily } from "@/lib/jtcModels";

const commonSchema = z.object({
  latCol: z.string().min(1, "error_csv_columns"),
  lonCol: z.string().min(1, "error_csv_columns"),
  inputCrs: z.string().min(1, "error_invalid_crs"),
  analysisCrs: z.string().min(1, "error_invalid_crs"),
  cellsX: z.number().int().positive("error_grid_cells_positive"),
  cellsY: z.number().int().positive("error_grid_cells_positive"),
  // AOI padding control (percentage per side).
  aoiPaddingPct: z.number().min(0, "error_grid_cells_positive").max(500, "error_grid_cells_positive"),
  useOutliers: z.boolean(),
  outlierThresholdMultiplier: z.number().positive("error_hub_dist_threshold"),
  useNormalize: z.boolean(),
  useGini: z.boolean(),
});

export const rossmoSchema = commonSchema
  .extend({
    f: z.number().positive("error_rossmo_params"),
    g: z.number().positive("error_rossmo_params"),
    k: z.number().positive("error_rossmo_params"),
    bAuto: z.boolean(),
    bValue: z.number(),
    engine: z.enum(["numpy", "loop"]),
  })
  .refine((data) => data.bAuto || data.bValue > 0, {
    message: "error_rossmo_params",
    path: ["bValue"],
  });

export const jtcSchema = commonSchema
  .extend({
    jtcModel: z.enum(JTC_MODEL_IDS),
    jtc: z.custom<JtcParams>(),
  })
  .refine((data) => jtcParamsValid(data.jtcModel, data.jtc), {
    message: "error_jtc_params",
    path: ["jtc"],
  });

/** Each family validates only its own fields: the other family's are hidden
 * in the form, so an invalid value there could not be found or fixed. */
export function paramsSchemaFor(family: ModelFamily) {
  return family === "jtc" ? jtcSchema : rossmoSchema;
}

export type ParamsFormValues = z.infer<typeof rossmoSchema> & z.infer<typeof jtcSchema>;
