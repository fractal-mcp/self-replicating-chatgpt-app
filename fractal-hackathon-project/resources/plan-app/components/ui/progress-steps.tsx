import { cn } from "../../lib/cn";

export interface Step {
  label?: string;
  status?: "completed" | "current" | "pending";
}

export interface ProgressStepsProps {
  data?: {
    steps?: Step[];
  };
}

export function ProgressSteps({ data }: ProgressStepsProps) {
  const steps = data?.steps ?? [];

  return (
    <div className="fr-msteps">
      {steps.map((step, index) => {
        const stepStatus = step.status ?? "pending";
        return (
          <div key={index} className="fr-msteps__item">
            <div className="fr-msteps__main">
              <div
                className={cn(
                  "fr-msteps__dot",
                  stepStatus === "completed" && "fr-msteps__dot--completed",
                  stepStatus === "current" && "fr-msteps__dot--current",
                  stepStatus === "pending" && "fr-msteps__dot--pending",
                )}
              >
                {stepStatus === "completed" && <span className="fr-msteps__check">✓</span>}
              </div>
              {step.label && (
                <span
                  className={cn(
                    "fr-msteps__label",
                    stepStatus === "current" && "fr-msteps__label--current",
                    stepStatus === "pending" && "fr-msteps__label--pending",
                  )}
                >
                  {step.label}
                </span>
              )}
            </div>
            {index < steps.length - 1 && <div className="fr-msteps__divider" />}
          </div>
        );
      })}
    </div>
  );
}
