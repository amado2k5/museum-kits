#!/usr/bin/env bash
# The machine setup, from a local repository and without models: joins, asks for jobs, then starts a worker that answers.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"; t="$(mktemp -d)"; export HOME="$t/home"; mkdir -p "$HOME"
git init -q --bare -b main "$t/hub.git"; git clone -q "$t/hub.git" "$t/mac" 2>/dev/null; cd "$t/mac"; git checkout -q -B main; python3 "$here/bridge.py" init >/dev/null; python3 bridge.py join mac >/dev/null
export BRIDGE="$t/hub.git" NAME=gpu1 PRICE=0.5 CAP=2 IDLE_EXIT=0.05
bash "$here/box/setup.sh" | grep -q "Say what this machine may run"
(cd "$HOME/bridge" && python3 bridge.py job shout -- python3 -c "import sys,json; print(json.load(sys.stdin).upper())" >/dev/null)
python3 bridge.py order shout --to gpu1 --text "hello" >/dev/null
bash "$here/box/setup.sh" | grep -q "worker started"
python3 bridge.py results --wait 0.5 --out r.jsonl | grep -q "1 done"; grep -q HELLO r.jsonl; echo "setup: ok"
