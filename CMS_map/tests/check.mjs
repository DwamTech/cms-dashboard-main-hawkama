import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import SwaggerParser from "@apidevtools/swagger-parser";
import { createValidators, map, read } from "./validation.mjs";

const root = fileURLToPath(map);
const files = ["README.md", "AI_INSTRUCTIONS.md", "SYSTEM_OVERVIEW.md", "MODULE_INDEX.md", "MODULE_REGISTRY.json",
  "COMPATIBILITY.json", "CHANGELOG.md", "checklists/USABILITY.md", "contracts/openapi.json",
  "contracts/COVERAGE.md", "contracts/ENDPOINTS.md", "contracts/runtime-evidence.json"];
for (const file of files) assert(existsSync(resolve(root, file)), "Missing " + file);
const readText = (path) => readFileSync(resolve(root, path), "utf8");
const registry = read("MODULE_REGISTRY.json");
const index = readText("MODULE_INDEX.md");
const keys = registry.modules.map(({ key }) => key);
assert.equal(keys.length, registry.module_count);
assert.equal(keys.length, new Set(keys).size);
assert.deepEqual(readdirSync(resolve(root, "modules")).sort(), [...keys].sort());
for (const key of keys) {
  const file = "modules/" + key + "/README.md";
  assert(index.includes("(" + file + ")"), "Missing index link for " + key);
  assert(readText(file).includes(key), "Missing registry key in " + file);
}
assert(readText("../AGENTS.md").includes("CMS_map/AI_INSTRUCTIONS.md"));
assert(!existsSync(resolve(root, "../public/CMS_map")));
const compatibility = read("COMPATIBILITY.json");
assert.match(compatibility.version, /^\d+\.\d+\.\d+$/);
assert.match(compatibility.backend.commit, /^[a-f0-9]{40}$/);
assert.match(compatibility.dashboardBase, /^[a-f0-9]{40}$/);
assert.equal(compatibility.backend.repository, "DwamTech/DwamCMS");
for (const key of ["registryHash", "routesHash"]) assert.match(compatibility[key], /^[a-f0-9]{64}$/);
for (const key of ["runtime", "coverage", "usability"]) {
  assert(statSync(resolve(root, compatibility.verification[key])).isFile());
}
const validate = createValidators();
const examples = read("contracts/examples.json");
for (const [schema, value] of Object.entries(examples)) validate(schema, value, schema);
const operations = read("contracts/operations.json");
const { routes } = read("contracts/routes.json");
for (const [id, operation] of Object.entries(operations)) {
  assert(routes.some((route) => "/" + route.uri === (operation.routePath ?? operation.path) && route.action === operation.source &&
    route.category === operation.scope && route.method.split("|").includes(operation.method)), id + " is missing from pinned inventory");
  assert(!["administrative", "operational"].includes(operation.scope), id + " exposes an excluded route");
  for (const name of Object.values(operation.responses)) assert(existsSync(resolve(root, "contracts/schemas", name)));
  if (operation.request) assert(existsSync(resolve(root, "contracts/schemas", operation.request.schema)));
}
const suites = read("contracts/feature-suites-evidence.json");
assert.equal(suites.backendCommit, compatibility.backend.commit);
for (const [path, suite] of Object.entries(suites.suites)) {
  assert.match(path, /^tests\/Feature\/[A-Za-z0-9_/]+\.php$/);
  assert(suite.cases.length > 0);
  assert.deepEqual(suite.cases, [...new Set(suite.cases)].sort());
  for (const operation of suite.operations) assert(operation in operations, operation + " is absent from contracts");
  for (const [test, related] of Object.entries(suite.operationsByCase ?? {})) {
    assert(suite.cases.includes(test));
    for (const operation of related) assert(suite.operations.includes(operation));
  }
}
const priorPayment = read("contracts/sprint1-payment-evidence.json");
assert.match(compatibility.verification.historicalPaymentBackend, /^[a-f0-9]{40}$/);
assert.equal(priorPayment.backendCommit, compatibility.verification.historicalPaymentBackend);
assert.match(priorPayment.origin, /^https:\/\/github\.com\/DwamTech\/DwamCMS\/actions\/runs\/\d+\/job\/\d+$/);
for (const entry of priorPayment.operationCases) {
  assert(entry.operation in operations);
  assert.match(entry.case, /^test_[a-z0-9_]+$/);
  assert(entry.assertions > 0);
}
const runtime = read("contracts/runtime-evidence.json");
assert.equal(runtime.backendCommit, compatibility.backend.commit);
assert(runtime.scenarios.length > 0);
assert.equal(runtime.scenarios.length, new Set(runtime.scenarios.map((v) => v.id)).size);
for (const row of runtime.scenarios) {
  assert(row.operation in operations || row.operation === "admin-auth-boundary", row.id);
  if (row.schema) assert.equal(operations[row.operation].responses[row.status], row.schema, row.id);
}

function walk(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "node_modules") return [];
    const path = resolve(folder, entry.name);
    assert(!/^\.env|\.pem$|\.key$|\.sql$/i.test(entry.name), "Private artifact " + path);
    assert(!entry.isSymbolicLink(), "Unexpected symlink " + path);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
for (const path of walk(root)) {
  if (![".md", ".json", ".mjs", ".php", ".sh"].includes(extname(path))) continue;
  const value = readFileSync(path, "utf8");
  const secrets = /(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk_live_[A-Za-z0-9]{12,}|Bearer\s+eyJ[A-Za-z0-9_\-.]{20,})/;
  assert(!secrets.test(value), "Sensitive token pattern in " + path);
  if (path.endsWith("examples.json")) {
    for (const match of value.matchAll(/\b[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})\b/gi)) {
      assert.match(match[1], /\.test$/i, "Example email must use .test");
    }
  }
  if (extname(path) !== ".md") continue;
  for (const match of value.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = match[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    assert(existsSync(resolve(dirname(path), decodeURIComponent(target.split("#")[0]))), path + " links to missing " + target);
  }
}
execFileSync(process.execPath, [fileURLToPath(new URL("tests/generate.mjs", map))], { stdio: "inherit" });
await SwaggerParser.validate(resolve(root, "contracts/openapi.json"), { resolve: { http: false } });
console.log("CMS Map structure, " + keys.length + " module entries, local links, " + Object.keys(examples).length +
  " synthetic examples, OpenAPI 3.1 and evidence checks passed");
