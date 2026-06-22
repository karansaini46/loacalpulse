import { z } from 'zod';

export const addKeywordSchema = z.object({
  keyword: z.string().min(1, 'Keyword is required').max(200, 'Keyword is too long'),
  targetUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  countryCode: z.string().length(2).default('US'),
  language: z.string().length(2).default('en'),
  tags: z.array(z.string()).optional(),
});

export const importKeywordsSchema = z.object({
  keywords: z.array(addKeywordSchema).max(100, 'Cannot import more than 100 keywords at a time'),
});

export type AddKeywordInput = z.infer<typeof addKeywordSchema>;
export type ImportKeywordsInput = z.infer<typeof importKeywordsSchema>;
