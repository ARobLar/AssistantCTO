import { runAgent, parseArtifact } from "./agents/runner";
import {
  SYSTEM_CONTEXT_PROMPT,
  CONTAINER_ARCHITECTURE_PROMPT,
  COMPONENT_ARCHITECTURE_PROMPT,
  CODE_AGENT_PROMPT,
  VALIDATOR_PROMPT,
} from "./agents/prompts";
import type {
  SessionState,
  PipelineStage,
  SystemContext,
  ContainerArchitecture,
  ComponentArchitecture,
  ImplementationRecord,
  ValidationReport,
} from "./types";

// ----------------------------------------------------------------
// Session persistence helpers
// ----------------------------------------------------------------

export async function loadSession(
  kv: KVNamespace,
  sessionId: string
): Promise<SessionState | null> {
  const raw = await kv.get(sessionId);
  if (!raw) return null;
  return JSON.parse(raw) as SessionState;
}

export async function saveSession(
  kv: KVNamespace,
  state: SessionState
): Promise<void> {
  state.updated_at = Date.now();
  await kv.put(state.session_id, JSON.stringify(state), {
    expirationTtl: 60 * 60 * 24 * 7, // 7 days
  });
}

export function newSession(projectDescription: string): SessionState {
  const id = crypto.randomUUID();
  return {
    session_id: id,
    project_description: projectDescription,
    stage: "idle",
    created_at: Date.now(),
    updated_at: Date.now(),
  };
}

// ----------------------------------------------------------------
// Stage runner — advances the pipeline one stage at a time.
// Each call is one Cloudflare Worker request / SSE stream.
// ----------------------------------------------------------------

export async function advancePipeline(opts: {
  state: SessionState;
  apiKey: string;
  onToken: (token: string) => void;
  onStageChange: (stage: PipelineStage) => void;
}): Promise<SessionState> {
  const { state, apiKey, onToken, onStageChange } = opts;

  switch (state.stage) {
    case "idle":
      return runL1(state, apiKey, onToken, onStageChange);

    case "l1_running":
      // Re-entrant: already running, return as-is
      return state;

    case "l1_validating":
      return validateL1(state, apiKey, onToken, onStageChange);

    case "l2_running":
      return state;

    case "l2_validating":
      return validateL2(state, apiKey, onToken, onStageChange);

    case "l3_running":
      return state;

    case "l3_validating":
      return validateL3(state, apiKey, onToken, onStageChange);

    case "l4_running":
      return state;

    case "l4_validating":
      return validateL4(state, apiKey, onToken, onStageChange);

    case "complete":
    case "blocked":
      return state;

    default:
      return state;
  }
}

// ----------------------------------------------------------------
// L1
// ----------------------------------------------------------------

async function runL1(
  state: SessionState,
  apiKey: string,
  onToken: (t: string) => void,
  onStageChange: (s: PipelineStage) => void
): Promise<SessionState> {
  onStageChange("l1_running");
  state.stage = "l1_running";

  const raw = await runAgent({
    apiKey,
    systemPrompt: SYSTEM_CONTEXT_PROMPT,
    userMessage: `Project description:\n\n${state.project_description}`,
    onToken,
  });

  const artifact = parseArtifact<SystemContext>(raw);
  state.l1_artifact = artifact;
  state.stage = "l1_validating";
  onStageChange("l1_validating");
  return state;
}

async function validateL1(
  state: SessionState,
  apiKey: string,
  onToken: (t: string) => void,
  onStageChange: (s: PipelineStage) => void
): Promise<SessionState> {
  if (!state.l1_artifact) throw new Error("No L1 artifact to validate");

  const raw = await runAgent({
    apiKey,
    systemPrompt: VALIDATOR_PROMPT,
    userMessage: buildValidatorMessage("L1", "L1→L2 gate", state.l1_artifact),
    onToken,
  });

  const report = parseArtifact<ValidationReport>(raw);
  state.l1_validation = report;

  if (
    report.verdict === "approved" ||
    report.verdict === "approved_with_warnings"
  ) {
    state.stage = "l2_running";
    onStageChange("l2_running");
    return runL2(state, apiKey, onToken, onStageChange);
  } else if (report.verdict === "rejected_revise_at_current_level") {
    state.stage = "l1_running";
    onStageChange("l1_running");
    return runL1(state, apiKey, onToken, onStageChange);
  } else {
    state.stage = "blocked";
    onStageChange("blocked");
    return state;
  }
}

