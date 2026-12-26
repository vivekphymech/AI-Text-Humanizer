"use client";

import { useCallback, useEffect, useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { useDraftHistory } from "@/hooks/useDraftHistory";
import { DEFAULT_REWRITE_OPTIONS } from "@/lib/rewrite";
import { SAMPLE_DRAFTS } from "@/lib/samples/drafts";
import type {
  AnalysisResult,
  HealthStatus,
  HistoryEntry,
  RewriteOptions,
  RewriteResult,
} from "@/types/editor";
import { ControlBar } from "./ControlBar";
import { EditorPane } from "./EditorPane";
import { HistoryDrawer } from "./HistoryDrawer";
import { OutputPane, type OutputTab } from "./OutputPane";
import { ScorePanel } from "./ScorePanel";
import styles from "./StudioWorkspace.module.css";

interface StudioWorkspaceProps {
  initialResult: RewriteResult;
}

export function StudioWorkspace({ initialResult }: StudioWorkspaceProps) {
  const [sourceText, setSourceText] = useState(initialResult.originalText);
  const [options, setOptions] = useState<RewriteOptions>(DEFAULT_REWRITE_OPTIONS);
  const [liveAnalysis, setLiveAnalysis] = useState<AnalysisResult | null>(
    initialResult.before,
  );
  const [result, setResult] = useState<RewriteResult | null>(initialResult);
  const [activeTab, setActiveTab] = useState<OutputTab>("clean");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [openRouterConfigured, setOpenRouterConfigured] = useState(false);
  const [openRouterModel, setOpenRouterModel] = useState("google/gemini-2.5-flash");

  const { entries, saveResult, removeEntry, clearHistory } = useDraftHistory();

  const activeSampleId =
    SAMPLE_DRAFTS.find((sample) => sample.text === sourceText)?.id ?? null;

  // Check once on mount whether OPENROUTER_API_KEY is configured on Netlify/server
  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => (res.ok ? (res.json() as Promise<HealthStatus>) : null))
      .then((data) => {
        if (!active || !data) return;
        setOpenRouterConfigured(Boolean(data.openRouterConfigured));
        if (data.openRouterModel) {
          setOpenRouterModel(data.openRouterModel);
        }
      })
      .catch(() => {
        // Ignore transient health check failure
      });
    return () => {
      active = false;
    };
  }, []);

  // Debounced live analysis so the user gets immediate feedback while typing
  useEffect(() => {
    const trimmed = sourceText.trim();
    if (!trimmed) return;
    if (trimmed === initialResult.originalText) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed }),
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as AnalysisResult;
        setLiveAnalysis(data);
      } catch {
        // Ignore aborted requests during fast typing
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [sourceText, initialResult.originalText]);

  const runRewrite = useCallback(
    async (textOverride?: string, optionsOverride?: RewriteOptions, recordHistory = true) => {
      const targetText = (textOverride ?? sourceText).trim();
      const targetOptions = optionsOverride ?? options;

      if (!targetText) {
        setErrorMessage("Paste some text before refining.");
        return;
      }

      setIsProcessing(true);
      setErrorMessage(null);

      try {
        const response = await fetch("/api/rewrite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: targetText, options: targetOptions }),
        });

        const payload = await response.json();
        if (!response.ok) {
          setErrorMessage(payload.error ?? "Could not process this draft.");
          return;
        }

        const rewriteData = payload as RewriteResult;
        setResult(rewriteData);
        setLiveAnalysis(rewriteData.before);
        if (recordHistory) {
          saveResult(rewriteData);
        }
      } catch {
        setErrorMessage("Network error while reaching the rewrite endpoint.");
      } finally {
        setIsProcessing(false);
      }
    },
    [options, saveResult, sourceText],
  );

  const handleLoadSample = (text: string) => {
    setSourceText(text);
    setErrorMessage(null);
    setResult(null);
    setActiveTab("clean");
    void runRewrite(text, options, false);
  };

  const handleRestoreEntry = (entry: HistoryEntry) => {
    const mergedOptions: RewriteOptions = {
      ...DEFAULT_REWRITE_OPTIONS,
      ...entry.options,
    };
    setSourceText(entry.originalText);
    setOptions(mergedOptions);
    setHistoryOpen(false);
    setErrorMessage(null);
    void runRewrite(entry.originalText, mergedOptions, false);
  };

  const handleClear = () => {
    setSourceText("");
    setResult(null);
    setLiveAnalysis(null);
    setErrorMessage(null);
  };

  return (
    <div className={styles.shell}>
      <TopBar
        historyCount={entries.length}
        onToggleHistory={() => setHistoryOpen((prev) => !prev)}
      />

      <main className={styles.main}>
        <header className={styles.intro}>
          <div className={styles.introText}>
            <h1 className={styles.headline}>Refine stiff drafts into natural prose.</h1>
            <p className={styles.lead}>
              Iterative multi-pass rewriting with meaning-preservation guards, natural rhythm
              tuning, and optional OpenRouter LLM paraphrasing — Netlify &amp; Vercel ready.
            </p>
          </div>
          <div className={styles.shortcutHint}>
            Press <kbd className={styles.kbd}>Ctrl</kbd>+<kbd className={styles.kbd}>Enter</kbd> to
            refine
          </div>
        </header>

        <ControlBar
          options={options}
          onChange={setOptions}
          onLoadSample={handleLoadSample}
          activeSampleId={activeSampleId}
          openRouterConfigured={openRouterConfigured}
          openRouterModel={openRouterModel}
        />

        <div className={styles.workbench}>
          <EditorPane
            value={sourceText}
            onChange={(next) => {
              setSourceText(next);
              if (!next.trim()) {
                setLiveAnalysis(null);
              }
              if (errorMessage) setErrorMessage(null);
            }}
            onSubmit={() => void runRewrite()}
            onClear={handleClear}
            isProcessing={isProcessing}
            liveAnalysis={liveAnalysis}
            errorMessage={errorMessage}
          />

          <OutputPane
            result={result}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onRunAgain={() => void runRewrite()}
            isProcessing={isProcessing}
          />
        </div>

        <ScorePanel result={result} liveAnalysis={liveAnalysis} />
      </main>

      <footer className={styles.footer}>
        <span>Cadence — iterative stylometry &amp; OpenRouter-ready rewrite studio</span>
        <span>Built with Next.js, React, TypeScript &amp; Zod</span>
      </footer>

      <HistoryDrawer
        open={historyOpen}
        entries={entries}
        onClose={() => setHistoryOpen(false)}
        onRestore={handleRestoreEntry}
        onRemove={removeEntry}
        onClearAll={clearHistory}
      />
    </div>
  );
}
