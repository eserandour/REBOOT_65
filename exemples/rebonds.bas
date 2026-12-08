10 rem double tampon : on dessine sur une page cachee
20 cls 0:d=1:x=10:y=80:dx=3:dy=2
30 page 1-d,d:box 0,0,319,199,0,1
40 box x,y,x+30,y+25,7,1:circle x+15,y+12,12,2
50 x=x+dx:y=y+dy
60 if x<0 or x>289 then dx=-dx
70 if y<0 or y>174 then dy=-dy
80 wait vbl:page d:d=1-d:goto 30
