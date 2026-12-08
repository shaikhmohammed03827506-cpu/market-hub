(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root.document) api.render(root.document, root.location, root.localStorage);
})(globalThis, function () {
  'use strict';
  const infoFor = status => {
    const value = String(status || '').trim().toUpperCase();
    if (value === 'SUCCESS') return {kind:'success',icon:'✓',eyebrow:'CHECKOUT COMPLETE',title:'Order placed successfully',message:'Thank you for shopping with ZESTKART. We will share tracking details when your order ships.',primary:'View my orders',primaryHref:'account.html#orders',secondary:'Continue shopping',secondaryHref:'shop.html'};
    if (['PENDING','PROCESSING','IN_PROGRESS'].includes(value)) return {kind:'pending',icon:'…',eyebrow:'CONFIRMATION IN PROGRESS',title:'We’re confirming your order',message:'The payment provider is still processing the result. Please check My Orders shortly; your cart has been kept for now.',primary:'Check my orders',primaryHref:'account.html#orders',secondary:'Return to cart',secondaryHref:'cart.html'};
    if (['FAIL','FAILED','CANCEL','CANCELLED','ERROR'].includes(value)) return {kind:'failed',icon:'!',eyebrow:'CHECKOUT NOT COMPLETED',title:'Your order was not completed',message:'No order success has been confirmed. Your cart is still saved, so you can review it and try again when ready.',primary:'Return to cart',primaryHref:'cart.html',secondary:'Contact support',secondaryHref:'mailto:shop.markethub.india@gmail.com'};
    return {kind:'pending',icon:'…',eyebrow:'CHECKOUT STATUS',title:'Order status is being confirmed',message:'We have not received a final checkout status yet. Check My Orders before trying to pay again; your cart is still saved.',primary:'Check my orders',primaryHref:'account.html#orders',secondary:'Return to cart',secondaryHref:'cart.html'};
  };
  function render(document, location, localStorage) {
    const params = new URLSearchParams(location.search || '');
    const status = infoFor(params.get('ost'));
    document.body.dataset.checkoutStatus = status.kind;
    document.getElementById('orderIcon').textContent = status.icon;
    document.getElementById('orderEyebrow').textContent = status.eyebrow;
    document.getElementById('orderTitle').textContent = status.title;
    document.getElementById('orderMessage').textContent = status.message;
    const ref = params.get('oid');
    const reference = document.getElementById('orderId');
    if (ref) { reference.textContent = `Checkout reference: ${ref}`; reference.hidden = false; }
    const primary = document.getElementById('orderPrimaryAction');
    primary.textContent = status.primary;
    primary.href = status.primaryHref;
    const secondary = document.getElementById('orderSecondaryAction');
    secondary.textContent = status.secondary;
    secondary.href = status.secondaryHref;
    if (status.kind === 'success') {
      try { localStorage?.removeItem('mh-cart'); } catch {}
    }
    return status;
  }
  return {infoFor, render};
});
