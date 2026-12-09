@echo off
cd /d "%~dp0"
echo Starting Our Seasons local preview...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0preview.ps1"
if errorlevel 1 (
  echo.
  echo Something went wrong starting the preview server.
  pause
)
