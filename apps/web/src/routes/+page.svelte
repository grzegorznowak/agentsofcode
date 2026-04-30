<script lang="ts">
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  const stateLabel = {
    passing: "Passing",
    pending: "Pending",
    failing: "Failing",
  };
</script>

<svelte:head>
  <title>Agents of Code</title>
  <meta
    name="description"
    content="A small full-stack benchmark application for evaluating agentic coding workflows with CURe reviews."
  />
</svelte:head>

<main class="shell">
  <section class="hero">
    <div>
      <p class="eyebrow">Agentic coding benchmark</p>
      <h1>Agents of Code</h1>
      <p class="lede">
        A compact SvelteKit app with issue-sized feature challenges, CI checks,
        and PRs designed to be reviewed by CURe.
      </p>
    </div>

    <div class="metrics" aria-label="Benchmark summary">
      <div>
        <strong>{data.summary.totalChallenges}</strong>
        <span>Challenges</span>
      </div>
      <div>
        <strong>{data.summary.availableChallenges}</strong>
        <span>Ready</span>
      </div>
      <div>
        <strong>{data.summary.openPullRequests}</strong>
        <span>Open PRs</span>
      </div>
      <div>
        <strong>{data.summary.highRiskPullRequests}</strong>
        <span>High risk</span>
      </div>
      <div>
        <strong>{data.summary.scenarioContracts}</strong>
        <span>Contracts</span>
      </div>
    </div>
  </section>

  <section class="panel" aria-labelledby="challenge-heading">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Challenge ladder</p>
        <h2 id="challenge-heading">Feature issues</h2>
        <p class="pack-meta">
          {data.activePack.title} · {data.activePack.packId}@{data.activePack
            .version}
        </p>
      </div>
      <a href="/api/challenges">JSON feed</a>
    </div>

    <div class="challenge-grid">
      {#each data.challenges as challenge}
        <article class="challenge-card">
          <div class="card-heading">
            <span class="issue">{challenge.issue}</span>
            <span class:locked={challenge.status === "locked"}
              >{challenge.status}</span
            >
          </div>
          <h3>{challenge.title}</h3>
          <p>{challenge.summary}</p>
          <dl>
            <div>
              <dt>Difficulty</dt>
              <dd>{challenge.difficulty}</dd>
            </div>
            <div>
              <dt>Review focus</dt>
              <dd>{challenge.reviewFocus.join(", ")}</dd>
            </div>
          </dl>

          <div
            class="contract-list"
            aria-label={`${challenge.title} expected data`}
          >
            <h4>Expected data</h4>
            {#each challenge.dataContracts as contract}
              <section class="contract">
                <div class="contract-heading">
                  <strong>{contract.name}</strong>
                  <span>{contract.kind}</span>
                </div>
                <p>{contract.description}</p>
                <ul>
                  {#each contract.fields as field}
                    <li>
                      <div>
                        <code>{field.name}</code>
                        {#if field.allowedValues}
                          <small>{field.allowedValues.join(", ")}</small>
                        {/if}
                      </div>
                      <span>{field.type}</span>
                      {#if field.required}
                        <em>required</em>
                      {:else}
                        <em>optional</em>
                      {/if}
                    </li>
                  {/each}
                </ul>
                <ol>
                  {#each contract.displayRules as rule}
                    <li>{rule}</li>
                  {/each}
                </ol>
              </section>
            {/each}
          </div>

          <div class="gate-row" aria-label={`${challenge.title} quality gates`}>
            {#each challenge.gates as gate}
              <span class={`gate ${gate.state}`}
                >{gate.label}: {stateLabel[gate.state]}</span
              >
            {/each}
          </div>
        </article>
      {/each}
    </div>
  </section>

  <section class="panel" aria-labelledby="pr-heading">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Review queue</p>
        <h2 id="pr-heading">Sample pull requests</h2>
      </div>
    </div>

    <div class="queue">
      {#each data.pullRequests as pullRequest}
        <article>
          <div>
            <span class="issue">#{pullRequest.id}</span>
            <h3>{pullRequest.title}</h3>
            <p>
              {pullRequest.author} · {pullRequest.challengeSlug} · {pullRequest.risk}
              risk
            </p>
          </div>
          <div class="gate-row">
            {#each pullRequest.checks as check}
              <span class={`gate ${check.state}`}
                >{check.label}: {stateLabel[check.state]}</span
              >
            {/each}
          </div>
        </article>
      {/each}
    </div>
  </section>
</main>

<style>
  :global(body) {
    margin: 0;
    background: #f7f4ee;
    color: #172026;
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
  }

  :global(*) {
    box-sizing: border-box;
  }

  .shell {
    width: min(1180px, calc(100% - 32px));
    margin: 0 auto;
    padding: 40px 0 56px;
  }

  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(280px, 460px);
    gap: 32px;
    align-items: end;
    padding: 40px 0;
  }

  .eyebrow {
    margin: 0 0 8px;
    color: #52636f;
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0;
    text-transform: uppercase;
  }

  h1,
  h2,
  h3,
  p {
    margin-top: 0;
  }

  h1 {
    margin-bottom: 16px;
    font-size: clamp(2.6rem, 6vw, 5.2rem);
    line-height: 0.96;
  }

  h2 {
    margin-bottom: 0;
    font-size: 1.5rem;
  }

  h3 {
    margin-bottom: 10px;
    font-size: 1.05rem;
  }

  .lede {
    max-width: 680px;
    color: #40515c;
    font-size: 1.12rem;
    line-height: 1.55;
  }

  .metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .metrics div,
  .challenge-card,
  .queue article {
    border: 1px solid #d9d3c8;
    border-radius: 8px;
    background: #fffdf9;
  }

  .metrics div {
    padding: 18px;
  }

  .metrics strong {
    display: block;
    color: #0f6f5f;
    font-size: 2rem;
  }

  .metrics span {
    color: #52636f;
    font-size: 0.88rem;
  }

  .panel {
    margin-top: 28px;
  }

  .section-heading {
    display: flex;
    justify-content: space-between;
    gap: 20px;
    align-items: end;
    margin-bottom: 16px;
  }

  .section-heading a {
    color: #075f8c;
    font-weight: 700;
  }

  .pack-meta {
    margin: 6px 0 0;
    color: #52636f;
    font-size: 0.9rem;
  }

  .challenge-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }

  .challenge-card {
    display: flex;
    min-height: 520px;
    flex-direction: column;
    padding: 20px;
  }

  .challenge-card p,
  .queue p {
    color: #40515c;
    line-height: 1.5;
  }

  .card-heading,
  .gate-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .card-heading {
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .issue,
  .card-heading span:last-child,
  .gate {
    border-radius: 999px;
    padding: 5px 9px;
    font-size: 0.76rem;
    font-weight: 750;
  }

  .issue {
    background: #e7f0f6;
    color: #075f8c;
  }

  .card-heading span:last-child {
    background: #eaf6ef;
    color: #13764f;
    text-transform: capitalize;
  }

  .card-heading .locked {
    background: #f2ece2;
    color: #775b26;
  }

  dl {
    display: grid;
    gap: 12px;
    margin: 14px 0 18px;
  }

  dt {
    color: #52636f;
    font-size: 0.76rem;
    font-weight: 750;
    text-transform: uppercase;
  }

  dd {
    margin: 4px 0 0;
    line-height: 1.45;
  }

  .contract-list {
    display: grid;
    gap: 10px;
    margin: 0 0 18px;
  }

  .contract-list h4 {
    margin: 0;
    color: #52636f;
    font-size: 0.76rem;
    font-weight: 750;
    text-transform: uppercase;
  }

  .contract {
    border-left: 3px solid #0f6f5f;
    padding-left: 10px;
  }

  .contract-heading {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
  }

  .contract-heading strong {
    font-size: 0.92rem;
  }

  .contract-heading span {
    border-radius: 999px;
    background: #e7f0f6;
    color: #075f8c;
    padding: 3px 8px;
    font-size: 0.72rem;
    font-weight: 750;
  }

  .contract p {
    margin: 6px 0 8px;
    font-size: 0.88rem;
  }

  .contract ul,
  .contract ol {
    display: grid;
    gap: 6px;
    margin: 0;
  }

  .contract ul {
    padding: 0;
    list-style: none;
  }

  .contract ul li {
    display: grid;
    grid-template-columns: minmax(90px, 1fr) auto auto;
    gap: 8px;
    align-items: center;
    color: #40515c;
    font-size: 0.82rem;
  }

  .contract ol {
    margin-top: 10px;
    padding-left: 18px;
  }

  .contract ol li {
    color: #40515c;
    font-size: 0.82rem;
    line-height: 1.4;
  }

  .contract code {
    color: #172026;
    font-family:
      "SFMono-Regular", Consolas, "Liberation Mono", ui-monospace, monospace;
    overflow-wrap: anywhere;
  }

  .contract small {
    display: block;
    margin-top: 2px;
    color: #52636f;
    line-height: 1.35;
  }

  .contract ul li span,
  .contract ul li em {
    color: #52636f;
    font-style: normal;
  }

  .gate-row {
    margin-top: auto;
  }

  .gate {
    background: #eef1f3;
    color: #40515c;
  }

  .gate.passing {
    background: #e1f5ec;
    color: #13764f;
  }

  .gate.pending {
    background: #fff1cf;
    color: #785b00;
  }

  .gate.failing {
    background: #ffe1dd;
    color: #9a341f;
  }

  .queue {
    display: grid;
    gap: 12px;
  }

  .queue article {
    display: flex;
    justify-content: space-between;
    gap: 20px;
    align-items: center;
    padding: 18px;
  }

  .queue h3 {
    margin: 6px 0;
  }

  .queue p {
    margin-bottom: 0;
  }

  @media (max-width: 880px) {
    .hero,
    .challenge-grid {
      grid-template-columns: 1fr;
    }

    .metrics {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .challenge-card {
      min-height: auto;
    }

    .queue article,
    .section-heading {
      align-items: flex-start;
      flex-direction: column;
    }
  }

  @media (max-width: 520px) {
    .metrics,
    .contract ul li {
      grid-template-columns: 1fr;
    }
  }
</style>
