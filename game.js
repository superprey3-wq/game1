"use strict";
const $=id=>document.getElementById(id);
const canvas=$('world'), c=canvas.getContext('2d');
const W=480,H=288;
const finalGiftSpot={x:240,y:250};
const compact=matchMedia("(max-width: 700px)");
let zoom=compact.matches, cameraX=0, cameraY=0, viewW=W, viewH=H;
function camera(dt){
 const active=state.mode!=="start";
 const width=active&&zoom?(compact.matches?288:368):W;
 const height=active&&zoom&&!compact.matches?221:H;
 // Keep the big present in view after the tree lights up, even on the close-up mobile map.
 const giftFocus=state.scene===3&&state.treeOn&&!state.letterRead&&!state.keys.size&&!state.target;
 const centerX=state.mode==="final"?240:giftFocus?(state.player.x*.35+finalGiftSpot.x*.65):state.player.x;
 const targetX=active?Math.max(0,Math.min(W-width,centerX-width/2)):0;
 const targetY=active?Math.max(0,Math.min(H-height,(state.mode==="final"?172:state.player.y)-height*.64)):0;
 if(viewW!==width||viewH!==height||canvas.width!==width||canvas.height!==height){
  viewW=width;viewH=height;canvas.width=width;canvas.height=height;cameraX=targetX;cameraY=targetY;
 }
 cameraX+=(targetX-cameraX)*Math.min(1,dt*11);cameraY+=(targetY-cameraY)*Math.min(1,dt*11);
 if(Math.abs(targetX-cameraX)<.4)cameraX=targetX;if(Math.abs(targetY-cameraY)<.4)cameraY=targetY;
 const playing=active&&zoom;
 $('stage').style.setProperty("--scene-ratio",viewW+"/"+viewH);
 $('stage').classList.toggle("zoomed",playing);
 $('mapBtn').classList.toggle("hidden",!active);
 $('guideBtn').classList.toggle("hidden",state.mode!=="game");
 const mapLabel=zoom?"Вся карта":"Крупнее";
 if($('mapBtn').textContent!==mapLabel)$('mapBtn').textContent=mapLabel;
 $('mapBtn').disabled=!!state.dialog||puzzleOpen||state.mode==="final";
 $('guideBtn').disabled=!!state.dialog||puzzleOpen;
 const guideLabel=state.scene===3&&state.treeOn?"Открыть подарок":"✦ К цели";
 if($('guideBtn').textContent!==guideLabel)$('guideBtn').textContent=guideLabel;
}
compact.addEventListener("change",()=>{zoom=compact.matches});
const templates={
warm:"Пусть новый год подарит тебе тысячу причин улыбаться, исполнит самые заветные мечты и принесёт много маленьких чудес!\n\nЖелаю тепла, радости и людей рядом, с которыми хорошо просто быть собой.",
romantic:"Пусть этот год будет таким же тёплым, как твоя улыбка. Пусть в нём будет больше нежности, счастливых мгновений и маленьких чудес.\n\nТы заслуживаешь самого светлого и прекрасного. С Новым годом, солнышко!",
friend:"Пусть в новом году будет побольше крутых приключений, смешных историй и поводов смеяться до слёз! Пусть всё задуманное получается, а неприятности тают, как снежинки на ладони.",
family:"Пусть новый год принесёт мир, здоровье, тепло и уют в твой дом. Пусть рядом будут родные и любимые люди, а каждый день будет наполнен добром и заботой. Счастья тебе и нашим близким!"
};
const tones={warm:"Тёплая зимняя сказка",romantic:"Нежная сказка с сердечками",friend:"Весёлое снежное приключение",family:"Уютная семейная сказка"};
function cleanGift(o){
 return {name:String(o?.name||"").trim().slice(0,45),sender:String(o?.sender||"").trim().slice(0,60)||"Сергей",tone:Object.hasOwn(templates,o?.tone)?o.tone:"warm",message:String(o?.message||"").trim().slice(0,1200)||templates[Object.hasOwn(templates,o?.tone)?o.tone:"warm"]};
}
function encodeGift(g){const bytes=new TextEncoder().encode(JSON.stringify(cleanGift(g)));return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");}
function decodeGift(v){if(!v||v.length>15000)return null;try{const bytes=Uint8Array.from(atob(v.replace(/-/g,"+").replace(/_/g,"/")),x=>x.charCodeAt(0));const g=cleanGift(JSON.parse(new TextDecoder().decode(bytes)));return g.name?g:null;}catch{return null;}}
function giftURL(g){return location.origin+location.pathname+"#gift="+encodeGift(g)}
const fromLink=decodeGift(new URLSearchParams(location.hash.slice(1)).get("gift"));
const demo=cleanGift({name:"",sender:"Сергей",tone:"warm",message:templates.warm});
let gift=fromLink||demo;
const isGift=!!fromLink;
const state={mode:"start",scene:0,stars:0,found:new Set(),player:{x:105,y:210,dir:1},target:null,approach:null,treeOn:false,letterRead:false,puzzleSolved:false,mailDelivered:false,keys:new Set(),walk:0,dialog:null,particles:[],time:0,last:0,toastTimer:null};
const chapters=["Заснеженная деревня","Волшебный лес","Ледяное озеро","Площадь чудес","Зимняя почта"];
const wish=["Радость","Уют","Мечты","Счастье","Здоровье","Любовь"];
const wishText=["Пусть каждый день подарит тебе хотя бы одну искреннюю улыбку.","Пусть всегда будет место, где тепло, спокойно и хорошо.","Пусть даже самые смелые мечты найдут дорогу к исполнению.","Пусть счастливых мгновений будет гораздо больше, чем снежинок.","Пусть хватает сил на всё важное и времени на себя.","Пусть в твоей жизни будет много любви, нежности и доброты."];
const colors=["#ffb9cf","#ffd99a","#bdf4ff","#ffe7a4","#b6e4c1","#ffabc0"];
const starSpots=[{id:0,x:101,y:109},{id:1,x:207,y:221},{id:2,x:326,y:104},{id:3,x:421,y:215},{id:4,x:331,y:246},{id:5,x:239,y:126}];
const mailSpots=[{id:"mail0",x:100,y:140,color:"#ffc7da",wish:"Объятия",text:"Пусть рядом всегда будут те, с кем тепло даже в самую холодную зиму."},{id:"mail1",x:236,y:242,color:"#ffdf9a",wish:"Вдохновение",text:"Не бойся мечтать и пробовать новое. Пусть каждый маленький шаг ведёт к большому чуду."},{id:"mail2",x:392,y:126,color:"#c0efde",wish:"Удача",text:"Пусть в новом году всё важное получается, а самые приятные сюрпризы случаются неожиданно!"}];
const stageData=[
 {trees:[[12,78,1.1],[48,65,.8],[148,64,.85],[190,68,1.05],[276,58,.8],[462,70,1.15],[15,259,1.2],[459,272,1.25],[53,285,.83],[382,287,.9]],houses:[[67,75,1,0],[340,66,1.08,1],[405,115,.8,2]],paths:[[100,218,170,210],[170,210,270,164],[270,164,335,174],[335,174,455,167],[110,217,72,149]]},
 {trees:[[12,72,1.4],[67,65,1.1],[130,68,1.3],[190,64,1],[264,66,1.1],[337,65,1.35],[416,65,1.2],[469,71,1.4],[16,158,1],[460,132,.95],[28,266,1.4],[90,286,1.3],[175,283,1.2],[267,291,1.1],[400,285,1.2],[477,264,1.35],[143,144,.75],[379,170,.8]],houses:[],paths:[[29,204,120,190],[120,190,204,171],[204,171,290,161],[290,161,450,150]]},
 {trees:[[8,74,1.3],[55,69,1.05],[126,65,1.1],[210,63,1],[275,58,1],[340,61,1.2],[422,65,1.2],[470,82,1],[26,267,1.25],[458,273,1.35],[95,283,.9],[381,285,.9]],houses:[],paths:[[31,215,94,189],[94,189,145,176],[338,177,451,173]]},
 {trees:[[10,78,1.15],[67,59,.85],[149,58,1],[329,59,.85],[441,66,1.1],[470,75,1.2],[26,275,1.3],[458,275,1.1]],houses:[[40,89,.85,1],[381,84,.95,0]],paths:[[32,208,156,207],[156,207,238,200],[238,200,427,208],[238,200,240,274]]},
 {trees:[[12,75,1.3],[72,70,.85],[142,65,.95],[330,63,1.15],[428,68,1.1],[470,71,1.4],[10,262,1.15],[57,282,1.05],[311,285,.95],[466,270,1.16]],houses:[[183,71,1.45,2]],paths:[[29,205,102,192],[102,192,218,191],[218,191,339,201],[339,201,450,180],[240,192,236,255],[338,201,392,126]]}
];
function rand(seed){return ((Math.sin(seed*127.1+311.7)*43758.5453)%1+1)%1}
function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
function poly(points,fill){c.fillStyle=fill;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill()}
function ellipse(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(Math.round(x),Math.round(y),rx,ry,0,0,Math.PI*2);c.fill()}
function glow(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"transparent");c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function pixelStar(x,y,s,col="#ffe6aa"){x=Math.round(x);y=Math.round(y);rect(x-s,y-1,s*2+1,3,col);rect(x-1,y-s,3,s*2+1,col);if(s>=5){rect(x-2,y-2,5,5,col);rect(x-3,y-3,1,1,col);rect(x+3,y+3,1,1,col);rect(x+3,y-3,1,1,col);rect(x-3,y+3,1,1,col)}rect(x,y,1,1,"#fff9e9")}
function heart(x,y,col){rect(x-5,y-3,4,4,col);rect(x+1,y-3,4,4,col);rect(x-4,y,8,2,col);rect(x-3,y+2,6,2,col);rect(x-2,y+4,4,2,col);rect(x-1,y+6,2,1,col)}
// A hand-drawn, layered winter sky with a different dusk palette in every chapter.
const skyPalettes=[["#142541","#263f65","#ad7895"],["#102448","#28496a","#7f89ad"],["#152745","#365881","#a2b3d3"],["#24183d","#543d72","#c58b9f"],["#172b4d","#3e5478","#b999b2"]];
function drawSky(t){
 const pal=skyPalettes[state.scene],g=c.createLinearGradient(0,0,0,100);g.addColorStop(0,pal[0]);g.addColorStop(.58,pal[1]);g.addColorStop(1,pal[2]);rect(0,0,W,100,g);
 for(let i=0;i<78;i++){const x=rand(i+8)*W,y=rand(i+929)*72,bright=(Math.sin(t*1.6+i*1.3)+1)/2;rect(x,y,i%11===0?2:1,1,i%4===0?"#ffeac5":bright>.6?"#e1e9fa":"#8996b6");if(i%15===0&&bright>.75)pixelStar(x,y,2,"#f7eacb")}
 // Aurora curtains behind the distant mountains, with gentle drifting ribbons.
 for(let k=0;k<3;k++){
  const aurora=["#83e3d5","#a1c9fc","#d8a6eb"][k];let pts=[];for(let x=-15;x<=W+15;x+=7){let yy=22+k*8+Math.sin(x*.018+t*.18+k)*11+Math.sin(x*.035-t*.12)*5;pts.push([x,yy])}
  c.save();c.globalAlpha=.105-k*.014;poly([...pts,...pts.slice().reverse().map(([x,y])=>[x,y+21+k*3])],aurora);c.globalAlpha=.16;for(let i=0;i<pts.length-1;i++){let [x,y]=pts[i];rect(x,y,7,1,aurora)}c.restore();
 }
 const mx=375,my=29; glow(mx,my,37,"#ffe0b84c");ellipse(mx,my,14,14,"#ffdfb6");ellipse(mx+6,my-5,11,11,pal[1]);rect(mx-8,my-8,2,2,"#fff1c8");
 const peaks=[[0,87],[0,44],[44,56],[84,29],[123,48],[169,24],[235,61],[293,33],[354,53],[416,28],[480,56],[480,90]];
 poly(peaks,"#42577c");poly([[84,29],[123,48],[96,41],[84,37],[74,42],[61,45]],"#aab9d1");poly([[169,24],[215,49],[184,40],[168,34],[151,40],[135,46]],"#c0c8db");poly([[293,33],[329,45],[310,43],[293,40],[275,47]],"#a7b9d1");poly([[416,28],[447,44],[431,40],[415,35],[397,41]],"#b6bfd5");
 poly([[0,94],[0,65],[44,73],[87,51],[127,67],[180,48],[228,67],[282,50],[331,67],[393,39],[441,66],[480,54],[480,94]],"#7894b0");
 poly([[64,60],[87,51],[112,61],[96,60],[88,57],[82,61]],"#d6d5e7");poly([[368,55],[393,39],[416,55],[399,49],[392,46],[386,51]],"#d9d9e8");
 for(let i=0;i<60;i++){let x=i*9+rand(i+6)*6, y=88-rand(i+23)*10, h=10+rand(i+26)*24;poly([[x-8,y],[x,y-h],[x+8,y]],i%2?"#36596e":"#4d6c85");if(i%4===0)poly([[x-4,y-h+7],[x,y-h],[x+4,y-h+7]],"#a0b7ca")}
}
function ground(scene,t){
 const g=c.createLinearGradient(0,72,0,H);g.addColorStop(0,"#91aac9");g.addColorStop(.25,"#b4cbe0");g.addColorStop(1,"#e1eaf2");rect(0,77,W,H-77,g);
 for(let i=0;i<220;i++){let x=rand(i+1000*scene+33)*W,y=80+rand(i+556+scene*40)*208;let a=2+rand(i+99)*9;rect(x,y,a,1,i%3===0?"#e8eaf2":"#a8bcd233");if(i%8===0)rect(x+1,y+1,2,1,"#a9bace")}
 for(let i=0;i<18;i++){const x=rand(i+91+scene*40)*W,y=94+rand(i+113)*180;poly([[x-11,y+2],[x-8,y-1],[x+5,y-2],[x+10,y+1],[x+9,y+3]],"#ebeff8aa")}
 // Snowy compacted pathways with soft irregular edges.
 for(let layer=0;layer<2;layer++)for(const p of stageData[scene].paths){const [x1,y1,x2,y2]=p;let n=Math.ceil(Math.hypot(x2-x1,y2-y1)/5);for(let i=0;i<=n;i++){let a=i/n,x=x1+(x2-x1)*a,y=y1+(y2-y1)*a;if(layer===0)ellipse(x,y,15+rand(i)*2,10,"#acbdd2");else ellipse(x,y-2,13,7,"#c5d1e1")}}
 // Small contours and snow crystals; fixed coordinates do not affect movement.
 for(let i=0;i<42;i++){let x=rand(i+1303+scene*71)*W,y=91+rand(i+1592)*188;let size=3+rand(i+281)*8;rect(x,y,size,1,"#f5f8fc99");rect(x+2,y+2,size*.65,1,"#9babcc44");if(i%9===0){rect(x+1,y-2,2,3,"#dcebf6");rect(x-1,y,6,1,"#eff8ff")}}
 for(let i=0;i<45;i++){let x=rand(i+614+scene*2)*W,y=90+rand(i+728)*187;if(i%4===0){rect(x,y,3,2,"#f0f3ff");rect(x-1,y+2,6,1,"#a7b9d1")}}
}
function pine(x,y,s=1,festive=false){c.save();c.translate(Math.round(x),Math.round(y));c.scale(s,s);ellipse(4,3,23,5,"#7994b477");rect(-3,-8,6,10,"#71586c");rect(0,-8,3,10,"#533f58");
 for(let i=0;i<3;i++){let by=-5-i*14, bw=24-i*5,top=by-28;poly([[-bw,by-1],[-bw+5,by-5],[-bw+2,by-7],[-bw+10,by-15],[0,top],[bw-8,by-15],[bw-2,by-7],[bw-5,by-4],[bw,by]],i%2?"#416d75":"#365966");poly([[0,top],[bw-8,by-15],[bw-2,by-7],[bw-5,by-4],[bw,by],[2,by]],"#2c5365");poly([[-bw+4,by-8],[-bw+10,by-15],[0,top],[bw-8,by-15],[bw-4,by-8],[bw-12,by-10],[bw-17,by-10],[0,by-14],[-7,by-11],[-bw+8,by-11]],"#e1eaf2");rect(-bw+6,by-1,8,2,"#88a4b3")}
 for(let j=0;j<3;j++){let by=-5-j*14,bw=24-j*5;rect(-bw+6,by-5,5,1,"#b9d6dd");rect(bw-12,by-7,6,1,"#94bbcb");rect(-bw+10,by-2,8,1,"#567f87");rect(3,by-4,9,1,"#1f4659");rect(-3,by-19,2,3,"#b4ccd6")}
 if(festive){for(let i=0;i<10;i++){let yy=-9-rand(i+45)*37,xx=(rand(i+8)-.5)*(46+yy*.65);let col=i%3===0?"#ffd48c":i%3===1?"#ff8eaf":"#c3effe";glow(xx,yy,5,col+"44");rect(xx,yy,2,2,col);rect(xx,yy,1,1,"#fff1ce")}}
 c.restore()}
function lamp(x,y,col="#ffd69b",on=true){ellipse(x+3,y+2,9,3,"#7e94af88");rect(x-2,y-25,4,26,"#4c4a66");rect(x-1,y-24,1,26,"#7e6a84");rect(x-5,y-27,10,9,"#625371");rect(x-4,y-26,8,7,on?col:"#536781");rect(x-6,y-29,12,2,"#5b526e");rect(x-3,y-31,6,2,"#e6e9f4");rect(x-1,y-26,1,7,"#8a6c76");if(on){glow(x,y,29,col+"22");glow(x,y-22,26,col+"66");ellipse(x,y+1,10,3,col+"32");rect(x-2,y-25,1,4,"#fff2ca");rect(x+3,y-24,1,5,"#f8eabf")}}
function cabin(x,y,s=1,variant=0){c.save();c.translate(x,y);c.scale(s,s);const wall=["#b57778","#ac8c75","#aa7891"][variant],shade=["#895b6d","#886b6c","#805d7d"][variant];ellipse(42,72,45,9,"#748cab88");
 rect(8,29,60,44,wall);rect(63,30,8,43,shade);for(let i=35;i<72;i+=7)rect(8,i,58,1,shade);rect(8,70,64,3,"#6a5a70");rect(8,30,3,41,"#d29d99");rect(61,31,3,39,"#81586e");for(let j=0;j<7;j++){rect(9+j*8,38,5,1,"#e0b0a455");rect(11+j*8,68,4,1,"#6a4e6333")}
 rect(54,0,9,25,"#985e6b");rect(52,-1,13,3,"#e4e6f0");rect(53,3,9,2,"#7e576c");
 poly([[0,32],[35,-3],[74,32],[67,36],[7,36]],"#624e64");poly([[-2,27],[35,-10],[77,27],[72,31],[64,29],[61,30],[54,25],[50,24],[35,7],[20,23],[16,23],[9,30],[2,29]],"#f0e9f0");poly([[35,-10],[77,27],[72,31],[63,25],[35,6]],"#cbd8e8");
 rect(30,48,13,24,"#5d435c");rect(31,49,10,22,"#74516b");rect(38,61,2,2,"#ffda91");rect(27,71,19,3,"#e1e6f0");rect(31,51,2,17,"#966d85");rect(35,51,4,10,"#6a485c");rect(28,74,18,3,"#b2c5d9");glow(35,77,20,"#ffc79033");
 for(const wx of [15,48]){glow(wx+6,48,14,"#ffd39355");rect(wx-1,43,15,14,"#64465f");rect(wx,44,13,12,"#ffe2a0");rect(wx+6,44,1,12,"#8c6271");rect(wx,49,13,1,"#8c6271");rect(wx-2,56,17,2,"#e7e4ea")}
 // festive garland, porch snow, chimney smoke
 for(let i=0;i<14;i++){let xx=8+i*4,yy=36+Math.sin(i*.65)*2;rect(xx,yy,3,1,"#355d60");let col=["#ffacbd","#ffe2a1","#bde9dc"][i%3];rect(xx+1,yy+1,2,2,col);if((Math.floor(state.time*2)+i)%4!==0)glow(xx+1,yy+2,5,col+"60")}
 for(let i=0;i<9;i++){let xx=10+i*6,yy=31+(i<4?-(4-i)*4:-(i-4)*4);rect(xx,yy,1,4+i%3,"#def0f8");}
 rect(32,42,8,8,"#3d645f");rect(34,40,4,12,"#688d74");rect(30,44,12,4,"#568976");rect(35,45,2,2,"#f5c69b");rect(33,50,6,2,"#f5a1aa");
 for(let i=0;i<5;i++){let yy=-4-i*5-(state.time*3%5),xx=59+Math.sin(state.time+i)*4+i*2;rect(xx,yy,4+i,3+i,"#eaf0f0"+["77","55","44","33","22"][i])}
 c.restore()}
function fence(x,y,n){for(let i=0;i<n;i++){let xx=x+i*11;rect(xx,y-8,3,11,"#927d92");rect(xx-1,y-9,5,2,"#e8edf5");rect(xx,y-5,14,2,"#a8919e")}}
function snowman(x,y){ellipse(x,y+3,10,3,"#869fb7");ellipse(x,y-5,8,8,"#f0f2f6");ellipse(x,y-17,6,6,"#fff4ee");rect(x-6,y-12,12,3,"#bc718b");rect(x+3,y-12,2,7,"#a85e80");rect(x-2,y-19,1,1,"#48536b");rect(x+2,y-19,1,1,"#48536b");rect(x,y-17,5,2,"#e99569");rect(x,y-6,1,2,"#5f657c");rect(x-7,y-23,14,2,"#6b5579");rect(x-4,y-28,8,5,"#504968")}
function bunny(x,y){c.save();c.translate(x,y);c.scale(1.25,1.25);x=0;y=0;const off=Math.sin(state.time*4)>0?0:1;ellipse(x,y+1,9,3,"#718ba6aa");rect(x-7,y-10-off,14,9,"#f7f0ec");rect(x-6,y-17-off,12,10,"#fff5ee");rect(x-5,y-27-off,4,11,"#fff5ee");rect(x+1,y-29-off,4,13,"#fff5ee");rect(x-4,y-25-off,2,6,"#efb1c2");rect(x+2,y-27-off,2,8,"#efb1c2");rect(x-4,y-14-off,2,2,"#4c455f");rect(x+2,y-14-off,2,2,"#4c455f");rect(x-1,y-11-off,2,1,"#cf8da6");rect(x-7,y-8-off,14,3,"#b85c83");rect(x+4,y-7-off,3,6,"#b85c83");rect(x-6,y-1,5,2,"#e0e0e8");rect(x+2,y-1,5,2,"#e0e0e8");rect(x+7,y-8,3,4,"#fff7ef");c.restore()}
function hero(x,y,dir,walking){let bob=walking?Math.floor(Math.sin(state.walk*12)*1.3):0;let foot=walking?Math.floor(Math.sin(state.walk*10)*2):0;c.save();c.translate(Math.round(x),Math.round(y));c.scale(1.25,1.25);ellipse(0,1,10,3,"#8296b1aa");rect(-6,-4,4,6+foot,"#4b435d");rect(2,-4,-0+4,6-foot,"#4b435d");rect(-7,1+foot,6,2,"#58455d");rect(1,1-foot,6,2,"#58455d");c.translate(0,bob);rect(-9,-16,18,12,"#b96282");rect(-6,-16,12,13,"#df819a");rect(-4,-7,8,3,"#e99cb0");rect(-8,-11,3,3,"#ffcfad");rect(5,-11,3,3,"#ffcfad");rect(-8,-27,16,12,"#8d5a70");rect(-6,-25,12,10,"#ffd3b3");rect(-8,-26,16,4,"#a76480");rect(-8,-25,3,10,"#9d5d72");rect(5,-25,3,8,"#9d5d72");rect(dir===-1?-4:-3,-21,2,2,"#4a405c");rect(dir===-1?1:3,-21,2,2,"#4a405c");rect(-2,-18,4,1,"#d28991");rect(-9,-29,18,4,"#d995af");rect(-7,-34,14,5,"#d67c9b");rect(-4,-37,8,4,"#dfaac4");rect(-8,-28,16,2,"#fff0d6");rect(-7,-15,14,3,"#efc7a2");rect(4,-13,4,7,"#efc7a2");rect(-7,-15,2,9,"#f3a5bb");rect(-1,-12,2,2,"#fff0c1");rect(-1,-8,2,2,"#fff0c1");rect(-6,-32,3,2,"#f2b5cb");rect(-4,-38,7,3,"#fff1dd");rect(-6,-19,2,1,"#eda99f");rect(4,-19,2,1,"#eda99f");rect(-6,-1,3,1,"#c4a0b3");rect(3,-1,3,1,"#c4a0b3");c.restore()}
function giftBox(x,y,open=false,col="#b86c8f"){ellipse(x,y+2,13,4,"#7c8fa9bb");rect(x-11,y-15,22,15,col);rect(x-8,y-13,16,13,col);rect(x-2,y-15,4,15,"#f6d69d");rect(x-11,y-7,22,3,"#f6d69d");if(!open){rect(x-13,y-17,26,4,"#eea1b9");rect(x-2,y-18,4,6,"#ffdfaa");rect(x-6,y-21,6,3,"#ffdfaa");rect(x+1,y-21,6,3,"#ffdfaa")}else{poly([[x-15,y-20],[x+7,y-28],[x+10,y-24],[x-12,y-16]],"#eea1b9");glow(x,y-17,25,"#ffe2aa99");pixelStar(x,y-24,5)}}
function specialGift(x,y,opened,t){
 // A large, unmistakable pink-and-gold present, unlike the little decorative boxes.
 const pulse=(Math.sin(t*3)+1)/2;
 glow(x,y-26,65,"#ffcf8255");glow(x,y-24,42,"#ffedac66");
 ellipse(x,y+3,39,9,"#7c8299aa");ellipse(x,y+2,43,12,"#ffd28b55");
 rect(x-30,y-37,60,37,"#8d4e79");
 rect(x-28,y-35,56,33,"#cb78a0");
 rect(x-28,y-35,8,33,"#e69cb6");
 rect(x+19,y-35,9,33,"#ac5b87");
 rect(x-27,y-5,54,3,"#a65c88");for(let i=0;i<6;i++){let xx=x-22+i*6,yy=y-30+(i%2)*4;rect(xx,yy,2,2,"#edb6c8");rect(x+12+(i%3)*5,y-8-i*4,1,1,"#eab3c9")}
 rect(x-5,y-37,10,37,"#efbe75");
 rect(x-4,y-36,5,36,"#ffe5a0");
 rect(x-28,y-22,56,7,"#da9a64");
 rect(x-28,y-22,56,4,"#ffe1a0");
 rect(x-15,y-13,6,6,"#ecabc3");rect(x-13,y-14,2,8,"#f8cade");
 rect(x+14,y-11,6,6,"#ecabc3");rect(x+16,y-12,2,8,"#f8cade");
 if(!opened){
  rect(x-35,y-43,70,12,"#8e527c");rect(x-33,y-43,66,8,"#f4afca");rect(x-33,y-35,66,3,"#ae648d");
  rect(x-33,y-43,66,2,"#ffe1db");rect(x-6,y-44,12,12,"#efb86d");rect(x-4,y-43,7,10,"#ffe19a");
  poly([[x-4,y-43],[x-22,y-45],[x-27,y-53],[x-20,y-59],[x-9,y-56],[x,y-45]],"#ffe3a2");
  poly([[x+4,y-43],[x+22,y-45],[x+27,y-53],[x+20,y-59],[x+9,y-56],[x,y-45]],"#ffe3a2");
  poly([[x-6,y-48],[x-19,y-54],[x-21,y-51],[x-15,y-48]],"#d89760");
  poly([[x+6,y-48],[x+19,y-54],[x+21,y-51],[x+15,y-48]],"#d89760");
  rect(x-5,y-50,10,8,"#e7af67");rect(x-3,y-50,6,5,"#fff1c1");
 }else{
  poly([[x-38,y-52],[x+20,y-63],[x+25,y-53],[x-31,y-42]],"#f4afca");
  poly([[x-5,y-58],[x+3,y-60],[x+7,y-50],[x-1,y-48]],"#ffe1a0");
  glow(x,y-37,35,"#fff2bb99");pixelStar(x,y-46,11,"#ffe5a0");
 }
 for(let i=0;i<6;i++){const a=t*.7+i*Math.PI/3;const sx=x+Math.cos(a)*43,sy=y-31+Math.sin(a)*32;pixelStar(sx,sy,2+Math.round(pulse*2),i%2?"#fff1cb":"#ffd28b")}
}
function specialGiftHint(x,y,t){
 const bob=Math.round((Math.sin(t*4)+1)*1.5);
 const labelY=y-94+bob;
 // Three clear downward arrows; gentle bouncing rather than a distracting rapid flash.
 for(const dx of [-24,0,24]){
  const ax=x+dx,ay=labelY+26;
  poly([[ax-5,ay-1],[ax+5,ay-1],[ax+5,ay+9],[ax+10,ay+9],[ax,ay+18],[ax-10,ay+9],[ax-5,ay+9]],"#6e4668");
  poly([[ax-3,ay],[ax+3,ay],[ax+3,ay+8],[ax+7,ay+8],[ax,ay+15],[ax-7,ay+8],[ax-3,ay+8]],"#ffe1a2");
  rect(ax-2,ay+1,2,6,"#fff6d8");
 }
 // Thick, high-contrast banner, readable even on small phone screens.
 rect(x-76,labelY-2,152,23,"#513c60");rect(x-74,labelY,148,19,"#ffd99f");
 rect(x-71,labelY+2,142,15,"#59405f");
 c.save();c.font="900 12px system-ui, sans-serif";c.textAlign="center";c.textBaseline="middle";
 c.fillStyle="#fff1d2";c.fillText("ЭТО ДЛЯ ТЕБЯ!",x,labelY+9);c.restore();
 pixelStar(x-65,labelY+9,3,"#ffe3a6");pixelStar(x+65,labelY+9,3,"#ffe3a6");
}
function bigTree(x,y,on,t){ellipse(x,y+3,63,12,"#7896ad99");rect(x-6,y-14,12,17,"#79546a");for(let i=0;i<4;i++){let by=y-i*24,bw=57-i*12,top=by-44;poly([[x-bw,by],[x-bw+12,by-11],[x-bw+4,by-10],[x-bw+21,by-27],[x,top],[x+bw-20,by-27],[x+bw-6,by-10],[x+bw-12,by-11],[x+bw,by]],i%2?"#4a777e":"#365f70");poly([[x,top],[x+bw-20,by-27],[x+bw-6,by-10],[x+bw-12,by-11],[x+bw,by],[x+1,by]],"#325666");poly([[x-bw+12,by-15],[x-bw+21,by-27],[x,top],[x+bw-20,by-27],[x+bw-11,by-15],[x+bw-24,by-16],[x+3,by-23],[x-bw+27,by-16]],"#e2e8ef");for(let j=0;j<7;j++){const xx=x-bw+10+j*(bw*2-20)/6, yy=by-6-Math.sin(j*.52+i)*5;rect(xx,yy,3,3,on?colors[(i+j)%6]:"#71899e");if(on){glow(xx+1,yy+1,9,colors[(i+j)%6]+"55");rect(xx+1,yy,1,1,"#fff8dd")}}}
 if(on){for(let k=0;k<9;k++){let yy=y-20-k*10,xx=x+Math.sin(k*2.7)*Math.max(4,43-k*4);rect(xx-2,yy-2,5,5,colors[k%6]);rect(xx-1,yy-2,2,1,"#fff1cd");rect(xx,yy-4,1,2,"#d6b27a");glow(xx,yy,7,colors[k%6]+"44")}glow(x,y-118,39,"#ffdb9a88");pixelStar(x,y-118,10,"#ffe7a1");for(let i=0;i<7;i++)giftBox(x-43+i*14,y+3+(i%2)*4,false,["#ba799d","#6c9ca2","#b89672"][i%3])}else{pixelStar(x,y-118,7,"#8698aa")}}
function iceLake(){ellipse(240,166,138,63,"#e7eaf0");ellipse(240,166,130,56,"#92b8d2");ellipse(240,154,119,38,"#a4cee2");for(let i=0;i<48;i++){let a=(rand(i+49)-.5)*220,b=(rand(i+111)-.5)*65;if(a*a/120**2+b*b/45**2<1){rect(240+a,165+b,8+rand(i)*14,1,"#cfe5ef");rect(244+a,166+b,4,1,"#dcebf4")}}for(let i=0;i<7;i++){let x=145+i*29,y=145+Math.sin(i*2)*22;c.strokeStyle="#dbeaf3aa";c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x+8,y-5);c.lineTo(x+17,y-4);c.lineTo(x+24,y-10);c.stroke()}for(let i=0;i<6;i++)rect(164+i*25,192-(i%3)*3,10,1,"#6d9fc6");glow(274,134,37,"#e7e1d92b");rect(139,174,202,9,"#ac8392");rect(139,172,202,3,"#e7c2ac");for(let xx=145;xx<340;xx+=13){rect(xx,175,2,8,"#815e77")}for(let i=0;i<4;i++){let x=178+i*41;lamp(x,153,colors[i],state.puzzleSolved)}}
function sign(x,y,label){rect(x-1,y-2,3,14,"#897486");rect(x-18,y-14,36,13,"#866b87");rect(x-17,y-13,34,11,"#b69aaa");rect(x-18,y-14,36,2,"#e6e9f4");c.fillStyle="#fff4dd";c.font="bold 7px sans-serif";c.textAlign="center";c.fillText(label,x,y-5)}
function portal(x,y,label){rect(x-18,y-22,36,24,"#768ca6");rect(x-15,y-20,30,20,"#c5ceda");rect(x-18,y-22,36,2,"#f4eff4");rect(x-18,y-22,3,24,"#a8b7ce");rect(x+15,y-22,3,24,"#a8b7ce");glow(x,y-10,23,"#ffe0ac44");c.fillStyle="#514b66";c.font="bold 9px sans-serif";c.textAlign="center";c.fillText(label,x,y-7)}
function marker(x,y){const off=Math.sin(state.time*4)*2;rect(x-1,y-38+off,3,3,"#ffe0a2");rect(x-3,y-37+off,7,1,"#ffe0a2");rect(x,y-35+off,1,2,"#ffe0a2")}
function npcArrowIsQuest(obj){
 if(obj.kind==="rabbit"){
  return (state.scene===0&&!state.found.has("rabbit"))||(state.scene===2&&!state.puzzleSolved)||(state.scene===3&&!state.treeOn);
 }
 return obj.kind==="owl"&&state.scene===4&&!state.mailDelivered&&mailSpots.every(st=>state.found.has(st.id));
}
function npcArrow(obj,t){
 // A large golden quest pointer; smaller cream markers identify optional dialogue.
 const active=npcArrowIsQuest(obj),x=obj.x,y=obj.y;
 const bob=Math.round((Math.sin(t*4+(x*.02))+1)*2);
 const ay=y-64+bob;
 const bar=active?5:3,head=active?10:7,height=active?18:14;
 const fill=active?"#ffe09b":"#e7ebff",edge=active?"#674665":"#63748d";
 if(active)glow(x,ay+9,21,"#ffd88b88");
 c.save();
 poly([[x-bar-2,ay-2],[x+bar+2,ay-2],[x+bar+2,ay+7],[x+head+2,ay+7],[x,ay+height+3],[x-head-2,ay+7],[x-bar-2,ay+7]],edge);
 poly([[x-bar,ay],[x+bar,ay],[x+bar,ay+9],[x+head,ay+9],[x,ay+height],[x-head,ay+9],[x-bar,ay+9]],fill);
 rect(x-2,ay+1,2,7,"#fff8e4");
 if(active){pixelStar(x-14,ay+3,2,"#ffe4b2");pixelStar(x+14,ay+5,2,"#ffe4b2")}
 c.restore();
}
function dialogueActors(){return objects().filter(o=>o.kind==="rabbit"||o.kind==="owl")}
function starItem(st){let y=st.y-8+Math.sin(state.time*3+st.id)*3;glow(st.x,y,23,colors[st.id]+"99");pixelStar(st.x,y,9,colors[st.id]);rect(st.x-6,st.y+2,12,1,"#8ea4bb88")}
function envelope(x,y,color,opened=false){
 const float=opened?0:Math.sin(state.time*3+x)*2;
 y+=float;ellipse(x,y+3,14,4,"#8197ae99");
 glow(x,y-7,22,color+"99");
 rect(x-13,y-17,26,18,"#806982");rect(x-12,y-16,24,16,"#fff3df");
 poly([[x-12,y-16],[x,y-6],[x+12,y-16]],color);
 poly([[x-12,y],[x,y-9],[x+12,y]],"#ead1c1");
 rect(x-2,y-9,4,4,"#bf6f87");pixelStar(x,y-7,2,"#fbd0c2");
}
function owl(x,y){
 c.save();c.translate(x,y);c.scale(1.3,1.3);ellipse(0,2,12,4,"#8296b1aa");
 rect(-11,-18,22,17,"#9f766d");rect(-8,-16,16,15,"#ecd5b0");
 rect(-10,-24,20,13,"#af827b");rect(-10,-28,5,7,"#af827b");rect(5,-28,5,7,"#af827b");
 rect(-8,-24,7,9,"#fff0d6");rect(1,-24,7,9,"#fff0d6");rect(-5,-21,3,4,"#4c435e");rect(3,-21,3,4,"#4c435e");
 poly([[-2,-16],[2,-16],[0,-12]],"#e1a266");rect(-12,-13,4,9,"#8a6571");rect(8,-13,4,9,"#8a6571");
 rect(-7,-3,5,3,"#d1a069");rect(2,-3,5,3,"#d1a069");rect(-10,-11,20,3,"#668d92");rect(6,-8,4,7,"#668d92");c.restore();
}
function mailbox(x,y){
 ellipse(x,y+2,14,4,"#8197ae99");rect(x-4,y-20,8,21,"#806c84");rect(x-14,y-36,28,21,"#9e5378");
 rect(x-13,y-35,26,17,"#c27b96");rect(x-9,y-30,18,3,"#533f5d");rect(x-14,y-38,28,3,"#ecedf2");
 rect(x+12,y-43,3,11,"#927487");rect(x+15,y-43,7,5,"#f8b3c9");rect(x-4,y-24,8,4,"#f6dab4");
}
function snowMound(x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);ellipse(0,2,15,4,"#9bafc566");poly([[-15,0],[-10,-4],[-7,-9],[-1,-10],[3,-7],[8,-6],[13,-1],[15,2],[-15,2]],"#f0f3f8");rect(-10,1,24,2,"#aabed2");rect(-6,-6,9,1,"#fff9f3");c.restore()}
function berryBush(x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);ellipse(0,2,13,3,"#a2b2c780");poly([[-12,0],[-10,-8],[-4,-13],[1,-10],[8,-13],[12,-5],[13,1]],"#477574");rect(-8,-9,4,2,"#cbdfe7");rect(4,-11,5,2,"#d9eaf1");for(let i=0;i<7;i++){let xx=-8+(i*7)%17,yy=-2-(i*5)%8;rect(xx,yy,2,2,i%2?"#b65e88":"#e79db0")}c.restore()}
function snowSleigh(x,y){c.save();c.translate(x,y);ellipse(1,2,24,5,"#788fa466");rect(-19,-8,38,3,"#b77a86");rect(-17,-14,34,6,"#d79b93");rect(-17,-14,34,2,"#f4c8ad");rect(-15,-6,3,7,"#855f79");rect(12,-6,3,7,"#855f79");rect(-22,0,44,2,"#7d5972");rect(21,-3,3,4,"#7d5972");rect(22,-6,2,3,"#7d5972");rect(-12,-27,13,13,"#b17f9e");rect(-7,-27,3,13,"#eed29b");rect(1,-23,14,9,"#729eaa");rect(7,-23,3,9,"#f2d5a1");c.restore()}
function winterDetails(scene,t){
 const sets=[[[24,215],[154,151],[390,194],[442,247],[90,268]],[[48,128],[172,230],[308,183],[435,271],[29,242]],[[31,150],[100,247],[383,115],[445,211]],[[58,245],[109,162],[367,167],[418,245]],[[30,236],[143,144],[302,159],[422,233]]];
 for(let i=0;i<sets[scene].length;i++){let [x,y]=sets[scene][i];snowMound(x,y,.7+(i%3)*.1);if(i%2===0)berryBush(x+9,y-4,.75)}
 // Each chapter gets a few scene-specific touches, not a new mechanic.
 if(scene===0){snowSleigh(136,249);snowman(60,194);fence(21,229,4)}
 if(scene===1){for(let i=0;i<9;i++){let x=35+(i*71)%410,y=115+(i*53)%145;let a=.35+.2*Math.sin(t*2+i);glow(x,y,9,"#c3e9ee44");c.save();c.globalAlpha=a;pixelStar(x,y,2,"#f6e8ac");c.restore()}}
 if(scene===2){snowMound(75,260);snowMound(400,265);berryBush(46,114,.7)}
 if(scene===3){snowSleigh(67,261);snowMound(420,265);for(let i=0;i<4;i++){let x=102+i*91;glow(x,185,29,"#ffd7a51f")}}
 if(scene===4){snowSleigh(113,261);berryBush(160,265);snowMound(377,254)}
}
function tracks(){
 if(state.mode!=="game"||state.dialog||(!state.target&&state.keys.size===0))return;
 let p=state.player;let d=p.dir===-1?1:-1;for(let i=1;i<=3;i++){let x=p.x+d*i*5,y=p.y+2+(i%2)*2;rect(x,y,3,2,"#9aafc588");rect(x+1,y+1,3,1,"#d5e3ed")}
}
function drawScene(t){
 drawSky(t);ground(state.scene,t);winterDetails(state.scene,t);tracks();let data=stageData[state.scene];let things=[];
 for(const a of data.trees)things.push({y:a[1],fn:()=>pine(...a,state.scene!==1)});
 for(const a of data.houses)things.push({y:a[1]+76*a[2],fn:()=>cabin(...a)});
 if(state.scene===0){things.push({y:161,fn:()=>fence(21,161,6)},{y:150,fn:()=>fence(330,150,9)},{y:193,fn:()=>lamp(180,193)},{y:200,fn:()=>lamp(361,200)},{y:177,fn:()=>snowman(305,177)},{y:177,fn:()=>{bunny(245,177)}},{y:169,fn:()=>portal(455,167,"ЛЕС")});bigTree(414,235,true,t);giftBox(383,239);giftBox(437,240,false,"#769fa3");if(state.mode==="start"){hero(325,231,1,false);bunny(352,233);glow(408,142,38,"#ffcc9b33")}}
 if(state.scene===1){things.push({y:190,fn:()=>lamp(31,190)},{y:171,fn:()=>lamp(274,171)},{y:150,fn:()=>portal(455,150,"ОЗЕРО")});for(const st of starSpots)if(!state.found.has(st.id))things.push({y:st.y,fn:()=>starItem(st)});things.push({y:206,fn:()=>bunny(66,206)})}
 if(state.scene===2){iceLake();things.push({y:202,fn:()=>{bunny(103,202)}},{y:190,fn:()=>lamp(125,190)},{y:179,fn:()=>portal(455,173,"ПОЧТА")},{y:238,fn:()=>snowman(416,238)});}
 if(state.scene===3){things.push({y:189,fn:()=>bigTree(240,189,state.treeOn,t)},{y:208,fn:()=>lamp(151,208)},{y:208,fn:()=>lamp(329,208)},{y:205,fn:()=>{bunny(127,205)}},{y:finalGiftSpot.y,fn:()=>{if(state.treeOn)specialGift(finalGiftSpot.x,finalGiftSpot.y,state.letterRead,t)}});}
 if(state.scene===4){
  glow(236,120,56,"#ffd9a244");glow(190,44,80,"#9be5d638");glow(322,39,68,"#efb8dc27");
  things.push({y:171,fn:()=>sign(236,171,"ПОЧТА")},{y:193,fn:()=>lamp(173,193)},{y:194,fn:()=>lamp(302,194)},{y:187,fn:()=>mailbox(334,187)},{y:209,fn:()=>{owl(282,209)}},{y:208,fn:()=>bunny(72,208)},{y:179,fn:()=>portal(455,180,"ЁЛКА")});
  for(const st of mailSpots)if(!state.found.has(st.id))things.push({y:st.y,fn:()=>envelope(st.x,st.y,st.color)});
  giftBox(200,167,false,"#769fa3");giftBox(267,168,false,"#c184a4");
 }
 if(state.mode!=="start")things.push({y:state.player.y,fn:()=>hero(state.player.x,state.player.y,state.player.dir,state.keys.size>0||!!state.target)});
 things.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
 if(state.scene===0&&state.mode!=="start"){portal(455,167,"ЛЕС");if(state.found.has("rabbit"))marker(455,167)}
 if(state.scene===4){sign(236,120,"ПОЧТА");if(state.mailDelivered){portal(455,180,"ЁЛКА");marker(455,180)}}
 if(state.mode==="game"&&!state.dialog&&!puzzleOpen)for(const obj of dialogueActors())npcArrow(obj,t);
 if(state.scene===3&&state.treeOn&&!state.letterRead)specialGiftHint(finalGiftSpot.x,finalGiftSpot.y,t);
 // slow drifting flakes, small sparkles, celebratory effects
 for(let i=0;i<107;i++){let xx=(rand(i+444)*W+t*(2+i%4)*2+Math.sin(t*.8+i)*5)%W, yy=(rand(i+222)*H+t*(7+i%5*2))%H;rect(xx,yy,i%9===0?2:1,i%9===0?2:1,i%3===0?"#fff1dbaa":"#fdfeffbb")}
 for(let i=0;i<13;i++){let xx=(rand(i+311)*W+t*(9+i%3)*1.3)%W,yy=(rand(i+857)*H+t*(15+i%4*3))%H;c.save();c.globalAlpha=.36;rect(xx,yy,2,2,"#fff8ed");if(i%4===0){rect(xx-1,yy+1,4,1,"#fff8ed");rect(xx+1,yy-1,1,4,"#fff8ed")}c.restore()}
 if(state.treeOn&&state.scene===3){for(let i=0;i<5;i++){let ph=(t*.45+i*.22)%1;if(ph<.8){let x=70+rand(i+42)*340,y=22+rand(i+81)*42;let radius=ph*65;glow(x,y,radius+8,"#ffda9d22");for(let j=0;j<24;j++){let a=j*Math.PI*2/24,xx=x+Math.cos(a)*radius,yy=y+Math.sin(a)*radius*.75;rect(xx,yy,2,2,colors[(i+j)%6]);if(j%4===0)pixelStar(xx,yy,2,"#fff1c5")}}}}
 for(const p of state.particles){let alpha=Math.max(0,p.life/p.total);c.globalAlpha=alpha;if(p.heart)heart(p.x,p.y,p.color);else pixelStar(p.x,p.y,2,p.color);c.globalAlpha=1}
}
function burst(x,y,col="#ffdfa1",n=18){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=13+Math.random()*40,life=.65+Math.random()*.7;state.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-16,life,total:life,color:col,heart:gift.tone==="romantic"&&i%4===0})}}
function toast(msg){$('sceneToast').textContent=msg;$('sceneToast').classList.add("show");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>$('sceneToast').classList.remove("show"),2400)}
function hud(){ $('chapter').innerHTML='<span class="chapter-dot"></span>'; $('chapter').append(document.createTextNode(state.mode==="start"?" Зимняя сказка":" "+chapters[state.scene]));$('starHud').textContent=Array.from({length:6},(_,i)=>i<state.stars?"★":"☆").join(" ");$('starHud').setAttribute("aria-label","Звёзды, собрано "+state.stars+" из 6");}
function quest(title,hint){$('questText').textContent=title;$('questHint').textContent=hint}
function dialog(lines,done){state.target=null;state.approach=null;state.keys.clear();state.dialog={lines,idx:0,done};showLine();$('dialog').classList.remove("hidden")}
function showLine(){let line=state.dialog.lines[state.dialog.idx];if(typeof line==="string")line={text:line};$('speaker').textContent=line.speaker||"Зайчик Снежок";$('portrait').textContent=line.icon||"🐇";$('dialogText').textContent=line.text;$('dialogNext').textContent=state.dialog.idx===state.dialog.lines.length-1?"Готово ✓":"Далее ›"}
function nextDialog(){if(!state.dialog)return;let d=state.dialog;d.idx++;if(d.idx<d.lines.length){showLine();return}state.dialog=null;$('dialog').classList.add("hidden");if(d.done)d.done()}
function enterScene(n){state.scene=n;cameraX=0;cameraY=0;state.target=null;state.approach=null;state.keys.clear();state.player={x:45,y:200,dir:1};hud();toast(chapters[n]);if(n===1){quest("Найди шесть звёздочек","Нажимай на звёздочки или подходи к ним");dialog(["Каждая звёздочка хранит маленькое пожелание. Они рассыпались по всему лесу!","Собери все шесть, а потом иди к выходу с надписью «ОЗЕРО»."],null)}if(n===2){quest("Разбуди волшебные фонарики","Подойди к Снежку у озера");dialog(["Вот и озеро! Его огоньки уснули и забыли, как сиять.","Подойди ко мне, и мы вместе их разбудим."],null)}if(n===4){quest("Собери три потерянных конверта","Помоги сове доставить новогодние письма");dialog([{speaker:"Сова Поля",icon:"🦉",text:"Ух-ты! Как раз вовремя. Снежная буря разнесла мои новогодние письма."},{speaker:"Сова Поля",icon:"🦉",text:"Найди три светящихся конверта и принеси их мне. Одно особенное письмо я берегу для тебя!"}],null)}if(n===3){quest("Зажги новогоднюю ёлку","Подойди к большой ёлке или Снежку");dialog(["Мы почти у цели! Посмотри, какая ёлочка. Ей не хватает твоих звёздочек.","Подойди ближе — пора подарить ей немножко чудес."],null)}}
function start(g=gift){puzzleVersion++;puzzleOpen=false;puzzleBusy=false;gift=cleanGift(g);state.mode="game";state.scene=0;state.stars=0;state.found=new Set();state.player={x:105,y:210,dir:1};state.target=null;state.approach=null;state.treeOn=false;state.letterRead=false;state.puzzleSolved=false;state.mailDelivered=false;cameraX=0;cameraY=0;state.particles=[];state.keys.clear();state.dialog=null;$('ending').classList.add("hidden");$('puzzle').classList.add("hidden");$('startScreen').classList.add("hidden");$('controls').classList.remove("hidden");hud();quest("Познакомься со Снежком","Зайчик ждёт тебя в центре деревни");$('controlTip').textContent="Двигайся стрелками или нажимай на мир.";dialog([{speaker:"Зимняя сказка",icon:"✦",text:(gift.name?gift.name+", ":"")+"сегодня особенный вечер. Снег тихо укрывает деревню, а вдали сверкают праздничные огни."},{speaker:"Зимняя сказка",icon:"✦",text:"Говорят, где-то здесь спряталось маленькое чудо. Отправляйся на его поиски!"}],null)}
function objects(){switch(state.scene){case 0:return[{x:245,y:177,r:44,kind:"rabbit",label:"Снежок"},{x:455,y:167,r:31,kind:"exit",label:"В лес"}];case 1:return [...starSpots.filter(s=>!state.found.has(s.id)).map(s=>({...s,r:22,kind:"star",label:"Звёздочка"})),{x:455,y:150,r:33,kind:"exit",label:"К озеру"},{x:66,y:206,r:30,kind:"rabbit",label:"Снежок"}];case 2:return [{x:103,y:202,r:40,kind:"rabbit",label:"Снежок"},{x:240,y:178,r:55,kind:"ice",label:"Фонарики"},{x:455,y:173,r:31,kind:"exit",label:"На зимнюю почту"}];case 4:return [...mailSpots.filter(st=>!state.found.has(st.id)).map(st=>({...st,r:27,kind:"mail",label:"Конверт"})),{x:282,y:209,r:40,kind:"owl",label:"Сова Поля"},{x:72,y:208,r:33,kind:"rabbit",label:"Снежок"},{x:455,y:180,r:34,kind:"exit",label:"К ёлке"}];case 3:return [{x:127,y:205,r:32,kind:"rabbit",label:"Снежок"},{x:240,y:189,r:70,kind:"tree",label:"Ёлка"},...(state.treeOn?[{...finalGiftSpot,r:61,kind:"gift",label:"Подарок"}]:[])];default:return []}}
function interact(obj){
 if(!obj||state.dialog)return;
 if(state.scene===0){if(obj.kind==="rabbit"){if(!state.found.has("rabbit")){state.found.add("rabbit");dialog(["Привет"+(gift.name?", "+gift.name:"")+"! Я Снежок. Как здорово, что ты здесь!", "Сегодня ветер унёс шесть золотых звёздочек, и праздничная ёлка осталась без огоньков.", "Поможешь мне собрать звёзды? В каждой из них живёт одно доброе пожелание."],()=>quest("Отправляйся в волшебный лес","Нажми на ворота «ЛЕС» справа"))}else{dialog(["Ворота в лес справа. Я буду ждать тебя там!"],null)}}else if(obj.kind==="exit"){if(!state.found.has("rabbit")){toast("Сначала поговори со Снежком")}else enterScene(1)}}
 else if(state.scene===1){if(obj.kind==="star"){if(state.found.has(obj.id))return;state.found.add(obj.id);state.stars++;burst(obj.x,obj.y-8,colors[obj.id]);hud();dialog([{speaker:"Звёздочка · "+wish[obj.id],icon:"✦",text:wishText[obj.id]}],()=>{quest(state.stars===6?"Все звёзды собраны!":"Собери звёздочки · "+state.stars+" из 6",state.stars===6?"Иди к выходу «ОЗЕРО» справа":"Ищи сияющие огоньки среди деревьев");if(state.stars===6)toast("Все шесть пожеланий с тобой!")});}
 else if(obj.kind==="exit"){if(state.stars<6)toast("Осталось звёздочек: "+(6-state.stars));else enterScene(2)}else dialog(["В лесу тебя ждут шесть добрых пожеланий. Загляни и в дальние уголки!"],null)}
 else if(state.scene===2){if(obj.kind==="exit"){if(!state.puzzleSolved)toast("Сначала разбуди фонарики");else enterScene(4)}else if(state.puzzleSolved)dialog(["Огоньки светятся! Теперь можно идти на зимнюю почту."],null);else openPuzzle()}
 else if(state.scene===4){
  const remaining=mailSpots.filter(st=>!state.found.has(st.id)).length;
  if(obj.kind==="mail"){if(state.found.has(obj.id))return;state.found.add(obj.id);burst(obj.x,obj.y-7,obj.color);dialog([{speaker:"Конверт · "+obj.wish,icon:"✉",text:obj.text}],()=>{quest(remaining===1?"Все письма найдены!":"Письма · "+(4-remaining)+" из 3",remaining===1?"Отнеси конверты сове Поле":"Найди остальные светящиеся конверты");if(remaining===1)toast("Все письма спасены!");})}
  else if(obj.kind==="owl"){if(remaining){dialog([{speaker:"Сова Поля",icon:"🦉",text:"Ещё нужно найти "+remaining+" из трёх конвертов. Они сверкают на снегу!"}],null)}else if(!state.mailDelivered){state.mailDelivered=true;burst(282,184,"#ffe3bd",30);dialog([{speaker:"Сова Поля",icon:"🦉",text:"Спасибо"+(gift.name?", "+gift.name:"")+"! Теперь ни одно поздравление не потеряется."},{speaker:"Сова Поля",icon:"🦉",text:"А особенное письмо уже лежит в подарке под ёлкой. Но сначала нужно зажечь её!"}],()=>quest("Пора на праздничную площадь","Иди к воротам «ЁЛКА» справа"))}else dialog([{speaker:"Сова Поля",icon:"🦉",text:"Твой сюрприз ждёт на площади. Счастливого Нового года!"}],null)}
  else if(obj.kind==="rabbit"){dialog([state.mailDelivered?"Отлично! Теперь можно отправляться на площадь к ёлке.":remaining?"Посмотри, как светятся потерянные конверты! Три письма помогут сове.":"Все конверты найдены! Отнеси их сове Поле."],null)}
  else if(obj.kind==="exit"){if(!state.mailDelivered)toast(remaining?"Сначала собери конверты":"Сначала отнеси конверты сове");else enterScene(3)}
 }
 else if(state.scene===3){if(obj.kind==="gift"&&state.treeOn){if(!state.letterRead){state.letterRead=true;burst(finalGiftSpot.x,finalGiftSpot.y-30,"#ffe3bd",45);dialog(["Подарок специально для тебя. Открывай скорее!"],showLetter)}else showLetter()}
 else if(!state.treeOn){dialog(["Сколько добрых пожеланий у нас теперь!","Теперь зажжём ёлочку вместе. Раз, два, три…"],()=>{state.treeOn=true;burst(240,75,"#ffe3ad",55);toast("С Новым 2027 годом!");quest("Это для тебя!","Нажми на большую розовую коробку под ёлкой");dialog([{speaker:"Зайчик Снежок",icon:"🐇",text:"Смотри, какое чудо! А под ёлкой появился подарок. Кажется, он именно для тебя."}],null)})}else dialog(["Твой подарок под ёлкой — нажми на розовую коробочку."],null)}}
