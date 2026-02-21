import { Puck } from "@measured/puck";
import { McpUseProvider, useCallTool, useWidget, type WidgetMetadata } from "mcp-use/react";
import { useEffect, useRef, useState } from "react";
import "@measured/puck/puck.css";

import "./styles/tokens.css";
import "./styles/widget.css";
import "./styles/puck-showcase6.css";

import type { AppPlan } from "./schema";
import { AppPlanSchema } from "./schema";
import { Badge, Button, Card, CardHeader, CardInner, Code, Text } from "./components/ui";
import { ProgressSteps, type Step } from "./components/ui/progress-steps";
import { StatusBadge, type StatusType } from "./components/ui/status-badge";
import { cn } from "./lib/cn";
import {
  layoutSpecV3ToShowcase6Data,
  showcase6Config,
  showcase6InternalSpecSchema,
  stabilizeShowcase6Data,
  type Showcase6Data,
} from "./editor/showcase6";

export const widgetMetadata: WidgetMetadata = {
  description:
    "Interactive app-planning widget that displays a ChatGPT/MCP app plan and lets users continue building in Fractal.",
  props: AppPlanSchema,
  exposeAsTool: false,
  metadata: {
    prefersBorder: true,
    autoResize: true,
    invoking: "Generating plan...",
    invoked: "Plan generated",
  },
};

interface UseCase {
  name: string;
  examplePrompt: string;
}

interface Tool {
  name: string;
  description: string;
  fullDescription?: string;
  parameters?: Record<string, string>;
  outputs?: Record<string, string>;
  uiOnlyOutputs?: string[];
  isReadOnly?: boolean;
  openWorldHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  responseType?: "component" | "json" | "both";
  widget?: {
    name: string;
    description: string;
  };
}

interface DataSource {
  type: "api" | "googleSheet" | "hardcoded";
  name: string;
  specReference?: string;
  secrets?: string[];
}

type ContinueInFractalOutput = {
  project?: {
    id?: string;
  };
  statusUrl?: string;
  fractalAppUrl?: string;
};

type StatusCheckOutput = {
  status?: string;
  isReady?: boolean;
};

type DesignWidgetInput = {
  toolName: string;
  toolDescription?: string;
  widgetName?: string;
  widgetDescription?: string;
  behaviorSummary?: string;
};

type DesignWidgetOutput = {
  internalSpec?: unknown;
  summary?: string;
};

function extractColorValue(value: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^#([0-9a-fA-F]{3,8})$/.test(trimmed)) return trimmed;
  if (/^(rgb|hsl)/.test(trimmed)) return trimmed;
  return null;
}

function firstSentence(text: string): string {
  if (!text) return "";
  const match = text.match(/^[^.!?]+[.!?]/);
  return match ? match[0] : text;
}

function safeEntries(obj: Record<string, string> | undefined | null): [string, string][] {
  if (!obj || typeof obj !== "object") return [];
  return Object.entries(obj);
}

function hasFeature(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "number") return value > 0;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "boolean") return value;
  return true;
}

