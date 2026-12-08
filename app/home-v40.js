(() => {
  'use strict';
  const store = window.MarketHubStorefront;
  const iconMap = {
    mobile:'📱', phone:'📱', computer:'💻', pc:'💻', electronic:'🎧', audio:'🎧', fashion:'👕', clothing:'👕',
    beauty:'✨', home:'🏠', kitchen:'🍳', appliance:'⚡', game:'🎮', toy:'🧸', watch:'⌚', accessory:'🛍', gift:'🎁'
  };
  const iconFor = name => iconMap[Object.keys(iconMap).find(key => String(name).toLowerCase().includes(key))] || '▦';
  const html = value => store.escapeHtml(String(value ?? ''));
  const sessionId = () => {
    let value = '';
    try { value = localStorage.getItem('mh-rec-session') || ''; } catch {}
    if (!/^[a-zA-Z0-9_-]{16,80}$/.test(value)) {
      value = globalThis.crypto?.randomUUID?.().replaceAll('-', '') || `mh${Date.now()}${Math.random().toString(36).slice(2)}`;
      try { localStorage.setItem('mh-rec-session', value); } catch {}
    }
    return value;
  };
  const safeImage = value => {
    try { const url = new URL(String(value || ''), location.href); return ['https:', 'http:'].includes(url.protocol) ? url.href : 'assets/zestkart-bird-shopping-badge.png'; }
    catch { return 'assets/zestkart-bird-shopping-badge.png'; }
  };
  const section = (id, eyebrow, title, href='shop.html') => `<section class="section shell mh-home-products" id="${id}"><div class="section-heading"><div><p class="eyebrow">${html(eyebrow)}</p><h2>${html(title)}</h2></div><a href="${href}">View all <span aria-hidden="true">→</span></a></div><div class="product-grid" id="${id}Grid"></div></section>`;
  const skeletons = count => Array.from({length:count}, () => '<article class="shop-card mh-skeleton" aria-hidden="true"><div></div><p></p><p></p><button disabled></button></article>').join('');
  async function json(url, options={}) { const response=await fetch(url, options); if(!response.ok) throw new Error(`Request failed: ${response.status}`); return response.json(); }
  function setupSearch() {
    const input=document.getElementById('searchInput'), button=document.getElementById('searchButton');
    const open=()=>{const query=input?.value.trim(); location.href=query?`shop.html?q=${encodeURIComponent(query)}`:'shop.html';};
    button?.addEventListener('click',open); input?.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();open();}});
    const wrap=input?.closest('.search-wrap'), slot=document.getElementById('mhHomeSearchSlot'), nav=document.querySelector('.main-nav');
    const place=()=>{if(!wrap||!slot||!nav)return; if(matchMedia('(max-width: 760px)').matches){if(wrap.parentElement!==slot)slot.append(wrap);}else if(wrap.parentElement!==nav)nav.insertBefore(wrap,nav.querySelector('.actions'));};
    place(); addEventListener('resize',place,{passive:true});
  }
  async function init() {
    if(!store) return;
    setupSearch();
    const session=sessionId();
    const categoryGrid=document.getElementById('categoryGrid');
    const showAllProductsCategory=()=>{
      if(!categoryGrid) return;
      categoryGrid.innerHTML='<a class="mh-category-chip mh-category-all" href="shop.html"><span aria-hidden="true">▦</span><b>All products</b></a>';
    };
    const categoryPromise=json('/api/categories',{cache:'no-store'}).then(data=>{
      const names=(Array.isArray(data.categories)?data.categories:[]).filter(name=>!/(gift|staging|test|qa)/i.test(String(name))).slice(0,12);
      categoryGrid.innerHTML=names.map(name=>`<a class="mh-category-chip" href="shop.html?category=${encodeURIComponent(name)}"><span aria-hidden="true">${iconFor(name)}</span><b>${html(name)}</b></a>`).join('');
      if(!names.length) showAllProductsCategory();
    }).catch(showAllProductsCategory);
    const toolbar=document.querySelector('.mh-home-toolbar');
    document.getElementById('categories')?.before(toolbar);
    const hero=document.querySelector('.mh-sale-hero');
    document.getElementById('categories')?.after(hero);
    document.getElementById('legacyFlash')?.remove();
    ['trending','new','.promo-pair','.trust-strip','.rewards-strip'].forEach(selector=>document.querySelectorAll(selector.startsWith('.')?selector:`#${selector}`).forEach(node=>node.remove()));
    document.querySelectorAll('.reviews,.faq,.newsletter,.why-grid').forEach(node=>node.closest('section')?.remove());
    document.querySelectorAll('.mh-home-products,[data-rec-section],.mh-reco-holder').forEach(node=>node.remove());
    const showcaseCategory='Home & Kitchen Products';
    const showcaseBanner=document.createElement('a');
    showcaseBanner.className='mh-category-sale-banner shell';
    showcaseBanner.href=`shop.html?category=${encodeURIComponent(showcaseCategory)}`;
    showcaseBanner.innerHTML='<span class="mh-category-sale-copy"><small>POPULAR CATEGORY</small><b>Everyday home &amp; kitchen finds</b><em>Explore the collection <i aria-hidden="true">→</i></em></span><span class="mh-category-sale-art" aria-hidden="true">⌂<i>✦</i><i>✦</i></span>';
    hero?.after(showcaseBanner);
    const featuredHolder=document.createElement('div');
    featuredHolder.innerHTML=section('homeKitchenPicks','POPULAR IN HOME & KITCHEN','Useful finds for your home',`shop.html?category=${encodeURIComponent(showcaseCategory)}`);
    const featuredSection=featuredHolder.firstElementChild;
    showcaseBanner.after(featuredSection);
    const featuredGrid=featuredSection.querySelector('#homeKitchenPicksGrid');
    if(featuredGrid)featuredGrid.innerHTML=skeletons(4);
    const allProductsHolder=document.createElement('div');
    allProductsHolder.innerHTML=section('allProducts','EXPLORE ZESTKART','Shop all products');
    const allProducts=allProductsHolder.firstElementChild;
    featuredSection.after(allProducts);
    const promo=document.createElement('section'); promo.className='mh-gift-banners shell'; promo.setAttribute('aria-label','ZESTKART customer offers');
    promo.innerHTML='<a class="mh-gift-banner mh-first-gift" href="shop.html"><img src="assets/mystery-gift.png" alt="Mystery gift offer"><span><small>ORDERS ₹499–₹998</small><b>Get 1 mystery gift</b><em>Explore the offer <i aria-hidden="true">→</i></em></span></a><a class="mh-gift-banner mh-tumbler-gift" href="shop.html?sort=price-low"><img src="assets/free-tumbler.png" alt="Limited Edition Tumbler gift"><span><small>ORDERS ₹999+</small><b>Get a Limited Edition Tumbler</b><em>First order ₹999+ gets both gifts <i aria-hidden="true">→</i></em></span></a>';
    allProducts.insertAdjacentHTML('beforeend','<div id="allProductsStatus" class="mh-load-status" aria-live="polite"></div><div id="allProductsSentinel" aria-hidden="true"></div>');
    const feed=store.createInfiniteGrid({grid:document.getElementById('allProductsGrid'),status:document.getElementById('allProductsStatus'),sentinel:document.getElementById('allProductsSentinel'),loadPage:(page,limit)=>store.fetchProducts({page,limit})});
    const cartCount=()=>{try{return JSON.parse(localStorage.getItem('mh-cart')||'[]').reduce((n,item)=>n+(Number(item.qty)||1),0);}catch{return 0;}};
    const badge=document.getElementById('mhBottomCartCount');
    const updateCartBadge=()=>{if(badge)badge.textContent=String(cartCount());};
    updateCartBadge(); addEventListener('mh:cart-changed',updateCartBadge);
    let accountPromise=json('/api/customer/account',{credentials:'same-origin',cache:'no-store'}).then(data=>data.account).catch(()=>null);
    let address=''; try { const raw=localStorage.getItem('mh-selected-address')||localStorage.getItem('mh-delivery-address'); if(raw){const parsed=JSON.parse(raw);address=typeof parsed==='string'?parsed:(parsed.label||parsed.address||'');} } catch { try{address=localStorage.getItem('mh-selected-address')||'';}catch{} }
    if(address)document.getElementById('mhHomeAddress').textContent=address;
    const feedObserver=feed;
    try {
      const [recs, firstPage, account]=await Promise.all([
        json('/api/recommendations/home?limit=12',{headers:{'x-mh-session':session},credentials:'same-origin',cache:'no-store'}).catch(()=>({})),
        store.fetchProducts({page:1,limit:store.PAGE_SIZE}), accountPromise, categoryPromise
      ]);
      if(account){
        try{
          const saved=await json('/api/customer/addresses',{credentials:'same-origin',cache:'no-store'});
          const chosen=(saved.addresses||[]).find(item=>item.isDefault)||(saved.addresses||[])[0];
          if(chosen){const text=[chosen.label,chosen.city,chosen.pincode].filter(Boolean).join(' · ');if(text)document.getElementById('mhHomeAddress').textContent=text;}
        }catch{}
      }
      const products=firstPage.products||[];
      const discounted=products.find(item=>{const p=store.normalizeProduct(item);return Number(p.originalPrice)>Number(p.price)&&Number(p.stock)>0;});
      const featured=discounted||products.find(item=>Number(store.normalizeProduct(item).stock)>0);
      if(featured){const p=store.normalizeProduct(featured),pct=p.originalPrice>p.price?Math.round((p.originalPrice-p.price)*100/p.originalPrice):0;
        document.getElementById('mhSaleTitle').innerHTML=pct?`Save up to <span>${pct}% on picks</span>`:`Find your next favourite <span>at ZESTKART</span>`;
        document.getElementById('mhSaleText').textContent=p.name;
        document.getElementById('mhSaleEyebrow').textContent=pct?'LIVE CATALOGUE DEAL':'FEATURED FROM OUR CATALOGUE';
        document.getElementById('mhSaleBadge').innerHTML=`<strong>${pct?`${pct}%`:'MARKET'}</strong><b>${pct?'OFF':'HUB'}</b><span>${pct?'SELECTED DEAL':'PICKS'}</span>`;
        document.getElementById('mhSalePrice').textContent=`${store.money(p.price)}${p.originalPrice>p.price?` · Was ${store.money(p.originalPrice)}`:''}`;
        const img=document.getElementById('mhSaleImage'); img.src=safeImage(p.image); img.alt=p.name;
        const link=document.getElementById('mhSaleProductLink'); link.href=`product.html?sku=${encodeURIComponent(p.sku)}`; link.setAttribute('aria-label',`View ${p.name}`);
      }
      const userName=account?.fullName||account?.name;
      if(account){document.getElementById('mhHomeCoinBalance').textContent=`${Math.max(0,Number(account.coinBalance)||0)} available`;}
      const showcase=await store.fetchProducts({page:1,limit:store.PAGE_SIZE,category:showcaseCategory}).catch(()=>({products:[]}));
      const featuredItems=(showcase.products||[]).filter(item=>Number(store.normalizeProduct(item).stock)>0).slice(0,4);
      if(featuredItems.length){store.renderGrid('#homeKitchenPicksGrid',featuredItems);}
      else {featuredSection.hidden=true;showcaseBanner.hidden=true;}
      const recently=(Array.isArray(recs.recentlyViewed)?recs.recentlyViewed:[]).slice(0,12);
      if(recently.length){const recent=document.createElement('section');recent.className='section shell mh-home-products mh-recently-viewed';recent.id='recentlyViewed';recent.innerHTML=`<div class="section-heading"><div><p class="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2>${userName?`${html(userName.split(/\s+/)[0])}, recently viewed`:'Recently viewed'}</h2></div></div><div class="product-grid" id="recentlyViewedGrid"></div>`;featuredSection.after(recent);store.renderGrid('#recentlyViewedGrid',recently);recent.after(promo);}
      else {featuredSection.after(promo);}
      const shelves=[
        ['suggested','PICKED FOR YOU','Recommended for you',recs.recommended],
        ['newArrivals','JUST LANDED','New arrivals',recs.newArrivals],
        ['bestSellers','POPULAR PICKS','Customer favourites',recs.bestSellers]
      ];
      const used=new Set(recently.map(item=>item.sku));
      for(const [id,eyebrow,title,items] of shelves){const unique=(Array.isArray(items)?items:[]).filter(item=>item?.sku&&!used.has(item.sku)).slice(0,8);unique.forEach(item=>used.add(item.sku));if(unique.length){const block=document.createElement('div');block.innerHTML=section(id,eyebrow,title);const node=block.firstElementChild;allProducts.before(node);store.renderGrid(`#${id}Grid`,unique);}}
      await feedObserver.load({reset:true});
    } catch {
      await categoryPromise;
      await feed.load({reset:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
