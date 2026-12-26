"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Cpu, Sparkles } from "lucide-react";
import { SegmentedControl, type SegmentedOption } from "@/components/ui/SegmentedControl";
import { SAMPLE_DRAFTS } from "@/lib/samples/drafts";
import { cn } from "@/lib/utils/cn";
import type {
  EngineMode,
  HumanQuirksLevel,
  RewriteOptions,
  RewriteStrength,
  TonePreset,
} from "@/types/editor";
import styles from "./ControlBar.module.css";

interface ControlBarProps {
  options: RewriteOptions;
  onChange: (next: RewriteOptions) => void;
  onLoadSample: (text: string) => void;
  activeSampleId?: string | null;
  openRouterConfigured: boolean;
  openRouterModel: string;
}

const TONE_OPTIONS: ReadonlyArray<SegmentedOption<TonePreset>> = [
  { value: "editorial", label: "Editorial", description: "Balanced, clear blog prose" },
  { value: "conversational", label: "Conversational", description: "Warm, approachable voice" },
  { value: "technical", label: "Technical", description: "Crisp, precise developer tone" },
  { value: "concise", label: "Concise", description: "Trimmed, direct phrasing" },
];

const STRENGTH_OPTIONS: ReadonlyArray<SegmentedOption<RewriteStrength>> = [
  { value: "light", label: "Light", description: "Fix the loudest clichés only" },
  { value: "balanced", label: "Balanced", description: "Editorial cleanup plus rhythm" },
  { value: "deep", label: "Deep", description: "Tighter voice and stronger pacing" },
];

const QUIRKS_OPTIONS: ReadonlyArray<SegmentedOption<HumanQuirksLevel>> = [
  { value: "off", label: "Off", description: "Polished, formal rhythm" },
  { value: "natural", label: "Natural", description: "Subtle conjunction openers & beats" },
  { value: "bold", label: "Bold", description: "Stronger human asymmetry" },
];

const ENGINE_OPTIONS: ReadonlyArray<SegmentedOption<EngineMode>> = [
  { value: "auto", label: "Auto", description: "Use OpenRouter if configured, else local" },
  { value: "local", label: "Local", description: "Zero-cost deterministic iterative engine" },
  { value: "openrouter", label: "OpenRouter", description: "LLM paraphrasing via OPENROUTER_API_KEY" },
];

const PASS_COUNTS = [1, 2, 3, 4] as const;

interface ToggleChipProps {
  id: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleChip({ id, label, checked, onToggle }: ToggleChipProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={cn(styles.toggleChip, checked && styles.toggleChipOn)}
    >
      <span className={styles.toggleCheck} aria-hidden="true">
        {checked && <Check size={12} strokeWidth={2.6} />}
      </span>
      <span>{label}</span>
    </button>
  );
}

