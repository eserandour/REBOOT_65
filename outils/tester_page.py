#!/usr/bin/env python3
# tester_page.py — REBOOT 65 : vérifie la page dans un vrai navigateur (Chromium, Playwright).
# Usage : python3 outils/tester_page.py [chemin/vers/index.html]
# Il faut Playwright pour Python et son Chromium (pip install playwright ; playwright install chromium).
# © 2026 ENTROPIE, licence MIT.
import os, sys, tempfile
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ICI, '..', 'index.html'))
ok = 0
ko = 0

def verif(nom, cond, detail=''):
    global ok, ko
    if cond:
        ok += 1
    else:
        ko += 1
        print('ÉCHEC : ' + nom + (('\n' + str(detail)) if detail else ''))

ECRAN = '''() => { const m = window.machine, l = [];
  for (let r = 0; r < 20; r++) { let t = ''; for (let c = 0; c < 40; c++) t += String.fromCharCode(m.con.ch[r * 40 + c]); l.push(t.replace(/\\s+$/, '')); }
  return l.join('\\n').replace(/\\n+$/, ''); }'''

def ouvrir(navigateur, url, erreurs):
    pg = navigateur.new_page(accept_downloads=True)
    pg.on('pageerror', lambda e: erreurs.append(str(e)))
    pg.on('console', lambda msg: erreurs.append(msg.text) if msg.type == 'error' else None)
    pg.goto(url)
    pg.wait_for_timeout(1200)
    return pg

