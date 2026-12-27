(()=> {
'use strict';
const $=s=>document.querySelector(s);
const key='assistant-local-v1';
const defaultPrefs={weekend:'',quietStart:'',quietEnd:'',frequency:'daily_weekly',timing:'flexible',scope:'all',weekendMode:'custom',notificationStyle:'detailed',theme:'dark'};
let state={tasks:[],prefs:{...defaultPrefs}};
const today=Core.localDate();
let selectedView='dashboard';

function say(text){const m=$('#message');if(m)m.textContent=text;}
function load(){
  try{
    const raw=localStorage.getItem(key);
    if(raw){
      const parsed=JSON.parse(raw);
      if(!Array.isArray(parsed.tasks)||!parsed.tasks.every(Core.valid))throw new Error('Invalid task data');
      state={tasks:parsed.tasks,prefs:{...defaultPrefs,...(parsed.prefs||{})}};
    }
  }catch(e){say('Kayıt okunamadı. Önceki JSON yedeğini içe aktarabilirsin.');}
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));say('Değişiklikler bu tarayıcıya kaydedildi.');}
  catch(e){say('Yerel kayıt başarısız. JSON yedeği indirerek verilerini koru.');}
}
function el(tag,text,className){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(className)n.className=className;
  return n;
}
function dateLabel(value){
  if(!value)return '';
  const d=new Date(value+'T12:00:00');
  return d.toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'});
}
function activeTasks(){return state.tasks.filter(t=>!t.archived);}
function tasksForDate(date){return activeTasks().filter(t=>t.date===date).sort((a,b)=>(a.start||'').localeCompare(b.start||''));}
function applyTheme(){
  document.documentElement.dataset.theme=state.prefs.theme==='light'?'light':'dark';
  $('#themeIcon').textContent=state.prefs.theme==='light'?'◐':'☼';
  $('#themeText').textContent=state.prefs.theme==='light'?'Koyu temaya geç':'Açık temaya geç';
}
function go(view){
  selectedView=view;
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+view));
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  const titles={dashboard:'Genel Bakış',tasks:'Görev Yönetimi',analytics:'Performans Analizi',preferences:'Tercihler'};
  $('#pageTitle').textContent=titles[view]||'Genel Bakış';
  $('#todayLabel').textContent=view==='dashboard'?'GÜNLÜK ÇALIŞMA ALANI':'PERSONAL ASSISTANT · V04';
  if(view==='tasks')renderTasks();
  if(view==='analytics')renderAnalytics();
}
function metricValue(id,value){$(id).textContent=value;}
function renderDashboard(){
  const dayTasks=tasksForDate(today);
  const done=dayTasks.filter(t=>t.done===true).length;
  const planned=dayTasks.reduce((n,t)=>n+t.plan,0);
  const actual=dayTasks.reduce((n,t)=>n+(t.minutes||0),0);
  const report=Core.report(dayTasks);
  metricValue('#statTotal',dayTasks.length);
  metricValue('#statCompleted',done);
  metricValue('#statCompletedSub',`${done} / ${dayTasks.length} görev tamamlandı`);
  metricValue('#statPlanned',`${planned} dk`);
  metricValue('#statActual',`Gerçekleşen: ${actual} dk`);
  metricValue('#statEvidence',report.verifiedCount);
  metricValue('#dashConsistency',report.consistency);
  metricValue('#dashCompletion',report.completion);
  metricValue('#dashProgress',report.progress);
  metricValue('#dashQuality',report.quality);
  metricValue('#verifiedCount',report.verifiedCount);
  metricValue('#recordedCount',report.recordedCount);
  metricValue('#estimatedCount',report.estimatedCount);
  const list=$('#dashboardTasks');list.replaceChildren();
  if(!dayTasks.length)list.append(el('div','Bugün için kayıtlı görev yok. “Görev oluştur” ile başlayabilirsin.','empty-state'));
  dayTasks.slice(0,5).forEach(t=>{
    const row=el('div',undefined,'mini-task'+(t.done===true?' done':''));
    row.append(el('span',undefined,'mini-task-mark'));
    const main=el('div',undefined,'mini-task-main');
    main.append(el('strong',t.title),el('small',`${t.area} · ${t.start||'Saat belirtilmedi'} · ${t.plan} dk`));
    row.append(main,el('span',t.done===true?'Tamamlandı':t.done===false?'Açık':'Bekliyor','mini-task-status'));
    list.append(row);
  });
}
function field(parent,label,type,value,opts={}){
  const wrap=el('label',undefined,'field');
  wrap.append(el('span',label));
  let input;
  if(type==='select'){
    input=el('select');
    opts.options.forEach(([v,l])=>{const o=el('option',l);o.value=v;input.append(o);});
  }else{
    input=el('input');input.type=type;
    if(type==='checkbox')input.checked=!!value;
    else if(value!==null&&value!==undefined)input.value=value;
  }
  if(type!=='checkbox')input.value=value===null||value===undefined?'':String(value);
  if(opts.min!==undefined)input.min=opts.min;
  if(opts.max!==undefined)input.max=opts.max;
  wrap.append(input);parent.append(wrap);return input;
}
function renderTasks(){
  const date=$('#taskDate').value||today;
  const area=$('#areaFilter').value;
  const search=$('#taskSearch').value.trim().toLocaleLowerCase('tr-TR');
  const list=$('#taskList');list.replaceChildren();
  const tasks=activeTasks().filter(t=>(!date||t.date===date)&&(!area||t.area===area)&&(!search||t.title.toLocaleLowerCase('tr-TR').includes(search))).sort((a,b)=>(a.start||'').localeCompare(b.start||''));
  if(!tasks.length){list.append(el('div','Bu filtrelerle eşleşen görev bulunamadı.','empty-state'));return;}
  tasks.forEach(t=>{
    const card=el('article',undefined,'task-card');
    const head=el('div',undefined,'task-card-head');
    const info=el('div');info.append(el('h4',t.title),el('p',`${t.area} · ${dateLabel(t.date)} · ${t.start||'Saat belirtilmedi'} · Plan ${t.plan} dk · Ağırlık ${t.weight}`));
    head.append(info,el('span',t.done===true?'Tamamlandı':t.done===false?'Tamamlanmadı':'Durum bilinmiyor','task-badge'));card.append(head);
    const fields=el('div',undefined,'task-fields');
    const done=field(fields,'Tamamlanma durumu','select',t.done===null?'':String(t.done),{options:[['','Bilinmiyor'],['true','Tamamlandı'],['false','Tamamlanmadı']]});
    const minutes=field(fields,'Gerçek süre (dk)','number',t.minutes,{min:0});
    const ontime=field(fields,'Zamanında mı?','select',t.ontime===null?'':String(t.ontime),{options:[['','Bilinmiyor'],['true','Evet'],['false','Hayır']]});
    const quality=field(fields,'Kalite (1–5)','number',t.quality,{min:1,max:5});
    const evidence=field(fields,'Gelişim kanıtı','text',t.evidence);
    const verifiedWrap=el('label',undefined,'check-field');const verified=el('input');verified.type='checkbox';verified.checked=!!t.verified;verifiedWrap.append(verified,el('span','Kanıt doğrulandı'));fields.append(verifiedWrap);
    card.append(fields);
    const actions=el('div',undefined,'task-card-actions');
    const update=el('button','Değişiklikleri kaydet','small-btn');
    update.onclick=()=>{
      const next={...t,done:done.value===''?null:done.value==='true',minutes:minutes.value===''?null:Number(minutes.value),ontime:ontime.value===''?null:ontime.value==='true',quality:quality.value===''?null:Number(quality.value),evidence:evidence.value.trim(),verified:verified.checked};
      if(!Core.valid(next)){say('Alanları kontrol et: süre 0 veya daha büyük, kalite 1–5 arasında tam sayı olmalı.');return;}
      if(next.ontime!==null&&next.done!==true){say('Zamanında tamamlama bilgisi yalnızca tamamlanmış görev için girilebilir.');return;}
      Object.assign(t,next);save();renderTasks();renderDashboard();renderAnalytics();
    };
    const archive=el('button','Kaydı arşivle','small-btn danger');
    archive.onclick=()=>{if(confirm('Bu görev arşivlensin mi? Raporlardan çıkarılacak, kayıt verisi korunacak.')){t.archived=true;save();renderTasks();renderDashboard();renderAnalytics();}};
    actions.append(update,archive);card.append(actions);list.append(card);
  });
}
function reportTasks(){
  const period=$('#reportPeriod').value;
  const tasks=activeTasks();
  if(period==='all')return tasks;
  const end=today,start=Core.shift(end,1-Number(period));
  return tasks.filter(t=>t.date>=start&&t.date<=end);
}
function renderAnalytics(){
  const tasks=reportTasks(),r=Core.report(tasks);
  metricValue('#anaConsistency',r.consistency);
  metricValue('#anaCompletion',r.completion);
  metricValue('#anaProgress',r.progress);
  metricValue('#anaQuality',r.quality);
  metricValue('#coverageTotal',r.total);
  metricValue('#coverageUnknown',r.unknown);
  metricValue('#coverageMinutes',r.timedCount);
  metricValue('#coverageQuality',r.qualityCount);
}
function fillPrefs(){
  const f=$('#prefsForm');
  Object.keys(defaultPrefs).forEach(k=>{if(f.elements[k])f.elements[k].value=state.prefs[k]??defaultPrefs[k];});
}
function exportData(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='personal-assistant-backup.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);say('JSON yedeği indirildi.');
}
function importData(file){
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const parsed=JSON.parse(reader.result);
      if(!Array.isArray(parsed.tasks)||!parsed.tasks.every(Core.valid)||!parsed.prefs||typeof parsed.prefs!=='object')throw new Error('Invalid backup');
      if(!confirm('Mevcut kayıtlar içe aktarılan yedekle değiştirilsin mi? Önce mevcut verinin yedeğini indirmen önerilir.'))return;
      state={tasks:parsed.tasks,prefs:{...defaultPrefs,...parsed.prefs}};
      save();fillPrefs();applyTheme();renderDashboard();renderTasks();renderAnalytics();say('Yedek başarıyla içe aktarıldı.');
    }catch(e){say('Yedek geçersiz. Mevcut kayıtlar değiştirilmedi.');}
    finally{$('#importFile').value='';}
  };
  reader.readAsText(file);
}
function init(){
  load();
  $('#currentDate').textContent=dateLabel(today);
  $('#addForm').elements.date.value=today;
  $('#taskDate').value=today;
  fillPrefs();applyTheme();
  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>go(b.dataset.view)));
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
  $('#quickAdd').onclick=()=>{go('tasks');$('#createTaskPanel').scrollIntoView({behavior:'smooth',block:'start'});$('#addForm').elements.title.focus();};
  $('#themeToggle').onclick=()=>{state.prefs.theme=state.prefs.theme==='light'?'dark':'light';save();applyTheme();};
  $('#addForm').onsubmit=e=>{
    e.preventDefault();const f=new FormData(e.target);
    const task={title:String(f.get('title')).trim(),area:f.get('area'),date:f.get('date'),start:f.get('start'),plan:Number(f.get('plan')),weight:Number(f.get('weight')),done:null,minutes:null,ontime:null,quality:null,evidence:'',verified:false};
    if(!Core.valid(task)){say('Görev bilgilerini kontrol et.');return;}
    state.tasks.push(task);save();e.target.reset();e.target.elements.date.value=today;e.target.elements.plan.value=45;e.target.elements.weight.value=1;$('#taskDate').value=task.date;renderTasks();renderDashboard();renderAnalytics();say('Yeni görev kaydedildi.');
  };
  ['taskDate','areaFilter','taskSearch'].forEach(id=>$('#'+id).addEventListener(id==='taskSearch'?'input':'change',renderTasks));
  $('#reportPeriod').onchange=renderAnalytics;
  $('#prefsForm').onsubmit=e=>{
    e.preventDefault();const form=new FormData(e.target);
    state.prefs={...state.prefs,...Object.fromEntries(form.entries())};save();say('Tercihler kaydedildi.');
  };
  $('#exportBtn').onclick=exportData;$('#exportDashboard').onclick=exportData;
  $('#importFile').onchange=e=>importData(e.target.files[0]);
  renderDashboard();renderTasks();renderAnalytics();
}
init();
})();