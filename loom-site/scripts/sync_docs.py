"""Copy the public guide snapshot from a local Loom checkout; never writes to Loom."""
import argparse
import hashlib
import json
import shutil
import subprocess
from pathlib import Path
from docs_catalog import PAGES

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
args = parser.parse_args()
source = args.source.expanduser().resolve()
root = Path(__file__).resolve().parents[1]
destination = root / 'content/docs'
destination.mkdir(parents=True, exist_ok=True)
manifest = {'revision': subprocess.check_output(['git', '-C', str(source), 'rev-parse', 'HEAD'], text=True).strip(), 'pages': []}
for slug, title, relative in PAGES:
    if relative is None:
        continue
    data = (source / relative).read_bytes()
    (destination / f'{slug}.md').write_bytes(data)
    manifest['pages'].append({'slug': slug, 'source': relative, 'sha256': hashlib.sha256(data).hexdigest()})
assets = root / 'static/assets/guide'
assets.mkdir(parents=True, exist_ok=True)
for file in (source / 'docs/user').glob('*.svg'):
    shutil.copyfile(file, assets / file.name)
(destination / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(f'Copied {len(manifest["pages"])} public guides from Loom {manifest["revision"][:8]}.')
