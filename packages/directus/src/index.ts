import {
  parsePullRequestSnapshots,
  parseScenarioPack,
  type Challenge,
  type DataFieldContract,
  type PullRequestSnapshot,
  type QualityGate,
  type ScenarioDataContract,
  type ScenarioPack,
} from "@agentsofcode/contracts";

export interface DirectusConfig {
  url: string;
  serviceToken: string;
}

interface DirectusListResponse<T> {
  data: T[];
}

interface DirectusSingletonResponse<T> {
  data: T;
}

interface DirectusQualityGate {
  label: string;
  state: QualityGate["state"];
}

interface DirectusDataFieldContract {
  id: number;
  name: string;
  type: DataFieldContract["type"];
  required: boolean | 0 | 1;
  description: string;
  allowed_values?: string[] | null;
  data_contract: number;
  sort?: number | null;
}

interface DirectusScenarioDataContract {
  id: number;
  name: string;
  kind: ScenarioDataContract["kind"];
  description: string;
  display_rules?: string[] | null;
  challenge: number;
  sort?: number | null;
}

interface DirectusChallenge {
  id: number;
  slug: string;
  title: string;
  issue: string;
  difficulty: Challenge["difficulty"];
  status: Challenge["status"];
  summary: string;
  product_goal: string;
  review_focus?: string[] | null;
  scenario_pack: number;
  sort?: number | null;
}

interface DirectusScenarioPack {
  id: number;
  pack_id: string;
  version: string;
  title: string;
  active: boolean;
}

interface DirectusPullRequestSnapshot {
  id: number;
  external_id: number;
  title: string;
  author: string;
  challenge_slug: string;
  risk: PullRequestSnapshot["risk"];
}

interface DirectusDataset {
  challenges: DirectusChallenge[];
  contracts: DirectusScenarioDataContract[];
  fields: DirectusDataFieldContract[];
  challengeGates: Map<number, DirectusQualityGate[]>;
}

export function readDirectusConfig(env = process.env): DirectusConfig {
  const url = env.DIRECTUS_URL;
  const serviceToken = env.DIRECTUS_SERVICE_TOKEN;

  if (!url) {
    throw new Error("DIRECTUS_URL is required for Directus-backed content");
  }

  if (!serviceToken) {
    throw new Error(
      "DIRECTUS_SERVICE_TOKEN is required for Directus-backed content",
    );
  }

  return {
    url: url.replace(/\/+$/, ""),
    serviceToken,
  };
}