function IconGlyph({ kind }: { kind: "auth" | "storage" | "tools" | "write" | "danger" | "open-world" | "widget" | "idempotent" }) {
  if (kind === "auth") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="3.5" y="7" width="9" height="6.5" rx="1.7" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M5.2 7V5.6a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "storage") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <ellipse cx="8" cy="4" rx="4.7" ry="2.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M3.3 4v6.8c0 1.2 2.1 2.2 4.7 2.2s4.7-1 4.7-2.2V4" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }

  if (kind === "tools") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="2.3" y="5.2" width="11.4" height="8.1" rx="1.3" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M5.6 5.2V4.1c0-.8.6-1.4 1.4-1.4h2c.8 0 1.4.6 1.4 1.4v1.1M2.3 8.5h11.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "write") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 11.8 11.7 3a1.1 1.1 0 0 1 1.6 0l.7.7a1.1 1.1 0 0 1 0 1.6L5.3 14H3z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }

  if (kind === "danger") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 2.3 14 13H2z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M8 6v3.7M8 11.8v.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "open-world") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M2.6 8h10.8M8 2.6a9.6 9.6 0 0 1 0 10.8M8 2.6a9.6 9.6 0 0 0 0 10.8" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "idempotent") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 7.2a4.6 4.6 0 0 1 7.7-2.9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="m10.8 2.5.2 2.3 2.3-.2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13 8.8a4.6 4.6 0 0 1-7.7 2.9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="m5.2 13.5-.2-2.3-2.3.2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2.3" y="2.7" width="11.4" height="7.9" rx="1.3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M6 13h4M8 10.6V13" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function IconFlag({
  kind,
  active,
  title,
  count,
}: {
  kind: "auth" | "storage" | "tools" | "write" | "danger" | "open-world" | "widget" | "idempotent";
  active: boolean;
  title: string;
  count?: number;
}) {
  return (
    <span
      className={cn("fr-icon-flag", !active && "fr-icon-flag--off")}
      title={title}
      data-tooltip={title}
      aria-label={title}
      tabIndex={0}
    >
      <IconGlyph kind={kind} />
      {typeof count === "number" && <span className="fr-icon-flag__count">{count}</span>}
    </span>
  );
}

function DataSourceBadge({ type }: { type: string }) {
  const map: Record<string, { label: string; status: StatusType }> = {
    api: { label: "API", status: "success" },
    googleSheet: { label: "Google Sheet", status: "processing" },
    hardcoded: { label: "Hardcoded", status: "pending" },
  };
  const entry = map[type] ?? { label: type, status: "pending" as const };
  return <StatusBadge data={{ status: entry.status }} appearance={{ label: entry.label, size: "sm" }} />;
}

function getSetupSteps(status: string | null, ready: boolean): Step[] {
  if (ready || status === "completed") {
    return [
      { label: "Queued", status: "completed" },
      { label: "Environment", status: "completed" },
      { label: "Build Agent", status: "completed" },
    ];
  }

  if (status === "in_progress") {
    return [
      { label: "Queued", status: "completed" },
      { label: "Environment", status: "current" },
      { label: "Build Agent", status: "pending" },
    ];
  }

  return [
    { label: "Queued", status: "current" },
    { label: "Environment", status: "pending" },
    { label: "Build Agent", status: "pending" },
  ];
}

function ToolCard({
  tool,
  onOpenFullscreen,
}: {
  tool: Tool;
  onOpenFullscreen?: () => void;
}) {
  const isWrite = tool.isReadOnly === false;

  return (
    <div className="fr-tool">
      <div className="fr-tool__row">
        <div className="fr-tool__main">
          <Code className="fr-tool__name">{tool.name ?? "Untitled"}</Code>
          <div className="fr-tool__flags">
            <IconFlag kind="write" active={isWrite} title={`isReadOnly: ${String(tool.isReadOnly ?? false)}`} />
            <IconFlag kind="danger" active={hasFeature(tool.destructiveHint)} title={`destructiveHint: ${String(Boolean(tool.destructiveHint))}`} />
            <IconFlag kind="open-world" active={hasFeature(tool.openWorldHint)} title={`openWorldHint: ${String(Boolean(tool.openWorldHint))}`} />
            <IconFlag kind="idempotent" active={hasFeature(tool.idempotentHint)} title={`idempotentHint: ${String(Boolean(tool.idempotentHint))}`} />
            <IconFlag kind="widget" active={hasFeature(tool.widget)} title={`widget: ${String(Boolean(tool.widget))}`} />
          </div>
          <span className="fr-tool__ghost" aria-hidden="true" />
        </div>
        {onOpenFullscreen && (
          <button
            className="fr-tool__open"
            onClick={onOpenFullscreen}
            type="button"
            aria-label={`Open ${tool.name} in fullscreen`}
            title="Open tool details in fullscreen"
            data-tooltip="Open tool details in fullscreen"
          >
            <ExternalLinkIcon />
          </button>
        )}
      </div>
    </div>
  );
}

