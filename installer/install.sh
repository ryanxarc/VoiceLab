#!/usr/bin/env bash
# Installs Voicelab for the current user (no sudo). Your data lives in ~/.local/share/Voicelab.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
bin="$HOME/.local/bin"; apps="$HOME/.local/share/applications"
mkdir -p "$bin" "$apps"
install -m 755 "$here/voicelab" "$bin/voicelab"
sed "s|^Exec=.*|Exec=$bin/voicelab|; s|^Terminal=.*|Terminal=true|" "$here/voicelab.desktop" > "$apps/voicelab.desktop"
command -v update-desktop-database >/dev/null && update-desktop-database "$apps" 2>/dev/null || true
echo "Installed. Start it from your app menu, or run: voicelab"
case ":$PATH:" in *":$bin:"*) ;; *) echo "Note: add $bin to your PATH to run 'voicelab' from a terminal." ;; esac
