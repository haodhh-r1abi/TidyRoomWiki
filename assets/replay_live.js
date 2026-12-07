(function(){
const META=window.RPMETA||[]; const host=document.getElementById("rl"); if(!host) return;
const root=window.SITE_ROOT||"../";
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(3,"0");
const panel=host.closest(".rp-panel"); const isOn=()=>!panel||!panel.hidden;
const cv=$("rl-cv"), g=cv.getContext("2d");
const DW=720, DH=1560, Z=0.6; cv.width=Math.round(DW*Z); cv.height=Math.round(DH*Z);
// ---- HUD theo LevelScenePrefab (px thiết kế 720×1560; 1 unit = 156 px; RoomHud scale 1,5416) ----
const U=156, HS=1.5415804;
const TOPY=780-4.306*U, BY=780-(4.306+0.2-0.7*HS)*U, TY=780-(4.306+0.2-1.309*HS)*U;
const BXS=[-0.8983333,0,0.8983333].map(x=>360+x*HS*U), SXS=[-3,-2,-1,0,1,2,3].map(k=>360+k*0.308*HS*U);
const BOX=[191*0.62167364*HS,134*0.62167364*HS], LID=[199*0.62167*HS,39*0.62167*HS], LIDY=0.222*HS*U;
const CNT_Y=0.29*HS*U, CNT=[144/278*0.35192105*HS*U,122/278*0.35192105*HS*U], NAME_Y=0.05*HS*U, NAME_W=0.6136*HS*U, MOUTH_Y=0.02*HS*U;
const LOCK=[119/278*0.5407356*HS*U,149/278*0.5407356*HS*U], AR=1.0581695*HS, TAG=[272/278*0.5407356*AR*U,110/278*0.5407356*AR*U], TAGY=0.275*HS*U;
const BAR=[2.0343907*0.6181214*HS*U,0.77697843*0.6181214*HS*U], BARB=96/278*0.6181214*HS*U;
const SLOT=[0.66906476*0.45199*HS*U,0.6644242*0.45199*HS*U], SLB=[92/278*0.45199*HS*U,40/278*0.45199*HS*U];
const TAGD=[0.4590194*U,0.4691093*U], TAGB=[56/278*U,49/278*U,56/278*U,59/278*U];
const YEL=[137/278*0.28528997*HS*U,271/278*0.28528997*HS*U], ADI=[150/278*0.36455786*HS*U,164/278*0.36455786*HS*U];
const HUDN=["Basket","BasketLid","LockIcon","LevelTagGold","AdsIcon","BundleBackgroundLight","FillBarBase","BoosterButtonYellow","GoldIndicator_0","LevelTagDefault","RestartButtonIcon","PauseIcon"];
const HUD={};
function loadScript(src){ return new Promise((ok,ko)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=ko; document.head.appendChild(s); }); }
function loadImg(src){ return new Promise((ok,ko)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=ko; i.src=src; }); }
let hudReady=null;
let L=null,N=0,BG=null,AT=null,S=0,P=0,alive=null,free=null,playing=false,raf=null,phi=0,t0=0,last=0,loadingN=0,started=false;
let F=1, cam=0, camGoal=0, maxCam=0;
async function load(n){
  n=Math.max(1,Math.min(200,+n||1)); stop(); loadingN=n; $("rl-load").hidden=false; $("rl-n").value=n; window.RP_CUR=n;
  if(isOn()) history.replaceState(null,"","#ml"+n);
  try{
    if(!hudReady) hudReady=Promise.all(HUDN.map(k=>loadImg(`${root}assets/replay/hud/${k}.png`).then(i=>HUD[k]=i)));
    if(!(window.RP&&window.RP[n])) await loadScript(`${root}data/replay/l${pad(n)}.js?v=${window.RP_VER||""}`);
    const [bg,at]=await Promise.all([loadImg(`${root}assets/replay/l${pad(n)}_bg.jpg?v=${window.RP_VER||""}`),loadImg(`${root}assets/replay/l${pad(n)}_atlas.webp?v=${window.RP_VER||""}`),hudReady]);
    if(loadingN!==n) return;
    L=window.RP[n]; N=n; BG=bg; AT=at; S=L.steps.length-1; layout();
    $("rl-seek").max=S; seek(0); $("rl-load").hidden=true; }
  catch(e){ $("rl-load").textContent="Không tải được level "+n; }
}
// ---- góc nhìn phòng ----
const mode=()=>$("rl-view").value;
function layout(){ if(!L) return; if(mode()==="phone"){ F=DH/L.H; const bw=L.W*F; maxCam=Math.max(0,(bw-DW)/2); } else { F=DW/L.W; maxCam=0; cam=camGoal=0; } }
const RY0=()=>mode()==="phone"?0:TY+SLOT[1]/2+24;
const sx=x=>mode()==="phone"? DW/2-cam+(x-L.W/2)*F : x*F;
const sy=y=>RY0()+y*F;
function itemBox(i){ const it=L.items[i]; return [sx(it[1]),sy(it[2]),it[3]*F,it[4]*F]; }
function itemCenter(i){ const b=itemBox(i); return [b[0]+b[2]/2,b[1]+b[3]/2]; }
function camFor(i){ const it=L.items[i]; const cxr=(it[1]+it[3]/2-L.W/2)*F; return Math.max(-maxCam,Math.min(maxCam,cxr)); }
function wantCam(snap){ if(mode()!=="phone"||!L) return; const nx=P<S?L.steps[P+1]:null; if(!nx) return; const t=camFor(nx[0]);
  if(snap || Math.abs(t-camGoal)>DW*0.3) camGoal=t; if(snap) cam=camGoal; }