// ----------------------------------------------------------------
// L2
// ----------------------------------------------------------------

async function runL2(
  state: SessionState,
  apiKey: string,
  onToken: (t: string) => void,
  onStageChange: (s: PipelineStage) => void
): Promise<SessionState> {
  if (!state.l1_artifact) throw new Error("L1 artifact required for L2");
  onStageChange("l2_running");
  state.stage = "l2_running";

  const raw = await runAgent({
    apiKey,
    systemPrompt: CONTAINER_ARCHITECTURE_PROMPT,
    userMessage: `L1 SystemContext artifact:\n\n${JSON.stringify(state.l1_artifact, null, 2)}`,
    onToken,
  });

  state.l2_artifact = parseArtifact<ContainerArchitecture>(raw);
  state.stage = "l2_validating";
  onStageChange("l2_validating");
  return validateL2(state, apiKey, onToken, onStageChange);
}

async function validateL2(
  state: SessionState,
  apiKey: string,
  onToken: (t: string) => void,
  onStageChange: (s: PipelineStage) => void
): Promise<SessionState> {
  if (!state.l2_artifact) throw new Error("No L2 artifact to validate");

  const raw = await runAgent({
    apiKey,
    systemPrompt: VALIDATOR_PROMPT,
    userMessage: buildValidatorMessage("L2", "L2→L3 gate", state.l2_artifact, {
      l1: state.l1_artifact,
    }),
    onToken,
  });

  const report = parseArtifact<ValidationReport>(raw);
  state.l2_validation = report;

  if (
    report.verdict === "approved" ||
    report.verdict === "approved_with_warnings"
  ) {
    state.stage = "l3_running";
    onStageChange("l3_running");
    return runL3(state, apiKey, onToken, onStageChange);
  } else if (report.verdict === "rejected_revise_at_current_level") {
    return runL2(state, apiKey, onToken, onStageChange);
  } else if (report.verdict === "rejected_escalate_to_prior_level") {
    state.stage = "l1_running";
    onStageChange("l1_running");
    return runL1(state, apiKey, onToken, onStageChange);
  } else {
    state.stage = "blocked";
    onStageChange("blocked");
    return state;
  }
}

// ----------------------------------------------------------------
// L3
// ----------------------------------------------------------------

async function runL3(
  state: SessionState,
  apiKey: string,
  onToken: (t: string) => void,
  onStageChange: (s: PipelineStage) => void
): Promise<SessionState> {
  if (!state.l2_artifact) throw new Error("L2 artifact required for L3");
  onStageChange("l3_running");
  state.stage = "l3_running";

  const raw = await runAgent({
    apiKey,
    systemPrompt: COMPONENT_ARCHITECTURE_PROMPT,
    userMessage: `L2 ContainerArchitecture artifact:\n\n${JSON.stringify(state.l2_artifact, null, 2)}`,
    onToken,
  });

  state.l3_artifact = parseArtifact<ComponentArchitecture>(raw);
  state.stage = "l3_validating";
  onStageChange("l3_validating");
  return validateL3(state, apiKey, onToken, onStageChange);
}

