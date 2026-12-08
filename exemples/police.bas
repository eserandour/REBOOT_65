10 rem la police 8 x 10, comme la scène 5 du moteur DOS : six écrans de
20 rem 6 s, fondu entrant 2 s, sortant 1 s (FADE), palette rouge ; TEXT écrit
30 rem au pixel près et agrandit les lettres (tailles 1 à 8)
40 cls 0:bank 0:for i=0 to 767:poke 32768+i,0:next:rem palette noire en 0
50 for i=0 to 255:a=33536+i*3:poke a,sgn(i)*255:poke a+1,i:poke a+2,i:next
60 fade 0,0:v=0:s=0:gosub 1000:page 0,0:t0=ti
70 for t=0 to 255 step 2.5:wait vbl:fade 0,t:next
80 for s=1 to 5:v=1-v:gosub 1000
90 if ti-t0<s*360 then 90
100 page v,v:next
110 if ti-t0<2100 then 110
120 for t=255 to 0 step -5:wait vbl:fade 0,t:next:goto 60
900 rem titre centré au pixel près (8 pixels par caractère), et un trait
910 text 160-len(t$)*4,2,t$,255:line 4,13,315,13,100:return
920 rem t$ centré sur la ligne y, en taille z, entre deux lignes de repère
930 rem qui passent par le haut et le bas des majuscules
940 line 0,y+2*z,319,y+2*z,60:line 0,y+8*z,319,y+8*z,60
950 text 160-len(t$)*4*z,y,t$,255,z:return
1000 page 1-v,v:color 255,0,0:cls 0
1010 on s+1 gosub 1100,1200,1300,1400,1500,1600:return
1100 t$="Police 8 × 10 : codes 32 à 127":gosub 900:b=32
1110 for c=0 to 95:locate 4+(c and 15)*2,4+int(c/16)*2:print chr$(b+c);
1120 next:print:return
1200 t$="Police 8 × 10 : codes 160 à 255":gosub 900:b=160:goto 1110
1300 t$="En inverse : codes 160 à 255":gosub 900
1310 for c=0 to 95:locate 4+(c and 15)*2,4+int(c/16)*2
1320 print chr$(18);chr$(160+c);chr$(146);:next:print:return
1400 t$="Les majuscules accentuées, taille 2":gosub 900:z=2
1410 y=40:t$="EÉÈÊË AÀÂÄ CÇ":gosub 940
1420 y=85:t$="IÎÏ OÔÖ UÙÛÜ YŸ Œ":gosub 940
1430 y=130:t$="eéèêë aàâä cç":gosub 940:return
1500 t$="Tailles 3 et 4":gosub 900
1510 z=4:y=35:t$="ÉLÈVE":gosub 940
1520 z=3:y=110:t$="À BIENTÔT":gosub 940
1530 z=1:y=170:t$="la lettre garde sa hauteur":gosub 940:return
1600 t$="Du texte sans fond":gosub 900
1610 for y=16 to 199:line 0,y,319,y,y+50:next
1620 restore:for i=0 to 5:read t$:text 160-len(t$)*4,40+i*22,t$,0:next:return
1630 data "Dès Noël où un zéphyr haï me vêt","de glaçons würmiens, je dîne"
1640 data "d'exquis rôtis de bœuf au kir","à l'âge mûr & cætera !"
1650 data "DÈS NOËL OÙ UN ZÉPHYR HAÏ","ME VÊT DE GLAÇONS WÜRMIENS"
