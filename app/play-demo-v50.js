(function (root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root.document)api.init(root);
})(globalThis,function(){
  'use strict';
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function validate(input,seenSkus=[]){
    if(!input.productSku)return 'Choose a product first.';
    if(seenSkus.includes(String(input.productSku)))return 'Only one video submission is allowed per product in this demo.';
    if(!input.fileName||!String(input.fileType||'').startsWith('video/'))return 'Choose a video file.';
    try{const url=new URL(input.postUrl);if(!['https:','http:'].includes(url.protocol))return 'Enter a valid public social media post URL.'}catch{return 'Enter a valid public social media post URL.'}
    if(!String(input.email||'').trim()&&!String(input.phone||'').trim())return 'Add an email or phone number for reward contact.';
    if(!input.honestReview)return 'Confirm that the post is public, product-tagged and honest.';
    return '';
  }
  function makeSubmission(product){
    return {productSku:String(product.sku),productName:String(product.name||'Product'),status:'Pending review · Demo',submittedAt:Date.now(),rewardMcoins:100};
  }
  function init(root){
    if(!['localhost','127.0.0.1'].includes(root.location.hostname))return;
    const $=id=>root.document.getElementById(id),form=$('mhCreatorForm'),select=form.elements.productSku;
    $('mhPlayDemo').hidden=false;$('mhPlayNotReady').hidden=true;
    let products=[],submissions=[];
    try{submissions=JSON.parse(root.sessionStorage.getItem('mh-creator-demo-submissions')||'[]');if(!Array.isArray(submissions))submissions=[]}catch{}
    function renderSubmissions(){
      const skus=new Set(submissions.map(item=>String(item.productSku)));
      for(const option of select.options){if(option.value)option.disabled=skus.has(option.value)}
      $('mhCreatorSubmissions').innerHTML=submissions.length?'<h2>Your demo submissions</h2>'+submissions.map(item=>'<article><b>'+escape(item.productName)+'</b><span>'+escape(item.status)+'</span><small>Reward if approved: 100 MCoins (₹100 value) · not issued in demo</small></article>').join(''):'<p>No video submissions in this preview yet.</p>';
    }
    fetch('/api/products?page=1&limit=24',{cache:'no-store'}).then(async response=>{
      const data=await response.json();if(!response.ok)throw new Error('Products are temporarily unavailable.');
      products=Array.isArray(data.products)?data.products:[];
      select.innerHTML='<option value="">Choose a published product</option>'+products.map(item=>'<option value="'+escape(item.sku)+'">'+escape(item.name)+'</option>').join('');
      if(!products.length){select.innerHTML='<option value="">No published products yet</option>';form.querySelector('button[type="submit"]').disabled=true;$('mhCreatorStatus').textContent='No published products are available for this demo. Add products before testing creator submissions.';$('mhCreatorStatus').hidden=false}
      renderSubmissions();
    }).catch(()=>{select.innerHTML='<option value="">Products could not be loaded</option>';form.querySelector('button[type="submit"]').disabled=true});
    form.addEventListener('submit',event=>{
      event.preventDefault();const values=Object.fromEntries(new FormData(form).entries()),file=form.elements.videoFile.files[0];
      const problem=validate({productSku:values.productSku,fileName:file?.name,fileType:file?.type,postUrl:values.postUrl,email:values.email,phone:values.phone,honestReview:form.elements.honestReview.checked},submissions.map(item=>item.productSku));
      const status=$('mhCreatorStatus');status.hidden=false;
      if(problem){status.textContent=problem;return}
      const product=products.find(item=>String(item.sku)===String(values.productSku));if(!product){status.textContent='That product is not in the published catalogue.';return}
      const submission=makeSubmission(product);submissions.push(submission);
      try{root.sessionStorage.setItem('mh-creator-demo-submissions',JSON.stringify(submissions))}catch{}
      status.textContent='Demo submission recorded for preview only. No video or contact details were uploaded; no reviewer or MCoins reward was notified.';
      form.reset();renderSubmissions();
    });
    renderSubmissions();
  }
  return {validate,makeSubmission,init};
});