function ToolDetailPane({
  tool,
  useCase,
  onDesignWidget,
  isDesigning,
  designError,
  designMessage,
  designEditorData,
  onDesignEditorChange,
}: {
  tool: Tool;
  useCase?: UseCase;
  onDesignWidget: () => void;
  isDesigning: boolean;
  designError?: string;
  designMessage?: string;
  designEditorData: Showcase6Data | null;
  onDesignEditorChange: (nextData: Showcase6Data) => void;
}) {
  const params = safeEntries(tool.parameters);
  const outputs = safeEntries(tool.outputs);

  return (
    <section className="fr-fullscreen-detail">
      <div className="fr-fullscreen-detail__header">
        <div className="fr-fullscreen-detail__title-wrap">
          <h3 className="fr-fullscreen-detail__title">{tool.name}</h3>
          <div className="fr-badge-row">
            <Badge variant={tool.isReadOnly ? "success" : "warning"}>{tool.isReadOnly ? "Read only" : "Writes data"}</Badge>
            {tool.responseType && <Badge variant="neutral">{tool.responseType}</Badge>}
            {tool.widget && <Badge variant="info">Widget</Badge>}
          </div>
        </div>
        <div className="fr-design-actions">
          <Button variant="secondary" size="sm" onClick={onDesignWidget} disabled={isDesigning}>
            {isDesigning ? "Designing..." : "Design"}
          </Button>
        </div>
      </div>

      {tool.description && <p className="fr-fullscreen-detail__lead">{tool.description}</p>}
      {tool.fullDescription && <p className="fr-fullscreen-detail__copy">{tool.fullDescription}</p>}
      {useCase?.examplePrompt && <p className="fr-quote">&ldquo;{useCase.examplePrompt}&rdquo;</p>}

      {params.length > 0 && (
        <div className="fr-fullscreen-detail__section">
          <p className="fr-section-label">Parameters</p>
          <div className="fr-kv">
            {params.map(([name, desc]) => (
              <div key={name} className="fr-kv__row">
                <Code>{name}</Code>
                <Text>— {desc}</Text>
              </div>
            ))}
          </div>
        </div>
      )}

      {outputs.length > 0 && (
        <div className="fr-fullscreen-detail__section">
          <p className="fr-section-label">Outputs</p>
          <div className="fr-kv">
            {outputs.map(([name, desc]) => (
              <div key={name} className="fr-kv__row">
                <Code style={{ color: "#15803d" }}>{name}</Code>
                <Text>— {desc}</Text>
              </div>
            ))}
          </div>
        </div>
      )}

      {tool.uiOnlyOutputs && tool.uiOnlyOutputs.length > 0 && (
        <div className="fr-fullscreen-detail__section">
          <p className="fr-section-label">UI-only Outputs</p>
          <div className="fr-fullscreen-detail__chips">
            {tool.uiOnlyOutputs.map((field) => (
              <Code key={field} className="fr-fullscreen-detail__chip">
                {field}
              </Code>
            ))}
          </div>
        </div>
      )}

      {tool.widget && (
        <div className="fr-widget-tile">
          <Code>{tool.widget.name}</Code>
          <Text>{tool.widget.description}</Text>
        </div>
      )}

      {designError ? <p className="fr-error">{designError}</p> : null}
      {!designError && designMessage ? <p className="fr-center-subtle">{designMessage}</p> : null}

      <div className="fr-fullscreen-detail__section fr-design-editor">
        <p className="fr-section-label">Widget Editor</p>
        {designEditorData ? (
          <div className="fr-puck-shell">
            <Puck
              config={showcase6Config}
              data={designEditorData}
              onChange={(nextData) => onDesignEditorChange(stabilizeShowcase6Data(nextData))}
              onPublish={(nextData) => onDesignEditorChange(stabilizeShowcase6Data(nextData))}
            />
          </div>
        ) : (
          <p className="fr-center-subtle">
            Click <strong>Design</strong> to generate a widget spec with <code>design-widget</code> and open it in the editor.
          </p>
        )}
      </div>
    </section>
  );
}

const FRACTAL_APP_URL_FALLBACK = "https://app.usefractal.dev";

function ExternalLinkIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V10" />
      <path d="M9.5 2.5h4v4" />
      <path d="M13.5 2.5L7.5 8.5" />
    </svg>
  );
}

function LoadingCard({
  title,
  subtitle,
  indicator = "spinner",
}: {
  title: string;
  subtitle: string;
  indicator?: "spinner" | "shimmer";
}) {
  return (
    <Card className="fr-shell--centered">
      <CardInner>
        {indicator === "shimmer" ? (
          <div className="fr-loading-shimmer" aria-hidden="true">
            <span className="fr-loading-shimmer__line fr-loading-shimmer__line--lg" />
            <span className="fr-loading-shimmer__line fr-loading-shimmer__line--md" />
            <span className="fr-loading-shimmer__line fr-loading-shimmer__line--sm" />
          </div>
        ) : (
          <div className="fr-spinner" />
        )}
        <h3 className="fr-heading-md">{title}</h3>
        <p className="fr-center-subtle">{subtitle}</p>
      </CardInner>
    </Card>
  );
}

const PlanAppWidget: React.FC = () => {
  const { props, isPending, theme, displayMode, requestDisplayMode, sendFollowUpMessage } = useWidget<AppPlan>();

  const { callTool: continueInFractal, status: submitStatus, data: submitData, error: submitError } = useCallTool<
    AppPlan,
    { structuredContent: ContinueInFractalOutput }
  >("continue-in-fractal");
  const { callToolAsync: pollSetupStatus } = useCallTool<
    { statusUrl: string },
    { structuredContent: StatusCheckOutput }
  >("check-fractal-project-status");
  const {
    callToolAsync: designWidgetAsync,
    status: designWidgetStatus,
    data: designWidgetData,
    error: designWidgetError,
  } = useCallTool<DesignWidgetInput, { structuredContent?: DesignWidgetOutput }>("design-widget");

  const [setupStatus, setSetupStatus] = useState<string | null>(null);
  const [setupReady, setSetupReady] = useState(false);
  const [activePanel, setActivePanel] = useState<"general" | number>("general");
  const [designEditorData, setDesignEditorData] = useState<Showcase6Data | null>(null);
  const [designWidgetMessage, setDesignWidgetMessage] = useState<string>("");
  const [designWidgetParseError, setDesignWidgetParseError] = useState<string>("");
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const projectId = submitData?.structuredContent?.project?.id;
  const statusUrl = submitData?.structuredContent?.statusUrl;
  const fractalAppUrl = submitData?.structuredContent?.fractalAppUrl ?? FRACTAL_APP_URL_FALLBACK;
  const projectUrl = projectId ? `${fractalAppUrl}/project/${projectId}/builder` : fractalAppUrl;

  useEffect(() => {
    if (submitStatus !== "success" || !statusUrl || setupReady) return;

    let cancelled = false;

    const poll = async () => {
      try {
        const result = await pollSetupStatus({ statusUrl });
        if (cancelled) return;
        const data = result?.structuredContent;
        if (!data) return;

        setSetupStatus(data.status ?? null);
        if (data.isReady) {
          setSetupReady(true);
          if (pollingRef.current) clearInterval(pollingRef.current);
        }
      } catch {
        // Silently retry on next interval.
      }
    };

    poll();
    pollingRef.current = setInterval(poll, 3000);

    return () => {
      cancelled = true;
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [submitStatus, statusUrl, setupReady, pollSetupStatus]);

  const parsedPlan = props ? AppPlanSchema.safeParse(props) : null;
  const plan = parsedPlan?.success ? parsedPlan.data : null;
  const tools = (plan?.tools ?? []) as Tool[];
  const dataSources = (plan?.dataSources ?? []) as DataSource[];
  const useCases = (plan?.useCases ?? []) as UseCase[];

  useEffect(() => {
    if (typeof activePanel === "number" && (activePanel < 0 || activePanel >= tools.length)) {
      setActivePanel("general");
    }
  }, [activePanel, tools.length]);

  useEffect(() => {
    if (!designWidgetData) return;
    console.log("[plan-app] design-widget response", designWidgetData);
  }, [designWidgetData]);

  if (isPending) {
    return (
      <McpUseProvider autoSize>
        <div className="fractal-widget" data-theme={theme}>
          <LoadingCard
            title="Generating plan..."
            subtitle="Collecting requirements and shaping the initial app spec."
            indicator="shimmer"
          />
        </div>
      </McpUseProvider>
    );
  }

  if (!plan) {
    return null;
  }

  if (submitStatus === "pending") {
    return (
      <McpUseProvider autoSize>
        <div className="fractal-widget" data-theme={theme}>
          <LoadingCard title="Creating your project..." subtitle="This usually takes a few seconds." />
        </div>
      </McpUseProvider>
    );
  }

  if (submitStatus === "success") {
    const statusLabel: Record<string, string> = {
      pending: "Queued...",
      in_progress: "Setting up environment...",
      completed: "Ready!",
      failed: "Setup failed",
    };

    return (
      <McpUseProvider autoSize>
        <div className="fractal-widget" data-theme={theme}>
          <Card className="fr-shell--centered">
            <CardInner>
              {setupReady ? (
                <>
                  <div className="fr-ready">✓</div>
                  <h3 className="fr-heading-md">Your app is ready!</h3>
                  <p className="fr-center-subtle">
                    &quot;{plan.name ?? "Untitled"}&quot; has been set up and the build agent is working on it.
                  </p>
                  <a
                    href={projectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="fr-btn fr-btn--branding fr-btn--lg fr-cta"
                  >
                    View in Fractal
                    <ExternalLinkIcon />
                  </a>
                </>
              ) : (
                <>
                  <h3 className="fr-heading-md fr-shimmer-text">Setting up your project...</h3>
                  <p className="fr-center-subtle">
                    {setupStatus ? statusLabel[setupStatus] ?? setupStatus : "Starting setup..."}
                  </p>
                  <div className="fr-progress-wrap">
                    <ProgressSteps data={{ steps: getSetupSteps(setupStatus, false) }} />
                  </div>
                </>
              )}
            </CardInner>
          </Card>
        </div>
      </McpUseProvider>
    );
  }

  const colorTokens = safeEntries(plan.design?.designTokens)
    .map(([name, value]) => ({ name, value, color: extractColorValue(value) }))
    .filter((t): t is { name: string; value: string; color: string } => t.color !== null);

  const handleSubmit = () => {
    continueInFractal(plan);
  };

  const openToolInFullscreen = (toolIndex: number) => {
    setActivePanel(toolIndex);
    void requestDisplayMode("fullscreen");
  };

  const selectedTool = typeof activePanel === "number" ? tools[activePanel] : null;
  const selectedUseCase = typeof activePanel === "number" ? useCases[activePanel] : undefined;

  const handleDesignWidget = async (tool: Tool, useCase?: UseCase) => {
    const payload: DesignWidgetInput = {
      toolName: tool.name,
      toolDescription: tool.description,
      widgetName: tool.widget?.name,
      widgetDescription: tool.widget?.description,
      behaviorSummary: [tool.fullDescription, useCase?.examplePrompt].filter(Boolean).join(" "),
    };

    const followupPrompt = [
      "Use the design-widget tool now.",
      `toolName: ${payload.toolName}`,
      `widgetName: ${payload.widgetName ?? payload.toolName}`,
      `widgetDescription: ${payload.widgetDescription ?? "No explicit widget description."}`,
      `toolDescription: ${payload.toolDescription ?? "No description."}`,
      `behaviorSummary: ${payload.behaviorSummary ?? "No extra behavior summary."}`,
    ].join("\n");

    try {
      await sendFollowUpMessage(followupPrompt);
    } catch (error) {
      console.warn("[plan-app] sendFollowUpMessage failed", error);
    }

    try {
      setDesignWidgetParseError("");
      const response = await designWidgetAsync(payload);
      console.log("[plan-app] design-widget direct call", response);

      const structured = response?.structuredContent;
      const internalSpec = structured?.internalSpec;

      if (!internalSpec) {
        setDesignWidgetParseError("design-widget returned no internalSpec.");
        return;
      }

      const validated = showcase6InternalSpecSchema.safeParse(internalSpec);
      if (!validated.success) {
        const issue = validated.error.issues[0];
        setDesignWidgetParseError(`Invalid spec: ${issue?.path.join(".") || "root"} ${issue?.message || ""}`.trim());
        return;
      }

      const nextData = stabilizeShowcase6Data(layoutSpecV3ToShowcase6Data(validated.data));
      setDesignEditorData(nextData);
      setDesignWidgetMessage(structured?.summary ?? "Draft loaded.");
    } catch (error) {
      setDesignWidgetParseError(error instanceof Error ? error.message : String(error));
    }
  };

  if (displayMode === "fullscreen") {
    return (
      <McpUseProvider autoSize>
        <div className="fractal-widget fr-fullscreen-root" data-theme={theme}>
          <div className="fr-fullscreen-layout">
            <aside className="fr-fullscreen-sidebar">
              <div className="fr-fullscreen-sidebar__brand">
                <p className="fr-fullscreen-sidebar__kicker">Planner</p>
                <h2 className="fr-fullscreen-sidebar__title">{plan.name}</h2>
              </div>

              <div className="fr-fullscreen-sidebar__section">
                <p className="fr-section-label">General</p>
                <button
                  className={cn("fr-fullscreen-nav", activePanel === "general" && "fr-fullscreen-nav--active")}
                  onClick={() => setActivePanel("general")}
                >
                  Overview
                </button>
              </div>

              <div className="fr-fullscreen-sidebar__section">
                <p className="fr-section-label">Tools</p>
                <div className="fr-fullscreen-sidebar__tools">
                  {tools.map((tool, index) => (
                    <button
                      key={`${tool.name}-${index}`}
                      className={cn("fr-fullscreen-nav", activePanel === index && "fr-fullscreen-nav--active")}
                      onClick={() => setActivePanel(index)}
                    >
                      <span className="fr-fullscreen-nav__name">{tool.name}</span>
                      {tool.widget && (
                        <span className="fr-fullscreen-nav__meta" title="widget: true" data-tooltip="widget: true" aria-label="widget: true" tabIndex={0}>
                          <IconGlyph kind="widget" />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            <main className="fr-fullscreen-main">
              <div className="fr-fullscreen-main__topbar">
                <div>
                  <p className="fr-fullscreen-main__eyebrow">
                    {activePanel === "general" ? "General" : `Tool ${typeof activePanel === "number" ? activePanel + 1 : ""}`}
                  </p>
                  <h3 className="fr-fullscreen-main__heading">
                    {activePanel === "general" ? "MCP Configuration" : selectedTool?.name ?? "Tool"}
                  </h3>
                </div>
                <div className="fr-fullscreen-main__actions">
                  <Button variant="outline" size="sm" onClick={() => void requestDisplayMode("inline")}>
                    Exit fullscreen
                  </Button>
                  <Button variant={submitStatus === "error" ? "danger" : "branding"} size="sm" onClick={handleSubmit}>
                    Build in Fractal
                  </Button>
                </div>
              </div>

              {activePanel === "general" ? (
                <section className="fr-fullscreen-general">
                  <p className="fr-fullscreen-detail__lead">{plan.description}</p>
                  {plan.overview && <p className="fr-fullscreen-detail__copy">{plan.overview}</p>}

                  <div className="fr-badge-row">
                    <IconFlag kind="auth" active={hasFeature(plan.authRequired)} title={`authRequired: ${String(Boolean(plan.authRequired))}`} />
                    <IconFlag kind="storage" active={hasFeature(plan.requiresStorage)} title={`requiresStorage: ${String(Boolean(plan.requiresStorage))}`} />
                    <IconFlag kind="tools" active={hasFeature(tools.length)} title={`tools: ${tools.length}`} count={tools.length} />
                  </div>

                  {dataSources.length > 0 && (
                    <div className="fr-fullscreen-detail__section">
                      <p className="fr-section-label">Data Sources</p>
                      <div className="fr-list">
                        {dataSources.map((ds, i) => (
                          <div key={i} className="fr-tile">
                            <DataSourceBadge type={ds.type} />
                            <Code>{ds.name}</Code>
                            {ds.specReference && (
                              <a
                                href={ds.specReference.startsWith("http") ? ds.specReference : undefined}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="fr-doc-link"
                              >
                                Docs
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              ) : selectedTool ? (
                <ToolDetailPane
                  tool={selectedTool}
                  useCase={selectedUseCase}
                  onDesignWidget={() => void handleDesignWidget(selectedTool, selectedUseCase)}
                  isDesigning={designWidgetStatus === "pending"}
                  designError={
                    designWidgetParseError || (designWidgetStatus === "error" ? String(designWidgetError ?? "Design failed.") : "")
                  }
                  designMessage={designWidgetMessage}
                  designEditorData={designEditorData}
                  onDesignEditorChange={setDesignEditorData}
                />
              ) : null}
            </main>
          </div>
        </div>
      </McpUseProvider>
    );
  }

  return (
    <McpUseProvider autoSize>
      <div className="fractal-widget" data-theme={theme}>
        <Card>
          <CardInner>
            <CardHeader>
              <h2 className="fr-title">{plan.name ?? "App Plan"}</h2>
              {plan.description && <p className="fr-description">{plan.description}</p>}
            </CardHeader>

            <div className="fr-section-stack">
              <section className="fr-section">
                <div className="fr-badge-row">
                  <IconFlag kind="auth" active={hasFeature(plan.authRequired)} title={`authRequired: ${String(Boolean(plan.authRequired))}`} />
                  <IconFlag kind="storage" active={hasFeature(plan.requiresStorage)} title={`requiresStorage: ${String(Boolean(plan.requiresStorage))}`} />
                  <IconFlag kind="tools" active={hasFeature(tools.length)} title={`tools: ${tools.length}`} count={tools.length} />
                </div>
              </section>

              {colorTokens.length > 0 && (
                <section className="fr-section">
                  <p className="fr-section-label">Design Tokens</p>
                  <div className="fr-token-grid">
                    {colorTokens.map(({ name, value, color }) => (
                      <div key={name} className="fr-tile">
                        <div className="fr-chip" style={{ backgroundColor: color }} />
                        <div className="fr-chip-meta">
                          <Code>{name}</Code>
                          <p className="fr-caption">{value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {dataSources.length > 0 && (
                <section className="fr-section">
                  <p className="fr-section-label">Data Sources</p>
                  <div className="fr-list">
                    {dataSources.map((ds, i) => (
                      <div key={i} className="fr-tile">
                        <DataSourceBadge type={ds.type} />
                        <Code>{ds.name}</Code>
                        {ds.specReference && (
                          <a
                            href={ds.specReference.startsWith("http") ? ds.specReference : undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="fr-doc-link"
                          >
                            Docs
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {tools.length > 0 && (
                <section className="fr-section">
                  <p className="fr-section-label">Tools &amp; Use Cases ({tools.length})</p>
                  <div>
                    {tools.map((tool, i) => (
                      <ToolCard key={i} tool={tool} onOpenFullscreen={() => openToolInFullscreen(i)} />
                    ))}
                  </div>
                </section>
              )}

              {plan.overview && (
                <section className="fr-section">
                  <div className="fr-overview">
                    <Text>{plan.overview}</Text>
                  </div>
                </section>
              )}
            </div>

            <div className={cn("fr-btn-row", submitStatus === "error" && "fr-divider")}>
              <Button variant={submitStatus === "error" ? "danger" : "branding"} size="lg" fullWidth onClick={handleSubmit}>
                {submitStatus === "error" ? "Retry - Build in Fractal" : "Build in Fractal"}
                <ExternalLinkIcon />
              </Button>
              {submitStatus === "error" && Boolean(submitError) && <p className="fr-error">{String(submitError)}</p>}
            </div>
          </CardInner>
        </Card>
      </div>
    </McpUseProvider>
  );
};

export default PlanAppWidget;
