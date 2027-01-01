const cors=(o,a)=>({"Access-Control-Allow-Origin":o===a?a:"null","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization","Access-Control-Max-Age":"86400",Vary:"Origin"});
const out=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...h}});
const hex=b=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const token=()=>{const b=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...b)).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");};
const clean=(v,n=120)=>typeof v==="string"?v.trim().slice(0,n):"";
const safeWebsite=v=>{try{const u=new URL(clean(v,500));return u.protocol==="https:"||u.protocol==="http:"?u.toString():"";}catch{return "";}};
const body=async r=>{try{return await r.json()}catch{return null}};

const STATIONS={
"Admiralty":[1.4405887099902668,103.80097510574198],
"Aljunied":[1.316433494695341,103.88290452869101],
"Ang Mo Kio":[1.3696725253555933,103.85025142310502],
"Bartley":[1.3428468439645,103.87972518719033],
"Bayfront":[1.2818722431382803,103.85907514177777],
"Bayshore":[1.3129364944627582,103.94184163653021],
"Beauty World":[1.3412269612555616,103.77579158431996],
"Bedok":[1.3240113189246734,103.93017251986417],
"Bedok North":[1.3347556340643625,103.91787672264688],
"Bedok Reservoir":[1.3365987355758024,103.93228754719657],
"Bedok South":[1.31667,103.94833],
"Bencoolen":[1.2987383503712773,103.85026001961103],
"Bendemeer":[1.3136595922847918,103.86296930045476],
"Bishan":[1.3510484822751936,103.84868243429734],
"Boon Keng":[1.3194470900320243,103.86168108544172],
"Boon Lay":[1.3383562390412558,103.70531990031637],
"Botanic Gardens":[1.3222556032290131,103.81561860443068],
"Braddell":[1.3403574630140758,103.84679533583812],
"Bras Basah":[1.2968300501137628,103.85065880858372],
"Bright Hill":[1.3632817842745766,103.83447249683356],
"Buangkok":[1.3827715837771788,103.89309246881164],
"Bugis":[1.2999975124848677,103.85626865113218],
"Bukit Batok":[1.3489967490688684,103.74954069134954],
"Bukit Gombak":[1.3586719216098169,103.75191010899835],
"Bukit Panjang":[1.378485469375234,103.76235265975984],
"Buona Vista":[1.3068710122280809,103.79028747130236],
"Caldecott":[1.3375387677791497,103.83986538570805],
"Canberra":[1.4432345901096362,103.82953968335984],
"Cantonment":[1.27311,103.83706],
"Cashew":[1.3693663697456693,103.76469934064848],
"Changi Airport":[1.3573189576183131,103.98834814909442],
"Chinatown":[1.2844979891931358,103.84400359690841],
"Chinese Garden":[1.3421449762957498,103.73281439405886],
"Choa Chu Kang":[1.3851254680366532,103.74434408893133],
"City Hall":[1.292935458131331,103.85260777099556],
"Clarke Quay":[1.2886057308902332,103.84664481271456],
"Clementi":[1.3159314667201611,103.76560394593672],
"Commonwealth":[1.3024476459449514,103.79829071929134],
"Dakota":[1.3083751546374272,103.88866829951886],
"Dhoby Ghaut":[1.2991489615370466,103.8458117190266],
"Dover":[1.3113946900971238,103.77864915499143],
"Downtown":[1.279441953085253,103.85284216745879],
"Esplanade":[1.2932723026397464,103.85561426886412],
"Eunos":[1.3197611173392314,103.90325558730702],
"Expo":[1.3348980488177347,103.96196341596709],
"Farrer Park":[1.3124482283293788,103.85427015841306],
"Farrer Road":[1.3174545708323449,103.80748912456241],
"Fort Canning":[1.292403234699504,103.84428910026826],
"Gardens by the Bay":[1.2792004698563675,103.8679548831892],
"Geylang Bahru":[1.3215103924352716,103.87190108504024],
"Great World":[1.2944678378851269,103.83342645789939],
"Gul Circle":[1.3197032592130764,103.66073679407967],
"HarbourFront":[1.265310691626473,103.82150740808491],
"Havelock":[1.2884419658075472,103.83358978009632],
"Haw Par Villa":[1.2825029022300132,103.78182132863023],
"Hillview":[1.362336809808497,103.76742281566246],
"Holland Village":[1.3119456175150919,103.79623333601177],
"Hougang":[1.37121513084043,103.8917486395222],
"Hume":[1.3545108355374271,103.76910392897064],
"Jalan Besar":[1.30537670263359,103.85542874970528],
"Joo Koon":[1.327744942268679,103.67828617916503],
"Jurong East":[1.333050284679782,103.74210748182318],
"Kaki Bukit":[1.334962978665666,103.9084551578921],
"Kallang":[1.3114123456496802,103.87131236090362],
"Katong Park":[1.2978010415628742,103.88623636531406],
"Kembangan":[1.3210380145636937,103.91294742959236],
"Kent Ridge":[1.2934009381438487,103.78449793835178],
"Keppel":[1.27,103.83111],
"Khatib":[1.4175753810979856,103.83303809149398],
"King Albert Park":[1.3347417534979744,103.78308418937229],
"Kovan":[1.3601798707280965,103.88509111597133],
"Kranji":[1.4251892314695478,103.76205895494209],
"Labrador Park":[1.2723234942957917,103.80292770476869],
"Lakeside":[1.3442638155664695,103.72096682017924],
"Lavender":[1.3073717305725638,103.86283780154915],
"Lentor":[1.3849445080193759,103.83633988787422],
"Little India":[1.3071641923108004,103.84927785171979],
"Lorong Chuan":[1.3516197558599472,103.86414412658448],
"MacPherson":[1.3262293288956457,103.8898166121914],
"Marina Bay":[1.2758094294533002,103.85498166544687],
"Marina South Pier":[1.2713773812015394,103.86291089300765],
"Marine Parade":[1.302865993021082,103.90550807454038],
"Marine Terrace":[1.306767424002779,103.91526558461837],
"Marsiling":[1.4325784529165027,103.77404281322656],
"Marymount":[1.3487780553384583,103.8394101808655],
"Mattar":[1.3268656821831755,103.88325305986126],
"Maxwell":[1.2805964098154925,103.84392436857507],
"Mayflower":[1.3721081386146197,103.83678152029555],
"Mountbatten":[1.306193786928982,103.8825470150979],
"Napier":[1.3066656512811499,103.81908277343493],
"Newton":[1.3129117966563681,103.83803477211077],
"Nicoll Highway":[1.299802829852342,103.86363313784665],
"Novena":[1.3204300814932564,103.8438181306018],
"one-north":[1.2996514573113378,103.78739137925261],
"Orchard":[1.303444646304231,103.83187416773077],
"Orchard Boulevard":[1.3026661094847591,103.8238476357721],
"Outram Park":[1.2808389346699285,103.83925001411495],
"Pasir Panjang":[1.2762296702371938,103.79134196573705],
"Pasir Ris":[1.3720098191020362,103.94933430267868],
"Paya Lebar":[1.3177432141186658,103.89267068880001],
"Pioneer":[1.3375950972528237,103.69741522528173],
"Potong Pasir":[1.3313873892306496,103.86906995828527],
"Prince Edward Road":[1.27333,103.84722],
"Promenade":[1.293143901003921,103.86094756856582],
"Punggol":[1.405165442795008,103.90240395660469],
"Punggol Coast":[1.4149388181616607,103.91021424530948],
"Queenstown":[1.294611331801812,103.80604523672386],
"Raffles Place":[1.284067270989306,103.85145931539898],
"Redhill":[1.2896302709624783,103.81677319412825],
"Rochor":[1.3039277778520966,103.8524399625922],
"Sembawang":[1.4490674618976647,103.82018789692005],
"Sengkang":[1.3915510620007674,103.8954261698915],
"Serangoon":[1.3500741477714449,103.87304885351502],
"Shenton Way":[1.2775905171046742,103.85067510451763],
"Siglap":[1.3098814892597002,103.9299170480523],
"Simei":[1.3431974397954487,103.9533771182992],
"Sixth Avenue":[1.330801546139581,103.79726347741008],
"Somerset":[1.3002600545835286,103.83907516220226],
"Sungei Bedok":[1.32028,103.95694],
"Springleaf":[1.398140978256675,103.817921140757],
"Stadium":[1.3028540998999254,103.87534796400688],
"Stevens":[1.3199006799927198,103.82583341635527],
"Tai Seng":[1.3354531033466337,103.88816447575532],
"Tampines":[1.3542205476839944,103.94408991606302],
"Tampines East":[1.3562123851881451,103.95485813749899],
"Tampines West":[1.345514318345991,103.93843404854924],
"Tan Kah Kee":[1.3258724508086044,103.80733103974738],
"Tanah Merah":[1.3272540817777472,103.94654794367561],
"Tanjong Katong":[1.2993705596361003,103.89744885045332],
"Tanjong Pagar":[1.2766311508227064,103.84601318730437],
"Tanjong Rhu":[1.2972452874437077,103.87345501889277],
"Telok Ayer":[1.2822804876308553,103.84832342237205],
"Telok Blangah":[1.2705817890107285,103.809739740652],
"Tiong Bahru":[1.286219740332733,103.82703434044352],
"Toa Payoh":[1.332667992247838,103.8474452071861],
"Tuas Crescent":[1.3211383595667519,103.64896525737075],
"Tuas Link":[1.340270406495732,103.63675132373392],
"Tuas West Road":[1.3300371270042406,103.63957309721583],
"Ubi":[1.329955264485481,103.89924886684018],
"Upper Changi":[1.3417403773362115,103.9614732441236],
"Upper Thomson":[1.3544290003129547,103.83285966545392],
"Woodlands":[1.436448687872568,103.78705527389394],
"Woodlands North":[1.448392319968309,103.78596634244951],
"Woodlands South":[1.4271151532156638,103.79389794677142],
"Woodleigh":[1.3391607697389176,103.87079168986061],
"Xilin":[1.32889,103.965],
"Yew Tee":[1.3975496334690805,103.74740209303708],
"Yio Chu Kang":[1.3817534968318599,103.84480693849162],
"Yishun":[1.4295722438817275,103.83497264860424]
};
const resolveStation=input=>{const raw=clean(input,80).trim().toLowerCase().replace(/\s+/g," ");if(raw==="ang mio kio")return "Ang Mo Kio";return Object.keys(STATIONS).find(name=>name.toLowerCase()===raw)||null;};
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
 const b=await body(req),stationInput=clean(b&&b.station,80),station=resolveStation(stationInput),budget=clean(b&&b.budget,30),cuisine=clean(b&&b.cuisine,80);
 if(!station)return out({error:"Choose a supported Singapore MRT station. For example, select Ang Mo Kio from the station suggestions."},400,h);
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
 return out({station,restaurants:selected.map(x=>({id:x.id,name:x.name,address:x.address||"",area:x.area||station,cuisine:x.cuisine||"",price_band:x.price_band||"",website_url:x.website_url||"",source_url:x.source_url||"",verification_status:x.verification_status||"needs_verification"})),attribution:OSM_ATTRIBUTION},201,h);
}
if(u.pathname==="/api/restaurants"&&req.method==="GET"){const q=clean(u.searchParams.get("q"),100),a=clean(u.searchParams.get("area"),80),c=clean(u.searchParams.get("cuisine"),80);const r=await env.DB.prepare("SELECT id,name,address,area,cuisine,price_band,website_url,source_url,verification_status,last_verified_at FROM restaurants WHERE verification_status='verified' AND (?='' OR name LIKE '%'||?||'%' OR cuisine LIKE '%'||?||'%') AND (?='' OR area LIKE '%'||?||'%') AND (?='' OR cuisine LIKE '%'||?||'%') ORDER BY last_verified_at DESC,name LIMIT 60").bind(q,q,q,a,a,c,c).all();return out({restaurants:r.results},200,h);}
if(u.pathname==="/api/restaurants"&&req.method==="POST"){const b=await body(req);if(!b||!clean(b.name)||!clean(b.source_url,500))return out({error:"name and source_url are required"},400,h);const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO restaurants (id,name,address,area,cuisine,price_band,website_url,source_url,verification_status,last_verified_at,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(id,clean(b.name),clean(b.address,200),clean(b.area,80),clean(b.cuisine,80),clean(b.price_band,40),clean(b.website_url,500),clean(b.source_url,500),"needs_verification",null,"Public suggestion; pending review").run();return out({id,verification_status:"needs_verification"},201,h);}
if(u.pathname==="/api/sessions"&&req.method==="POST"){const b=await body(req),names=Array.isArray(b&&b.members)?b.members.map(x=>clean(x,60)).filter(Boolean).slice(0,12):[];if(!b||!clean(b.title,70)||!b.date||String(b.date).length!==10||!b.time||String(b.time).length!==5||names.length<1)return out({error:"title, date, time and at least one participant are required"},400,h);const id=crypto.randomUUID(),joinToken=token(),organiserName=names[0],organiserToken=token(),pid=crypto.randomUUID(),stmts=[env.DB.prepare("INSERT INTO dining_sessions (id,title,dinner_date,dinner_time,area,budget,cuisine,join_token_hash) VALUES (?,?,?,?,?,?,?,?)").bind(id,clean(b.title,70),b.date,b.time,clean(b.area,80),clean(b.budget,40),clean(b.cuisine,100),await hash(joinToken)),env.DB.prepare("INSERT INTO participants (id,session_id,display_name,token_hash,role) VALUES (?,?,?,?,?)").bind(pid,id,organiserName,await hash(organiserToken),"organiser")];await env.DB.batch(stmts);return out({session_id:id,title:clean(b.title,70),organiser:{participant_id:pid,name:organiserName,token:organiserToken,role:"organiser"},join_token:joinToken},201,h);}
const parts=u.pathname.split("/").filter(Boolean);if(parts[0]==="api"&&parts[1]==="sessions"&&parts[2]){const sid=parts[2],action=parts[3]||"";if(req.method==="POST"&&action==="join"){const b=await body(req),name=clean(b&&b.display_name,60),joinToken=clean(b&&b.join_token,200);if(!name||!joinToken)return out({error:"Your name and the shared dinner link are required"},400,h);const session=await env.DB.prepare("SELECT status,join_token_hash FROM dining_sessions WHERE id=?").bind(sid).first();if(!session)return out({error:"Dinner session not found"},404,h);if(session.status!=="voting")return out({error:"This dinner is no longer accepting participants"},409,h);if(!session.join_token_hash||await hash(joinToken)!==session.join_token_hash)return out({error:"This shared voting link is invalid"},403,h);const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM participants WHERE session_id=?").bind(sid).first();if(Number(count.total)>=12)return out({error:"This dinner has reached its 12-person limit"},409,h);const participantId=crypto.randomUUID(),participantToken=token();await env.DB.prepare("INSERT INTO participants (id,session_id,display_name,token_hash,role) VALUES (?,?,?,?,?)").bind(participantId,sid,name,await hash(participantToken),"member").run();return out({ok:true,participant:{id:participantId,display_name:name,role:"member"},token:participantToken},201,h);}if(req.method==="GET"&&!action){const p=await member(req,env,sid);if(!p)return out({error:"Valid participant invite required"},401,h);const s=await env.DB.prepare("SELECT * FROM dining_sessions WHERE id=?").bind(sid).first();if(!s)return out({error:"Session not found"},404,h);const rr=await env.DB.prepare("SELECT r.id,r.name,r.address,r.area,r.cuisine,r.price_band,r.website_url,r.source_url,r.verification_status,r.last_verified_at,(SELECT COUNT(*) FROM votes v WHERE v.session_id=sr.session_id AND v.restaurant_id=r.id) AS votes,(SELECT restaurant_id FROM votes WHERE session_id=? AND participant_id=?) AS my_vote FROM session_restaurants sr JOIN restaurants r ON r.id=sr.restaurant_id WHERE sr.session_id=? ORDER BY sr.position").bind(sid,p.id,sid).all();const pp=await env.DB.prepare("SELECT display_name,role FROM participants WHERE session_id=? ORDER BY created_at,id").bind(sid).all();return out({session:s,participant:p,participants:pp.results,restaurants:rr.results},200,h);}
if(req.method==="POST"&&action==="votes"){const p=await member(req,env,sid);if(!p)return out({error:"Valid participant invite required"},401,h);const b=await body(req),rid=clean(b&&b.restaurant_id,80),s=await env.DB.prepare("SELECT status FROM dining_sessions WHERE id=?").bind(sid).first();if(!s)return out({error:"Session not found"},404,h);if(s.status!=="voting")return out({error:"Voting is closed"},409,h);const ok=await env.DB.prepare("SELECT 1 AS ok FROM session_restaurants WHERE session_id=? AND restaurant_id=?").bind(sid,rid).first();if(!ok)return out({error:"Restaurant is not in this shortlist"},400,h);await env.DB.prepare("INSERT INTO votes (session_id,participant_id,restaurant_id,updated_at) VALUES (?,?,?,datetime('now')) ON CONFLICT(session_id,participant_id) DO UPDATE SET restaurant_id=excluded.restaurant_id,updated_at=datetime('now')").bind(sid,p.id,rid).run();return out({ok:true},200,h);}
if(req.method==="POST"&&action==="shortlist"){const p=await member(req,env,sid);if(!p||p.role!=="organiser")return out({error:"Organiser invite required"},403,h);const session=await env.DB.prepare("SELECT status FROM dining_sessions WHERE id=?").bind(sid).first();if(!session)return out({error:"Session not found"},404,h);if(session.status!=="voting")return out({error:"Shortlist is locked after confirmation"},409,h);const b=await body(req),ids=Array.isArray(b&&b.restaurant_ids)?Array.from(new Set(b.restaurant_ids.map(x=>clean(x,80)))):[];if(ids.length!==3)return out({error:"Exactly three unique restaurant IDs are required"},400,h);const marks=ids.map(()=>"?").join(","),v=await env.DB.prepare("SELECT id FROM restaurants WHERE (verification_status='verified' OR (verification_status='needs_verification' AND source_url LIKE 'https://www.openstreetmap.org/%')) AND id IN ("+marks+")").bind(...ids).all();if(v.results.length!==3)return out({error:"All three restaurants must be verified or sourced from OpenStreetMap"},400,h);await env.DB.batch([env.DB.prepare("DELETE FROM session_restaurants WHERE session_id=?").bind(sid),...ids.map((id,i)=>env.DB.prepare("INSERT INTO session_restaurants (session_id,restaurant_id,position) VALUES (?,?,?)").bind(sid,id,i+1))]);return out({ok:true},200,h);}
if(req.method==="POST"&&action==="confirm"){const p=await member(req,env,sid);if(!p||p.role!=="organiser")return out({error:"Organiser invite required"},403,h);const s=await env.DB.prepare("SELECT status FROM dining_sessions WHERE id=?").bind(sid).first();if(!s)return out({error:"Session not found"},404,h);if(s.status!=="voting")return out({error:"Dinner is already confirmed or voting is closed"},409,h);const participantCount=await env.DB.prepare("SELECT COUNT(*) AS total FROM participants WHERE session_id=?").bind(sid).first(),voteCount=await env.DB.prepare("SELECT COUNT(*) AS total FROM votes WHERE session_id=?").bind(sid).first();if(Number(voteCount.total)<Number(participantCount.total))return out({error:"Waiting for all participants to vote",votes_received:Number(voteCount.total),participants:Number(participantCount.total)},409,h);const totals=await env.DB.prepare("SELECT sr.restaurant_id,COUNT(v.participant_id) AS votes FROM session_restaurants sr LEFT JOIN votes v ON v.session_id=sr.session_id AND v.restaurant_id=sr.restaurant_id WHERE sr.session_id=? GROUP BY sr.restaurant_id ORDER BY votes DESC").bind(sid).all();if(!totals.results.length||Number(totals.results[0].votes)===0)return out({error:"No votes have been cast yet"},409,h);const high=Number(totals.results[0].votes),leaders=totals.results.filter(x=>Number(x.votes)===high);if(leaders.length!==1)return out({error:"The highest vote is tied. Collect another vote before confirming.",tied_restaurant_ids:leaders.map(x=>x.restaurant_id),votes:high},409,h);const rid=leaders[0].restaurant_id,result=await env.DB.prepare("UPDATE dining_sessions SET status='confirmed',confirmed_restaurant_id=? WHERE id=? AND status='voting'").bind(rid,sid).run();if(result.meta.changes!==1)return out({error:"Dinner was confirmed by another request"},409,h);return out({ok:true,restaurant_id:rid,votes:high},200,h);}}return out({error:"Not found"},404,h);}};