async function validateL3(
  state: SessionState,
  apiKey: string,
  onToken: (t: string) => void,
  onStageChange: (s: PipelineStage) => void
): Promise<SessionState> {
  if (!state.l3_artifact) throw new Error("No L3 artifact to validate");

  const raw = await runAgent({
    apiKey,
    systemPrompt: VALIDATOR_PROMPT,
    userMessage: buildValidatorMessage("L3", "L3→L4 gate", state.l3_artifact, {
      l1: state.l1_artifact,
      l2: state.l2_artifact,
    }),
    onToken,
  });

  const report = parseArtifact<ValidationReport>(raw);
  state.l3_validation = report;

  if (
    report.verdict === "approved" ||
    report.verdict === "approved_with_warnings"
  ) {
    state.stage = "l4_running";
    onStageChange("l4_running");
    return runL4(state, apiKey, onToken, onStageChange);
  } else if (report.verdict === "rejected_revise_at_current_level") {
    return runL3(state, apiKey, onToken, onStageChange);
  } else if (report.verdict === "rejected_escalate_to_prior_level") {
    state.stage = "l2_running";
    onStageChange("l2_running");
    return runL2(state, apiKey, onToken, onStageChange);
  } else {
    state.stage = "blocked";
    onStageChange("blocked");
    return state;
  }
}

// ----------------------------------------------------------------
// L4
// ----------------------------------------------------------------

async function runL4(
  state: SessionState,
  apiKey: string,
  onToken: (t: string) => void,
  onStageChange: (s: PipelineStage) => void
): Promise<SessionState> {
  if (!state.l3_artifact) throw new Error("L3 artifact required for L4");
  onStageChange("l4_running");
  state.stage = "l4_running";

  const raw = await runAgent({
    apiKey,
    systemPrompt: CODE_AGENT_PROMPT,
    userMessage: buildL4Message(state),
    onToken,
  });

  state.l4_artifact = parseArtifact<ImplementationRecord>(raw);
  state.stage = "l4_validating";
  onStageChange("l4_validating");
  return validateL4(state, apiKey, onToken, onStageChange);
}

async function validateL4(
  state: SessionState,
  apiKey: string,
  onToken: (t: string) => void,
  onStageChange: (s: PipelineStage) => void
): Promise<SessionState> {
  if (!state.l4_artifact) throw new Error("No L4 artifact to validate");

  const raw = await runAgent({
    apiKey,
    systemPrompt: VALIDATOR_PROMPT,
    userMessage: buildValidatorMessage("L4", "L4 final gate", state.l4_artifact, {
      l1: state.l1_artifact,
      l2: state.l2_artifact,
      l3: state.l3_artifact,
    }),
    onToken,
  });

  const report = parseArtifact<ValidationReport>(raw);
  state.l4_validation = report;

  if (
    report.verdict === "approved" ||
    report.verdict === "approved_with_warnings"
  ) {
    state.stage = "complete";
    onStageChange("complete");
  } else if (report.verdict === "rejected_revise_at_current_level") {
    return runL4(state, apiKey, onToken, onStageChange);
  } else if (report.verdict === "rejected_escalate_to_prior_level") {
    state.stage = "l3_running";
    onStageChange("l3_running");
    return runL3(state, apiKey, onToken, onStageChange);
  } else {
    state.stage = "blocked";
    onStageChange("blocked");
  }

  return state;
}

// ----------------------------------------------------------------
// Message builders
// ----------------------------------------------------------------

function buildValidatorMessage(
  stage: string,
  gate: string,
  artifact: unknown,
  context: Record<string, unknown> = {}
): string {
  const parts: string[] = [
    `Gate: ${gate}`,
    `Stage: ${stage}`,
    `\nArtifact to validate:\n${JSON.stringify(artifact, null, 2)}`,
  ];

  for (const [key, value] of Object.entries(context)) {
    if (value) {
      parts.push(`\nPrior ${key.toUpperCase()} artifact (for context):\n${JSON.stringify(value, null, 2)}`);
    }
  }

  return parts.join("\n");
}

function buildL4Message(state: SessionState): string {
  return [
    `L3 ComponentArchitecture artifact:\n${JSON.stringify(state.l3_artifact, null, 2)}`,
    `\nL2 ContainerArchitecture (for context):\n${JSON.stringify(state.l2_artifact, null, 2)}`,
    `\nL1 SystemContext (for context):\n${JSON.stringify(state.l1_artifact, null, 2)}`,
  ].join("\n");
}
