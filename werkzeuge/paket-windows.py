"""Baut das Windows-Paket: python werkzeuge/paket-windows.py zielordner
Enthält Node und alle Bibliotheken, am Ziel-PC muss nichts installiert werden."""
import hashlib, io, json, shutil, subprocess, sys, urllib.request, zipfile
from pathlib import Path

NODE = 'v24.24.0'
wurzel, ziel = Path(__file__).resolve().parent.parent, Path(sys.argv[1]).resolve()
app = ziel / 'Berichts-Helfer'
if app.exists():
    sys.exit(f'{app} gibt es schon, bitte einen leeren Ordner angeben.')
(app / 'laufzeit').mkdir(parents=True)
(app / 'werkzeuge').mkdir()

for f in ('server.js', 'ki.js', 'diktat.js', 'package.json', 'package-lock.json', 'Start Windows.bat', 'anleitung/Anleitung.html', 'anleitung/Datenschutz.html'):
    shutil.copy(wurzel / f, app)
shutil.copytree(wurzel / 'web', app / 'web')
(app / 'vorlage').mkdir()
shutil.copy(wurzel / 'vorlage/vorlage.docx', app / 'vorlage')
shutil.copy(wurzel / 'werkzeuge/modell-laden.js', app / 'werkzeuge')

npm = shutil.which('npm')
subprocess.run([npm, 'ci', '--omit=dev', '--os=win32', '--cpu=x64', '--no-audit', '--no-fund'], cwd=app, check=True)

adresse, name = f'https://nodejs.org/dist/{NODE}/', f'node-{NODE}-win-x64'
daten = urllib.request.urlopen(f'{adresse}{name}.zip').read()
summen = urllib.request.urlopen(f'{adresse}SHASUMS256.txt').read().decode()
if f'{hashlib.sha256(daten).hexdigest()}  {name}.zip' not in summen:
    sys.exit('Prüfsumme von Node stimmt nicht.')
with zipfile.ZipFile(io.BytesIO(daten)) as z:
    for f in ('node.exe', 'LICENSE'):
        (app / 'laufzeit' / f).write_bytes(z.read(f'{name}/{f}'))

for muster in ('*.map', '*.d.ts', '*.d.mts'):
    for f in (app / 'node_modules').rglob(muster):
        f.unlink()
shutil.make_archive(str(ziel / 'Berichts-Helfer-Windows'), 'zip', ziel, 'Berichts-Helfer')
