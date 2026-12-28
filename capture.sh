#!/usr/bin/env bash
set -uo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR for screenshot evidence.}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
CAPTURE_HELPER="$RUNTIME_DIR/scripts/default-capture.mjs"
if [[ ! -f "$CAPTURE_HELPER" ]]; then
  CAPTURE_HELPER="$PROJECT_DIR/.omgithub/scripts/default-capture.mjs"
fi
if [[ ! -f "$CAPTURE_HELPER" ]]; then
  echo "Capture helper is unavailable: $CAPTURE_HELPER" >&2
  exit 1
fi

/usr/bin/time -p node "$CAPTURE_HELPER"
status=$?
if [[ $status -ne 0 ]]; then
  exit "$status"
fi

# Rendering defect: expected PNG outputs must exist and contain real image data.
/usr/bin/time -p node - "$CAPTURE_DIR" <<'NODE'
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
for (const name of ['final-desktop.png', 'final-mobile.png']) {
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) throw new Error(`Missing screenshot: ${file}`);
  const data = fs.readFileSync(file);
  if (data.length < 1000 || data[0] !== 0x89 || data[1] !== 0x50 || data[2] !== 0x4e || data[3] !== 0x47) {
    throw new Error(`Invalid screenshot: ${file}`);
  }
  console.log(`${file}: ${data.length} bytes`);
}
NODE

status=$?
if [[ $status -ne 0 ]]; then
  echo "Screenshot rendering validation failed" >&2
  exit 1
fi

exit 0
