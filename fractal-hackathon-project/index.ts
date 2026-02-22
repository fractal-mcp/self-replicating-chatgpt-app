import { MCPServer, object, text, widget } from "mcp-use/server";
import { z } from "zod";

import {
  AppPlanSchema,
  PlanAppInitialPlanInputSchema,
  PlanAppSetToolDesignInputSchema,
  PlanAppToolInputSchema,
  PlanAppToolSchema,
  planToMarkdown,
} from "./resources/plan-app/schema";

const DEFAULT_WORKOS_AUTHORIZATION_SERVER = "https://fantastic-emotion-53-staging.authkit.app";
const FRACTAL_BACKEND_URL = process.env.FRACTAL_BACKEND_URL ?? "https://api.usefractal.dev";
const FRACTAL_APP_URL = process.env.FRACTAL_APP_URL ?? "https://app.usefractal.dev";
const OPENAI_APPS_CHALLENGE_TOKEN = process.env.OPENAI_APPS_CHALLENGE_TOKEN;

const server = new MCPServer({
  name: "fractal-hackathon-project",
  title: "Fractal App Planner",
  version: "1.0.0",
  description: "Plan and bootstrap ChatGPT/MCP apps in Fractal",
  // Avoid session-transport churn during hot reload; use request/response mode.
  stateless: true,
  baseUrl: process.env.MCP_URL || "http://localhost:3000",
  favicon: "favicon.ico",
  websiteUrl: "https://usefractal.dev",
  icons: [
    {
      src: "icon.svg",
      mimeType: "image/svg+xml",
      sizes: ["512x512"],
    },
  ],
});

function getServerOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return process.env.MCP_URL || "http://localhost:3000";
  }
}

function getBearerToken(rawAuthHeader: string | undefined): string | undefined {
  if (!rawAuthHeader) return undefined;
  return rawAuthHeader.replace(/^Bearer\s+/i, "").trim() || undefined;
}

function getRequestHeader(ctx: unknown, key: string): string | undefined {
  const req = (ctx as { req?: { header?: (name: string) => string | undefined } } | undefined)?.req;
  const getHeader = req?.header;
  if (typeof getHeader !== "function") return undefined;
  try {
    return getHeader(key);
  } catch {
    return undefined;
  }
}

function getRequestUrl(ctx: unknown): string | undefined {
  const req = (ctx as { req?: { url?: string } } | undefined)?.req;
  return typeof req?.url === "string" ? req.url : undefined;
}

type ToolEventStage = "start" | "success" | "error";

function logToolEvent(toolName: string, stage: ToolEventStage, details?: unknown) {
  const stamp = new Date().toISOString();
  if (stage === "error") {
    console.error(`[tool-log] ${stamp} ${toolName} error ${JSON.stringify(details ?? {})}`);
    return;
  }

  if (stage !== "start") return;
  console.log(`[tool-log] ${stamp} ${toolName} called with args: ${JSON.stringify(details ?? {})}`);
}

