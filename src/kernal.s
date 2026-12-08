;============================================================
; REBOOT 65 — KERNAL
; Système d'entrée-sortie de la machine, écrit pour REBOOT 65.
; © 2026 ENTROPIE, licence MIT.
;
; Le BASIC (variante Commodore du BASIC Microsoft) appelle le
; KERNAL par une table de sauts placée en $FFC0, aux mêmes adresses
; que sur les Commodore : OPEN $FFC0, CLOSE $FFC3, CHKIN $FFC6,
; CHKOUT $FFC9, CLRCHN $FFCC, CHRIN $FFCF, CHROUT $FFD2,
; LOAD $FFD5, SAVE $FFD8, VERIFY $FFDB, SYS $FFDE, STOP $FFE1,
; GETIN $FFE4, CLALL $FFE7.
; Un programme en assembleur peut appeler ces mêmes adresses.
;
; Page zéro utilisée par le KERNAL : $8D-$8F (horloge TI),
; $96 (état ST), $C6 (colonne du curseur), $FB-$FE (temporaires).
; Page 3 : $0300-$03FF, variables du KERNAL.
;============================================================

; ---- registres des circuits ($FE00-$FEFF)
IO       = $FE00
BANQUE   = IO+$00       ; banque de mémoire étendue visible en $8000-$9FFF (0-255)
TRANCHE  = IO+$01       ; tranche de mémoire vidéo visible en $A000-$BFFF (0-31)
IRQETAT  = IO+$02       ; interruptions en attente (bit 0 : horloge 60 Hz, bit 1 : image 50 Hz)
IRQMASQ  = IO+$03       ; interruptions autorisées
CONOUT   = IO+$10       ; console : écrire un caractère
CONCOL   = IO+$11       ; console : colonne du curseur (0-39)
CONROW   = IO+$12       ; console : rangée du curseur (0-23)
CONENC   = IO+$13       ; console : couleur de l'encre (0-255)
CONFOND  = IO+$14       ; console : couleur du fond (0-255)
CONCTRL  = IO+$15       ; console : bit 0 curseur visible, bit 1 inverse
CONSAIS  = IO+$16       ; console : écrire 1 = saisir une ligne ; lire bit 7 = ligne prête
CONLIRE  = IO+$17       ; console : caractère suivant de la ligne saisie
CLAVIER  = IO+$20       ; clavier : touche suivante (0 si aucune)
CLAVNB   = IO+$21       ; clavier : nombre de touches en attente
CLAVSTOP = IO+$22       ; clavier : 1 si la touche STOP (Échap) a été pressée
CLAVVIDE = IO+$23       ; clavier : écrire pour vider le tampon
VPAGEVUE = IO+$30       ; vidéo : page affichée (0-2)
VPAGEDES = IO+$31       ; vidéo : page où dessine la console (0-2)
FICNOM   = IO+$40       ; fichiers : écrire le nom caractère par caractère (0 = effacer)
FICCMD   = IO+$41       ; fichiers : 1 charger, 2 enregistrer, 3 vérifier
FICDEB   = IO+$42       ; fichiers : adresse de début (2 octets)
FICFIN   = IO+$44       ; fichiers : adresse de fin + 1 (2 octets)
FICETAT  = IO+$46       ; fichiers : 0 bon, 1 introuvable, 2 différent, 3 erreur
FCANAL   = IO+$48       ; fichiers de données : numéro logique du canal
FCMD     = IO+$49       ; 1 lire, 2 écrire, 3 ajouter, 4 lire prg, 5 écrire prg, 8 fermer
FDONNEE  = IO+$4A       ; octet suivant (lecture ou écriture)
FETAT    = IO+$4B       ; 0 bon, 1 introuvable, 3 erreur, 64 fin du fichier

; ---- page zéro
TIHI     = $8D          ; horloge TI, octet haut (TI = 1/60 s)
TIMI     = $8E
TILO     = $8F
STATUS   = $96          ; variable ST du BASIC
KTMP     = $FB
KPTR     = $FC          ; et $FD

