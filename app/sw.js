const CACHE_NAME = 'zestkart-v1-tagline-3';
const CORE = [
  '/',
  '/index.html',
  '/play.html',
  '/categories.html',
  '/shop.html',
  '/product.html',
  '/wishlist.html',
  '/account.html',
  '/cart.html',
  '/checkout-success.html',
  '/order-details.html',
  '/order-tracking-v48.css?v=48-order-tracking-1',
  '/order-tracking-v48.js?v=48-order-tracking-1',
  '/login.html',
  '/register.html',
  '/track-order.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/assets/zestkart-bird-shopping-badge.png',
  '/storefront-v40.js?v=53-gift-reward-policy',
  '/storefront-v40.css?v=53-gift-reward-policy',
  '/product.js?v=53-gift-reward-policy',
  '/home-v40.js?v=53-gift-reward-policy',
  '/home-app-v44.css?v=52-home-category-shelf',
  '/categories.js?v=49-categories-1',
  '/commerce-app-v45.css?v=45-account-app-1',
  '/account-app-v45.js?v=45-account-app-1',
  '/cart-app-v46.js?v=46-cart-app-1',
  '/cart-app-v46.css?v=46-cart-app-1',
  '/checkout-success-v47.js?v=47-checkout-status-1',
  '/checkout-success-v47.css?v=47-checkout-status-1',
  '/mobile-navigation-v41-1.js?v=41.1',
  '/mobile-navigation-v41-1.css?v=41.1',
  '/auth-v41-1.js',
  '/auth-v41-1.css'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith((async () => {
    try {
      const networkResponse = await fetch(request);
      const cacheCopy = networkResponse.clone();
      if (networkResponse.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, cacheCopy);
      }
      return networkResponse;
    } catch {
      return (await caches.match(request)) || (await caches.match('/offline.html'));
    }
  })());
});
