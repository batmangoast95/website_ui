@echo off
cd /d "%~dp0"
where npm >nul 2>&1
if errorlevel 1 (
  echo Node.js and npm are required. Install Node.js LTS from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing dependencies. This can take a few minutes...
  call npm install
  if errorlevel 1 (
    echo Dependency installation failed. Check the error above.
    pause
    exit /b 1
  )
)
echo Starting NOIR in local visual preview mode. Open the Local URL shown below.
echo Press Ctrl+C to stop.
call npm run dev:offline -- --open
pause
