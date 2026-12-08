(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root.document) api.init(root);
})(globalThis, function () {
  'use strict';
  const amount = value => Math.max(0, Number(value) || 0);
  const clamp = (value, ceiling) => Math.min(amount(value), amount(ceiling));
  function calculate({subtotal=0,giftAvailable=0,coinsAvailable=0,giftUsed=0,coinsUsed=0,method='partial-cod'}={}) {
    subtotal = amount(subtotal);
    const gift = clamp(giftUsed, Math.min(giftAvailable, subtotal));
    const coins = clamp(coinsUsed, Math.min(coinsAvailable, subtotal - gift));
    const walletUsed = gift + coins;
    const remaining = Math.max(0, subtotal - walletUsed);
    if (walletUsed > 0) method = 'prepaid';
    if (method !== 'partial-cod') method = 'prepaid';
    const codFee = method === 'partial-cod' ? 13 : 0;
    const advance = method === 'partial-cod' ? Math.ceil(subtotal * .2) : 0;
    return {subtotal,giftUsed:gift,coinsUsed:coins,walletUsed,remaining,method,codAllowed:walletUsed===0,codFee,onlineDue:method==='partial-cod'?advance+codFee:remaining,deliveryDue:method==='partial-cod'?Math.max(0,subtotal-advance):0,estimatedTotal:remaining+codFee};
  }
  const money = value => '₹' + Number(value || 0).toLocaleString('en-IN');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function init(root) {
    const host = root.location.hostname;
    if (!['localhost','127.0.0.1'].includes(host)) { root.location.replace('cart.html'); return; }
    const $ = id => root.document.getElementById(id);
    const toast = message => { $('demoCheckoutNotice').textContent=message; $('demoCheckoutNotice').hidden=false; };
    let items=[];
    try {
      const raw=root.sessionStorage.getItem('mh-demo-checkout-cart')||root.localStorage.getItem('mh-cart')||'[]';
      const rows=JSON.parse(raw);
      items=Array.isArray(rows)?rows.filter(row=>row&&Number(row.price)>0).map(row=>({...row,qty:Math.max(1,Number(row.qty)||1)})):[];
    } catch {}
    const subtotal=items.reduce((sum,item)=>sum+amount(item.price)*item.qty,0);
    $('demoCartItems').innerHTML=items.map(item=>'<article><img src="'+esc(item.img||item.image||'assets/zestkart-bird-shopping-badge.png')+'" alt=""><span><b>'+esc(item.name||'Product')+'</b><small>'+item.qty+' × '+money(item.price)+'</small></span><strong>'+money(amount(item.price)*item.qty)+'</strong></article>').join('')||'<p class="demo-checkout-empty">Cart is empty. <a href="index.html">Browse products</a></p>';
    $('demoSubtotal').textContent=money(subtotal);
    const form=$('demoCheckoutForm');
    const controls=['giftAvailable','coinsAvailable','giftUsed','coinsUsed'];
    const field=name=>Number(form.elements[name].value)||0;
    function update() {
      const result=calculate({subtotal,giftAvailable:field('giftAvailable'),coinsAvailable:field('coinsAvailable'),giftUsed:field('giftUsed'),coinsUsed:field('coinsUsed'),method:form.elements.method.value});
      form.elements.giftUsed.value=String(result.giftUsed);
      form.elements.coinsUsed.value=String(result.coinsUsed);
      $('demoGiftRow').textContent='− '+money(result.giftUsed)+' Gift Balance';
      $('demoCoinRow').textContent='− '+money(result.coinsUsed)+' MCoins';
      $('demoOnlineDue').textContent=money(result.onlineDue);
      $('demoDeliveryDue').textContent=money(result.deliveryDue);
      $('demoCodFee').textContent=money(result.codFee);
      $('demoWalletRule').textContent=result.walletUsed>0?'Wallet value used — COD is off. Pay the remaining amount online.':'No wallet used — partial COD is available for this demo order.';
      form.elements.method.value=result.method;
      form.querySelector('[value="partial-cod"]').disabled=!result.codAllowed;
      $('demoPaymentTitle').textContent=result.method==='partial-cod'?'Partial COD · Demo':'Prepaid online · Demo';
      $('demoTotal').textContent=money(result.estimatedTotal);
      $('demoShipping').textContent='Confirmed by checkout provider';
      $('demoCheckoutSubmit').disabled=!items.length;
      return result;
    }
    controls.forEach(name=>form.elements[name].addEventListener('input',update));
    form.querySelectorAll('[name="method"]').forEach(control=>control.addEventListener('change',update));
    form.addEventListener('submit',event=>{event.preventDefault();toast('Demo only — no payment, order, or wallet balance was changed. UPI and provider checkout still need a sandbox/live verification.');});
    $('demoCheckoutBack').addEventListener('click',()=>root.location.assign('cart.html'));
    update();
  }
  return {calculate,init};
});
