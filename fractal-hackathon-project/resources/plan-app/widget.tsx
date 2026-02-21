import { McpUseProvider, useCallTool, useWidget, type WidgetMetadata } from "mcp-use/react";
import { useEffect, useRef, useState } from "react";

import "./styles/tokens.css";
import "./styles/widget.css";

import type { AppPlan } from "./schema";
import { AppPlanSchema } from "./schema";
import { Badge, Button, Card, CardHeader, CardInner, Code, Text } from "./components/ui";
import { ProgressSteps, type Step } from "./components/ui/progress-steps";
import { StatusBadge, type StatusType } from "./components/ui/status-badge";
import { cn } from "./lib/cn";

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

function StatBadge({ label, status }: { label: string; status: StatusType }) {
  return <StatusBadge data={{ status }} appearance={{ label, showIcon: false, size: "sm" }} />;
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

function ToolCard({ tool, useCase }: { tool: Tool; useCase?: UseCase }) {
  const [expanded, setExpanded] = useState(false);

  const params = safeEntries(tool.parameters);
  const outputs = safeEntries(tool.outputs);

  return (
    <div className="fr-tool">
      <button className="fr-tool__header" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
        <Badge variant={tool.isReadOnly ? "success" : "warning"}>{tool.isReadOnly ? "Read" : "Write"}</Badge>
        <Code className="fr-tool__name">{tool.name ?? "Untitled"}</Code>
        {tool.widget && <Badge variant="info">Widget</Badge>}
        <span className="fr-tool__icon">{expanded ? "−" : "+"}</span>
      </button>

      {expanded && (
        <div className="fr-tool__body">
          {tool.description && <Text>{tool.description}</Text>}

          {useCase?.examplePrompt && <p className="fr-quote">&ldquo;{useCase.examplePrompt}&rdquo;</p>}

          {params.length > 0 && (
            <div>
              <p className="fr-section-label">Parameters</p>
              <div className="fr-kv">
                {params.map(([name, desc]) => (
                  <div key={name} className="fr-kv__row">
                    <Code>{name}</Code>
                    <Text>— {firstSentence(desc)}</Text>
                  </div>
                ))}
              </div>
            </div>
          )}

          {outputs.length > 0 && (
            <div>
              <p className="fr-section-label">Outputs</p>
              <div className="fr-kv">
                {outputs.map(([name, desc]) => (
                  <div key={name} className="fr-kv__row">
                    <Code style={{ color: "#15803d" }}>{name}</Code>
                    <Text>— {firstSentence(desc)}</Text>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tool.widget && (
            <div className="fr-widget-tile">
              <Code>{tool.widget.name}</Code>
              <Text>{firstSentence(tool.widget.description)}</Text>
            </div>
          )}
        </div>
      )}
    </div>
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
  const { props, isPending, theme } = useWidget<AppPlan>();

  const { callTool: continueInFractal, status: submitStatus, data: submitData, error: submitError } = useCallTool<
    AppPlan,
    { structuredContent: ContinueInFractalOutput }
  >("continue-in-fractal");
  const { callToolAsync: pollSetupStatus } = useCallTool<
    { statusUrl: string },
    { structuredContent: StatusCheckOutput }
  >("check-fractal-project-status");

  const [showTools, setShowTools] = useState(false);
  const [setupStatus, setSetupStatus] = useState<string | null>(null);
  const [setupReady, setSetupReady] = useState(false);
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

  if (!props) {
    return null;
  }

  const parsedPlan = AppPlanSchema.safeParse(props);
  if (!parsedPlan.success) {
    return null;
  }

  const plan = parsedPlan.data;
  const tools = (plan.tools ?? []) as Tool[];
  const dataSources = (plan.dataSources ?? []) as DataSource[];
  const useCases = (plan.useCases ?? []) as UseCase[];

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
                  <StatBadge
                    label={plan.authRequired ? "Auth Required" : "No Auth"}
                    status={plan.authRequired ? "warning" : "pending"}
                  />
                  <StatBadge
                    label={plan.requiresStorage ? "Storage Needed" : "No Storage"}
                    status={plan.requiresStorage ? "processing" : "pending"}
                  />
                  <StatBadge label={`${tools.length} Tool${tools.length !== 1 ? "s" : ""}`} status="success" />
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
                  <button className="fr-accordion-trigger" onClick={() => setShowTools((v) => !v)} aria-expanded={showTools}>
                    <span className="fr-section-label">Tools &amp; Use Cases ({tools.length})</span>
                    <span className="fr-accordion-icon">{showTools ? "−" : "+"}</span>
                  </button>
                  {showTools && (
                    <div>
                      {tools.map((tool, i) => (
                        <ToolCard key={i} tool={tool} useCase={useCases[i]} />
                      ))}
                    </div>
                  )}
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
