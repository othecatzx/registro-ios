(() => {
 const main=document.querySelector('main'), editor=document.querySelector('.container > .panel'), preview=document.querySelector('.preview');
 const front=document.getElementById('card'), back=document.getElementById('cardBack');
 const fields=['name','group','ra','qrText'].map(id=>document.getElementById(id));
 const photoInput=document.getElementById('photo');
 const stage=document.createElement('div');stage.className='mobile-stage';
 const track=document.createElement('div');track.className='mobile-track';
 [front,back].forEach(canvas=>{const page=document.createElement('div');page.className='mobile-page';page.append(canvas);track.append(page);});
 stage.append(track);preview.prepend(stage);
 const qrLabel=preview.querySelector('label[for="qrText"]');qrLabel.textContent='Conteúdo do QR Code pessoal (texto livre)';editor.append(qrLabel,fields[3]);
 const qrHelp=document.createElement('small');qrHelp.textContent='Escolha o texto que deseja incluir no QR informativo. O código sempre identifica o registro como não oficial.';editor.append(qrHelp);
 const qrPreview=document.createElement('canvas');qrPreview.width=200;qrPreview.height=200;qrPreview.style.cssText='width:140px;height:140px;margin:12px auto;background:white';editor.append(qrPreview);
 function updateQRPreview(){const holder=document.createElement('div');try{new QRCode(holder,{text:'Registro pessoal nao oficial. '+(fields[3].value.trim()||'Sem informacao adicional.'),width:168,height:168,correctLevel:QRCode.CorrectLevel.M});const src=holder.querySelector('canvas');const g=qrPreview.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,200,200);if(src)g.drawImage(src,16,16,168,168);}catch(e){console.warn(e);}}
 fields[3].addEventListener('input',updateQRPreview);updateQRPreview();
 const save=document.createElement('button');save.type='button';save.textContent='Salvar e visualizar';editor.append(save);
 const edit=document.createElement('button');edit.className='edit-toggle';edit.textContent='Configurações';edit.setAttribute('aria-label','Configurações do registro pessoal');main.append(edit);
 const dots=document.createElement('div');dots.className='page-dots';dots.innerHTML='<button aria-label="Frente"></button><button aria-label="Verso"></button>';stage.after(dots);
 const hint=document.createElement('p');hint.className='rotate-hint';hint.textContent='Gire o celular para visualizar na horizontal';main.append(hint);
 let index=0,startX=0,startY=0,drag=false,photoData='',pending=Promise.resolve();
 const key='registro-pessoal-v2';
 const pinKey='registro-pessoal-pin-v1';
 async function digest(pin,salt){const data=new TextEncoder().encode(salt+':'+pin);const hash=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');}
 async function setupPin(){const pin=prompt('Crie um PIN de 6 dígitos para proteger a edição.');if(pin===null)return false;if(!/^\d{6}$/.test(pin)){alert('Use exatamente 6 dígitos.');return false;}if(prompt('Confirme o PIN:')!==pin){alert('Os PINs não coincidem.');return false;}const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem(pinKey,JSON.stringify({salt,hash:await digest(pin,salt)}));return true;}
 let attempts=0,blockedUntil=0;
 async function unlock(){if(Date.now()<blockedUntil){alert('Muitas tentativas. Aguarde 30 segundos.');return false;}const record=JSON.parse(localStorage.getItem(pinKey)||'null');if(!record)return setupPin();const pin=prompt('Digite o PIN das configurações:');if(pin===null)return false;if(await digest(pin,record.salt)!==record.hash){if(++attempts>=5){blockedUntil=Date.now()+30000;attempts=0;}alert('PIN incorreto.');return false;}attempts=0;return true;}
 function show(n){index=Math.max(0,Math.min(1,n));track.style.transform='translateX(-'+index*50+'%)';Array.from(dots.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));}
 function mode(view){
   document.body.classList.remove('home-mode');document.getElementById('homeScreen').hidden=true;document.body.classList.toggle('view-mode',view);show(0);if(view)window.scrollTo(0,0);
   const plugins=window.Capacitor?.Plugins;
   if(window.Capacitor?.isNativePlatform()){
     const orientation=plugins?.ScreenOrientation, status=plugins?.StatusBar;
     if(orientation){(view?orientation.lock({orientation:'landscape'}):orientation.lock({orientation:'portrait'})).catch(console.warn);}
     if(status){(view?status.hide():status.show()).catch(console.warn);}
   }
 }
 function hasSaved(){try{return Array.isArray(JSON.parse(localStorage.getItem(key)||'null')?.values);}catch(e){return false;}}
 function homeMode(){mode(false);document.getElementById('homeName').textContent=fields[0].value.trim().toUpperCase();document.body.classList.add('home-mode');document.getElementById('homeScreen').hidden=false;}
 function openCard(side=0){if(!hasSaved()){mode(false);return;}mode(true);show(side);}
 async function openSettings(focusPhoto=false){try{if(!hasSaved()||await unlock()){mode(false);if(focusPhoto)photoInput.scrollIntoView({block:'center'});}}catch(e){console.warn(e);}}
 document.getElementById('homeCard').onclick=()=>openCard();
 document.getElementById('homeQr').onclick=()=>openCard(1);
 document.getElementById('homeSettings').onclick=()=>openSettings();
 document.getElementById('homePhoto').onclick=()=>openSettings(true);
 const homeBack=document.createElement('button');homeBack.className='home-back';homeBack.textContent='Início';homeBack.onclick=homeMode;main.append(homeBack);
 let wasInactive=false;
 const resume=active=>{if(!active){wasInactive=true;return;}if(wasInactive&&hasSaved()&&document.body.classList.contains('view-mode'))homeMode();wasInactive=false;};
 const appPlugin=window.Capacitor?.Plugins?.App;
 if(appPlugin?.addListener)appPlugin.addListener('appStateChange',({isActive})=>resume(isActive)).catch(console.warn);
 document.addEventListener('visibilitychange',()=>resume(!document.hidden));
 function restorePhoto(data){return new Promise(resolve=>{if(!data)return resolve();const img=new Image();img.onload=()=>{photo=img;renderCard();resolve();};img.onerror=resolve;img.src=data;});}
 photoInput.addEventListener('change',()=>{const file=photoInput.files[0];if(!file)return;pending=new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');const s=Math.min(1,900/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));c.getContext('2d').drawImage(img,0,0,c.width,c.height);photoData=c.toDataURL('image/jpeg',.85);resolve();};img.onerror=resolve;img.src=reader.result;};reader.onerror=resolve;reader.readAsDataURL(file);});});
 save.onclick=async()=>{await pending;try{if(!localStorage.getItem(pinKey)&&!await setupPin())return;localStorage.setItem(key,JSON.stringify({values:fields.map(f=>f.value),photo:photoData}));}catch(e){alert('Não foi possível salvar localmente. Tente uma foto menor.');return;}mode(true);};
 edit.onclick=async()=>{try{if(await unlock())mode(false);}catch(e){alert('Não foi possível abrir as configurações neste ambiente.');}};
 dots.children[0].onclick=()=>show(0);dots.children[1].onclick=()=>show(1);
 stage.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;drag=true;stage.setPointerCapture(e.pointerId);track.style.transition='none';});
 stage.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-startX;const limited=(index===0&&dx>0||index===1&&dx<0)?dx*.18:dx;track.style.transform='translateX(calc(-'+index*50+'% + '+limited+'px))';});
 stage.addEventListener('pointerup',e=>{if(!drag)return;drag=false;track.style.transition='';const dx=e.clientX-startX,dy=e.clientY-startY;show(index+(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)?(dx<0?1:-1):0));});
 stage.addEventListener('pointercancel',()=>{drag=false;track.style.transition='';show(index);});
 try{const stored=JSON.parse(localStorage.getItem(key)||'null');if(stored&&Array.isArray(stored.values)){fields.forEach((f,i)=>{if(typeof stored.values[i]==='string')f.value=stored.values[i];f.dispatchEvent(new Event('input'));});photoData=stored.photo||'';restorePhoto(photoData);homeMode();}else mode(false);}catch(e){mode(false);}finally{document.documentElement.classList.add('ready');}
})();
