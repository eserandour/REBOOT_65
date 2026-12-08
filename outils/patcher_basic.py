#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
patcher_basic.py — REBOOT 65
Applique les modifications de REBOOT 65 au BASIC Microsoft traduit
(basic_origine.s, produit par macro10.py) et écrit src/basic.s.

Chaque modification est repérée dans basic.s par un commentaire « REBOOT 65 ».
Usage : python3 patcher_basic.py basic_origine.s basic.s
"""
import sys

src = open(sys.argv[1], encoding='utf-8').read()

def remplacer(avant, apres, n=1):
    global src
    c = src.count(avant)
    if c != n:
        sys.exit('motif trouvé %d fois au lieu de %d :\n%s' % (c, n, avant))
    src = src.replace(avant, apres)

entete = """;============================================================
; REBOOT 65 — BASIC
; Microsoft BASIC for 6502, version 1.1 (1978), variante Commodore
; (REALIO=3), messages d'erreur longs (LNGERR=1).
; Source d'origine : github.com/microsoft/BASIC-M6502 (licence MIT).
; Traduit en syntaxe 6502 moderne par outils/macro10.py, puis
; modifié par outils/patcher_basic.py : chaque modification est
; signalée par un commentaire « REBOOT 65 ».
; Assemblage : node outils/asm65.js src/basic.s src/kernal.s ...
;============================================================
"""
src = entete + src

# 1. Horloge matérielle lue par RND(0) : registres du circuit système
remplacer("\tCQHTIM = $E844\n",
          "\tCQHTIM = $FE04                 ;REBOOT 65 : compteur et hasard du circuit système\n")

# 2. Minuscules : CRUNCH reconnaît les mots-clés et les noms de variables
#    tapés en minuscules (hors chaînes, REM et DATA, qui restent tels quels).
remplacer("""RESCON:
	LDA $200,X
""", """RESCON:
	LDA $200,X
	JSR UPCASE                     ;REBOOT 65 : minuscule -> majuscule
""")
remplacer("""	LDA $200,X                     ;YES, END OF TABLE. GET 1ST CHR.
	BPL GETBPT                     ;STORE IT AWAY (ALWAYS BRANCHES).
""", """	LDA $200,X                     ;YES, END OF TABLE. GET 1ST CHR.
	JSR UPCASE                     ;REBOOT 65 : minuscule -> majuscule
	BPL GETBPT                     ;STORE IT AWAY (ALWAYS BRANCHES).
""")
remplacer("""LISTRT:
	RTS                            ;RETURN TO CALLER.
""", """LISTRT:
	RTS                            ;RETURN TO CALLER.
;REBOOT 65 : convertit une minuscule ASCII (a-z) en majuscule.
;Les autres caractères ne changent pas. N et Z suivent la valeur de A.
UPCASE:
	CMP #'a'
	BCC UPCAS1
	CMP #'z'+1
	BCS UPCAS1
	AND #$DF
UPCAS1:
	ORA #0
	RTS
""")

# 3. PEEK peut lire la ROM du BASIC (la variante Commodore renvoyait 0)
remplacer("""	CMP #>$C000                    ;IF WITHIN BASIC,
	BCC GETCON
	CMP #>LASTWR
	BCC DOSGFL                     ;GIVE HIM ZERO FOR AN ANSWER.
""", """;REBOOT 65 : la protection de la ROM (PEEK renvoyait 0) est retirée.
""")

# 4. Message de démarrage
remplacer("""FREMES:
	.text "### COMMODORE BASIC ###"
	.byte $D
	.byte $D
	.byte 0
""", """FREMES:
;REBOOT 65 : message de démarrage
	.byte $D
	.text "REBOOT 65 BASIC - 2026"
	.byte $D
	.text "BASIC MICROSOFT 6502 1.1 (MIT) - 1978"
	.byte $D, $D
	.byte 0
""")
# 4b. Le nombre d'octets libres s'écrit au début de la ligne (sans l'espace du signe)
remplacer("""	JSR LINPRT                     ;TYPE THIS VALUE.
""", """	JSR LINPRG                     ;REBOOT 65 : sans espace devant
""")
remplacer("""STROU2:
	JMP STROUT                     ;PRINT AND RETURN.
""", """STROU2:
	JMP STROUT                     ;PRINT AND RETURN.
