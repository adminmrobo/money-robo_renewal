import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// 공시 기사: 자동 발행기가 src/content/news/<slug>.md 로 씀
const news = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/news" }),
  schema: z.object({
    title: z.string(),
    company: z.string().default(""),
    market: z.string().default("기타"), // 유가증권 · 코스닥 · 미국 · 기타
    type: z.string().default("legacy"), // 공시 카드 유형 키, 옛 사이트에서 옮긴 글은 legacy
    time: z.string(), // "YYYY-MM-DD HH:mm" (KST)
    summary: z.string(),
    figures: z.array(z.object({ k: z.string(), v: z.string() })).default([])
  })
});

export const collections = { news };
