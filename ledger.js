
const languageKey="FreeWealth:lang";
let en=!/^zh/i.test(navigator.language || 'zh');
try{const pref=localStorage.getItem(languageKey);if(['en','zh'].includes(pref))en=pref==='en'}catch{}
const L=(zh,english)=>en?english:zh;
const titles=[document.title,"FreeWealth \u00b7 Monthly business simulator"],descriptions=[document.querySelector('meta[name=description]').content,"Test the relationship between demand, hours, costs and profit in a local model. No personal data is sent."];
const langButton=document.getElementById('language');
function translate(){
 document.documentElement.lang=L('zh-CN','en');
 langButton.textContent=L('EN','中文');langButton.lang=L('en','zh-CN');
 langButton.setAttribute('aria-label',L('EN · Switch to English','切换到中文'));
 document.title=titles[+en];
 document.querySelector('meta[name=description]').content=descriptions[+en];
 document.querySelector('meta[property="og:title"]').content=document.title;
 document.querySelector('meta[property="og:description"]').content=descriptions[+en];
 for(const [key,attr] of [['en','textContent'],['label','aria-label'],['ph','placeholder']]){
  document.querySelectorAll('[data-'+key+']').forEach(el=>{
   const original='zh'+key;
   el.dataset[original]??=attr==='textContent'?el.textContent:el.getAttribute(attr);
   const value=L(el.dataset[original],el.dataset[key]);
   if(attr==='textContent')el.textContent=value;else el.setAttribute(attr,value);
  });
 }
}
translate();
langButton.onclick=()=>{
 en=!en;try{localStorage.setItem(languageKey,L('zh','en'))}catch{}
 document.getElementById('notice').textContent='';
 translate();localize();
};

