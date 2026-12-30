const fs=require("fs"),vm=require("vm");const code=fs.readFileSync(__dirname+"/../widget.js","utf8");
const files=new Set(fs.readdirSync(__dirname+"/.."));
let mode={};const g={console,Math,Date,JSON,Intl,setTimeout,encodeURIComponent,Promise,URL};
const mk=t=>(...a)=>{const n={type:t,props:{},kids:[]};const add=x=>{if(Array.isArray(x))x.forEach(add);else if(x&&x.type&&x.kids)n.kids.push(x);else if(typeof x==="string"||typeof x==="number")(t==="Image"||t==="Icon")&&n.url===undefined?n.url=x:n.kids.push({type:"str",text:String(x),kids:[],props:{}});else if(x&&typeof x==="object")Object.assign(n.props,x)};a.forEach(add);return n};
for(const t of "VStack HStack ZStack Grid GridRow Group Spacer Divider Text Icon Image Rectangle RoundedRectangle Circle Ellipse Capsule Path Dots Gauge Progress Chart Button Toggle Link List Header Canvas".split(" "))g[t]=mk(t);
let drew={};g.Path2D=class{moveTo(){}lineTo(){}quadraticCurveTo(){}closePath(){}};
const fc=new Proxy({},{get:(t,k)=>k in t?t[k]:k==="getTransform"?()=>({c:0,d:1}):k==="layer"?(o,f)=>f():/create.*Gradient/.test(String(k))?()=>({n:0,addColorStop(p,c){if(!(p>=0&&p<=1.000001))fail("stop out of range",p);if(++this.n>60)fail("too many stops",this.n);if(/NaN/.test(c))fail("NaN color",c)}}):()=>{},set:(t,k,v)=>true});
g.Canvas=(p,f)=>{const n={type:"Canvas",props:p,kids:[]};if(!drew[p.key]&&String(p.key).startsWith("p-")||/^car-/.test(p.key)&&!drew[p.key]){drew[p.key]=1;try{f(fc,p.width,p.height)}catch(e){fail("paint threw "+e.message,p.key)}}return n};
g.storage={get:(k,d)=>d,set(){},remove(){}};
g.location={current:async()=>{if(mode.noLoc)throw Error("no");return{latitude:43.65,longitude:-79.5,place:{city:"Toronto"}}}};
let reply;g.fetch=async u=>{if(u.includes("githubusercontent")){if(mode.photo==="throw")throw Error("x");return{ok:mode.photo!==429,status:200}}
 if(u.includes("geocoding"))return{ok:true,json:async()=>({results:mode.noCity?[]:[{name:"Calgary",admin1:"Alberta",country_code:"CA",latitude:51,longitude:-114}]})};
 if(mode.api)return{ok:false,status:mode.api,text:async()=>"err"};return{ok:true,status:200,json:async()=>reply}};
