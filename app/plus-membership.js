'use strict';

function plusMembershipFromSuccessfulOrderCount(value) {
  const orders = Math.max(0, Math.floor(Number.isFinite(Number(value)) ? Number(value) : 0));
  const tier = orders >= 25 ? 'gold' : orders >= 15 ? 'silver' : 'regular';
  const nextThreshold = tier === 'regular' ? 15 : tier === 'silver' ? 25 : null;
  return {
    successfulOrdersLast12Months: orders,
    tier,
    ordersToNextTier: nextThreshold === null ? 0 : Math.max(0, nextThreshold - orders),
    nextTierThreshold: nextThreshold,
    progressPercent: Math.min(100, Math.round(orders / 25 * 100)),
    renewalMinimumSuccessfulOrders: 5
  };
}

module.exports = { plusMembershipFromSuccessfulOrderCount };
