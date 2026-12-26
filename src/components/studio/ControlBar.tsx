"use client";

import { Check } from "lucide-react";
import { SegmentedControl, type SegmentedOption } from "@/components/ui/SegmentedControl";
import { SAMPLE_DRAFTS } from "@/lib/samples/drafts";
import { cn } from "@/lib/utils/cn";
import type { RewriteOptions, RewriteStrength, TonePreset } from "@/types/editor";
import styles from "./ControlBar.module.css";

interface ControlBarProps {
  options: RewriteOptions;
  onChange: (next: RewriteOptions) => void;
  onLoadSample: (text: string) => void;
  activeSampleId?: string | null;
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
}: ControlBarProps) {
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
      </div>

      <div className={styles.secondaryRow}>
        <div className={styles.toggles} role="group" aria-label="Rewrite options">
          <span className={styles.groupLabel}>Passes</span>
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
            label="Lock code & URLs"
            checked={options.preserveCodeAndUrls}
            onToggle={() => update("preserveCodeAndUrls", !options.preserveCodeAndUrls)}
          />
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
    </section>
  );
}
