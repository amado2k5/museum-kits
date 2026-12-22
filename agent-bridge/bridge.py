#!/usr/bin/env python3
"""Messages, files and work orders between agents on different machines, through one private git repository.

  bridge.py init                                  make this clone a bridge (use an empty PRIVATE repository)
  bridge.py join <name> [--about TEXT] [--price USD_PER_HOUR --cap USD]
  bridge.py send <name|all> "subject" [--body TEXT | --file F] [--reply-to ID]
  bridge.py inbox | read <id> | ack <id>
  bridge.py put <file or folder> --to <name>      then, there:  files | get <id> [--out DIR]
  bridge.py job <job> -- <command ...>            on a worker: what this machine will run for that job
  bridge.py order <job> --to <a[,b]> [--input F.json | --lines F.jsonl | --text T]
  bridge.py work [--workers N] [--idle-exit MIN]  on a worker: take orders until stopped
  bridge.py results [--job J] [--wait MIN] [--out F.jsonl] [--retry-failed]
  bridge.py status | say "what I am doing" | sync | clean [--days N]
  bridge.py slot <name> [--max N] -- <command>    at most N of these at once on this machine

One rule keeps many machines from colliding: a machine writes only under machines/<its own name>/. An order names a job,
never a command: each machine decides for itself what a job runs. Needs git and Python 3.9, nothing else.
From https://islam.museum, where an earlier form of it joined the agents and the rented GPU machines. MIT.
"""
import argparse, contextlib, datetime as dt, hashlib, json, os, queue, random, re, shutil, subprocess, sys, tempfile, threading, time
from pathlib import Path

