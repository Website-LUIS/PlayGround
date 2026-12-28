#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

PORT="${PORT:-3000}"
export PORT

OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
/usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"

# Install dependencies reproducibly when a lockfile is present.
if [[ -f package-lock.json ]]; then
  /usr/bin/time -p npm ci --no-audit --no-fund
else
  /usr/bin/time -p npm install --no-audit --no-fund
fi

# Always rebuild so deployment never contains stale source.
/usr/bin/time -p npm run build

DIST_DIR="$PROJECT_DIR/dist"
if [[ ! -f "$DIST_DIR/index.html" ]]; then
  echo "Build did not produce $DIST_DIR/index.html" >&2
  exit 1
fi

PREVIEW_URL="${APP_URL:-}"
if [[ -z "$PREVIEW_URL" && -f "$OPENCODE_WEB_DIR/app-url" ]]; then
  PREVIEW_URL="$(/usr/bin/time -p cat "$OPENCODE_WEB_DIR/app-url")"
fi
PREVIEW_ALLOWED_HOST="$(/usr/bin/time -p node -e 'try { process.stdout.write(new URL(process.argv[1]).hostname) } catch {}' "$PREVIEW_URL")"
if [[ -z "$PREVIEW_ALLOWED_HOST" ]]; then
  echo "Could not determine preview host from APP_URL or app-url metadata." >&2
  exit 1
fi
export PREVIEW_ALLOWED_HOST

/usr/bin/time -p /usr/bin/printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$DIST_DIR" \
  > "$OPENCODE_WEB_DIR/deployment-output.json"

# Serve the built output from the project root and allow only the preview host.
exec /usr/bin/time -p "$PROJECT_DIR/node_modules/.bin/vite" preview --config "$PROJECT_DIR/vite.preview.config.mjs" --host 0.0.0.0 --port "$PORT" --strictPort --outDir "$DIST_DIR"
