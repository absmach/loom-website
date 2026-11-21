"""Website-owned screenshot annotations; imported documentation stays untouched."""
import html
import json
import re
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / 'static/assets/screenshots'
CAPTURES = json.loads((ASSETS / 'manifest.json').read_text())['captures']

def figure(name, caption=None):
    item = CAPTURES[name]
    caption = caption or item['caption']
    safe = html.escape
    return (f'<figure class="product-capture"><a class="capture-open" href="/assets/screenshots/{name}.png" '
            f'data-caption="{safe(item["title"], quote=True)}" data-capture-width="{item["width"] // 2}" '
            f'aria-label="Enlarge screenshot: {safe(item["title"], quote=True)}">'
            f'<img src="/assets/screenshots/{name}.png" width="{item["width"]}" height="{item["height"]}" '
            f'loading="lazy" decoding="async" alt="{safe(item["alt"], quote=True)}">'
            '<span aria-hidden="true">Expand screenshot ↗</span></a>'
            f'<figcaption>{safe(caption)}<span>Demo workflow data</span></figcaption></figure>')

def expand_captures(text):
    return re.sub(r'<!-- capture:([a-z-]+) -->', lambda match: figure(match[1]), text)

def annotate_guide(slug, rendered):
    placements = {
        'dashboard': [('start-with-overview', 'overview'), ('find-a-run', 'runs'),
                      ('inspect-a-run-and-attempt', 'execution'), ('take-an-action', 'approval')],
        'concepts': [('steps-and-attempts', 'execution')],
    }
    for anchor, name in placements.get(slug, []):
        pattern = rf'(<h2 id="{anchor}"[^>]*>.*?</h2>\s*<p>.*?</p>)'
        rendered, count = re.subn(pattern, lambda match: match[1] + figure(name), rendered, count=1, flags=re.S)
        if count != 1:
            raise ValueError(f'Screenshot insertion point missing: {slug}/{anchor}')
    if slug == 'dashboard':
        pattern = r'(<p>The Execution panel also offers an optional <strong>Timeline</strong>.*?</p>)'
        rendered, count = re.subn(pattern, lambda match: match[1] + figure('timeline'), rendered, count=1, flags=re.S)
        if count != 1: raise ValueError('Dashboard timeline insertion point missing')
        intro = '<p class="capture-source-note">Screenshots show the running Loom Dashboard with deterministic demo data.</p>'
        rendered = re.sub(r'(</h1>)', lambda match: match[1] + intro, rendered, count=1)
    if slug == 'coding-workflows':
        examples = {
            'evidence-and-failure-recovery': '<p>In this local demo, a whitespace test fails on the first implementation and passes after repair. Both validation results remain available for comparison.</p>' + figure('validation-repair'),
            'timeline-instrumentation': '<p>The deterministic demo agent records its repair attempt, source read, and file update as spans. No model provider is called.</p>' + figure('repair-trace'),
        }
        for anchor, example in examples.items():
            rendered, count = re.subn(rf'(<h[23] id="{anchor}"[^>]*>.*?</h[23]>)', lambda match: match[1] + example, rendered, count=1, flags=re.S)
            if count != 1: raise ValueError(f'Coding screenshot insertion point missing: {anchor}')
    if slug == 'getting-started':
        rendered = rendered.replace('<h2 id="services-and-state">', figure('execution', 'A six-step example in the local dashboard. Your first sample uses a simpler draft → review → approval workflow.') + '<h2 id="services-and-state">', 1)
    if slug == 'scheduling':
        rendered = rendered.replace('<h2 id="daylight-saving-policy">', figure('schedule') + '<h2 id="daylight-saving-policy">', 1)
    return expand_captures(rendered)
