import grainUrl from '../ds/assets/grain.png';

/*
 * The moving pictures of the village guide: white silhouettes on a 480×220 stage (drawn at 2×),
 * one scene per card, t running 0→1 over one loop. From the design prototype (docs/work/20261210-village-guide).
 */
export function makeMotion(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue('--' + name).trim();
  const ink = color('night-ground'), snow = color('snow'), frost = color('frost');
  // the card glass's own grain, laid only over what was drawn, so the white figures read as packed snow
  const grain = new Image(); let grainPattern: CanvasPattern | null = null;
  grain.onload = () => { grainPattern = ctx.createPattern(grain, 'repeat'); grainPattern?.setTransform(new DOMMatrix().scale(1.5)); };
  grain.src = grainUrl;
  function addGrain() {
    if (!grainPattern) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = grainPattern;
    ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore();
  }
  const tau = 2 * Math.PI;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const mix = (a: number, b: number, p: number) => a + (b-a)*p;
  function oval(x: number, y: number, rx: number, ry: number, fill: string, angle = 0) {
    ctx.fillStyle=fill; ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);ctx.fill();
  }
  function character(x: number, y: number, size: number, stride: number, radius = 0) {
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    const step=Math.sin(stride);
    const height=radius ? .69+.09*ease((radius-22)/15) : .78;
    ctx.scale(.78,height);
    for(const phase of [step,-step]) {
      oval(1+phase*8,-8-Math.max(0,-phase)*3,13,7,snow,-phase*.12);
    }
    const bob=Math.abs(step)*1.5;
    ctx.translate(0,-bob);
    ctx.fillStyle=snow;
    ctx.beginPath();ctx.moveTo(-16,-74);
    ctx.bezierCurveTo(-30,-64,-39,-40,-40,-26);
    ctx.quadraticCurveTo(-42,-15,-28,-16);
    ctx.quadraticCurveTo(-4,-13,19,-20);
    ctx.quadraticCurveTo(29,-28,24,-54);
    ctx.quadraticCurveTo(17,-77,-16,-74);ctx.fill();
    oval(8,-100,35,33,snow,-.22);
    oval(19,-136,13,12,snow);
    const handX=radius ? (22+radius*.14)/.78 : 2+step*16;
    const handY=radius ? -radius*1.5/height+bob : -39+Math.abs(step)*3;
    ctx.strokeStyle=snow;ctx.lineWidth=16;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(4,-65);
    ctx.quadraticCurveTo(radius ? 14 : handX-4,radius ? handY+6 : -49,handX,handY);ctx.stroke();
    oval(handX,handY,9,11,snow,-.28);
    ctx.restore();
  }
  function snowman(x: number, y: number, scale: number, hatAmount: number) {
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    oval(0,-35,44,38,snow,-.06);
    oval(-1,-88,32,30,snow,.04);
    const lift=1-hatAmount;
    ctx.translate(5+44*lift,-115-35*lift);ctx.rotate(.12+lift*.34);
    ctx.fillStyle=snow;ctx.beginPath();ctx.roundRect(-17,-24,34,26,4);ctx.fill();
    oval(0,0,28,5,snow);
    ctx.restore();
  }
  function prints(x: number, y: number, alpha: number) {
    ctx.save();ctx.globalAlpha=alpha*.49;
    for(let i=0;i<5;i++) {
      ctx.globalAlpha=alpha*(.10+i*.07);
      oval(x+i*14,y+Math.sin(i*2.7)*3,6.5,2.65,snow,-.28);
    }
    ctx.restore();
  }
  function softLabel(x: number, y: number, w: number, label: string, message = false) {
    ctx.fillStyle=frost;ctx.beginPath();ctx.roundRect(x-w/2,y-12,w,24,12);ctx.fill();
    ctx.fillStyle=ink;ctx.font='600 15px "Pretendard Variable",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x+(message?6:0),y+.5);
    if(message) oval(x-w/2+12,y,3.5,3.5,color('lamp'));
  }
  function card(x: number, y: number, amount: number) {
    ctx.save();ctx.globalAlpha=amount;ctx.translate(x,y+9*(1-amount));
    ctx.fillStyle=snow;ctx.beginPath();ctx.roundRect(-62,-50,124,98,12);ctx.fill();
    ctx.fillStyle=ink;ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.font='600 13px "Pretendard Variable",sans-serif';ctx.fillText('내 눈사람 카드',-48,-31);
    ctx.font='500 13px "Pretendard Variable",sans-serif';ctx.fillText('눈송이',-48,-6);
    ctx.fillText('반가워요!'.slice(0,Math.ceil(5*amount)),-48,15);
    ctx.fillStyle=ink;ctx.fillRect(-48,29,96,1);ctx.restore();
  }
  function contact(x: number, y: number, r = 8) {
    ctx.save();ctx.strokeStyle=frost;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.stroke();
    oval(x,y,2.7,2.7,snow);ctx.restore();
  }
  function dragHint(x: number, y: number, progress: number) {
    const dx=36*progress, dy=-14*progress;
    ctx.save();ctx.strokeStyle=frost;ctx.lineWidth=1.5;ctx.setLineDash([2,4]);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();ctx.restore();
    contact(x+dx,y+dy);
  }
  return function paint(index: number, t: number, finger: boolean) {
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,480,220);
    ctx.globalAlpha=1;
    if(index===0) {
      const x=mix(203,296,ease(t/.88)), phase=t*4*tau;
      prints(x-95,180,1);character(x,180,1.18,phase);
      if(finger) dragHint(316,165,ease(t/.48));
    } else if(index===1) {
      const run=ease(t/.52), stack=ease((t-.57)/.25);
      const x=mix(176,252,run), r=mix(22,37,run);
      prints(x-86,180,1);
      character(x,180,1,run*3*tau+.6,r);
      const squash=Math.sin(run*3*tau)*.035;
      oval(x+r+22,180-r,r*(1+squash),r*(.96-squash),snow,-.12+run*.2);
      if(finger && t<.55) {
        ctx.save();ctx.globalAlpha*=.82;contact(108,164,17);
        ctx.strokeStyle=snow;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(108,165,6,0,tau);ctx.stroke();
        ctx.beginPath();ctx.arc(108,163,8,3.55,5.8);ctx.stroke();ctx.restore();
        dragHint(346,176,ease(t/.42));
      }
      if(t>.48) {
        const alpha=ease((t-.48)/.09);
        ctx.save();ctx.globalAlpha*=alpha;
        oval(mix(368,x+r+22,stack),mix(159,92,stack)-27*Math.sin(Math.PI*stack),25,23,snow);
        ctx.restore();
      }
    } else if(index===2) {
      const attach=ease((t-.24)/.38);
      snowman(247,184,1.04,attach);
      if(finger && t>.18 && t<.6) contact(255,66,7+3*Math.sin(attach*Math.PI));
    } else if(index===3) {
      const open=ease((t-.12)/.25);
      snowman(200,188,.97,1);
      card(318,108,open);
    } else {
      const walk=ease(t/.53), reveal=ease((t-.45)/.18);
      character(mix(144,213,walk),186,.69,t<.53?t*tau*4:0);
      snowman(286,185,.76,1);
      softLabel(287,74,74,'소복이',true);
      ctx.save();ctx.globalAlpha*=reveal;
      softLabel(290,40-3*reveal,132,'눈길 조심해요!');
      oval(304,54,3,2.5,frost);ctx.restore();
    }
    ctx.globalAlpha=1;
    addGrain();
  }
}
