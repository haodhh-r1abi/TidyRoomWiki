(function(){
const host=document.getElementById("rb"); if(!host) return;
const root=window.SITE_ROOT||"../";
const $=id=>document.getElementById(id), pad=n=>String(n).padStart(3,"0");
const esc=s=>String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const panel=host.closest(".rp-panel"), isOn=()=>!panel||!panel.hidden;
const cv=$("rb-cv"), g=cv.getContext("2d");
const C_BOX="#ffd21f", C_ITEM="#35e0ff", C_PIN="#b36bff";
let L=null,N=0,BG=null,AT=null,S=0,P=0,alive=null,free=null,tray=new Set(),started=false,loadingN=0;
let hov=null, pinned=new Set(), boxEls=[], itEls=[], stEls=[], assign={}, doneAt={}, stepOf={}, byBox={};
function loadScript(src){ return new Promise((ok,ko)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=ko; document.head.appendChild(s); }); }
function loadImg(src){ return new Promise((ok,ko)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=ko; i.src=src; }); }
const nm=t=>L.names[t]||("loại "+t);
async function load(n){
  n=Math.max(1,Math.min(200,+n||1)); loadingN=n; $("rb-load").hidden=false; $("rb-n").value=n; window.RP_CUR=n; if(isOn()) history.replaceState(null,"","#bl"+n);
  try{
    if(!(window.RP&&window.RP[n])) await loadScript(`${root}data/replay/l${pad(n)}.js?v=${window.RP_VER||""}`);
    const [bg,at]=await Promise.all([loadImg(`${root}assets/replay/l${pad(n)}_bg.jpg?v=${window.RP_VER||""}`),loadImg(`${root}assets/replay/l${pad(n)}_atlas.webp?v=${window.RP_VER||""}`)]);
    if(loadingN!==n) return;
    L=window.RP[n]; N=n; BG=bg; AT=at; S=L.steps.length-1; cv.width=L.W; cv.height=L.H; pinned=new Set(); hov=null; alive=null;
    $("rb-step").max=S; build(); setStep(0); $("rb-load").hidden=true; info(); }
  catch(e){ $("rb-load").textContent="Không tải được level "+n; }
}
// ---------- trạng thái tại lượt P ----------
function trayAt(p){ let tr=[]; for(let k=1;k<=p;k++){ const s=L.steps[k]; if(s[1]<0) tr.push(s[0]);
    const tg={}, hv={}; s[4].forEach(t=>tg[t]=(tg[t]||0)+1); tr.forEach(i=>{ const t=L.items[i][0]; hv[t]=(hv[t]||0)+1; });
    const ex={}; for(const t in hv) ex[t]=hv[t]-(tg[t]||0); tr=tr.filter(i=>{ const t=L.items[i][0]; if(ex[t]>0){ ex[t]--; return false; } return true; }); }
  return new Set(tr); }
function setStep(p){ P=Math.max(0,Math.min(S,p)); alive=new Uint8Array(L.items.length).fill(1); free=new Uint8Array(L.items.length); L.free0.forEach(i=>free[i]=1);
  for(let k=1;k<=P;k++){ const s=L.steps[k]; alive[s[0]]=0; s[2].forEach(i=>free[i]=1); } tray=trayAt(P);
  $("rb-step").value=P; $("rb-stepv").textContent=P===0?"đầu level":`${P}/${S}`; draw(); update(); if(hov) info(); }
function itemState(i){ return alive[i]?(free[i]?"free":"cov"):(tray.has(i)?"tray":"gone"); }
const ST_TXT={free:"còn trong phòng, lấy được ngay",cov:"còn trong phòng, đang bị che",tray:"đang nằm trong khay",gone:"đã vào box"};
// ---------- vẽ phòng ----------
function poly(i){ const p=L.poly[i]; g.beginPath(); g.moveTo(p[0],p[1]); for(let k=2;k<p.length;k+=2) g.lineTo(p[k],p[k+1]); g.closePath(); }
function drawItem(i){ const it=L.items[i]; g.drawImage(AT,it[5],it[6],it[3],it[4],it[1],it[2],it[3],it[4]); }
function hlMap(){ const m=new Map(); pinned.forEach(i=>m.set(i,C_PIN)); if(hov) hov.items.forEach(i=>m.set(i,hov.color)); return m; }
function draw(){ if(!L) return; g.clearRect(0,0,cv.width,cv.height); g.drawImage(BG,0,0,cv.width,cv.height);
  for(let i=0;i<L.items.length;i++) if(alive[i]) drawItem(i);
  if($("rb-ov").checked){ for(let i=0;i<L.items.length;i++){ if(!alive[i]) continue; poly(i); g.fillStyle=free[i]?"rgba(40,200,70,.45)":"rgba(220,40,40,.33)"; g.fill(); } }
  const m=hlMap(); if(!m.size) return;
  g.fillStyle="rgba(12,16,32,.58)"; g.fillRect(0,0,cv.width,cv.height);
  const arr=[...m.keys()].sort((a,b)=>a-b);
  for(const i of arr){ g.globalAlpha=alive[i]?1:0.5; drawItem(i); g.globalAlpha=1; }
  for(const i of arr){ poly(i); g.lineWidth=2.6; g.strokeStyle=m.get(i); g.shadowColor=m.get(i); g.shadowBlur=10; g.stroke(); g.shadowBlur=0; }
}
function inside(px,py,p){ let c=false; for(let a=0,b=p.length-2;a<p.length;b=a,a+=2){ const yi=p[a+1], yj=p[b+1];
  if((yi>py)!==(yj>py) && px < (p[b]-p[a])*(py-yi)/(yj-yi)+p[a]) c=!c; } return c; }
