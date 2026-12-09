#!/usr/bin/env bash
# Private clean-install checkout and fresh loopback-only Docker service.
set -euo pipefail
if [[ $# -ne 2 ]]; then
  echo "Usage: $0 CLEAN_BACKEND_WORKTREE HTTP_EVIDENCE_JSON" >&2
  exit 2
fi

checks=$(cd -- "$(dirname -- "$0")" && pwd)
backend=$(cd -- "$1" && pwd)
output=$(cd -- "$(dirname -- "$2")" && pwd)/$(basename -- "$2")
[[ ! -e "$backend/.env" && -f "$backend/vendor/autoload.php" ]]
node "$checks/inventory.mjs" "$backend" --check

scratch=$(mktemp -d)
container=
server=
cleanup() {
  if [[ -n "$server" ]]; then kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; fi
  if [[ -n "$container" ]]; then docker rm -f "$container" >/dev/null; fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT
export TMPDIR="$scratch" NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
export HTTP_PROXY=http://127.0.0.1:9 HTTPS_PROXY=http://127.0.0.1:9 ALL_PROXY=http://127.0.0.1:9
export http_proxy=$HTTP_PROXY https_proxy=$HTTPS_PROXY all_proxy=$ALL_PROXY
export MYSQL_ROOT_PASSWORD
MYSQL_ROOT_PASSWORD=$(openssl rand -hex 24)
container=$(docker run --detach --rm --name "dwam-s1-mysql-cms-map-$(basename "$scratch")" \
  --publish 127.0.0.1::3306 --env MYSQL_ROOT_PASSWORD mysql:8.4.11)
db_port=$(docker port "$container" 3306/tcp | sed -n '1s/^127\.0\.0\.1://p')
mysql_local() { MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=TCP -h127.0.0.1 -P"$db_port" -uroot -NB "$@"; }
for _ in $(seq 1 60); do
  if uuid=$(mysql_local -e 'select @@server_uuid' 2>/dev/null); then break; fi
  sleep 1
done
[[ -n "${uuid:-}" ]]
http_port=$(node -e 'const s = require("node:net").createServer(); s.listen(0, "127.0.0.1", () => { console.log(s.address().port); s.close(); });')
cd -- "$backend"
env -i PATH="$PATH" TMPDIR="$TMPDIR" CI_EVIDENCE_DIR="$scratch/clean" \
  DB_HOST=127.0.0.1 DB_PORT="$db_port" CI_HTTP_PORT="$http_port" \
  MYSQL_ADMIN_USER=root MYSQL_ADMIN_PASSWORD="$MYSQL_ROOT_PASSWORD" \
  bash scripts/ci/clean-install.sh
mysql_version=$(mysql_local -e 'select version()')
app_env=(env -i "PATH=$PATH" "TMPDIR=$TMPDIR" "APP_DEBUG=false" "MAIL_MAILER=array"
  "HTTP_PROXY=$HTTP_PROXY" "HTTPS_PROXY=$HTTPS_PROXY" "ALL_PROXY=$ALL_PROXY" "NO_PROXY=$NO_PROXY"
  "PAYMENTS_ENABLED=false" "PAYMOB_ENABLED=false" "AI_DOCUMENTS_ENABLED=false")
start_server() {
  "${app_env[@]}" "$@" php -S "127.0.0.1:$http_port" -t public server.php > "$scratch/http.log" 2>&1 &
  server=$!
  for _ in $(seq 1 30); do
    if curl --noproxy '*' -fsS "http://127.0.0.1:$http_port/api/site/status" >/dev/null 2>&1; then return; fi
    sleep 0.25
  done
  echo "Synthetic HTTP server did not start" >&2
  return 1
}
stop_server() {
  kill "$server"
  wait "$server" || true
  server=
}
start_server
"${app_env[@]}" node "$checks/runtime.mjs" "http://127.0.0.1:$http_port" "$backend" "$uuid" "$scratch/base.json"
stop_server
for profile in bahrain legacy binqasim touristmecca; do
  case "$profile" in
    bahrain) settings=(SUPPORT_INTAKE_PROFILE=bahrain SUPPORT_BENEFICIARY_PREFILL_ENABLED=true APP_COUNTRY=BH) ;;
    legacy) settings=(SUPPORT_INTAKE_PROFILE=legacy SUPPORT_BENEFICIARY_PREFILL_ENABLED=false) ;;
    binqasim) settings=(BINQASIM_SUPPORT_LEGACY_ENABLED=true BINQASIM_SUPPORT_DEPLOYMENT=binqasim APP_COUNTRY=SA) ;;
    touristmecca) settings=(TOURISTMECCA_ENABLED=true APP_COUNTRY=SA) ;;
  esac
  settings+=(SUPPORT_ADMIN_DELIVERY_ENABLED=false)
  start_server "${settings[@]}"
  "${app_env[@]}" "${settings[@]}" node "$checks/runtime.mjs" "http://127.0.0.1:$http_port" "$backend" "$uuid" "$scratch/$profile.json" "support:$profile"
  stop_server
done
node - "$scratch" "$output" "$mysql_version" <<'NODE'
const fs = require("node:fs");
const path = require("node:path");
const [folder, output, mysql] = process.argv.slice(2);
const scenarios = ["base", "bahrain", "legacy", "binqasim", "touristmecca"].flatMap((name) =>
  JSON.parse(fs.readFileSync(path.join(folder, name + ".json"), "utf8")));
fs.writeFileSync(output, JSON.stringify({ mysql, scenarios }, null, 2) + "\n");
NODE
