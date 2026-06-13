// Enhanced interactivity: slider, players, schedule, stats, fan zone
let galleryItems = [];
let currentIndex = 0;
let playersData = [];
let runsChart = null;

function moveSlide(index) {
  if (!galleryItems.length) return;
  currentIndex = (index + galleryItems.length) % galleryItems.length;
  const item = galleryItems[currentIndex];
  const imageEl = document.getElementById('slide-image');
  imageEl.src = item.image;
  imageEl.alt = item.alt;
  document.getElementById('slide-title').textContent = item.title;
  document.getElementById('slide-caption').textContent = item.caption;
  document.querySelectorAll('.slider-indicator span').forEach((dot, i) => {
    dot.classList.toggle('active', i === currentIndex);
  });
}

function loadSlider() {
  fetch('gallery.json')
    .then(res => res.json())
    .then(gallery => {
      galleryItems = gallery.map(item => ({
        image: item.image,
        alt: item.alt,
        title: item.title || item.caption,
        caption: item.caption
      }));
      const indicator = document.getElementById('slider-indicator');
      indicator.innerHTML = '';
      galleryItems.forEach((_, i) => {
        const dot = document.createElement('span');
        dot.addEventListener('click', () => moveSlide(i));
        indicator.appendChild(dot);
      });
      moveSlide(0);
    })
    .catch(e => console.error('Failed to load slider images', e));
}

async function loadPlayers() {
  try {
    const res = await fetch('players.json');
    playersData = await res.json();
    renderPlayers();
    computeStats();
  } catch (e) {
    console.error('Failed to load players', e);
  }
}

function renderPlayers() {
  const grid = document.getElementById('players-grid');
  if (!grid) return;
  const q = (document.getElementById('player-search')?.value || '').toLowerCase();
  const role = document.getElementById('player-filter')?.value || 'all';
  grid.innerHTML = '';
  const filtered = playersData.filter(p => {
    const matchName = p.name.toLowerCase().includes(q);
    const matchRole = role === 'all' ? true : p.role.toLowerCase().includes(role.toLowerCase());
    return matchName && matchRole;
  });
  filtered.forEach(p => {
    const el = document.createElement('div');
    el.className = 'player';
    el.innerHTML = `
      <img src="${p.image}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p>${p.role} — ${p.nationality}</p>
      <p class="muted">Runs: ${p.runs} • Wkts: ${p.wickets} • Sixes: ${p.sixes}</p>
    `;
    el.addEventListener('click', () => showPlayerModal(p));
    grid.appendChild(el);
  });
}

function showPlayerModal(p) {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-card">
      <button id="modal-close" style="float:right">Close</button>
      <h2>${p.name}</h2>
      <img src="${p.image}" alt="${p.name}">
      <p><strong>Role:</strong> ${p.role}</p>
      <p><strong>Nationality:</strong> ${p.nationality}</p>
      <p><strong>Runs:</strong> ${p.runs} &nbsp; <strong>Wkts:</strong> ${p.wickets} &nbsp; <strong>Sixes:</strong> ${p.sixes}</p>
      <div style="clear:both"></div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#modal-close').addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
}

function renderThumbnails(){
  const container = document.getElementById('player-thumbnails');
  if(!container) return;
  container.innerHTML='';
  playersData.forEach(p=>{
    const img = document.createElement('img');
    img.src = p.image;
    img.alt = p.name;
    img.title = p.name;
    img.className = 'player-thumb';
    img.addEventListener('click', ()=> showPlayerModal(p));
    container.appendChild(img);
  });
}

