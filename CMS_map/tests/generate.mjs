import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { map, read } from "./validation.mjs";

export const sha = (filename) => createHash("sha256").update(readFileSync(new URL(filename, map))).digest("hex");
export const operations = read("contracts/operations.json");
export const inventory = read("contracts/routes.json");
const examples = read("contracts/examples.json");
const evidence = read("contracts/runtime-evidence.json");
const feature = read("contracts/feature-suites-evidence.json");
const priorPayment = read("contracts/sprint1-payment-evidence.json");
const separator = String.fromCharCode(96);
const code = (value) => separator + value + separator;
const schemaRef = (name) => ({ $ref: "./schemas/" + name });
const content = (name, type = "application/json") => Object.fromEntries([type].flat().map((mediaType) => [
  mediaType, { schema: schemaRef(name), ...(name in examples ? { example: examples[name] } : {}) },
]));
const paths = {};
for (const [id, item] of Object.entries(operations)) {
  const responses = Object.fromEntries(Object.entries(item.responses).map(([status, schema]) => [status, {
    description: Number(status) < 300 ? "Successful response" : "Error response",
    content: content(schema, item.responseContentTypes?.[status]),
  }]));
  for (const [status, description] of Object.entries(item.extraStatuses ?? {})) responses[status] = { description };
  const parameters = [...(item.parameters ?? [])];
  for (const match of item.path.matchAll(/\{(\w+)\}/g)) {
    if (!parameters.some(({ name, in: location }) => name === match[1] && location === "path")) {
      parameters.push({ name: match[1], in: "path", required: true, schema: { type: "string" } });
    }
  }
  const result = {
    operationId: id,
    summary: item.description,
    "x-contract-depth": item.depth ?? "projected-response",
    "x-access-category": item.scope,
    "x-laravel-controller": item.source,
    "x-laravel-middleware": item.middleware,
    ...(parameters.length ? { parameters } : {}),
    ...(item.request ? { requestBody: {
      required: true,
      content: content(item.request.schema, item.request.contentType),
    } } : {}),
    ...(item.scope === "authenticated-customer" || item.security === "customerBearer" ? { security: [{ customerBearer: [] }] } : {}),
    responses,
  };
  const path = paths[item.path] ??= {};
  const method = item.method.toLowerCase();
  if (path[method]) throw new Error("Duplicate OpenAPI method and path: " + item.method + " " + item.path);
  path[method] = result;
}
export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "DWAM CMS Frontend integration",
    version: read("COMPATIBILITY.json").version,
    description: "Source pin and coverage accompany this document. Access details and workflow conditions are in CMS_map. Review x-contract-depth before using an operation.",
  },
  servers: [{ url: "https://cms.example.test" }],
  components: { securitySchemes: { customerBearer: { type: "http", scheme: "bearer" } } },
  paths,
};

export const byRoute = new Map();
for (const [id, op] of Object.entries(operations)) {
  const registeredPath = op.routePath ?? op.path;
  const list = byRoute.get(registeredPath) ?? [];
  list.push({ id, ...op });
  byRoute.set(registeredPath, list);
}
export function contractMatches(route) {
  return (byRoute.get("/" + route.uri) ?? []).filter((op) =>
    route.method.split("|").includes(op.method) && route.action === op.source);
}

