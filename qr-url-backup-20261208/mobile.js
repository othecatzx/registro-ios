(() => {
 const main=document.querySelector('main'), editor=document.querySelector('.container > .panel'), preview=document.querySelector('.preview');
 const front=document.getElementById('card'), back=document.getElementById('cardBack');
 const fields=['name','group','ra','qrText','refDate'].map(id=>document.getElementById(id));
 const photoInput=document.getElementById('photo');
 const stage=document.createElement('div');stage.className='mobile-stage';
 const track=document.createElement('div');track.className='mobile-track';
 [front,back].forEach(canvas=>{const page=document.createElement('div');page.className='mobile-page';page.append(canvas);track.append(page);});
 stage.append(track);preview.prepend(stage);
 const qrLabel=preview.querySelector('label[for="qrText"]');qrLabel.hidden=true;fields[3].type='hidden';fields[3].value='Registro pessoal não oficial — não comprova vínculo estudantil.';fields[3].dispatchEvent(new Event('input'));
 const qrPreview=document.createElement('canvas');qrPreview.width=200;qrPreview.height=200;qrPreview.style.cssText='width:140px;height:140px;margin:12px auto;background:white';qrPreview.hidden=true;editor.append(qrPreview);
function updateQRPreview() {
    const holder = document.createElement('div');
    try {
        new QRCode(holder, {
            text: fields[3].value.trim(),
            width: 168,
            height: 168,
            correctLevel: QRCode.CorrectLevel.M
        });

        const src = holder.querySelector('canvas');
        const g = qrPreview.getContext('2d');

        g.fillStyle = '#fff';
        g.fillRect(0, 0, 200, 200);

        if (src) g.drawImage(src, 16, 16, 168, 168);
    } catch (e) {
        console.warn(e);
    }
}
 fields[3].addEventListener('input',updateQRPreview);updateQRPreview();
 const save=document.createElement('button');save.type='button';save.id='saveRegistration';save.textContent='Salvar';editor.append(save);
 const dots=document.createElement('div');dots.className='page-dots';dots.innerHTML='<button aria-label="Frente"></button><button aria-label="Verso"></button>';stage.after(dots);
 const hint=document.createElement('p');hint.className='rotate-hint';hint.textContent='Gire o celular para visualizar na horizontal';main.append(hint);
 let index=0,startX=0,startY=0,drag=false,photoData='',pending=Promise.resolve();
 const key='registro-pessoal-v2';
 const pinKey='registro-pessoal-pin-v1';
 async function digest(pin,salt){const data=new TextEncoder().encode(salt+':'+pin);const hash=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');}
 async function setupPin(){const pin=prompt('Crie um PIN de 6 dígitos para proteger a edição.');if(pin===null)return false;if(!/^\d{6}$/.test(pin)){alert('Use exatamente 6 dígitos.');return false;}if(prompt('Confirme o PIN:')!==pin){alert('Os PINs não coincidem.');return false;}const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem(pinKey,JSON.stringify({salt,hash:await digest(pin,salt)}));return true;}
 let attempts=0,blockedUntil=0;
 function show(n){index=Math.max(0,Math.min(1,n));track.style.transform='translateX(-'+index*50+'%)';Array.from(dots.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));}
 async function mode(view){
   document.body.classList.toggle('view-mode',view);show(0);if(view)window.scrollTo(0,0);
   const plugins=window.Capacitor?.Plugins;
   if(window.Capacitor?.isNativePlatform()){
     const orientation=plugins?.ScreenOrientation, status=plugins?.StatusBar;
     const operations=[]; if(orientation){operations.push((view?orientation.lock({orientation:'landscape'}):orientation.unlock()).catch(console.warn));}
     if(status){operations.push((view?status.hide():status.show()).catch(console.warn));} await Promise.race([Promise.all(operations),new Promise(resolve=>setTimeout(resolve,800))]);
   }

 }
 function restorePhoto(data){return new Promise(resolve=>{if(!data)return resolve();const img=new Image();img.onload=()=>{photo=img;renderCard();resolve();};img.onerror=resolve;img.src=data;});}
 photoInput.addEventListener('change',()=>{const file=photoInput.files[0];if(!file)return;pending=new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');const s=Math.min(1,900/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));c.getContext('2d').drawImage(img,0,0,c.width,c.height);photoData=c.toDataURL('image/jpeg',.85);resolve();};img.onerror=resolve;img.src=reader.result;};reader.onerror=resolve;reader.readAsDataURL(file);});});
 save.onclick=async()=>{if(save.disabled)return;save.disabled=true;await pending;try{const link=window.savePrivateProfile?await window.savePrivateProfile():'';fields[3].value=link||'';fields[3].dispatchEvent(new Event('input'));localStorage.setItem(key,JSON.stringify({values:fields.map(f=>f.value),photo:photoData}));}catch(e){alert('Não foi possível salvar localmente. Confira os dados e tente novamente.');save.disabled=false;return;}save.disabled=false;mode(true);};
 dots.children[0].onclick=()=>show(0);dots.children[1].onclick=()=>show(1);
 stage.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;drag=true;stage.setPointerCapture(e.pointerId);track.style.transition='none';});
 stage.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-startX;const limited=(index===0&&dx>0||index===1&&dx<0)?dx*.18:dx;track.style.transform='translateX(calc(-'+index*50+'% + '+limited+'px))';});
 stage.addEventListener('pointerup',e=>{if(!drag)return;drag=false;track.style.transition='';const dx=e.clientX-startX,dy=e.clientY-startY;show(index+(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)?(dx<0?1:-1):0));});
 stage.addEventListener('pointercancel',()=>{drag=false;track.style.transition='';show(index);});
async function goHome() {
    const plugins = window.Capacitor?.Plugins;

    try {
        await plugins?.ScreenOrientation?.lock({
            orientation: 'portrait'
        });

        await plugins?.StatusBar?.show();
    } catch (e) {
        console.warn(e);
    }

    window.location.replace('./home.html');
}

function reveal(){document.documentElement.classList.remove('boot-pending','boot-view');}
async function initialize(){
  try {
    const stored=JSON.parse(localStorage.getItem(key)||'null');
    const viewing=new URLSearchParams(window.location.search).get('view')==='1';
    const editing=new URLSearchParams(window.location.search).get('edit')==='1';
    if(stored && Array.isArray(stored.values)){
      if(!viewing&&!editing){
        await goHome();
        return;
      }
      fields.forEach((f,i)=>{
        if(i!==3&&typeof stored.values[i]==='string') f.value=stored.values[i];
        if(i===3){try{const u=new URL(stored.values[3]);f.value=(!window.Capacitor?.isNativePlatform()&&u.origin===location.origin&&['localhost','127.0.0.1'].includes(u.hostname)&&u.pathname.endsWith('/consulta/index.html')&&/^#[0-9a-f]{64}$/.test(u.hash))?u.href:'';}catch{f.value='';}}
        f.dispatchEvent(new Event('input'));
      });
      photoData=stored.photo||'';
      await Promise.all([mode(!editing),Promise.race([restorePhoto(photoData),new Promise(resolve=>setTimeout(resolve,800))])]);
      renderCard();
    } else {
      await mode(false);
    }
  } catch(e){
    console.warn(e);
    await mode(false);
  }
  reveal();
}
initialize();
})();