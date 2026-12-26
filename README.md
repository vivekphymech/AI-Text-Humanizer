# Cadence

Cadence is a Next.js, React, and TypeScript writing studio for inspecting stiff or formulaic blog drafts, rewriting them into cleaner prose, and comparing the before-and-after stylometry score with an inline word-level diff.

It runs completely locally with zero database or external API keys required.

## Why it's structured this way

- **Pure domain engine (`src/lib/`)**: Linguistic scoring, phrase replacement, protected-span masking, and LCS diffing have zero React imports and are tested directly with Vitest.
- **Validated API boundary (`src/app/api/`)**: `POST /api/analyze` and `POST /api/rewrite` share Zod schemas (`src/lib/validation/schemas.ts`) for strict request validation and predictable error responses.
- **Swappable provider interface (`src/lib/rewrite/provider.ts`)**: Currently uses `localHeuristicProvider` (deterministic multi-stage rules). Adding an external LLM provider later only requires implementing `RewriteProvider`.
- **Storage without SQL (`src/lib/storage/history-repository.ts`)**: Revision history is persisted through a `HistoryRepository` interface backed by `localStorage`. Moving to Postgres or SQLite later only requires replacing that adapter.
- **Tactile neumorphic UI (Vanilla CSS Modules)**: Built with warm limestone light-mode and matte graphite dark-mode surfaces, subtle layered depth, hairline boundaries for contrast accessibility, and zero neon or modal clutter.

## Scoring model

Naturalness (0–100) combines five weighted signals:

| Signal | Weight | Details |
| --- | --- | --- |
| Phrase originality | 34% | Penalizes formulaic openers, clichés, stiff transitions, filler lead-ins, and template sign-offs per 100 words |
| Sentence cadence | 24% | Measures burstiness (standard deviation / mean sentence length) |
| Voice & directness | 18% | Rewards natural contractions and active voice over passive-heavy sentences |
| Word variety | 14% | 42-word moving-average type-token ratio (MATTR) |
| Opener variety | 10% | Flags repeated sentence starters within nearby lines |

> Note: Scores are transparent heuristic estimates of prose rhythm and phrasing, not a guarantee against third-party AI detectors.

## Project layout

```text
src/
├── app/
│   ├── api/            # /api/analyze, /api/rewrite, /api/health
│   ├── methodology/    # Transparent scoring & architecture reference page
│   ├── globals.css     # Design tokens, light/dark themes, accessibility rules
│   ├── layout.tsx      # Root layout with Newsreader, Plus Jakarta Sans, JetBrains Mono
│   └── page.tsx        # Studio entry point
├── components/
│   ├── layout/         # TopBar masthead
│   ├── studio/         # ControlBar, EditorPane, OutputPane, ScorePanel, HistoryDrawer
│   └── ui/             # ScoreGauge, SegmentedControl
├── hooks/              # useTheme, useDraftHistory
├── lib/
│   ├── analysis/       # Tokenizer, pattern dictionary, weighted scorer
│   ├── rewrite/        # Protected spans, phrase rules, contractions, rhythm, LCS diff, provider
│   ├── samples/        # Built-in sample drafts
│   ├── storage/        # HistoryRepository + localStorage adapter
│   ├── utils/          # Small formatting helpers
│   └── validation/     # Shared Zod schemas
└── types/              # Shared TypeScript interfaces
tests/                  # Vitest unit suites for analysis & rewrite engines
```

## Getting started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Checks

```bash
npm test         # Run Vitest unit tests
npm run typecheck # Run TypeScript strict checks
npm run lint     # Run ESLint
npm run build    # Verify production build
```
