import { z } from "zod";

export const challengeStatusSchema = z.enum(["available", "locked"]);
export const difficultySchema = z.enum(["warmup", "working", "hard"]);
export const dataContractKindSchema = z.enum([
  "entity",
  "payload",
  "value-object",
]);
export const fieldTypeSchema = z.enum([
  "array",
  "boolean",
  "datetime",
  "enum",
  "markdown",
  "object",
  "string",
  "url",
]);
export const qualityGateStateSchema = z.enum(["passing", "pending", "failing"]);
export const pullRequestRiskSchema = z.enum(["low", "medium", "high"]);

export const qualityGateSchema = z.object({
  label: z.string().min(1),
  state: qualityGateStateSchema,
});

export const dataFieldContractSchema = z.object({
  name: z.string().min(1),
  type: fieldTypeSchema,
  required: z.boolean(),
  description: z.string().min(1),
  allowedValues: z.array(z.string().min(1)).optional(),
});

export const scenarioDataContractSchema = z.object({
  name: z.string().min(1),
  kind: dataContractKindSchema,
  description: z.string().min(1),
  fields: z.array(dataFieldContractSchema).min(1),
  displayRules: z.array(z.string().min(1)),
});

export const challengeSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  issue: z.string().min(1),
  difficulty: difficultySchema,
  status: challengeStatusSchema,
  summary: z.string().min(1),
  productGoal: z.string().min(1),
  reviewFocus: z.array(z.string().min(1)),
  dataContracts: z.array(scenarioDataContractSchema),
  gates: z.array(qualityGateSchema),
});

export const scenarioPackSchema = z.object({
  packId: z.string().min(1),
  version: z.string().min(1),
  title: z.string().min(1),
  challenges: z.array(challengeSchema).min(1),
});

export const pullRequestSnapshotSchema = z.object({
  id: z.number().int(),
  title: z.string().min(1),
  author: z.string().min(1),
  challengeSlug: z.string().min(1),
  risk: pullRequestRiskSchema,
  checks: z.array(qualityGateSchema),
});

export const pullRequestSnapshotsSchema = z.array(pullRequestSnapshotSchema);

export const benchmarkSummarySchema = z.object({
  totalChallenges: z.number().int().nonnegative(),
  availableChallenges: z.number().int().nonnegative(),
  openPullRequests: z.number().int().nonnegative(),
  highRiskPullRequests: z.number().int().nonnegative(),
  scenarioContracts: z.number().int().nonnegative(),
});

export type ChallengeStatus = z.infer<typeof challengeStatusSchema>;
export type Difficulty = z.infer<typeof difficultySchema>;
export type DataContractKind = z.infer<typeof dataContractKindSchema>;
export type FieldType = z.infer<typeof fieldTypeSchema>;
export type QualityGate = z.infer<typeof qualityGateSchema>;
export type DataFieldContract = z.infer<typeof dataFieldContractSchema>;
export type ScenarioDataContract = z.infer<typeof scenarioDataContractSchema>;
export type Challenge = z.infer<typeof challengeSchema>;
export type ScenarioPack = z.infer<typeof scenarioPackSchema>;
export type PullRequestSnapshot = z.infer<typeof pullRequestSnapshotSchema>;
export type BenchmarkSummary = z.infer<typeof benchmarkSummarySchema>;

export function parseScenarioPack(input: unknown): ScenarioPack {
  return scenarioPackSchema.parse(input);
}

export function parsePullRequestSnapshots(
  input: unknown,
): PullRequestSnapshot[] {
  return pullRequestSnapshotsSchema.parse(input);
}
