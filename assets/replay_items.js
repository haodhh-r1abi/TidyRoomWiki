window.RBEXPORT=(function(){
// Xuất dữ liệu một level (CSV / JSON / XML) từ dữ liệu replay đã tải: L = window.RP[n], P = lượt đang xem, sel = trường được chọn.
const SPEC=[
 ["level","Thông tin level",[["title","Phòng",["title"]],["background","Ảnh nền",["background"]],["background_size","Kích thước nền",["background_size"]],
   ["difficulty","Độ khó",["difficulty"]],["time_limit","Thời gian",["time_limit"]],["counts","Số box / món / topic",["counts"]],
   ["simulation","Mô phỏng (lượt, kẹt, khay)",["simulation"]],["view_step","Lượt đang xem",["view_step"]],["notes","Ghi chú hệ toạ độ / nguồn",["coordinates","source"]]]],
 ["box","Box",[["topic","Topic",["type","topic"]],["count","Số cần",["count"]],["call_no","Lần gọi topic",["call_no"]],["gap","Cách lần gọi trước",["gap_from_previous"]],
   ["steps","Lượt nhận / xong",["assign_step","done_step"]],["items","Danh sách món",["items"]]]],
 ["item","Món",[["id","Id sprite",["id"]],["topic","Topic",["type","topic"]],["xy","X / Y",["x","y"]],["scale","ScaleX / ScaleY",["scale_x","scale_y"]],["angle","Góc",["angle"]],
   ["bbox","Khung W×H",["bbox_w","bbox_h"]],["area","Diện tích",["area"]],["layer","Lớp",["layer","layer_norm"]],["box","Thuộc box",["box"]],
   ["free","Lấy được lúc đầu",["free_at_start"]],["cover","% bị phủ",["cover_pct_start"]],["depth","Độ sâu",["depth"]],["covered_by","Bị món nào đè",["covered_by"]],
   ["sim","Lượt lấy + đích",["sim_step","sim_dest"]],["state","Trạng thái ở lượt đang xem",["state_at_view"]]]],
 ["topic","Topic (tổng hợp)",[["items","Số món",["items"]],["boxes","Box gọi topic",["boxes"]]]]];
function allSel(){ const o={}; SPEC.forEach(([g,,fs])=>o[g]=fs.map(f=>f[0])); return o; }
function trayAt(L,p){ let tr=[]; for(let k=1;k<=p;k++){ const s=L.steps[k]; if(s[1]<0) tr.push(s[0]);
    const tg={}, hv={}; s[4].forEach(t=>tg[t]=(tg[t]||0)+1); tr.forEach(i=>{ const t=L.items[i][0]; hv[t]=(hv[t]||0)+1; });
    const ex={}; for(const t in hv) ex[t]=hv[t]-(tg[t]||0); tr=tr.filter(i=>{ const t=L.items[i][0]; if(ex[t]>0){ ex[t]--; return false; } return true; }); }
  return new Set(tr); }
function stateAt(L,p){ const n=L.items.length, alive=new Uint8Array(n).fill(1), free=new Uint8Array(n); L.free0.forEach(i=>free[i]=1);
  for(let k=1;k<=p;k++){ const s=L.steps[k]; alive[s[0]]=0; s[2].forEach(i=>free[i]=1); } const tr=trayAt(L,p);
  return i=>alive[i]?(free[i]?"free":"covered"):(tr.has(i)?"tray":"in_box"); }
function build(L,P){
  const nm=t=>L.names[t]||String(t), N=L.items.length, S=L.steps.length-1, st=stateAt(L,P);
  const stepOf={}, destOf={}; for(let k=1;k<=S;k++){ stepOf[L.steps[k][0]]=k; destOf[L.steps[k][0]]=L.steps[k][1]; }
  const assign={}, done={}; for(let k=0;k<=S;k++){ const s=L.steps[k][3], pv=k?L.steps[k-1][3]:null;
    for(const o of [s[0],s[2]]) if(o>=0&&!(o in assign)) assign[o]=k;
    if(pv) for(const o of [pv[0],pv[2]]) if(o>=0&&o!==s[0]&&o!==s[2]&&!(o in done)) done[o]=k; }
  const byBox={}; for(let i=0;i<N;i++){ const o=L.im?L.im[i][0]:-1; (byBox[o]=byBox[o]||[]).push(i); }
  const calls={}, last={};
  const boxes=L.orders.map((o,k)=>{ const t=o[0]; calls[t]=(calls[t]||0)+1; const gap=(t in last)?k-last[t]:null; last[t]=k;
    return {box:k+1,type:t,topic:nm(t),count:o[1],call_no:calls[t],gap_from_previous:gap,assign_step:assign[k]??null,done_step:done[k]??null,items:(byBox[k]||[])}; });
  const items=L.items.map((it,i)=>{ const m=L.im?L.im[i]:null, r=L.raw?L.raw[i]:null;
    return {index:i,id:r?r[0]:null,type:it[0],topic:nm(it[0]),x:m?m[3]:null,y:m?m[4]:null,scale_x:r?r[1]:null,scale_y:r?r[2]:null,angle:r?r[3]:null,
      bbox_w:r?r[4]:null,bbox_h:r?r[5]:null,area:r?r[6]:null,layer:i,layer_norm:+(N>1?i/(N-1):0).toFixed(3),box:m?m[0]+1:null,
      free_at_start:L.free0.includes(i),cover_pct_start:m?m[1]:null,depth:m?m[2]:null,
      covered_by:m?m[5].map(([j,p,s])=>({index:j,cover_pct:p,share50:!!s})):[],
      sim_step:stepOf[i]??null,sim_dest:destOf[i]==null?null:(destOf[i]<0?"tray":"basket_"+"AB"[destOf[i]]),state_at_view:st(i)}; });
  const types={}; L.items.forEach((it,i)=>{ (types[it[0]]=types[it[0]]||[]).push(i); });
  const topics=Object.keys(types).map(Number).map(t=>({type:t,topic:nm(t),items:types[t].length,boxes:boxes.filter(b=>b.type===t).map(b=>b.box)}));
  const digs=[]; let trayMax=0; for(let k=1;k<=S;k++){ if(L.steps[k][1]<0) digs.push(k); trayMax=Math.max(trayMax,L.steps[k][4].length); }
  return {game:"Tidy Room",build:"86",level:L.level,title:L.title,background:L.bg??null,background_size:L.bgsize??null,difficulty:L.difficulty,time_limit:L.time,
    counts:{boxes:L.orders.length,items:N,topics:topics.length},simulation:{taps:S,stuck_digs:digs.length,dig_steps:digs,tray_max:trayMax},view_step:P,
    coordinates:"px ảnh nền, gốc ở tâm ảnh nền, X sang phải, Y lên trên; layer 0 = vẽ đầu tiên / dưới cùng; bbox / area theo đa giác hit-test",
    source:"assets/Levels/level_*.bytes (TRLV) + Resources/RoomItemShapes.json; mô phỏng tools/tr_levelsim.py (suy luận)",topics,boxes,items}; }
function pick(o,sel){ const res={game:o.game,build:o.build,level:o.level}; const G={}; SPEC.forEach(([g,,fs])=>G[g]=fs);
  const take=(src,dst,g)=>{ G[g].forEach(([k,,outs])=>{ if(sel[g]&&sel[g].includes(k)) outs.forEach(x=>dst[x]=src[x]); }); return dst; };
  take(o,res,"level");
  if(sel.box&&sel.box.length) res.boxes=o.boxes.map(b=>take(b,{box:b.box},"box"));
  if(sel.item&&sel.item.length) res.items=o.items.map(it=>take(it,{index:it.index},"item"));
  if(sel.topic&&sel.topic.length) res.topics=o.topics.map(t=>take(t,{type:t.type,topic:t.topic},"topic"));
  return res; }
const LISTS=["boxes","items","topics"];
function csvCell(v){ if(v==null) return ""; if(Array.isArray(v)) v=v.join(" "); v=String(v); return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
const covStr=c=>c.map(x=>`${x.index}:${x.cover_pct}${x.share50?"*":""}`).join(" ");
function toCSV(o){ const out=[], row=a=>out.push(a.map(csvCell).join(","));
  row(["# level"]); for(const k in o){ if(LISTS.includes(k)) continue; const v=o[k];
    if(v&&typeof v==="object"&&!Array.isArray(v)) for(const kk in v) row([k+"."+kk,v[kk]]); else row([k,Array.isArray(v)?v.join("x"):v]); }
  for(const k of LISTS){ if(!o[k]||!o[k].length) continue; out.push(""); row(["# "+k]); const h=Object.keys(o[k][0]); row(h);
    o[k].forEach(r=>row(h.map(c=>c==="covered_by"?covStr(r[c]):r[c]))); }
  return "\ufeff"+out.join("\r\n")+"\r\n"; }
function xe(v){ return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function attrs(o,skip){ return Object.keys(o).filter(k=>!skip.includes(k)&&o[k]!=null&&typeof o[k]!=="object"||Array.isArray(o[k])&&!skip.includes(k))
  .map(k=>` ${k}="${xe(Array.isArray(o[k])?o[k].join(" "):o[k])}"`).join(""); }
function toXML(o){ const out=['<?xml version="1.0" encoding="UTF-8"?>'];
  const lv={}; for(const k in o) if(!LISTS.includes(k)&&!["coordinates","source"].includes(k)&&!(o[k]&&typeof o[k]==="object"&&!Array.isArray(o[k]))) lv[k]=Array.isArray(o[k])?o[k].join("x"):o[k];
  out.push(`<level${attrs(lv,[])}>`);
  for(const k of ["coordinates","source"]) if(o[k]!=null) out.push(`  <${k}>${xe(o[k])}</${k}>`);
  for(const k in o) if(!LISTS.includes(k)&&o[k]&&typeof o[k]==="object"&&!Array.isArray(o[k])) out.push(`  <${k}${attrs(o[k],[])}/>`);
  const tag={boxes:"box",items:"item",topics:"topic"};
  for(const k of LISTS){ if(!o[k]) continue; out.push(`  <${k} count="${o[k].length}">`);
    o[k].forEach(r=>{ const a=attrs(r,["covered_by"]); if(!(r.covered_by&&r.covered_by.length)){ out.push(`    <${tag[k]}${a}/>`); return; }
      out.push(`    <${tag[k]}${a}>`); r.covered_by.forEach(c=>out.push(`      <covered_by index="${c.index}" cover_pct="${c.cover_pct}" share50="${c.share50}"/>`)); out.push(`    </${tag[k]}>`); });
    out.push(`  </${k}>`); }
  out.push("</level>"); return out.join("\n")+"\n"; }
function download(name,mime,text){ const b=new Blob([text],{type:mime}), a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download=name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000); }
function save(L,P,fmt,sel){ const o=pick(build(L,P),sel||allSel()), base=`tidyroom_level_${String(L.level).padStart(3,"0")}`;
  if(fmt==="json") download(base+".json","application/json;charset=utf-8",JSON.stringify(o,null,1));
  else if(fmt==="xml") download(base+".xml","application/xml;charset=utf-8",toXML(o));
  else download(base+".csv","text/csv;charset=utf-8",toCSV(o)); }
return {SPEC,allSel,build,pick,toCSV,toXML,save};
})();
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
// ---------- bảng chọn trường xuất ----------
const EX=window.RBEXPORT, EXKEY="tidyroom-export-fields";
let exSel=(()=>{ try{ const v=JSON.parse(localStorage.getItem(EXKEY)); if(v&&typeof v==="object") return v; }catch(e){} return EX.allSel(); })();
function exRender(){ const pnl=$("rb-exppanel");
  pnl.innerHTML=EX.SPEC.map(([g,lab,fs])=>{ const on=exSel[g]||[]; const all=fs.every(f=>on.includes(f[0])), some=fs.some(f=>on.includes(f[0]));
    return `<fieldset><legend><label><input type="checkbox" data-g="${g}" class="grp"${all?" checked":""}${!all&&some?" data-mixed=1":""}> ${esc(lab)}</label></legend><div class="fs">`+
      fs.map(([k,l])=>`<label><input type="checkbox" data-g="${g}" data-k="${k}"${on.includes(k)?" checked":""}> ${esc(l)}</label>`).join("")+`</div></fieldset>`; }).join("")+
    `<div class="act"><span>Tải về:</span><button data-fmt="csv">CSV</button><button data-fmt="json">JSON</button><button data-fmt="xml">XML</button>`+
    `<a data-all="1">chọn tất cả</a><a data-all="0">bỏ hết</a><span class="muted">Luôn có số level, số box, index món. Trạng thái theo lượt đang xem.</span></div>`;
  pnl.querySelectorAll("input.grp").forEach(c=>{ if(c.dataset.mixed) c.indeterminate=true; });
  pnl.querySelectorAll("input").forEach(c=>c.onchange=()=>{ const g=c.dataset.g, fs=EX.SPEC.find(x=>x[0]===g)[2].map(f=>f[0]);
    if(c.classList.contains("grp")) exSel[g]=c.checked?fs.slice():[];
    else { const set=new Set(exSel[g]||[]); c.checked?set.add(c.dataset.k):set.delete(c.dataset.k); exSel[g]=fs.filter(k=>set.has(k)); }
    try{ localStorage.setItem(EXKEY,JSON.stringify(exSel)); }catch(e){} exRender(); });
  pnl.querySelectorAll("a[data-all]").forEach(a=>a.onclick=()=>{ exSel=a.dataset.all==="1"?EX.allSel():{level:[],box:[],item:[],topic:[]};
    try{ localStorage.setItem(EXKEY,JSON.stringify(exSel)); }catch(e){} exRender(); });
  pnl.querySelectorAll("button[data-fmt]").forEach(b=>b.onclick=()=>{ if(L) EX.save(L,P,b.dataset.fmt,exSel); }); }
$("rb-expbtn").onclick=e=>{ e.stopPropagation(); const pnl=$("rb-exppanel"); if(pnl.hidden) exRender(); pnl.hidden=!pnl.hidden; };
document.addEventListener("click",e=>{ const pnl=$("rb-exppanel"); if(!pnl.hidden && !pnl.contains(e.target) && e.target.id!=="rb-expbtn") pnl.hidden=true; });
$("rb-ov").onchange=draw; $("rb-q").oninput=update; $("rb-st").onchange=update; $("rb-unpin").onclick=()=>{ pinned=new Set(); draw(); update(); info(); };
// #bl3 (level), #bl3s120 (lượt), #bl3h55 (rê vào món 55), #bl3x4 (rê vào box 5), thêm e ở cuối = mở bảng xuất
function start(){ if(started) return; started=true; const h0=location.hash; const hm=location.hash.match(/^#[mb]?l(\d+)(?:s(\d+))?(?:h(\d+))?(?:x(\d+))?/)||[];
  load(hm[1]?+hm[1]:(window.RP_CUR||3)).then(()=>{ if(hm[2]) setStep(+hm[2]); if(hm[3]) setHov({kind:"item",i:+hm[3],items:[+hm[3]],color:C_ITEM});
    if(hm[4]) setHov({kind:"box",k:+hm[4],items:byBox[+hm[4]]||[],color:C_BOX}); if(/e$/.test(h0)){ exRender(); $("rb-exppanel").hidden=false; } }); }
document.addEventListener("rp-tab",e=>{ if(e.detail!=="c") return; if(!started) start(); else if(window.RP_CUR && window.RP_CUR!==N) load(window.RP_CUR); else history.replaceState(null,"","#bl"+N); });
if(isOn()) start();
})();
