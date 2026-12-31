const API_BASE = "https://girls-dining-club-api.krystaloyukling.workers.dev";
const $ = (selector) => document.querySelector(selector);
let activeSessionId = null;
let activeSession = null;
let selectedRestaurantIds = new Set();
let currentInviteLinks = [];

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tokenKey = id => "gdc:invite:" + id;
const currentToken = () => activeSessionId ? sessionStorage.getItem(tokenKey(activeSessionId)) : null;
const setFeedback = message => { $("#feedback").textContent = message; };
async function api(path, options={}) {
  const headers = {"Content-Type":"application/json", ...(options.headers||{})};
  const response = await fetch(API_BASE + path, {...options, headers});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "API request failed (" + response.status + ")");
  return data;
}
function inviteUrl(sessionId, token) {
  const u = new URL(location.href);
  u.search = "";
  u.searchParams.set("session", sessionId);
  u.hash = "invite=" + encodeURIComponent(token);
  return u.toString();
}
function singaporeUtc(date,time) {
  const [y,m,d]=date.split("-").map(Number),[h,min]=time.split(":").map(Number);
  return new Date(Date.UTC(y,m-1,d,h-8,min));
}
const icsStamp=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
const icsEscape=s=>String(s).replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");

async function loadSession(id) {
  activeSessionId = id;
  const token = currentToken();
  if (!token) throw new Error("This tab does not have a member invite. Open your personal invitation link.");
  const data = await api("/api/sessions/" + encodeURIComponent(id), {headers:{Authorization:"Bearer " + token}});
  activeSession = data;
  const s = data.session;
  $("#plan-title").textContent = s.title;
  $("#plan-meta").textContent = [s.dinner_date,s.dinner_time + " Singapore time",s.area,s.budget,s.cuisine].filter(Boolean).join(" · ");
  const confirmed = s.status === "confirmed";
  const list = data.restaurants || [];
  const winner = list.find(r => r.id === s.confirmed_restaurant_id);
  const totalVotes = list.reduce((sum,r)=>sum+Number(r.votes||0),0);
  const maxVotes = list.reduce((max,r)=>Math.max(max,Number(r.votes||0)),0);
  const leaders = list.filter(r=>maxVotes>0&&Number(r.votes||0)===maxVotes);
  const allVoted = totalVotes >= data.participants.length;
  const remainingVotes = Math.max(0,data.participants.length-totalVotes);
  $("#plan-status").textContent = confirmed ? ("Dinner confirmed ✓" + (winner ? " · " + winner.name : "")) : (list.length !== 3 ? "Choose three verified restaurants to open voting" : remainingVotes>0 ? ("Waiting for "+remainingVotes+" more vote"+(remainingVotes===1?"":"s")) : leaders.length>1 ? ("Voting tie · "+maxVotes+" votes each · change a vote to break the tie") : ("All votes are in · "+maxVotes+" vote"+(maxVotes===1?"":"s")+" for the current leader"));
  $("#plan-status").classList.toggle("confirmed", confirmed);
  $("#plan-status").classList.toggle("tied", !confirmed && leaders.length>1);
  $("#plan-status").classList.toggle("confirmed", confirmed);
  $("#session-vote-summary").textContent = list.length===3 ? (totalVotes+" of "+data.participants.length+" participant votes recorded") : "";
  const reservationArea=$("#reservation-followup");
  if(reservationArea){
    if(confirmed&&winner){
      const query=winner.name+" "+(winner.area||s.area||"Singapore")+" restaurant reservations book a table";
      const searchUrl="https://www.google.com/search?q="+encodeURIComponent(query);
      reservationArea.hidden=false;
      reservationArea.innerHTML='<div class="reservation-followup-copy"><b>Ready to book your table?</b><p>Find the restaurant’s reservation page, then enter your dinner date, time and group size.</p></div><a class="reservation-link" href="'+searchUrl+'" target="_blank" rel="noopener noreferrer">Find reservation link ↗</a>'+(winner.website_url?'<a class="reservation-website" href="'+escapeHtml(winner.website_url)+'" target="_blank" rel="noopener noreferrer">Restaurant website ↗</a>':"");
    }else{
      reservationArea.hidden=true;
      reservationArea.innerHTML="";
    }
  }
  $("#session-members").innerHTML = data.participants.map(p => '<span class="member-chip">'+escapeHtml(p.display_name)+(p.role==="organiser"?" · organiser":"")+'</span>').join("");
  $("#current-plan").hidden = false;
  $("#restaurant-list").innerHTML = list.length ? list.map(r =>
    '<article class="restaurant-card"><div><h3>'+escapeHtml(r.name)+'</h3><p>'+escapeHtml([r.area,r.cuisine,r.price_band].filter(Boolean).join(" · "))+'</p>' +
    (r.source_url?'<a class="source-link" href="'+escapeHtml(r.source_url)+'" target="_blank" rel="noopener">Verification source ↗</a>':"") +
    '</div><div class="vote-side"><span class="vote-count">'+Number(r.votes||0)+' votes</span><label><input type="radio" name="restaurant-choice" value="'+escapeHtml(r.id)+'" '+(r.my_vote===r.id?"checked":"")+(confirmed?" disabled":"")+'> '+(confirmed?"Voting closed":"Vote")+'</label>'+(data.participant.role==="organiser"&&!confirmed&&Number(r.votes||0)===maxVotes&&maxVotes>0&&leaders.length===1?'<span class="winner-label">Current leader</span>':(s.confirmed_restaurant_id===r.id?'<b class="winner-label">Chosen restaurant ✓</b>':""))+'</div></article>'
  ).join("") : '<p class="muted-copy">No shortlist has been set yet. The organiser can choose three verified venues below.</p>';
  const confirmButton=$("#confirm-highest-vote");
  if(confirmButton){
    confirmButton.hidden=!(data.participant.role==="organiser"&&!confirmed&&allVoted&&maxVotes>0&&leaders.length===1);
    confirmButton.disabled=!(allVoted&&maxVotes>0&&leaders.length===1);
    confirmButton.textContent=allVoted&&leaders.length===1&&maxVotes>0?"Confirm highest-voted restaurant · "+leaders[0].name:"Waiting for all votes and a clear leader";
    confirmButton.onclick=async()=>{
      if(!confirm("Confirm the highest-voted restaurant ("+leaders[0].name+")? Voting will close for everyone."))return;
      confirmButton.disabled=true;confirmButton.textContent="Confirming…";
      try{
        const result=await api("/api/sessions/"+encodeURIComponent(id)+"/confirm",{method:"POST",headers:{Authorization:"Bearer "+token},body:JSON.stringify({})});
        await loadSession(id);setFeedback("Highest-voted restaurant confirmed. Voting is now closed.");
      }catch(e){setFeedback(e.message);confirmButton.disabled=false;confirmButton.textContent="Confirm highest-voted restaurant";}
    };
  }
  $("#restaurant-list").querySelectorAll('input[name="restaurant-choice"]').forEach(input => input.addEventListener("change", async () => {
    try { await api("/api/sessions/"+encodeURIComponent(id)+"/votes",{method:"POST",headers:{Authorization:"Bearer "+token},body:JSON.stringify({restaurant_id:input.value})}); setFeedback("Your vote has been saved for everyone."); await loadSession(id); }
    catch(e) { setFeedback(e.message); }
  }));
  $("#export-ics").disabled = false;
  $("#copy-plan").disabled = false;
  $("#apply-shortlist").disabled = !(data.participant.role==="organiser" && selectedRestaurantIds.size===3 && !confirmed);
  return data;
}

