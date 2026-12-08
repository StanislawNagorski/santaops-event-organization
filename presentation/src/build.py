#!/usr/bin/env python3
"""Builds index.html from src/ (OFL woff2 fonts in base64). Speaker notes: slajdy-fabula.md, verbatim (typographic quotes)."""
import base64, pathlib, re, sys, html
H = pathlib.Path(__file__).parent; S = pathlib.Path(sys.argv[1]); fa = S/'fonts'
F = [('Grenze Gotisch',700,'normal','grenze-gotisch'),('Grenze',400,'normal','grenze'),('Grenze',400,'italic','grenze'),('Grenze',500,'normal','grenze'),('Grenze',600,'normal','grenze'),('Grenze',700,'normal','grenze'),('Courier Prime',400,'normal','courier-prime'),('Courier Prime',700,'normal','courier-prime'),('Kalam',700,'normal','kalam'),('Special Gothic Condensed One',400,'normal','special-gothic-condensed-one')]
ff = ''
for fam,w,st,p in F:
    for sub,rg in (('latin','U+0000-00FF,U+2000-206F,U+20AC'),('latin-ext','U+0100-02AF,U+1E00-1EFF')):
        if sub == 'latin-ext' and fam != 'Grenze': continue
        b = (fa/p/'package/files'/f'{p}-{sub}-{w}-{st}.woff2').read_bytes()
        ff += f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:{st};font-display:block;unicode-range:{rg};src:url(data:font/woff2;base64,{base64.b64encode(b).decode()}) format('woff2')}}\n"
md = (S/'slajdy-fabula.md').read_text()
notes = {int(n): t.strip() for n, t in re.findall(r'## Slajd (\d)\..*?\*\*Notatka:\*\* (.*?)\n', md, re.S)}
n, d = (S/'qr.txt').read_text().split('|')
qr = f'<svg viewBox="0 0 {n} {n}" role="img" aria-label="santaops.wecodemobile.com"><path fill="#000" shape-rendering="crispEdges" d="{d}"/></svg>'
sl = (H/'slides.html').read_text().replace('{{QR}}', qr)
for i, t in notes.items(): sl = sl.replace('{{N%d}}' % i, html.escape(t, False))
assert '{{' not in sl
css = ff + (H/'style.css').read_text()
js = '\n'.join((H/f).read_text() for f in ('art.js','world.js','engine.js'))
out = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SantaOps</title><link rel="icon" href="data:,">
<style id="css">
{css}</style></head><body>
<div id="stage"><canvas id="back" width="1920" height="1080" aria-hidden="true"></canvas>
{sl}
<canvas id="front" width="1920" height="1080" aria-hidden="true"></canvas><div id="num"></div></div>
<!-- Fonts (SIL OFL 1.1): Grenze, Grenze Gotisch (Omnibus-Type), Courier Prime, Kalam, Special Gothic Condensed One -->
<script>
{js}</script></body></html>'''
(H.parent/'index.html').write_text(out); print(len(out)//1024, 'kB', sorted(notes))
