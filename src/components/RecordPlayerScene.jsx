import React, { useRef, useEffect, useCallback } from 'react';
import { girlDrawingB64 } from '../girlDrawing.js';

// Preload image once
const girlImg = new Image();
girlImg.src = girlDrawingB64;

export default function RecordPlayerScene({ playing, discType, trackColor = '#C4A8D4', spinAngle = 0 }) {
  const canvasRef = useRef(null);

  const draw = useCallback((W, H) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    const P = Math.max(2, Math.floor(Math.min(W, H) / 130));

    drawRoom(ctx, W, H, P);

    // Painting — right side, clear of player
    const paintX = W*0.60, paintY = H*0.04, paintW = W*0.20, paintH = H*0.34;
    drawGirlPainting(ctx, paintX, paintY, paintW, paintH, P);

    drawTable(ctx, W, H, P);

    // Player body — on the table, well below window
    const plX = W*0.04, plY = H*0.54, plW = W*0.90, plH = H*0.24;
    drawPlayerBody(ctx, plX, plY, plW, plH, P);

    // Disc — strictly inside player left zone, centered vertically in player
    const discCX = plX + plW*0.20;
    const discCY = plY + plH*0.45;  // centered inside player height
    const discR  = Math.min(plW*0.16, plH*0.44); // max 44% of player height
    drawDisc(ctx, discCX, discCY, discR, discType, trackColor, spinAngle, P);

    // Tonearm — pivot to the right of disc, arm rests ON the record when playing
    const armPivotX = discCX + discR*1.15;
    const armPivotY = discCY - discR*0.9;
    drawTonearm(ctx, armPivotX, armPivotY, discCX, discCY, discR, playing, P);

    drawDustCover(ctx, plX+P*2, plY - P*3, plW*0.52, plH + P*6, P);
    drawVase(ctx, plX + plW*0.88, plY - P*2, P);

    if (playing) drawNotes(ctx, W, H, spinAngle, P);
  }, [playing, discType, trackColor, spinAngle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    const resize = () => {
      const W = parent.clientWidth, H = parent.clientHeight;
      canvas.width = W; canvas.height = H;
      draw(W, H);
    };
    resize();
    // Redraw once image loads
    girlImg.onload = resize;
    const ro = new ResizeObserver(resize);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [draw]);

  return (
    <canvas ref={canvasRef}
      style={{ display:'block', width:'100%', height:'100%', imageRendering:'pixelated' }} />
  );
}

