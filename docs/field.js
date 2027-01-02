/* KANZO Particle Design | Native Canvas 2D. Call destroy() when unmounting. */
(function(global){
  'use strict';
  const {cos,sin,PI,abs,pow,max,min}=Math;
  const tau=2*PI;
  function mount(canvas,options={}){
    const ctx=canvas.getContext('2d',{alpha:true});
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const form=options.form||'crossing';
    const ink=options.ink||'#236aff', accent=options.accent||'#ff392d';
    const control=options.control;
    const shade=options.shade||ink;
    let w=0,h=0,t=0,last=0,raf=0,active=true,paused=media.matches,blocked=false,dead=false;
    if(!ctx){if(control)control.hidden=true;return {resize(){},setPaused(){},suspend(){},destroy(){},get paused(){return true}}}
    function draw(){
      if(!w||!h)return;
      ctx.clearRect(0,0,w,h);
      const phase=t*tau/(options.period||90), small=w<660;
      const n=small?112:184;
      const strand=(row,col,opacity,width,dash,gap,fn)=>{
        ctx.strokeStyle=col;ctx.globalAlpha=min(.99,max(.035,opacity));ctx.lineWidth=width;
        ctx.setLineDash([dash,gap]);ctx.lineDashOffset=-t*2.9+row*1.43;
        ctx.beginPath();
        for(let i=0;i<=n;i++){
          const u=i/n;
          ctx.lineTo(u*w,h*fn(u));
        }
        ctx.stroke();
      };
      if(form==='spike'){
        const count=small?31:46;
        for(let j=0;j<count;j++){
          const v=j/count, x0=.36+v*.29+sin(phase+v*3)*.035;
          strand(j,j%12===3?accent:ink,.42+.48*pow(cos(phase+v*4),2),1.25,2.1,3,u=>{
            const x=u-x0;
            const peak=pow(Math.E,-x*x*500);
            const tail=x>0 ? sin(x*43)*pow(Math.E,-x*9) : 0;
            return .5+v*.37-.47*peak+.24*tail+.024*sin(u*22+v*4-phase);
          });
        }
      }else if(form==='wave'){
        const count=small?30:46;
        for(let j=0;j<count;j++){
          const q=j/(count-1), v=q*2-1;
          strand(j,j%13===2?accent:ink,.36+.48*pow(cos(q*PI+phase*.45),2),1.1,1.8,3.15,u=>{
            const a=pow(sin(PI*u),1.5);
            const beat=sin(3.6*tau*u+q*3.15-phase)*(.61+.35*sin(tau*u*1.5+phase));
            return .49+v*.045+a*(.39*beat+v*.117);
          });
        }
      }else if(form==='orbit'){
        const count=small?38:57;
        for(let j=0;j<count;j++){
          const q=j/count, a=q*tau;
          ctx.globalAlpha=.25+.62*pow(.5+.5*cos(a-1.8+phase),.72);
          ctx.strokeStyle=j%11===3?accent:ink;ctx.lineWidth=1.1;
          ctx.setLineDash([2,3.8]);ctx.lineDashOffset=j*.62-t*2.4;
          ctx.beginPath();
          for(let i=0;i<=n;i++){
            const f=i*tau/n,R=.345+.099*cos(a+.25*sin(2*f-phase));
            ctx.lineTo(w*(.5+R*cos(f)),h*(.51+.67*R*sin(f)+.153*sin(a)+.055*cos(f+phase)));
          }
          ctx.closePath();ctx.stroke();
        }
      }else if(form==='arc'){
        for(let j=0;j<(small?58:88);j++){
          const v=j/(small?58:88);
          strand(j,j%14===0?accent:ink,.87-v*.67,1.05,2.4,3.7,u=>{
            const x=2*u-1;
            return .18+1.03*pow(v,1.28)-(2.9-1.3*v)*x*x+.03*sin(phase+v*3+x*5);
          });
        }
      }else{
        // Two ribbon surfaces. Bend the outer rows away from a narrow crossing.
        const shift=.045*sin(phase);
        for(let layer=0;layer<3;layer++){
          const warm=layer===1, back=layer===0;
          const rows=(small?[19,16,36]:[34,22,55])[layer];
          for(let j=0;j<rows;j++){
            const q=j/(rows-1),v=q-.5;
            const edge=.48+.52*pow(sin(PI*q),.65);
            const col=warm?(j%7===2?ink:accent):(j%15===3?accent:(back?shade:ink));
            const opacity=(back?.4:warm?.75:.96)*edge*(.81+.18*cos(q*6.4+phase));
            const point=small?1.65:2.35;
            strand(j+layer*1.5,col,opacity,small?1.06:1.22,point,(warm?5.75:4.25)*(small?.73:1),u=>{
              const x=(u-.5-shift), bend=sin(x*5.45), g=sin(phase*1.25+u*4.2);
              if(warm)return .44-.24*bend + v*(.13+.2*cos(x*7.7+.54))+.034*g+.034*sin(10*x+q*3.6-phase);
              if(back)return .45-.19*bend + v*(.38-.35*cos(8*x-.38))+.057*cos(phase+x*6.5-q*1.8);
              return .416+.166*bend+v*(.24+.34*sin(7.2*x+.19))+.084*sin(x*9.3+q*2.65+phase*.84)+.027*g;
            });
          }
        }
      }
      ctx.globalAlpha=1;
      const fade=ctx.createLinearGradient(0,0,w,0),inset=small?.1:.135;
      fade.addColorStop(0,'transparent');fade.addColorStop(inset,'black');
      fade.addColorStop(1-inset,'black');fade.addColorStop(1,'transparent');
      ctx.globalCompositeOperation='destination-in';ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='source-over';
    }
    function resize(){
      const box=canvas.getBoundingClientRect();
      if(!box.width||!box.height)return;
      const ratio=min(3,max(2,window.devicePixelRatio||1),Math.sqrt(5200000/(box.width*box.height)),8192/box.width);
      if(w===box.width&&h===box.height&&canvas.width===Math.round(w*ratio))return;
      w=box.width;h=box.height;
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);draw();
    }
    function step(now){
      if(!last)last=now;
      if(now-last>=1000/25-1){t+=min(.085,(now-last)/1000);last=now;draw()}
      raf=requestAnimationFrame(step);
    }
    function sync(){
      cancelAnimationFrame(raf);last=0;
      if(!dead&&!blocked&&!paused&&active&&!document.hidden)raf=requestAnimationFrame(step);
      if(control){
        control.classList.toggle('paused',paused);
        control.title=paused?'Play animation':'Pause animation';
        control.setAttribute('aria-label',control.title);
      }
    }
    function toggle(){paused=!paused;sync()}
    function change(e){paused=e.matches;sync()}
    const io=new IntersectionObserver(([e])=>{active=e.isIntersecting;sync()});
    const ro=new ResizeObserver(resize);
    media.addEventListener('change',change);
    document.addEventListener('visibilitychange',sync);
    control?.addEventListener('click',toggle);ro.observe(canvas);io.observe(canvas);resize();sync();
    return {
      resize,get paused(){return paused},setPaused(flag){paused=flag;sync()},
      suspend(flag){blocked=flag;sync()},
      destroy(){dead=true;sync();ro.disconnect();io.disconnect();media.removeEventListener('change',change);document.removeEventListener('visibilitychange',sync);control?.removeEventListener('click',toggle)}
    };
  }
  global.KanzoField={mount};
})(window);
