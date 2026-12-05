@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js n'est pas installe. Telechargez-le sur https://nodejs.org puis relancez ce fichier.
  pause
  exit /b 1
)
call npm install
call npm run dist:win
echo.
echo Termine. L'installateur de Plume se trouve dans le dossier "dist".
pause