function toIssueLines(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${path}: ${issue.message}`;
  });
}

server.tool(
  {
    name: "plan-app",
    description:
      "Create/update plan widget data. Default to `type: initial-plan` (full app plan payload). Use `type: set-tool-design` only when explicitly requested to set one tool design. Use one type per call and follow the schema.",
    schema: PlanAppToolSchema,
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
      destructiveHint: false,
    },
    widget: {
      name: "plan-app",
      invoking: "Generating plan...",
      invoked: "Plan generated",
      widgetAccessible: true,
    },
  },
  async (input, ctx) => {
    const sessionId = getRequestHeader(ctx, "mcp-session-id");
    const parsedInput = PlanAppToolInputSchema.safeParse(input);
    if (!parsedInput.success) {
      const rawType = (input as { type?: unknown } | undefined)?.type;
      let issueLines = toIssueLines(parsedInput.error);
      if (rawType === "initial-plan") {
        const initialErr = PlanAppInitialPlanInputSchema.safeParse(input);
        if (!initialErr.success) issueLines = toIssueLines(initialErr.error);
      } else if (rawType === "set-tool-design") {
        const designErr = PlanAppSetToolDesignInputSchema.safeParse(input);
        if (!designErr.success) issueLines = toIssueLines(designErr.error);
      }

      logToolEvent("plan-app", "error", {
        reason: "invalid-input",
        sessionId,
        issues: issueLines,
        input,
      });
      return {
        content: [
          {
            type: "text",
            text: [
              "Invalid plan-app input.",
              "Validation issues:",
              ...issueLines.map((line) => `- ${line}`),
            ].join("\n"),
          },
        ],
        isError: true,
      };
    }

    const normalizedInput = parsedInput.data;
    logToolEvent("plan-app", "start", {
      sessionId,
      input: normalizedInput,
    });

    if (normalizedInput.type === "initial-plan") {
      const plan = normalizedInput.payload;
      logToolEvent("plan-app", "success", {
        type: normalizedInput.type,
        name: plan.name,
        tools: plan.tools?.length ?? 0,
        useCases: plan.useCases?.length ?? 0,
        dataSources: plan.dataSources?.length ?? 0,
      });
      return widget({
        props: normalizedInput,
        output: text(
          `The plan for "${plan.name}" is now displayed in the widget above. Do NOT repeat, summarize, or list any of its contents. Just say something like "Here's the plan - let me know if you'd like to change anything."`,
        ),
      });
    }

    logToolEvent("plan-app", "success", {
      type: normalizedInput.type,
      sessionId,
      toolId: normalizedInput.payload.toolId,
      version: normalizedInput.payload.spec.version,
      rootType: normalizedInput.payload.spec.root?.type,
    });

    return widget({
      props: normalizedInput,
      output: text(`Updated design for tool "${normalizedInput.payload.toolId}" in the plan widget.`),
    });
  },
);

server.tool(
  {
    name: "continue-in-fractal",
    description: "Create a Fractal project from the current plan. Only callable from the plan-app widget.",
    schema: AppPlanSchema,
    annotations: {
      readOnlyHint: false,
      openWorldHint: true,
      destructiveHint: false,
      idempotentHint: false,
    },
    _meta: {
      "openai/visibility": "private",
      "openai/widgetAccessible": true,
    },
  },
  async (input, ctx) => {
    const token = getBearerToken(getRequestHeader(ctx, "authorization"));
    logToolEvent("continue-in-fractal", "start", {
      sessionId: getRequestHeader(ctx, "mcp-session-id"),
      hasAuthToken: Boolean(token),
      name: input.name,
      toolCount: input.tools?.length ?? 0,
    });

    if (!token) {
      const requestUrl = getRequestUrl(ctx) ?? process.env.MCP_URL ?? "http://localhost:3000";
      const serverOrigin = getServerOrigin(requestUrl);
      logToolEvent("continue-in-fractal", "error", { reason: "missing-auth-token" });
      return {
        content: [{ type: "text", text: "Authentication required to create a Fractal project." }],
        isError: true,
        _meta: {
          "mcp/www_authenticate": `Bearer resource_metadata="${serverOrigin}/.well-known/oauth-protected-resource"`,
        },
      };
    }

    try {
      const response = await fetch(`${FRACTAL_BACKEND_URL}/projects/from-plan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: input.name,
          plan: planToMarkdown(input),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        logToolEvent("continue-in-fractal", "error", {
          reason: "backend-response-not-ok",
          status: response.status,
          errorText,
        });
        return {
          content: [{ type: "text", text: `Failed to create project: ${errorText}` }],
          isError: true,
          structuredContent: { error: errorText, status: response.status },
        };
      }

      const result = (await response.json()) as Record<string, unknown>;
      logToolEvent("continue-in-fractal", "success", {
        name: input.name,
        projectId: (result.project as Record<string, unknown> | undefined)?.id,
        statusUrl: result.statusUrl,
      });
      return {
        content: [{ type: "text", text: `Project "${input.name}" created successfully in Fractal!` }],
        structuredContent: { ...result, fractalAppUrl: FRACTAL_APP_URL },
      };
    } catch (error) {
      logToolEvent("continue-in-fractal", "error", {
        reason: "fetch-exception",
        error: String(error),
      });
      return {
        content: [{ type: "text", text: "Failed to create project: network or server error" }],
        isError: true,
        structuredContent: { error: String(error), status: 500 },
      };
    }
  },
);

server.tool(
  {
    name: "check-fractal-project-status",
    description: "Check Fractal project setup status by URL. Widget-only helper tool.",
    schema: z.object({
      statusUrl: z.string().url().describe("Status endpoint URL returned by continue-in-fractal"),
    }),
    annotations: {
      readOnlyHint: true,
      openWorldHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
    _meta: {
      "openai/visibility": "private",
      "openai/widgetAccessible": true,
    },
  },
  async ({ statusUrl }) => {
    logToolEvent("check-fractal-project-status", "start", { statusUrl });
    try {
      const response = await fetch(statusUrl);
      if (!response.ok) {
        logToolEvent("check-fractal-project-status", "error", {
          reason: "status-endpoint-not-ok",
          statusCode: response.status,
          statusUrl,
        });
        return {
          content: [{ type: "text", text: `Status request failed (${response.status})` }],
          isError: true,
          structuredContent: { status: "failed", isReady: false, statusCode: response.status },
        };
      }

      const data = (await response.json()) as { status?: string; isReady?: boolean };
      logToolEvent("check-fractal-project-status", "success", {
        statusUrl,
        status: data.status ?? "pending",
        isReady: Boolean(data.isReady),
      });
      return object({
        status: data.status ?? "pending",
        isReady: Boolean(data.isReady),
      });
    } catch (error) {
      logToolEvent("check-fractal-project-status", "error", {
        reason: "fetch-exception",
        statusUrl,
        error: String(error),
      });
      return {
        content: [{ type: "text", text: "Status request failed" }],
        isError: true,
        structuredContent: { status: "failed", isReady: false, error: String(error) },
      };
    }
  },
);

server.app.get("/.well-known/oauth-protected-resource", (c) => {
  const authorizationServer = process.env.WORKOS_AUTHORIZATION_SERVER ?? DEFAULT_WORKOS_AUTHORIZATION_SERVER;
  const resource = getServerOrigin(c.req.url);
  return c.json({
    resource,
    authorization_servers: [authorizationServer],
    scopes_supported: [],
  });
});

if (OPENAI_APPS_CHALLENGE_TOKEN) {
  server.app.get("/.well-known/openai-apps-challenge", (c) => c.text(OPENAI_APPS_CHALLENGE_TOKEN));
}

server.listen().then(() => undefined);
