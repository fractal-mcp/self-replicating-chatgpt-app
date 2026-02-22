import { Puck } from "@measured/puck";
import { McpUseProvider, useCallTool, useWidget, type WidgetMetadata } from "mcp-use/react";
import { Component, type ErrorInfo, type ReactNode, useEffect, useRef, useState } from "react";
import "@measured/puck/no-external.css";

import "./styles/tokens.css";
import "./styles/widget.css";
import "./styles/puck-showcase6.css";

import type { AppPlan, PlanAppToolInput } from "./schema";
import { AppPlanSchema, PlanAppToolInputSchema, PlanAppToolSchema } from "./schema";
import { Badge, Button, Card, CardHeader, CardInner, Code, Text } from "./components/ui";
import { ProgressSteps, type Step } from "./components/ui/progress-steps";
import { StatusBadge, type StatusType } from "./components/ui/status-badge";
import { cn } from "./lib/cn";
import {
  layoutSpecV3ToShowcase6Data,
  showcase6InternalSpecSchema,
  showcase6Config,
  stabilizeShowcase6Data,
  type Showcase6Data,
} from "./editor/showcase6";

export const widgetMetadata: WidgetMetadata = {
  description:
    "Interactive app-planning widget that displays a ChatGPT/MCP app plan and lets users continue building in Fractal.",
  props: PlanAppToolSchema,
  exposeAsTool: false,
  metadata: {
    prefersBorder: true,
    autoResize: true,
    invoking: "Generating plan...",
    invoked: "Plan generated",
    csp: {
      resourceDomains: ["https://rsms.me"],
    },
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

type PlanWidgetState = {
  plan?: AppPlan;
  designsByToolId?: Record<string, CachedDesignDraft>;
};

type JsonRecord = Record<string, unknown>;

interface CachedDesignDraft {
  toolId: string;
  spec: Parameters<typeof layoutSpecV3ToShowcase6Data>[0];
  data: Showcase6Data;
  summary: string;
  message: string;
}

interface WidgetErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

function extractColorValue(value: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^#([0-9a-fA-F]{3,8})$/.test(trimmed)) return trimmed;
  if (/^(rgb|hsl)/.test(trimmed)) return trimmed;
  return null;
}

function safeEntries(obj: Record<string, string> | undefined | null): [string, string][] {
  if (!obj || typeof obj !== "object") return [];
  return Object.entries(obj);
}

function asRecord(value: unknown): JsonRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as JsonRecord;
}

function safeJsonStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function safeSpecToShowcaseData(spec: unknown): { data: Showcase6Data | null; error: string | null } {
  const validated = showcase6InternalSpecSchema.safeParse(spec);
  if (!validated.success) {
    const issue = validated.error.issues[0];
    const detail = `${issue?.path.join(".") || "root"} ${issue?.message || ""}`.trim();
    return { data: null, error: `Invalid spec: ${detail}` };
  }

  try {
    const nextData = stabilizeShowcase6Data(
      layoutSpecV3ToShowcase6Data(validated.data as Parameters<typeof layoutSpecV3ToShowcase6Data>[0]),
    );
    return { data: nextData, error: null };
  } catch (error) {
    return {
      data: null,
      error: `Spec conversion failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function parsePlanWidgetState(value: unknown): { plan: AppPlan | null; designsByToolId: Record<string, CachedDesignDraft> } {
  const record = asRecord(value);
  if (!record) {
    return { plan: null, designsByToolId: {} };
  }

  const parsedPlan = AppPlanSchema.safeParse(record.plan);
  const plan = parsedPlan.success ? parsedPlan.data : null;
  const rawDesigns = asRecord(record.designsByToolId);
  if (!rawDesigns) {
    return { plan, designsByToolId: {} };
  }

  const designsByToolId: Record<string, CachedDesignDraft> = {};
  for (const [toolId, rawDraft] of Object.entries(rawDesigns)) {
    const draft = asRecord(rawDraft);
    if (!draft) continue;
    const specResult = safeSpecToShowcaseData(draft.spec);
    if (!specResult.data) {
      console.warn("[plan-app] dropping corrupt design draft from state", {
        toolId,
        reason: specResult.error,
      });
      continue;
    }
    const message = typeof draft.message === "string" && draft.message.trim() ? draft.message : "Draft loaded.";
    const summary = typeof draft.summary === "string" && draft.summary.trim() ? draft.summary : message;
    designsByToolId[toolId] = {
      toolId,
      spec: draft.spec as Parameters<typeof layoutSpecV3ToShowcase6Data>[0],
      data: specResult.data,
      summary,
      message,
    };
  }

  return { plan, designsByToolId };
}

function extractInitialPlanInput(value: unknown): Extract<PlanAppToolInput, { type: "initial-plan" }> | null {
  const parsed = PlanAppToolInputSchema.safeParse(value);
  if (!parsed.success || parsed.data.type !== "initial-plan") return null;
  return parsed.data;
}

function getToolId(tool: Tool): string {
  return tool.name;
}

function findToolIndexById(tools: Tool[], toolId: string): number | null {
  const idx = tools.findIndex((tool) => getToolId(tool) === toolId);
  return idx >= 0 ? idx : null;
}

function extractToolErrorText(value: unknown): string | null {
  const record = asRecord(value);
  if (!record || record.isError !== true) return null;

  const content = Array.isArray(record.content) ? record.content : [];
  for (const item of content) {
    const entry = asRecord(item);
    if (entry && typeof entry.text === "string" && entry.text.trim()) {
      return entry.text;
    }
  }
  return "Tool returned an error.";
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
  hasDesignDraft,
  onDesignWidget,
  isDesigning,
  designError,
  designMessage,
}: {
  tool: Tool;
  useCase?: UseCase;
  hasDesignDraft?: boolean;
  onDesignWidget: () => void;
  isDesigning: boolean;
  designError?: string;
  designMessage?: string;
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
            {isDesigning ? "Designing..." : hasDesignDraft ? "Open design" : "Design"}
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
    </section>
  );
}

const FRACTAL_APP_URL_FALLBACK = "https://app.usefractal.dev";
let sessionPlanCache: AppPlan | null = null;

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

class WidgetErrorBoundary extends Component<{ children: ReactNode }, WidgetErrorBoundaryState> {
  state: WidgetErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[plan-app] widget render error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <McpUseProvider autoSize={false}>
          <div className="fractal-widget">
            <Card className="fr-shell--centered">
              <CardInner>
                <h3 className="fr-heading-md">Widget crashed</h3>
                <p className="fr-center-subtle">An unexpected error occurred. Check the browser console.</p>
                {this.state.error ? <Code>{this.state.error.message}</Code> : null}
              </CardInner>
            </Card>
          </div>
        </McpUseProvider>
      );
    }

    return this.props.children;
  }
}

const PlanAppWidgetInner: React.FC = () => {
  const { props, output, toolInput, metadata, isPending, theme, displayMode, requestDisplayMode, sendFollowUpMessage, state, setState } =
    useWidget<PlanAppToolInput, PlanWidgetState>();

  const { callTool: continueInFractal, status: submitStatus, data: submitData, error: submitError } = useCallTool<
    AppPlan,
    { structuredContent: ContinueInFractalOutput }
  >("continue-in-fractal");
  const { callToolAsync: pollSetupStatus } = useCallTool<
    { statusUrl: string },
    { structuredContent: StatusCheckOutput }
  >("check-fractal-project-status");
  const [setupStatus, setSetupStatus] = useState<string | null>(null);
  const [setupReady, setSetupReady] = useState(false);
  const [activePanel, setActivePanel] = useState<"general" | number>("general");
  const [designRouteToolIndex, setDesignRouteToolIndex] = useState<number | null>(null);
  const [isDesigningRequested, setIsDesigningRequested] = useState(false);
  const [pendingDesignToolId, setPendingDesignToolId] = useState<string | null>(null);
  const [pendingDesignStartPropsSig, setPendingDesignStartPropsSig] = useState<string | null>(null);
  const [designEditorData, setDesignEditorData] = useState<Showcase6Data | null>(null);
  const [designWidgetMessage, setDesignWidgetMessage] = useState<string>("");
  const [designWidgetParseError, setDesignWidgetParseError] = useState<string>("");
  const lastProcessedPropsSigRef = useRef<string | null>(null);
  const lastProcessedToolInputSigRef = useRef<string | null>(null);
  const lastKnownPlanRef = useRef<AppPlan | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const parsedWidgetState = parsePlanWidgetState(state);
  const initialPlanInput = extractInitialPlanInput(props);
  const livePlanFromProps = initialPlanInput?.payload ?? null;
  const plan = parsedWidgetState.plan ?? livePlanFromProps ?? sessionPlanCache ?? lastKnownPlanRef.current;
  const designDrafts = parsedWidgetState.designsByToolId;

  const projectId = submitData?.structuredContent?.project?.id;
  const statusUrl = submitData?.structuredContent?.statusUrl;
  const fractalAppUrl = submitData?.structuredContent?.fractalAppUrl ?? FRACTAL_APP_URL_FALLBACK;
  const projectUrl = projectId ? `${fractalAppUrl}/project/${projectId}/builder` : fractalAppUrl;

  useEffect(() => {
    const handleSetGlobals = (event: Event) => {
      const detail = (event as CustomEvent<{ globals?: unknown }>).detail;
      const globals = asRecord(detail?.globals);
      if (!globals) return;
      console.log("[plan-app] openai:set_globals", globals);
    };

    window.addEventListener("openai:set_globals", handleSetGlobals);
    return () => window.removeEventListener("openai:set_globals", handleSetGlobals);
  }, []);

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

  const tools = (plan?.tools ?? []) as Tool[];
  const dataSources = (plan?.dataSources ?? []) as DataSource[];
  const useCases = (plan?.useCases ?? []) as UseCase[];
  const currentInputParse = props ? PlanAppToolInputSchema.safeParse(props) : null;
  const selectedToolIndex = typeof activePanel === "number" ? activePanel : null;
  const selectedTool = selectedToolIndex !== null ? tools[selectedToolIndex] : null;
  const selectedUseCase = selectedToolIndex !== null ? useCases[selectedToolIndex] : undefined;
  const selectedToolId = selectedTool ? getToolId(selectedTool) : null;
  const selectedToolDesign = selectedToolId ? designDrafts[selectedToolId] : undefined;

  useEffect(() => {
    if (!plan) return;
    lastKnownPlanRef.current = plan;
    sessionPlanCache = plan;
  }, [plan]);

  useEffect(() => {
    const processCandidate = (candidate: unknown, source: "props" | "toolInput"): boolean => {
      if (!candidate) return false;
      const sig = safeJsonStringify(candidate);
      if (source === "props") {
        if (sig === lastProcessedPropsSigRef.current) return false;
        lastProcessedPropsSigRef.current = sig;
      } else {
        if (sig === lastProcessedToolInputSigRef.current) return false;
        lastProcessedToolInputSigRef.current = sig;
      }

      const parsedInput = PlanAppToolInputSchema.safeParse(candidate);
      const currentState = parsePlanWidgetState(state);
      const fallbackPlanFromCandidate = extractInitialPlanInput(candidate)?.payload ?? null;

      if (!parsedInput.success) {
        return false;
      }

      if (parsedInput.data.type === "initial-plan") {
        setState({
          plan: parsedInput.data.payload,
          designsByToolId: currentState.designsByToolId,
        });
        lastKnownPlanRef.current = parsedInput.data.payload;
        sessionPlanCache = parsedInput.data.payload;
        console.log("[plan-app] merged initial-plan payload into widget state", {
          source,
          name: parsedInput.data.payload.name,
          tools: parsedInput.data.payload.tools?.length ?? 0,
        });
        return true;
      }

      const designInput = parsedInput.data;
      const incomingToolId = designInput.payload.toolId;
      const planForRouting = (currentState.plan ??
        fallbackPlanFromCandidate ??
        lastKnownPlanRef.current ??
        sessionPlanCache ??
        null) as AppPlan | null;
      const planToolIds = new Set(((planForRouting?.tools ?? []) as Tool[]).map((tool) => getToolId(tool)));
      const routeToolId =
        typeof designRouteToolIndex === "number" && tools[designRouteToolIndex]
          ? getToolId(tools[designRouteToolIndex] as Tool)
          : null;
      const fallbackToolId = routeToolId ?? selectedToolId ?? null;
      let targetToolId = pendingDesignToolId ?? incomingToolId;

      if (!pendingDesignToolId && planToolIds.size > 0 && !planToolIds.has(incomingToolId)) {
        if (fallbackToolId && planToolIds.has(fallbackToolId)) {
          targetToolId = fallbackToolId;
        } else if (planToolIds.size === 1) {
          const [onlyToolId] = Array.from(planToolIds);
          targetToolId = onlyToolId;
        }
      }
      const specResult = safeSpecToShowcaseData(designInput.payload.spec);
      if (!specResult.data) {
        setDesignWidgetParseError(specResult.error ?? "Invalid spec.");
        if (pendingDesignToolId === targetToolId) {
          setIsDesigningRequested(false);
          setPendingDesignToolId(null);
          setPendingDesignStartPropsSig(null);
        }
        console.error("[plan-app] set-tool-design schema validation failed", {
          source,
          error: specResult.error,
          payload: designInput.payload,
        });
        return true;
      }

      const nextData = specResult.data;
      const nextMessage = designInput.payload.summary?.trim() ? designInput.payload.summary : "Draft loaded.";
      const nextDraft: CachedDesignDraft = {
        toolId: targetToolId,
        spec: designInput.payload.spec,
        data: nextData,
        summary: nextMessage,
        message: nextMessage,
      };
      const nextDesigns = {
        ...currentState.designsByToolId,
        [targetToolId]: nextDraft,
      };
      const preservedPlan = planForRouting ?? undefined;
      setState({
        plan: preservedPlan,
        designsByToolId: nextDesigns,
      });
      setDesignEditorData(nextData);
      setDesignWidgetMessage(nextMessage);
      setDesignWidgetParseError("");
      setIsDesigningRequested(false);

      const planForLookup = preservedPlan ?? null;
      const targetIndex = planForLookup ? findToolIndexById((planForLookup.tools ?? []) as Tool[], targetToolId) : null;
      if (targetIndex !== null) {
        setDesignRouteToolIndex(targetIndex);
      }

      if (pendingDesignToolId && pendingDesignToolId !== incomingToolId) {
        setDesignWidgetParseError(
          `Received design for "${incomingToolId}" while waiting for "${pendingDesignToolId}". Applied to pending tool.`,
        );
      }
      setPendingDesignToolId(null);
      setPendingDesignStartPropsSig(null);
      console.log("[plan-app] merged type=set-tool-design payload into widget state", {
        source,
        incomingToolId,
        toolId: targetToolId,
        summary: nextMessage,
      });
      return true;
    };

    if (pendingDesignToolId !== null) {
      if (processCandidate(toolInput, "toolInput")) return;
      processCandidate(props, "props");
      return;
    }

    if (processCandidate(props, "props")) return;
    processCandidate(toolInput, "toolInput");
  }, [designRouteToolIndex, pendingDesignToolId, props, selectedToolId, setState, state, toolInput, tools]);

  useEffect(() => {
    if (typeof activePanel === "number" && (activePanel < 0 || activePanel >= tools.length)) {
      setActivePanel("general");
    }
  }, [activePanel, tools.length]);

  useEffect(() => {
    if (typeof designRouteToolIndex === "number" && (designRouteToolIndex < 0 || designRouteToolIndex >= tools.length)) {
      setDesignRouteToolIndex(null);
    }
  }, [designRouteToolIndex, tools.length]);

  useEffect(() => {
    if (displayMode !== "fullscreen" && designRouteToolIndex !== null) {
      setDesignRouteToolIndex(null);
    }
  }, [displayMode, designRouteToolIndex]);

  useEffect(() => {
    if (designRouteToolIndex === null && selectedToolIndex !== null) {
      const draftTool = tools[selectedToolIndex];
      const draft = draftTool ? designDrafts[getToolId(draftTool)] : undefined;
      setDesignEditorData(draft ? draft.data : null);
      setDesignWidgetMessage(draft ? draft.message : "");
      setDesignWidgetParseError("");
    }
    if (designRouteToolIndex !== null) {
      const draftTool = tools[designRouteToolIndex];
      const draft = draftTool ? designDrafts[getToolId(draftTool)] : undefined;
      setDesignEditorData(draft ? draft.data : null);
      setDesignWidgetMessage(draft ? draft.message : "");
      setDesignWidgetParseError("");
    }
  }, [designDrafts, designRouteToolIndex, selectedToolIndex, tools]);

  useEffect(() => {
    const toolErrorText = extractToolErrorText(output);
    if (pendingDesignToolId === null || !toolErrorText) return;
    setDesignWidgetParseError(toolErrorText);
    setIsDesigningRequested(false);
    setPendingDesignToolId(null);
    setPendingDesignStartPropsSig(null);
    console.error("[plan-app] followup returned tool error", {
      pendingDesignToolId,
      toolInput,
      output,
      metadata,
    });
  }, [metadata, output, pendingDesignToolId, toolInput]);

  useEffect(() => {
    if (pendingDesignToolId === null) return;
    const timeout = setTimeout(() => {
      const currentPropsSig = safeJsonStringify(props);
      console.error("[plan-app] set-tool-design followup timeout: no response routed to widget", {
        pendingDesignToolId,
        pendingDesignStartPropsSig,
        currentPropsSig,
        toolInput,
        output,
      });
      setDesignWidgetParseError(
        "No set-tool-design response reached this widget. The follow-up may not have called plan-app correctly.",
      );
      setIsDesigningRequested(false);
      setPendingDesignToolId(null);
      setPendingDesignStartPropsSig(null);
    }, 15000);

    return () => clearTimeout(timeout);
  }, [pendingDesignStartPropsSig, pendingDesignToolId, output, props, toolInput]);

  if (isPending) {
    return (
      <McpUseProvider autoSize={false}>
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
    const designOnlyInput = currentInputParse?.success && currentInputParse.data.type === "set-tool-design";
    if (designOnlyInput) {
      return (
        <McpUseProvider autoSize={false}>
          <div className="fractal-widget" data-theme={theme}>
            <LoadingCard
              title="Design update received"
              subtitle="Waiting for plan context to render the inline planner."
              indicator="shimmer"
            />
          </div>
        </McpUseProvider>
      );
    }
    return (
      <McpUseProvider autoSize={false}>
        <div className="fractal-widget" data-theme={theme}>
          <LoadingCard title="Loading plan..." subtitle="Waiting for validated plan payload." indicator="shimmer" />
        </div>
      </McpUseProvider>
    );
  }

  if (submitStatus === "pending") {
    return (
      <McpUseProvider autoSize={false}>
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
      <McpUseProvider autoSize={false}>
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
    setDesignRouteToolIndex(null);
    setActivePanel(toolIndex);
    void requestDisplayMode("fullscreen");
  };

  const designRouteTool = designRouteToolIndex !== null ? tools[designRouteToolIndex] ?? null : null;
  const designRouteUseCase = designRouteToolIndex !== null ? useCases[designRouteToolIndex] : undefined;
  const toolInputDesign = (() => {
    const parsed = PlanAppToolInputSchema.safeParse(toolInput);
    if (!parsed.success || parsed.data.type !== "set-tool-design") return null;
    const routeToolId = designRouteTool ? getToolId(designRouteTool) : null;
    if (!routeToolId) return null;
    const incomingToolId = parsed.data.payload.toolId;
    const routedToolId = pendingDesignToolId ?? incomingToolId;
    if (routedToolId !== routeToolId) return null;
    const specResult = safeSpecToShowcaseData(parsed.data.payload.spec);
    if (!specResult.data) {
      return {
        data: null,
        message: "",
        error: specResult.error ?? "Invalid spec in toolInput payload.",
      };
    }
    return {
      data: specResult.data,
      message: parsed.data.payload.summary?.trim() || "Live draft from toolInput.",
      error: "",
    };
  })();
  const effectiveDesignData = designEditorData ?? toolInputDesign?.data ?? null;
  const effectiveDesignMessage = designWidgetMessage || toolInputDesign?.message || "";
  const designError = designWidgetParseError || toolInputDesign?.error || "";

  const handleDesignWidget = async (tool: Tool, useCase?: UseCase, toolIndex?: number) => {
    const routeIndex = typeof toolIndex === "number" ? toolIndex : selectedToolIndex;
    const toolId = getToolId(tool);
    if (routeIndex !== null) {
      setDesignRouteToolIndex(routeIndex);
    }
    void requestDisplayMode("fullscreen");
    const existingDraft = designDrafts[toolId];
    if (existingDraft) {
      setDesignEditorData(existingDraft.data);
      setDesignWidgetMessage(existingDraft.message);
      setDesignWidgetParseError("");
      setIsDesigningRequested(false);
      setPendingDesignToolId(null);
      setPendingDesignStartPropsSig(null);
      return;
    }

    setIsDesigningRequested(true);
    setPendingDesignToolId(toolId);
    setPendingDesignStartPropsSig(safeJsonStringify(props));
    setDesignWidgetParseError("");
    setDesignWidgetMessage(routeIndex === null ? "Preparing design request..." : "Designing widget...");
    const behaviorSummary = [tool.fullDescription, useCase?.examplePrompt].filter(Boolean).join(" ");

    const followupPrompt = [
      "Design a widget spec for this app tool and persist it via plan-app.",
      "",
      "Context:",
      `- App: ${plan.name}`,
      `- Tool ID: ${toolId}`,
      `- Tool name: ${tool.name}`,
      `- Tool purpose: ${tool.description ?? "No description provided."}`,
      `- Widget name: ${tool.widget?.name ?? tool.name}`,
      `- Widget intent: ${tool.widget?.description ?? "Build a practical UI for this tool."}`,
      `- Behavior summary: ${behaviorSummary || "No additional behavior summary."}`,
      "",
      "Use ONLY the `plan-app` tool.",
      "Do NOT call any other tool.",
      "Call `plan-app` with `type: \"set-tool-design\"` and follow the schema exactly.",
      `Use \`payload.toolId\` = "${toolId}".`,
      "After the tool call, reply with one short confirmation sentence.",
    ].join("\n");

    try {
      console.log("[plan-app] Sending follow-up to request plan-app:set-tool-design", {
        toolId,
        prompt: followupPrompt,
      });
      await sendFollowUpMessage(followupPrompt);
    } catch (error) {
      setIsDesigningRequested(false);
      setPendingDesignToolId(null);
      setPendingDesignStartPropsSig(null);
      setDesignWidgetParseError(error instanceof Error ? error.message : String(error));
      console.error("[plan-app] sendFollowUpMessage failed", error instanceof Error ? error.message : String(error));
    }
  };

  if (displayMode === "fullscreen" && designRouteTool) {
    return (
      <McpUseProvider autoSize={false}>
        <div className="fractal-widget fr-fullscreen-root" data-theme={theme}>
          <div className="fr-design-route">
            <div className="fr-design-route__topbar">
              <div>
                <p className="fr-fullscreen-main__eyebrow">Widget Editor</p>
                <h3 className="fr-design-route__title">{designRouteTool.widget?.name ?? designRouteTool.name}</h3>
              </div>
              <div className="fr-fullscreen-main__actions">
                <Button variant="outline" size="sm" onClick={() => setDesignRouteToolIndex(null)}>
                  Back to tool
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    void handleDesignWidget(designRouteTool, designRouteUseCase, designRouteToolIndex === null ? undefined : designRouteToolIndex)
                  }
                  disabled={isDesigningRequested}
                >
                  {isDesigningRequested ? "Designing..." : "Redesign"}
                </Button>
              </div>
            </div>

            {designError ? <p className="fr-error">{designError}</p> : null}
            {!designError && effectiveDesignMessage ? <p className="fr-center-subtle">{effectiveDesignMessage}</p> : null}

            <div className="fr-design-route__canvas">
              <div className="fr-puck-shell fr-puck-shell--route">
                {effectiveDesignData ? (
                  <Puck
                    config={showcase6Config}
                    data={effectiveDesignData}
                    onChange={(nextData) => setDesignEditorData(stabilizeShowcase6Data(nextData))}
                    onPublish={(nextData) => setDesignEditorData(stabilizeShowcase6Data(nextData))}
                  />
                ) : (
                  <div className="fr-design-route__placeholder">
                    <p className="fr-center-subtle">
                      {isDesigningRequested
                        ? "Designing widget..."
                        : "No draft available yet. Click Redesign to generate one."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </McpUseProvider>
    );
  }

  if (displayMode === "fullscreen") {
    return (
      <McpUseProvider autoSize={false}>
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
                  onClick={() => {
                    setDesignRouteToolIndex(null);
                    setActivePanel("general");
                  }}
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
                      onClick={() => {
                        setDesignRouteToolIndex(null);
                        setActivePanel(index);
                      }}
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
                  hasDesignDraft={Boolean(selectedToolDesign)}
                  onDesignWidget={() => void handleDesignWidget(selectedTool, selectedUseCase, selectedToolIndex ?? undefined)}
                  isDesigning={isDesigningRequested}
                  designError={designError}
                  designMessage={designWidgetMessage}
                />
              ) : null}
            </main>
          </div>
        </div>
      </McpUseProvider>
    );
  }

  return (
    <McpUseProvider autoSize={false}>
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

const PlanAppWidget: React.FC = () => (
  <WidgetErrorBoundary>
    <PlanAppWidgetInner />
  </WidgetErrorBoundary>
);

export default PlanAppWidget;
