import { json } from "@sveltejs/kit";

import {
  getActiveScenarioPack,
  listChallenges,
  summarizeBenchmark,
} from "@agentsofcode/content";

export async function GET() {
  const [activePack, summary, challenges] = await Promise.all([
    getActiveScenarioPack(),
    summarizeBenchmark(),
    listChallenges(),
  ]);

  return json({
    activePack: {
      packId: activePack.packId,
      version: activePack.version,
      title: activePack.title,
    },
    summary,
    challenges,
  });
}
