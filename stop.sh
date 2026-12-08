#!/bin/zsh
set -eu

ROOT=${0:A:h}
PID_FILE="$ROOT/server.pid"

if [[ ! -f "$PID_FILE" ]]; then
  print "Demo 未在运行（未找到 server.pid）"
  exit 0
fi

PID=$(<"$PID_FILE")
if [[ ! "$PID" =~ '^[0-9]+$' ]]; then
  print "server.pid 内容无效，未执行停止"
  exit 1
fi

COMMAND=$(ps -p "$PID" -o command= 2>/dev/null || true)
if [[ "$COMMAND" != *"$ROOT/server.py"* ]]; then
  print "PID $PID 不属于当前 Demo，未执行停止"
  exit 1
fi

kill "$PID"
rm "$PID_FILE"
print "Demo 已停止"
