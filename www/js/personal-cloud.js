(() => {
 const BASE='https://failnjbiafqxkzgcknyl.supabase.co';
 const API_KEY='sb_publishable_xwMIeVBfoeWhg9FnarVs9Q_BiyrFKub';
 async function request(endpoint,{method='GET',token,body,prefer}={}){
  const headers={apikey:API_KEY};
  if(token)headers.Authorization='Bearer '+token;
  if(body!==undefined)headers['Content-Type']='application/json';
  if(prefer)headers.Prefer=prefer;
  const r=await fetch(BASE+endpoint,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(6500),cache:'no-store'});
  if(!r.ok){const j=await r.json().catch(()=>({}));const rawCode=String(j.error_code||j.code||'');const code=/^[a-zA-Z0-9_-]{1,80}$/.test(rawCode)?rawCode:'sem_codigo';const etapa=endpoint.split('?')[0];console.warn('Falha na sincronização privada',{etapa,status:r.status,code});const err=new Error('Sincronização privada indisponível ('+r.status+'; '+etapa+'; '+code+').');err.code=code;throw err;}
  if(r.status===204||r.headers.get('content-length')==='0')return null;
  const raw=await r.text();return raw?JSON.parse(raw):null;
 }
 async function sync({profile,loadSession,saveSession,shareToken,share,extras={}}){
  let session=await loadSession();
  if(!session){
   const settings=await request('/auth/v1/settings');
   if(settings?.external?.anonymous_users!==true)throw new Error('Login anônimo desativado no Supabase.');
   session=await request('/auth/v1/signup',{method:'POST',body:{data:{}}});
   if(!session?.access_token||!session?.refresh_token||!session?.user?.id)throw new Error('Não foi possível criar sessão privada.');
   session.expires_at=Date.now()+1000*Number(session.expires_in||3600);
   await saveSession(session);
  }else if(session.expires_at<Date.now()+60000){
   const next=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}});
   if(!next?.access_token||!next?.refresh_token||next.user?.id!==session.user?.id)throw new Error('Sessão privada inválida.');
   session={...next,expires_at:Date.now()+1000*Number(next.expires_in||3600)};
   await saveSession(session);
  }
  if(!session?.user?.id||!session?.access_token)throw new Error('Sessão privada inválida.');
  await request('/rest/v1/perfis_pessoais?on_conflict=user_id',{method:'POST',token:session.access_token,prefer:'resolution=merge-duplicates,return=minimal',body:{...profile,user_id:session.user.id}});
  if(share){
   const token_hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(shareToken))),n=>n.toString(16).padStart(2,'0')).join('');
   await request('/rest/v1/compartilhamentos_pessoais?on_conflict=user_id',{method:'POST',token:session.access_token,prefer:'resolution=merge-duplicates,return=minimal',body:{user_id:session.user.id,nome_exibicao:profile.nome,area_interesse:profile.curso_informado,periodo_preferido:profile.turno,cpf_final:/^[0-9]{3}$/.test(extras.cpf_final||'')?extras.cpf_final:null,rg_final:/^[0-9]{3}$/.test(extras.rg_final||'')?extras.rg_final:null,nascimento:/^\d{4}-\d{2}-\d{2}$/.test(extras.nascimento||'')?extras.nascimento:null,token_hash}});
  }else await request('/rest/v1/compartilhamentos_pessoais?user_id=eq.'+session.user.id,{method:'DELETE',token:session.access_token});
 }
 window.syncPersonalCloud=sync;
})();
