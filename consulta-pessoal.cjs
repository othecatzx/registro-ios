// Consulta pessoal autodeclarada, sem validade institucional.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const store = process.env.RECORDS_DIR || path.join(require('node:os').homedir(), '.registro-pessoal-consultas');
const secret = process.env.CREATOR_SECRET || '';
const localOnly = host === '127.0.0.1' && !secret;
if (!localOnly && !secret) throw new Error('Servidor externo exige autenticação de criação.');
const base = process.env.PUBLIC_BASE_URL || 'https://faculdadeimpactafit-1.onrender.com:' + port;
const origin = new URL(base).origin;
if (origin !== base.replace(/\/$/, '') || (!origin.startsWith('https://') && host !== '127.0.0.1')) throw new Error('Use PUBLIC_BASE_URL HTTPS para acesso externo.');
const enc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels = {name:'Nome completo',institution:'Instituição informada',course:'Curso informado',shift:'Turno',registration:'Matrícula informada (parcial)',cpf:'CPF parcial',rg:'RG parcial',birthYear:'Ano de nascimento'};
const clean = (v,n=150) => typeof v === 'string' ? v.trim().slice(0,n) : '';
const mask = v => { const d=clean(v).replace(/[^0-9A-Za-z]/g,''); return d.length >= 4 ? '••••'+d.slice(-3) : ''; };
const page = (title,body) => '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+enc(title)+'</title><style>body{font:16px system-ui;background:#f3f4f6;color:#18212f;margin:0;padding:24px}main{max-width:650px;margin:auto;background:white;padding:24px;border-radius:14px}label{display:block;margin:12px 0}input,select{box-sizing:border-box;width:100%;padding:10px;border:1px solid #aaa;border-radius:6px;font:inherit}button{padding:12px 18px;border:0;border-radius:6px;background:#254d72;color:#fff;font:inherit}dt{color:#53616e;margin-top:12px}dd{margin:3px 0 12px;overflow-wrap:anywhere}.notice{background:#fff2d5;padding:12px;border-radius:6px}a{overflow-wrap:anywhere}#qr{margin:18px 0}</style><main><h1>'+enc(title)+'</h1><p class="notice"><strong>Registro pessoal autodeclarado — não oficial.</strong> Não comprova identidade, matrícula, vínculo estudantil ou autenticidade institucional.</p>'+body+'</main></html>';
function send(res,status,content,type='text/html; charset=utf-8'){res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"});res.end(content);}
const field=(key,label,extra='')=>'<label>'+label+'<input name="'+key+'" '+extra+'></label>';
const form = page('Compartilhar registro pessoal','<p>Somente dados parciais dos documentos serão guardados. Qualquer pessoa com o link poderá consultar até a expiração.</p><form method="post" action="/create">'+(localOnly?'':field('secret','Chave de criação','type="password" required autocomplete="off"'))+field('name','Nome completo','required maxlength="150"')+field('cpf','CPF (opcional; somente últimos 3 serão armazenados)')+field('rg','RG (opcional; somente últimos 3 serão armazenados)')+field('birthYear','Ano de nascimento (opcional)','type="number" min="1900" max="'+new Date().getFullYear()+'"')+field('registration','Matrícula real, se houver (opcional; parcial)')+field('institution','Instituição (opcional)')+field('course','Curso (opcional)')+field('shift','Turno (opcional)')+'<label><input style="width:auto" type="checkbox" name="consent" value="yes" required> Autorizo o compartilhamento destes dados pessoais por 24 horas.</label><button>Criar link pessoal</button></form>');
const qrScript = "const a=document.querySelector('#link');if(a&&window.QRCode)new QRCode(document.querySelector('#qr'),{text:a.href,width:220,height:220,correctLevel:QRCode.CorrectLevel.M});";
async function handler(req,res){try{
 const url=new URL(req.url,'https://faculdadeimpactafit-1.onrender.com');
 if(req.method==='GET'&&url.pathname==='/')return send(res,200,form);
 if(req.method==='GET'&&url.pathname==='/perfil-privado.html'){
  const html=await fs.readFile(path.join(__dirname,'www','perfil-privado.html'),'utf8');
  return send(res,200,html.replace('<link rel="stylesheet" href="css/style.css">','<style>body{font:16px system-ui;background:#f4f5f6;color:#18212f}input,select{box-sizing:border-box;display:block;width:100%;padding:10px;margin:5px 0 12px}button{padding:12px;margin:8px 0}small{display:block;line-height:1.5}</style>').replace('href="./home.html"','href="/"'));
 }
 if(req.method==='GET'&&['/js/personal-profile.js','/js/personal-share.js'].includes(url.pathname))return send(res,200,await fs.readFile(path.join(__dirname,'www','js',path.basename(url.pathname))),'text/javascript; charset=utf-8');
 if(req.method==='GET'&&url.pathname==='/qrcode.js')return send(res,200,await fs.readFile(path.join(__dirname,'www','js','qrcode.min.js')),'text/javascript; charset=utf-8');
 if(req.method==='GET'&&url.pathname==='/share.js')return send(res,200,qrScript,'text/javascript; charset=utf-8');
 if(req.method==='POST'&&url.pathname==='/create'){
  let body='';for await(const c of req){body+=c;if(Buffer.byteLength(body)>8192)return send(res,413,page('Dados muito grandes',''));}
  const p=Object.fromEntries(new URLSearchParams(body));const a=Buffer.from(p.secret||''),b=Buffer.from(secret);
  if(localOnly){const from=req.headers.origin;let allowed=false;try{const u=new URL(from);allowed=u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname);}catch{}if(!allowed||!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return send(res,403,page('Acesso negado','Abra a consulta no navegador local.'));}else if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return send(res,403,page('Acesso negado','Chave de criação inválida.'));
  if(p.consent!=='yes'||!clean(p.name))return send(res,400,page('Dados incompletos','Nome e consentimento são necessários.'));
  const year=Number(p.birthYear);const record={name:clean(p.name),institution:clean(p.institution),course:clean(p.course),shift:clean(p.shift),registration:mask(p.registration),cpf:mask(p.cpf),rg:mask(p.rg),birthYear:Number.isInteger(year)&&year>=1900&&year<=new Date().getFullYear()?String(year):'',createdAt:Date.now(),expiresAt:Date.now()+86400000};
  const token=crypto.randomBytes(24).toString('hex');await fs.writeFile(path.join(store,token+'.json'),JSON.stringify(record),{flag:'wx',mode:0o600});
  const link=origin+'/r/'+token;return send(res,201,page('Link de consulta criado','<p>Disponível por 24 horas.</p><a id="link" href="'+enc(link)+'">'+enc(link)+'</a><div id="qr"></div><script src="/qrcode.js"></script><script src="/share.js"></script>'));
 }
 const match=/^\/r\/([a-f0-9]{48})$/.exec(url.pathname);
 if(req.method==='GET'&&match){let record;try{record=JSON.parse(await fs.readFile(path.join(store,match[1]+'.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return send(res,404,page('Registro não encontrado',''));throw e;}
  if(Date.now()>=record.expiresAt)return send(res,410,page('Link expirado','Solicite um novo link ao titular.'));
  const dt=d=>new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'medium',timeZone:'America/Sao_Paulo'}).format(d);
  return send(res,200,page('Consulta de registro pessoal','<dl>'+Object.entries(labels).filter(([k])=>record[k]).map(([k,v])=>'<dt>'+enc(v)+'</dt><dd>'+enc(record[k])+'</dd>').join('')+'<dt>Link expira em</dt><dd>'+enc(dt(record.expiresAt))+'</dd><dt>Data e hora da consulta</dt><dd>'+enc(dt(Date.now()))+' (Brasília)</dd></dl>'));
 }
 return send(res,404,page('Página não encontrada',''));
 }catch(e){console.error(e.message);if(!res.headersSent)send(res,500,page('Erro interno','Não foi possível concluir a consulta.'));else res.end();}}
async function cleanup(){const now=Date.now();for(const file of await fs.readdir(store)){if(!/^[a-f0-9]{48}\.json$/.test(file))continue;try{const p=path.join(store,file);const s=await fs.stat(p);if(now-s.mtimeMs>86400000)await fs.unlink(p);}catch(e){if(e.code!=='ENOENT')console.error(e.message);}}}
async function main(){await fs.mkdir(store,{recursive:true,mode:0o700});await cleanup();setInterval(()=>cleanup().catch(e=>console.error(e.message)),3600000).unref();http.createServer(handler).listen(port,host,()=>{console.log('Consulta pessoal: '+origin);if(localOnly)console.log('Modo local: sem chave de criacao.');});}
main().catch(e=>{console.error(e);process.exitCode=1;});
