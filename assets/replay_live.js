(function(){
const META=window.RPMETA||[]; if(!document.getElementById("rl")) return;
const root=window.SITE_ROOT||"../";
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(3,"0");
const cv=$("rl-cv"), g=cv.getContext("2d");
// bố cục màn (px canvas): thanh trên, phòng, hàng giỏ, khay
const CW=640, TOP=70, RH=720, BY=TOP+RH+16, BH=150, TY=BY+BH+22, TG=8, TW=(CW-32-TG*6)/7, TS=TW, CH=TY+TS+26;
const BX=[16,226,436], BW=188;
cv.width=CW; cv.height=CH;
let L=null,N=0,BG=null,AT=null,S=0,P=0,alive=null,free=null,playing=false,raf=null,phi=0,t0=0,loadingN=0,RS=1,OX=0,OY=TOP;
function loadScript(src){ return new Promise((ok,ko)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=ko; document.head.appendChild(s); }); }
function loadImg(src){ return new Promise((ok,ko)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=ko; i.src=src; }); }
async function load(n){
  n=Math.max(1,Math.min(200,+n||1)); stop(); loadingN=n; $("rl-load").hidden=false; $("rl-n").value=n; history.replaceState(null,"","#l"+n);
  try{
    if(!(window.RP&&window.RP[n])) await loadScript(`${root}data/replay/l${pad(n)}.js`);
    const [bg,at]=await Promise.all([loadImg(`${root}assets/replay/l${pad(n)}_bg.jpg`),loadImg(`${root}assets/replay/l${pad(n)}_atlas.webp`)]);
    if(loadingN!==n) return;
    L=window.RP[n]; N=n; BG=bg; AT=at; S=L.steps.length-1;
    RS=Math.min(1,RH/L.H); OX=(CW-L.W*RS)/2; OY=TOP+(RH-L.H*RS)/2;
    $("rl-seek").max=S; seek(0); $("rl-load").hidden=true; }
  catch(e){ $("rl-load").textContent="Không tải được level "+n; }
}
function seek(p){ P=Math.max(0,Math.min(S,p)); alive=new Uint8Array(L.items.length).fill(1); free=new Uint8Array(L.items.length); L.free0.forEach(i=>free[i]=1);
  for(let k=1;k<=P;k++){ const s=L.steps[k]; alive[s[0]]=0; s[2].forEach(i=>free[i]=1); } phi=0; draw(); side(); }
function commit(){ const s=L.steps[P+1]; alive[s[0]]=0; s[2].forEach(i=>free[i]=1); P++; phi=0; }
// ---------- hình học ----------
const ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
function itemBox(i){ const it=L.items[i]; return [OX+it[1]*RS, OY+it[2]*RS, it[3]*RS, it[4]*RS]; }
function itemCenter(i){ const b=itemBox(i); return [b[0]+b[2]/2,b[1]+b[3]/2]; }
const basketC=b=>[BX[b]+BW/2-34, BY+BH/2+6];
const trayC=k=>[16+k*(TW+TG)+TW/2, TY+TS/2];
function tile(i,cx,cy,box,alpha){ const it=L.items[i]; const sc=Math.min(box/it[3],box/it[4]); const w=it[3]*sc,h=it[4]*sc;
  if(alpha!=null) g.globalAlpha=alpha; g.drawImage(AT,it[5],it[6],it[3],it[4],cx-w/2,cy-h/2,w,h); g.globalAlpha=1; }
