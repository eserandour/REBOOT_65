10 rem aquarium : des poissons (BLIT) sur un décor (AREA, LINE, TEXT)
20 rem le décor est dessiné une fois sur la page 2, le poisson sur la page 3
30 rem chaque image : COPY du décor sur la page cachée, BLIT des poissons
40 page 0,3:cls 0:rem le poisson, tourné vers la droite (32 x 20 pixels)
50 area 2,10:area 10,2:area 22,4:area 28,10:area 22,16:area 10,18:areafill 8
60 area 2,10:area 0,3:area 0,17:areafill 7:circle 22,8,2,1,1:pset 23,8,0
70 line 12,6,16,10,7:line 16,10,12,14,7
75 for i=0 to 63:palette 64+i,0,40+i*2,90+i*2:next:rem eau : du sombre au clair
76 palette 130,214,184,120:palette 131,40,150,70:rem sable, algues
80 page 0,2:cls 0:for y=0 to 199:line 0,y,319,y,64+y*.32:next
85 for i=0 to 11:x=10+i*27:for j=0 to 3:line x+j*2,190,x+j*3-4,150-j*6,131:next
86 next
90 area 0,199:area 0,175:area 80,165:area 170,178:area 260,162:area 319,172
100 area 319,199:areafill 130
120 t$="Aquarium":text 160-len(t$)*8,6,t$,1,2
130 dim x(5),y(5),v(5),p(5),o(63):for i=0 to 63:o(i)=6*sin(i/10.2):next
140 for i=0 to 5:x(i)=rnd(1)*280:y(i)=40+i*20:p(i)=int(rnd(1)*64)
145 v(i)=(1+rnd(1)*2)*(1-2*(rnd(1)<.5)):next
150 d=0
160 page 1-d,d:copy 2,d
170 for i=0 to 5:x(i)=x(i)+v(i):if x(i)<0 or x(i)>288 then v(i)=-v(i)
180 m=-(v(i)<0):p(i)=(p(i)+1) and 63
190 blit 3,0,0,32,20,x(i),y(i)+o(p(i)),0,m:next
200 wait vbl:page d,d:d=1-d:goto 160
