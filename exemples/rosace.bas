10 rem rosace : 36 cercles
20 cls 0
30 for i=0 to 35
40 a=i*3.14159/18
50 circle 160+60*cos(a),100+50*sin(a),50,32+i*6
60 next
70 color 1:locate 17,19:print "rosace";
80 get k$:if k$="" then 80
