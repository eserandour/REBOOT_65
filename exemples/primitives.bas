10 rem primitives en mouvement : LINE, BOX, CIRCLE, PSET, avec ROTATE
20 rem et FADE (d'après la scène 9 du moteur DOS) ; Échap pour arrêter
25 cls 0:color 1,0,0:t$="Primitives graphiques en mouvement":r=9:gosub 190
30 dim c(255),s(255),x(23),y(23),u(23),w(23)
40 for i=0 to 64:x=cos(i*.024544):c(i)=x:c(128-i)=-x:c(128+i)=-x
50 c((256-i) and 255)=x:next:for i=0 to 255:s(i)=c((i-64) and 255):next
60 rem tables de 256 pas par tour : c = cosinus, s = sinus
70 rem palette noire en 0 : le circuit remplit 771 octets de zéros
75 for i=0 to 9:poke 65104+i,0:next:poke 65110,3:poke 65111,3:poke 65114,5
80 for i=1 to 254:h=(i-1)/42.17:j=int(h):f=(h-j)*255:g=255-f
90 on j+1 gosub 900,910,920,930,940,950:a=33536+i*3
100 poke a,r:poke a+1,v:poke a+2,b:next:for i=0 to 2:poke 34301+i,255:next
110 def fnm(x)=1+x-int(x/254)*254:rem couleur de l'arc-en-ciel, 1 à 254
115 fade 0,0:color 255,0,1
120 for t=1 to 5:k=0:cls 0:on t gosub 200,300,400,500,600:next:goto 120
130 rem fondu : entrée (q=1) ou sortie (q=-1), en gardant le cycle
140 for f=0 to 255 step 17:wait vbl:fade 0,(q<0)*-255+q*f:rotate 1,254,k
150 next:return
160 rem une image : attendre, faire tourner les couleurs de n crans
170 wait vbl:k=(k+n) and 255:rotate 1,254,n:return
180 r=0
190 rem titre t$ centré sur la rangée r (40 colonnes)
195 locate (40-len(t$))/2,r:print t$;:return
200 t$="Spirale de lignes (LINE)":gosub 180:q=1:gosub 140
210 for i=0 to 299:a=(i*7) and 255:r=170-i*.55:o=fnm(i*.84)
220 line 160,100,160+c(a)*r,100+s(a)*r,o:n=1:gosub 170:next
230 for i=1 to 50:gosub 170:next:q=-1:gosub 140:return
300 t$="Le qix (LINE qui rebondit)":gosub 180:q=1:gosub 140
310 x1=60:y1=40:x2=250:y2=150:a1=4:b1=3:a2=-3:b2=5
320 for i=0 to 299:j=i-int(i/24)*24:if i>23 then line x(j),y(j),u(j),w(j),0
330 x1=x1+a1:y1=y1+b1:x2=x2+a2:y2=y2+b2
340 if x1<0 or x1>319 then a1=-a1:x1=x1+2*a1
350 if y1<12 or y1>199 then b1=-b1:y1=y1+2*b1
360 if x2<0 or x2>319 then a2=-a2:x2=x2+2*a2
370 if y2<12 or y2>199 then b2=-b2:y2=y2+2*b2
380 line x1,y1,x2,y2,fnm(i*3):x(j)=x1:y(j)=y1:u(j)=x2:w(j)=y2
390 n=0:gosub 170:next:q=-1:gosub 140:return
400 t$="Polygones tournants (LINE)":gosub 180:q=1:gosub 140
410 for m=3 to 6:r=150:a0=m*20:for i=0 to 44:n=m:gosub 800
420 r=r*.95:a0=a0+5:n=2:gosub 170:next:next:q=-1:gosub 140:return
500 t$="Un tunnel (CIRCLE plein)":gosub 180:q=1:gosub 140
510 for i=0 to 49:r=200-i*4:circle 160,100,r,fnm(i*5),1:circle 160,100,r-2,0
520 n=0:gosub 170:next
530 for i=1 to 200:n=-3:gosub 170:next:q=-1:gosub 140:return
600 t$="Ronds dans l'eau (CIRCLE + PSET)":gosub 180:q=1:gosub 140
610 for e=1 to 6:x0=30+rnd(1)*260:y0=30+rnd(1)*150:for r=2 to 70 step 3
620 circle x0,y0,r,fnm(r*3.6):pset rnd(1)*320,12+rnd(1)*188,255:n=1:gosub 170
630 next:next:q=-1:gosub 140:return
800 rem polygone de m côtés, centre (160,100), rayon r, angle a0
810 for j=0 to m:a=(a0+j*256/m) and 255:x=160+c(a)*r:y=100+s(a)*r
820 if j then line p,z,x,y,fnm(a0*2)
830 p=x:z=y:next:return
900 r=255:v=f:b=0:return
910 r=g:v=255:b=0:return
920 r=0:v=255:b=f:return
930 r=0:v=g:b=255:return
940 r=f:v=0:b=255:return
950 r=255:v=0:b=g:return
