10 rem au clair de la lune, à deux voix
20 envelope 0,1,6,8,7:wave 0,2,100:volume 0,180,90
30 envelope 1,4,8,6,9:wave 1,0:volume 1,220,170
40 for i=1 to 11:read n,d
50 f=262*2^(n/12)
60 sound 0,f,d*12:sound 1,f/2,d*12
70 for t=1 to d*13:wait vbl:next
80 next
90 data 0,1,0,1,0,1,2,1,4,2,2,2,0,1,4,1,2,1,2,1,0,4
