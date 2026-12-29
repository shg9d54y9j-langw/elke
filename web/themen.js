// Alle Themenfenster in der Reihenfolge, in der sie erscheinen.
//
// Feldarten: text (eine Zeile), lang (mehrere Zeilen), satz (Stichworte -> ganze Sätze),
// wahl (Auswahl aus der Word-Vorlage), mehrfach, haken, janein, datum
// `wenn` blendet ein Thema oder Feld nur bei passenden Angaben ein.

const mitKindern = d => Boolean(d.kibe) && d.kibe !== 'keine Betreuungspflichten'
const case_ = d => d.angebot1 === 'Casemanagement'

export const EINSCHRAENKUNGEN = [
  'Mangelnde Deutschkenntnisse', 'Keine Ausbildung oder Berufspraxis im gewünschten Bereich', 'Flexibilität (zeitlich, örtlich)',
  'Mobilität', 'Psychosoziale Einschränkung', 'Physische oder psychische Erkrankung', 'Lernbezogene Einschränkung',
  'Lange Absenz vom Arbeitsmarkt (über ein Jahr)', 'Kinderbetreuung', 'Schwangerschaft',
]

export const VORSORGE = [
  ['v20', 'eine Arbeitsaufnahme mit 20 Wochenstunden und die erforderlichen Wegzeiten.'],
  ['v16', 'eine Arbeitsaufnahme mit 16 Wochenstunden und die erforderlichen Wegzeiten. (nur bei vorliegendem entsprechendem Nachweis der Gemeinde, einer Information der Gemeinde über den zusätzlichen Bedarf und bei Überprüfung des/der Bildungspartner_in, dass auch keine Tagesmutter in der Gemeinde bzw. in den umliegenden Gemeinden zur Verfügung steht.)'],
  ['vfall', 'einen fallweisen außerplanmäßigen Betreuungsbedarf.'],
  ['vkrank', 'einen eventuellen Krankheitsfall.'],
  ['vmehr', 'eine Ausweitung der Arbeitszeiten über 20 Wochenstunden hinaus und die erforderlichen Wegzeiten. (Details zu Arbeitszeiten bis hin zu Vollzeitbeschäftigungsmöglichkeiten können der Kinderbetreuungsliste entnommen werden.)'],
]

export const MODULE = [
  ['jobready', 'EBC*L JobReady', [['jr1', 'Berufsorientierung und Bewerbung'], ['jr2', 'Wirtschaftsführerschein for Life']]],
  ['bwl', 'Alternativangebot: EBC*L Betriebswirtschaft', [['bw1', 'Bilanz/Kennzahlen'], ['bw2', 'Kosten- und Investitionsrechnung'], ['bw3', 'Wirtschaftsrecht/Finanzwissen'], ['bw4', 'Case Study']]],
]

const admin = (key, titel, grund = 'nein') => ({ key, art: 'janein', titel, grund })

