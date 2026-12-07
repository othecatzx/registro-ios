(() => {
 const preview=document.querySelector('.preview');
 const front=document.getElementById('card'), back=document.getElementById('cardBack');
 const stage=document.createElement('div');stage.className='mobile-stage';
 const track=document.createElement('div');track.className='mobile-track';
 [front,back].forEach((canvas,i)=>{const page=document.createElement('div');page.className='mobile-page';page.append(canvas);const note=document.createElement('p');note.className='model-note';note.textContent='Registro pessoal não oficial';page.append(note);track.append(page);});
 stage.append(track);preview.prepend(stage);
 const controls=document.createElement('div');controls.className='mobile-controls';
 controls.innerHTML='<button type="button" aria-label="Frente">Frente</button><button type="button" aria-label="Verso">Verso</button>';
 stage.after(controls);
 let index=0,startX=0,startY=0;
 function show(n){index=Math.max(0,Math.min(1,n));track.style.transform='translateX(-'+index*50+'%)';Array.from(controls.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));}
 controls.children[0].onclick=()=>show(0);controls.children[1].onclick=()=>show(1);
 stage.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY;},{passive:true});
 stage.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))show(index+(dx<0?1:-1));},{passive:true});
 const main=document.querySelector('main'), editor=document.querySelector('.container > .panel');
 const toggle=document.createElement('button');toggle.className='edit-toggle';toggle.textContent='Editar dados';toggle.onclick=()=>{const open=editor.classList.toggle('editor-open');toggle.textContent=open?'Fechar edição':'Editar dados';};main.append(toggle);
 show(0);
})();