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
const months=new Map(),events=new Map(),days=new Map(),products=new Map(),kgs=new Map();let foodCfg={};

const logs=()=>[...months.values()].flatMap(m=>[...m.items.values()]);
const on=(k,t)=>(months.get(k.slice(0,7))?.items?[...months.get(k.slice(0,7)).items.values()]:[]).filter(e=>e.date===k&&(!t||e.type===t));
const evOn=k=>[...events.values()].filter(e=>e.date<=k&&(e.end||e.date)>=k);
const say=t=>{$('msg').hidden=!t;$('msg').textContent=t||''};
const net_=s=>{say(s.pending?(navigator.onLine&&s.error?.code?'Baza nie przyjęła zmian ('+s.pending+'). Są bezpieczne w telefonie. Wyloguj się i zaloguj ponownie.':'Brak internetu. Zmiany czekają w telefonie ('+s.pending+') i wyślą się same.'):s.error?'Brak połączenia. Widzisz ostatnią kopię, a nowe wpisy zapiszą się w telefonie.':'');
 // Po połączeniu z Garminem pobieramy sami, najwyżej co 3 godziny.
 if(s.fresh&&!s.error&&gar?.last&&Date.now()-gar.last>108e5&&!garAuto){garAuto=true;garSync(true).finally(()=>garAuto=false)}};

const watch=(ref,put)=>ref.onSnapshot(s=>{put(s);draw()});
function ensureM(m){if(months.has(m))return;const o={items:new Map()};months.set(m,o);
  o.off=watch(db.collection('log/'+m+'/items'),s=>{o.items=new Map(s.docs.map(d=>[d.id,{...d.data(),id:d.id}]))})}
function ensure(){if(!db)return;
 const need=new Set([view,sel.slice(0,7)].flatMap(m=>[mon(m,-1),m,mon(m,1)]));
 for(const m of need)ensureM(m);
 if(months.size>24)for(const[m,o]of months)if(!need.has(m)){o.off();months.delete(m)}}
const ref=e=>e.type==='event'?db.doc('events/'+e.id):db.doc('log/'+e.date.slice(0,7)+'/items/'+e.id);

function period(k){const pay=+cfg.payday||1,at=m=>{const y=+m.slice(0,4),n=+m.slice(5,7);return m+'-'+String(Math.min(pay,new Date(y,n,0).getDate())).padStart(2,'0')};
 let m=k.slice(0,7);if(k<at(m))m=mon(m,-1);return[at(m),plus(at(mon(m,1)),-1)]}
const target=k=>+goal(k).kcal||0;
const bar=(l,v,p)=>`<div class="hb"><p><span>${esc(l)}</span><b>${v}</b></p><div class="track"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div></div>`;
const dec=(x,n=1)=>(+x).toLocaleString('pl-PL',{maximumFractionDigits:n});
const pace=e=>{if(!+e.min||!+e.km)return'';if(e.sport==='Bieg'){const s=Math.round(e.min*60/e.km);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' /km'}return e.sport==='Rower'?dec(e.km/e.min*60)+' km/h':''};
const setTxt=s=>s.kg?s.reps+'x'+s.kg:String(s.reps);
const norm=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase();
const est=s=>s.kg?(s.reps===1?s.kg:s.kg*(1+s.reps/30)):0;
const vol=e=>sum(e.ex||[],x=>sum(x.sets||[],s=>(s.kg||0)*s.reps));
const trains=()=>(db?.all()||[]).filter(e=>e.type==='train').sort((x,y)=>x.date===y.date?(y.ts||0)-(x.ts||0):x.date<y.date?1:-1);
// Historia ćwiczenia, od najnowszego treningu. Plany się nie liczą.
const hist=(name,skip)=>{const n=norm(name);return n?trains().filter(e=>e.done&&e.id!==skip).flatMap(e=>{const sets=(e.ex||[]).filter(x=>norm(x.name)===n).flatMap(x=>x.sets||[]);return sets.length?[{date:e.date,sets,x:e.ex.find(x=>norm(x.name)===n)}]:[]}):[]};
const meta=e=>[e.done?'':'plan',e.title===e.sport?'':e.sport,+e.km?dec(e.km,2)+' km':'',pace(e),+e.hr?'tętno '+n0(e.hr):'',+e.rpe?'odczucie '+dec(e.rpe)+'/10':'',e.ex?.length?'ćwiczenia: '+e.ex.length:''];
function row(e,withDate){let s='',v='';
 if(e.type==='money'){s=[KIND[e.kind],e.kind==='wplyw'?'':e.cat,+e.refund?'zwrot '+zl(+e.refund):''];v=(e.kind==='wplyw'?'+'+zl(+e.amount||0):zl(net(e)))}
 if(e.type==='food'){s=[+e.g?dec(e.g)+' g':'',+e.protein||+e.fat||+e.carbs?macTxt({b:+e.protein||0,t:+e.fat||0,w:+e.carbs||0}):''];v=n0(+e.kcal||0)+' kcal'}
 if(e.type==='train'){s=meta(e);v=+e.min?n0(e.min)+' min':''}
 if(e.type==='event'){s=[e.end&&e.end!==e.date?short(e.date)+' – '+short(e.end):'',e.time];const d=Math.round((day(e.date)-day(today()))/864e5);v=d>1?'za '+d+' dni':d===1?'jutro':d===0?'dziś':''}
 if(withDate&&!(e.type==='event'&&e.end&&e.end!==e.date))s=[short(e.date),...s];
 s=[...s,e.note].filter(Boolean).join(', ');
 return`<button class="row t-${esc(e.type)}" data-id="${esc(e.id)}"><i class="${e.type==='train'&&!e.done?'plan':''}"></i><span>${esc(e.title||T[e.type])}${s?`<small>${esc(s)}</small>`:''}</span><b>${v}</b></button>`}

// W niedzielę i poniedziałek kalendarz sam przypomina o podsumowaniu.
function drawBan(){const g=day(today()).getDay(),w=g===1?plus(monday(today()),-7):monday(today()),any=(g===0||g===1)&&((db?.all()||[]).some(e=>e.date>=w&&e.date<=plus(w,6))||kgWeek(w).length);$('wBan').hidden=!any;$('wBan').dataset.w=w;$('wOpen').dataset.w=monday(sel)>today()?monday(today()):monday(sel)}
function draw(){drawBan();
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
 const food=on(sel,'food'),kc=sum(food,e=>e.kcal),tg=target(sel);
 $('eat').innerHTML=`<p><span class="num">${n0(kc)}${tg?' / '+n0(tg):''} kcal</span><button class="lnk" data-fd="open">Dziennik jedzenia</button></p>${tg?`<div class="track"><i style="width:${Math.min(100,kc/tg*100)}%"></i></div><p class="mut" style="margin-top:6px">${kc>tg?n0(kc-tg)+' kcal ponad cel':'Zostało '+n0(tg-kc)+' kcal'}, dzień ${DAYK[kindOf(sel)].toLowerCase()}</p>`:''}${bars(sel)}`;
 const eaten=mealsOn(sel).filter(m=>m.l.length).map(m=>m.id?`<button class="row t-food" data-fd="open"><i></i><span>${m.name}<small>${esc(m.l.map(e=>e.title).join(', '))}</small></span><b>${n0(sum(m.l,e=>e.kcal))} kcal</b></button>`:m.l.map(e=>row(e)).join(''));
 $('list').innerHTML=[...[...evOn(sel),...on(sel,'train')].map(e=>row(e)),...eaten,...on(sel,'money').map(e=>row(e))].join('')||'<p class="empty">Ten dzień jest jeszcze pusty. Dodaj pierwszy wpis przyciskiem powyżej.</p>';

 const[a,b]=period(sel),m=logs().filter(e=>e.type==='money'&&e.date>=a&&e.date<=b),out=sum(m,net),inn=sum(m.filter(e=>e.kind==='wplyw'),e=>e.amount);
 const cats={};m.forEach(e=>{if(e.kind!=='wplyw')cats[e.cat]=(cats[e.cat]||0)+net(e)});const top=Object.entries(cats).sort((x,y)=>y[1]-x[1]).slice(0,4);
 $('sMoney').innerHTML=`<p class="num big">${zl(out)}</p><p class="mut">${short(a)} – ${short(b)}${cfg.payday?'':', dopóki nie ustawisz dnia wypłaty'}${inn?`. Wpływy ${zl(inn)}`:''}</p>`+(out>0?['staly','jednorazowy','uznaniowy'].map(k=>{const v=sum(m.filter(e=>e.kind===k),net);return bar(KIND[k],zl(v),v/out*100)}).join('')+`<p class="mut" style="margin-top:14px">Najwięcej: ${top.map(([c,v])=>esc(c)+' '+zl(v)).join(', ')}</p>`:'');
 const ws=plus(sel,-((day(sel).getDay()+6)%7)),we=plus(ws,6),tr=logs().filter(e=>e.type==='train'&&e.date>=ws&&e.date<=we),dn=tr.filter(e=>e.done);
 const sp={};dn.forEach(e=>{const o=sp[e.sport]??={n:0,min:0,km:0};o.n++;o.min+=+e.min||0;o.km+=+e.km||0});const mx=Math.max(1,...Object.values(sp).map(o=>o.min));
 $('sTrain').innerHTML=`<p class="num big">${dn.length}${tr.length>dn.length?' z '+tr.length:''}</p><p class="mut">${short(ws)} – ${short(we)}, łącznie ${n0(sum(dn,e=>e.min))} min</p><p style="margin-top:6px"><b>${goals(ws)}</b></p>`+Object.entries(sp).map(([s,o])=>bar(s+(o.n>1?' × '+o.n:''),[o.km?o.km.toLocaleString('pl-PL',{maximumFractionDigits:1})+' km':'',n0(o.min)+' min'].filter(Boolean).join(', '),o.min/mx*100)).join('');
 const ds=[...Array(7)].map((_,i)=>plus(sel,i-6)).map(k=>({k,v:sum(on(k,'food'),e=>e.kcal),t:target(k)})),lg=ds.filter(d=>d.v);
 $('sFood').innerHTML=`<p class="num big">${lg.length?n0(sum(lg,d=>d.v)/lg.length):'–'}</p><p class="mut">${lg.length?`kcal dziennie, zapisane dni: ${lg.length} z 7`:'Brak zapisanych posiłków z 7 dni do '+short(sel)}</p>`+lg.map(d=>bar(fmt(d.k,{weekday:'short',day:'numeric'}),n0(d.v)+(d.t?' / '+n0(d.t):''),d.v/(d.t||3000)*100)).join('');
 const nx=[...events.values()].filter(e=>(e.end||e.date)>=today()).sort((x,y)=>x.date<y.date?-1:1).slice(0,5);
 $('sNext').innerHTML=nx.map(e=>row(e,1)).join('')||'<p class="empty">Dodaj wyjazd, termin albo start, a zobaczysz tu odliczanie.</p>';
 search();if(tab==='food')drawFood();if(tab==='gym')drawGym();if(tab==='sheet')drawSheet()}
// Cele tygodnia: cardio to każdy zrobiony trening poza siłownią. Seria liczy kolejne pełne tygodnie.
const monday=k=>plus(k,-((day(k).getDay()+6)%7));
function goals(week){const gc=cfg.goalCardio??3,gg=cfg.goalGym??3,n={},m={};trains().forEach(e=>{if(!e.done)return;const w=monday(e.date);isGym(e)?m[w]=(m[w]||0)+1:n[w]=(n[w]||0)+1});
 let run=0,w=monday(today());if(gc>0){if((n[w]||0)>=gc)run++;while((n[w=plus(w,-7)]||0)>=gc)run++}
 return[gc>0?`Cardio ${n[week]||0} z ${gc}`:'',gg>0?`siłownia ${m[week]||0} z ${gg}`:''].filter(Boolean).join(', ')+(run&&week===monday(today())?`. Tygodnie z pełnym cardio z rzędu: ${run}`:'')}
let wOff=0;
function drawPlan(){const w=plus(monday(today()),7*wOff),ks=[...Array(7)].map((_,i)=>plus(w,i)),last=trains().filter(e=>!e.done&&e.date>=today())[0]?.date;
 $('pWeek').textContent=wOff===0?'Ten tydzień':wOff===1?'Następny tydzień':short(w)+' – '+short(plus(w,6));$('pBack').hidden=!wOff;
 $('pDays').innerHTML=ks.map(k=>{const l=on(k,'train').sort((x,y)=>(x.ts||0)-(y.ts||0));return`<div class="pd ${k===today()?'now':''}"><p><b>${esc(fmt(k,{weekday:'short'}))}</b>${short(k)}</p><div>${l.map(e=>`<button class="row t-train" data-id="${esc(e.id)}"><i class="${e.done?'':'plan'}"></i><span>${esc(e.title)}<small>${esc([e.done?'zrobiony':k<today()?'niezrobiony':'',+e.km?dec(e.km,2)+' km':'',+e.min?n0(e.min)+' min':'',e.note].filter(Boolean).join(', '))}</small></span></button>`).join('')||'<p class="free">Wolne</p>'}</div></div>`}).join('');
 $('pEnd').textContent=last?'Zaplanowane do '+short(last)+'. Dotknij treningu, żeby zmienić dzień albo odhaczyć.':'Nie masz zaplanowanych treningów.'}
