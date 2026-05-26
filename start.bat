@echo off
cd /d "%~dp0"
echo Serving FileForge from:
cd
echo.
echo Open the URL below in your browser:
npx --yes serve . -p 3456
pause
