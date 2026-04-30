import { describe, expect, it } from "vitest";

import defaultScenarioPackFixture from "../../../fixtures/default-scenario-pack.json";
import pullRequestFixtures from "../../../fixtures/sample-pull-requests.json";
import {
  parsePullRequestSnapshots,
  parseScenarioPack,
} from "@agentsofcode/contracts";
import {
  clonePullRequestSnapshot,
  cloneScenarioPack,
  countScenarioContracts,
  summarizeBenchmarkState,
} from "./index";

const scenarioPack = parseScenarioPack(defaultScenarioPackFixture);
const pullRequests = parsePullRequestSnapshots(pullRequestFixtures);

describe("domain benchmark logic", () => {
  it("preserves challenge ordering and current summary counts", () => {
    expect(scenarioPack.challenges.map((challenge) => challenge.issue)).toEqual(
      ["AOC-001", "AOC-002", "AOC-003"],
    );
    expect(
      summarizeBenchmarkState(scenarioPack.challenges, pullRequests),
    ).toEqual({
      totalChallenges: 3,
      availableChallenges: 2,
      openPullRequests: 2,
      highRiskPullRequests: 1,
      scenarioContracts: 5,
    });
  });

  it("counts expected data contracts for each scenario", () => {
    expect(countScenarioContracts(scenarioPack.challenges)).toBe(5);
    expect(scenarioPack.challenges[0].dataContracts[0].name).toBe(
      "ChallengeFilterState",
    );
    expect(
      scenarioPack.challenges[1].dataContracts[0].fields.map(
        (field) => field.name,
      ),
    ).toEqual([
      "id",
      "engineerName",
      "challengeIssue",
      "pullRequestUrl",
      "status",
      "notes",
      "createdAt",
    ]);
  });

  it("returns defensive copies of nested scenario pack data", () => {
    const copy = cloneScenarioPack(scenarioPack);
    copy.challenges[0].gates[0].state = "failing";
    copy.challenges[0].dataContracts[0].fields[0].name = "mutated";
    copy.challenges[0].dataContracts[0].displayRules.push("mutated rule");

    const freshCopy = cloneScenarioPack(scenarioPack);
    expect(freshCopy.challenges[0].gates[0].state).toBe("passing");
    expect(freshCopy.challenges[0].dataContracts[0].fields[0].name).toBe(
      "mode",
    );
    expect(freshCopy.challenges[0].dataContracts[0].displayRules).not.toContain(
      "mutated rule",
    );
  });

  it("returns defensive copies of pull request check data", () => {
    const copy = clonePullRequestSnapshot(pullRequests[0]);
    copy.checks[0].state = "failing";

    expect(clonePullRequestSnapshot(pullRequests[0]).checks[0].state).toBe(
      "passing",
    );
  });
});