; ---- page 3
KMODE    = $0300        ; 0 : CHRIN doit demander une ligne ; 1 : ligne en cours de lecture
KIMAGE   = $0301        ; compteur d'images (augmente de 1 cinquante fois par seconde)
KNBF     = $0303        ; nombre de fichiers ouverts (0-10)
KLFT     = $0304        ; numéros logiques des fichiers ouverts (10 octets)
KDEVT    = $034A        ; périphérique de chaque fichier, bit 7 = écriture (10 octets)
KENTREE  = $0354        ; périphérique d'entrée (0 clavier, 8 fichiers)
KSORTIE  = $0355        ; périphérique de sortie (3 écran, 8 fichiers)
KLFIN    = $0356        ; fichier lu
KLFOUT   = $0357        ; fichier écrit
KFLF     = $0358        ; OPEN : numéro logique
KFDEV    = $0359        ; OPEN : périphérique
KFMODE   = $035A        ; OPEN : bit 0 écriture, bit 1 ajout, bit 2 programme

	* = $E300

;------------------------------------------------------------
; Démarrage
;------------------------------------------------------------
KRESET:
	SEI
	CLD
	LDX #$FF
	TXS
	LDA #0
	TAX
KRES1:
	STA $00,X               ; mémoire des pages 0, 2 et 3 à zéro
	STA $0200,X
	STA $0300,X
	INX
	BNE KRES1
	STA BANQUE
	STA TRANCHE
	STA VPAGEVUE
	STA VPAGEDES
	LDA #3
	STA KSORTIE             ; sortie : écran (entrée : clavier, 0)
	LDA #6                  ; fond bleu
	STA CONFOND
	LDA #14                 ; encre bleu clair
	STA CONENC
	LDA #147                ; effacer l'écran
	STA CONOUT
	STA CLAVVIDE
	JSR SINIT               ; réglages du son
	LDA #3
	STA IRQETAT             ; acquitter
	LDA #3
	STA IRQMASQ             ; horloge 60 Hz et images 50 Hz
	CLI
	JMP INIT                ; démarrage à froid du BASIC

;------------------------------------------------------------
; Interruptions
;------------------------------------------------------------
KIRQ:
	PHA
	PHX
	PHY
	TSX
	LDA $0104,X             ; registre d'état empilé
	AND #$10                ; BRK ?
	BNE KBRK
	LDA IRQETAT
	AND #1
	BEQ KIRQ2
	STA IRQETAT             ; acquitter l'horloge
	INC TILO                ; TI = TI + 1
	BNE KIRQ1
	INC TIMI
	BNE KIRQ1
	INC TIHI
KIRQ1:
	LDA TIHI                ; 24 heures : retour à zéro
	CMP #$4F
	BNE KIRQ2
	LDA TIMI
	CMP #$1A
	BNE KIRQ2
	LDA TILO
	CMP #$01
	BNE KIRQ2
	LDA #0
	STA TIHI
	STA TIMI
	STA TILO
KIRQ2:
	LDA IRQETAT
	AND #2
	BEQ KIRQ3
	STA IRQETAT             ; acquitter l'image
	INC KIMAGE
	JSR SIMAGE              ; durées des notes
KIRQ3:
	PLY
	PLX
	PLA
KNMI:
	RTI

; BRK : affiche l'adresse puis revient au BASIC
KBRK:
	LDA $0105,X             ; adresse empilée = adresse du BRK + 2
	SEC
	SBC #2
	STA KPTR
	LDA $0106,X
	SBC #0
	STA KPTR+1
	LDX #$FA
	TXS
	CLI
	LDA #0
	STA KMODE
	JSR CRDO
	LDA #<MSGBRK
	LDY #>MSGBRK
	JSR STROUT
	LDA KPTR+1
	JSR KHEX
	LDA KPTR
	JSR KHEX
	JSR CRDO
	JSR STKINI
	JMP READY

; affiche A en hexadécimal
KHEX:
	PHA
	LSR A
	LSR A
	LSR A
	LSR A
	JSR KHEX1
	PLA
	AND #$0F
