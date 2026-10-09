"""Rebuild fingerprinted, pixel-identical WebP assets. Requires Pillow."""
from pathlib import Path
from PIL import Image
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
sources = json.loads((ROOT / 'assets/sources.json').read_text())
manifest_path = ROOT / 'assets/manifest.json'
previous = {r['name']: r['asset'] for r in json.loads(manifest_path.read_text())} if manifest_path.exists() else {}
records = []
for source in sorted((ROOT / 'assets/originals').glob('*.png')):
    assert hashlib.sha256(source.read_bytes()).hexdigest() == sources[source.stem]['sha256']
    original = Image.open(source).convert('RGBA')
    temporary = ROOT / 'assets' / (source.stem + '.webp')
    original.save(temporary, format='WEBP', lossless=True, exact=True, method=6)
    decoded = Image.open(temporary).convert('RGBA')
    assert original.size == decoded.size
    assert original.tobytes() == decoded.tobytes(), source.name
    data = temporary.read_bytes()
    digest = hashlib.sha256(data).hexdigest()[:12]
    target = temporary.with_name(f'{source.stem}.{digest}.webp')
    temporary.replace(target)
    records.append({'name': source.stem, 'original': str(source.relative_to(ROOT)),
                    'asset': str(target.relative_to(ROOT)), 'width': original.width,
                    'height': original.height, 'original_bytes': source.stat().st_size,
                    'optimized_bytes': len(data), 'rgba_identical': True})
manifest_path.write_text(json.dumps(records, indent=2) + '\n')
html_path = ROOT / 'index.html'
html = html_path.read_text()
for record in records:
    old_path = previous.get(record['name'])
    if old_path:
        html = html.replace(old_path, record['asset'])
html_path.write_text(html)
for record in records:
    print(record['name'], record['original_bytes'], record['optimized_bytes'])
