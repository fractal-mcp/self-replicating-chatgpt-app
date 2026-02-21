import { MCPServer, object, text, widget } from "mcp-use/server";
import { z } from "zod";

import { AppPlanSchema, planToMarkdown } from "./resources/plan-app/schema";

const DEFAULT_WORKOS_AUTHORIZATION_SERVER = "https://fantastic-emotion-53-staging.authkit.app";
const FRACTAL_BACKEND_URL = process.env.FRACTAL_BACKEND_URL ?? "https://api.usefractal.dev";
const FRACTAL_APP_URL = process.env.FRACTAL_APP_URL ?? "https://app.usefractal.dev";
const OPENAI_APPS_CHALLENGE_TOKEN = process.env.OPENAI_APPS_CHALLENGE_TOKEN;

const server = new MCPServer({
  name: "fractal-hackathon-project",
  title: "Fractal App Planner",
  version: "1.0.0",
  description: "Plan and bootstrap ChatGPT/MCP apps in Fractal",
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

server.tool(
  {
    name: "plan-app",
    description:
      "Generate a plan for building a ChatGPT/MCP app. Use this when the user describes an app they want to build. Analyze their idea, then generate a focused plan with use cases, tools, data sources, and UI widgets. The plan should follow ChatGPT app best practices: tools should be atomic operations, UI widgets should leverage display modes (inline card, carousel, fullscreen), and the chatbot should handle intelligence while tools handle data fetching and display. IMPORTANT: After calling this tool, do NOT repeat or summarize the plan contents in your response - the widget displays everything the user needs to see. Keep your follow-up message to one short sentence like 'Here is the plan for your app.' or ask if they want to change anything.",
    schema: AppPlanSchema,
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
  async (input) => {
    return widget({
      props: input,
      output: text(
        `The plan for "${input.name}" is now displayed in the widget above. Do NOT repeat, summarize, or list any of its contents. Just say something like "Here's the plan - let me know if you'd like to change anything."`,
      ),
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
    const token = getBearerToken(ctx.req.header("authorization"));

    if (!token) {
      const serverOrigin = getServerOrigin(ctx.req.url);
      return {
        content: [{ type: "text", text: "Authentication required to create a Fractal project." }],
        isError: true,
        _meta: {
          "mcp/www_authenticate": `Bearer resource_metadata="${serverOrigin}/.well-known/oauth-protected-resource"`,
        },
      };
    }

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
      return {
        content: [{ type: "text", text: `Failed to create project: ${errorText}` }],
        isError: true,
        structuredContent: { error: errorText, status: response.status },
      };
    }

    const result = (await response.json()) as Record<string, unknown>;
    return {
      content: [{ type: "text", text: `Project "${input.name}" created successfully in Fractal!` }],
      structuredContent: { ...result, fractalAppUrl: FRACTAL_APP_URL },
    };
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
    try {
      const response = await fetch(statusUrl);
      if (!response.ok) {
        return {
          content: [{ type: "text", text: `Status request failed (${response.status})` }],
          isError: true,
          structuredContent: { status: "failed", isReady: false, statusCode: response.status },
        };
      }

      const data = (await response.json()) as { status?: string; isReady?: boolean };
      return object({
        status: data.status ?? "pending",
        isReady: Boolean(data.isReady),
      });
    } catch (error) {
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

server.listen().then(() => {
  console.log("Fractal planner MCP server running");
});