async function searchRestaurants(event) {
  if(event) event.preventDefault();
  const d=new FormData($("#search-form"));
  const params=new URLSearchParams();
  for(const key of ["q","area","cuisine"]) if(String(d.get(key)||"").trim()) params.set(key,String(d.get(key)).trim());
  $("#discovery-results").innerHTML='<p class="muted-copy">Searching the verified directory…</p>';
  try {
    const data=await api("/api/restaurants?"+params.toString());
    renderRestaurants(data.restaurants||[]);
  } catch(e) { $("#discovery-results").innerHTML='<p class="error-text">'+escapeHtml(e.message)+'</p>'; }
}
function renderRestaurants(restaurants) {
  $("#discovery-results").innerHTML=restaurants.length?restaurants.map(r=>
    '<label class="discovery-card"><input type="checkbox" class="venue-select" value="'+escapeHtml(r.id)+'" '+(selectedRestaurantIds.has(r.id)?"checked":"")+'><span class="venue-info"><b>'+escapeHtml(r.name)+'</b><small>'+escapeHtml([r.area,r.cuisine,r.price_band].filter(Boolean).join(" · "))+'</small><small>Verified '+escapeHtml((r.last_verified_at||"").slice(0,10))+(r.source_url?' · <a href="'+escapeHtml(r.source_url)+'" target="_blank" rel="noopener">source ↗</a>':"")+'</small></span></label>'
  ).join(""):'<p class="muted-copy">No verified venues match yet. Add a restaurant below after checking its source.</p>';
  $("#discovery-results").querySelectorAll(".venue-select").forEach(c=>c.addEventListener("change",()=>{
    if(c.checked) { if(selectedRestaurantIds.size>=3){c.checked=false;return;} selectedRestaurantIds.add(c.value); }
    else selectedRestaurantIds.delete(c.value);
    $("#shortlist-count").textContent="Selected "+selectedRestaurantIds.size+" of 3 verified venues.";
    const isOrganiser=activeSession && activeSession.participant.role==="organiser";
    $("#apply-shortlist").disabled=!(isOrganiser && selectedRestaurantIds.size===3 && activeSession.session.status!=="confirmed");
  }));
  $("#shortlist-count").textContent="Selected "+selectedRestaurantIds.size+" of 3 verified venues.";
}

