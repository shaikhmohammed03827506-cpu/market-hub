const MYSTERY_GIFT_SKU = 'MH-GIFT-MYSTERY';
const TUMBLER_GIFT_SKU = 'MH-GIFT-TUMBLER';

function eligibleCheckoutGiftSkus({ subtotalInr = 0, hasPreviousOrder = false } = {}) {
  const subtotal = Math.max(0, Number(subtotalInr) || 0);
  const gifts = [];
  if (subtotal >= 499 && (subtotal < 999 || !hasPreviousOrder)) gifts.push(MYSTERY_GIFT_SKU);
  if (subtotal >= 999) gifts.push(TUMBLER_GIFT_SKU);
  return gifts;
}

function checkoutGiftProducts(origin) {
  let base;
  try { base = new URL(String(origin || '')); }
  catch { throw new Error('A public website origin is required to configure checkout gift images.'); }
  if (!['http:', 'https:'].includes(base.protocol) || base.pathname !== '/' || base.search || base.hash || base.username || base.password) {
    throw new Error('A public website origin is required to configure checkout gift images.');
  }
  const root = base.origin;
  return [
    {
      name: 'ZESTKART Mystery Gift', category: 'Checkout Gifts', sku: MYSTERY_GIFT_SKU,
      price: 199, mrp: 199, stock: 9999, weight_grams: 250,
      description: 'A complimentary mystery gift on eligible ZESTKART orders from ₹499 to ₹998; included with first orders of ₹999 or more.',
      images: [`${root}/assets/mystery-gift.png`], gift_only: true
    },
    {
      name: 'Limited Edition Tumbler', category: 'Checkout Gifts', sku: TUMBLER_GIFT_SKU,
      price: 499, mrp: 499, stock: 9999, weight_grams: 400,
      description: 'A complimentary Limited Edition Tumbler on eligible ZESTKART orders of ₹999 or more.',
      images: [`${root}/assets/free-tumbler.png`], gift_only: true
    }
  ];
}

module.exports = { MYSTERY_GIFT_SKU, TUMBLER_GIFT_SKU, eligibleCheckoutGiftSkus, checkoutGiftProducts };
