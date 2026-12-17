const { chromium } = require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1672,height:1044},reducedMotion:'reduce'});
 const err=[];page.on('pageerror',e=>{err.push(e.message);console.error(e)});
 page.setDefaultTimeout(5000);
 const seed={name:"Wall test",mods:{},offsets:{},b:[],p:[...Array.from({length:7},(_,i)=>({id:'s'+i,type:i===3?'braced':'stakes',x:i+.5,z:0,r:0,f:0})),{id:'plant',type:'bush',x:2,z:1.5,r:0},{id:'wall',type:'wall',x:3.5,z:2,r:0}]};
 await page.addInitScript(seed=>localStorage.setItem('hearth.map.v1',JSON.stringify(seed)),seed);
 await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('../outputs/Hearth.html')).href);
 await page.waitForSelector('#tiles button');
 const {keyboard:k,mouse:m}=page,xy=(x,z)=>[970+36*x,522+36*z],data=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hearth.map.v1')));
 await k.press('t');await page.waitForTimeout(400);
 const count=()=>page.locator('svg.group-selection polygon').count();
 const drag=async(x,z,x2,z2)=>{await m.move(...xy(x,z));await m.down();await m.move(...xy(x2,z2),{steps:4});await m.up()};
 await drag(.5,0,4.8,2.5);
 console.log(await page.locator('#selection').innerText());assert.equal(await count(),5);
 assert.deepEqual(await data(),seed);
 await k.press('Delete');assert.deepEqual((await data()).p.map(a=>a.id),['s5','s6','plant','wall']);
 await k.press('Control+z');assert.deepEqual(await data(),seed);
 await m.click(...xy(.5,0));await page.getByText('All walls',{exact:true}).click();
 assert.equal(await count(),7);await k.press('Delete');assert.deepEqual((await data()).p.map(p=>p.id),['plant','wall']);
 await k.press('Control+z');await m.click(...xy(.5,0));await k.press('Control+a');assert.equal(await count(),7);
 await k.press('Escape');await drag(.5,0,2.7,.05);assert.equal(await count(),3);
 await k.press('Control+c');await m.move(...xy(8.5,1.5));await k.press('Control+v');
 const pasted=(await data()).p.slice(-3);console.log(pasted);assert.ok(pasted.every(o=>o.diag));assert.equal(pasted[0].x,7.5);
 assert.deepEqual(err,[]);console.log('Wall marquee, protected props, mass delete, undo, Ctrl+A and aimed group paste passed.');
 }finally{await browser.close()}
})()
