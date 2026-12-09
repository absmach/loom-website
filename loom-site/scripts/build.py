"""Generate the local static site from shared layouts and a pinned docs snapshot."""
import html
import hashlib
import json
import posixpath
import re
import shutil
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, quote
import markdown
from docs_catalog import GROUPS, PAGES
from screenshots import expand_captures, annotate_guide

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://loom.absmach.eu'
DIST = ROOT / 'dist'
shutil.copytree(ROOT / 'static', DIST, dirs_exist_ok=True)
ICONS = (ROOT / 'src/icons.html').read_text()
MANIFEST = json.loads((ROOT / 'content/docs/manifest.json').read_text())
UPSTREAM = 'https://github.com/absmach/loom/blob/' + MANIFEST['revision'] + '/'
LINKS = {source: f'/docs/{slug}/' for slug, _, source in PAGES if source}
LINKS['docs/README.md'] = '/docs/'

def icon(name):
    return f'<svg class="icon" aria-hidden="true"><use href="#{name}"/></svg>'

def brand():
    return f'<a class="brand" href="/" aria-label="Loom home">{icon("mark")}<span>loom</span></a>'

def header(active):
    nav = ''.join(f'<a href="{url}"'+ (' aria-current="page"' if name == active else '') + f'>{name}</a>' for name, url in [('Overview', '/'), ('Platform', '/platform/'), ('Code', '/code/'), ('Docs', '/docs/'), ('About', '/about/')])
    return f'''<header class="site-header"><div class="nav-wrap">{brand()}<nav id="navigation" aria-label="Main navigation">{nav}<a href="https://github.com/absmach/loom" class="github-link">{icon('github')}<span>GitHub</span></a></nav><a class="button small dark" href="/docs/getting-started/">Get started</a><button class="menu-toggle" aria-expanded="false" aria-controls="navigation" aria-label="Open navigation"><span></span><span></span></button></div></header>'''

def footer():
    return f'''<footer class="site-footer container"><div>{brand()}<p>The thread that holds your agents together.</p></div><nav aria-label="Footer navigation"><a href="/">Overview</a><a href="/platform/">Platform</a><a href="/code/">Code</a><a href="/docs/">Docs</a><a href="/about/">About</a><a href="https://github.com/absmach/loom">GitHub</a></nav><div class="footer-base"><span>Built on Erlang/OTP. Backed by PostgreSQL.</span><span>By <a href="https://absmach.eu" target="_blank" rel="noopener noreferrer">Abstract Machines</a> · Your agents. Your infrastructure.</span></div></footer>'''

def asset_url(name):
    digest = hashlib.sha256((ROOT / 'static' / name).read_bytes()).hexdigest()[:12]
    return f'/{name}?v={digest}'

