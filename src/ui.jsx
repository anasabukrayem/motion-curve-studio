    function makeUI(context,api){
        var win=((typeof Panel!=='undefined'&&context instanceof Panel)||(typeof Window!=='undefined'&&context instanceof Window))?context:new Window('palette','Motion Curve Studio',undefined,{resizeable:true});
        win.orientation='column';win.alignChildren=['fill','top'];win.margins=8;win.spacing=6;win.minimumSize=[370,480];win.preferredSize=[390,520];
        var title=win.add('statictext',undefined,'MOTION CURVE STUDIO  /  1.0.0');
        win.add('statictext',undefined,'Native temporal curves. Deliberate motion.');
        var presetRow=win.add('group');presetRow.add('statictext',undefined,'Library');var library=presetRow.add('dropdownlist',undefined,[]);library.preferredSize.width=245;
        var warning='',custom=[];try{if(app.settings.haveSetting('Anas.MotionCurveStudio','library'))custom=MCSCore.decode(app.settings.getSetting('Anas.MotionCurveStudio','library'));}catch(e){warning='Saved library could not be read; built-in presets remain available.';}
        var chart=win.add('button',undefined,'');chart.helpTip='Curve preview — edit coordinate fields below.';chart.preferredSize=[340,100];chart.minimumSize.height=70;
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
        var handleRow=win.add('group');handleRow.alignChildren=['fill','top'];
        for(var k=0;k<2;k++){var block=handleRow.add('panel',undefined,k?'ARRIVAL / P2':'DEPARTURE / P1');block.orientation='row';block.alignChildren=['left','center'];for(var d=0;d<2;d++){var row=block.add('group');row.add('statictext',undefined,d?'Y':'X');var input=row.add('edittext',undefined,String(c[k*2+d]));input.characters=5;fields.push(input);}}
        var codeRow=win.add('group');codeRow.alignChildren=['fill','center'];var codeBox=codeRow.add('edittext',undefined,MCSCore.code(c));codeBox.characters=29;var load=codeRow.add('button',undefined,'Load code');
        var spatial=win.add('statictext',undefined,'');spatial.preferredSize.height=30;
        var actions=win.add('group');actions.alignment=['fill','top'];var inspectButton=actions.add('button',undefined,'Inspect selection');var applyButton=actions.add('button',undefined,'Apply curve');
        var demoButton=win.add('button',undefined,'Create independent demo');
        var saveRow=win.add('group');var nameBox=saveRow.add('edittext',undefined,'My curve');nameBox.characters=17;var saveButton=saveRow.add('button',undefined,'Save preset');var deleteButton=saveRow.add('button',undefined,'Delete');
        var report=win.add('edittext',undefined,warning||'Select adjacent keyframes in an active composition. Inspect before applying.',{multiline:true,readonly:true,scrolling:true});report.preferredSize.height=50;report.minimumSize.height=40;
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
        win.onResizing=win.onResize=function(){this.layout.resize();};populate();set(c);win.layout.layout(true);
        win.mcs={fields:fields,library:library,code:codeBox,load:load,name:nameBox,save:saveButton,remove:deleteButton,inspect:inspectButton,apply:applyButton,demo:demoButton,report:report,chart:chart};
        if(win instanceof Window){win.center();win.show();}return win;
    }
