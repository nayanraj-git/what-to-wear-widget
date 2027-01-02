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
function wx(t,code,wind,rise){const n=72,time=[...Array(n)].map((_,i)=>base+i*3600);return{utc_offset_seconds:-18000,hourly:{time,temperature_2m:time.map((_,i)=>t+4*Math.sin((i%24-9)/24*6.283)),dew_point_2m:time.map(()=>t-3),wind_speed_10m:time.map(()=>wind),weather_code:time.map(()=>code),uv_index:time.map((_,i)=>i%24>9&&i%24<16&&t>10?6:0),precipitation_probability:time.map(()=>90),snowfall:time.map(()=>({71:.2,73:.7,75:1.5,85:.5,86:1.5})[code]??0),snow_depth:time.map(()=>0)},daily:{sunrise:[0,1,2].map(d=>base+d*86400+rise*3600),sunset:[0,1,2].map(d=>base+d*86400+17*3600)}}}
const mkctx=(st,fam,now,opt,loc,large)=>({state:st,family:fam,width:fams[fam][0],height:fams[fam][1],now,locale:"en-CA",timeZone:"America/Toronto",units:{temperature:"celsius",system:"metric",hours:12},isPreview:false,process:"widget",largeText:large,settings:{location:loc||"",option:opt}});
let n=0,bad={};const fail=(k,x)=>{(bad[k]??=[]).push(x)};
const texts=t=>{const o=[];walk(t,x=>x.type==="str"&&o.push(x.text));return o};
function test(ctx,tag,o={}){let t;try{t=W.render(ctx)}catch(e){return fail("render threw: "+e.message,tag)}n++;const im=[],tx=texts(t);walk(t,x=>{if(x.type==="Image")fail("still downloads",tag);if(x.type==="Canvas"&&/^(p-|car-)/.test(x.props.key))im.push({url:x.props.key.replace(/^p-/,"").replace(/\d+x\d+$|[\d.]+x[\d.]+$/,"")});for(const k of["width","height","font","opacity"])if(typeof x.props[k]==="number"&&!(x.props[k]>=0))fail("bad "+k,tag);if(x.props.offset&&!(Number.isFinite(x.props.offset.x)&&Number.isFinite(x.props.offset.y)))fail("bad offset",tag)});
 
 if(tx.some(s=>/NaN|undefined|null|Infinity/.test(s)))fail("bad text",tag+tx);
 if(o.photos&&!ctx.largeText&&!im.length)!(/small>more$/.test(tag))&&fail("NO CLOTHES",tag);if(o.shapes&&!ctx.largeText){let s=0;walk(t,x=>{if(x.props.id&&String(x.props.id).startsWith("p-"))s++});if(!s)fail("NO SHAPES",tag)}
 return{im:im.map(i=>i.url.split("/").pop().replace(".png","")),tx,t}}