def taper(pg, texte, attente=600):
    pg.focus('#saisie')
    pg.keyboard.type(texte)
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(attente)

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    nav = p.chromium.launch()
    erreurs = []
    pg = ouvrir(nav, 'file://' + PAGE, erreurs)
    e = pg.evaluate(ECRAN)
    verif('démarrage', 'READY.' in e and '31743 BYTES FREE' in e, e)
    verif('version affichée', pg.inner_text('.version').startswith('Version '))

    taper(pg, 'print 2+2')
    verif('clavier', ' 4' in pg.evaluate(ECRAN), pg.evaluate(ECRAN))

    # coller un programme
    pg.click('#coller')
    pg.fill('#programme', '10 print "colle"\n20 end')
    pg.check('#lancer')
    pg.uncheck('#effacer')
    pg.click('#taper')
    pg.wait_for_timeout(800)
    verif('coller un programme', 'colle' in pg.evaluate(ECRAN), pg.evaluate(ECRAN))

    # enregistrer en .bas
    pg.once('dialog', lambda d: d.accept('essai'))
    with pg.expect_download() as dl:
        pg.click('#telechargerBas')
    f = os.path.join(tmp, 'essai.bas'); dl.value.save_as(f)
    verif('enregistrer en .bas', open(f, encoding='utf-8').read().replace('\r', '') == '10 PRINT "colle"\n20 END\n', open(f, encoding='utf-8').read())

    # SAVE et panneau Fichiers
    taper(pg, 'save "essai"')
    pg.click('[data-panneau=pFichiers]')
    pg.wait_for_timeout(200)
    verif('panneau Fichiers', 'essai' in pg.inner_text('#listeFichiers'), pg.inner_text('#listeFichiers'))

    # moniteur
    pg.click('[data-panneau=pMoniteur]')
    pg.fill('#monCmd', 'd fffc fffd')
    pg.press('#monCmd', 'Enter')
    pg.wait_for_timeout(100)
    verif('moniteur', 'FFFC' in pg.inner_text('#monSortie'), pg.inner_text('#monSortie'))
    pg.fill('#monCmd', 'r')
    pg.press('#monCmd', 'Enter')
    verif('moniteur : registres', 'PC' in pg.inner_text('#monSortie').upper())

    # assembleur
    pg.click('[data-panneau=pAssembleur]')
    pg.fill('#asmBanque', '255')
    pg.click('#asmCharger')
    pg.wait_for_timeout(100)
    verif('assembleur', 'octets chargés' in pg.inner_text('#asmSortie'), pg.inner_text('#asmSortie'))
    taper(pg, 'bank 255:sys 32768')
    verif('code assemblé lancé', "BONJOUR DE L'ASSEMBLEUR !" in pg.evaluate(ECRAN), pg.evaluate(ECRAN))

    # son
    t0 = pg.inner_text('#son')
    pg.click('#son')
    verif('bouton Son', pg.inner_text('#son') != t0)
    pg.click('#son')

    # état : sauver puis reprendre
    taper(pg, 'a=1234')
    with pg.expect_download() as dl:
        pg.click('#sauverEtat')
    etat = os.path.join(tmp, 'etat.r65'); dl.value.save_as(etat)
    taper(pg, 'a=0')
    pg.set_input_files('#fichierEtat', etat)
    pg.wait_for_timeout(800)
    taper(pg, 'print a')
    verif('reprendre un état', ' 1234' in pg.evaluate(ECRAN), pg.evaluate(ECRAN))

    # exemples
    pg.select_option('#exemples', 'musique')
    pg.wait_for_timeout(2500)
    verif('exemple musique', pg.evaluate('window.machine.programmeEnTexte()').startswith('10 REM AU CLAIR') or
          'au clair' in pg.evaluate('window.machine.programmeEnTexte()').lower())

    # importer des fichiers : image, programme en texte, source assembleur
    racine = os.path.join(ICI, '..')
    pg.set_input_files('#fichierImport', os.path.join(racine, 'doc', 'images', 'rosace.png'))
    pg.wait_for_selector('#fenImage[open]', timeout=5000)
    pg.fill('#imNum', '5')
    pg.click('#imCharger')
    pg.wait_for_function('document.getElementById("imResultat").textContent.includes("SHOW 5")', timeout=10000)
    pg.click('#imFermer')
    verif('importer une image', pg.evaluate('window.machine.xram[5 * 65536 + 768 + 32100] !== undefined') and
          'rosace' in pg.inner_text('#listeFichiers'), pg.inner_text('#listeFichiers'))
    bas = os.path.join(tmp, 'prog.bas'); open(bas, 'w', encoding='utf-8').write('10 print "importé"\n')
    pg.set_input_files('#fichierImport', bas)
    pg.wait_for_selector('#fenetre[open]', timeout=5000)
    verif('importer un .bas', 'importé' in pg.input_value('#programme'))
    pg.click('#annuler')
    asm = os.path.join(tmp, 'essai.s'); open(asm, 'w', encoding='utf-8').write('* = $0380\n RTS\n')
    pg.set_input_files('#fichierImport', asm)
    pg.wait_for_timeout(400)
    verif('importer un .s', pg.is_visible('#pAssembleur') and 'RTS' in pg.input_value('#asmSource'))

    # publication : page autonome, lecture au premier clic
    pg.evaluate('window.machine.reset()')
    pg.wait_for_timeout(500)
    taper(pg, '10 print "oeuvre publiee"', 300)
    pg.click('#publier')
    pg.fill('#pubTitre', 'Essai')
    pg.check('#pubLancer')
    pg.uncheck('#pubEtendue')
    with pg.expect_download() as dl:
        pg.click('#pubCreer')
    pub = os.path.join(tmp, 'essai.html'); dl.value.save_as(pub)
    taille = os.path.getsize(pub)
    erreurs2 = []
    pg2 = ouvrir(nav, 'file://' + pub, erreurs2)
    verif('œuvre publiée : voile', pg2.is_visible('#voile'))
    pg2.click('#voile')
    pg2.wait_for_timeout(1500)
    verif('œuvre publiée : programme lancé', 'oeuvre publiee' in pg2.evaluate(ECRAN), pg2.evaluate(ECRAN))
    verif('œuvre publiée : sans erreur', not erreurs2, erreurs2)
    # le lecteur : sans les outils du studio, avec tous les scripts de lecture
    html = open(pub, encoding='utf-8').read()
    n_lect = pg.evaluate('document.querySelectorAll(\'script[data-r65="lecteur"]\').length')
    verif('lecteur : tous les scripts de lecture', html.count('<script data-r65="lecteur">') == n_lect, (html.count('<script data-r65="lecteur">'), n_lect))
    verif('lecteur : sans scripts du studio', '<script data-r65="studio"' not in html)
    verif('lecteur : sans outils du studio', pg2.evaluate('''() => ['pMoniteur','pAssembleur','pFichiers','fenPublier','fenetre','exemples','publier']
        .every(id => !document.getElementById(id))'''))
    verif('lecteur : plus léger que le studio', taille < os.path.getsize(PAGE) * 0.75, taille)
    # lecteur avec ses boutons (option « écran seul » décochée)
    pg.click('#publier'); pg.uncheck('#pubSeul'); pg.uncheck('#pubEtendue')
    with pg.expect_download() as dl:
        pg.click('#pubCreer')
    pub2 = os.path.join(tmp, 'boutons.html'); dl.value.save_as(pub2)
    erreurs3 = []
    pg3 = ouvrir(nav, 'file://' + pub2, erreurs3)
    pg3.click('#voile'); pg3.wait_for_timeout(1200)
    verif('lecteur avec boutons', all(pg3.is_visible(s) for s in ('#son', '#sauverEtat', '#video', '#reinit')) and not erreurs3, erreurs3)
    taper(pg3, 'print 6*7')
    verif('lecteur : clavier', ' 42' in pg3.evaluate(ECRAN), pg3.evaluate(ECRAN))
    verif('page sans erreur', not erreurs, erreurs)
    nav.close()

print('page : %d Ko ; œuvre publiée : %d Ko' % (os.path.getsize(PAGE) // 1024, taille // 1024))
print('%d vérifications réussies dans le navigateur, %d échec(s).' % (ok, ko))
sys.exit(1 if ko else 0)
