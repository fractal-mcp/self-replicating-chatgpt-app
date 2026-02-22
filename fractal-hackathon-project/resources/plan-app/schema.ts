import { z } from "zod";
import { showcase6InternalSpecSchema } from "./editor/showcase6";

export const WidgetSchema = z.object({
  name: z.string().describe("Name of the UI component"),
  description: z.string().describe("What it looks like, data displayed, interactions, display modes"),
});

export const ToolSchema = z.object({
  name: z.string().describe("Action-oriented name in kebab-case, unique within app (e.g. search-products)"),
  description: z.string().describe("One sentence describing when to use this tool"),
  fullDescription: z.string().optional().describe("More detailed description of the tool's functionality"),
  parameters: z.record(z.string(), z.string()).optional().describe("Parameter name -> description with type/constraints"),
  outputs: z.record(z.string(), z.string()).optional().describe("Output field name -> description"),
  uiOnlyOutputs: z.array(z.string()).optional().describe("Output fields shown to UI but hidden from chatbot"),
  isReadOnly: z.boolean().optional().describe("If true, system can skip confirmation prompts"),
  openWorldHint: z.boolean().optional().describe("Whether the tool can reach broad/external systems"),
  destructiveHint: z.boolean().optional().describe("Whether the tool can mutate/delete state"),
  idempotentHint: z.boolean().optional().describe("Whether repeated calls produce equivalent effects"),
  responseType: z.enum(["component", "json", "both"]).optional().describe("What the tool returns"),
  widget: WidgetSchema.optional().describe("UI component returned by this tool"),
});

export const DataSourceSchema = z.object({
  type: z.enum(["api", "googleSheet", "hardcoded"]).describe("Where the data comes from"),
  name: z.string().describe("Name of the data source"),
  specReference: z.string().optional().describe("Link to docs or OpenAPI spec"),
  secrets: z.array(z.string()).optional().describe("API secret names in SCREAMING_SNAKE_CASE"),
});

export const UseCaseSchema = z.object({
  name: z.string().describe("Short name for the use case"),
  examplePrompt: z.string().describe("One example prompt that would trigger this use case"),
});

export const DesignSchema = z.object({
  designTokens: z.record(z.string(), z.string()).optional().describe("Design tokens - map of token name to value"),
  additionalDescription: z.string().optional().describe("Additional description of the app's visual design"),
});

export const AppPlanSchema = z.object({
  name: z.string().describe("Name of the ChatGPT app"),
  overview: z.string().describe("2-3 sentence summary of what we're building and why"),
  description: z.string().describe("What the app does"),
  authRequired: z.boolean().describe("Whether user must authenticate"),
  dataSources: z.array(DataSourceSchema).describe("Where the app gets its data"),
  requiresStorage: z.boolean().describe("Whether the app needs to persist data locally"),
  useCases: z
    .array(UseCaseSchema)
    .min(1)
    .max(4)
    .describe("Tasks users can perform. Keep this focused: usually 1-2, only use 3-4 if clearly needed."),
  tools: z
    .array(ToolSchema)
    .min(1)
    .max(4)
    .describe("The tools this app exposes. Prefer 1 tool, often 2, and only 3-4 when workflows are truly distinct."),
  design: DesignSchema.optional().describe("Design tokens and visual guidance"),
  additionalPreferences: z.array(z.string()).optional().describe("Any user preferences not captured elsewhere"),
});

export type AppPlan = z.infer<typeof AppPlanSchema>;

export const PlanAppInitialPlanInputSchema = z.object({
  type: z.enum(["initial-plan"]).describe("Initial planning operation."),
  payload: AppPlanSchema.describe("Full app plan payload."),
});

export const PlanAppSetToolDesignInputSchema = z.object({
  type: z
    .enum(["set-tool-design"])
    .describe("Sets or updates the widget design spec for one tool from the current app plan."),
  payload: z.object({
    toolId: z.string().describe("Tool identifier from the app plan. Must match the tool's `name` field."),
    spec: showcase6InternalSpecSchema.describe("Showcase 6 LayoutSpec V3 JSON for the selected tool UI."),
    summary: z.string().optional().describe("Optional one-sentence summary shown in the widget editor."),
  }),
});

export const PlanAppToolInputSchema = z.discriminatedUnion("type", [
  PlanAppInitialPlanInputSchema,
  PlanAppSetToolDesignInputSchema,
]);

const PlanAppPayloadSchema = z.union([
  AppPlanSchema,
  z.object({
    toolId: z.string().describe("Tool identifier from the app plan. Must match the tool's `name` field."),
    spec: showcase6InternalSpecSchema.describe("Showcase 6 LayoutSpec V3 JSON for the selected tool UI."),
    summary: z.string().optional().describe("Optional one-sentence summary shown in the widget editor."),
  }),
]);

