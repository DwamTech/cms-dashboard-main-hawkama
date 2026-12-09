#!/usr/bin/env bash
# Run the V1 cross-repository release gate from trusted maintainer checkouts.
set -euo pipefail

if [[ $# -ne 5 ]]; then
  echo "Usage: $0 BACKEND_REPO BACKEND_SHA DASHBOARD_REPO DASHBOARD_SHA EVIDENCE_JSON" >&2
  exit 2
fi

backend=$(git -C "$1" rev-parse --show-toplevel)
backend_sha=$2
dashboard=$(git -C "$3" rev-parse --show-toplevel)
dashboard_sha=$4
evidence="$(cd -- "$(dirname -- "$5")" && pwd)/$(basename -- "$5")"

verify_commit() {
  local repo=$1 sha=$2
  if [[ ! "$sha" =~ ^[0-9a-f]{40}$ ]] || [[ "$(git -C "$repo" rev-parse --verify "$sha^{commit}")" != "$sha" ]]; then
    echo "Expected a full local commit hash in $repo: $sha" >&2
    exit 2
  fi
}

verify_commit "$backend" "$backend_sha"
verify_commit "$dashboard" "$dashboard_sha"

scratch=$(mktemp -d "${TMPDIR:-/tmp}/dwam-contracts.XXXXXX")
backend_checkout="$scratch/DwamCMS"
dashboard_checkout="$scratch/cms-dashboard"
cleanup() {
  if [[ -f "$dashboard_checkout/.git" ]]; then
    git -C "$dashboard" worktree remove --force "$dashboard_checkout"
  fi
  if [[ -f "$backend_checkout/.git" ]]; then
    git -C "$backend" worktree remove --force "$backend_checkout"
  fi
  rm -f -- "$scratch/vitest.json"
  rmdir -- "$scratch"
}
trap cleanup EXIT

git -C "$backend" worktree add --quiet --detach "$backend_checkout" "$backend_sha"
git -C "$dashboard" worktree add --quiet --detach "$dashboard_checkout" "$dashboard_sha"
test "$(git -C "$backend_checkout" rev-parse HEAD)" = "$backend_sha"
test "$(git -C "$dashboard_checkout" rev-parse HEAD)" = "$dashboard_sha"

status=0
(
  cd -- "$dashboard_checkout"
  npm ci --no-audit --no-fund &&
    npm run test:backend-contracts -- --silent --reporter=json --outputFile="$scratch/vitest.json"
) || status=$?

node - "$scratch/vitest.json" "$dashboard_checkout" "$evidence" "$backend_sha" "$dashboard_sha" "$status" <<'NODE'
const fs = require("node:fs");
const path = require("node:path");
const [reportPath, dashboardCheckout, evidence, backendCommit, dashboardCommit, status] = process.argv.slice(2);
const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, "utf8")) : null;
const suites = (report?.testResults ?? []).map((suite) => ({
  file: path.relative(dashboardCheckout, suite.name),
  result: suite.status,
  tests: suite.assertionResults.map((test) => ({ name: test.fullName, result: test.status })),
})).sort((a, b) => a.file.localeCompare(b.file));
const tests = suites.flatMap((suite) => suite.tests);
const passed = status === "0" && report?.success === true && tests.length > 0 &&
  tests.every((test) => test.result === "passed");

fs.writeFileSync(evidence, JSON.stringify({
  gate: "trusted-local-backend-contracts",
  verifiedAt: new Date().toISOString(),
  backendCommit,
  dashboardCommit,
  result: passed ? "passed" : "failed",
  commandExitCode: Number(status),
  suites,
}, null, 2) + "\n");
console.log("Compatibility evidence written to " + evidence);
if (!passed) process.exitCode = 1;
NODE
