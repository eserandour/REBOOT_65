#!/usr/bin/env python3
# construire_manuel.py — REBOOT 65
# Construit le manuel d'assembleur : Markdown -> ODT (pandoc et styles) -> PDF (LibreOffice).
#   python3 doc/assembleur/construire_manuel.py
# Il faut pandoc (3.x) et LibreOffice (avec son module Python « uno »).
# Entrées : manuel_assembleur.md, exemples/*.s, images/*.png, ../../VERSION
# Sorties : programmer-en-assembleur.odt et programmer-en-assembleur.pdf
# © 2026 ENTROPIE, licence MIT.
import re, os, subprocess, zipfile, shutil, sys, time, tempfile

ICI = os.path.dirname(os.path.abspath(__file__))
os.chdir(ICI)
NOM = 'programmer-en-assembleur'
TMP = tempfile.mkdtemp(prefix='manuel65-')
VERSION = open(os.path.join(ICI, '..', '..', 'VERSION'), encoding='utf-8').read().strip()

# 1. Markdown : insérer les sources des exemples, espaces insécables françaises
src = open('manuel_assembleur.md', encoding='utf-8').read().replace('{{VERSION}}', VERSION)
def inserer(m):
    code = open(os.path.join('exemples', m.group(1)), encoding='utf-8').read().rstrip('\n')
    return '```\n' + code + '\n```'
src = re.sub(r'\{\{([\w.]+\.s)\}\}', inserer, src)

NBSP, FINE = ' ', ' '
def typo(ligne):
    morceaux = ligne.split('`')
    for i in range(0, len(morceaux), 2):        # hors du code en ligne
        t = morceaux[i]
        t = re.sub(r' ([:»])', NBSP + r'\1', t)
        t = re.sub(r' ([;!?])', FINE + r'\1', t)
        t = re.sub(r'« ', '«' + NBSP, t)
        morceaux[i] = t
    return '`'.join(morceaux)
lignes, dans_code, dans_entete, num = [], False, False, 0
for n, l in enumerate(src.split('\n')):
    if l.startswith('```'):
        dans_code = not dans_code
    elif n == 0 and l == '---':
        dans_entete = True
    elif dans_entete and l == '---':
        dans_entete = False
    elif not dans_code and not dans_entete and not l.startswith('|---'):
        if l.startswith('# ') and not l.endswith('{-}'):
            num += 1
            l = '# ' + str(num) + '. ' + l[2:] + ' {-}'
        l = typo(l)
    lignes.append(l)
# largeurs des colonnes des tableaux (proportions des tirets)
LARGEURS = {
    ('Instruction', 'Effet', 'Drapeaux'): (24, 62, 14),
    ('Routine', 'Adresse', 'Paramètres'): (30, 13, 57),
    ('Mode', 'Écriture', "L'octet est…"): (22, 28, 50),
    ('Registre', 'Taille', 'Rôle'): (14, 12, 74),
    ('Instruction', 'Saute si…', 'Après `CMP valeur`, cela veut dire'): (18, 22, 60),
    ('Instruction', 'Effet', 'En arithmétique'): (14, 60, 26),
    ('Instruction', 'Chaque bit du résultat vaut 1 si…', 'Usage'): (14, 36, 50),
    ('Adresse', 'Nom', 'Rôle'): (22, 16, 62),
    ('Drapeau', 'Nom', 'Mis à 1 quand…'): (12, 22, 66),
}
def entete(l):
    return tuple(c.strip() for c in l.strip().strip('|').split('|'))
sortie = []
for i, l in enumerate(lignes):
    if l.startswith('|---') and i > 0:
        cols = entete(lignes[i - 1])
        cols_typo = tuple(c.replace('\u202f', ' ').replace('\u00a0', ' ') for c in cols)
        n = l.count('|') - 1
        w = None
        for k, v in LARGEURS.items():
            if tuple(x.replace('\u202f', ' ').replace('\u00a0', ' ') for x in k) == cols_typo:
                w = v
        if w is None and n == 2: w = (26, 74)
        if w is None and n == 3: w = (22, 48, 30)
        if w: l = '|' + '|'.join('-' * x for x in w) + '|'
    sortie.append(l)
