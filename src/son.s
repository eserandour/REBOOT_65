;============================================================
; REBOOT 65 — SON
; Instructions sonores du BASIC. © 2026 ENTROPIE, licence MIT.
;
; Le circuit sonore a 8 voix et un canal d'échantillons :
;   voix n : registres $FE60+8n à $FE67+8n
;     +0/+1 fréquence en quarts de hertz (16 bits, octet bas d'abord)
;     +2 contrôle : bits 0-1 forme (0 triangle, 1 dent de scie,
;        2 impulsion, 3 bruit), bit 7 porte (1 note tenue, 0 relâchement)
;     +3 largeur d'impulsion (128 = carré)
;     +4 attaque (4 bits hauts) et déclin (4 bits bas)
;     +5 maintien (4 bits hauts) et relâchement (4 bits bas)
;     +6 volume (0-255)   +7 panoramique (0 gauche, 128 centre, 255 droite)
;   échantillons : $FEA0-$FEA2 début en mémoire étendue, $FEA3-$FEA5
;     longueur, $FEA6/$FEA7 fréquence en Hz, $FEA8 volume, $FEA9
;     panoramique, $FEAA contrôle (bit 0 lecture, bit 1 boucle)
;   $FEB0 volume général
;
; Instructions : SOUND voix,fréquence[,durée]   ENVELOPE voix,a,d,s,r
;   WAVE voix,forme[,largeur]   VOLUME voix,volume[,panoramique]
;   SAMPLE début,longueur,fréquence[,boucle]
; La durée se compte en images (1/50 s) ; c'est le KERNAL qui relâche
; la note, dans l'interruption de l'image.
;============================================================

SVOIX    = IO+$60       ; registres de la voix 0
SECH     = IO+$A0       ; canal d'échantillons
SVOLG    = IO+$B0       ; volume général
SDUREE   = $0360        ; durées restantes (8 × 2 octets)
SNUM     = $0370        ; voix en cours × 8

	* = $F300

;------------------------------------------------------------
; Lecture des arguments
;------------------------------------------------------------
; numéro de voix 0-7 -> SNUM = voix × 8, X = voix × 8
ARGVOIX:
	JSR GETBYT
	CPX #8
	BCS SERR
	TXA
	ASL A
	ASL A
	ASL A
	STA SNUM
	TAX
	RTS
SERR:
	JMP FCERR
; virgule puis valeur 0-15 -> A
VAL15:
	JSR COMBYT
	CPX #16
	BCS SERR
	TXA
	RTS
; entier positif sur 24 bits -> FACLO (bas), FACMO, FACMOH (haut)
ARG24:
	JSR FRMNUM
	LDA FACSGN
	BMI SERR
	LDA FACEXP
	CMP #$99                ; 2^24 ou plus ?
	BCS SERR
	JMP QINT

;------------------------------------------------------------
; SOUND voix,fréquence[,durée]
; fréquence en Hz (0 = relâcher la note) ; durée en images (1/50 s)
;------------------------------------------------------------
XSOUND:
	JSR ARGVOIX
	JSR CHKCOM
	JSR FRMNUM
	LDA FACEXP              ; fréquence × 4 (quarts de hertz)
	BEQ XSND1
	CLC
	ADC #2
	BCS SERR
	STA FACEXP
XSND1:
	JSR GETADR              ; 0-65535 dans POKER
	LDX SNUM
	TXA                     ; pas de durée par défaut
	LSR A
	LSR A
	TAY                     ; Y = voix × 2
	LDA #0
	STA SDUREE,Y
	STA SDUREE+1,Y
	LDA POKER
	ORA POKER+1
	BNE XSND2
	LDA SVOIX+2,X           ; fréquence 0 : relâcher
	AND #$7F
	STA SVOIX+2,X
	RTS
XSND2:
	LDA POKER
	STA SVOIX,X
	LDA POKER+1
	STA SVOIX+1,X
	JSR CHRGOT              ; durée ?
	CMP #','
	BNE XSND3
	JSR CHKCOM
	JSR FRMNUM
	JSR GETADR
	LDA SNUM
	LSR A
	LSR A
	TAY
	LDX SNUM
	SEI
	LDA POKER
	STA SDUREE,Y
	LDA POKER+1
	STA SDUREE+1,Y
	CLI
XSND3:
	LDA SVOIX+2,X           ; porte : 0 puis 1, pour rejouer l'attaque
	AND #$7F
	STA SVOIX+2,X
	ORA #$80
	STA SVOIX+2,X
	RTS

;------------------------------------------------------------
; ENVELOPE voix,attaque,déclin,maintien,relâchement   (0-15 chacun)
;------------------------------------------------------------
XENVELOPE:
	JSR ARGVOIX
	JSR VAL15
	ASL A
	ASL A
	ASL A
	ASL A
	STA SNUM+1
	JSR VAL15
	ORA SNUM+1
	LDX SNUM
	STA SVOIX+4,X
	JSR VAL15
	ASL A
	ASL A
	ASL A
	ASL A
	STA SNUM+1
	JSR VAL15
	ORA SNUM+1
	LDX SNUM
	STA SVOIX+5,X
	RTS

;------------------------------------------------------------
; WAVE voix,forme[,largeur]   forme 0 triangle, 1 dent de scie,
; 2 impulsion (carré si largeur 128), 3 bruit
;------------------------------------------------------------
XWAVE:
	JSR ARGVOIX
	JSR COMBYT
	CPX #4
	BCS SERR2
	STX SNUM+1
	LDX SNUM
	LDA SVOIX+2,X
	AND #$80
	ORA SNUM+1
	STA SVOIX+2,X
	JSR CHRGOT
	CMP #','
	BNE XWAV1
	JSR COMBYT
	TXA
	LDX SNUM
	STA SVOIX+3,X
XWAV1:
	RTS
SERR2:
	JMP FCERR

;------------------------------------------------------------
; VOLUME voix,volume[,panoramique]   (0-255)
;------------------------------------------------------------
XVOLUME:
	JSR ARGVOIX
	JSR COMBYT
	TXA
	LDX SNUM
	STA SVOIX+6,X
	JSR CHRGOT
	CMP #','
	BNE XVOL1
	JSR COMBYT
	TXA
	LDX SNUM
	STA SVOIX+7,X
XVOL1:
	RTS

;------------------------------------------------------------
; SAMPLE début,longueur,fréquence[,boucle]
; joue des octets de la mémoire étendue (0-2097151), 8 bits non
; signés (128 = silence), à la fréquence donnée en Hz.
; SAMPLE 0,0,0 arrête la lecture.
;------------------------------------------------------------
XSAMPLE:
	LDA #0
	STA SECH+10             ; arrêter
	JSR ARG24
	LDA FACLO
	STA SECH
	LDA FACMO
	STA SECH+1
	LDA FACMOH
	STA SECH+2
	JSR CHKCOM
	JSR ARG24
	LDA FACLO
	STA SECH+3
	LDA FACMO
	STA SECH+4
	LDA FACMOH
	STA SECH+5
	JSR CHKCOM
	JSR FRMNUM
	JSR GETADR
	LDA POKER
	STA SECH+6
	LDA POKER+1
	STA SECH+7
	LDA #1                  ; lecture
	STA SNUM+1
	JSR CHRGOT
	CMP #','
	BNE XSMP1
	JSR COMBYT
	TXA
	BEQ XSMP1
	LDA #3                  ; lecture en boucle
	STA SNUM+1
XSMP1:
	LDA SECH+3              ; longueur nulle : rester arrêté
	ORA SECH+4
	ORA SECH+5
	BEQ XSMP2
	LDA SNUM+1
	STA SECH+10
XSMP2:
	RTS

;------------------------------------------------------------
; Appelé par le KERNAL au démarrage : réglages par défaut
;------------------------------------------------------------
SINIT:
	LDX #0
SINI1:
	LDA #2                  ; impulsion carrée, porte fermée
	STA SVOIX+2,X
	LDA #128
	STA SVOIX+3,X
	STA SVOIX+7,X           ; au centre
	LDA #$14                ; attaque 1 (8 ms), déclin 4 (114 ms)
	STA SVOIX+4,X
	LDA #$A6                ; maintien 10/15, relâchement 6 (204 ms)
	STA SVOIX+5,X
	LDA #200
	STA SVOIX+6,X
	LDA #0
	STA SVOIX,X
	STA SVOIX+1,X
	TXA
	CLC
	ADC #8
	TAX
	CPX #64
	BNE SINI1
	LDA #200
	STA SECH+8
	LDA #128
	STA SECH+9
	LDA #255
	STA SVOLG
	RTS

;------------------------------------------------------------
; Appelé par l'interruption de l'image : décompte des durées
;------------------------------------------------------------
SIMAGE:
	LDX #14                 ; X = voix × 2
SIMA1:
	LDA SDUREE,X
	ORA SDUREE+1,X
	BEQ SIMA3
	LDA SDUREE,X
	BNE SIMA2
	DEC SDUREE+1,X
SIMA2:
	DEC SDUREE,X
	LDA SDUREE,X
	ORA SDUREE+1,X
	BNE SIMA3
	TXA                     ; durée écoulée : relâcher la note
	ASL A
	ASL A
	TAY
	LDA SVOIX+2,Y
	AND #$7F
	STA SVOIX+2,Y
SIMA3:
	DEX
	DEX
	BPL SIMA1
	RTS
