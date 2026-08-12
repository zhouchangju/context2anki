import { z } from 'zod';

export const aiAnalysisSchema = z.object({
  meaning: z.string().trim().min(1).max(1200),
  notes: z.array(z.string().trim().min(1).max(500)).max(3).default([])
});

export const selectionSnapshotSchema = z.object({
  requestId: z.string().min(1).max(100),
  text: z.string().min(1).max(1500),
  context: z.string().min(1).max(20_000),
  pageTitle: z.string().max(1000),
  pageUrl: z.string().max(20_000),
  isWord: z.boolean(),
  contextSelectionStart: z.number().int().nonnegative().optional(),
  contextSelectionEnd: z.number().int().nonnegative().optional()
}).strict().refine(
  value => (value.contextSelectionStart === undefined) === (value.contextSelectionEnd === undefined),
  { message: 'Context selection offsets must be provided together.' }
);

const richTextRunSchema = z.object({
  text: z.string().min(1).max(10_000),
  bold: z.boolean().optional(),
  color: z.enum(['red', 'amber', 'blue']).optional(),
  size: z.enum(['small', 'large']).optional()
}).strict();

const richTextDocumentSchema = z.array(richTextRunSchema).max(500)
  .refine(runs => runs.reduce((length, run) => length + run.text.length, 0) <= 20_000);

export const cardDraftSchema = z.object({
  source: z.enum(['dictionary', 'ai']),
  dictionaryId: z.enum(['youdao', 'bing', 'wiktionary']).optional(),
  text: z.string().min(1).max(1500),
  pronunciation: z.string().max(500).optional(),
  audioUrl: z.string().max(5000).optional(),
  meaning: z.string().min(1).max(10_000),
  notes: z.array(z.string().max(2000)).max(20),
  formattedMeaning: richTextDocumentSchema.optional(),
  formattedNotes: richTextDocumentSchema.optional(),
  context: z.string().max(20_000),
  pageTitle: z.string().max(1000),
  pageUrl: z.string().max(20_000),
  contextSelectionStart: z.number().int().nonnegative().optional(),
  contextSelectionEnd: z.number().int().nonnegative().optional()
}).strict().refine(
  value => (value.contextSelectionStart === undefined) === (value.contextSelectionEnd === undefined),
  { message: 'Context selection offsets must be provided together.' }
);

export type AiAnalysis = z.infer<typeof aiAnalysisSchema>;
