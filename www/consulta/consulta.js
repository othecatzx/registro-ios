(() => {
'use strict';
const api='https://failnjbiafqxkzgcknyl.supabase.co/functions/v1/consulta-perfil-pessoal';
const $=id=>document.getElementById(id);
const value=v=>typeof v==='string'&&v.trim()?v:'Não informado';
function privatePhoto(token){
 const img=$('f-foto'),notice=$('foto-aviso');if(!img||!notice)return;
 img.hidden=true;img.removeAttribute('src');notice.hidden=false;
 if(!['localhost','127.0.0.1'].includes(location.hostname))return;
 try{const stored=JSON.parse(localStorage.getItem('registro-pessoal-v2')||'null');if(!stored?.values?.[3]||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(stored.photo||''))return;const link=new URL(stored.values[3]);if(link.origin!==location.origin||link.pathname!==location.pathname||link.hash!=='#'+token)return;img.src=stored.photo;img.hidden=false;notice.hidden=true;}catch{}
}
async function load(){
 $('dados').hidden=true;
 const token=location.hash.slice(1);
 if(!/^[0-9a-f]{64}$/.test(token)){$('status').textContent='Abra o link individual fornecido pelo proprietário do perfil.';return;}
 $('status').textContent='Consultando o compartilhamento…';
 try{
 const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_xwMIeVBfoeWhg9FnarVs9Q_BiyrFKub'},body:JSON.stringify({token}),cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(response.status===404){$('status').textContent='Link inexistente ou revogado.';return;}
 if(!response.ok)throw Error('Consulta indisponível');
 const data=await response.json();
 if(typeof data.nome_exibicao!=='string'||!data.nome_exibicao.trim())throw Error('Registro inválido');
 $('f-nome').textContent=data.nome_exibicao;$('f-nome-2').textContent=data.nome_exibicao;
 $('f-area-head').textContent=value(data.area_interesse);$('f-area').textContent=value(data.area_interesse);$('f-periodo').textContent=value(data.periodo_preferido);
 const last=v=>/^[0-9]{3}$/.test(v||'');
 $('f-cpf').textContent=last(data.cpf_final)?'***.***.**'+data.cpf_final[0]+'-'+data.cpf_final.slice(1):'Privado / não informado';
 $('f-rg').textContent=last(data.rg_final)?'••••••'+data.rg_final:'Privado / não informado';
 $('f-nascimento').textContent=/^\d{4}-\d{2}-\d{2}$/.test(data.nascimento||'')?data.nascimento.split('-').reverse().join('/'):'Privada / não informada';
 $('f-referencia').textContent=typeof data.referencia_publica==='string'?'PERFIL-'+data.referencia_publica.slice(0,8).toUpperCase():'Não informado';
 const created=new Date(data.criado_em);
 $('f-criado').textContent=data.criado_em&&!isNaN(created.getTime())?created.toLocaleString('pt-BR'):'Não informado';
 $('f-consulta').textContent=new Date().toLocaleString('pt-BR');
 $('status').textContent='Perfil compartilhado localizado. Dados não verificados.';
 privatePhoto(token);
 $('dados').hidden=false;
 }catch{$('status').textContent='Não foi possível consultar o perfil.';}
}
window.addEventListener('hashchange',load);load();
})();