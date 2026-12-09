#!/usr/bin/env bash
# Reuse pinned backend assertions with isolated SQLite and mocked dependencies.
set -euo pipefail

[[ $# == 2 ]]
checks=$(cd -- "$(dirname -- "$0")" && pwd)
backend=$(cd -- "$1" && pwd)
output="$(cd -- "$(dirname -- "$2")" && pwd)/$(basename -- "$2")"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mkdir -p "$scratch/storage"/{app/private,framework/cache/data,framework/sessions,framework/views,logs}
cd -- "$backend"
[[ ! -e .env ]]
expected=$(node -p 'require(process.argv[1]).backendCommit' "$checks/../contracts/feature-suites-evidence.json")
[[ "$(git rev-parse HEAD)" == "$expected" ]]
mapfile -t files < <(node -e 'const {suites}=require(process.argv[1]); for(const file of Object.keys(suites)) console.log(file);' "$checks/../contracts/feature-suites-evidence.json")
filter=$(node --input-type=module - "$checks/../contracts/feature-suites-evidence.json" <<'NODE'
import { readFileSync } from "node:fs";
const { suites } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const escape = (text) => text.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
const cases = Object.entries(suites).map(([file, specification]) => {
  const source = readFileSync(file, "utf8");
  const namespace = source.match(/^namespace ([A-Za-z0-9_\\]+);/m)?.[1];
  const name = source.match(/^(?:final )?class ([A-Za-z0-9_]+)\b/m)?.[1];
  if (!namespace || !name) throw new Error("Unexpected Backend test class in " + file);
  const tests = specification.cases.map((test) => test.split(" ")[0]);
  if (tests.some((test) => !/^test_[a-zA-Z0-9_]+$/.test(test))) throw new Error("Unexpected Backend test name");
  return escape(namespace + "\\" + name) + "::(?:" + [...new Set(tests)].join("|") + ")";
});
console.log("/^(?:" + cases.join("|") + ")(?:$| )/");
NODE
)
app_key="base64:$(openssl rand -base64 32)"
env -i PATH="$PATH" TMPDIR="$scratch" APP_STORAGE_PATH="$scratch/storage" APP_ENV=testing APP_KEY="$app_key" \
  DB_CONNECTION=sqlite DB_DATABASE=:memory: MAIL_MAILER=array CMS_GENERIC_FRESH_INSTALL=true \
  HTTP_PROXY=http://127.0.0.1:9 HTTPS_PROXY=http://127.0.0.1:9 ALL_PROXY=http://127.0.0.1:9 \
  vendor/bin/phpunit --bootstrap "$checks/feature-bootstrap.php" --fail-on-risky --fail-on-skipped \
  --filter "$filter" --log-junit "$scratch/tests.xml" "${files[@]}"
php "$checks/feature-evidence.php" "$scratch/tests.xml" "$checks/../contracts/feature-suites-evidence.json" "$backend" "$output"
