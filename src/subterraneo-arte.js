'use strict';
function arteSubterraneo(){
 const make=CenarioTravessia.solid,stone=['#49535a','#697778','#5a6d6b','#536364','#66766e','#757f71'];
 const props=[],obs=[],boxes=[],res=[],stage=(id,x,y,z,w,h,d,col,o={})=>props.push(make(id,'caixa',x,y,z,w,h,d,col,{rounded:true,detalhe:4,...o}));
 let k=0;
 function wall(x0,z0,x1,z1,begin=-180,end=0){
   const span=Math.hypot(x1-x0,z1-z0),n=Math.ceil(span/35),angle=Math.atan2(-(z1-z0),x1-x0)*180/Math.PI;
   for(let y=begin,j=0;y<end;j++,y+=23){
     for(let i=0;i<n;i++){
       const d=(i+.5+(j%2?.12:-.12))/n;
       stage('bloco-'+k++,x0+d*(x1-x0),y,z0+d*(z1-z0),span/n-.7,22,13,stone[(i*7+j*5+k)%stone.length],{ry:angle});
     }
   }
 }
 wall(-123,-166,-123,111);wall(123,110,123,-162);wall(-123,-167,123,-167);
 wall(-123,108,-42,108);wall(42,108,124,108);
 wall(-42,104,-42,231);wall(44,231,44,104);
 wall(-117,228,-42,228);wall(44,228,120,228);wall(-117,228,-117,507);wall(120,506,120,229);
 wall(-116,506,-17,506);wall(65,506,119,506);wall(-14,506,-14,548);wall(62,549,62,505);
 for(const [x,z,w,d] of [[0,-35,250,282],[0,170,86,126],[1,369,250,286],[24,522,80,45]]){
   stage('base-'+k++,x,.9,z,w,17,d,'#38454b');
   for(let dx=-w/2+17;dx<=w/2-16;dx+=33)for(let dz=-d/2+16;dz<=d/2-15;dz+=31){
     const n=k,dy=(n%5)*.22;
     stage('pedra-'+k++,x+dx+(n%3)*.51,-1.1+dy,z+dz,31.3,2.2,29.8,stone[n%stone.length],{ry:(n%5-2)*.37});
   }
 }
 function arco(x,z,a,w,h){
   for(let i=0;i<12;i++){
     const t=Math.PI*i/11;
     stage('arco-'+k++,x+Math.cos(t)*w,-108-Math.sin(t)*h,z,16.6,20,16,'#8c8f7e',{r:(i-5.5)*16,detalhe:4});
   }
   for(const s of [-1,1])for(let i=0;i<6;i++)stage('pilar-'+k++,x+s*w,-114+i*19,z,16,18.3,17,stone[(i+3)%stone.length]);
 }
 arco(0,105,0,44,50);arco(1,231,0,44,53);arco(24,502,0,45,60);
 for(const x of [-111,109])for(const z of [256,394,468]){
   stage('coluna-'+k++,x,-145,z,19,145,22,'#626e66');stage('coluna-'+k++,x,-21,z,25,22,25,'#657269');
 }
 for(const [x,z] of [[-99,-73],[100,59],[-86,319],[91,385],[-71,466]]){
   stage('caixa-'+k++,x,-26,z,26,26,20,'#5d4c3c',{detalhe:5,ry:(k%5-2)*10});
   stage('aro-'+k++,x,-22,z,27,3,21,'#354546',{detalhe:6});
   stage('aro-'+k++,x,-7,z,27,2,21,'#45504a',{detalhe:6});
 }
 for(let i=0;i<8;i++){
   const x=-29+i*7.1,z=90+i*8.5;
   stage('mapa-'+i,x,-2,z,13,2,24,'#655451',{ry:-6+i*2});
 }
 stage('suporte-da-tocha',-114,-95,22,7,32,15,'#4d4a40',{detalhe:6});
 stage('haste-da-tocha',-94,-74,22,45,3,3,'#635b4d',{detalhe:6});
 for(const [j,t] of [[0,-164],[1,-74],[2,13],[3,107],[4,231],[5,308],[6,409],[7,504]])
   stage('viga-'+j,0,-188,t,j===4?90:242,14,15,'#48534d',{detalhe:5});
 // O caminho é visível pela luz fria; não há outra chama que confunda a busca da tocha.
 stage('soleira',24,-2,503,64,3,21,'#8fa0ab',{emission:.18});
 stage('luz-exterior',24,-166,547,70,166,6,'#78b5cb',{emission:.88});
 for(let i=0;i<5;i++)stage('degrau-'+i,24,-5-i*5,512+i*6,68,6+i*5,6.2,'#637fa2',{emission:.28+i*.1});
 for(const x of [-11,58])stage('moldura-'+x,x,-133,509,5,130,8,'#87ada9',{emission:.35});
 for(const [x,z,w,d] of [[0,-35,250,282],[0,170,86,127],[1,369,250,286]]){
   stage('teto-'+k++,x,-195,z,w,9,d,'#272f33',{detalhe:4});
 }
 // Perfis contínuos e uma caixa torácica vazada, reutilizados nos dois esqueletos.
 // As juntas são pais reais. Assim o crânio, os dentes e o pescoço giram em conjunto.
 function perfil(rows,n=12){
   const vertices=[],triangles=[];
   for(const [i,[y,w,d,z=0,x=0]] of rows.entries())for(let j=0;j<n;j++){
     const a=j*Math.PI*2/n;
     vertices.push(x+Math.sin(a)*w,y,z+d*Math.cos(a));
     if(i){const p=i*n+j,q=i*n+(j+1)%n;triangles.push(p-n,q-n,q,p-n,q,p);}
   }
   const last=(rows.length-1)*n;
   for(let j=1;j<n-1;j++)triangles.push(0,j+1,j,last,last+j,last+j+1);
   return {vertices,triangles};
 }
 const femur=perfil([[0,.29,.31],[.04,.5,.48],[.12,.31,.35],[.42,.21,.24],[.81,.23,.245],[.94,.49,.46],[1,.42,.37]]);
 const skull=perfil([[0,.15,.19,-.10],[.07,.33,.32,-.1],[.22,.47,.46,-.06],[.39,.50,.49,-.025],
  [.54,.465,.49,.01],[.63,.45,.43,.05],[.73,.39,.398,.08],[.81,.286,.27,.18],[1,.23,.25,.20]],18);
 const pelvic=perfil([[0,.45,.36],[.18,.5,.45],[.4,.46,.47],[.8,.315,.333],[1,.18,.19]]);
 const fire=perfil([[0,.017,.025,.01,.29],[.25,.09,.10,-.02,.06],[.55,.33,.31,.08,-.07],
   [.78,.46,.45,.0,-.01],[.96,.34,.31,.0,.05],[1,.17,.14]]);
 const arc={vertices:[],triangles:[]};
 for(let i=0;i<=15;i++)for(let j=0;j<6;j++){
   const a=(.065+i/15*.93)*Math.PI,b=j*Math.PI/3,r=1+.12*Math.sin(b);
   arc.vertices.push(.5*Math.sin(a)*r,.5+.31*Math.cos(b)-.21*Math.cos(a),-.5*Math.cos(a)*r);
   if(i){const p=i*6+j,q=i*6+(j+1)%6;arc.triangles.push(p-6,q-6,q,p-6,q,p);}
 }
 const opposite={vertices:arc.vertices.map((x,i)=>i%3===0?-x:x),triangles:[...arc.triangles].reverse()};
 function bones(id){
   const out=[],part=(key,parent,x,y,z,w,h,d,shape='capsula',color='#c8bb9f',r=0,mesh=null,options={})=>{
     const p=make(id+'-'+key,shape,x,y,z,w,h,d,color,{parent:parent?id+'-'+parent:null,r,detalhe:4,...options});
     if(mesh)p.objectMesh=mesh;
     out.push(p);return p;
   };
   const ivory='#cabea2',dark='#292623',aged='#b2a68b';
   part('torso',null,0,-101,0,4.2,35,4.7,'capsula',aged);
   for(let j=0;j<8;j++)part('vert-'+j,'torso',0,-8.6+4.14*j,-2.06,5.22,4.6,5.31,'esfera',ivory);
   part('cervical','torso',0,-14,-1.0,4.06,17,4.21);
   part('cabeca','torso',0,-34.6,-.4,18.02,20.71,18,'esfera',ivory,0,skull);
   part('maxilar','cabeca',0,18.72,4.48,10.37,5.16,8.41,'capsula',aged);
   part('nariz','cabeca',0,12.09,8.37,2.1,3.7,1.79,'losango',dark);
   part('esterno','torso',0,-2.36,5.60,3.88,20.31,2.24,'capsula',ivory);
   part('pelve','torso',0,19.4,-.47,18.4,12.6,11.49,'capsula',aged,0,pelvic);
   for(let j=-2;j<=2;j++)part('dente-'+(j+2),'cabeca',j*1.57,19.09+.10*Math.abs(j),8.39-j*j*.091,1.32,2.58,1.14,'capsula','#e2d4b3');
   for(const s of [-1,1]){
     const tag=s<0?'e':'d';
     part('orbita-'+tag,'cabeca',s*3.92,8.03,7.54,6.52,5.69,2.61,'esfera',dark,s*8);
     part('olho-'+tag,'cabeca',s*3.91,10.87,8.91,.82,.83,.71,'esfera','#f2c484',0,null,{emission:.64});
     part('zigomatico-'+tag,'cabeca',s*5.10,13.35,5.27,4.19,3.04,3.14,'esfera',ivory,s*6);
     part('clavicula-'+tag,'torso',0,-4.0,1.49,3.08,14.1,3.61,'capsula',ivory,-s*97,femur);
     part('escapula-'+tag,'torso',s*9.5,-6.8,-2.17,6.28,10.06,4.24,'capsula',aged,s*15);
     part('ombro-'+tag,'torso',s*13,-6.4,.01,5.34,26.31,5.50,'capsula',ivory,-s*9,femur);
     part('antebraco-'+tag,'ombro-'+tag,0,23,0,4.39,21.06,4.27,'capsula',ivory,0,femur,{rx:14});
     part('radio-'+tag,'antebraco-'+tag,s*1.74,.34,.53,1.68,19.56,1.45,'capsula',aged);
     part('mao-'+tag,'antebraco-'+tag,0,19,0,4.74,6.34,3.4,'capsula',ivory);
     for(let j=0;j<4;j++)part('dedo-'+tag+j,'mao-'+tag,s*(j-1.5)*1.03,4.26,.68,.91,5.77-.4*Math.abs(j-1),1.13,'capsula',aged,-s*(j-1)*4,null,{rx:23});
     part('coxa-'+tag,'torso',s*5.2,25.15,0,6.27,36.8,6.03,'capsula',ivory,-s*3,femur);
     part('patela-'+tag,'coxa-'+tag,0,32.9,1.6,4.31,4.9,2.93,'esfera',aged);
     part('tibia-'+tag,'coxa-'+tag,0,34.3,.13,5.30,34.26,4.69,'capsula',ivory,0,femur);
     part('fibula-'+tag,'tibia-'+tag,s*2.13,1.02,-.81,1.86,32.11,1.94,'capsula',aged);
     part('pe-'+tag,'tibia-'+tag,0,31.9,3.01,7.42,8.76,15.37,'capsula',aged);
     for(let i=0;i<6;i++){
       const w=9.37+Math.sin(i*.62)*3.26;
       part('costela-'+tag+'-'+i,'torso',s*.92,-4.0+i*3.54,0,w*2.0,3.91,13.2,'capsula',ivory,s*4,s<0?opposite:arc);
     }
   }
   return out;
 }
 return {props,bones,fire};
}