export const THEMEN = [
  {
    id: 'bericht', titel: 'Der Bericht', frage: 'Um welchen Bericht geht es?',
    felder: [
      { key: 'typ', art: 'wahl', titel: 'Art des Berichts', wichtig: true },
      { key: 'datum', art: 'datum', titel: 'Datum', wichtig: true },
      { key: 'angebot', art: 'wahl', titel: 'Angebot', wichtig: true },
      { key: 'veranstaltung', art: 'wahl', titel: 'Veranstaltung', wichtig: true },
      { key: 'trainerin', art: 'text', titel: 'Name der Trainerin', wichtig: true },
    ],
  },
  {
    id: 'kundin', titel: 'Die Teilnehmerin', frage: 'Für wen ist der Bericht?',
    hilfe: 'Alle Namen auf dieser Seite werden durch Platzhalter ersetzt, bevor die KI etwas zu sehen bekommt.',
    felder: [
      { key: 'vorname', art: 'text', titel: 'Vorname', halb: true, wichtig: true },
      { key: 'nachname', art: 'text', titel: 'Nachname', halb: true, wichtig: true },
      { key: 'svnr', art: 'text', titel: 'SV-Nummer und Geburtsdatum', platz: '1234 TTMMJJ', wichtig: true },
      { key: 'von', art: 'datum', titel: 'Betreut von', halb: true, wichtig: true },
      { key: 'bis', art: 'datum', titel: 'bis', halb: true, wichtig: true },
      { key: 'rgs', art: 'wahl', titel: 'Regionale Geschäftsstelle (RGS)', wichtig: true },
      { key: 'amsberater', art: 'text', titel: 'AMS Betreuer_in', platz: 'Vorname Name', wichtig: true },
      { key: 'weitere', art: 'text', titel: 'Weitere Namen, die vorkommen können', hilfe: 'Kinder, Partner, Ansprechpersonen, mit Beistrich getrennt. Sie bleiben ebenfalls geheim und stehen nicht automatisch im Bericht.' },
    ],
  },
  {
    id: 'beruf', titel: 'Ausbildung', frage: 'Was hat sie gelernt?',
    felder: [
      { key: 'ausbildung', art: 'text', mikro: true, titel: 'Höchste abgeschlossene Ausbildung', hilfe: 'In Österreich anerkannt', wichtig: true },
      { key: 'erlernt', art: 'text', mikro: true, titel: 'Erlernter Beruf' },
      { key: 'angelernt', art: 'text', mikro: true, titel: 'Angelernter Beruf' },
    ],
  },
  {
    id: 'taetigkeit', titel: 'Letzte Tätigkeit', frage: 'Was hat sie zuletzt gearbeitet?',
    hilfe: 'Beruf, Unternehmen, Arbeitsort, Monat und Jahr des Arbeitsendes',
    felder: [{ key: 'taetigkeit', art: 'satz', wichtig: true, vorgabe: 'Zuletzt ausgeübter Beruf der Teilnehmerin mit Angabe des Unternehmens, des Arbeitsortes und der Monats-/Jahreszahl des Arbeitsendes. Höchstens zwei Sätze.' }],
  },
  {
    id: 'ziele', titel: 'Berufsziele', frage: 'Was möchte sie werden?',
    felder: [
      { key: 'ziel1', art: 'text', mikro: true, titel: 'Erster Berufswunsch', wichtig: true },
      { key: 'ziel2', art: 'text', mikro: true, titel: 'Zweiter Berufswunsch' },
      { key: 'schwerpunkt', art: 'wahl', titel: 'Interesse und Anliegen der Kundin', wichtig: true },
      { key: 'bisdatum', art: 'datum', titel: 'Suche im Berufsinformationssystem am', halb: true },
      { key: 'bispin', art: 'text', titel: 'PIN-Code', halb: true },
      { key: 'inserat', art: 'wahl', titel: 'Inserat', wichtig: true },
    ],
  },
  {
    id: 'inserat', titel: 'Inserat', frage: 'Was soll im Inserat stehen?', wenn: d => d.inserat === 'Inserat',
    felder: [
      { gruppe: 'Ich suche' },
      { key: 'i_als', art: 'text', mikro: true, titel: 'Beschäftigung (Lehrstelle) als', hilfe: 'Bezeichnung laut BIS des AMS' },
      { key: 'i_ort', art: 'text', mikro: true, titel: 'Bevorzugter Arbeitsort, Arbeitsumfeld' },
      { key: 'i_zeit', art: 'text', mikro: true, titel: 'Arbeitszeit' },
      { key: 'i_stunden', art: 'text', titel: 'Wochenstunden, Beginn und Ende', halb: true },
      { key: 'i_ab', art: 'text', titel: 'Arbeitsantritt ab', halb: true },
      { gruppe: 'Ich biete' },
      { key: 'i_praxis', art: 'lang', titel: 'Berufspraxis und Kompetenzen' },
      { key: 'i_wissen', art: 'lang', titel: 'Besondere Kenntnisse, Weiterbildung' },
      { key: 'i_sprachen', art: 'text', mikro: true, titel: 'Sprachkenntnisse' },
      { key: 'i_edv', art: 'text', mikro: true, titel: 'PC/EDV' },
      { key: 'i_mobil', art: 'text', mikro: true, titel: 'Führerschein, Mobilität' },
      { key: 'i_staerken', art: 'lang', titel: 'Was mich auszeichnet', hilfe: 'Überfachliche Kompetenzen' },
    ],
  },
  {
    id: 'angebote', titel: 'Besuchte Angebote', frage: 'Welche Angebote hat sie besucht?', hilfe: 'Das Clearing steht immer im Bericht.',
    felder: [
      { key: 'angebot1', art: 'wahl', titel: 'Beratung und Betreuung (BBEV)', leer: 'Nur Clearing' },
      { key: 'fluchtja', art: 'haken', titel: 'Frau mit Fluchthintergrund', wenn: case_ },
      { key: 'angebot2', art: 'wahl', titel: 'Workshop', leer: 'Kein Workshop' },
    ],
  },
  {
    id: 'verlauf', titel: 'Betreuungsverlauf', frage: 'Wie ist die Betreuung verlaufen?',
    hilfe: 'Termine, Motivation, Mitarbeit, Kompetenzen, Besonderheiten, Ergebnis der Beratung, Empfehlungen und nächste Schritte',
    felder: [{ key: 'verlauf', art: 'satz', wichtig: true, vorgabe: 'Verhalten der Teilnehmerin aus Sicht der Trainerin: Einhaltung der Beratungstermine, Motivation, Mitarbeit, persönliche und fachliche Kompetenzen, Besonderheiten, Ergebnis der Beratung, konkrete Empfehlungen und Maßnahmen, vereinbarte nächste Schritte.' }],
  },
  {
    id: 'karriere', titel: 'Karriereplan', frage: 'Wie sieht der Karriereplan aus?', wenn: d => d.angebot1 === 'Karrierecoaching',
    hilfe: 'Zielsetzung, erforderliche Kompetenzen, geplante Weiterbildung, Unterstützung im Netzwerk',
    felder: [{ key: 'karriere', art: 'satz', wichtig: true, vorgabe: 'Karriereplan: Zielsetzung, erforderliche Kompetenzen, geplante Weiterbildung, Unterstützung durch das Netzwerk.' }],
  },
  {
    id: 'case', titel: 'Casemanagement', frage: 'Was wurde im Netzwerk geklärt?', wenn: case_,
    hilfe: 'Kontakte zu Institutionen und Fachpersonen, Gutachten, Hilfeplan mit Zielen, Fortschritte, Koordination, Übergabe',
    felder: [{ key: 'case', art: 'satz', wichtig: true, vorgabe: 'Geklärte Netzwerkpunkte im Casemanagement mit Ergebnissen: Kontakte zu Institutionen oder Fachpersonen, Bedarfsermittlung, Hilfe- oder Reintegrationsplan mit Zielen und Maßnahmen, Fortschritte, Koordination der Beteiligten, Abschluss und Übergabe an weiterführende Angebote.' }],
  },
  {
    id: 'flucht', titel: 'Kompetenzen', frage: 'Welche Kompetenzen bringt sie mit?', wenn: d => case_(d) && d.fluchtja,
    hilfe: 'Status in Österreich, Deutsch mit Niveau, weitere Sprachen, EDV, Schule, Beruf, Anerkennungsverfahren',
    felder: [{ key: 'flucht', art: 'satz', wichtig: true, vorgabe: 'Erhobene Kompetenzen einer Frau mit Fluchthintergrund: Status in Österreich, Deutschkenntnisse mit Sprachniveau, weitere Sprachen mit Niveau, EDV-Kenntnisse, schulische und berufliche Kompetenzen, weitere Kompetenzen, Anerkennungsverfahren.' }],
  },
  {
    id: 'erprobung', titel: 'Arbeitserprobung', frage: 'Welche Arbeitserprobungen gab es?',
    wenn: d => ['Coaching für Durchstarterinnen', 'Personenbezogene Vermittlungsberatung'].includes(d.angebot1),
    hilfe: 'Unternehmen, Ansprechperson, Arbeitsbereich, Zeitraum und Ergebnis',
    felder: [{ key: 'erprobung', art: 'satz', wichtig: true, vorgabe: 'Absolvierte Arbeitserprobungen: Unternehmen mit Ansprechperson, Arbeitsbereich, Zeitraum und Ergebnis.' }],
  },
  {
    id: 'workshop', titel: 'Workshop', frage: 'Wie lief der Workshop?', wenn: d => d.angebot2,
    hilfe: 'Kurszeiten, Coachingtermine, Motivation, Mitarbeit, Einbindung in die Gruppe, Kompetenzen, Ergebnis der Berufsorientierung',
    felder: [{ key: 'workshop', art: 'satz', wichtig: true, vorgabe: 'Qualifizierungsbereich (Workshop): Verhalten der Teilnehmerin während des Kurses aus Sicht von Trainerin und Coach: Einhaltung von Kurszeiten und Coachingterminen, Motivation, Mitarbeit, Einbindung in die Gruppe, persönliche und fachliche Kompetenzen, Ergebnis der Berufsorientierung.' }],
  },
  {
    id: 'module', titel: 'Module', frage: 'Welche Module hat sie absolviert?', wenn: d => d.angebot2,
    felder: [
      ...MODULE.flatMap(([key, titel, liste]) => [
        { key, art: 'haken', titel },
        ...liste.map(([k, t]) => ({ key: k, art: 'mehrfach', titel: t, optionen: ['absolviert', 'positiv geprüft'], wenn: d => d[key] })),
      ]),
      { key: 'absenz', art: 'text', titel: 'Kursabsenz in Tagen', wichtig: true },
    ],
  },
  {
    id: 'praktikum', titel: 'Praktikum', frage: 'Hat sie ein Praktikum gemacht?', wenn: d => d.angebot2,
    hilfe: 'Unternehmen, Tätigkeit, Arbeitszusage? Ohne Praktikum: Warum nicht?',
    felder: [{ key: 'praktikum', art: 'satz', wichtig: true, vorgabe: 'Unternehmenspraktikum: Unternehmen, Tätigkeit und Berufsbezeichnung, ob es eine Arbeitszusage im Praktikumsunternehmen gibt. Wurde kein Praktikum absolviert, die Begründung dafür.' }],
  },
  {
    id: 'arbeit', titel: 'Arbeitszeit und Ort', frage: 'Wann und wo möchte sie arbeiten?',
    felder: [
      { key: 'umfang', art: 'mehrfach', titel: 'Ausmaß', optionen: ['Teilzeit', 'Vollzeit'], wichtig: true },
      { key: 'stunden', art: 'text', titel: 'Stunden pro Woche', wenn: d => d.umfang?.includes('Teilzeit') },
      { key: 'lage', art: 'wahl', titel: 'Wann?' },
      { key: 'arbeitsort', art: 'text', mikro: true, titel: 'Gewünschter Arbeitsort', wichtig: true },
    ],
  },
  {
    id: 'kinder', titel: 'Kinderbetreuung', frage: 'Hat sie Kinder zu betreuen?',
    felder: [
      { key: 'kibe', art: 'wahl', titel: 'Betreuungspflichten', wichtig: true },
      { gruppe: 'Vorsorge ist getroffen für', wenn: mitKindern },
      ...VORSORGE.map(([key, text]) => ({ key, art: 'haken', titel: text.split(' (')[0].replace(/\.$/, '').replace(/^eine Arbeitsaufnahme/, 'Arbeitsaufnahme').replace(/^einen fallweisen außerplanmäßigen/, 'fallweisen außerplanmäßigen').replace(/^einen eventuellen/, 'eventuellen').replace(/^eine Ausweitung/, 'Ausweitung').replace(/ und die erforderlichen Wegzeiten/, ' samt Wegzeiten'), hilfe: key === 'v16' ? 'Nur mit Nachweis der Gemeinde' : '', wenn: mitKindern })),
    ],
  },
  {
    id: 'betreuung', titel: 'Betreuung im Detail', frage: 'Wie ist die Betreuung organisiert?', wenn: mitKindern,
    felder: [
      { key: 'k_kinder', art: 'lang', titel: 'Name und Geburtsjahr der Kinder' },
      { key: 'k_ort', art: 'lang', titel: 'Name und Adresse der Einrichtung oder Schule' },
      { key: 'k_kontakt', art: 'text', titel: 'Ansprechpartner_in und Telefon' },
      { key: 'k_zeiten', art: 'text', mikro: true, titel: 'Betreuungszeiten (Iststand)' },
      { key: 'k_mehr', art: 'text', mikro: true, titel: 'Mögliche Ausweitung der Zeiten' },
      { key: 'k_notfall', art: 'text', mikro: true, titel: 'Außerplanmäßige Betreuung, Krankheitsfall' },
      { key: 'k_meldung', art: 'janein', titel: 'Bedarfsmeldung an die Gemeinde weitergeleitet?' },
    ],
  },
  {
    id: 'einschraenkungen', titel: 'Einschränkungen', frage: 'Was erschwert die Arbeitssuche?', hilfe: 'Zutreffendes antippen und kurz beschreiben. Trifft nichts zu, einfach weiter.',
    felder: [
      { key: 'einschr', art: 'mehrfach', titel: '', optionen: EINSCHRAENKUNGEN },
      { key: 'einschraenkungen', art: 'satz', auswahl: 'einschr', vorgabe: 'Einschränkungen und arbeitsmarktpolitische Problemstellungen. Ein eigener Absatz pro ausgewählter Einschränkung, der mit ihrer Bezeichnung und einem Doppelpunkt beginnt, danach die Beschreibung. Gibt es zu einer ausgewählten Einschränkung keine Stichworte, steht nur ihre Bezeichnung da.' },
    ],
  },
  {
    id: 'ergebnis', titel: 'Ergebnis', frage: 'Was ist das Ergebnis?', hilfe: 'Welche konkreten Schritte wurden mit der Kundin und dem AMS vereinbart?',
    felder: [
      { key: 'ergebnis', art: 'wahl', titel: 'Ergebnis', wichtig: true },
      { key: 'schritte', art: 'satz', titel: 'Vereinbarte weitere Schritte', wichtig: true, vorgabe: 'Empfohlene weitere Schritte: Welche konkreten Schritte wurden zwischen der Kundin, dem AMS und der Beratungsstelle vereinbart? Das Ergebnis der Betreuung steht im Formular bereits darüber.' },
    ],
  },
  {
    id: 'naechstes', titel: 'Unterstützung', frage: 'Wie geht es weiter?',
    felder: [
      { key: 'naechste1', art: 'wahl', titel: 'Nächster Schritt im Frauenberufszentrum' },
      { key: 'naechste2', art: 'wahl', titel: 'Workshop', leer: 'Kein Workshop' },
      { key: 'amsvereinbarung', art: 'text', mikro: true, titel: 'Vereinbarung mit dem AMS', hilfe: 'Berater_in und Datum' },
      { key: 'foerderung', art: 'text', mikro: true, titel: 'Förderung beantragt', hilfe: 'MeinAMS und Datum' },
      { key: 'cb_quali', art: 'haken', titel: 'Qualifizierung empfohlen' },
      { key: 'quali', art: 'lang', titel: 'Welche Qualifizierung?', hilfe: 'Institut, M- und V-Nummer, Bezeichnung, Umfang, Kosten, Dauer, Beginn und Ende', wenn: d => d.cb_quali },
      { key: 'cb_keine', art: 'haken', titel: 'Keine weitere Unterstützung gewünscht oder erforderlich' },
      { key: 'keinegrund', art: 'wahl', titel: 'Grund', wenn: d => d.cb_keine },
      { key: 'keinetext', art: 'text', mikro: true, titel: 'Anmerkung zum Grund', wenn: d => d.cb_keine },
    ],
  },
  {
    id: 'bewerbungen', titel: 'Bewerbungen', frage: 'Wo hat sie sich beworben?', hilfe: 'Eine Bewerbung pro Zeile: Unternehmen mit Ort, Datum, Tätigkeit, Ergebnis',
    felder: [{ key: 'bewerbungen', art: 'lang', titel: '' }, { key: 'ergaenzungen', art: 'lang', titel: 'Ergänzungen' }],
  },
  {
    id: 'admin', titel: 'Kursadministration', frage: 'Was wurde eingerichtet?',
    felder: [
      admin('email', 'E-Mail-Account angelegt'), admin('meinams', 'MeinAMS-Konto angelegt'),
      admin('begehren', 'Elektronische Begehrensstellung über MeinAMS'), admin('ejob', 'eJob-Room registriert'),
      admin('portfolio', 'Kompetenzen-Portfolio und Karriereplan erstellt'), admin('lebenslauf', 'Lebenslauf angelegt'),
      admin('loeschung', 'MeinAMS-Konto bei Kursende gelöscht', 'ja'),
      { ...admin('kommunikation', 'Kommunikation weiterhin über MeinAMS erwünscht', ''), wenn: d => d.loeschung === 'nein' },
    ],
  },
  {
    id: 'aufnahme', titel: 'Arbeitsaufnahme', frage: 'Hat sie eine Arbeit aufgenommen?', hilfe: 'Falls nicht, einfach leer lassen.',
    felder: [
      { key: 'ab_firma', art: 'text', mikro: true, titel: 'Bei welchem Unternehmen?' },
      { key: 'ab_datum', art: 'datum', titel: 'Ab wann?', halb: true },
      { key: 'ab_als', art: 'text', mikro: true, titel: 'Als was?', halb: true },
      { key: 'anmerkung', art: 'lang', titel: 'Sonstige Anmerkung' },
    ],
  },
]