function seek(p){ P=Math.max(0,Math.min(S,p)); alive=new Uint8Array(L.items.length).fill(1); free=new Uint8Array(L.items.length); L.free0.forEach(i=>free[i]=1);
  for(let k=1;k<=P;k++){ const s=L.steps[k]; alive[s[0]]=0; s[2].forEach(i=>free[i]=1); } phi=0; wantCam(true); draw(); side(); }
function commit(){ const s=L.steps[P+1]; alive[s[0]]=0; s[2].forEach(i=>free[i]=1); P++; phi=0; wantCam(false); }
// ---- vẽ ----
const ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
const nameOf=t=>L.names[t]||("loại "+t);
function tile(i,cx,cy,box,alpha){ const it=L.items[i]; const sc=Math.min(box/it[3],box/it[4]); const w=it[3]*sc,h=it[4]*sc; if(alpha!=null) g.globalAlpha=alpha; g.drawImage(AT,it[5],it[6],it[3],it[4],cx-w/2,cy-h/2,w,h); g.globalAlpha=1; }
function spr(n,cx,cy,w,h){ g.drawImage(HUD[n],cx-w/2,cy-h/2,w,h); }
function halves(n,cx,cy,w,h,slice){ // sprite pivot x=1: nửa trái + nửa phải lật; slice = [nguồn px, đích px] phần mép trái giữ nguyên
  const im=HUD[n]; for(const side of [-1,1]){ g.save(); g.translate(cx,cy); if(side>0) g.scale(-1,1);
    if(slice){ const [sb,db]=slice; g.drawImage(im,0,0,sb,im.height,-w,-h/2,db,h); g.drawImage(im,sb,0,im.width-sb,im.height,-w+db,-h/2,w-db,h); }
    else g.drawImage(im,-w,-h/2,w,h); g.restore(); } }
