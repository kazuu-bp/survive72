#!/usr/bin/env python3
"""Render custom 1920x1080 HTML/CSS slides for the Survive72 contest demo video."""

import argparse
import base64
import pathlib
from playwright.sync_api import sync_playwright

DEMO_DIR = pathlib.Path(__file__).resolve().parents[1]
SLIDES_DIR = DEMO_DIR / "slides"
SHOTS_DIR = DEMO_DIR / "screenshots"
DEFAULT_WORK_DIR = DEMO_DIR / ".work"


def b64_img(path: pathlib.Path) -> str:
    return "data:image/png;base64," + base64.b64encode(path.read_bytes()).decode("ascii")


# 104px bottom padding reserves a clean safe zone for single-line burned-in subtitles
COMMON_CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 1920px; height: 1080px; overflow: hidden;
  font-family: "Noto Sans CJK JP", "Liberation Sans", "DejaVu Sans", system-ui, -apple-system, sans-serif;
  background: radial-gradient(circle at 18% 18%, #162a3d 0%, #0b1220 52%, #070b14 100%);
  color: #f8fafc;
}
.canvas {
  width: 1920px; height: 1080px; position: relative;
  padding: 54px 96px 104px; display: flex; flex-direction: column; justify-content: space-between;
}
.grid-bg {
  position: absolute; inset: 0; pointer-events: none; opacity: 0.14;
  background-image:
    linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px);
  background-size: 72px 72px;
  mask-image: radial-gradient(ellipse at center, black 45%, transparent 95%);
}
.glow-teal {
  position: absolute; width: 640px; height: 640px; border-radius: 999px;
  background: rgba(20, 184, 166, 0.13); filter: blur(110px); top: -180px; right: -120px; pointer-events: none;
}
.glow-amber {
  position: absolute; width: 520px; height: 520px; border-radius: 999px;
  background: rgba(245, 158, 11, 0.12); filter: blur(110px); bottom: -160px; left: -120px; pointer-events: none;
}
.badge {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 9px 18px; border-radius: 999px;
  font-size: 16px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
  border: 1px solid rgba(45, 212, 191, 0.45);
  background: rgba(15, 118, 110, 0.25); color: #5eead4;
}
.badge-amber {
  border-color: rgba(251, 191, 36, 0.45);
  background: rgba(180, 83, 9, 0.25); color: #fcd34d;
}
.mono { font-family: "Noto Sans Mono CJK JP", "DejaVu Sans Mono", ui-monospace, monospace; }
"""


def slide_01_title() -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{COMMON_CSS}
.top-row {{ display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 2; }}
.main {{
  display: grid; grid-template-columns: 0.96fr 1.04fr; gap: 58px; align-items: center;
  position: relative; z-index: 2; flex: 1; padding: 14px 0 10px;
}}
.kicker {{
  font-size: 22px; font-weight: 700; color: #f59e0b; letter-spacing: 0.05em;
  display: flex; align-items: center; gap: 12px; margin-bottom: 14px;
}}
.dot-red {{
  width: 13px; height: 13px; border-radius: 50%; background: #ef4444;
  box-shadow: 0 0 18px rgba(239,68,68,0.9);
}}
h1 {{
  font-size: 108px; font-weight: 800; letter-spacing: -0.04em; line-height: 0.98;
  color: #ffffff;
}}
h1 span {{ color: #2dd4bf; }}
.subtitle {{
  margin-top: 20px; font-size: 29px; line-height: 1.38; color: #cbd5e1; font-weight: 500;
  max-width: 720px;
}}
.us-card {{
  margin-top: 30px; padding: 24px 28px; border-radius: 22px;
  background: rgba(15, 23, 42, 0.86);
  border: 1px solid rgba(251, 191, 36, 0.42);
  box-shadow: 0 18px 46px rgba(0,0,0,0.34);
}}
.us-tag {{
  font-size: 15px; font-weight: 800; color: #fcd34d; letter-spacing: 0.09em; text-transform: uppercase;
  margin-bottom: 10px;
}}
.us-row {{
  font-size: 21px; color: #f1f5f9; font-weight: 700; line-height: 1.4;
}}
.us-sub {{
  font-size: 17px; color: #cbd5e1; margin-top: 4px; line-height: 1.42;
}}
.chips {{ display: flex; gap: 12px; flex-wrap: wrap; margin-top: 22px; }}
.chip {{
  padding: 9px 16px; border-radius: 12px; font-size: 17px; font-weight: 600;
  background: rgba(30, 41, 59, 0.85); border: 1px solid rgba(148, 163, 184, 0.24); color: #e2e8f0;
}}
.card {{
  background: rgba(15, 23, 42, 0.90);
  border: 1px solid rgba(248, 113, 113, 0.34);
  border-radius: 26px; padding: 34px 38px 28px;
  box-shadow: 0 28px 80px rgba(0,0,0,0.48);
}}
.card-header {{
  display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 18px;
}}
.card-title {{ font-size: 24px; font-weight: 800; color: #fecaca; }}
.card-sub {{ font-size: 16px; color: #94a3b8; }}
.kpis {{
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 28px;
}}
.kpi {{
  padding: 20px 14px; border-radius: 18px; text-align: center;
  background: rgba(127, 29, 29, 0.44); border: 1px solid rgba(248, 113, 113, 0.48);
}}
.kpi.amber {{
  background: rgba(120, 53, 15, 0.36); border-color: rgba(251, 191, 36, 0.48);
}}
.kpi .num {{ font-size: 52px; font-weight: 800; color: #fca5a5; letter-spacing: -0.03em; line-height: 1.05; }}
.kpi.amber .num {{ color: #fcd34d; }}
.kpi .lbl {{ font-size: 16px; font-weight: 700; color: #f8fafc; margin-top: 6px; }}
.kpi .detail {{ font-size: 13px; color: #cbd5e1; margin-top: 2px; }}
.chart-title {{ font-size: 16px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 16px; }}
.bar-row {{ margin-bottom: 18px; }}
.bar-meta {{ display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 7px; }}
.bar-name {{ font-size: 21px; font-weight: 700; color: #f1f5f9; }}
.bar-val {{ font-size: 28px; font-weight: 800; font-variant-numeric: tabular-nums; }}
.bar-track {{ height: 18px; border-radius: 999px; background: rgba(51, 65, 85, 0.85); overflow: hidden; }}
.bar-fill {{ height: 100%; border-radius: 999px; }}
.source {{ margin-top: 14px; font-size: 14px; color: #94a3b8; line-height: 1.4; }}
.footer {{
  display: flex; justify-content: space-between; align-items: center;
  position: relative; z-index: 2; font-size: 18px; color: #94a3b8;
  padding-top: 14px; border-top: 1px solid rgba(148,163,184,0.18);
}}
</style></head><body><div class="canvas">
  <div class="grid-bg"></div><div class="glow-teal"></div><div class="glow-amber"></div>
  <div class="top-row">
    <div class="badge">BUILT ON AWS AMPLIFY &nbsp;·&nbsp; SOCIAL GOOD</div>
    <div class="badge badge-amber">JAPAN &amp; US EARTHQUAKE PREPAREDNESS</div>
  </div>
  <div class="main">
    <div>
      <div class="kicker"><span class="dot-red"></span>72-HOUR WINTER EARTHQUAKE SELF-CHECK</div>
      <h1>Survive<span>72</span></h1>
      <p class="subtitle">Rehearse 72 winter hours without power or water — before a megaquake exposes your blind spots.</p>
      <div class="us-card">
        <div class="us-tag">Similar Threats in the United States</div>
        <div class="us-row">Cascadia Subduction Zone (M8.7–9.2)</div>
        <div class="us-sub">15–30m coastal tsunami · 13k–25k deaths · FEMA advises <strong>“2 Weeks Ready”</strong></div>
        <div class="us-sub" style="margin-top:8px; color:#fde68a;">Also covers San Andreas (M7.8) &amp; New Madrid (M7.7) — home stockpiles are critical.</div>
      </div>
      <div class="chips">
        <div class="chip">No Sign-In Guest Mode</div>
        <div class="chip">Zero-PII Area Lookup</div>
        <div class="chip">0-Byte Fridge Card</div>
      </div>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title">Nankai Trough Megaquake (Japan)</div>
        <div class="card-sub">Cabinet Office 2025 Max Estimate</div>
      </div>
      <div class="kpis">
        <div class="kpi amber">
          <div class="num">~80%</div>
          <div class="lbl">Within 30 Years</div>
          <div class="detail">M8–9 probability</div>
        </div>
        <div class="kpi">
          <div class="num">34m</div>
          <div class="lbl">Max Tsunami</div>
          <div class="detail">13 prefs face 10m+</div>
        </div>
        <div class="kpi">
          <div class="num">298K</div>
          <div class="lbl">Projected Deaths</div>
          <div class="detail">~215K from tsunami</div>
        </div>
      </div>
      <div class="chart-title">Household Stockpile Gap (Japan · Target: 3–7+ Days)</div>
      <div class="bar-row">
        <div class="bar-meta"><span class="bar-name">Basic Quake Supplies</span><span class="bar-val" style="color:#f59e0b">46.1%</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:46.1%; background:linear-gradient(90deg,#d97706,#fbbf24);"></div></div>
      </div>
      <div class="bar-row">
        <div class="bar-meta"><span class="bar-name">Portable Toilets (3+ days)</span><span class="bar-val" style="color:#fb7185">27.2%</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:27.2%; background:linear-gradient(90deg,#e11d48,#fb7185);"></div></div>
      </div>
      <div class="bar-row">
        <div class="bar-meta"><span class="bar-name">Cold-Weather Gear (3+ days)</span><span class="bar-val" style="color:#f87171">18.6%</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:18.6%; background:linear-gradient(90deg,#dc2626,#f87171);"></div></div>
      </div>
      <div class="source">Sources: Cabinet Office of Japan (Mar &amp; Aug 2025, n=1,707) · FEMA Region X / USGS</div>
    </div>
  </div>
  <div class="footer">
    <span>survive72.amplify.app</span>
    <span>#AWSAmplifyCompetition</span>
  </div>
</div></body></html>"""


