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
   if(f==="medium"&&op!=="My car"){for(const a of["warmer","warmer","warmer","warmer","warmer","warmer","warmer","lighter","lighter","lighter","lighter","lighter","lighter","lighter","lighter","lighter"]){const b=JSON.stringify(texts(W.render(ctx)));await W.actions[a](ctx);r=test(ctx,tag+a,{photos:1});if(JSON.stringify(r?.tx)===b&&st.msg===0)fail("tap changed nothing",tag+a)}
     const L=test({...ctx,family:"large",width:342,height:358},tag+"L");if(T<=-15&&wind===35&&L)for(const k of["toque","gloves","scarf","boots"])if(!L.im.includes(k)&&!L.tx.join().toLowerCase().includes(k))fail("winter piece missing after taps: "+k,tag)}
   if(h===13)test({...ctx,largeText:true},tag+"LT");
   if(op==="My car")await W.actions.clear(ctx),test(ctx,tag+"clear",{photos:1});{await W.actions.details(ctx);const D=test(ctx,tag+"open",{photos:1});if(D){let b=0;walk(D.t,x=>{if(x.type==="Button")b++});if(!b)fail("no way back",tag);const F=D.im.length;if(F<2)fail("few pieces open",tag+D.im)}await W.actions.details(ctx);if(st.open)fail("did not close",tag)}
   for(const k in W.lockScreen){try{const t=W.lockScreen[k](ctx);walk(t,x=>{if(x.type==="Path"){const d=x.props.d||[];if(d.length>200||d.length<8||d.some(q=>q.slice(1).some(v=>!(v>=0&&v<=1))))fail("bad outline",x.props.label)}});if(k==="inline"&&texts(t).join("").length>26)fail("top line too long",texts(t));if(texts(t).some(x=>/NaN|undefined/.test(x)))fail("lock text",tag)}catch(e){fail("lock threw "+e.message,tag)}}}}
 const now=(base+12*3600)*1000;reply=wx(-6,71,20,7.8);

 for(const f in fams)test(mkctx(structuredClone(W.initialState),f,now,opts[0]),"empty "+f,{photos:1});
 mode={noCity:true};{const s=structuredClone(W.initialState);await W.load(mkctx(s,"small",now,opts[0],"Zzzz"));console.log("unknown city:",test(mkctx(s,"medium",now,opts[0],"Zzzz"),"nocity",{photos:1}).tx)}
 mode={};{const s=structuredClone(W.initialState);await W.load(mkctx(s,"small",now,opts[0],"Calgary"));console.log("typed city:",s.place)}
 mode={noLoc:true};{const s=structuredClone(W.initialState);let e;try{await W.load(mkctx(s,"small",now,opts[0]))}catch(x){e=x}console.log("location refused, first run:",e?"host shows its own note; clothes stay":"?")}
 for(const a of[500,429]){mode={api:a};const s=structuredClone(W.initialState);let e;try{await W.load(mkctx(s,"small",now,opts[0]))}catch(x){e=x}console.log("weather",a,"->",e&&e.message)}
 console.log("renders:",n);for(const k in bad)console.log("FAIL",k,bad[k].length,bad[k].slice(0,4));if(!Object.keys(bad).length)console.log("ALL PASSED")
})();
