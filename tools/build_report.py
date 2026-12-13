#!/usr/bin/env python3
"""Build a browsable test report from a Maestro run.

Reads, inside the reports folder:
  junit-*.xml                    pass/fail per flow (from run.sh --format junit)
  screenshots/<SHOT>/*.png       step screenshots taken by the flows
  debug/**/*.png                 Maestro's own failure screenshots
and the flows' `SHOT:` / `name:` lines to match screenshot folders to flow names.

Writes:
  index.html                     every flow, its result and its screenshots in step order
  summary.md                     a Markdown results table (CI appends it to the run page)

    python3 tools/build_report.py reports
"""
import glob
import html
import os
import re
import sys
import xml.etree.ElementTree as ET

REPORTS = sys.argv[1] if len(sys.argv) > 1 else "reports"


def flow_names():
    """SHOT folder -> flow display name, from the flow files themselves."""
    mapping = {}
    for path in glob.glob("targets/*/flows/**/*.yaml", recursive=True):
        text = open(path, encoding="utf-8").read()
        shot = re.search(r"^\s*SHOT:\s*([\w.-]+)", text, re.M)
        name = re.search(r'^name:\s*"?(.+?)"?\s*$', text, re.M)
        if shot:
            mapping[shot.group(1)] = name.group(1) if name else shot.group(1)
    return mapping


def results():
    """flow name -> (passed, seconds, failure message)"""
    out = {}
    for path in glob.glob(os.path.join(REPORTS, "junit-*.xml")):
        try:
            root = ET.parse(path).getroot()
        except ET.ParseError:
            continue
        for case in root.iter("testcase"):
            name = case.get("name") or case.get("id") or "?"
            failure = case.find("failure")
            if failure is None:
                failure = case.find("error")
            msg = None
            if failure is not None:
                msg = (failure.get("message") or failure.text or "failed").strip()
            out[name] = (failure is None, float(case.get("time") or 0), msg)
    return out


def rel(path):
    return os.path.relpath(path, REPORTS).replace(os.sep, "/")


def main():
    names = flow_names()
    res = results()

    shot_dirs = sorted(d for d in glob.glob(os.path.join(REPORTS, "screenshots", "*")) if os.path.isdir(d))
    sections = []
    seen = set()
    for d in shot_dirs:
        shot = os.path.basename(d)
        name = names.get(shot, shot)
        seen.add(name)
        pics = sorted(glob.glob(os.path.join(d, "*.png")), key=os.path.getmtime)
        sections.append((name, res.get(name), pics))
    # Flows that ran but took no screenshots (e.g. failed before the first one)
    for name, r in res.items():
        if name not in seen:
            sections.append((name, r, []))

    failure_pics = sorted(
        (p for p in glob.glob(os.path.join(REPORTS, "debug", "**", "*.png"), recursive=True)
         if "/screenshots/" not in p.replace(os.sep, "/")),
        key=os.path.getmtime)

    passed = sum(1 for _, r, _ in sections if r and r[0])
    failed = sum(1 for _, r, _ in sections if r and not r[0])
    total_pics = sum(len(p) for _, _, p in sections)

    # ---- summary.md ----------------------------------------------------------
    lines = [f"### E2E results: {passed} passed, {failed} failed, {total_pics} step screenshots", "",
             "| | Flow | Time | Screenshots |", "|---|---|---|---|"]
    for name, r, pics in sections:
        icon = "✅" if r and r[0] else ("❌" if r else "➖")
        t = f"{r[1]:.0f}s" if r else "-"
        lines.append(f"| {icon} | {name} | {t} | {len(pics)} |")
        if r and not r[0] and r[2]:
            lines.append(f"| | ↳ `{r[2].splitlines()[0][:150]}` | | |")
    lines += ["", "Screenshots and the full report (`index.html`) are in the run's artifacts."]
    summary = "\n".join(lines) + "\n"
    with open(os.path.join(REPORTS, "summary.md"), "w", encoding="utf-8") as f:
        f.write(summary)

    # ---- index.html ----------------------------------------------------------
    def section_html(name, r, pics):
        if r is None:
            badge, cls = "not in results", "unknown"
        elif r[0]:
            badge, cls = f"passed · {r[1]:.0f}s", "pass"
        else:
            badge, cls = f"failed · {r[1]:.0f}s", "fail"
        err = f'<pre class="err">{html.escape(r[2])}</pre>' if r and r[2] else ""
        figs = "".join(
            f'<figure><a href="{html.escape(rel(p))}" target="_blank">'
            f'<img loading="lazy" src="{html.escape(rel(p))}" alt=""></a>'
            f'<figcaption>{i}. {html.escape(os.path.splitext(os.path.basename(p))[0])}</figcaption></figure>'
            for i, p in enumerate(pics, 1)) or '<p class="none">No step screenshots.</p>'
        return (f'<section class="{cls}"><h2><span class="badge">{badge}</span>{html.escape(name)}</h2>'
                f'{err}<div class="grid">{figs}</div></section>')

    fail_html = ""
    if failure_pics:
        figs = "".join(
            f'<figure><a href="{html.escape(rel(p))}" target="_blank"><img loading="lazy" src="{html.escape(rel(p))}" alt=""></a>'
            f'<figcaption>{html.escape(os.path.basename(p))}</figcaption></figure>' for p in failure_pics)
        fail_html = f'<section class="fail"><h2>Maestro failure screenshots</h2><div class="grid">{figs}</div></section>'

    page = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>E2E report</title>
<style>
 :root {{ color-scheme: light dark; --ok:#1f8a4c; --bad:#c62828; --muted:#888; }}
 body {{ font: 15px/1.45 system-ui, -apple-system, Segoe UI, sans-serif; margin: 0 auto; max-width: 1200px; padding: 24px; }}
 header p {{ color: var(--muted); margin-top: 4px; }}
 section {{ border-left: 4px solid var(--muted); padding: 4px 0 4px 16px; margin: 28px 0; }}
 section.pass {{ border-color: var(--ok); }} section.fail {{ border-color: var(--bad); }}
 h2 {{ font-size: 17px; margin: 0 0 12px; display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }}
 .badge {{ font-size: 12px; padding: 2px 8px; border-radius: 10px; background: var(--muted); color: #fff; }}
 .pass .badge {{ background: var(--ok); }} .fail .badge {{ background: var(--bad); }}
 .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }}
 figure {{ margin: 0; }} img {{ width: 100%; border: 1px solid #8884; border-radius: 6px; }}
 figcaption {{ font-size: 12px; color: var(--muted); margin-top: 4px; word-break: break-word; }}
 pre.err {{ white-space: pre-wrap; background: #c628281a; padding: 8px; border-radius: 6px; font-size: 12px; }}
 .none {{ color: var(--muted); }}
</style></head><body>
<header><h1>E2E report</h1><p>{passed} passed · {failed} failed · {total_pics} step screenshots</p></header>
{''.join(section_html(*s) for s in sections)}
{fail_html}
</body></html>
"""
    with open(os.path.join(REPORTS, "index.html"), "w", encoding="utf-8") as f:
        f.write(page)

    print(summary)


if __name__ == "__main__":
    main()