;REBOOT 65 : comme LINPRT, mais sans l'espace réservé au signe
LINPRG:
	STA FACHO
	STX FACHO+1
	LDX #$90
	SEC
	JSR FLOATC
	JSR FOUT
	CLC
	ADC #1
	BCC LINPG1
	INY
LINPG1:
	JMP STROUT
""")


# 5. Nouveaux mots-clés (étape 2). La table RESLST est pleine (CRUNCH et
#    LIST la parcourent avec un index de 8 bits) : les mots ajoutés sont
#    dans une seconde table, XRESLST (src/graphisme.s), avec les jetons
#    $CC et suivants. Les jetons du BASIC d'origine (et du C64) ne changent pas.
remplacer("""	.shift "GO"
	GOTK = $CB
""", """	.shift "GO"
	GOTK = $CB
	CLSTK = $CC                    ;REBOOT 65 : jetons des mots ajoutés (XRESLST)
	VBLTK = $D7                    ;REBOOT 65
	POINTK = $D8                   ;REBOOT 65
""")
# CRUNCH : chercher dans XRESLST quand RESLST n'a rien donné
remplacer("""	LDA RESLST,Y                   ;YES. IS IT THE END?
	BNE RESCON                     ;NO, TRY THE NEXT WORD.
	LDA $200,X                     ;YES, END OF TABLE. GET 1ST CHR.
	JSR UPCASE                     ;REBOOT 65 : minuscule -> majuscule
	BPL GETBPT                     ;STORE IT AWAY (ALWAYS BRANCHES).
""", """	LDA RESLST,Y                   ;YES. IS IT THE END?
	BNE RESCON                     ;NO, TRY THE NEXT WORD.
	JMP XCRUNCH                    ;REBOOT 65 : chercher dans la seconde table
""")
# LIST : écrire les mots de la seconde table
remplacer("""	BIT DORES                      ;INSIDE QUOTE MARKS?
	BMI PLOOP                      ;YES, JUST TYPE THE CHARACTER.
	SEC
	SBC #127                       ;GET RID OF SIGN BIT AND ADD 1.
""", """	BIT DORES                      ;INSIDE QUOTE MARKS?
	BMI PLOOP                      ;YES, JUST TYPE THE CHARACTER.
	JMP XLSTOK                     ;REBOOT 65 : REM et seconde table (graphisme.s)
QPLOP1:
	SEC
	SBC #127                       ;GET RID OF SIGN BIT AND ADD 1.
""")

# LIST : après REM, le texte est écrit tel quel (les lettres accentuées,
# codées à partir de $80, ne sont pas prises pour des mots-clés)
remplacer("""	JSR LINPRT                     ;PRINT AS INT WITHOUT LEADING SPACE.
""", """	JSR XLINPRT                    ;REBOOT 65 : nouvelle ligne, pas encore de REM
""")

# 6. Exécution des nouvelles instructions
remplacer("""SNERRX:
	CMP #GOTK-ENDTK
	BNE SNERR1
	JSR CHRGET                     ;READ IN THE CHARACTER AFTER "GO "
""", """SNERRX:
	CMP #GOTK-ENDTK
	BEQ SNERRG                     ;REBOOT 65
	BCC SNERR1                     ;REBOOT 65
	JMP XSTMT                      ;REBOOT 65 : nouvelles instructions
SNERRG:
	JSR CHRGET                     ;READ IN THE CHARACTER AFTER "GO "
""")

# 7. Nouvelle fonction POINT(x,y)
remplacer("""ISFUN:
	ASL A                          ;MULTIPLY BY TWO.
""", """ISFUN:
	CMP #GOTK+1                    ;REBOOT 65 : jeton ajouté ?
	BCC ISFUN1
	JMP XFONC                      ;REBOOT 65 : POINT
ISFUN1:
	ASL A                          ;MULTIPLY BY TWO.
""")

# 8. WAIT VBL : attendre l'image suivante
remplacer("""FNWAIT:
	JSR GETNUM
""", """FNWAIT:
	CMP #VBLTK                     ;REBOOT 65 : WAIT VBL ?
	BNE FNWAI1
	JSR CHRGET
	JMP KWAITVBL
FNWAI1:
	JSR GETNUM
""")

open(sys.argv[2], 'w', encoding='utf-8').write(src)
print('basic.s écrit')
