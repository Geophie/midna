"use client";

import { IoCloudUploadOutline, IoSettingsOutline, IoLayersOutline, IoBarChartOutline, IoHelpCircleOutline } from "react-icons/io5";

import * as Comlink from "comlink";
import { useCallback, useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { ModelSelector } from "@/components/ModelSelector";
import { RunBar } from "@/components/RunBar";
import { InputTab } from "@/components/tabs/InputTab";
import { ParametriTab } from "@/components/tabs/ParametriTab";
import { LayersTab } from "@/components/tabs/LayersTab";
import { OutputTab } from "@/components/tabs/OutputTab";
import { HelpTab } from "@/components/tabs/HelpTab";
import type { TabDef } from "@/components/ui/TabNav";
import { getPyodideApi } from "@/lib/pyodideClient";
import { paramsSchemaFor } from "@/lib/paramsSchema";
import { validateEnvWeights } from "@/lib/validateEnvWeights";
import { useT } from "@/lib/i18n";
import { useAppStore } from "@/lib/store";
import { MapPanel } from "@/components/MapPanel/MapPanel";
import { startLongTaskObserver } from "@/lib/longTaskObserver";
import { getPayload } from "@/lib/binaryPayloadStore";

export default function Home() {
  useEffect(() => {
    startLongTaskObserver();
  }, []);

  const t = useT();
  const TABS: TabDef[] = [
    { id: "input", label: t("tab_input"), icon: <IoCloudUploadOutline /> },
    { id: "parametri", label: t("tab_params"), icon: <IoSettingsOutline /> },
    { id: "layers", label: t("tab_layers"), icon: <IoLayersOutline /> },
    { id: "output", label: t("tab_output"), icon: <IoBarChartOutline /> },
    { id: "help", label: t("tab_help"), icon: <IoHelpCircleOutline /> },
  ];

  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const csvText = useAppStore((s) => s.csvText);
  const modelFamily = useAppStore((s) => s.modelFamily);
  const params = useAppStore((s) => s.params);
  const layers = useAppStore((s) => s.layers);
  const anchorFileName = useAppStore((s) => s.anchorFileName);
  const anchorFileBytes = useAppStore((s) => s.anchorFileBytes);
  const gridFileName = useAppStore((s) => s.gridFileName);
  const gridFileBytes = useAppStore((s) => s.gridFileBytes);
  const status = useAppStore((s) => s.status);
  const progressFrac = useAppStore((s) => s.progressFrac);
  const progressStage = useAppStore((s) => s.progressStage);
  const setStatus = useAppStore((s) => s.setStatus);
  const setProgress = useAppStore((s) => s.setProgress);
  const appendLog = useAppStore((s) => s.appendLog);
  const setResult = useAppStore((s) => s.setResult);
  const setCancelled = useAppStore((s) => s.setCancelled);
  const setError = useAppStore((s) => s.setError);
  const reset = useAppStore((s) => s.reset);
  const mapPanelVisible = useAppStore((s) => s.mapPanelVisible);
  const setMapPanelVisible = useAppStore((s) => s.setMapPanelVisible);

  const isBusy = status === "running" || status === "loading-engine" || status === "cancelling";
  const canRun = Boolean(csvText) && !isBusy;

  const handleRun = useCallback(async () => {
    if (!csvText) return;

    const parsedParams = paramsSchemaFor(modelFamily).safeParse(params);
    if (!parsedParams.success) {
      const code = parsedParams.error.issues[0]?.message ?? "";
      alert(t(code));
      return;
    }

    const validLayers = layers
      .map((l) => (l.layer.type === "dem" ? { ...l.layer, fileBytes: getPayload(l.id) } : l.layer))
      .filter((l) => l.enabled && (l.type === "dem" ? l.fileBytes.length > 0 : l.files.length > 0));

    // Structural check before booting Pyodide: every environmental weight must
    // be a finite number >= 0 and every DEM threshold a finite number, with the
    // whole threshold sequence strictly increasing (rejects missing / blank /
    // non-numeric / NaN / ±Infinity / negative weights / out-of-order
    // thresholds). pipeline._validate_env_layers repeats the same checks in Python.
    const weightErrorKey = validateEnvWeights(validLayers);
    if (weightErrorKey) {
      alert(t(weightErrorKey));
      return;
    }

    reset();
    setStatus("loading-engine");

    const api = getPyodideApi();
    try {
      const onProgress = Comlink.proxy((frac: number, stage: string) => {
        setStatus("running");
        setProgress(frac, stage);
        appendLog(stage, frac);
      });

      console.log("[run] params", params);
      console.log("[run] layers", validLayers);

      const anchorValid =
        params.anchorLat !== null &&
        params.anchorLon !== null &&
        params.anchorLat >= -90 &&
        params.anchorLat <= 90 &&
        params.anchorLon >= -180 &&
        params.anchorLon <= 180;

      const outcome = await api.runAnalysis(
        {
          crimesCsvText: csvText,
          latCol: params.latCol,
          lonCol: params.lonCol,
          inputCrs: params.inputCrs,
          analysisCrs: params.analysisCrs,
          cellsX: params.cellsX,
          cellsY: params.cellsY,
          aoiPaddingPct: params.aoiPaddingPct,
          model: modelFamily === "jtc" ? params.jtcModel : "rossmo",
          jtc: params.jtc,
          f: params.f,
          g: params.g,
          k: params.k,
          bAuto: params.bAuto,
          bValue: params.bValue,
          engine: params.engine,
          useOutliers: params.useOutliers,
          outlierThresholdMultiplier: params.outlierThresholdMultiplier,
          useNormalize: params.useNormalize,
          useGini: params.useGini,
          anchorMode: params.anchorMode,
          anchorFileName: anchorFileName ?? "",
          anchorFileBytes: anchorFileBytes ?? new Uint8Array(),
          anchorLat: anchorValid ? params.anchorLat : null,
          anchorLon: anchorValid ? params.anchorLon : null,
          gridFileName: gridFileName ?? "",
          gridFileBytes: gridFileBytes ?? new Uint8Array(),
          layers: validLayers,
        },
        onProgress
      );
      if (outcome.status === "cancelled") {
        setCancelled();
      } else {
        setResult(outcome, params.analysisCrs);
      }
    } catch (err) {
      // Python errors arrive as a whole traceback; when the last line is one of
      // the pipeline's own error keys, keep just the key so it gets translated.
      const message = err instanceof Error ? err.message : String(err);
      setError(message.match(/ValueError: (error_\w+)\s*$/)?.[1] ?? message);
    }
  }, [
    csvText,
    modelFamily,
    params,
    layers,
    anchorFileName,
    anchorFileBytes,
    gridFileName,
    gridFileBytes,
    reset,
    setStatus,
    setProgress,
    appendLog,
    setResult,
    setCancelled,
    setError,
    t,
  ]);

  const handleStop = useCallback(async () => {
    setStatus("cancelling");
    const api = getPyodideApi();
    await api.requestCancel();
  }, [setStatus]);

  return (
    <AppShell
      tabs={TABS}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as typeof activeTab)}
      mapPanelVisible={mapPanelVisible}
      onMapPanelVisibleChange={setMapPanelVisible}
      mapPanel={<MapPanel />}
    >
      <ModelSelector disabled={isBusy} />
      <RunBar
        status={status}
        progressFrac={progressFrac}
        progressStage={progressStage}
        canRun={canRun}
        onRun={handleRun}
        onStop={handleStop}
      />
      {activeTab === "input" && <InputTab />}
      {activeTab === "parametri" && <ParametriTab />}
      {activeTab === "layers" && <LayersTab />}
      {activeTab === "output" && <OutputTab />}
      {activeTab === "help" && <HelpTab />}
    </AppShell>
  );
}
