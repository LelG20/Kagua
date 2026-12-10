import { generateText, Output, type LanguageModel } from 'ai';
import { z } from 'zod';
import { TEXT_MODEL } from '@/lib/models';
import type { AgentResult, Decision, Verdict } from '@/lib/types';

const schema = z.object({ summaryEn: z.string(), summarySw: z.string() });

/** Explains a decision already made by policy. It never changes the decision. */
export async function summarize(results: AgentResult[], decision: Decision, reasons: string[], model: LanguageModel = TEXT_MODEL): Promise<Verdict> {
  try {
    const { output } = await generateText({
      model,
      output: Output.object({ schema }),
      prompt: `SUMMARY_TASK: A waste-collection claim was audited. The decision is "${decision}" (fixed; do not argue with it).
Agent findings: ${JSON.stringify(results.map((r) => ({ agent: r.agent, status: r.status, finding: r.finding })))}.
Write at most two plain sentences for the collector and the buyer explaining the decision, in English (summaryEn) and in Swahili (summarySw).`,
    });
    return { decision, reasons, summaryEn: output.summaryEn, summarySw: output.summarySw };
  } catch {
    const summaryEn = reasons.join('; ') || 'All checks passed.';
    return { decision, reasons, summaryEn, summarySw: summaryEn };
  }
}
