(function(){
const D = window.LVB; if(!D) return;
const root = window.SITE_ROOT || "../";
const $ = id => document.getElementById(id);
const esc = s => String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const K = D.cols.map(c=>c[0]), H = {}, KIND = {}, GRP = {}, DESC = {};
D.cols.forEach(c=>{ H[c[0]]=c[1]; GRP[c[0]]=c[2]; DESC[c[0]]=c[3]; KIND[c[0]]=c[4]; });
const ROWS = D.rows.map(a=>{ const o={}; K.forEach((k,i)=>o[k]=a[i]); return o; });
const BY = {}; ROWS.forEach(r=>BY[r.level]=r);
const C = {blue:"#3b5fc0", gold:"#e0a72f", green:"#2a9d6f", red:"#d1495b", purple:"#7b5cd6", grey:"#9aa3b5", teal:"#1f9fb4", orange:"#e8862e"};
const DC = {"Normal":"#3b5fc0","Hard":"#e8862e","Super Hard":"#d1495b"};
const fmtv = (v,k) => { if(v==null||v==="") return ""; if(typeof v!=="number") return v; const t=KIND[k];
  const s = t==="f2"? v.toFixed(2) : (t==="f1"||t==="p")? v.toFixed(1) : String(Math.round(v)); return s.replace(".",",")+(t==="p"?"%":""); };
let A=1, B=200, DF="", SEL=3, COV=false;
// ---------- charts ----------
const SVGNS="http://www.w3.org/2000/svg";
function el(tag, attrs, parent){ const e=document.createElementNS(SVGNS,tag); for(const k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e; }
function niceMax(v){ if(v<=0) return 1; const p=Math.pow(10,Math.floor(Math.log10(v))); const m=v/p; return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p; }
function legend(box, items){ const d=document.createElement("div"); d.className="lb-leg"; d.innerHTML=items.map(([n,c])=>`<span><i style="background:${c}"></i>${esc(n)}</span>`).join(""); box.appendChild(d); }
function tipFor(box){ let t=box.parentNode.querySelector(".lb-tip"); if(!t){ t=document.createElement("div"); t.className="lb-tip"; t.hidden=true; box.parentNode.appendChild(t); } return t; }
// opt: {xs, series:[{name,color,colors,vals,type:'bar'|'line'|'dot',stack,width,right}], yMax, tip(i), click(i), h, w, yMax2}
function chart(id, opt){
  const box=$(id); box.innerHTML=""; const Wd=opt.w||760, H=opt.h||230, L=42, R=opt.yMax2?40:12, T=16, Bt=24, pw=Wd-L-R, ph=H-T-Bt;
  const svg=el("svg",{viewBox:`0 0 ${Wd} ${H}`, role:"img"}, box); const n=opt.xs.length;
  const mx = (filter)=>{ let m=0; const stk=new Array(n).fill(0); opt.series.filter(filter).forEach(s=>s.vals.forEach((v,i)=>{ if(v==null) return; if(s.stack){ stk[i]+=v; m=Math.max(m,stk[i]); } else m=Math.max(m,v); })); return niceMax(m*1.05); };
  const ymax=opt.yMax!=null?opt.yMax:mx(s=>!s.right), ymax2=opt.yMax2||1;
  const y=(v,r)=>T+ph-v/(r?ymax2:ymax)*ph, bw=pw/Math.max(1,n), x=i=>L+bw*(i+.5);
  for(let k=0;k<=4;k++){ const v=ymax*k/4, yy=y(v); el("line",{x1:L,x2:Wd-R,y1:yy,y2:yy,stroke:"#e7eaf2"},svg);
    el("text",{x:L-6,y:yy+4,"text-anchor":"end"},svg).textContent=(Math.round(v*10)/10).toLocaleString("vi-VN");
    if(opt.yMax2) el("text",{x:Wd-R+4,y:yy+4},svg).textContent=(Math.round(ymax2*k/4*10)/10).toLocaleString("vi-VN"); }
  const step=Math.max(1,Math.ceil(n/12/5)*5); for(let i=0;i<n;i++){ if(n<=30 || opt.xs[i]%step===0 || i===0){ el("text",{x:x(i),y:H-7,"text-anchor":"middle"},svg).textContent=opt.xs[i]; } }
  el("line",{x1:L,x2:Wd-R,y1:T+ph,y2:T+ph,stroke:"#b8bfcf"},svg);
  const base=new Array(n).fill(0);
  opt.series.forEach(s=>{
    if(s.type==="bar"){ const g=el("g",{fill:s.color},svg);
      s.vals.forEach((v,i)=>{ if(!v) return; const y0=s.stack?base[i]:0; const top=y(y0+v,s.right), bot=y(y0,s.right); const xx=L+bw*i+(bw>3?bw*.12:0), ww=Math.max(.6,bw>3?bw*.76:bw);
        const r=el("rect",{x:xx,y:top,width:ww,height:Math.max(0,bot-top)},g); if(s.colors) r.setAttribute("fill",s.colors[i]); if(s.stack) base[i]+=v; }); }
    else if(s.type==="line"){ const pts=s.vals.map((v,i)=>v==null?null:`${x(i).toFixed(1)},${y(v,s.right).toFixed(1)}`).filter(Boolean).join(" ");
      el("polyline",{points:pts,fill:"none",stroke:s.color,"stroke-width":s.width||1.5,"stroke-linejoin":"round",opacity:s.opacity||1},svg); }
    else if(s.type==="dot"){ const g=el("g",{fill:s.color},svg); const r=n>150?2.3:3;
      s.vals.forEach((v,i)=>{ if(v!=null){ const c=el("circle",{cx:x(i).toFixed(1),cy:y(v,s.right).toFixed(1),r},g); if(s.colors) c.setAttribute("fill",s.colors[i]); } }); }
  });
  const cur=el("line",{x1:0,x2:0,y1:T,y2:T+ph,stroke:"#1e2433","stroke-dasharray":"3 3",visibility:"hidden"},svg);
  legend(box, opt.series.filter(s=>s.name).map(s=>[s.name,s.color]));
  const idx = e => { const r=svg.getBoundingClientRect(); const sx=(e.clientX-r.left)*Wd/r.width; return Math.floor((sx-L)/bw); };
  if(opt.tip){ const tip=tipFor(box);
    svg.addEventListener("mousemove",e=>{ const i=idx(e); if(i<0||i>=n){ tip.hidden=true; cur.setAttribute("visibility","hidden"); return; }
      cur.setAttribute("x1",x(i)); cur.setAttribute("x2",x(i)); cur.setAttribute("visibility","visible");
      tip.innerHTML=opt.tip(i); tip.hidden=false; const pr=box.parentNode.getBoundingClientRect(); let lx=e.clientX-pr.left+14; if(lx+tip.offsetWidth>pr.width) lx=e.clientX-pr.left-tip.offsetWidth-14; tip.style.left=Math.max(0,lx)+"px"; tip.style.top=(e.clientY-pr.top+10)+"px"; });
    svg.addEventListener("mouseleave",()=>{ tip.hidden=true; cur.setAttribute("visibility","hidden"); }); }
  if(opt.click) svg.addEventListener("click",e=>{ const i=idx(e); if(i>=0&&i<n) opt.click(i); });
}
const tipLv = r => `<b>Level ${r.level}</b> · ${esc(r.title)} · ${r.difficulty}<br>${r.items} món · ${r.orders} đơn · ${r.types} loại · ${r.time_s} giây<br>`+
  `Lấy được lúc đầu ${fmtv(r.free0_pct,"free0_pct")} · phủ ≥ 50%: ${fmtv(r.buried_pct,"buried_pct")} · ${fmtv(r.layers,"layers")} lớp<br>`+
  `Lấy được : món cần ${fmtv(r.search_free,"search_free")} · món còn : đúng loại ${fmtv(r.dr_mean,"dr_mean")}<br>`+
  `Đơn thiếu ${r.ord_short} · lượt kẹt ${r.sim_stuck} · khay max ${r.sim_tray_max} · ước lượng ${r.est}`;
function view(){ return ROWS.filter(r=>r.level>=A&&r.level<=B&&(!DF||r.difficulty===DF)); }
function drawCharts(){
  const S=view(), xs=S.map(r=>r.level), tip=i=>tipLv(S[i]), click=i=>select(S[i].level), dcol=S.map(r=>DC[r.difficulty]);
  chart("ch-size",{xs,tip,click,series:[{name:"Món",color:"#c9d3ee",type:"bar",vals:S.map(r=>r.items)},{name:"Đơn",color:C.blue,type:"line",width:2,vals:S.map(r=>r.orders)},{name:"Loại đồ",color:C.green,type:"line",width:2,vals:S.map(r=>r.types)}]});
  chart("ch-cover",{xs,tip,click,yMax:100,series:[{name:"% món lấy được lúc đầu",color:C.green,type:"line",width:2,vals:S.map(r=>r.free0_pct)},{name:"% món bị phủ ≥ 50%",color:C.red,type:"line",width:2,vals:S.map(r=>r.buried_pct)}]});
  chart("ch-search",{xs,tip,click,series:[{name:"Món còn : món đúng loại",color:C.grey,type:"line",width:1.5,vals:S.map(r=>r.dr_mean)},{name:"Món lấy được : món cần lấy được",color:C.purple,type:"line",width:2,vals:S.map(r=>r.search_free)}]});
  chart("ch-sim",{xs,tip,click,yMax2:6,series:[{name:"Lượt kẹt (cột, màu theo độ khó)",color:C.blue,colors:dcol,type:"bar",vals:S.map(r=>r.sim_stuck)},{name:"Khay đầy nhất (trục phải)",color:C.gold,type:"line",width:1.8,right:1,vals:S.map(r=>r.sim_tray_max)}]});
  const ma=S.map((r,i)=>{ const w=S.slice(Math.max(0,i-9),i+1); return w.reduce((a,q)=>a+q.est,0)/w.length; });
  chart("ch-est",{xs,tip,click,w:1400,h:290,yMax:100,series:[{name:"Từng level (màu theo độ khó)",color:"#9db0e6",colors:dcol,type:"dot",vals:S.map(r=>r.est)},{name:"Trung bình trượt 10 level",color:C.red,type:"line",width:2.5,vals:ma}]});
  const avg=k=>S.reduce((a,r)=>a+(r[k]||0),0)/Math.max(1,S.length), f1=v=>v.toFixed(1).replace(".",",");
  $("lb-kpi").innerHTML=[[S.length,"level đang xem"],[f1(avg("items")),"món TB"],[f1(avg("free0_pct"))+"%","món lấy được lúc đầu"],[f1(avg("layers")),"lớp chồng TB"],
    [f1(avg("ord_short")),"đơn thiếu món lấy được"],[f1(avg("search_free")),"lấy được : món cần"],[f1(avg("sim_stuck")),"lượt kẹt (mô phỏng)"],[S.filter(r=>r.sim_pass!=="Có").length,"level đầy khay 5 ô"],[f1(avg("est")),"ước lượng TB"]]
    .map(([v,t])=>`<div><b>${v}</b><span>${t}</span></div>`).join("");
}
// ---------- detail ----------
function select(n){ n=Math.max(1,Math.min(200,+n||1)); SEL=n; $("lv-n").value=n; const r=BY[n]; if(!r) return;
  $("lv-img").src=`${root}assets/img/rooms/l${String(n).padStart(3,"0")}${COV?"_c":""}.jpg`;
  $("lv-full").href=`${root}level_previews/full/level_${String(n).padStart(3,"0")}.jpg`; $("lv-covfull").href=`${root}level_previews/cover/level_${String(n).padStart(3,"0")}.jpg`; $("lv-replay").href=`${root}appendix/replay.html#l${n}`;
  $("lv-title").innerHTML=`${esc(r.title)} · <span class="${r.difficulty==="Hard"?"lb-d1":r.difficulty==="Super Hard"?"lb-d2":""}">${r.difficulty}</span>`+(r.milestone?` · <span class="muted">${esc(r.milestone)}</span>`:"");
  $("lv-kpi").innerHTML=[["items","món"],["orders","đơn"],["types","loại đồ"],["time_s","giây"],["free0","lấy được lúc đầu"],["buried_pct","bị phủ ≥ 50%"],["layers","lớp chồng TB"],
    ["ord_short","đơn thiếu món"],["search_free","lấy được : món cần"],["sim_stuck","lượt kẹt"],["sim_tray_max","khay đầy nhất"],["est","ước lượng"]]
    .map(([k,t])=>`<div><b>${fmtv(r[k],k)}</b><span>${t}</span></div>`).join("");
  const O=D.orders[n]||[], xs=O.map((_,i)=>i+1);
  const col=O.map(o=>o[2]>=o[1]?C.green:(o[2]===0?C.red:C.orange));
  chart("ch-orders",{xs,h:210,series:[{name:"Số món cần",color:C.green,colors:col,type:"bar",vals:O.map(o=>o[1])},{name:"Món đúng loại lấy được lúc nhận",color:"#1e2433",type:"line",width:1.5,vals:O.map(o=>o[2])}],
    tip:i=>{ const o=O[i]; return `<b>Đơn ${i+1}</b>: ${o[1]} × ${esc(D.names[o[0]]||("loại "+o[0]))} (lần gọi ${o[6]})<br>Đúng loại: còn ${o[3]}, lấy được ${o[2]}<br>Cả phòng: còn ${o[5]}, lấy được ${o[4]}`; }});
  let gp=""; const rows=K.filter(k=>k!=="level").map(k=>{ const g=GRP[k]!==gp?`<tr class="grp"><td colspan="2">${esc(GRP[k])}</td></tr>`:""; gp=GRP[k];
    return g+`<tr><td style="white-space:normal">${esc(H[k])}<div class="lv-desc">${esc(DESC[k])}</div></td><td class="n">${esc(fmtv(r[k],k))}</td></tr>`; }).join("");
  $("lv-all").innerHTML=`<table><thead><tr><th>Chỉ số (68 cột của levelbook.tsv)</th><th>Giá trị</th></tr></thead><tbody>${rows}</tbody></table>`;
  document.querySelectorAll("#lb-levels tr[data-l]").forEach(tr=>tr.classList.toggle("sel",+tr.dataset.l===n));
}
// ---------- table ----------
const GROUPS=[...new Set(D.cols.map(c=>c[2]))], ON=new Set(["Định danh","Đơn hàng","Che phủ","Tìm kiếm","Mô phỏng","Tổng hợp"]);
const HIDE=new Set(["background","bg_first","loop_levels","milestone","coin","batch"]);
let sortK="level", dir=1, LIM=200;
const estCell = v => `<span class="lb-est" style="background:hsl(${Math.round(130-1.3*v)},62%,${v>60?42:46}%)">${v}</span>`;
function drawTable(){ const q=$("lb-filter").value.trim(); let S=view();
  if(/^=\d+$/.test(q)) S=ROWS.filter(r=>r.level===+q.slice(1)); else if(q){ const v=q.toLowerCase(); S=S.filter(r=>[r.level,r.title,r.background,r.difficulty,r.milestone].join(" ").toLowerCase().includes(v)); }
  S=S.slice().sort((a,b)=>{ const x=a[sortK], y=b[sortK]; return (typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y),"vi",{numeric:true}))*dir; });
  const cols=K.filter(k=>k==="level"||k==="title"||k==="difficulty"||(ON.has(GRP[k])&&!HIDE.has(k)));
  $("lb-levels").innerHTML=`<table><thead><tr><th>Ảnh</th>${cols.map(k=>`<th data-k="${k}" class="${sortK===k?(dir>0?"asc":"desc"):""}" title="${esc(DESC[k])}">${esc(H[k])}</th>`).join("")}</tr></thead><tbody>`+
    S.map(r=>`<tr data-l="${r.level}"${r.level===SEL?' class="sel"':""}><td><img loading="lazy" src="${root}assets/img/rooms/l${String(r.level).padStart(3,"0")}_t.jpg" alt=""></td>${cols.map(k=>{ const v=r[k];
      if(k==="est") return `<td class="n">${estCell(v)}</td>`; if(k==="difficulty") return `<td class="${v==="Hard"?"lb-d1":v==="Super Hard"?"lb-d2":""}">${v}</td>`;
      return `<td${typeof v==="number"?' class="n"':""}>${esc(fmtv(v,k))}</td>`; }).join("")}</tr>`).join("")+`</tbody></table>`;
  $("lb-count").textContent=`${S.length} level`;
  $("lb-levels").querySelectorAll("th[data-k]").forEach(th=>th.onclick=()=>{ const k=th.dataset.k; dir=sortK===k?-dir:(KIND[k]==="s"?1:-1); sortK=k; drawTable(); });
  $("lb-levels").querySelectorAll("tr[data-l]").forEach(tr=>tr.onclick=()=>{ select(+tr.dataset.l); $("chi-tiet").scrollIntoView({behavior:"smooth"}); });
}
function drawGrid(){ $("lv-grid").innerHTML=view().map(r=>`<figure data-l="${r.level}"><img loading="lazy" src="${root}assets/img/rooms/l${String(r.level).padStart(3,"0")}_t.jpg" alt=""><figcaption><b>${r.level}</b> ${esc(r.title)}<br><span class="${r.difficulty==="Hard"?"lb-d1":r.difficulty==="Super Hard"?"lb-d2":""}">${r.difficulty}</span> <span>· ${r.items} món · ước lượng ${r.est}</span></figcaption></figure>`).join("");
  $("lv-grid").querySelectorAll("figure").forEach(f=>f.onclick=()=>{ select(+f.dataset.l); $("chi-tiet").scrollIntoView({behavior:"smooth"}); }); }
function update(){ A=Math.max(1,Math.min(200,+$("lb-from").value||1)); B=Math.max(A,Math.min(200,+$("lb-to").value||200)); $("lb-from").value=A; $("lb-to").value=B; DF=$("lb-diff").value;
  document.querySelectorAll("#lb-quick button").forEach(b=>b.classList.toggle("on", b.dataset.r===A+"-"+B)); drawCharts(); drawTable(); drawGrid(); }
$("lb-quick").innerHTML=[[1,200],[1,30],[3,100],[101,200],[151,200]].map(([a,b])=>`<button data-r="${a}-${b}">${a}–${b}</button>`).join(" ");
$("lb-quick").querySelectorAll("button").forEach(b=>b.onclick=()=>{ const [a,c]=b.dataset.r.split("-"); $("lb-from").value=a; $("lb-to").value=c; update(); });
$("lb-groups").innerHTML='<span class="muted">Nhóm cột:</span> '+GROUPS.map(g=>`<label class="g"><input type="checkbox" data-g="${esc(g)}"${ON.has(g)?" checked":""}>${esc(g)}</label>`).join("");
$("lb-groups").querySelectorAll("input").forEach(i=>i.onchange=()=>{ i.checked?ON.add(i.dataset.g):ON.delete(i.dataset.g); drawTable(); });
$("lb-from").onchange=update; $("lb-to").onchange=update; $("lb-diff").onchange=update; $("lb-filter").oninput=drawTable;
$("lv-n").onchange=()=>select($("lv-n").value); $("lv-prev").onclick=()=>select(SEL-1); $("lv-next").onclick=()=>select(SEL+1);
$("lv-cov").onchange=()=>{ COV=$("lv-cov").checked; select(SEL); };
update(); select(SEL);
})();