const excludedCategories = new Set(["administrative", "operational"]);
const duplicateOrUnusedAuth = {
  "api/user": "Legacy raw current-user projection duplicates the documented profile read",
  "api/validate-token": "Legacy validateToken returns the same raw user scope as the documented profile, with token validity covered by check-token",
  "api/register": "Generic self-registration creates a CMS user without linking or approving a guide account. Store and donors have their own registration contracts",
};
function exclusion(route) {
  if (excludedCategories.has(route.category)) return route.note;
  if (route.category === "customer-authentication") return duplicateOrUnusedAuth[route.uri] ?? null;
  if (route.surface === "modules/aiDocuments") return "Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable";
  return null;
}
const counts = {};
const directory = [];
for (const route of inventory.routes) {
  const matches = contractMatches(route);
  const reason = exclusion(route);
  const group = counts[route.category] ??= { total: 0, documented: 0, excluded: 0, gap: 0 };
  group.total++;
  if (matches.length) group.documented++;
  else if (reason) group.excluded++;
  else group.gap++;
  const trust = matches.map((op) => op.id + " (" + (op.depth ?? "projected-response") + ")").join(", ");
  let doc = "—";
  if (route.surface) {
    const file = route.surface.startsWith("modules/") ? route.surface + "/README.md" : route.surface + ".md";
    doc = "[" + route.surface + "](../" + file + ")";
  }
  directory.push("| " + code(route.method.split("|").join(", ")) + " | " + code("/" + route.uri.replace(/^\/$/, "")) + " | " +
    route.category + " | " + doc + " | " + (trust || reason || "Contract gap") + " |");
}
const totals = Object.values(counts).reduce((sum, row) => {
  for (const [key, value] of Object.entries(row)) sum[key] = (sum[key] ?? 0) + value;
  return sum;
}, {});
const verified = new Set(evidence.scenarios.map((s) => s.operation).filter((key) => key in operations));
const shapeVerified = new Set(evidence.scenarios.filter((s) => s.schema !== null && s.status >= 200 && s.status < 300).map((s) => s.operation));
const featureModes = new Map();
for (const suite of Object.values(feature.suites)) {
  const count = featureModes.get(suite.mode) ?? { cases: 0, operations: new Set() };
  count.cases += suite.cases.length;
  for (const op of suite.operations) count.operations.add(op);
  featureModes.set(suite.mode, count);
}
const featureOperations = new Set([...featureModes.values()].flatMap((entry) => [...entry.operations]));
const previousPaymentOperations = new Set(priorPayment.operationCases.map((entry) => entry.operation));
const sourceOnly = Object.keys(operations).filter((key) => !verified.has(key) && !featureOperations.has(key) && !previousPaymentOperations.has(key));
const success = new Set(evidence.scenarios.filter(({ status }) => status >= 200 && status < 300).map(({ operation }) => operation).filter((key) => key in operations));
const errorOnly = [...verified].filter((key) => !success.has(key));
const binarySuccess = new Set(evidence.scenarios.filter((s) => s.schema === null && s.status >= 200 && s.status < 300 &&
  operations[s.operation]?.responseContentTypes?.[s.status]).map((s) => s.operation));
