import { loadCanonicalFixtures } from "@agentsofcode/seeding";

type JsonObject = Record<string, unknown>;

const directusUrl =
  process.env.DIRECTUS_URL?.replace(/\/+$/, "") ?? "http://127.0.0.1:8055";
const adminEmail = process.env.DIRECTUS_ADMIN_EMAIL ?? "admin@example.com";
const adminPassword = process.env.DIRECTUS_ADMIN_PASSWORD ?? "admin-password";
const serviceToken =
  process.env.DIRECTUS_SERVICE_TOKEN ?? "agentsofcode-service-token";
const mode = process.argv[2] ?? "seed-if-empty";

async function main(): Promise<void> {
  if (!["seed-if-empty", "reset"].includes(mode)) {
    throw new Error(`Unknown bootstrap mode: ${mode}`);
  }

  const adminToken = await login();
  await ensureServiceToken(adminToken);
  await applySchema(adminToken);

  const existingPacks = await countItems(adminToken, "scenario_packs");
  if (mode === "reset") {
    await clearSeededData(adminToken);
  }

  if (mode === "reset" || existingPacks === 0) {
    const fixtures = await loadCanonicalFixtures();
    await seedFixtures(adminToken, fixtures);
  }
}

async function login(): Promise<string> {
  const response = await fetch(`${directusUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: adminEmail,
      password: adminPassword,
    }),
  });

  if (!response.ok) {
    throw new Error(`Directus admin login failed: ${await response.text()}`);
  }

  const body = (await response.json()) as { data: { access_token: string } };
  return body.data.access_token;
}

async function ensureServiceToken(token: string): Promise<void> {
  await request(token, "/users/me", {
    method: "PATCH",
    body: {
      token: serviceToken,
    },
  });
}

async function applySchema(token: string): Promise<void> {
  for (const collection of schema.collections) {
    await request(token, "/collections", {
      method: "POST",
      body: {
        collection: collection.name,
        meta: {
          icon: collection.icon,
          note: collection.note,
          singleton: false,
        },
        schema: {},
      },
      ignoreStatuses: [400],
    });
  }

  for (const field of schema.fields) {
    await request(token, `/fields/${field.collection}`, {
      method: "POST",
      body: {
        field: field.name,
        type: field.type,
        meta: {
          interface: field.interface,
          special: field.special,
          options: field.options,
        },
        schema: {
          default_value: field.defaultValue,
          is_nullable: field.nullable,
          is_unique: field.unique,
        },
      },
      ignoreStatuses: [400],
    });
  }
}

async function seedFixtures(
  token: string,
  fixtures: Awaited<ReturnType<typeof loadCanonicalFixtures>>,
): Promise<void> {
  const scenarioPack = await createItem(token, "scenario_packs", {
    pack_id: fixtures.scenarioPack.packId,
    version: fixtures.scenarioPack.version,
    title: fixtures.scenarioPack.title,
    active: true,
  });

  for (const [
    challengeIndex,
    challenge,
  ] of fixtures.scenarioPack.challenges.entries()) {
    const directusChallenge = await createItem(token, "challenges", {
      scenario_pack: scenarioPack.id,
      sort: challengeIndex + 1,
      slug: challenge.slug,
      title: challenge.title,
      issue: challenge.issue,
      difficulty: challenge.difficulty,
      status: challenge.status,
      summary: challenge.summary,
      product_goal: challenge.productGoal,
      review_focus: challenge.reviewFocus,
    });

    for (const [contractIndex, contract] of challenge.dataContracts.entries()) {
      const directusContract = await createItem(
        token,
        "scenario_data_contracts",
        {
          challenge: directusChallenge.id,
          sort: contractIndex + 1,
          name: contract.name,
          kind: contract.kind,
          description: contract.description,
          display_rules: contract.displayRules,
        },
      );

      for (const [fieldIndex, field] of contract.fields.entries()) {
        await createItem(token, "data_field_contracts", {
          data_contract: directusContract.id,
          sort: fieldIndex + 1,
          name: field.name,
          type: field.type,
          required: field.required,
          description: field.description,
          allowed_values: field.allowedValues ?? null,
        });
      }
    }

    for (const [gateIndex, gate] of challenge.gates.entries()) {
      await createItem(token, "quality_gates", {
        challenge: directusChallenge.id,
        sort: gateIndex + 1,
        label: gate.label,
        state: gate.state,
      });
    }
  }

  for (const pullRequest of fixtures.pullRequests) {
    const directusPullRequest = await createItem(
      token,
      "pull_request_snapshots",
      {
        external_id: pullRequest.id,
        title: pullRequest.title,
        author: pullRequest.author,
        challenge_slug: pullRequest.challengeSlug,
        risk: pullRequest.risk,
      },
    );

    for (const [checkIndex, check] of pullRequest.checks.entries()) {
      await createItem(token, "quality_gates", {
        pull_request_snapshot: directusPullRequest.id,
        sort: checkIndex + 1,
        label: check.label,
        state: check.state,
      });
    }
  }
}

async function clearSeededData(token: string): Promise<void> {
  for (const collection of [
    "quality_gates",
    "data_field_contracts",
    "scenario_data_contracts",
    "challenges",
    "pull_request_snapshots",
    "scenario_packs",
  ]) {
    const ids = await listIds(token, collection);
    for (const id of ids) {
      await request(token, `/items/${collection}/${id}`, { method: "DELETE" });
    }
  }
}

async function countItems(token: string, collection: string): Promise<number> {
  const response = await request<{ data: Array<{ count: string }> }>(
    token,
    `/items/${collection}?aggregate[count]=*`,
    { ignoreStatuses: [403, 404] },
  );

  return Number(response?.data?.[0]?.count ?? 0);
}

async function listIds(token: string, collection: string): Promise<number[]> {
  const response = await request<{ data: Array<{ id: number }> }>(
    token,
    `/items/${collection}?fields=id&limit=-1`,
  );

  return response.data.map((item) => item.id);
}

async function createItem(
  token: string,
  collection: string,
  body: JsonObject,
): Promise<JsonObject & { id: number }> {
  const response = await request<{ data: JsonObject & { id: number } }>(
    token,
    `/items/${collection}`,
    { method: "POST", body },
  );

  return response.data;
}

async function request<T = unknown>(
  token: string,
  path: string,
  options: {
    method?: string;
    body?: JsonObject;
    ignoreStatuses?: number[];
  } = {},
): Promise<T> {
  const response = await fetch(`${directusUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (options.ignoreStatuses?.includes(response.status)) {
    return undefined as T;
  }

  if (!response.ok) {
    throw new Error(
      `Directus ${options.method ?? "GET"} ${path} failed (${response.status}): ${await response.text()}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

const schema = {
  collections: [
    {
      name: "scenario_packs",
      icon: "folder_special",
      note: "Versioned challenge packs seeded from fixtures.",
    },
    {
      name: "challenges",
      icon: "flag",
      note: "Challenge ladder items for a scenario pack.",
    },
    {
      name: "scenario_data_contracts",
      icon: "schema",
      note: "Expected data contracts for a challenge.",
    },
    {
      name: "data_field_contracts",
      icon: "text_fields",
      note: "Field-level contract details.",
    },
    {
      name: "quality_gates",
      icon: "fact_check",
      note: "Quality gates attached to challenges or PR snapshots.",
    },
    {
      name: "pull_request_snapshots",
      icon: "source",
      note: "Sample PR queue entries for the dashboard.",
    },
  ],
  fields: [
    field("scenario_packs", "pack_id", "string", { unique: true }),
    field("scenario_packs", "version", "string"),
    field("scenario_packs", "title", "string"),
    field("scenario_packs", "active", "boolean", {
      defaultValue: false,
      interface: "boolean",
    }),
    field("challenges", "scenario_pack", "integer"),
    field("challenges", "sort", "integer", { nullable: true }),
    field("challenges", "slug", "string", { unique: true }),
    field("challenges", "title", "string"),
    field("challenges", "issue", "string"),
    field("challenges", "difficulty", "string"),
    field("challenges", "status", "string"),
    field("challenges", "summary", "text"),
    field("challenges", "product_goal", "text"),
    field("challenges", "review_focus", "json", {
      interface: "tags",
      special: ["cast-json"],
    }),
    field("scenario_data_contracts", "challenge", "integer"),
    field("scenario_data_contracts", "sort", "integer", { nullable: true }),
    field("scenario_data_contracts", "name", "string"),
    field("scenario_data_contracts", "kind", "string"),
    field("scenario_data_contracts", "description", "text"),
    field("scenario_data_contracts", "display_rules", "json", {
      interface: "tags",
      special: ["cast-json"],
    }),
    field("data_field_contracts", "data_contract", "integer"),
    field("data_field_contracts", "sort", "integer", { nullable: true }),
    field("data_field_contracts", "name", "string"),
    field("data_field_contracts", "type", "string"),
    field("data_field_contracts", "required", "boolean", {
      defaultValue: false,
      interface: "boolean",
    }),
    field("data_field_contracts", "description", "text"),
    field("data_field_contracts", "allowed_values", "json", {
      nullable: true,
      interface: "tags",
      special: ["cast-json"],
    }),
    field("quality_gates", "challenge", "integer", { nullable: true }),
    field("quality_gates", "pull_request_snapshot", "integer", {
      nullable: true,
    }),
    field("quality_gates", "sort", "integer", { nullable: true }),
    field("quality_gates", "label", "string"),
    field("quality_gates", "state", "string"),
    field("pull_request_snapshots", "external_id", "integer", {
      unique: true,
    }),
    field("pull_request_snapshots", "title", "string"),
    field("pull_request_snapshots", "author", "string"),
    field("pull_request_snapshots", "challenge_slug", "string"),
    field("pull_request_snapshots", "risk", "string"),
  ],
};

function field(
  collection: string,
  name: string,
  type: string,
  options: {
    defaultValue?: unknown;
    interface?: string;
    nullable?: boolean;
    options?: JsonObject;
    special?: string[];
    unique?: boolean;
  } = {},
) {
  return {
    collection,
    name,
    type,
    defaultValue: options.defaultValue,
    interface: options.interface ?? "input",
    nullable: options.nullable ?? false,
    options: options.options,
    special: options.special,
    unique: options.unique ?? false,
  };
}

await main();
