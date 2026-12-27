/* Daily 30: the home screen. One guided video, three levels, a daily tick. */
const D30_SRC='daily30.mp4', D30_CACHE='daily30-video-v1', D30_LEN=1800;
const D30_PARTS=['Settle and breathe','Neck and shoulders','Spine and hips','Strength and balance','Floor work','Slow down'];
/* [part, name, start second in the video] */
const D30_MOVES=[[0,'Belly breathing',20],[0,'Seated march',142],[0,'Easy march',199],
  [1,'Shoulder rolls',271],[1,'Open the elbows',323],[1,'Hands back, chest open',380],[1,'Tiny yes nod',437],[1,'Slow head turns',494],[1,'Side neck stretch',556],[1,'Eyes on the thumb',618],
  [2,'Arms up with the breath',670],[2,'Side bends',727],[2,'Easy trunk turns',789],[2,'Hip circles',846],[2,'Standing cat and cow',903],
  [3,'Sit to stand',960],[3,'Heel raises',1022],[3,'Wall push-ups',1074],[3,'Shoulder blade squeeze',1131],
  [4,'Cat and cow',1183],[4,'Bird dog',1257],[4,'Low lunge',1319],[4,'Bridge',1391],[4,'One knee to chest',1461],
  [5,'Rest and hum',1533],[5,'Sit up slowly',1731]];
/* skip = the stretch of video this level jumps over */
const D30_LEVELS={
  1:{t:'Short',when:'Days 1–3',skip:[670,1533],d:'Breathing, neck and shoulders, then the slow finish.'},
  2:{t:'Standing',when:'Days 4–7',skip:[1183,1533],d:'Adds spine, hips and light strength. No floor work.'},
  3:{t:'Full',when:'Week 2 on',skip:null,d:'Everything, including the floor moves.'}};
const D30_NEED={1:3,2:4};
const d30Mins=l=>{const s=D30_LEVELS[l].skip; return Math.round((D30_LEN-(s?s[1]-s[0]:0))/60);};
const d30Skipped=(l,t)=>{const s=D30_LEVELS[l].skip; return !!s&&t>=s[0]&&t<s[1];};
const d30Date=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const d30Level=()=>{const l=store.get('d30level',1); return D30_LEVELS[l]?l:1;};
const d30Log=()=>store.get('d30log',{});
function d30Mark(level){ const g=d30Log(), k=d30Date(); if(level) g[k]=level; else delete g[k]; store.set('d30log',g); if(level) store.set('d30pos',null); }
function d30Resume(){ const p=store.get('d30pos',null); return p&&p.date===d30Date()&&p.t>30&&p.t<D30_LEN-15&&!d30Skipped(d30Level(),p.t)?p.t:0; }
let d30Offline='unknown';   /* unknown | no | saving | yes | failed | unsupported */

