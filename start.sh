#!/usr/bin/env bash
# Starts the Voicelab server (if it is not already running) and opens the app in a new browser window.
# Another browser:  VOICELAB_BROWSER="google-chrome --new-window" ./start.sh
# Another port:     VOICELAB_PORT=9000 ./start.sh
cd "$(dirname "$(readlink -f "$0")")"
PORT="${VOICELAB_PORT:-8742}"
BROWSER_CMD="${VOICELAB_BROWSER:-firefox --new-window}"
mkdir -p data recordings

port_open()   { (echo > /dev/tcp/127.0.0.1/"$PORT") 2>/dev/null; }
is_voicelab() { python3 -c "import urllib.request,sys; sys.exit(0 if b'recordings_dir' in urllib.request.urlopen('http://127.0.0.1:$PORT/api/state',timeout=2).read() else 1)" 2>/dev/null; }
fail() { echo "$1" >&2; command -v notify-send >/dev/null && notify-send "Voicelab" "$1"; exit 1; }

if ! is_voicelab; then
  if port_open; then
    fail "Port $PORT is being used by a different app. Start Voicelab on another port: VOICELAB_PORT=9000 ./start.sh"
  fi
  nohup env VOICELAB_PORT="$PORT" python3 server.py >> data/server.log 2>&1 &
  echo $! > data/server.pid
  for _ in $(seq 1 40); do is_voicelab && break; sleep 0.25; done
  is_voicelab || fail "Voicelab server did not start. See $(pwd)/data/server.log"
fi
nohup $BROWSER_CMD "http://localhost:$PORT" >/dev/null 2>&1 &
