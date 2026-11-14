"""Maintainer tool: python -m pip install fonttools brotli; see README for source."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import hashlib
import json
import sys

base = Path(__file__).resolve().parent.parent
source = Path(sys.argv[1]) if len(sys.argv) > 1 else base / 'out/NotoSansSC-source.ttf'
corpus = list((base / 'src').rglob('*.tsx')) + list((base / 'src').rglob('*.ts'))
corpus += [base / 'lessons/timeline.json']
corpus += list((base.parent / '电商AI工作台学习计划').glob('逐课学习/*.md'))
text = ''.join(p.read_text(encoding='utf-8') for p in corpus) + ''.join(map(chr, range(32, 127)))
font = TTFont(source)
options = subset.Options()
options.flavor = 'woff2'
worker = subset.Subsetter(options=options)
worker.populate(text=text)
worker.subset(font)
for record in font['name'].names:
    if record.nameID in (1, 4, 6, 16):
        record.string = 'CourseSans'.encode(record.getEncoding(), errors='replace')
    elif record.nameID == 17:
        record.string = 'Regular'.encode(record.getEncoding(), errors='replace')
font.flavor = 'woff2'
output = base / 'public/fonts/CourseSans.woff2'
font.save(output)
metadata = {
    'source': 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf',
    'source_sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
    'subset_sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
    'family': 'CourseSans', 'license': 'OFL.txt',
    'codepoints': sorted(TTFont(output).getBestCmap()),
}
(output.parent / 'metadata.json').write_text(json.dumps(metadata, indent=2) + '\n', encoding='utf-8')
print(f'Wrote local subset: {output.stat().st_size} bytes')
