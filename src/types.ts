// ============================================================
// Shared primitives
// ============================================================

export type IssueId = string; // e.g. "ISSUE-001"

// ============================================================
// L1 — System Context Artifact
// ============================================================

export interface Stakeholder {
  name: string;
  role: string;
  primary_concerns: string[];
}

export interface ExternalSystem {
  name: string;
  type: "upstream" | "downstream" | "bidirectional" | "out_of_scope";
  interaction_summary: string;
}

export interface Capability {
  id: string; // e.g. "CAP-001"
  name: string;
  description: string;
  priority: "must_have" | "should_have" | "nice_to_have";
}

export interface SystemConstraint {
  id: string;
  type: "technical" | "business" | "regulatory" | "team";
  description: string;
}

export interface OpenQuestion {
  id: IssueId;
  question: string;
  impact: "high" | "medium" | "low";
  owner?: string;
}

export interface SystemContext {
  schema_version: "1.0";
  system_name: string;
  core_goal: string;
  stakeholders: Stakeholder[];
  external_systems: ExternalSystem[];
  capabilities: Capability[];
  constraints: SystemConstraint[];
  open_questions: OpenQuestion[];
}

// ============================================================
// L2 — Container Architecture Artifact
// ============================================================

export type ContainerType =
  | "web_app"
  | "api"
  | "worker"
  | "database"
  | "cache"
  | "message_queue"
  | "external";

export interface Interface {
  name: string;
  protocol: string;
  description: string;
}

export interface Container {
  id: string; // e.g. "CNT-001"
  name: string;
  type: ContainerType;
  responsibility: string;
  recommended_technology: string;
  exposes_interfaces: Interface[];
  depends_on: string[]; // Container ids
  covers_capabilities: string[]; // Capability ids
  scalability_notes: string;
  deployment_notes: string;
}

export interface ContainerRelationship {
  from: string;
  to: string;
  label: string;
  protocol: string;
}

export interface ExternalSystemMapping {
  external_system_name: string;
  interacting_container_id: string;
  interaction_notes: string;
}

export interface TechnologyDecision {
  id: string;
  decision: string;
  rationale: string;
  alternatives_considered: string[];
}

export interface CrossCuttingConcern {
  area: string;
  approach: string;
}

export interface ContainerArchitecture {
  schema_version: "1.0";
  system_name: string;
  containers: Container[];
  container_relationships: ContainerRelationship[];
  external_system_mappings: ExternalSystemMapping[];
  technology_decisions: TechnologyDecision[];
  cross_cutting_concerns: CrossCuttingConcern[];
  constraints_inherited: string[]; // SystemConstraint ids
  open_questions: OpenQuestion[];
}

// ============================================================
// L3 — Component Architecture Artifact
// ============================================================

export type ComponentType =
  | "service"
  | "repository"
  | "controller"
  | "factory"
  | "adapter"
  | "facade"
  | "utility"
  | "model";

export type Statefulness = "stateless" | "stateful" | "externally_stateful";
export type TestingScope = "unit" | "integration" | "e2e" | "none";

export interface PublicInterface {
  method_or_endpoint: string;
  signature: string;
  description: string;
}

export interface Component {
  id: string; // e.g. "CMP-001"
  name: string;
  type: ComponentType;
  parent_container_id: string;
  responsibility: string;
  public_interfaces: PublicInterface[];
  depends_on: string[]; // Component ids
  statefulness: Statefulness;
  testing_scope: TestingScope;
  implementation_notes: string;
}

export interface ComponentRelationship {
  from: string;
  to: string;
  label: string;
}

export interface InterfaceContract {
  interface_id: string;
  provider_component_id: string;
  consumer_component_ids: string[];
  contract_description: string;
}

export interface ComponentArchitecture {
  schema_version: "1.0";
  system_name: string;
  components: Component[];
  component_relationships: ComponentRelationship[];
  interface_contracts: InterfaceContract[];
  data_flow_notes: string;
  cross_cutting_concerns: CrossCuttingConcern[];
  constraints_inherited: string[];
  open_questions: OpenQuestion[];
}

// ============================================================
// L4 — Implementation Record Artifact
// ============================================================

export type FileStatus = "created" | "modified" | "deleted";

export interface FileChange {
  path: string;
  status: FileStatus;
  description: string;
}

export interface ImplementedInterface {
  component_id: string;
  interface_name: string;
  notes: string;
}

export interface DependencyConsumed {
  package_name: string;
  version: string;
  reason: string;
}

export interface TestAdded {
  file_path: string;
  test_type: TestingScope;
  covers_component_id: string;
  description: string;
}

export interface ValidationResult {
  check: string;
  passed: boolean;
  notes: string;
}

export interface ArchitectureComplianceReport {
  compliant: boolean;
  deviations: string[];
  justifications: string[];
}

export interface FollowUpHandoff {
  target_level: "L1" | "L2" | "L3" | "L4" | "Validator";
  reason: string;
  artifact_ref?: string;
}

export interface ImplementationRecord {
  schema_version: "1.0";
  system_name: string;
  scope_description: string;
  files_created: FileChange[];
  files_modified: FileChange[];
  public_interfaces_implemented: ImplementedInterface[];
  dependencies_consumed: DependencyConsumed[];
  tests_added: TestAdded[];
  validation_results: ValidationResult[];
  architecture_compliance_report: ArchitectureComplianceReport;
  open_questions: OpenQuestion[];
  follow_up_handoffs_needed: FollowUpHandoff[];
}

// ============================================================
// Validator / Team Lead Artifact
// ============================================================

export type Verdict =
  | "approved"
  | "approved_with_warnings"
  | "rejected_revise_at_current_level"
  | "rejected_escalate_to_prior_level"
  | "blocked_pending_human_input";

export type IssueSeverity = "critical" | "major" | "minor" | "advisory";

export interface ValidationIssue {
  id: IssueId;
  severity: IssueSeverity;
  description: string;
  location?: string;
  suggested_fix?: string;
}

export interface EscalationRecommendation {
  escalate: boolean;
  target_level?: "L1" | "L2" | "L3" | "L4";
  reason?: string;
}

export type StageValidated = "L1" | "L2" | "L3" | "L4";

export interface ValidationReport {
  schema_version: "1.0";
  gate: string;
  stage_validated: StageValidated;
  verdict: Verdict;
  issues: ValidationIssue[];
  required_fixes: string[];
  escalation_recommendation: EscalationRecommendation;
  approved_handoff_payload?: SystemContext | ContainerArchitecture | ComponentArchitecture | ImplementationRecord;
}

// ============================================================
// Pipeline Session State
// ============================================================

export type PipelineStage =
  | "idle"
  | "l1_running"
  | "l1_validating"
  | "l2_running"
  | "l2_validating"
  | "l3_running"
  | "l3_validating"
  | "l4_running"
  | "l4_validating"
  | "complete"
  | "blocked";

export interface SessionState {
  session_id: string;
  project_description: string;
  stage: PipelineStage;
  l1_artifact?: SystemContext;
  l1_validation?: ValidationReport;
  l2_artifact?: ContainerArchitecture;
  l2_validation?: ValidationReport;
  l3_artifact?: ComponentArchitecture;
  l3_validation?: ValidationReport;
  l4_artifact?: ImplementationRecord;
  l4_validation?: ValidationReport;
  created_at: number;
  updated_at: number;
}

// ============================================================
// Cloudflare Worker bindings
// ============================================================

export interface Env {
  ANTHROPIC_API_KEY: string;
  SESSIONS: KVNamespace;
}
