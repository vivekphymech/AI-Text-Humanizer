# Cadence (AI Text Humanizer)

A Next.js writing studio for cleaning up stiff, robotic blog drafts. It flags repetitive AI-style phrasing, scores sentence rhythm, runs a multi-pass rewrite loop, and shows a word-by-word diff before you copy anything out.

Works out of the box with zero API keys (local rule-based engine). If you add an `OPENROUTER_API_KEY` on Netlify or in `.env.local`, it switches to real paragraph-level LLM paraphrasing with feedback-guided retries.

## What it does

- **Iterative rewrite loop (1–4 passes):** Splits your draft into paragraphs and retries only the weak ones. Good paragraphs stay untouched.
- **OpenRouter support (optional):** Uses plain `fetch()` calls (no heavy SDK, no GPU, runs fine on Netlify/Vercel serverless functions). Pass 1 generates two candidates and picks the better one; later passes feed the scorer's exact complaints back to the model. If OpenRouter fails or has no key, it falls back to the local engine automatically.
- **Meaning & fact guard:** Locks code blocks, inline code, URLs, quoted text, dollar amounts, percentages, version numbers, and years before rewriting. After each pass, it checks keyword overlap, length ratio, and locked facts—if a pass drops facts or drifts too far, it rolls back to the previous best version.
- **Human rhythm & quirks:** Breaks up AI sentence templates (`not just X, it's Y`, `not only ... but also`, rule-of-three padding, stock openers) and mixes short punchy sentences with longer ones. No fake typos, broken grammar, or invisible Unicode tricks.
- **My voice sample:** Paste 1–2 paragraphs of your own writing so OpenRouter mirrors your cadence instead of generic prose.
- **Loop log & diff view:** Inspect the original vs. revised text word-by-word, see every flagged phrase, and check the pass-by-pass score/meaning breakdown in the **Loop** tab.

> Honest note: the built-in score is a stylometry heuristic (phrasing, sentence rhythm, voice, word variety, repeated openers). Neither regex edits nor automated paraphrasing can guarantee bypassing third-party AI detectors permanently—treat this as an editing workbench, not a magic cloak.

## Running locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

To test OpenRouter locally, copy `.env.example` to `.env.local` and fill in your key:

```env
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_MODEL=google/gemini-2.5-flash
```

## Deploying to Netlify

`netlify.toml` is already set up for Next.js.

1. Connect the repo in Netlify (build command `npm run build`, publish `.next`).
2. Under **Site configuration → Environment variables**, add:
   - `OPENROUTER_API_KEY` — your OpenRouter key *(never use `NEXT_PUBLIC_`)*
   - `OPENROUTER_MODEL` *(optional)* — defaults to `google/gemini-2.5-flash` (alternatives: `anthropic/claude-3.5-haiku`, `openai/gpt-4o-mini`, `meta-llama/llama-3.3-70b-instruct`)
   - `OPENROUTER_SITE_URL` *(optional)* — your live Netlify URL
   - `OPENROUTER_APP_NAME` *(optional)* — defaults to `Cadence Writing Studio`
3. Deploy. Initial page loads always render the sample locally so visitors don't burn API credits just opening the site.

## Scoring model (0–100)

| Signal | Weight | What it checks |
| --- | --- | --- |
| Phrase originality | 34% | Formulaic openers, clichés, stiff transitions, filler, syntax templates |
| Sentence cadence | 24% | Burstiness (std dev / mean sentence length) |
| Voice & directness | 18% | Contraction rate vs. passive-voice heavy lines |
| Word variety | 14% | 42-word moving-average type-token ratio (MATTR) |
| Opener variety | 10% | Repeated sentence starters within nearby lines |

## Stack & layout

Next.js 16 (App Router + Turbopack), React 19, TypeScript, Zod, Vanilla CSS Modules (light & dark themes), Vitest. No database—draft history is stored in `localStorage` behind a `HistoryRepository` interface so Postgres/SQLite can be swapped in later.

```text
src/
├── app/
│   ├── api/            # /api/analyze, /api/rewrite (maxDuration 60s), /api/health
│   └── methodology/    # Breakdown of scoring weights and pipeline stages
├── components/
│   ├── layout/         # TopBar
│   ├── studio/         # ControlBar, EditorPane, OutputPane (incl. Loop tab), ScorePanel, HistoryDrawer
│   └── ui/             # ScoreGauge, SegmentedControl
├── hooks/              # useTheme, useDraftHistory
├── lib/
│   ├── analysis/       # Patterns, metrics, scorer, meaning retention guard
│   ├── rewrite/        # Protected spans, phrase rules, rhythm, quirks, OpenRouter, iterative loop, LCS diff
│   ├── samples/        # Built-in sample drafts
│   ├── storage/        # localStorage history adapter
│   └── validation/     # Shared Zod schemas
└── types/              # Shared TypeScript types
tests/                  # Vitest suites (analysis, rewrite, iterative loop, API routes)
```

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
