const API=window.SMART_MANDI_API||(window.location.hostname==='localhost'||window.location.hostname==='127.0.0.1'?'http://localhost:3000/api':'https://smart-mandi-xbaz.onrender.com/api');
const STEPS=['registered','slot_assigned','arrived','verified','graded','weighed','accepted','payment_processing','paid'];
const LABELS={registered:'Registered',slot_assigned:'Slot assigned',arrived:'Arrived at centre',verified:'Crop verified',graded:'Quality graded',weighed:'Weighed',accepted:'Accepted',payment_processing:'Payment processing',paid:'Paid'};
const CROP=['Onion','Soybean','Cotton','Jowar','Tur (Arhar)','Sugarcane'];
const $=id=>document.getElementById(id), today=new Date().toISOString().slice(0,10);
let centers=[],queue=[],audit=[],booking=JSON.parse(localStorage.getItem('smartMandiBooking')||'null'),selectedCenter=null;

const api=(path,opt={})=>fetch(API+path,{headers:{'Content-Type':'application/json',...(opt.headers||{})},...opt}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||`Request failed (${r.status})`);return d});
const capacity=c=>c.bookable??Math.floor((c.stations*c.operating_minutes/c.avg_min_per_farmer)*.85);
const pct=c=>Math.min(100,Math.round((c.booked||0)/Math.max(1,capacity(c))*100));
const dateText=d=>new Date(d+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'long'});
const show=(id,on=true)=>$(id).classList.toggle('hidden',!on);

function init(){
  $('fCrop').innerHTML=CROP.map(x=>`<option>${x}</option>`).join('');
  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>switchView(t.dataset.role));
  $('checkBtn').onclick=checkAvailability;
  $('newBookingBtn').onclick=resetBooking;
  $('offlineBtn').onclick=()=>{$('offlineBanner').classList.toggle('hidden');$('offlineBtn').textContent=$('offlineBanner').classList.contains('hidden')?'Simulate offline':'Back online'};
  document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>setLanguage(b.dataset.lang));
  $('zoomOut').onclick=()=>document.documentElement.style.fontSize='14px';$('zoomReset').onclick=()=>document.documentElement.style.fontSize='16px';$('zoomIn').onclick=()=>document.documentElement.style.fontSize='18px';
  document.querySelectorAll('[data-modal]').forEach(a=>a.onclick=e=>{e.preventDefault();openModal(a.dataset.modal)});$('closeModal').onclick=closeModal;$('modal').onclick=e=>{if(e.target.id==='modal')closeModal()};
  load();
}
async function load(){try{centers=await api('/centers');fillCenters();if(booking){show('regPanel',false);show('statusPanel',true);}await refreshAll();if(booking)await refreshBooking();}catch(e){$('recoBox').innerHTML=`<div class="warning">Backend not connected. Start <b>npm start</b> inside smart-mandi-api.</div>`}}
function fillCenters(){
  $('fCenter').innerHTML=centers.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  $('officerCenter').innerHTML=centers.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  $('officerCenter').onchange=loadOfficer;
}
function switchView(role){document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));$(`view-${role}`).classList.remove('hidden');document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.role===role));if(role==='officer')loadOfficer();if(role==='admin')renderAdmin();}
async function refreshAll(){await Promise.all([loadQueue(),loadAudit(),loadOfficer()]);renderAdmin()}
async function loadQueue(){const id=Number($('officerCenter').value||1);queue=await api(`/centers/${id}/queue?date=${today}`);renderOfficerQueue()}
async function loadAudit(){audit=await api('/bookings/audit-log');renderAdmin()}
async function loadOfficer(){const id=Number($('officerCenter').value||1),c=centers.find(x=>x.id===id);if(!c)return;const fresh=await api('/centers');centers=fresh;const center=centers.find(x=>x.id===id);const p=pct(center);$('officerBar').style.width=p+'%';$('officerBarLabel').textContent=`${center.booked||0}/${capacity(center)} bookable loads · ${p}% utilized`;await loadQueue()}
function renderOfficerQueue(){
  const html=queue.length?queue.map((q,i)=>{const next=STEPS[STEPS.indexOf(q.status)+1],need=['verified','weighed'].includes(next),ready=q._photo;return `<div class="queue-row ${i===0?'next':''}"><div><b>${q.token}</b> <span class="badge">${q.is_walk_in?'Walk-in':'Booked'}</span><div class="muted">${q.farmer_name||'Farmer'} · ${q.crop} · ${q.quantity} q · ${LABELS[q.status]||q.status}</div></div><div class="queue-actions">${need?`<span class="photo ${ready?'ready':''}" data-photo="${i}">${ready?'✓ Evidence captured':'⚠ Capture evidence'}</span>`:''}<button class="btn small" data-advance="${i}" ${i?'disabled':''}>${next?'Advance →':'Complete'}</button></div></div>`}).join(''):'<p class="muted">No active farmers in this centre queue.</p>';
  $('officerQueue').innerHTML=html;
  $('officerQueue').querySelectorAll('[data-photo]').forEach(x=>x.onclick=()=>{queue[Number(x.dataset.photo)]._photo=true;renderOfficerQueue()});
  $('officerQueue').querySelectorAll('[data-advance]').forEach(x=>x.onclick=()=>advance(Number(x.dataset.advance)));
}
async function advance(i){const q=queue[i],next=STEPS[STEPS.indexOf(q.status)+1];if(!q||!next)return;if(['verified','weighed'].includes(next)&&!q._photo)return alert('Capture evidence first.');try{await api(`/bookings/${q.id}/status`,{method:'PATCH',body:JSON.stringify({status:next,officer:'Rajesh B. Patil',...(q._photo?{photo_url:'demo://evidence'}:{})})});await refreshAll();if(booking?.token===q.token)await refreshBooking();}catch(e){alert(e.message)}}

