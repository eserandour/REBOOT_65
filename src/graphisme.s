;============================================================
; REBOOT 65 — GRAPHISME
; Instructions graphiques du BASIC et routines de dessin.
; © 2026 ENTROPIE, licence MIT.
;
; L'image fait 320 × 200 pixels, un octet par pixel (numéro de
; couleur 0-255), comme en mode 13h. Chaque page occupe 64 Ko de la
; mémoire vidéo (page n à l'adresse n × $10000) : dans une page,
; l'adresse d'un pixel est y × 320 + x, sur 16 bits. Le dessin se fait sur la page
; choisie par PAGE (registre $FE31), avec le circuit de remplissage
; et de copie pour les rectangles pleins, CLS et COPY.
;
; Nouvelles instructions : CLS [fond]   PSET x,y,c   LINE x1,y1,x2,y2,c
;   BOX x1,y1,x2,y2,c[,plein]   CIRCLE x,y,r,c   PALETTE n,r,v,b
;   PAGE vue[,dessin]   COPY source,destination   BANK n
;   COLOR encre[,fond]   LOCATE colonne,rangée   WAIT VBL
; Nouvelle fonction : POINT(x,y)
;
; Routines utilisables en assembleur (table de sauts en $FFA0) :
;   $FFA0 GPLOT   pixel (GX,GY) en GCOUL
;   $FFA3 GLINE   segment (GX1,GY1)-(GX2,GY2) en GCOUL
;   $FFA6 GBOX    rectangle (GX1,GY1)-(GX2,GY2) en GCOUL, plein si GPLEIN<>0
;   $FFA9 GCERCLE cercle de centre (GCX,GCY), de rayon GR, en GCOUL
;   $FFAC GLIRE   couleur du pixel (GX,GY) dans A (C=1 si hors de l'écran)
; Les coordonnées sont des entiers signés sur 16 bits (octet bas
; d'abord), de -8192 à 8191 ; ce qui sort de l'écran n'est pas dessiné.
;============================================================

VADR0    = IO+$32       ; adresse en mémoire vidéo (3 octets)
VDONNEE  = IO+$35       ; donnée en mémoire vidéo (l'adresse avance)
PALIDX   = IO+$36       ; numéro de couleur de la palette
PALDON   = IO+$37       ; rouge, vert, bleu (0-255)
DMADST   = IO+$50       ; circuit de copie : destination (3 octets)
DMASRC   = IO+$53       ; source (3 octets)
DMALEN   = IO+$56       ; longueur (3 octets)
DMAVAL   = IO+$59       ; valeur de remplissage
DMACMD   = IO+$5A       ; 1 remplir vidéo, 2 copier vidéo->vidéo, 3 étendue->vidéo,
                        ; 4 vidéo->étendue, 5 remplir étendue, 6 étendue->étendue

; ---- variables (page 3)
GX       = $0310        ; pixel courant
GY       = $0312
GCOUL    = $0314        ; couleur
GPLEIN   = $0315        ; BOX : 0 contour, autre plein
GX1      = $0316        ; segment, rectangle (GX1 GY1 GX2 GY2 se suivent)
GY1      = $0318
GX2      = $031A
GY2      = $031C
GDX      = $031E
GDY      = $0320
GSX      = $0322
GSY      = $0323
GERR     = $0324
GE2      = $0326
GCX      = $0328        ; cercle
GCY      = $032A
GR       = $032C
GV       = $0330        ; x, -x, y, -y (cercle)
CXV      = GV
CYV      = GV+4
KT0      = $0338        ; adresse calculée par GADR (3 octets)
KT1      = $0339
KT2      = $033A
GK       = $033B
BX1      = $033C        ; copie du rectangle (BX1 BY1 BX2 BY2)
BY1      = $033E
BX2      = $0340
BY2      = $0342
GLEN     = $0344
GYL      = $0346
GTMP     = $0347
CT0      = $0348
CT1      = $0349
OX1      = $0371        ; coins du contour de BOX (8 octets)
REMLST   = $037B        ; LIST : $FF après un REM sur la ligne
BPAGE    = $035B        ; BLIT : page source
BOPT     = $035C        ; BLIT : mode ; AREAFILL : commande
TXLEN    = $035D        ; TEXT : longueur de la chaîne
TXPTR    = $035E        ; TEXT : adresse de la chaîne (2 octets)
KPTR     = $FC          ; pointeur de travail (page zéro, partagé avec le KERNAL)
; circuit de copie de rectangle (sprites)
BLSRC    = IO+$C0       ; source (3 octets)
BLMODE   = IO+$C3       ; bit 0 mémoire étendue, 1 transparence, 2 miroir h, 3 miroir v
BLPAS    = IO+$C4       ; largeur d'une ligne de la source (2 octets)
BLL      = IO+$C6       ; largeur (2 octets)
BLH      = IO+$C8       ; hauteur (2 octets)
BLX      = IO+$CA       ; x de destination (2 octets, signé)
BLY      = IO+$CC       ; y de destination (2 octets, signé)
BLCLE    = IO+$CE       ; couleur transparente
BLCMD    = IO+$CF       ; 1 : copier
; circuit des polygones
POLX     = IO+$D0       ; x du sommet (2 octets, signé)
POLYY    = IO+$D2       ; y du sommet (2 octets, signé)
POLCMD   = IO+$D4       ; 1 ajouter, 2 remplir, 3 contour, 4 vider
POLCOUL  = IO+$D5       ; couleur
; circuit du texte au pixel près
TXX      = IO+$E0       ; x (2 octets, signé ; avance après chaque caractère)
TXY      = IO+$E2       ; y (2 octets, signé)
TXENC    = IO+$E4       ; encre
TXFOND   = IO+$E5       ; fond
TXMODE   = IO+$E6       ; bit 0 : sans fond
TXTAI    = IO+$E7       ; taille (1 à 8)
TXCAR    = IO+$E8       ; écrire un caractère
; transitions entre pages
WPVERS   = IO+$E9       ; page à montrer
WPEFFET  = IO+$EA       ; effet (0-7)
WPDUREE  = IO+$EB       ; durée en images (2 octets)
WPCMD    = IO+$ED       ; 1 : lancer ; lecture : 1 pendant la transition
; souris
SOURX    = IO+$F8       ; x (2 octets)
SOURY    = IO+$FA       ; y
SOURB    = IO+$FB       ; boutons
; dégradé de palette
RPDE     = IO+$F0       ; première couleur
RPA      = IO+$F1       ; dernière couleur
RPC1     = IO+$F2       ; rouge, vert, bleu de départ
RPC2     = IO+$F5       ; rouge, vert, bleu d'arrivée
RPCMD    = IO+$FF       ; 1 : faire le dégradé

	* = $EA00

;------------------------------------------------------------
; Aiguillage des instructions ajoutées (jetons $CC à $E8)
;------------------------------------------------------------
NXSTM = 29
XSTDSP:
	.word XCLS-1, XPSET-1, XLINE-1, XBOX-1, XCIRCLE-1, XPALETTE-1
	.word XPAGE-1, XCOPY-1, XBANK-1, XCOLOR-1, XLOCATE-1
	.word XSNERR-1, XSNERR-1                ; VBL et POINT ne sont pas des instructions
	.word XSOUND-1, XENVELOPE-1, XWAVE-1, XVOLUME-1, XSAMPLE-1   ; src/son.s
	.word XSHOW-1, XROTATE-1, XFADE-1
	.word XBLIT-1, XAREAFILL-1, XAREA-1, XTEXT-1
	.word XRAMP-1, XWIPE-1, XPAINT-1
	.word XSNERR-1                          ; MOUSE est une fonction
XDERNIER = $E8                              ; dernier jeton

; appelé par NEWSTT : A = jeton - ENDTK, C = 1
XSTMT:
	SBC #GOTK-ENDTK+1
	CMP #NXSTM
	BCS XSNERR
	ASL A
	TAY
	LDA XSTDSP+1,Y
	PHA
	LDA XSTDSP,Y
	PHA
	JMP CHRGET
XSNERR:
	JMP SNERR

; appelé par EVAL pour un jeton ajouté utilisé comme fonction
XFONC:
	CMP #MOUSETK
	BNE XFN1
	JMP XMOUSE
XFN1:
	CMP #POINTK
	BNE XSNERR
	JMP XPOINT
MOUSETK = $E8

;------------------------------------------------------------
; Seconde table des mots-clés (jetons $CC et suivants), même format
; que RESLST : dernier caractère avec le bit 7 à 1, 0 à la fin.
; Les instructions d'abord, dans l'ordre de XSTDSP.
;------------------------------------------------------------
XRESLST:
	.shift "CLS"            ; $CC
	.shift "PSET"           ; $CD
	.shift "LINE"           ; $CE
	.shift "BOX"            ; $CF
	.shift "CIRCLE"         ; $D0
	.shift "PALETTE"        ; $D1
	.shift "PAGE"           ; $D2
	.shift "COPY"           ; $D3
	.shift "BANK"           ; $D4
	.shift "COLOR"          ; $D5
	.shift "LOCATE"         ; $D6
	.shift "VBL"            ; $D7
	.shift "POINT"          ; $D8
	.shift "SOUND"          ; $D9
	.shift "ENVELOPE"       ; $DA
	.shift "WAVE"           ; $DB
	.shift "VOLUME"         ; $DC
	.shift "SAMPLE"         ; $DD
	.shift "SHOW"           ; $DE
	.shift "ROTATE"         ; $DF
	.shift "FADE"           ; $E0
	.shift "BLIT"           ; $E1
	.shift "AREAFILL"       ; $E2 (avant AREA, qui en est le début)
	.shift "AREA"           ; $E3
	.shift "TEXT"           ; $E4
	.shift "RAMP"           ; $E5
	.shift "WIPE"           ; $E6
	.shift "PAINT"          ; $E7
	.shift "MOUSE"          ; $E8
	.byte 0

; CRUNCH a parcouru RESLST sans rien trouver : X = début du mot,
; COUNT = nombre de mots déjà essayés (76), BUFPTR = position de sortie.
XCRUNCH:
	LDY #0
XCR1:
	LDA $0200,X
	JSR UPCASE
	SEC
	SBC XRESLST,Y
	BEQ XCR2
	CMP #128
	BNE XCR3
	ORA COUNT               ; dernier caractère : jeton = $80 + COUNT
	JMP GETBPT
XCR2:
	INY
	INX
	BNE XCR1
XCR3:
	LDX TXTPTR              ; mot suivant
	INC COUNT
XCR4:
	INY
	LDA XRESLST-1,Y
	BPL XCR4
	LDA XRESLST,Y
	BNE XCR1
	LDA $0200,X             ; pas un mot-clé : garder le caractère
	JSR UPCASE
	JMP GETBPT

; LIST : écrit le mot du jeton A (>= $CC), Y = position dans la ligne
; LIST : un jeton (ou une lettre accentuée, codée à partir de $80).
; Après REM, tout est écrit tel quel jusqu'au bout de la ligne.
XLSTOK:
	BIT REMLST
	BMI XLSTR
	CMP #REMTK
	BNE XLSTK1
	DEC REMLST              ; 0 -> $FF : REM vu sur cette ligne
XLSTK1:
	CMP #CLSTK
	BCS XLIST
	JMP QPLOP1
XLSTR:
	JMP PLOOP
XLINPRT:                        ; début de ligne : pas encore de REM
	PHA
	LDA #0
	STA REMLST
	PLA
	JMP LINPRT

XLIST:
	CMP #XDERNIER+1
	BCS XLST5               ; jeton inconnu
	SEC
	SBC #CLSTK-1
	TAX
	STY LSTPNT
	LDY #255
XLST1:
	DEX
	BEQ XLST3
XLST2:
	INY
	LDA XRESLST,Y
	BPL XLST2
	BMI XLST1
XLST3:
	INY
	LDA XRESLST,Y
	BMI XLST4
	JSR OUTDO
	BNE XLST3
XLST4:
	JMP PRIT4
XLST5:
	LDA #'?'
	JMP PLOOP

;------------------------------------------------------------
; Lecture des arguments
;------------------------------------------------------------
; entier signé : A = octet bas, Y = octet haut
ARGENT:
	JSR FRMNUM
	JSR AYINT
	LDA FACLO
	LDY FACMO
	RTS
; coordonnée : entier de -8192 à 8191
ARGCOORD:
	JSR ARGENT
	PHA
	TYA
	CLC
	ADC #$20
	CMP #$40
	BCS ARGERR
	PLA
	RTS
ARGERR:
	JMP FCERR               ; ?ILLEGAL QUANTITY ERROR
VCOORD:
	JSR CHKCOM
	JMP ARGCOORD
; quatre coordonnées -> GX1 GY1 GX2 GY2
LIRE4:
	JSR ARGCOORD
	STA GX1
	STY GX1+1
	JSR VCOORD
	STA GY1
	STY GY1+1
	JSR VCOORD
	STA GX2
	STY GX2+1
	JSR VCOORD
	STA GY2
	STY GY2+1
	RTS
; numéro de page 0-3 -> X
ARGPAGE:
	JSR GETBYT
	CPX #4
	BCS ARGERR
	RTS

;------------------------------------------------------------
; CLS [fond]
;------------------------------------------------------------
XCLS:
	BEQ XCLS1
	JSR GETBYT
	STX CONFOND
XCLS1:
	LDA #147
	JMP KCHROUT

;------------------------------------------------------------
; PSET x,y,couleur
;------------------------------------------------------------
XPSET:
	JSR ARGCOORD
	STA GX
	STY GX+1
	JSR VCOORD
	STA GY
	STY GY+1
	JSR COMBYT
	STX GCOUL
	JMP GPLOT

;------------------------------------------------------------
; LINE x1,y1,x2,y2,couleur
;------------------------------------------------------------
XLINE:
	JSR LIRE4
	JSR COMBYT
	STX GCOUL
	JMP GLINE

;------------------------------------------------------------
; BOX x1,y1,x2,y2,couleur[,plein]
;------------------------------------------------------------
XBOX:
	JSR LIRE4
	JSR COMBYT
	STX GCOUL
	LDA #0
	STA GPLEIN
	JSR CHRGOT
	CMP #','
	BNE XBOX1
	JSR COMBYT
	STX GPLEIN
XBOX1:
	JMP GBOX

;------------------------------------------------------------
; CIRCLE x,y,rayon,couleur[,plein]   (plein : 0 contour, autre disque)
;------------------------------------------------------------
XCIRCLE:
	JSR ARGCOORD
	STA GCX
	STY GCX+1
	JSR VCOORD
	STA GCY
	STY GCY+1
	JSR VCOORD
	STA GR
	STY GR+1
	TYA
	BPL XCIR1
	JMP ARGERR              ; rayon négatif
XCIR1:
	JSR COMBYT
	STX GCOUL
	LDA #0
	STA GPLEIN
	JSR CHRGOT
	CMP #','
	BNE XCIR2
	JSR COMBYT
	STX GPLEIN
XCIR2:
	JMP GCERCLE

;------------------------------------------------------------
; PALETTE numéro,rouge,vert,bleu   (0-255 chacun)
;------------------------------------------------------------
XPALETTE:
	JSR GETBYT
	STX PALIDX
	JSR COMBYT
	STX PALDON
	JSR COMBYT
	STX PALDON
	JSR COMBYT
	STX PALDON
	RTS

;------------------------------------------------------------
; ROTATE premier,dernier[,pas] : fait tourner les couleurs premier à
; dernier de la palette (cycle de palette). Avec pas > 0, chaque couleur
; avance de « pas » numéros vers « dernier » (celles qui dépassent
; reviennent au début) ; avec pas < 0, elles reculent. Pas : 1 par défaut.
; Fait par le circuit de copie (commande 8), en 3 cycles par couleur.
;------------------------------------------------------------
XROTATE:
	JSR GETBYT
	STX DMADST
	JSR COMBYT
	STX DMASRC
	LDA #0
	STA DMADST+1
	STA DMADST+2
	STA DMASRC+1
	STA DMASRC+2
	STA DMALEN+2
	JSR CHRGOT
	CMP #','
	BEQ XROT1
	LDA #1                  ; pas par défaut
	LDY #0
	BEQ XROT2
XROT1:
	JSR VCOORD              ; pas signé (-8192 à 8191) : A bas, Y haut
XROT2:
	STA DMALEN
	STY DMALEN+1
	LDA #8
	STA DMACMD
	RTS

;------------------------------------------------------------
; FADE adresse,t : fondu entre deux palettes rangées en mémoire étendue,
; la palette A à « adresse » et la palette B juste après (adresse + 768),
; 768 octets chacune (rouge, vert, bleu des couleurs 0 à 255).
; t = 0 donne A, t = 255 donne B, entre les deux un mélange.
; Fait par le circuit de copie (commande 9), en 2 cycles par octet.
;------------------------------------------------------------
XFADE:
	JSR ARG24
	LDA FACLO
	STA DMASRC
	LDA FACMO
	STA DMASRC+1
	LDA FACMOH
	STA DMASRC+2
	JSR COMBYT
	STX DMAVAL
	LDA #0
	STA DMADST
	STA DMADST+1
	STA DMADST+2
	STA DMALEN
	STA DMALEN+2
	LDA #3                  ; 768 octets = $000300
	STA DMALEN+1
	LDA #9
	STA DMACMD
	RTS

;------------------------------------------------------------
; BLIT page,sx,sy,l,h,x,y[,transparente[,miroir]]
; Copie le rectangle l × h dont le coin est (sx,sy) sur la page source
; vers (x,y) sur la page de dessin. Avec « transparente », les pixels de
; cette couleur ne sont pas copiés ; miroir : 1 horizontal, 2 vertical,
; 3 les deux. Fait par le circuit de copie de rectangle.
;------------------------------------------------------------
XBLIT:
	JSR ARGPAGE
	STX BPAGE
	JSR VCOORD              ; sx
	STA GX
	STY GX+1
	JSR VCOORD              ; sy
	STA GY
	STY GY+1
	LDA VPAGEDES            ; adresse de (sx,sy) sur la page source
	PHA
	LDA BPAGE
	STA VPAGEDES
	JSR GADR
	PLA
	STA VPAGEDES
	LDA KT0
	STA BLSRC
	LDA KT1
	STA BLSRC+1
	LDA KT2
	STA BLSRC+2
	JSR VCOORD              ; largeur
	STA BLL
	STY BLL+1
	JSR VCOORD              ; hauteur
	STA BLH
	STY BLH+1
	JSR VCOORD              ; x de destination
	STA BLX
	STY BLX+1
	JSR VCOORD              ; y de destination
	STA BLY
	STY BLY+1
	LDA #<320
	STA BLPAS
	LDA #>320
	STA BLPAS+1
	LDA #0
	STA BOPT
	JSR CHRGOT
	CMP #','
	BNE XBL1
	JSR COMBYT              ; couleur transparente
	STX BLCLE
	LDA #2
	STA BOPT
	JSR CHRGOT
	CMP #','
	BNE XBL1
	JSR COMBYT              ; miroir 0-3
	TXA
	AND #3
	ASL A
	ASL A
	ORA BOPT
	STA BOPT
XBL1:
	LDA BOPT
	STA BLMODE
	LDA #1
	STA BLCMD
	RTS

;------------------------------------------------------------
; AREA x,y : ajoute un sommet au polygone en cours (256 au plus)
; AREAFILL couleur[,contour] : remplit le polygone (contour 1 : trace
; seulement son contour), puis vide la liste des sommets
;------------------------------------------------------------
XAREA:
	JSR ARGCOORD
	STA POLX
	STY POLX+1
	JSR VCOORD
	STA POLYY
	STY POLYY+1
	LDA #1
	STA POLCMD
	RTS
XAREAFILL:
	JSR GETBYT
	STX POLCOUL
	LDA #2                  ; remplir
	STA BOPT
	JSR CHRGOT
	CMP #','
	BNE XAF1
	JSR COMBYT
	TXA
	BEQ XAF1
	LDA #3                  ; contour
	STA BOPT
XAF1:
	LDA BOPT
	STA POLCMD
	RTS

;------------------------------------------------------------
; TEXT x,y,chaîne,encre[,taille[,fond]]
; Écrit la chaîne au pixel près, agrandie « taille » fois (1 à 8) ;
; sans fond, sauf si « fond » est donné. Ne déplace pas le curseur.
;------------------------------------------------------------
XTEXT:
	JSR ARGCOORD
	STA TXX
	STY TXX+1
	JSR VCOORD
	STA TXY
	STY TXY+1
	JSR CHKCOM
	JSR FRMEVL
	JSR FRESTR              ; A = longueur, INDEX = adresse
	STA TXLEN
	LDA INDEX
	STA TXPTR
	LDA INDEX+1
	STA TXPTR+1
	JSR COMBYT              ; encre
	STX TXENC
	LDA #1                  ; par défaut : taille 1, sans fond
	STA TXTAI
	STA TXMODE
	JSR CHRGOT
	CMP #','
	BNE XTX1
	JSR COMBYT              ; taille
	TXA
	BEQ XTXERR
	CPX #9
	BCS XTXERR
	STX TXTAI
	JSR CHRGOT
	CMP #','
	BNE XTX1
	JSR COMBYT              ; fond
	STX TXFOND
	LDA #0
	STA TXMODE
XTX1:
	LDA TXPTR
	STA KPTR
	LDA TXPTR+1
	STA KPTR+1
	LDY #0
XTX2:
	CPY TXLEN
	BEQ XTX3
	LDA (KPTR),Y
	STA TXCAR
	INY
	BNE XTX2
XTX3:
	RTS
XTXERR:
	JMP FCERR

;------------------------------------------------------------
; RAMP première,dernière,r1,v1,b1,r2,v2,b2 : dégradé de palette
;------------------------------------------------------------
XRAMP:
	JSR GETBYT
	STX RPDE
	JSR COMBYT
	STX RPA
	LDA #0
	STA $037C               ; compteur (GETBYT abîme Y)
XRP1:
	JSR COMBYT              ; r1, v1, b1, r2, v2, b2 se suivent
	TXA
	LDY $037C
	STA RPC1,Y
	INY
	STY $037C
	CPY #6
	BNE XRP1
	LDA #1
	STA RPCMD
	RTS

;------------------------------------------------------------
; WIPE page,effet,durée : montre peu à peu la page à la place de la page
; affichée, en « durée » images (50 par seconde) ; le programme continue
; pendant ce temps. Effets : 0 fondu par pixels, 1 volet vers la droite,
; 2 volet vers le bas, 3 iris, 4 stores, 5 damier, 6 rideau, 7 coulure.
;------------------------------------------------------------
XWIPE:
	JSR ARGPAGE
	STX WPVERS
	JSR COMBYT
	CPX #8
	BCS XWPERR
	STX WPEFFET
	JSR VCOORD              ; durée (0 à 8191)
	CPY #$80
	BCS XWPERR
	STA WPDUREE
	STY WPDUREE+1
	LDA #1
	STA WPCMD
	RTS
XWPERR:
	JMP FCERR

;------------------------------------------------------------
; PAINT x,y,couleur : remplit la zone de même couleur autour de (x,y)
;------------------------------------------------------------
XPAINT:
	JSR ARGCOORD
	STA POLX
	STY POLX+1
	JSR VCOORD
	STA POLYY
	STY POLYY+1
	JSR COMBYT
	STX POLCOUL
	LDA #5
	STA POLCMD
	RTS

;------------------------------------------------------------
; MOUSE(n) : 0 x de la souris (0-319), 1 y (0-199), 2 boutons
; (1 gauche ou doigt, 2 droit, 4 milieu)
;------------------------------------------------------------
XMOUSE:
	JSR CHRGET
	JSR CHKOPN
	JSR GETBYT
	JSR CHKCLS
	CPX #3
	BCS XWPERR
	CPX #0
	BNE XMS1
	LDA SOURX+1             ; x sur 16 bits
	LDY SOURX
	JMP GIVAYF
XMS1:
	CPX #1
	BNE XMS2
	LDY SOURY
	JMP SNGFLT
XMS2:
	LDY SOURB
	JMP SNGFLT

;------------------------------------------------------------
; PAGE vue[,dessin]
;------------------------------------------------------------
XPAGE:
	JSR ARGPAGE
	STX VPAGEVUE
	JSR CHRGOT
	CMP #','
	BNE XPAGE1
	JSR CHKCOM
	JSR ARGPAGE
	STX VPAGEDES
XPAGE1:
	RTS

;------------------------------------------------------------
; COPY source,destination   (pages 0-3, par le circuit de copie)
;------------------------------------------------------------
XCOPY:
	JSR ARGPAGE
	STX GK
	JSR CHKCOM
	JSR ARGPAGE
	LDA PBASE0,X
	STA DMADST
	LDA PBASE1,X
	STA DMADST+1
	LDA PBASE2,X
	STA DMADST+2
	LDX GK
	LDA PBASE0,X
	STA DMASRC
	LDA PBASE1,X
	STA DMASRC+1
	LDA PBASE2,X
	STA DMASRC+2
	LDA #$00                ; 64 000 octets = $00FA00
	STA DMALEN
	LDA #$FA
	STA DMALEN+1
	LDA #$00
	STA DMALEN+2
	LDA #2
	STA DMACMD
	RTS

;------------------------------------------------------------
; BANK n   (banque de mémoire étendue visible en $8000-$9FFF)
;------------------------------------------------------------
XBANK:
	JSR GETBYT
	STX BANQUE
	RTS

;------------------------------------------------------------
; COLOR encre[,fond]   (couleurs du texte)
;------------------------------------------------------------
XCOLOR:
	JSR GETBYT
	STX CONENC
	JSR CHRGOT
	CMP #','
	BNE XCOL1
	JSR COMBYT
	STX CONFOND
	JSR CHRGOT              ; troisième nombre : 1 = texte sans fond
	CMP #','
	BNE XCOL1
	JSR COMBYT
	LDA CONCTRL
	AND #$FB
	CPX #0
	BEQ XCOL0
	ORA #4
XCOL0:
	STA CONCTRL
XCOL1:
	RTS

;------------------------------------------------------------
; SHOW n[,page[,palette]] : affiche l'image n (0-31) rangée en mémoire
; étendue à l'adresse n × 65536 : 768 octets de palette (rouge, vert,
; bleu), puis 64 000 pixels. palette 0 : garder la palette actuelle.
;------------------------------------------------------------
XSHERR:
	JMP FCERR
XSHOW:
	JSR GETBYT
	CPX #32
	BCS XSHERR
	STX GK
	LDA VPAGEDES
	STA GTMP
	LDA #1
	STA GPLEIN
	JSR CHRGOT
	CMP #','
	BNE XSH1
	JSR CHKCOM
	JSR ARGPAGE
	STX GTMP
	JSR CHRGOT
	CMP #','
	BNE XSH1
	JSR COMBYT
	STX GPLEIN
XSH1:
	LDA #0                  ; n × $10000 -> KT1 (milieu), KT2 (haut)
	STA KT1
	LDA GK
	STA KT2
	LDA #0
	STA DMASRC
	STA DMALEN+2
	LDA GPLEIN
	BEQ XSH2
	LDA KT1                 ; palette : 768 octets vers les couleurs 0-255
	STA DMASRC+1
	LDA KT2
	STA DMASRC+2
	LDA #0
	STA DMADST
	STA DMADST+1
	STA DMADST+2
	STA DMALEN
	LDA #3
	STA DMALEN+1
	LDA #7
	STA DMACMD
XSH2:
	CLC                     ; pixels : 64 000 octets vers la page
	LDA KT1
	ADC #3
	STA DMASRC+1
	LDA KT2
	ADC #0
	STA DMASRC+2
	LDX GTMP
	LDA PBASE0,X
	STA DMADST
	LDA PBASE1,X
	STA DMADST+1
	LDA PBASE2,X
	STA DMADST+2
	LDA #$00
	STA DMALEN
	LDA #$FA
	STA DMALEN+1
	LDA #$00
	STA DMALEN+2
	LDA #3
	STA DMACMD
	RTS

;------------------------------------------------------------
; LOCATE colonne,rangée   (0-39, 0-19)
;------------------------------------------------------------
XLOCATE:
	JSR GETBYT
	CPX #40
	BCS ARGER2
	STX CONCOL
	STX TRMPOS
	JSR COMBYT
	CPX #20
	BCS ARGER2
	STX CONROW
	RTS
ARGER2:
	JMP FCERR

;------------------------------------------------------------
; WAIT VBL : attend le début de l'image suivante (50 par seconde)
;------------------------------------------------------------
KWAITVBL:
	LDA KIMAGE
KWV1:
	WAI
	CMP KIMAGE
	BEQ KWV1
	RTS

;------------------------------------------------------------
; POINT(x,y) : couleur du pixel, -1 hors de l'écran
;------------------------------------------------------------
XPOINT:
	JSR CHRGET
	JSR CHKOPN
	JSR ARGENT
	STA GX
	STY GX+1
	JSR CHKCOM
	JSR ARGENT
	STA GY
	STY GY+1
	JSR CHKCLS
	JSR GLIRE
	BCS XPT1
	TAY
	JMP SNGFLT
XPT1:
	LDA #$FF
	TAY
	JMP GIVAYF

;============================================================
; Routines de dessin
;============================================================

; C = 0 si (GX,GY) est dans l'écran
GDEDANS:
	LDA GY+1
	BNE GOUT
	LDA GY
	CMP #200
	BCS GOUT
	LDA GX+1
	BEQ GIN
	CMP #1
	BNE GOUT
	LDA GX
	CMP #64
	BCS GOUT
GIN:
	CLC
	RTS
GOUT:
	SEC
	RTS

; adresse du pixel (GX,GY) sur la page de dessin :
; page × 65536 + GY × 320 + GX, dans KT0-KT2 et dans les registres VADR
GADR:
	LDA GY                  ; (GY & 3) × 64
	AND #3
	LSR A
	ROR A
	ROR A
	STA KT0
	LDA GY                  ; GY + GY/4 (octet du milieu de GY × 320)
	LSR A
	LSR A
	CLC
	ADC GY
	STA KT1
	LDA #0
	ROL A
	STA KT2
	CLC                     ; + GX
	LDA KT0
	ADC GX
	STA KT0
	LDA KT1
	ADC GX+1
	STA KT1
	BCC GADR1
	INC KT2
GADR1:
	LDX VPAGEDES            ; + début de la page
	CLC
	LDA KT0
	ADC PBASE0,X
	STA KT0
	STA VADR0
	LDA KT1
	ADC PBASE1,X
	STA KT1
	STA VADR0+1
	LDA KT2
	ADC PBASE2,X
	STA KT2
	STA VADR0+2
	RTS
PBASE0:	.byte $00, $00, $00, $00   ; 0, $10000, $20000, $30000
PBASE1:	.byte $00, $00, $00, $00
PBASE2:	.byte $00, $01, $02, $03

; pixel (GX,GY) en GCOUL
GPLOT:
	JSR GDEDANS
	BCS GPRTS
	JSR GADR
	LDA GCOUL
	STA VDONNEE
GPRTS:
	RTS

; couleur du pixel (GX,GY) dans A ; C = 1 si hors de l'écran
GLIRE:
	JSR GDEDANS
	BCS GLIR1
	JSR GADR
	LDA VDONNEE
	CLC
	RTS
GLIR1:
	LDA #0
	RTS

;------------------------------------------------------------
; GLINE : segment (GX1,GY1)-(GX2,GY2), algorithme de Bresenham
;------------------------------------------------------------
GLINE:
	LDA GY1                 ; segment horizontal : circuit de remplissage
	CMP GY2
	BNE GLN1
	LDA GY1+1
	CMP GY2+1
	BNE GLN1
	LDX #7
GLN0:
	LDA GX1,X
	STA BX1,X
	DEX
	BPL GLN0
	JMP GBOXP
GLN1:
	SEC                     ; dx = |x2 - x1|, sx = signe
	LDA GX2
	SBC GX1
	STA GDX
	LDA GX2+1
	SBC GX1+1
	STA GDX+1
	BMI GL1
	LDA #1
	STA GSX
	JMP GL2
GL1:
	LDA #$FF
	STA GSX
	SEC
	LDA #0
	SBC GDX
	STA GDX
	LDA #0
	SBC GDX+1
	STA GDX+1
GL2:
	SEC                     ; dy = -|y2 - y1|, sy = signe
	LDA GY2
	SBC GY1
	STA GDY
	LDA GY2+1
	SBC GY1+1
	STA GDY+1
	BMI GL3
	LDA #1
	STA GSY
	SEC
	LDA #0
	SBC GDY
	STA GDY
	LDA #0
	SBC GDY+1
	STA GDY+1
	JMP GL4
GL3:
	LDA #$FF
	STA GSY
GL4:
	CLC                     ; err = dx + dy
	LDA GDX
	ADC GDY
	STA GERR
	LDA GDX+1
	ADC GDY+1
	STA GERR+1
	LDA GX1                 ; point de départ
	STA GX
	LDA GX1+1
	STA GX+1
	LDA GY1
	STA GY
	LDA GY1+1
	STA GY+1
GLBOU:
	JSR GPLOT
	LDA GX                  ; arrivé ?
	CMP GX2
	BNE GL5
	LDA GX+1
	CMP GX2+1
	BNE GL5
	LDA GY
	CMP GY2
	BNE GL5
	LDA GY+1
	CMP GY2+1
	BNE GL5
	RTS
GL5:
	LDA GERR                ; e2 = 2 × err
	ASL A
	STA GE2
	LDA GERR+1
	ROL A
	STA GE2+1
	SEC                     ; si e2 >= dy : err += dy, x += sx
	LDA GE2
	SBC GDY
	LDA GE2+1
	SBC GDY+1
	BVC GL6
	EOR #$80
GL6:
	BMI GL8
	CLC
	LDA GERR
	ADC GDY
	STA GERR
	LDA GERR+1
	ADC GDY+1
	STA GERR+1
	LDA GSX
	BMI GL7
	INC GX
	BNE GL8
	INC GX+1
	JMP GL8
GL7:
	LDA GX
	BNE GL7A
	DEC GX+1
GL7A:
	DEC GX
GL8:
	SEC                     ; si e2 <= dx : err += dx, y += sy
	LDA GDX
	SBC GE2
	LDA GDX+1
	SBC GE2+1
	BVC GL9
	EOR #$80
GL9:
	BPL GL9A
	JMP GLBOU
GL9A:
	CLC
	LDA GERR
	ADC GDX
	STA GERR
	LDA GERR+1
	ADC GDX+1
	STA GERR+1
	LDA GSY
	BMI GL10
	INC GY
	BNE GL9B
	INC GY+1
GL9B:
	JMP GLBOU
GL10:
	LDA GY
	BNE GL10A
	DEC GY+1
GL10A:
	DEC GY
	JMP GLBOU

;------------------------------------------------------------
; GBOX : rectangle (GX1,GY1)-(GX2,GY2)
;------------------------------------------------------------
GBOX:
	LDX #7
GB0:
	LDA GX1,X
	STA BX1,X
	STA OX1,X
	DEX
	BPL GB0
	LDA GPLEIN
	BNE GBOXP
	LDA #0                  ; contour : quatre segments
	STA GK
GBL:
	LDY #0
GBL1:
	LDX GK
	LDA SEGS,X
	TAX
	LDA OX1,X
	STA GX1,Y
	LDA OX1+1,X
	STA GX1+1,Y
	INC GK
	INY
	INY
	CPY #8
	BNE GBL1
	JSR GLINE
	LDA GK
	CMP #16
	BNE GBL
	RTS
SEGS:	.byte 0,2,4,2, 4,2,4,6, 4,6,0,6, 0,6,0,2
GBRT0:
	RTS

; rectangle plein : une ligne du circuit de remplissage par rangée
GBOXP:
	LDX #0                  ; mettre x et y dans l'ordre
	JSR ORDONNER
	LDX #2
	JSR ORDONNER
	LDA BX2+1               ; entièrement hors de l'écran ?
	BMI GBRT0
	LDA BY2+1
	BMI GBRT0
	LDA BY1+1
	BMI GBY1
	BNE GBRT0
	LDA BY1
	CMP #200
	BCS GBRT0
GBY1:
	LDA BX1+1
	BMI GBP0
	BEQ GBP0
	CMP #1
	BNE GBRT0
	LDA BX1
	CMP #64
	BCS GBRT0
GBP0:
	LDX #0                  ; ramener dans l'écran
	JSR CLIPX
	LDX #4
	JSR CLIPX
	LDX #2
	JSR CLIPY
	LDX #6
	JSR CLIPY
	SEC                     ; longueur = x2 - x1 + 1
	LDA BX2
	SBC BX1
	STA GLEN
	LDA BX2+1
	SBC BX1+1
	STA GLEN+1
	INC GLEN
	BNE GBP1
	INC GLEN+1
GBP1:
	LDA BY1
	STA GYL
GBP2:
	LDA BX1
	STA GX
	LDA BX1+1
	STA GX+1
	LDA GYL
	STA GY
	LDA #0
	STA GY+1
	JSR GADR
	LDA KT0
	STA DMADST
	LDA KT1
	STA DMADST+1
	LDA KT2
	STA DMADST+2
	LDA GLEN
	STA DMALEN
	LDA GLEN+1
	STA DMALEN+1
	LDA #0
	STA DMALEN+2
	LDA GCOUL
	STA DMAVAL
	LDA #1
	STA DMACMD
	LDA GYL
	CMP BY2
	BEQ GBRTS
	INC GYL
	JMP GBP2
GBRTS:
	RTS

; échange BX1+X et BX2+X si BX1+X > BX2+X (signé)
ORDONNER:
	SEC
	LDA BX2,X
	SBC BX1,X
	LDA BX2+1,X
	SBC BX1+1,X
	BVC ORD1
	EOR #$80
ORD1:
	BPL ORD2
	LDA BX1,X
	LDY BX2,X
	STA BX2,X
	TYA
	STA BX1,X
	LDA BX1+1,X
	LDY BX2+1,X
	STA BX2+1,X
	TYA
	STA BX1+1,X
ORD2:
	RTS

; borne BX1+X dans 0-319
CLIPX:
	LDA BX1+1,X
	BMI CLZ
	BEQ CLRTS
	CMP #1
	BNE CLMX
	LDA BX1,X
	CMP #64
	BCC CLRTS
CLMX:
	LDA #<319
	STA BX1,X
	LDA #>319
	STA BX1+1,X
	RTS
CLZ:
	LDA #0
	STA BX1,X
	STA BX1+1,X
CLRTS:
	RTS
; borne BX1+X dans 0-199
CLIPY:
	LDA BX1+1,X
	BMI CLZ
	BNE CLMY
	LDA BX1,X
	CMP #200
	BCC CLRTS
CLMY:
	LDA #199
	STA BX1,X
	LDA #0
	STA BX1+1,X
	RTS

;------------------------------------------------------------
; GCERCLE : cercle de centre (GCX,GCY) et de rayon GR
; (algorithme du point milieu, huit points symétriques)
; Les pixels sont carrés (320 × 200 en 16/10) : le cercle est rond.
;------------------------------------------------------------
GCERCLE:
	LDA GR+1                ; rayon négatif : rien ; rayon 0 : le centre seul
	BMI GCRTS
	ORA GR
	BNE GCR1
	LDA GCX
	STA GX
	LDA GCX+1
	STA GX+1
	LDA GCY
	STA GY
	LDA GCY+1
	STA GY+1
	JMP GPLOT
GCRTS:
	RTS
GCR1:
	LDA GR                  ; x = r, y = 0, err = 1 - r
	STA CXV
	LDA GR+1
	STA CXV+1
	LDA #0
	STA CYV
	STA CYV+1
	SEC
	LDA #1
	SBC GR
	STA GERR
	LDA #0
	SBC GR+1
	STA GERR+1
GCL:
	LDA CXV+1               ; tant que x >= y
	CMP CYV+1
	BCC GCFIN
	BNE GC1
	LDA CXV
	CMP CYV
	BCC GCFIN
GC1:
	JSR PLOT8
	INC CYV                 ; y = y + 1
	BNE GC2
	INC CYV+1
GC2:
	LDA GERR+1
	BPL GC3
	LDA CYV                 ; err < 0 : err += 2y + 1
	ASL A
	STA CT0
	LDA CYV+1
	ROL A
	STA CT1
	SEC
	LDA GERR
	ADC CT0
	STA GERR
	LDA GERR+1
	ADC CT1
	STA GERR+1
	JMP GCL
GC3:
	LDA CXV                 ; sinon x = x - 1 ; err += 2(y - x) + 1
	BNE GC4
	DEC CXV+1
GC4:
	DEC CXV
	SEC
	LDA CYV
	SBC CXV
	STA CT0
	LDA CYV+1
	SBC CXV+1
	STA CT1
	ASL CT0
	ROL CT1
	SEC
	LDA GERR
	ADC CT0
	STA GERR
	LDA GERR+1
	ADC CT1
	STA GERR+1
	JMP GCL
GCFIN:
	RTS

PLOT8:
	SEC                     ; -x et -y
	LDA #0
	SBC CXV
	STA GV+2
	LDA #0
	SBC CXV+1
	STA GV+3
	SEC
	LDA #0
	SBC CYV
	STA GV+6
	LDA #0
	SBC CYV+1
	STA GV+7
	LDA GPLEIN              ; disque : quatre rangées au lieu de huit points
	BEQ P8P
	JMP PLOT8F
P8P:
	LDX #7
P8L:
	STX GK
	LDY COMBX,X
	CLC
	LDA GCX
	ADC GV,Y
	STA GX
	LDA GCX+1
	ADC GV+1,Y
	STA GX+1
	LDY COMBY,X
	CLC
	LDA GCY
	ADC GV,Y
	STA GY
	LDA GCY+1
	ADC GV+1,Y
	STA GY+1
	JSR GPLOT
	LDX GK
	DEX
	BPL P8L
	RTS
COMBX:	.byte 0,2,0,2,4,6,4,6
COMBY:	.byte 4,4,6,6,0,0,2,2

; disque : rangées GCY ± y de GCX - x à GCX + x, et GCY ± x de
; GCX - y à GCX + y, tracées par le circuit de remplissage (GBOXP)
PLOT8F:
	LDA #0
	STA GK
P8F1:
	LDX GK
	LDY FILDX,X
	SEC
	LDA GCX
	SBC GV,Y
	STA BX1
	LDA GCX+1
	SBC GV+1,Y
	STA BX1+1
	CLC
	LDA GCX
	ADC GV,Y
	STA BX2
	LDA GCX+1
	ADC GV+1,Y
	STA BX2+1
	LDY FILDY,X
	CLC
	LDA GCY
	ADC GV,Y
	STA BY1
	STA BY2
	LDA GCY+1
	ADC GV+1,Y
	STA BY1+1
	STA BY2+1
	JSR GBOXP
	INC GK
	LDA GK
	CMP #2                  ; les rangées GCY ± x ne changent qu'avec x :
	BNE P8F2                ; on ne les trace qu'au dernier pas de chaque x
	LDA GERR+1              ; err >= 0 : x va diminuer
	BPL P8F1
	LDA CYV                 ; ou dernier tour de la boucle (y >= x)
	CMP CXV
	LDA CYV+1
	SBC CXV+1
	BCS P8F1
	RTS
P8F2:
	CMP #4
	BNE P8F1
	RTS
FILDX:	.byte 0,0,4,4
FILDY:	.byte 4,6,0,2

