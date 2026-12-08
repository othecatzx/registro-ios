(() => {
 const editor=document.querySelector('.container > .panel');if(!editor)return;
 const section=document.createElement('section');section.id='personalProfile';
 section.style.cssText='margin:20px 0;padding-top:14px;border-top:1px solid #ccc';
 section.innerHTML='<h2>Dados pessoais complementares</h2><small>Registro pessoal autodeclarado. Dados privados deste aparelho, não enviados por QR Code.</small><label for="personalCpf">CPF</label><input id="personalCpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" autocomplete="off"><label for="personalRg">RG</label><input id="personalRg" maxlength="20" placeholder="00.000.000-0" autocomplete="off"><label for="personalBirth">Data de nascimento</label><input id="personalBirth" type="date"><label for="personalCourse">Curso / série</label><input id="personalCourse" maxlength="120"><label for="personalShift">Turno</label><select id="personalShift"><option value="EAD" selected>EAD</option></select><p id="personalStatus" role="status"></p>';
 const save=document.getElementById('saveRegistration');editor.insertBefore(section,save||null);
 if(save&&window.syncPersonalCloud){
  const label=document.createElement('label');label.innerHTML='<input id="privateCloudOptIn" type="checkbox" style="width:auto"> Salvar também uma cópia privada de nome, curso, turno e ano de nascimento no Supabase. CPF e RG ficam neste aparelho.';
  section.insertBefore(label,document.getElementById('personalStatus'));
  document.getElementById('privateCloudOptIn').checked=localStorage.getItem('private-cloud-opt-in')==='1';
  const shareLabel=document.createElement('label');shareLabel.innerHTML='<input id="privateShareOptIn" type="checkbox" style="width:auto"> Compartilhar meu nome, área de interesse (curso informado) e período preferido no QR do perfil demonstrativo. Qualquer pessoa com o link poderá consultar esses dados até a revogação.';
  section.insertBefore(shareLabel,document.getElementById('personalStatus'));
  document.getElementById('privateShareOptIn').checked=localStorage.getItem('private-share-opt-in')==='1'&&localStorage.getItem('private-share-consent-v2')==='1';
  for(const [id,caption] of [['shareMaskedDocs','Autorizar os últimos 3 dígitos do CPF e RG na consulta pessoal.'],['shareBirthDate','Autorizar a data de nascimento completa na consulta pessoal.']]){const opt=document.createElement('label');opt.innerHTML='<input type="checkbox" id="'+id+'" style="width:auto"> '+caption+' Qualquer pessoa com o link poderá ver.';section.insertBefore(opt,document.getElementById('personalStatus'));document.getElementById(id).checked=localStorage.getItem(id)==='1';}
 }
 const ids=['personalCpf','personalRg','personalBirth','personalCourse','personalShift'], get=id=>document.getElementById(id);
 const status=msg=>get('personalStatus').textContent=msg;
 const cpf=get('personalCpf');
 cpf.addEventListener('input',()=>{const d=cpf.value.replace(/\D/g,'').slice(0,11);cpf.value=d.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/(\.\d{3})(\d{1,2})$/,'$1-$2');});
 function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('registro-privado-local',1);r.onupgradeneeded=()=>r.result.createObjectStore('profile');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
 async function getValue(k){const db=await openDB();try{return await new Promise((resolve,reject)=>{const r=db.transaction('profile').objectStore('profile').get(k);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
 async function putValue(k,v){const db=await openDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('profile','readwrite');tx.objectStore('profile').put(v,k);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
 let keyPromise;
 function getKey(){if(!keyPromise)keyPromise=(async()=>{let key=await getValue('key');if(!key){key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await putValue('key',key);}return key;})();return keyPromise;}
 let ready=false;
 const loading=(async()=>{try{const saved=await getValue('data');if(saved){const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:saved.iv},await getKey(),saved.cipher);const data=JSON.parse(new TextDecoder().decode(plain));ids.forEach(id=>{get(id).value=id==='personalShift'?'EAD':(data[id]||'');});}else if(localStorage.getItem('registro-perfil-privado-v1'))status('Existe um cadastro antigo protegido por senha. Preencha os campos novamente; o registro antigo será preservado.');ready=true;}catch(e){status('Não foi possível abrir os dados locais.');}})();
 window.savePrivateProfile=async(photoData='')=>{await loading;if(!ready)throw new Error('Dados locais indisponíveis');const data=Object.fromEntries(ids.map(id=>[id,get(id).value]));const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await getKey(),new TextEncoder().encode(JSON.stringify(data)));await putValue('data',{iv,cipher});status('Dados salvos neste aparelho.');
  const enabled=get('privateCloudOptIn')?.checked===true;
  const share=get('privateShareOptIn')?.checked===true;
  const previousShare=localStorage.getItem('private-share-opt-in')==='1';
  if(!enabled&&!share&&!previousShare){localStorage.removeItem('private-cloud-opt-in');return '';}
  if(enabled||share)localStorage.setItem('private-cloud-opt-in','1');
  try{
   const nome=(get('name')?.value||'').trim();if(!nome)throw new Error('Nome não informado.');
   const profile={nome,curso_informado:data.personalCourse.trim()||null,turno:data.personalShift||null,ano_nascimento:data.personalBirth?Number(data.personalBirth.slice(0,4)):null};
   const loadSession=async()=>{const s=await getValue('cloud-session');if(!s)return null;return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:s.iv},await getKey(),s.cipher)));};
   const saveSession=async session=>{const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await getKey(),new TextEncoder().encode(JSON.stringify(session)));await putValue('cloud-session',{iv,cipher});};
   if(share&&!window.personalConsulta?.available())throw new Error('A consulta demonstrativa ainda não foi publicada em um domínio neutro.');
   let shareToken=await getValue('share-token');
   if(share&&!/^[0-9a-f]{64}$/.test(shareToken||'')){shareToken=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');await putValue('share-token',shareToken);}
   const mask=v=>{const digits=(v||'').replace(/\D/g,'');return digits.length>=3?digits.slice(-3):null;};
   const docs=share&&get('shareMaskedDocs')?.checked===true,birth=share&&get('shareBirthDate')?.checked===true;
   const extras={cpf_final:docs?mask(data.personalCpf):null,rg_final:docs?mask(data.personalRg):null,nascimento:birth&&data.personalBirth?data.personalBirth:null};
   const work=()=>window.syncPersonalCloud({profile,loadSession,saveSession,shareToken,share,extras});
   if(navigator.locks)await navigator.locks.request('registro-cloud-sync',work);else await work();
   localStorage.setItem('private-share-opt-in',share?'1':'0');localStorage.setItem('private-share-consent-v2',share?'1':'0');if(!share)await putValue('share-token',null);
   localStorage.setItem('shareMaskedDocs',docs?'1':'0');localStorage.setItem('shareBirthDate',birth?'1':'0');
   let message='Cópia privada sincronizada.';
   if(get('privatePhotoOptIn')?.checked===true&&photoData){
    try{await photoAction('upload',photoData);message+=' Foto privada enviada.';}catch(e){message+=' Foto não enviada: '+e.message;alert(message);}
   }
   localStorage.setItem('private-photo-opt-in',get('privatePhotoOptIn')?.checked?'1':'0');
   status(message);localStorage.setItem('private-cloud-status',message);
   return share?window.personalConsulta.link(shareToken):'';
  }catch(e){const msg='Dados salvos localmente. Cópia privada não enviada: '+e.message;status(msg);localStorage.setItem('private-cloud-status',msg);alert(msg);return ''; }
 };
 const photoBox=document.createElement('section');
 photoBox.innerHTML='<label><input type="checkbox" id="privatePhotoOptIn" style="width:auto"> Salvar foto na nuvem (privada)</label><details><summary>Gerenciar cópia privada</summary><p>Apenas a sessão deste cadastro pode acessar a foto.</p><button type="button" id="photoRetrieve">Visualizar</button><button type="button" id="photoDelete">Excluir</button><img id="photoCloudPreview" alt="Minha foto privada" hidden></details><p id="photoCloudStatus" role="status"></p>';
 section.append(photoBox);
 get('privatePhotoOptIn').checked=localStorage.getItem('private-photo-opt-in')==='1';
 get('privatePhotoOptIn').addEventListener('change',()=>{if(get('privatePhotoOptIn').checked&&get('privateCloudOptIn'))get('privateCloudOptIn').checked=true;});
 const image=get('photoCloudPreview');image.style.cssText='width:96px;height:120px;object-fit:cover';
 const base='https://failnjbiafqxkzgcknyl.supabase.co',apikey='sb_publishable_xwMIeVBfoeWhg9FnarVs9Q_BiyrFKub';
 let imageUrl='';
 async function ownSession(){
  const saved=await getValue('cloud-session');if(!saved)throw Error('Salve primeiro uma cópia privada do perfil.');
  let s=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:saved.iv},await getKey(),saved.cipher)));
  if(s.expires_at<Date.now()+60000){const r=await fetch(base+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token}),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Sessão indisponível');const next=await r.json();if(next.user?.id!==s.user?.id||!next.access_token||!next.refresh_token)throw Error('Sessão inválida');s={...next,expires_at:Date.now()+1000*Number(next.expires_in||3600)};const iv=crypto.getRandomValues(new Uint8Array(12));await putValue('cloud-session',{iv,cipher:await crypto.subtle.encrypt({name:'AES-GCM',iv},await getKey(),new TextEncoder().encode(JSON.stringify(s)))});}
  if(!s.access_token||!s.user?.id)throw Error('Sessão inválida');return s;
 }
 const buttons=['photoRetrieve','photoDelete'];
 async function photoAction(action,photoData=''){
  const feedback=get('photoCloudStatus');buttons.forEach(id=>get(id).disabled=true);
  try{
   const work=async()=>{
    const s=await ownSession(),headers={apikey,Authorization:'Bearer '+s.access_token};
    const path=s.user.id+'/foto.jpg';
    const endpoint=base+'/storage/v1/object/';
    if(action==='upload'){
     const data=photoData||JSON.parse(localStorage.getItem('registro-pessoal-v2')||'null')?.photo;
     if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data||''))throw Error('Selecione e salve uma foto primeiro.');
     const blob=await (await fetch(data)).blob();if(blob.size>2097152)throw Error('Foto acima de 2 MB.');
    

const r = await fetch(
  endpoint + 'fotos-privadas-perfil/' + path,
  {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'image/jpeg',
      'x-upsert': 'true',
      'Cache-Control': 'no-cache'
    },
    body: blob,
    signal: AbortSignal.timeout(15000)
  }
);

if (!r.ok) {
  throw Error('Envio indisponível (' + r.status + ')');
}

// Associa a foto ao registro compartilhado
const sharingEnabled =
  get('privateShareOptIn')?.checked === true &&
  localStorage.getItem('private-share-consent-v2') === '1';

if (sharingEnabled) {
  const token = await getValue('share-token');

  if (!/^[0-9a-f]{64}$/.test(token || '')) {
    throw Error('Token de compartilhamento não encontrado.');
  }

  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token)
  );

  const tokenHash = Array.from(new Uint8Array(hashBuffer))
    .map(v => v.toString(16).padStart(2, '0'))
    .join('');

  const update = await fetch(
    base + '/rest/v1/compartilhamentos_pessoais?token_hash=eq.' + tokenHash,
    {
      method: 'PATCH',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        foto_path: path
      }),
      signal: AbortSignal.timeout(10000)
    }
  );

  if (!update.ok) {
    throw Error(
      'Foto enviada, mas não foi vinculada ao perfil: ' +
      await update.text()
    );
  }
}

