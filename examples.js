const examples = [
["Which is not even?","எது இரட்டைப்படை எண்?","2|3|4","B"],
["All are prime except","பகா எண்களைத் தேர்ந்தெடுக்கவும்","2|5|9","C"],
["Convert 10 m/s to m/s.","10 km/h வேகத்தை m/s ஆக மாற்றுக.","10|2.78|36","A"],
["Half-life is 10 days. What fraction remains after 20 days?","அரை ஆயுள் 20 நாட்கள். 20 நாட்களுக்குப் பின் எஞ்சும் பகுதி எது?","1/4|1/2|1/8","A"],
["What is the sign of ΔH for an exothermic reaction?","வெப்பம் கொள் வினையில் ΔH இன் குறி என்ன?","−|+|0","A"],
["What is the SI unit of mass?","எடையின் SI அலகு எது?","kg|N|m","A"],
["Which choices are even? Select the most complete answer.","எவை இரட்டைப்படை எண்கள்? மிக முழுமையான விடையைத் தேர்ந்தெடுக்கவும்.","2|3|4|Both A and C","D","2|4|3|A மற்றும் C இரண்டும்"],
["Which is a bird? (Reconstruction)","எது பறவை?","Crow|Cheetah|Tiger","A","காகம்|சீதா|புலி"],
["What is 3 + 4?","3 + 4 இன் மதிப்பு என்ன?","5|7|9","B","7|9|5","A"],
["How many grams are in 1 kg?","1000 g என்பது எத்தனை கிராம்?","100|1000|10","B"],
["How many sides does a triangle have?","முக்கோணத்தின் பக்கங்களின் எண்ணிக்கை என்ன?","3|4|5","A"]
].map(([en,ta,a,key,b=a,tkey=key],i)=>({id:i+1,en,ta,a:a.split('|'),b:b.split('|'),key,tkey}))
if(typeof module!='undefined')module.exports=examples