function drawGym(){drawPlan();const all=trains(),done=all.filter(e=>e.done),W=k=>plus(k,-((day(k).getDay()+6)%7)),now=W(today());
 const wk=w=>{const l=done.filter(e=>W(e.date)===w),r=sum(l.filter(e=>e.sport==='Bieg'),e=>e.km),g=sum(l,vol);return{n:l.length,t:[r?dec(r)+' km biegu':'',g?'podniesione łącznie '+n0(g)+' kg':'',sum(l,e=>e.min)?n0(sum(l,e=>e.min))+' min':''].filter(Boolean).join(', ')}};
 const c=wk(now);$('gWeek').innerHTML=`<span class="num">${c.n}</span><p><b>${c.n===1?'trening':c.n>1&&c.n<5?'treningi':'treningów'} w tym tygodniu</b><br>${goals(now)}${c.t?'<br>'+c.t:''}</p>`;
 const names=new Map();done.forEach(e=>(e.ex||[]).forEach(x=>x.sets?.length&&!names.has(norm(x.name))&&names.set(norm(x.name),x.name)));
 if(!names.has(gSel))gSel=[...names.keys()][0]||'';
 $('gPick').innerHTML=names.size?`<select id="gEx" aria-label="Ćwiczenie">${[...names].map(([k,n])=>`<option value="${esc(k)}" ${k===gSel?'selected':''}>${esc(n)}</option>`).join('')}</select>`:'';
 if(!gSel)$('gProg').innerHTML='<p class="empty">Dodaj trening siłowy z ćwiczeniami, a zobaczysz tu ciężary, rekord i zmianę z treningu na trening.</p>';
 else{const hs=hist(gSel),kg=hs.some(x=>x.sets.some(s=>s.kg)),m=s=>kg?est(s):s.reps,top=x=>x.sets.reduce((a,s)=>m(s)>m(a)?s:a),best=hs.map(x=>({...x,s:top(x)})),rec=best.reduce((a,x)=>m(x.s)>=m(a.s)?x:a),mx=m(rec.s)||1,hv=hs.flatMap(x=>x.sets.map(s=>({s,date:x.date}))).reduce((a,x)=>(x.s.kg||0)>(a.s.kg||0)||((x.s.kg||0)===(a.s.kg||0)&&x.s.reps>a.s.reps)?x:a);
  $('gProg').innerHTML=`<p class="num big">${kg?dec(hv.s.reps)+' × '+dec(hv.s.kg,3)+' kg':dec(hv.s.reps)+' powt.'}</p><p class="mut">${kg?'Najcięższa seria':'Najwięcej powtórzeń'}, ${short(hv.date)}${kg?`. Szacowany maksymalny ciężar na 1 powtórzenie: ${dec(mx)} kg`:''}</p>`+best.slice(0,8).map(x=>bar(short(x.date),x.sets.map(setTxt).join(', '),m(x.s)/mx*100)).join('')+`<p class="mut" style="margin-top:8px">Pasek pokazuje ${kg?'szacowane maksimum':'najlepszą serię'} z danego dnia względem rekordu.</p>`}
 const ws=[...Array(8)].map((_,i)=>plus(now,-7*i)).map(w=>({w,...wk(w)}));while(ws.length>1&&!ws.at(-1).n)ws.pop();const mw=Math.max(1,...ws.map(x=>x.n));
 $('gWeeks').innerHTML=ws.map(x=>bar(short(x.w)+' – '+short(plus(x.w,6)),x.n,x.n/mw*100)+(x.t?`<p class="mut">${x.t}</p>`:'')).join('');
 const sp=[...new Set(all.map(e=>e.sport))];if(!sp.includes(gFlt))gFlt='';
 $('gFlt').innerHTML=sp.length>1?['',...sp].map(s=>`<button data-flt="${esc(s)}" aria-pressed="${s===gFlt}">${esc(s||'Wszystkie')}</button>`).join(''):'';
 const l=all.filter(e=>(!gFlt||e.sport===gFlt)&&(e.done||e.date<=today()));
 $('gList').innerHTML=l.slice(0,gMax).map(e=>`<button class="row day t-train" data-id="${esc(e.id)}"><i class="${e.done?'':'plan'}"></i><span>${esc(e.title)}<small>${esc([fmt(e.date,{weekday:'short',day:'numeric',month:'short'}),...meta(e).filter(x=>!String(x).startsWith('ćwiczenia')),e.note].filter(Boolean).join(', '))}</small>${(e.ex||[]).map(x=>`<small class="l">${esc(x.name)}: ${esc(cellTxt(x)||'bez serii')}</small>`).join('')}</span><b>${+e.min?n0(e.min)+' min':''}</b></button>`).join('')+(l.length>gMax?'<button class="lnk" id="more">Pokaż starsze</button>':'')||'<p class="empty">Nie masz jeszcze żadnego treningu.</p>'}
function search(){const s=q.trim().toLowerCase();$('found').innerHTML=s?([...events.values(),...(db?.all()||[])].filter(e=>[e.title,e.cat,e.sport,e.note,...(e.ex||[]).map(x=>x.name)].join(' ').toLowerCase().includes(s)).sort((x,y)=>x.date<y.date?1:-1).slice(0,30).map(e=>row(e,1)).join('')||'<p class="empty">Nic nie pasuje. Spróbuj innego słowa.</p>'):''}