function itemAt(x,y){ for(let i=L.items.length-1;i>=0;i--){ if(!alive[i]) continue; const it=L.items[i]; if(x<it[1]||y<it[2]||x>it[1]+it[3]||y>it[2]+it[4]) continue; if(inside(x,y,L.poly[i])) return i; } return -1; }
// ---------- danh sách ----------
function tile(it,box){ const c=document.createElement("canvas"); const sc=Math.min(box/it[3],box/it[4],1.6); const w=Math.max(1,Math.round(it[3]*sc)), h=Math.max(1,Math.round(it[4]*sc));
  c.width=w*2; c.height=h*2; c.style.width=w+"px"; c.style.height=h+"px"; c.getContext("2d").drawImage(AT,it[5],it[6],it[3],it[4],0,0,c.width,c.height); return c; }
function build(){ const O=L.orders, items=L.items, elB=$("rb-boxes"), elI=$("rb-items");
  byBox={}; items.forEach((it,i)=>{ const o=L.im?L.im[i][0]:-1; (byBox[o]=byBox[o]||[]).push(i); });
  assign={}; doneAt={}; stepOf={};
  for(let k=1;k<L.steps.length;k++) stepOf[L.steps[k][0]]=k;
  for(let k=0;k<L.steps.length;k++){ const s=L.steps[k][3], pv=k?L.steps[k-1][3]:null; for(const o of [s[0],s[2]]) if(o>=0 && !(o in assign)) assign[o]=k;
    if(pv) for(const o of [pv[0],pv[2]]) if(o>=0 && o!==s[0] && o!==s[2] && !(o in doneAt)) doneAt[o]=k; }
  const byT={}; items.forEach((it,i)=>{ (byT[it[0]]=byT[it[0]]||[]).push(i); });
  const firstO={}; O.forEach((o,k)=>{ if(!(o[0] in firstO)) firstO[o[0]]=k; });
  const types=Object.keys(byT).map(Number).sort((a,b)=>((firstO[a]??999)-(firstO[b]??999))||a-b);
  elB.innerHTML=`<h3 class="rpl-h">Box (đơn hàng) — ${O.length} box</h3><div class="rpl-note">Theo thứ tự trong file level. Xanh = đã xong · viền xanh dương = đang ở giỏ A / B · mờ = chờ (theo lượt đang xem). Rê chuột: sáng các món của box. Bấm: ghim.</div><div class="rpl-boxes"></div>`;
  elI.innerHTML=`<h3 class="rpl-h">Món trong level — ${items.filter((_,i)=>!L.im||L.im[i][0]>=0).length} món · ${types.length} topic</h3><div class="rpl-note">Chỉ món có box nhận (ở Tidy Room mọi món trong phòng đều thuộc một box). Nhóm theo topic (theo box gọi đầu tiên), trong nhóm theo thứ tự lớp (dưới → trên). Nhãn bên phải = trạng thái ở lượt đang xem. Rê chuột: sáng món. Bấm: ghim.</div><div class="rpl-types"></div>`;
  const bx=elB.querySelector(".rpl-boxes"); boxEls=[];
  O.forEach((o,k)=>{ const d=document.createElement("div"); d.className="rpl-box"; const ic=document.createElement("span"); ic.className="ic"; const ri=L.rep[o[0]]; if(ri!=null) ic.appendChild(tile(items[ri],30)); d.appendChild(ic);
    const s=document.createElement("div"); s.className="nm"; s.innerHTML=`<b>#${k+1}</b> ${esc(nm(o[0]))} <small>× ${o[1]}</small>`; d.appendChild(s);
    const cs=document.createElement("span"); cs.className="c"; d.appendChild(cs);
    d.onmouseenter=()=>setHov({kind:"box",k,items:byBox[k]||[],color:C_BOX}); d.onmouseleave=()=>setHov(null);
    d.onclick=()=>{ const its=byBox[k]||[]; const all=its.every(i=>pinned.has(i)); its.forEach(i=>all?pinned.delete(i):pinned.add(i)); draw(); update(); };
    bx.appendChild(d); boxEls.push({d,c:cs,n:o[1]}); });
  const tw=elI.querySelector(".rpl-types"); itEls=new Array(items.length); stEls=new Array(items.length);
  types.forEach(t=>{ const gdiv=document.createElement("div"); gdiv.className="rpl-type"; gdiv.dataset.name=nm(t).toLowerCase();
    const ords=O.map((o,k)=>o[0]===t?`#${k+1}×${o[1]}`:null).filter(Boolean);
    gdiv.innerHTML=`<div class="h"><b>${esc(nm(t))}</b> <span>loại ${t} · ${byT[t].length} món · box ${ords.join(", ")}</span></div><div class="g"></div>`;
    const gg=gdiv.querySelector(".g");
    byT[t].forEach(i=>{ const bo=L.im?L.im[i][0]:-1; if(bo<0) return; const k=stepOf[i], sp=k?L.steps[k]:null;
      const s=document.createElement("div"); s.className="rpl-it"; const ic=document.createElement("span"); ic.className="ic"; ic.appendChild(tile(items[i],40)); s.appendChild(ic);
      const tx=document.createElement("div"); tx.className="tx"; tx.innerHTML=`<b>#${i}</b> ${esc(nm(t))}<br><small>box #${bo+1} · lớp ${i}`+(sp?` · lượt ${k} → ${sp[1]<0?"khay":"giỏ "+"AB"[sp[1]]}`:"")+`</small>`; s.appendChild(tx);
      const st=document.createElement("span"); st.className="st"; s.appendChild(st); stEls[i]=st;
      s.onmouseenter=()=>setHov({kind:"item",i,items:[i],color:C_ITEM}); s.onmouseleave=()=>setHov(null);
      s.onclick=()=>{ pinned.has(i)?pinned.delete(i):pinned.add(i); draw(); update(); };
      gg.appendChild(s); itEls[i]=s; });
    tw.appendChild(gdiv); }); }
