@echo off
cd /d "%~dp0"
echo Запуск Видео Студии 3.0...
start "" http://localhost:8080/VideoStudio3.html
python -m http.server 8080
if %errorlevel% neq 0 (
  python3 -m http.server 8080
)
pause