const featureSummary = Object.fromEntries([...featureModes].map(([mode, { cases, operations }]) => [mode, { cases, operations: operations.size }]));
const byDepth = {};
for (const op of Object.values(operations)) {
  const key = op.depth ?? "projected-response";
  byDepth[key] = (byDepth[key] ?? 0) + 1;
}
const coverage = [
  "# Contract coverage",
  "",
  "This report counts unique framework route registrations across the three pinned profiles. Multiple verbs collapsed into one route row, including HEAD, count once. A deployment variant with different middleware can produce a second row. JSON lists the exact method, path, middleware and controller.",
  "",
  "| Profile | Route rows |",
  "|---|---:|",
  ...Object.entries(inventory.stats).map(([key, n]) => "| " + key + " | " + n + " |"),
  "",
  "| Category | Route rows | Rows with schema operations | Classified exclusions | Contract gaps |",
  "|---|---:|---:|---:|---:|",
  ...Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)).map(([key, v]) =>
    "| " + key + " | " + v.total + " | " + v.documented + " | " + v.excluded + " | " + v.gap + " |"),
  "| **Total** | " + totals.total + " | " + totals.documented + " | " + totals.excluded + " | " + totals.gap + " |",
  "",
  "The OpenAPI surface lists " + Object.keys(operations).length + " operations. " + verified.size +
    " have at least one recorded MySQL HTTP scenario and " + shapeVerified.size + " have a schema-checked 2xx response. " +
    binarySuccess.size + " have a successful binary HTTP assertion. " + errorOnly.length + " have only non-2xx MySQL observations. " +
    sourceOnly.length + " have source inspection as their only evidence. The replay contains " + evidence.scenarios.length +
    " scenarios, including one administrative authentication boundary outside OpenAPI.",
  "",
  "| Supplemental pinned Backend proof | Test cases | Referenced operations |",
  "|---|---:|---:|",
  ...Object.entries(featureSummary).map(([mode, proof]) => "| " + mode + " | " + proof.cases + " | " + proof.operations + " |"),
  "",
  "Two guest payment operations also have exact Backend evidence from the [Sprint 1 MySQL replay](sprint1-payment-evidence.json). The cited earlier run used fake gateways and recorded " + priorPayment.suiteTests + " cases.",
  "",
  "The supplemental suites exercise the operations named in the [feature evidence](feature-suites-evidence.json). They verify the covered behaviors and do not imply a schema-checked MySQL success. Local provider substitutes and synthetic settlement have no live-provider certification.",
  "",
  "| Contract depth | Operations |",
  "|---|---:|",
  ...Object.entries(byDepth).sort().map(([key, n]) => "| " + key + " | " + n + " |"),
  "",
  "Empty-envelope and closed-envelope checks cover the named scenario. Collection item fields, filters and reachable success states may still need a non-empty fixture and review. Error-only and request-and-errors operations record the relevant boundary and omit unfinished success shapes. Projected-response operations carry a canonical response projection and may cover a subset of request profiles.",
  "",
  "The directory gives reasons for administrative, operational, generic authentication, private provider exclusions. Contract gaps are visible for routes plausibly used by a Frontend and need operation-level analysis. A module or workflow link points to integration context and does not assert a complete route contract.",
  "",
  "Runtime evidence uses disposable MySQL " + evidence.mysql + ". Enabled external payments, AI/provider integrations, mail delivery, and deployment-specific behavior beyond the named scenarios have no execution proof here.",
  "",
  "[Endpoint directory](ENDPOINTS.md) · [Source inventory](routes.json) · [OpenAPI](openapi.json) · [Scenarios](runtime-evidence.json)",
  "",
].join("\n");

const endpoints = [
  "# Endpoint directory",
  "",
  "Use the module or core link for its gates, then check the operation ID in [OpenAPI](openapi.json). Use [source inventory](routes.json) to audit exact guards, profiles and controllers. The [coverage report](COVERAGE.md) defines how rows are counted.",
  "",
  "| Method | Path | Access | Integration | Contract or exclusion |",
  "|---|---|---|---|---|",
  ...directory,
  "",
].join("\n");

const compatibility = read("COMPATIBILITY.json");
compatibility.registryHash = sha("MODULE_REGISTRY.json");
compatibility.routesHash = sha("contracts/routes.json");
const json = (value) => JSON.stringify(value, null, 2) + "\n";
const generated = {
  "COMPATIBILITY.json": json(compatibility),
  "contracts/openapi.json": json(openapi),
  "contracts/coverage.json": json({ categories: counts, totals, operations: Object.keys(operations).length, runtimeOperations: verified.size, runtimeSuccessfulProjections: shapeVerified.size, scenarios: evidence.scenarios.length, sourceOnly: sourceOnly.length, sourceOnlyOperations: sourceOnly, runtimeErrorOnly: errorOnly, runtimeBinarySuccesses: binarySuccess.size, priorPaymentOperations: previousPaymentOperations.size, featureEvidence: featureSummary, depths: byDepth }),
  "contracts/ENDPOINTS.md": endpoints,
  "contracts/COVERAGE.md": coverage,
};
const write = process.argv.includes("--write");
for (const [path, value] of Object.entries(generated)) {
  const file = new URL(path, map);
  if (write) writeFileSync(file, value);
  else if (readFileSync(file, "utf8") !== value) throw new Error(path + " drifted. Run node tests/generate.mjs --write.");
}
console.log(write ? "Generated OpenAPI, coverage, directory and hashes" : "Generated documents match their inputs");
