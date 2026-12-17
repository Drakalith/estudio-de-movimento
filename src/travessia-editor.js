(() => {
    const modal=$('trav-editor'),frame=$('trav-frame');
    $('abrir-travessia').onclick=()=>{
      if(training||exporting||!$('jogo-no-editor').hidden){status('Encerre o treino, o jogo ou a exportação antes.');return;}
      modal.showModal();frame.srcdoc=HTMLTravessia();
    };
    $('trav-close').onclick=()=>modal.close();
    modal.addEventListener('close',()=>{frame.srcdoc='';});
    $('trav-save').onclick=()=>SaidaPixel.download(new Blob([HTMLTravessia()],{type:'text/html'}),'Reflexo-Entre-Paginas.html');
  })();
