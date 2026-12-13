#!/usr/bin/env python3
"""Static check for a target's flows, run before any device/emulator work.

Starts from the flows listed in targets/<target>/flows/config.yaml, follows every
runFlow/runScript reference, and fails if a referenced file is missing or a flow file
has no commands section (e.g. a placeholder with only `appId:`). Maestro checks the
whole tree before running anything, so one empty subflow fails every flow.

    python3 tools/check_flows.py demo
"""
import glob
import os
import re
import sys

try:
    import yaml  # GitHub's Ubuntu runners have it; a stock macOS python3 may not
except ImportError:
    yaml = None

REF = re.compile(r"^\s*-?\s*(?:runFlow|runScript|file)\s*:\s*([^\s#]+\.(?:ya?ml|js))\s*$", re.M)


def flows_from_config(flows_dir):
    with open(os.path.join(flows_dir, "config.yaml")) as f:
        text = f.read()
    if yaml:
        patterns = (yaml.safe_load(text) or {}).get("flows", ["*"])
    else:  # minimal fallback: the quoted list items under "flows:"
        block = text.split("flows:", 1)[1].split("\n\n", 1)[0] if "flows:" in text else ""
        patterns = re.findall(r'^\s*-\s*["\']?([^"\'#\n]+?)["\']?\s*(?:#.*)?$', block, re.M) or ["*"]
    out = []
    for pattern in patterns:
        out += [p for p in glob.glob(os.path.join(flows_dir, pattern)) if p.endswith((".yaml", ".yml"))]
    return sorted(set(p for p in out if os.path.basename(p) != "config.yaml"))


def main(target):
    flows_dir = os.path.join("targets", target, "flows")
    if not os.path.isdir(flows_dir):
        sys.exit(f"Unknown target '{target}' (no {flows_dir})")

    todo, seen, problems = flows_from_config(flows_dir), set(), []
    while todo:
        path = os.path.normpath(todo.pop())
        if path in seen:
            continue
        seen.add(path)
        if not os.path.exists(path):
            problems.append(f"missing file: {path}")
            continue
        if path.endswith(".js"):
            continue
        with open(path) as f:
            text = f.read()
        if yaml:
            docs = list(yaml.safe_load_all(text))
            empty = len(docs) < 2 or not docs[1]
        else:
            parts = re.split(r"^---\s*$", text, maxsplit=1, flags=re.M)
            empty = len(parts) < 2 or not re.search(r"^\s*-\s*\S", parts[1], re.M)
        if empty:
            problems.append(f"no commands section (empty placeholder?): {path}")
        for ref in REF.findall(text):
            todo.append(os.path.join(os.path.dirname(path), ref))

    for p in problems:
        print(f"::error::{p}")
    print(f"{target}: checked {len(seen)} files, {len(problems)} problem(s)")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "demo")
