#!/usr/bin/env bash
set -euo pipefail
url=${1:?panel URL required}
expected=${2:?index checksum required}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
get() { curl -fsS --connect-timeout 4 --max-time 10 --retry 2 "$@"; }
get "$url/admin/login" > "$tmp/index.html"
echo "$expected  $tmp/index.html" | sha256sum -c -
asset=$(grep -oE 'src="/assets/[^"]+\.js"' "$tmp/index.html" | head -1 | cut -d'"' -f2)
get -o /dev/null -w '%{content_type}' "$url$asset" | grep -Eq 'javascript'
get "$url/api/settings/runtime" | jq -e '.data | type == "object"' >/dev/null
status=$(curl -sS --max-time 10 -H 'Accept: application/json' -o "$tmp/me" -w '%{http_code}' "$url/api/admin/auth/me")
test "$status" = 401
jq -e '.message | type == "string"' "$tmp/me" >/dev/null
