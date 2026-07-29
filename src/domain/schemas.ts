import { z } from 'zod';

export const deepSeekAnalysisSchema = z.object({
  meaning: z.string().trim().min(1).max(1200),
  notes: z.array(z.string().trim().min(1).max(500)).max(3).default([])
});

export type DeepSeekAnalysis = z.infer<typeof deepSeekAnalysisSchema>;