function nine(n,cx,cy,w,h,sb,db){ // sb = [l,t,r,b] nguồn, db = [l,t,r,b] đích
  const im=HUD[n], x=cx-w/2, y=cy-h/2, W=im.width, H=im.height;
  const sx=[0,sb[0],W-sb[2],W], dx=[x,x+db[0],x+w-db[2],x+w], syy=[0,sb[1],H-sb[3],H], dy=[y,y+db[1],y+h-db[3],y+h];
  for(let a=0;a<3;a++) for(let b=0;b<3;b++){ const sw=sx[a+1]-sx[a], sh=syy[b+1]-syy[b], dw=dx[a+1]-dx[a], dh=dy[b+1]-dy[b]; if(sw>0&&sh>0&&dw>0&&dh>0) g.drawImage(im,sx[a],syy[b],sw,sh,dx[a],dy[b],dw+(a<2?0.8:0),dh+(b<2?0.8:0)); } }
function text(s,x,y,size,fill,stroke,maxW){ g.font=`900 ${size}px "Trebuchet MS",system-ui,sans-serif`; g.textAlign="center"; g.textBaseline="middle";
  let sz=size; while(maxW && g.measureText(s).width>maxW && sz>10){ sz-=1; g.font=`900 ${sz}px "Trebuchet MS",system-ui,sans-serif`; }
  if(stroke){ g.lineJoin="round"; g.lineWidth=Math.max(3,sz*0.22); g.strokeStyle=stroke; g.strokeText(s,x,y); } g.fillStyle=fill; g.fillText(s,x,y); }
