; Un arpège do-mi-sol-do sur la voix 0, une note toutes les 12 images
V0FREQ  = $FE60         ; voix 0 : fréquence en quarts de hertz (2 octets)
V0CTRL  = $FE62         ; bits 0-1 forme d'onde, bit 7 porte (1 : note tenue)
V0LARG  = $FE63         ; largeur d'impulsion (128 = carré)
V0AD    = $FE64         ; attaque (4 bits hauts), déclin (4 bits bas)
V0SR    = $FE65         ; maintien (4 bits hauts), relâchement (4 bits bas)
V0VOL   = $FE66         ; volume (0-255)
IMAGE   = $0301         ; compteur d'images (50 par seconde)
        * = $8000
        LDA #$09        ; attaque 0, déclin 9
        STA V0AD
        LDA #$A6        ; maintien 10, relâchement 6
        STA V0SR
        LDA #200
        STA V0VOL
        LDA #128
        STA V0LARG
        LDX #0          ; X = numéro de la note × 2
NOTE:   LDA NOTES,X     ; fréquence : octet bas...
        STA V0FREQ
        LDA NOTES+1,X   ; ...et octet haut
        STA V0FREQ+1
        LDA #%10000010  ; porte ouverte, forme 2 (impulsion)
        STA V0CTRL
        LDY #12         ; attendre 12 images
        JSR ATTENDRE
        LDA #%00000010  ; porte fermée : la note s'éteint
        STA V0CTRL
        LDY #3
        JSR ATTENDRE
        INX
        INX
        CPX #8          ; 4 notes de 2 octets
        BNE NOTE
        RTS

; ATTENDRE : attend Y images
ATTENDRE: LDA IMAGE
ATT1:   CMP IMAGE
        BEQ ATT1
        DEY
        BNE ATTENDRE
        RTS

; fréquences × 4 : do 262 Hz, mi 330 Hz, sol 392 Hz, do 523 Hz
NOTES:  .word 262*4, 330*4, 392*4, 523*4