async function checkAvailability(){
  const name=$('fName').value.trim(),mobile=$('fMobile').value.trim(),village=$('fVillage').value.trim(),qty=Number($('fQty').value),centerId=Number($('fCenter').value),crop=$('fCrop').value;
  if(!name||!/^[0-9]{10}$/.test(mobile)||!village||!qty)return $('recoBox').innerHTML='<div class="warning">Please enter name, valid 10-digit mobile, village and quantity.</div>';
  $('checkBtn').disabled=true;$('recoBox').innerHTML='<div class="reco">Checking centre capacity…</div>';
  try{const r=await api('/bookings/recommend',{method:'POST',body:JSON.stringify({center_id:centerId,date:today,quantity:qty})});selectedCenter=r.center;$('recoBox').innerHTML=r.available?recommendCard(r,centerId,crop,qty):alternateCard(r,centerId,crop,qty)}catch(e){$('recoBox').innerHTML=`<div class="warning">${e.message}</div>`}finally{$('checkBtn').disabled=false}
}
function recommendCard(r,id,crop,qty){return `<div class="reco"><strong>✓ Slot available at ${r.center.name}</strong><p>Capacity remaining: ${r.remaining} · Suggested arrival: <b>${r.slot_time}</b> · ${dateText(today)}</p><div class="reco-actions"><button class="btn small" onclick="confirmBooking(${id},'${crop}',${qty})">Confirm &amp; Generate Token</button></div></div>`}
function alternateCard(r,id,crop,qty){const a=r.recommended;if(!a)return `<div class="warning"><b>${r.requested.center.name}</b> cannot fit ${qty} quintals today. No alternate centre has enough capacity.</div>`;return `<div class="warning"><b>${r.requested.center.name}</b> cannot fit ${qty} quintals today.</div><div class="reco"><strong>Recommended alternate: ${a.center.name}</strong><p>Remaining capacity: ${a.remaining} · Suggested arrival: ${a.slot_time||'Next available slot'}</p><button class="btn small" onclick="confirmBooking(${a.center.id},'${crop}',${qty})">Book at ${a.center.name}</button></div>`}
async function confirmBooking(centerId,crop,qty){
  try{const farmer=await api('/farmers',{method:'POST',body:JSON.stringify({name:$('fName').value.trim(),mobile:$('fMobile').value.trim(),village:$('fVillage').value.trim()})});const b=await api('/bookings',{method:'POST',body:JSON.stringify({farmer_id:farmer.id,center_id:centerId,crop,quantity:qty,date:today,is_walk_in:false})});booking=b;localStorage.setItem('smartMandiBooking',JSON.stringify(b));show('regPanel',false);show('statusPanel',true);await refreshBooking();await refreshAll();}catch(e){$('recoBox').innerHTML=`<div class="warning">${e.message}</div>`}}
