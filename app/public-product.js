'use strict';

const INTERNAL_SPECIFICATION_KEY = /^(?:source|supplier|cost|purchase|wholesale)(?:_|$)/i;

function publicProduct(product) {
  if (!product || typeof product !== 'object' || Array.isArray(product)) return product;

  const {
    checkout_product_id: _checkoutProductId,
    status: _status,
    published_at: _publishedAt,
    is_active: _isActive,
    low_stock_variants: _lowStockVariants,
    ...publicFields
  } = product;
  const specifications = product.specifications && typeof product.specifications === 'object' && !Array.isArray(product.specifications)
    ? Object.fromEntries(Object.entries(product.specifications).filter(([key]) => !INTERNAL_SPECIFICATION_KEY.test(key)))
    : {};
  const variants = Array.isArray(product.variants) ? product.variants.map(variant => {
    if (!variant || typeof variant !== 'object' || Array.isArray(variant)) return variant;
    const { checkout_variant_id: _checkoutVariantId, barcode: _barcode, ...publicVariant } = variant;
    return publicVariant;
  }) : product.variants;

  return { ...publicFields, specifications, variants };
}

module.exports = { publicProduct };