KHEX1:
	CMP #10
	BCC KHEX2
	ADC #6
KHEX2:
	ADC #'0'
	JMP KCHROUT

;------------------------------------------------------------
; CHROUT ($FFD2) : écrit le caractère A. A, X, Y conservés.
;------------------------------------------------------------
KCHROUT:
	PHA
	LDA KSORTIE
	CMP #8
	BEQ KCHRF
	PLA
	STA CONOUT
	PHA
	LDA CONCOL
	STA TRMPOS              ; colonne lue par le BASIC (TAB, virgule)
	PLA
	CLC
	RTS
KCHRF:                          ; vers un fichier
	LDA KLFOUT
	STA FCANAL
	PLA
	STA FDONNEE
	CLC
	RTS

;------------------------------------------------------------
; CHRIN ($FFCF) : lit le caractère suivant de la ligne saisie.
; La première fois, la console laisse l'utilisateur taper et
; corriger sa ligne ; RETURN la termine. Renvoie 13 en fin de ligne.
; X et Y conservés.
;------------------------------------------------------------
KCHRIN:
	LDA KENTREE
	CMP #8
	BNE KCHRI0
	JMP KLITF               ; depuis un fichier
KCHRI0:
	LDA KMODE
	BNE KCHRI2
	LDA VPAGEDES            ; montrer la page où s'écrit le texte
	STA VPAGEVUE
	LDA #1
	STA CONSAIS             ; demander une ligne
