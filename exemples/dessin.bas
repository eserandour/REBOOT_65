10 rem dessin à la souris (MOUSE) : bouton gauche ou doigt pour tracer,
20 rem bouton droit pour remplir une zone (PAINT), en bas les couleurs ;
30 rem touche E pour effacer, Échap pour arrêter
40 ramp 16,23,255,0,0,255,230,0:ramp 24,31,200,255,0,0,160,90
50 ramp 32,39,0,220,255,40,0,160:ramp 40,47,255,90,200,0,0,0
60 palette 8,245,238,220:c=40:d=0
70 cls 8:for i=0 to 31:box i*10,190,i*10+9,199,16+i,1:next
80 box 0,187,319,189,c,1:t$="Dessinez !":text 160-len(t$)*8,80,t$,46,2
100 b=mouse(2):x=mouse(0):y=mouse(1):if b=0 then d=0:goto 160
110 if y>186 then if b=1 then c=16+int(x/10):box 0,187,319,189,c,1:goto 160
120 if y>186 then y=186
130 if b=2 then if point(x,y)<>c then paint x,y,c:goto 160
140 if b<>1 then 160
150 if d then line u,w,x,y,c
155 u=x:w=y:d=1
160 get k$:if k$="e" or k$="E" then 70
170 goto 100