let noticeTimer;
async function copyPublic(text,isId=false){
 const n=document.getElementById('notice');
 clearTimeout(noticeTimer);n.textContent='';
 try{
  await navigator.clipboard.writeText(text);
  n.textContent=isId?L('微信号已复制','WeChat ID copied'):L('链接已复制','Link copied');
  noticeTimer=setTimeout(()=>n.textContent='',2400);
 }catch{
  const field=document.getElementById('toCopy');
  document.getElementById('manualTitle').textContent=isId?L('请手动复制微信号','Copy this WeChat ID manually'):L('请手动复制链接','Copy this link manually');
  document.getElementById('dismiss').textContent=L('关闭','Close');
  field.value=text;document.getElementById('manual').showModal();field.focus();field.select();
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-share],[data-copy-wechat]');
 if(!btn)return;
 if(btn.dataset.copyWechat)copyPublic('AIPMAndy',true);
 else{
  const url=new URL(location.protocol==='file:'?document.querySelector('link[rel=canonical]')?.href||location.href:location.href);
  url.search='';url.hash=btn.dataset.share||'';
  copyPublic(url.href);
 }
});
const $=id=>document.getElementById(id);
const groups=[
 ['01　流量与成交','01　Demand',[
  ['reach','有效曝光（固定口径）','Reach (consistent count)',100000],
  ['leadRate','合格线索率 (%)','Qualified leads (%)',1],
  ['closeRate','付费转化率 (%)','Paying customers (%)',5],
  ['price','平均客单价 (¥)','Order value (¥)',1000]]],
 ['02　退款与成本','02　Costs',[
  ['refundRate','退款比例 (%)','Refunds (%)',5],
  ['variableCost','每单变动成本 (¥)','Variable cost / order (¥)',100],
  ['acquisition','归因获客费用 (¥)','Acquisition cost (¥)',2000],
  ['fixedCost','固定运营费用 (¥)','Fixed overhead (¥)',3000]]],
 ['03　人力与产能','03　Capacity',[
  ['fixedHours','固定运营工时 (h)','Fixed hours',20],
  ['hoursPerOrder','每单工时 (h)','Hours per order',2],
  ['availableHours','可用人工 (h)','Available hours',100]]]
];
const fields=groups.flatMap(g=>g[2]);
for(const [zh,eng,group] of groups){
 const box=document.createElement('fieldset'),legend=document.createElement('legend');
 box.append(legend);
 for(const [id,,,value] of group){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='number'; input.inputMode='decimal';input.min='0';input.step='any';input.required=true;input.id=id;input.value=value;
  if(id.endsWith('Rate'))input.max='100';
  const title=document.createElement('span'),hint=document.createElement('small');
  title.id=id+'-label';hint.id=id+'-hint';
  input.setAttribute('aria-labelledby',title.id);
  input.setAttribute('aria-describedby',hint.id);
  input.addEventListener('input',render);label.append(title,input,hint);box.append(label);
 }
 $('fields').append(box);
}
const fmt=v=>new Intl.NumberFormat(L('zh-CN','en'),{maximumFractionDigits:1,notation:Math.abs(v)>1e9?'scientific':'standard'}).format(v);
const cash=v=>(v<0?'−':'')+'¥'+fmt(Math.abs(v));
function draw(p,r){
 const max=Math.max(200,Math.ceil(p.availableHours/50)*50);
 const x=h=>36+422*h/max,y=o=>118-98*o/Math.max(r.demand,1);
 const pivot=Math.min(max,p.fixedHours+r.demand*p.hoursPerOrder);
 const start=Math.min(p.fixedHours,max);
 const at=h=>FreeWealth.calculate({...p,availableHours:h}).orders;
 const path='M36 118 L'+x(start)+' 118 L'+x(pivot)+' '+y(at(pivot))+' L458 '+y(at(max));
 const cx=x(p.availableHours),cy=y(r.orders);
 $('hours').max=max;$('hours').value=p.availableHours;$('hourRead').textContent=fmt(p.availableHours)+' h';
 $('curve').innerHTML='<defs><linearGradient id="glow" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#a4e7ff" stop-opacity=".54"/><stop offset="1" stop-color="#76acff" stop-opacity="0"/></linearGradient></defs>'+
 [0,.25,.5,.75,1].map(k=>'<path d="M36 '+(118-98*k)+'H458 M'+x(max*k)+' 20V118" stroke="#fff" opacity=".13"/><text fill="#dae7ff" text-anchor="middle" x="'+x(max*k)+'" y="145">'+fmt(k*max)+'</text>').join('')+
 '<text fill="white" x="2" y="14">'+fmt(r.demand)+'</text><text fill="white" x="5" y="121">0</text>'+
 '<path d="M36 '+y(r.demand)+'H458" stroke="white" opacity=".8" stroke-dasharray="4 5"/>'+
 '<path d="'+path+'V118Z" fill="url(#glow)"/><path d="'+path+'" stroke="#c6fc7a" stroke-width="3.5" fill="none" stroke-linejoin="round"/>'+
 '<path d="M'+cx+' '+cy+'V118" stroke="white" stroke-dasharray="4 3"/><circle fill="#fff" opacity=".22" r="14" cx="'+cx+'" cy="'+cy+'"/><circle fill="#c6fc7a" stroke="white" stroke-width="3" r="6" cx="'+cx+'" cy="'+cy+'"/>';
}
function render(){
 const p=Object.fromEntries(fields.map(([id])=>[id,$(id).valueAsNumber]));
 let error='',invalidField=null;
 for(const [id,zh,eng] of fields){
  const invalid=!Number.isFinite(p[id])||p[id]<0||(id.endsWith('Rate')&&p[id]>100);
  $(id).setAttribute('aria-invalid',invalid);
  $(id+'-hint').textContent=invalid?(id.endsWith('Rate')
   ?L('请输入 0 到 100 之间的数值。','Enter a number from 0 to 100.')
   :L('请输入零或正数。','Enter zero or a positive number.')):'';
  if(invalid&&!invalidField){
   invalidField=$(id);
   error=L('请检查'+zh+'。','Check '+eng+'. ')+$(id+'-hint').textContent;
  }
 }
 const r=error?null:FreeWealth.calculate(p);
 if(!r||![r.revenue,r.contribution,r.operating,r.hours,r.demand,r.perHour??0].every(Number.isFinite)){
  for(const key of ['profit','revenue','operating','orders','used','hourly','hourRead','recapValue'])$(key).textContent='—';
  $('curve').replaceChildren();$('curve').setAttribute('hidden','');
  $('message').textContent=error||L('数值过大，请缩小输入。','Values too large. Reduce the inputs.');
  $('correction').hidden=false;
  $('reviewField').textContent=invalidField
   ?L('修改','Edit ')+$(invalidField.id+'-label').textContent
   :L('检查输入值','Review inputs');
  return;
 }
 $('curve').removeAttribute('hidden');$('correction').hidden=true;
 $('recapValue').textContent=$('profit').textContent=cash(r.contribution);$('revenue').textContent=cash(r.revenue);$('operating').textContent=cash(r.operating);
 $('orders').textContent=fmt(r.demand)+' / '+fmt(r.orders);$('used').textContent=fmt(r.hours)+' h';$('hourly').textContent=r.perHour===null?'—':cash(r.perHour);
 $('message').textContent=r.infeasible?L('固定运营工时已超过可用工时，情景不可行。','Fixed hours exceed available hours. This scenario is infeasible.'):r.unserved>0?L('可接 '+fmt(r.orders)+' 单，工时不足以完成其余 '+fmt(r.unserved)+' 单。','Capacity for '+fmt(r.orders)+' orders. '+fmt(r.unserved)+' orders exceed available hours.'):L('可履约 '+fmt(r.orders)+' 单，当前工时足够。','Enough hours to fill all '+fmt(r.orders)+' orders.');
 draw(p,r);
}
function localize(){
 document.querySelectorAll('legend').forEach((el,i)=>el.textContent=L(...groups[i]));
 fields.forEach(([id,zh,eng])=>$(id).previousElementSibling.textContent=L(zh,eng));
 render();
}
$('reviewField').onclick=()=>{
 const field=document.querySelector('#fields input[aria-invalid=true]')||$('reach');
 field.focus({preventScroll:true});field.scrollIntoView({block:'center'});
};
$('hours').oninput=()=>{$('availableHours').value=$('hours').value;render()};
$('reset').onclick=()=>{for(const [id,,,v] of fields)$(id).value=v;render()};
localize();