const repOf=t=>L.rep[t];
function rr(x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }
function poly(i){ const p=L.poly[i]; g.beginPath(); g.moveTo(OX+p[0]*RS,OY+p[1]*RS); for(let k=2;k<p.length;k+=2) g.lineTo(OX+p[k]*RS,OY+p[k+1]*RS); g.closePath(); }
const nameOf=t=>L.names[t]||("loại "+t);
function doneCount(bs){ const act=[bs[0],bs[2]].filter(v=>v>=0); return act.length?Math.max(...act)+1-act.length:(P>0?L.orders.length:0); }
// ---------- khung hình ----------
function draw(){ if(!L) return;
  const cur=L.steps[P], nx=P<S?L.steps[P+1]:null;
  let bs=cur[3].slice(), tray=cur[4].map(t=>({t,from:null})), fly=[], ring=-1, hide=-1, flash=-1, bounce=-1, trayHide=new Set();
  if(nx && phi>0){
    const i=nx[0], d=nx[1], t=L.items[i][0];
    if(phi<0.2) ring=i;
    else {
      hide=i;
      const to = d>=0 ? basketC(d) : trayC(cur[4].length), b0=itemBox(i);
      if(phi<0.7){ fly.push({i, from:itemCenter(i), to, u:ease((phi-0.2)/0.5), s0:Math.max(b0[2],b0[3]), s1:d>=0?64:TS-14}); }
      else {
        if(d>=0){ bs[2*d+1]=cur[3][2*d+1]+1; if(phi<0.8) bounce=d; }
        else { tray.push({t}); if(phi<0.8) bounce=10+cur[4].length; }
        const completed = d>=0 && nx[3][2*d]!==cur[3][2*d];
        if(completed){
          if(phi<0.86){ flash=d; bs[2*d+1]=L.orders[cur[3][2*d]][1]; }
          else {
            bs[2*d]=nx[3][2*d];
            const cb={}, ca={}; cur[4].forEach(x=>cb[x]=(cb[x]||0)+1); nx[4].forEach(x=>ca[x]=(ca[x]||0)+1);
            const need={}; for(const k in cb) need[k]=cb[k]-(ca[k]||0);
            const pulled=[]; cur[4].forEach((x,k)=>{ if(need[x]>0){ need[x]--; pulled.push(k); } });
            const u=(phi-0.86)/0.14;
            if(pulled.length && u<1){ bs[2*d+1]=0; pulled.forEach((k,j)=>{ trayHide.add(k); const uu=Math.max(0,Math.min(1,(u-j*0.12)/(1-0.12*(pulled.length-1)||1)));
                fly.push({rep:repOf(cur[4][k]), from:trayC(k), to:basketC(d), u:ease(uu), s0:TS-14, s1:64}); }); }
            else { bs[2*d+1]=nx[3][2*d+1]; tray=nx[4].map(t=>({t})); }
          }
        }
      }
    }
  }
  // nền màn
  g.fillStyle="#f3efe7"; g.fillRect(0,0,CW,CH);
  // phòng
  g.save(); g.beginPath(); g.rect(0,TOP,CW,RH); g.clip();
  g.fillStyle="#e9e2d6"; g.fillRect(0,TOP,CW,RH);
  g.drawImage(BG,OX,OY,L.W*RS,L.H*RS);
  for(let k=0;k<L.items.length;k++){ if(!alive[k]||k===hide) continue; const it=L.items[k]; const b=itemBox(k); g.drawImage(AT,it[5],it[6],it[3],it[4],b[0],b[1],b[2],b[3]); }
  if($("rl-ov").checked){ for(let k=0;k<L.items.length;k++){ if(!alive[k]||k===hide) continue; poly(k); g.fillStyle=free[k]?"rgba(40,200,70,.45)":"rgba(220,40,40,.33)"; g.fill(); } }
  if(ring>=0){ poly(ring); g.lineWidth=4+3*Math.sin(phi/0.2*Math.PI); g.strokeStyle=nx[1]>=0?"#ffd21f":"#ff7a1a"; g.shadowColor="rgba(0,0,0,.55)"; g.shadowBlur=8; g.stroke(); g.shadowBlur=0;
    const c=itemCenter(ring); g.beginPath(); g.arc(c[0],c[1],10+30*(phi/0.2),0,7); g.strokeStyle=`rgba(255,255,255,${1-phi/0.2})`; g.lineWidth=3; g.stroke(); }
  g.restore();
  // thanh trên
  g.fillStyle="#2f4a8a"; g.fillRect(0,0,CW,TOP);
  g.fillStyle="#fff"; g.font="700 26px system-ui,Segoe UI,sans-serif"; g.textBaseline="middle"; g.fillText("Level "+N,18,TOP/2-9);
  g.font="15px system-ui,Segoe UI,sans-serif"; g.fillStyle="#cfd8f2"; g.fillText(L.title,18,TOP/2+16);
  const dn=doneCount(bs), tot=L.orders.length, px=230, pw=CW-230-130;
  rr(px,TOP/2-9,pw,18,9); g.fillStyle="rgba(255,255,255,.22)"; g.fill(); rr(px,TOP/2-9,Math.max(18,pw*dn/tot),18,9); g.fillStyle="#7ee08f"; g.fill();
  g.fillStyle="#fff"; g.font="600 13px system-ui,Segoe UI,sans-serif"; g.textAlign="center"; g.fillText(`${dn}/${tot} đơn`,px+pw/2,TOP/2+1); g.textAlign="left";
  if(L.difficulty!=="Normal"){ rr(CW-118,TOP/2-15,104,30,15); g.fillStyle=L.difficulty==="Hard"?"#e8862e":"#d1495b"; g.fill(); g.fillStyle="#fff"; g.font="700 14px system-ui,Segoe UI,sans-serif"; g.textAlign="center"; g.fillText(L.difficulty.toUpperCase(),CW-66,TOP/2+1); g.textAlign="left"; }
  // giỏ
  for(let b=0;b<3;b++){ const x=BX[b], y=BY; g.save();
    if(b===bounce){ const sc=1+0.06*Math.sin((phi-0.7)/0.1*Math.PI); g.translate(x+BW/2,y+BH/2); g.scale(sc,sc); g.translate(-x-BW/2,-y-BH/2); }
    rr(x,y,BW,BH,18);
    if(b===2){ g.setLineDash([7,6]); g.strokeStyle="#b9c0cf"; g.lineWidth=2; g.stroke(); g.setLineDash([]); g.fillStyle="#9aa3b5"; g.font="600 15px system-ui,Segoe UI,sans-serif"; g.textAlign="center";
      g.fillText("🔒 Giỏ thứ 3",x+BW/2,y+BH/2-10); g.font="13px system-ui,Segoe UI,sans-serif"; g.fillText("mở bằng quảng cáo",x+BW/2,y+BH/2+12); g.textAlign="left"; g.restore(); continue; }
    const o=bs[2*b], got=bs[2*b+1];
    g.fillStyle=b===flash?"#d9f5e1":"#fff"; g.fill(); g.lineWidth=3; g.strokeStyle=b===flash?"#2a9d6f":"#c9b48a"; g.stroke();
    // miệng giỏ
    g.fillStyle=b===flash?"#2a9d6f":"#c9a46a"; rr(x+10,y+BH-26,BW-20,14,7); g.fill();
    if(o<0){ g.fillStyle="#9aa3b5"; g.font="600 15px system-ui,Segoe UI,sans-serif"; g.textAlign="center"; g.fillText("Hết đơn",x+BW/2,y+BH/2); g.textAlign="left"; g.restore(); continue; }
    const [t,c]=L.orders[o]; const ri=repOf(t);
    if(ri!=null) tile(ri,x+60,y+BH/2-8,86);
    g.fillStyle="#1e2433"; g.font="800 30px system-ui,Segoe UI,sans-serif"; g.textAlign="center"; g.fillText(b===flash?"✓":`${got}/${c}`,x+BW-46,y+BH/2-14);
    g.font="12px system-ui,Segoe UI,sans-serif"; g.fillStyle="#6b7280"; g.fillText(`đơn ${o+1}`,x+BW-46,y+BH/2+14);
    // chấm tiến độ
    for(let k=0;k<c;k++){ g.beginPath(); g.arc(x+BW-46-(c-1)*6+k*12,y+BH/2+32,4.2,0,7); g.fillStyle=k<got?"#2a9d6f":"#dfe3ec"; g.fill(); }
    g.textAlign="left"; g.restore(); }
  // khay
  rr(10,TY-10,CW-20,TS+20,16); g.fillStyle="#e4d9c6"; g.fill();
  for(let k=0;k<7;k++){ const x=16+k*(TW+TG); g.save();
    if(bounce===10+k){ const sc=1+0.08*Math.sin((phi-0.7)/0.1*Math.PI); g.translate(x+TW/2,TY+TS/2); g.scale(sc,sc); g.translate(-x-TW/2,-TY-TS/2); }
    rr(x,TY,TW,TS,12);
    if(k>=5){ g.fillStyle="#cfc6b6"; g.fill(); g.fillStyle="#8d8473"; g.font="700 13px system-ui,Segoe UI,sans-serif"; g.textAlign="center"; g.fillText("🔒 AD",x+TW/2,TY+TS/2); g.textAlign="left"; g.restore(); continue; }
    g.fillStyle="#fffaf0"; g.fill(); g.lineWidth=2.5; g.strokeStyle=tray.length>=4?"#d1495b":"#c9b48a"; g.stroke();
    if(k<tray.length && !trayHide.has(k)){ const ri=repOf(tray[k].t); if(ri!=null) tile(ri,x+TW/2,TY+TS/2,TS-14); }
    g.restore(); }
  // món đang bay
  for(const f of fly){ const u=f.u, mx=(f.from[0]+f.to[0])/2, my=Math.min(f.from[1],f.to[1])-90;
    const x=(1-u)*(1-u)*f.from[0]+2*(1-u)*u*mx+u*u*f.to[0], y=(1-u)*(1-u)*f.from[1]+2*(1-u)*u*my+u*u*f.to[1], s=f.s0+(f.s1-f.s0)*u;
    g.shadowColor="rgba(0,0,0,.35)"; g.shadowBlur=12; g.shadowOffsetY=6; tile(f.i!=null?f.i:f.rep,x,y,s); g.shadowBlur=0; g.shadowOffsetY=0; }
  g.fillStyle="#6b7280"; g.font="12px system-ui,Segoe UI,sans-serif"; g.fillText(`Lượt ${P}/${S}`,16,CH-9);
  $("rl-seek").value=P;
}
function side(){ const st=L.steps[P]; let left=0,fr=0,digs=0; for(let i=0;i<L.items.length;i++){ if(alive[i]){ left++; if(free[i]) fr++; } } for(let k=1;k<=P;k++) if(L.steps[k][1]<0) digs++;
  const m=META.find(r=>r[0]===N)||[];
  $("rl-info").innerHTML=`<b>Level ${N}</b> · ${L.title} · ${L.difficulty}<br>${L.items.length} món · ${L.orders.length} đơn · ${L.time} giây · ước lượng ${m[7]??"?"}<br>`+
    `Còn <b>${left}</b> món · lấy được ngay <b>${fr}</b> · lượt kẹt <b>${digs}</b>`;
  const mx=Math.max(st[3][0],st[3][2]), nxt=$("rl-next"); nxt.innerHTML="";
  for(let o=mx+1;o<Math.min(L.orders.length,mx+9);o++){ const [t,c]=L.orders[o]; const d=document.createElement("div"); d.title=nameOf(t);
    const cc=document.createElement("canvas"); cc.width=cc.height=56; const gg=cc.getContext("2d"); const ri=repOf(t);
    if(ri!=null){ const it=L.items[ri]; const sc=Math.min(56/it[3],56/it[4]); gg.drawImage(AT,it[5],it[6],it[3],it[4],(56-it[3]*sc)/2,(56-it[4]*sc)/2,it[3]*sc,it[4]*sc); }
    d.appendChild(cc); d.appendChild(document.createTextNode("×"+c)); nxt.appendChild(d); }
  if(mx+1>=L.orders.length) nxt.innerHTML='<span class="muted">Hết đơn</span>'; }
