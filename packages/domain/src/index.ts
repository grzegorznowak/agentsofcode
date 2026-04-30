import type {
  BenchmarkSummary,
  Challenge,
  PullRequestSnapshot,
  ScenarioPack,
} from "@agentsofcode/contracts";

export function cloneChallenge(challenge: Challenge): Challenge {
  return {
    ...challenge,
    reviewFocus: [...challenge.reviewFocus],
    dataContracts: challenge.dataContracts.map((contract) => ({
      ...contract,
      fields: contract.fields.map((field) => ({
        ...field,
        allowedValues: field.allowedValues
          ? [...field.allowedValues]
          : undefined,
      })),
      displayRules: [...contract.displayRules],
    })),
    gates: challenge.gates.map((gate) => ({ ...gate })),
  };
}

export function cloneScenarioPack(pack: ScenarioPack): ScenarioPack {
  return {
    ...pack,
    challenges: pack.challenges.map(cloneChallenge),
  };
}

export function clonePullRequestSnapshot(
  pullRequest: PullRequestSnapshot,
): PullRequestSnapshot {
  return {
    ...pullRequest,
    checks: pullRequest.checks.map((check) => ({ ...check })),
  };
}

export function countScenarioContracts(challenges: Challenge[]): number {
  return challenges.reduce(
    (total, challenge) => total + challenge.dataContracts.length,
    0,
  );
}

export function summarizeBenchmarkState(
  challenges: Challenge[],
  pullRequests: PullRequestSnapshot[],
): BenchmarkSummary {
  return {
    totalChallenges: challenges.length,
    availableChallenges: challenges.filter(
      (challenge) => challenge.status === "available",
    ).length,
    openPullRequests: pullRequests.length,
    highRiskPullRequests: pullRequests.filter(
      (pullRequest) => pullRequest.risk === "high",
    ).length,
    scenarioContracts: countScenarioContracts(challenges),
  };
}