$("#session-form").addEventListener("submit", async event=>{
  event.preventDefault();
  const form=event.currentTarget;
  const d=new FormData(form);
  const names=String(d.get("members")||"").split(",").map(x=>x.trim()).filter(Boolean);
  try {
    if(!names.length) throw new Error("Add at least one participant name.");
    if(String(d.get("date")||"") < localDateString()) throw new Error("Choose today or a future date.");
    const submitButton=$("#create-session-button");submitButton.disabled=true;submitButton.textContent="Creating your dinner…";
    const data=await api("/api/sessions",{method:"POST",headers:{},body:JSON.stringify({title:d.get("title"),date:d.get("date"),time:d.get("time"),area:d.get("area"),budget:d.get("budget"),cuisine:d.get("cuisine"),members:names})});
    activeSessionId=data.session_id;
    sessionStorage.setItem(tokenKey(activeSessionId),data.invites[0].token);
    currentInviteLinks=data.invites.map(x=>({name:x.name,role:x.role,url:inviteUrl(activeSessionId,x.token)}));
    $("#invite-links").innerHTML=currentInviteLinks.map((x,i)=>'<div class="invite-row"><span><b>'+escapeHtml(x.name)+'</b><small>'+escapeHtml(x.role)+'</small></span><button type="button" class="copy-invite" data-index="'+i+'">Copy private link</button></div>').join("");
    $("#invite-area").hidden=false;
    $("#invite-links").querySelectorAll(".copy-invite").forEach(b=>b.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(currentInviteLinks[Number(b.dataset.index)].url);b.textContent="Copied ✓";}catch{b.textContent="Copy blocked";}}));
    await loadSession(activeSessionId);
    setFeedback("Dinner plan created. Copy each private invite link and send it only to that person."); $("#create-feedback").textContent="Your dinner plan is ready. Share each private invite link with the matching person.";
    $("#current-plan").scrollIntoView({behavior:"smooth",block:"start"});
    form.reset();
  } catch(e) { $("#create-feedback").textContent=e.message; } finally { const b=$("#create-session-button");b.disabled=false;b.textContent="Create dinner plan →"; }
});

