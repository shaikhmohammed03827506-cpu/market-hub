(() => {
  'use strict';
  const icons = { mobile:'📱', phone:'📱', computer:'💻', pc:'💻', electronic:'🎧', audio:'🎧', fashion:'👕', clothing:'👕', beauty:'✨', home:'🏠', kitchen:'🍳', appliance:'⚡', game:'🎮', toy:'🧸', watch:'⌚', accessory:'🛍' };
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const iconFor = name => icons[Object.keys(icons).find(key => String(name).toLowerCase().includes(key))] || '▦';
  const grid = document.getElementById('categoryBrowseGrid');
  const status = document.getElementById('categoryBrowseStatus');
  fetch('/api/categories', {cache:'no-store'}).then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error('Categories could not be loaded.');
    const names = (Array.isArray(data.categories) ? data.categories : []).filter(name => !/(gift|staging|test|qa)/i.test(String(name))).slice(0,24);
    if (!names.length) {
      status.textContent = 'No categories are published yet. You can still browse all available products.';
      return;
    }
    grid.innerHTML = names.map(name => `<a class="mh-category-browse-card" href="shop.html?category=${encodeURIComponent(name)}"><span aria-hidden="true">${iconFor(name)}</span><b>${escapeHtml(name)}</b><small>Browse products <i aria-hidden="true">→</i></small></a>`).join('');
    status.textContent = `${names.length} ${names.length === 1 ? 'category' : 'categories'} available`;
  }).catch(() => { status.textContent = 'Categories could not be loaded right now. Browse all available products instead.'; });
})();
