const API_BASE = 'https://www.themealdb.com/api/json/v1/1';
const el = {
  search: document.getElementById('search'),
  searchBtn: document.getElementById('searchBtn'),
  results: document.getElementById('results'),
  modal: document.getElementById('modal'),
  modalContent: document.getElementById('modalContent'),
  modalTitle: document.getElementById('modalTitle'),
  spinner: document.getElementById('spinner'),
  empty: document.getElementById('empty'),
  chips: document.querySelectorAll('.chip')
};

function showSpinner(show = true){
  if(show){
    el.spinner.classList.remove('hidden');
    el.spinner.setAttribute('aria-hidden','false');
    document.documentElement.style.overflow = 'hidden'; 
  } else {
    el.spinner.classList.add('hidden');
    el.spinner.setAttribute('aria-hidden','true');
    document.documentElement.style.overflow = ''; 
  }
}

async function fetchMealsByName(query){
  try{
    showSpinner(true);
    const res = await fetch(`${API_BASE}/search.php?s=${encodeURIComponent(query)}`);
    if(!res.ok) throw new Error('Network error');
    const data = await res.json();
    return data.meals;
  } catch(err){ console.error(err); return null; }
}

async function fetchMealById(id){
  try{
    showSpinner(true);
    const res = await fetch(`${API_BASE}/lookup.php?i=${id}`);
    if(!res.ok) throw new Error('Network error');
    const data = await res.json();
    return (data.meals && data.meals[0]) || null;
  } catch(err){ console.error(err); return null; }
}

function clearResults(){ el.results.innerHTML = ''; el.empty.classList.add('hidden'); }
function displayEmpty(){ clearResults(); el.empty.classList.remove('hidden'); }
function escapeHtml(s){ if(!s) return ''; return String(s).replace(/[&<>"']/g, (m)=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

function createCard(meal){
  const div = document.createElement('article');
  div.className = 'card';
  div.tabIndex = 0;
  div.setAttribute('role','button');
  div.innerHTML = `
    <img class="thumb" src="${meal.strMealThumb}" alt="${escapeHtml(meal.strMeal)}" loading="lazy" />
    <div class="body">
      <h3>${escapeHtml(meal.strMeal)}</h3>
      <p class="meta">
        <span class="badge"><i class="bi bi-geo-alt-fill"></i> ${escapeHtml(meal.strArea || 'Unknown')}</span>
        <span class="badge"><i class="bi bi-tag-fill"></i> ${escapeHtml(meal.strCategory || 'General')}</span>
      </p>
    </div>
  `;
  div.addEventListener('click', () => openModal(meal.idMeal));
  div.addEventListener('keydown', (e) => { if(e.key === 'Enter') openModal(meal.idMeal); });
  return div;
}

async function renderResults(query){
  clearResults();
  const meals = await fetchMealsByName(query);
  showSpinner(false); 
  if(!meals){ displayEmpty(); return; }
  const frag = document.createDocumentFragment();
  meals.forEach(meal => frag.appendChild(createCard(meal)));
  el.results.appendChild(frag);
}

async function openModal(id){
  const startTime = Date.now();
  showSpinner(true);

  const meal = await fetchMealById(id);
  if(!meal){ alert('Failed to load recipe details'); showSpinner(false); return; }

  const minTime = 3000; 
  const elapsed = Date.now() - startTime;
  const waitTime = Math.max(0, minTime - elapsed);
  await new Promise(resolve => setTimeout(resolve, waitTime));
  showSpinner(false);

  el.modalTitle.textContent = meal.strMeal;

  const ingredients = [];
  for(let i=1;i<=20;i++){
      const ing = meal[`strIngredient${i}`];
      const mea = meal[`strMeasure${i}`];
      if(ing && ing.trim()) ingredients.push(`${ing}${mea ? ' — ' + mea.trim() : ''}`);
  }
  const youtube = meal.strYoutube ? `<p><strong>Video:</strong> <a href="${meal.strYoutube}" target="_blank" rel="noopener">${meal.strYoutube}</a></p>` : '';

  el.modalContent.innerHTML = `
    <img src="${meal.strMealThumb}" alt="${escapeHtml(meal.strMeal)}" style="height:300px; object-fit:cover; width:100%; border-radius:12px;" />
    <p class="meta">
      <span class="badge"><i class="bi bi-tag-fill"></i> ${escapeHtml(meal.strCategory || 'Category')}</span>
      <span class="badge"><i class="bi bi-geo-alt-fill"></i> ${escapeHtml(meal.strArea || 'Cuisine')}</span>
    </p>
    <p style="margin-top:8px;color:#ccc">${escapeHtml(meal.strInstructions ? meal.strInstructions.slice(0,400) + (meal.strInstructions.length>400 ? '...' : '') : 'No instructions available.')}</p>
    <h3 style="margin-top:12px">Ingredients</h3>
    <div class="ingredients">${ingredients.map(i => `<div class="ingredient">${escapeHtml(i)}</div>`).join('')}</div>
    ${youtube}
    <p style="margin-top:12px;color:#ccc">Source: ${meal.strSource ? `<a href="${meal.strSource}" target="_blank" rel="noopener">Link</a>` : '—'}</p>
  `;

  let closeBtn = el.modal.querySelector('.modal-close');
  if(!closeBtn){
      closeBtn = document.createElement('button');
      closeBtn.className = 'modal-close';
      closeBtn.setAttribute('data-action','close');
      closeBtn.innerHTML = '&times;';
      closeBtn.style.position = 'absolute';
      closeBtn.style.top = '10px';
      closeBtn.style.right = '10px';
      closeBtn.style.fontSize = '1.8rem';
      closeBtn.style.background = 'transparent';
      closeBtn.style.border = 'none';
      closeBtn.style.color = '#ffcc00';
      closeBtn.style.cursor = 'pointer';
      el.modal.querySelector('.modal-card').appendChild(closeBtn);
  }

  el.modal.classList.remove('hidden');
  document.documentElement.style.overflow = 'hidden';
  closeBtn.focus();
}

function closeModal(){
  el.modal.classList.add('hidden');
  document.documentElement.style.overflow = '';
}
el.searchBtn.addEventListener('click', () => { const q = el.search.value.trim(); if(!q) return; renderResults(q); });
el.search.addEventListener('keydown', (e) => { if(e.key === 'Enter'){ el.searchBtn.click(); } });
el.chips.forEach(c => c.addEventListener('click', (ev) => { const text = ev.currentTarget.textContent.trim(); el.search.value = text; renderResults(text); }));
document.addEventListener('click', (ev) => { const action = ev.target.getAttribute && ev.target.getAttribute('data-action'); if(action === 'close') closeModal(); });
document.addEventListener('keydown', (e) => { if(e.key === 'Escape' && !el.modal.classList.contains('hidden')) closeModal(); });

(async function init(){ await renderResults('Chicken'); })();
