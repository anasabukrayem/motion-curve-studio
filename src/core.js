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
