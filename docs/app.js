/* Motion Curve Studio browser workbench. No external dependencies or requests. */
(() => {
 'use strict';
 const C=MCSCore,$=id=>document.getElementById(id),ids=['x1','y1','x2','y2'];
 let curve=[.42,0,.58,1],selected='builtin:0',custom=[],progress=0,playing=false,last=0,clock=0;
 const storageKey='anas.motionCurveStudio.library.v1';
 function message(text){$('message').textContent=text;}
 try{custom=C.decode(localStorage.getItem(storageKey)||'');}catch(e){message('Local library unavailable. You can still use curve codes.');}
 function point(x,y){return [50+x*500,465-(y+.8)/2.6*430];}
 function pathFor(c){return `M ${point(0,0).join(' ')} C ${point(c[0],c[1]).join(' ')}, ${point(c[2],c[3]).join(' ')}, ${point(1,1).join(' ')}`;}
 function mini(c){return `<svg class="mini" viewBox="0 0 44 24" aria-hidden="true"><path d="M 1 22 C ${1+c[0]*42} ${22-c[1]*20},${1+c[2]*42} ${22-c[3]*20},43 2"/></svg>`;}
 function button(item,key){const b=document.createElement('button');b.className='preset'+(selected===key?' active':'');b.type='button';b.setAttribute('aria-pressed',selected===key?'true':'false');const span=document.createElement('span');span.textContent=item.name;b.append(span);b.insertAdjacentHTML('beforeend',mini(item.curve));b.addEventListener('click',()=>{selected=key;set(item.curve,item.name);library();});return b;}
 function library(){
  $('presets').replaceChildren(...C.presets.map((p,i)=>button(p,'builtin:'+i)));
  $('custom').replaceChildren(...custom.map((p,i)=>button(p,'custom:'+i)));
  $('count').textContent=custom.length+' / 20';$('delete').disabled=!selected.startsWith('custom:');
 }
 function render(){
  ids.forEach((id,i)=>{$(id).value=String(Math.round(curve[i]*10000)/10000);$(id).removeAttribute('aria-invalid');});
  $('curve').setAttribute('d',pathFor(curve));$('linear').setAttribute('d',`M ${point(0,0)} L ${point(1,1)}`);
  [[0,0,'start'],[1,1,'end'],[curve[0],curve[1],'h1'],[curve[2],curve[3],'h2']].forEach(([x,y,id])=>{const p=point(x,y);$(id).setAttribute('cx',p[0]);$(id).setAttribute('cy',p[1]);});
  $('tangent1').setAttribute('d',`M ${point(0,0)} L ${point(curve[0],curve[1])}`);$('tangent2').setAttribute('d',`M ${point(1,1)} L ${point(curve[2],curve[3])}`);
  ['h1','h2'].forEach((id,i)=>{$(id).setAttribute('aria-valuemin','.01');$(id).setAttribute('aria-valuemax','.99');$(id).setAttribute('aria-valuenow',curve[i*2]);$(id).setAttribute('aria-valuetext',`X ${curve[i*2].toFixed(3)}, Y ${curve[i*2+1].toFixed(3)}`);});
  $('code').value=C.code(curve);$('speedOut').textContent=C.velocity(curve,0).toFixed(2)+'×';$('speedIn').textContent=C.velocity(curve,1).toFixed(2)+'×';
  const values=Array.from({length:401},(_,i)=>C.sample(curve,i/400));$('range').textContent=Math.min(...values).toFixed(2)+' → '+Math.max(...values).toFixed(2);
  $('support').textContent=C.spatialSafe(curve)?'Numeric 1D/2D/3D keys and straight spatial paths. Times and values are preserved.':'Overshoot / anticipation: numeric keys and separated dimensions. Spatial paths are skipped.';
  const speeds=Array.from({length:201},(_,i)=>C.velocity(curve,i/200)),low=Math.min(0,...speeds),high=Math.max(1,...speeds),sy=v=>88-(v-low)/(high-low)*76;
  $('speedPath').setAttribute('d',speeds.map((v,i)=>(i?'L':'M')+(i*3).toFixed(2)+' '+sy(v).toFixed(2)).join(' '));$('zero').setAttribute('d',`M 0 ${sy(0)} L 600 ${sy(0)}`);$('velocity').setAttribute('aria-label',`Normalized velocity graph; visible range ${low.toFixed(2)} to ${high.toFixed(2)} times average speed`);
  preview();
 }
 function set(c,name='Custom curve'){curve=C.validate(c).slice();$('curveName').textContent=name;progress=0;clock=0;render();}
 function edit(c){selected='';set(c);library();}
 ids.forEach(id=>$(id).addEventListener('change',()=>{try{edit(ids.map(n=>$(n).value));message('Curve updated.');}catch(e){$(id).setAttribute('aria-invalid','true');message(e.message);}}));
 const ns='http://www.w3.org/2000/svg';for(let i=0;i<=4;i++){const t=document.createElementNS(ns,'text');t.setAttribute('x',50+i*125);t.setAttribute('y',488);t.setAttribute('class','axis');t.textContent=(i/4).toFixed(2);$('axes').append(t);}for(const y of [0,1]){const t=document.createElementNS(ns,'text');t.setAttribute('x',15);t.setAttribute('y',point(0,y)[1]+4);t.setAttribute('class','axis');t.textContent=y.toFixed(1);$('axes').append(t);}
 ['h1','h2'].forEach((id,index)=>{
  const handle=$(id);let dragging=false;
  handle.addEventListener('pointerdown',e=>{dragging=true;handle.setPointerCapture(e.pointerId);e.preventDefault();});
  handle.addEventListener('pointermove',e=>{if(!dragging)return;const p=$('graph').createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform($('graph').getScreenCTM().inverse()),next=curve.slice();next[index*2]=C.clamp((q.x-50)/500,.01,.99);next[index*2+1]=C.clamp((465-q.y)/430*2.6-.8,-.8,1.8);edit(next);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,()=>{dragging=false;});
  handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const n=curve.slice(),step=e.shiftKey?.05:.01;if(e.key==='ArrowLeft'||e.key==='ArrowRight')n[index*2]=C.clamp(n[index*2]+(e.key==='ArrowRight'?step:-step),.01,.99);else n[index*2+1]=C.clamp(n[index*2+1]+(e.key==='ArrowUp'?step:-step),-.8,1.8);edit(n);});
 });
 $('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(C.code(curve));message('Curve code copied.');}catch(e){$('code').focus();$('code').select();message('Select and copy the curve code with your keyboard.');}});
 $('load').addEventListener('click',()=>{try{edit(C.parse($('code').value.trim()));message('Curve code loaded.');}catch(e){message(e.message);}});
 $('save').addEventListener('click',()=>{try{const name=C.name($('presetName').value),next=custom.slice(),index=next.findIndex(p=>p.name===name),item={name,curve:curve.slice()};if(index>=0)next[index]=item;else next.push(item);const encoded=C.encode(next);localStorage.setItem(storageKey,encoded);custom=next;selected='custom:'+(index>=0?index:next.length-1);$('curveName').textContent=name;library();message('Saved in this browser. Copy the code to share it.');}catch(e){message(e.message);}});
 $('delete').addEventListener('click',()=>{if(!selected.startsWith('custom:'))return;try{const next=custom.slice();next.splice(Number(selected.split(':')[1]),1);localStorage.setItem(storageKey,C.encode(next));custom=next;selected='builtin:0';set(C.presets[0].curve,'Balanced');library();message('Custom preset removed.');}catch(e){message(e.message);}});
 function preview(){
  const y=C.sample(curve,progress);$('linearDot').style.left=(progress*100)+'%';$('customDot').style.left=(y*100)+'%';const p=point(progress,y);$('cursor').setAttribute('cx',p[0]);$('cursor').setAttribute('cy',p[1]);$('tile').style.transform=`scale(${.65+y*.7}) rotate(${y*90-45}deg)`;$('scrub').value=Math.round(progress*1000);$('time').textContent=(progress*Number($('duration').value)).toFixed(2)+' / '+Number($('duration').value).toFixed(2)+' s';
 }
 function playState(){ $('play').textContent=playing?'Pause Ⅱ':'Play ↗';$('play').setAttribute('aria-pressed',String(playing)); }
 $('play').addEventListener('click',()=>{if(!playing&&progress===1){progress=0;clock=0;}playing=!playing;last=0;playState();});
 $('restart').addEventListener('click',()=>{progress=0;clock=0;last=0;preview();});
 $('scrub').addEventListener('input',()=>{playing=false;playState();progress=Number($('scrub').value)/1000;clock=progress*Number($('duration').value);preview();});
 $('duration').addEventListener('change',()=>{progress=0;clock=0;last=0;preview();});
 document.addEventListener('visibilitychange',()=>{last=0;});
 function frame(time){if(playing&&!document.hidden){if(last){clock+=(time-last)/1000;const duration=Number($('duration').value);if(clock>duration+.6)clock%=duration+.6;progress=Math.min(1,clock/duration);preview();}last=time;}requestAnimationFrame(frame);}
 library();render();playState();requestAnimationFrame(frame);
})();
