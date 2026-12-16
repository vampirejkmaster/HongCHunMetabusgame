@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Game server: http://localhost:8080  (close this window to stop)
start "" http://localhost:8080
python -m http.server 8080 || py -m http.server 8080 || npx --yes serve -l 8080 .
pause
