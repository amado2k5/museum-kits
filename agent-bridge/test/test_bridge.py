import json, os, re, subprocess, sys, tempfile, threading, time, unittest
from pathlib import Path
HERE = Path(__file__).resolve().parent; TOOL = HERE.parent / "bridge.py"
sys.path.insert(0, str(HERE.parent)); import bridge as B


class Case(unittest.TestCase):
    def setUp(self):
        self._t = tempfile.TemporaryDirectory(ignore_cleanup_errors=True); self.t = Path(self._t.name); self.addCleanup(self._t.cleanup)
        subprocess.run(["git", "init", "-q", "--bare", "-b", "main", str(self.t / "hub.git")], check=True)
        self.clone("mac"); self.run_in("mac", "init", tool=TOOL); self.run_in("mac", "join", "mac")

    def clone(self, n):
        subprocess.run(["git", "clone", "-q", str(self.t / "hub.git"), str(self.t / n)], check=True, capture_output=True); subprocess.run(["git", "-C", str(self.t / n), "checkout", "-q", "-B", "main"], check=True, capture_output=True)

    def run_in(self, n, *a, code=0, tool=None):
        env = {k: v for k, v in os.environ.items() if not k.startswith("BRIDGE_")}
        r = subprocess.run([sys.executable, str(tool or self.t / n / "bridge.py"), *a], cwd=self.t / n, capture_output=True, text=True, encoding="utf-8", env={**env, "PYTHONUTF8": "1", "HOME": str(self.t), "USERPROFILE": str(self.t)})
        self.assertEqual(r.returncode, code, r.stdout + r.stderr); return (r.stdout + r.stderr).strip()

    def machine(self, n, *a): self.clone(n); self.run_in(n, "join", n, *a)

    def test_messages_and_acks(self):
        self.machine("laptop"); self.machine("box")
        i = self.run_in("mac", "send", "laptop", "Hello مرحبا", "--body", "two\nlines"); self.run_in("mac", "send", "all", "everyone")
        self.assertIn(i, self.run_in("laptop", "inbox")); self.assertIn("two\nlines", self.run_in("laptop", "read", i)); self.assertNotIn(i, self.run_in("box", "inbox")); self.assertIn("everyone", self.run_in("box", "inbox"))
        self.run_in("laptop", "ack", i); self.assertNotIn(i, self.run_in("laptop", "inbox")); self.assertIn("no machine called nobody", self.run_in("mac", "send", "nobody", "x", code=1))

    def test_a_name_is_one_machine(self):
        self.clone("other"); self.assertIn("taken", self.run_in("other", "join", "mac", code=1)); self.run_in("other", "join", "../x", code=1); self.run_in("other", "join", "nul", code=1)

    def test_files_arrive_whole(self):
        self.machine("box"); d = self.t / "out dir"; (d / "a").mkdir(parents=True); (d / "a/x.bin").write_bytes(bytes(range(256)) * 9000); (d / "empty").write_bytes(b""); (d / "ملف.txt").write_text("نص", encoding="utf-8")
        i = self.run_in("mac", "put", str(d), "--to", "box"); self.assertIn("3 file(s)", self.run_in("box", "inbox")); self.run_in("box", "get", i, "--out", "got")
        g = self.t / "box/got/out dir"; self.assertEqual((g / "a/x.bin").read_bytes(), (d / "a/x.bin").read_bytes()); self.assertEqual((g / "empty").read_bytes(), b""); self.assertEqual((g / "ملف.txt").read_text(encoding="utf-8"), "نص")
        self.assertIn("already there", self.run_in("box", "get", i, "--out", "got", code=1))

    def test_large_files_are_cut_and_joined(self):
        self.machine("box"); old, B.PART = B.PART, 1000; self.addCleanup(setattr, B, "PART", old)
        f = self.t / "f"; b, c = B.Bridge(self.t / "mac"), B.Bridge(self.t / "box")
        for size in (999, 1000, 1001, 3000):
            f.write_bytes(os.urandom(size)); b.sync(); i = b.put(f, "box"); b.sync(); c.sync(); self.assertEqual(c.get(i, self.t / f"g{size}")[0].read_bytes(), f.read_bytes())
        i = b.put(f, "box"); (b.mine / "files/box" / i / "0.1").write_bytes(b"x"); b.sync(); c.sync()
        with self.assertRaisesRegex(B.Stop, "damaged"): c.get(i, self.t / "bad")

    def test_a_path_cannot_leave_the_folder(self):
        for n in ("..", ".", "", "a/b", "a\\b", "C:x", "nul", "con.txt", "x ", "a\0"):
            with self.assertRaises(B.Stop, msg=repr(n)): B.safe_part(n, "i")
        self.assertEqual(B.safe_part("notes.v2.txt", "i"), "notes.v2.txt")

    def test_secrets_are_refused(self):
        self.machine("box"); fake = "ghp_" + "a1B2" * 9; self.assertIn("GitHub token", self.run_in("mac", "send", "box", "k", "--body", fake, code=1))
        f = self.t / "env"; f.write_text("x" * ((1 << 20) - 9) + "\n" + fake); self.assertIn("Nothing was sent", self.run_in("mac", "put", str(f), "--to", "box", code=1)); self.assertEqual(list((self.t / "mac/machines/mac/files").rglob("*")) if (self.t / "mac/machines/mac/files").exists() else [], [])
        self.run_in("mac", "send", "box", "k", "--body", fake, "--i-checked")

    def test_orders_are_done_by_what_the_machine_defined(self):
        self.machine("box"); self.machine("box2"); py = "import sys,json; x=json.load(sys.stdin); print(json.dumps({'double': x['n']*2})) if x['n']!=3 else sys.exit('three is refused')"
        for m in ("box", "box2"): self.run_in(m, "job", "double", "--", sys.executable, "-c", py)
        (self.t / "in.jsonl").write_text("".join(json.dumps({"n": n}) + "\n" for n in range(6))); self.run_in("mac", "order", "double", "--to", "box,box2", "--lines", str(self.t / "in.jsonl")); self.run_in("mac", "order", "shell", "--to", "box", "--text", "rm -rf /")
        for m in ("box", "box2"): self.run_in(m, "work", "--workers", "3", "--idle-exit", "0", "--every", "0.1")
        out = self.run_in("mac", "results", "--out", "r.jsonl", code=2); self.assertIn("7 orders: 5 done, 2 failed, 0 waiting", out); self.assertIn("no job called shell", out)
        rs = [json.loads(l) for l in (self.t / "mac/r.jsonl").read_text(encoding="utf-8").splitlines()]; self.assertEqual(sorted(r["output"]["double"] for r in rs if r["ok"]), [0, 2, 4, 8, 10]); self.assertEqual({r["machine"] for r in rs}, {"box", "box2"})
        self.run_in("mac", "results", "--job", "double", "--retry-failed", code=2); self.assertIn("1 waiting", self.run_in("mac", "results", "--job", "double"))

    def test_the_spending_cap_ends_the_work(self):
        self.machine("box", "--price", "3600", "--cap", "1"); self.run_in("box", "job", "nap", "--", sys.executable, "-c", "import time; time.sleep(0.3)"); (self.t / "in").write_text("1\n" * 40); self.run_in("mac", "order", "nap", "--to", "box", "--lines", str(self.t / "in"))
        self.run_in("box", "work", "--every", "0.1"); self.assertIn("spending cap reached", self.run_in("mac", "status")); self.assertRegex(self.run_in("mac", "results"), r"[1-9]\d waiting")

    def test_many_machines_push_at_once(self):
        names = [f"m{i}" for i in range(5)]
        for n in names: self.machine(n)
        errs = []
        def go(n):
            try:
                for k in range(3): self.run_in(n, "send", "mac", f"{n} {k}")
            except Exception as e: errs.append(e)
        ts = [threading.Thread(target=go, args=(n,)) for n in names]; [t.start() for t in ts]; [t.join() for t in ts]
        self.assertEqual(errs, []); self.assertEqual(len(self.run_in("mac", "inbox").splitlines()), 15)

    def test_slots(self):
        log = self.t / "log"; code = f"import time; f=open({str(log)!r},'a'); f.write('+'); f.flush(); time.sleep(.3); f.write('-'); f.close()"
        ts = [threading.Thread(target=self.run_in, args=("mac", "slot", "gpu", "--", sys.executable, "-c", code)) for _ in range(3)]; [t.start() for t in ts]; [t.join() for t in ts]; self.assertEqual(log.read_text(), "+-+-+-")

    def test_clean_removes_only_what_is_finished(self):
        self.machine("box"); a = self.run_in("mac", "send", "box", "one"); self.run_in("mac", "send", "box", "two"); self.run_in("box", "ack", a); self.assertIn("0 finished", self.run_in("mac", "clean")); self.assertIn("1 finished", self.run_in("mac", "clean", "--days", "-1")); self.assertIn("two", self.run_in("box", "inbox"))


if __name__ == "__main__": unittest.main()
