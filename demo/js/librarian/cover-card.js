// 책 표지를 보여 줄 수 없을 때 대신 그리는 카드
// 표지 대체 그림 카드: 표지가 없거나 불러오지 못하면, 또는 SHOW_COVERS=false(표지 이용 조건이 확인되지 않을 때의 대안)이면 이 카드를 씁니다.
// 제목·저자와 고요서가가 직접 쓴 한 줄만 담고, 출판사 소개 문구나 표지 그림은 옮기지 않아요.
const SHOW_COVERS=true;
const CARD_LINE=['생각이 고요해지는 한 권','잠들기 전, 한 장만 더','잠시 기대어 쉬어 가요','천천히 걸어도 괜찮아요','주인장이 아끼는 이야기'];
const mixC=(a,b,t)=>{const c=k=>Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t);return '#'+((c(16)<<16)|(c(8)<<8)|c(0)).toString(16).padStart(6,'0')};
const drawTitleCard=(cv,o)=>{const w=cv.width,h=cv.height,x=cv.getContext('2d'),u=w/300,H=Math.round(h*.58),mood=o.mood??3,night=mood===1,S=o.season||'spring',base=o.c??0xcfe0c8;
 let sd=7;for(const ch of (o.book||'')+(o.author||''))sd=(sd*31+ch.charCodeAt(0))>>>0;const rn=()=>{sd=(sd*1103515245+12345)>>>0;return (sd>>>8)/16777216};
 x.save();x.clearRect(0,0,w,h);
 let g=x.createLinearGradient(0,0,0,H);if(night){g.addColorStop(0,'#4f5384');g.addColorStop(1,mixC(base,0x4f5384,.45))}else{g.addColorStop(0,mixC(base,0xffffff,.45));g.addColorStop(1,mixC(base,0xfff6e2,.78))}x.fillStyle=g;x.fillRect(0,0,w,H);
 const cx=w*(.62+rn()*.16),cy=H*.27;
 if(night){x.fillStyle='rgba(255,246,214,.9)';for(let i=0;i<16;i++){x.beginPath();x.arc(rn()*w,rn()*H*.55,(.8+rn()*1.4)*u,0,7);x.fill()}
  const gl=x.createRadialGradient(cx,cy,0,cx,cy,48*u);gl.addColorStop(0,'rgba(255,240,190,.55)');gl.addColorStop(1,'rgba(255,240,190,0)');x.fillStyle=gl;x.fillRect(0,0,w,H);
  x.fillStyle='#fff4cf';x.beginPath();x.arc(cx,cy,19*u,0,7);x.fill();x.fillStyle=mixC(0x4f5384,base,.25);x.beginPath();x.arc(cx+8*u,cy-5*u,16*u,0,7);x.fill()}
 else{const gl=x.createRadialGradient(cx,cy,0,cx,cy,70*u);gl.addColorStop(0,'rgba(255,246,210,.95)');gl.addColorStop(1,'rgba(255,246,210,0)');x.fillStyle=gl;x.fillRect(0,0,w,H);x.fillStyle='#fff3cc';x.beginPath();x.arc(cx,cy,17*u,0,7);x.fill()}
 const TR={spring:[0x8fbf7f,0xa9d77e],summer:[0x5f9a63,0x86bf62],autumn:[0xd98a52,0xe8b66c],winter:[0x8fa89a,0xe9eef0]}[S]||[0x8fbf7f,0xa9d77e];
 const hill=(y0,amp,col,k)=>{x.fillStyle=col;x.beginPath();x.moveTo(0,H+2);x.lineTo(0,y0);x.bezierCurveTo(w*.3,y0-amp*k,w*.65,y0+amp*(1-k),w,y0-amp*.4);x.lineTo(w,H+2);x.closePath();x.fill()};
 hill(H*.66,H*.12,night?mixC(base,0x3a4466,.55):mixC(base,0x9cc58f,.55),.6+rn()*.4);
 // glasshouse on the far hill, window lit warm
 const gx=w*(.2+rn()*.12),gy=H*.66,gw=54*u,gh=26*u;x.fillStyle=night?'rgba(255,226,160,.92)':'rgba(255,250,240,.9)';x.beginPath();x.moveTo(gx,gy);x.lineTo(gx,gy-gh);x.lineTo(gx+gw/2,gy-gh-16*u);x.lineTo(gx+gw,gy-gh);x.lineTo(gx+gw,gy);x.closePath();x.fill();
 x.strokeStyle=night?'rgba(150,110,70,.7)':'rgba(169,130,98,.75)';x.lineWidth=1.6*u;x.stroke();x.beginPath();for(let k=1;k<4;k++){x.moveTo(gx+gw*k/4,gy);x.lineTo(gx+gw*k/4,gy-gh-(k===2?16*u:8*u))}x.moveTo(gx,gy-gh*.5);x.lineTo(gx+gw,gy-gh*.5);x.stroke();
 x.fillStyle=night?'#f4a77e':'#ffe2a0';x.fillRect(gx+gw*.42,gy-11*u,gw*.16,11*u);
 hill(H*.84,H*.1,night?mixC(TR[1],0x2e3a55,.5):mixC(TR[1],S==='winter'?0xffffff:0xfff6e2,S==='winter'?.4:.15),rn());
 // winding path toward the glasshouse
 x.fillStyle=night?'rgba(230,214,178,.55)':'rgba(255,248,230,.9)';x.beginPath();x.moveTo(w*.5,H+2);x.bezierCurveTo(w*.62,H*.9,w*.25,H*.86,gx+gw*.5-3*u,gy);x.lineTo(gx+gw*.5+3*u,gy);x.bezierCurveTo(w*.38,H*.86,w*.82,H*.92,w*.72,H+2);x.closePath();x.fill();
 // low-poly trees
 const nt=4+Math.floor(rn()*2);for(let i=0;i<nt;i++){const tx=w*(.06+i/nt*.92+rn()*.05),ty=H*(.8+rn()*.12),s=(16+rn()*12)*u,tc=night?mixC(TR[0],0x2e3a55,.45):mixC(TR[0],0x000000,rn()*.12);
  x.fillStyle=night?'#4a4058':'#a98262';x.fillRect(tx-1.6*u,ty-2*u,3.2*u,7*u);x.fillStyle=tc;[[0,1],[.55,.75]].forEach(([o,k])=>{x.beginPath();x.moveTo(tx-s*.55*k,ty-o*s);x.lineTo(tx,ty-o*s-s*1.1*k);x.lineTo(tx+s*.55*k,ty-o*s);x.closePath();x.fill()});
  if(S==='winter'){x.fillStyle='#fffaf2';x.beginPath();x.moveTo(tx-s*.2,ty-s*1.1);x.lineTo(tx,ty-s*1.37);x.lineTo(tx+s*.2,ty-s*1.1);x.closePath();x.fill()}
  if(S==='spring'&&!night){x.fillStyle='#f6c6d0';for(let k=0;k<4;k++){x.beginPath();x.arc(tx+(rn()-.5)*s*.7,ty-rn()*s*1.1,2.2*u,0,7);x.fill()}}}
 if(night){x.fillStyle='rgba(255,236,150,.9)';for(let i=0;i<6;i++){x.beginPath();x.arc(rn()*w,H*(.62+rn()*.3),1.5*u,0,7);x.fill()}}
 if(S==='winter'){x.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<22;i++){x.beginPath();x.arc(rn()*w,rn()*H,(1+rn())*u,0,7);x.fill()}}
 if(S==='autumn'&&!night){x.fillStyle='#e8a060';for(let i=0;i<7;i++){x.save();x.translate(rn()*w,rn()*H*.7);x.rotate(rn()*3);x.fillRect(-3*u,-1.5*u,6*u,3*u);x.restore()}}
 x.fillStyle='rgba(255,255,255,.78)';x.font=`700 ${11*u}px "Gowun Dodum", sans-serif`;x.textAlign='left';x.textBaseline='top';x.fillText('고요서가 숲길',18*u,12*u);
 // paper panel: title, author, our own line
 x.fillStyle='#fffaf0';x.fillRect(0,H,w,h-H);x.fillStyle=mixC(base,0xfffaf0,.35);x.fillRect(0,H,w,4*u);
 x.fillStyle='#3d2f27';x.textAlign='center';x.textBaseline='alphabetic';
 const t=o.book||'',mw=w-46*u,wd=t.split(' ');let fs=30,lines=null;const F=()=>x.font=`700 ${fs*u}px "Gowun Batang", serif`,W=s=>x.measureText(s).width;
 for(;fs>=20&&!lines;fs-=2){F();if(fs>=24&&W(t)<=mw){lines=[t];break}let best=null;for(let k=1;k<wd.length;k++){const a=wd.slice(0,k).join(' '),b=wd.slice(k).join(' '),m=Math.max(W(a),W(b));if(m<=mw&&(!best||m<best[0]))best=[m,a,b]}if(best)lines=[best[1],best[2]]}
 if(!lines){fs=20;F();lines=[];let cur='';for(const ch of t){if(W(cur+ch)>mw){lines.push(cur);cur=ch}else cur+=ch}if(cur)lines.push(cur)}
 const lh=fs*1.28*u,ty0=H+(h-H)*.36-((lines.length-1)*lh)/2+fs*.35*u;lines.slice(0,3).forEach((l,k)=>x.fillText(l,w/2+5*u,ty0+k*lh));
 let y=ty0+(Math.min(lines.length,3)-1)*lh+18*u;x.strokeStyle='#d9bd94';x.lineWidth=1.4*u;x.beginPath();x.moveTo(w/2-30*u,y);x.lineTo(w/2-8*u,y);x.moveTo(w/2+18*u,y);x.lineTo(w/2+40*u,y);x.stroke();
 x.fillStyle='#7d9f6e';x.beginPath();x.ellipse(w/2+5*u,y,7*u,3.2*u,-.5,0,7);x.fill();
 if(o.author){x.fillStyle='#6b5a4c';x.font=`${14*u}px "Gowun Dodum", sans-serif`;x.fillText(o.author,w/2+5*u,y+22*u)}
 x.fillStyle='#8a7a68';x.font=`${12*u}px "Gowun Batang", serif`;x.fillText(o.line||CARD_LINE[mood]||'숲길에서 만난 한 권',w/2+5*u,h-16*u);
 // book spine shade
 g=x.createLinearGradient(0,0,14*u,0);g.addColorStop(0,'rgba(60,40,20,.2)');g.addColorStop(1,'rgba(60,40,20,0)');x.fillStyle=g;x.fillRect(0,0,14*u,h);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(14*u,0,1.2*u,h);
 x.restore()};
const cardFonts=o=>document.fonts?Promise.all([['700 30px "Gowun Batang"',o.book||''],['14px "Gowun Dodum"','고요서가 숲길'+(o.author||'')],['12px "Gowun Batang"',o.line||CARD_LINE.join('')+'숲길에서 만난 한 권']].map(([f,t])=>document.fonts.load(f,t||'가'))).catch(()=>{}):Promise.resolve();
const titleCardURL=o=>{const c=document.createElement('canvas');c.width=360;c.height=516;drawTitleCard(c,o);return c.toDataURL('image/jpeg',.9)};
