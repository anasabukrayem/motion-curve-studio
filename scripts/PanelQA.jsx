/* Exercises real ScriptUI controls and native demo creation. No existing keys are edited. */
var MCS_TEST={};
(function(){
 var root=File($.fileName).parent.parent,win=null,embedded=null,comp=null,folder=null,checks=0,failures=[];
 var section='Anas.MotionCurveStudio',old=app.settings.haveSetting(section,'library')?app.settings.getSetting(section,'library'):null;
 function check(ok,label){checks++;if(!ok)failures.push(label);}
 try{
  $.evalFile(File(root.fsName+'/dist/MotionCurveStudio.jsx'));var api=MCS_TEST.api;
  win=api.makeUI(null);var ui=win.mcs,draws=0,draw=ui.chart.onDraw;ui.chart.onDraw=function(){draws++;draw.call(this);};check(ui.fields.length===4,'four coordinate fields');
  var fields=['.3','.1','.7','.9'];for(var i=0;i<4;i++)ui.fields[i].text=fields[i];ui.fields[3].onChange();check(ui.code.text==='mcs:0.3,0.1,0.7,0.9','coordinate editing updates portable code: '+ui.code.text+'; '+ui.report.text);
  
  ui.code.text='mcs:0,0,1,1';ui.load.onClick();check(ui.report.text.indexOf('Error')>=0,'invalid code feedback');
  ui.code.text='mcs:0.2,0.8,0.4,1.4';ui.load.onClick();check(ui.fields[3].text==='1.4','valid overshoot code imported');
  var name='QA '+(new Date()).getTime();ui.name.text=name;ui.save.onClick();check(ui.report.text.indexOf('Saved locally')===0,'preset save: '+ui.report.text);var decoded=api.core.decode(app.settings.getSetting(section,'library'));check(decoded[decoded.length-1].name===name,'persisted preset name');
  ui.remove.onClick();check(ui.report.text.indexOf('Custom preset removed')===0,'preset deletion');
  ui.code.text='mcs:0.42,0,0.58,1';ui.load.onClick();var before=app.project.numItems;ui.demo.onClick();check(ui.report.text.indexOf('Created an independent')===0,'demo button');comp=app.project.activeItem;folder=comp.parentFolder;check(comp instanceof CompItem&&comp.name==='MCS — Native timing study','new demo comp');check(comp.width===1440&&comp.height===900&&comp.numLayers===11,'demo layout/layers');
  var custom=comp.layer('Custom').property('ADBE Transform Group').property('ADBE Position').getSeparationFollower(0);check(custom.numKeys===2&&custom.expression==='','native demo keys, no expression');check(Math.abs(custom.valueAtTime(1.5,false)-720)<.08,'demo midpoint');
  var sizes=[[260,180],[320,240],[390,520],[600,820]];
  for(var w=0;w<sizes.length;w++){win.size=sizes[w];win.onResize();check(ui.scroll.maxvalue>=0,'scroll range');ui.scroll.value=ui.scroll.maxvalue;ui.scroll.onChange();check(Math.abs(ui.content.location.y+ui.scroll.value)<2,'scroll moves content');check(ui.report.bounds.bottom-ui.scroll.value<=ui.viewport.size.height+2&&ui.report.bounds.bottom-ui.scroll.value>0,'report reachable at bottom');check(ui.apply.size.width>30&&ui.demo.size.width>30,'buttons retain size');ui.scroll.value=0;ui.scroll.onChange();}
  embedded=new Window('palette','MCS embedded-panel QA',undefined,{resizeable:true});var panel=embedded.add('panel');var reused=api.makeUI(panel);embedded.layout.layout(true);embedded.show();check(reused===panel&&!(reused instanceof Window),'embedded Panel context reused');var inside=reused.mcs;inside.code.text='mcs:0.3,0.1,0.7,0.9';inside.load.onClick();check(inside.fields[0].text==='0.3','embedded fields/code');reused.size=[390,820];reused.onResize();check(inside.apply.size.width>30,'embedded Apply button visible');check(inside.chart.size.height>=70,'embedded chart visible');
 }catch(e){failures.push('Exception: '+e.toString()+' line '+e.line);}
 finally{
  if(win)try{win.close();}catch(ignored){}if(embedded)try{embedded.close();}catch(ignoredEmbedded){}
  if(comp&&comp.name==='MCS — Native timing study')try{comp.remove();folder.remove();}catch(ignoredComp){}
  try{app.settings.saveSetting(section,'library',old===null?'MCS1':old);}catch(ignoredSettings){}
  MCS_TEST=null;
 }
 var report='MOTION CURVE STUDIO — PANEL QA\nAfter Effects '+app.version+'\n'+checks+' assertions\n'+(failures.length?'FAIL\n'+failures.join('\n'):'PASS — coordinate/code editing, preset persistence, demo creation and palette resizing.');
 try{var file=File(root.fsName+'/local-verification/panel-result.txt');if(file.open('w')){file.write(report);file.close();}}catch(ignoredFile){}
 alert(report);
}());
