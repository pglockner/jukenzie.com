#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.9"
# ///
"""Runs the odd cases in block_list_cases.json through the check's rules.

The app runs the same file (test/block_list_cases.json in radio-globe), so
that what the check passes is what the app acts on. Change the two together.
"""

import json
import pathlib
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import blocklist  # noqa: E402

cases = json.loads(pathlib.Path(__file__).with_name("block_list_cases.json").read_text())
wrong = []
for case in cases:
    entry = {case["kind"]: case["value"]}
    taken = not blocklist.problems(json.dumps({"version": 1, "blocked": [entry]}))
    if taken != case["ok"]:
        wrong.append(f"{case['kind']} {case['value']!r} should be {'taken' if case['ok'] else 'refused'}")
for problem in wrong:
    print(problem)
print(f"{len(cases) - len(wrong)} of {len(cases)} cases as expected")
sys.exit(1 if wrong or not cases else 0)
