@echo off
rem Runs Voicelab from source on Windows (needs Python). Leave this window open while you use it.
cd /d "%~dp0"
py -3 server.py --open