function loadSchedule() {
  // sample schedule with past and upcoming matches
  const matches = [
    {date: '2026-03-15', opponent: 'SRH', venue: 'Hyderabad', completed: true, result: 'RCB won by 6 runs'},
    {date: '2026-03-25', opponent: 'MI', venue: 'M Chinnaswamy Stadium', completed: true, result: 'RCB lost by 8 runs'},
    {date: '2026-04-01', opponent: 'CSK', venue: 'Eden Gardens', completed: true, result: 'RCB won by 3 wickets'},
    {date: '2026-06-20', opponent: 'KKR', venue: 'M Chinnaswamy Stadium', completed: false, result: null},
    {date: '2026-06-27', opponent: 'PBKS', venue: 'Punjab Stadium', completed: false, result: null}
  ];

  const tbody = document.querySelector('#schedule-table tbody');
  tbody.innerHTML = '';
  const today = new Date();
  let nextMatch = null;
  let totalMatches = 0, wins = 0;
  matches
    .slice()
    .sort((a,b)=>new Date(a.date) - new Date(b.date))
    .forEach(m => {
      const tr = document.createElement('tr');
      const status = m.completed ? m.result : 'Upcoming';
      tr.innerHTML = `<td>${m.date}</td><td>${m.opponent}</td><td>${m.venue}</td><td>${status}</td>`;
      if (m.completed) {
        totalMatches++;
        if ((m.result || '').toLowerCase().includes('rcb won')) {
          tr.style.background = 'rgba(20,120,40,0.15)';
          wins++;
        } else {
          tr.style.background = 'rgba(192,30,45,0.12)';
        }
      } else {
        const matchDate = new Date(m.date + 'T18:00:00');
        if (!nextMatch || matchDate < new Date(nextMatch.date + 'T18:00:00')) nextMatch = m;
      }
      tbody.appendChild(tr);
    });
  if (nextMatch) startCountdown(new Date(nextMatch.date + 'T18:00:00'));
  document.getElementById('team-wins').textContent = wins;
  // store wins/stat for other uses
  window._rcb_stats = {wins, totalMatches, matches};
}

function startCountdown(date) {
  const el = document.getElementById('next-match-countdown');
  if (!el) return;
  function tick(){
    const now = new Date();
    const diff = date - now;
    if (diff <= 0) { el.textContent = 'Match Today'; clearInterval(timer); return; }
    const days = Math.floor(diff / (1000*60*60*24));
    const hrs = Math.floor((diff/(1000*60*60))%24);
    const mins = Math.floor((diff/(1000*60))%60);
    const secs = Math.floor((diff/1000)%60);
    el.textContent = `${days}d ${hrs}h ${mins}m ${secs}s`;
  }
  tick();
  const timer = setInterval(tick,1000);
}

function computeStats() {
  if (!playersData.length) return;
  // Win percentage
  const st = window._rcb_stats || {wins:0,totalMatches:0};
  const winpct = st.totalMatches ? Math.round((st.wins / st.totalMatches) * 100) : 0;
  document.getElementById('stat-winpct').textContent = winpct + '%';
  // Highest run scorer
  const topRun = playersData.reduce((a,b)=>b.runs>a.runs?b:a, playersData[0]);
  document.getElementById('stat-highest-run').textContent = `${topRun.name} (${topRun.runs})`;
  const topWkt = playersData.reduce((a,b)=>b.wickets>a.wickets?b:a, playersData[0]);
  document.getElementById('stat-highest-wkt').textContent = `${topWkt.name} (${topWkt.wickets})`;
  const topSix = playersData.reduce((a,b)=>b.sixes>a.sixes?b:a, playersData[0]);
  document.getElementById('stat-most-sixes').textContent = `${topSix.name} (${topSix.sixes})`;

  // Runs chart
  const labels = playersData.slice().sort((a,b)=>b.runs-a.runs).slice(0,8).map(p=>p.name);
  const data = playersData.slice().sort((a,b)=>b.runs-a.runs).slice(0,8).map(p=>p.runs);
  const ctx = document.getElementById('runsChart').getContext('2d');
  if (runsChart) runsChart.destroy();
  runsChart = new Chart(ctx, {
    type: 'bar',
    data: {labels, datasets:[{label:'Runs',data,backgroundColor:'#EC1C24'}]},
    options:{responsive:true,plugins:{legend:{display:false}}}
  });
}

function getPollData(){
  return JSON.parse(localStorage.getItem('rcb_poll_votes_v1') || '{}');
}

function savePollData(data){
  localStorage.setItem('rcb_poll_votes_v1', JSON.stringify(data));
}

function getPollChoices(){
  return Array.from(document.querySelectorAll('#poll-form input[name="choice"]')).map(input => input.value);
}

