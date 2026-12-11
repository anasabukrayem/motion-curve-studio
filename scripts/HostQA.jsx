/* Real AE integration test: only creates/removes its own temporary objects. No disk writes. */
var MCS_TEST={};
(function(){
 var root=File($.fileName).parent.parent,folder=null,comp=null,checks=0,failures=[],previous=app.project?app.project.activeItem:null;
 function check(ok,label){checks++;if(!ok)failures.push(label);}
 function near(a,b,label){check(isFinite(a)&&Math.abs(a-b)<0.08,label+' actual='+a+' expected='+b);}
 function keys(p,a,b){p.setValueAtTime(.5,a);p.setValueAtTime(2.5,b);for(var k=1;k<=2;k++){p.setInterpolationTypeAtKey(k,KeyframeInterpolationType.LINEAR,KeyframeInterpolationType.LINEAR);p.setSelectedAtKey(k,true);}return p;}
 function slider(name,a,b){var l=comp.layers.addShape();l.name=name;var effect=l.property('ADBE Effect Parade').addProperty('ADBE Slider Control');return keys(effect.property(1),a,b);}
 try{
  $.evalFile(File(root.fsName+'/dist/MotionCurveStudio.jsx'));var api=MCS_TEST.api,C=api.core;
  if(!app.project)app.newProject();folder=app.project.items.addFolder('MCS QA temporary');comp=app.project.items.addComp('MCS QA temporary',1440,900,1,4,30);comp.parentFolder=folder;
  var up=slider('Numeric ascending',-20,340),down=slider('Numeric descending',250,-90),still=slider('Stationary',40,40);
  var l=comp.layers.addShape();l.name='2D numeric scale';l.threeDLayer=false;var scale=keys(l.property('ADBE Transform Group').property('ADBE Scale'),[20,130],[160,45]);
  var l3=comp.layers.addShape();l3.name='3D numeric scale';l3.threeDLayer=true;var scale3=keys(l3.property('ADBE Transform Group').property('ADBE Scale'),[25,150,60],[140,30,180]);
  var pathLayer=comp.layers.addShape();pathLayer.name='Straight spatial';pathLayer.threeDLayer=false;var spatial=keys(pathLayer.property('ADBE Transform Group').property('ADBE Position'),[120,300],[1100,600]);
  var zeroTangent=[];for(var zd=0;zd<spatial.keyOutSpatialTangent(1).length;zd++)zeroTangent.push(0);spatial.setSpatialAutoBezierAtKey(1,false);spatial.setSpatialAutoBezierAtKey(2,false);spatial.setSpatialTangentsAtKey(1,zeroTangent,zeroTangent);spatial.setSpatialTangentsAtKey(2,zeroTangent,zeroTangent);
  var properties=[up,down,still,scale,scale3];
  for(var rateIndex=0;rateIndex<4;rateIndex++){
   comp.frameRate=[24,25,30,60][rateIndex];
   for(var ci=0;ci<C.presets.length;ci++){
    var c=C.presets[ci].curve;for(var sel=0;sel<properties.length;sel++){properties[sel].setSelectedAtKey(1,true);properties[sel].setSelectedAtKey(2,true);}var result=api.apply(comp,c,properties);check(result.pairs===5,'five numeric properties applied');
    for(var pi=0;pi<properties.length;pi++){
     var p=properties[pi],a=p.keyValue(1),b=p.keyValue(2);check(p.numKeys===2&&p.keyTime(1)===.5&&p.keyTime(2)===2.5,'times/count preserved');
     check(p.keyOutInterpolationType(1)===KeyframeInterpolationType.BEZIER&&p.keyInInterpolationType(2)===KeyframeInterpolationType.BEZIER,'native interpolation');check(p.keyInInterpolationType(1)===KeyframeInterpolationType.LINEAR&&p.keyOutInterpolationType(2)===KeyframeInterpolationType.LINEAR,'outside interpolation types preserved');
     for(var step=0;step<=16;step++){
      var t=step/16,actual=p.valueAtTime(.5+2*t,false),progress=C.sample(c,t);
      if(typeof a==='number')near(actual,a+(b-a)*progress,'numeric curve '+ci+' property '+pi+' sample '+step);
      else for(var d=0;d<a.length;d++)near(actual[d],a[d]+(b[d]-a[d])*progress,'vector curve '+ci+' dim '+d+' sample '+step);
     }
    }
    spatial.setSelectedAtKey(1,true);spatial.setSelectedAtKey(2,true);if(C.spatialSafe(c)){
     check(api.apply(comp,c,[spatial]).pairs===1,'straight spatial applied');for(var ss=0;ss<=16;ss++){var st=ss/16,v=spatial.valueAtTime(.5+2*st,false);near(v[0],120+980*C.sample(c,st),'spatial X');near(v[1],300+300*C.sample(c,st),'spatial Y');}
    }else check(api.inspect(comp,c,[spatial]).pairs===0,'spatial overshoot rejected');
   }
  }
  var exp=slider('Expression guard',0,100);exp.expression='value + 1';check(api.inspect(comp,C.presets[0].curve,[exp]).pairs===0,'expression skipped');check(exp.expression==='value + 1','expression unchanged');
  var hold=slider('Hold guard',0,100);hold.setInterpolationTypeAtKey(1,KeyframeInterpolationType.HOLD,KeyframeInterpolationType.HOLD);check(api.inspect(comp,C.presets[0].curve,[hold]).pairs===0,'Hold skipped');
  var gap=slider('Gap guard',0,100);gap.setValueAtTime(1.5,40);for(var k=1;k<=3;k++)gap.setSelectedAtKey(k,k!==2);check(api.inspect(comp,C.presets[0].curve,[gap]).pairs===0,'unselected middle skipped');
  var curveLayer=comp.layers.addShape();curveLayer.threeDLayer=false;var curved=keys(curveLayer.property('ADBE Transform Group').property('ADBE Position'),[0,0],[500,500]);var curvedZero=[],curvedOut=[];for(var cd=0;cd<curved.keyOutSpatialTangent(1).length;cd++){curvedZero.push(0);curvedOut.push(cd===0?80:0);}curved.setSpatialAutoBezierAtKey(1,false);curved.setSpatialTangentsAtKey(1,curvedZero,curvedOut);check(api.inspect(comp,C.presets[0].curve,[curved]).pairs===0,'curved path skipped');
  var locked=slider('Locked guard',0,100);locked.propertyGroup(locked.propertyDepth).locked=true;check(api.inspect(comp,C.presets[0].curve,[locked]).pairs===0,'locked layer skipped');
  var multi=slider('Multiple segments',0,200);multi.setValueAtTime(1.5,60);for(var mk=1;mk<=3;mk++)multi.setSelectedAtKey(mk,true);check(api.apply(comp,C.presets[0].curve,[multi]).pairs===2,'shared middle key');near(multi.valueAtTime(1,false),30,'first interval');near(multi.valueAtTime(2,false),130,'second interval');
  // Snapshot rollback after an injected setter failure, with real AE property writes.
  var rollback=slider('Rollback guard',10,90),beforeOut=rollback.keyOutTemporalEase(1),beforeIn=rollback.keyInTemporalEase(2),failedOnce=false,proxy={};
  var attrs=['name','propertyType','propertyValueType','propertyDepth','parentProperty','selectedKeys','isSpatial'];for(var at=0;at<attrs.length;at++)proxy[attrs[at]]=rollback[attrs[at]];
  var methods=['propertyGroup','keyTime','keyValue','keyInInterpolationType','keyOutInterpolationType','keyInTemporalEase','keyOutTemporalEase','keyTemporalAutoBezier','keyTemporalContinuous','setInterpolationTypeAtKey','setTemporalAutoBezierAtKey','setTemporalContinuousAtKey'];
  function forward(n){proxy[n]=function(){return rollback[n].apply(rollback,arguments);};}for(var m=0;m<methods.length;m++)forward(methods[m]);
  proxy.setTemporalEaseAtKey=function(){if(!failedOnce){failedOnce=true;throw Error('QA injected failure');}return rollback.setTemporalEaseAtKey.apply(rollback,arguments);};
  var caught=false;try{api.apply(comp,C.presets[0].curve,[proxy]);}catch(expected){caught=true;}check(caught,'injected failure reported');check(rollback.keyOutInterpolationType(1)===KeyframeInterpolationType.LINEAR,'rollback interpolation restored');near(rollback.keyOutTemporalEase(1)[0].speed,beforeOut[0].speed,'rollback speed restored');
  var encoded=C.encode([{name:'QA custom',curve:[.32,.1,.7,.9]}]);check(C.decode(encoded)[0].name==='QA custom','library interchange');
 }catch(e){failures.push('Exception: '+e.toString()+' line '+e.line);}
 finally{MCS_TEST=null;if(comp)try{comp.remove();}catch(ignored){}if(folder)try{folder.remove();}catch(ignoredFolder){}if(previous&&previous instanceof CompItem)try{previous.openInViewer();}catch(ignoredView){}}
 var result='MOTION CURVE STUDIO — HOST QA\nAfter Effects '+app.version+'\n'+checks+' assertions\n'+(failures.length?'FAIL: '+failures.length+'\n'+failures.slice(0,14).join('\n'):'PASS — all checks succeeded.')+'\nTemporary QA composition removed. Existing projects not saved or edited.';
 try{var file=File(root.fsName+'/local-verification/host-result.txt');if(file.open('w')){file.write(result);file.close();}}catch(ignoredReport){}
 alert(result);
}());
