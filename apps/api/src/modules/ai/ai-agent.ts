
import { BadGatewayException } from '@nestjs/common';
import { z } from 'zod';

import type { AiAnalysis } from './providers/ai.provider.js';

import type {
  AiTools,
  IncidentEvidence,
  LogEvidence,
} from './ai.tools.js';

const MAX_TOOL_CALLS = 2;

export const aiAnalysisSchema = z.object({
  summary: z.string().min(1).max(2000),
  recommendations: z.array(
    z.string().min(1).max(500),
  ).max(10),
});

// Only explicitly approved read-only tools are allowed.
const toolNameSchema = z.enum([
  'getRecentIncidents',
  'getRecentLogs',
]);

export type AiToolName = z.infer<typeof toolNameSchema>;

const toolCallsSchema = z.array(
  z.strictObject({
    name: toolNameSchema,
    arguments: z.strictObject({}),
  }),
).max(MAX_TOOL_CALLS);

// Preserve type safety between tool names and their results.
export type AiToolResult =
  | {
      name: 'getRecentIncidents';
      data: IncidentEvidence[];
    }
  | {
      name: 'getRecentLogs';
      data: LogEvidence[] | null;
    };

// Providers translate their own API formats into this contract.
// The agent never needs to know which AI model is being used.
export interface AiAgentAdapter {
  selectTools(
    availableTools: readonly AiToolName[],
  ): Promise<unknown>;

  addToolResults(
    results: readonly AiToolResult[],
  ): void;

  generateAnalysis(): Promise<unknown>;
}

export class AiAgent {
  // Execute a bounded, provider-independent agent loop.
  async run(
    tools: AiTools,
    adapter: AiAgentAdapter,
  ): Promise<AiAnalysis> {
    const usedTools = new Set<AiToolName>();
    console.log("START--------------------------------------------------------------------------------------------------------------------")
    let incidents: IncidentEvidence[] = [];
    let logs: LogEvidence[] | null = null;

    for (
      let round = 0;
      round < MAX_TOOL_CALLS;
      round++
    ) {
      if (usedTools.size >= MAX_TOOL_CALLS) {
        break;
      }

      // Do not advertise tools that have already been executed.
      const availableTools = toolNameSchema.options.filter(
        (name) => !usedTools.has(name),
      );

      const selection = await adapter.selectTools(
        availableTools,
      );

      const parsed = toolCallsSchema.safeParse(
        selection,
      );

      if (!parsed.success) {
        console.error(parsed.error.issues);
        throw new BadGatewayException(
          'Invalid AI tool calls',
        );
      }

      const calls = parsed.data;

      if (calls.length === 0) {
        break;
      }

      const names = calls.map(
        (call) => call.name,
      );

      // Validate the entire batch before executing any tools.
      if (
        usedTools.size + calls.length > MAX_TOOL_CALLS ||
        new Set(names).size !== names.length ||
        names.some((name) => usedTools.has(name))
      ) {
        throw new BadGatewayException(
          'Invalid AI tool calls',
        );
      }

      const results: AiToolResult[] = [];

      for (const call of calls) {
        usedTools.add(call.name);

        // Access remains restricted by the tools from AiService.
        // Authorization errors must propagate to the caller.
        switch (call.name) {
          case 'getRecentIncidents':
            incidents = await tools.getRecentIncidents();

            results.push({
              name: call.name,
              data: incidents,
            });

            break;

          case 'getRecentLogs':
            logs = await tools.getRecentLogs();

            results.push({
              name: call.name,
              data: logs,
            });

            break;
        }
      }

      adapter.addToolResults(results);
    }

    const response = await adapter.generateAnalysis();

    const analysis = aiAnalysisSchema.safeParse(
      response,
    );

    if (!analysis.success) {
      throw new BadGatewayException(
        'Invalid AI analysis',
      );
    }

    // Evidence counts are calculated locally, never by the model.
    return {
      ...analysis.data,
      evidence: {
        incidentsReviewed: incidents.length,

        openIncidents: incidents.filter(
          (incident) => incident.resolvedAt === null,
        ).length,

        logsReviewed: logs?.length ?? null,

        failedChecksInLogs: logs?.filter(
          (log) => log.status !== 'SUCCESS',
        ).length ?? null,
      },
    };
  }
}
