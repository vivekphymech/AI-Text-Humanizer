import { z } from "zod";

export const toneSchema = z.enum([
  "editorial",
  "conversational",
  "technical",
  "concise",
]);

export const strengthSchema = z.enum(["light", "balanced", "deep"]);

export const rewriteOptionsSchema = z.object({
  tone: toneSchema.default("editorial"),
  strength: strengthSchema.default("balanced"),
  useContractions: z.boolean().default(true),
  varyRhythm: z.boolean().default(true),
  preserveCodeAndUrls: z.boolean().default(true),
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