lignes = sortie
open(os.path.join(TMP, 'manuel_final.md'), 'w', encoding='utf-8').write('\n'.join(lignes))

# 2. Styles : partir du modèle de pandoc et le retoucher
subprocess.run(['pandoc', '-o', os.path.join(TMP, 'ref_defaut.odt'), '--print-default-data-file', 'reference.odt'], check=True)
z = zipfile.ZipFile(os.path.join(TMP, 'ref_defaut.odt'))
fichiers = {n: z.read(n) for n in z.namelist()}
s = fichiers['styles.xml'].decode('utf-8')

polices = ('<style:font-face style:name="DejaVu Sans" svg:font-family="\'DejaVu Sans\'" style:font-family-generic="swiss" style:font-pitch="variable"/>'
           '<style:font-face style:name="DejaVu Sans Mono" svg:font-family="\'DejaVu Sans Mono\'" style:font-family-generic="modern" style:font-pitch="fixed"/>'
           '<style:font-face style:name="Fira Sans" svg:font-family="\'Fira Sans\'" style:font-family-generic="swiss" style:font-pitch="variable"/>')
s = s.replace('<office:font-face-decls>', '<office:font-face-decls>' + polices, 1)

def style(nom, contenu):
    global s
    motif = re.compile(r'<style:style style:name="' + nom + r'"[^>]*?(?:/>|[^/]>.*?</style:style>)', re.S)
    if motif.search(s):
        s = motif.sub(lambda m: contenu, s, count=1)
    else:
        s = s.replace('</office:styles>', contenu + '</office:styles>', 1)

BLEU, BLEU2, GRIS = '#1f2a6b', '#33449a', '#f1f1f6'
def texte(police, taille, extra=''):
    return (f'<style:text-properties style:font-name="{police}" fo:font-size="{taille}" '
            f'style:font-name-asian="{police}" style:font-size-asian="{taille}" '
            f'style:font-name-complex="{police}" style:font-size-complex="{taille}" fo:language="fr" fo:country="FR" {extra}/>')

style('Standard', '<style:style style:name="Standard" style:family="paragraph" style:class="text">'
      '<style:paragraph-properties fo:line-height="128%" fo:hyphenation-ladder-count="no-limit"/>'
      + texte('DejaVu Sans', '10pt', 'fo:hyphenate="true" fo:hyphenation-remain-char-count="3" fo:hyphenation-push-char-count="3"') + '</style:style>')
style('Text_20_body', '<style:style style:name="Text_20_body" style:display-name="Text body" style:family="paragraph" style:parent-style-name="Standard" style:class="text">'
      '<style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.22cm" fo:text-align="justify" style:contextual-spacing="false"/></style:style>')
style('First_20_paragraph', '<style:style style:name="First_20_paragraph" style:display-name="First paragraph" style:family="paragraph" style:parent-style-name="Text_20_body" style:class="text"/>')
style('Heading', '<style:style style:name="Heading" style:family="paragraph" style:parent-style-name="Standard" style:next-style-name="Text_20_body" style:class="text">'
      '<style:paragraph-properties fo:margin-top="0.45cm" fo:margin-bottom="0.2cm" fo:keep-with-next="always" fo:line-height="115%"/>'
      + texte('Fira Sans', '14pt', f'fo:color="{BLEU}" fo:font-weight="bold" style:font-weight-asian="bold" style:font-weight-complex="bold" fo:hyphenate="false"') + '</style:style>')
