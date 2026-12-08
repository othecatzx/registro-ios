(() => {
 const profile=document.getElementById('personalProfile');
 if(!profile)return;
 const box=document.createElement('section');
 box.style.cssText='border-top:1px solid #ccc;margin-top:20px;padding-top:16px';
 box.innerHTML='<h2>Compartilhar perfil pessoal</h2><p>Consulta autodeclarada, não oficial, separada da carteirinha. Qualquer pessoa com o QR poderá ler os dados compartilhados por 24 horas. CPF, RG e data completa de nascimento não serão enviados.</p><form id="sharePersonal" method="post"><label for="shareName">Nome completo</label><input id="shareName" name="name" required maxlength="150"><label><input type="checkbox" name="consent" value="yes" required style="width:auto"> Autorizo compartilhar nome, curso, turno e ano de nascimento por 24 horas.</label><button type="submit">Gerar QR de consulta pessoal</button></form><p id="shareStatus" role="status"></p>';
 profile.after(box);
 const form=box.querySelector('form');
 const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&location.port==='3000'&&location.protocol==='http:';
 form.action='/create';
 if(!local){form.querySelector('button[type="submit"]').disabled=true;box.querySelector('#shareStatus').textContent='Disponível apenas no servidor local de consulta pessoal.';}
 try{const stored=JSON.parse(localStorage.getItem('registro-pessoal-v2')||'null');box.querySelector('#shareName').value=typeof stored?.values?.[0]==='string'?stored.values[0]:'';}catch{}
 const currentName=document.getElementById('name');
 if(currentName){const shareName=box.querySelector('#shareName');const sync=()=>{shareName.value=currentName.value;};currentName.addEventListener('input',sync);sync();shareName.readOnly=true;}
 form.addEventListener('submit',event=>{
  if(!/^https?:$/.test(location.protocol)||!['localhost','127.0.0.1'].includes(location.hostname)||window.Capacitor?.isNativePlatform()){event.preventDefault();box.querySelector('#shareStatus').textContent='A consulta local funciona somente no navegador do computador que executa o servidor.';return;}
  for(const key of ['course','shift','birthYear'])form.querySelector('input[data-share="'+key+'"]')?.remove();
  const fields={course:document.getElementById('personalCourse').value,shift:document.getElementById('personalShift').value,birthYear:document.getElementById('personalBirth').value.slice(0,4)};
  for(const [key,value] of Object.entries(fields)){const field=document.createElement('input');field.type='hidden';field.name=key;field.value=value;field.dataset.share=key;form.append(field);}
  box.querySelector('#shareStatus').textContent='Abrindo a consulta pessoal no servidor local. Nenhum documento completo foi enviado.';
 });
})();
