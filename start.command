#!/bin/bash
cd "$(dirname "$0")"
echo "Запуск 3D Студии света..."
python3 -m http.server 8080 &
PID=$!
sleep 1
open "http://localhost:8080/VideoStudio3.html"
trap "kill $PID" EXIT
wait $PID
