@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-mvp.ps1"
if errorlevel 1 (
  echo.
  echo Le lancement SIGASP MVP a echoue. Consultez les messages ci-dessus.
  pause
)
