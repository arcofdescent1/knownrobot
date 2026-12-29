import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from robot_skill.doctor import analyze, load

ROOT = Path(__file__).resolve().parents[1]


class DoctorTests(unittest.TestCase):
    def test_offline_and_no_mutation(self):
        a = {"type": "act", "chunk_size": 16, "n_action_steps": 8, "token": "not-for-output"}
        b = dict(a, n_action_steps=4)
        with tempfile.TemporaryDirectory() as d:
            src, ref = Path(d)/"local.json", Path(d)/"ref.json"
            src.write_text(json.dumps(a))
            ref.write_text(json.dumps(b))
            for fmt in ("issue", "patch", "json", "text"):
                proc = subprocess.run([sys.executable, str(ROOT/"robot_skill/doctor.py"), str(src),
                                       "--reference", str(ref), "--format", fmt, "--strict"],
                                      capture_output=True, text=True)
                self.assertEqual(proc.returncode, 2, proc.stderr)
                self.assertNotIn("not-for-output", proc.stdout)
                if fmt == "patch":
                    self.assertEqual(json.loads(proc.stdout)[1]["value"], 4)
            self.assertEqual(load(src), a)
            self.assertEqual(len(list(Path(d).iterdir())), 2)

    def test_guardrails(self):
        a = {"type":"act","chunk_size":10,"n_action_steps":9}
        for delta in ({"n_action_steps":20}, {"n_action_steps":5,"type":"diffusion"},
                      {"n_action_steps":5,"extra":1},{"n_action_steps":5,"input_shapes":{"action":[7]}}):
            self.assertFalse(analyze(a, dict(a, **delta))["review_only_patch"])
        self.assertEqual(analyze({"policy":a}, {"policy":dict(a,n_action_steps=3)})["review_only_patch"][0]["path"], "/policy/n_action_steps")
        with self.assertRaises(ValueError):
            analyze({"features":{"state":{"shape":[-1]}}})

    def test_download_matches_cli(self):
        self.assertEqual((ROOT/"robot_skill/doctor.py").read_text(), (ROOT/"embodied-registry/public/knownrobot-doctor.py").read_text())
