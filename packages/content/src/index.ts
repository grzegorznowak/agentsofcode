import type {
  Challenge,
  PullRequestSnapshot,
  ScenarioPack,
} from "@agentsofcode/contracts";
import {
  getActiveScenarioPack as getDirectusActiveScenarioPack,
  listPullRequestSnapshots as listDirectusPullRequestSnapshots,
} from "@agentsofcode/directus";
import {
  clonePullRequestSnapshot,
  cloneScenarioPack,
  summarizeBenchmarkState,
} from "@agentsofcode/domain";

export async function getActiveScenarioPack(): Promise<ScenarioPack> {
  return cloneScenarioPack(await getDirectusActiveScenarioPack());
}

export async function listChallenges(): Promise<Challenge[]> {
  return (await getActiveScenarioPack()).challenges;
}

export async function listPullRequestSnapshots(): Promise<
  PullRequestSnapshot[]
> {
  return (await listDirectusPullRequestSnapshots()).map(
    clonePullRequestSnapshot,
  );
}

export async function summarizeBenchmark() {
  const [challenges, pullRequests] = await Promise.all([
    listChallenges(),
    listPullRequestSnapshots(),
  ]);

  return summarizeBenchmarkState(challenges, pullRequests);
}
