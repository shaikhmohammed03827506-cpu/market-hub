(() => {
  'use strict';
  const store = window.MarketHubStorefront;
  const $ = id => document.getElementById(id);
  const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;
  async function loadAccountOverview() {
    try {
      const response = await fetch('/api/customer/account', {credentials:'same-origin',cache:'no-store'});
      if (!response.ok) return;
      const {account} = await response.json();
      if (!account) return;
      const name = String(account.fullName || '').trim();
      const firstName = name.split(/\s+/)[0] || 'there';
      $('mhAccountGreeting').textContent = firstName;
      $('mhAccountCoinBalance').textContent = String(Math.max(0,Number(account.coinBalance)||0));
      const coinValue = Number.isFinite(Number(account.coinValueInr)) && Number(account.coinValueInr) > 0 ? Number(account.coinValueInr) : 1;
      $('mhAccountCoinValue').textContent = `Available rewards · worth ${money(Math.max(0,Number(account.coinBalance)||0)*coinValue)}`;
      const recommendations = await fetch('/api/recommendations/home?limit=12',{credentials:'same-origin',cache:'no-store'}).then(result=>result.ok?result.json():{}).catch(()=>({}));
      const recent = (Array.isArray(recommendations.recentlyViewed)?recommendations.recentlyViewed:[]).slice(0,12);
      if (recent.length && store) {
        store.renderGrid('#mhAccountRecentGrid',recent);
        $('mhAccountRecentSection').hidden=false;
      }
    } catch {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',loadAccountOverview,{once:true});
  else loadAccountOverview();
})();