g.globalThis=g;vm.createContext(g);vm.runInContext(code,g);const W=vm.runInContext("widget",g);
const walk=(n,f)=>{f(n);n.kids.forEach(k=>walk(k,f))};const fams={small:[162,162],medium:[342,162],large:[342,358],extraLarge:[342,554]};
const base=Date.UTC(2026,11,29,5)/1000;
function wx(t,code,wind,rise){const n=72,time=[...Array(n)].map((_,i)=>base+i*3600);return{utc_offset_seconds:-18000,hourly:{time,temperature_2m:time.map((_,i)=>t+4*Math.sin((i%24-9)/24*6.283)),dew_point_2m:time.map(()=>t-3),wind_speed_10m:time.map(()=>wind),weather_code:time.map(()=>code),uv_index:time.map((_,i)=>i%24>9&&i%24<16&&t>10?6:0),precipitation_probability:time.map(()=>90)},daily:{sunrise:[0,1,2].map(d=>base+d*86400+rise*3600),sunset:[0,1,2].map(d=>base+d*86400+17*3600)}}}
const mkctx=(st,fam,now,opt,loc,large)=>({state:st,family:fam,width:fams[fam][0],height:fams[fam][1],now,locale:"en-CA",timeZone:"America/Toronto",units:{temperature:"celsius",system:"metric",hours:12},isPreview:false,process:"widget",largeText:large,settings:{location:loc||"",option:opt}});
let n=0,bad={};const fail=(k,x)=>{(bad[k]??=[]).push(x)};
const texts=t=>{const o=[];walk(t,x=>x.type==="str"&&o.push(x.text));return o};
function test(ctx,tag,o={}){let t;try{t=W.render(ctx)}catch(e){return fail("render threw: "+e.message,tag)}n++;const im=[],tx=texts(t);walk(t,x=>{if(x.type==="Image")fail("still downloads",tag);if(x.type==="Canvas"&&/^(p-|car-)/.test(x.props.key))im.push({url:x.props.key.replace(/^p-/,"").replace(/\d+x\d+$|[\d.]+x[\d.]+$/,"")});for(const k of["width","height","font","opacity"])if(typeof x.props[k]==="number"&&!(x.props[k]>=0))fail("bad "+k,tag);if(x.props.offset&&!(Number.isFinite(x.props.offset.x)&&Number.isFinite(x.props.offset.y)))fail("bad offset",tag)});
 
 if(tx.some(s=>/NaN|undefined|null|Infinity/.test(s)))fail("bad text",tag+tx);
 if(o.photos&&!ctx.largeText&&!im.length)fail("NO CLOTHES",tag);if(o.shapes&&!ctx.largeText){let s=0;walk(t,x=>{if(x.props.id&&String(x.props.id).startsWith("p-"))s++});if(!s)fail("NO SHAPES",tag)}
 return{im:im.map(i=>i.url.split("/").pop().replace(".png","")),tx,t}}
