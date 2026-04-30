import {
  getActiveScenarioPack,
  listChallenges,
  listPullRequestSnapshots,
  summarizeBenchmark,
} from "@agentsofcode/content";

export async function load() {
  const [activePack, challenges, pullRequests, summary] = await Promise.all([
    getActiveScenarioPack(),
    listChallenges(),
    listPullRequestSnapshots(),
    summarizeBenchmark(),
  ]);

  return {
    activePack: {
      packId: activePack.packId,
      version: activePack.version,
      title: activePack.title,
    },
    challenges,
    pullRequests,
    summary,
  };
}