style('Heading_20_1', '<style:style style:name="Heading_20_1" style:display-name="Heading 1" style:family="paragraph" style:parent-style-name="Heading" style:next-style-name="Text_20_body" style:default-outline-level="1" style:class="text">'
      f'<style:paragraph-properties fo:break-before="page" fo:margin-top="0cm" fo:margin-bottom="0.5cm" fo:padding-bottom="0.15cm" fo:border-bottom="1.2pt solid {BLEU}"/>'
      '<style:text-properties fo:font-size="21pt" style:font-size-asian="21pt" style:font-size-complex="21pt"/></style:style>')
style('Heading_20_2', '<style:style style:name="Heading_20_2" style:display-name="Heading 2" style:family="paragraph" style:parent-style-name="Heading" style:next-style-name="Text_20_body" style:default-outline-level="2" style:class="text">'
      '<style:paragraph-properties fo:margin-top="0.55cm" fo:margin-bottom="0.2cm"/>'
      f'<style:text-properties fo:font-size="14pt" fo:color="{BLEU2}" style:font-size-asian="14pt" style:font-size-complex="14pt"/></style:style>')
style('Heading_20_3', '<style:style style:name="Heading_20_3" style:display-name="Heading 3" style:family="paragraph" style:parent-style-name="Heading" style:next-style-name="Text_20_body" style:default-outline-level="3" style:class="text">'
      '<style:text-properties fo:font-size="12pt" style:font-size-asian="12pt" style:font-size-complex="12pt"/></style:style>')
style('Preformatted_20_Text', '<style:style style:name="Preformatted_20_Text" style:display-name="Preformatted Text" style:family="paragraph" style:parent-style-name="Standard" style:class="html">'
      f'<style:paragraph-properties fo:margin-left="0.2cm" fo:margin-right="0cm" fo:margin-top="0.15cm" fo:margin-bottom="0.3cm" fo:line-height="118%" fo:background-color="{GRIS}" fo:padding-left="0.25cm" fo:padding-right="0.2cm" fo:border-left="2.5pt solid #9aa3d6" fo:text-align="start" style:contextual-spacing="true">'
      '<style:background-image/></style:paragraph-properties>'
      + texte('DejaVu Sans Mono', '8.4pt', 'fo:hyphenate="false" fo:color="#1b1b2e"') + '</style:style>')
style('Source_Text', '<style:style style:name="Source_Text" style:family="text">' + texte('DejaVu Sans Mono', '8.8pt', 'fo:color="#7a1f3d"') + '</style:style>')
style('Table_20_Contents', '<style:style style:name="Table_20_Contents" style:display-name="Table Contents" style:family="paragraph" style:parent-style-name="Standard" style:class="extra">'
      '<style:paragraph-properties fo:margin-left="0.08cm" fo:margin-right="0.08cm" fo:margin-top="0.05cm" fo:margin-bottom="0.05cm" fo:line-height="115%" fo:text-align="start"/>'
      '<style:text-properties fo:font-size="9pt" style:font-size-asian="9pt" style:font-size-complex="9pt" fo:hyphenate="false"/></style:style>')
style('Table_20_Heading', '<style:style style:name="Table_20_Heading" style:display-name="Table Heading" style:family="paragraph" style:parent-style-name="Table_20_Contents" style:class="extra">'
      f'<style:text-properties fo:font-weight="bold" fo:color="{BLEU}" style:font-weight-asian="bold" style:font-weight-complex="bold"/></style:style>')
style('Title', '<style:style style:name="Title" style:family="paragraph" style:parent-style-name="Standard" style:class="chapter">'
      '<style:paragraph-properties fo:margin-top="6.5cm" fo:margin-bottom="0.6cm" fo:text-align="center"/>'
      + texte('Fira Sans', '30pt', f'fo:font-weight="bold" fo:color="{BLEU}" style:font-weight-asian="bold" style:font-weight-complex="bold" fo:hyphenate="false"') + '</style:style>')
