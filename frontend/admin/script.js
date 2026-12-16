const DEMO_ADMIN_USER='admin';
const DEMO_ADMIN_PASS='mandi2026';
const isDemoLoggedIn=()=>sessionStorage.getItem('smartMandiDemoAdmin')==='true';
function showDashboard(){document.getElementById('loginScreen').classList.toggle('hidden',isDemoLoggedIn());document.getElementById('dashboard').classList.toggle('hidden',!isDemoLoggedIn());}
document.getElementById('loginForm').addEventListener('submit',event=>{event.preventDefault();const user=document.getElementById('adminUser').value.trim();const pass=document.getElementById('adminPass').value;const error=document.getElementById('loginError');if(user===DEMO_ADMIN_USER&&pass===DEMO_ADMIN_PASS){sessionStorage.setItem('smartMandiDemoAdmin','true');error.textContent='';showDashboard();loadDashboard();}else{error.textContent='Incorrect demo username or password.';}});
document.getElementById('logout').addEventListener('click',()=>{sessionStorage.removeItem('smartMandiDemoAdmin');showDashboard();});
const API = window.SMART_MANDI_API || ((location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:3000/api' : 'https://smart-mandi-xbaz.onrender.com/api');
const $ = id => document.getElementById(id);
const get = async path => {
  const response = await fetch(API + path);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'API request failed');
  return data;
};
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const table = (headers, rows) => rows.length
  ? '<table><thead><tr>' + headers.map(value => '<th>' + escapeHtml(value) + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(value => '<td>' + escapeHtml(value) + '</td>').join('') + '</tr>').join('') + '</tbody></table>'
  : '<p>No data yet.</p>';

async function loadDashboard() {
  $('refresh').disabled = true;
  try {
    const [summary, farmers, bookings, audit] = await Promise.all([
      get('/admin/summary'), get('/admin/farmers'), get('/admin/bookings'), get('/admin/audit-log')
    ]);
    const active = Object.entries(summary.statuses || {})
      .filter(([status]) => !['accepted', 'payment_processing', 'paid'].includes(status))
      .reduce((total, [, count]) => total + count, 0);
    $('cards').innerHTML = [
      ['Registered farmers', summary.farmers],
      ['Total bookings', summary.bookings],
      ['Active queue', active],
      ['Demo payment status', summary.statuses?.paid || 0]
    ].map(([label, value]) => '<div class="card"><div>' + escapeHtml(label) + '</div><div class="num">' + escapeHtml(value) + '</div></div>').join('');
    $('centers').innerHTML = table(['Centre', 'Daily capacity', 'Bookings'],
      (summary.centers || []).map(center => [center.name, center.capacity, center.bookings]));
    $('crops').innerHTML = table(['Crop', 'Registrations'], Object.entries(summary.crops || {}));
    $('farmers').innerHTML = table(['ID', 'Name', 'Mobile', 'Village'],
      farmers.map(farmer => [farmer.id, farmer.name, farmer.mobile, farmer.village]));
    $('bookings').innerHTML = table(['Token', 'Farmer', 'Crop', 'Quantity', 'Centre', 'Status'],
      bookings.map(booking => [booking.token, booking.farmer_name, booking.crop, booking.quantity, booking.center_name, booking.status]));
    $('audit').innerHTML = table(['Booking', 'Status', 'Officer', 'Time'],
      audit.slice().reverse().map(item => [item.booking_id, item.status, item.officer || 'System', new Date(item.created_at).toLocaleString()]));
  } catch (error) {
    $('cards').innerHTML = '<div class="card">Could not load dashboard data. Check that the API is running and reachable.</div>';
    console.error(error);
  } finally {
    $('refresh').disabled = false;
  }
}
$('refresh').addEventListener('click', loadDashboard);
loadDashboard();
