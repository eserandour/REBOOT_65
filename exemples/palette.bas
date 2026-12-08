10 rem palette tournante (echap pour arreter)
20 cls 0
30 for y=0 to 199:line 0,y,319,y,100+(y and 31):next
40 t=0
50 for c=0 to 31:v=128+127*sin((c+t)/5)
60 palette 100+c,v,v/2,255-v:next
70 wait vbl:t=t+1:goto 50
