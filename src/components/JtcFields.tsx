"use client";

import type { UseFormRegister, UseFormSetValue } from "react-hook-form";
import { JTC_DEFAULTS, JTC_MODELS, JTC_MODEL_IDS, KM_PER_MILE, jtcFields } from "@/lib/jtcModels";
import type { ParamsFormValues } from "@/lib/paramsSchema";
import { parseLocaleFloat } from "@/lib/parseLocaleFloat";
import { useT } from "@/lib/i18n";
import { useAppStore } from "@/lib/store";

// parseLocaleFloat("") is 0, which several JTC rules accept: a blank field
// must fail validation instead of silently becoming a flat decay.
const parseField = (raw: string | number) =>
  typeof raw === "string" && raw.trim() === "" ? NaN : parseLocaleFloat(raw);

export function JtcFields({
  values,
  register,
  setValue,
  inputClass,
}: {
  values: ParamsFormValues;
  register: UseFormRegister<ParamsFormValues>;
  setValue: UseFormSetValue<ParamsFormValues>;
  inputClass: string;
}) {
  const t = useT();
  const lang = useAppStore((s) => s.lang);
  const model = values.jtcModel;
  const fields = jtcFields(model);

  return (
    <div className="col-span-2 grid grid-cols-2 gap-4 border-b border-border pb-4">
      <label className="col-span-2 flex flex-col gap-1">
        {t("jtc_function_label")}
        <select className={inputClass} {...register("jtcModel")}>
          {JTC_MODEL_IDS.map((id) => (
            <option key={id} value={id}>
              {t(`model_${id}`)}
            </option>
          ))}
        </select>
      </label>
      <div className="col-span-2 flex flex-col gap-1">
        <code className="overflow-x-auto rounded-lg bg-background px-3 py-2 font-mono text-xs">
          {JTC_MODELS[model].formula}
        </code>
        <p className="text-xs text-foreground-muted">{t(`help_${model}`)}</p>
      </div>
      {fields.map(({ key, miles }) => (
        <label key={key} className="flex flex-col gap-1">
          {t(`param_${key}`)}
          {/* inputMode "text": decimal keypads on phones often lack the minus
              sign, which the signed decay parameters need. */}
          <input
            type="text"
            inputMode={JTC_DEFAULTS[key] < 0 ? "text" : "decimal"}
            className={inputClass}
            {...register(`jtc.${key}`, { setValueAs: parseField })}
          />
          {miles && Number.isFinite(values.jtc[key]) && (
            <span className="text-xs text-foreground-muted">
              ≈ {(values.jtc[key] * KM_PER_MILE).toLocaleString(lang, { maximumFractionDigits: 2 })} km
            </span>
          )}
        </label>
      ))}
      {model === "jtc_lognormal" && (
        <p role="note" className="col-span-2 rounded-lg border border-amber-600 bg-amber-50 px-3 py-2 dark:border-amber-400 dark:bg-amber-950/30">
          {t("jtc_lognormal_warning")}
        </p>
      )}
      <p className="col-span-2 text-xs text-foreground-muted">{t("jtc_defaults_note")}</p>
      <div className="col-span-2">
        <button
          type="button"
          onClick={() => fields.forEach(({ key }) => setValue(`jtc.${key}`, JTC_DEFAULTS[key]))}
          className="cursor-pointer rounded-full border border-border px-4 py-1.5 text-sm transition duration-150 hover:bg-accent hover:text-accent-foreground active:scale-95"
        >
          {t("jtc_reset_defaults")}
        </button>
      </div>
    </div>
  );
}
