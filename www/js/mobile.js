(() => {
 const main=document.querySelector('main'), editor=document.querySelector('.container > .panel'), preview=document.querySelector('.preview');
 const front=document.getElementById('card'), back=document.getElementById('cardBack');
 const fields=['name','group','ra','qrText'].map(id=>document.getElementById(id));
 const photoInput=document.getElementById('photo');
 const stage=document.createElement('div');stage.className='mobile-stage';
 const track=document.createElement('div');track.className='mobile-track';
 [front,back].forEach(canvas=>{const page=document.createElement('div');page.className='mobile-page';page.append(canvas);track.append(page);});
 stage.append(track);preview.prepend(stage);
 const qrLabel=preview.querySelector('label[for="qrText"]');editor.append(qrLabel,fields[3]);
 const save=document.createElement('button');save.type='button';save.textContent='Salvar e visualizar';editor.append(save);
 const edit=document.createElement('button');edit.className='edit-toggle';edit.textContent='Editar';edit.setAttribute('aria-label','Editar registro pessoal');main.append(edit);
 const dots=document.createElement('div');dots.className='page-dots';dots.innerHTML='<button aria-label="Frente"></button><button aria-label="Verso"></button>';stage.after(dots);
 const hint=document.createElement('p');hint.className='rotate-hint';hint.textContent='Gire o celular para visualizar na horizontal';main.append(hint);
 let index=0,startX=0,startY=0,drag=false,photoData='',pending=Promise.resolve();
 const key='registro-pessoal-v2';
 function show(n){index=Math.max(0,Math.min(1,n));track.style.transform='translateX(-'+index*50+'%)';Array.from(dots.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));}
 function mode(view){
   document.body.classList.toggle('view-mode',view);show(0);if(view)window.scrollTo(0,0);
   const plugins=window.Capacitor?.Plugins;
   if(window.Capacitor?.isNativePlatform()){
     const orientation=plugins?.ScreenOrientation, status=plugins?.StatusBar;
     if(orientation){(view?orientation.lock({orientation:'landscape'}):orientation.unlock()).catch(console.warn);}
     if(status){(view?status.hide():status.show()).catch(console.warn);}
   }
 }
 function restorePhoto(data){return new Promise(resolve=>{if(!data)return resolve();const img=new Image();img.onload=()=>{photo=img;renderCard();resolve();};img.onerror=resolve;img.src=data;});}
 photoInput.addEventListener('change',()=>{const file=photoInput.files[0];if(!file)return;pending=new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');const s=Math.min(1,900/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));c.getContext('2d').drawImage(img,0,0,c.width,c.height);photoData=c.toDataURL('image/jpeg',.85);resolve();};img.onerror=resolve;img.src=reader.result;};reader.onerror=resolve;reader.readAsDataURL(file);});});
 save.onclick=async()=>{await pending;try{localStorage.setItem(key,JSON.stringify({values:fields.map(f=>f.value),photo:photoData}));}catch(e){alert('Não foi possível salvar localmente. Tente uma foto menor.');return;}mode(true);};
 edit.onclick=()=>mode(false);
 dots.children[0].onclick=()=>show(0);dots.children[1].onclick=()=>show(1);
 stage.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;drag=true;stage.setPointerCapture(e.pointerId);track.style.transition='none';});
 stage.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-startX;const limited=(index===0&&dx>0||index===1&&dx<0)?dx*.18:dx;track.style.transform='translateX(calc(-'+index*50+'% + '+limited+'px))';});
 stage.addEventListener('pointerup',e=>{if(!drag)return;drag=false;track.style.transition='';const dx=e.clientX-startX,dy=e.clientY-startY;show(index+(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)?(dx<0?1:-1):0));});
 stage.addEventListener('pointercancel',()=>{drag=false;track.style.transition='';show(index);});
 try{const stored=JSON.parse(localStorage.getItem(key)||'null');if(stored&&Array.isArray(stored.values)){fields.forEach((f,i)=>{if(typeof stored.values[i]==='string')f.value=stored.values[i];f.dispatchEvent(new Event('input'));});photoData=stored.photo||'';restorePhoto(photoData);mode(true);}else mode(false);}catch(e){mode(false);}
})();