(async()=>{
 const opts=["Outfit for driving","Outfit for walking","My car"];
 for(const T of[-38,-25,-15,-11,-6,-1,3,8,14,20,27,34])for(const c of[0,3,45,53,61,65,66,71,75,82,86,95])for(const wind of[3,35]){reply=wx(T,c,wind,7.8);const s0=structuredClone(W.initialState);const now0=(base+9*3600)*1000;await W.load(mkctx(s0,"medium",now0,opts[0]));
  for(const h of[1,6,9,13,17,19,20,23])for(const op of opts)for(const f in fams){const st=structuredClone(s0),ctx=mkctx(st,f,(base+h*3600)*1000,op),tag=[T,c,wind,h,op,f].join("/");let r=test(ctx,tag,{photos:1});
   if(f==="medium"&&op!=="My car"){st.quiet=Math.floor((ctx.now/36e5-5)/24);for(const a of["warmer","warmer","warmer","warmer","warmer","warmer","warmer","lighter","lighter","lighter","lighter","lighter","lighter","lighter","lighter","lighter"]){const b=JSON.stringify(texts(W.render(ctx)));await W.actions[a](ctx);r=test(ctx,tag+a,{photos:1});if(JSON.stringify(r?.tx)===b&&st.msg===0)fail("tap changed nothing",tag+a)}
     const L=test({...ctx,family:"large",width:342,height:358},tag+"L");if(T<=-15&&wind===35&&L)for(const k of["toque","gloves","scarf","boots"])if(!L.im.includes(k)&&!L.tx.join().toLowerCase().includes(k))fail("winter piece missing after taps: "+k,tag)}
   if(h===13)test({...ctx,largeText:true},tag+"LT");
   if(op==="My car")await W.actions.clear(ctx),test(ctx,tag+"clear",{photos:1});{st.face="";st.quiet=0;await W.actions.details(ctx);if(op!=="My car"&&st.face!=="all")await W.actions.details(ctx);const D=test(ctx,tag+"open",{photos:1});if(D){let b=0;walk(D.t,x=>{if(x.type==="Button")b++});if(!b)fail("no way back",tag);const F=D.im.length;if(F<2)fail("few pieces open",tag+D.im)}await W.actions.details(ctx);if(op!=="My car"){if(st.face)fail("did not close",tag);await W.actions.details(ctx);await W.actions.drive(ctx);const C=test(ctx,tag+"drive",{photos:1});if(!C.im.some(q=>q.startsWith("car-")))fail("drive did not open",tag);let b=0;walk(C.t,x=>{if(x.type==="Button"&&x.props.action==="away")b++});if(!b)fail("no way back from the drive",tag);await W.actions.away(ctx);if(W.render(ctx)&&st.face)fail("drive did not close",tag);st.quiet=0;st.drives=[]}}
   for(const k in W.lockScreen){try{const t=W.lockScreen[k](ctx);walk(t,x=>{if(x.type==="Path"){const d=x.props.d||[];if(d.length>200||d.length<8||d.some(q=>q.slice(1).some(v=>!(v>=0&&v<=1))))fail("bad outline",x.props.label)}});if(k==="inline"&&texts(t).join("").length>26)fail("top line too long",texts(t));if(texts(t).some(x=>/NaN|undefined/.test(x)))fail("lock text",tag)}catch(e){fail("lock threw "+e.message,tag)}}}}
 const now=(base+12*3600)*1000;reply=wx(-6,71,20,7.8);

 for(const f in fams)test(mkctx(structuredClone(W.initialState),f,now,opts[0]),"empty "+f,{photos:1});
 mode={noCity:true};{const s=structuredClone(W.initialState);await W.load(mkctx(s,"small",now,opts[0],"Zzzz"));console.log("unknown city:",test(mkctx(s,"medium",now,opts[0],"Zzzz"),"nocity",{photos:1}).tx)}
 mode={};{const s=structuredClone(W.initialState);await W.load(mkctx(s,"small",now,opts[0],"Calgary"));console.log("typed city:",s.place)}
 mode={noLoc:true};{const s=structuredClone(W.initialState);let e;try{await W.load(mkctx(s,"small",now,opts[0]))}catch(x){e=x}console.log("location refused, first run:",e?"host shows its own note; clothes stay":"?")}
 for(const a of[500,429]){mode={api:a};const s=structuredClone(W.initialState);let e;try{await W.load(mkctx(s,"small",now,opts[0]))}catch(x){e=x}console.log("weather",a,"->",e&&e.message)}
 // ---- when the car comes forward
 const ok=(name,v)=>{console.log(v?"ok  ":"BAD ",name);if(!v)fail("scenario",name)},H0=(d,h)=>(base+(d*24+h)*3600)*1000,isCar=(st,now,op=opts[0])=>{let r=false;walk(W.render(mkctx(st,"medium",now,op)),x=>{if(/^car-/.test(x.props.key||""))r=true});return r};
 const make=async(t,c)=>{mode={};reply=wx(t,c,10,7.8);const st=structuredClone(W.initialState);await W.load(mkctx(st,"medium",H0(0,3),opts[0]));return st},act=(st,a,now,op=opts[0])=>W.actions[a](mkctx(st,"medium",now,op));
 let st=await make(-4,73);ok("snowy 7 AM: the car leads",isCar(st,H0(0,7)));ok("and it still names the outfit",texts(W.render(mkctx(st,"medium",H0(0,7),opts[0]))).some(x=>/and snow boots/.test(x)));ok("snowy 11 AM: clothes",!isCar(st,H0(0,11)));ok("snowy 4 AM: clothes",!isCar(st,H0(0,4)));ok("snowy, Smart Stack hint on at 7, off at 13",W.relevantNow(mkctx(st,"medium",H0(0,7),opts[0]))&&!W.relevantNow(mkctx(st,"medium",H0(0,13),opts[0])));
 await act(st,"away",H0(0,7));ok("tapped away: clothes",!isCar(st,H0(0,7)));ok("still away at 9 AM",!isCar(st,H0(0,9)));ok("back the next snowy morning",isCar(st,H0(1,7)));
 st=await make(-4,73);await act(st,"clear",H0(0,7));ok("Clear snow: the cleared car shows",isCar(st,H0(0,7)));ok("then clothes 20 minutes later",!isCar(st,H0(0,7)+12e5));
 st=await make(-1,66);ok("freezing rain 6 AM: the car leads",isCar(st,H0(0,6)));
 st=await make(15,0);ok("clear mild 7 AM: clothes",!isCar(st,H0(0,7)));
 await act(st,"details",H0(0,17));await act(st,"drive",H0(0,17));ok("Drive tapped: the car",isCar(st,H0(0,17)));ok("closes by itself after 15 minutes",!isCar(st,H0(0,17)+96e4));ok("opened once: not a habit",!isCar(st,H0(1,17)));
 await act(st,"drive",H0(1,17));ok("two days at 5 PM: leads at 4 and 5 PM",isCar(st,H0(2,16))&&isCar(st,H0(2,17)));ok("not at 2 PM or 7 PM",!isCar(st,H0(2,14))&&!isCar(st,H0(2,19)));
 for(let q=0;q<40;q++)await act(st,"drive",H0(0,17));ok("history stays short",st.drives.length<=16);
 {const s9=await make(-4,0),n0=H0(0,13),say=now=>texts(W.render(mkctx(s9,"medium",now,opts[0]))).join("|");const plain=say(n0);await act(s9,"warmer",n0);ok("a tap says what changed",/added|on|off/.test(say(n0))&&say(n0)!==plain);const back=W.timeline(mkctx(s9,"medium",n0,opts[0]))[0];ok("and the outfit's name is back 7 seconds later",back.at===n0+7e3&&/and snow boots/.test(texts(W.render({...mkctx(s9,"medium",back.at,opts[0]),state:{...s9,...back.state}})).join("|")))}
 // ---- touch: what is under a finger
 {const box=n=>[n.props.offset?.x??0,n.props.offset?.y??0,n.kids[0]?.props.width??0,n.kids[0]?.props.height??0];let worst={},over=0,smallest=99,hollow=0,front=0;
  for(const wxs of[[-4,3],[-4,73],[15,63],[28,1]])for(const f in fams)for(const face of["","all","car"])for(const op of[opts[0],"My car"])for(const h of[7,13,21]){const s=await make(...wxs);s.face=face;s.touched=H0(0,h);const c=mkctx(s,f,H0(0,h),op),root=W.render(c),B=[];const flat=[];root.kids.forEach(k=>flat.push(k));
   let seen=false;flat.forEach(k=>{if(k.type==="Button"){seen=true;B.push(k)}else if(seen)front++});
   for(const b of B){const[x,y,w,hh]=box(b);smallest=Math.min(smallest,w,hh);let ink=0;walk(b,z=>{if(z.type==="Text"||z.type==="Canvas"||z.type==="Icon")ink++});if(!ink)hollow++}
   for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const[a,b2,c2,d2]=box(B[i]),[e,g2,h2,i2]=box(B[j]);if(a<e+h2&&e<a+c2&&b2<g2+i2&&g2<b2+d2)over++}
   const[w,hh]=fams[f];let dead=0,inside=0;for(let x=8.5;x<w-8;x+=2)for(let y=8.5;y<hh-8;y+=2){inside++;if(!B.some(b=>{const q=box(b);return x>=q[0]&&x<q[0]+q[2]&&y>=q[1]&&y<q[1]+q[3]}))dead++}worst[f]=Math.max(worst[f]||0,100*dead/inside)}
  console.log("smallest button side",smallest,"| most dead space inside the rim",Object.entries(worst).map(([k,v])=>k+" "+v.toFixed(0)+"%").join(", "),"| hollow",hollow);
  ok("every button is 44 or larger",smallest>=44);ok("no two buttons overlap",!over);ok("nothing lies in front of a button",!front)}
 ok("My car setting: always the car",isCar(await make(15,0),H0(0,12),"My car"));ok("9 PM: tomorrow's clothes, not the car",!isCar(await make(-4,73),H0(0,21)));
 {const old=await make(-4,0);delete old.face;delete old.drives;delete old.quiet;delete old.hit;delete old.touched;old.open=true;let e;try{W.render(mkctx(old,"medium",H0(0,12),opts[0]));await act(old,"details",H0(0,12));await act(old,"drive",H0(0,12));await act(old,"warmer",H0(0,12))}catch(x){e=x}ok("a widget saved by the last version still works",!e)}
 console.log("renders:",n);for(const k in bad)console.log("FAIL",k,bad[k].length,bad[k].slice(0,4));if(!Object.keys(bad).length)console.log("ALL PASSED")
})();
