10 rem bruit, sirène et échantillon en boucle
20 cls 0:color 1:print "bruit"
30 envelope 3,0,9,0,9:wave 3,3:sound 3,3000,10
40 for t=1 to 60:wait vbl:next
50 print "sirène"
60 wave 0,1:envelope 0,2,0,15,4:sound 0,400
70 for k=1 to 3:for f=400 to 900 step 20:sound 0,f:wait vbl:next
80 for f=900 to 400 step -20:sound 0,f:wait vbl:next:next
90 sound 0,0:print "échantillon (440 Hz)"
100 bank 0:for i=0 to 63:poke 32768+i,128+100*sin(i/32*3.14159):next
110 sample 0,64,28160,1
120 for t=1 to 100:wait vbl:next:sample 0,0,0:print "Fin."