function tick(ts){ if(!playing) return; const sp=+$("rl-speed").value, dur=1100/sp;
  if(!t0) t0=ts; phi=Math.min(1,(ts-t0)/dur); draw();
  if(phi>=1){ t0=ts; if(P<S){ commit(); side(); draw(); } if(P>=S){ stop(); if($("rl-auto").checked && N<200) setTimeout(()=>load(N+1).then(()=>play()),900); return; } }
  raf=requestAnimationFrame(tick); }
function play(){ if(!L) return; if(P>=S) seek(0); playing=true; t0=0; $("rl-play").textContent="⏸ Dừng"; raf=requestAnimationFrame(tick); }
function stop(){ playing=false; if(raf) cancelAnimationFrame(raf); raf=null; phi=0; $("rl-play").textContent="▶ Phát"; if(L) draw(); }
$("rl-play").onclick=()=>playing?stop():play();
$("rl-fwd").onclick=()=>{ stop(); if(P<S){ commit(); side(); draw(); } }; $("rl-back").onclick=()=>{ stop(); seek(P-1); };
$("rl-first").onclick=()=>{ stop(); seek(0); }; $("rl-last").onclick=()=>{ stop(); seek(S); };
$("rl-seek").oninput=e=>{ stop(); seek(+e.target.value); };
$("rl-n").onchange=()=>load($("rl-n").value); $("rl-pl").onclick=()=>load(N-1); $("rl-nl").onclick=()=>load(N+1);
$("rl-ov").onchange=()=>draw();
document.addEventListener("keydown",e=>{ if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=="range") return;
  if(e.code==="Space"){ e.preventDefault(); playing?stop():play(); } else if(e.code==="ArrowRight"){ stop(); if(P<S){ commit(); side(); draw(); } } else if(e.code==="ArrowLeft"){ stop(); seek(P-1); } });
// #l3, #l3s120 (tới lượt), #l3s120p0.5 (giữa lượt, để chụp kiểm tra), thêm o = tô màu
const hm=location.hash.match(/^#l(\d+)(?:s(\d+))?(?:p([\d.]+))?(o)?$/)||[]; if(hm[4]) $("rl-ov").checked=true;
load(hm[1]?+hm[1]:3).then(()=>{ if(hm[2]) seek(+hm[2]); if(hm[3]){ phi=+hm[3]; draw(); } });
})();
