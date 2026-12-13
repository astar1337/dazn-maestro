#!/usr/bin/env python3
"""Convert a Maestro run into Allure results (allure-results/*.json + attachments).

Reads the same inputs as build_report.py, inside the reports folder:
  junit-*.xml                    pass/fail, time and failure message per flow
  screenshots/<SHOT>/*.png       step screenshots, one Allure step each, in the order taken
  debug/**/*.png                 Maestro's own failure screenshots (attached to failed flows)
and the flow files for each flow's name, SHOT folder, tags and path.

Writes <out>/ for `allure generate`:
  <uuid>-result.json             one per flow: status, message, steps with screenshots, labels
  <uuid>-attachment.png          the screenshots
  environment.properties         target / region / platform / tags shown on the report's front page
  executor.json                  link back to the GitHub Actions run

Only screenshots are attached, never Maestro's command logs (they contain inputText values).

    python3 tools/build_allure_results.py reports reports/allure-results --target demo
"""
import argparse
import glob
import hashlib
import json
import os
import re
import shutil
import time
import uuid
import xml.etree.ElementTree as ET


def flows(target):
    """flow name -> {shot, tags, path} from the target's flow files."""
    out = {}
    for path in sorted(glob.glob(f"targets/{target}/flows/**/*.yaml", recursive=True)):
        if os.path.basename(path) == "config.yaml":
            continue
        text = open(path, encoding="utf-8").read()
        header = text.split("\n---", 1)[0]
        name = re.search(r'^name:\s*"?(.+?)"?\s*$', header, re.M)
        shot = re.search(r"^\s*SHOT:\s*([\w.-]+)", header, re.M)
        tags_block = re.search(r"^tags:\s*\n((?:\s+-\s*.+\n?)+)", header, re.M)
        tags = re.findall(r"-\s*([\w-]+)", tags_block.group(1)) if tags_block else []
        key = name.group(1) if name else os.path.splitext(os.path.basename(path))[0]
        out[key] = {"shot": shot.group(1) if shot else None, "tags": tags, "path": path}
    return out


def junit(reports):
    """flow name -> (status, seconds, message)"""
    out = {}
    for path in glob.glob(os.path.join(reports, "junit-*.xml")):
        try:
            root = ET.parse(path).getroot()
        except ET.ParseError:
            continue
        for case in root.iter("testcase"):
            name = case.get("name") or case.get("id") or "?"
            bad = case.find("failure")
            if bad is None:
                bad = case.find("error")
            skipped = case.find("skipped") is not None
            status = "skipped" if skipped else ("passed" if bad is None else "failed")
            msg = (bad.get("message") or bad.text or "failed").strip() if bad is not None else None
            out[name] = (status, float(case.get("time") or 0), msg)
    return out


def attach(out_dir, src, name):
    fname = f"{uuid.uuid4()}-attachment.png"
    shutil.copyfile(src, os.path.join(out_dir, fname))
    return {"name": name, "source": fname, "type": "image/png"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("reports")
    ap.add_argument("out")
    ap.add_argument("--target", required=True)
    ap.add_argument("--region", default=os.environ.get("REGION", ""))
    ap.add_argument("--platform", default="android")
    ap.add_argument("--tags", default=os.environ.get("TAGS", ""))
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    meta = flows(args.target)
    res = junit(args.reports)
    failure_pics = sorted(
        (p for p in glob.glob(os.path.join(args.reports, "debug", "**", "*.png"), recursive=True)
         if "/screenshots/" not in p.replace(os.sep, "/")),
        key=os.path.getmtime)

    now_ms = int(time.time() * 1000)
    written = 0
    for name, (status, seconds, msg) in res.items():
        m = meta.get(name, {"shot": None, "tags": [], "path": ""})
        pics = []
        if m["shot"]:
            pics = sorted(glob.glob(os.path.join(args.reports, "screenshots", m["shot"], "*.png")),
                          key=os.path.getmtime)
        stop = int(os.path.getmtime(pics[-1]) * 1000) if pics else now_ms
        start = stop - int(seconds * 1000)

        steps, prev = [], start
        for i, p in enumerate(pics, 1):
            t = int(os.path.getmtime(p) * 1000)
            label = os.path.splitext(os.path.basename(p))[0]
            steps.append({"name": f"{i}. {label}", "status": "passed", "stage": "finished",
                          "start": prev, "stop": t, "attachments": [attach(args.out, p, label)]})
            prev = t

        attachments = []
        if status == "failed":
            # Maestro's own failure screenshots for this flow, if any
            # (Maestro names them after the flow name or the flow file)
            keys = [re.sub(r"[^a-z0-9]+", "", k.lower())[:20] for k in
                    (name, os.path.splitext(os.path.basename(m["path"]))[0] if m["path"] else "")]
            keys = [k for k in keys if len(k) >= 4]
            for p in failure_pics:
                base = re.sub(r"[^a-z0-9]+", "", os.path.basename(p).lower())
                if any(k in base for k in keys):
                    attachments.append(attach(args.out, p, "Maestro failure screenshot"))
            steps.append({"name": "Failed here", "status": "failed", "stage": "finished",
                          "start": prev, "stop": stop, "statusDetails": {"message": msg or ""}})

        suite = next((t for t in m["tags"] if t in ("smoke", "regression")), "other")
        labels = [
            {"name": "parentSuite", "value": args.target},
            {"name": "suite", "value": suite},
            {"name": "feature", "value": args.target},
            {"name": "framework", "value": "maestro"},
            {"name": "host", "value": f"{args.platform} {args.region}".strip()},
        ] + [{"name": "tag", "value": t} for t in m["tags"]]

        result = {
            "uuid": str(uuid.uuid4()),
            # Stable across runs, so Allure can show history and flakiness per flow
            "historyId": hashlib.md5(f"{args.target}:{name}".encode()).hexdigest(),
            "testCaseId": hashlib.md5(f"{args.target}:{m['path'] or name}".encode()).hexdigest(),
            "name": name,
            "fullName": m["path"] or name,
            "status": status,
            "statusDetails": {"message": msg or ""} if msg else {},
            "stage": "finished",
            "start": start,
            "stop": stop,
            "labels": labels,
            "steps": steps,
            "attachments": attachments,
            "description": f"Flow file: `{m['path']}`" if m["path"] else "",
        }
        with open(os.path.join(args.out, f"{result['uuid']}-result.json"), "w", encoding="utf-8") as f:
            json.dump(result, f, indent=1)
        written += 1

    with open(os.path.join(args.out, "environment.properties"), "w", encoding="utf-8") as f:
        f.write(f"Target={args.target}\nRegion={args.region}\nPlatform={args.platform}\nTags={args.tags}\n")

    server, repo, run_id = (os.environ.get(k, "") for k in ("GITHUB_SERVER_URL", "GITHUB_REPOSITORY", "GITHUB_RUN_ID"))
    if repo and run_id:
        executor = {
            "name": "GitHub Actions", "type": "github",
            "buildName": f"{os.environ.get('GITHUB_WORKFLOW', '')} #{os.environ.get('GITHUB_RUN_NUMBER', '')}",
            "buildOrder": int(os.environ.get("GITHUB_RUN_NUMBER", "0") or 0),
            "buildUrl": f"{server}/{repo}/actions/runs/{run_id}",
        }
        with open(os.path.join(args.out, "executor.json"), "w", encoding="utf-8") as f:
            json.dump(executor, f, indent=1)

    print(f"Allure results: {written} flow(s) -> {args.out}")


if __name__ == "__main__":
    main()
