"""Stellt die Vorführversion zusammen: python3 vorfuehrung/bauen.py zielordner"""
import base64, json, re, shutil, sys, zipfile
from pathlib import Path

hier = Path(__file__).parent
web, ziel = hier.parent / 'web', Path(sys.argv[1])
ziel.mkdir(parents=True, exist_ok=True)
for f in web.iterdir():
    if f.name not in ('index.html', 'plattform.js', 'diktat.js'):
        shutil.copy(f, ziel / f.name)
shutil.copy(hier / 'plattform.js', ziel)
shutil.copy(hier.parent / 'node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2', ziel / 'schrift.woff2')
html = (web / 'index.html').read_text()
html = html.replace('<title>Berichts-Helfer</title>', '''<title>Berichts-Helfer</title>
  <meta name="claude:search" content="Geführtes Formular auf Deutsch, das Thema für Thema Stichworte abfragt, daraus mit KI ganze Sätze schreibt und einen fertigen Bericht als Word-Dokument ausgibt. Mit Diktat und Knöpfen für fertige Antworten. Helles, ruhiges Design. Formular-Assistent, Berichtsgenerator.">''')
html = html.replace('src="/jszip.js"', 'src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"')
html = re.sub(r'(href|src)="/', r'\1="', html)
(ziel / 'index.html').write_text(html)
css = ziel / 'stil.css'
css.write_text(css.read_text().replace('url("/', 'url("'))
teile = []
with zipfile.ZipFile(hier.parent / 'vorlage/vorlage.docx') as z:
    for n in z.namelist():
        d = z.read(n)
        teile.append({'pfad': n, 'text': d.decode()} if n.endswith(('.xml', '.rels')) else {'pfad': n, 'base64': base64.b64encode(d).decode()})
(ziel / 'vorlage.json').write_text('[\n' + ',\n'.join(json.dumps(t, ensure_ascii=False) for t in teile) + '\n]\n')