function renderPollResults(){
  const container = document.getElementById('poll-results');
  if (!container) return;
  const votes = getPollData();
  const choices = getPollChoices();
  const total = choices.reduce((sum, choice) => sum + (votes[choice] || 0), 0);
  if (!total) {
    container.innerHTML = '<p class="muted">No votes yet. Be the first to vote!</p>';
    return;
  }
  const rows = choices.map(choice => {
    const count = votes[choice] || 0;
    const pct = total ? Math.round((count / total) * 100) : 0;
    return `
      <div class="result-item">
        <span>${choice}</span>
        <span>${count} vote${count===1?'':'s'} · ${pct}%</span>
        <div class="result-bar"><div style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');
  container.innerHTML = `<div class="result-summary">${rows}</div><p class="muted">${total} total vote${total===1?'':'s'}</p>`;
}

function setupPoll(){
  const form = document.getElementById('poll-form');
  if (!form) return;

  form.addEventListener('submit', event => {
    event.preventDefault();
    const choice = form.choice.value;
    if (!choice) return;

    const votes = getPollData();
    votes[choice] = (votes[choice] || 0) + 1;
    savePollData(votes);
    renderPollResults();

    const message = document.createElement('div');
    message.className = 'poll-confirmation';
    message.textContent = `Thanks! Your vote for ${choice} has been recorded.`;
    form.appendChild(message);
    setTimeout(() => message.remove(), 3500);
  });

  const viewResults = document.getElementById('view-results');
  if (viewResults) viewResults.addEventListener('click', renderPollResults);
  renderPollResults();
}

function setupQuiz(){
  document.querySelectorAll('#quiz .answers button').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const ans = btn.getAttribute('data-a');
      const res = document.getElementById('quiz-result');
      if (ans === 'Virat Kohli') res.textContent = 'Correct! Virat Kohli is RCB\'s top run scorer.';
      else res.textContent = 'Not quite — try again!';
    });
  });
}

function setupComments(){
  const key = 'rcb_comments_v1';
  const listEl = document.getElementById('comments-list');
  const input = document.getElementById('comment-text');
  const btn = document.getElementById('comment-submit');
  function render(){
    const items = JSON.parse(localStorage.getItem(key) || '[]');
    listEl.innerHTML = '';
    items.slice().reverse().forEach(c=>{
      const d = document.createElement('div'); d.className='comment-item'; d.textContent = c; listEl.appendChild(d);
    });
  }
  btn.addEventListener('click', ()=>{
    const v = input.value.trim(); if(!v) return; const items = JSON.parse(localStorage.getItem(key) || '[]'); items.push(v); localStorage.setItem(key, JSON.stringify(items)); input.value=''; render();
  });
  render();
}

function setupChant(){
  const btn = document.getElementById('chant-button');
  btn.addEventListener('click', ()=>{
    // Use speech synthesis to chant
    const utter = new SpeechSynthesisUtterance('Ee Sala Cup Namdu!');
    utter.rate = 1.0; utter.pitch = 1.0; window.speechSynthesis.speak(utter);
    // simple flash animation
    document.body.animate([{background:'#000'},{background:'#EC1C24'},{background:'#000'}],{duration:900});
  });
}

function setupThemeToggle(){
  const toggle = document.getElementById('theme-toggle');
  const saved = localStorage.getItem('rcb_theme');
  if (saved === 'dark') document.body.classList.add('dark');
  toggle.addEventListener('click', ()=>{
    document.body.classList.toggle('dark');
    localStorage.setItem('rcb_theme', document.body.classList.contains('dark') ? 'dark' : 'light');
    toggle.textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
  });
}

function setupBackToTop(){
  const btn = document.getElementById('backToTop');
  window.addEventListener('scroll', ()=>{ btn.style.display = window.scrollY > 300 ? 'block' : 'none'; });
  btn.addEventListener('click', ()=> window.scrollTo({top:0,behavior:'smooth'}));
}

window.addEventListener('DOMContentLoaded', ()=>{
  loadPlayers();
  loadSchedule();
  setupPoll();
  setupQuiz();
  setupComments();
  setupChant();
  setupThemeToggle();
  setupBackToTop();

  const prevBtn = document.getElementById('prev');
  if (prevBtn) prevBtn.addEventListener('click', ()=> moveSlide(currentIndex-1));
  const nextBtn = document.getElementById('next');
  if (nextBtn) nextBtn.addEventListener('click', ()=> moveSlide(currentIndex+1));

  // players search/filter (attach only if controls exist)
  const ps = document.getElementById('player-search');
  if (ps) ps.addEventListener('input', renderPlayers);
  const pf = document.getElementById('player-filter');
  if (pf) pf.addEventListener('change', renderPlayers);
});
