// Original stage artwork. Render it once at the display resolution, not on every frame.
(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let seed;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const circle = Math.PI * 2;
  const dot = (x, y, radius, color) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, circle);
    ctx.fillStyle = color;
    ctx.fill();
  };
  function glow(x,y,size,rgb,opacity) {
    const g = ctx.createRadialGradient(x,y,0,x,y,size);
    for (const [p,a] of [[0,1],[.24,.42],[1,0]]) g.addColorStop(p,'rgba('+rgb+','+a*opacity+')');
    dot(x,y,size,g);
  }
  function star(x,y,r) {
    glow(x,y,r*1.8,'255,157,31',.65);
    ctx.fillStyle = '#fff7c0';
    ctx.beginPath();
    ctx.moveTo(x-r*.86,y);
    ctx.quadraticCurveTo(x,y,x,y-r*1.25);
    ctx.quadraticCurveTo(x,y,x+r*.86,y);
    ctx.quadraticCurveTo(x,y,x,y+r*1.25);
    ctx.quadraticCurveTo(x,y,x-r*.86,y);
    ctx.fill();
  }
  function burst(x,y,r) {
    ctx.save();
    ctx.translate(x,y);
    glow(0,0,r,'255,129,33',.22);
    for (let i=0;i<102;i++) {
      const a = circle*(i+rand()*.7)/102;
      const length = r * (.27+.73*rand());
      const dx=Math.sin(a)*length, dy=Math.cos(a)*length;
      const from=.13+rand()*.34;
      const trail=ctx.createLinearGradient(0,0,dx,dy);
      trail.addColorStop(0,'#ffb12c00');
      trail.addColorStop(.72,'#ffc64c8a');
      trail.addColorStop(1,'#ffeb97');
      ctx.strokeStyle=trail;
      ctx.lineWidth=.36+r*rand()*.008;
      ctx.globalAlpha = .26+.69*rand();
      ctx.beginPath();
      ctx.moveTo(dx*from,dy*from);
      ctx.quadraticCurveTo(dx*.72,dy*.7,dx,dy+r*.092);
      ctx.stroke();
      dot(dx,dy+r*.092,ctx.lineWidth*1.04,'#ffef88');
      for(let j=0;j<6;j++){
        const t=.45+rand()*.74;
        dot(t*dx+rand()*3,t*dy+r*.092*t*t+rand()*2,.35+rand()*.97,'#ffce55');
      }
    }
    star(0,0,r*.046);
    ctx.restore();
  }
  function foil(x,y,w,a) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(a);
    ctx.scale(w,w);
    const g = ctx.createLinearGradient(-.5,0,.64,.48);
    ['#be4e00','#ffbf16','#fff393','#ffb109','#cc5301'].forEach((color,i)=>g.addColorStop(i/4,color));
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.moveTo(-.55,-.24);
    ctx.quadraticCurveTo(0,-.16,.58,-.38);
    ctx.lineTo(.47,.1);
    ctx.quadraticCurveTo(.12,.37,-.61,.24);
    ctx.fill();
    ctx.restore();
  }
  // Curved foil streamers at the two sides of the stage.
  function ribbon(x,y,s,mirror) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s*mirror,s);
    const band=(path,stops,x0,x1)=>{
      const g=ctx.createLinearGradient(x0,0,x1,0);
      stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
      ctx.fillStyle=g;
      ctx.fill(new Path2D(path));
    };
    const brass=['#9c2904','#ff9900','#ffe995','#ffa600','#bc4000','#ffbb00','#fff9ba','#ffbb16','#a13201'];
    const back=['#641201','#df6000','#ffb000','#f37f00','#8a1700'];
    band('M65 102 C109 76 107 23 63 27 C46 27 32 44 33 59 L47 74 C40 38 99 31 84 74 Q82 80 65 102',back,33,100);
    band('M-22 113 C7 125 82 109 95 63 C56 116 17 85 -22 97 Z',brass,-18,105);
    band('M33 56 C39 100 129 68 182 -15 Q139 84 66 90 Q36 95 33 56Z',brass,36,207);
    ctx.restore();
  }
  function paint() {
    seed=61821;
    const w=innerWidth,h=innerHeight,scale=Math.min(2,devicePixelRatio||1);
    canvas.width=w*scale;
    canvas.height=h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    const portrait=w/h<1.1;
    const u=Math.min(w/1360,h/870);
    ctx.globalCompositeOperation='lighter';
    for(const side of [0,1]){
      const x=side ? w : 0;
      const sign=side ? -1 : 1;
      const spotX=x+sign*w*.14;
      const beam=ctx.createLinearGradient(spotX,0,spotX+sign*w*.21,h*.64);
      beam.addColorStop(0,'#ffe7a322');beam.addColorStop(1,'#ffae4800');
      ctx.fillStyle=beam;
      ctx.beginPath();
      ctx.moveTo(spotX-80*u,-2);ctx.lineTo(spotX+80*u,-2);
      ctx.lineTo(spotX+sign*w*.42,h*.72);ctx.lineTo(spotX+sign*w*.1,h*.72);ctx.fill();
      glow(spotX,-.025*h,120*u,'255,185,94',.55);
      burst(x+sign*(portrait?.055:.135)*w,h*(portrait?.23:.335),178*u);
      if(!portrait) burst(x+sign*w*.225,h*.475,80*u);
      for(let i=0;i<3;i++) {
        const base=h*(.58+i*.039);
        const g=ctx.createLinearGradient(x,base,x+sign*.46*w,.67*h);
        g.addColorStop(0,'#ffb32c00');g.addColorStop(.32,'#ed89242f');g.addColorStop(.56,'#ffcd4b8a');g.addColorStop(1,'#e75a0900');
        ctx.fillStyle=g;
        ctx.beginPath();ctx.moveTo(x,base);
        ctx.bezierCurveTo(x+sign*w*.17,h*.81,x+sign*w*.29,h*.73,w*.5,h*.60);
        ctx.bezierCurveTo(x+sign*w*.29,h*.76,x+sign*w*.17,h*.81,x,base+.1*h);ctx.fill();
        ctx.lineWidth=1;ctx.strokeStyle=g;ctx.stroke();
      }
    }
    for(let i=0;i<1750;i++){
      const x=rand()*w,y=rand()*h,edge=Math.abs(x/w-.5);
      if(edge<.26&&y<h*.6)continue;
      ctx.globalAlpha=(.13+rand()*.67)*(y>h*.75?.44:1);
      const radius=(rand()**6*2+.24)*Math.max(u,.52);
      if (i%19===0) glow(x,y,radius*11,'255,163,44',.5);
      dot(x,y,radius,'#ffb32a');
    }
    ctx.globalCompositeOperation='source-over';
    if(!portrait) {
      ctx.globalAlpha=.92;
      ribbon(0,h*.473,u*1.03,1);
      ribbon(w,h*.454,u*1.14,-1);
    }
    for(let i=0;i<74;i++){
      let x=rand()*w,y=rand()*h*.77;
      if(Math.abs(x-w/2)<Math.min(w*.36,h*.41) || (portrait&&y>h*.28)) continue;
      ctx.globalAlpha=rand()*.53+.44;
      if(i%4===0) star(x,y,(4+rand()*10)*u);
      else foil(x,y,(5+rand()*17)*u,rand()*circle);
    }
    ctx.globalAlpha=1;
  }
  let timer;
  addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(paint,85)});
  paint();
})();
