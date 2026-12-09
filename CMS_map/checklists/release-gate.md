# Maintaining and verifying CMS_map

## Dashboard-native

From the Dashboard root, run `npm ci --prefix CMS_map/tests --ignore-scripts --no-audit --no-fund` and `npm test --prefix CMS_map/tests`. The CMS Map workflow runs these for documentation changes. This check uses the saved inventory, examples and evidence. Keep CMS_map outside public assets.

## Trusted local verification

Use reviewed worktrees and the exact accepted pairing. The maintainer gate requires Node.js 24, Composer, the Backend PHP extensions, MySQL client and Docker. It uses the published MySQL 8.4.11 image on a random loopback port, a temporary PHP server and the accepted clean-install script. It cleans up the recorded server, Docker container and its own worktrees. Independent synthetic journeys share the loopback IP, so the verifier resets the disposable database cache between them. Rate limits remain active within each journey.

```bash
mkdir -p /tmp/cms-map-evidence
bash CMS_map/tests/verify-local.sh \
  /path/to/DwamCMS BACKEND_COMMIT \
  /path/to/cms-dashboard DASHBOARD_COMMIT \
  /tmp/cms-map-evidence
```

Check the exact-pair JSON outputs. feature-suites.json records the pinned Backend cases replayed with a disposable SQLite connection and isolated mail or provider substitutes. trusted-local-gate.json binds the run to both revisions, mysql-contracts.json records scenario results, and dashboard-contracts.json is the existing V1 compatibility check. The release gate also requires reviewing the coverage report and live GitHub checks and obtaining required PR review. The maintainer gate returns exit code 3 when any contract gaps remain, after writing the executable check results. The candidate is then blocked for release.

## Regenerating

Update the Backend pin only with an approved pair. Install Composer dependencies in a disposable pinned Backend checkout. From the Dashboard root, run the inventory generator, author or update canonical schemas and operations, then regenerate the derived documents.

```bash
node CMS_map/tests/inventory.mjs /path/to/pinned/backend --write
node CMS_map/tests/generate.mjs --write
npm test --prefix CMS_map/tests
```

When scenarios change, run verify-mysql.sh against a fresh disposable worktree with installed dependencies. Replace the scenarios and MySQL version in runtime-evidence.json using the sanitized output; retain the exact Backend pin. Replay through verify-local.sh on the committed candidate. Keep raw response bodies, environment files, cookies, database credentials and origin-dependent output outside version control.
