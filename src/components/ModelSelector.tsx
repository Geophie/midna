"use client";

import { Card } from "@/components/ui/Card";
import type { ModelFamily } from "@/lib/jtcModels";
import { useT } from "@/lib/i18n";
import { useAppStore } from "@/lib/store";

const FAMILIES: ModelFamily[] = ["rossmo", "jtc"];

export function ModelSelector({ disabled }: { disabled: boolean }) {
  const t = useT();
  const family = useAppStore((s) => s.modelFamily);
  const setFamily = useAppStore((s) => s.setModelFamily);
  const jtcModel = useAppStore((s) => s.params.jtcModel);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  return (
    // No side padding and no column gap: justify-evenly then makes the space
    // between the buttons equal to the space on either side of them.
    <Card className="mb-6 flex flex-col gap-3 px-0">
      <div role="group" aria-label={t("model_selector_label")} className="flex flex-wrap justify-evenly gap-y-3">
        {FAMILIES.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={family === f}
            disabled={disabled}
            onClick={() => setFamily(f)}
            className={`cursor-pointer rounded-full border px-3 py-2.5 sm:px-6 text-sm font-medium transition duration-150 active:scale-95 disabled:cursor-default disabled:opacity-40 disabled:active:scale-100 ${
              family === f
                ? "border-accent bg-accent text-accent-foreground"
                : // Not a filled hover: both buttons would look selected.
                  "border-border text-foreground-muted enabled:hover:border-accent enabled:hover:text-foreground"
            }`}
          >
            {t(`model_family_${f}`)}
          </button>
        ))}
      </div>
      {family === "jtc" && (
        <p className="px-5 text-sm text-foreground-muted">
          {t("model_selector_function", { name: t(`model_${jtcModel}`) })}{" "}
          <button
            type="button"
            onClick={() => setActiveTab("parametri")}
            className="cursor-pointer font-medium text-accent underline-offset-2 transition duration-150 hover:underline active:scale-95"
          >
            {t("model_selector_change")}
          </button>
        </p>
      )}
    </Card>
  );
}