async function refreshBooking(){if(!booking)return;try{booking=await api(`/bookings/token/${encodeURIComponent(booking.token)}`);localStorage.setItem('smartMandiBooking',JSON.stringify(booking));renderBooking()}catch(e){localStorage.removeItem('smartMandiBooking');booking=null}}
function renderBooking(){const idx=STEPS.indexOf(booking.status);$('tokenCode').textContent=booking.token;$('tokenMeta').textContent=`${booking.center?.name||selectedCenter?.name||''} · ${dateText(booking.booking_date)} · ${booking.slot_time||'Walk-in'}`;$('queueCount').textContent=booking.farmers_ahead||0;$('waitEst').textContent=`${(booking.farmers_ahead||0)*3} minutes (rough demo estimate)`;const text={slot_assigned:'Slot assigned — please arrive on time.',arrived:'Checked in. Waiting to be called.',verified:'Your crop has been verified.',graded:'Quality grading is complete.',weighed:'Your crop has been weighed.',accepted:'Your crop has been accepted.',payment_processing:'Demo payment workflow started. No real payment is initiated.',paid:'Demo payment status recorded. No real bank transfer has been made.'};$('statusPlain').textContent=text[booking.status]||'Registration recorded.';$('timeline').innerHTML=STEPS.map((s,i)=>`<div class="step ${i<idx?'done':i===idx?'current':''}"><span class="dot"></span>${LABELS[s]}</div>`).join('')}
function resetBooking(){booking=null;localStorage.removeItem('smartMandiBooking');show('statusPanel',false);show('regPanel',true);$('recoBox').innerHTML='';}
function renderAdmin(){
  if(!centers.length)return;$('adminCenters').innerHTML=centers.map(c=>`<div class="center-row"><div><b>${c.name}</b><div class="muted">${c.daily_capacity}/day · ${c.stations} stations · ${c.avg_min_per_farmer} min/farmer avg</div><div class="mini-bar"><span style="width:${pct(c)}%"></span></div></div><b>${pct(c)}%</b></div>`).join('');$('auditLog').innerHTML=audit.slice(-12).reverse().map(a=>`<div class="queue-row"><span><b>#${a.booking_id}</b> → ${LABELS[a.status]||a.status}</span><span class="muted">${a.officer||'system'} · ${new Date(a.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span></div>`).join('')||'<p class="muted">No audit events yet.</p>'}
function setLanguage(lang){document.documentElement.lang=lang;document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('active',b.dataset.lang===lang));if(lang==='mr')alert('मराठी UI support is available in the extended prototype. Core demo labels remain in English for this build.');}
function openModal(type){const text={screenreader:['Screen Reader','The prototype is designed with semantic headings, labels and keyboard focus.'],sitemap:['Sitemap','Farmer Portal · Procurement Officer · Admin Overview · Research & Gaps'],contact:['Contact','AgriPulse team · SIH 2026 prototype'],};const x=text[type]||['Information','Smart Mandi prototype information.'];$('modalTitle').textContent=x[0];$('modalBody').textContent=x[1];show('modal',true)}
function closeModal(){show('modal',false)}
setInterval(()=>{loadAudit();if(booking)refreshBooking();if(!$('view-officer').classList.contains('hidden'))loadOfficer()},5000);
init();
