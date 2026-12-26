'use strict';
(() => {
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const plus=(k,n)=>{const d=day(k);d.setDate(d.getDate()+n);return key(d)};
const mon=(m,n)=>key(new Date(+m.slice(0,4),+m.slice(5,7)-1+n,1)).slice(0,7);
const fmt=(k,o)=>day(k).toLocaleDateString('pl-PL',o),short=k=>fmt(k,{day:'numeric',month:'short'});
const n0=x=>Math.round(x).toLocaleString('pl-PL'),zl=x=>x.toLocaleString('pl-PL',{maximumFractionDigits:2,minimumFractionDigits:x%1?2:0})+' zł';
const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0),today=()=>key(new Date());
const net=e=>e.kind==='wplyw'?0:(+e.amount||0)-(+e.refund||0);
const T={money:'Wydatek',food:'Posiłek',train:'Trening',event:'Ważne'};
const KIND={uznaniowy:'Uznaniowy',staly:'Stały i regularny',jednorazowy:'Jednorazowy',wplyw:'Wpływ'};
const CAT=['Spożywcze','Restauracje','Mieszkanie','Auto','Transport','Sport','Zdrowie i rozwój','Subskrypcje','Rozrywka','Podróże','Ubrania','Inne'];
const SPORT=['Bieg','Siłownia','Rower','Pływanie','Tenis','Narty','Inne'];
const LENS={all:'Wszystko',money:'Wydatki',food:'Kalorie',train:'Treningi'};
const GYM='Siłownia',DIST=['Bieg','Rower','Pływanie','Narty','Inne'];
const EXS=['Przysiad ze sztangą','Martwy ciąg','Martwy ciąg rumuński','Wyciskanie sztangi leżąc','Wyciskanie hantli na skosie','Wyciskanie nad głowę','Podciąganie','Ściąganie drążka','Wiosłowanie sztangą','Wiosłowanie hantlem','Wykroki','Przysiad bułgarski','Hip thrust','Wypychanie na suwnicy','Uginanie nóg','Prostowanie nóg','Wspięcia na palce','Unoszenie bokiem','Face pull','Uginanie ramion','Prostowanie ramion','Dipy','Plank'];
let tab='cal',gSel='',gFlt='',gMax=15;
let db=null,sel=today(),view=sel.slice(0,7),lens='all',cfg={},form=null,q='',undo=null,tt;
const months=new Map(),events=new Map();

const logs=()=>[...months.values()].flatMap(m=>[...m.items.values()]);
const on=(k,t)=>(months.get(k.slice(0,7))?.items?[...months.get(k.slice(0,7)).items.values()]:[]).filter(e=>e.date===k&&(!t||e.type===t));
const evOn=k=>[...events.values()].filter(e=>e.date<=k&&(e.end||e.date)>=k);
const say=t=>{$('msg').hidden=!t;$('msg').textContent=t||''};
const bad=e=>say(e?.code==='quota_exceeded'?'Baza jest pełna, więc nowy wpis się nie zapisał.':'Brak połączenia. Widzisz ostatnią kopię, a nowe wpisy zapiszą się dopiero w sieci.');

const watch=(ref,put)=>ref.onSnapshot(s=>{put(s);draw()});
function ensure(){if(!db)return;
 const need=new Set([view,sel.slice(0,7)].flatMap(m=>[mon(m,-1),m,mon(m,1)]));
 for(const m of need)if(!months.has(m)){const o={items:new Map()};months.set(m,o);
  o.off=watch(db.collection('log/'+m+'/items'),s=>{o.items=new Map(s.docs.map(d=>[d.id,{...d.data(),id:d.id}]))})}
 if(months.size>24)for(const[m,o]of months)if(!need.has(m)){o.off();months.delete(m)}}
const ref=e=>e.type==='event'?db.doc('events/'+e.id):db.doc('log/'+e.date.slice(0,7)+'/items/'+e.id);

function period(k){const pay=+cfg.payday||1,at=m=>{const y=+m.slice(0,4),n=+m.slice(5,7);return m+'-'+String(Math.min(pay,new Date(y,n,0).getDate())).padStart(2,'0')};
 let m=k.slice(0,7);if(k<at(m))m=mon(m,-1);return[at(m),plus(at(mon(m,1)),-1)]}
const target=k=>on(k,'train').length?+cfg.kcalTrain||0:+cfg.kcalRest||0;
const bar=(l,v,p)=>`<div class="hb"><p><span>${esc(l)}</span><b>${v}</b></p><div class="track"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div></div>`;
const dec=(x,n=1)=>(+x).toLocaleString('pl-PL',{maximumFractionDigits:n});
const pace=e=>{if(!+e.min||!+e.km)return'';if(e.sport==='Bieg'){const s=Math.round(e.min*60/e.km);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' /km'}return e.sport==='Rower'?dec(e.km/e.min*60)+' km/h':''};
const setTxt=s=>s.kg?dec(s.kg,3)+'×'+dec(s.reps):dec(s.reps)+' powt.';
const norm=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase();
const est=s=>s.kg?(s.reps===1?s.kg:s.kg*(1+s.reps/30)):0;
const vol=e=>sum(e.ex||[],x=>sum(x.sets||[],s=>(s.kg||0)*s.reps));
const trains=()=>(db?.all()||[]).filter(e=>e.type==='train').sort((x,y)=>x.date===y.date?(y.ts||0)-(x.ts||0):x.date<y.date?1:-1);
// Historia ćwiczenia, od najnowszego treningu. Plany się nie liczą.
const hist=(name,skip)=>{const n=norm(name);return n?trains().filter(e=>e.done&&e.id!==skip).flatMap(e=>{const sets=(e.ex||[]).filter(x=>norm(x.name)===n).flatMap(x=>x.sets||[]);return sets.length?[{date:e.date,sets,x:e.ex.find(x=>norm(x.name)===n)}]:[]}):[]};
const meta=e=>[e.done?'':'plan',e.title===e.sport?'':e.sport,+e.km?dec(e.km,2)+' km':'',pace(e),+e.hr?'tętno '+n0(e.hr):'',+e.rpe?'odczucie '+dec(e.rpe)+'/10':'',e.ex?.length?'ćwiczenia: '+e.ex.length:''];
function row(e,withDate){let s='',v='';
 if(e.type==='money'){s=[KIND[e.kind],e.kind==='wplyw'?'':e.cat,+e.refund?'zwrot '+zl(+e.refund):''];v=(e.kind==='wplyw'?'+'+zl(+e.amount||0):zl(net(e)))}
 if(e.type==='food'){s=[+e.protein?n0(e.protein)+' g białka':''];v=n0(+e.kcal||0)+' kcal'}
 if(e.type==='train'){s=meta(e);v=+e.min?n0(e.min)+' min':''}
 if(e.type==='event'){s=[e.end&&e.end!==e.date?short(e.date)+' – '+short(e.end):'',e.time];const d=Math.round((day(e.date)-day(today()))/864e5);v=d>1?'za '+d+' dni':d===1?'jutro':d===0?'dziś':''}
 if(withDate&&!(e.type==='event'&&e.end&&e.end!==e.date))s=[short(e.date),...s];
 s=[...s,e.note].filter(Boolean).join(', ');
 return`<button class="row t-${esc(e.type)}" data-id="${esc(e.id)}"><i class="${e.type==='train'&&!e.done?'plan':''}"></i><span>${esc(e.title||T[e.type])}${s?`<small>${esc(s)}</small>`:''}</span><b>${v}</b></button>`}

function draw(){
 $('title').textContent=day(view+'-01').toLocaleDateString('pl-PL',{month:'long'}).replace(/^./,c=>c.toUpperCase())+(view.slice(0,4)===today().slice(0,4)?'':' '+view.slice(0,4));
 $('lens').innerHTML=Object.entries(LENS).map(([k,l])=>`<button data-lens="${k}" aria-pressed="${k===lens}">${l}</button>`).join('');
 const f=day(view+'-01'),lead=(f.getDay()+6)%7,len=new Date(f.getFullYear(),f.getMonth()+1,0).getDate(),cells=Math.ceil((lead+len)/7)*7,foc=document.activeElement?.dataset?.day;
 let h='';for(let i=0;i<cells;i++){const k=plus(view+'-01',i-lead),ev=evOn(k),tr=on(k,'train'),mo=sum(on(k,'money'),net),kc=sum(on(k,'food'),e=>e.kcal),mi=sum(tr,e=>e.min);
  const mark=lens==='all'?`<span class="dots">${ev.length?'<i class="t-event"></i>':''}${on(k,'money').length?'<i class="t-money"></i>':''}${kc?'<i class="t-food"></i>':''}${tr.length?`<i class="t-train ${tr.some(e=>e.done)?'':'plan'}"></i>`:''}</span>`
   :`<span class="val t-${lens}">${lens==='money'?(mo?n0(mo):''):lens==='food'?(kc?n0(kc):''):tr.length?(mi?n0(mi)+' min':'tak'):''}</span>`;
  const label=[fmt(k,{day:'numeric',month:'long'}),...ev.map(e=>e.title),mo?'wydatki '+zl(mo):'',kc?n0(kc)+' kcal':'',tr.length?'trening':''].filter(Boolean).join(', ');
  h+=`<button data-day="${k}" class="${k.slice(0,7)!==view?'out ':''}${i%7===6?'sun ':''}${k===today()?'today':''}" aria-pressed="${k===sel}" aria-label="${esc(label)}"><span class="num">${+k.slice(8)}</span>${mark}${ev.some(e=>e.end&&e.end>e.date)?'<span class="trip"></span>':''}</button>`}
 $('grid').innerHTML=h;if(foc)$('grid').querySelector(`[data-day="${foc}"]`)?.focus();

 $('dn').textContent=+sel.slice(8);$('dw').textContent=fmt(sel,{weekday:'long'}).replace(/^./,c=>c.toUpperCase());
 $('dnext').textContent=fmt(sel,{month:'long',year:'numeric'});
 const food=on(sel,'food'),kc=sum(food,e=>e.kcal),pr=sum(food,e=>e.protein),tg=target(sel);
 $('eat').innerHTML=`<p><span class="num">${n0(kc)}${tg?' / '+n0(tg):''} kcal</span><span>Białko ${n0(pr)}${+cfg.protein?' / '+n0(cfg.protein):''} g</span></p>${tg?`<div class="track"><i style="width:${Math.min(100,kc/tg*100)}%"></i></div><p class="mut" style="margin-top:6px">${kc>tg?n0(kc-tg)+' kcal ponad cel':'Zostało '+n0(tg-kc)+' kcal'}, cel na dzień ${on(sel,'train').length?'z treningiem':'bez treningu'}</p>`:''}`;
 const items=[...evOn(sel),...on(sel,'train'),...food,...on(sel,'money')];
 $('list').innerHTML=items.map(e=>row(e)).join('')||'<p class="empty">Ten dzień jest jeszcze pusty. Dodaj pierwszy wpis przyciskiem powyżej.</p>';

 const[a,b]=period(sel),m=logs().filter(e=>e.type==='money'&&e.date>=a&&e.date<=b),out=sum(m,net),inn=sum(m.filter(e=>e.kind==='wplyw'),e=>e.amount);
 const cats={};m.forEach(e=>{if(e.kind!=='wplyw')cats[e.cat]=(cats[e.cat]||0)+net(e)});const top=Object.entries(cats).sort((x,y)=>y[1]-x[1]).slice(0,4);
 $('sMoney').innerHTML=`<p class="num big">${zl(out)}</p><p class="mut">${short(a)} – ${short(b)}${cfg.payday?'':', dopóki nie ustawisz dnia wypłaty'}${inn?`. Wpływy ${zl(inn)}`:''}</p>`+(out>0?['staly','jednorazowy','uznaniowy'].map(k=>{const v=sum(m.filter(e=>e.kind===k),net);return bar(KIND[k],zl(v),v/out*100)}).join('')+`<p class="mut" style="margin-top:14px">Najwięcej: ${top.map(([c,v])=>esc(c)+' '+zl(v)).join(', ')}</p>`:'');
 const ws=plus(sel,-((day(sel).getDay()+6)%7)),we=plus(ws,6),tr=logs().filter(e=>e.type==='train'&&e.date>=ws&&e.date<=we),dn=tr.filter(e=>e.done);
 const sp={};dn.forEach(e=>{const o=sp[e.sport]??={n:0,min:0,km:0};o.n++;o.min+=+e.min||0;o.km+=+e.km||0});const mx=Math.max(1,...Object.values(sp).map(o=>o.min));
 $('sTrain').innerHTML=`<p class="num big">${dn.length}${tr.length>dn.length?' z '+tr.length:''}</p><p class="mut">${short(ws)} – ${short(we)}, łącznie ${n0(sum(dn,e=>e.min))} min</p>`+Object.entries(sp).map(([s,o])=>bar(s+(o.n>1?' × '+o.n:''),[o.km?o.km.toLocaleString('pl-PL',{maximumFractionDigits:1})+' km':'',n0(o.min)+' min'].filter(Boolean).join(', '),o.min/mx*100)).join('');
 const ds=[...Array(7)].map((_,i)=>plus(sel,i-6)).map(k=>({k,v:sum(on(k,'food'),e=>e.kcal),t:target(k)})),lg=ds.filter(d=>d.v);
 $('sFood').innerHTML=`<p class="num big">${lg.length?n0(sum(lg,d=>d.v)/lg.length):'–'}</p><p class="mut">${lg.length?`kcal dziennie, zapisane dni: ${lg.length} z 7`:'Brak zapisanych posiłków z 7 dni do '+short(sel)}</p>`+lg.map(d=>bar(fmt(d.k,{weekday:'short',day:'numeric'}),n0(d.v)+(d.t?' / '+n0(d.t):''),d.v/(d.t||3000)*100)).join('');
 const nx=[...events.values()].filter(e=>(e.end||e.date)>=today()).sort((x,y)=>x.date<y.date?-1:1).slice(0,5);
 $('sNext').innerHTML=nx.map(e=>row(e,1)).join('')||'<p class="empty">Dodaj wyjazd, termin albo start, a zobaczysz tu odliczanie.</p>';
 search();if(tab==='gym')drawGym()}
function drawGym(){const all=trains(),done=all.filter(e=>e.done),W=k=>plus(k,-((day(k).getDay()+6)%7)),now=W(today());
 const wk=w=>{const l=done.filter(e=>W(e.date)===w),r=sum(l.filter(e=>e.sport==='Bieg'),e=>e.km),g=sum(l,vol);return{n:l.length,t:[r?dec(r)+' km biegu':'',g?'podniesione łącznie '+n0(g)+' kg':'',sum(l,e=>e.min)?n0(sum(l,e=>e.min))+' min':''].filter(Boolean).join(', ')}};
 const c=wk(now);$('gWeek').innerHTML=`<span class="num">${c.n}</span><p><b>${c.n===1?'trening':c.n>1&&c.n<5?'treningi':'treningów'} w tym tygodniu</b><br>${c.t||short(now)+' – '+short(plus(now,6))}</p>`;
 const names=new Map();done.forEach(e=>(e.ex||[]).forEach(x=>x.sets?.length&&!names.has(norm(x.name))&&names.set(norm(x.name),x.name)));
 if(!names.has(gSel))gSel=[...names.keys()][0]||'';
 $('gPick').innerHTML=names.size?`<select id="gEx" aria-label="Ćwiczenie">${[...names].map(([k,n])=>`<option value="${esc(k)}" ${k===gSel?'selected':''}>${esc(n)}</option>`).join('')}</select>`:'';
 if(!gSel)$('gProg').innerHTML='<p class="empty">Dodaj trening siłowy z ćwiczeniami, a zobaczysz tu ciężary, rekord i zmianę z treningu na trening.</p>';
 else{const hs=hist(gSel),kg=hs.some(x=>x.sets.some(s=>s.kg)),m=s=>kg?est(s):s.reps,top=x=>x.sets.reduce((a,s)=>m(s)>m(a)?s:a),best=hs.map(x=>({...x,s:top(x)})),rec=best.reduce((a,x)=>m(x.s)>=m(a.s)?x:a),mx=m(rec.s)||1,hv=hs.flatMap(x=>x.sets.map(s=>({s,date:x.date}))).reduce((a,x)=>(x.s.kg||0)>(a.s.kg||0)||((x.s.kg||0)===(a.s.kg||0)&&x.s.reps>a.s.reps)?x:a);
  $('gProg').innerHTML=`<p class="num big">${kg?dec(hv.s.kg,3)+' kg × '+dec(hv.s.reps):dec(hv.s.reps)+' powt.'}</p><p class="mut">${kg?'Najcięższa seria':'Najwięcej powtórzeń'}, ${short(hv.date)}${kg?`. Szacowany maksymalny ciężar na 1 powtórzenie: ${dec(mx)} kg`:''}</p>`+best.slice(0,8).map(x=>bar(short(x.date),x.sets.map(setTxt).join(', '),m(x.s)/mx*100)).join('')+`<p class="mut" style="margin-top:8px">Pasek pokazuje ${kg?'szacowane maksimum':'najlepszą serię'} z danego dnia względem rekordu.</p>`}
 const ws=[...Array(8)].map((_,i)=>plus(now,-7*i)).map(w=>({w,...wk(w)}));while(ws.length>1&&!ws.at(-1).n)ws.pop();const mw=Math.max(1,...ws.map(x=>x.n));
 $('gWeeks').innerHTML=ws.map(x=>bar(short(x.w)+' – '+short(plus(x.w,6)),x.n,x.n/mw*100)+(x.t?`<p class="mut">${x.t}</p>`:'')).join('');
 const sp=[...new Set(all.map(e=>e.sport))];if(!sp.includes(gFlt))gFlt='';
 $('gFlt').innerHTML=sp.length>1?['',...sp].map(s=>`<button data-flt="${esc(s)}" aria-pressed="${s===gFlt}">${esc(s||'Wszystkie')}</button>`).join(''):'';
 const l=all.filter(e=>!gFlt||e.sport===gFlt);
 $('gList').innerHTML=l.slice(0,gMax).map(e=>`<button class="row day t-train" data-id="${esc(e.id)}"><i class="${e.done?'':'plan'}"></i><span>${esc(e.title)}<small>${esc([fmt(e.date,{weekday:'short',day:'numeric',month:'short'}),...meta(e).filter(x=>!String(x).startsWith('ćwiczenia')),e.note].filter(Boolean).join(', '))}</small>${(e.ex||[]).map(x=>`<small class="l">${esc(x.name)}: ${esc((x.sets||[]).map(setTxt).join(', ')||'bez serii')}</small>`).join('')}</span><b>${+e.min?n0(e.min)+' min':''}</b></button>`).join('')+(l.length>gMax?'<button class="lnk" id="more">Pokaż starsze</button>':'')||'<p class="empty">Nie masz jeszcze żadnego treningu.</p>'}
function search(){const s=q.trim().toLowerCase();$('found').innerHTML=s?([...events.values(),...(db?.all()||[])].filter(e=>[e.title,e.cat,e.sport,e.note,...(e.ex||[]).map(x=>x.name)].join(' ').toLowerCase().includes(s)).sort((x,y)=>x.date<y.date?1:-1).slice(0,30).map(e=>row(e,1)).join('')||'<p class="empty">Nic nie pasuje. Spróbuj innego słowa.</p>'):''}

const inp=(n,l,v,o={})=>`<label class="${o.w?'w':''}">${l}<input id="f_${n}" name="${n}" value="${esc(v)}" type="${o.t||'text'}" ${o.num?'inputmode="decimal"':''} ${o.p?`placeholder="${o.p}"`:''} autocomplete="off"></label>`;
const pick=(n,l,v,o)=>`<label>${l}<select id="f_${n}" name="${n}">${o.map(([k,t])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const DR='kz-draft',readDraft=()=>{try{return JSON.parse(localStorage.getItem(DR))}catch{return null}},dropDraft=()=>{try{localStorage.removeItem(DR)}catch{}};
// Trening zapisuje się w telefonie po każdej zmianie, żeby nie zginął, gdy iPhone zamknie aplikację.
const keep=()=>{if(form?.type==='train')try{localStorage.setItem(DR,JSON.stringify({old:form.old,v:vals(),ex:form.ex}))}catch{}};
const restore=d=>open('train',d.old,{...d.v,ex:d.ex,restored:1});
const str=x=>x==null||x===''?'':String(x).replace('.',',');
const ex0=l=>(l||[]).map(x=>({name:x.name||'',tempo:x.tempo||'',rest:str(x.rest),more:!!(x.tempo||x.rest),sets:(x.sets||[]).map(s=>({kg:str(s.kg),reps:str(s.reps)}))}));
const hint=x=>{const l=hist(x.name,form.id)[0];return l?`Ostatnio (${short(l.date)}): ${esc(l.sets.map(setTxt).join(', '))} <button type="button" data-x="last">Wstaw</button>`:''};
function drawEx(f){const o=(n,l,v,i,k,a='')=>`<input data-f="${n}" ${k==null?'':`data-k="${k}"`} aria-label="${l}" placeholder="${l}" value="${esc(v)}" autocomplete="off" ${a}>`;
 $('exs').innerHTML=form.ex.map((x,i)=>`<div class="ex" data-i="${i}"><div class="nm">${o('name','Ćwiczenie',x.name,i,null,'list="exl"')}<button type="button" class="x" data-x="rm" aria-label="Usuń ćwiczenie">×</button></div><p class="hint">${hint(x)}</p>${x.sets.length?'<div class="st hd"><span></span><span>kg</span><span>powtórzenia</span></div>':''}${x.sets.map((s,k)=>`<div class="st"><span>${k+1}</span>${o('kg','kg',s.kg,i,k,'inputmode="decimal"')}${o('reps','powt.',s.reps,i,k,'inputmode="decimal"')}<button type="button" class="x" data-x="rs" data-k="${k}" aria-label="Usuń serię ${k+1}">×</button></div>`).join('')}${x.more?`<div class="two"><label>Tempo${o('tempo','np. 2011',x.tempo,i,null)}</label><label>Przerwa, s${o('rest','np. 90',x.rest,i,null,'inputmode="numeric"')}</label></div>`:''}<div class="bt"><button type="button" data-x="add">+ Seria</button>${x.more?'':'<button type="button" data-x="more">Tempo i przerwa</button>'}</div></div>`).join('')+'<button type="button" id="addex">+ Ćwiczenie</button>';
 if(f)$('exs').querySelector(f)?.focus()}
function bySport(){const s=$('f_sport').value;$('exw').hidden=s!==GYM;$('f_km').closest('label').hidden=!DIST.includes(s);if(s===GYM&&!form.ex.length)form.ex=ex0([{sets:[{}]}]);drawEx()}
function open(type,e,vals){const isNew=!e;form={type,id:e?.id||null,old:e||null};
 const v={date:sel,kind:'uznaniowy',cat:CAT[0],sport:SPORT[0],done:sel<=today(),...e,...vals};let h='';
 if(type==='cfg')h=`<h2 id="fh">Cele i dzień wypłaty</h2>${inp('payday','Dzień wypłaty (1–31)',v.payday,{num:1})}${inp('protein','Białko dziennie, g',v.protein,{num:1})}${inp('kcalTrain','Kalorie z treningiem',v.kcalTrain,{num:1})}${inp('kcalRest','Kalorie bez treningu',v.kcalRest,{num:1})}`;
 else{
  h=`<h2 id="fh">${isNew?'Dodaj: ':'Edytuj: '}${T[type].toLowerCase()}</h2>`;
  const seen=new Set(),rec=isNew?logs().filter(x=>x.type===type&&x.title).sort((x,y)=>(y.ts||0)-(x.ts||0)).filter(x=>!seen.has(x.title)&&seen.add(x.title)).slice(0,6):[];
  if(v.restored)h+='<p class="w mut">Przywrócono niezapisany trening.</p>';
  if(rec.length)h+=`<div class="w chips" aria-label="Ostatnie wpisy">${rec.map(x=>`<button type="button" data-rec="${esc(x.id)}">${esc(x.title)}</button>`).join('')}</div>`;
  h+=inp('title',type==='train'?'Nazwa (opcjonalnie)':'Co?',v.title,{w:1,p:{money:'np. Zakupy na tydzień',food:'np. Owsianka z bananem',train:'np. Upper, FBW, Bieg progowy',event:'np. Wizyta, termin, wyjazd'}[type]});
  if(type==='money')h+=inp('amount','Kwota, zł',v.amount,{num:1})+pick('kind','Rodzaj',v.kind,Object.entries(KIND))+pick('cat','Kategoria',v.cat,CAT.map(c=>[c,c]))+inp('refund','Zwrot od innych, zł',v.refund,{num:1});
  if(type==='food')h+=inp('kcal','Kalorie',v.kcal,{num:1})+inp('protein','Białko, g',v.protein,{num:1});
  if(type==='train')h+=pick('sport','Sport',v.sport,SPORT.map(c=>[c,c]))+inp('min','Czas, min',v.min,{num:1})+inp('km','Dystans, km',v.km,{num:1})+inp('hr','Średnie tętno',v.hr,{num:1})+inp('rpe','Odczucie, 1–10',v.rpe,{num:1})+`<label class="chk"><input id="f_done" name="done" type="checkbox" ${v.done?'checked':''}>Zrobiony</label><div class="w" id="exw" hidden><datalist id="exl">${[...new Map([...trains().flatMap(x=>(x.ex||[]).map(y=>y.name)),...EXS].map(n=>[norm(n),n])).values()].map(n=>`<option value="${esc(n)}">`).join('')}</datalist><div id="exs"></div></div>`;
  h+=inp('date',type==='event'?'Od':'Data',v.date,{t:'date'});
  if(type==='event')h+=inp('end','Do (opcjonalnie)',v.end,{t:'date'})+inp('time','Godzina',v.time,{t:'time'});
  h+=inp('note','Notatka',v.note,{w:1})}
 h+=`<p class="w err" id="ferr" role="alert" hidden></p><div class="act">${isNew||type==='cfg'?'':'<button type="button" id="del">Usuń</button>'}<button type="button" id="cancel">Anuluj</button><button class="go">Zapisz</button></div>`;
 $('form').innerHTML=h;if(type==='train'){form.ex=ex0(v.ex);bySport()}
 if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0;if(isNew&&(type==='money'||type==='food'||type==='event'))$('f_title').focus()}
const vals=()=>{const o={};for(const f of $('form').querySelectorAll('[name]'))o[f.name]=f.type==='checkbox'?f.checked:f.value.trim();return o};
const NUM=['amount','refund','kcal','protein','min','km','hr','rpe','payday','kcalTrain','kcalRest'];
const fail=t=>{$('ferr').textContent=t;$('ferr').hidden=false};
async function save(ev){ev.preventDefault();const v=vals(),go=$('form').querySelector('.go'),{type,old}=form;
 for(const n of NUM)if(n in v){if(v[n]===''){delete v[n];continue}const x=Number(v[n].replace(/[\s\u00a0]/g,'').replace(',','.'));if(!isFinite(x)||x<0)return fail('Sprawdź liczby: wpisz same cyfry, np. 24,90.');v[n]=x}
 if(!db)return fail('Brak połączenia z bazą. Spróbuj za chwilę.');
 if(type==='cfg'&&v.payday!=null&&!(Number.isInteger(v.payday)&&v.payday>=1&&v.payday<=31))return fail('Dzień wypłaty to liczba od 1 do 31.');
 if(type==='train'){if(v.rpe!=null&&(v.rpe<1||v.rpe>10))return fail('Odczucie to liczba od 1 do 10.');if(v.hr!=null&&(v.hr<30||v.hr>240))return fail('Sprawdź tętno.');
  if(!DIST.includes(v.sport))delete v.km;
  if(v.sport===GYM){const N=s=>s.trim()===''?null:Number(s.replace(/\s/g,'').replace(',','.')),out=[];
   for(const x of form.ex){const name=x.name.trim().replace(/\s+/g,' '),sets=[];
    for(const s of x.sets){const kg=N(s.kg),reps=N(s.reps);if(kg==null&&reps==null)continue;
     if(!name)return fail('Wpisz nazwę ćwiczenia przy każdej serii.');
     if(!Number.isInteger(reps*2)||reps<=0||(kg!=null&&!(kg>=0&&kg<1000)))return fail('Sprawdź serie w: '+name+'. Każda potrzebuje liczby powtórzeń, np. 9 albo 9,5.');
     sets.push(kg?{kg,reps}:{reps})}
    if(!name)continue;const rt=x.rest.replace(/\s/g,'').replace('–','-');if(rt&&!/^\d+(-\d+)?$/.test(rt))return fail('Sprawdź przerwę w: '+name+'. Wpisz np. 90 albo 180-240.');const rest=rt.includes('-')?rt:+rt;
    out.push({name,sets,...(x.tempo.trim()?{tempo:x.tempo.trim()}:{}),...(rest?{rest}:{})})}
   if(out.length)v.ex=out}}
 if(type!=='cfg'){if(!v.date)return fail('Wybierz datę.');if(type==='money'&&!v.amount)return fail('Wpisz kwotę.');if(type==='food'&&v.kcal==null)return fail('Wpisz kalorie, choćby na oko.');
  if(type==='event'&&!v.title)return fail('Wpisz, co to za sprawa.');if(type==='event'&&v.end&&v.end<v.date)return fail('Koniec wypada przed początkiem.');
  if(!v.title)v.title=type==='money'?v.cat:type==='train'?v.sport:T[type]}
 go.disabled=true;
 try{if(type==='cfg')await db.doc('settings/main').set(v);
  else{const id=old?.id||db.collection('events').doc().id,e={...v,type,id,ts:old?.ts||Date.now()},{id:_,...body}=e;
   await ref(e).set(body);if(old&&ref(old).path!==ref(e).path)await ref(old).delete();
   if(type==='train')dropDraft();sel=v.date;view=sel.slice(0,7);ensure()}
  $('dlg').close();draw()}catch(x){go.disabled=false;fail(x?.code==='quota_exceeded'?'Baza jest pełna. Usuń stare wpisy i zapisz ponownie.':'Nie zapisało się. Sprawdź połączenie i spróbuj jeszcze raz.')}}
async function del(){const e=form.old;try{await ref(e).delete();if(e.type==='train')dropDraft();$('dlg').close();undo=e;$('toast').firstElementChild.textContent='Usunięto: '+(e.title||T[e.type]);$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,8000)}catch{fail('Nie udało się usunąć. Spróbuj jeszcze raz.')}}
const byId=id=>events.get(id)||db?.all().find(e=>e.id===id);
const go=k=>{sel=k;view=k.slice(0,7);ensure();draw()};

$('add').innerHTML=Object.entries(T).map(([k,l])=>`<button data-add="${k}">${l}</button>`).join('');
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.day)go(d.day);else if(d.lens){lens=d.lens;try{localStorage.lens=lens}catch{}draw()}else if(d.tab){tab=d.tab;$('vCal').hidden=tab!=='cal';$('vGym').hidden=tab!=='gym';document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));scrollTo(0,0);draw()}
 else if('flt'in d){gFlt=d.flt;gMax=15;drawGym()}else if(b.id==='more'){gMax+=30;drawGym()}
 else if(b.id==='addex'){form.ex.push(...ex0([{sets:[{}]}]));drawEx(`[data-i="${form.ex.length-1}"] input`);keep()}
 else if(d.x){const i=+b.closest('.ex').dataset.i,x=form.ex[i];let f='';
  if(d.x==='rm')form.ex.splice(i,1);
  if(d.x==='rs')x.sets.splice(+d.k,1);
  if(d.x==='add'){x.sets.push({...(x.sets.at(-1)||{kg:'',reps:''})});f=`[data-i="${i}"] [data-f=reps][data-k="${x.sets.length-1}"]`}
  if(d.x==='more'){x.more=true;f=`[data-i="${i}"] [data-f=tempo]`}
  if(d.x==='last'){const l=hist(x.name,form.id)[0];if(l)x.sets=ex0([{sets:l.sets}])[0].sets}
  drawEx(f);keep()}
 else if(d.add){const dr=d.add==='train'&&readDraft();if(dr)restore(dr);else open(d.add,null,d.now?{date:today(),done:true}:undefined)}
 else if(d.id){const e=byId(d.id);if(e)open(e.type,e)}
 else if(d.rec){const{date,id,ts,refund,done,...r}=byId(d.rec);if(form.type==='train'){delete r.note;delete r.hr;delete r.rpe}open(form.type,null,{...r,date:$('f_date').value})}
 else if(b.id==='cancel'){if(form.type==='train'&&readDraft()&&!d.sure){d.sure=1;b.textContent='Odrzuć zmiany';return}if(form.type==='train')dropDraft();$('dlg').close()}else if(b.id==='del')del()});
$('today').onclick=()=>go(today());
const move=n=>{view=mon(view,n);ensure();draw()};$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('grid').addEventListener('keydown',e=>{const s={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(s){e.preventDefault();go(plus(sel,s));$('grid').querySelector(`[data-day="${sel}"]`)?.focus()}});
$('set').onclick=()=>open('cfg',null,cfg);
$('find').oninput=e=>{q=e.target.value;search()};
$('form').addEventListener('input',e=>{const f=e.target.dataset.f;if(f){const x=form.ex[+e.target.closest('.ex').dataset.i],k=e.target.dataset.k;(k==null?x:x.sets[+k])[f]=e.target.value;
  if(f==='name')e.target.closest('.ex').querySelector('.hint').innerHTML=hint(x)}
 else if(e.target.id==='f_sport')bySport();keep()});
$('form').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.f)e.preventDefault()});
document.addEventListener('change',e=>{if(e.target.id==='gEx'){gSel=e.target.value;drawGym()}});
$('form').addEventListener('submit',save);$('dlg').addEventListener('close',()=>form=null);
$('toast').lastElementChild.onclick=async()=>{$('toast').hidden=true;if(!undo)return;const{id,...b}=undo;try{await ref(undo).set(b);undo=null}catch{bad()}};


$('exp').onclick=async()=>{const name='kalendarz-kopia-'+today()+'.json',f=new File([JSON.stringify(Cloud.dump(),null,1)],name,{type:'application/json'});
 if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[f]})}catch{}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)};
$('imp').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const n=await Cloud.restore(JSON.parse(await f.text()));say('Wczytano wpisy: '+n+'.');setTimeout(()=>say(''),5000)}
 catch(x){say(x instanceof SyntaxError||x.message==='format'?'To nie jest kopia z tej aplikacji.':'Nie udało się wczytać kopii. Sprawdź połączenie.')}};
$('out').onclick=async()=>{dropDraft();await Cloud.signOut();location.reload()};

function run(session){$('gate').hidden=true;$('root').hidden=false;db=Cloud;
 try{if(localStorage.lens in LENS)lens=localStorage.lens}catch{}
 Cloud.open(session,bad,()=>say(''));
 watch(db.doc('settings/main'),d=>cfg=d.exists?{...d.data()}:{});
 watch(db.collection('events'),x=>{events.clear();x.docs.forEach(d=>events.set(d.id,{...d.data(),type:'event',id:d.id}))});
 ensure();draw();const dr=readDraft();if(dr)restore(dr)}
const lerr=t=>{$('l_err').textContent=t;$('l_err').hidden=false};
$('login').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;$('l_err').hidden=true;
 try{run(await Cloud.signIn($('l_mail').value.trim(),$('l_pass').value));$('l_pass').value=''}
 catch(x){lerr(x?.code==='invalid_credentials'?'Zły e-mail lub hasło.':'Nie udało się zalogować. Sprawdź internet albo zmień połączenie z bazą.')}
 b.disabled=false};
$('setup').onsubmit=e=>{e.preventDefault();const t=Cloud.configure($('c_url').value,$('c_key').value);if(t){$('c_err').textContent=t;$('c_err').hidden=false}else location.reload()};
$('reconf').onclick=()=>{Cloud.forget();location.reload()};
(async()=>{$('reconf').hidden=Cloud.fixed;if(!Cloud.ready){$('gate').hidden=$('setup').hidden=false;$('login').hidden=true;return}
 let s=null;try{s=await Cloud.session()}catch{}
 if(s)run(s);else $('gate').hidden=false})();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js');
})();