def slide_06_architecture() -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{COMMON_CSS}
.header {{ position: relative; z-index: 2; }}
h2 {{ font-size: 52px; font-weight: 800; letter-spacing: -0.03em; margin-top: 12px; }}
.sub {{ font-size: 22px; color: #94a3b8; margin-top: 6px; }}
.arch {{
  display: grid; grid-template-columns: 1fr 44px 1.24fr 44px 1.04fr;
  align-items: stretch; gap: 0; position: relative; z-index: 2; margin-top: 26px; flex: 1;
}}
.col {{
  background: rgba(15, 23, 42, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 24px; padding: 26px; display: flex; flex-direction: column; gap: 15px;
  box-shadow: 0 24px 60px rgba(0,0,0,0.4);
}}
.col.center {{ border-color: rgba(45, 212, 191, 0.55); background: rgba(13, 34, 48, 0.9); }}
.col.right {{ border-color: rgba(251, 191, 36, 0.45); }}
.col-tag {{ font-size: 15px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #5eead4; }}
.col.right .col-tag {{ color: #fcd34d; }}
.col-title {{ font-size: 28px; font-weight: 800; color: #fff; margin-top: -8px; }}
.box {{
  background: rgba(30, 41, 59, 0.82); border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 15px; padding: 15px 18px;
}}
.box.sec {{ border-color: rgba(248, 113, 113, 0.4); background: rgba(69, 10, 10, 0.35); }}
.box.teal {{ border-color: rgba(45, 212, 191, 0.38); background: rgba(15, 118, 110, 0.2); }}
.box h4 {{ font-size: 20px; font-weight: 700; color: #f8fafc; margin-bottom: 5px; }}
.box p {{ font-size: 16px; color: #cbd5e1; line-height: 1.4; }}
.arrow {{
  display: flex; align-items: center; justify-content: center;
  font-size: 36px; color: #5eead4; font-weight: 800;
}}
.ribbon {{
  position: relative; z-index: 2; margin-top: 22px;
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;
}}
.stat {{
  background: rgba(15, 23, 42, 0.9); border: 1px solid rgba(45, 212, 191, 0.32);
  border-radius: 16px; padding: 15px 18px; text-align: center;
}}
.stat .v {{ font-size: 26px; font-weight: 800; color: #5eead4; }}
.stat .k {{ font-size: 15px; color: #94a3b8; margin-top: 4px; }}
</style></head><body><div class="canvas">
  <div class="grid-bg"></div><div class="glow-teal"></div><div class="glow-amber"></div>
  <div class="header">
    <div class="badge">ARCHITECTURE &amp; SECURITY</div>
    <h2>Under the Hood: New AWS Amplify</h2>
    <div class="sub">Zero-PII by construction · Strict PostgreSQL 17 Row Level Security · Capped AI grounding</div>
  </div>
  <div class="arch">
    <div class="col">
      <div class="col-tag">Browser &amp; Edge</div>
      <div class="col-title">Next.js 16 + Tailwind v4</div>
      <div class="box">
        <h4>Zero-PII Input Guard</h4>
        <p><span class="mono">piiGuard.ts</span> strips street numbers, apts, phones &amp; emails before requests leave the browser.</p>
      </div>
      <div class="box">
        <h4>Deterministic Engine</h4>
        <p>6 turns × 12h pure TypeScript simulation with official JP &amp; US disaster dispatches.</p>
      </div>
      <div class="box teal">
        <h4>0-Byte Printable Card</h4>
        <p>Reunion spot, phone &amp; allergy notes stay strictly in browser memory (<span class="mono">window.print()</span>).</p>
      </div>
    </div>
    <div class="arrow">⇄</div>
    <div class="col center">
      <div class="col-tag">AWS Amplify Gen 3 · amplify.jsonc</div>
      <div class="col-title">Managed Backend &amp; Auth</div>
      <div class="box">
        <h4>SSR &amp; Adapter Hosting</h4>
        <p><span class="mono">@aws-amplifygen3/adapter-nextjs</span> deploys <span class="mono">production</span> &amp; <span class="mono">preview</span> environments.</p>
      </div>
      <div class="box">
        <h4>Better Auth ($0 Email)</h4>
        <p>Email verification, password reset &amp; self-service cascading account deletion (<span class="mono">ON DELETE CASCADE</span>).</p>
      </div>
      <div class="box sec">
        <h4>PostgreSQL 17 · 100% RLS</h4>
        <p>
          • <span class="mono">household_plans</span>: zero <span class="mono">anon</span> grant<br/>
          • <span class="mono">api_rate_limits</span>: server-only (<span class="mono">service_role</span>)<br/>
          • <span class="mono">get_buddy_plan(uuid)</span>: <span class="mono">SECURITY DEFINER</span>, 10 public columns only
        </p>
      </div>
    </div>
    <div class="arrow">⇄</div>
    <div class="col right">
      <div class="col-tag">Grounded AI Lookup</div>
      <div class="col-title">/api/area-lookup</div>
      <div class="box">
        <h4>Amazon Bedrock Nova Lite</h4>
        <p>In-app Converse tool-use loop (<span class="mono">maxTokens: 1024</span>, max 3 rounds / 4 queries).</p>
      </div>
      <div class="box">
        <h4>AgentCore Web Search</h4>
        <p><span class="mono">InvokeWebSearch</span> resolves live municipal shelters, water points &amp; citations.</p>
      </div>
      <div class="box">
        <h4>Rate Limits &amp; Fallback</h4>
        <p>Hashed-IP daily quota guardrails + deterministic offline presets (JP &amp; US).</p>
      </div>
    </div>
  </div>
  <div class="ribbon">
    <div class="stat"><div class="v">91 Tests</div><div class="k">Vitest unit suite (simulation &amp; PII)</div></div>
    <div class="stat"><div class="v">Playwright E2E</div><div class="k">Guest flow, Auth, Share &amp; Delete</div></div>
    <div class="stat"><div class="v">db lint: 0 err</div><div class="k">Amplify PostgreSQL RLS lint</div></div>
    <div class="stat"><div class="v">2-User + anon</div><div class="k">Automated Data API RLS verification</div></div>
  </div>
</div></body></html>"""


def slide_07_toolkit_cost() -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{COMMON_CSS}
.header {{ position: relative; z-index: 2; }}
h2 {{ font-size: 52px; font-weight: 800; letter-spacing: -0.03em; margin-top: 12px; }}
.cols {{
  display: grid; grid-template-columns: 1fr 1fr; gap: 40px;
  position: relative; z-index: 2; margin-top: 28px; flex: 1;
}}
.panel {{
  background: rgba(15, 23, 42, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 26px; padding: 34px 36px; display: flex; flex-direction: column;
  box-shadow: 0 24px 64px rgba(0,0,0,0.42);
}}
.panel.cost {{ border-color: rgba(45, 212, 191, 0.5); }}
.ptag {{ font-size: 15px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #fcd34d; }}
.panel.cost .ptag {{ color: #5eead4; }}
.ptitle {{ font-size: 32px; font-weight: 800; margin-top: 6px; margin-bottom: 22px; }}
.evidence {{
  background: rgba(30, 41, 59, 0.78); border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px; padding: 18px 22px; margin-bottom: 16px;
}}
.evidence .lbl {{ font-size: 16px; color: #94a3b8; font-weight: 600; margin-bottom: 5px; }}
.evidence .cmd {{ font-size: 20px; color: #5eead4; font-weight: 700; }}
.evidence .desc {{ font-size: 17px; color: #cbd5e1; margin-top: 5px; line-height: 1.38; }}
table {{ width: 100%; border-collapse: collapse; margin-top: 4px; }}
td {{
  padding: 17px 8px; border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  font-size: 22px; color: #e2e8f0; vertical-align: middle;
}}
td .sub {{ font-size: 16px; color: #94a3b8; display: block; margin-top: 4px; font-weight: 400; }}
td.price {{ text-align: right; font-weight: 800; font-size: 26px; color: #5eead4; white-space: nowrap; }}
.total-box {{
  margin-top: auto; padding: 22px 26px; border-radius: 18px;
  background: linear-gradient(135deg, rgba(15,118,110,0.4), rgba(17,94,89,0.2));
  border: 1.5px solid rgba(45, 212, 191, 0.65);
  display: flex; justify-content: space-between; align-items: center;
}}
.total-box .tlabel {{ font-size: 23px; font-weight: 700; color: #f8fafc; }}
.total-box .tsub {{ font-size: 16px; color: #99f6e4; margin-top: 4px; }}
.total-box .tval {{ font-size: 48px; font-weight: 800; color: #2dd4bf; letter-spacing: -0.02em; }}
.footer {{
  position: relative; z-index: 2; margin-top: 18px; font-size: 18px; color: #94a3b8;
  display: flex; justify-content: space-between;
}}
</style></head><body><div class="canvas">
  <div class="grid-bg"></div><div class="glow-teal"></div><div class="glow-amber"></div>
  <div class="header">
    <div class="badge badge-amber">AGENT TOOLKIT PROOF &amp; COST</div>
    <h2>Built Faster. Runs Under Fifty Cents.</h2>
  </div>
  <div class="cols">
    <div class="panel">
      <div class="ptag">AWS Agent Toolkit Evidence</div>
      <div class="ptitle">aws-amplify v3 Skill Workflow</div>
      <div class="evidence">
        <div class="lbl">Vendored Skill &amp; Metadata</div>
        <div class="cmd mono">.agents/skills/aws-amplify/</div>
        <div class="desc">Installed from Agent Toolkit for AWS (<span class="mono">.aws-skill-metadata → v3</span>)</div>
      </div>
      <div class="evidence">
        <div class="lbl">Local Full-Stack Emulator Loop</div>
        <div class="cmd mono">aws amplifygen3 local run</div>
        <div class="desc">Docker PostgreSQL 17, Better Auth, Mailpit &amp; <span class="mono">local db lint --fail-on error</span></div>
      </div>
      <div class="evidence" style="margin-bottom:0">
        <div class="lbl">Chronological Evidence Log</div>
        <div class="cmd mono">docs/build-journal.md</div>
        <div class="desc">Commands, migrations, RLS checks, E2E outputs &amp; architecture decisions logged per milestone</div>
      </div>
    </div>
    <div class="panel cost">
      <div class="ptag">Cost Guardrails</div>
      <div class="ptitle">Total Judging Period Cost</div>
      <table>
        <tr>
          <td>AWS Amplify Basic Plan<span class="sub">production + preview environments</span></td>
          <td class="price">$0 / mo</td>
        </tr>
        <tr>
          <td>Managed Auth &amp; Email<span class="sub">Built-in verification &amp; reset (100/day cap)</span></td>
          <td class="price">$0</td>
        </tr>
        <tr>
          <td>AgentCore Web Search<span class="sub">Free tier: 5,000 queries / month</span></td>
          <td class="price">$0</td>
        </tr>
        <tr>
          <td>Bedrock Nova Lite<span class="sub">maxTokens 1024 · max 3 rounds · daily IP quota</span></td>
          <td class="price">~$0.00–$0.50</td>
        </tr>
      </table>
      <div class="total-box">
        <div>
          <div class="tlabel">Estimated Total Cost</div>
          <div class="tsub">Full judging period + offline presets fallback</div>
        </div>
        <div class="tval">$0.00–$0.50</div>
      </div>
    </div>
  </div>
  <div class="footer">
    <span>Repository: github.com/kazuu-bp/survive72</span>
    <span>MIT License · Open Source</span>
  </div>
</div></body></html>"""


def slide_08_closing(intro_data_url: str) -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{COMMON_CSS}
.wrap {{
  display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 60px;
  align-items: center; position: relative; z-index: 2; flex: 1;
}}
h2 {{ font-size: 72px; font-weight: 800; line-height: 1.08; letter-spacing: -0.03em; margin-top: 20px; }}
h2 span {{ color: #2dd4bf; }}
.links {{ margin-top: 36px; display: flex; flex-direction: column; gap: 16px; }}
.link-card {{
  padding: 18px 24px; border-radius: 18px;
  background: rgba(15, 23, 42, 0.9); border: 1px solid rgba(45, 212, 191, 0.45);
}}
.link-card .lbl {{ font-size: 15px; font-weight: 700; color: #5eead4; text-transform: uppercase; letter-spacing: 0.08em; }}
.link-card .val {{ font-size: 27px; font-weight: 700; color: #fff; margin-top: 4px; }}
.link-card.gh {{ border-color: rgba(148, 163, 184, 0.35); }}
.link-card.gh .lbl {{ color: #cbd5e1; }}
.shot-frame {{
  border-radius: 24px; overflow: hidden;
  border: 2px solid rgba(148, 163, 184, 0.28);
  box-shadow: 0 32px 90px rgba(0, 0, 0, 0.58);
  background: #f7f6f2;
}}
.shot-bar {{
  height: 36px; background: #1e293b; display: flex; align-items: center; gap: 8px; padding: 0 16px;
}}
.dot {{ width: 11px; height: 11px; border-radius: 50%; }}
.shot-bar .url {{
  margin-left: 14px; font-size: 14px; color: #cbd5e1; background: rgba(15,23,42,0.7);
  padding: 4px 14px; border-radius: 999px;
}}
.shot-frame img {{ width: 100%; display: block; }}
.footer {{
  position: relative; z-index: 2; padding-top: 16px; border-top: 1px solid rgba(148,163,184,0.18);
  display: flex; justify-content: space-between; align-items: center; font-size: 20px; color: #94a3b8;
}}
.footer strong {{ color: #fcd34d; }}
</style></head><body><div class="canvas">
  <div class="grid-bg"></div><div class="glow-teal"></div><div class="glow-amber"></div>
  <div class="wrap">
    <div>
      <div class="badge">LIVE NOW · NO SIGN-UP NEEDED</div>
      <h2>Rehearse the storm<br/><span>before it hits.</span></h2>
      <div class="links">
        <div class="link-card">
          <div class="lbl">Try Live App (AWS Amplify)</div>
          <div class="val mono">https://survive72.amplify.app/</div>
        </div>
        <div class="link-card gh">
          <div class="lbl">Source Code &amp; Build Journal</div>
          <div class="val mono">github.com/kazuu-bp/survive72</div>
        </div>
      </div>
    </div>
    <div class="shot-frame">
      <div class="shot-bar">
        <span class="dot" style="background:#ef4444"></span>
        <span class="dot" style="background:#f59e0b"></span>
        <span class="dot" style="background:#22c55e"></span>
        <span class="url mono">survive72.amplify.app</span>
      </div>
      <img src="{intro_data_url}" alt="Survive72 live intro screen" />
    </div>
  </div>
  <div class="footer">
    <span>Built on AWS Amplify · Next.js 16 · PostgreSQL 17 · Amazon Bedrock</span>
    <strong>Social Good · #AWSAmplifyCompetition</strong>
  </div>
</div></body></html>"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=pathlib.Path, default=DEFAULT_WORK_DIR)
    parser.add_argument("--chrome-path", default="/usr/bin/google-chrome")
    args = parser.parse_args()

    work_dir = args.work_dir.resolve()
    html_dir = work_dir / "slides_html"
    html_dir.mkdir(parents=True, exist_ok=True)
    SLIDES_DIR.mkdir(parents=True, exist_ok=True)

    intro_path = SHOTS_DIR / "01_intro.png"
    assert intro_path.exists(), f"Missing {intro_path} — run capture_live.py first!"

    slides = [
        ("slide_01_title", slide_01_title()),
        ("slide_06_architecture", slide_06_architecture()),
        ("slide_07_toolkit_cost", slide_07_toolkit_cost()),
        ("slide_08_closing", slide_08_closing(b64_img(intro_path))),
    ]

    launch_kwargs = {"headless": True, "args": ["--disable-dev-shm-usage", "--no-sandbox"]}
    if pathlib.Path(args.chrome_path).exists():
        launch_kwargs["executable_path"] = args.chrome_path

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        for name, html in slides:
            hf = html_dir / f"{name}.html"
            hf.write_text(html, encoding="utf-8")
            page.goto(hf.as_uri(), wait_until="load")
            page.wait_for_timeout(200)
            out_png = SLIDES_DIR / f"{name}.png"
            page.screenshot(path=str(out_png))
            print(f"Rendered {out_png} ({out_png.stat().st_size // 1024} KB)")
        browser.close()


if __name__ == "__main__":
    main()
