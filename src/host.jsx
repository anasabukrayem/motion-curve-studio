/* Native AE adapter. No expressions, extra keys, retiming, disk writes or networking. */
(function(context){
    // @CORE@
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
    // @UI@
    var api={inspect:inspect,apply:apply,summary:summary,demo:demo,core:MCSCore,makeUI:function(ctx){return makeUI(ctx,api);}};
    if(typeof MCS_TEST!=='undefined'&&MCS_TEST){MCS_TEST.api=api;}else{makeUI(context,api);}
}(this));
