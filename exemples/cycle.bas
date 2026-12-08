10 rem cycle de palette : la scène 4 du moteur DOS, à 35 images/s
20 rem 1 s fixe, 5 s à droite, 5 s à gauche, 3 s de fondu au rouge
30 cls 0:for i=0 to 255:x=65+(i and 15)*12:y=5+int(i/16)*12
40 box x,y,x+9,y+9,i,1:next:rem carrés de 10 pixels, 2 d'écart
50 rem palette de départ en 0, palette rouge en 768 (mémoire étendue)
60 bank 0:poke 65078,0:for i=0 to 767:poke 32768+i,peek(65079):next
70 for i=0 to 255:a=33536+i*3:j=sgn(i)*255:poke a,j:poke a+1,i:poke a+2,i
80 next
90 fade 0,0:for t=1 to 50:wait vbl:next
100 s=1:gosub 200:s=-1:gosub 200
110 for t=1 to 105:gosub 300:fade 0,t*255/105:next
120 for t=1 to 50:wait vbl:next:goto 90
200 for t=1 to 175:gosub 300:rotate 0,255,s:next:return
300 wait vbl:k=k+.7:if k<1 then 300
310 k=k-1:return