// Top-level must remain z.object(...) for mcp-use tool registration.
// Runtime code validates against PlanAppToolInputSchema.
export const PlanAppToolSchema = z
  .object({
    type: z
      .enum(["initial-plan", "set-tool-design"])
      .describe("Operation selector. Use exactly one type per call."),
    payload: PlanAppPayloadSchema.describe("Payload for the selected operation type."),
  })
  .superRefine((value, ctx) => {
    const parsed = PlanAppToolInputSchema.safeParse(value);
    if (parsed.success) return;

    const flattened = parsed.error.flatten();
    const fieldErrors = flattened.fieldErrors;
    const payloadErrors = fieldErrors.payload ?? [];
    const typeErrors = fieldErrors.type ?? [];
    const formErrors = flattened.formErrors ?? [];
    const all = [...typeErrors, ...payloadErrors, ...formErrors];
    if (all.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid plan-app payload for selected type.",
      });
      return;
    }

    for (const message of all) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message,
      });
    }
  });

export type PlanAppInitialPlanInput = z.infer<typeof PlanAppInitialPlanInputSchema>;
export type PlanAppSetToolDesignInput = z.infer<typeof PlanAppSetToolDesignInputSchema>;
export type PlanAppToolInput = z.infer<typeof PlanAppToolInputSchema>;
export type PlanAppToolSchemaInput = z.infer<typeof PlanAppToolSchema>;

export function planToMarkdown(plan: Record<string, unknown>): string {
  const lines: string[] = [];
  const name = plan.name ?? "Untitled App";
  lines.push(`# ${name}`);
  lines.push("");

  if (plan.overview) {
    lines.push("## Overview");
    lines.push(String(plan.overview));
    lines.push("");
  }

  if (plan.description) {
    lines.push("## Description");
    lines.push(String(plan.description));
    lines.push("");
  }

  lines.push("## Configuration");
  lines.push(`- **Auth Required:** ${plan.authRequired ?? false}`);
  lines.push(`- **Requires Storage:** ${plan.requiresStorage ?? false}`);
  lines.push("");

  const dataSources = plan.dataSources as Array<Record<string, unknown>> | undefined;
  if (dataSources && dataSources.length > 0) {
    lines.push("## Data Sources");
    for (const ds of dataSources) {
      lines.push(`- **${ds.name}** (${ds.type})`);
      if (ds.specReference) lines.push(`  - Spec: ${ds.specReference}`);
      if (ds.secrets && Array.isArray(ds.secrets) && ds.secrets.length > 0) {
        lines.push(`  - Secrets: ${ds.secrets.join(", ")}`);
      }
    }
    lines.push("");
  }

  const useCases = plan.useCases as Array<Record<string, unknown>> | undefined;
  if (useCases && useCases.length > 0) {
    lines.push("## Use Cases");
    for (const uc of useCases) {
      lines.push(`### ${uc.name}`);
      lines.push(`> ${uc.examplePrompt}`);
      lines.push("");
    }
  }

  const tools = plan.tools as Array<Record<string, unknown>> | undefined;
  if (tools && tools.length > 0) {
    lines.push("## Tools");
    for (const tool of tools) {
      lines.push(`### ${tool.name}`);
      lines.push(String(tool.description ?? ""));
      if (tool.fullDescription) lines.push(String(tool.fullDescription));
      lines.push(`- **Read Only:** ${tool.isReadOnly ?? false}`);
      if (tool.responseType) lines.push(`- **Response Type:** ${tool.responseType}`);

      const params = tool.parameters as Record<string, string> | undefined;
      if (params && Object.keys(params).length > 0) {
        lines.push("#### Parameters");
        for (const [k, v] of Object.entries(params)) {
          lines.push(`- \`${k}\`: ${v}`);
        }
      }

      const outputs = tool.outputs as Record<string, string> | undefined;
      if (outputs && Object.keys(outputs).length > 0) {
        lines.push("#### Outputs");
        for (const [k, v] of Object.entries(outputs)) {
          lines.push(`- \`${k}\`: ${v}`);
        }
      }

      const widget = tool.widget as Record<string, unknown> | undefined;
      if (widget) {
        lines.push(`#### Widget: ${widget.name}`);
        lines.push(String(widget.description ?? ""));
      }
      lines.push("");
    }
  }

  const design = plan.design as Record<string, unknown> | undefined;
  if (design) {
    lines.push("## Design");
    if (design.additionalDescription) lines.push(String(design.additionalDescription));
    const tokens = design.designTokens as Record<string, string> | undefined;
    if (tokens && Object.keys(tokens).length > 0) {
      lines.push("### Design Tokens");
      for (const [k, v] of Object.entries(tokens)) {
        lines.push(`- \`${k}\`: ${v}`);
      }
    }
    lines.push("");
  }

  const prefs = plan.additionalPreferences as string[] | undefined;
  if (prefs && prefs.length > 0) {
    lines.push("## Additional Preferences");
    for (const p of prefs) {
      lines.push(`- ${p}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
