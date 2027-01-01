import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../worker.js";

const origin = "https://loyukling.github.io";
const osmElements = [
  {type:"node",id:810001,lat:1.3001,lon:103.8562,tags:{amenity:"restaurant",name:"Test Bistro A",cuisine:"italian","price_range":"S$18-25",website:"https://example.com/a"}},
  {type:"node",id:810002,lat:1.3002,lon:103.8564,tags:{amenity:"restaurant",name:"Test Bistro B",cuisine:"italian","price_range":"S$20-30"}},
  {type:"node",id:810003,lat:1.3003,lon:103.8565,tags:{amenity:"restaurant",name:"Test Bistro C",cuisine:"italian"}},
  {type:"node",id:810004,lat:1.3004,lon:103.8566,tags:{amenity:"restaurant",name:"Over Budget","price_range":"S$80-90"}},
  {type:"node",id:810005,lat:1.3005,lon:103.8567,tags:{amenity:"restaurant",name:"Test Bistro D"}},
  {type:"node",id:810006,lat:1.3006,lon:103.8568,tags:{amenity:"restaurant",name:"Test Bistro E"}}
];

class FakeStatement {
  constructor(db, sql) { this.db=db; this.sql=sql; this.params=[]; }
  bind(...params) { this.params=params; return this; }
  async run() {
    const p=this.params,s=this.sql;
    if(s.startsWith("INSERT INTO dining_sessions")) {
      this.db.sessions.set(p[0],{id:p[0],title:p[1],dinner_date:p[2],dinner_time:p[3],area:p[4],budget:p[5],cuisine:p[6],join_token_hash:p[7]||null,status:"voting"});
      return {meta:{changes:1}};
    }
    if(s.startsWith("INSERT INTO participants")) {
      this.db.participants.push({id:p[0],session_id:p[1],display_name:p[2],token_hash:p[3],role:p[4]});
      return {meta:{changes:1}};
    }
    if(s.startsWith("INSERT INTO restaurants")) {
      const prior=this.db.restaurants.get(p[0]);
      this.db.restaurants.set(p[0],{
        id:p[0],name:p[1],address:p[2],area:p[3],cuisine:p[4],price_band:p[5],website_url:p[6],source_url:p[7],
        verification_status:prior?.verification_status==="verified"?"verified":p[8],last_verified_at:prior?.verification_status==="verified"?prior.last_verified_at:p[9],notes:p[10]
      });
      return {meta:{changes:1}};
    }
    if(s.startsWith("DELETE FROM session_restaurants")) {
      this.db.sessionRestaurants=this.db.sessionRestaurants.filter(x=>x.session_id!==p[0]);
      return {meta:{changes:1}};
    }
    if(s.startsWith("INSERT INTO session_restaurants")) {
      this.db.sessionRestaurants.push({session_id:p[0],restaurant_id:p[1],position:p[2]});
      return {meta:{changes:1}};
    }
    if(s.startsWith("INSERT INTO votes")) {
      this.db.votes.set(p[0]+":"+p[1],{session_id:p[0],participant_id:p[1],restaurant_id:p[2]});
      return {meta:{changes:1}};
    }
    if(s.startsWith("UPDATE dining_sessions SET status='confirmed'")) {
      const session=this.db.sessions.get(p[1]);
      if(!session||session.status!=="voting")return {meta:{changes:0}};
      session.status="confirmed";session.confirmed_restaurant_id=p[0];
      return {meta:{changes:1}};
    }
    throw new Error("Unexpected SQL run: "+s);
  }
  async first() {
    const p=this.params,s=this.sql;
    if(s.startsWith("SELECT id,display_name,role FROM participants")) {
      const row=this.db.participants.find(x=>x.session_id===p[0]&&x.token_hash===p[1]);
      return row?{id:row.id,display_name:row.display_name,role:row.role}:null;
    }
    if(s.startsWith("SELECT status,join_token_hash FROM dining_sessions")) {
      const row=this.db.sessions.get(p[0]);return row?{status:row.status,join_token_hash:row.join_token_hash}:null;
    }
    if(s.startsWith("SELECT status FROM dining_sessions")) {
      const row=this.db.sessions.get(p[0]);return row?{status:row.status}:null;
    }
    if(s.startsWith("SELECT COUNT(*) AS total FROM participants")) {
      return {total:this.db.participants.filter(x=>x.session_id===p[0]).length};
    }
    if(s.startsWith("SELECT COUNT(*) AS total FROM votes")) {
      return {total:[...this.db.votes.values()].filter(x=>x.session_id===p[0]).length};
    }
    if(s.startsWith("SELECT 1 AS ok FROM session_restaurants")) {
      return this.db.sessionRestaurants.some(x=>x.session_id===p[0]&&x.restaurant_id===p[1])?{ok:1}:null;
    }
    throw new Error("Unexpected SQL first: "+s);
  }
  async all() {
    const p=this.params,s=this.sql;
    if(s.startsWith("SELECT id FROM restaurants")) {
      return {results:p.filter(id=>{
        const r=this.db.restaurants.get(id);
        return r&&(r.verification_status==="verified"||(r.verification_status==="needs_verification"&&r.source_url.startsWith("https://www.openstreetmap.org/")));
      }).map(id=>({id}))};
    }
    if(s.startsWith("SELECT id,name,address,area,cuisine,price_band,website_url,source_url,verification_status FROM restaurants")) {
      return {results:[...this.db.restaurants.values()].filter(x=>x.verification_status==="verified").map(x=>({...x}))};
    }
    if(s.startsWith("SELECT sr.restaurant_id,COUNT(v.participant_id) AS votes")) {
      const sid=p[0];
      return {results:this.db.sessionRestaurants.filter(x=>x.session_id===sid).map(x=>({
        restaurant_id:x.restaurant_id,
        votes:[...this.db.votes.values()].filter(v=>v.session_id===sid&&v.restaurant_id===x.restaurant_id).length
      })).sort((a,b)=>b.votes-a.votes)};
    }
    throw new Error("Unexpected SQL all: "+s);
  }
}
class FakeDB {
  constructor(){this.sessions=new Map();this.participants=[];this.restaurants=new Map();this.sessionRestaurants=[];this.votes=new Map();}
  prepare(sql){return new FakeStatement(this,sql);}
  async batch(statements){const results=[];for(const statement of statements)results.push(await statement.run());return results;}
}
function setup(overpassStatus=200,elements=osmElements) {
  const db=new FakeDB(),cache=new Map(),upstreamQueries=[];let upstreamCalls=0;
  globalThis.caches={default:{
    async match(request){const value=cache.get(request.url);return value?value.clone():undefined;},
    async put(request,response){cache.set(request.url,response.clone());}
  }};
  globalThis.fetch=async (url,options={})=>{
    if(String(url).includes("overpass")){
      upstreamCalls++;upstreamQueries.push(String(options.body||""));
      if(overpassStatus!==200)return new Response("busy",{status:overpassStatus});
      return new Response(JSON.stringify({elements}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    throw new Error("Unexpected network request: "+url);
  };
  const env={ALLOWED_ORIGIN:origin,DB:db};
  const call=async(path,method="GET",payload=null,token=null)=>{
    const headers={Origin:origin};
    if(payload!==null)headers["Content-Type"]="application/json";
    if(token)headers.Authorization="Bearer "+token;
    const req=new Request("https://worker.test"+path,{method,headers,body:payload===null?undefined:JSON.stringify(payload)});
    return worker.fetch(req,env);
  };
  return {db,call,getUpstreamCalls:()=>upstreamCalls,getQueries:()=>upstreamQueries.slice()};
}

test("MRT discovery returns restaurant candidates for a three-option shortlist and caches the GET result",async()=>{
  const ctx=setup();
  const first=await ctx.call("/api/discovery/restaurants?station=Bugis");
  assert.equal(first.status,200);
  const data=await first.json();
  assert.ok([1500,3000,5000].includes(data.radius_m));
  assert.ok(data.restaurants.length>=3);
  assert.ok(data.attribution.includes("OpenStreetMap contributors"));
  assert.ok(data.restaurants.every(x=>x.source_url.startsWith("https://www.openstreetmap.org/")));
  const second=await ctx.call("/api/discovery/restaurants?station=Bugis");
  assert.equal(second.status,200);
  assert.equal(second.headers.get("X-Discovery-Cache"),"HIT");
  assert.equal(ctx.getUpstreamCalls(),1);
});

test("three-option import supplements short OSM results with verified D1 entries",async()=>{
  const ctx=setup(200,osmElements.slice(0,2));
  ctx.db.restaurants.set("d1-bugis-1",{id:"d1-bugis-1",name:"Verified Bugis Restaurant",address:"Bugis",area:"Bugis",cuisine:"local",price_band:"S$25",website_url:"https://example.com/verified",source_url:"https://example.com/source",verification_status:"verified"});
  const response=await ctx.call("/api/discovery/import","POST",{station:"Bugis",budget:"Under $30"});
  assert.equal(response.status,201);
  const data=await response.json();
  assert.equal(data.restaurants.length,3);
  assert.ok(data.restaurants.some(x=>x.id==="d1-bugis-1"));
  assert.equal(ctx.db.restaurants.get("d1-bugis-1").verification_status,"verified");
});

test("D1 fallback can supplement from a nearby MRT station within five kilometres",async()=>{
  const ctx=setup(503,[]);
  ctx.db.restaurants.set("d1-kallang-1",{id:"d1-kallang-1",name:"Kallang Verified Restaurant",address:"Kallang",area:"Kallang",cuisine:"local",price_band:"S$25",website_url:"https://example.com/kallang",source_url:"https://example.com/source",verification_status:"verified"});
  ctx.db.restaurants.set("d1-far-1",{id:"d1-far-1",name:"Far Verified Restaurant",address:"Jurong",area:"Jurong East",cuisine:"local",price_band:"S$20",website_url:"",source_url:"https://example.com/far",verification_status:"verified"});
  const response=await ctx.call("/api/discovery/import","POST",{station:"Boon Keng",budget:"Under $30"});
  assert.equal(response.status,422,"Only one nearby D1 venue must not be presented as three");
  const data=await response.json();
  assert.equal(data.found,1);
  assert.equal(data.required,3);
});

test("discovery rejects unknown stations and handles Overpass rate limits",async()=>{
  const invalid=setup();
  const bad=await invalid.call("/api/discovery/restaurants?station=NotAStation");
  assert.equal(bad.status,400);
  assert.equal(invalid.getUpstreamCalls(),0);
  const limited=setup(429);
  const response=await limited.call("/api/discovery/restaurants?station=Bugis");
  assert.equal(response.status,503,"All configured Overpass endpoints unavailable should return a graceful 503");
  assert.match((await response.json()).error,/temporarily unavailable|busy/i);
});

test("OSM import stays needs_verification and the existing shortlist-vote-confirm flow still works",async()=>{
  const ctx=setup();
  const importedResponse=await ctx.call("/api/discovery/import","POST",{station:"Bugis",cuisine:"",budget:"Under $30"});
  assert.equal(importedResponse.status,201);
  const imported=await importedResponse.json();
  assert.equal(imported.restaurants.length,3);
  assert.ok(imported.restaurants.every(x=>x.verification_status==="needs_verification"));
  const ids=imported.restaurants.map(x=>x.id);
  assert.ok(ctx.db.restaurants.get(ids[0]).verification_status==="needs_verification");
  assert.ok(!ids.some(id=>ctx.db.restaurants.get(id).name==="Over Budget"));

  const createdResponse=await ctx.call("/api/sessions","POST",{
    title:"Automated voting regression",date:"2027-01-15",time:"19:00",area:"Bugis",budget:"Under $30",cuisine:"",members:["Organiser","Member"]
  });
  assert.equal(createdResponse.status,201);
  const created=await createdResponse.json();
  const organiser=created.organiser;
  const joinedResponse=await ctx.call("/api/sessions/"+created.session_id+"/join","POST",{display_name:"Member",join_token:created.join_token});
  assert.equal(joinedResponse.status,201);
  const member=(await joinedResponse.json()).token;
  const shortlistResponse=await ctx.call("/api/sessions/"+created.session_id+"/shortlist","POST",{restaurant_ids:ids},organiser.token);
  assert.equal(shortlistResponse.status,200,"Three OSM needs_verification records must be allowed into the shortlist");

  const firstVote=await ctx.call("/api/sessions/"+created.session_id+"/votes","POST",{restaurant_id:ids[0]},organiser.token);
  const secondVote=await ctx.call("/api/sessions/"+created.session_id+"/votes","POST",{restaurant_id:ids[1]},member);
  assert.equal(firstVote.status,200);
  assert.equal(secondVote.status,200);

  const tied=await ctx.call("/api/sessions/"+created.session_id+"/confirm","POST",{},organiser.token);
  assert.equal(tied.status,409,"A tied vote must not be confirmed");

  const changedVote=await ctx.call("/api/sessions/"+created.session_id+"/votes","POST",{restaurant_id:ids[0]},member);
  assert.equal(changedVote.status,200);
  const confirmed=await ctx.call("/api/sessions/"+created.session_id+"/confirm","POST",{},organiser.token);
  assert.equal(confirmed.status,200);
  assert.equal((await confirmed.json()).restaurant_id,ids[0]);
});

test("one shared join token creates separate participant credentials without exposing organiser permissions",async()=>{
  const ctx=setup();
  const createdResponse=await ctx.call("/api/sessions","POST",{title:"Shared link test",date:"2027-01-20",time:"19:00",area:"Bugis",budget:"Under $30",cuisine:"",members:["Organiser"]});
  assert.equal(createdResponse.status,201);
  const created=await createdResponse.json();
  assert.ok(created.join_token);
  assert.ok(created.organiser.token);
  assert.notEqual(created.join_token,created.organiser.token);
  const first=await ctx.call("/api/sessions/"+created.session_id+"/join","POST",{display_name:"Friend A",join_token:created.join_token});
  const second=await ctx.call("/api/sessions/"+created.session_id+"/join","POST",{display_name:"Friend B",join_token:created.join_token});
  assert.equal(first.status,201);
  assert.equal(second.status,201);
  const a=await first.json(),b=await second.json();
  assert.notEqual(a.token,b.token);
  const cannotConfirm=await ctx.call("/api/sessions/"+created.session_id+"/confirm","POST",{},a.token);
  assert.equal(cannotConfirm.status,403);
  const bad=await ctx.call("/api/sessions/"+created.session_id+"/join","POST",{display_name:"Intruder",join_token:"wrong-token"});
  assert.equal(bad.status,403);
});

test("every MRT station offered by the website has a coordinate",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const source=readFileSync(new URL("../worker.js",import.meta.url),"utf8");
  const datalist=html.split('<datalist id="mrt-stations">')[1].split("</datalist>")[0];
  const uiStations=[...datalist.matchAll(/<option value="([^"]+)">/g)].map(x=>x[1]).sort();
  const block=source.match(/const STATIONS=\{([\s\S]*?)\n\};/);
  assert.ok(block,"MRT station coordinate catalogue missing");
  const coordinateStations=[...block[1].matchAll(/"([^"]+)":\[/g)].map(x=>x[1]).sort();
  assert.deepEqual(coordinateStations,uiStations,"Website MRT options and Worker coordinates must stay in sync");
});


test("all website MRT stations have valid coordinates and generate correct Overpass queries",async()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const source=readFileSync(new URL("../worker.js",import.meta.url),"utf8");
  const datalist=html.split('<datalist id="mrt-stations">')[1].split("</datalist>")[0];
  const stations=[...datalist.matchAll(/<option value="([^"]+)">/g)].map(x=>x[1]);
  const block=source.match(/const STATIONS=\{([\s\S]*?)\n\};/);
  assert.ok(block,"MRT station coordinate catalogue missing");
  const coordinates=Object.fromEntries([...block[1].matchAll(/"([^"]+)":\[([0-9.]+),([0-9.]+)\]/g)].map(x=>[x[1],[Number(x[2]),Number(x[3])]]));
  assert.equal(Object.keys(coordinates).length,stations.length,"UI and Worker station lists must match");
  for(const station of stations){
    const point=coordinates[station];
    assert.ok(point,"Missing coordinates for "+station);
    assert.ok(point[0]>=1.15&&point[0]<=1.5,"Invalid latitude for "+station);
    assert.ok(point[1]>=103.6&&point[1]<=104.1,"Invalid longitude for "+station);
    const ctx=setup();
    const response=await ctx.call("/api/discovery/restaurants?station="+encodeURIComponent(station));
    assert.equal(response.status,200,"Station rejected: "+station);
    const query=decodeURIComponent(ctx.getQueries()[0].replace(/^data=/,""));
    assert.ok(query.includes("around:1500,"),"Initial radius missing for "+station);
    assert.ok(query.includes(point[0]+","+point[1]),"Incorrect coordinates in query for "+station);
  }
});


test("all operational MRT stations support OSM import and verified D1 fallback",async()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const datalist=html.split('<datalist id="mrt-stations">')[1].split("</datalist>")[0];
  const stations=[...datalist.matchAll(/<option value="([^"]+)">/g)].map(x=>x[1]);
  assert.equal(stations.length,149,"Expected all 149 operational MRT stations (LRT excluded)");
  assert.equal(new Set(stations).size,stations.length,"MRT selector must not contain duplicate station names");
  for(const station of stations){
    const ctx=setup(200,[]);
    for(let i=1;i<=3;i++){
      const id="fallback-"+station.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-"+i;
      ctx.db.restaurants.set(id,{id,name:station+" Verified Restaurant "+i,address:"Singapore",area:station,cuisine:"local",price_band:"S$20",website_url:"",source_url:"https://example.com/"+id,verification_status:"verified"});
    }
    const response=await ctx.call("/api/discovery/import","POST",{station,budget:"Under $30"});
    assert.equal(response.status,201,"Import failed for "+station);
    const data=await response.json();
    assert.equal(data.station,station,"Canonical station mismatch for "+station);
    assert.equal(data.restaurants.length,3,"Expected exactly three fallback restaurants for "+station);
    assert.ok(data.restaurants.every(x=>x.area===station),"Fallback area mismatch for "+station);
  }
});

test("search radius expands from 1.5 km to 3 km to 5 km",async()=>{
  const ctx=setup();
  const radii=[];
  globalThis.fetch=async(url,options={})=>{
    if(String(url).includes("overpass")){
      const query=decodeURIComponent(String(options.body||"").replace(/^data=/,""));
      radii.push(Number(query.match(/around:(\d+),/)?.[1]));
      const count=radii.length===1?0:radii.length===2?1:3;
      return new Response(JSON.stringify({elements:osmElements.slice(0,count)}),{status:200});
    }
    throw new Error("Unexpected network request: "+url);
  };
  const response=await ctx.call("/api/discovery/restaurants?station=Bugis");
  assert.equal(response.status,200);
  assert.deepEqual(radii,[1500,3000,5000]);
});

test("cuisine filters are applied to OSM and verified D1 fallback candidates",async()=>{
  const mixed=[
    {type:"node",id:820001,lat:1.3001,lon:103.8562,tags:{amenity:"restaurant",name:"Italian One",cuisine:"italian"}},
    {type:"node",id:820002,lat:1.3002,lon:103.8563,tags:{amenity:"restaurant",name:"Japanese One",cuisine:"japanese"}},
    {type:"node",id:820003,lat:1.3003,lon:103.8564,tags:{amenity:"restaurant",name:"Italian Two",cuisine:"italian"}},
    {type:"node",id:820004,lat:1.3004,lon:103.8565,tags:{amenity:"restaurant",name:"Italian Three",cuisine:"italian"}}
  ];
  const ctx=setup(200,mixed);
  const response=await ctx.call("/api/discovery/import","POST",{station:"Bugis",budget:"Under $30",cuisine:"italian"});
  assert.equal(response.status,201);
  const data=await response.json();
  assert.equal(data.restaurants.length,3);
  assert.ok(data.restaurants.every(x=>x.cuisine.toLowerCase().split(/[;,]/).includes("italian")));
});

test("D1 fallback keeps the actual mapped MRT area for nearby venues",async()=>{
  const ctx=setup(503,[]);
  for(const [id,name,area] of [
    ["d1-kallang-1","Kallang One","Kallang"],
    ["d1-kallang-2","Kallang Two","Kallang"],
    ["d1-lavender-1","Lavender One","Lavender"]
  ])ctx.db.restaurants.set(id,{id,name,address:area,area,cuisine:"local",price_band:"S$20",website_url:"",source_url:"https://example.com/"+id,verification_status:"verified"});
  const response=await ctx.call("/api/discovery/import","POST",{station:"Boon Keng",budget:"Under $30"});
  assert.equal(response.status,201);
  const data=await response.json();
  assert.equal(data.restaurants.length,3);
  assert.deepEqual(data.restaurants.map(x=>x.area).sort(),["Kallang","Kallang","Lavender"]);
});

test("budget ranking prefers in-budget and unknown-price options over expensive options",async()=>{
  const ctx=setup(200,osmElements);
  const response=await ctx.call("/api/discovery/import","POST",{station:"Bugis",budget:"Under $30"});
  assert.equal(response.status,201);
  const data=await response.json();
  assert.equal(data.restaurants.length,3);
  assert.ok(!data.restaurants.some(x=>x.name==="Over Budget"));
});