(async()=>{
 const opts=["All","All, walking","Drive"];
 for(const T of[-38,-25,-15,-11,-6,-1,3,8,14,20,27,34])for(const c of[0,3,45,53,61,65,66,71,75,82,86,95])for(const wind of[3,35]){reply=wx(T,c,wind,7.8);const s0=structuredClone(W.initialState);const now0=(base+9*3600)*1000;await W.load(mkctx(s0,"medium",now0,opts[0]));
  for(const h of[1,6,9,13,17,19,20,23])for(const op of opts)for(const f in fams){const st=structuredClone(s0),ctx=mkctx(st,f,(base+h*3600)*1000,op),tag=[T,c,wind,h,op,f].join("/");let r=test(ctx,tag,{photos:1});
   if(f==="medium"&&op!=="Drive"){st.quiet=Math.floor((ctx.now/36e5-5)/24);for(const a of["warmer","warmer","warmer","warmer","warmer","warmer","warmer","lighter","lighter","lighter","lighter","lighter","lighter","lighter","lighter","lighter"]){const b=JSON.stringify(texts(W.render(ctx)));await W.actions[a](ctx);r=test(ctx,tag+a,{photos:1});if(JSON.stringify(r?.tx)===b&&st.msg===0)fail("tap changed nothing",tag+a)}
     const L=test({...ctx,family:"large",width:342,height:358},tag+"L");if(T<=-15&&wind===35&&L)for(const k of["toque","gloves","scarf","boots"])if(!(k==="scarf"&&L.im.includes("umbrella"))&&!L.im.includes(k)&&!L.tx.join().toLowerCase().includes(k))fail("winter piece missing after taps: "+k,tag)}
   if(h===13)test({...ctx,largeText:true},tag+"LT");
   if(op==="Drive")await W.actions.clear(ctx),test(ctx,tag+"clear",{photos:1});
   else{st.quiet=0;const want={wear:/^p-/,week:/^p-/,drive:/^car-/};for(const a of["week","drive","wear","more","more","week","more","drive","more","wear"]){if(f==="small"&&a!=="wear"&&a!=="more")continue;const was=st.face;await W.actions[a](ctx);const R=test(ctx,tag+">"+a,{photos:1});if(!R)continue;const B=[];walk(R.t,x=>x.type==="Button"&&B.push(x.props));
     if(a!=="more"&&!R.im.some(k=>want[a].test(k)||a!=="drive"))fail(a+" did not open",tag);if(a==="more"&&was&&st.face!==was)fail("more changed the screen",tag);
     if(f!=="small"){for(const k of["wear","week","drive"])if(B.filter(b=>b.action===k).length!==1)fail("tab missing: "+k,tag+a);const sel=B.filter(b=>/, selected/.test(b.label));if(sel.length!==1||!sel[0].label.startsWith({wear:"Wear",week:"Week",car:"Drive"}[st.face]))fail("wrong tab lit",tag+a)}}
     st.face="";st.quiet=0;st.drives=[]}
   for(const one of["Wear","Today","Week","Drive","Wear, walking","Today, walking","Week, walking"]){const c={...ctx,settings:{location:"",option:one}},R=test(c,tag+one,{photos:1});if(R){let tabs=0;walk(R.t,x=>{if(x.type==="Button"&&["wear","week","drive"].includes(x.props.action))tabs++});if(tabs)fail("a stacked screen has tabs",tag+one);const car=R.im.some(k=>k.startsWith("car-"));if(car!==(one==="Drive"))fail("wrong stacked screen",tag+one)}}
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
 await act(st,"wear",H0(0,7));ok("tapped away: clothes",!isCar(st,H0(0,7)));ok("still away at 9 AM",!isCar(st,H0(0,9)));ok("back the next snowy morning",isCar(st,H0(1,7)));
 st=await make(-4,73);await act(st,"clear",H0(0,7));ok("Clear snow: the cleared car shows",isCar(st,H0(0,7)));ok("then clothes 20 minutes later",!isCar(st,H0(0,7)+12e5));
 st=await make(-1,66);ok("freezing rain 6 AM: the car leads",isCar(st,H0(0,6)));
 st=await make(15,0);ok("clear mild 7 AM: clothes",!isCar(st,H0(0,7)));
 await act(st,"more",H0(0,17));await act(st,"drive",H0(0,17));ok("Drive tapped: the car",isCar(st,H0(0,17)));ok("closes by itself after 15 minutes",!isCar(st,H0(0,17)+96e4));ok("opened once: not a habit",!isCar(st,H0(1,17)));
 await act(st,"drive",H0(1,17));ok("two days at 5 PM: leads at 4 and 5 PM",isCar(st,H0(2,16))&&isCar(st,H0(2,17)));ok("not at 2 PM or 7 PM",!isCar(st,H0(2,14))&&!isCar(st,H0(2,19)));
 for(let q=0;q<40;q++)await act(st,"drive",H0(0,17));ok("history stays short",st.drives.length<=16);
 {const shoes=async(set,now=H0(0,11),op=opts[0])=>{mode={};reply=wx(2,3,15,7.8);set(reply.hourly);const st=structuredClone(W.initialState);await W.load(mkctx(st,"medium",now,op));st.face="wear";st.touched=now;const R=W.render(mkctx(st,"medium",now,op)),T=texts(R),I=[];walk(R,x=>x.type==="Canvas"&&I.push(String(x.props.key).replace(/^p-|[\d.]+x[\d.]+$/g,"")));return I.filter(x=>/boots|sneakers/.test(x)).join()+(I.includes("umbrella")?"+u":"")+(I.some(x=>/toque|beanie/.test(x))?"+t":"")};
  const day=(h,f)=>h.time.map((_,i)=>f(i%24)),cold=h=>{h.temperature_2m=day(h,x=>x<9?-3:x<17?2:-1.5);h.precipitation_probability=day(h,()=>10)};
  const seen={};const want=async(name,set,re,now,op)=>{const r=await shoes(set,now,op);seen[name]=r;ok("shoes: "+name+" ("+r+")",re.test(r))};
  for(const op of opts.slice(0,2)){const o=op===opts[0]?"driving":"walking";
  await want("2 and dry, cold evening, "+o,cold,/^leatherboots/,undefined,op);
  await want("flurries that leave nothing, "+o,h=>{cold(h);h.precipitation_probability=day(h,()=>60);h.weather_code=day(h,x=>x===14?71:3);h.snowfall=day(h,x=>x===14?.1:0)},/^leatherboots/,undefined,op);
  await want("4 cm this afternoon, "+o,h=>{cold(h);h.precipitation_probability=day(h,()=>80);h.weather_code=day(h,x=>x>12&&x<17?73:3);h.snowfall=day(h,x=>x>12&&x<17?1:0)},/^boots/,undefined,op);}
  await want("4 cm overnight, seen at 7 AM",h=>{cold(h);h.weather_code=day(h,x=>x<5?73:3);h.snowfall=day(h,x=>x<5?1:0)},/^boots/,H0(0,7));
  await want("12 cm lying, dry",h=>{cold(h);h.snow_depth=day(h,()=>.12)},/^boots/);
  await want("1 cm lying, dry",h=>{cold(h);h.snow_depth=day(h,()=>.01)},/^leatherboots/);
  await want("freezing rain",h=>{cold(h);h.precipitation_probability=day(h,()=>80);h.weather_code=day(h,x=>x>12?66:3)},/^boots/);
  await want("rain at 2, -1 by evening",h=>{cold(h);h.precipitation_probability=day(h,()=>80);h.weather_code=day(h,x=>x>10&&x<16?61:3)},/\+u/);
  await want("dry, -9",h=>{h.temperature_2m=day(h,()=>-3);h.wind_speed_10m=day(h,()=>20)},/^leatherboots.*\+t/);
  await want("dry, wind chill -18",h=>{h.temperature_2m=day(h,()=>-11);h.wind_speed_10m=day(h,()=>20)},/^boots.*\+t/);
  await want("8 PM, 5 cm tomorrow morning",h=>{cold(h);h.precipitation_probability=day(h,()=>90);h.weather_code=h.time.map((_,i)=>i>30&&i<36?73:3);h.snowfall=h.time.map((_,i)=>i>30&&i<36?1:0)},/^boots/,H0(0,21));
  await want("no snow data at all, snow code",h=>{delete h.snowfall;delete h.snow_depth;h.temperature_2m=day(h,()=>-4);h.precipitation_probability=day(h,()=>80);h.weather_code=day(h,()=>73)},/^boots/)}
 {// the clothes added in December, each in its own weather
  const pieces=async(set,op=opts[0],tune=0)=>{mode={};reply=wx(2,3,8,7.8);set(reply.hourly);const now=H0(0,11),st=structuredClone(W.initialState);await W.load(mkctx(st,"medium",now,op));st.tune=tune;st.face="wear";st.touched=now;const I=[];walk(W.render(mkctx(st,"medium",now,op)),x=>x.type==="Canvas"&&I.push(String(x.props.key).replace(/^p-|[\d.]+x[\d.]+$/g,"")));return I};
  const flat=(t,c,p=90,w=8)=>h=>{h.temperature_2m=h.time.map(()=>t);h.dew_point_2m=h.time.map(()=>t-4);h.weather_code=h.time.map(()=>c);h.precipitation_probability=h.time.map(()=>p);h.wind_speed_10m=h.time.map(()=>w);h.uv_index=h.time.map(()=>0)};
  const has=async(name,set,yes,no,op,tune)=>{const I=await pieces(set,op,tune);ok("clothes: "+name+" ("+I.filter(k=>k!=="car").join(" ")+")",yes.every(k=>I.includes(k))&&!no.some(k=>I.includes(k)))};
  await has("drizzle at 8, driving",flat(8,53),["leatherboots","umbrella"],["rainshell","rainboots","boots"]);
  await has("heavy rain at 8",flat(8,63),["rainshell","rainboots"],["leatherboots","trench","trenchnavy"]);
  await has("drizzle at 8, walking",flat(8,53),["rainshell"],["trench","trenchnavy"],opts[1]);
  await has("mild 16",flat(16,3,0),["hoodie","sneakers"],["sweater","leatherboots"]);
  await has("bright, wind chill near -5",flat(-1,0,0,14),["beanie","leatherboots"],["toque","boots"]);
  await has("wind chill near -15",flat(-8,0,0,25),["toque","boots"],["beanie","leatherboots"]);
  // the base layer: by itself in extreme cold, sooner on foot, and else with Too cold
  await has("wind chill near -26, driving",flat(-17,0,0,20),["baselayer","parka","sweater","boots","toque","gloves","scarf"],["tee"]);
  await has("wind chill near -18, walking",flat(-10,3,0,22),["baselayer"],[],opts[1]);
  await has("wind chill near -18, driving",flat(-10,3,0,22),[],["baselayer"]);
  await has("wind chill near -18, driving, too cold",flat(-10,3,0,22),["baselayer"],["tee"],opts[0],1);
  await has("wind chill near -26, too warm",flat(-17,0,0,20),["parka","toque","gloves","scarf","boots"],["baselayer"],opts[0],-1);
  await has("wind chill near -26, too cold: the T-shirt that went on is shown",flat(-17,3,0,20),["baselayer","tee"],[],opts[0],1);
  for(const [t,w] of[[-4,20],[0,10],[2,15],[8,8]])await has("no base layer at "+t,flat(t,3,0,w),[],["baselayer"]);
  await has("hot",flat(29,0,0),["tee"],["hoodie","beanie","rainshell","leatherboots"]);
  const by=f=>h=>{flat(8,3,0)(h);h.time.forEach((_,i)=>{const [t,c,p,s]=f(i%24);h.temperature_2m[i]=t;h.weather_code[i]=c;h.precipitation_probability[i]=p;if(s)h.snowfall[i]=s})};
  await has("snow in the morning, rain after noon",by(x=>x<12?[0,73,90,.8]:[2,61,80]),["boots","umbrella"],[]);
  await has("bitter morning, rain after noon",by(x=>x<13?[-9,3,0]:[2,61,80]),["umbrella"],[]);
  await has("17 at 7 AM, 31 at 3 PM",by(x=>[17+Math.max(0,14-Math.abs(x-15)*1.75),0,0]),["tee"],["hoodie","aviator","aviator2"]);
  await has("dry, up to 23",by(x=>[x>10&&x<18?23:14,0,0]),["tee"],["hoodie"]);
  // a tap draws its screen once, and no later version is made while the person waits
  for(const a of["week","drive"]){mode={};reply=wx(4,3,10,7.8);const now=H0(0,13),st=structuredClone(W.initialState),c=mkctx(st,"medium",now,opts[0]);await W.load(c);await W.actions[a](c);ok("a tap on "+a+" draws one picture, and the drawing after it makes the hours and the way back ready",W.timeline(c).length===0&&W.timeline(mkctx(st,"medium",now+650,opts[0])).some(e=>e.at===now+9e5))}
  {mode={};reply=wx(4,3,10,7.8);const now=H0(0,13),st=structuredClone(W.initialState),c=mkctx(st,"medium",now,opts[0]);await W.load(c);const acts=()=>{const A=[];walk(W.render(c),x=>x.type==="Button"&&A.push(x.props.action));return A};ok("the week is one tap away in medium",acts().includes("week"));await W.actions.week(c);ok("the clothes and the drive are one tap away from the week",acts().includes("wear")&&acts().includes("drive"));await W.actions.wear(c);ok("and back",st.face==="wear")}
  // the week
  const days=(st,f,now,loc)=>{const T=texts(W.render(mkctx(st,f,now,opts[0])));return T.filter(x=>/^(Today|Sun|Mon|Tue|Wed|Thu|Fri|Sat)\.?$/.test(x))};
  const long=n=>{const r=wx(4,3,10,7.8),h=r.hourly;h.time=[...Array(n*24)].map((_,i)=>base+i*3600);for(const k in h)if(k!=="time")h[k]=h.time.map((_,i)=>k==="temperature_2m"?Math.floor(i/24)*3-6+3*Math.sin((i%24-9)/24*6.283):h[k][i%24]);r.daily.sunrise=[...Array(n)].map((_,d)=>base+d*86400+7.8*3600);r.daily.sunset=[...Array(n)].map((_,d)=>base+d*86400+17*3600);return r};
  mode={};reply=long(8);const now=H0(0,13),sw=structuredClone(W.initialState);await W.load(mkctx(sw,"large",now,opts[0]));
  await W.actions.week(mkctx(sw,"large",now,opts[0]));
  ok("week: large shows 7 days, today first",days(sw,"large",now).length===7&&days(sw,"large",now)[0]==="Today");ok("week: medium shows 5",days(sw,"medium",now).length===5);
  {const T=texts(W.render(mkctx(sw,"large",now,opts[0]))).join("|");ok("week: true highs and lows (−9° to −3° today, 9° to 15° on day 7)",/Today.*?−9°.*?−3°/.test(T)&&/9°\|15°(\||$)/.test(T))}
  {const wet=(c,p)=>{const r=long(8);r.hourly.weather_code=r.hourly.time.map((_,i)=>i>=48&&i<72&&i%24>9&&i%24<16?c:3);r.hourly.precipitation_probability=r.hourly.time.map(()=>p);return r};for(const [c,p,re]of[[73,52,/50%/],[61,88,/90%/],[61,20,/^(?!.*%)/]]){reply=wet(c,p);const s=structuredClone(W.initialState);await W.load(mkctx(s,"medium",now,opts[0]));s.face="week";s.touched=now;const T=texts(W.render(mkctx(s,"medium",now,opts[0]))).join("|");ok("week: chance of rain or snow, code "+c+" at "+p,re.test(T)&&(T.match(/%/g)??[]).length===(p>=35?1:0))}
   reply=long(8);reply.hourly.temperature_2m=reply.hourly.temperature_2m.map(t=>t+11);const s=structuredClone(W.initialState);await W.load(mkctx(s,"medium",now,opts[0]));const M=texts(W.render(mkctx(s,"medium",now,opts[0])));ok("medium shows today's high and low where five pieces or fewer leave the room",M.includes("H:8°  L:2°"));ok("at 9 PM it does not mix today and tomorrow",!texts(W.render(mkctx(s,"medium",H0(0,21),opts[0]))).some(x=>/^H:/.test(x)))}
  ok("week: small falls back to the outfit",days(sw,"small",now).length===0&&texts(W.render(mkctx(sw,"small",now,opts[0]))).some(x=>/Feels like/.test(x)));
  await W.actions.wear(mkctx(sw,"large",now,opts[0]));ok("week: Wear goes back to the outfit",sw.face==="wear");
  {const e=H0(0,21);sw.face="week";sw.touched=e;const D=days(sw,"large",e);ok("week: at 9 PM it starts tomorrow",D.length===7&&D[0]!=="Today");ok("week: gone after 15 minutes",days(sw,"large",e+16*6e4).length===0)}
  {reply=long(3);const s3=structuredClone(W.initialState);await W.load(mkctx(s3,"large",now,opts[0]));s3.face="week";s3.touched=now;ok("week: with only 3 days of forecast it shows 3",days(s3,"large",now).length===3)}
  {reply=long(8);const h=reply.hourly;for(let i=162;i<192;i++)h.temperature_2m[i]=null;const s=structuredClone(W.initialState);await W.load(mkctx(s,"large",now,opts[0]));s.face="week";s.touched=now;ok("week: a day with missing hours is left out, not guessed",days(s,"large",now).length===6)}
  {reply=wx(8,53,8,7.8);const s=structuredClone(W.initialState);await W.load(mkctx(s,"small",now,opts[0]));const top=t=>{s.face="";s.quiet=0;return texts(W.render(mkctx(s,"small",t,opts[0]))).join()+(()=>{let k;walk(W.render(mkctx(s,"small",t,opts[0])),x=>{if(x.type==="Canvas"&&/^p-/.test(x.props.key))k??=x.props.key});return k})()};ok("the coat shown at 9 PM for tomorrow is tomorrow's coat",/p-trench(navy)?\d/.test(top(H0(0,21)))&&top(H0(0,21)).match(/p-[a-z0-9]+?(?=\d\dx)/)[0]===top(H0(1,9)).match(/p-[a-z0-9]+?(?=\d\dx)/)[0])}
  for(const f in fams)for(const h of[0,7,13,19,20,23])for(const op of opts){const s7=structuredClone(sw);s7.face="week";s7.touched=H0(0,h);for(const L of[false,true])test(mkctx(s7,f,H0(0,h),op,"",L),"week"+f+h+op,{})}}
 {const s9=await make(-4,0),n0=H0(0,13),say=now=>texts(W.render(mkctx(s9,"medium",now,opts[0]))).join("|");const plain=say(n0);await act(s9,"warmer",n0);ok("a tap says what changed",/added|on|off/.test(say(n0))&&say(n0)!==plain);ok("nothing changes in the first 5 minutes after a tap",W.timeline(mkctx(s9,"medium",n0,opts[0])).every(e=>e.at>=n0+3e5));ok("5 minutes later the outfit has its name back",/and (snow )?boots|and base layer/.test(texts(W.render(mkctx(s9,"medium",n0+301e3,opts[0]))).join("|")))}
 // ---- Today: what is needed only for a part of the day, and when
 {const day=(h,f)=>h.time.map((_,i)=>f(i%24,i)),look=async(set,hh,f="medium",tune=0,tap)=>{mode={};reply=wx(5,3,8,7.8);set(reply.hourly);const now=H0(0,hh),st=structuredClone(W.initialState),c=mkctx(st,f,now,"Today");await W.load(c);st.tune=tune;if(tap)await W.actions.more(c);const R=W.render(c),I=[];walk(R,x=>x.type==="Canvas"&&/^p-/.test(x.props.key||"")&&I.push(x.props.key.replace(/^p-|[\d.]+x[\d.]+$/g,"")));let rails=0;walk(R,x=>/^rail/.test(x.props.id||"")&&rails++);return{T:texts(R),I,rails}};
  const say=async(name,set,hh,re,extra)=>{const r=await look(set,hh);ok("Today: "+name+" ("+r.T[0]+")",re.test(r.T[0])&&(!extra||extra(r)))};
  const dry=h=>{h.temperature_2m=day(h,()=>6);h.wind_speed_10m=day(h,()=>5);h.weather_code=day(h,()=>3);h.precipitation_probability=day(h,()=>5)};
  await say("steady",dry,12,/^Same outfit all day$/,r=>r.rails===1);await say("steady at 6 PM",dry,18,/^Same outfit tonight$/);await say("steady at 9 PM",dry,21,/^Same outfit tomorrow$/);
  const rain=(a,b,p=80)=>h=>{dry(h);h.weather_code=day(h,x=>x>=a&&x<b?61:3);h.precipitation_probability=day(h,x=>x>=a&&x<b?p:5)};
  await say("rain from 2",rain(14,24),12,/^Umbrella from 2 PM$/,r=>r.I.join()==="umbrella"&&r.rails===1);await say("rain until 2",rain(0,14),9,/^Umbrella until 2 PM$/);await say("rain at 20 percent does not count",rain(14,24,20),12,/^Same outfit/);
  await say("a break of one hour does not fold the umbrella",h=>{rain(10,18)(h);h.weather_code=h.weather_code.map((c,i)=>i%24===13?3:c)},10,/^Umbrella until 6 PM$/);
  const cold=f=>h=>{dry(h);h.temperature_2m=day(h,f);h.wind_speed_10m=day(h,()=>0)};
  await say("cold evening",cold(x=>x<18?3:-5),12,/^(Toque|Beanie) and gloves from 6 PM$/);await say("mild afternoon",cold(x=>x<12?-4:6),8,/^(Toque|Beanie) and gloves until 12 PM$/);await say("one mild hour changes nothing",cold(x=>x===13?0:-4),9,/^Same outfit/);
  const a=await look(rain(14,24),12),b=await look(rain(14,24),12,"medium",0,true);ok("Today: a tap shows the real temperature",b.T.includes("Actual")&&!a.T.includes("Actual"));
  let odd=0;for(const t of[-28,-12,-4,1,7,14,22,31])for(const c of[0,3,61,73,66])for(const amp of[0,4,9])for(const hh of[0,6,9,13,17,19,22])for(const f in fams){reply=wx(t,c,10,7.8);reply.hourly.temperature_2m=day(reply.hourly,x=>t+amp*Math.sin((x-9)/24*6.283));const st=structuredClone(W.initialState),now=H0(0,hh),c1=mkctx(st,f,now,"Today"),c2=mkctx(st,f,now,"Wear");await W.load(c1);const P=c=>{const I=[];walk(W.render(c),x=>x.type==="Canvas"&&/^p-/.test(x.props.key||"")&&I.push(x.props.key.replace(/^p-|[\d.]+x[\d.]+$/g,"")));return I};const wear=f==="small"?null:P(c2);if(wear&&P(c1).some(k=>!wear.includes(k)&&k!=="umbrella"&&k!=="jeans"&&k!=="tee"))odd++}ok("Today never shows a piece that Wear does not have",!odd)}
 // ---- motion: what moves on a tap
 {let moved=0,sizes=0,curves=new Set(),fly=0;for(const f in fams)for(const o of["All","Wear"])for(const w of[[-26,3],[-12,0],[-4,73],[-3,3],[3,63],[6,0],[14,3],[24,0]]){const s=await make(...w),n=H0(0,13),at=()=>{const m={};walk(W.render(mkctx(s,f,n,o)),x=>{const p=x.props;if(p.animation&&!/^(f\d|pill|drop|sheet)/.test(p.id||"")&&!(x.type==="Icon"&&p.scale)&&!(x.type==="RoundedRectangle"&&!p.id))curves.add(p.animation.curve+p.animation.duration);if(x.type==="Canvas"&&/^p-/.test(p.id||""))m[p.id]=[p.offset.x,p.offset.y,p.width,p.height].join()});return m};
   let A=at();for(const a of["lighter","lighter","lighter","warmer","warmer","warmer","warmer","warmer","warmer"]){await W.actions[a](mkctx(s,f,n,o));const B=at();for(const k in B)if(A[k]&&A[k]!==B[k])fly++;A=B}}
  ok("taps: no photo that stays on screen moves or changes size",!fly);ok("taps: no motion curve of its own",curves.size===0);
  // the liquid light: one change from tab to tab. iOS moves offset, width and trim with one and the same progress. At rest the light is a
  // round 42, half way it is long, its front never leaves the bar, and what iOS draws again right after the tap is the same picture
  let bad=0,peak=[];const pill=(s,n,f)=>{let P;walk(W.render(mkctx(s,f,n,"All")),x=>{if(x.props.id==="pill")P=x.props});return P},spot=["wear","week","drive"],ends=(A,B,p)=>{const q=(a,b)=>a+(b-a)*p,x=q(A.offset.x,B.offset.x),w=q(A.width,B.width);return[x+w*q(A.trim[0],B.trim[0])-19,x+w*q(A.trim[1],B.trim[1])+19]};
  for(const f of["medium","large"]){const s=await make(3,3),n=H0(0,13);let was=0,A=pill(s,n-1e3,f),k=0;for(const a of["week","drive","wear","drive","week","week","wear","week","warmer","more","wear","drive"]){const now=n+k++*3e3,to=spot.indexOf(a)<0?was:spot.indexOf(a);await W.actions[a](mkctx(s,f,now,"All"));const B=pill(s,now+5,f);
    const[l,r]=ends(A,B,1);if(Math.abs(l-3-45*to)>.01||Math.abs(r-l-42)>.01||B.lineWidth!==38||B.height!==38||B.offset.y!==3||B.animation)bad++;
    for(let p=0;p<=1;p+=.02){const[l,r]=ends(A,B,p);if(l<-.5||r>138.5||r-l<41.9)bad++;if(to===was&&Math.abs(r-l-42)>.01)bad++}
    if(to!==was){const[l,r]=ends(A,B,.5);peak.push(r-l);if(r-l<72||r-l>95)bad++}
    for(const t of[300,650,900,5e3])if(JSON.stringify(pill(s,now+t,f))!==JSON.stringify(B))bad++;if([5,650,5e3].some(t=>W.timeline(mkctx(s,f,now+t,"All")).some(e=>e.state)))bad++;was=to;A=B}}
  ok("the light in the tabs stretches and lands in one change, and is the same when iOS draws it again",!bad);
  // no curve or duration of its own but for that light: iOS animates each change by itself
  ok("all motion is left to iOS",(fs.readFileSync(__dirname+"/../widget.js","utf8").match(/animation:/g)||[]).length===0);
  // the glow of a touch: not to be seen at rest, half there on the way
  let dark=0;{const s=await make(3,3),n=H0(0,13),F=()=>{const L=[];walk(W.render(mkctx(s,"medium",n,"All")),x=>{const p=x.props;if(x.type==="RoundedRectangle"&&/^#FFFFFF(00)?$/.test(p.fill||""))L.push([p.fill.length===9?0:1,p.opacity])});return L};let A=F();for(const a of["warmer","lighter","warmer"]){await W.actions[a](mkctx(s,"medium",n,"All"));const B=F(),k=a==="warmer"?0:1;if(B.length!==2||B.some(b=>b[0]*b[1]))dark++;if((A[k][0]+B[k][0])*(A[k][1]+B[k][1])!==1||A[1-k].join()!==B[1-k].join())dark++;A=B}}ok("Too cold and Too warm glow under the finger, each on its own",!dark)}
 {const snap=(s,now,f="medium")=>{const m={};let rough=0,pages=[];walk(W.render(mkctx(s,f,now,opts[0])),x=>{const p=x.props;if(p.id){if(m[p.id])rough++;m[p.id]=p}if(/^page-(?!aside)/.test(p.id||""))pages.push(p.id);if(p.animation&&(p.animation.curve!=="smooth"||p.animation.duration>.45))if(!/^(f\d|pill|drop|sheet)/.test(p.id||"")&&!(x.type==="Icon"&&p.scale)&&!(x.type==="RoundedRectangle"&&!p.id))rough++;if(p.transition&&p.transition!=="opacity")rough++});return{m,rough,pages}};
  let rough=0,snow=0,stay=0,one=true;for(const f in fams)for(const w of[[-4,73],[3,63],[15,0]]){const s=await make(...w),n=H0(0,13);let A=snap(s,n,f);rough+=A.rough;one&&=A.pages.length===1;for(const a of["warmer","lighter","lighter","warmer"]){await W.actions[a](mkctx(s,f,n,opts[0]));const B=snap(s,n,f);rough+=B.rough;one&&=B.pages.length===1&&B.pages[0]===A.pages[0];for(const k in A.m)if(/^f\d/.test(k)&&(!B.m[k]||JSON.stringify(A.m[k].offset)!==JSON.stringify(B.m[k].offset)))snow++;if(!B.m.say)stay++;A=B}
   for(const a of f==="small"?["drive","wear"]:["week","drive","wear"]){await W.actions[a](mkctx(s,f,n,opts[0]));const B=snap(s,n,f);rough+=B.rough;one&&=B.pages.length===1&&B.pages[0]!==A.pages[0];A=B}}
  ok("one soft motion for the content, no bounce, no growing from nothing",!rough);ok("snow and rain stay calm on a tap",!snow);ok("a tap on Too cold stays on its page, a new view is one page that fades",one&&!stay)}
 // ---- touch: what is under a finger
 {const box=n=>[n.props.offset?.x??0,n.props.offset?.y??0,n.kids[0]?.props.width??0,n.kids[0]?.props.height??0];let clipped=[],square=0,film=0,worst={},over=0,smallest=99,hollow=0,front=0;
  for(const wxs of[[-4,3],[-4,73],[15,63],[28,1]])for(const f in fams)for(const face of["wear","week","car"])for(const op of[opts[0],"Drive"])for(const h of[7,13,21]){const s=await make(...wxs);s.face=face;s.touched=H0(0,h);const c=mkctx(s,f,H0(0,h),op),root=W.render(c),B=[];const flat=[];root.kids.forEach(k=>/^page-/.test(k.props.id||'')?k.kids.forEach(z=>flat.push(z)):flat.push(k));
   let seen=false;flat.forEach(k=>{if(k.type==="Button"){seen=true;B.push(k)}else if(k?.props){const[a,b2]=[k.props.offset?.x??0,k.props.offset?.y??0],c2=k.props.width||0,d2=k.props.height||0;if(B.some(z=>{const[e,g,h2,i2]=box(z);return a<e+h2&&e<a+c2&&b2<g+i2&&g<b2+d2}))front++}});
   for(const b of B){const[x,y,w,hh]=box(b),L=b.kids[0],rd=n=>n.props.clip==='capsule'||n.props.cornerRadius>=16;if(!rd(b)||!rd(L)||b.props.width!==w||b.props.height!==hh)square++;if(L.kids[0].props.fill!=='clear')film++;smallest=Math.min(smallest,w,hh);const inn=L.kids[1],ox=x+(inn.props.offset?.x||0),oy=y+(inn.props.offset?.y||0);walk(b,z=>{const p=z.props;if((z.type==='Canvas'&&/^p-/.test(p.key))||z.type==='Text'){const m=z.type==='Canvas'?-p.margin:0,X=ox+(p.offset?.x||0),Y=oy+(p.offset?.y||0),wd=z.type==='Canvas'?p.width-2*m-1:1,ht=z.type==='Canvas'?p.height-2*m-1:(p.font||13)*1.1;if(X<x-.6||Y<y-.6||X+wd>x+w+.6||Y+ht>y+hh+.6)clipped.push([f,face||'outfit',p.key||z.kids.map(k=>k.text).join(''),Math.round(X-x),Math.round(Y-y),Math.round(x+w-X-wd),Math.round(y+hh-Y-ht)].join(' '))}});let ink=0;walk(b,z=>{if(z.type==="Text"||z.type==="Canvas"||z.type==="Icon")ink++});if(!ink)hollow++}
   for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const[a,b2,c2,d2]=box(B[i]),[e,g2,h2,i2]=box(B[j]);if(a<e+h2&&e<a+c2&&b2<g2+i2&&g2<b2+d2)over++}
   const[w,hh]=fams[f];let dead=0,inside=0;for(let x=8.5;x<w-8;x+=2)for(let y=8.5;y<hh-8;y+=2){inside++;if(!B.some(b=>{const q=box(b);return x>=q[0]&&x<q[0]+q[2]&&y>=q[1]&&y<q[1]+q[3]}))dead++}worst[f]=Math.max(worst[f]||0,100*dead/inside)}
  console.log("smallest button side",smallest,"| most dead space inside the rim",Object.entries(worst).map(([k,v])=>k+" "+v.toFixed(0)+"%").join(", "),"| hollow",hollow);
  ok("every button is 44 or larger",smallest>=44);ok("every button and its label is cut to a round shape",!square);ok("no button has a fill of its own under the artwork",!film);ok("no two buttons overlap",!over);ok("no artwork or word is cut by its button",!clipped.length);if(clipped.length)console.log([...new Set(clipped)].slice(0,12));ok("nothing lies in front of a button",!front)}
 ok("My car setting: always the car",isCar(await make(15,0),H0(0,12),"Drive"));ok("9 PM: tomorrow's clothes, not the car",!isCar(await make(-4,73),H0(0,21)));
 {const old=await make(-4,0);delete old.face;delete old.drives;delete old.quiet;delete old.hit;delete old.touched;old.open=true;let e;try{W.render(mkctx(old,"medium",H0(0,12),opts[0]));await act(old,"more",H0(0,12));await act(old,"drive",H0(0,12));await act(old,"warmer",H0(0,12))}catch(x){e=x}ok("a widget saved by the last version still works",!e)}
 console.log("renders:",n);for(const k in bad)console.log("FAIL",k,bad[k].length,bad[k].slice(0,4));if(!Object.keys(bad).length)console.log("ALL PASSED")
})();
