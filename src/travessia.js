'use strict';
// Travessias: áreas, gatilhos espaciais, retornos de controle e efeitos declarativos.
const Travessia=(()=>{
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const names=['plataforma','vagao','forja'];
  const label={plataforma:'Plataforma',vagao:'Dentro do vagão',forja:'Forja'};
  const texts={plataforma:'Ande até o fim da plataforma. Leia a inscrição no túnel.',chegando:'O trem está chegando. Afaste-se da borda.',embarcar:'Entre no vagão quando as portas abrirem.',vagao:'Aproxime-se da janela e olhe os trilhos.',forja:'Aproxime-se do diário na bancada.',fim:'O diário está aberto. Você pode continuar explorando a forja.'};
  const raw={versao:1,nome:'O Reflexo Entre Páginas',andar:134,metrô:{letreiro:'Você já disse isso antes.',puxada:2.7},pausa:.46,
    zonas:{plataforma:{inicio:[-48,161],limites:[-101,49,121,594],alvo:[-12,477],raio:86},
      vagao:{inicio:[97,446],limites:[80,165,342,548],alvo:[141,520],raio:44},
      forja:{inicio:[40,-80],limites:[-138,125,-118,125],alvo:[-59,53],raio:51}},
    travessia:{trilhos:3.15,escuro:.76,escrita:2.88},
    cues:{embarque:'porta',viagem:'trem',papel:'pena',fundo:'fogo'}};
  function exigir(b,msg){if(!b)throw Error('Travessia: '+msg+'.');}
  function read(o){
    const text=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
    const n=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
    const v2=v=>Array.isArray(v)&&v.length===2&&v.every(x=>n(x,-900,900));
    exigir(o&&o.versao===1&&text(o.nome,65)&&n(o.andar,70,180),'título, versão ou velocidade inválidos');
    exigir(text(o.metrô?.letreiro,76)&&n(o.metrô.puxada,1.3,7)&&n(o.pausa,.30,1.5),'tempo ou inscrição inválida');
    const zonas={};
    for(const k of names){
      const z=o.zonas?.[k],b=z?.limites;
      exigir(Array.isArray(b)&&b.length===4&&b.every(x=>n(x,-900,900))&&b[0]<b[1]&&b[2]<b[3]&&v2(z.inicio)&&v2(z.alvo)&&n(z.raio,18,100),'zona '+k+' inválida');
      const dentro=([x,y])=>x>=b[0]&&x<=b[1]&&y>=b[2]&&y<=b[3];
      exigir(dentro(z.inicio)&&dentro(z.alvo)&&dist(z.inicio,z.alvo)>z.raio,'zona '+k+' não separa a entrada da ação');
      zonas[k]={inicio:[...z.inicio],limites:[...b],alvo:[...z.alvo],raio:z.raio};
    }
    const t=o.travessia;
    exigir(n(t?.trilhos,1.8,8)&&n(t.escuro,.5,1.4)&&n(t.escrita,1.8,8),'tempos de corte inválidos');
    const cues={};
    for(const k of ['embarque','viagem','papel','fundo']){
      const allowed={embarque:['porta','passo','batida'],viagem:['trem','vento'],papel:['pena','passo'],fundo:['fogo','vento']};
      exigir(allowed[k].includes(o.cues?.[k]),'som '+k+' inválido');cues[k]=o.cues[k];
    }
    return {versao:1,nome:o.nome.trim(),andar:o.andar,metrô:{letreiro:o.metrô.letreiro.trim(),puxada:o.metrô.puxada},pausa:o.pausa,zonas,
      travessia:{trilhos:t.trilhos,escuro:t.escuro,escrita:t.escrita},cues};
  }
  const demo=()=>read(raw);
  function sim(input,emit=()=>{}){
    const c=read(input),events=[];
    const times=c.travessia,paper=times.trilhos+times.escuro+c.pausa,duration=paper+times.escrita;
    let zona='plataforma',fase='plataforma',p=[...c.zonas.plataforma.inicio],time=0,age=0,arrival=0,look=0,step=0,touched=false;
    let progress=0,writing=false,inMotion=0,paused=false;
    function mark(tipo,detail={}){
      const v={tipo,tempo:+time.toFixed(4),fase,zona,...detail};
      if(events.length===512)events.shift();
      events.push(v);emit(v);
    }
    function enter(next){
      zona=fase=next;p=[...c.zonas[next].inicio];age=0;look=0;
      mark('entrada');mark('controle',{ativo:true});
    }
    function action(){
      if(paused||fase==='corte'||fase==='chegando'||fase==='fim')return false;
      if(fase==='embarcar'){
        if(dist(p,[43,443])>54)return false;
        mark('embarque');enter('vagao');return true;
      }
      if(dist(p,c.zonas[zona].alvo)>c.zonas[zona].raio)return false;
      if(fase==='plataforma'){
        mark('letreiro',{texto:c.metrô.letreiro});fase='chegando';arrival=0;age=0;return true;
      }
      if(fase==='vagao'){
        fase='corte';age=0;progress=0;look=0;writing=false;
        mark('controle',{ativo:false});mark('viagem',{som:c.cues.viagem,duracao:times.trilhos});return true;
      }
      if(fase==='forja'){
        fase='fim';touched=true;mark('diario');return true;
      }
      return false;
    }
    function move(dt,dx,dz){
      const b=c.zonas[zona].limites,zero=Math.hypot(dx,dz);
      const old=[...p],v=c.andar*dt/(Math.max(1,zero));
      p=[clamp(p[0]+v*dx,b[0],b[1]),clamp(p[1]+v*dz,b[2],b[3])];
      // Piso estático e pano de fundo não simulam física de trem. Os bancos e a fornalha são volumes navegáveis.
      const hit=zona==='forja'?[[-37,36,-11,37],[-132,-67,26,110]]:
        zona==='vagao'?[[144,180,370,414],[144,180,458,500]]:[[-113,-74,345,364],[-113,-74,219,239]];
      for(const r of hit){
        const inRect=(x,y)=>x>r[0]&&x<r[1]&&y>r[2]&&y<r[3];
        if(inRect(...p)){
          if(!inRect(old[0],p[1]))p[0]=old[0];
          else if(!inRect(p[0],old[1]))p[1]=old[1];
          else p=old;
        }
      }
      inMotion=dist(old,p);step+=inMotion;
      if(step>=46){step%=46;mark('passo',{material:zona==='vagao'?'metal':'pedra'});}
    }
    function tick(dt,dx=0,dz=0,orbit=0){
      if(paused)return state();
      dt=Number.isFinite(dt)?clamp(dt,0,.05):0;
      dx=Number.isFinite(dx)?clamp(dx,-1,1):0;dz=Number.isFinite(dz)?clamp(dz,-1,1):0;
      if(Number.isFinite(orbit))look=clamp(look+orbit,-2.85,2.85);
      time+=dt;age+=dt;inMotion=0;
      if(fase==='corte'){
        progress=age;
        if(age>=times.trilhos&&!events.some(e=>e.tipo==='silencio'))mark('silencio');
        if(age>=paper&&!writing){writing=true;mark('escrita',{som:c.cues.papel});}
        if(age>=duration){enter('forja');mark('fogueira',{som:c.cues.fundo});}
      }else{
        if(fase==='chegando'){
          arrival=clamp(age/c.metrô.puxada,0,1);
          if(arrival===1){fase='embarcar';age=0;mark('porta',{som:c.cues.embarque});}
        }
        move(dt,dx,dz);
      }
      return state();
    }
    function state(){
      let stage='jogavel';
      if(fase==='corte')stage=age<times.trilhos?'subida':age<paper?'escuro':age<paper+.32?'risco':'escrita';
      const aim=fase==='embarcar'?[43,443]:c.zonas[zona].alvo;
      const near=dist(p,aim)<=(fase==='embarcar'?54:c.zonas[zona].raio);
      return {zona,fase,stage,tempo:time,idade:age,progress,chegada:arrival,xy:[...p],near,aim:[...aim],dir:look,
        controle:fase!=='corte'&&!paused,fim:touched,pause:paused,deslocamento:inMotion,escrita:writing,events:[...events],
        acao:!near?'':({plataforma:'Ler a inscrição',embarcar:'Entrar no vagão',vagao:'Olhar pela janela',forja:'Abrir o diário'})[fase]??'',
        cap:fase==='corte'?stage==='subida'?'O túnel está subindo.':stage==='risco'?'[Pena risca o pergaminho]':stage==='escrita'?'E assim, o viajante cruzou o Espelho Vivo…':'':texts[fase]??''};
    }
    return {tick,action,state,pause:b=>{paused=!!b;},label:k=>label[k],config:c};
  }
  return Object.freeze({demo,read,sim});
})();
