"""Check generated local links and anchors before serving the static site."""
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = set()
        self.duplicates = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            if attrs['id'] in self.ids: self.duplicates.append(attrs['id'])
            self.ids.add(attrs['id'])
        if tag in ('a', 'img', 'link', 'script'):
            link = attrs.get('href', attrs.get('src', ''))
            if link: self.links.append(link)

root = Path(__file__).resolve().parents[1] / 'dist'
pages = {}
for path in root.rglob('*.html'):
    page = Page()
    page.feed(path.read_text())
    pages[path] = page
errors = []
for path, page in pages.items():
    for duplicate in page.duplicates:
        errors.append(f'{path.relative_to(root)}: duplicate ID {duplicate}')
    for link in page.links:
        url = urlsplit(link)
        if url.scheme or url.netloc: continue
        target = root / url.path.lstrip('/') if url.path.startswith('/') else (path.parent / url.path if url.path else path)
        target = target.resolve()
        if target.is_dir(): target /= 'index.html'
        if not target.is_file(): errors.append(f'{path.relative_to(root)}: missing {link}')
        elif url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
            errors.append(f'{path.relative_to(root)}: missing anchor {link}')
if errors:
    print('\n'.join(errors))
    sys.exit(1)
print(f'Checked {len(pages)} pages: all local files, links, and anchors resolve; no duplicate IDs.')
