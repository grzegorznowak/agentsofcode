# Agents of Code

Agents of Code is a compact full-stack benchmark for **evaluating agentic coding workflows.** It works like a small Advent of Code ladder: each issue describes one feature assignment, an engineer takes it on in a pull request, and the operator reviews the final PR with [CURe](https://github.com/grzegorznowak/CURe).

I.e., when you have successfully passed a task, you are more than welcome to share your workflow and I will put it up in this very README file for future generations of agenticoders.
If you don't, that is still a useful signal: maybe the workflow needs tuning, maybe the task is underspecified, or maybe my contraption is simply rubbish. Which I won't even try defending.

The architecture is intentionally very much vibbed and a little more elaborate than a tiny demo app needs. Real engineering work often starts with an application that already has too many moving parts, a half-reasonable data model, and some decisions that feel more rushed than designed. This setup gives strong engineers that same texture in a controlled form: tame the system, respect the boundaries, and make the smallest coherent change that solves the assignment.

## Assignment Model

1. Pick one AOC issue.
2. Implement only the selected assignment.
3. Open a pull request into the canonical repo.
4. In the PR, clearly state which AOC task it solves and summarize the implementation.

## Scoring

The ladder is worth 100 points total:

- [`AOC-001: Challenge Ladder Filter`](https://github.com/grzegorznowak/agentsofcode/issues/1) is worth 10 points.
- [`AOC-002: Benchmark Run Log`](https://github.com/grzegorznowak/agentsofcode/issues/2) is worth 35 points.
- [`AOC-003: Challenge Search`](https://github.com/grzegorznowak/agentsofcode/issues/3) is worth 55 points.

Scoring is binary per task: CURe APPROVE on the first review earns the full task value. Anything else earns 0 points. No reruns.

---

Built to be judged by [CURe](https://github.com/grzegorznowak/CURe): a code-review agent that reads the PR, reasons over the diff and surrounding codebase, and returns the acceptance signal for this benchmark. It's not a swiss-army knife. It will not run frontend tests or do user journeys. Nor will it make sure that all the scenarios pass, but it's quite damn good at spotting problems at their core ALONG with following the original specs and it has already become a meme in my own team as one of the hardest implementation bars to clear.
It's also the only tool I know that is fire-and-forget and the results are always in exactly the same shape. Perfect for this kind of stunt.