function poly(i){ const p=L.poly[i]; g.beginPath(); g.moveTo(sx(p[0]),sy(p[1])); for(let k=2;k<p.length;k+=2) g.lineTo(sx(p[k]),sy(p[k+1])); g.closePath(); }
const mouth=b=>[BXS[b],BY-MOUTH_Y];
const slotC=k=>[SXS[k],TY];
function doneCount(bs){ const act=[bs[0],bs[2]].filter(v=>v>=0); return act.length?Math.max(...act)+1-act.length:(P>0?L.orders.length:0); }
function draw(){ if(!L) return;
  const cur=L.steps[P], nx=P<S?L.steps[P+1]:null;
  let bs=cur[3].slice(), tray=cur[4].slice(), fly=[], ring=-1, hide=-1, lid=[0,0], lidDrop=[0,0], bounce=-1, trayHide=new Set(), newIn=-1, newU=1;
  if(nx && phi>0){
    const i=nx[0], d=nx[1], t=L.items[i][0];
    if(phi<0.18) ring=i;
    else { hide=i; const b0=itemBox(i), to=d>=0?mouth(d):slotC(cur[4].length);
      if(phi<0.72){ const u=ease((phi-0.18)/0.54); fly.push({i,from:itemCenter(i),to,u,s0:Math.max(b0[2],b0[3]),s1:d>=0?78:58,fade:d>=0&&u>0.85?1-(u-0.85)/0.15*0.6:1}); }
      else {
        if(d>=0){ bs[2*d+1]=cur[3][2*d+1]+1; if(phi<0.8) bounce=d; } else { tray.push(t); if(phi<0.8) bounce=10+cur[4].length; }
        if(d>=0 && nx[3][2*d]!==cur[3][2*d]){
          if(phi<0.88){ bs[2*d+1]=L.orders[cur[3][2*d]][1]; lid[d]=1; lidDrop[d]=Math.min(1,(phi-0.72)/0.08); }
          else { bs[2*d]=nx[3][2*d]; newIn=d; newU=Math.min(1,(phi-0.88)/0.06);
            const cb={},ca={}; cur[4].forEach(x=>cb[x]=(cb[x]||0)+1); nx[4].forEach(x=>ca[x]=(ca[x]||0)+1); const need={}; for(const k in cb) need[k]=cb[k]-(ca[k]||0);
            const pulled=[]; cur[4].forEach((x,k)=>{ if(need[x]>0){ need[x]--; pulled.push(k); } });
            const u=(phi-0.9)/0.1;
            if(pulled.length && u<1){ bs[2*d+1]=0; pulled.forEach(k=>{ trayHide.add(k); if(u>0) fly.push({rep:L.rep[cur[4][k]],from:slotC(k),to:mouth(d),u:ease(Math.max(0,u)),s0:58,s1:70}); }); }
            else { bs[2*d+1]=nx[3][2*d+1]; tray=nx[4].slice(); } } } } } }
  g.setTransform(Z,0,0,Z,0,0); g.fillStyle="#2b2b33"; g.fillRect(0,0,DW,DH);
  // phòng
  g.save(); g.beginPath(); g.rect(0,0,DW,DH); g.clip();
  const by=sy(0), bw=L.W*F, bh=L.H*F; g.drawImage(BG,sx(0),by,bw,bh);
  for(let k=0;k<L.items.length;k++){ if(!alive[k]||k===hide) continue; const it=L.items[k], b=itemBox(k); g.drawImage(AT,it[5],it[6],it[3],it[4],b[0],b[1],b[2],b[3]); }
  if($("rl-ov").checked){ for(let k=0;k<L.items.length;k++){ if(!alive[k]||k===hide) continue; poly(k); g.fillStyle=free[k]?"rgba(40,200,70,.45)":"rgba(220,40,40,.33)"; g.fill(); } }
  if(ring>=0){ poly(ring); g.lineWidth=6+4*Math.sin(phi/0.18*Math.PI); g.strokeStyle=nx[1]>=0?"#ffd21f":"#ff7a1a"; g.shadowColor="rgba(0,0,0,.6)"; g.shadowBlur=10; g.stroke(); g.shadowBlur=0;
    const c=itemCenter(ring); g.beginPath(); g.arc(c[0],c[1],16+50*(phi/0.18),0,7); g.strokeStyle=`rgba(255,255,255,${1-phi/0.18})`; g.lineWidth=5; g.stroke(); }
  g.restore();
  if(mode()==="full"){ g.fillStyle="rgba(43,43,51,.92)"; g.fillRect(0,0,DW,RY0()-6); }
  // nút trên (chơi lại / tạm dừng)
  for(const [x,ic,w,h,dy] of [[360-1.753*U,"RestartButtonIcon",66/278*0.966*U,79/278*0.9548*U,0.044*U],[360+1.752*U,"PauseIcon",48/278*1.0329*U,46/278*1.0329*U,0.05*U]]){
    nine("LevelTagDefault",x,TOPY-0.022*U,TAGD[0],TAGD[1],[56,49,56,59],TAGB); spr(ic,x,TOPY-dy,w,h); }
  // giỏ
  for(let b=0;b<3;b++){ const x=BXS[b]; g.save();
    let sc=1; if(b===bounce) sc=1+0.07*Math.sin((phi-0.72)/0.08*Math.PI); if(b===newIn){ sc*=0.6+0.4*newU; g.globalAlpha=newU; }
    g.translate(x,BY); g.scale(sc,sc); g.translate(-x,-BY);
    spr("Basket",x,BY,BOX[0],BOX[1]);
    if(b===2){ spr("BasketLid",x,BY-LIDY,LID[0],LID[1]); spr("LockIcon",x,BY-0.019*HS*U,LOCK[0],LOCK[1]);
      spr("LevelTagGold",x,BY+TAGY,TAG[0],TAG[1]); text("Mở khoá",x-0.0552*AR*U,BY+TAGY-0.0089*AR*U,21,"#fff","#a8641a",0.3008*AR*U); spr("AdsIcon",x+0.1571*AR*U,BY+TAGY-0.0114*AR*U,150/278*0.19673198*AR*U,164/278*0.19673198*AR*U);
      g.restore(); continue; }
    const o=bs[2*b], got=bs[2*b+1];
    if(o>=0){ const [t,c]=L.orders[o];
      text(nameOf(t),x,BY+NAME_Y,26,"#fff","#1f4fb4",NAME_W);
      halves("GoldIndicator_0",x,BY+CNT_Y,CNT[0],CNT[1]); text(`${got}/${c}`,x,BY+CNT_Y-1,24,"#fff","#8a4b0e"); }
    if(lid[b]){ const yy=BY-LIDY-60*(1-lidDrop[b]); spr("BasketLid",x,yy,LID[0],LID[1]); }
    g.restore(); }
  // khay
  halves("FillBarBase",360,TY+0.018*HS*U,BAR[0],BAR[1],[96,BARB]);
  for(let k=0;k<7;k++){ const [x,y]=slotC(k); g.save();
    if(bounce===10+k){ const sc=1+0.1*Math.sin((phi-0.72)/0.08*Math.PI); g.translate(x,y); g.scale(sc,sc); g.translate(-x,-y); }
    nine("BundleBackgroundLight",x,y-0.00421*HS*U,SLOT[0],SLOT[1],[92,40,92,40],[SLB[0],SLB[1],SLB[0],SLB[1]]);
    if(k>=5){ halves("BoosterButtonYellow",x,y,YEL[0],YEL[1]); spr("AdsIcon",x,y,ADI[0],ADI[1]); }
    else if(k<tray.length && !trayHide.has(k)){ const ri=L.rep[tray[k]]; if(ri!=null) tile(ri,x,y,58); }
    g.restore(); }
  if(tray.length>=4){ g.save(); g.globalAlpha=0.35+0.25*Math.sin(Date.now()/180); g.strokeStyle="#ff3b3b"; g.lineWidth=5; g.beginPath(); g.roundRect?g.roundRect(SXS[0]-SLOT[0]/2-6,TY-SLOT[1]/2-6,SXS[4]-SXS[0]+SLOT[0]+12,SLOT[1]+12,18):g.rect(SXS[0]-SLOT[0]/2-6,TY-SLOT[1]/2-6,SXS[4]-SXS[0]+SLOT[0]+12,SLOT[1]+12); g.stroke(); g.restore(); }
  // món đang bay
  for(const f of fly){ const u=f.u, mx=(f.from[0]+f.to[0])/2, my=Math.min(f.from[1],f.to[1])-120;
    const x=(1-u)*(1-u)*f.from[0]+2*(1-u)*u*mx+u*u*f.to[0], y=(1-u)*(1-u)*f.from[1]+2*(1-u)*u*my+u*u*f.to[1], s=f.s0+(f.s1-f.s0)*u;
    g.shadowColor="rgba(0,0,0,.4)"; g.shadowBlur=16; g.shadowOffsetY=8; tile(f.i!=null?f.i:f.rep,x,y,s,f.fade); g.shadowBlur=0; g.shadowOffsetY=0; }
  // tiến độ đơn (chân màn)
  const dn=doneCount(bs), tot=L.orders.length; g.fillStyle="rgba(0,0,0,.45)"; g.fillRect(0,DH-46,DW,46);
  g.fillStyle="#7ee08f"; g.fillRect(0,DH-6,DW*dn/tot,6); text(`Level ${N} · ${dn}/${tot} đơn · lượt ${P}/${S}`,DW/2,DH-26,22,"#fff",null);
  g.setTransform(1,0,0,1,0,0); $("rl-seek").value=P;
}
function side(){ const st=L.steps[P]; let left=0,fr=0,digs=0; for(let i=0;i<L.items.length;i++){ if(alive[i]){ left++; if(free[i]) fr++; } } for(let k=1;k<=P;k++) if(L.steps[k][1]<0) digs++;
  const m=META.find(r=>r[0]===N)||[];
  $("rl-info").innerHTML=`<b>Level ${N}</b> · ${L.title} · ${L.difficulty}<br>${L.items.length} món · ${L.orders.length} đơn · ${L.time} giây · ước lượng ${m[7]??"?"}<br>`+
    `Còn <b>${left}</b> món · lấy được ngay <b>${fr}</b> · lượt kẹt <b>${digs}</b>`;
  const mx=Math.max(st[3][0],st[3][2]), nxt=$("rl-next"); nxt.innerHTML="";
  for(let o=mx+1;o<Math.min(L.orders.length,mx+9);o++){ const [t,c]=L.orders[o]; const d=document.createElement("div"); d.title=nameOf(t);
    const cc=document.createElement("canvas"); cc.width=cc.height=56; const gg=cc.getContext("2d"); const ri=L.rep[t];
    if(ri!=null){ const it=L.items[ri]; const sc=Math.min(56/it[3],56/it[4]); gg.drawImage(AT,it[5],it[6],it[3],it[4],(56-it[3]*sc)/2,(56-it[4]*sc)/2,it[3]*sc,it[4]*sc); }
    d.appendChild(cc); d.appendChild(document.createTextNode("×"+c)); nxt.appendChild(d); }
  if(mx+1>=L.orders.length) nxt.innerHTML='<span class="muted">Hết đơn</span>'; }