export const sichtbar = (x, d) => !x.wenn || Boolean(x.wenn(d))
export const aktiveThemen = d => THEMEN.filter(t => sichtbar(t, d))
export const datumText = iso => iso ? iso.split('-').reverse().join('.') : ''

/** Text eines satz-Feldes: der formulierte Text, sonst die Stichworte. */
export function satzText(feld, d) {
  const w = d[feld.key] ?? {}
  const auswahl = feld.auswahl ? (d[feld.auswahl] ?? []) : []
  if (w.text?.trim()) return w.text.trim()
  return [...auswahl, (w.stich ?? '').trim()].filter(Boolean).join('\n')
}

/** Leere Pflichtangaben, damit sie am Ende angezeigt werden können. */
export function offen(d) {
  return aktiveThemen(d).flatMap(t => t.felder
    .filter(f => f.wichtig && sichtbar(f, d))
    .filter(f => f.art === 'satz' ? !satzText(f, d) : !d[f.key]?.length)
    .map(f => ({ thema: t, titel: f.titel || t.titel })))
}

/** Übersetzt die Angaben in die Felder der Word-Vorlage. */
export function alsBericht(d) {
  const gilt = {}
  for (const t of aktiveThemen(d)) for (const f of t.felder) if (f.key && sichtbar(f, d)) gilt[f.key] = f
  const w = key => gilt[key] ? (gilt[key].art === 'satz' ? satzText(gilt[key], d) : gilt[key].art === 'datum' ? datumText(d[key]) : d[key]) || '' : ''
  const leereStriche = (...teile) => teile.filter(Boolean).join(' ')

  const wahl = {}, haken = {
    cb_teilzeit: w('umfang').includes('Teilzeit'), cb_vollzeit: w('umfang').includes('Vollzeit'), cb_quali: Boolean(w('cb_quali')), cb_keine: Boolean(w('cb_keine')),
  }
  for (const k of ['typ', 'angebot', 'veranstaltung', 'rgs', 'inserat', 'schwerpunkt', 'angebot1', 'angebot2', 'lage', 'kibe', 'ergebnis', 'naechste1', 'naechste2', 'keinegrund']) wahl[k] = w(k)
  for (const k of ['email', 'meinams', 'begehren', 'loeschung', 'kommunikation', 'ejob', 'portfolio', 'lebenslauf']) {
    haken[`ja_${k}`] = w(k) === 'ja'
    haken[`nein_${k}`] = w(k) === 'nein'
    if (k !== 'kommunikation') wahl[`grund_${k}`] = w(k) === gilt[k].grund ? d[`grund_${k}`] : ''
  }
  const text = {}
  for (const k of ['trainerin', 'svnr', 'amsberater', 'ausbildung', 'erlernt', 'angelernt', 'taetigkeit', 'ziel1', 'ziel2', 'bisdatum', 'bispin', 'stunden', 'arbeitsort', 'einschraenkungen', 'schritte', 'amsvereinbarung', 'foerderung', 'quali', 'keinetext', 'bewerbungen', 'ergaenzungen', 'ab_firma', 'ab_datum', 'ab_als', 'anmerkung']) text[k] = w(k)
  text.teilnehmerin = leereStriche(w('vorname'), w('nachname'))
  text.zeitraum = w('von') || w('bis') ? `${w('von')} - ${w('bis')}` : ''

  const bedingt = { b_inserat: [], b_workshop: [], b_kibe: [] }
  if (d.inserat === 'Inserat') {
    bedingt.b_inserat = [
      { titel: 'Ich suche:' },
      { name: 'Eine Beschäftigung (Lehrstelle) als:', text: w('i_als') }, { name: 'Mein bevorzugter/es Arbeitsort/Arbeitsumfeld:', text: w('i_ort') },
      { name: 'Arbeitszeit:', text: w('i_zeit') }, { name: 'Wochenstunden/Beginn-Ende:', text: w('i_stunden') }, { name: 'Arbeitsantritt ab:', text: w('i_ab') },
      { titel: 'Ich biete:' },
      { name: 'Berufspraxis und Kompetenzen:', text: w('i_praxis') }, { name: 'Besondere Kenntnisse/Weiterbildung:', text: w('i_wissen') },
      { name: 'Sprachkenntnisse:', text: w('i_sprachen') }, { name: 'PC/EDV:', text: w('i_edv') },
      { name: 'Führerschein/Mobilität:', text: w('i_mobil') }, { name: 'Was mich auszeichnet:', text: w('i_staerken') },
    ]
  } else if (d.inserat) {
    bedingt.b_inserat = [{ text: 'Das Inserat wird im Rahmen des Teilnahmekurzberichtes bei Beendigung der Beratung und Betreuung in der BBEV übermittelt.' }]
  }
  if (d.angebot2) {
    const kasten = an => an ? '☒' : '☐'
    bedingt.b_workshop = [
      { titel: 'Qualifizierungsbereich:' }, { text: w('workshop') },
      ...MODULE.flatMap(([key, titel, liste]) => [
        { haken: Boolean(d[key]), text: titel },
        ...(d[key] ? liste.map(([k, t]) => ({ name: `${t}:`, text: `${kasten(w(k).includes('absolviert'))} absolviert   ${kasten(w(k).includes('positiv geprüft'))} Positives Prüfungsergebnis` })) : []),
      ]),
      { titel: 'Unternehmenspraktikum:' }, { text: w('praktikum') },
      { name: 'Kursabsenz:', text: w('absenz') ? `${w('absenz')} Tage` : '' },
    ]
  }
  if (mitKindern(d)) {
    bedingt.b_kibe = [
      { titel: 'Die Kinderbetreuung ist so organisiert, dass Vorsorge getroffen ist für:' },
      ...VORSORGE.map(([k, t]) => ({ haken: Boolean(d[k]), text: t })),
      { titel: 'Organisation der Kinderbetreuung' },
      { name: 'Name und Geburtsjahr des Kindes:', text: w('k_kinder') }, { name: 'Name und Adresse der Kinderbetreuungseinrichtung/Schule:', text: w('k_ort') },
      { name: 'Ansprechpartner_in und Telefon:', text: w('k_kontakt') }, { name: 'Betreuungszeiten (Iststand):', text: w('k_zeiten') },
      { name: 'Ausweitungsmöglichkeiten der Betreuungszeiten:', text: w('k_mehr') }, { name: 'Organisation der außerplanmäßigen Betreuung / Krankheitsfall:', text: w('k_notfall') },
      { name: 'Ist eine Bedarfsmeldung der Kinder- und Schüler_innenbetreuung (mit Einverständniserklärung) an die zuständige Gemeinde weitergeleitet worden?', text: `JA ${d.k_meldung === 'ja' ? '☒' : '☐'}   NEIN ${d.k_meldung === 'nein' ? '☒' : '☐'}` },
    ]
  } else if (d.kibe) {
    bedingt.b_kibe = [{ text: 'Die Kundin hat aktuell keine Kinder bzw. keine Betreuungspflichten.' }]
  }
  return { wahl, haken, text, datum: w('datum'), verlauf: w('verlauf'), abschnitte: { karriere: w('karriere'), case: w('case'), flucht: w('flucht'), erprobung: w('erprobung') }, bedingt }
}

const KUERZEL = { Zwischenbericht: 'ZB', Kurzbericht: 'KB' }

/** Dateiname nach dem Muster der Vorlage: MNR_VNR_SV_TNKB_ZB_BBEV_BM_VN_NN_DFL */
export function dateiname(d) {
  // Von Hand geändert: nur das Kürzel der Berichtsart aktuell halten
  if (d.dateiname) return d.dateiname.replace(/_(ZB|KB|ART)(?=_)/, `_${KUERZEL[d.typ] ?? 'ART'}`)
  const nr = (s, muster) => (s ?? '').match(muster)?.[1]
  return [
    nr(d.angebot, /^M (\d+)/) ?? 'MNR', nr(d.veranstaltung, /^V (\d+)/) ? `V${nr(d.veranstaltung, /^V (\d+)/)}` : 'VNR',
    (d.svnr ?? '').replace(/\D/g, '') || 'SV', 'TNKB', KUERZEL[d.typ] ?? 'ART', 'BBEV_BM', d.vorname || 'VN', d.nachname || 'NN', 'DFL',
  ].join('_').replace(/[^\p{L}\d_-]+/gu, '-')
}
