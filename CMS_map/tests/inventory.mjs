import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const map = new URL("../", import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, map), "utf8"));
const surfaces = read("contracts/surfaces.json");
const inventoryFile = new URL("contracts/routes.json", map);
const registryFile = new URL("MODULE_REGISTRY.json", map);
const profiles = {
  runtime: { DASHBOARD_MODULE_RUNTIME_ACTIVATION: "true" },
  legacyDefaults: { DASHBOARD_MODULE_RUNTIME_ACTIVATION: "false" },
  touristMecca: { DASHBOARD_MODULE_RUNTIME_ACTIVATION: "true", TOURISTMECCA_ENABLED: "true" },
};

function classify(route) {
  const uri = route.uri.replace(/^api\//, "");
  const guards = route.middleware.join(" ");
  if (route.uri.startsWith("api/") &&
      (/^(?:v1\/)?admin\/|^dashboard\//.test(uri) || /CheckAdmin|CheckDashboardActor|CheckDashboardPermission/.test(guards))) {
    return ["administrative", null, "Dashboard and staff surface"];
  }
  if (uri === "payments/paymob/webhook") return ["operational", null, "Provider callback"];
  if (uri.endsWith("/diagnose") || uri === "register/admin" || uri.startsWith("files/")) {
    return ["operational", null, "Diagnostic, administrative bootstrap, or internal file workflow"];
  }
  const lookup = route.uri.startsWith("api/") ? uri : "/" + uri;
  const match = Object.entries(surfaces).flatMap(([doc, paths]) =>
    paths.map((path) => ({ doc, path })))
    .filter(({ path }) => lookup === path || lookup.startsWith(path + "/"))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (!match) {
    if (!route.uri.startsWith("api/")) return ["operational", null, "Framework, status or private storage route"];
    if (/^(user|auth\/check-token|validate-token|login|logout|register)$/.test(uri)) {
      return ["customer-authentication", null, "Generic auth, separate from workflow-specific authentication"];
    }
    return ["unreviewed", null, "Verify controller and policy before using in a Frontend"];
  }
  if (/^library\/books\/\{book\}\/ai\//.test(uri)) {
    return ["authenticated-customer", match.doc, "Optional AI and private document access"];
  }
  if (/Authenticate:|CheckStoreCustomer|EnsureActiveDonor/.test(guards)) {
    const customer = /^(store|orders|online-orders|checkout|delivery|cart|addresses|invoices|returns|credit-notes|profile|customer-notifications|wishlist|donor|guide)(\/|$)/.test(uri);
    return customer ? ["authenticated-customer", match.doc, null] : ["administrative", null, "Authenticated content-management operation"];
  }
  if (uri === "site/status") return ["anonymous-read", match.doc, null];
  if (uri === "seo/track") return ["anonymous-submission", match.doc, "Public conversion event; see deployment configuration"];
  if (/^public\/pages\/preview/.test(uri)) return ["conditional", match.doc, "Private preview capability"];
  if (/\/(status|track)(\/|$)|^support\/(beneficiary-prefill|operation-receipts|workflow)|^donation-receipts|^donations\/|^publication-media/.test(uri)) {
    return ["conditional", match.doc, null];
  }
  if (route.method.includes("POST") && /^(comments\/|fatwas$|scientific-fatwas\/questions$|library-indexes\/(golden-visits|guests)$|tour-requests$)/.test(uri)) {
    return ["server-bff", match.doc, "See trusted client IP rules for this endpoint"];
  }
  return [route.method.startsWith("GET") ? "anonymous-read" : "anonymous-submission", match.doc, null];
}

export function exportSource(backend) {
  const run = (args, extra = {}) => execFileSync("php", ["artisan", ...args], {
    cwd: backend, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
    env: { PATH: process.env.PATH, APP_ENV: "local", APP_CONFIG_CACHE: "/dev/null/cms-map.php",
      DB_CONNECTION: "sqlite", DB_DATABASE: ":memory:", DB_URL: "", DB_SOCKET: "",
      PAGES_ENABLED: "false", LIBRARY_SUBJECT_INDEXES_ENABLED: "false",
      AI_DOCUMENTS_ENABLED: "false", TOURISTMECCA_ENABLED: "false", ...extra },
  });
  const registry = run(["cms:map:export"], profiles.runtime);
  const routes = new Map();
  for (const [profile, env] of Object.entries(profiles)) {
    for (const row of JSON.parse(run(["route:list", "--json"], env))) {
      const id = [row.domain ?? "", row.method, row.uri, row.action, ...row.middleware].join("|");
      if (!routes.has(id)) {
        const [category, surface, note] = classify(row);
        routes.set(id, { ...row, category, surface, note, profiles: [] });
      }
      routes.get(id).profiles.push(profile);
    }
  }
  const stats = Object.fromEntries(Object.keys(profiles).map((profile) => [
    profile, [...routes.values()].filter((r) => r.profiles.includes(profile)).length,
  ]));
  return { registry, inventory: JSON.stringify({ schema: 1, stats, routes: [...routes.values()] }, null, 2) + "\n" };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [backendInput, mode] = process.argv.slice(2);
  if (!backendInput || !["--write", "--check"].includes(mode)) throw new Error("Usage: node inventory.mjs BACKEND --write|--check");
  const backend = resolve(backendInput);
  const required = read("COMPATIBILITY.json").backend.commit;
  const git = (args) => execFileSync("git", ["-C", backend, ...args], { encoding: "utf8" }).trim();
  if (git(["rev-parse", "HEAD"]) !== required || git(["status", "--porcelain", "--untracked-files=no"])) {
    throw new Error("Use a clean checkout of the pinned Backend commit");
  }
  if (git(["rev-parse", "--show-toplevel"]) !== backend) throw new Error("Supply the Backend repository root");
  const { registry, inventory } = exportSource(backend);
  for (const [file, data] of [[registryFile, registry], [inventoryFile, inventory]]) {
    if (mode === "--write") writeFileSync(file, data);
    else if (readFileSync(file, "utf8") !== data) throw new Error("Export drift: " + file.pathname);
  }
  console.log("Pinned Backend registry and route inventory " + (mode === "--check" ? "match" : "exported"));
}
