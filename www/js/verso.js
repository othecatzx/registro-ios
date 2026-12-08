(() => {
  const c=document.getElementById('cardBack'), x=c.getContext('2d');
  const input=document.getElementById('qrText'), save=document.getElementById('saveBack');
  const front=document.getElementById('card');
  const green = new Image();
  green.onload = draw;
  green.src = 'barra%20verde.jpg';
  function draw(){
    save.disabled=true;
    x.clearRect(0,0,1000,660);
    x.save();x.beginPath();x.roundRect(0,0,1000,660,30);x.clip();
    x.fillStyle='#f4f7f7';x.fillRect(0,0,1000,660);
    x.fillStyle='#101a33';x.fillRect(0,0,1000,145);
    
    x.fillStyle='#dce9cd';x.fillRect(0,545,1000,115);
    if(green.complete && green.naturalWidth){
      const scale=Math.max(1000/green.width,115/green.height);
      x.save();x.beginPath();x.rect(0,545,1000,115);x.clip();
      x.drawImage(green,(1000-green.width*scale)/2,545+(115-green.height*scale)/2,green.width*scale,green.height*scale);x.restore();
    }
    x.textAlign='center';x.fillStyle='#fff';x.font='bold 40px Arial';x.fillText('ALUNO',500,65);
    x.font='26px Arial';x.fillText('QR Code',500,110);
    x.fillStyle='#101a33';x.font='bold 28px Arial';x.fillText('FACULDADE IMPACTA (FIT)',500,185);
    x.font='24px Arial';x.fillText('Escaneie o QR Code para verificar atualizações.',500,230);
const dataAtual = new Date().toLocaleDateString('pt-BR');
x.font = 'bold 27px Arial';
x.fillText(`QR Code expira em ${dataAtual} às 23:59`, 500, 605);

    if(!window.personalConsulta?.valid(input.value)){x.fillStyle='#475569';x.font='24px Arial';x.fillText('Compartilhamento não disponível',500,380);x.restore();return;}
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
