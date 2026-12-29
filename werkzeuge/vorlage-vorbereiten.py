"""Bereitet das Formular (als .docx) für die Website vor: python3 vorlage-vorbereiten.py eingabe.docx ausgabe.docx

Jedes Formularfeld bekommt einen sprechenden Namen, jeder freie Abschnitt eine Textmarke.
Bei einer neuen Formularversion: .doc in Word als .docx speichern, FELDER und ABSCHNITTE prüfen, Skript ausführen.
"""
import re, sys, zipfile
from lxml import etree

NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
W = '{%s}' % NS
FELDER = '''typ angebot veranstaltung trainerin teilnehmerin svnr rgs amsberater zeitraum ausbildung erlernt
angelernt taetigkeit ziel1 ziel2 inserat bisdatum bispin schwerpunkt angebot1 angebot2 cb_teilzeit stunden lage
cb_vollzeit arbeitsort kibe einschraenkungen ergebnis schritte naechste1 naechste2 amsvereinbarung foerderung
cb_quali quali cb_keine keinegrund keinetext bewerbungen ergaenzungen ja_email nein_email grund_email ja_meinams
nein_meinams grund_meinams ja_begehren nein_begehren grund_begehren ja_loeschung nein_loeschung grund_loeschung
ja_kommunikation nein_kommunikation ja_ejob nein_ejob grund_ejob ja_portfolio nein_portfolio grund_portfolio
ja_lebenslauf nein_lebenslauf grund_lebenslauf ab_firma ab_datum ab_als anmerkung'''.split()
# (Textanfang, Textmarke): t_ = Überschrift, x_ = Textstelle, h_ = Hilfstext, der immer entfällt
ABSCHNITTE = [
    ('Verhalten der Teilnehmerin aus Sicht', 'x_verlauf'), ('Dies ist ein Hilfstext - bitte', 'h_verlauf'),
    ('Karriereplan', 't_karriere'), ('Zielsetzung, erforderliche', 'x_karriere'),
    ('Dies ist ein Hilfstext nur erforderlich bei Ergebnis Karriere', 'h_karriere1'),
    ('Bitte nach Bearbeitung bzw.', 'h_karriere2'),
    ('Geklärte Netzwerkpunkte', 't_case'), ('Darstellung der geklärten', 'x_case'),
    ('Dies ist ein Hilfstext nur erforderlich bei Ergebnis Casemanagement!', 'h_case'),
    ('Erhobene Kompetenzen', 't_flucht'), ('In Anlehnung an die AMS', 'x_flucht'),
    ('Dies ist ein Hilfstext nur erforderlich bei Ergebnis Casemanagement und', 'h_flucht'),
    ('Absolvierte Arbeitserprobungen', 't_erprobung'), ('Nennung des Unternehmens', 'x_erprobung'),
    ('Dies ist ein Hilfstext nur erforderlich bei Ergebnis Coaching', 'h_erprobung'),
]
BEDINGT = ['b_inserat', 'b_workshop', 'b_kibe']  # Stellen, an denen das Original per Auswahl Abschnitte einblendet
RPR = '''rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid
vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em
lang eastAsianLayout specVanish oMath'''.split()


def text(p):
    return ''.join(t.text or '' for t in p.iter(W + 't')).strip()


def marke(p, name, nr):
    a, e = etree.Element(W + 'bookmarkStart'), etree.Element(W + 'bookmarkEnd')
    a.set(W + 'id', str(nr)); a.set(W + 'name', name); e.set(W + 'id', str(nr))
    p.insert(1 if len(p) and p[0].tag == W + 'pPr' else 0, a)
    p.append(e)


def dokument(xml):
    wurzel = etree.fromstring(xml)
    for e in list(wurzel.iter(W + 'bookmarkStart', W + 'bookmarkEnd')):
        e.getparent().remove(e)
    namen = [f.find(W + 'name') for f in wurzel.iter(W + 'ffData')]
    assert len(namen) == len(FELDER), f'{len(namen)} Felder im Formular, {len(FELDER)} erwartet'
    for e, n in zip(namen, FELDER):
        e.set(W + 'val', n)
    for r in wurzel.iter(W + 'rPr'):
        r[:] = sorted(r, key=lambda e: RPR.index(e.tag[len(W):]) if e.tag[len(W):] in RPR else 99)
    absaetze, nr = list(wurzel.iter(W + 'p')), 1
    i = 0
    for anfang, name in ABSCHNITTE:
        while not text(absaetze[i]).startswith(anfang):
            i += 1
        marke(absaetze[i], name, nr); nr += 1; i += 1
    stellen = [p for p in absaetze if any((t.text or '').strip().startswith('IF') for t in p.iter(W + 'instrText'))]
    assert len(stellen) == len(BEDINGT)
    for p, name in zip(stellen, BEDINGT):
        assert p.find('.//' + W + 'sectPr') is None
        marke(p, name, nr); nr += 1
    datum = next(p for p in absaetze if any('DATE' in (t.text or '') for t in p.iter(W + 'instrText')))
    marke(datum, 'x_datum', nr)
    return etree.tostring(wurzel, xml_declaration=True, encoding='UTF-8', standalone=True)


def main(ein, aus):
    with zipfile.ZipFile(ein) as z, zipfile.ZipFile(aus, 'w', zipfile.ZIP_DEFLATED) as o:
        for n in z.namelist():
            d = z.read(n)
            if n == 'word/document.xml':
                d = dokument(d)
            elif n == 'docProps/core.xml':
                d = re.sub(rb'(<cp:lastModifiedBy>).*?(</cp:lastModifiedBy>)', rb'\1\2', d)
            o.writestr(n, d)


main(*sys.argv[1:])
