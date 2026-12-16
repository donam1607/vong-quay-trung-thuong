// A still, resolution-independent fan of champagne threads on either edge.
(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  function sweep(width,height,mirror) {
    ctx.save();
    if (mirror) {
      ctx.translate(width,height*.99);
      ctx.scale(-1,-1);
    }
    const size=Math.min(width*.37,height*.76);
    ctx.scale(size/600,height/1000);
    const gold=ctx.createLinearGradient(-10,0,600,0);
    gold.addColorStop(0,'#b28040');
    gold.addColorStop(.34,'#dbaf6a');
    gold.addColorStop(.55,'#b47f35');
    gold.addColorStop(.86,'#d0ab64');
    gold.addColorStop(1,'#cba55600');
    ctx.strokeStyle=gold;
    for(let i=0;i<40;i++){
      const t=i/39;
      ctx.beginPath();
      ctx.moveTo(-25,120+t*363);
      ctx.bezierCurveTo(140+t*92,515+102*t,252-38*t,720-392*t,625,664-90*t);
      ctx.globalAlpha=i===0 || i===39 ? .58 : .26;
      ctx.lineWidth=i===0 || i===39 ? 1.3 : .85;
      ctx.stroke();
    }
    ctx.restore();
  }
  function paint(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width || !height)return;
    const density=Math.min(2.5,devicePixelRatio || 1);
    canvas.width=Math.round(width*density);
    canvas.height=Math.round(height*density);
    ctx.setTransform(density,0,0,density,0,0);
    const scale=Math.min(1.45,width/1440,height/720);
    ctx.globalAlpha=1;
    sweep(width,height,false);
    sweep(width,height,true);

    // Small points of light follow the sweep and leave the center clear.
    for(const [x,y,r] of [[.1,.29,7],[.19,.4,3],[.153,.64,4],[.081,.666,2.6],
        [.856,.2,4.6],[.915,.51,8],[.814,.57,3.7],[.863,.676,2.6]]){
      ctx.save();
      ctx.translate(x*width,y*height);
      ctx.scale(r*scale,r*scale);
      ctx.fillStyle='#ba8e49';
      ctx.beginPath();
      ctx.moveTo(0,-1.4);
      ctx.quadraticCurveTo(.04,0,1,0);
      ctx.quadraticCurveTo(.04,0,0,1.4);
      ctx.quadraticCurveTo(-.04,0,-1,0);
      ctx.quadraticCurveTo(-.04,0,0,-1.4);
      ctx.fill();
      ctx.restore();
    }
  }
  new ResizeObserver(paint).observe(canvas);
})();
