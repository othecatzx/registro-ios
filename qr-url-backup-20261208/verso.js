(() => {
  const c=document.getElementById('cardBack'), x=c.getContext('2d');
  const input=document.getElementById('qrText'), save=document.getElementById('saveBack');
  const front=document.getElementById('card');

  function draw(){
    save.disabled=true;
    x.clearRect(0,0,1000,660);
    x.save();x.beginPath();x.roundRect(0,0,1000,660,30);x.clip();
    x.fillStyle='#f4f7f7';x.fillRect(0,0,1000,660);
    x.fillStyle='#101a33';x.fillRect(0,0,1000,145);
    
    x.fillStyle='#dce9cd';x.fillRect(0,545,1000,115);

    x.textAlign='center';x.fillStyle='#fff';x.font='bold 40px Arial';x.fillText('REGISTRO PESSOAL — NÃO OFICIAL',500,65,940);
    x.font='26px Arial';x.fillText('QR Code',500,110);
    x.fillStyle='#101a33';x.font='bold 28px Arial';x.fillText('PERFIL PESSOAL DEMONSTRATIVO',500,185);
    x.font='24px Arial';x.fillText('Este registro não comprova vínculo estudantil.',500,230);
const dataAtual = new Date().toLocaleDateString('pt-BR');


x.font = 'bold 27px Arial';
x.fillText('QR informativo — sem validação institucional', 500, 605);

    if(!input.value.startsWith('https://faculdadeimpactafit-1.onrender.com:')&&!input.value.startsWith('http://127.0.0.1:')){x.fillStyle='#475569';x.font='24px Arial';x.fillText('Compartilhamento não disponível',500,380);x.restore();return;}
    try {
      const holder=document.createElement('div');
      const qr = new QRCode(holder, {
    text: input.value.trim(),
    width: 240,
    height: 240,
    correctLevel: QRCode.CorrectLevel.M
});
      const source=holder.querySelector('canvas');
      if(!source) throw new Error('Canvas QR indisponível');
      x.fillStyle='#fff';x.fillRect(350,255,300,280);
      x.imageSmoothingEnabled=false;x.drawImage(source,380,275,240,240);x.imageSmoothingEnabled=true;
      save.disabled=false;
    }catch(e){console.error(e);x.fillStyle='#842b22';x.textAlign='center';x.font='24px Arial';x.fillText('Erro ao gerar QR Code.',500,380);}
  }
  function downloadBoth(){
    draw();
    if(save.disabled)return alert('Não foi possível gerar o QR Code.');
    try {
      const out=document.createElement('canvas');out.width=1080;out.height=1480;
      const g=out.getContext('2d');g.fillStyle='#eef2f6';g.fillRect(0,0,out.width,out.height);
      g.drawImage(front,40,40,1000,660);
      g.drawImage(c,40,780,1000,660);
      const a=document.createElement('a');a.download='registro-pessoal-frente-e-verso.png';a.href=out.toDataURL('image/png');a.click();
    }catch(e){console.error(e);alert('Erro ao exportar. Abra o projeto pelo servidor local.');}
  }
  input.addEventListener('input',draw);
  save.addEventListener('click',downloadBoth);
  const mainSave=document.getElementById('save');mainSave.onclick=downloadBoth;
  draw();
})();