const inp=(n,l,v,o={})=>`<label class="${o.w?'w':''}">${l}<input id="f_${n}" name="${n}" value="${esc(v)}" type="${o.t||'text'}" ${o.num?'inputmode="decimal"':''} ${o.p?`placeholder="${o.p}"`:''} autocomplete="off"></label>`;
const pick=(n,l,v,o)=>`<label>${l}<select id="f_${n}" name="${n}">${o.map(([k,t])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const DR='kz-draft',readDraft=()=>{try{return JSON.parse(localStorage.getItem(DR))}catch{return null}},dropDraft=()=>{try{localStorage.removeItem(DR)}catch{}};
// Trening zapisuje się w telefonie po każdej zmianie, żeby nie zginął, gdy iPhone zamknie aplikację.
const keep=()=>{if(form?.type==='train')try{localStorage.setItem(DR,JSON.stringify({old:form.old,v:vals(),ex:form.ex}))}catch{}};
const restore=d=>open('train',d.old,{...d.v,ex:d.ex,restored:1});
const str=x=>x==null||x===''?'':String(x).replace('.',',');
const ex0=l=>(l||[]).map(x=>({name:x.name||'',note:x.note||'',tempo:x.tempo||'',rest:str(x.rest),more:!!(x.tempo||x.rest),sets:(x.sets||[]).map(s=>({kg:str(s.kg),reps:str(s.reps)}))}));
const hint=x=>{const l=hist(x.name,form.id)[0];return l?`Ostatnio (${short(l.date)}): ${esc(l.sets.map(setTxt).join(', '))} <button type="button" data-x="last">Wstaw</button>`:''};
function drawEx(f){const o=(n,l,v,i,k,a='')=>`<input data-f="${n}" ${k==null?'':`data-k="${k}"`} aria-label="${l}" placeholder="${l}" value="${esc(v)}" autocomplete="off" ${a}>`;
 $('exs').innerHTML=form.ex.map((x,i)=>`<div class="ex" data-i="${i}"><div class="nm">${o('name','Ćwiczenie',x.name,i,null,'list="exl"')}<button type="button" class="x" data-x="rm" aria-label="Usuń ćwiczenie">×</button></div><p class="hint">${hint(x)}</p>${x.sets.length?'<div class="st hd"><span></span><span>powtórzenia</span><span>kg</span></div>':''}${x.sets.map((s,k)=>`<div class="st"><span>${k+1}</span>${o('reps','powt.',s.reps,i,k,'inputmode="decimal"')}${o('kg','kg',s.kg,i,k,'inputmode="decimal"')}<button type="button" class="x" data-x="rs" data-k="${k}" aria-label="Usuń serię ${k+1}">×</button></div>`).join('')}${x.more?`<div class="two"><label>Tempo${o('tempo','np. 2011',x.tempo,i,null)}</label><label>Przerwa, s${o('rest','np. 90',x.rest,i,null,'inputmode="numeric"')}</label></div>`:''}<div class="bt"><button type="button" data-x="add">+ Seria</button>${x.more?'':'<button type="button" data-x="more">Tempo i przerwa</button>'}</div></div>`).join('')+'<button type="button" id="addex">+ Ćwiczenie</button>';
 if(f)$('exs').querySelector(f)?.focus()}
function bySport(){const s=$('f_sport').value;$('exw').hidden=s!==GYM;$('f_km').closest('label').hidden=!DIST.includes(s);if(s===GYM&&!form.ex.length)form.ex=ex0([{sets:[{}]}]);drawEx()}
function open(type,e,vals){const isNew=!e;form={type,id:e?.id||null,old:e||null};
 const v={date:sel,kind:'uznaniowy',cat:CAT[0],sport:SPORT[0],done:sel<=today(),...e,...vals};let h='';
 if(type==='cfg')h=`<h2 id="fh">Dzień wypłaty i cele treningów</h2>${inp('payday','Dzień wypłaty (1–31)',v.payday,{num:1})}${inp('goalCardio','Cardio w tygodniu',v.goalCardio??3,{num:1})}${inp('goalGym','Siłownia w tygodniu',v.goalGym??3,{num:1})}`;
 else{
  h=`<h2 id="fh">${isNew?'Dodaj: ':'Edytuj: '}${T[type].toLowerCase()}</h2>`;
  const seen=new Set(),rec=isNew?logs().filter(x=>x.type===type&&x.title&&!x.per).sort((x,y)=>(y.ts||0)-(x.ts||0)).filter(x=>!seen.has(x.title)&&seen.add(x.title)).slice(0,6):[];
  if(v.restored)h+='<p class="w mut">Przywrócono niezapisany trening.</p>';
  if(rec.length)h+=`<div class="w chips" aria-label="Ostatnie wpisy">${rec.map(x=>`<button type="button" data-rec="${esc(x.id)}">${esc(x.title)}</button>`).join('')}</div>`;
  h+=inp('title',type==='train'?'Nazwa (opcjonalnie)':'Co?',v.title,{w:1,p:{money:'np. Zakupy na tydzień',food:'np. Owsianka z bananem',train:'np. Upper, FBW, Bieg progowy',event:'np. Wizyta, termin, wyjazd'}[type]});
  if(type==='money')h+=inp('amount','Kwota, zł',v.amount,{num:1})+pick('kind','Rodzaj',v.kind,Object.entries(KIND))+pick('cat','Kategoria',v.cat,CAT.map(c=>[c,c]))+inp('refund','Zwrot od innych, zł',v.refund,{num:1});
  if(type==='food')h+=inp('kcal','Kalorie',v.kcal,{num:1})+inp('protein','Białko, g',v.protein,{num:1})+inp('fat','Tłuszcz, g',v.fat,{num:1})+inp('carbs','Węglowodany, g',v.carbs,{num:1})+pick('meal','Posiłek',v.meal||mealNow(),Object.entries(MEAL));
  if(type==='train')h+=pick('sport','Sport',v.sport,SPORT.map(c=>[c,c]))+inp('min','Czas, min',v.min,{num:1})+inp('km','Dystans, km',v.km,{num:1})+inp('hr','Średnie tętno',v.hr,{num:1})+inp('rpe','Odczucie, 1–10',v.rpe,{num:1})+`<label class="chk"><input id="f_done" name="done" type="checkbox" ${v.done?'checked':''}>Zrobiony</label><div class="w" id="exw" hidden><datalist id="exl">${[...new Map([...trains().flatMap(x=>(x.ex||[]).map(y=>y.name)),...EXS].map(n=>[norm(n),n])).values()].map(n=>`<option value="${esc(n)}">`).join('')}</datalist><div id="exs"></div></div>`;
  h+=inp('date',type==='event'?'Od':'Data',v.date,{t:'date'});
  if(type==='event')h+=inp('end','Do (opcjonalnie)',v.end,{t:'date'})+inp('time','Godzina',v.time,{t:'time'});
  h+=inp('note','Notatka',v.note,{w:1})}
 h+=`<p class="w err" id="ferr" role="alert" hidden></p><div class="act">${isNew||type==='cfg'?'':'<button type="button" id="del">Usuń</button>'}<button type="button" id="cancel">Anuluj</button><button class="go">Zapisz</button></div>`;
 $('form').innerHTML=h;if(type==='train'){form.ex=ex0(v.ex);bySport()}
 if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0;if(isNew&&(type==='money'||type==='food'||type==='event'))$('f_title').focus()}
const vals=()=>{const o={};for(const f of $('form').querySelectorAll('[name]'))o[f.name]=f.type==='checkbox'?f.checked:f.value.trim();return o};
const NUM=['amount','refund','kcal','protein','fat','carbs','min','km','hr','rpe','payday','goalCardio','goalGym'];
const fail=t=>{$('ferr').textContent=t;$('ferr').hidden=false};
async function save(ev){ev.preventDefault();const v=vals(),go=$('form').querySelector('.go'),{type,old}=form;
 if(type==='kg')return saveKg(v);if(type==='week')return;if(type==='pick')return offSearch();if(type==='portion')return savePortion(v);if(type==='product')return saveProduct(v);if(type==='macro')return saveMacro(v);if(['scan','wait','tech'].includes(type))return;
 if(type==='row')return saveRow(v);if(type==='plan')return savePlan(v);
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
    out.push({name,sets,...(x.tempo.trim()?{tempo:x.tempo.trim()}:{}),...(rest?{rest}:{}),...(x.note?{note:x.note}:{})})}
   if(out.length)v.ex=out}}
 if(type!=='cfg'){if(!v.date)return fail('Wybierz datę.');if(type==='money'&&!v.amount)return fail('Wpisz kwotę.');if(type==='food'&&v.kcal==null)return fail('Wpisz kalorie, choćby na oko.');
  if(type==='event'&&!v.title)return fail('Wpisz, co to za sprawa.');if(type==='event'&&v.end&&v.end<v.date)return fail('Koniec wypada przed początkiem.');
  if(!v.title)v.title=type==='money'?v.cat:type==='train'?v.sport:T[type]}
 go.disabled=true;
 try{if(type==='cfg')await db.doc('settings/main').set({...v,...(cfg.macro?{macro:cfg.macro}:{}),...(cfg.goalKg?{goalKg:cfg.goalKg}:{})});
  else{const id=old?.id||db.collection('events').doc().id,e={...v,...(old?.garmin?{garmin:old.garmin}:{}),type,id,ts:old?.ts||Date.now()},{id:_,...body}=e;
   await ref(e).set(body);if(old&&ref(old).path!==ref(e).path)await ref(old).delete();
   if(type==='train')dropDraft();sel=v.date;view=sel.slice(0,7);ensure()}
  $('dlg').close();draw()}catch(x){go.disabled=false;fail(x?.code==='quota_exceeded'?'Baza jest pełna. Usuń stare wpisy i zapisz ponownie.':'Nie zapisało się. Sprawdź połączenie i spróbuj jeszcze raz.')}}
const toast=(text,fn)=>{undo=fn||null;$('toast').firstElementChild.textContent=text;$('toast').lastElementChild.hidden=!fn;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,8000)};
async function del(){const e=form.old;try{await ref(e).delete();if(e.type==='train')dropDraft();$('dlg').close();if(e.garmin&&gar)db.doc('settings/garmin').set({...gar,skip:[...(gar.skip||[]),e.garmin].slice(-300)});const{id,...b}=e;toast('Usunięto: '+(e.title||T[e.type]),()=>ref(e).set(b))}catch{fail('Nie udało się usunąć. Spróbuj jeszcze raz.')}}
const byId=id=>events.get(id)||db?.all().find(e=>e.id===id);
const go=k=>{sel=k;view=k.slice(0,7);ensure();draw()};


// ---------- Arkusz: wiersze = ćwiczenia z planu, kolumny = treningi
let plansDoc=null,pSel='',toEnd=true,extra=false,cols=8,cur=null,padHit=0,col=null;
try{pSel=localStorage.getItem('kz-plan')||'';col=JSON.parse(localStorage.getItem('kz-kolumna'))}catch{}
let more={};const cmOpen=new Set(); // dodatkowe wiersze serii i otwarte komentarze
const setCol=c=>{col=c;try{c?localStorage.setItem('kz-kolumna',JSON.stringify(c)):localStorage.removeItem('kz-kolumna')}catch{}};
const cellTxt=x=>x?[(x.sets||[]).map(setTxt).join(', '),x.note?'('+x.note+')':''].filter(Boolean).join(' '):'';
// "12x17.5, 8x20 i 6x20 (komentarz)", "3x12x40", "6, 6" -> serie + komentarz. Zwraca null, gdy zapis jest niejasny.
function parseCell(t){const notes=[];
 t=String(t).replace(/\(([^)]*)(\)|$)/g,(_,n)=>{if(n.trim())notes.push(n.trim());return' '}).replace(/(\d)\s*[×xX*]\s*(?=\d)/g,'$1x');
 t=t.replace(/(^|[\s,;+])(\d{1,2}),5x/g,'$1$2.5x').replace(/(x\d+),(\d+)(?![\d.]*x)/g,(m,a,b)=>b.length<=3?a+'.'+b:m);
 const sets=[],words=[];
 for(const k of t.split(/[,;+]|\s+i\s+/).map(s=>s.trim().replace(/\.$/,'')).filter(Boolean)){
  const m=k.match(/^(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?(?:x(\d+(?:\.\d+)?))?$/);
  if(!m){if(/\d/.test(k))return null;words.push(k);continue}
  let a=+m[1],b=m[2]==null?0:+m[2],n=1;
  if(m[3]!=null){if(a<=6&&Number.isInteger(a)){n=a;a=b;b=+m[3]}else if(+m[3]<=6){n=+m[3]}else return null}
  if(!Number.isInteger(a*2)||a<=0||a>200||b>=1000)return null;
  for(let i=0;i<n;i++)sets.push(b?{kg:b,reps:a}:{reps:a})}
 return{sets,note:[...notes,words.join(', ')].filter(Boolean).join('; ')}}
const isGym=e=>e.sport===GYM;
const plans=()=>{if(plansDoc?.length)return plansDoc;
 const m=new Map();trains().filter(isGym).forEach(e=>{const k=norm(e.title);if(!m.has(k))m.set(k,{id:k,name:e.title,alias:[],n:0,rows:[]});const p=m.get(k);if(p.n++<4)(e.ex||[]).forEach(x=>p.rows.some(r=>norm(r.name)===norm(x.name))||p.rows.push({name:x.name,tempo:x.tempo||'',rest:x.rest||''}))});
 return[...m.values()].map(({n,...p})=>p)};
const savePlans=l=>db.doc('settings/plans').set({list:l});
const ofPlan=(p,e)=>isGym(e)&&[p.name,...(p.alias||[])].some(n=>norm(n)===norm(e.title));
const planned=e=>!e.done&&!e.ex?.length;
const blank=(p,c)=>({type:'train',sport:GYM,title:p.name,date:c.date,done:c.date<=today(),note:trains().find(e=>e.id===c.id)?.note||'',ex:[],ts:c.ts,id:c.id});
const lines=v=>Math.max(1,Math.ceil(String(v).length/12));

function drawSheet(force){if(document.activeElement?.matches?.('#sheet textarea,#sheet input[data-f]')&&!toEnd&&!force)return;if(!toEnd&&!force&&$('sheet').querySelector('.bad'))return;
 const ps=plans(),p=ps.find(x=>x.id===pSel)||ps[0];pSel=p?.id||'';
 $('sPlans').innerHTML=ps.map(x=>`<button data-plan="${esc(x.id)}" aria-pressed="${x.id===pSel}">${esc(x.name)}</button>`).join('')+'<button data-sh="newplan">+ Plan</button>';
 $('sAct').hidden=!p;if(!p){$('sheet').innerHTML='<p class="empty" style="padding:16px">Dodaj pierwszy plan: nazwę treningu i listę ćwiczeń.</p>';return}
 const all=trains().filter(e=>ofPlan(p,e)&&!planned(e)).reverse(),c=col?.plan===p.id&&!all.some(e=>e.id===col.id)?blank(p,col):null;
 if(col&&col.plan===p.id&&!c)setCol(null);
 const list=all.slice(-cols).concat(c||[]),names=new Set(p.rows.map(r=>norm(r.name))),old=new Map();
 all.forEach(e=>(e.ex||[]).forEach(x=>{const k=norm(x.name);if(!names.has(k))old.set(k,x.name)}));
 const at=(e,n)=>(e.ex||[]).find(x=>norm(x.name)===norm(n));
 // Jedno ćwiczenie = tyle wierszy, ile serii; każdy trening = dwie kolumny (powtórzenia, kg).
 const lastE=list.at(-1),live=c||(lastE?.date===today()?lastE:null);
 const tr=(name,sub,o)=>{const xs=list.map(e=>at(e,name)),k0=norm(name),sets=Math.max(0,...xs.map(x=>x?.sets?.length||0)),gn=+(String(o?'':p.rows.find(r=>r.name===name)?.goal||'').match(/^(\d+)\s*[x×]/i)?.[1]||0),pv=(()=>{for(let j=list.length-2;j>=0;j--)if(xs[j]?.sets?.length)return xs[j].sets;return live?hist(name,live.id)[0]?.sets||[]:[]})(),n=Math.max(sets,gn,more[k0]||0)||pv.length||3,cm=cmOpen.has(k0)||xs.some(x=>x?.note);
  const inp2=(e,k,f,v,p)=>`<input data-t="${esc(e.id)}" data-n="${esc(name)}" data-k="${k}" data-f="${f}" data-v="${esc(v)}" value="${esc(v)}" ${p?`placeholder="${esc(p)}"`:''} aria-label="${esc(name+', '+short(e.date)+', seria '+(k+1)+', '+(f==='kg'?'kg':'powtórzenia'))}" autocomplete="off" inputmode="${touch?'none':'decimal'}">`;
  let h='';for(let k=0;k<n;k++)h+=`<tr class="${k?'':'first'}${o?' old':''}">${k?'':`<th scope="row" rowspan="${n+(cm?1:0)}"><button data-row="${esc(name)}" ${o?'data-old="1"':''}>${esc(name)}${sub?`<small>${esc(sub)}</small>`:''}</button></th>`}${list.map((e,i)=>{const q=xs[i]?.sets?.[k],p=e===live?pv[k]:null;return`<td class="r">${inp2(e,k,'reps',q?.reps??'',p?.reps)}</td><td class="k">${inp2(e,k,'kg',q?.kg??'',p?.kg)}</td>`}).join('')}</tr>`;
  if(cm)h+=`<tr class="cm${o?' old':''}">${list.map((e,i)=>`<td class="k" colspan="2"><textarea data-t="${esc(e.id)}" data-n="${esc(name)}" data-cm="1" data-v="${esc(xs[i]?.note||'')}" rows="${lines(xs[i]?.note||'')}" aria-label="${esc('Komentarz: '+name+', '+short(e.date))}">${esc(xs[i]?.note||'')}</textarea></td>`).join('')}</tr>`;
  return h};
 const y=today().slice(0,4),box=$('sheet'),x0=box.scrollLeft;
 box.innerHTML=`<table><thead><tr><th scope="col" rowspan="2">${all.length>cols?'<button data-sh="more">Starsze</button>':'Ćwiczenie'}</th>${list.map(e=>e===c?`<th scope="colgroup" colspan="2" class="new"><label>${short(e.date)} ▾<input type="date" id="sDate" value="${esc(e.date)}" aria-label="Data nowego treningu"></label></th>`:`<th scope="colgroup" colspan="2"><button data-id="${esc(e.id)}">${short(e.date)}${e.date.slice(0,4)===y?'':' '+e.date.slice(0,4)}</button></th>`).join('')}</tr><tr class="sub">${list.map(()=>'<th scope="col" class="r">powt.</th><th scope="col" class="k">kg</th>').join('')}</tr></thead><tbody>${p.rows.map(r=>tr(r.name,[r.goal,r.tempo,r.rest?r.rest+' s':''].filter(Boolean).join(', '))).join('')}${extra?[...old.values()].map(n=>tr(n,'',1)).join(''):''}<tr class="nt first"><th scope="row">Notatka</th>${list.map(e=>`<td class="k" colspan="2"><textarea data-t="${esc(e.id)}" data-note="1" data-v="${esc(e.note||'')}" rows="${lines(e.note||'')}" aria-label="Notatka, ${short(e.date)}">${esc(e.note||'')}</textarea></td>`).join('')}</tr></tbody></table>`;
 $('sOld').hidden=!old.size;$('sOld').textContent=(extra?'Ukryj':'Pokaż')+' ćwiczenia spoza planu ('+old.size+')';
 $('sAdd').textContent=c?'Usuń pustą kolumnę':'+ Trening';
 box.scrollLeft=toEnd?1e6:x0;toEnd=false}

const planNow=()=>plans().find(x=>x.id===pSel);
const group=a=>[...$('sheet').querySelectorAll('input[data-f]')].filter(x=>x.dataset.t===a.dataset.t&&x.dataset.n===a.dataset.n);
// Zapisuje całe ćwiczenie z jednego treningu. Zwraca false, gdy któreś pole ma niejasną wartość.
function commitCell(a){if(!a)return true;const g=a.dataset.f?group(a):[a];if(g.every(x=>x.value===x.dataset.v))return true;
 const p=planNow(),c=col?.id===a.dataset.t?col:null,was=trains().find(x=>x.id===a.dataset.t),found=was&&!planned(was)?was:null,e=found||(c&&blank(p,c));if(!e)return true;
 const b={...e,ex:(e.ex||[]).map(x=>({...x}))};
 if(a.dataset.note)b.note=a.value.trim();
 else{const n=norm(a.dataset.n),i=b.ex.findIndex(x=>norm(x.name)===n),pr=p.rows.find(x=>norm(x.name)===n),x=i>=0?b.ex[i]:{name:a.dataset.n,...(pr?.tempo?{tempo:pr.tempo}:{}),...(pr?.rest?{rest:pr.rest}:{}),sets:[]};
  if(a.dataset.cm){x.note=a.value.trim();if(!x.note)delete x.note}
  else{const sets=[];let ok=true;g.forEach(q=>q.classList.remove('bad'));
   for(let k=0;k<g.length;k+=2){const[R,K]=[g[k],g[k+1]],rv=R.value.trim(),kv=K.value.trim().replace(',','.');
    if(/x|×|,\s/i.test(rv)){const z=parseCell(rv);if(z?.sets.length){sets.push(...z.sets);if(z.note)x.note=z.note;continue}R.classList.add('bad');ok=false;continue}
    const reps=+rv.replace(',','.'),kg=+kv;
    if(!rv){if(kv)R.classList.add('bad');continue} // same kilogramy: czekamy na powtórzenia
    if(!(reps>0&&reps<=200&&Number.isInteger(reps*2))){R.classList.add('bad');ok=false}
    else if(kv&&!(kg>=0&&kg<1000)){K.classList.add('bad');ok=false}
    else sets.push(kg?{kg,reps}:{reps})}
   if(!ok){toast('Sprawdź czerwone pole. Wpisz samą liczbę, np. 12 albo 17.5.');return false}
   x.sets=sets}
  if(!x.sets?.length&&!x.note){if(i>=0)b.ex.splice(i,1)}
  else if(i<0){b.ex.push(x);const o=y=>{const k=p.rows.findIndex(z=>norm(z.name)===norm(y.name));return k<0?99:k};b.ex.sort((u,w)=>o(u)-o(w))}}
 g.forEach(q=>q.dataset.v=q.value);
 if(!found&&!b.ex.length&&!b.note)return true;
 const{id,...body}=b;ref(b).set(body);if(was&&!found&&ref(was).path!==ref(b).path)ref(was).delete();
 if(found&&e.date!==today()){const{id:_,...pb}=e;toast('Zmieniono trening z '+short(e.date),()=>ref(e).set(pb))}
 return true}

const touch=matchMedia('(pointer:coarse)').matches;
function pad(a){cur=a;const on=!!a&&touch;$('pad').hidden=!on;document.body.classList.toggle('padon',on);if(!on)return;
 $('pName').textContent=a.dataset.n+', seria '+(+a.dataset.k+1)+', '+(a.dataset.f==='kg'?'kg':'powtórzenia');const l=hist(a.dataset.n,a.dataset.t)[0];$('pLast').hidden=!l;if(l)$('pLast').textContent='Ostatnio: '+l.sets.map(setTxt).join(', ');
 requestAnimationFrame(()=>a.scrollIntoView({block:'center',inline:'nearest'}))}
const nextCell=a=>{const l=[...$('sheet').querySelectorAll('input[data-f]')].filter(x=>x.dataset.t===a.dataset.t);return l[l.indexOf(a)+1]||null};
const pickCell=(t,n,k,f)=>[...$('sheet').querySelectorAll(f==='cm'?'textarea[data-cm]':`input[data-f=${f}][data-k="${k}"]`)].find(x=>x.dataset.t===t&&norm(x.dataset.n)===norm(n));
// Dalej: powtórzenia -> kg -> następna seria. Puste kg przy wpisanych powtórzeniach bierze ciężar z ostatniego razu.
function goNext(a){if(a.dataset.f==='kg'&&!a.value&&a.placeholder&&group(a)[+a.dataset.k*2].value)a.value=a.placeholder;
 if(!commitCell(a))return;const n=nextCell(a);n?n.focus():a.blur()}
function key_(k){const a=cur;if(!a)return;padHit=Date.now();const{t,n}=a.dataset;
 if(k==='del'){a.focus();const s=a.selectionStart,e=a.selectionEnd;a.setRangeText('',s!==e?s:Math.max(0,s-1),e,'end')}
 else if(k==='next'){padHit=0;goNext(a)}
 else if(k==='ok'){padHit=0;a.blur()}
 else if(k==='set'){if(!commitCell(a))return;const g=group(a);let i=0;while(i<g.length&&(g[i].value||g[i+1].value))i+=2;
  if(i>=g.length){more[norm(n)]=g.length/2+1;drawSheet(true)}pickCell(t,n,i/2,'reps')?.focus()}
 else if(k==='cm'){padHit=0;if(!commitCell(a))return;cmOpen.add(norm(n));drawSheet(true);pickCell(t,n,0,'cm')?.focus()}
 else if(k==='last'){const l=hist(n,t)[0];if(!l)return;if(group(a).length/2<l.sets.length){more[norm(n)]=l.sets.length;commitCell(a);drawSheet(true)}
  const g=group(a);g.forEach((q,i)=>{const z=l.sets[i>>1];q.value=z?(i%2?z.kg??'':z.reps):''});commitCell(g[0]);(g[l.sets.length*2-1]||g[0]).focus()}
 else{a.focus();a.setRangeText(k,a.selectionStart,a.selectionEnd,'end');a.classList.remove('bad')}}

const F=(title,body)=>{$('form').innerHTML=`<h2 id="fh">${title}</h2>${body}<p class="w err" id="ferr" role="alert" hidden></p><div class="act"><button type="button" id="cancel">Anuluj</button><button class="go">Zapisz</button></div>`;if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0};
function openRow(name,old){const r=old?null:planNow().rows.find(x=>x.name===name);form={type:'row',name:name||'',oldRow:!!old};
 const many=name?trains().filter(e=>(e.ex||[]).some(x=>norm(x.name)===norm(name))).length:0;
 F(name?'Ćwiczenie':'Nowe ćwiczenie',inp('name','Nazwa',name||'',{w:1})+(old?'':inp('goal','Serie i powtórzenia, np. 3x6-10',r?.goal||'',{w:1})+inp('tempo','Tempo, np. 2011',r?.tempo||'')+inp('rest','Przerwa, s',r?.rest||''))
 +(name&&!old&&many?`<fieldset class="w how"><legend>Jeśli zmieniasz nazwę</legend><label class="chk"><input type="radio" name="how" id="f_swap" value="swap" checked><span>To nowe ćwiczenie w planie<small>Stare wyniki zostają pod starą nazwą.</small></span></label><label class="chk"><input type="radio" name="how" id="f_all" value="all"><span>To samo ćwiczenie, inna nazwa<small>Zmienię ją też w historii (treningi: ${many}).</small></span></label></fieldset>`:'')
 +(old?`<p class="w mut">Nowa nazwa pojawi się we wszystkich treningach z tym ćwiczeniem (${many}).</p>`:''))}
async function saveRow(v){const{name:was,oldRow}=form,name=v.name.replace(/\s+/g,' '),rest=(v.rest||'').replace(/\s/g,'').replace('–','-');
 if(!name)return fail('Wpisz nazwę.');if(rest&&!/^\d+(-\d+)?$/.test(rest))return fail('Przerwa to np. 90 albo 180-240.');
 const p=planNow(),same=norm(name)===norm(was),all=oldRow||$('f_all')?.checked;
 if(!oldRow&&!same&&p.rows.some(r=>norm(r.name)===norm(name)))return fail('To ćwiczenie jest już w tym planie.');
 const l=plans().map(x=>({...x,rows:x.rows.map(r=>({...r}))})),undoL=[{path:'settings/plans',data:{list:plans()}}],ch=[];
 if(was&&all&&name!==was){const hit=trains().filter(e=>(e.ex||[]).some(x=>norm(x.name)===norm(was)));
  const two=same?0:hit.filter(e=>e.ex.some(x=>norm(x.name)===norm(name))).length;if(two)return fail('W niektórych treningach ('+two+') są już oba ćwiczenia. Wybierz inną nazwę.');
  hit.forEach(e=>{const{id,...b}=e;undoL.push({path:ref(e).path,data:b});ch.push({path:ref(e).path,data:{...b,ex:b.ex.map(x=>norm(x.name)===norm(was)?{...x,name}:x)}})});
  l.forEach(x=>x.rows.forEach(r=>{if(norm(r.name)===norm(was))r.name=name}))}
 if(!oldRow){const rows=l.find(x=>x.id===p.id).rows,i=was?p.rows.findIndex(r=>r.name===was):-1,n={name,goal:v.goal||'',tempo:v.tempo||'',rest:/^\d+$/.test(rest)?+rest:rest};i<0?rows.push(n):rows[i]=n}
 $('dlg').close();await db.batch([{path:'settings/plans',data:{list:l}},...ch]);
 toast(ch.length?'Zmieniono nazwę w treningach: '+ch.length:'Zapisano plan',was?()=>db.batch(undoL):null)}
// Animacja techniki w tempie z planu. Edycja ćwiczenia jest o jedno dotknięcie dalej.
let anim=null;const PHASE=['powrót','pauza','wysiłek','napięcie'];
function openTech(name,old,id){anim?.stop();const p=planNow(),r=p?.rows.find(x=>norm(x.name)===norm(name)),ids=Technika.find(name),k=ids.includes(id)?id:ids[0],e=Technika.E[k],T=Technika.parse(r?.tempo),l=hist(name)[0],has=/^\d{4}$/.test(String(r?.tempo||'').trim());
 stopCam();form={type:'tech',name,old:null,oldRow:old,list:(p?.rows||[]).map(x=>x.name).filter(n=>Technika.find(n).length)};
 pBody(name,`<div class="w tech"><div id="anim"></div><button type="button" class="pp" data-fd="techplay" aria-label="Zatrzymaj albo wznów animację"></button>${e.view?`<small class="tv">${e.view}</small>`:''}</div>
 ${ids.length>1?`<div class="w chips">${ids.map(i=>`<button type="button" data-fd="tech" data-id2="${i}" aria-pressed="${i===k}">${esc(Technika.E[i].n)}</button>`).join('')}</div>`:''}
 <div class="w tempo" aria-label="Tempo ${T.join(' ')}">${T.map((x,i)=>`<p data-ph="${i}"><b>${x}</b>${i===2?esc(e.v.toLowerCase()):PHASE[i]}</p>`).join('')}</div>
 <p class="w mut">${has?`Animacja idzie w Twoim tempie ${esc(r.tempo)}, w sekundach.`:'Nie masz ustawionego tempa, więc pokazuję 2010.'}${r?.goal?` Plan: ${esc(r.goal)}${r.rest?', przerwa '+esc(r.rest)+' s':''}.`:''}</p>
 <p class="w"><b>${esc(e.n)}</b><br>Pracują: ${esc(e.mt)}</p><ul class="w cues">${e.c.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>${l?`<p class="w mut">Ostatnio (${short(l.date)}): ${esc(l.sets.map(setTxt).join(', '))}</p>`:''}`,
 `<button type="button" data-fd="technav" data-n="-1" aria-label="Poprzednie ćwiczenie">‹</button><button type="button" data-fd="techedit">Zmień</button><button type="button" class="go" data-fd="technav" data-n="1">Następne</button>`);
 anim=Technika.play($('anim'),k,r?.tempo,i=>$('form').querySelectorAll('[data-ph]').forEach(q=>q.classList.toggle('on',+q.dataset.ph===i)));playBtn()}
const playBtn=()=>{const b=$('form').querySelector('.pp');if(b)b.textContent=anim.on?'❚❚':'▶'};
function openPlan(isNew){const p=isNew?null:planNow();form={type:'plan',isNew};
 F(isNew?'Nowy plan':'Zmień plan',inp('name','Nazwa treningu',p?.name||'',{w:1,p:'np. Push'})+`<label class="w">Ćwiczenia, każde w nowej linii<textarea id="f_rows" name="rows" rows="10" autocapitalize="sentences">${esc((p?.rows||[]).map(r=>r.name).join('\n'))}</textarea></label><p class="w mut">Możesz wkleić całą listę, zmienić kolejność albo usunąć linię. Wyniki usuniętych ćwiczeń zostają w historii.</p>${p&&plans().length>1?'<button type="button" class="lnk w" data-sh="delplan">Usuń ten plan</button>':''}`)}
async function savePlan(v){const seen=new Set(),names=v.rows.split('\n').map(s=>s.trim().replace(/^\d+[a-z]?[.)]\s*/i,'').replace(/\s+/g,' ')).filter(s=>s&&!seen.has(norm(s))&&seen.add(norm(s)));
 if(!v.name)return fail('Wpisz nazwę treningu.');if(!names.length)return fail('Wpisz przynajmniej jedno ćwiczenie.');
 const ps=plans(),p=form.isNew?null:planNow(),n=norm(v.name);
 if(ps.some(x=>x!==p&&[x.name,...(x.alias||[])].some(y=>norm(y)===n)))return fail('Taki plan już istnieje.');
 const rows=names.map(s=>({...(p?.rows.find(r=>norm(r.name)===norm(s))||{goal:'',tempo:'',rest:''}),name:s})),was=ps;
 const q=p?{...p,name:v.name,alias:norm(p.name)===n?p.alias||[]:[...new Set([...(p.alias||[]),p.name])].filter(y=>norm(y)!==n),rows}:{id:crypto.randomUUID().slice(0,8),name:v.name,alias:[],rows};
 $('dlg').close();pSel=q.id;toEnd=true;await savePlans(p?ps.map(x=>x===p?q:x):[...ps,q]);toast('Zapisano plan',()=>savePlans(was))}

function sheetClick(b,d){
 if(d.plan){commitCell(cur);pSel=d.plan;try{localStorage.setItem('kz-plan',pSel)}catch{}toEnd=true;cols=8;more={};cmOpen.clear();extra=false;drawSheet();return true}
 if(d.row!=null){Technika.find(d.row).length?openTech(d.row,!!d.old):openRow(d.row,d.old);return true}
 if(d.sh==='tech'){const n=planNow()?.rows.find(r=>Technika.find(r.name).length)?.name;n?openTech(n):toast('Do ćwiczeń z tego planu nie mam jeszcze animacji.');return true}
 if(d.sh==='newplan'){openPlan(true);return true}
 if(d.sh==='plan'){openPlan();return true}
 if(d.sh==='row'){openRow('');return true}
 if(d.sh==='more'){cols+=15;drawSheet();return true}
 if(d.sh==='old'){extra=!extra;drawSheet();return true}
 if(d.sh==='add'){const c=col?.plan===pSel;const dist=e=>Math.abs(day(e.date)-day(today()))/864e5,pl=trains().filter(e=>ofPlan(planNow(),e)&&planned(e)&&dist(e)<6.5).sort((x,y)=>dist(x)-dist(y))[0];setCol(c?null:{id:pl?.id||crypto.randomUUID(),plan:pSel,date:today(),ts:Date.now()});toEnd=true;drawSheet();if(!c)$('sheet').querySelector(`input[data-t="${col.id}"]`)?.focus();return true}
 if(d.sh==='delplan'){if(!d.sure){d.sure=1;b.textContent='Na pewno usunąć? Treningi zostaną.';return true}const was=plans(),l=was.filter(x=>x.id!==pSel);$('dlg').close();pSel='';toEnd=true;savePlans(l);toast('Usunięto plan',()=>savePlans(was));return true}
 return false}
document.querySelector('.keys').innerHTML=[['7'],['8'],['9'],['del','⌫'],['4'],['5'],['6'],['set','+ seria','w2'],['1'],['2'],['3'],['cm','Komentarz','w3'],['.'],['0'],['ok','Gotowe','w2'],['next','Dalej →','hi w2']].map(([k,l,c])=>`<button type="button" data-k="${k}" class="${c||''}">${l||k}</button>`).join('');
$('sheet').addEventListener('focusin',e=>{const a=e.target;if(a.matches('input[data-f]')){pad(a);Date.now()-padHit<400?a.setSelectionRange(99,99):a.select()}else pad(null)});
$('sheet').addEventListener('focusout',e=>{const a=e.target;if(!a.matches('textarea,input[data-f]'))return;setTimeout(()=>{const act=document.activeElement,inS=act?.closest?.('#sheet');
 if(a.isConnected&&Date.now()-padHit<400&&!inS){a.focus();return}
 if(act===a)return;if(a.isConnected)commitCell(a);
 if(!inS){pad(null);if(!$('sheet').querySelector('.bad'))drawSheet()}},0)});
$('sheet').addEventListener('input',e=>{const a=e.target;if(a.matches('textarea'))a.rows=lines(a.value);a.classList.remove('bad')});
$('sheet').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input[data-f]')){e.preventDefault();goNext(e.target)}});
$('sheet').addEventListener('change',e=>{if(e.target.id==='sDate'&&e.target.value&&col){setCol({...col,date:e.target.value});drawSheet(true)}});
$('pad').addEventListener('touchstart',e=>e.preventDefault(),{passive:false});$('pad').addEventListener('mousedown',e=>e.preventDefault());
$('pad').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-k]');if(b)key_(b.dataset.k)});
addEventListener('pagehide',()=>commitCell(document.activeElement?.closest?.('#sheet textarea,#sheet input[data-f]')));
document.addEventListener('visibilitychange',()=>{if(document.hidden)commitCell(document.activeElement?.closest?.('#sheet textarea,#sheet input[data-f]'))});

// ---------- Jedzenie: rodzaj dnia, cele makro, posiłki z gramami, baza produktów i kody kreskowe
const MEAL={s:'Śniadanie',o:'Obiad',p:'Podwieczorek',k:'Kolacja',x:'Przekąski'},DAYK={train:'Treningowy',rest:'Wolny'},MAC={b:'Białko',t:'Tłuszcz',w:'Węglowodany'};
// Obowiązują, dopóki nie zapiszesz własnych celów i posiłków w aplikacji.
const GOAL0={train:{kcal:2600,b:188,t:71,w:302},rest:{kcal:2300,b:188,t:70,w:229}};
const PLAN0=(()=>{const f=(ryz,chleb,twarog,ziem)=>({s:[['Płatki owsiane',80],['Skyr naturalny',250],['Banan',120],['Masło orzechowe',25]],o:[['Pierś z kurczaka, surowa',220],['Ryż biały, suchy',ryz],['Warzywa mieszane',200],['Oliwa z oliwek',10]],p:[['Chleb żytni',chleb],['Twaróg półtłusty',twarog],['Pomidor',100],['Jabłko',180]],k:[['Łosoś, surowy',150],['Ziemniaki, surowe',ziem],['Warzywa mieszane',200],['Oliwa z oliwek',5]]});return{train:f(75,100,200,350),rest:f(45,50,230,220)}})();
const r1=x=>Math.round(x*10)/10,perOf=p=>({kcal:+p.kcal||0,b:+p.b||0,t:+p.t||0,w:+p.w||0});
const fold=s=>norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
const portion=(p,g)=>({title:p.name,g,per:perOf(p),kcal:Math.round(p.kcal*g/100),protein:r1(p.b*g/100),fat:r1(p.t*g/100),carbs:r1(p.w*g/100)});
const trainDay=k=>on(k,'train').some(e=>e.done||k>=today());
const kindOf=k=>days.get(k)?.kind||(trainDay(k)?'train':'rest');
const goal=k=>(cfg.macro||GOAL0)[kindOf(k)]||{};
const macOf=l=>({kcal:sum(l,e=>e.kcal),b:sum(l,e=>e.protein),t:sum(l,e=>e.fat),w:sum(l,e=>e.carbs)});
const macTxt=m=>`B ${n0(m.b)}, T ${n0(m.t)}, W ${n0(m.w)}`;
const mealsOn=k=>{const l=on(k,'food').sort((x,y)=>(x.ts||0)-(y.ts||0)),m=Object.keys(MEAL).map(id=>({id,name:MEAL[id],l:l.filter(e=>e.meal===id)})),o=l.filter(e=>!MEAL[e.meal]);return o.length?[...m,{id:'',name:'Bez posiłku',l:o}]:m};
const mealNow=()=>{if(sel!==today())return mealsOn(sel).find(m=>!m.l.length)?.id||'x';const h=new Date().getHours();return h<11?'s':h<15?'o':h<18?'p':'k'};
const bars=k=>{const m=macOf(on(k,'food')),g=goal(k);return`<div class="macs">${Object.entries(MAC).map(([i,l])=>`<div><p>${l}</p><p><b>${n0(m[i])}</b>${+g[i]?' / '+n0(g[i]):''} g</p>${+g[i]?`<div class="track"><i style="width:${Math.min(100,m[i]/g[i]*100)}%"></i></div>`:''}</div>`).join('')}</div>`};
const putFood=l=>db.batch(l.map(({id,...b})=>({path:'log/'+b.date.slice(0,7)+'/items/'+id,data:b})));
const dropFood=l=>db.batch(l.map(e=>({path:ref(e).path,data:null})));
const strip=({id,date,ts,meal,type,note,...e})=>e;

// Baza: najpierw Twoje produkty, potem podstawowe, na końcu to, co już kiedyś jadłeś.
function pool(){const m=new Map(),recent=[];products.forEach(p=>m.set(norm(p.name),{...p,own:1}));PRODUCTS.forEach(p=>{const n=norm(p.name);m.has(n)?m.set(n,{...m.get(n),por:m.get(n).por?.length?m.get(n).por:p.por}):m.set(n,{...p})});
 (db?.all()||[]).filter(e=>e.type==='food'&&e.per&&e.title).sort((x,y)=>(y.ts||0)-(x.ts||0)).forEach(e=>{const n=norm(e.title);let p=m.get(n);if(!p)m.set(n,p={name:e.title,...e.per,por:[]});if(!p.last){p.last=e.g;recent.push(p)}});
 return{all:[...m.values()],recent}}
function planFor(id){const own=foodCfg.plan?.[kindOf(sel)]?.[id];if(own)return own;const by=new Map(PRODUCTS.map(p=>[p.name,p]));return(PLAN0[kindOf(sel)][id]||[]).map(([n,g])=>portion(by.get(n),g))}

// ---------- Waga: jeden pomiar na dzień, decyzje tylko na średniej tygodniowej
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,kg1=x=>x.toLocaleString('pl-PL',{minimumFractionDigits:1,maximumFractionDigits:1}),sgn=x=>(Math.abs(x)<.05?'':x>0?'+':'−')+kg1(Math.abs(x));
const goalKg=()=>+cfg.goalKg||80,week=w=>[...Array(7)].map((_,i)=>plus(w,i)),kgWeek=w=>week(w).map(k=>kgs.get(k)).filter(Boolean);
// Zmiana na tydzień względem najbliższego wcześniejszego tygodnia z co najmniej 2 pomiarami (do 3 tygodni wstecz).
function kgRate(w){const a=kgWeek(w);if(a.length<2)return null;for(let i=1;i<4;i++){const b=kgWeek(plus(w,-7*i));if(b.length>1)return(avg(a)-avg(b))/i}return null}
function kgChart(){const all=[...kgs].sort((x,y)=>x[0]<y[0]?-1:1),from=plus(today(),-69),pt=all.filter(x=>x[0]>=from&&x[0]<=today());if(pt.length<3)return'';
 const W=340,H=150,l=4,rr=48,t=12,b=22,d=k=>Math.round((day(k)-day(pt[0][0]))/864e5),span=Math.max(6,d(pt.at(-1)[0])),ma=pt.map(([k])=>[k,avg(all.filter(x=>x[0]<=k&&x[0]>plus(k,-7)).map(x=>x[1]))]),g=goalKg(),vs=pt.map(x=>x[1]),near=Math.min(...vs)-g<4&&Math.max(...vs)-g>-4,lo=Math.min(...vs,near?g:1e3)-.4,hi=Math.max(...vs,near?g:0)+.4;
 const X=k=>l+d(k)/span*(W-l-rr),Y=v=>t+(hi-v)/(hi-lo)*(H-t-b),f=x=>x.toFixed(1),end=ma.at(-1),ye=Y(end[1]),yg=Y(g);
 return`<svg class="kgc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Waga od ${short(pt[0][0])} do ${short(end[0])}, średnia ${kg1(end[1])} kg">${near?`<line class="gl" x1="${l}" x2="${W-rr}" y1="${f(yg)}" y2="${f(yg)}"/>${Math.abs(yg-ye)>13?`<text x="${W-rr+6}" y="${f(yg+4)}">cel ${dec(g)}</text>`:''}`:''}${pt.map(([k,v])=>`<circle class="raw" cx="${f(X(k))}" cy="${f(Y(v))}" r="3"/>`).join('')}<path class="ma" d="M${ma.map(([k,v])=>f(X(k))+' '+f(Y(v))).join('L')}"/><circle class="now" cx="${f(X(end[0]))}" cy="${f(ye)}" r="4.5"/><text class="last" x="${W-rr+6}" y="${f(ye+4)}">${kg1(end[1])}</text><text x="${l}" y="${H-5}">${short(pt[0][0])}</text><text x="${W-rr}" y="${H-5}" text-anchor="end">${short(pt.at(-1)[0])}</text>${pt.map(([k,v],i)=>{const x=X(k),a=i?(X(pt[i-1][0])+x)/2:0,z=i<pt.length-1?(X(pt[i+1][0])+x)/2:W;return`<rect data-kg="${short(k)}: ${dec(v)} kg, średnia z 7 dni ${kg1(ma[i][1])} kg" x="${f(a)}" y="0" width="${f(z-a)}" height="${H}"/>`}).join('')}</svg><p class="mut kgr" id="kgr">Kropki to pomiary, linia to średnia z 7 dni. Dotknij wykresu, żeby odczytać dzień.</p>`}
function drawWeight(){const w=monday(sel),a=kgWeek(w),d=kgRate(w),v=kgs.get(sel);
 $('fKg').innerHTML=`<div class="mh"><h2>Waga</h2>${v?`<p><b>${dec(v)} kg</b><small>${sel===today()?'dziś':short(sel)}</small></p>`:''}<button class="plus" data-fd="kg" aria-label="Wpisz wagę">${v?'✎':'+'}</button></div><p class="mut">${a.length?`Średnia tygodnia: <b>${kg1(avg(a))} kg</b>, pomiary: ${a.length}${d==null?'':`, zmiana ${sgn(d)} kg`}.`:'Waż się rano, 3-4 razy w tygodniu. Liczy się średnia, nie pojedynczy dzień.'}</p><button class="lnk" data-fd="wk" data-w="${w}">Wykres i podsumowanie tygodnia</button>`}
function openKg(){const last=[...kgs].filter(x=>x[0]<=sel).sort((x,y)=>x[0]<y[0]?1:-1)[0];form={type:'kg',last:last?.[1]};
 F('Waga',inp('kg','Waga, kg',str(kgs.get(sel)),{num:1,p:last?'ostatnio '+str(last[1]):'np. 85,3'})+inp('date','Dzień',sel,{t:'date'})+inp('goalKg','Cel, kg',str(goalKg()),{num:1,w:1})+(kgs.get(sel)?'<button type="button" class="lnk w" data-fd="kgdel">Usuń ten pomiar</button>':''));$('f_kg').focus()}
function saveKg(v){const N=x=>Number(x.replace(/\s/g,'').replace(',','.')),kg=N(v.kg),g=N(v.goalKg),ok=x=>x>=35&&x<=250;if(!v.date||v.date>today())return fail('Wybierz dzisiejszy albo wcześniejszy dzień.');if(!ok(kg))return fail('Wpisz wagę w kilogramach, np. 85,3.');if(v.goalKg&&!ok(g))return fail('Sprawdź cel.');
 if(form.last&&Math.abs(kg-form.last)>4&&form.sure!==kg){form.sure=kg;return fail('To aż '+dec(Math.abs(kg-form.last))+' kg różnicy od ostatniego pomiaru. Jeśli się zgadza, naciśnij Zapisz jeszcze raz.')}
 const l=[{path:'weight/'+v.date,data:{date:v.date,kg:r1(kg)}}];if(v.goalKg&&g!==goalKg())l.push({path:'settings/main',data:{...cfg,goalKg:g}});db.batch(l);$('dlg').close();toast('Zapisano wagę')}

// ---------- Podsumowanie tygodnia: liczby i jeden wniosek
function weekSum(w){const ks=week(w).filter(k=>k<=today()),all=db.all(),of=(a,b,t)=>all.filter(e=>e.type===t&&e.date>=a&&e.date<=b),food=of(w,plus(w,6),'food'),fd=ks.map(k=>{const l=food.filter(e=>e.date===k);return{k,kcal:sum(l,e=>e.kcal),p:sum(l,e=>e.protein),g:goal(k)}}).filter(d=>d.kcal);
 const full=fd.filter(d=>d.kcal>=.6*(+d.g.kcal||2000)),tr=of(w,plus(w,6),'train'),dn=tr.filter(e=>e.done),fun=(a,b)=>sum(of(a,b,'money').filter(e=>e.kind==='uznaniowy'),net),prev=[1,2,3,4].map(i=>[plus(w,-7*i),plus(w,-7*i+6)]).filter(([a,b])=>of(a,b,'money').length).map(([a,b])=>fun(a,b));
 const race=trains().filter(e=>!e.done&&/maraton/i.test(e.title)&&e.date>plus(w,6)&&e.date<=plus(w,21)).at(-1);
 return{w,open:plus(w,6)>today(),logged:fd.length,full:full.length,kcal:avg(full.map(d=>d.kcal)),gk:avg(full.map(d=>+d.g.kcal||0)),p:avg(full.map(d=>d.p)),gp:avg(full.map(d=>+d.g.b||0)),kg:avg(kgWeek(w)),n:kgWeek(w).length,rate:kgRate(w),rate0:kgRate(plus(w,-7)),all:tr.length,dn,km:sum(dn.filter(e=>e.sport==='Bieg'),e=>e.km),out:sum(of(w,plus(w,6),'money'),net),fun:fun(w,plus(w,6)),fun0:avg(prev),race}}
// Kolejność ma znaczenie: najpierw czy są dane, potem waga, na końcu drobiazgi.
function verdict(s){const df=s.kcal-s.gk;
 if(s.open)return['Tydzień jeszcze trwa','Liczby są na dziś. Wniosek pojawi się w niedzielę.'];
 if(s.full<5)return['Za mało danych o jedzeniu',`W całości zapisałeś ${s.full} z 7 dni. Żeby ruszać kalorie, potrzeba co najmniej 5. Zapisuj też słabsze dni.`];
 if(s.n<2)return['Za mało pomiarów wagi','Zważ się rano 3-4 razy w tygodniu. Jeden pomiar nic nie mówi.'];
 if(s.kg<=goalKg()+.3)return['Jesteś przy celu',`Średnia ${kg1(s.kg)} kg. Dodaj ok. 200 kcal dziennie i sprawdź za 2 tygodnie, czy waga stoi.`];
 if(s.race)return['Nie tnij przed startem',`${s.race.title} już ${short(s.race.date)}. Do tego dnia jedz ok. utrzymania i zadbaj o węgle. Waga poczeka.`];
 if(df<-300)return['Jesz za mało względem celu',`Średnio ${n0(-df)} kcal poniżej. Dobij do celu, bo za chwilę zapłacisz za to treningiem.`];
 if(s.rate==null)return['Masz punkt odniesienia',`Średnia ${kg1(s.kg)} kg. Od przyszłego tygodnia zobaczysz zmianę. Nic nie ruszaj.`];
 if(s.rate<-.6)return s.rate0!=null&&s.rate0<-.6?['Waga spada za szybko',`Drugi tydzień z rzędu ponad 0,6 kg w dół. Dodaj 200 kcal dziennie, najlepiej z węgli.`,1]:['Mocny spadek, na razie obserwuj','Jeden taki tydzień to często woda. Jeśli powtórzy się za tydzień, dodamy kalorie.'];
 if(s.rate>-.1){if(s.rate0==null||s.rate0<=-.1)return['Waga stoi, ale to dopiero tydzień','Jeden tydzień to szum. Nic nie zmieniaj, trzymaj cele.'];
  if(df>100)return['Waga stoi, a jesz ponad cel',`Średnio ${n0(df)} kcal ponad cel. Najpierw trafiaj w obecny cel, dopiero potem go obniżaj.`];
  const low=+(cfg.macro||GOAL0).rest?.kcal||0;return low-150<2000?['Waga stoi, ale nie tnij dalej','Kalorie są już nisko. Dodaj ruch albo zrób 2 tygodnie na utrzymaniu, zamiast schodzić niżej.']:['Czas na małą korektę','Waga stoi drugi tydzień, a trzymasz cel. Odejmij 150 kcal dziennie, z węgli.',1]}
 if(s.gp&&s.p<.85*s.gp)return['Waga idzie dobrze, popraw białko',`Średnio ${n0(s.p)} z ${n0(s.gp)} g. Dołóż jedną porcję dziennie, np. skyr albo twaróg.`];
 if(s.all>2&&s.dn.length<.6*s.all)return['Waga idzie dobrze, pilnuj treningów',`Zrobione ${s.dn.length} z ${s.all}. Nie nadrabiaj, zaplanuj realnie następny tydzień.`];
 return['Idzie zgodnie z planem',`${sgn(s.rate)} kg na tydzień. Nic nie zmieniaj.`]}
function openWeek(w){for(const k of[w,plus(w,6)])ensureM(k.slice(0,7));form={type:'week',w};queueMicrotask(()=>queueMicrotask(()=>{if(form?.type==='week'&&form.w===w)drawWeek(w)}))}
function drawWeek(w){const s=weekSum(w),[h,t,act]=verdict(s),line=(l,v,m)=>`<div class="wl"><p>${l}</p><p><b>${v}</b>${m?`<small>${m}</small>`:''}</p></div>`,gym=s.dn.filter(isGym).length;
 pBody('Podsumowanie tygodnia',`<div class="w wn"><button type="button" data-fd="wk" data-w="${plus(w,-7)}" aria-label="Poprzedni tydzień">‹</button><b>${short(w)} – ${short(plus(w,6))}</b><button type="button" data-fd="wk" data-w="${plus(w,7)}" aria-label="Następny tydzień" ${plus(w,7)>today()?'disabled':''}>›</button></div>
 <div class="w vd"><h3>${esc(h)}</h3><p>${esc(t)}</p>${act?'<button type="button" class="lnk" data-fd="goals">Zmień cele makro</button>':''}</div>
 <div class="w t-food">${kgChart()}</div><div class="w">${line('Waga',s.kg?kg1(s.kg)+' kg':'–',s.kg?[s.rate==null?'':sgn(s.rate)+' kg na tydzień','pomiary: '+s.n].filter(Boolean).join(', '):'brak pomiarów')}${line('Kalorie',s.kcal?n0(s.kcal)+' kcal':'–',s.kcal?`cel średnio ${n0(s.gk)}, pełne dni: ${s.full} z 7${s.logged>s.full?', niepełne: '+(s.logged-s.full):''}`:s.logged?'zapisane dni są niepełne':'brak zapisanych dni')}${line('Białko',s.p?n0(s.p)+' g':'–',s.p&&s.gp?'cel '+n0(s.gp)+' g':'')}${line('Treningi',s.dn.length+(s.all>s.dn.length?' z '+s.all:''),[`siłownia ${gym}`,`cardio ${s.dn.length-gym}`,s.km?dec(s.km)+' km biegu':''].filter(Boolean).join(', '))}${line('Wydatki',zl(s.out),`uznaniowe ${zl(s.fun)}${s.fun0==null?'':', zwykle ok. '+zl(Math.round(s.fun0))}`)}</div>`,'<button type="button" id="cancel" class="go">Gotowe</button>')}

function drawFood(){drawWeight();const k=sel,kind=kindOf(k),hand=!!days.get(k),m=macOf(on(k,'food')),g=goal(k),left=(+g.kcal||0)-m.kcal;
 $('fDay').textContent=k===today()?'Dziś':k===plus(today(),-1)?'Wczoraj':k===plus(today(),1)?'Jutro':fmt(k,{weekday:'long'}).replace(/^./,c=>c.toUpperCase());$('fDate').textContent=fmt(k,{day:'numeric',month:'long',year:'numeric'});$('fToday').hidden=k===today();
 $('fKind').innerHTML=Object.entries(DAYK).map(([i,l])=>`<button data-fd="kind" data-kind="${i}" aria-pressed="${i===kind}">${l}</button>`).join('');
 $('fAuto').innerHTML=hand?'Rodzaj dnia wybrany ręcznie. <button class="lnk" data-fd="auto">Ustaw według kalendarza</button>':trainDay(k)?'Według kalendarza: masz tu trening.':'Według kalendarza: nie masz tu treningu.';
 $('fSum').innerHTML=`<div class="left"><span class="num">${n0(Math.abs(g.kcal?left:m.kcal))}</span><p><b>${!g.kcal?'kcal zjedzone':left<0?'kcal ponad cel':'kcal zostało'}</b><br>${g.kcal?`${n0(m.kcal)} z ${n0(g.kcal)} kcal`:'Cel kalorii nie jest ustawiony'}</p></div>${g.kcal?`<div class="track"><i style="width:${Math.min(100,m.kcal/g.kcal*100)}%"></i></div>`:''}${bars(k)}`;
 $('fMeals').innerHTML=mealsOn(k).map(({id,name,l})=>{const s=macOf(l),pl=id&&!l.length?planFor(id):[],y=id&&!l.length?on(plus(k,-1),'food').filter(e=>e.meal===id):[];
  return`<section class="meal"><div class="mh"><h2>${name}</h2>${l.length?`<p><b>${n0(s.kcal)} kcal</b><small>${macTxt(s)}</small></p>`:''}${id?`<button class="plus" data-fd="pick" data-meal="${id}" aria-label="Dodaj: ${name.toLowerCase()}">+</button>`:''}</div>${l.map(e=>row(e)).join('')}${pl.length||y.length?`<div class="chips">${pl.length?`<button data-fd="plan" data-meal="${id}">Z planu <small>${n0(macOf(pl).kcal)} kcal</small></button>`:''}${y.length?`<button data-fd="yday" data-meal="${id}">Jak dzień wcześniej <small>${n0(macOf(y).kcal)} kcal</small></button>`:''}</div>`:''}${l.length&&PLAN0.train[id]?`<button class="lnk" data-fd="saveplan" data-meal="${id}">Zapisz jako plan</button>`:''}</section>`}).join('')}

// Długie okna: nagłówek z × i przyciski na dole zostają na ekranie podczas przewijania.
const pBody=(title,body,act)=>{$('form').innerHTML=`<div class="w top"><h2 id="fh">${esc(title)}</h2><button type="button" data-fd="close" aria-label="Zamknij okno">×</button></div>${body}<p class="w err" id="ferr" role="alert" hidden></p><div class="act stick">${act}</div>`;if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0};
function openPick(meal,msg,q0){stopCam();form={type:'pick',meal,res:[],off:null};
 pBody('Dodaj: '+MEAL[meal].toLowerCase(),`${msg?`<p class="w ok" role="status">${esc(msg)}</p>`:''}<label class="w">Szukaj produktu<input id="pq" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" placeholder="np. skyr, banan albo numer kodu" value="${esc(q0||'')}"></label><div class="w chips"><button type="button" data-fd="scan">Skanuj kod</button><button type="button" data-fd="newp">Nowy produkt</button><button type="button" data-fd="manual">Same kalorie</button></div><div class="w pres" id="pres"></div>`,`<button type="button" id="cancel">${msg?'Gotowe':'Zamknij'}</button>`);
 drawPick();if(!msg)$('pq').focus()}
