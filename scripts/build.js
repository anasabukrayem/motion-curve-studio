const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const host=read('src/host.jsx').replace('    // @CORE@',()=>read('src/core.js')).replace('    // @UI@',()=>read('src/ui.jsx'));
fs.writeFileSync(path.join(root,'dist/MotionCurveStudio.jsx'),'/* Motion Curve Studio 1.0.0 | Anas Abukrayem | MIT */\n'+host);
fs.copyFileSync(path.join(root,'src/core.js'),path.join(root,'docs/core.js'));
console.log('Built standalone JSX and browser math.');
