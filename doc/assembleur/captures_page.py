#!/usr/bin/env python3
# captures_page.py — REBOOT 65
# Refait les trois captures de la page utilisées par le manuel d'assembleur
# (panneau du moniteur, écran après SYS 896, panneau de l'assembleur).
#   python3 doc/assembleur/captures_page.py
# Il faut Playwright pour Python et son Chromium (pip install playwright ;
# python3 -m playwright install chromium), et index.html déjà construit.
# © 2026 ENTROPIE, licence MIT.
import os, tempfile
from playwright.sync_api import sync_playwright
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
PAGE = 'file://' + os.path.abspath(os.path.join(ICI, '..', '..', 'index.html'))
IMG = os.path.join(ICI, 'images')

def recadrer(page, selecteur, fichier, largeur=None):
    t = os.path.join(tempfile.gettempdir(), 'capture65.png')
    page.locator(selecteur).screenshot(path=t)
    im = Image.open(t)
    if largeur:
        im = im.resize((largeur, round(im.height * largeur / im.width)))
    im.save(os.path.join(IMG, fichier))

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1000, 'height': 1400}, device_scale_factor=1.5)
    pg.goto(PAGE); pg.wait_for_timeout(700)
    pg.click('[data-panneau=pMoniteur]'); pg.wait_for_timeout(200)
    for c in ['a 0380 LDA #$41', 'a 0382 JSR $FFD2', 'a 0385 RTS', 'd 0380 0385', 'g 0380']:
        pg.fill('#monCmd', c); pg.press('#monCmd', 'Enter'); pg.wait_for_timeout(150)
    pg.wait_for_timeout(500)
    recadrer(pg, '#pMoniteur', 'panneau_moniteur.png')
    recadrer(pg, '#ecran', 'ecran_moniteur.png', 960)
    pg.click('[data-panneau=pMoniteur]')
    pg.click('[data-panneau=pAssembleur]'); pg.wait_for_timeout(200)
    pg.click('#asmCharger'); pg.wait_for_timeout(300)
    recadrer(pg, '#pAssembleur', 'panneau_assembleur.png')
    b.close()
print('captures écrites dans', IMG)
