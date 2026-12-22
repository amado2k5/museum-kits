#!/usr/bin/env bash
# Prepares a rented Linux machine (Vast.ai or any other) as a worker on your bridge. Run it on that machine:
#
#   BRIDGE=git@github.com:you/your-bridge.git NAME=gpu1 MODELS="qwen3:8b gemma3:4b" PRICE=0.46 CAP=20 bash setup.sh
#
# It makes a deploy key that stays on the machine, shows you the public half, waits until you have added it to the bridge
# repository, then clones, fetches the models and starts the worker. Run it again after a restart: it carries on.
set -euo pipefail
: "${BRIDGE:?the bridge repository, as an ssh address}" "${NAME:?a short name for this machine}"
DIR="${DIR:-$HOME/bridge}" KEY="$HOME/.ssh/bridge_$NAME" WORKERS="${WORKERS:-1}"
command -v git >/dev/null && command -v python3 >/dev/null || { apt-get update -q && apt-get install -yq git python3 openssh-client; }

case "$BRIDGE" in *@*|ssh://*)
  mkdir -p "$HOME/.ssh" && chmod 700 "$HOME/.ssh"
  [ -f "$KEY" ] || ssh-keygen -q -t ed25519 -N "" -C "bridge-$NAME" -f "$KEY"
  export GIT_SSH_COMMAND="ssh -i $KEY -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"
  if ! git ls-remote "$BRIDGE" >/dev/null 2>&1; then
    printf '\nAdd this key to the bridge repository ONLY (Settings, Deploy keys, Allow write access):\n\n%s\n\nWaiting' "$(cat "$KEY.pub")"
    until git ls-remote "$BRIDGE" >/dev/null 2>&1; do printf .; sleep 10; done; echo
  fi ;;
esac

[ -d "$DIR/.git" ] || git clone -q "$BRIDGE" "$DIR"
[ -z "${GIT_SSH_COMMAND:-}" ] || git -C "$DIR" config core.sshCommand "$GIT_SSH_COMMAND"
cd "$DIR"; git pull -q --rebase || true
[ -f .git/bridge/me.json ] || python3 bridge.py join "$NAME" --about "${ABOUT:-rented machine}" ${PRICE:+--price "$PRICE"} ${CAP:+--cap "$CAP"} ${TAKE_OVER:+--take-over}

if [ -n "${MODELS:-}" ]; then
  command -v ollama >/dev/null || { echo "Ollama is not installed here: see https://ollama.com/download/linux, then run this again."; exit 1; }
  curl -sf "${OLLAMA_HOST:-http://127.0.0.1:11434}/api/version" >/dev/null || { nohup ollama serve >"$HOME/ollama.log" 2>&1 & sleep 5; }
  for m in $MODELS; do ollama pull "$m"; done
fi

if [ ! -f .git/bridge/jobs.json ]; then
  printf '\nSay what this machine may run, for example:\n  cd %s && python3 bridge.py job extract -- env MODEL=... JUDGE=... python3 /path/to/extract_facts.py\nthen run this script again to start the worker.\n' "$DIR"; exit 0
fi
nohup python3 bridge.py work --workers "$WORKERS" ${IDLE_EXIT:+--idle-exit "$IDLE_EXIT"} >"$HOME/bridge-worker.log" 2>&1 &
echo "worker started (process $!), log: $HOME/bridge-worker.log"