KCHRI1:
	WAI                     ; attendre (l'horloge réveille 60 fois par seconde)
	LDA CONSAIS
	BPL KCHRI1
	LDA #1
	STA KMODE
KCHRI2:
	LDA CONLIRE
	CMP #13
	BNE KCHRI3
	LDA #0
	STA KMODE
	LDA #13
KCHRI3:
	CLC
	RTS

;------------------------------------------------------------
; GETIN ($FFE4) : touche suivante dans A, 0 si aucune.
;------------------------------------------------------------
KGETIN:
	LDA KENTREE
	CMP #8
	BEQ KLITF
	LDA CLAVIER
	CLC
	RTS

; lit l'octet suivant du fichier d'entrée (les sauts de ligne 10 sont
; ignorés) ; ST = 64 à la fin du fichier
KLITF:
	LDA KLFIN
	STA FCANAL
KLIT1:
	LDA FDONNEE
	PHA
	LDA FETAT
	AND #$40
	STA STATUS
	PLA
	CMP #10
	BNE KLIT2
	LDA STATUS
	BEQ KLIT1
	LDA #13
KLIT2:
	CLC
	RTS

;------------------------------------------------------------
; STOP ($FFE1) : si la touche STOP (Échap) a été pressée,
; interrompt le programme comme le fait l'instruction STOP.
;------------------------------------------------------------
KSTOP:
	LDA CLAVSTOP
	BNE KSTOP1
	RTS
KSTOP1:
	STA CLAVVIDE
	LDA #0
	STA KMODE
	LDA #3
	CMP #3                  ; Z = 1 et C = 1 : « BREAK »
	JMP STOP

;------------------------------------------------------------
; Fichiers de données
; OPEN numéro[,périphérique[,secondaire]][,"NOM[,W|,A][,P]"]
;   périphérique 8 : fichiers du navigateur (par défaut), 3 : écran,
;   0 : clavier. ,W écrire, ,A ajouter à la fin, sinon lire ;
;   ,P fichier programme (sinon fichier de données).
; CLOSE numéro
;------------------------------------------------------------
KOPEN:
	JSR GETBYT              ; numéro logique
	TXA
	BNE KOP1
KOPERR:
	JMP FCERR
KOP1:
	STX KFLF
	JSR KCHERCHE            ; déjà ouvert ?
	BCS KOP2
	LDX #6
	JMP KERREUR             ; ?FILE OPEN ERROR
KOP2:
	LDA KNBF
	CMP #10
	BCC KOP3
	LDX #7
	JMP KERREUR             ; ?TOO MANY FILES ERROR
KOP3:
	LDA #8
	STA KFDEV
	LDA #0
	STA KFMODE
	STA FICNOM              ; nom vide
	JSR CHRGOT
	CMP #','
	BNE KOP6
	JSR COMBYT              ; périphérique
	STX KFDEV
	JSR CHRGOT
	CMP #','
	BNE KOP6
	JSR CHKCOM
	JSR FRMEVL              ; secondaire ou nom
	LDA VALTYP
	BNE KOP5
	JSR CONINT              ; secondaire : 1 = écriture
	CPX #1
	BNE KOP4
	LDA #1
	STA KFMODE
KOP4:
	JSR CHRGOT
	CMP #','
	BNE KOP6
	JSR CHKCOM
	JSR FRMEVL
	JSR CHKSTR
KOP5:
	JSR KNOMF               ; nom et options
KOP6:
	LDA KFDEV               ; ouvrir selon le périphérique
	BEQ KOP9
	CMP #3
	BEQ KOP9
	CMP #8
	BEQ KOP7
	LDX #8
	JMP KERREUR             ; ?DEVICE NOT PRESENT ERROR
KOP7:
	LDA KFLF
	STA FCANAL
	LDA KFMODE              ; 1 lire, 2 écrire, 3 ajouter (+3 : programme)
	AND #3
	TAX
	LDA KCMDS,X
	TAY
	LDA KFMODE
	AND #4
	BEQ KOP8
	INY
	INY
	INY
KOP8:
	STY FCMD
	LDA FETAT
	BEQ KOP9
	LDX #2
	JMP KERREUR             ; ?FILE NOT FOUND ERROR
KOP9:
	LDX KNBF                ; ranger dans la table
	LDA KFLF
	STA KLFT,X
	LDA KFMODE
	LSR A                   ; bit 0 (écriture) ou bit 1 (ajout) -> bit 7
	ORA KFMODE
	AND #1
	BEQ KOP10
	LDA #$80
KOP10:
	ORA KFDEV
	STA KDEVT,X
	INC KNBF
	LDA #0
	STA STATUS
	RTS
KCMDS:	.byte 1, 2, 3, 2

; lit le nom (chaîne évaluée) : caractères jusqu'à la virgule, puis options
KNOMF:
	JSR FRESTR              ; A = longueur, INDEX = adresse
	STA KTMP
	LDA #0
	STA FICNOM
	TAY
KNF1:
	CPY KTMP
	BEQ KNF4
	LDA (INDEX),Y
	INY
	CMP #','
	BEQ KNF2
	STA FICNOM
	JMP KNF1
KNF2:
	CPY KTMP                ; option après la virgule
	BEQ KNF4
	LDA (INDEX),Y
	INY
	JSR UPCASE
	CMP #'W'
	BNE KNF3
	LDA KFMODE
	ORA #1
	STA KFMODE
	JMP KNF1B
KNF3:
	CMP #'A'
	BNE KNF3B
	LDA KFMODE
	ORA #2
	STA KFMODE
	JMP KNF1B
KNF3B:
	CMP #'P'
	BNE KNF1B
	LDA KFMODE
	ORA #4
	STA KFMODE
KNF1B:
	CPY KTMP                ; option suivante
	BEQ KNF4
	LDA (INDEX),Y
	INY
	CMP #','
	BEQ KNF2
	BNE KNF1B
KNF4:
	RTS

; cherche le numéro logique KFLF : C = 0 et X = position si trouvé
KCHERCHE:
	LDX KNBF
KCH1:
	DEX
	BMI KCH2
	LDA KLFT,X
	CMP KFLF
	BNE KCH1
	CLC
	RTS
KCH2:
	SEC
	RTS

KCLOSE:
	JSR GETBYT
	STX KFLF
	JSR KCHERCHE
	BCS KCL3                ; pas ouvert : rien à faire
	JSR KFERMER
KCL3:
	RTS

; ferme le fichier de la position X de la table
KFERMER:
	LDA KDEVT,X
	AND #$7F
	CMP #8
	BNE KFE1
	LDA KLFT,X
	STA FCANAL
	LDA #8
	STA FCMD
KFE1:
	LDA KLFT,X
	CMP KLFIN
	BNE KFE2
	LDA #0
	STA KENTREE
KFE2:
	LDA KLFT,X
	CMP KLFOUT
	BNE KFE3
	LDA #3
	STA KSORTIE
KFE3:
	DEC KNBF                ; la dernière entrée prend la place
	LDY KNBF
	LDA KLFT,Y
	STA KLFT,X
	LDA KDEVT,Y
	STA KDEVT,X
	RTS

; CHKIN : X = numéro logique du fichier à lire
KCHKIN:
	STX KFLF
	JSR KCHERCHE
	BCC KCI1
	LDX #1
	JMP KERREUR             ; ?FILE NOT OPEN ERROR
KCI1:
	LDA KDEVT,X
	BPL KCI2
	LDX #9
	JMP KERREUR             ; ?NOT INPUT FILE ERROR
KCI2:
	CMP #3
	BEQ KCI3
	STA KENTREE
	LDA KFLF
	STA KLFIN
KCI3:
	LDX KFLF                ; le BASIC attend le numéro dans X
	CLC
	RTS

; CHKOUT : X = numéro logique du fichier à écrire
KCHKOUT:
	STX KFLF
	JSR KCHERCHE
	BCC KCO1
	LDX #1
	JMP KERREUR             ; ?FILE NOT OPEN ERROR
KCO1:
	LDA KDEVT,X
	AND #$7F
	BEQ KCO3                ; clavier : pas en sortie
	CMP #3
	BEQ KCO2
	LDA KDEVT,X
	BMI KCO2
KCO3:
	LDX #10
	JMP KERREUR             ; ?NOT OUTPUT FILE ERROR
KCO2:
	AND #$7F
	STA KSORTIE
	LDA KFLF
	STA KLFOUT
	LDX KFLF                ; le BASIC attend le numéro dans X
	CLC
	RTS

KCLRCHN:
	LDA #0
	STA KENTREE
	LDA #3
	STA KSORTIE
	RTS

KCLALL:
	LDX KNBF
	BEQ KCA2
KCA1:
	LDX #0
	JSR KFERMER
	LDX KNBF
	BNE KCA1
KCA2:
	JMP KCLRCHN

;------------------------------------------------------------
; SYS adresse
;------------------------------------------------------------
KSYS:
	JSR FRMNUM
	JSR GETADR              ; adresse dans POKER
	LDA #>(KSYSR-1)
	PHA
	LDA #<(KSYSR-1)
	PHA
	JMP (POKER)
KSYSR:
	RTS

;------------------------------------------------------------
; LOAD "NOM"   SAVE "NOM"   VERIFY "NOM"
; Les fichiers sont gardés par le navigateur (programmes BASIC).
;------------------------------------------------------------
KLOAD:
	JSR KNOM
	JSR KDEBUT
	LDA #1
	STA FICCMD
	LDA FICETAT
	BNE KFICERR
	LDA FICFIN
	STA VARTAB
	LDA FICFIN+1
	STA VARTAB+1
	JSR RUNC                ; effacer les variables
	JSR LNKPRG              ; refaire les liens entre les lignes
	JMP READY

KSAVE:
	JSR KNOM
	JSR KDEBUT
	LDA #2
	STA FICCMD
	LDA FICETAT
	BNE KFICERR
	RTS

KVERIFY:
	JSR KNOM
	JSR KDEBUT
	LDA #3
	STA FICCMD
	LDA FICETAT
	BNE KFICERR
	LDA #<MSGOK
	LDY #>MSGOK
	JMP STROUT

; erreur de fichier : FICETAT = 1 introuvable, 2 différent, 3 autre
KFICERR:
	CLC
	ADC #1
	TAX
	JMP KERREUR

; début = TXTTAB, fin = VARTAB
KDEBUT:
	LDA TXTTAB
	STA FICDEB
	LDA TXTTAB+1
	STA FICDEB+1
	LDA VARTAB
	STA FICFIN
	LDA VARTAB+1
	STA FICFIN+1
	RTS

; lit le nom du fichier (une expression chaîne) et l'envoie au circuit
KNOM:
	JSR CHRGOT
	BNE KNOM1
	LDX #5
	JMP KERREUR             ; ?MISSING FILE NAME ERROR
KNOM1:
	JSR FRMEVL
	JSR FRESTR              ; A = longueur, INDEX = adresse
	STA KTMP
	LDA #0
	STA FICNOM
	TAY
KNOM2:
	CPY KTMP
	BEQ KNOM3
	LDA (INDEX),Y
	STA FICNOM
	INY
	BNE KNOM2
KNOM3:
	RTS

;------------------------------------------------------------
; Affiche « ?MESSAGE ERROR » (message numéro X) et revient au BASIC
;------------------------------------------------------------
KERREUR:
	LSR CNTWFL
	TXA
	PHA
	JSR KCLRCHN             ; revenir au clavier et à l'écran
	PLA
	TAX
	LDA #0
	STA CHANNL
	STA KMODE
	TXA
	ASL A
	TAX
	LDA KMSGS,X
	STA KPTR
	LDA KMSGS+1,X
	STA KPTR+1
	JSR CRDO
	LDA #'?'
	JSR OUTDO
	LDY #0
KERR1:
	LDA (KPTR),Y
	BEQ KERR2
	JSR OUTDO
	INY
	BNE KERR1
KERR2:
	JMP TYPERR              ; « ERROR IN ligne », puis READY.

KMSGS:
	.word MSG0, MSG1, MSG2, MSG3, MSG4, MSG5, MSG6, MSG7, MSG8, MSG9, MSG10
MSG0:	.text "NOT AVAILABLE"
	.byte 0
MSG1:	.text "FILE NOT OPEN"
	.byte 0
MSG2:	.text "FILE NOT FOUND"
	.byte 0
MSG3:	.text "VERIFY"
	.byte 0
MSG4:	.text "STORAGE"
	.byte 0
MSG5:	.text "MISSING FILE NAME"
	.byte 0
MSG6:	.text "FILE OPEN"
	.byte 0
MSG7:	.text "TOO MANY FILES"
	.byte 0
MSG8:	.text "DEVICE NOT PRESENT"
	.byte 0
MSG9:	.text "NOT INPUT FILE"
	.byte 0
MSG10:	.text "NOT OUTPUT FILE"
	.byte 0
MSGOK:	.byte 13
	.text "OK"
	.byte 13, 0
MSGBRK:	.text "BRK $"
	.byte 0

;------------------------------------------------------------
; Routines graphiques (voir src/graphisme.s)
;------------------------------------------------------------
	* = $FFA0
	JMP GPLOT               ; $FFA0
	JMP GLINE               ; $FFA3
	JMP GBOX                ; $FFA6
	JMP GCERCLE             ; $FFA9
	JMP GLIRE               ; $FFAC

;------------------------------------------------------------
; Table de sauts (mêmes adresses que sur les Commodore)
;------------------------------------------------------------
	* = $FFC0
	JMP KOPEN               ; $FFC0
	JMP KCLOSE              ; $FFC3
	JMP KCHKIN              ; $FFC6
	JMP KCHKOUT             ; $FFC9
	JMP KCLRCHN             ; $FFCC
	JMP KCHRIN              ; $FFCF
	JMP KCHROUT             ; $FFD2
	JMP KLOAD               ; $FFD5
	JMP KSAVE               ; $FFD8
	JMP KVERIFY             ; $FFDB
	JMP KSYS                ; $FFDE
	JMP KSTOP               ; $FFE1
	JMP KGETIN              ; $FFE4
	JMP KCLALL              ; $FFE7

	* = $FFFA
	.word KNMI
	.word KRESET
	.word KIRQ