// ── ROOM ──────────────────────────────────────────────────────────────────
function drawRoom(ctx, W, H, P) {
  for (let y=0; y<H*0.78; y+=P) {
    ctx.fillStyle = lerpColor('#3a2232','#523040', y/(H*0.78));
    ctx.fillRect(0,y,W,P);
  }
  // Window — left side only, top portion
  const wx=W*0.04, wy=H*0.03, ww=W*0.40, wh=H*0.38;
  // Curtains
  ctx.fillStyle='#6b2d48';
  ctx.fillRect(wx-W*0.05, wy-H*0.01, W*0.055, wh+H*0.07);
  ctx.fillRect(wx+ww,      wy-H*0.01, W*0.055, wh+H*0.07);
  [0,1,2].forEach(i=>{
    ctx.fillStyle='#4a1f33';
    ctx.fillRect(wx-W*0.05+i*P*2,wy,P,wh);
    ctx.fillRect(wx+ww+i*P*2,wy,P,wh);
  });
  // Sky
  for(let y=wy;y<wy+wh;y+=P){
    ctx.fillStyle=lerpColor('#0a0615','#180d28',(y-wy)/wh);
    ctx.fillRect(wx,y,ww,P);
  }
  // Stars
  [[.1,.1],[.25,.07],[.48,.13],[.68,.06],[.82,.19],[.15,.28],[.58,.05],[.38,.35],[.88,.11]].forEach(([sx,sy])=>{
    ctx.fillStyle='#f0e070'; ctx.fillRect(wx+sx*ww, wy+sy*wh, P, P);
  });
  // Moon
  const mx=wx+ww*.76, my=wy+wh*.2;
  for(let dy=-5;dy<=5;dy++) for(let dx=-5;dx<=5;dx++){
    const d=Math.sqrt(dx*dx+dy*dy);
    if(d<=4.2&&d>2.6&&dx<1.8){ctx.fillStyle='#f0d868';ctx.fillRect(mx+dx*P,my+dy*P,P,P);}
  }
  // Window frame
  ctx.strokeStyle='#c89060'; ctx.lineWidth=P*1.5;
  ctx.strokeRect(wx,wy,ww,wh);
  ctx.beginPath();
  ctx.moveTo(wx+ww/2,wy); ctx.lineTo(wx+ww/2,wy+wh);
  ctx.moveTo(wx,wy+wh/2); ctx.lineTo(wx+ww,wy+wh/2);
  ctx.stroke();
  ctx.fillStyle='#c89060'; ctx.fillRect(wx-P*2,wy+wh,ww+P*4,P*3);
  // Lamp glow top-right
  const g=ctx.createRadialGradient(W*.82,H*.03,0,W*.82,H*.03,W*.25);
  g.addColorStop(0,'rgba(255,205,110,.18)'); g.addColorStop(1,'rgba(255,205,110,0)');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H*.6);
  // Baseboard
  ctx.fillStyle='#7a4a30'; ctx.fillRect(0,H*.75,W,P*3);
}

// ── GIRL PAINTING ─────────────────────────────────────────────────────────
function drawGirlPainting(ctx, x, y, w, h, P) {
  // Outer gold frame
  ctx.fillStyle='#a07008'; ctx.fillRect(x-P*4,y-P*4,w+P*8,h+P*8);
  // Frame highlight
  ctx.fillStyle='#e8c020'; ctx.fillRect(x-P*4,y-P*4,w+P*8,P*2);
  ctx.fillStyle='#e8c020'; ctx.fillRect(x-P*4,y-P*4,P*2,h+P*8);
  ctx.fillStyle='#886000'; ctx.fillRect(x-P*4,y+h+P*2,w+P*8,P*2);
  // Corner ornaments
  [[x-P*4,y-P*4],[x+w+P*2,y-P*4],[x-P*4,y+h+P*2],[x+w+P*2,y+h+P*2]].forEach(([cx,cy])=>{
    ctx.fillStyle='#f0d840'; ctx.fillRect(cx,cy,P*3,P*3);
  });
  // Inner mat — cream
  ctx.fillStyle='#f5f0e8'; ctx.fillRect(x,y,w,h);

  // Draw the girl image if loaded
  if (girlImg.complete && girlImg.naturalWidth > 0) {
    // Draw with slight padding inside frame
    const pad = P*3;
    ctx.drawImage(girlImg, x+pad, y+pad, w-pad*2, h-pad*2);
  } else {
    // Fallback while loading
    ctx.fillStyle='#e8e0d8'; ctx.fillRect(x,y,w,h);
    ctx.fillStyle='#8a7060';
    ctx.font = `${P*4}px monospace`;
    ctx.fillText('✦', x+w/2-P*2, y+h/2);
  }
}

// ── TABLE ─────────────────────────────────────────────────────────────────
function drawTable(ctx,W,H,P){
  const ty=H*.78;
  ctx.fillStyle='#9a5a30'; ctx.fillRect(0,ty,W,H*.028);
  ctx.fillStyle='rgba(255,200,150,.28)'; ctx.fillRect(0,ty,W,P*2);
  for(let i=0;i<H*.22;i+=P){ctx.fillStyle=lerpColor('#7a4520','#5a3010',i/(H*.22));ctx.fillRect(0,ty+H*.028+i,W,P);}
  ctx.fillStyle='rgba(0,0,0,.1)';
  for(let x=0;x<W;x+=P*9) ctx.fillRect(x,ty,P,H*.25);
}