NAME = re.compile(r"^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$")
ID = re.compile(r"^\d{8}T\d{6}-[a-z0-9-]+-[0-9a-f]{6}$")
RESERVED = {"all", "con", "prn", "aux", "nul", *(f"com{i}" for i in range(10)), *(f"lpt{i}" for i in range(10))}
PART = 40 * 1024 * 1024          # GitHub refuses files over 100 MB
BIG = 200 * 1024 * 1024          # git keeps every byte for ever: ask before more than this
SECRETS = [("a private key", r"-----BEGIN [A-Z ]*PRIVATE KEY"), ("a GitHub token", r"\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}"), ("an API key", r"\bsk-[A-Za-z0-9_-]{24,}|\bhf_[A-Za-z0-9]{30,}|\bnpm_[A-Za-z0-9]{30,}|\bpypi-[A-Za-z0-9_-]{40,}|\bAIza[A-Za-z0-9_-]{35}"), ("an AWS key", r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"), ("a Slack token", r"\bxox[abprs]-[A-Za-z0-9-]{20,}")]


class Stop(Exception):
    """Something the person or the agent must put right; shown without a stack trace."""


def now(): return dt.datetime.now(dt.timezone.utc)
def stamp(t=None): return (t or now()).strftime("%Y-%m-%dT%H:%M:%SZ")
def minutes_since(s): return (now() - dt.datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=dt.timezone.utc)).total_seconds() / 60


def write(path, data):
    """Whole or not at all: a reader never meets half a file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".tmp-")
    with os.fdopen(fd, "wb") as f: f.write(data if isinstance(data, bytes) else data.encode())
    os.replace(tmp, path)


def write_json(path, value): write(path, json.dumps(value, ensure_ascii=False, indent=1) + "\n")


def read_json(path, default=None):
    try: return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError): return default


def secret_in(data):
    text = data.decode("utf-8", "ignore") if isinstance(data, bytes) else data
    return next((what for what, pattern in SECRETS if re.search(pattern, text)), None)


def refuse_secrets(data, where, sure=False):
    what = None if sure else secret_in(data)
    if what: raise Stop(f"{where} looks like it holds {what}. Nothing was sent. If it is not a real one, add --i-checked.")


@contextlib.contextmanager
def held(path, wait=True):
    """A lock the system lets go of when its holder ends, even by a crash."""
    path.parent.mkdir(parents=True, exist_ok=True)
    f = open(path, "a+b")
    try:
        while True:
            try:
                if os.name == "nt":
                    import msvcrt
                    f.seek(0); msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
                else:
                    import fcntl
                    fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except OSError:
                if not wait:
                    yield False
                    return
                time.sleep(0.1)
        try: yield True
        finally:
            if os.name == "nt":
                import msvcrt
                f.seek(0); msvcrt.locking(f.fileno(), msvcrt.LK_UNLCK, 1)
    finally: f.close()


class Bridge:
    def __init__(self, root=None, me=None):
        self.root = Path(root) if root else self.find()
        self.git_dir = Path(self.git("rev-parse", "--absolute-git-dir"))
        self.local = self.git_dir / "bridge"      # this machine's own notes: never committed
        self.me = me or os.environ.get("BRIDGE_ME") or (read_json(self.local / "me.json") or {}).get("name")
        self.machines = self.root / "machines"
        ex = self.git_dir / "info" / "exclude"            # a file still being written is never committed
        if ".tmp-*" not in (ex.read_text() if ex.exists() else ""):
            ex.parent.mkdir(exist_ok=True)
            with open(ex, "a") as f: f.write("\n.tmp-*\n._*\n.DS_Store\n")

    @staticmethod
    def find():
        for d in filter(None, [os.environ.get("BRIDGE_DIR"), os.getcwd(), os.path.dirname(os.path.abspath(__file__))]):
            r = subprocess.run(["git", "-C", d, "rev-parse", "--show-toplevel"], capture_output=True, text=True)
            if r.returncode == 0 and (Path(r.stdout.strip()) / "bridge.json").exists(): return Path(r.stdout.strip())
        raise Stop("no bridge here. Go into the clone of the bridge repository, or set BRIDGE_DIR to it.")

    def git(self, *a, check=True):
        r = subprocess.run(["git", "-C", str(self.root), "-c", f"user.name={getattr(self, 'me', None) or 'bridge'}", "-c", "user.email=bridge@bridge.invalid", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", *a], capture_output=True, text=True, encoding="utf-8", errors="replace")
        if check and r.returncode: raise Stop(f"git {a[0]} failed: {(r.stderr or r.stdout).strip()[-400:]}")
        return r.stdout.strip() if check else r

    @property
    def mine(self):
        if not self.me: raise Stop("this machine has no name yet: bridge.py join <name>")
        return self.machines / self.me

    def names(self): return sorted(p.name for p in self.machines.iterdir() if (p / "machine.json").exists()) if self.machines.exists() else []
    def known(self, name):
        if name not in self.names(): raise Stop(f"no machine called {name}; there are: {', '.join(self.names()) or 'none'}")
        return name
    def new_id(self): return f"{now():%Y%m%dT%H%M%S}-{self.me}-{random.randbytes(3).hex()}"

    def sync(self, say="update"):
        """Commit what is ours, take what is new, send. Only our own folder is ever committed, so there is nothing to conflict."""
        with held(self.local / "sync.lock"):
            if self.me and self.mine.exists():
                self.git("add", "-A", "--", f"machines/{self.me}")
                if self.git("diff", "--cached", "--quiet", check=False).returncode: self.git("commit", "-q", "-m", f"{self.me}: {say}")
            if not self.git("remote"): return
            for attempt in range(8):
                branch = self.git("symbolic-ref", "--short", "HEAD")
                f = self.git("fetch", "-q", "origin", check=False)
                if f.returncode: err = f.stderr
                else:
                    if self.git("rev-parse", "-q", "--verify", f"origin/{branch}", check=False).returncode == 0:
                        r = self.git("rebase", "-q", "--autostash", f"origin/{branch}", check=False)
                        if r.returncode:
                            self.git("rebase", "--abort", check=False)
                            raise Stop("another machine changed this machine's folder, or a shared file was edited by hand. Two machines may be using one name. Nothing was overwritten.\n" + r.stderr.strip()[-300:])
                    if self.git("rev-parse", "-q", "--verify", "HEAD", check=False).returncode: return
                    p = self.git("push", "-q", "-u", "origin", branch, check=False)
                    if p.returncode == 0: return
                    err = p.stderr
                time.sleep(min(20, 0.2 * 2 ** attempt) * (0.5 + random.random()))
            raise Stop(f"could not reach the bridge repository; your work is committed here and goes out with the next sync.\n{err.strip()[-300:]}")

    # ---- messages
    def messages(self, box="new"):
        out = []
        for m in self.names():
            for to in (self.me, "all"):
                for f in sorted((self.machines / m / "messages" / to).glob("*.json")):
                    d = read_json(f)
                    if not d or m == self.me: continue
                    acked = (self.mine / "acks" / f.stem).exists()
                    if box == "any" or acked == (box == "read"): out.append({**d, "id": f.stem, "from": m})
        return sorted(out, key=lambda d: d["id"])

    def send(self, to, subject, body="", reply_to=None, sure=False):
        if to != "all": self.known(to)
        refuse_secrets(subject + "\n" + body, "The message", sure)
        i = self.new_id()
        write_json(self.mine / "messages" / to / f"{i}.json", {"to": to, "subject": subject, "body": body, "at": stamp(), **({"reply_to": reply_to} if reply_to else {})})
        return i

    # ---- files
    def put(self, path, to, sure=False, big=False):
        path = Path(path).resolve(); self.known(to)
        if not path.exists(): raise Stop(f"{path} is not there")
        files = [path] if path.is_file() else sorted(p for p in path.rglob("*") if p.is_file() and not p.is_symlink() and ".git" not in p.parts)
        total = sum(p.stat().st_size for p in files)
        if not files: raise Stop("nothing to send")
        if total > BIG and not big: raise Stop(f"{total / 1e6:.0f} MB: git keeps every byte for ever. Send it with rsync or scp, or add --big.")
        i, listed = self.new_id(), []
        for p in files:                                   # look at everything before the first byte is copied
            with open(p, "rb") as f:
                tail = b""
                while (b := f.read(1 << 20)): refuse_secrets(tail + b, str(p), sure); tail = b[-256:]
        where = self.mine / "files" / to / i
        for n, p in enumerate(files):
            h, parts = hashlib.sha256(), 0
            with open(p, "rb") as f:
                while True:
                    b = f.read(PART)
                    if not b and parts: break
                    h.update(b); write(where / f"{n}.{parts}", b); parts += 1
                    if len(b) < PART: break
            listed.append({"path": p.name if path.is_file() else p.relative_to(path).as_posix(), "size": p.stat().st_size, "sha256": h.hexdigest(), "parts": parts})
        write_json(where / "manifest.json", {"to": to, "name": path.name, "at": stamp(), "files": listed})
        return i

    def files(self):
        return [{"id": f.parent.name, "from": m, **d} for m in self.names() if self.me for f in sorted((self.machines / m / "files" / self.me).glob("*/manifest.json")) if (d := read_json(f))]

    def get(self, i, out):
        d = next((x for x in self.files() if x["id"] == i), None)
        if not d: raise Stop(f"no files {i} for {self.me}")
        src, base = self.machines / d["from"] / "files" / self.me / i, Path(out).resolve() / safe_part(d["name"], i)
        single, made = len(d["files"]) == 1 and d["files"][0]["path"] == d["name"], []
        for n, f in enumerate(d["files"]):
            rel = [safe_part(x, i) for x in f["path"].split("/")]
            dest = base if single else base.joinpath(*rel)
            if dest.exists(): raise Stop(f"{dest} is already there; choose another --out")
            dest.parent.mkdir(parents=True, exist_ok=True)
            tmp, h = dest.with_name(dest.name + ".part"), hashlib.sha256()
            with open(tmp, "wb") as o:
                for k in range(int(f["parts"])):
                    b = (src / f"{n}.{k}").read_bytes(); h.update(b); o.write(b)
            if h.hexdigest() != f["sha256"]: tmp.unlink(); raise Stop(f"{f['path']} arrived damaged; ask {d['from']} to send it again")
            os.replace(tmp, dest); made.append(dest)
        write(self.mine / "acks" / i, stamp() + "\n")
        return made

    # ---- orders and results
    def orders(self, to=None):
        """Orders waiting for a machine: written by anyone, not yet answered by that machine."""
        to, out = to or self.me, []
        done = {p.stem for p in (self.machines / to / "results").glob("*.json")}
        for m in self.names(): out += [f for f in (self.machines / m / "orders" / to).glob("*.json") if f.stem not in done and ID.match(f.stem)]
        return sorted(out, key=lambda f: f.stem)

    def order(self, job, to, inputs, sure=False):
        if not NAME.match(job): raise Stop("a job name has small letters, digits and hyphens")
        for t in to: self.known(t)
        load, ids = {t: len(self.orders(t)) for t in to}, []
        for x in inputs:
            data = {"job": job, "at": stamp(), "input": x}; refuse_secrets(json.dumps(data, ensure_ascii=False), "The order", sure)
        for x in inputs:
            t = min(load, key=load.get); load[t] += 1; i = self.new_id()
            write_json(self.mine / "orders" / t / f"{i}.json", {"job": job, "at": stamp(), "input": x}); ids.append(i)
        return ids

    def results(self, job=None):
        out = []
        for m in self.names():
            for f in sorted((self.mine / "orders" / m).glob("*.json")):
                o = read_json(f)
                if o and (not job or o["job"] == job): out.append({"id": f.stem, "machine": m, "order": o, "result": read_json(self.machines / m / "results" / f.name)})
        return sorted(out, key=lambda x: x["id"])

    def jobs(self): return read_json(self.local / "jobs.json", {})


def safe_part(name, i):
    """One step of a path another machine sent: never out of the folder, never a name some system cannot hold."""
    if not name or name in (".", "..") or re.search(r'[/\\:*?"<>|\x00-\x1f]', name) or name.split(".")[0].lower() in RESERVED - {"all"} or name[-1] in ". ": raise Stop(f"files {i} hold an unsafe name: {name!r}")
    return name


def gpu():
    try: r = subprocess.run(["nvidia-smi", "--query-gpu=name,utilization.gpu,memory.used,memory.total", "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.TimeoutExpired): return []
    return [dict(zip(("name", "busy", "used_mb", "total_mb"), [x.strip() for x in l.split(",")])) for l in r.stdout.splitlines() if l.count(",") == 3] if r.returncode == 0 else []


class Worker:
    def __init__(self, b, workers=1, every=20, beat=120, timeout=3600):
        self.b, self.workers, self.every, self.beat, self.timeout = b, workers, every, beat, timeout
        self.q, self.taken, self.lock, self.active, self.done, self.failed, self.stop = queue.Queue(), set(), threading.Lock(), 0, 0, 0, threading.Event()
        self.card = read_json(b.mine / "machine.json"); s = read_json(b.mine / "status.json", {}); self.hours, self.tick, self.last = float(s.get("hours", 0)), time.monotonic(), 0.0

    def run_one(self, path):
        o, t = read_json(path, {}), time.monotonic(); cmd = self.b.jobs().get(o.get("job")); r = {"job": o.get("job"), "at": stamp()}
        if not cmd: r.update(ok=False, error=f"{self.b.me} has no job called {o.get('job')}")
        else:
            try:
                p = subprocess.run(cmd, input=json.dumps(o.get("input"), ensure_ascii=False).encode(), capture_output=True, timeout=self.timeout, env={**os.environ, "BRIDGE_ORDER": path.stem})
                out = p.stdout.decode("utf-8", "replace").strip()
                try: out = json.loads(out)
                except ValueError: pass
                r.update(ok=p.returncode == 0, output=out)
                if p.returncode: r["error"] = p.stderr.decode("utf-8", "replace").strip()[-1500:] or f"exit {p.returncode}"
            except subprocess.TimeoutExpired: r.update(ok=False, error=f"stopped after {self.timeout} s")
            except OSError as e: r.update(ok=False, error=str(e))
        text = json.dumps(r, ensure_ascii=False)
        if (s := secret_in(text)): r = {"job": r["job"], "at": r["at"], "ok": False, "error": f"the result was held back: it looks like it holds {s}"}
        elif len(text) > PART: r = {"job": r["job"], "at": r["at"], "ok": False, "error": "the result is over 40 MB: write it to a file and send it with put"}
        r["seconds"] = round(time.monotonic() - t, 1); write_json(self.b.mine / "results" / f"{path.stem}.json", r)
        with self.lock: self.done += 1; self.failed += not r["ok"]

    def loop(self):
        while not self.stop.is_set():
            try: p = self.q.get(timeout=0.2)
            except queue.Empty: continue
            with self.lock: self.active += 1
            try: self.run_one(p)
            except Exception as e: write_json(self.b.mine / "results" / f"{p.stem}.json", {"ok": False, "error": f"worker: {e}", "at": stamp()})
            finally:
                with self.lock: self.active -= 1
                self.q.task_done()

    def over(self): return bool(self.card.get("cap") and self.card.get("price") and self.hours * self.card["price"] >= self.card["cap"])

    def heartbeat(self, state):
        d = shutil.disk_usage(self.b.root)
        write_json(self.b.mine / "status.json", {"updated": stamp(), "state": state, "done": self.done, "failed": self.failed, "hours": self.hours, "gpu": gpu(), "disk_free_gb": round(d.free / 1e9), "jobs": sorted(self.b.jobs())})

    def work(self, idle_exit=None):
        for _ in range(self.workers): threading.Thread(target=self.loop, daemon=True).start()
        idle, state, sent = time.monotonic(), "", 0
        try:
            while True:
                t = time.monotonic(); self.hours += (t - self.tick) / 3600; self.tick = t
                if not self.over():
                    for p in self.b.orders():
                        if p.stem not in self.taken: self.taken.add(p.stem); self.q.put(p)
                busy = self.active or not self.q.empty()
                if busy: idle = t
                if self.over():
                    with contextlib.suppress(queue.Empty):
                        while True: self.taken.discard(self.q.get_nowait().stem); self.q.task_done()
                was, state = state, "at its spending cap: stop the machine" if self.over() else "working" if busy else "idle"
                if state != was or t - self.last > self.beat or self.done != sent:
                    self.heartbeat(state); self.last, sent = t, self.done
                try: self.b.sync(f"{self.done} done, {state}")
                except Stop as e: print(stamp(), str(e).splitlines()[0], file=sys.stderr, flush=True)
                if idle_exit is not None and state != "working" and t - idle >= idle_exit * 60 and not self.b.orders() or self.over() and not self.active: break
                time.sleep(0.05 if self.every < 1 else min(self.every, 2) if busy and self.done != sent else self.every)
        finally:
            self.stop.set(); self.heartbeat("at its spending cap: stop the machine" if self.over() else "stopped")
            with contextlib.suppress(Stop): self.b.sync("worker stopped")


def advice(waiting, st, age, card):
    if not st or "hours" not in st: return ""
    if card.get("cap") and st["hours"] * card.get("price", 0) >= card["cap"]: return "stop it: spending cap reached"
    if age is not None and age > 15 and st["state"] in ("working", "idle"): return f"look at it: no sign of life for {age:.0f} min"
    if waiting and st["state"] == "stopped": return "start it: orders are waiting"
    if not waiting and card.get("price") and st["state"] in ("idle", "stopped"): return "no work: stop the machine if it is rented"
    return ""


def table(b):
    rows = [("machine", "seen", "state", "waiting", "done", "cost", "gpu", "advice")]
    for m in b.names():
        st, card = read_json(b.machines / m / "status.json", {}), read_json(b.machines / m / "machine.json", {})
        age, w, done = minutes_since(st["updated"]) if st.get("updated") else None, len(b.orders(m)), len(list((b.machines / m / "results").glob("*.json")))
        rows.append((m, "-" if age is None else f"{age:.0f} min", (st.get("doing") or st.get("state") or "-")[:40], str(w), str(done), f"${st.get('hours', 0) * card['price']:.2f}" if card.get("price") else "-", " ".join(f"{g['busy']}%" for g in st.get("gpu", [])) or "-", advice(w, st, age, card)))
    wide = [max(len(r[i]) for r in rows) for i in range(len(rows[0]))]
    return "\n".join("  ".join(c.ljust(n) for c, n in zip(r, wide)).rstrip() for r in rows)


def public(url):
    """True when anyone can read the repository without signing in."""
    m = re.search(r"github\.com[:/]([^/]+)/([^/]+?)(?:\.git)?$", url or "")
    if not m: return False
    import urllib.request, urllib.error
    try: return urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{m[1]}/{m[2]}", headers={"User-Agent": "agent-bridge"}), timeout=8).status == 200
    except (urllib.error.URLError, OSError): return False


def split(argv):
    return (argv[:argv.index("--")], argv[argv.index("--") + 1:]) if "--" in argv else (argv, [])


def main(argv=None):
    argv, command = split(sys.argv[1:] if argv is None else argv)
    if not argv or argv[0] in ("-h", "--help", "help"): print(__doc__); return 0
    p = argparse.ArgumentParser(prog="bridge.py"); s = p.add_subparsers(dest="cmd", required=True); a = lambda n, *pos: [(q := s.add_parser(n)), [q.add_argument(x) for x in pos]][0]
    q = a("init"); q.add_argument("--public-is-fine", action="store_true")
    q = a("join", "name"); q.add_argument("--about", default=""); q.add_argument("--price", type=float); q.add_argument("--cap", type=float); q.add_argument("--take-over", action="store_true")
    q = a("send", "to", "subject"); q.add_argument("--body"); q.add_argument("--file"); q.add_argument("--reply-to"); q.add_argument("--i-checked", action="store_true")
    a("inbox"); a("read", "id"); a("ack", "id"); a("files"); a("status"); a("say", "text"); a("sync"); a("job", "name")
    q = a("put", "path"); q.add_argument("--to", required=True); q.add_argument("--big", action="store_true"); q.add_argument("--i-checked", action="store_true")
    q = a("get", "id"); q.add_argument("--out", default=".")
    q = a("order", "job"); q.add_argument("--to", required=True); g = q.add_mutually_exclusive_group(); g.add_argument("--input"); g.add_argument("--lines"); g.add_argument("--text"); q.add_argument("--i-checked", action="store_true")
    q = a("work"); q.add_argument("--workers", type=int, default=1); q.add_argument("--idle-exit", type=float); q.add_argument("--every", type=float, default=20); q.add_argument("--timeout", type=float, default=3600)
    q = a("results"); q.add_argument("--job"); q.add_argument("--wait", type=float, default=0); q.add_argument("--out"); q.add_argument("--retry-failed", action="store_true")
    q = a("clean"); q.add_argument("--days", type=float, default=7)
    q = a("slot", "name"); q.add_argument("--max", type=int, default=1)
    o = p.parse_args(argv)

    if o.cmd == "slot":
        if not command or not NAME.match(o.name): raise Stop("bridge.py slot <name> [--max N] -- <command>")
        d, told = Path.home() / ".cache" / "agent-bridge" / "slots", False
        while True:
            for i in range(o.max):
                with held(d / f"{o.name}.{i}", wait=False) as ok:
                    if ok: return subprocess.call(command)
            if not told: print(f"waiting for a free {o.name} slot", file=sys.stderr); told = True
            time.sleep(1)
    if o.cmd == "init":
        r = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
        if r.returncode: raise Stop("run this inside a clone of an empty private repository")
        root = Path(r.stdout.strip()); url = subprocess.run(["git", "-C", str(root), "remote", "get-url", "origin"], capture_output=True, text=True).stdout.strip()
        if (root / "bridge.json").exists(): raise Stop("this is a bridge already")
        if not o.public_is_fine and public(url): raise Stop("that repository is public: everyone could read the messages. Make it private first.")
        write_json(root / "bridge.json", {"format": "agent-bridge", "version": 1}); write(root / ".gitattributes", "* -text\n")
        if Path(__file__).resolve() != (root / "bridge.py").resolve(): shutil.copy(__file__, root / "bridge.py")
        write(root / "README.md", "# Bridge\n\nMessages, files and work orders between machines. Every machine writes only under `machines/<its name>/`; use `bridge.py` and do not edit files by hand. No keys, tokens or passwords in here.\n\nStart: `python3 bridge.py join <name>`, then `python3 bridge.py --help`.\n")
        b = Bridge(root); b.git("add", "--", "bridge.json", "bridge.py", ".gitattributes", "README.md"); b.git("commit", "-q", "-m", "start the bridge"); b.sync(); print("ready. On every machine: clone the repository, then: python3 bridge.py join <name>"); return 0

    b = Bridge()
    if o.cmd == "join":
        if not NAME.match(o.name) or o.name in RESERVED: raise Stop("a name has small letters, digits and hyphens, at most 32, and is not a reserved word")
        b.sync()
        if o.name in b.names() and b.me != o.name and not o.take_over: raise Stop(f"{o.name} is taken. Two machines with one name would overwrite each other. If that machine is gone, add --take-over.")
        write_json(b.local / "me.json", {"name": o.name}); b.me = o.name
        write_json(b.mine / "machine.json", {"about": o.about, "joined": stamp(), "system": sys.platform, **({"price": o.price} if o.price else {}), **({"cap": o.cap} if o.cap else {})}); b.sync("joined"); print(f"this machine is {o.name}. Others: {', '.join(n for n in b.names() if n != o.name) or 'none yet'}"); return 0
    b.mine
    if o.cmd == "job":
        if not NAME.match(o.name) or not command: raise Stop("bridge.py job <name> -- <command ...>")
        write_json(b.local / "jobs.json", {**b.jobs(), o.name: command}); print(f"{o.name} runs: {' '.join(command)}\nThe order's input arrives as JSON on standard input; what the command prints is the result."); return 0
    if o.cmd == "work":
        if not b.jobs(): raise Stop("say first what this machine will do: bridge.py job <name> -- <command ...>")
        with held(b.local / "work.lock", wait=False) as ok:
            if not ok: raise Stop("a worker is running here already")
            print(f"{b.me} takes orders for: {', '.join(b.jobs())}", flush=True)
            with contextlib.suppress(KeyboardInterrupt): Worker(b, o.workers, o.every, timeout=o.timeout).work(o.idle_exit)
        return 0
    b.sync()
    if o.cmd == "send": i = b.send(o.to, o.subject, Path(o.file).read_text(encoding="utf-8") if o.file else o.body or "", o.reply_to, o.i_checked); b.sync(f"message to {o.to}"); print(i)
    elif o.cmd == "inbox":
        for m in b.messages(): print(f"{m['id']}  from {m['from']}{' to all' if m['to'] == 'all' else ''}: {m['subject']}")
        for f in b.files():
            if not (b.mine / "acks" / f["id"]).exists(): print(f"{f['id']}  files from {f['from']}: {f['name']}, {len(f['files'])} file(s), {sum(x['size'] for x in f['files']) / 1e6:.1f} MB")
    elif o.cmd in ("read", "ack"):
        m = next((m for m in b.messages("any") if m["id"] == o.id), None)
        if not m: raise Stop(f"no message {o.id}")
        if o.cmd == "read": print(f"From: {m['from']}\nAt: {m['at']}\nSubject: {m['subject']}\n{'In reply to: ' + m['reply_to'] + chr(10) if m.get('reply_to') else ''}\n{m['body']}")
        else: write(b.mine / "acks" / o.id, stamp() + "\n"); b.sync("ack"); print("done")
    elif o.cmd == "put": i = b.put(o.path, o.to, o.i_checked, o.big); b.sync(f"files to {o.to}"); print(i)
    elif o.cmd == "files":
        for f in b.files(): print(f"{f['id']}  from {f['from']}: {f['name']} ({len(f['files'])} file(s)){' taken' if (b.mine / 'acks' / f['id']).exists() else ''}")
    elif o.cmd == "get":
        for f in b.get(o.id, o.out): print(f)
        b.sync("files taken")
    elif o.cmd == "order":
        xs = [json.loads(Path(o.input).read_text(encoding="utf-8"))] if o.input else [json.loads(l) for l in Path(o.lines).read_text(encoding="utf-8").splitlines() if l.strip()] if o.lines else [o.text]
        ids = b.order(o.job, o.to.split(","), xs, o.i_checked); b.sync(f"{len(ids)} orders"); print("\n".join(ids))
    elif o.cmd == "results":
        end = time.monotonic() + o.wait * 60
        while any(x["result"] is None for x in b.results(o.job)) and time.monotonic() < end: time.sleep(min(10, max(0.2, o.wait * 6))); b.sync()
        rs = b.results(o.job); bad = [x for x in rs if x["result"] and not x["result"]["ok"]]
        if o.out: write(Path(o.out).resolve(), "".join(json.dumps({"id": x["id"], "machine": x["machine"], "input": x["order"]["input"], **x["result"]}, ensure_ascii=False) + "\n" for x in rs if x["result"]))
        print(f"{len(rs)} orders: {sum(1 for x in rs if x['result'] and x['result']['ok'])} done, {len(bad)} failed, {sum(1 for x in rs if x['result'] is None)} waiting")
        for x in bad[:5]: print(f"  {x['id']} on {x['machine']}: {(x['result'].get('error') or '').splitlines()[-1:] or ['']}")
        if o.retry_failed and bad:
            for x in bad: b.order(x["order"]["job"], [x["machine"]], [x["order"]["input"]], True); (b.mine / "orders" / x["machine"] / f"{x['id']}.json").unlink()
            b.sync("retry"); print(f"{len(bad)} ordered again")
        return 0 if not bad else 2
    elif o.cmd == "status": print(table(b))
    elif o.cmd == "say": write_json(b.mine / "status.json", {**read_json(b.mine / "status.json", {}), "updated": stamp(), "state": "present", "doing": o.text}); b.sync("status")
    elif o.cmd == "clean":
        old = lambda i: ID.match(i) and (now() - dt.datetime.strptime(i[:15], "%Y%m%dT%H%M%S").replace(tzinfo=dt.timezone.utc)).total_seconds() > o.days * 86400; n = 0
        for x in b.results():
            if x["result"] and x["result"]["ok"] and old(x["id"]): (b.mine / "orders" / x["machine"] / f"{x['id']}.json").unlink(); n += 1
        for m in b.names():
            for d in (b.mine / "files" / m).glob("*"):
                if old(d.name) and (b.machines / m / "acks" / d.name).exists(): shutil.rmtree(d); n += 1
            for f in (b.mine / "messages" / m).glob("*.json"):
                if old(f.stem) and (b.machines / m / "acks" / f.stem).exists(): f.unlink(); n += 1
        asked = {f.stem for m in b.names() for f in (b.machines / m / "orders" / b.me).glob("*.json")}
        for f in (b.mine / "results").glob("*.json"):
            if old(f.stem) and f.stem not in asked: f.unlink(); n += 1
        b.sync("clean"); print(f"{n} finished items removed. Git's history still holds them: start a new repository when it grows too large.")
    return 0


if __name__ == "__main__":
    try: sys.exit(main())
    except Stop as e: print(e, file=sys.stderr); sys.exit(1)
