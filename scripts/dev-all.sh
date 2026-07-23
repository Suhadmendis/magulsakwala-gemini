#!/usr/bin/env bash
# Boots all three dev processes (Vite, PHP backend, render server) and tears
# them down together on exit/Ctrl-C.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="$ROOT_DIR/.dev-logs"
mkdir -p "$LOG_DIR"

cd "$ROOT_DIR"

PIDS=()

cleanup() {
  echo ""
  echo "Stopping dev processes..."
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

npm run php-server > "$LOG_DIR/php-server.log" 2>&1 &
PIDS+=($!)
echo "PHP backend      -> logs: $LOG_DIR/php-server.log"

npm run render-server > "$LOG_DIR/render-server.log" 2>&1 &
PIDS+=($!)
echo "Render server    -> logs: $LOG_DIR/render-server.log"

npm run ml-server > "$LOG_DIR/ml-server.log" 2>&1 &
PIDS+=($!)
echo "ML server        -> logs: $LOG_DIR/ml-server.log"

npm run dev > "$LOG_DIR/vite.log" 2>&1 &
PIDS+=($!)
echo "Vite dev server  -> logs: $LOG_DIR/vite.log"

echo ""
echo "Waiting for Vite to come up..."
VITE_URL=""
for i in $(seq 1 30); do
  if [ -f "$LOG_DIR/vite.log" ] && grep -q "Local:" "$LOG_DIR/vite.log" 2>/dev/null; then
    VITE_URL=$(grep "Local:" "$LOG_DIR/vite.log" | head -1 | sed -E 's/.*(http:\/\/[^ ]+).*/\1/')
    break
  fi
  sleep 1
done

if [ -n "$VITE_URL" ]; then
  echo "Vite ready at $VITE_URL"
  if command -v open >/dev/null 2>&1; then
    open "$VITE_URL"
  fi
else
  echo "Vite didn't report ready in time, check $LOG_DIR/vite.log"
fi

echo ""
echo "All processes up. Ctrl-C to stop everything."
wait