// ── PLAYER BODY ───────────────────────────────────────────────────────────
function drawPlayerBody(ctx,x,y,w,h,P){
  ctx.fillStyle='#b89068'; ctx.fillRect(x+w,y+h*.05,w*.028,h*.97);
  ctx.fillStyle='#a07848'; ctx.fillRect(x+w*.01,y+h,w*1.02,h*.05);
  for(let i=0;i<h;i+=P){ctx.fillStyle=lerpColor('#e8d4b0','#d4bca0',i/h);ctx.fillRect(x,y+i,w,P);}
  ctx.fillStyle='rgba(150,100,50,.06)';
  for(let gx=0;gx<w;gx+=P*10) ctx.fillRect(x+gx,y,P,h);
  ctx.strokeStyle='#5a3820'; ctx.lineWidth=P; ctx.strokeRect(x,y,w,h);
  // Platter well
  ctx.fillStyle='#c8b090'; ctx.fillRect(x+w*.03,y+h*.07,w*.50,h*.80);
  ctx.strokeStyle='#8a6040'; ctx.lineWidth=P; ctx.strokeRect(x+w*.03,y+h*.07,w*.50,h*.80);
  // Controls right half
  const rx=x+w*.60;
  ['#c4432a','#b09070','#b09070'].forEach((_,i)=>{
    ctx.fillStyle=['#c4432a','#b09070','#b09070'][i];
    ctx.fillRect(rx+i*w*.09,y+h*.16,w*.07,h*.15);
    ctx.fillStyle='rgba(255,230,200,.3)'; ctx.fillRect(rx+i*w*.09,y+h*.16,w*.07,P);
  });
  ctx.fillStyle='#c09070'; ctx.fillRect(rx,y+h*.38,w*.055,h*.22);
  ctx.fillStyle='#e8c090'; ctx.fillRect(rx+P,y+h*.38,P*2,P*2);
  const kx=rx+w*.20,ky=y+h*.52,kr=h*.17;
  for(let dy=-kr;dy<kr;dy+=P)for(let dx=-kr;dx<kr;dx+=P){
    const d=Math.sqrt(dx*dx+dy*dy);
    if(d<=kr){ctx.fillStyle=d>kr*.7?'#7a5030':lerpColor('#d4a060','#a07030',d/kr);ctx.fillRect(kx+dx,ky+dy,P,P);}
  }
  ctx.fillStyle='#f0e0b0'; ctx.fillRect(kx,ky-kr*.8,P,kr*.55);
  const vx=rx+w*.07,vy=y+h*.56,vr=h*.1;
  for(let dy=-vr;dy<vr;dy+=P)for(let dx=-vr;dx<vr;dx+=P)
    if(Math.sqrt(dx*dx+dy*dy)<=vr){ctx.fillStyle='#9a7050';ctx.fillRect(vx+dx,vy+dy,P,P);}
  ['#6BA89C','#C4432A','#E8C44A','#8BAF6E'].forEach((c,i)=>{
    ctx.fillStyle=c; ctx.fillRect(rx+i*P*4,y+h*.34,P*3,P*2);
  });
  for(let i=0;i<7;i++){ctx.fillStyle='rgba(90,56,24,.35)';ctx.fillRect(x+w*.04+i*P*4,y+h*.82,P*2,h*.12);}
  ctx.fillStyle='#c8a878'; ctx.fillRect(rx+w*.04,y+h*.80,w*.24,h*.13);
  ctx.strokeStyle='#a08050'; ctx.lineWidth=P*.5||1; ctx.strokeRect(rx+w*.04,y+h*.80,w*.24,h*.13);
  for(let i=0;i<5;i++){ctx.fillStyle='#8a6030';ctx.fillRect(rx+w*.06+i*P*3,y+h*.85,P*2,P*2);}
}

