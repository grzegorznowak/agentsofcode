import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const projectRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "..",
);
const sampleInputsPath = join(projectRoot, "fixtures", "sample-inputs");

function readSampleJson<T>(fileName: string): T {
  return JSON.parse(
    readFileSync(join(sampleInputsPath, fileName), "utf8"),
  ) as T;
}

describe("sample input fixtures", () => {
  it("keeps all sample JSON files parseable", () => {
    const jsonFiles = readdirSync(sampleInputsPath)
      .filter((fileName) => fileName.endsWith(".json"))
      .sort();

    expect(jsonFiles).toEqual([
      "aoc-001-filter-modes.json",
      "aoc-002-run-log-submissions.json",
      "aoc-003-search-examples.json",
    ]);

    for (const fileName of jsonFiles) {
      expect(() => readSampleJson(fileName)).not.toThrow();
    }
  });

  it("provides filter modes for AOC-001", () => {
    const fixture = readSampleJson<{
      issue: string;
      modes: string[];
      initialMode: string;
    }>("aoc-001-filter-modes.json");

    expect(fixture.issue).toBe("AOC-001");
    expect(fixture.modes).toEqual(["all", "available", "locked"]);
    expect(fixture.initialMode).toBe("all");
  });

  it("provides valid and invalid run-log submissions for AOC-002", () => {
    const fixture = readSampleJson<{
      issue: string;
      validSubmissions: unknown[];
      invalidSubmissions: unknown[];
      expectedOrdering: string;
    }>("aoc-002-run-log-submissions.json");

    expect(fixture.issue).toBe("AOC-002");
    expect(fixture.validSubmissions).toHaveLength(3);
    expect(fixture.invalidSubmissions).toHaveLength(3);
    expect(fixture.expectedOrdering).toBe("createdAt-descending");
  });

  it("provides search examples for AOC-003", () => {
    const fixture = readSampleJson<{
      issue: string;
      queries: Array<{
        query: string;
        expectedIssues: string[];
      }>;
    }>("aoc-003-search-examples.json");

    expect(fixture.issue).toBe("AOC-003");
    expect(fixture.queries.map((example) => example.query)).toEqual([
      "run log",
      "locked",
      "",
    ]);
    expect(fixture.queries[0].expectedIssues).toEqual(["AOC-002"]);
    expect(fixture.queries[2].expectedIssues).toEqual([]);
  });
});
