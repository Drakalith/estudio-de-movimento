'use strict';
// Dinâmica reduzida de equilíbrio. Coordenadas do Estúdio: Y aponta para baixo;
// a altura da simulação é positiva para cima. Uma unidade = 1 cm. Sem dependências.
const Equilibrio=(()=>{
  const STEP=1/120,DEG=180/Math.PI,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const RAD=Math.PI/180;
  const modeNames={apoio:'Em pé',ar:'No ar',corrigindo:'Compensando',queda:'Perdendo apoio',chao:'Caído',erguendo:'Levantando'};
  function profile(parts,actor){
    const M=Movimento,ids=M.descendants(parts,actor.id),family=parts.filter(q=>ids.has(q.id));
    const feet=family.filter(p=>p.papelRig==='pe');
    if(feet.length!==2||actor.papelRig!=='raiz')return null;
    const pose=M.world(family),root=pose.get(actor.id);
    const local=(p,x,y,z)=>{const b=M.point(pose.get(p.id),x,y,z);return M.localVector(root.basis,[b.x-root.x,b.y-root.y,b.z-root.z]);};
    const soles=feet.map(q=>{
      const sole=family.find(s=>s.parent===q.id&&s.id.endsWith('-sola-'+q.id.slice(-1)))??q;
      const [x,y,z]=local(sole,0,sole.h,0);
      return {id:q.id,x,y,z,radius:Math.min(sole.w*.39,12)};
    }).sort((a,b)=>a.x-b.x);
    if(soles[0].x>=0||soles[1].x<=0||soles[1].x-soles[0].x<8)return null;
    const D=Math.max(...soles.map(q=>q.y));
    if(D<20||D>450)return null;
    const hull=[];
    let mass=0,momentY=0,momentX=0;
    for(const q of family){
      if(q.collider===false)continue;
      const m=M.massOf(q),centroid=local(q,0,q.h*.5,0);
      mass+=m;momentY+=m*centroid[1];momentX+=m*centroid[0];
      if(soles.some(s=>s.id===q.id||s.id===q.parent))continue;
      for(const x of [-q.w/2,q.w/2])for(const y of [0,q.h])hull.push(local(q,x,y,0));
    }
    return {D,soles,hull,cg:mass?momentY/mass:D*.33,cx:mass?momentX/mass:0};
  }
  function create(parts,actor,opts={}){
    const body=profile(parts,actor);if(!body)return null;
    const {D,soles,hull}=body,events=[],g=clamp(opts.gravity??290,10,1000);
    const reach=clamp(D*.078,4,10),standHeight=Math.max(20,D-body.cg);
    const emit=(kind,detail={})=>{
      const event={tipo:kind,t:Number(s.t.toFixed(4)),...detail};
      if(events.length>=100)events.shift();events.push(event);opts.onEvent?.(event);
    };
    let carry=0,s;
    function reset(lift=0){
      carry=0;events.length=0;
      s={phase:lift>.01?'ar':'apoio',t:0,u:0,idle:0,y:D+Math.max(0,lift),vy:0,a:0,w:0,drift:0,
        hit:0,impact:0,supported:!lift,left:!lift,right:!lift,lh:0,rh:0,error:0,margin:0,offset:0,
        lean:0,settle:0,push:0,roll:0,recovery:0,stumble:0,falls:0,recovered:0,lastMaterial:'pedra',contact:'nenhum'};
    }
    reset(opts.lift);
    function change(phase){
      if(s.phase===phase)return;
      s.phase=phase;s.u=0;emit(phase,{inclinacao:+(s.a*DEG).toFixed(2)});
    }
    function jump(velocity=178){
      if(!s.supported||!['apoio','corrigindo'].includes(s.phase)||Math.abs(s.a)>.14)return false;
      s.vy=clamp(velocity,10,315);s.supported=s.left=s.right=false;
      s.contact='nenhum';s.impact=0;s.hit=0;s.stumble=0;
      change('ar');emit('salto',{velocidade:s.vy});return true;
    }
    function nudge(omega){
      if(!Number.isFinite(omega))return;
      s.w+=clamp(omega,-3.5,3.5);emit('impulso',{velocidadeAngular:s.w});
      if(s.supported&&Math.abs(s.w)>1.6)change('queda');
    }
    function ground(x,z,terrain,cap){
      let top=0,material='pedra',id='solo';
      for(const o of terrain){
        if(o.kind==='moeda'||o.kind==='botao'||o.kind==='sensor'||o.open||o.h>cap+.02)continue;
        if(Math.abs(x-o.x)<=o.w/2&&Math.abs(z-(o.z??0))<=o.d/2&&o.h>=top){
          top=o.h;material=o.material||'madeira';id=o.id;
        }
      }
      return {h:top,material,id};
    }
    function integrate(world){
      const dt=STEP;s.t+=dt;s.u+=dt;s.hit=Math.max(0,s.hit-dt*3.2);
      const angle=world.heading*RAD,c=Math.cos(angle),r=Math.sin(angle);
      const local=(x,z)=>[world.x+x*c+z*r,world.z-x*r+z*c];
      const at=(x,z,max)=>{const p=local(x,z);return ground(p[0],p[1],world.terrain,max);};
      const oldA=s.a,oldY=s.y,was=s.supported;
      const falling=s.phase==='queda',down=s.phase==='chao',getting=s.phase==='erguendo';
      // O clipe é uma intenção. O torque muda com a margem de apoio e a velocidade.
      if(falling){
        const dir=Math.sign(s.a||s.w||s.error||1);
        const torque=dir*g/standHeight*(Math.sin(Math.abs(s.a))+.38)-s.w*.66;
        s.w+=torque*dt;
      }else if(down){
        s.w*=Math.exp(-dt*15);
      }else if(getting){
        // Motor PD, amortecido, dirigido à postura neutra. Sem clipe de levantar.
        s.w+=clamp(-24*s.a-9.5*s.w,-15,15)*dt;
      }else if(was){
        const target=clamp((s.lh-s.rh)/(soles[1].x-soles[0].x),-.12,.12);
        const destabilize=clamp(s.error/standHeight,-1,1)*g/standHeight;
        s.w+=(-52*(s.a-target)-11*s.w+destabilize)*dt;
      }else s.w*=Math.exp(-dt*.8);
      s.a+=s.w*dt;
      const stop=1.49;
      if(Math.abs(s.a)>stop){
        s.a=Math.sign(s.a)*stop;
        // A restrição lateral do tronco dissipa a energia, em vez de atravessar o chão.
        s.w=-s.w*.06;
      }
      const sin=Math.sin(s.a),cos=Math.cos(s.a);
      const shift=D*sin*.80;
      const landingCap=Math.max(reach,oldY-D*Math.cos(oldA)+reach+Math.abs(s.vy)*dt);
      const pads=soles.map(q=>{
        const x=q.x*cos-q.y*sin+shift;
        const h=at(x,q.z,Math.max(landingCap,s.phase==='ar'?0:Math.max(s.lh,s.rh)+reach));
        return {...h,x,y:q.y*cos+q.x*sin,radius:q.radius};
      });
      s.lh=pads[0].h;s.rh=pads[1].h;
      let floor=Math.max(...pads.map(p=>p.y+p.h));
      let bodyContact=false;
      if(Math.abs(s.a)>.27){
        for(const [x,y,z] of hull){
          const sample=at(x*cos-y*sin+shift,z,oldY+reach);
          const limit=x*sin+y*cos+sample.h;
          if(limit>floor){bodyContact=true;floor=limit;}
        }
      }
      s.vy-=g*dt;s.y+=s.vy*dt;
      const descending=s.vy<=0,impact=Math.max(0,-s.vy);
      // Só aterrissa descendo: nada "gruda" os pés ao teto de uma plataforma na subida.
      s.supported=descending&&s.y<=floor+(was?1.35:.001);
      if(s.supported){
        s.y=floor;s.vy=0;
      }else if((falling||down||getting)&&s.y<floor){s.y=floor;s.vy=0;s.supported=true;}
      const reachLoaded=bodyContact?1:reach;
      s.left=s.supported&&s.y-pads[0].h-pads[0].y<=reachLoaded;
      s.right=s.supported&&s.y-pads[1].h-pads[1].y<=reachLoaded;
      const active=pads.filter((p,i)=>i?s.right:s.left);
      const center=shift+body.cx*cos-body.cg*sin;
      const lower=active.length?Math.min(...active.map(p=>p.x-p.radius)):center;
      const upper=active.length?Math.max(...active.map(p=>p.x+p.radius)):center;
      s.error=center-clamp(center,lower,upper);s.margin=Math.min(center-lower,upper-center);
      s.contact=s.left&&s.right?'ambos':s.left?'esquerdo':s.right?'direito':s.supported?'corpo':'nenhum';
      if(!s.supported&&!falling&&!down&&!getting&&s.phase!=='ar')change('ar');
      if(s.supported&&!was&&!falling&&!down&&!getting){
        const h=active[0]??pads[0];s.lastMaterial=h.material;
        s.impact=impact;s.hit=clamp(impact/165,0,1);
        // Impulso angular ≈ braço de alavanca × Δv / raio de giração².
        const lever=active.length===1?center-h.x:0;
        const asym=clamp((Math.abs(s.lh-s.rh)-reach)/(reach*1.8),0,1);
        const impulse=lever*impact/(D*D*.095+lever*lever)*1.6*asym;
        s.w+=impulse;
        emit('pouso',{apoio:s.contact,impacto:+impact.toFixed(2),material:s.lastMaterial,torque:+impulse.toFixed(3),erro:+s.error.toFixed(3)});
        if(Math.abs(s.w)>1.28&&Math.abs(s.error)>1.8||Math.abs(s.a)>.5){
          s.stumble=Math.sign(s.w||s.error);change('queda');
        }else change('corrigindo');
      }
      if(s.supported&&['apoio','corrigindo'].includes(s.phase)){
        s.offset=Math.abs(s.error)>1?s.offset+dt:0;
        if(Math.abs(s.a)>.48||(s.offset>.28&&Math.abs(s.lh-s.rh)>reach)){
          s.stumble=Math.sign(s.error||s.lh-s.rh);s.w+=s.stumble*.9;change('queda');
        }else if(s.phase==='corrigindo'&&s.u>.18&&Math.abs(s.w)<.1&&Math.abs(s.a)<.16)change('apoio');
      }
      if(s.phase==='queda'&&Math.abs(s.a)>1.17&&s.supported&&bodyContact&&Math.abs(s.w)<.36){
        s.falls++;s.settle=0;change('chao');emit('impacto',{material:s.lastMaterial});
      }
      if(s.phase==='chao'){
        s.settle=s.supported&&Math.abs(s.w)<.3&&Math.abs(s.vy)<3?s.settle+dt:0;
        // Procura dois apoios válidos próximos. Sem base estável, não força a recuperação.
        const validAt=dx=>{
          const levels=soles.flatMap(q=>[-1,0,1].map(i=>at(q.x+dx+i*q.radius*1.25,q.z,10000).h));
          return Math.max(...levels)-Math.min(...levels)<=reach&&Math.max(...levels)<D*.55;
        };
        s.push=0;
        if(s.settle>.35&&world.recover!==false){
          if(validAt(0)){change('erguendo');s.recovery=0;}
          else{
            const sign=Math.sign(s.a||s.error||1);
            for(const d of [sign,-sign]){
              if([18,30,45,60].some(dx=>validAt(d*dx))){s.push=d*66;break;}
            }
          }
        }
      }else s.push=0;
      if(s.phase==='erguendo'&&s.supported){
        s.recovery+=dt;
        if(Math.abs(s.a)<.045&&Math.abs(s.w)<.2&&s.left&&s.right){
          s.recovered++;s.settle=0;change('apoio');emit('recuperou');
        }
      }
      if(!Number.isFinite(s.y+s.a+s.w))throw Error('Instabilidade numérica no equilíbrio.');
      s.roll=s.a*DEG;s.lean=D*Math.sin(s.a)*.8;
      // Apoio extra dos braços durante a recuperação: deslocamento no eixo lateral do corpo.
      if(s.push){const d=s.push*dt;s.drift+=d;world.x+=d*c;world.z-=d*r;}
    }
    function advance(seconds,world){
      carry+=clamp(seconds,0,.16);while(carry+1e-10>=STEP){integrate(world);carry-=STEP;}
      return state();
    }
    function state(){return {...s,rotulo:modeNames[s.phase],elevar:s.y-D,bloqueio:['queda','chao','erguendo'].includes(s.phase),D};}
    function stone(kind,x,z,heading=0){
      if(!['esq','dir','ambos','baixo'].includes(kind))return null;
      const offset=kind==='ambos'?0:kind==='dir'?soles[1].x:soles[0].x;
      const h=heading*RAD,axisX=Math.abs(Math.cos(h))>=Math.abs(Math.sin(h));
      const narrow=kind==='ambos'?80:22;
      return {id:'__bloco',kind:'plataforma',x:x+offset*Math.cos(h),z:z-offset*Math.sin(h),
        w:axisX?narrow:48,d:axisX?48:narrow,h:kind==='baixo'?5:33,material:'madeira'};
    }
    return {reset,jump,nudge,advance,state,events,stone,body};
  }
  return Object.freeze({create,profile,STEP});
})();