style('Subtitle', '<style:style style:name="Subtitle" style:family="paragraph" style:parent-style-name="Standard" style:class="chapter">'
      '<style:paragraph-properties fo:margin-bottom="3cm" fo:text-align="center"/>'
      + texte('Fira Sans', '16pt', f'fo:color="{BLEU2}"') + '</style:style>')
style('Author', '<style:style style:name="Author" style:family="paragraph" style:parent-style-name="Standard" style:class="chapter">'
      '<style:paragraph-properties fo:text-align="center" fo:margin-bottom="0.2cm"/>'
      + texte('Fira Sans', '14pt', 'fo:font-weight="bold" fo:letter-spacing="0.08cm"') + '</style:style>')
style('Date', '<style:style style:name="Date" style:family="paragraph" style:parent-style-name="Standard" style:class="chapter">'
      '<style:paragraph-properties fo:text-align="center" fo:break-after="page"/>'
      + texte('DejaVu Sans', '10pt', 'fo:color="#555566"') + '</style:style>')
style('Figure', '<style:style style:name="Figure" style:family="paragraph" style:parent-style-name="Standard">'
      '<style:paragraph-properties fo:text-align="center" fo:margin-top="0.15cm" fo:margin-bottom="0.1cm" fo:keep-with-next="always"/></style:style>')
style('FigureWithCaption', '<style:style style:name="FigureWithCaption" style:family="paragraph" style:parent-style-name="Figure">'
      '<style:paragraph-properties fo:text-align="center" fo:keep-with-next="always"/></style:style>')
style('FigureCaption', '<style:style style:name="FigureCaption" style:family="paragraph" style:parent-style-name="Standard">'
      '<style:paragraph-properties fo:text-align="center" fo:margin-bottom="0.35cm"/>'
      '<style:text-properties fo:font-size="8.5pt" fo:font-style="italic" fo:color="#444455" style:font-size-asian="8.5pt" style:font-size-complex="8.5pt"/></style:style>')
style('Contents_20_Heading', '<style:style style:name="Contents_20_Heading" style:display-name="Contents Heading" style:family="paragraph" style:parent-style-name="Heading">'
      '<style:paragraph-properties fo:margin-bottom="0.5cm"/><style:text-properties fo:font-size="21pt"/></style:style>')
for i, (taille, gras, retrait) in enumerate([('10pt', True, '0cm'), ('9pt', False, '0.6cm')], 1):
    style(f'Contents_20_{i}', f'<style:style style:name="Contents_20_{i}" style:display-name="Contents {i}" style:family="paragraph" style:parent-style-name="Standard" style:class="index">'
          f'<style:paragraph-properties fo:margin-left="{retrait}" fo:margin-top="{"0.12cm" if gras else "0cm"}" fo:line-height="125%">'
          '<style:tab-stops><style:tab-stop style:position="17cm" style:type="right" style:leader-style="dotted" style:leader-text="."/></style:tab-stops></style:paragraph-properties>'
          f'<style:text-properties fo:font-size="{taille}"' + (' fo:font-weight="bold"' if gras else '') + '/></style:style>')
# page A4, marges de 2 cm
s = re.sub(r'fo:page-width="[^"]+"', 'fo:page-width="21cm"', s)
s = re.sub(r'fo:page-height="[^"]+"', 'fo:page-height="29.7cm"', s)
for c in ('top', 'bottom', 'left', 'right'):
    s = re.sub(r'(<style:page-layout-properties[^>]*?)fo:margin-' + c + r'="[^"]+"', r'\1fo:margin-' + c + '="2cm"', s)
style('MP1', '<style:style style:name="MP1" style:family="paragraph" style:parent-style-name="Footer"><style:paragraph-properties fo:text-align="center"/>'
      + texte('DejaVu Sans', '8.5pt', 'fo:color="#666677"') + '</style:style>')
