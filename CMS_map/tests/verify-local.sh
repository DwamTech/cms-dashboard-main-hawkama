#!/usr/bin/env bash
# V1 trusted-maintainer gate. Execute the verifier from a reviewed Dashboard checkout.
set -euo pipefail
if [[ $# -ne 5 ]]; then
  echo "Usage: $0 BACKEND_REPO BACKEND_SHA DASHBOARD_REPO DASHBOARD_SHA EVIDENCE_DIR" >&2
  exit 2
fi

backend=$(git -C "$1" rev-parse --show-toplevel)
dashboard=$(git -C "$3" rev-parse --show-toplevel)
backend_sha=$2
dashboard_sha=$4
evidence=$(cd -- "$5" && pwd)
for sha in "$backend_sha" "$dashboard_sha"; do [[ "$sha" =~ ^[0-9a-f]{40}$ ]]; done
[[ "$(git -C "$backend" rev-parse --verify "$backend_sha^{commit}")" == "$backend_sha" ]]
[[ "$(git -C "$dashboard" rev-parse --verify "$dashboard_sha^{commit}")" == "$dashboard_sha" ]]
scratch=$(mktemp -d)
cleanup() {
  rm -f -- "$scratch/runtime.json"
  if [[ -f "$scratch/DwamCMS/.git" ]]; then git -C "$backend" worktree remove --force "$scratch/DwamCMS"; fi
  if [[ -f "$scratch/cms-dashboard/.git" ]]; then git -C "$dashboard" worktree remove --force "$scratch/cms-dashboard"; fi
  rmdir -- "$scratch"
}
trap cleanup EXIT
git -C "$backend" worktree add --quiet --detach "$scratch/DwamCMS" "$backend_sha"
git -C "$dashboard" worktree add --quiet --detach "$scratch/cms-dashboard" "$dashboard_sha"
[[ "$(git -C "$scratch/DwamCMS" rev-parse HEAD)" == "$backend_sha" ]]
[[ "$(git -C "$scratch/cms-dashboard" rev-parse HEAD)" == "$dashboard_sha" ]]
checks="$scratch/cms-dashboard/CMS_map/tests"
npm ci --prefix "$checks" --ignore-scripts --no-audit --no-fund
npm test --prefix "$checks"
composer --working-dir="$scratch/DwamCMS" install --no-interaction --prefer-dist --no-progress
bash "$checks/verify-feature-suites.sh" "$scratch/DwamCMS" "$evidence/feature-suites.json"
bash "$checks/verify-mysql.sh" "$scratch/DwamCMS" "$scratch/runtime.json"
node "$checks/match-runtime.mjs" "$scratch/runtime.json"
bash "$scratch/cms-dashboard/scripts/verify-backend-contracts.sh" \
  "$backend" "$backend_sha" "$dashboard" "$dashboard_sha" "$evidence/dashboard-contracts.json"
mv -- "$scratch/runtime.json" "$evidence/mysql-contracts.json"
node - "$evidence" "$backend_sha" "$dashboard_sha" "$scratch/cms-dashboard/CMS_map/contracts/coverage.json" <<'NODE'
const fs = require("node:fs");
const path = require("node:path");
const [out, backendCommit, dashboardCommit, coveragePath] = process.argv.slice(2);
const { totals } = JSON.parse(fs.readFileSync(coveragePath, "utf8"));
const result = totals.gap === 0 ? "passed" : "blocked-contract-coverage";
fs.writeFileSync(path.join(out, "trusted-local-gate.json"), JSON.stringify({
  backendCommit, dashboardCommit, result, routeCoverage: totals, verifiedAt: new Date().toISOString(),
  passedChecks: ["documentation", "registry parity", "route parity", "MySQL HTTP contract replay", "pinned Backend feature suites", "existing Dashboard compatibility"],
  evidence: ["mysql-contracts.json", "feature-suites.json", "dashboard-contracts.json"],
}, null, 2) + "\n");
if (result !== "passed") {
  console.error(totals.gap + " route rows still lack operation contracts");
  process.exitCode = 3;
}
NODE
