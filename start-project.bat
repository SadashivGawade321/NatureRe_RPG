@echo off
title Nature:re Urban — Local Launcher
cd /d "%~dp0"

echo Checking Nature:re Urban Backend (port 5000)...
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://127.0.0.1:5000/api/health' | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo Starting Nature:re Urban API server on port 5000...
  start "Nature:re Urban API" cmd /k "cd /d "%~dp0server" && node server.js"
  echo Waiting for API server to become ready...
  powershell -NoProfile -Command "for ($i=0; $i -lt 20; $i++) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 'http://127.0.0.1:5000/api/health' | Out-Null; exit 0 } catch { Start-Sleep -Milliseconds 500 } }; exit 1"
) else (
  echo Backend API is already running on port 5000.
)

echo Checking Nature:re Urban Frontend (port 5173)...
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://127.0.0.1:5173/' | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo Starting Nature:re Urban Frontend dev server on port 5173...
  start "Nature:re Urban Web" cmd /k "cd /d "%~dp0client" && npm run dev"
  timeout /t 3 /nobreak >nul
) else (
  echo Frontend dev server is already running on port 5173.
)

start "" "http://localhost:5173/"
