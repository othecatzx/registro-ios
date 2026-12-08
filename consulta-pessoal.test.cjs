const assert = require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'consulta-test-'));
 const listener=net.createServer();
 await new Promise(r=>listener.listen(0,'127.0.0.1',r));
 const port=listener.address().port;
 await new Promise(r=>listener.close(r));
 const base='http://127.0.0.1:'+port;
 const noKey=process.argv.includes('--sem-chave');
 const child=spawn(process.execPath,[path.join(__dirname,'consulta-pessoal.cjs')],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',PUBLIC_BASE_URL:base,CREATOR_SECRET:noKey?'':'teste-local',RECORDS_DIR:temp},stdio:'inherit'});
 try{
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  async function create(name,cpf){const r=await fetch(base+'/create',{method:'POST',headers:{Origin:base},body:new URLSearchParams({secret:noKey?'':'teste-local',consent:'yes',name,cpf,course:'Curso ficticio'})});assert.equal(r.status,201);return (await r.text()).match(/href="([^"]+\/r\/[a-f0-9]{48})"/)[1];}
  const [a,b]=await Promise.all([create('Pessoa Ficticia A','11122233344'),create('Pessoa Ficticia B','55566677788')]);assert.notEqual(a,b);
  const [htmlA,htmlB]=await Promise.all([fetch(a).then(r=>r.text()),fetch(b).then(r=>r.text())]);
  assert(htmlA.includes('Pessoa Ficticia A')&&!htmlA.includes('Pessoa Ficticia B'));assert(htmlB.includes('Pessoa Ficticia B')&&!htmlB.includes('Pessoa Ficticia A'));assert(!htmlA.includes('11122233344'));assert(htmlA.includes('344'));assert(htmlA.includes('não oficial'));
  assert.equal((await fetch(base+'/r/'+'0'.repeat(48))).status,404);
  assert.equal((await fetch(base+'/create',{method:'POST',body:new URLSearchParams({secret:'wrong',name:'x',consent:'yes'})})).status,403);
  assert.equal((await fetch(base+'/qrcode.js')).status,200);
  const profile=await fetch(base+'/perfil-privado.html');assert.equal(profile.status,200);assert((await profile.text()).includes('personal-share.js'));
  assert.equal((await fetch(base+'/js/personal-share.js')).status,200);
  assert.equal((await fetch(base+'/js/personal-profile.js')).status,200);
  console.log('OK: consultas simultaneas isoladas, CPF mascarado, chave obrigatoria, token inexistente e biblioteca QR.');
 }finally{const exited=new Promise(r=>child.once('exit',r));child.kill();await exited;await fs.rm(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