function showLetter(){state.mode="final";state.keys.clear();state.target=null;state.approach=null;$('finalTitle').textContent="С Новым 2027 годом"+(gift.name?", "+gift.name:"")+"!";$('finalMessage').textContent=gift.message;$('finalSender').textContent=(gift.tone==="romantic"?"С нежностью, ":"С теплом, ")+gift.sender;$('ending').classList.remove("hidden");$('controls').classList.add("hidden");quest("Чудо случилось!","Счастливого Нового года ✦")}
function nearest(){let p=state.player;if(state.scene===3&&state.treeOn&&Math.hypot(finalGiftSpot.x-p.x,finalGiftSpot.y-p.y)<62)return objects().find(o=>o.kind==="gift");let arr=objects().map(o=>({o,d:Math.hypot(o.x-p.x,o.y-p.y)})).filter(a=>a.d<43).sort((a,b)=>a.d-b.d);return arr[0]?.o}
function action(){if(state.dialog){nextDialog();return}if(state.mode==="final"){showLetter();return}if(state.mode!=="game"||puzzleOpen)return;let obj=nearest();if(obj)interact(obj);else toast("Подойди к предмету или нажми на него")}
let puzzleOpen=false,puzzleBusy=false,puzzleAttempt=0,puzzleIndex=0,sequence=[0,2,1,3],puzzleVersion=0;
const lamps=[...document.querySelectorAll("[data-lamp]")];
function wait(ms){return new Promise(r=>setTimeout(r,ms))}
function resetPuzzleUI(){lamps.forEach(l=>{l.classList.remove("lit");l.disabled=false});$('puzzleProgress').textContent="○ ○ ○ ○";puzzleIndex=0}
async function showSequence(){let v=++puzzleVersion;puzzleBusy=true;resetPuzzleUI();$('puzzleText').textContent="Запомни порядок огоньков…";lamps.forEach(l=>l.disabled=true);$('repeatPuzzle').disabled=true;await wait(400);for(const n of sequence){if(v!==puzzleVersion)return;lamps[n].classList.add("lit");await wait(650);if(v!==puzzleVersion)return;lamps[n].classList.remove("lit");await wait(230)}if(v!==puzzleVersion)return;puzzleBusy=false;lamps.forEach(l=>l.disabled=false);$('repeatPuzzle').disabled=false;$('puzzleText').textContent="Теперь нажми на них в том же порядке."}
function openPuzzle(){puzzleOpen=true;puzzleAttempt=0;sequence=[0,2,1,3];state.keys.clear();state.target=null;$('puzzle').classList.remove("hidden");$('helpPuzzle').classList.add("hidden");showSequence()}
function solvePuzzle(){puzzleVersion++;puzzleOpen=false;puzzleBusy=false;state.puzzleSolved=true;$('puzzle').classList.add("hidden");burst(240,158,"#c9eeff",28);quest("Огоньки зажглись!","Иди к воротам «ПОЧТА» справа");dialog(["Ура! Теперь дорожка через озеро светится. Отлично получилось!","По пути к ёлке заглянем на зимнюю почту. Кажется, там кому-то нужна наша помощь."],null)}
lamps.forEach(el=>el.addEventListener("click",()=>{if(!puzzleOpen||puzzleBusy)return;let i=Number(el.dataset.lamp);el.classList.add("lit");setTimeout(()=>el.classList.remove("lit"),220);if(i===sequence[puzzleIndex]){puzzleIndex++;$('puzzleProgress').textContent=Array.from({length:4},(_,j)=>j<puzzleIndex?"●":"○").join(" ");if(puzzleIndex===4){puzzleBusy=true;setTimeout(solvePuzzle,500)}}else{puzzleAttempt++;puzzleIndex=0;$('puzzleText').textContent="Ничего страшного! Попробуй ещё раз.";$('puzzleProgress').textContent="○ ○ ○ ○";$('helpPuzzle').classList.remove("hidden")}}));
$('repeatPuzzle').onclick=showSequence;$('helpPuzzle').onclick=solvePuzzle;
function move(dt){
 if(state.mode!=="game"||state.dialog||puzzleOpen)return;
 let p=state.player,dx=0,dy=0;
 if(state.keys.has("ArrowLeft")||state.keys.has("a"))dx--;if(state.keys.has("ArrowRight")||state.keys.has("d"))dx++;if(state.keys.has("ArrowUp")||state.keys.has("w"))dy--;if(state.keys.has("ArrowDown")||state.keys.has("s"))dy++;
 if(dx||dy){state.target=null;state.approach=null}else if(state.target){dx=state.target.x-p.x;dy=state.target.y-p.y;if(Math.hypot(dx,dy)<3){let o=state.approach;state.target=null;state.approach=null;if(o)interact(o);return}}
 if(dx||dy){let l=Math.hypot(dx,dy),step=Math.min(56*dt,l>1&&state.target?l:Infinity);p.x=Math.max(12,Math.min(W-12,p.x+dx/l*step));p.y=Math.max(91,Math.min(H-10,p.y+dy/l*step));if(dx>.1)p.dir=1;if(dx<-.1)p.dir=-1;state.walk+=dt;}
}
function guideTarget(){
 let os=objects(), candidates=[];
 if(state.scene===0)candidates=os.filter(o=>o.kind===(state.found.has("rabbit")?"exit":"rabbit"));
 if(state.scene===1)candidates=os.filter(o=>o.kind===(state.stars===6?"exit":"star"));
 if(state.scene===2)candidates=os.filter(o=>o.kind===(state.puzzleSolved?"exit":"rabbit"));
 if(state.scene===4)candidates=os.filter(o=>o.kind===(state.mailDelivered?"exit":mailSpots.every(st=>state.found.has(st.id))?"owl":"mail"));
 if(state.scene===3)candidates=os.filter(o=>o.kind===(state.treeOn?"gift":"tree"));
 return candidates.sort((a,b)=>Math.hypot(a.x-state.player.x,a.y-state.player.y)-Math.hypot(b.x-state.player.x,b.y-state.player.y))[0];
}
function walkTo(obj){
 if(!obj||state.dialog||puzzleOpen||state.mode!=="game")return;
 let p=state.player;if(Math.hypot(obj.x-p.x,obj.y-p.y)<35){interact(obj);return}
 state.approach=obj;state.target={x:Math.max(14,Math.min(W-14,obj.x-9)),y:Math.min(H-10,obj.y+10)};
}
$('mapBtn').onclick=()=>{zoom=!zoom;camera(1)};
$('guideBtn').onclick=()=>{let obj=guideTarget();if(obj){toast(obj.label);walkTo(obj)}};
function frame(ms){let dt=Math.min(.05,(ms-(state.last||ms))/1000);state.last=ms;state.time+=dt;move(dt);state.particles=state.particles.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=14*dt;return p.life>0});camera(dt);c.save();c.translate(-Math.round(cameraX),-Math.round(cameraY));drawScene(state.time);c.restore();requestAnimationFrame(frame)}
canvas.addEventListener("pointerdown",e=>{if(state.mode==="final"){showLetter();return}if(state.mode!=="game"||state.dialog||puzzleOpen)return;let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*viewW/r.width+Math.round(cameraX),y=(e.clientY-r.top)*viewH/r.height+Math.round(cameraY);
 let obj;
 // Clicking the banner, arrows or the entire big box opens/walks to the gift instead of the tree.
 if(state.scene===3&&state.treeOn&&Math.abs(x-finalGiftSpot.x)<=78&&y>=finalGiftSpot.y-99&&y<=finalGiftSpot.y+12)obj=objects().find(o=>o.kind==="gift");
 else obj=dialogueActors().filter(o=>Math.abs(x-o.x)<=19&&y>=o.y-69&&y<=o.y-36).sort((a,b)=>Math.abs(x-a.x)-Math.abs(x-b.x))[0];
 if(!obj)obj=objects().map(o=>({o,d:Math.hypot(x-o.x,y-(o.kind==="tree"?o.y-32:o.y-9))})).filter(a=>a.d<a.o.r).sort((a,b)=>a.d-b.d)[0]?.o;
 if(obj){walkTo(obj)}else{state.approach=null;state.target={x:Math.max(12,Math.min(W-12,x)),y:Math.max(91,Math.min(H-10,y))}}});
