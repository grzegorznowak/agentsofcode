const directusUrl =
  process.env.DIRECTUS_URL?.replace(/\/+$/, "") ?? "http://127.0.0.1:8055";
const deadline = Date.now() + 60_000;

while (Date.now() < deadline) {
  try {
    const response = await fetch(`${directusUrl}/server/health`);
    if (response.ok) {
      process.exit(0);
    }
  } catch {
    // Directus is still booting.
  }

  await new Promise((resolve) => setTimeout(resolve, 1_000));
}

throw new Error(`Directus did not become healthy at ${directusUrl}`);
