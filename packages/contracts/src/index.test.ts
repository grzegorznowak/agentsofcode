import { describe, expect, it } from "vitest";

import defaultScenarioPackFixture from "../../../fixtures/default-scenario-pack.json";
import pullRequestFixtures from "../../../fixtures/sample-pull-requests.json";
import {
  parsePullRequestSnapshots,
  parseScenarioPack,
  scenarioPackSchema,
} from "./index";

describe("contract validation", () => {
  it("accepts the canonical fixture inputs", () => {
    expect(parseScenarioPack(defaultScenarioPackFixture)).toMatchObject({
      packId: "default-agentsofcode",
      version: "0.2.0",
      title: "Agents of Code Starter Pack",
    });
    expect(parsePullRequestSnapshots(pullRequestFixtures)).toHaveLength(2);
  });

  it("rejects malformed scenario packs", () => {
    expect(() =>
      scenarioPackSchema.parse({
        packId: "broken",
        version: "0.1.0",
        title: "Broken",
        challenges: [],
      }),
    ).toThrow();
  });
});