// ── DISC ──────────────────────────────────────────────────────────────────
function drawDisc(ctx,cx,cy,r,type,trackColor,angle,P){
  ctx.save();
  ctx.translate(cx,cy); ctx.rotate(angle*Math.PI/180); ctx.translate(-cx,-cy);
  if(type==='vinyl') drawVinyl(ctx,cx,cy,r,trackColor,P);
  else drawCD(ctx,cx,cy,r,P);
  ctx.restore();
  for(let dy=-P*2;dy<P*2;dy+=P)for(let dx=-P*2;dx<P*2;dx+=P)
    if(Math.sqrt(dx*dx+dy*dy)<P*2){ctx.fillStyle='#444';ctx.fillRect(cx+dx,cy+dy,P,P);}
  for(let dy=-P;dy<P;dy+=P)for(let dx=-P;dx<P;dx+=P)
    if(Math.sqrt(dx*dx+dy*dy)<P){ctx.fillStyle='#888';ctx.fillRect(cx+dx,cy+dy,P,P);}
}

function drawVinyl(ctx,cx,cy,r,c,P){
  for(let dy=-r;dy<r;dy+=P)for(let dx=-r;dx<r;dx+=P){
    const d=Math.sqrt(dx*dx+dy*dy);
    if(d>r||d<P*1.5) continue;
    if(d<r*.36){
      ctx.fillStyle=[c,'#E8C44A',lighten(c,30),'#8BAF6E'][Math.floor((Math.atan2(dy,dx)+Math.PI)/(Math.PI*2)*4)%4];
    }else{
      ctx.fillStyle=['#111','#171717','#1e1e1e'][Math.floor(d/P)%3];
    }
    ctx.fillRect(cx+dx,cy+dy,P,P);
  }
}

function drawCD(ctx,cx,cy,r,P){
  const cols=['#d8d8e8','#e0d8f0','#f0d8e8','#f0e8d8','#f8f0d8','#d8f0d8','#d8f0f0','#d8d8f0'];
  for(let dy=-r;dy<r;dy+=P)for(let dx=-r;dx<r;dx+=P){
    const d=Math.sqrt(dx*dx+dy*dy);
    if(d>r||d<P*1.5) continue;
    ctx.fillStyle=d>r-P*2?'#b0b0c0':cols[Math.floor((Math.atan2(dy,dx)+Math.PI)/(Math.PI*2)*8)%8];
    ctx.fillRect(cx+dx,cy+dy,P,P);
  }
}

// ── TONEARM — rests ON the record when playing ────────────────────────────
function drawTonearm(ctx, pivotX, pivotY, discCX, discCY, discR, playing, P){
  // When playing: arm angled so stylus touches record at ~2 o'clock position
  // When stopped: arm lifted/resting to the side
  const playAngle = Math.atan2(discCY - pivotY, discCX - pivotX) + 0.3;
  const restAngle = playAngle - 0.55;
  const angle = playing ? playAngle : restAngle;

  // Arm length reaches just to the record edge
  const armLen = Math.sqrt((discCX-pivotX)**2 + (discCY-pivotY)**2) * (playing ? 0.92 : 0.85);

  const tipX = pivotX + Math.cos(angle) * armLen;
  const tipY = pivotY + Math.sin(angle) * armLen;

  // Pivot base
  ctx.fillStyle='#c8a050';
  ctx.fillRect(pivotX-P*2, pivotY-P*2, P*5, P*5);
  ctx.fillStyle='#e8c870';
  ctx.fillRect(pivotX-P, pivotY-P, P*3, P*3);

  // Arm
  ctx.strokeStyle='#d4b060'; ctx.lineWidth=P*1.5;
  ctx.beginPath(); ctx.moveTo(pivotX,pivotY); ctx.lineTo(tipX,tipY); ctx.stroke();

  // Headshell at tip
  ctx.fillStyle='#e8c870';
  const hAngle = angle + Math.PI/2;
  ctx.fillRect(tipX-P*2, tipY-P, P*5, P*3);

  // Stylus — red dot touching record
  ctx.fillStyle='#e03020';
  ctx.fillRect(tipX-P*.5, tipY+P*2, P*2, P*3);

  // Counterweight at back of arm
  const cwX = pivotX - Math.cos(angle)*P*8;
  const cwY = pivotY - Math.sin(angle)*P*8;
  for(let dy=-P*2;dy<P*2;dy+=P)for(let dx=-P*2;dx<P*2;dx+=P)
    if(Math.sqrt(dx*dx+dy*dy)<P*2){ctx.fillStyle='#a08040';ctx.fillRect(cwX+dx,cwY+dy,P,P);}
}

