(() => {
  'use strict';
  const store = window.MarketHubStorefront;
  if (!store) return;
  const $ = id => document.getElementById(id);
  const money = store.money;
  const escape = store.escapeHtml;
  let coupons = [];

  function isUnavailable(item) {
    const hasStock = item.stock !== undefined && item.stock !== null && Number.isFinite(Number(item.stock));
    return hasStock && (Number(item.stock) < 1 || Number(item.qty || 1) > Number(item.stock));
  }

  function availableLines() {
    return store.getCart().filter(item => !isUnavailable(item));
  }

  function renderLine(item, unavailable = false) {
    const key = escape(item.lineKey);
    const qty = Math.max(1, Number(item.qty || 1));
    const hasStock = item.stock !== undefined && item.stock !== null && Number.isFinite(Number(item.stock));
    const stock = Math.max(0, Number(item.stock || 0));
    const status = unavailable ? (stock < 1 ? 'Currently out of stock' : `Only ${stock} left — reduce quantity to continue`) : (hasStock ? `${stock} in stock` : 'Availability confirmed in secure checkout');
    const sku = item.variantSku || item.parentSku || item.sku;
    const wished = store.isWished(item.parentSku || item.sku);
    return `<article class="mh-cart-product ${unavailable ? 'is-unavailable' : ''}">
      <a class="mh-cart-product-image" href="product.html?sku=${encodeURIComponent(item.parentSku || item.sku)}"><img loading="lazy" src="${escape(item.img || 'assets/zestkart-bird-shopping-badge.png')}" alt="${escape(item.name)}"></a>
      <div class="mh-cart-product-info"><div class="mh-cart-product-head"><div><h3>${escape(item.name)}</h3>${(item.selectedOptions && Object.keys(item.selectedOptions).length) ? `<small>${escape(store.optionLabel(item.selectedOptions))}</small>` : ''}</div><b class="mh-cart-line-price">${money(Number(item.price || 0) * qty)}</b></div>
        <p class="mh-cart-unit-price">${money(item.price)} each · ${escape(sku)}</p><p class="mh-cart-stock ${unavailable ? 'is-unavailable' : ''}"><span aria-hidden="true">${unavailable ? '!' : '✓'}</span>${escape(status)}</p>
        <div class="mh-cart-product-actions">${unavailable ? '' : `<div class="mh-cart-quantity"><button type="button" data-cart-qty="-1" data-cart-key="${key}" aria-label="Decrease quantity">−</button><b>${qty}</b><button type="button" data-cart-qty="1" data-cart-key="${key}" aria-label="Increase quantity" ${hasStock && qty >= stock ? 'disabled' : ''}>+</button></div>`}<button type="button" class="mh-cart-text-action" data-mh-cart-wishlist="${escape(sku)}" data-mh-cart-key="${key}">${wished ? 'Saved to wishlist' : '♡ Move to wishlist'}</button><button type="button" class="mh-cart-text-action mh-cart-remove" data-cart-remove="${key}">Remove</button>${unavailable ? `<a class="mh-cart-similar" href="shop.html">Similar products →</a>` : `<button type="button" class="mh-cart-buy-one" data-mh-buy-line="${key}">Buy now</button>`}</div>
      </div>
    </article>`;
  }

  function render() {
    const cart = store.getCart();
    const active = cart.filter(item => !isUnavailable(item));
    const unavailable = cart.filter(item => !active.includes(item));
    const count = cart.reduce((sum, item) => sum + Math.max(1, Number(item.qty || 1)), 0);
    const subtotal = active.reduce((sum, item) => sum + Number(item.price || 0) * Math.max(1, Number(item.qty || 1)), 0);
    const isEmpty = cart.length === 0;
    $('mhCartCount').textContent = `(${count} ${count === 1 ? 'item' : 'items'})`;
    $('mhBottomCartCount').textContent = String(count);
    $('mhCartSummaryItems').textContent = `${active.length} ${active.length === 1 ? 'item' : 'items'}`;
    $('mhCartSubtotal').textContent = money(subtotal);
    $('mhCartTotal').textContent = money(subtotal);
    $('mhCartStickyTotal').textContent = money(subtotal);
    $('mhCartAvailable').innerHTML = active.length ? active.map(item => renderLine(item)).join('') : (isEmpty ? '' : '<p class="mh-cart-empty-inline">No available items to checkout.</p>');
    $('mhCartUnavailableBlock').hidden = !unavailable.length;
    $('mhCartUnavailableHeading').textContent = `${unavailable.length} ${unavailable.length === 1 ? 'item' : 'items'} unavailable`;
    $('mhCartUnavailable').innerHTML = unavailable.map(item => renderLine(item, true)).join('');
    $('mhCartEmpty').hidden = !isEmpty;
    $('mhCartProceed').disabled = !active.length;
    $('mhCartStickyProceed').disabled = !active.length;
    $('mhCartSticky').hidden = isEmpty;
  }

  async function loadAddress() {
    try {
      const response = await fetch('/api/customer/addresses', {credentials:'same-origin',cache:'no-store'});
      if (!response.ok) return;
      const data = await response.json();
      const address = (data.addresses || []).find(item => item.isDefault) || (data.addresses || [])[0];
      if (!address) return;
      $('mhCartAddressTitle').textContent = `${address.label || 'DELIVER TO'} · ${address.fullName || ''}`.trim();
      $('mhCartAddressText').textContent = [address.line1,address.line2,address.city,address.state,address.pincode].filter(Boolean).join(', ');
    } catch {}
  }

  function renderCoupons() {
    const valid = coupons.filter(coupon => !coupon.used && !coupon.expired);
    if (!valid.length) {
      $('mhCartCoupons').innerHTML = '<p>No eligible coupon is available for this cart right now. <a href="account.html">Sign in or view account offers</a>.</p>';
      return;
    }
    $('mhCartCoupons').innerHTML = valid.slice(0,4).map(coupon => {
      const discount = coupon.type === 'percentage' ? `${coupon.value}% off` : `${money(coupon.value)} off`;
      const minimum = Number(coupon.minimumOrderInr) > 0 ? ` on orders above ${money(coupon.minimumOrderInr)}` : '';
      return `<article class="mh-cart-coupon"><span class="mh-cart-coupon-icon" aria-hidden="true">%</span><div><b>${escape(discount)}</b><small>${escape(coupon.code)}${escape(minimum)}</small></div><button type="button" data-mh-copy-coupon="${escape(coupon.code)}">Copy code</button></article>`;
    }).join('');
  }

  async function loadCoupons() {
    try {
      const response = await fetch('/api/customer/coupons',{credentials:'same-origin',cache:'no-store'});
      if (!response.ok) return;
      const data = await response.json();
      coupons = Array.isArray(data.coupons) ? data.coupons : [];
      renderCoupons();
    } catch {}
  }

  async function loadRecommendations() {
    try {
      const data = await store.fetchProducts({page:1,limit:24,sort:'latest'});
      const existing = new Set(store.getCart().map(item => String(item.parentSku || item.sku)));
      const products = (data.products || []).filter(product => !existing.has(String(product.sku)) && !product.gift_only).slice(0,6);
      store.renderGrid('#mhCartRecommendations',products);
      if (!products.length) $('mhCartRecommendations').innerHTML = '<p>More recommendations will appear soon.</p>';
    } catch { $('mhCartRecommendations').innerHTML = '<p>Recommendations are temporarily unavailable.</p>'; }
  }

  async function proceed(button, items = availableLines()) {
    if (!items.length) return;
    await store.checkoutItems(items,button);
  }

  document.addEventListener('click', event => {
    const wishlist = event.target.closest('[data-mh-cart-wishlist]');
    if (wishlist) {
      event.preventDefault();
      const line = store.getCart().find(item => String(item.lineKey) === wishlist.dataset.mhCartKey);
      if (!line) return;
      if (store.isWished(line.parentSku || line.sku)) return;
      store.toggleWishlist(line.parentSku || line.sku);
      store.remove(line.lineKey);
      return;
    }
    const buy = event.target.closest('[data-mh-buy-line]');
    if (buy) {
      const line = store.getCart().find(item => String(item.lineKey) === buy.dataset.mhBuyLine);
      if (line) proceed(buy,[line]);
      return;
    }
    if (event.target.closest('#mhCartProceed')) proceed($('mhCartProceed'));
    if (event.target.closest('#mhCartStickyProceed')) proceed($('mhCartStickyProceed'));
    if (event.target.closest('#mhCartRemoveUnavailable')) store.getCart().filter(isUnavailable).forEach(item => store.remove(item.lineKey));
    const copy = event.target.closest('[data-mh-copy-coupon]');
    if (copy) navigator.clipboard?.writeText(copy.dataset.mhCopyCoupon).then(() => { $('toast').textContent='Coupon code copied. Apply it in secure checkout.'; $('toast').classList.add('show'); setTimeout(()=>$('toast').classList.remove('show'),2600); }).catch(()=>{});
  });

  window.addEventListener('mh:cart-changed', render);
  window.addEventListener('mh:cart-rendered', render);
  window.addEventListener('storage', event => { if (event.key === 'mh-cart') render(); });
  render();
  loadAddress();
  loadCoupons();
  loadRecommendations();
})();
