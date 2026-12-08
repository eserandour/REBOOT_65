10 rem la police 8 x 10, comme la scène 5 du moteur DOS : six écrans
20 rem de 6 s, fondu entrant 2 s, fondu sortant 1 s (FADE), palette rouge
30 cls 0:bank 0:for i=0 to 767:poke 32768+i,0:next:rem palette noire en 0
40 for i=0 to 255:a=33536+i*3:poke a,sgn(i)*255:poke a+1,i:poke a+2,i:next
50 fade 0,0:v=0:s=0:gosub 1000:page 0,0:t0=ti
60 for t=0 to 255 step 2.5:wait vbl:fade 0,t:next
70 for s=1 to 5:v=1-v:gosub 1000
80 if ti-t0<s*360 then 80
90 page v,v:next
100 if ti-t0<2100 then 100
110 for t=255 to 0 step -5:wait vbl:fade 0,t:next:goto 50
900 color 255,0,0:locate (40-len(t$))/2,0:print t$;:line 4,13,315,13,100
910 return
1000 page 1-v,v:cls 0:on s+1 gosub 1100,1200,1300,1400,1500,1600:return
1100 t$="Police 8 × 10 : codes 32 à 127":gosub 900:b=32
1110 for c=0 to 95:locate 4+(c and 15)*2,4+int(c/16)*2:print chr$(b+c);
1120 next:print:return
1200 t$="Police 8 × 10 : codes de 160 à 255":gosub 900:b=160:goto 1110
1300 t$="En inverse : codes 160 à 255":gosub 900
1310 for c=0 to 95:locate 4+(c and 15)*2,4+int(c/16)*2
1320 print chr$(18);chr$(160+c);chr$(146);:next:print:return
1400 t$="Les accents des majuscules":gosub 900
1410 for r=3 to 8 step 5:h=r*10+2:line 0,h,319,h,60:h=h+6:line 0,h,319,h,60
1420 next:color 255,0,1:locate 2,3:print "E É È Ê Ë   A À Â Ä   C Ç";
1430 locate 2,8:print "I Î Ï  O Ô Ö  U Ù Û Ü  Y Ÿ  Œ";
1435 rem les lignes passent par le haut et le bas des majuscules
1440 line 96,129,224,129,60:line 96,153,224,153,60
1450 for k=0 to 1:c$=mid$("EÉ",k+1,1):u=104+k*64:w=120:gosub 1700:next:return
1500 t$="Du texte sans fond":gosub 900
1510 for y=16 to 199:line 0,y,319,y,y+50:next:color 255,0,1
1520 locate 3,5:print "Dès Noël où un zéphyr haï me vêt";
1530 locate 3,7:print "de glaçons würmiens, je dîne";
1540 locate 3,9:print "d'exquis rôtis de bœuf au kir";
1550 locate 3,11:print "à l'âge mûr & cætera !";:return
1600 t$="Majuscules et minuscules":gosub 900
1610 locate 1,4:print "DÈS NOËL OÙ UN ZÉPHYR HAÏ ME VÊT DE";
1620 locate 1,6:print "GLAÇONS WÜRMIENS, JE DÎNE D'EXQUIS";
1630 locate 1,8:print "RÔTIS DE BŒUF AU KIR À L'ÂGE MÛR !";
1640 locate 1,11:print "dès noël où un zéphyr haï me vêt de";
1650 locate 1,13:print "glaçons würmiens, je dîne d'exquis";
1660 locate 1,15:print "rôtis de bœuf au kir à l'âge mûr !";:return
1700 rem lettre c$ agrandie 4 fois en (u,w) : lue pixel par pixel
1710 page 1-v,2:color 255,0,0:locate 0,0:print c$;:page 1-v,v
1720 for y=0 to 9:for x=0 to 7:page 1-v,2:p=point(x,y):page 1-v,v
1730 if p then box u+x*4,w+y*4,u+x*4+3,w+y*4+3,255,1
1740 next:next:return
