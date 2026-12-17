
# Motor nativo, cena offline, nenhum link externo.
trav_core=text('src/travessia.js')+'\n'+text('src/cenario-travessia.js')
trav_html=text('src/travessia.html').replace('<!--SONS-->',text('src/som.html'))
trav_run=trav_core+'\n'+text('src/travessia-web.js')
trav_style=text('src/travessia.css')+'\n'+text('src/som.css')
trav_markup=("<!doctype html><html lang='pt-BR'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
  +"<title>Estúdio de Movimento</title><style>"+trav_style+"</style>"+trav_html+"<script>\n"+libs+"\n"+trav_run+"\nencenarTravessia(")
trav_fn="\nfunction HTMLTravessia(raw=Travessia.demo()){return "+json.dumps(trav_markup,ensure_ascii=False)+"+JSON.stringify(Travessia.read(raw)).replace(/[<]/g,'\\\\u003c')+');</scr'+'ipt></html>';}\n"