def layout(title, description, content, active='', body_class=''):
    page_style_name = {'Overview': 'workflow.css', 'Code': 'code.css'}.get(active)
    page_style = f'<link rel="stylesheet" href="{asset_url(page_style_name)}">' if page_style_name else ''
    page_script = f'<script src="{asset_url("code.js")}" defer></script>' if active == 'Code' else ''
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#101115"><title>{html.escape(title)} — Loom</title><meta name="description" content="{html.escape(description, quote=True)}"><meta property="og:title" content="{html.escape(title, quote=True)} — Loom"><meta property="og:description" content="{html.escape(description, quote=True)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Loom"><meta property="og:image" content="{SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Loom: Agentic ambition. Operational control."><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{html.escape(title, quote=True)} — Loom"><meta name="twitter:description" content="{html.escape(description, quote=True)}"><meta name="twitter:image" content="{SITE}/og.png"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="{asset_url("styles.css")}">{page_style}<script src="{asset_url("app.js")}" defer></script>{page_script}</head>
<body class="{body_class}"><a class="skip-link" href="#main">Skip to content</a>{ICONS}{header(active)}{content}{footer()}</body></html>'''

def write_page(path, content):
    output = DIST / path / 'index.html'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(content)

class LinkRewriter(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.source = source
        self.output = []

    def rewrite(self, value):
        url = urlsplit(value)
        if url.scheme or url.netloc or not url.path or url.path.startswith('/'):
            return value
        target = posixpath.normpath(posixpath.join(posixpath.dirname(self.source), url.path))
        if target in LINKS:
            return urlunsplit(('', '', LINKS[target], url.query, url.fragment))
        if target.startswith('docs/user/') and target.endswith('.svg'):
            return '/assets/guide/' + posixpath.basename(target)
        return UPSTREAM + quote(target, safe='/') + (('#' + url.fragment) if url.fragment else '')

    def handle_starttag(self, tag, attrs):
        changed = [(key, self.rewrite(value) if key in ('href', 'src') and value else value) for key, value in attrs]
        values = ''.join(' ' + key + ('="' + html.escape(value, quote=True) + '"' if value is not None else '') for key, value in changed)
        self.output.append(f'<{tag}{values}>')
    def handle_endtag(self, tag): self.output.append(f'</{tag}>')
    def handle_startendtag(self, tag, attrs): self.handle_starttag(tag, attrs)
    def handle_data(self, data): self.output.append(data)
    def handle_entityref(self, name): self.output.append(f'&{name};')
    def handle_charref(self, name): self.output.append(f'&#{name};')
    def handle_comment(self, data): self.output.append(f'<!--{data}-->')

def sidebar(current):
    groups = ''
    for group, pages in GROUPS:
        links = ''.join(f'<a href="/docs/{slug}/"'+(' aria-current="page"' if current == slug else '')+f'>{title}</a>' for slug, title, _ in pages)
        groups += f'<div class="docs-nav-group"><h2>{group}</h2>{links}</div>'
    return f'''<aside class="docs-sidebar" id="docs-navigation"><button class="search-open" aria-haspopup="dialog">Search docs <kbd>⌘ K</kbd></button><a class="docs-overview" href="/docs/">Documentation</a>{groups}</aside>'''

SEARCH_DIALOG = '''<dialog class="search-dialog" id="docs-search" aria-labelledby="search-title"><div class="search-dialog-head"><label id="search-title" for="docs-query">Search documentation</label><button class="search-close" aria-label="Close search">Esc</button></div><input type="search" id="docs-query" placeholder="Try approvals, worker pools, or MCP…" autocomplete="off"><div id="search-results" aria-live="polite"></div><p class="search-hint">Use Tab to move through results. Enter opens a page.</p></dialog>'''

def docs_layout(content, current='', toc=''):
    return f'''<main id="main" class="docs-main"><div class="docs-mobile-bar"><button class="docs-menu" aria-expanded="false" aria-controls="docs-navigation">Browse documentation</button><button class="search-open" aria-haspopup="dialog">Search</button></div><div class="docs-layout">{sidebar(current)}<div class="docs-body">{content}</div><aside class="docs-toc" aria-label="On this page">{('<h2>On this page</h2>'+toc) if toc else ''}</aside></div></main>{SEARCH_DIALOG}'''

for slug, title, description, active in [
    ('', 'Agentic ambition. Operational control.', 'The orchestration layer for agents, services, and human decisions. See your workflow run, recover, and wait for your approval.', 'Overview'),
    ('platform', 'A system for your agents', 'Explore durable workflows, approvals, execution limits, remote worker pools, and evidence-based recovery.', 'Platform'),
    ('code', 'Autonomous coding agents, coordinated by Loom', 'Let your agents plan, code, and review. Loom coordinates execution with Git worktrees, bounded repair, validation, and retained evidence.', 'Code'),
    ('about', 'About Loom and Abstract Machines', 'Why Abstract Machines built Loom: bringing open-source distributed systems and infrastructure discipline to agentic workflows.', 'About'),
]:
    content = (ROOT / 'src/pages' / ((slug or 'home') + '.html')).read_text()
    write_page(slug, layout(title, description, expand_captures(content), active))

docs_home = (ROOT / 'src/pages/docs.html').read_text()
write_page('docs', layout('Documentation', 'Learn, build, and operate Loom with local guides and API references.', docs_layout(docs_home), 'Docs', 'docs-page'))
search_index = []
for index, (slug, title, source) in enumerate(PAGES):
    local_guide = ROOT / f'src/docs/{slug}.md'
    text = (local_guide if source is None else ROOT / f'content/docs/{slug}.md').read_text()
    md = markdown.Markdown(extensions=['fenced_code', 'tables', 'toc', 'sane_lists'], extension_configs={'toc': {'toc_depth': '2-3', 'permalink': False}})
    rendered = md.convert(text)
    rewriter = LinkRewriter(source or f'docs/{slug}.md')
    rewriter.feed(rendered)
    rendered = annotate_guide(slug, ''.join(rewriter.output))
    # Native table wrappers make long API tables scroll without breaking the page.
    rendered = rendered.replace('<table>', '<div class="table-scroll" tabindex="0" role="region" aria-label="Documentation table"><table>').replace('</table>', '</table></div>')
    first_title = re.search(r'<h1[^>]*>(.*?)</h1>', rendered, re.S)
    if not first_title: rendered = f'<h1>{html.escape(title)}</h1>' + rendered
    plain = html.unescape(re.sub('<[^>]+>', ' ', rendered))
    description = re.sub(r'\s+', ' ', plain).strip()[:180]
    search_index.append({'title': title, 'section': 'Overview', 'url': f'/docs/{slug}/', 'text': re.sub(r'\s+', ' ', plain)[:1800]})
    pieces = re.split(r'<h[23] id="([^"]+)"[^>]*>(.*?)</h[23]>', rendered)
    for i in range(1, len(pieces), 3):
        section = html.unescape(re.sub('<[^>]+>', '', pieces[i+1]))
        body = html.unescape(re.sub('<[^>]+>', ' ', pieces[i+2]))
        search_index.append({'title': title, 'section': section, 'url': f'/docs/{slug}/#{pieces[i]}', 'text': re.sub(r'\s+', ' ', body)[:3000]})
    neighbors = ''
    for offset, label in [(-1, 'Previous'), (1, 'Next')]:
        neighbor = index + offset
        if 0 <= neighbor < len(PAGES):
            n_slug, n_title, _ = PAGES[neighbor]
            neighbors += f'<a href="/docs/{n_slug}/"><small>{label}</small><strong>{n_title}</strong></a>'
    provenance = (f'<div class="doc-provenance">From the Loom source · <code>{MANIFEST["revision"][:8]}</code><a href="{UPSTREAM + source}">View source</a></div>' if source else '<div class="doc-provenance">Loom guide · maintained with this website</div>')
    reference_note = ''
    if slug in ('coding-workflows', 'code-reference'):
        reference_note = '<aside class="docs-note reference-note"><strong>Implementation reference, including internal test adapters.</strong><p>The local provider CLI profiles described below are testing infrastructure, not customer integrations. For product setup, use the <a href="/docs/agent-integrations/">API-backed agent integration guide</a>.</p></aside>'
    content = f'<div class="breadcrumbs"><a href="/docs/">Docs</a><span>/</span>{title}</div>{reference_note}<article class="prose">{rendered}</article>{provenance}<nav class="docs-pagination" aria-label="Adjacent guides">{neighbors}</nav>'
    write_page(f'docs/{slug}', layout(title, description, docs_layout(content, slug, md.toc), 'Docs', 'docs-page'))
(DIST / 'docs/search-index.json').write_text(json.dumps(search_index, ensure_ascii=False))
print(f'Built 4 product pages, documentation index, and {len(PAGES)} guides. Search contains {len(search_index)} sections.')