$("#search-form").addEventListener("submit",searchRestaurants);
$("#restaurant-form").addEventListener("submit",async event=>{
  event.preventDefault();const form=event.currentTarget;const d=new FormData(form);
  try {
    const result=await api("/api/restaurants",{method:"POST",headers:{},body:JSON.stringify({name:d.get("name"),address:d.get("address"),area:d.get("area"),cuisine:d.get("cuisine"),price_band:d.get("price_band"),website_url:d.get("website_url"),source_url:d.get("source_url"),verification_status:d.get("verification_status")})});
    form.reset();setFeedback("Suggestion received. It will appear in search after verification.");await searchRestaurants();
  } catch(e) { alert(e.message); }
});
$("#apply-shortlist").addEventListener("click",async()=>{
  if(!activeSessionId||!currentToken()||selectedRestaurantIds.size!==3)return;
  try { await api("/api/sessions/"+encodeURIComponent(activeSessionId)+"/shortlist",{method:"POST",headers:{Authorization:"Bearer "+currentToken()},body:JSON.stringify({restaurant_ids:Array.from(selectedRestaurantIds)})});await loadSession(activeSessionId);setFeedback("The three verified venues are now open for group voting."); }
  catch(e){setFeedback(e.message);}
});
$("#refresh-plan").addEventListener("click",async()=>{try{await loadSession(activeSessionId);setFeedback("Votes refreshed.");}catch(e){setFeedback(e.message);}});
$("#export-ics").addEventListener("click",()=>{
  if(!activeSession)return;const s=activeSession.session,start=singaporeUtc(s.dinner_date,s.dinner_time),end=new Date(start.getTime()+7200000);
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Girls Dining Club//Singapore//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT","UID:"+crypto.randomUUID()+"@girls-dining-club","DTSTAMP:"+icsStamp(new Date()),"DTSTART:"+icsStamp(start),"DTEND:"+icsStamp(end),"SUMMARY:"+icsEscape(s.title),"DESCRIPTION:"+icsEscape("Girls' Dining Club dinner\nArea: "+s.area+"\nBudget: "+s.budget+"\nCuisine: "+s.cuisine),"LOCATION:"+icsEscape(s.area+", Singapore"),"END:VEVENT","END:VCALENDAR"];
  const blob=new Blob([lines.join("\r\n")+"\r\n"],{type:"text/calendar;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="girls-dining-club-"+s.dinner_date+".ics";a.click();URL.revokeObjectURL(url);
});
$("#copy-plan").addEventListener("click",async()=>{if(!activeSession)return;const s=activeSession.session;const t=[s.title,s.dinner_date+" at "+s.dinner_time+" (Singapore time)",s.area,"Budget: "+s.budget,"Cuisine: "+s.cuisine].join("\n");try{await navigator.clipboard.writeText(t);setFeedback("Dinner details copied.");}catch{setFeedback("Clipboard access was blocked.");}});
function localDateString(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
$("#session-form").elements.date.min=localDateString();
(async()=>{
  try { await api("/health");$("#api-status").textContent="Club API connected · shared data enabled";$("#api-status").classList.add("connected"); }
  catch(e) { $("#api-status").textContent="API unavailable: "+e.message;$("#api-status").classList.add("disconnected"); }
  const params=new URLSearchParams(location.search),fragment=new URLSearchParams(location.hash.slice(1)),id=params.get("session"),invite=fragment.get("invite");
  if(id&&invite){sessionStorage.setItem(tokenKey(id),invite);history.replaceState({},document.title,location.pathname+"?session="+encodeURIComponent(id));}
  if(id){try{await loadSession(id);}catch(e){setFeedback(e.message);$("#current-plan").hidden=false;}}
  await searchRestaurants();
})();