async function directusRequest<T>(
  config: DirectusConfig,
  path: string,
): Promise<T> {
  const response = await fetch(`${config.url}${path}`, {
    headers: {
      Authorization: `Bearer ${config.serviceToken}`,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Directus request failed (${response.status}) for ${path}: ${body}`,
    );
  }

  return (await response.json()) as T;
}

export function mapDirectusScenarioPack(
  pack: DirectusScenarioPack,
  dataset: DirectusDataset,
): ScenarioPack {
  const challenges = dataset.challenges.map((challenge) =>
    mapDirectusChallenge(challenge, dataset),
  );

  return parseScenarioPack({
    packId: pack.pack_id,
    version: pack.version,
    title: pack.title,
    challenges,
  });
}

export function mapDirectusChallenge(
  challenge: DirectusChallenge,
  dataset: DirectusDataset,
): Challenge {
  return {
    slug: challenge.slug,
    title: challenge.title,
    issue: challenge.issue,
    difficulty: challenge.difficulty,
    status: challenge.status,
    summary: challenge.summary,
    productGoal: challenge.product_goal,
    reviewFocus: challenge.review_focus ?? [],
    dataContracts: dataset.contracts
      .filter((contract) => contract.challenge === challenge.id)
      .map((contract) =>
        mapDirectusDataContract(
          contract,
          dataset.fields.filter((field) => field.data_contract === contract.id),
        ),
      ),
    gates: dataset.challengeGates.get(challenge.id) ?? [],
  };
}

export function mapDirectusDataContract(
  contract: DirectusScenarioDataContract,
  fields: DirectusDataFieldContract[] = [],
): ScenarioDataContract {
  return {
    name: contract.name,
    kind: contract.kind,
    description: contract.description,
    fields: fields.map(mapDirectusDataField),
    displayRules: contract.display_rules ?? [],
  };
}

export function mapDirectusDataField(
  field: DirectusDataFieldContract,
): DataFieldContract {
  return {
    name: field.name,
    type: field.type,
    required: Boolean(field.required),
    description: field.description,
    allowedValues: field.allowed_values ?? undefined,
  };
}

export function mapDirectusPullRequestSnapshot(
  pullRequest: DirectusPullRequestSnapshot,
  checks: DirectusQualityGate[] = [],
): PullRequestSnapshot {
  return {
    id: pullRequest.external_id,
    title: pullRequest.title,
    author: pullRequest.author,
    challengeSlug: pullRequest.challenge_slug,
    risk: pullRequest.risk,
    checks,
  };
}

export async function getActiveScenarioPack(
  config = readDirectusConfig(),
): Promise<ScenarioPack> {
  const params = new URLSearchParams({
    "filter[active][_eq]": "true",
    limit: "1",
    sort: "id",
  });
  const response = await directusRequest<
    DirectusListResponse<DirectusScenarioPack>
  >(config, `/items/scenario_packs?${params.toString()}`);
  const [pack] = response.data;

  if (!pack) {
    throw new Error("No active scenario pack found in Directus");
  }

  const [challenges, contracts, fields, gates] = await Promise.all([
    listDirectusItems<DirectusChallenge>(
      config,
      "challenges",
      new URLSearchParams({
        "filter[scenario_pack][_eq]": String(pack.id),
        sort: "sort,id",
      }),
    ),
    listDirectusItems<DirectusScenarioDataContract>(
      config,
      "scenario_data_contracts",
      new URLSearchParams({ sort: "sort,id" }),
    ),
    listDirectusItems<DirectusDataFieldContract>(
      config,
      "data_field_contracts",
      new URLSearchParams({ sort: "sort,id" }),
    ),
    listDirectusItems<DirectusQualityGate & { challenge: number }>(
      config,
      "quality_gates",
      new URLSearchParams({
        "filter[challenge][_nnull]": "true",
        sort: "sort,id",
      }),
    ),
  ]);
  const challengeIds = new Set(challenges.map((challenge) => challenge.id));
  const contractChallengeIds = new Set(
    challenges.map((challenge) => challenge.id),
  );
  const contractIds = new Set(
    contracts
      .filter((contract) => contractChallengeIds.has(contract.challenge))
      .map((contract) => contract.id),
  );
  const challengeGates = new Map<number, DirectusQualityGate[]>();

  for (const gate of gates) {
    if (!challengeIds.has(gate.challenge)) {
      continue;
    }

    challengeGates.set(gate.challenge, [
      ...(challengeGates.get(gate.challenge) ?? []),
      { label: gate.label, state: gate.state },
    ]);
  }

  return mapDirectusScenarioPack(pack, {
    challenges,
    contracts: contracts.filter((contract) =>
      contractChallengeIds.has(contract.challenge),
    ),
    fields: fields.filter((field) => contractIds.has(field.data_contract)),
    challengeGates,
  });
}

export async function listPullRequestSnapshots(
  config = readDirectusConfig(),
): Promise<PullRequestSnapshot[]> {
  const params = new URLSearchParams({
    sort: "external_id",
  });
  const response = await directusRequest<
    DirectusListResponse<DirectusPullRequestSnapshot>
  >(config, `/items/pull_request_snapshots?${params.toString()}`);

  const pullRequestIds = new Set(
    response.data.map((pullRequest) => pullRequest.id),
  );
  const gates = await listDirectusItems<
    DirectusQualityGate & { pull_request_snapshot: number }
  >(
    config,
    "quality_gates",
    new URLSearchParams({
      "filter[pull_request_snapshot][_nnull]": "true",
      sort: "sort,id",
    }),
  );
  const gatesByPullRequest = new Map<number, DirectusQualityGate[]>();

  for (const gate of gates) {
    if (!pullRequestIds.has(gate.pull_request_snapshot)) {
      continue;
    }

    gatesByPullRequest.set(gate.pull_request_snapshot, [
      ...(gatesByPullRequest.get(gate.pull_request_snapshot) ?? []),
      { label: gate.label, state: gate.state },
    ]);
  }

  return parsePullRequestSnapshots(
    response.data.map((pullRequest) =>
      mapDirectusPullRequestSnapshot(
        pullRequest,
        gatesByPullRequest.get(pullRequest.id) ?? [],
      ),
    ),
  );
}

async function listDirectusItems<T>(
  config: DirectusConfig,
  collection: string,
  params: URLSearchParams,
): Promise<T[]> {
  const response = await directusRequest<DirectusListResponse<T>>(
    config,
    `/items/${collection}?${params.toString()}`,
  );

  return response.data;
}

export async function countScenarioPacks(
  config: DirectusConfig,
): Promise<number> {
  const params = new URLSearchParams({
    "aggregate[count]": "*",
  });
  const response = await directusRequest<
    DirectusSingletonResponse<Array<{ count: string }>>
  >(config, `/items/scenario_packs?${params.toString()}`);

  return Number(response.data[0]?.count ?? 0);
}
