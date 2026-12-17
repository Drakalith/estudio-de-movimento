"""Gera recorte offline a partir do visor, módulos e mesa do editor 1.7."""
from pathlib import Path
import re
R=Path(__file__).resolve().parent
def src(n):return (R / 'src' / n).read_text(encoding='utf8')
s=(R/'Estudio-Direcao-IA-v1.7.html').read_text(encoding='utf8')
blocks=[]
for label in ['modelagem','textura-pixel','motor','superficie-nos','fisica-arena','visor-3d']:
 b=re.search('<script id="'+label+'">([\\s\\S]*?)</script>',s)
 assert b,label
 t=b[1]
 if label=='visor-3d':
  changes={
   "        drawShape(p,f,alpha,flat);":"        if(p.primeiroPlano)gl.clear(gl.DEPTH_BUFFER_BIT);drawShape(p,f,alpha,flat);",
   "let yaw=.46,pitch=.30,zoom=1,lens=0,lighting=null;":"let yaw=.46,pitch=.30,zoom=1,lens=0,roll=0,lighting=null;",
   "uniform vec3 glow, haze, lampOne, lampTwo;":"uniform vec3 glow, haze, lampOne, lampTwo, ambiente;",
   "vec3 soft=vec3(.44,.54,.69)*light+":"vec3 soft=ambiente*light+",
   "'lampOne','lampTwo','emission'":"'lampOne','lampTwo','ambiente','emission'",
   "right=[c,0,-s];down=[s*p,q,c*p];forward=":"const u=[c,0,-s],v=[s*p,q,c*p];right=add(mul(u,Math.cos(roll)),mul(v,Math.sin(roll)));down=sub(mul(v,Math.cos(roll)),mul(u,Math.sin(roll)));forward=",
   "if(lighting)for(const k of ['glow','haze','lampOne','lampTwo'])gl.uniform3fv(uniform[k],lighting[k]);":"if(lighting){for(const k of ['glow','haze','lampOne','lampTwo'])gl.uniform3fv(uniform[k],lighting[k]);gl.uniform3fv(uniform.ambiente,lighting.ambiente??[.44,.54,.69]);}",
   "lens=saved.perspectiva??0;lighting=saved.luz??null;camera();":"lens=saved.perspectiva??0;roll=saved.rolagem??0;lighting=saved.luz??null;camera();",
  }
  for old,new in changes.items():
   assert t.count(old)==1,(old,t.count(old))
   t=t.replace(old,new)
 blocks.append(t)
style=src("travessia.css")+'\n'+src("som.css")+"\n#piso{padding:5px 7px;border:1px solid #667c7f;background:#182a34;color:#f7eee0;border-radius:6px;margin-left:7px}"
site=src("subterraneo.html").replace('<!--SONS-->',src("som.html"))
program='\n'.join(blocks+[src('cenario-travessia.js'),src('subterraneo.js'),src('subterraneo-arte.js'),src('subterraneo-web.js'),'\njogarSubterraneo();'])
assert '</script' not in program.lower()
(R/'A-Unica-Tocha.html').write_text("""<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>A única tocha • Estúdio de Movimento</title><style>"""+style+"</style>"+site+"<script>\n"+program+"\n</script></html>",encoding='utf8')

