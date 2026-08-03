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
  isWord: z.boolean()
}).strict();

export const cardDraftSchema = z.object({
  source: z.enum(['dictionary', 'ai']),
  dictionaryId: z.enum(['youdao', 'bing', 'wiktionary']).optional(),
  text: z.string().min(1).max(1500),
  pronunciation: z.string().max(500).optional(),
  audioUrl: z.string().max(5000).optional(),
  meaning: z.string().min(1).max(10_000),
  notes: z.array(z.string().max(2000)).max(20),
  context: z.string().max(20_000),
  pageTitle: z.string().max(1000),
  pageUrl: z.string().max(20_000)
}).strict();

export type AiAnalysis = z.infer<typeof aiAnalysisSchema>;