function update(){ if(!L||!alive) return; const st=L.steps[P][3], act={}; [0,1].forEach(b=>{ if(st[2*b]>=0) act[st[2*b]]={b,got:st[2*b+1]}; });
  const mx=Math.max(st[0],st[2]), all=mx<0&&P>0, hb=hov&&hov.kind==="box"?hov.k:(hov&&hov.kind==="item"&&L.im?L.im[hov.i][0]:-1);
  boxEls.forEach((e,k)=>{ let c,t; if(act[k]){ c="act"; t=`giỏ ${"AB"[act[k].b]} · ${act[k].got}/${e.n}`; } else if(all||k<mx){ c="done"; t=`✓ xong · ${e.n}/${e.n}`; } else { c="wait"; t=`chờ · cần ${e.n}`; }
    const its=byBox[k]||[]; if(its.length && its.every(i=>pinned.has(i))) c+=" pin"; if(k===hb) c+=" hl";
    e.d.className="rpl-box "+c; e.c.textContent=t; });
  const hs=new Set(hov?hov.items:[]), q=$("rb-st").value;
  for(let i=0;i<itEls.length;i++){ if(!itEls[i]) continue; const st2=itemState(i); let c="rpl-it "+st2; if(stEls[i].textContent!==ST_SHORT[st2]) stEls[i].textContent=ST_SHORT[st2]; if(pinned.has(i)) c+=" pin"; if(hs.has(i)) c+=hov.kind==="box"?" hlb":" hl"; if(q && st2!==q) c+=" off";
    if(itEls[i].className!==c) itEls[i].className=c; }
  document.querySelectorAll("#rb-items .rpl-type").forEach(gd=>{ const vis=[...gd.querySelectorAll(".rpl-it")].some(x=>!x.classList.contains("off"));
    const qn=$("rb-q").value.trim().toLowerCase(); gd.classList.toggle("off", !vis || (qn && !gd.dataset.name.includes(qn))); }); }
