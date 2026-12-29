/* Motion Curve Studio 1.0.0 | Anas Abukrayem | MIT */
/* Native AE adapter. No expressions, extra keys, retiming, disk writes or networking. */
(function(context){
/* Motion Curve Studio | Anas Abukrayem | MIT | ES3-compatible math. */
var MCSCore = (function () {
    var presets = [
        {name:'Balanced', curve:[0.42,0,0.58,1]},
        {name:'Linear', curve:[0.333333,0.333333,0.666667,0.666667]},
        {name:'Build momentum', curve:[0.55,0.055,0.675,0.19]},
        {name:'Soft arrival', curve:[0.215,0.61,0.355,1]},
        {name:'Quick settle', curve:[0.2,0,0.2,1]},
        {name:'Anticipate', curve:[0.45,-0.4,0.7,0.2]},
        {name:'Overshoot', curve:[0.2,0.8,0.4,1.4]},
        {name:'Tight S', curve:[0.75,0,0.25,1]}
    ];
    function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
    function validate(c){
        if(!c || c.length!==4)throw Error('Four handle coordinates are required.');
        var out=[];
        for(var i=0;i<4;i++){
            if(typeof c[i]==='string' && !/^\s*-?(?:\d+(?:\.\d*)?|\.\d+)\s*$/.test(c[i]))throw Error('Coordinates must be complete decimal numbers.');
            var n=Number(c[i]),lo=(i===0||i===2)?0.01:-0.8,hi=(i===0||i===2)?0.99:1.8;
            if(!isFinite(n)||n<lo||n>hi)throw Error((i===0||i===2)?'Handle X must be 0.01–0.99.':'Handle Y must be -0.8–1.8.');
            out.push(n);
        }
        return out;
    }
    function bez(u,a,b){var v=1-u;return 3*v*v*u*a+3*v*u*u*b+u*u*u;}
    function derivative(u,a,b){var v=1-u;return 3*v*v*a+6*v*u*(b-a)+3*u*u*(1-b);}
    function parameter(c,x){
        if(x<=0)return 0;if(x>=1)return 1;
        var a=0,b=1,u=0.5;
        // Bisection handles crossing X handles and flat derivatives reliably.
        for(var i=0;i<48;i++){u=(a+b)/2;if(bez(u,c[0],c[2])<x)a=u;else b=u;}
        return (a+b)/2;
    }
    function sample(c,x){if(x<=0)return 0;if(x>=1)return 1;return bez(parameter(c,x),c[1],c[3]);}
    function velocity(c,x){var u=parameter(c,clamp(x,0,1));return derivative(u,c[1],c[3])/derivative(u,c[0],c[2]);}
    function ease(c,delta,seconds){
        c=validate(c);if(!isFinite(delta)||!isFinite(seconds)||seconds<=0)throw Error('A finite interval and value difference are required.');
        return {outSpeed:delta/seconds*c[1]/c[0],outInfluence:100*c[0],inSpeed:delta/seconds*(1-c[3])/(1-c[2]),inInfluence:100*(1-c[2])};
    }
    function spatialSafe(c){return c[1]>=0&&c[1]<=1&&c[3]>=0&&c[3]<=1;}
    function code(c){c=validate(c);var a=[];for(var i=0;i<4;i++)a.push(String(Math.round(c[i]*1000000)/1000000));return 'mcs:'+a.join(',');}
    function parse(s){if(typeof s!=='string'||s.substr(0,4)!=='mcs:')throw Error('Use a code beginning mcs:.');return validate(s.substr(4).split(','));}
    function name(s){s=String(s).replace(/^\s+|\s+$/g,'');if(!s||s.length>40||/[|\r\n]/.test(s))throw Error('Preset names need 1–40 characters without | or line breaks.');return s;}
    function encode(items){if(items.length>20)throw Error('The custom library is limited to 20 presets.');var lines=['MCS1'];for(var i=0;i<items.length;i++)lines.push(name(items[i].name)+'|'+code(items[i].curve));return lines.join('\n');}
    function decode(s){if(!s)return [];var lines=String(s).split('\n');if(lines.shift()!=='MCS1'||lines.length>20)throw Error('Invalid custom preset library.');var out=[],names={};for(var i=0;i<lines.length;i++){var pair=lines[i].split('|');if(pair.length!==2)throw Error('Invalid preset row.');var n=name(pair[0]);if(names['$'+n])throw Error('Duplicate preset name.');names['$'+n]=true;out.push({name:n,curve:parse(pair[1])});}return out;}
    return {presets:presets,validate:validate,bez:bez,derivative:derivative,parameter:parameter,sample:sample,velocity:velocity,ease:ease,spatialSafe:spatialSafe,code:code,parse:parse,name:name,encode:encode,decode:decode,clamp:clamp};
}());
if(typeof module!=='undefined'&&module.exports)module.exports=MCSCore;

    function easeCopy(list){var out=[];for(var i=0;i<list.length;i++)out.push({speed:list[i].speed,influence:list[i].influence});return out;}
    function hostEase(list){var out=[];for(var i=0;i<list.length;i++)out.push(new KeyframeEase(list[i].speed,list[i].influence));return out;}
    function snapshot(p,k){return {key:k,time:p.keyTime(k),value:p.keyValue(k),inType:p.keyInInterpolationType(k),outType:p.keyOutInterpolationType(k),inEase:easeCopy(p.keyInTemporalEase(k)),outEase:easeCopy(p.keyOutTemporalEase(k)),auto:p.keyTemporalAutoBezier(k),continuous:p.keyTemporalContinuous(k)};}
    function label(p){var parts=[p.name],g=p;try{while(g.parentProperty){g=g.parentProperty;parts.unshift(g.name);}}catch(ignored){}return parts.join(' / ');}
    function numeric(v){if(typeof v==='number')return isFinite(v);if(v&&v.length){for(var i=0;i<v.length;i++)if(typeof v[i]!=='number'||!isFinite(v[i]))return false;return true;}return false;}
    function zero(v){for(var i=0;i<v.length;i++)if(Math.abs(v[i])>0.000001)return false;return true;}
    function inspect(comp,c,properties){
        c=MCSCore.validate(c);if(!(comp instanceof CompItem))throw Error('Open a composition and select adjacent keyframes.');
        var props=properties||comp.selectedProperties,groups=[],skipped=[],pairs=0,seen=[];
        for(var pi=0;pi<props.length;pi++){
            var p=props[pi],dup=false;for(var si=0;si<seen.length;si++)if(seen[si]===p)dup=true;if(dup)continue;seen.push(p);
            if(p.propertyType!==PropertyType.PROPERTY)continue;
            var keys=p.selectedKeys;if(!keys||keys.length<2){skipped.push(label(p)+': select at least two adjacent keys.');continue;}
            var reason='';
            if(p.propertyValueType!==PropertyValueType.OneD&&p.propertyValueType!==PropertyValueType.TwoD&&p.propertyValueType!==PropertyValueType.ThreeD&&p.propertyValueType!==PropertyValueType.TwoD_SPATIAL&&p.propertyValueType!==PropertyValueType.ThreeD_SPATIAL)reason='unsupported value type (numeric 1D/2D/3D only).';
            try{if(p.expression && p.expression.length)reason='an expression is present; remove it intentionally before using this tool.';}catch(ignoredExpression){}
            try{if(p.propertyGroup(p.propertyDepth).locked)reason='layer is locked.';}catch(ignoredLayer){}
            if(reason){skipped.push(label(p)+': '+reason);continue;}
            var group={property:p,states:[],changes:[],pairCount:0};
            function state(k){for(var t=0;t<group.states.length;t++)if(group.states[t].key===k)return t;var s=snapshot(p,k);group.states.push(s);group.changes.push({key:k,inType:s.inType,outType:s.outType,inEase:s.inEase.slice(0),outEase:s.outEase.slice(0)});return group.states.length-1;}
            for(var ki=0;ki<keys.length-1;ki++){
                var a=keys[ki],b=keys[ki+1],why='';
                if(b!==a+1)why='unselected intermediate keys; only adjacent selected pairs are eligible.';
                else if(p.keyOutInterpolationType(a)===KeyframeInterpolationType.HOLD||p.keyInInterpolationType(b)===KeyframeInterpolationType.HOLD)why='Hold segment; convert intentionally before applying a curve.';
                else if(p.isSpatial && (p.keyRoving(a)||p.keyRoving(b)))why='roving spatial key; disable roving intentionally first.';
                else if(p.isSpatial && !MCSCore.spatialSafe(c))why='spatial paths require Y handles in 0–1; use separated dimensions for overshoot.';
                else if(p.isSpatial && (!zero(p.keyOutSpatialTangent(a))||!zero(p.keyInSpatialTangent(b))))why='curved spatial path; use separated dimensions or straight spatial tangents.';
                if(why){skipped.push(label(p)+' ['+a+'–'+b+']: '+why);continue;}
                var va=p.keyValue(a),vb=p.keyValue(b),dt=p.keyTime(b)-p.keyTime(a);
                if(!numeric(va)||!numeric(vb)||dt<=0){skipped.push(label(p)+': nonnumeric or zero-length interval.');continue;}
                var ia=state(a),ib=state(b),outs=[],ins=[],dims=p.keyOutTemporalEase(a).length;
                for(var d=0;d<dims;d++){
                    var delta;
                    if(p.isSpatial){var distance=0;for(var dim=0;dim<va.length;dim++)distance+=Math.pow(vb[dim]-va[dim],2);delta=Math.sqrt(distance);}
                    else delta=(typeof va==='number')?vb-va:vb[d]-va[d];
                    var e=MCSCore.ease(c,delta,dt);outs.push({speed:e.outSpeed,influence:e.outInfluence});ins.push({speed:e.inSpeed,influence:e.inInfluence});
                }
                group.changes[ia].outType=KeyframeInterpolationType.BEZIER;group.changes[ia].outEase=outs;
                group.changes[ib].inType=KeyframeInterpolationType.BEZIER;group.changes[ib].inEase=ins;
                group.pairCount++;pairs++;if(pairs>500)throw Error('Select at most 500 adjacent pairs per operation.');
            }
            if(group.pairCount)groups.push(group);
        }
        return {comp:comp,curve:c,groups:groups,pairs:pairs,skipped:skipped};
    }
    function write(p,s,restore){
        p.setInterpolationTypeAtKey(s.key,s.inType,s.outType);
        p.setTemporalAutoBezierAtKey(s.key,false);p.setTemporalContinuousAtKey(s.key,false);
        p.setTemporalEaseAtKey(s.key,hostEase(s.inEase),hostEase(s.outEase));
        if(restore){p.setTemporalContinuousAtKey(s.key,s.continuous);p.setTemporalAutoBezierAtKey(s.key,s.auto);}
        // Setting ease can promote interpolation in AE; restore intended side types last.
        p.setInterpolationTypeAtKey(s.key,s.inType,s.outType);
    }
    function apply(comp,c,properties){
        var plan=inspect(comp,c,properties);if(!plan.pairs)throw Error('No eligible pairs.\n'+plan.skipped.slice(0,8).join('\n'));
        app.beginUndoGroup('Motion Curve Studio — Apply curve');
        try{
            for(var i=0;i<plan.groups.length;i++){var g=plan.groups[i];for(var j=0;j<g.changes.length;j++)write(g.property,g.changes[j],false);}
        }catch(error){
            var rollback=[];for(var ri=0;ri<plan.groups.length;ri++){var rg=plan.groups[ri];for(var rj=0;rj<rg.states.length;rj++){try{write(rg.property,rg.states[rj],true);}catch(re){rollback.push(re.toString());}}}
            throw Error(error.toString()+(rollback.length?'\nRollback incomplete; use Undo.':'\nOriginal ease settings restored.'));
        }finally{app.endUndoGroup();}
        return plan;
    }
    function summary(plan){return plan.pairs+' eligible pair(s) across '+plan.groups.length+' properties.\n'+(plan.skipped.length?'Skipped:\n'+plan.skipped.join('\n'):'No skipped selected properties.')+'\n\nTimes, values and spatial tangents stay unchanged. Temporal auto/continuous flags are disabled on touched keys. One Undo restores the operation.';}
    function shape(comp,name,xy,size,color,ellipse){var l=comp.layers.addShape();l.threeDLayer=false;l.name=name;l.property('ADBE Transform Group').property('ADBE Position').setValue(xy);var root=l.property('ADBE Root Vectors Group');var path=root.addProperty(ellipse?'ADBE Vector Shape - Ellipse':'ADBE Vector Shape - Rect');path.property(ellipse?'ADBE Vector Ellipse Size':'ADBE Vector Rect Size').setValue(size);root.addProperty('ADBE Vector Graphic - Fill').property('ADBE Vector Fill Color').setValue(color);return l;}
    function text(comp,value,xy,size){var l=comp.layers.addText(value),p=l.property('ADBE Text Properties').property('ADBE Text Document'),doc=p.value;doc.fontSize=size;doc.fillColor=[0.94,0.93,0.9];doc.applyStroke=false;p.setValue(doc);l.property('ADBE Transform Group').property('ADBE Position').setValue(xy);return l;}
    function demo(c){
        c=MCSCore.validate(c);app.beginUndoGroup('Motion Curve Studio — New demo');var comp=null,folder=null;
        try{
            if(!app.project)app.newProject();folder=app.project.items.addFolder('Motion Curve Studio');comp=app.project.items.addComp('MCS — Native timing study',1440,900,1,4,30);comp.parentFolder=folder;
            shape(comp,'Backdrop',[720,450],[1440,900],[0.055,0.067,0.086],false);
            text(comp,'MOTION CURVE STUDIO',[72,110],48);text(comp,'A NATIVE TIMING STUDY  /  ANAS ABUKRAYEM',[76,153],16);
            text(comp,'LINEAR',[76,290],22);text(comp,'CUSTOM CURVE',[76,510],22);
            var props=[];
            for(var i=0;i<2;i++){
                var y=350+i*220;shape(comp,'Track '+i,[720,y],[1120,2],[0.2,0.24,0.3],false);
                var l=shape(comp,i?'Custom':'Reference',[180,y],[52,52],i?[1,0.44,0.29]:[0.59,0.69,0.83],true);
                var p=l.property('ADBE Transform Group').property('ADBE Position');p.dimensionsSeparated=true;
                var x=p.getSeparationFollower(0);x.setValueAtTime(0.5,180);x.setValueAtTime(2.5,1260);x.setInterpolationTypeAtKey(1,KeyframeInterpolationType.LINEAR,KeyframeInterpolationType.LINEAR);x.setInterpolationTypeAtKey(2,KeyframeInterpolationType.LINEAR,KeyframeInterpolationType.LINEAR);
                if(i){x.setSelectedAtKey(1,true);x.setSelectedAtKey(2,true);props.push(x);}
            }
            apply(comp,c,props);text(comp,MCSCore.code(c),[76,760],24);text(comp,'Native keyframes. No expressions. Select adjacent keys to apply your next curve.',[76,812],18);
            for(var li=1;li<=comp.numLayers;li++)comp.layer(li).selected=false;
            comp.time=1.5;comp.openInViewer();return comp;
        }catch(e){if(comp)try{comp.remove();}catch(ignored){}if(folder)try{folder.remove();}catch(ignoredFolder){}throw e;}finally{app.endUndoGroup();}
    }
    function makeUI(context,api){
        var win=((typeof Panel!=='undefined'&&context instanceof Panel)||(typeof Window!=='undefined'&&context instanceof Window))?context:new Window('palette','Motion Curve Studio',undefined,{resizeable:true});
        win.orientation='column';win.alignChildren=['fill','top'];win.margins=0;win.spacing=0;win.minimumSize=[240,160];win.preferredSize=[390,520];
        var viewport=win.add('group');viewport.clipChildren=true;
        var content=viewport.add('group');content.orientation='column';content.alignChildren=['fill','top'];content.margins=8;content.spacing=6;
        var scroll=win.add('scrollbar',undefined,0,0,100);scroll.stepdelta=30;
        var title=content.add('statictext',undefined,'MOTION CURVE STUDIO  /  1.0.0');
        content.add('statictext',undefined,'Native temporal curves. Deliberate motion.');
        var presetRow=content.add('group');presetRow.add('statictext',undefined,'Library');var library=presetRow.add('dropdownlist',undefined,[]);library.preferredSize.width=245;
        var warning='',custom=[];try{if(app.settings.haveSetting('Anas.MotionCurveStudio','library'))custom=MCSCore.decode(app.settings.getSetting('Anas.MotionCurveStudio','library'));}catch(e){warning='Saved library could not be read; built-in presets remain available.';}
        var chart=content.add('button',undefined,'');chart.helpTip='Curve preview — edit coordinate fields below.';chart.preferredSize=[340,100];chart.minimumSize.height=70;
        var c=[0.42,0,0.58,1],fields=[];
        function pen(g,color,width){return g.newPen(g.PenType.SOLID_COLOR,color,width);}
        chart.onDraw=function(){
            var g=this.graphics,w=this.size.width,h=this.size.height,pad=12;
            function point(x,y){return [pad+x*(w-2*pad),h-pad-(y+0.8)/2.6*(h-2*pad)];}
            function line(a,b,col,width){g.newPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.strokePath(pen(g,col,width));}
            g.newPath();g.rectPath(0,0,w,h);g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR,[0.055,0.067,0.086,1]));
            for(var n=0;n<=4;n++){line(point(n/4,-0.8),point(n/4,1.8),[0.2,0.24,0.3,1],1);}
            line(point(0,0),point(1,0),[0.3,0.35,0.4,1],1);line(point(0,1),point(1,1),[0.3,0.35,0.4,1],1);
            line(point(0,0),point(c[0],c[1]),[0.6,0.7,0.85,1],1);line(point(1,1),point(c[2],c[3]),[1,0.44,0.29,1],1);
            g.newPath();var p=point(0,0);g.moveTo(p[0],p[1]);for(var i=1;i<=100;i++){var u=i/100;p=point(MCSCore.bez(u,c[0],c[2]),MCSCore.bez(u,c[1],c[3]));g.lineTo(p[0],p[1]);}g.strokePath(pen(g,[0.95,0.94,0.9,1],2));
            for(var k=0;k<2;k++){p=point(c[k*2],c[k*2+1]);g.newPath();g.ellipsePath(p[0]-5,p[1]-5,10,10);g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR,k?[1,0.44,0.29,1]:[0.6,0.7,0.85,1]));}
        };
        var handleRow=content.add('group');handleRow.alignChildren=['fill','top'];
        for(var k=0;k<2;k++){var block=handleRow.add('panel',undefined,k?'ARRIVAL / P2':'DEPARTURE / P1');block.orientation='row';block.alignChildren=['left','center'];for(var d=0;d<2;d++){var row=block.add('group');row.add('statictext',undefined,d?'Y':'X');var input=row.add('edittext',undefined,String(c[k*2+d]));input.characters=5;fields.push(input);}}
        var codeRow=content.add('group');codeRow.alignChildren=['fill','center'];var codeBox=codeRow.add('edittext',undefined,MCSCore.code(c));codeBox.characters=29;var load=codeRow.add('button',undefined,'Load code');
        var spatial=content.add('statictext',undefined,'');spatial.preferredSize.height=30;
        var actions=content.add('group');actions.alignment=['fill','top'];var inspectButton=actions.add('button',undefined,'Inspect selection');var applyButton=actions.add('button',undefined,'Apply curve');
        var demoButton=content.add('button',undefined,'Create independent demo');
        var saveRow=content.add('group');var nameBox=saveRow.add('edittext',undefined,'My curve');nameBox.characters=17;var saveButton=saveRow.add('button',undefined,'Save preset');var deleteButton=saveRow.add('button',undefined,'Delete');
        var report=content.add('edittext',undefined,warning||'Select adjacent keyframes in an active composition. Inspect before applying.',{multiline:true,readonly:true,scrolling:true});report.preferredSize.height=50;report.minimumSize.height=40;
        function refresh(){if(chart.size&&chart.size.width>0&&chart.size.height>0){chart.hide();chart.show();}codeBox.text=MCSCore.code(c);spatial.text=MCSCore.spatialSafe(c)?'Numeric keys + straight spatial paths.':'Overshoot mode: numeric / separated dimensions only.';}
        function read(){var values=[];for(var i=0;i<4;i++)values.push(fields[i].text);c=MCSCore.validate(values);refresh();return c;}
        function set(value){c=MCSCore.validate(value);for(var i=0;i<4;i++)fields[i].text=String(c[i]);refresh();}
        function populate(){library.removeAll();for(var i=0;i<MCSCore.presets.length;i++)library.add('item',MCSCore.presets[i].name);for(var j=0;j<custom.length;j++)library.add('item','★ '+custom[j].name);library.selection=0;}
        function persist(){app.settings.saveSetting('Anas.MotionCurveStudio','library',MCSCore.encode(custom));}
        function active(){return app.project?app.project.activeItem:null;}
        for(var f=0;f<fields.length;f++)fields[f].onChange=function(){try{read();report.text='Curve updated. Inspect selection to see eligible pairs.';}catch(e){report.text=e.toString();}};
        library.onChange=function(){if(!library.selection)return;var index=library.selection.index;set(index<MCSCore.presets.length?MCSCore.presets[index].curve:custom[index-MCSCore.presets.length].curve);};
        load.onClick=function(){try{set(MCSCore.parse(codeBox.text));report.text='Curve code loaded.';}catch(e){report.text=e.toString();}};
        inspectButton.onClick=function(){try{report.text=api.summary(api.inspect(active(),read()));}catch(e){report.text=e.toString();}};
        applyButton.onClick=function(){try{var plan=api.apply(active(),read());report.text='APPLIED\n'+api.summary(plan);}catch(e){report.text=e.toString();}};
        demoButton.onClick=function(){try{api.demo(read());report.text='Created an independent native-keyframe comparison. One Undo removes it.';}catch(e){report.text=e.toString();}};
        saveButton.onClick=function(){try{var n=MCSCore.name(nameBox.text),value=read(),idx=-1;for(var i=0;i<custom.length;i++)if(custom[i].name===n)idx=i;var next=custom.slice(0);if(idx>=0)next[idx]={name:n,curve:value.slice(0)};else next.push({name:n,curve:value.slice(0)});MCSCore.encode(next);var old=custom;custom=next;try{persist();}catch(e){custom=old;throw e;}populate();library.selection=MCSCore.presets.length+(idx>=0?idx:custom.length-1);report.text='Saved locally in After Effects preferences: '+n;}catch(e){report.text=e.toString();}};
        deleteButton.onClick=function(){try{if(!library.selection||library.selection.index<MCSCore.presets.length)throw Error('Select a custom preset; built-ins cannot be deleted.');var index=library.selection.index-MCSCore.presets.length;var old=custom.slice(0);custom.splice(index,1);try{persist();}catch(e){custom=old;throw e;}populate();set(MCSCore.presets[0].curve);report.text='Custom preset removed from the local library.';}catch(e){report.text=e.toString();}};
        function position(){content.location=[0,-Math.round(scroll.value)];}
        function resize(){
            var size=win.size||win.preferredSize;var width=Math.max(80,(size.width||390)-18),height=Math.max(40,size.height||520);
            viewport.bounds=[0,0,width,height];scroll.bounds=[width,0,width+18,height];
            var narrow=width<370;actions.orientation=width<300?'column':'row';title.text=narrow?'MOTION CURVE STUDIO':'MOTION CURVE STUDIO  /  1.0.0';handleRow.orientation=narrow?'column':'row';codeRow.orientation=narrow?'column':'row';saveRow.orientation=narrow?'column':'row';
            library.maximumSize.width=Math.max(100,Math.min(245,width-80));library.preferredSize.width=library.maximumSize.width;codeBox.characters=narrow?20:29;
            content.size=[width,1000];content.layout.layout(true);
            var needed=report.bounds.bottom+8;content.bounds=[0,0,width,Math.max(height,needed)];content.layout.resize();
            scroll.maxvalue=Math.max(0,content.size.height-height);scroll.value=Math.min(scroll.value,scroll.maxvalue);scroll.enabled=scroll.maxvalue>0;scroll.jumpdelta=Math.max(30,height-30);position();
        }
        scroll.onChanging=scroll.onChange=position;
        win.onResizing=win.onResize=resize;populate();set(c);win.layout.layout(true);resize();
        win.mcs={viewport:viewport,content:content,scroll:scroll,resize:resize,fields:fields,library:library,code:codeBox,load:load,name:nameBox,save:saveButton,remove:deleteButton,inspect:inspectButton,apply:applyButton,demo:demoButton,report:report,chart:chart};
        if(win instanceof Window){win.center();win.show();}return win;
    }

    var api={inspect:inspect,apply:apply,summary:summary,demo:demo,core:MCSCore,makeUI:function(ctx){return makeUI(ctx,api);}};
    if(typeof MCS_TEST!=='undefined'&&MCS_TEST){MCS_TEST.api=api;}else{makeUI(context,api);}
}(this));
