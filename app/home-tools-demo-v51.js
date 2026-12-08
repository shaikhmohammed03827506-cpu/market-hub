(() => {
  'use strict';
  // Preview-only tools: no upload service or AI provider is connected.
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;

  const imageInput = document.getElementById('photoSearch');
  const searchInput = document.getElementById('searchInput');
  const root = document.createElement('div');
  root.className = 'mh-demo-tools';
  root.innerHTML = `
    <button class="mh-demo-assistant-launch" type="button" aria-expanded="false" aria-controls="mhDemoAssistant">✦<span>Shopping help</span></button>
    <section class="mh-demo-assistant" id="mhDemoAssistant" aria-label="Shopping helper preview" hidden>
      <header><div><b>ZESTKART helper</b><small>Local preview · AI is not connected</small></div><button class="mh-demo-close" type="button" aria-label="Close helper">×</button></header>
      <p>Tell me what you’re looking for. I’ll pass your words to the product search.</p>
      <form><label class="mh-demo-sr" for="mhDemoQuery">Product or category</label><input id="mhDemoQuery" type="search" placeholder="e.g. kitchen storage" required><button type="submit">Search</button></form>
      <small class="mh-demo-note">This demo does not give AI recommendations or send your query to another service.</small>
    </section>
    <section class="mh-demo-image-dialog" id="mhDemoImageDialog" role="dialog" aria-modal="true" aria-labelledby="mhDemoImageTitle" hidden>
      <div class="mh-demo-image-card"><button class="mh-demo-close" type="button" aria-label="Close image preview">×</button><h2 id="mhDemoImageTitle">Photo search preview</h2><img alt="Selected photo preview"><p>Your photo stays in this browser preview. Image matching and upload are not connected.</p><button class="mh-demo-type-search" type="button">Search by product name instead</button></div>
    </section>`;
  document.body.append(root);

  const assistant = root.querySelector('.mh-demo-assistant');
  const launch = root.querySelector('.mh-demo-assistant-launch');
  const closeButtons = root.querySelectorAll('.mh-demo-close');
  launch.addEventListener('click', () => {
    assistant.hidden = !assistant.hidden;
    launch.setAttribute('aria-expanded', String(!assistant.hidden));
    if (!assistant.hidden) root.querySelector('#mhDemoQuery').focus();
  });
  closeButtons[0].addEventListener('click', () => {
    assistant.hidden = true;
    launch.setAttribute('aria-expanded', 'false');
    launch.focus();
  });
  assistant.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const query = root.querySelector('#mhDemoQuery').value.trim();
    if (query) location.href = `shop.html?q=${encodeURIComponent(query)}`;
  });

  const dialog = root.querySelector('#mhDemoImageDialog');
  const preview = dialog.querySelector('img');
  let imageUrl = '';
  const closeImage = () => {
    dialog.hidden = true;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = '';
    preview.removeAttribute('src');
  };
  imageInput?.addEventListener('change', () => {
    const file = imageInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      imageInput.value = '';
      return;
    }
    closeImage();
    imageUrl = URL.createObjectURL(file);
    preview.src = imageUrl;
    dialog.hidden = false;
    dialog.querySelector('.mh-demo-close').focus();
  });
  dialog.querySelector('.mh-demo-close').addEventListener('click', closeImage);
  dialog.addEventListener('click', event => { if (event.target === dialog) closeImage(); });
  dialog.querySelector('.mh-demo-type-search').addEventListener('click', () => {
    closeImage();
    searchInput?.focus();
    searchInput?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !dialog.hidden) closeImage(); });
})();
