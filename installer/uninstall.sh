#!/usr/bin/env bash
# Removes the app. Your recordings and data in ~/.local/share/Voicelab are left alone.
rm -f "$HOME/.local/bin/voicelab" "$HOME/.local/share/applications/voicelab.desktop"
echo "Voicelab removed. Your data is still in ~/.local/share/Voicelab (delete it yourself if you want it gone)."
