const $ = id => document.getElementById(id);
const canvas = $('card'), ctx = canvas.getContext('2d');
let photo = null;
const art = new Image();
art.onload = renderCard;
art.src = 'barra%20verde.jpg';
const logo = new Image();
logo.onload = renderCard;
logo.src = 'lHRuJZ.jpg';

function text(value,x,y,size,color='#fff',weight='400',max=590) {
  ctx.font = weight+' '+size+'px Arial';
  ctx.fillStyle = color;
  ctx.fillText(value,x,y,max);
}
function cover(img,x,y,w,h) {
  const s=Math.max(w/img.width,h/img.height);
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.drawImage(img,x+(w-img.width*s)/2,y+(h-img.height*s)/2,img.width*s,img.height*s);
  ctx.restore();
}
function renderCard() {
  ctx.clearRect(0,0,1000,660);
  ctx.save();ctx.beginPath();ctx.roundRect(0,0,1000,660,30);ctx.clip();
  ctx.fillStyle='#f4f7f7';ctx.fillRect(0,0,1000,660);
  ctx.fillStyle='#101a33';ctx.fillRect(0,190,1000,295);
  ctx.fillStyle='#dce9cd';ctx.fillRect(0,485,1000,175);
  if(art.complete && art.naturalWidth) cover(art,0,485,1000,175);
  ctx.fillStyle='#111820';ctx.fillRect(35,100,300,306);
  ctx.fillStyle='#e2e8eb';ctx.fillRect(43,108,284,290);
  if(photo) cover(photo,43,108,284,290);
  else text('FOTO',132,260,29,'#64748b');
  ctx.fillStyle='#101a33';
  ctx.font='400 48px Arial';
  const metrics=ctx.measureText('ALUNO');
  const baseline=168, top=baseline-metrics.actualBoundingBoxAscent, bottom=baseline+metrics.actualBoundingBoxDescent;
  const h=bottom-top, cx=472;
  ctx.beginPath();ctx.arc(cx,top+h*.23,h*.23,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.ellipse(cx,bottom,h*.45,h*.48,0,Math.PI,2*Math.PI);ctx.closePath();ctx.fill();
  text('ALUNO',505,baseline,35,'#101a33','400',460);
  
  text($('name').value.toUpperCase(),370,250,36);
  text($('group').value.toUpperCase(),370,305,34);
  text('RA: '+$('ra').value,370,360,34);
  const ref = $('refDate').value;
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(ref)) {
    const [year,month] = ref.split('-');
    text('VALIDADE: '+month+'/'+year,370,415,30,'#fff','400',590);
  }
  if(logo.complete && logo.naturalWidth){
    const scale=Math.min(400/logo.naturalWidth,140/logo.naturalHeight);
    const w=logo.naturalWidth*scale,h=logo.naturalHeight*scale;
    ctx.save();
    // Multiplicação: branco neutro, preservando a arte verde sob a logo escura.
    ctx.globalCompositeOperation = 'multiply';
ctx.drawImage(logo, 975-w, 485+(125-h)/2+20, w, h);
    ctx.restore();
  }else text('Faculdade Impacta',390,550,39,'#101a33','700');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,66);text('REGISTRO PESSOAL — NÃO OFICIAL',24,45,32,'#842b22','700',950);
    ctx.restore();
  ctx.save();ctx.strokeStyle='#a9b4ae';ctx.lineWidth=2;
  ctx.beginPath();ctx.roundRect(1,1,998,658,29);ctx.stroke();
  ctx.beginPath();ctx.moveTo(1,485);ctx.lineTo(999,485);ctx.stroke();ctx.restore();
}
document.querySelectorAll('input:not([type=file])').forEach(i=>i.addEventListener('input',renderCard));
$('photo').addEventListener('change',()=>{
  const file=$('photo').files[0];if(!file)return;
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{photo=img;renderCard();URL.revokeObjectURL(url)};
  img.onerror=()=>{URL.revokeObjectURL(url);alert('Imagem inválida')};img.src=url;
});
$('save').onclick=()=>{renderCard();const a=document.createElement('a');a.download='registro-academico.png';a.href=canvas.toDataURL('image/png');a.click()};
$('open').onclick=()=>{renderCard();const w=window.open('','_blank');if(!w)return alert('Permita a abertura de abas.');const img=w.document.createElement('img');img.src=canvas.toDataURL('image/png');img.style.cssText='max-width:100%;height:auto';w.document.title='Registro não oficial';w.document.body.style.cssText='margin:0;display:grid;place-items:center;min-height:100vh;background:#eef2f6';w.document.body.append(img)};
renderCard();