function tick(ts){ if(!playing) return; const sp=+$("rl-speed").value, dur=1100/sp; const dt=last?(ts-last)/1000:0; last=ts;
  if(!t0) t0=ts; phi=Math.min(1,(ts-t0)/dur);
  if(mode()==="phone"){ cam+=(camGoal-cam)*(1-Math.exp(-dt*5*Math.min(4,sp))); }
  draw();
  if(phi>=1){ t0=ts; if(P<S){ commit(); side(); draw(); } if(P>=S){ stop(); if($("rl-auto").checked && N<200) setTimeout(()=>load(N+1).then(()=>play()),900); return; } }
  raf=requestAnimationFrame(tick); }
function play(){ if(!L) return; if(P>=S) seek(0); playing=true; t0=0; last=0; $("rl-play").textContent="⏸ Dừng"; raf=requestAnimationFrame(tick); }
function stop(){ playing=false; if(raf) cancelAnimationFrame(raf); raf=null; phi=0; $("rl-play").textContent="▶ Phát"; if(L){ cam=camGoal; draw(); } }
$("rl-play").onclick=()=>playing?stop():play();
$("rl-fwd").onclick=()=>{ stop(); if(P<S){ commit(); cam=camGoal; side(); draw(); } }; $("rl-back").onclick=()=>{ stop(); seek(P-1); };
$("rl-first").onclick=()=>{ stop(); seek(0); }; $("rl-last").onclick=()=>{ stop(); seek(S); };
$("rl-seek").oninput=e=>{ stop(); seek(+e.target.value); };
$("rl-n").onchange=()=>load($("rl-n").value); $("rl-pl").onclick=()=>load(N-1); $("rl-nl").onclick=()=>load(N+1);
$("rl-ov").onchange=()=>draw(); $("rl-view").onchange=()=>{ layout(); wantCam(true); draw(); };
document.addEventListener("keydown",e=>{ if(!isOn()) return; if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=="range") return;
  if(e.code==="Space"){ e.preventDefault(); playing?stop():play(); } else if(e.code==="ArrowRight"){ stop(); if(P<S){ commit(); cam=camGoal; side(); draw(); } } else if(e.code==="ArrowLeft"){ stop(); seek(P-1); } });
// #ml3, #ml3s120 (tới lượt), #ml3s120p0.5 (giữa lượt, để chụp kiểm tra), thêm o = tô màu, f = cả phòng
function start(){ if(started) return; started=true; const hm=location.hash.match(/^#[mb]?l(\d+)(?:s(\d+))?(?:p([\d.]+))?(o)?(f)?$/)||[];
  if(hm[4]) $("rl-ov").checked=true; if(hm[5]) $("rl-view").value="full";
  load(hm[1]?+hm[1]:(window.RP_CUR||3)).then(()=>{ if(hm[2]) seek(+hm[2]); if(hm[3]){ phi=+hm[3]; draw(); } }); }
document.addEventListener("rp-tab",e=>{ if(e.detail!=="b") { stop(); return; } if(!started) start(); else { if(window.RP_CUR && window.RP_CUR!==N) load(window.RP_CUR); else history.replaceState(null,"","#ml"+N); } });
if(isOn()) start();
})();