fichiers['styles.xml'] = s.encode('utf-8')
with zipfile.ZipFile(os.path.join(TMP, 'ref.odt'), 'w') as out:
    out.writestr(zipfile.ZipInfo('mimetype'), fichiers['mimetype'], compress_type=zipfile.ZIP_STORED)
    for n, d in fichiers.items():
        if n != 'mimetype':
            out.writestr(n, d, compress_type=zipfile.ZIP_DEFLATED)

# 3. pandoc -> ODT (table des matières, chapitres numérotés)
subprocess.run(['pandoc', os.path.join(TMP, 'manuel_final.md'), '-o', os.path.join(TMP, 'brut.odt'), '--reference-doc=' + os.path.join(TMP, 'ref.odt'),
                '--toc', '--toc-depth=1', '--columns=10', '-M', 'toc-title=Sommaire',
                '--resource-path=' + ICI], check=True)

# 4. LibreOffice : mettre à jour la table des matières, enregistrer l'ODT et le PDF
script = r'''
import uno, sys, time
from com.sun.star.beans import PropertyValue
def pv(n, v):
    p = PropertyValue(); p.Name = n; p.Value = v; return p
loc = uno.getComponentContext()
res = loc.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", loc)
for i in range(60):
    try:
        ctx = res.resolve("uno:socket,host=localhost,port=2083;urp;StarOffice.ComponentContext"); break
    except Exception: time.sleep(0.5)
smgr = ctx.ServiceManager
bureau = smgr.createInstanceWithContext("com.sun.star.frame.Desktop", ctx)
doc = bureau.loadComponentFromURL(uno.systemPathToFileUrl(sys.argv[1]), "_blank", 0, (pv("Hidden", True),))
idx = doc.getDocumentIndexes()
for i in range(idx.getCount()): idx.getByIndex(i).update()
doc.refresh()
from com.sun.star.table import BorderLine2
def trait(c, w):
    b = BorderLine2(); b.Color = c; b.LineWidth = w; b.OuterLineWidth = w; return b
tables = doc.getTextTables()
for t in range(tables.getCount()):
    tab = tables.getByIndex(t)
    tab.TopMargin = 150; tab.BottomMargin = 300
    for nom in tab.getCellNames():
        c = tab.getCellByName(nom)
        rang = int(''.join(ch for ch in nom if ch.isdigit()))
        c.BottomBorder = trait(0xC8CBE0, 18)
        c.TopBorder = trait(0x1F2A6B if rang == 2 else 0xC8CBE0, 18 if rang != 2 else 26) if rang <= 2 else trait(0xC8CBE0, 0)
        c.LeftBorder = trait(0, 0); c.RightBorder = trait(0, 0)
        c.TopBorderDistance = 60; c.BottomBorderDistance = 60; c.LeftBorderDistance = 80; c.RightBorderDistance = 80
        if rang == 1:
            c.BackColor = 0xE8EAF6
idx = doc.getDocumentIndexes()
for i in range(idx.getCount()): idx.getByIndex(i).update()
doc.storeToURL(uno.systemPathToFileUrl(sys.argv[2]), (pv("FilterName", "writer8"),))
doc.storeToURL(uno.systemPathToFileUrl(sys.argv[3]), (pv("FilterName", "writer_pdf_Export"),))
doc.close(True)
try: bureau.terminate()
except Exception: pass
'''
open(os.path.join(TMP, 'lo_maj.py'), 'w').write(script)
p = subprocess.Popen(['soffice', '--headless', '--invisible', '--norestore', '--nologo',
                      '--accept=socket,host=localhost,port=2083;urp;'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    subprocess.run([sys.executable, os.path.join(TMP, 'lo_maj.py'), os.path.join(TMP, 'brut.odt'),
                    os.path.join(ICI, NOM + '.odt'), os.path.join(ICI, NOM + '.pdf')], check=True, timeout=300)
finally:
    time.sleep(1)
    p.kill()
    shutil.rmtree(TMP, ignore_errors=True)
print('écrits :', NOM + '.odt', NOM + '.pdf')
