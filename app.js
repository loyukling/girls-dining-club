const API_BASE = "https://girls-dining-club-api.krystaloyukling.workers.dev";
const $ = (selector) => document.querySelector(selector);
let activeSessionId = null;
let activeSession = null;
let sharedJoinToken = null;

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
function joinUrl(sessionId, token) {
  const u = new URL(location.href);
  u.search = "";
  u.searchParams.set("session", sessionId);
  u.hash = "join=" + encodeURIComponent(token);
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
  if (!token) throw new Error("Enter your name in the join panel to access this shared dinner poll.");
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
  $("#plan-status").textContent = confirmed ? ("Dinner confirmed ✓" + (winner ? " · " + winner.name : "")) : (list.length !== 3 ? "Choose three nearby restaurants to open voting" : remainingVotes>0 ? ("Waiting for "+remainingVotes+" more vote"+(remainingVotes===1?"":"s")) : leaders.length>1 ? ("Voting tie · "+maxVotes+" votes each · change a vote to break the tie") : ("All votes are in · "+maxVotes+" vote"+(maxVotes===1?"":"s")+" for the current leader"));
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
    (r.source_url?'<a class="source-link" href="'+escapeHtml(r.source_url)+'" target="_blank" rel="noopener">Restaurant source ↗</a>':"") +
    '</div><div class="vote-side"><span class="vote-count">'+Number(r.votes||0)+' votes</span><label><input type="radio" name="restaurant-choice" value="'+escapeHtml(r.id)+'" '+(r.my_vote===r.id?"checked":"")+(confirmed?" disabled":"")+'> '+(confirmed?"Voting closed":"Vote")+'</label>'+(data.participant.role==="organiser"&&!confirmed&&Number(r.votes||0)===maxVotes&&maxVotes>0&&leaders.length===1?'<span class="winner-label">Current leader</span>':(s.confirmed_restaurant_id===r.id?'<b class="winner-label">Chosen restaurant ✓</b>':""))+'</div></article>'
  ).join("") : '<p class="muted-copy">No restaurant shortlist is available for this dinner yet.</p>';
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
  return data;
}

$("#session-form").addEventListener("submit", async event=>{
  event.preventDefault();
  const form=event.currentTarget;
  const d=new FormData(form);
  const organiserName=String(d.get("organiser")||"").trim();
  const submitButton=$("#create-session-button");
  try {
    if(!organiserName) throw new Error("Enter the organiser name.");
    if(!String(d.get("area")||"").trim()) throw new Error("Choose an MRT station so we can find nearby restaurants.");
    if(String(d.get("date")||"") < localDateString()) throw new Error("Choose today or a future date.");
    submitButton.disabled=true;submitButton.textContent="Finding nearby restaurants…";
    const station=String(d.get("area")).trim();
    const imported=await api("/api/discovery/import",{method:"POST",body:JSON.stringify({station,budget:String(d.get("budget")||"")})});
    const shortlist=(imported.restaurants||[]).slice(0,3);
    if(shortlist.length!==3) throw new Error("We found "+shortlist.length+" of 3 restaurants near "+station+". Try another MRT station or try again later.");
    submitButton.textContent="Creating your dinner…";
    const data=await api("/api/sessions",{method:"POST",body:JSON.stringify({title:d.get("title"),date:d.get("date"),time:d.get("time"),area:imported.station||station,budget:d.get("budget"),cuisine:"",members:[organiserName]})});
    activeSessionId=data.session_id;
    sessionStorage.setItem(tokenKey(activeSessionId),data.organiser.token);
    const sharedUrl=joinUrl(activeSessionId,data.join_token);
    $("#share-link").value=sharedUrl;
    $("#share-area").hidden=false;
    $("#join-area").hidden=true;
    await api("/api/sessions/"+encodeURIComponent(activeSessionId)+"/shortlist",{method:"POST",headers:{Authorization:"Bearer "+data.organiser.token},body:JSON.stringify({restaurant_ids:shortlist.map(r=>r.id)})});
    await loadSession(activeSessionId);
    $("#create-feedback").textContent="Your dinner poll is ready. Share the same voting link with everyone.";
    $("#current-plan").scrollIntoView({behavior:"smooth",block:"start"});
    form.reset();
  } catch(e) { $("#create-feedback").textContent=e.message; }
  finally { submitButton.disabled=false;submitButton.textContent="Create dinner plan →"; }
});


$("#join-form").addEventListener("submit",async event=>{event.preventDefault();const id=new URLSearchParams(location.search).get("session"),name=$("#join-name").value.trim();if(!id||!sharedJoinToken||!name)return;const button=$("#join-button");button.disabled=true;try{const joined=await api("/api/sessions/"+encodeURIComponent(id)+"/join",{method:"POST",body:JSON.stringify({display_name:name,join_token:sharedJoinToken})});sessionStorage.setItem(tokenKey(id),joined.token);sharedJoinToken=null;history.replaceState({},document.title,location.pathname+"?session="+encodeURIComponent(id));$("#join-area").hidden=true;await loadSession(id);setFeedback("You joined the dinner poll. Cast your vote below.");}catch(e){$("#join-feedback").textContent=e.message;}finally{button.disabled=false;}});
$("#copy-share-link").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#share-link").value);$("#copy-share-link").textContent="Copied ✓";}catch{$("#join-feedback").textContent="Clipboard access was blocked. Copy the link from the field above.";}});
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
  const params=new URLSearchParams(location.search),fragment=new URLSearchParams(location.hash.slice(1)),id=params.get("session"),invite=fragment.get("invite"),join=fragment.get("join");
  if(id&&invite){sessionStorage.setItem(tokenKey(id),invite);history.replaceState({},document.title,location.pathname+"?session="+encodeURIComponent(id));}
  if(id&&join&&!sessionStorage.getItem(tokenKey(id))){sharedJoinToken=join;$("#join-area").hidden=false;$("#current-plan").hidden=false;$("#join-feedback").textContent="Enter your name to join this dinner poll.";}
  if(id){try{await loadSession(id);}catch(e){setFeedback(e.message);$("#current-plan").hidden=false;}}
})();