function drawPick(){const s=$('pq').value.trim(),t=fold(s).split(' ').filter(Boolean),{all,recent}=pool();let h='';
 if(form.off&&form.off.q!==s)form.off=null;
 const rank=p=>{const n=fold(p.name);return(n.startsWith(t[0])?0:n.split(/[\s,(]+/).some(w=>w.startsWith(t[0]))?1:2)*2+(p.own||p.last?0:1)};
 const loc=t.length?all.filter(p=>{const n=fold(p.name)+' '+(p.ean||'');return t.every(w=>n.includes(w))}).sort((x,y)=>rank(x)-rank(y)).slice(0,30):recent.length?recent.slice(0,20):all.slice(0,12);
 const off=form.off?.list||[];form.res=[...loc,...off];
 const it=(p,i)=>`<button type="button" class="row" data-fd="prod" data-i="${i}"><span>${esc(p.name)}<small>${n0(p.kcal)} kcal, ${macTxt(p)} na 100 g</small></span><b>${p.last?dec(p.last)+' g':p.own?'Twój':''}</b></button>`;
 h=(t.length?'':`<h3>${recent.length?'Ostatnio jedzone':'Na początek'}</h3>`)+loc.map(it).join('');
 if(t.length&&!loc.length)h+='<p class="empty">Nie ma tego w podstawowej bazie.</p>';
 if(form.off)h+='<h3>Open Food Facts</h3>'+(form.off.busy?'<p class="empty">Szukam…</p>':form.off.err?`<p class="empty">${esc(form.off.err)}</p>`:off.map((p,i)=>it(p,i+loc.length)).join('')||'<p class="empty">Tam też nic nie znalazłem. Dodaj nowy produkt z etykiety.</p>');
 else if(s.length>2)h+=`<button type="button" class="lnk" data-fd="off">Szukaj „${esc(s)}” w Open Food Facts</button>`;
 $('pres').innerHTML=h}

// Open Food Facts: otwarta baza produktów ze sklepów. Pytamy dopiero po naciśnięciu przycisku.
const OFF='code,product_name,product_name_pl,brands,nutriments,serving_quantity';
function offP(x){const n=x?.nutriments||{},v=k=>n[k]==null||n[k]===''||!isFinite(+n[k])?null:+n[k],kj=v('energy-kj_100g')??v('energy_100g'),kcal=v('energy-kcal_100g')??(kj==null?null:kj/4.184),nm=String(x?.product_name_pl||x?.product_name||'').trim();
 if(!nm||kcal==null||kcal>950)return null;const br=String(Array.isArray(x.brands)?x.brands[0]||'':x.brands||'').split(',')[0].trim(),m=[v('proteins_100g'),v('fat_100g'),v('carbohydrates_100g')],sv=+x.serving_quantity;
 return{id:'ean-'+String(x.code).replace(/\D/g,''),ean:String(x.code),name:(nm+(br&&!fold(nm).includes(fold(br))?' ('+br+')':'')).slice(0,90),kcal:Math.round(kcal),b:r1(m[0]||0),t:r1(m[1]||0),w:r1(m[2]||0),por:sv>0&&sv<2000?[['porcja',r1(sv)]]:[],gap:m.includes(null),off:1}}
const ask=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(u,{signal:c.signal});if(r.status===404)return null;if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}};
const offErr=()=>navigator.onLine?'Open Food Facts nie odpowiada. Spróbuj za chwilę albo przepisz wartości z etykiety.':'Brak internetu. Przepisz wartości z etykiety jako nowy produkt.';
async function offSearch(){const me=form,s=$('pq').value.trim();if(s.length<3||me.off?.busy)return;if(/^\d{8,14}$/.test(s))return lookup(s,me.meal);
 me.off={q:s,busy:1};drawPick();let list=null;const e=encodeURIComponent(s);
 for(const u of[`https://search.openfoodfacts.org/search?q=${e}&langs=pl,en&page_size=20&fields=${OFF}`,`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${e}&search_simple=1&action=process&json=1&page_size=20&fields=${OFF}`])try{const r=await ask(u);list=(r?.hits||r?.products||[]).map(offP).filter(Boolean);if(list.length)break}catch{}
 if(form!==me||me.off?.q!==s)return;me.off={q:s,list:list||[],err:list?'':offErr()};drawPick()}
