#!/usr/bin/env bash
# Builds the site and writes noindex staging copies under server/public_html/staging-strategy/.
set -euo pipefail
cd "$(dirname "$0")/.."
npx vite build
out=server/public_html/staging-strategy
mkdir -p "$out/privacy"
noindex='<meta charset="UTF-8" /><meta name="robots" content="noindex,nofollow" />'
sed -e "s#<meta charset=\"UTF-8\" />#$noindex#" \
    -e 's#data-privacy="/privacy/"#data-privacy="/staging-strategy/privacy/"#' \
    -e 's#href:`/privacy/`#href:`/staging-strategy/privacy/`#' \
    dist/index.html > "$out/index.html"
sed -e 's#<meta charset="UTF-8" />#<meta charset="UTF-8" /><meta name="robots" content="noindex,nofollow" />#' \
    server/public_html/privacy/index.html > "$out/privacy/index.html"
echo "staging written to $out"