feedback.textContent = 'Cópia privada da foto salva e vinculada ao perfil.';


    }else if(action==='view'){
     const r=await fetch(endpoint+'authenticated/fotos-privadas-perfil/'+path,{headers,cache:'no-store',signal:AbortSignal.timeout(15000)});
     if(!r.ok)throw Error('Foto indisponível ('+r.status+')');if(imageUrl)URL.revokeObjectURL(imageUrl);imageUrl=URL.createObjectURL(await r.blob());image.src=imageUrl;image.hidden=false;feedback.textContent='Foto privada carregada.';
    }else{
     const r=await fetch(endpoint+'fotos-privadas-perfil',{method:'DELETE',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({prefixes:[path]}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Exclusão indisponível ('+r.status+')');if(imageUrl)URL.revokeObjectURL(imageUrl);imageUrl='';image.hidden=true;image.removeAttribute('src');feedback.textContent='Cópia da nuvem excluída.';
    }
   };
   if(navigator.locks)await navigator.locks.request('registro-cloud-sync',work);else await work();
  }catch(e){feedback.textContent=e.message;if(action==='upload')throw e;}finally{buttons.forEach(id=>get(id).disabled=false);}
 }
 get('photoRetrieve').onclick=()=>photoAction('view');
 get('photoDelete').onclick=()=>{if(confirm('Excluir a cópia privada da foto na nuvem?'))photoAction('delete');};
})();
