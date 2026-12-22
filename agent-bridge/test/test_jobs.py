import json, os, subprocess, sys, threading, unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
JOB = Path(__file__).resolve().parent.parent / "jobs/extract_facts.py"
TEXT = "The bridge opened in 1932 after eight years of work. It carries trains, cars and\npeople on foot across the harbour."


class Ollama(BaseHTTPRequestHandler):
    def do_POST(self):
        q = json.loads(self.rfile.read(int(self.headers["content-length"]))); p = q["messages"][0]["content"]
        a = {"supported": "famous" not in p} if q["model"] == "judge" else {"facts": [
            {"claim": "The bridge opened in 1932.", "quote": "The bridge opened in 1932"}, {"claim": "The bridge opened in 1931.", "quote": "The bridge opened in 1932"},
            {"claim": "It carries cars and people.", "quote": "carries trains, cars and people on foot"}, {"claim": "It is red.", "quote": "the bridge was painted red all over"}, {"claim": "The famous bridge took eight years.", "quote": "after eight years of work"}]}
        b = json.dumps({"message": {"content": json.dumps(a)}}).encode(); self.send_response(200); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def log_message(self, *a): pass


class Jobs(unittest.TestCase):
    def test_only_what_the_text_says_is_kept(self):
        s = HTTPServer(("127.0.0.1", 0), Ollama); threading.Thread(target=s.serve_forever, daemon=True).start(); self.addCleanup(s.server_close); self.addCleanup(s.shutdown)
        r = subprocess.run([sys.executable, str(JOB)], input=json.dumps({"text": TEXT, "source": "guide, p. 2"}), capture_output=True, text=True, encoding="utf-8", env={**os.environ, "OLLAMA_HOST": f"127.0.0.1:{s.server_port}", "MODEL": "a", "JUDGE": "judge", "PYTHONUTF8": "1"}); self.assertEqual(r.returncode, 0, r.stderr); o = json.loads(r.stdout)
        self.assertEqual([f["claim"] for f in o["facts"]], ["The bridge opened in 1932.", "It carries cars and people."]); why = [f["why"] for f in o["dropped"]]; self.assertIn("1931", why[0]); self.assertIn("not in the text", why[1]); self.assertIn("does not support", why[2])


if __name__ == "__main__": unittest.main()
