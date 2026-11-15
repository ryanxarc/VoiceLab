#!/usr/bin/env bash
# Stops the Voicelab server.
cd "$(dirname "$(readlink -f "$0")")"
if [ -f data/server.pid ] && kill "$(cat data/server.pid)" 2>/dev/null; then
  rm -f data/server.pid; echo "Voicelab server stopped."
else
  pkill -f "python3 server.py" 2>/dev/null && echo "Voicelab server stopped." || echo "Voicelab server was not running."
fi
