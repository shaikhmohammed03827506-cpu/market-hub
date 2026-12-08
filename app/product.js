(() => {
  'use strict';
  const store = window.MarketHubStorefront;
  const sku = new URLSearchParams(location.search).get('sku');
  const $ = id => document.getElementById(id);
  let currentProduct;
  let selectedOptions = {};
  let stickyPrice = 0;

  function recordProductView(product) {
    if (!product?.id) return;
    let sessionId = '';
    try { sessionId = localStorage.getItem('mh-rec-session') || ''; } catch {}
    if (!/^[a-zA-Z0-9_-]{16,80}$/.test(sessionId)) {
      sessionId = globalThis.crypto?.randomUUID?.().replaceAll('-', '') || `mh${Date.now()}${Math.random().toString(36).slice(2)}`;
      try { localStorage.setItem('mh-rec-session', sessionId); } catch {}
    }
    fetch('/api/activity/events', {
      method: 'POST', credentials: 'same-origin', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({type:'product_viewed', productId:product.id, category:product.category, sessionId})
    }).catch(() => {});
  }

  async function loadReviews() {
    const holder = $('approvedReviews');
    try {
      const response = await fetch(`/api/reviews?sku=${encodeURIComponent(sku)}`, { cache: 'no-store' });
      const data = await response.json();
      holder.innerHTML = data.reviews?.length ? data.reviews.map(review => `<article class="mh-review"><b>${'★'.repeat(Math.max(0,Math.min(5,Number(review.rating)||0)))}${'☆'.repeat(5-Math.max(0,Math.min(5,Number(review.rating)||0)))}</b><small>${store.escapeHtml(review.customer)}</small><p>${store.escapeHtml(review.body)}</p></article>`).join('') : '<p>No customer reviews yet.</p>';
    } catch { holder.innerHTML = '<p>Reviews will appear here soon.</p>'; }
  }

  async function checkDelivery() {
    const input = $('deliveryPincode');
    const result = $('deliveryResult');
    const pincode = input.value.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(pincode)) { result.textContent = 'Enter a valid 6-digit pincode.'; return; }
    result.textContent = 'Checking delivery availability...';
    try {
      const response = await fetch(`/api/shipping/estimate?pincode=${encodeURIComponent(pincode)}`);
      const data = await response.json();
      result.textContent = data.serviceable ? (data.message || 'Delivery is available. Checkout will confirm the date.') : (data.message || 'This pincode is not serviceable.');
      localStorage.setItem('mh-delivery-pincode', pincode);
    } catch { result.textContent = 'Delivery estimate is temporarily unavailable.'; }
  }

  function renderGallery(images, active) {
    const unique = [...new Set((images || []).filter(Boolean))];
    const main = $('mainImage');
    if (main && active) main.src = active;
    const holder = $('productGalleryThumbs');
    if (!holder) return;
    holder.innerHTML = unique.map((image, index) => `<button type="button" class="${image === active || (!active && index === 0) ? 'is-active' : ''}" data-gallery-image="${store.escapeHtml(image)}" aria-label="View product image ${index + 1}"><img loading="lazy" src="${store.escapeHtml(image)}" alt=""></button>`).join('');
  }

  function currentSelection() {
    const selection = {};
    document.querySelectorAll('[data-product-option]:checked').forEach(input => { selection[input.dataset.productOption] = input.value; });
    return selection;
  }

  function optionCanMatch(optionName, value, selection) {
    const optionPosition = currentProduct.options.findIndex(option => option.name === optionName);
    return currentProduct.variants.some(variant => variant.enabled && variant.stock > 0 && currentProduct.options.every(option => {
      const position = currentProduct.options.findIndex(candidate => candidate.name === option.name);
      const required = option.name === optionName ? value : (position < optionPosition ? selection[option.name] : '');
      return !required || String(variant.options[option.name] || '').toLowerCase() === String(required).toLowerCase();
    }));
  }

  function updateVariant() {
    selectedOptions = currentSelection();
    document.querySelectorAll('[data-product-option]').forEach(input => {
      input.disabled = !optionCanMatch(input.dataset.productOption, input.value, selectedOptions);
      if (input.disabled && input.checked) input.checked = false;
    });
    selectedOptions = currentSelection();
    const complete = currentProduct.options.every(option => selectedOptions[option.name]);
    const variant = complete ? store.resolveVariant(currentProduct, selectedOptions) : null;
    const add = $('addCart');
    const status = $('variantStatus');
    add.removeAttribute('data-mh-variant-id');
    if (!complete) {
      add.disabled = true;
      status.className = 'mh-variant-status';
      status.textContent = 'Choose ' + currentProduct.options.filter(option => !selectedOptions[option.name]).map(option => option.name).join(' and ') + '.';
      updateStickyBuy();
      return;
    }
    if (!variant || !variant.enabled || variant.stock < 1) {
      add.disabled = true;
      status.className = 'mh-variant-status is-error';
      status.textContent = 'This combination is unavailable.';
      updateStickyBuy();
      return;
    }
    add.disabled = false;
    add.dataset.mhVariantId = variant.id;
    $('detailPrice').innerHTML = `${store.money(variant.price)}${variant.originalPrice > variant.price ? `<del>${store.money(variant.originalPrice)}</del><span class="mh-detail-discount">${variant.discount}% OFF</span>` : ''}`;
    $('productSku').textContent = variant.sku;
    $('productStock').textContent = `In stock · ${variant.stock} units ready`;
    $('quantity').max = String(variant.stock);
    $('quantity').value = String(Math.min(Math.max(1,Number($('quantity').value)||1),variant.stock));
    status.className = 'mh-variant-status';
    status.textContent = store.optionLabel(variant.options);
    renderGallery([...(variant.gallery || []), ...(currentProduct.gallery || [])], variant.image);
    updateStickyBuy(variant.price);
  }

  function updateStickyBuy(price) {
    const button=$('mhProductBuy'), add=$('addCart');
    if(!button||!add)return;
    if(Number.isFinite(Number(price))&&Number(price)>0)stickyPrice=Number(price);
    button.disabled=add.disabled;
    button.textContent=stickyPrice>0?`Buy now · ${store.money(stickyPrice)}`:'Buy now';
  }

  function safeValue(value) {
    if(value == null || typeof value === 'object') return '';
    return store.escapeHtml(String(value));
  }

  function addProductSections(product, related) {
    const peace=$('mhProductPeace');
    if(peace){
      peace.hidden=false;
      const returnPolicy=product.return_policy||product.returnPolicy||product.return_window||product.returnWindow||'';
      peace.innerHTML=`<div class="mh-peace-heading"><p class="eyebrow">SHOP WITH CARE</p><h2>Shop with peace of mind</h2></div><div class="mh-peace-grid"><article><span aria-hidden="true">₹</span><b>Partial COD</b><small>Pay part online and the balance at delivery. ₹13 COD charge applies separately.</small></article><article><span aria-hidden="true">↺</span><b>Return policy</b><small>${returnPolicy?store.escapeHtml(String(returnPolicy)):'Check this product’s return or exchange eligibility during checkout.'}</small></article><article><span aria-hidden="true">⌖</span><b>Delivery estimate</b><small>Enter your PIN code above to check serviceability.</small></article></div>`;
    }
    const specs=product.specifications && typeof product.specifications==='object' ? product.specifications : {};
    const rows=Object.entries(specs).filter(([key,value])=>!/^gift_only$/i.test(key)&&value!=null&&typeof value!=='object').slice(0,30)
      .map(([key,value])=>`<div class="mh-spec-row"><b>${store.escapeHtml(key.replaceAll('_',' '))}</b><span>${safeValue(value)}</span></div>`).join('');
    const boxItems=product.what_in_box||product.box_contents||specs.what_in_box||specs.box_contents;
    const boxText=Array.isArray(boxItems)?boxItems.map(safeValue).filter(Boolean).join(', '):safeValue(boxItems);
    const relatedSection=document.querySelector('.related');
    if(relatedSection){
      relatedSection.insertAdjacentHTML('afterend',`<section class="mh-product-all-details"><details open><summary><span><b>All details</b><small>Features, description and what is in the box</small></span><i aria-hidden="true">⌄</i></summary><div class="mh-product-description">${product.description?`<p>${store.escapeHtml(product.description)}</p>`:'<p>Product details will be updated as verified information becomes available.</p>'}${boxText?`<h3>What is in the box</h3><p>${boxText}</p>`:''}${rows?`<div class="mh-spec-list">${rows}</div>`:''}</div></details></section><section class="mh-product-ratings"><div class="mh-product-section-heading"><div><p class="eyebrow">CUSTOMER FEEDBACK</p><h2>Ratings &amp; reviews</h2></div><span id="mhRatingSummary"></span></div><div id="approvedReviews"><p>Loading reviews…</p></div></section>`);
    }
    const together=(related?.frequentlyBoughtTogether||[]).filter(item=>item?.sku&&item.sku!==product.sku).slice(0,4);
    if(together.length&&relatedSection){
      const holder=document.createElement('section');holder.className='mh-product-together';holder.innerHTML='<div class="mh-product-section-heading"><div><p class="eyebrow">COMPLETE THE SET</p><h2>Frequently bought together</h2></div></div><div class="shop-grid" id="mhTogetherGrid"></div>';
      relatedSection.parentElement.append(holder);store.renderGrid('#mhTogetherGrid',together);
    }
    const sticky=$('mhProductSticky');
    if(sticky){sticky.hidden=false;updateStickyBuy();$('mhProductBuy').addEventListener('click',()=>{if($('addCart').disabled)return;$('addCart').click();setTimeout(()=>{location.href='cart.html';},120);});}
  }

  function variantControls(product) {
    if (!product.has_variants && !product.hasVariants) return '';
    return `<div class="mh-variant-options">${product.options.map(option => `<fieldset class="mh-variant-group"><legend>${store.escapeHtml(option.name)}</legend><div class="mh-variant-values">${option.values.map(value => `<label class="mh-variant-choice"><input type="radio" name="variant-${store.escapeHtml(option.name)}" value="${store.escapeHtml(value.value)}" data-product-option="${store.escapeHtml(option.name)}"><span>${store.escapeHtml(value.value)}</span></label>`).join('')}</div></fieldset>`).join('')}<small id="variantStatus" class="mh-variant-status">Choose all options to add this product.</small></div>`;
  }

  async function init() {
    try {
      if (!sku) throw new Error('Product not found.');
      const response = await fetch(`/api/products/${encodeURIComponent(sku)}`, {cache:'no-store'});
      const data = await response.json();
      if (!response.ok || !data.product) throw new Error(data.error || 'Product not found.');
      currentProduct = data.product;
      store.registerProducts([currentProduct]);
      const normalized = store.normalizeProduct(currentProduct);
      currentProduct = {...currentProduct, ...normalized, has_variants:normalized.hasVariants};
      recordProductView(currentProduct);
      const display = store.defaultVariant(currentProduct);
      const displayPrice = display?.price ?? normalized.price;
      const displayMrp = display?.originalPrice ?? normalized.originalPrice;
      const displayStock = display?.stock ?? normalized.stock;
      const displayImage = display?.image || normalized.image;
      $('crumbName').textContent = currentProduct.name;
      document.title = `${currentProduct.name} | ZESTKART`;
      $('productDetail').innerHTML = `<section>
        <div class="gallery-main"><img id="mainImage" loading="eager" src="${store.escapeHtml(displayImage)}" alt="${store.escapeHtml(currentProduct.name)}"></div>
        <div id="productGalleryThumbs" class="mh-product-gallery-thumbs"></div>
      </section><section class="details">
        <span class="tag">${store.escapeHtml(currentProduct.category)}</span><button class="mh-product-wish mh-wishlist-heart${store.isWished(currentProduct.sku)?' is-wished':''}" type="button" data-mh-wishlist-toggle="${store.escapeHtml(currentProduct.sku)}" aria-label="Save product" aria-pressed="${store.isWished(currentProduct.sku)}">${store.isWished(currentProduct.sku)?'♥':'♡'}</button><h1>${store.escapeHtml(currentProduct.name)}</h1>
        <p class="sku">Product code: <span id="productSku">${store.escapeHtml(display?.sku || currentProduct.sku)}</span></p>
        <div class="detail-price" id="detailPrice">${store.money(displayPrice)}${displayMrp > displayPrice ? `<del>${store.money(displayMrp)}</del>` : ''}</div>
        <span class="stock" id="productStock">In stock · ${displayStock} units ready</span>
        <p class="detail-note">${store.escapeHtml(currentProduct.description || 'Quality-checked ZESTKART product.')}</p>
        <section class="mh-gift-offer" aria-label="Free gift offers">
          <div><strong>🎁 ZESTKART order gifts</strong><span>₹499–₹998 · 1 mystery gift</span><span>₹999+ · Limited Edition Tumbler</span></div>
          <small>First orders of ₹999+ receive both the mystery gift and tumbler. Gifts are verified and added in secure checkout while stock lasts.</small>
        </section>
        <p class="mh-payment-offer"><strong>Partial COD on all order values:</strong> Pay 20% in advance and the balance on delivery. A separate ₹13 COD handling fee applies once. Full COD is not available. Shipping and the final advance amount are confirmed in secure checkout.</p>
        ${variantControls(currentProduct)}
        <div class="qty-row"><label>Qty <input id="quantity" type="number" min="1" max="${displayStock || 1}" value="1"></label>
          <button class="primary" id="addCart" type="button" data-mh-add-to-cart="${store.escapeHtml(currentProduct.sku)}" data-mh-quantity-source="quantity"${currentProduct.hasVariants || displayStock < 1 ? ' disabled' : ''}>Add to cart</button><button class="secondary" id="shareProduct" type="button">Share</button>
        </div>
        <div class="detail-box" id="deliveryChecker"><h2>Check delivery</h2><p id="deliveryResult">Enter pincode to check delivery.</p>
          <div class="qty-row"><label>Pincode <input id="deliveryPincode" inputmode="numeric" maxlength="6" placeholder="6-digit PIN"></label><button class="secondary" id="checkDelivery" type="button">Check</button></div>
        </div>
      </section>`;
      renderGallery([...(display?.gallery || []), ...(normalized.gallery || [])], displayImage);
      document.querySelectorAll('[data-product-option]').forEach(input => input.addEventListener('change', updateVariant));
      $('productGalleryThumbs').addEventListener('click', event => { const button=event.target.closest('[data-gallery-image]');if(!button)return;renderGallery([...$('productGalleryThumbs').querySelectorAll('[data-gallery-image]')].map(node=>node.dataset.galleryImage),button.dataset.galleryImage); });
      $('checkDelivery').addEventListener('click', checkDelivery);
      $('shareProduct').addEventListener('click', () => navigator.share ? navigator.share({ title: currentProduct.name, url: location.href }) : navigator.clipboard.writeText(location.href));
      $('mhProductBuy').disabled=Boolean(currentProduct.hasVariants||displayStock<1);
      updateStickyBuy(displayPrice);
      let related = await store.fetchProducts({ page: 1, limit: 8, category: currentProduct.category });
      let relatedProducts=(related.products||[]).filter(item => item.sku !== currentProduct.sku);
      if(!relatedProducts.length){
        const alternatives=await store.fetchProducts({page:1,limit:8});
        related={...related,products:alternatives.products||[]};
        relatedProducts=related.products.filter(item => item.sku !== currentProduct.sku);
      }
      store.renderGrid($('relatedGrid'), relatedProducts.slice(0,4), {empty:'No other products are available to compare yet.'});
      addProductSections(currentProduct,related);
      loadReviews();
      fetch(`/api/reviews?sku=${encodeURIComponent(sku)}`,{cache:'no-store'}).then(response=>response.json()).then(data=>{
        const summary=$('mhRatingSummary');if(summary)summary.textContent=data.reviewCount?`★ ${Number(data.averageRating||0).toFixed(1)} · ${data.reviewCount} reviews`:'';
      }).catch(()=>{});
    } catch (error) {
      $('productDetail').innerHTML = `<p>${store.escapeHtml(error.message)} <a href="shop.html">Browse all products</a>.</p>`;
    }
  }
  init();
})();
