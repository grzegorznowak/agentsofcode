import { describe, expect, it } from "vitest";

import {
  mapDirectusDataContract,
  mapDirectusDataField,
  mapDirectusPullRequestSnapshot,
  readDirectusConfig,
} from "./index";

describe("Directus mapping", () => {
  it("maps snake_case field payloads to contract fields", () => {
    expect(
      mapDirectusDataField({
        id: 1,
        data_contract: 2,
        name: "status",
        type: "enum",
        required: true,
        description: "Current state",
        allowed_values: ["queued", "accepted"],
      }),
    ).toEqual({
      name: "status",
      type: "enum",
      required: true,
      description: "Current state",
      allowedValues: ["queued", "accepted"],
    });
  });

  it("maps empty optional arrays without losing required shape", () => {
    expect(
      mapDirectusDataContract({
        id: 10,
        challenge: 20,
        name: "BenchmarkRun",
        kind: "entity",
        description: "Run data",
        display_rules: null,
      }),
    ).toEqual({
      name: "BenchmarkRun",
      kind: "entity",
      description: "Run data",
      fields: [],
      displayRules: [],
    });
  });

  it("maps PR snapshots with provided quality gates", () => {
    expect(
      mapDirectusPullRequestSnapshot(
        {
          id: 7,
          external_id: 42,
          title: "Add durable run history",
          author: "engineer-alpha",
          challenge_slug: "run-log",
          risk: "medium",
        },
        [{ label: "ci", state: "passing" }],
      ),
    ).toEqual({
      id: 42,
      title: "Add durable run history",
      author: "engineer-alpha",
      challengeSlug: "run-log",
      risk: "medium",
      checks: [{ label: "ci", state: "passing" }],
    });
  });

  it("requires server-side Directus configuration", () => {
    expect(() =>
      readDirectusConfig({ DIRECTUS_URL: "http://localhost:8055" }),
    ).toThrow("DIRECTUS_SERVICE_TOKEN");
  });
});
