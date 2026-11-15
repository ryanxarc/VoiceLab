#!/usr/bin/env bash
# Starts the Voicelab server (if it is not already running) and opens the app in a new browser window.
# Change the browser with:  VOICELAB_BROWSER="google-chrome --new-window" ./start.sh
cd "$(dirname "$(readlink -f "$0")")"
PORT="${VOICELAB_PORT:-8765}"
BROWSER_CMD="${VOICELAB_BROWSER:-firefox --new-window}"
mkdir -p data recordings
up() { (echo > /dev/tcp/127.0.0.1/"$PORT") 2>/dev/null; }
if ! up; then
  nohup python3 server.py >> data/server.log 2>&1 &
  echo $! > data/server.pid
  for _ in $(seq 1 40); do up && break; sleep 0.2; done
fi
if up; then
  nohup $BROWSER_CMD "http://localhost:$PORT" >/dev/null 2>&1 &
else
  echo "Server did not start. See data/server.log" >&2; exit 1
fi
