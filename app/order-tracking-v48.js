(() => {
  'use strict';
  const steps = [
    ['pending', 'Order placed'],
    ['confirmed', 'Confirmed'],
    ['packed', 'Packed'],
    ['shipped', 'Shipped'],
    ['out_for_delivery', 'Out for delivery'],
    ['delivered', 'Delivered']
  ];
  const normalize = value => String(value || '').toLowerCase().trim().replace(/[\s-]+/g, '_');
  const rank = value => {
    const status = normalize(value);
    const aliases = {created:'pending', order_placed:'pending', processing:'confirmed', ready_to_ship:'packed', in_transit:'shipped', dispatched:'shipped', delivered_to_customer:'delivered'};
    const index = steps.findIndex(([key]) => key === (aliases[status] || status));
    return index;
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = value => value ? new Date(value).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : 'Pending';
  window.renderTracking = function renderMarketHubTracking() {
    const box = document.getElementById('trackingList');
    if (!box) return;
    const rows = Array.isArray(window.mhCustomerOrders) ? window.mhCustomerOrders : [];
    if (!rows.length) { box.innerHTML = '<div class="empty mh-order-empty"><b>No orders to track yet</b><span>Your order updates will appear here once you place an order.</span><a href="shop.html">Explore products</a></div>'; return; }
    box.innerHTML = rows.map(order => {
      const rawStatus = normalize(order.trackingStatus || order.status);
      const cancelled = ['cancelled','canceled','returned','refunded','return_requested'].includes(normalize(order.status));
      const current = Math.max(rank(order.status), rank(order.trackingStatus));
      const statusText = escape(String(order.trackingStatus || order.status || 'Status pending').replaceAll('_',' '));
      const progress = cancelled
        ? `<div class="mh-order-terminal" role="status">${escape(String(order.status).replaceAll('_',' '))}${order.status === 'cancelled' ? ' · This order will not be shipped.' : ''}</div>`
        : `<ol class="mh-order-steps" aria-label="Shipment progress">${steps.map(([key,label],index) => `<li class="${index < current ? 'is-done' : ''} ${index === current ? 'is-current' : ''}"><i aria-hidden="true">${index < current ? '✓' : index + 1}</i><span>${label}</span></li>`).join('')}</ol>`;
      const trackingNote = order.awb
        ? `<p class="mh-order-awb"><span>${escape(order.courierName || 'Courier')}</span><b>AWB ${escape(order.awb)}</b></p><a class="mh-order-open-track" href="order-details.html?order=${encodeURIComponent(order.orderNumber)}#tracking">View courier tracking details <span aria-hidden="true">→</span></a>`
        : '<p class="mh-order-awaiting">Courier tracking will appear here once your parcel is shipped.</p>';
      return `<article class="mh-order-track-card"><header><div><small>ORDER MH${escape(order.orderNumber)}</small><h2>${statusText}</h2><span>Placed ${date(order.createdAt)} · ${(order.items||[]).length} item${(order.items||[]).length===1?'':'s'}</span></div><strong>₹${Number(order.totalInr||0).toLocaleString('en-IN')}</strong></header>${progress}<div class="mh-order-track-meta"><span>Estimated delivery</span><b>${date(order.estimatedDeliveryDate)}</b></div>${trackingNote}<a class="mh-order-details-link" href="order-details.html?order=${encodeURIComponent(order.orderNumber)}">View order details</a></article>`;
    }).join('');
  };
})();