// ── DUST COVER — framed around the platter well exactly ───────────────────
function drawDustCover(ctx,x,y,w,h,P){
  ctx.fillStyle='rgba(180,160,215,.4)'; ctx.fillRect(x,y,w,P*2);
  for(let dy=P*2;dy<h;dy+=P)for(let dx=0;dx<w;dx+=P){
    const edge=dx<P*2||dx>w-P*3||dy>h-P*2;
    ctx.fillStyle=edge?'rgba(195,175,230,.35)':(Math.floor(dx/P)+Math.floor(dy/P))%4===0?'rgba(210,195,235,.08)':'rgba(0,0,0,0)';
    ctx.fillRect(x+dx,y+dy,P,P);
  }
  ctx.strokeStyle='rgba(185,155,220,.55)'; ctx.lineWidth=P; ctx.strokeRect(x,y,w,h);
}

function drawVase(ctx,x,y,P){
  ctx.fillStyle='#7080a8';
  for(let dy=0;dy<P*10;dy+=P){
    const ww=P*6-Math.abs(dy-P*5)/(P*5)*P*2;
    ctx.fillRect(x-ww/2,y+dy,ww,P);
  }
  ctx.fillStyle='rgba(130,160,210,.3)'; ctx.fillRect(x-P*2,y+P*2,P*4,P);
  ctx.fillStyle='#4a6838';
  [[-P*2,-P*9],[0,-P*11],[P,-P*8]].forEach(([sx,sy])=>ctx.fillRect(x+sx,y+sy,P,Math.abs(sy)));
  ['#c4432a','#e8b4c4','#c4a8d4'].forEach((c,i)=>{
    const fx=[x-P*2,x,x+P][i],fy=[y-P*9,y-P*11,y-P*8][i];
    ctx.fillStyle=c; ctx.fillRect(fx-P,fy,P*3,P*3); ctx.fillRect(fx,fy-P,P,P*4);
  });
}

function drawNotes(ctx,W,H,a,P){
  [[.16,.42,'#E8C44A'],[.46,.37,'#C4A8D4'],[.72,.44,'#8BAF6E']].forEach(([rx,ry,col],i)=>{
    const y=H*ry-((a*.45+i*90)%(H*.45));
    if(y<0||y>H) return;
    ctx.fillStyle=col; ctx.fillRect(W*rx,y,P*2,P*5); ctx.fillRect(W*rx+P*2,y,P*3,P);
  });
}

function lerpColor(a,b,t){
  const ah=parseInt(a.slice(1),16),bh=parseInt(b.slice(1),16);
  return`#${Math.round(((ah>>16)&255)+((bh>>16&255)-(ah>>16&255))*t).toString(16).padStart(2,'0')}${Math.round(((ah>>8)&255)+((bh>>8&255)-(ah>>8&255))*t).toString(16).padStart(2,'0')}${Math.round((ah&255)+((bh&255)-(ah&255))*t).toString(16).padStart(2,'0')}`;
}
function lighten(hex,amt){
  const n=parseInt(hex.slice(1),16);
  return`#${Math.min(255,((n>>16)&255)+amt).toString(16).padStart(2,'0')}${Math.min(255,((n>>8)&255)+amt).toString(16).padStart(2,'0')}${Math.min(255,(n&255)+amt).toString(16).padStart(2,'0')}`;
}
