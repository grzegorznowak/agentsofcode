import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  parsePullRequestSnapshots,
  parseScenarioPack,
  type PullRequestSnapshot,
  type ScenarioPack,
} from "@agentsofcode/contracts";

export interface CanonicalFixtures {
  scenarioPack: ScenarioPack;
  pullRequests: PullRequestSnapshot[];
}

const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const repositoryRoot = dirname(dirname(packageRoot));

export async function loadCanonicalFixtures(
  root = repositoryRoot,
): Promise<CanonicalFixtures> {
  const [scenarioPack, pullRequests] = await Promise.all([
    readJson(join(root, "fixtures", "default-scenario-pack.json")),
    readJson(join(root, "fixtures", "sample-pull-requests.json")),
  ]);

  return {
    scenarioPack: parseScenarioPack(scenarioPack),
    pullRequests: parsePullRequestSnapshots(pullRequests),
  };
}

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8")) as unknown;
}