const ST_SHORT={free:"lấy được",cov:"bị che",tray:"trong khay",gone:"✓ đã vào box"};
function filter(){ update(); }
function setHov(h){ hov=h; draw(); update(); info(); }
function info(){ const el=$("rb-info"); if(!L) return;
  if(!hov){ el.innerHTML=`<span class="muted">Rê chuột vào box hoặc món (trong danh sách hoặc trên phòng) để xem chi tiết. Đang ghim ${pinned.size} món.</span>`; return; }
  if(hov.kind==="box"){ const k=hov.k, [t,c]=L.orders[k], its=byBox[k]||[];
    el.innerHTML=`<b>Box #${k+1}</b> · ${c} × ${esc(nm(t))} (loại ${t}) · nhận ở lượt ${assign[k]??"—"} · xong ở lượt ${doneAt[k]??"—"}<br>`+
      `Món: ${its.map(i=>`#${i}${itemState(i)==="gone"?"✓":itemState(i)==="free"?"":itemState(i)==="tray"?"(khay)":"(che)"}`).join(", ")}<br>`+
      `<span class="muted">Tại lượt ${P}: ${its.filter(i=>itemState(i)==="gone").length} đã vào box, ${its.filter(i=>itemState(i)==="free").length} lấy được ngay, ${its.filter(i=>itemState(i)==="cov").length} bị che, ${its.filter(i=>itemState(i)==="tray").length} trong khay.</span>`; return; }
  const i=hov.i, it=L.items[i], m=L.im?L.im[i]:null, k=stepOf[i], s=k?L.steps[k]:null;
  const tops=m&&m[5].length? m[5].map(([j,p,sh])=>`#${j} ${esc(nm(L.items[j][0]))} ${p}%${sh?"*":""}${alive[j]?"":" (đã lấy)"}`).join(", ") : "không có";
  el.innerHTML=`<b>Món #${i}</b> · ${esc(nm(it[0]))} (loại ${it[0]}) · lớp ${i}/${L.items.length-1}`+(m?` · box #${m[0]+1}`:"")+(m?` · toạ độ (${m[3]}, ${m[4]})`:"")+`<br>`+
    `Đầu level: ${L.free0.includes(i)?"lấy được ngay":"bị che"}`+(m?` · bị phủ ${m[1]}% · độ sâu ${m[2]}`:"")+`<br>`+
    `Bị đè bởi: ${tops}<br>`+(s?`Mô phỏng: lấy ở lượt ${k} → <span class="${s[1]<0?"k":""}">${s[1]<0?"khay (lượt kẹt)":"giỏ "+"AB"[s[1]]}</span>`:"")+
    `<br><span class="muted">Tại lượt ${P}: ${ST_TXT[itemState(i)]}. * = món đó đặt ≥ 50% diện tích của nó lên món này.</span>`; }
// ---------- sự kiện ----------
cv.addEventListener("mousemove",e=>{ if(!L) return; const r=cv.getBoundingClientRect(); const x=(e.clientX-r.left)*cv.width/r.width, y=(e.clientY-r.top)*cv.height/r.height;
  const i=itemAt(x,y); if(i<0){ if(hov&&hov.src==="cv") setHov(null); return; } if(hov&&hov.kind==="item"&&hov.i===i) return; setHov({kind:"item",i,items:[i],color:C_ITEM,src:"cv"}); });
cv.addEventListener("mouseleave",()=>{ if(hov&&hov.src==="cv") setHov(null); });
cv.addEventListener("click",()=>{ if(hov&&hov.kind==="item"){ const i=hov.i; pinned.has(i)?pinned.delete(i):pinned.add(i); draw(); update(); } });
$("rb-step").oninput=e=>setStep(+e.target.value);
$("rb-n").onchange=()=>load($("rb-n").value); $("rb-pl").onclick=()=>load(N-1); $("rb-nl").onclick=()=>load(N+1);
$("rb-ov").onchange=draw; $("rb-q").oninput=update; $("rb-st").onchange=update; $("rb-unpin").onclick=()=>{ pinned=new Set(); draw(); update(); info(); };
// #bl3 (level), #bl3s120 (lượt), #bl3h55 (rê vào món 55), #bl3x4 (rê vào box 5)
function start(){ if(started) return; started=true; const hm=location.hash.match(/^#[mb]?l(\d+)(?:s(\d+))?(?:h(\d+))?(?:x(\d+))?/)||[];
  load(hm[1]?+hm[1]:(window.RP_CUR||3)).then(()=>{ if(hm[2]) setStep(+hm[2]); if(hm[3]) setHov({kind:"item",i:+hm[3],items:[+hm[3]],color:C_ITEM});
    if(hm[4]) setHov({kind:"box",k:+hm[4],items:byBox[+hm[4]]||[],color:C_BOX}); }); }
document.addEventListener("rp-tab",e=>{ if(e.detail!=="c") return; if(!started) start(); else if(window.RP_CUR && window.RP_CUR!==N) load(window.RP_CUR); else history.replaceState(null,"","#bl"+N); });
if(isOn()) start();
})();
