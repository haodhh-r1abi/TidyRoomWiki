(function(){
const tabs=document.querySelectorAll(".rp-tab"); if(!tabs.length) return;
function show(t){ tabs.forEach(b=>b.classList.toggle("on",b.dataset.tab===t)); document.querySelectorAll(".rp-panel").forEach(p=>p.hidden=p.id!=="rp-panel-"+t); document.dispatchEvent(new CustomEvent("rp-tab",{detail:t})); }
tabs.forEach(b=>b.onclick=()=>show(b.dataset.tab));
if(/^#m/.test(location.hash)) show("b"); else if(/^#b/.test(location.hash)) show("c");
})();
(function(){
const META = window.RPMETA||[]; if(!document.getElementById("rp")) return;
const panelA=document.getElementById("rp").closest(".rp-panel"); const isOn=()=>!panelA||!panelA.hidden; let started=false;
const root = window.SITE_ROOT || "../";
const $ = id => document.getElementById(id);
const esc = s => String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const pad = n => String(n).padStart(3,"0");
const cv=$("rp-cv"), cx=cv.getContext("2d");
let L=null, N=0, BG=null, AT=null, P=0, S=0, alive=null, free=null, playing=false, timer=null, phase=0, raf=null, loadingN=0;
const BASKET=["A","B"];
function loadScript(src){ return new Promise((ok,ko)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=ko; document.head.appendChild(s); }); }
function loadImg(src){ return new Promise((ok,ko)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=ko; i.src=src; }); }
async function load(n){
  n=Math.max(1,Math.min(200,+n||1)); stop(); loadingN=n; $("rp-load").hidden=false; $("rp-n").value=n; window.RP_CUR=n; if(isOn()) history.replaceState(null,"","#l"+n);
  try{
    if(!(window.RP&&window.RP[n])) await loadScript(`${root}data/replay/l${pad(n)}.js?v=${window.RP_VER||""}`);
    const [bg,at]=await Promise.all([loadImg(`${root}assets/replay/l${pad(n)}_bg.jpg?v=${window.RP_VER||""}`),loadImg(`${root}assets/replay/l${pad(n)}_atlas.webp?v=${window.RP_VER||""}`)]);
    if(loadingN!==n) return;
    L=window.RP[n]; N=n; BG=bg; AT=at; S=L.steps.length-1; cv.width=L.W; cv.height=L.H;
    $("rp-seek").max=S; seek(0); $("rp-load").hidden=true; renderNext(); }
  catch(e){ $("rp-load").textContent="Không tải được level "+n; }
}
function seek(p){ P=Math.max(0,Math.min(S,p)); alive=new Uint8Array(L.items.length).fill(1); free=new Uint8Array(L.items.length); L.free0.forEach(i=>free[i]=1);
  for(let k=1;k<=P;k++){ const s=L.steps[k]; alive[s[0]]=0; s[2].forEach(i=>free[i]=1); } phase=0; draw(); panel(); }
function stepFwd(){ if(P>=S) return false; const s=L.steps[P+1]; alive[s[0]]=0; s[2].forEach(i=>free[i]=1); P++; phase=0; draw(); panel(); return true; }
function poly(i){ const p=L.poly[i]; cx.beginPath(); cx.moveTo(p[0],p[1]); for(let k=2;k<p.length;k+=2) cx.lineTo(p[k],p[k+1]); cx.closePath(); }
function draw(){ if(!L) return; cx.clearRect(0,0,cv.width,cv.height); cx.drawImage(BG,0,0,cv.width,cv.height);
  const nx = P<S ? L.steps[P+1] : null, fade = nx && phase>0.5 ? 1-(phase-0.5)*2 : 1;
  for(let i=0;i<L.items.length;i++){ if(!alive[i]) continue; const it=L.items[i];
    if(nx && nx[0]===i && fade<1){ cx.globalAlpha=Math.max(0,fade); }
    cx.drawImage(AT,it[5],it[6],it[3],it[4],it[1],it[2],it[3],it[4]); cx.globalAlpha=1; }
  if($("rp-ov").checked){ for(let i=0;i<L.items.length;i++){ if(!alive[i]) continue; poly(i); cx.fillStyle=free[i]?"rgba(40,200,70,.45)":"rgba(220,40,40,.33)"; cx.fill(); } }
  if(nx){ const i=nx[0]; poly(i); cx.lineWidth=3+2*Math.sin(phase*Math.PI); cx.strokeStyle=nx[1]>=0?"#ffd21f":"#ff7a1a"; cx.shadowColor="rgba(0,0,0,.6)"; cx.shadowBlur=6; cx.stroke(); cx.shadowBlur=0; }
}
function icon(t,size){ const c=document.createElement("canvas"); c.width=c.height=size*2; const g=c.getContext("2d"); const i=L.rep[t]; if(i==null) return c; const it=L.items[i];
  const sc=Math.min(size*2/it[3],size*2/it[4]); const w=it[3]*sc, h=it[4]*sc; g.drawImage(AT,it[5],it[6],it[3],it[4],(size*2-w)/2,(size*2-h)/2,w,h); return c; }
const nameOf = t => L.names[t]||("loại "+t);
function panel(){ const st=L.steps[P], prev=P>0?L.steps[P-1]:null, m=META.find(r=>r[0]===N)||[];
  const dc=L.difficulty==="Hard"?"h":L.difficulty==="Super Hard"?"s":"";
  $("rp-head").innerHTML=`<b>Level ${N}</b> · ${esc(L.title)} · <span class="${dc}">${L.difficulty}</span><br><span class="muted">Lượt ${P}/${S} · ${L.orders.length} đơn · ${L.time} giây · ước lượng ${m[7]??"?"}</span>`;
  const bx=$("rp-baskets"); bx.innerHTML="";
  for(let b=0;b<2;b++){ const o=st[3][2*b], got=st[3][2*b+1]; const d=document.createElement("div"); d.className="rp-bk"+(o<0?" empty":"");
    const done = prev && prev[3][2*b]!==o && prev[3][2*b]>=0;
    if(done) d.classList.add("done");
    if(o<0){ d.innerHTML=`<div class="t">Giỏ ${BASKET[b]}<br>trống</div>`; }
    else { const [t,c]=L.orders[o]; d.appendChild(icon(t,24)); const x=document.createElement("div"); x.className="t"; x.innerHTML=`Giỏ ${BASKET[b]} · đơn ${o+1}/${L.orders.length}<br>${esc(nameOf(t))}<br><span class="c">${got}/${c}</span>`; d.appendChild(x); }
    bx.appendChild(d); }
  const tr=$("rp-tray"); tr.innerHTML=""; tr.classList.toggle("warn", st[4].length>=4);
  for(let k=0;k<5;k++){ const d=document.createElement("div"); if(k<st[4].length){ d.className="f"; d.title=nameOf(st[4][k]); d.appendChild(icon(st[4][k],21)); } tr.appendChild(d); }
  let left=0, fr=0, digs=0; for(let i=0;i<L.items.length;i++){ if(alive[i]){ left++; if(free[i]) fr++; } } for(let k=1;k<=P;k++) if(L.steps[k][1]<0) digs++;
  const act=[st[3][0],st[3][2]].filter(v=>v>=0); const doneO = act.length ? Math.max(...act)+1-act.length : (P>0 ? L.orders.length : 0);
  $("rp-kpi").innerHTML=[[left,"món còn trong phòng"],[fr,"món lấy được ngay"],[doneO+"/"+L.orders.length,"đơn đã xong"],[digs,"lượt kẹt (bỏ vào khay)"]].map(([v,t])=>`<div><b>${v}</b><span>${t}</span></div>`).join("");
  const mx=Math.max(st[3][0],st[3][2]); const nxt=$("rp-next"); nxt.innerHTML="";
  for(let o=mx+1;o<Math.min(L.orders.length,mx+8);o++){ const [t,c]=L.orders[o]; const d=document.createElement("div"); d.title=nameOf(t); d.appendChild(icon(t,14)); d.appendChild(document.createTextNode("×"+c)); nxt.appendChild(d); }
  if(mx+1>=L.orders.length) nxt.innerHTML='<span class="muted">Hết đơn</span>';
  $("rp-seek").value=P; renderLog();
}
function eventText(k){ const s=L.steps[k], p=L.steps[k-1], i=s[0], t=L.items[i][0], out=[];
  if(s[1]>=0){ const b=s[1], o=p[3][2*b]; const c=L.orders[o][1];
    out.push(`<div><b>${k}.</b> Lấy ${esc(nameOf(t))} → giỏ ${BASKET[b]}`+(s[3][2*b]===o?` (${s[3][2*b+1]}/${c})`:"")+`</div>`);
    if(s[3][2*b]!==o){ out.push(`<div class="d">✔ Xong đơn ${o+1}: ${c} × ${esc(nameOf(L.orders[o][0]))}</div>`); }
  } else {
    const need=[0,1].map(b=>p[3][2*b]).filter(o=>o>=0).map(o=>esc(nameOf(L.orders[o][0])));
    out.push(`<div class="k"><b>${k}.</b> Kẹt: không có ${need.join(" / ")} nào lấy được → bỏ ${esc(nameOf(t))} vào khay (${s[4].length}/5)</div>`); }
  for(let b=0;b<2;b++){ const o=s[3][2*b]; if(o>=0 && o!==p[3][2*b]){ const [tt,cc]=L.orders[o]; out.push(`<div>Giỏ ${BASKET[b]} nhận đơn ${o+1}: ${cc} × ${esc(nameOf(tt))}`+(s[3][2*b+1]>0?` · ${s[3][2*b+1]} món từ khay bay sang`:"")+`</div>`); } }
  if(s[2].length) out.push(`<div class="muted">+${s[2].length} món lộ ra</div>`);
  return out.reverse().join(""); }
function renderLog(){ let h=""; for(let k=P;k>=Math.max(1,P-12);k--) h+=eventText(k); $("rp-log").innerHTML=h||'<span class="muted">Bấm ▶ Phát để bắt đầu.</span>'; }
function renderNext(){ draw(); }
function tick(ts){ if(!playing) return; const sp=+$("rp-speed").value, dur=900/sp;
  if(!tick.t0) tick.t0=ts; phase=Math.min(1,(ts-tick.t0)/dur); draw();
  if(phase>=1){ tick.t0=ts; if(!stepFwd()){ stop(); if($("rp-auto").checked && N<200) setTimeout(()=>load(N+1).then(()=>play()),700); return; } }
  raf=requestAnimationFrame(tick); }
function play(){ if(!L) return; if(P>=S) seek(0); playing=true; tick.t0=0; $("rp-play").textContent="⏸ Dừng"; raf=requestAnimationFrame(tick); }
function stop(){ playing=false; if(raf) cancelAnimationFrame(raf); raf=null; phase=0; $("rp-play").textContent="▶ Phát"; draw(); }
$("rp-play").onclick=()=>playing?stop():play();
$("rp-fwd").onclick=()=>{ stop(); stepFwd(); }; $("rp-back").onclick=()=>{ stop(); seek(P-1); };
$("rp-first").onclick=()=>{ stop(); seek(0); }; $("rp-last").onclick=()=>{ stop(); seek(S); };
$("rp-seek").oninput=e=>{ stop(); seek(+e.target.value); };
$("rp-n").onchange=()=>load($("rp-n").value); $("rp-pl").onclick=()=>load(N-1); $("rp-nl").onclick=()=>load(N+1);
$("rp-ov").onchange=draw;
document.addEventListener("keydown",e=>{ if(!isOn()) return; if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=="range") return;
  if(e.code==="Space"){ e.preventDefault(); playing?stop():play(); } else if(e.code==="ArrowRight"){ stop(); stepFwd(); } else if(e.code==="ArrowLeft"){ stop(); seek(P-1); } });
function start(){ if(started) return; started=true; const hm=location.hash.match(/^#[mb]?l(\d+)(?:s(\d+))?(?:p[\d.]+)?(o)?f?$/)||[]; if(hm[3]) $("rp-ov").checked=true;
load(hm[1]?+hm[1]:(window.RP_CUR||3)).then(()=>{ if(hm[2]) seek(+hm[2]); }); }
document.addEventListener("rp-tab",e=>{ if(e.detail!=="a"){ stop(); return; } if(!started) start(); else if(window.RP_CUR && window.RP_CUR!==N) load(window.RP_CUR); else history.replaceState(null,"","#l"+N); });
if(isOn()) start();
})();