async function lookup(code,meal){const own=[...products.values()].find(p=>p.ean===code);if(own)return openPortion({...own,own:1},{meal});
 const me=form={type:'wait',meal};pBody('Szukam produktu',`<p class="w">Kod ${esc(code)}</p>`,'<button type="button" id="cancel">Anuluj</button>');let p=null,bad=false;
 try{const r=await ask(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF}`);p=r?.product?offP({...r.product,code}):null}catch{bad=true}
 if(form!==me)return;p?openPortion(p,{meal}):openProduct({ean:code},{meal},bad?offErr():'Nie ma jeszcze tego kodu w bazie. Przepisz wartości z etykiety, a następnym razem kod zadziała od razu.')}

function openPortion(p,o={}){stopCam();const old=o.old||null,por=p.por||[],g=o.g??old?.g??p.last??por[0]?.[1]??100;form={type:'portion',p,old,meal:o.meal||old?.meal||'x'};
 pBody(p.name,`<p class="w mut">Na 100 g: ${n0(p.kcal)} kcal, ${macTxt(p)}.${p.gap?' W bazie brakuje części makro, sprawdź etykietę.':''} <button type="button" class="lnk" data-fd="editp">Popraw</button></p>
 <div class="w"><label for="f_g">Ile gramów?</label><div class="step"><button type="button" data-fd="step" data-n="-1" aria-label="Mniej">−</button><input id="f_g" name="g" inputmode="decimal" autocomplete="off" value="${esc(str(g))}"><button type="button" data-fd="step" data-n="1" aria-label="Więcej">+</button></div></div>
 ${por.length?`<div class="w chips">${por.map(([l,x])=>`<button type="button" data-fd="por" data-g="${x}">${esc(l)} <small>${dec(x)} g</small></button>`).join('')}</div>`:''}
 <p class="w live" id="live" role="status"></p>${pick('meal','Posiłek',form.meal,Object.entries(MEAL))}${old?inp('date','Data',old.date,{t:'date'}):''}`,
 `${old?'<button type="button" id="del">Usuń</button><button type="button" id="cancel">Anuluj</button>':'<button type="button" data-fd="back">Wstecz</button>'}<button class="go">${old?'Zapisz':'Dodaj'}</button>`);form.step=por[0]?.[1]||10;live()}
const gNow=()=>Number($('f_g').value.replace(/\s/g,'').replace(',','.'));
function live(){const g=gNow(),e=g>0?portion(form.p,g):null;$('live').innerHTML=e?`<span class="num">${n0(e.kcal)} kcal</span> ${macTxt({b:e.protein,t:e.fat,w:e.carbs})}`:'<span class="mut">Wpisz gramy</span>'}
function savePortion(v){const g=gNow(),{p,old}=form;if(!(g>0&&g<=5000))return fail('Wpisz gramy, np. 150.');if(old&&!v.date)return fail('Wybierz datę.');
 const id=old?.id||crypto.randomUUID(),e={type:'food',...portion(p,g),meal:v.meal,date:old?v.date:sel,ts:old?.ts||Date.now(),note:old?.note||''},l=[{path:ref({...e,id}).path,data:e}];
 if(old&&ref(old).path!==l[0].path)l.push({path:ref(old).path,data:null});
 if(p.off){const{off,gap,last,id:pid,...b}=p;l.push({path:'products/'+pid,data:b})}
 db.batch(l);if(old){$('dlg').close();go(e.date)}else openPick(v.meal,`Dodano: ${e.title}, ${n0(e.kcal)} kcal`)}

function openProduct(p,o={},msg){stopCam();form={type:'product',p,o,meal:o.meal||o.old?.meal||'x'};
 pBody(p.name?'Popraw produkt':'Nowy produkt',`${msg?`<p class="w">${esc(msg)}</p>`:''}${inp('name','Nazwa',p.name||p.draft,{w:1,p:'np. Skyr waniliowy, Piątnica'})}<p class="w mut">Wartości na 100 g, prosto z etykiety.</p>${inp('kcal','Kalorie',str(p.kcal),{num:1})}${inp('b','Białko, g',str(p.b),{num:1})}${inp('t','Tłuszcz, g',str(p.t),{num:1})}${inp('w','Węglowodany, g',str(p.w),{num:1})}${inp('por','Jedna porcja, g (opcjonalnie)',str(p.por?.[0]?.[1]),{num:1,w:1})}`,
 `${p.own?'<button type="button" data-fd="delp">Usuń</button>':''}<button type="button" data-fd="back">Wstecz</button><button class="go">Zapisz</button>`)}
function saveProduct(v){const{p,o}=form,N=s=>s===''?null:Number(s.replace(/\s/g,'').replace(',','.')),q={};if(!v.name)return fail('Wpisz nazwę.');
 for(const k of['kcal','b','t','w']){const x=N(v[k]);if(x==null&&k==='kcal')return fail('Wpisz kalorie na 100 g.');if(x!=null&&!(x>=0&&x<=(k==='kcal'?950:100)))return fail('Sprawdź liczby. Mają być na 100 g produktu.');q[k]=x||0}
 if(q.b+q.t+q.w>101)return fail('Białko, tłuszcz i węglowodany razem nie mogą przekraczać 100 g.');
 const g=N(v.por);if(g!=null&&!(g>0&&g<=5000))return fail('Sprawdź wagę porcji.');
 const id=p.own||p.off?p.id:p.ean?'ean-'+p.ean:crypto.randomUUID(),rest=(p.por||[]).slice(1),b={name:v.name.replace(/\s+/g,' '),...q,por:g?[[p.por?.[0]?.[0]||'porcja',g],...rest]:rest,...(p.ean?{ean:p.ean}:{})};
 db.doc('products/'+id).set(b);openPortion({...b,id,own:1},o.old?{old:o.old}:{meal:form.meal})}

// Skaner. iPhone nie ma w przeglądarce własnego czytnika kodów, więc biblioteka leży w folderze skaner i wczytuje się dopiero tutaj.
let cam=null,zx=null;
const stopCam=()=>{cam?.getTracks().forEach(t=>t.stop());cam=null};
const loadZx=()=>zx??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='skaner/zxing.js';s.onload=()=>{ZXingWASM.prepareZXingModule({overrides:{locateFile:(f,d)=>f.endsWith('.wasm')?new URL('skaner/'+f,location.href).href:d+f}});ok(ZXingWASM)};s.onerror=()=>{zx=null;no(new Error('skaner'))};document.head.append(s)});
async function openScan(meal){stopCam();const me=form={type:'scan',meal};pBody('Skanuj kod',`<video class="w" id="vid" playsinline muted autoplay></video><p class="w mut" id="scs" role="status">Włączam aparat…</p>`,'<button type="button" data-fd="back">Wstecz</button>');
 try{if(!navigator.mediaDevices?.getUserMedia)throw new Error('brak');const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}});if(form!==me){st.getTracks().forEach(t=>t.stop());return}
  cam=st;const v=$('vid');v.srcObject=st;await v.play();const z=await loadZx(),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});if(form!==me)return;$('scs').textContent='Trzymaj kod w kadrze, jakieś 15 cm od aparatu.';
  while(form===me){if(v.videoWidth&&!document.hidden){c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);const r=await z.readBarcodes(x.getImageData(0,0,c.width,c.height),{formats:['EAN13','EAN8','UPCA','UPCE'],tryHarder:true,maxNumberOfSymbols:1}),t=r.find(q=>q.isValid!==false&&/^\d{8,14}$/.test(q.text));
    if(form!==me)return;if(t){stopCam();return lookup(t.text,meal)}}
   await new Promise(r=>setTimeout(r,150))}}
 catch(e){if(form!==me)return;stopCam();$('vid').hidden=true;$('scs').textContent=e?.name==='NotAllowedError'?'Aplikacja nie ma zgody na aparat. Zezwól na niego w ustawieniach iPhone’a dla Safari albo wróć i wpisz numer spod kodu w wyszukiwarkę.':'Nie udało się włączyć skanera. Wróć i wpisz numer spod kodu w wyszukiwarkę.'}}

function openMacro(){form={type:'macro'};const m=cfg.macro||GOAL0;
 F('Cele makro',Object.entries(DAYK).map(([k,l])=>`<fieldset class="w mac"><legend>Dzień ${l.toLowerCase()}</legend>${inp(k+'_kcal','Kalorie',m[k]?.kcal,{num:1})}${inp(k+'_b','Białko, g',m[k]?.b,{num:1})}${inp(k+'_t','Tłuszcz, g',m[k]?.t,{num:1})}${inp(k+'_w','Węglowodany, g',m[k]?.w,{num:1})}<p class="w mut" id="mk_${k}"></p></fieldset>`).join(''));macSum()}
const macSum=()=>{for(const k in DAYK){const f=i=>Number($('f_'+k+'_'+i).value.replace(',','.'))||0;$('mk_'+k).textContent='Z makro wychodzi '+n0(f('b')*4+f('t')*9+f('w')*4)+' kcal.'}};
function saveMacro(v){const macro={};for(const k in DAYK){macro[k]={};for(const i of['kcal','b','t','w']){const s=v[k+'_'+i];if(!s)continue;const x=Number(s.replace(/\s/g,'').replace(',','.'));if(!(x>=0&&x<=(i==='kcal'?10000:1500)))return fail('Sprawdź liczby w: dzień '+DAYK[k].toLowerCase()+'.');macro[k][i]=x}}
 db.doc('settings/main').set({...cfg,macro});$('dlg').close();toast('Zapisano cele')}

function addMany(l,meal,label){const t=Date.now(),n=l.map((e,i)=>({...strip(e),type:'food',note:'',meal,date:sel,ts:t+i,id:crypto.randomUUID()}));putFood(n);toast(`${MEAL[meal]}: ${label}`,()=>dropFood(n))}
function foodClick(d){const meal=d.meal||form?.meal;
 switch(d.fd){
  case'kind':{if(d.kind!==kindOf(sel)||days.get(sel))db.doc('days/'+sel).set({date:sel,kind:d.kind});return}
  case'auto':return void db.doc('days/'+sel).delete();
  case'move':return go(plus(sel,+d.n));
  case'today':return go(today());
  case'close':return $('dlg').close();
  case'open':return setTab('food');
  case'week':{wOff=d.n==='0'?0:wOff+ +d.n;const k=plus(monday(today()),7*wOff);for(const m of new Set([k.slice(0,7),plus(k,6).slice(0,7)]))ensureM(m);return drawPlan()}
  case'tech':return openTech(form.name,form.oldRow,d.id2);
  case'techplay':anim.toggle();return playBtn();
  case'techedit':return openRow(form.name,form.oldRow);
  case'technav':{const l=form.list,i=l.findIndex(n=>norm(n)===norm(form.name));return openTech(l[((i<0?0:i+ +d.n)+l.length)%l.length]||form.name)}
  case'kg':return openKg();
  case'kgdel':db.doc('weight/'+sel).delete();$('dlg').close();return;
  case'wk':return openWeek(d.w);
  case'goals':return openMacro();
  case'pick':return openPick(meal);
  case'off':return void offSearch();
  case'scan':return void openScan(meal);
  case'newp':{const s=$('pq').value.trim();return openProduct(/^\d{8,14}$/.test(s)?{ean:s}:{name:'',draft:s},{meal})}
  case'manual':return open('food',null,{meal});
  case'prod':return openPortion(form.res[+d.i],{meal});
  case'por':$('f_g').value=str(d.g);form.step=+d.g;return live();
  case'step':{const g=gNow()||0;$('f_g').value=str(r1(Math.max(+d.n<0&&g<=form.step?g:0,g+d.n*form.step)));return live()}
  case'editp':return openProduct(form.p,{old:form.old,meal:$('f_meal').value});
  case'delp':{const p=form.p,{id,own,last,...b}=p,m=form.meal,o=form.o;db.doc('products/'+id).delete();if(o.old)$('dlg').close();else openPick(m);toast('Usunięto produkt',()=>db.doc('products/'+id).set(b));return}
  case'back':return form.type==='product'&&form.o.old?openPortion(form.p,{old:form.o.old}):openPick(meal);
  case'plan':return addMany(planFor(meal),meal,'dodano z planu');
  case'yday':return addMany(on(plus(sel,-1),'food').filter(e=>e.meal===meal),meal,'skopiowano');
  case'saveplan':{const k=kindOf(sel),was=foodCfg,l=on(sel,'food').filter(e=>e.meal===meal).sort((x,y)=>(x.ts||0)-(y.ts||0)).map(strip);db.doc('settings/food').set({...was,plan:{...was.plan,[k]:{...was.plan?.[k],[meal]:l}}});toast(`${MEAL[meal]} w planie na dzień ${DAYK[k].toLowerCase()}`,()=>db.doc('settings/food').set(was))}
 }}

$('add').innerHTML=Object.entries(T).map(([k,l])=>`<button data-add="${k}">${l}</button>`).join('');
const setTab=t=>{tab=t;for(const[k,v]of Object.entries({cal:'vCal',food:'vFood',gym:'vGym',sheet:'vSheet'}))$(v).hidden=tab!==k;if(tab==='sheet')toEnd=true;document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.tab===tab));scrollTo(0,0);draw()};
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.fd)return foodClick(d);if(sheetClick(b,d))return;
 if(d.day)go(d.day);else if(d.lens){lens=d.lens;try{localStorage.lens=lens}catch{}draw()}else if(d.tab)setTab(d.tab)
 else if('flt'in d){gFlt=d.flt;gMax=15;drawGym()}else if(b.id==='more'){gMax+=30;drawGym()}
 else if(b.id==='addex'){form.ex.push(...ex0([{sets:[{}]}]));drawEx(`[data-i="${form.ex.length-1}"] input`);keep()}
 else if(d.x){const i=+b.closest('.ex').dataset.i,x=form.ex[i];let f='';
  if(d.x==='rm')form.ex.splice(i,1);
  if(d.x==='rs')x.sets.splice(+d.k,1);
  if(d.x==='add'){x.sets.push({...(x.sets.at(-1)||{kg:'',reps:''})});f=`[data-i="${i}"] [data-f=reps][data-k="${x.sets.length-1}"]`}
  if(d.x==='more'){x.more=true;f=`[data-i="${i}"] [data-f=tempo]`}
  if(d.x==='last'){const l=hist(x.name,form.id)[0];if(l)x.sets=ex0([{sets:l.sets}])[0].sets}
  drawEx(f);keep()}
 else if(d.add==='food')openPick(mealNow());else if(d.add){const dr=d.add==='train'&&readDraft();if(dr)restore(dr);else open(d.add,null,d.now?{date:today(),done:true}:undefined)}
 else if(d.id){const e=byId(d.id);if(e)e.per?openPortion({...e.per,name:e.title,...pool().all.find(p=>norm(p.name)===norm(e.title)&&['kcal','b','t','w'].every(k=>+p[k]===+e.per[k]))},{old:e}):open(e.type,e)}
 else if(d.rec){const{date,id,ts,refund,done,...r}=byId(d.rec);if(form.type==='train'){delete r.note;delete r.hr;delete r.rpe;r.ex=r.ex?.map(({note,...x})=>x)}open(form.type,null,{...r,date:$('f_date').value})}
 else if(b.id==='cancel'){if(form.type==='train'&&readDraft()&&!d.sure){d.sure=1;b.textContent='Odrzuć zmiany';return}if(form.type==='train')dropDraft();$('dlg').close()}else if(b.id==='del')del()});
$('today').onclick=()=>go(today());
const move=n=>{view=mon(view,n);ensure();draw()};$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('grid').addEventListener('keydown',e=>{const s={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(s){e.preventDefault();go(plus(sel,s));$('grid').querySelector(`[data-day="${sel}"]`)?.focus()}});
$('set').onclick=()=>open('cfg',null,cfg);
$('find').oninput=e=>{q=e.target.value;search()};
$('form').addEventListener('input',e=>{const f=e.target.dataset.f;if(f){const x=form.ex[+e.target.closest('.ex').dataset.i],k=e.target.dataset.k;(k==null?x:x.sets[+k])[f]=e.target.value;
  if(f==='name')e.target.closest('.ex').querySelector('.hint').innerHTML=hint(x)}
 else if(e.target.id==='f_sport')bySport();else if(e.target.id==='pq')drawPick();else if(e.target.id==='f_g')live();else if(form?.type==='macro')macSum();keep()});
$('form').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.f)e.preventDefault()});
document.addEventListener('change',e=>{if(e.target.id==='gEx'){gSel=e.target.value;drawGym()}});
$('form').addEventListener('submit',save);$('dlg').addEventListener('close',()=>{stopCam();anim?.stop();form=null});
// Dotknięcie obok okna zamyka je tylko tam, gdzie nie ma nic do stracenia.
$('dlg').addEventListener('click',e=>{if(e.target!==$('dlg')||!['pick','scan','wait','tech','week'].includes(form?.type))return;const b=$('dlg').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('dlg').close()});
for(const t of['pointerdown','pointermove'])$('form').addEventListener(t,e=>{const x=e.target.dataset?.kg;if(x)$('kgr').textContent=x});
$('toast').lastElementChild.onclick=async()=>{$('toast').hidden=true;const f=undo;undo=null;await f?.()};


// ---------- Garmin
let gar=null,garBusy=false,garAuto=false;
const GSPORT=t=>/strength/.test(t)?GYM:/ski|snowboard/.test(t)?'Narty':/swim/.test(t)?'Pływanie':/tennis|padel|squash/.test(t)?'Tenis':/run|treadmill/.test(t)?'Bieg':/cycl|bik|ride/.test(t)?'Rower':'Inne';
const GERR={'brak-klucza':'Brakuje klucza GARMIN_KEY w sekretach Supabase.','zly-klucz':'Garmin nie przyjął klucza. Mógł wygasnąć, utwórz nowy.',limit:'Garmin prosi o przerwę. Spróbuj za godzinę.','brak-funkcji':'Nie znalazłem funkcji „garmin” w Supabase.',offline:'Brak internetu.',logowanie:'Wyloguj się i zaloguj ponownie.'};
// Łączy aktywności z wpisami: najpierw odhacza plan, potem uzupełnia ręczny wpis, na końcu dodaje nowy.
function garMerge(list,all,skip){const ch=new Map(),known=new Set(all.map(e=>e.garmin).filter(Boolean)),cur=all.map(e=>({...e}));let n=0;
 for(const a of[...list].sort((x,y)=>x.start<y.start?-1:1)){const date=String(a.start).slice(0,10),type=String(a.type),sport=GSPORT(type),min=Math.round(a.s/6)/10,km=Math.round(a.m/10)/100;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||known.has(a.id)||skip.includes(a.id)||min<5||/breath|meditat|incident/.test(type)||(/walk/.test(type)&&min<30))continue;
  const free=cur.filter(e=>e.type==='train'&&e.date===date&&!e.garmin),near=(x,y)=>!x||!y||Math.abs(x-y)<=.2*Math.max(x,y),dist=DIST.includes(sport)&&km>0;
  let e=sport===GYM?free.find(x=>x.sport===GYM&&x.done):free.find(x=>!x.done&&x.sport===sport)||free.find(x=>!x.done&&x.sport==='Inne')||free.find(x=>x.done&&x.sport===sport&&(dist&&x.km?near(+x.km,km):near(+x.min,min)));
  if(!e&&sport===GYM)continue; // siłownię wpisujesz w arkuszu, Garmin tylko dopisze czas i tętno
  const hr=Math.round(a.hr)||undefined;
  if(e){const plan=!e.done;Object.assign(e,{garmin:a.id,done:true,min:plan?min:e.min||min});if(plan)e.sport=sport;if(dist)e.km=plan?km:e.km||km;else if(plan)delete e.km;if(hr&&(plan||!e.hr))e.hr=hr}
  else{e={type:'train',id:'garmin-'+a.id,garmin:a.id,date,title:String(a.name||sport).slice(0,80),sport,min,...(dist?{km}:{}),...(hr?{hr}:{}),done:true,note:'',ts:day(date).getTime()+432e5};cur.push(e)}
  known.add(a.id);ch.set(e.id,e);n++}
 return[...ch.values()]}
async function garSync(auto){if(garBusy)return;garBusy=true;drawGar();
 try{const first=!gar?.last,back=plus(today(),-60),from=first?back:[plus(key(new Date(gar.last)),-14),back].sort().at(-1),r=await db.garmin(from);
  if(!r||r.error){if(!auto||r?.error==='zly-klucz')toast('Garmin: '+(GERR[r?.error]||'coś poszło nie tak ('+(r?.error||'brak odpowiedzi')+').'));return}
  const ch=garMerge(r.activities||[],trains(),gar?.skip||[]);
  await db.batch([...ch.map(e=>{const{id,...b}=e;return{path:ref(e).path,data:b}}),{path:'settings/garmin',data:{skip:gar?.skip||[],last:Date.now(),n:ch.length}}]);
  if(!auto||ch.length)toast(ch.length?'Garmin: uzupełnione treningi: '+ch.length:'Garmin: nic nowego.')}
 catch{if(!auto)toast('Garmin: nie udało się pobrać danych.')}finally{garBusy=false;drawGar()}}
function drawGar(){$('gar').disabled=garBusy;$('gar').textContent=garBusy?'Pobieram…':'Pobierz z Garmina';$('garAt').textContent=gar?.last?'Garmin: '+new Date(gar.last).toLocaleString('pl-PL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}
$('gar').onclick=()=>garSync();

$('exp').onclick=async()=>{const name='kalendarz-kopia-'+today()+'.json',f=new File([JSON.stringify(Cloud.dump(),null,1)],name,{type:'application/json'});
 if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[f]})}catch{}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)};
$('imp').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const n=await Cloud.restore(JSON.parse(await f.text()));toast('Wczytano wpisy: '+n+'.'+(Cloud.pending()?' Czekają na wysłanie.':''))}
 catch(x){say(x instanceof SyntaxError||x.message==='format'?'To nie jest kopia z tej aplikacji.':'Nie udało się wczytać kopii. Sprawdź połączenie.')}};
$('out').onclick=async()=>{dropDraft();await Cloud.signOut();location.reload()};

function run(session){$('gate').hidden=true;$('root').hidden=false;db=Cloud;
 try{if(localStorage.lens in LENS)lens=localStorage.lens}catch{}
 Cloud.open(session,net_);
 watch(db.doc('settings/garmin'),d=>{gar=d.exists?d.data():null;drawGar()});
 watch(db.doc('settings/plans'),d=>plansDoc=d.exists?d.data().list:null);
 watch(db.doc('settings/main'),d=>cfg=d.exists?{...d.data()}:{});
 watch(db.collection('weight'),x=>{kgs.clear();x.docs.forEach(d=>{const v=d.data();if(+v.kg)kgs.set(d.id,+v.kg)})});
 watch(db.doc('settings/food'),d=>foodCfg=d.exists?d.data():{});
 watch(db.collection('days'),x=>{days.clear();x.docs.forEach(d=>days.set(d.id,d.data()))});
 watch(db.collection('products'),x=>{products.clear();x.docs.forEach(d=>products.set(d.id,{...d.data(),id:d.id}))});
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