function renderD30(){
  const lv=d30Level(), log=d30Log(), today=d30Date(), done=!!log[today], res=done?0:d30Resume();
  const n=Object.values(log).filter(x=>x===lv).length, up=D30_NEED[lv]&&n>=D30_NEED[lv];
  const week=[]; for(let i=6;i>=0;i--){ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-i); week.push([d,log[d30Date(d)]]); }
  document.getElementById('view').innerHTML=`
  <button class="d30hero" data-d30="play" aria-label="Play Daily 30, level ${lv}"><img src="daily30-poster.jpg" alt="" width="1280" height="720"><span class="d30play" aria-hidden="true">▶</span></button>
  <section class="intro"><h2>${done?'Done for today. Well done.':'Your one routine for today'}</h2>
    <p>One video, about ${d30Mins(lv)} minutes at this level. You need a chair, a clear wall${lv===3?', a mat':''} and two pillows, with somewhere to lie back at the end.</p></section>
  <button class="startbtn" data-d30="${res?'resume':'play'}">${res?`▶ Resume from ${fmt(res)}`:done?'▶ Play again':`▶ Start · ${d30Mins(lv)} min`}</button>
  ${res?'<button class="btn d30mid" data-d30="play">Start from the beginning</button>':''}
  <button class="btn done d30mid" data-d30="tick" aria-pressed="${done}">${done?'✓ Done today · tap to undo':'Mark today as done'}</button>
  <div class="d30week" role="group" aria-label="Last 7 days">${week.map(([d,l])=>`<div class="${l?'on':''}"><span>${d.toLocaleDateString(undefined,{weekday:'short'})}</span><b>${l?'✓':d.getDate()}</b><small>${l?'L'+l:'&nbsp;'}</small></div>`).join('')}</div>
  <section class="lib"><h2>Choose your level</h2><div class="d30levels">${[1,2,3].map(l=>`<button data-d30="level" data-level="${l}" aria-pressed="${l===lv}"><b>${l}. ${D30_LEVELS[l].t} · ${d30Mins(l)} min</b><span>${D30_LEVELS[l].when}</span><small>${D30_LEVELS[l].d}</small></button>`).join('')}</div>
    <p class="muted d30gap">${up?`<b>${n} days done at this level.</b> If you felt fine each time and the next morning, you can try level ${lv+1}.`:'Move up only if you felt fine that day and the next morning. If not, stay here or drop back one.'}</p></section>
  <div class="card"><b>Before you start</b><p class="why">Get your doctor’s and physio’s OK first. Stop for the day if you feel dizzy or unusually breathless, or get new pain, numbness or tingling. Call 108 for chest pain or pressure, fainting, or breathlessness that doesn’t settle with rest.</p></div>
  <section class="lib"><h2>What’s in it</h2><p class="muted">Tap a move to start from there.</p><div class="d30parts">${D30_PARTS.map((p,pi)=>`<div><h3>${p}</h3>${D30_MOVES.filter(m=>m[0]===pi).map(m=>{const off=d30Skipped(lv,m[2]);return `<button data-d30="move" data-t="${m[2]}" ${off?'disabled':''}><span>${m[1]}</span><small>${off?'skipped at this level':fmt(m[2])}</small></button>`;}).join('')}</div>`).join('')}</div></section>
  <div class="card" id="d30off"></div>`;
  d30OffCard(); if(d30Offline==='unknown') d30CheckOffline();
}
function d30OffCard(pct){
  const el=document.getElementById('d30off'); if(!el) return;
  const s=d30Offline;
  el.innerHTML=`<b>Use without internet</b><p class="why">${s==='yes'?'The video is saved on this device.':s==='saving'?`Saving the video… ${pct||0}%. Keep the app open.`:s==='failed'?'Saving didn’t finish. Check your connection and free space, then try again.':s==='unsupported'?'This browser can’t save the video.':'Save the video on this device (about 70 MB). Wi‑Fi is best.'}</p>
  ${s==='no'||s==='failed'?'<div class="actions"><button class="btn primary" data-d30="save">Save for offline</button></div>':s==='yes'?'<div class="actions"><button class="btn" data-d30="unsave">Remove saved video</button></div>':''}`;
}
async function d30CheckOffline(){
  try{ if(!('caches' in window)||!navigator.serviceWorker) d30Offline='unsupported';
    else d30Offline=(await (await caches.open(D30_CACHE)).match(D30_SRC))?'yes':'no'; }catch(e){ d30Offline='unsupported'; }
  d30OffCard();
}
async function d30Save(){
  if(d30Offline==='saving') return; d30Offline='saving'; d30OffCard(0);
  try{
    const r=await fetch(D30_SRC); if(r.status!==200||!r.body) throw new Error('bad response');
    const size=+r.headers.get('Content-Length')||0, rd=r.body.getReader(), parts=[]; let got=0, shown=0;
    for(;;){ const {done,value}=await rd.read(); if(done) break; parts.push(value); got+=value.length;
      const p=size?Math.min(99,Math.floor(got/size*100)):0; if(p!==shown){ shown=p; d30OffCard(p); } }
    if(size&&got!==size) throw new Error('incomplete');
    const blob=new Blob(parts,{type:'video/mp4'});
    await (await caches.open(D30_CACHE)).put(D30_SRC,new Response(blob,{headers:{'Content-Type':'video/mp4','Content-Length':String(got)}}));
    try{ navigator.storage?.persist?.(); }catch(e){}
    d30Offline='yes';
  }catch(e){ d30Offline='failed'; }
  d30OffCard();
}
function openD30(start){
  const lv=d30Level(), L=D30_LEVELS[lv], m=document.getElementById('modal');
  m.innerHTML=`<div class="gtop"><span class="label">Daily 30 · Level ${lv}</span><button class="closebtn" id="dClose">Close ✕</button></div>
    <div class="gbody"><div class="wrap"><video id="dVid" class="d30vid" controls playsinline preload="auto" poster="daily30-poster.jpg" src="${D30_SRC}"></video>
    <h2 id="dNow"></h2><p class="muted" id="dMsg">Turn the phone sideways, or use the full-screen button, for a bigger picture.</p>
    ${L.skip?`<div class="note">At this level the video jumps ahead by itself at ${fmt(L.skip[0])}, straight to the slow finish.</div>`:''}
    <button class="btn done d30mid" id="dTick" hidden>✓ Marked done for today</button></div></div>`;
  m.hidden=false; document.body.style.overflow='hidden';
  const v=m.querySelector('#dVid'), now=m.querySelector('#dNow'); let saved=0, ended=false;
  const seek=t=>{ try{ v.currentTime=t; }catch(e){} };
  const keep=()=>{ if(!ended&&v.currentTime>30) store.set('d30pos',{date:d30Date(),t:Math.floor(v.currentTime)}); };
  if(start) v.addEventListener('loadedmetadata',()=>seek(start),{once:true});
  v.addEventListener('timeupdate',()=>{
    const t=v.currentTime;
    if(L.skip&&t>=L.skip[0]-.2&&t<L.skip[1]-.5){ seek(L.skip[1]); return; }
    const c=[...D30_MOVES].reverse().find(x=>t>=x[2]-.3); const s=c?c[1]:'Welcome'; if(now.textContent!==s) now.textContent=s;
    if(Math.abs(t-saved)>5){ saved=t; keep(); }
  });
  v.addEventListener('playing',()=>{ ended=false; keepAwake(); }); v.addEventListener('pause',keep);
  v.addEventListener('ended',()=>{ ended=true; d30Mark(lv); now.textContent='All done. Sip some water.'; m.querySelector('#dTick').hidden=false; releaseAwake(); });
  v.addEventListener('error',()=>{ m.querySelector('#dMsg').textContent='The video could not load. Check your internet connection, then close this and try again.'; });
  m.querySelector('#dClose').onclick=()=>{ keep(); v.pause(); v.removeAttribute('src'); v.load(); closeModal(); render(); };
  v.play().catch(()=>{});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-d30]'); if(!b) return; const a=b.dataset.d30;
  if(a==='play') openD30(0);
  else if(a==='resume') openD30(d30Resume());
  else if(a==='move') openD30(+b.dataset.t);
  else if(a==='tick'){ d30Mark(d30Log()[d30Date()]?0:d30Level()); render(); }
  else if(a==='level'){ store.set('d30level',+b.dataset.level); render(); }
  else if(a==='save') d30Save();
  else if(a==='unsave') caches.open(D30_CACHE).then(c=>c.delete(D30_SRC)).then(()=>{ d30Offline='no'; d30OffCard(); });
});
/* The app can stay open overnight: refresh the day when it comes back on screen */
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&state.tab==='home'&&document.getElementById('modal').hidden) render(); });
