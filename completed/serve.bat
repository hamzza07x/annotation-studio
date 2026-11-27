@echo off
cd /d "%~dp0.."
echo.
echo  Phase 1 Annotation Studio
echo  Open: http://localhost:8765/completed/annotate.html
echo.
echo  Keep this window open while annotating.
echo  Press Ctrl+C to stop the server.
echo.
python -m http.server 8765
pause
