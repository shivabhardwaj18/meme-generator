@echo off
setlocal
cd /d "%~dp0"
echo.
echo   Meme generator
echo   Open in your browser: http://127.0.0.1:8765/
echo   Press Ctrl+C to stop.
echo.
python -m http.server 8765 -b 127.0.0.1 -d "%~dp0"
pause