export function ControlBar({
  options,
  onChange,
  onLoadSample,
  activeSampleId,
  openRouterConfigured,
  openRouterModel,
}: ControlBarProps) {
  const [voiceOpen, setVoiceOpen] = useState(false);

  const update = <K extends keyof RewriteOptions>(key: K, value: RewriteOptions[K]) => {
    onChange({ ...options, [key]: value });
  };

  return (
    <section className={styles.bar} aria-label="Rewrite settings">
      <div className={styles.primaryControls}>
        <SegmentedControl
          label="Voice tone"
          options={TONE_OPTIONS}
          value={options.tone}
          onChange={(tone) => update("tone", tone)}
        />
        <SegmentedControl
          label="Edit depth"
          options={STRENGTH_OPTIONS}
          value={options.strength}
          onChange={(strength) => update("strength", strength)}
        />
        <SegmentedControl
          label="Human quirks"
          options={QUIRKS_OPTIONS}
          value={options.quirks}
          onChange={(quirks) => update("quirks", quirks)}
        />
      </div>

      <div className={styles.engineRow}>
        <div className={styles.engineGroup}>
          <SegmentedControl
            label="Engine"
            options={ENGINE_OPTIONS}
            value={options.engine}
            onChange={(engine) => update("engine", engine)}
          />
          <span
            className={cn(
              styles.engineBadge,
              openRouterConfigured ? styles.engineReady : styles.engineLocal,
            )}
            title={
              openRouterConfigured
                ? `Model: ${openRouterModel}`
                : "Set OPENROUTER_API_KEY in Netlify or .env.local to enable LLM rewriting"
            }
          >
            {openRouterConfigured ? (
              <>
                <Sparkles size={12} strokeWidth={2.2} aria-hidden="true" />
                <span>Key ready ({openRouterModel.split("/").pop()})</span>
              </>
            ) : (
              <>
                <Cpu size={12} strokeWidth={2.1} aria-hidden="true" />
                <span>Local iterative mode</span>
              </>
            )}
          </span>
        </div>

        <div className={styles.passesGroup} role="group" aria-label="Max retry passes">
          <span className={styles.groupLabel}>Max passes</span>
          <div className={styles.passButtons}>
            {PASS_COUNTS.map((count) => (
              <button
                key={count}
                id={`max-passes-${count}`}
                type="button"
                aria-pressed={options.maxPasses === count}
                onClick={() => update("maxPasses", count)}
                className={cn(
                  styles.passBtn,
                  options.maxPasses === count && styles.passBtnActive,
                )}
              >
                {count}×
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.secondaryRow}>
        <div className={styles.toggles} role="group" aria-label="Rewrite options">
          <span className={styles.groupLabel}>Guards</span>
          <ToggleChip
            id="toggle-contractions"
            label="Contractions"
            checked={options.useContractions}
            onToggle={() => update("useContractions", !options.useContractions)}
          />
          <ToggleChip
            id="toggle-rhythm"
            label="Vary rhythm"
            checked={options.varyRhythm}
            onToggle={() => update("varyRhythm", !options.varyRhythm)}
          />
          <ToggleChip
            id="toggle-protect-code"
            label="Lock code, URLs & numbers"
            checked={options.preserveCodeAndUrls}
            onToggle={() => update("preserveCodeAndUrls", !options.preserveCodeAndUrls)}
          />
          <button
            type="button"
            id="toggle-voice-sample"
            aria-expanded={voiceOpen}
            onClick={() => setVoiceOpen((prev) => !prev)}
            className={cn(
              styles.voiceToggle,
              Boolean(options.voiceSample?.trim()) && styles.voiceToggleFilled,
            )}
          >
            <span>My voice sample</span>
            {voiceOpen ? (
              <ChevronUp size={13} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <ChevronDown size={13} strokeWidth={2.2} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className={styles.samples} role="group" aria-label="Load sample draft">
          <span className={styles.groupLabel}>Try sample</span>
          <div className={styles.sampleButtons}>
            {SAMPLE_DRAFTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                id={`sample-${sample.id}`}
                title={sample.description}
                onClick={() => onLoadSample(sample.text)}
                className={cn(
                  styles.sampleButton,
                  activeSampleId === sample.id && styles.sampleButtonActive,
                )}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {voiceOpen && (
        <div className={styles.voiceDrawer}>
          <label htmlFor="voice-sample-input" className={styles.voiceLabel}>
            Paste 1–2 paragraphs of your own writing so OpenRouter mirrors your cadence &amp; word
            choice (ignored in pure local mode).
          </label>
          <textarea
            id="voice-sample-input"
            value={options.voiceSample ?? ""}
            onChange={(e) => update("voiceSample", e.target.value)}
            placeholder="Example: Most teams spend too long debating architecture before shipping a single page. Start small, watch where users actually get stuck, and fix that first."
            rows={3}
            maxLength={3000}
            className={styles.voiceTextarea}
          />
        </div>
      )}
    </section>
  );
}
