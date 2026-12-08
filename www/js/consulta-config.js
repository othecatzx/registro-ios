(() => {
 'use strict';
 // Preencher somente após publicar e verificar o site demonstrativo independente.
 const publicUrl='https://faculdadeimpactafit-1.onrender.com';
 function base(){
  if(publicUrl){const u=new URL(publicUrl);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash)return u;}
  if(!window.Capacitor?.isNativePlatform()&&location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname))return new URL('./consulta/index.html',location.href);
  return null;
 }
 function link(token){const u=base();if(!u||!/^[0-9a-f]{64}$/.test(token||''))return '';u.hash=token;return u.href;}
 function valid(value){try{const u=new URL(value);const expected=base();if(!expected||!/^#[0-9a-f]{64}$/.test(u.hash))return false;u.hash='';return u.href===expected.href;}catch{return false;}}
 window.personalConsulta=Object.freeze({available:()=>Boolean(base()),link,valid});
})();
