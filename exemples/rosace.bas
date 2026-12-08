10 rem rosace : 36 cercles
20 cls 0
30 for i=0 to 35
40 a=i*3.14159/18
50 circle 160+60*cos(a),120+60*sin(a),60,32+i*6
60 next
70 color 1:locate 15,23:print "rosace";
80 get k$:if k$="" then 80
