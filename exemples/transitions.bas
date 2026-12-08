10 rem transitions entre pages (WIPE), dégradés (RAMP), pot de peinture
20 rem (PAINT) : chaque écran se prépare sur une page cachée ; Échap
30 dim n$(7):for i=0 to 7:read n$(i):next
40 data "0 fondu par pixels","1 volet latéral","2 volet du haut"
50 data "3 iris","4 stores","5 damier","6 rideau","7 coulure"
60 palette 255,255,255,255:v=0:p=1:cls 0
70 t$="Transitions, dégradés, pot de peinture":text 160-len(t$)*4,95,t$,255
80 for e=0 to 7:b=16+(p-1)*112:page v,p
90 if e and 1 then gosub 300:goto 110
100 gosub 200
110 t$=n$(e):x=160-len(t$)*8:text x+3,181,t$,b+111,2:text x,178,t$,255,2
120 wipe p,e,80
130 if peek(65261) then 130
140 for i=1 to 60:wait vbl:next:v=p:p=3-p:next:goto 80
200 rem un paysage : ciel en dégradé, soleil, deux collines pleines
210 r=rnd(1)*200:ramp b,b+99,r/3,10,80,255,100+r/2,40+r/4
220 for y=0 to 199:line 0,y,319,y,b+y/2:next
230 palette b+100,255,240,150:circle 60+rnd(1)*200,90,22,b+100,1
240 ramp b+101,b+102,30,70,40,10,35,20:palette b+111,0,0,0
250 for k=0 to 1:area 0,200:for x=0 to 320 step 20
260 area x,130+k*25-sin(x/50+r+k*2)*20:next:area 320,200:areafill b+101+k
270 next:return
300 rem un vitrail : des traits noirs, puis PAINT dans les cases
310 palette b+111,10,10,10:palette b+110,90,90,90:cls b+110
320 r=rnd(1)*255:ramp b,b+99,255,r,60,40,60+r/2,255
330 for i=1 to 9:x=rnd(1)*320:line x,0,rnd(1)*320,199,b+111
340 y=rnd(1)*200:line 0,y,319,rnd(1)*200,b+111:next
350 for i=1 to 3:circle rnd(1)*320,rnd(1)*200,20+rnd(1)*60,b+111:next
360 for i=1 to 60:x=rnd(1)*320:y=rnd(1)*200
370 if point(x,y)=b+110 then paint x,y,b+rnd(1)*99
380 next:return
