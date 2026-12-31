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
"Tampines":[1.35422055,103.94408992],"Tanjong Pagar":[1.27663115,103.84601319],"Telok Ayer":[1.28228049,103.84832342],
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
 return [...within,...unknown,...above].slice(0,5);
};
const osmDistance=(a,b)=>{const rad=x=>x*Math.PI/180,R=6371000,dLat=rad(b[0]-a[0]),dLon=rad(b[1]-a[1]),v=Math.sin(dLat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(v));};
const buildOverpassQuery=(lat,lon)=>'[out:json][timeout:15];nwr(around:1500,'+lat+','+lon+')["amenity"="restaurant"];out center tags 100;';
const normalizeOsm=(el,point,station)=>{
 const t=el.tags||{},lat=Number(el.lat??el.center?.lat),lon=Number(el.lon??el.center?.lon),type=el.type;
 if(!t.name||!Number.isFinite(lat)||!Number.isFinite(lon)||!["node","way","relation"].includes(type)||!el.id)return null;
 const address=[t["addr:housenumber"],t["addr:street"],t["addr:unit"],t["addr:postcode"]].filter(Boolean).join(" ");
 const price=explicitSgdPrice(t);
 return {osm_type:type,osm_id:Number(el.id),name:clean(t.name,120),address:clean(address,200),area:station,cuisine:clean(t.cuisine,80),website_url:safeWebsite(t.website||t["contact:website"]),opening_hours:clean(t.opening_hours,120),price_band:price?.label||"",price_value:price?.value??null,distance_m:Math.round(osmDistance(point,[lat,lon])),source_url:"https://www.openstreetmap.org/"+type+"/"+el.id};
};
async function discoverOsm(station,origin){
 const point=STATIONS[station];if(!point)return {error:"Choose a supported Singapore MRT station.",status:400};
 const key=new Request(origin+"/__osm-cache/"+encodeURIComponent(station.toLowerCase()));
 try{const cached=await caches.default.match(key);if(cached){const cachedData=await cached.clone().json();return {response:cached,hit:true,items:cachedData.restaurants||[],radius_m:cachedData.radius_m||1500};}}catch{}
 let lastItems=[],usedRadius=1500;
 for(const radius of [1500,3000,5000]){
  usedRadius=radius;
  let upstream;
  try{upstream=await fetch("https://overpass.private.coffee/api/interpreter",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8","User-Agent":"GirlsDiningClub/1.0 (Singapore community dining poll)"},body:"data="+encodeURIComponent(buildOverpassQuery(point[0],point[1],radius)),signal:AbortSignal.timeout(18000)});}
  catch{return {error:"OpenStreetMap is temporarily unavailable. Please try again shortly; no restaurants were imported.",status:503};}
  if(!upstream.ok)return {error:upstream.status===429?"OpenStreetMap is busy (rate limited). Please wait a moment and try again.":"OpenStreetMap is temporarily unavailable. Please try again later.",status:upstream.status===429?429:503};
  let payload;try{payload=await upstream.json();}catch{return {error:"OpenStreetMap returned an unreadable response. Please try again later.",status:502};}
  const seen=new Set(),items=[];
  for(const el of payload.elements||[]){
   const item=normalizeOsm(el,point,station);if(!item)continue;
   const id=item.osm_type+":"+item.osm_id;if(seen.has(id))continue;seen.add(id);items.push(item);
  }
  items.sort((a,b)=>a.distance_m-b.distance_m||a.name.localeCompare(b.name));
  lastItems=items;
  if(items.length>=5)break;
 }
 const response=new Response(JSON.stringify({restaurants:lastItems.slice(0,60),station,radius_m:usedRadius,attribution:OSM_ATTRIBUTION,source:"OpenStreetMap"}),{headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=300, s-maxage=14400"}});
 try{await caches.default.put(key,response.clone());}catch{}
 return {response,hit:false,items:lastItems,radius_m:usedRadius};
};