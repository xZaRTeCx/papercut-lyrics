@echo off
setlocal
set "APP=%~dp0release\Papercut Lyrics-win32-x64\Papercut Lyrics.exe"
if not exist "%APP%" (
  echo Papercut Lyrics was not found.
  echo Run "npm install" and then "npm run pack" first.
  pause
  exit /b 1
)
start "" "%APP%"
