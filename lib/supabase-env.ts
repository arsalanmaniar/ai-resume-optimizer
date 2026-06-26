// Centralized validation + logging for Supabase environment variables.
//
// A misconfigured URL/key is the #1 cause of "TypeError: Failed to fetch" during
// signup/login: the browser issues a request to a host that does not exist
// (e.g. https://placeholder.supabase.co) and the fetch rejects at the network
// layer before any HTTP response is returned. We surface that here with a clear,
// actionable message instead of the opaque fetch error.

const PLACEHOLDER_HINTS = [
  "placeholder",
  "your-project",
  "your_project",
  "example.supabase.co",
  "<",
  "xxxx",
];

function looksLikePlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return PLACEHOLDER_HINTS.some((hint) => lower.includes(hint));
}

export type SupabaseEnvProblem = {
  name: string;
  reason: "missing" | "placeholder" | "invalid-url" | "ref-mismatch";
  value?: string;
  detail?: string;
};

/** The project ref encoded in the URL subdomain, e.g. https://<ref>.supabase.co */
function refFromUrl(url: string): string | null {
  try {
    const host = new URL(url).hostname;
    const sub = host.split(".")[0];
    return sub || null;
  } catch {
    return null;
  }
}

/** The `ref` claim from a Supabase JWT (anon/service key), if decodable.
 *  Uses atob so it works in both the browser and Node runtimes. */
function refFromKey(key: string): string | null {
  const parts = key.split(".");
  if (parts.length !== 3) return null; // not a JWT (e.g. a placeholder string)
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64)) as { ref?: string };
    return typeof payload.ref === "string" ? payload.ref : null;
  } catch {
    return null;
  }
}

/**
 * Non-throwing check. Returns a list of problems with the Supabase public env
 * vars (URL + anon key). Empty array means the config looks usable.
 */
export function getSupabaseEnvProblems(): SupabaseEnvProblem[] {
  const problems: SupabaseEnvProblem[] = [];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || url.trim() === "") {
    problems.push({ name: "NEXT_PUBLIC_SUPABASE_URL", reason: "missing" });
  } else if (looksLikePlaceholder(url)) {
    problems.push({ name: "NEXT_PUBLIC_SUPABASE_URL", reason: "placeholder", value: url });
  } else {
    try {
      const parsed = new URL(url);
      if (!parsed.protocol.startsWith("http")) {
        problems.push({ name: "NEXT_PUBLIC_SUPABASE_URL", reason: "invalid-url", value: url });
      }
    } catch {
      problems.push({ name: "NEXT_PUBLIC_SUPABASE_URL", reason: "invalid-url", value: url });
    }
  }

  if (!anonKey || anonKey.trim() === "") {
    problems.push({ name: "NEXT_PUBLIC_SUPABASE_ANON_KEY", reason: "missing" });
  } else if (looksLikePlaceholder(anonKey)) {
    problems.push({ name: "NEXT_PUBLIC_SUPABASE_ANON_KEY", reason: "placeholder", value: anonKey });
  }

  // If both are present and well-formed, ensure the URL's project ref matches
  // the ref embedded in the anon key. A mismatch (e.g. a typo'd subdomain)
  // makes Supabase return "Invalid path specified in request URL".
  if (problems.length === 0 && url && anonKey) {
    const urlRef = refFromUrl(url);
    const keyRef = refFromKey(anonKey);
    if (urlRef && keyRef && urlRef !== keyRef) {
      problems.push({
        name: "NEXT_PUBLIC_SUPABASE_URL",
        reason: "ref-mismatch",
        value: url,
        detail: `URL project ref "${urlRef}" does not match the API key's project ref "${keyRef}". The correct URL is https://${keyRef}.supabase.co`,
      });
    }
  }

  return problems;
}

function formatProblems(problems: SupabaseEnvProblem[]): string {
  return problems
    .map((p) => {
      if (p.reason === "missing") return `  - ${p.name} is missing`;
      if (p.reason === "invalid-url") return `  - ${p.name} is not a valid URL ("${p.value}")`;
      if (p.reason === "ref-mismatch") return `  - ${p.name}: ${p.detail}`;
      return `  - ${p.name} is still a placeholder ("${p.value}")`;
    })
    .join("\n");
}

/**
 * Logs a clear, actionable warning (once per process/load) if the Supabase env
 * vars are missing or still placeholders. Safe to call on both server and client.
 * Returns true when the config is usable.
 */
export function warnIfSupabaseEnvInvalid(context: string): boolean {
  const problems = getSupabaseEnvProblems();
  if (problems.length === 0) return true;

  const message =
    `[supabase:${context}] Supabase is not configured correctly:\n` +
    `${formatProblems(problems)}\n\n` +
    `This breaks signup/login: a missing/placeholder/unreachable URL surfaces as ` +
    `"TypeError: Failed to fetch", while a URL whose project ref does not match the ` +
    `API key surfaces as "Invalid path specified in request URL".\n` +
    `Fix: open your Supabase project → Project Settings → API, copy the Project URL ` +
    `and anon/public key into .env.local, then restart the dev server.`;

  console.error(message);
  return false;
}
