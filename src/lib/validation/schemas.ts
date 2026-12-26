import { z } from "zod";

export const toneSchema = z.enum([
  "editorial",
  "conversational",
  "technical",
  "concise",
]);

export const strengthSchema = z.enum(["light", "balanced", "deep"]);

export const quirksSchema = z.enum(["off", "natural", "bold"]);

export const engineSchema = z.enum(["auto", "local", "openrouter"]);

export const rewriteOptionsSchema = z.object({
  tone: toneSchema.default("editorial"),
  strength: strengthSchema.default("balanced"),
  useContractions: z.boolean().default(true),
  varyRhythm: z.boolean().default(true),
  preserveCodeAndUrls: z.boolean().default(true),
  maxPasses: z.number().int().min(1).max(4).default(3),
  quirks: quirksSchema.default("natural"),
  engine: engineSchema.default("auto"),
  voiceSample: z.string().max(3000, "Keep voice sample under 3,000 characters.").optional(),
  targetScore: z.number().int().min(60).max(96).default(85),
});

export const MAX_TEXT_LENGTH = 25000;

export const analyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste some text before analyzing.")
    .max(MAX_TEXT_LENGTH, `Keep drafts under ${MAX_TEXT_LENGTH.toLocaleString()} characters.`),
});

export const rewriteRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste some text before rewriting.")
    .max(MAX_TEXT_LENGTH, `Keep drafts under ${MAX_TEXT_LENGTH.toLocaleString()} characters.`),
  options: rewriteOptionsSchema.optional(),
});

export type AnalyzeRequestInput = z.infer<typeof analyzeRequestSchema>;
export type RewriteRequestInput = z.infer<typeof rewriteRequestSchema>;
