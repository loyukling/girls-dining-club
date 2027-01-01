const cors=(o,a)=>({"Access-Control-Allow-Origin":o===a?a:"null","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization","Access-Control-Max-Age":"86400",Vary:"Origin"});
const out=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...h}});
const hex=b=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const token=()=>{const b=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...b)).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");};
const clean=(v,n=120)=>typeof v==="string"?v.trim().slice(0,n):"";
const safeWebsite=v=>{try{const u=new URL(clean(v,500));return u.protocol==="https:"||u.protocol==="http:"?u.toString():"";}catch{return "";}};
const body=async r=>{try{return await r.json()}catch{return null}};

const STATIONS={
"Admiralty":[1.44058871,103.80097511],"Aljunied":[1.31643349,103.88290453],"Ang Mo Kio":[1.36967253,103.85025142],
"Bartley":[1.34284684,103.87972519],"Bayfront":[1.28187224,103.85907514],"Beauty World":[1.34122696,103.77579158],
"Bencoolen":[1.29873835,103.85026002],"Bishan":[1.35104848,103.84868243],"Boon Keng":[1.31944709,103.86168109],
"Braddell":[1.34035746,103.84679534],"Bright Hill":[1.36328178,103.83447250],"Bugis":[1.29999751,103.85626865],
"Buona Vista":[1.30687101,103.79028747],"Caldecott":[1.33753877,103.83986539],"Cashew":[1.36936637,103.76469934],
"Chinatown":[1.28449799,103.84400360],"Chinese Garden":[1.34214498,103.73281439],"City Hall":[1.29293546,103.85260777],
"Clarke Quay":[1.28860573,103.84664481],"Clementi":[1.31593147,103.76560395],"Dakota":[1.30837515,103.88866830],
"Dhoby Ghaut":[1.29914896,103.84581172],"Dover":[1.31139469,103.77864915],"Esplanade":[1.29327230,103.85561427],
"Eunos":[1.31976112,103.90325559],"Expo":[1.33489805,103.96196342],"Farrer Park":[1.31244823,103.85427016],
"Fort Canning":[1.29240323,103.84428910],"Gardens by the Bay":[1.27920047,103.86795488],"HarbourFront":[1.26531069,103.82150741],
"Holland Village":[1.31194562,103.79623334],"Jalan Besar":[1.30537670,103.85542875],"Jurong East":[1.33305028,103.74210748],
"Kallang":[1.31141235,103.87131236],"Kembangan":[1.32103801,103.91294743],"Kent Ridge":[1.29340094,103.78449794],
"King Albert Park":[1.33474175,103.78308419],"Kovan":[1.36017987,103.88509112],"Lavender":[1.30737173,103.86283780],
"Little India":[1.30716419,103.84927785],"MacPherson":[1.32622933,103.88981661],"Marina Bay":[1.27580943,103.85498167],
"Marina South Pier":[1.27137738,103.86291089],"Marymount":[1.34877806,103.83941018],"Mattar":[1.32686568,103.88325306],
"Maxwell":[1.28059641,103.84392437],"Newton":[1.31291180,103.83803477],"Nicoll Highway":[1.29980283,103.86363314],
"Novena":[1.32043008,103.84381813],"Orchard":[1.30344465,103.83187417],"Orchard Boulevard":[1.30266611,103.82384764],
"Outram Park":[1.28083893,103.83925001],"Pasir Panjang":[1.27622967,103.79134197],"Paya Lebar":[1.31774321,103.89267069],
"Promenade":[1.29314390,103.86094757],"Queenstown":[1.29461133,103.80604524],"Raffles Place":[1.28406727,103.85145932],
"Redhill":[1.28963027,103.81677319],"Rochor":[1.30392778,103.85243996],"Sengkang":[1.39155106,103.89542617],
"Serangoon":[1.35007415,103.87304885],"Somerset":[1.30026005,103.83907516],"Stevens":[1.31990068,103.82583342],
"Tampines":[1.35422055,103.94408992],"Tanjong Pagar":[1.27663115,103.84601319],"Telok Ayer":[1.28228049,103.84832342],"Tuas Link":[1.34088242,103.63699143],
"Telok Blangah":[1.27058179,103.80973974],"Tiong Bahru":[1.28621974,103.82703434],"Toa Payoh":[1.33266799,103.84744521],
"Ubi":[1.32995526,103.89924887],"Upper Thomson":[1.35442900,103.83285967],"Woodleigh":[1.33916077,103.87079169],
"Woodlands":[1.43644869,103.78705527],"Yio Chu Kang":[1.38175350,103.84480694],"Yishun":[1.42957224,103.83497265]
};
const OSM_ATTRIBUTION="Restaurant data © OpenStreetMap contributors, available under the Open Database License (ODbL).";
const explicitSgdPrice=t=>{
 const raw=clean(t["price_per_person"]||t["restaurant:price_range"]||t["price_range"]||t["price"],120);
 if(!raw)return null;
 const match=raw.match(/(?:S\$|SGD\s*)(\d+(?:\.\d+)?)(?:\s*[-–]\s*(?:S\$|SGD\s*)?(\d+(?:\.\d+)?))?/i);
 if(match)return {value:Number(match[2]||match[1]),label:raw};
 if(String(t["price:currency"]||t.currency||"").toUpperCase()==="SGD"){
  const n=Number(raw.replace(/[^0-9.]/g,""));if(Number.isFinite(n)&&n>0)return {value:n,label:"S$"+n};
 }
 return null;
};
const budgetCap=value=>({"Under $30":30,"$30–$50":50,"$50–$80":80,"$80–$120":120,"$120+":Infinity}[clean(value,30)]??Infinity);
const selectOsmShortlist=(items,budget)=>{
 const cap=budgetCap(budget);
 const within=items.filter(x=>x.price_value!==null&&x.price_value<=cap).sort((a,b)=>a.price_value-b.price_value||a.distance_m-b.distance_m);
 const unknown=items.filter(x=>x.price_value===null).sort((a,b)=>a.distance_m-b.distance_m);
 const above=items.filter(x=>x.price_value!==null&&x.price_value>cap).sort((a,b)=>a.price_value-b.price_value||a.distance_m-b.distance_m);
 return [...within,...unknown,...above].slice(0,3);
};
const osmDistance=(a,b)=>{const rad=x=>x*Math.PI/180,R=6371000,dLat=rad(b[0]-a[0]),dLon=rad(b[1]-a[1]),v=Math.sin(dLat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(v));};
const buildOverpassQuery=(lat,lon,radius)=>'[out:json][timeout:15];nwr(around:'+radius+','+lat+','+lon+')["amenity"="restaurant"];out center tags 100;';
const normalizeOsm=(el,point,station)=>{
 const t=el.tags||{},lat=Number(el.lat??el.center?.lat),lon=Number(el.lon??el.center?.lon),type=el.type;
 if(!t.name||!Number.isFinite(lat)||!Number.isFinite(lon)||!["node","way","relation"].includes(type)||!el.id)return null;
 const address=[t["addr:housenumber"],t["addr:street"],t["addr:unit"],t["addr:postcode"]].filter(Boolean).join(" ");
 const price=explicitSgdPrice(t);
 return {osm_type:type,osm_id:Number(el.id),name:clean(t.name,120),address:clean(address,200),area:station,cuisine:clean(t.cuisine,80),website_url:safeWebsite(t.website||t["contact:website"]),opening_hours:clean(t.opening_hours,120),price_band:price?.label||"",price_value:price?.value??null,distance_m:Math.round(osmDistance(point,[lat,lon])),source_url:"https://www.openstreetmap.org/"+type+"/"+el.id};
};
async function discoverOsm(station,origin,cuisine=""){
 const point=STATIONS[station];if(!point)return {error:"Choose a supported Singapore MRT station.",status:400};
 const cuisineKey=clean(cuisine,80).toLowerCase();
 const key=new Request(origin+"/__osm-cache/"+encodeURIComponent(station.toLowerCase()+"/"+cuisineKey));
 try{const cached=await caches.default.match(key);if(cached){const cachedData=await cached.clone().json();return {response:cached,hit:true,items:cachedData.restaurants||[],radius_m:cachedData.radius_m||1500};}}catch{}
 let lastItems=[],usedRadius=1500,lastError=null;
 const endpoints=["https://overpass.private.coffee/api/interpreter","https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"];
 for(const radius of [1500,3000,5000]){
  usedRadius=radius;
  let payload=null;
  for(const endpoint of endpoints){
   try{
    const upstream=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8","User-Agent":"GirlsDiningClub/1.0 (Singapore community dining poll)"},body:"data="+encodeURIComponent(buildOverpassQuery(point[0],point[1],radius)),signal:AbortSignal.timeout(12000)});
    if(!upstream.ok){lastError=upstream.status;continue;}
    payload=await upstream.json();break;
   }catch(error){lastError=error?.name||"network";continue;}
  }
  if(!payload)continue;
  const seen=new Set(),items=[];
  for(const el of payload.elements||[]){
   const item=normalizeOsm(el,point,station);if(!item)continue;if(cuisineKey&&!item.cuisine.toLowerCase().split(/[;,]/).some(value=>value.trim()===cuisineKey))continue;
   const id=item.osm_type+":"+item.osm_id;if(seen.has(id))continue;seen.add(id);items.push(item);
  }
  items.sort((a,b)=>a.distance_m-b.distance_m||a.name.localeCompare(b.name));
  lastItems=items;
  if(items.length>=3)break;
 }
 if(!lastItems.length&&lastError!==null)return {error:"OpenStreetMap discovery is temporarily unavailable across the available Overpass services.",status:503}; const response=new Response(JSON.stringify({restaurants:lastItems.slice(0,60),station,radius_m:usedRadius,attribution:OSM_ATTRIBUTION,source:"OpenStreetMap"}),{headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=300, s-maxage=14400"}});
 try{await caches.default.put(key,response.clone());}catch{}
 return {response,hit:false,items:lastItems,radius_m:usedRadius};
}

const bearer=r=>{const v=r.headers.get("Authorization")||"";return v.startsWith("Bearer ")?v.slice(7):""};
async function member(r,e,s){const t=bearer(r);if(!t)return null;return await e.DB.prepare("SELECT id,display_name,role FROM participants WHERE session_id=? AND token_hash=?").bind(s,await hash(t)).first();}
export default {async scheduled(controller,env){await env.DB.prepare("UPDATE restaurants SET verification_status='needs_verification' WHERE verification_status='verified' AND last_verified_at IS NOT NULL AND date(last_verified_at)<=date('now','-30 day')").run();},async fetch(req,env){const u=new URL(req.url),o=req.headers.get("Origin")||"",h=cors(o,env.ALLOWED_ORIGIN);if(req.method==="OPTIONS")return new Response(null,{status:204,headers:h});if(o&&o!==env.ALLOWED_ORIGIN)return out({error:"Origin not allowed"},403,h);if(u.pathname==="/health"&&req.method==="GET")return out({ok:true,service:"girls-dining-club-api"},200,h);

if(u.pathname==="/api/discovery/restaurants"&&req.method==="GET"){
 const station=clean(u.searchParams.get("station"),80);
 const cuisine=clean(u.searchParams.get("cuisine"),80);
 const found=await discoverOsm(station,u.origin,cuisine);if(found.error)return out({error:found.error},found.status,h);
 const headers=new Headers(found.response.headers);for(const [k,v] of Object.entries(h))headers.set(k,v);headers.set("X-Discovery-Cache",found.hit?"HIT":"MISS");
 return new Response(found.response.body,{status:200,headers});
}
if(u.pathname==="/api/discovery/import"&&req.method==="POST"){
 const b=await body(req),station=clean(b&&b.station,80),budget=clean(b&&b.budget,30),cuisine=clean(b&&b.cuisine,80);
 if(!STATIONS[station])return out({error:"Choose a supported Singapore MRT station."},400,h);
 const found=await discoverOsm(station,u.origin,cuisine);
 const osmItems=found.error?[]:selectOsmShortlist(found.items||[],budget);
 const selected=osmItems.map(item=>({...item,id:"osm-"+item.osm_type+"-"+item.osm_id,source:"osm"}));
 if(selected.length<3){
  const directory=await env.DB.prepare("SELECT id,name,address,area,cuisine,price_band,website_url,source_url,verification_status FROM restaurants WHERE verification_status='verified' ORDER BY last_verified_at DESC,name LIMIT 500").all();
  const cap=budgetCap(budget);
  const priceValue=value=>{const match=String(value||"").match(/(?:S\$|SGD\s*)(\d+(?:\.\d+)?)/i);return match?Number(match[1]):null;};
  const originPoint=STATIONS[station];
  const candidates=(directory.results||[]).map(r=>{
   const stationPoint=STATIONS[r.area];
   const distance_m=stationPoint?osmDistance(originPoint,stationPoint):Infinity;
   return {...r,price_value:priceValue(r.price_band),distance_m,source:"d1"};
  }).filter(r=>r.distance_m<=5000&&(!cuisine||String(r.cuisine||"").toLowerCase().split(/[;,]/).some(value=>value.trim()===cuisine.toLowerCase())));
  candidates.sort((a,b)=>{
   const rank=x=>x.price_value===null?1:x.price_value<=cap?0:2;
   return rank(a)-rank(b)||a.distance_m-b.distance_m||(a.price_value??Infinity)-(b.price_value??Infinity)||a.name.localeCompare(b.name);
  });
  for(const item of candidates){
   if(selected.length>=3)break;
   if(selected.some(x=>x.id===item.id||x.name.toLowerCase()===String(item.name).toLowerCase()))continue;
   selected.push(item);
  }
 }
 if(selected.length!==3)return out({error:"We found "+selected.length+" of 3 restaurants near "+station+". OpenStreetMap discovery"+(found.error?" was unavailable":" returned too few listings")+", and the verified directory had too few nearby entries within 5 km. Try another MRT station or try again later.",found:selected.length,required:3},422,h);
 const osmSelected=selected.filter(x=>x.source==="osm");
 if(osmSelected.length){
  const stmts=[];
  for(const item of osmSelected){
   stmts.push(env.DB.prepare("INSERT INTO restaurants (id,name,address,area,cuisine,price_band,website_url,source_url,verification_status,last_verified_at,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,address=excluded.address,area=excluded.area,cuisine=excluded.cuisine,price_band=excluded.price_band,website_url=excluded.website_url,source_url=excluded.source_url,verification_status=CASE WHEN restaurants.verification_status='verified' THEN 'verified' ELSE 'needs_verification' END,last_verified_at=CASE WHEN restaurants.verification_status='verified' THEN restaurants.last_verified_at ELSE NULL END,notes=excluded.notes").bind(item.id,item.name,item.address,station,item.cuisine,item.price_band,item.website_url,item.source_url,"needs_verification",null,"OpenStreetMap community listing; price may be unknown; check current opening status and booking details before visiting."));
  }
  await env.DB.batch(stmts);
 }
 return out({restaurants:selected.map(x=>({id:x.id,name:x.name,address:x.address||"",area:x.area||station,cuisine:x.cuisine||"",price_band:x.price_band||"",website_url:x.website_url||"",source_url:x.source_url||"",verification_status:x.verification_status||"needs_verification"})),attribution:OSM_ATTRIBUTION},201,h);
}
if(u.pathname==="/api/restaurants"&&req.method==="GET"){const q=clean(u.searchParams.get("q"),100),a=clean(u.searchParams.get("area"),80),c=clean(u.searchParams.get("cuisine"),80);const r=await env.DB.prepare("SELECT id,name,address,area,cuisine,price_band,website_url,source_url,verification_status,last_verified_at FROM restaurants WHERE verification_status='verified' AND (?='' OR name LIKE '%'||?||'%' OR cuisine LIKE '%'||?||'%') AND (?='' OR area LIKE '%'||?||'%') AND (?='' OR cuisine LIKE '%'||?||'%') ORDER BY last_verified_at DESC,name LIMIT 60").bind(q,q,q,a,a,c,c).all();return out({restaurants:r.results},200,h);}
if(u.pathname==="/api/restaurants"&&req.method==="POST"){const b=await body(req);if(!b||!clean(b.name)||!clean(b.source_url,500))return out({error:"name and source_url are required"},400,h);const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO restaurants (id,name,address,area,cuisine,price_band,website_url,source_url,verification_status,last_verified_at,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(id,clean(b.name),clean(b.address,200),clean(b.area,80),clean(b.cuisine,80),clean(b.price_band,40),clean(b.website_url,500),clean(b.source_url,500),"needs_verification",null,"Public suggestion; pending review").run();return out({id,verification_status:"needs_verification"},201,h);}
if(u.pathname==="/api/sessions"&&req.method==="POST"){const b=await body(req),names=Array.isArray(b&&b.members)?b.members.map(x=>clean(x,60)).filter(Boolean).slice(0,12):[];if(!b||!clean(b.title,70)||!b.date||String(b.date).length!==10||!b.time||String(b.time).length!==5||names.length<1)return out({error:"title, date, time and at least one participant are required"},400,h);const id=crypto.randomUUID(),stmts=[env.DB.prepare("INSERT INTO dining_sessions (id,title,dinner_date,dinner_time,area,budget,cuisine) VALUES (?,?,?,?,?,?,?)").bind(id,clean(b.title,70),b.date,b.time,clean(b.area,80),clean(b.budget,40),clean(b.cuisine,100))],invites=[];for(let i=0;i<names.length;i++){const t=token(),pid=crypto.randomUUID(),role=i===0?"organiser":"member";invites.push({participant_id:pid,name:names[i],token:t,role});stmts.push(env.DB.prepare("INSERT INTO participants (id,session_id,display_name,token_hash,role) VALUES (?,?,?,?,?)").bind(pid,id,names[i],await hash(t),role));}await env.DB.batch(stmts);return out({session_id:id,title:clean(b.title,70),invites},201,h);}
const parts=u.pathname.split("/").filter(Boolean);if(parts[0]==="api"&&parts[1]==="sessions"&&parts[2]){const sid=parts[2],action=parts[3]||"";if(req.method==="GET"&&!action){const p=await member(req,env,sid);if(!p)return out({error:"Valid participant invite required"},401,h);const s=await env.DB.prepare("SELECT * FROM dining_sessions WHERE id=?").bind(sid).first();if(!s)return out({error:"Session not found"},404,h);const rr=await env.DB.prepare("SELECT r.id,r.name,r.address,r.area,r.cuisine,r.price_band,r.website_url,r.source_url,r.verification_status,r.last_verified_at,(SELECT COUNT(*) FROM votes v WHERE v.session_id=sr.session_id AND v.restaurant_id=r.id) AS votes,(SELECT restaurant_id FROM votes WHERE session_id=? AND participant_id=?) AS my_vote FROM session_restaurants sr JOIN restaurants r ON r.id=sr.restaurant_id WHERE sr.session_id=? ORDER BY sr.position").bind(sid,p.id,sid).all();const pp=await env.DB.prepare("SELECT display_name,role FROM participants WHERE session_id=? ORDER BY created_at,id").bind(sid).all();return out({session:s,participant:p,participants:pp.results,restaurants:rr.results},200,h);}
if(req.method==="POST"&&action==="votes"){const p=await member(req,env,sid);if(!p)return out({error:"Valid participant invite required"},401,h);const b=await body(req),rid=clean(b&&b.restaurant_id,80),s=await env.DB.prepare("SELECT status FROM dining_sessions WHERE id=?").bind(sid).first();if(!s)return out({error:"Session not found"},404,h);if(s.status!=="voting")return out({error:"Voting is closed"},409,h);const ok=await env.DB.prepare("SELECT 1 AS ok FROM session_restaurants WHERE session_id=? AND restaurant_id=?").bind(sid,rid).first();if(!ok)return out({error:"Restaurant is not in this shortlist"},400,h);await env.DB.prepare("INSERT INTO votes (session_id,participant_id,restaurant_id,updated_at) VALUES (?,?,?,datetime('now')) ON CONFLICT(session_id,participant_id) DO UPDATE SET restaurant_id=excluded.restaurant_id,updated_at=datetime('now')").bind(sid,p.id,rid).run();return out({ok:true},200,h);}
if(req.method==="POST"&&action==="shortlist"){const p=await member(req,env,sid);if(!p||p.role!=="organiser")return out({error:"Organiser invite required"},403,h);const session=await env.DB.prepare("SELECT status FROM dining_sessions WHERE id=?").bind(sid).first();if(!session)return out({error:"Session not found"},404,h);if(session.status!=="voting")return out({error:"Shortlist is locked after confirmation"},409,h);const b=await body(req),ids=Array.isArray(b&&b.restaurant_ids)?Array.from(new Set(b.restaurant_ids.map(x=>clean(x,80)))):[];if(ids.length!==3)return out({error:"Exactly three unique restaurant IDs are required"},400,h);const marks=ids.map(()=>"?").join(","),v=await env.DB.prepare("SELECT id FROM restaurants WHERE (verification_status='verified' OR (verification_status='needs_verification' AND source_url LIKE 'https://www.openstreetmap.org/%')) AND id IN ("+marks+")").bind(...ids).all();if(v.results.length!==3)return out({error:"All three restaurants must be verified or sourced from OpenStreetMap"},400,h);await env.DB.batch([env.DB.prepare("DELETE FROM session_restaurants WHERE session_id=?").bind(sid),...ids.map((id,i)=>env.DB.prepare("INSERT INTO session_restaurants (session_id,restaurant_id,position) VALUES (?,?,?)").bind(sid,id,i+1))]);return out({ok:true},200,h);}
if(req.method==="POST"&&action==="confirm"){const p=await member(req,env,sid);if(!p||p.role!=="organiser")return out({error:"Organiser invite required"},403,h);const s=await env.DB.prepare("SELECT status FROM dining_sessions WHERE id=?").bind(sid).first();if(!s)return out({error:"Session not found"},404,h);if(s.status!=="voting")return out({error:"Dinner is already confirmed or voting is closed"},409,h);const participantCount=await env.DB.prepare("SELECT COUNT(*) AS total FROM participants WHERE session_id=?").bind(sid).first(),voteCount=await env.DB.prepare("SELECT COUNT(*) AS total FROM votes WHERE session_id=?").bind(sid).first();if(Number(voteCount.total)<Number(participantCount.total))return out({error:"Waiting for all participants to vote",votes_received:Number(voteCount.total),participants:Number(participantCount.total)},409,h);const totals=await env.DB.prepare("SELECT sr.restaurant_id,COUNT(v.participant_id) AS votes FROM session_restaurants sr LEFT JOIN votes v ON v.session_id=sr.session_id AND v.restaurant_id=sr.restaurant_id WHERE sr.session_id=? GROUP BY sr.restaurant_id ORDER BY votes DESC").bind(sid).all();if(!totals.results.length||Number(totals.results[0].votes)===0)return out({error:"No votes have been cast yet"},409,h);const high=Number(totals.results[0].votes),leaders=totals.results.filter(x=>Number(x.votes)===high);if(leaders.length!==1)return out({error:"The highest vote is tied. Collect another vote before confirming.",tied_restaurant_ids:leaders.map(x=>x.restaurant_id),votes:high},409,h);const rid=leaders[0].restaurant_id,result=await env.DB.prepare("UPDATE dining_sessions SET status='confirmed',confirmed_restaurant_id=? WHERE id=? AND status='voting'").bind(rid,sid).run();if(result.meta.changes!==1)return out({error:"Dinner was confirmed by another request"},409,h);return out({ok:true,restaurant_id:rid,votes:high},200,h);}}return out({error:"Not found"},404,h);}};