const navKeys=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","w","a","s","d"];
window.addEventListener("keydown",e=>{if($('builder').open||["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName))return;const key=e.key.length===1?e.key.toLowerCase():e.key;if(navKeys.includes(key)&&state.mode==="game"){e.preventDefault();if(!state.dialog&&!puzzleOpen)state.keys.add(key)}if((key===" "||key==="e"||key==="Enter")&&state.mode!=="start"&&!puzzleOpen&&!(document.activeElement?.tagName==="BUTTON"&&key==="Enter")){e.preventDefault();if(!e.repeat)action()}});
window.addEventListener("keyup",e=>{state.keys.delete(e.key.length===1?e.key.toLowerCase():e.key)});
window.addEventListener("blur",()=>state.keys.clear());
document.querySelectorAll("[data-key]").forEach(b=>{let k=b.dataset.key;function stop(){state.keys.delete(k);b.classList.remove("active")}b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!state.dialog&&!puzzleOpen){state.keys.add(k);b.classList.add("active")}});b.addEventListener("pointerup",stop);b.addEventListener("pointercancel",stop);b.addEventListener("lostpointercapture",stop)});
$('dialogNext').onclick=nextDialog;$('actionBtn').onclick=action;$('replay').onclick=()=>start(gift);$('finalClose').onclick=()=>{$('ending').classList.add("hidden");$('controls').classList.remove("hidden");$('controlTip').textContent="Нажми «Действие», чтобы снова открыть письмо.";toast("С Новым годом! ✦")};
const music=$('music');music.volume=.33;let audioOn=false;
function toggleMusic(){if(audioOn){music.pause();audioOn=false;$('soundState').textContent="выкл.";$('sound').setAttribute("aria-label","Включить музыку")}else{music.play().then(()=>{audioOn=true;$('soundState').textContent="вкл.";$('sound').setAttribute("aria-label","Выключить музыку")}).catch(()=>{toast("Музыка пока недоступна");audioOn=false;})}}
$('sound').onclick=toggleMusic;
$('startBtn').onclick=()=>{start();if(!audioOn)toggleMusic()};
if(isGift){$('introTitle').textContent=gift.name+", для тебя!";$('introText').textContent="Сегодня волшебный вечер. Пройди маленькое зимнее приключение и узнай, какой сюрприз тебя ждёт…";$('builderBtn').classList.add("hidden");$('homeLink').removeAttribute("href");$('footerText').textContent="Однажды зимним вечером…"}
const builder=$('builder');let lastTemplate=templates.warm;
$('message').value=lastTemplate;
function refreshPreview(){let n=$('recipient').value.trim();$('previewName').textContent="С Новым 2027 годом"+(n?", "+n:"")+"!";$('previewTone').textContent=tones[$('tone').value];$('count').textContent=$('message').value.length+" / 1200";$('shareBox').classList.add("hidden")}
function formGift(){return cleanGift({name:$('recipient').value,sender:$('sender').value,tone:$('tone').value,message:$('message').value})}
$('builderBtn').onclick=()=>{refreshPreview();builder.showModal()};$('closeBuilder').onclick=()=>builder.close();builder.addEventListener("click",e=>{if(e.target===builder){const r=builder.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)builder.close()}});
for(const id of ["recipient","sender","message"])$(id).addEventListener("input",refreshPreview);
$('tone').addEventListener("change",()=>{if($('message').value===lastTemplate||!$('message').value.trim())$('message').value=templates[$('tone').value];lastTemplate=templates[$('tone').value];refreshPreview()});
$('giftForm').addEventListener("submit",e=>{e.preventDefault();if(!formGift().name){$('recipient').focus();return}$('giftLink').value=giftURL(formGift());$('shareBox').classList.remove("hidden");$('shareStatus').textContent="Отправь эту ссылку в Telegram или ВК. Поздравление откроется после игры.";$('shareBox').scrollIntoView({block:"nearest",behavior:"smooth"})});
$('previewBtn').onclick=()=>{if(!$('giftForm').reportValidity()||!formGift().name)return;window.open(giftURL(formGift()),"_blank","noopener")};
async function copyGift(){try{await navigator.clipboard.writeText($('giftLink').value);$('shareStatus').textContent="Ссылка скопирована! Можно отправлять."}catch{$('giftLink').focus();$('giftLink').select();try{if(document.execCommand("copy")){$('shareStatus').textContent="Ссылка скопирована! Можно отправлять.";return}}catch{}$('shareStatus').textContent="Скопируй выделенную ссылку вручную."}}
$('copyBtn').onclick=copyGift;$('shareBtn').onclick=async()=>{if(navigator.share){try{await navigator.share({title:"Маленькое новогоднее чудо",text:"Для тебя маленький новогодний сюрприз ✨",url:$('giftLink').value})}catch(e){if(e.name!=="AbortError")copyGift()}}else copyGift()};
requestAnimationFrame(frame);

window.addEventListener("hashchange",()=>location.reload());
