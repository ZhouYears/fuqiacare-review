(() => {
  const one = (selector,root=document) => root.querySelector(selector)
  const all = (selector,root=document) => [...root.querySelectorAll(selector)]
  const menu = one('.menu-toggle')
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded',String(open))
    menu.setAttribute('aria-label',open?'收起导航':'展开导航')
    one('.site-head').classList.toggle('open',open)
  }
  menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded')!=='true')
  document.addEventListener('click',e=>{
    if (!e.target.closest('.site-head') || e.target.closest('nav a')) toggleMenu(false)
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true') {toggleMenu(false);menu.focus()}
  })
  const sizeKey='fqbb.large'
  function applySize(large) {
    document.documentElement.classList.toggle('large',large)
    all('.font-switch').forEach(button=>{
      button.setAttribute('aria-pressed',String(large))
      one('span',button).textContent=large?'标准版':'大字版'
    })
  }
  try { applySize(localStorage.getItem(sizeKey)==='1') } catch {}
  all('.font-switch').forEach(button=>button.onclick=()=>{
    const large=button.getAttribute('aria-pressed')!=='true'
    applySize(large)
    try {localStorage.setItem(sizeKey,large?'1':'0')} catch {}
  })
  all('[data-record]').forEach(card=>{
    const select=one('select',card)
    function showRecord() {
      all('[data-example]',card).forEach(el=>el.hidden=el.dataset.example!==select.value)
    }
    select.onchange=showRecord
    showRecord()
  })

  all('[data-quote]').forEach(link=>link.onclick=()=>{
    const slugs=link.dataset.quote.split(',')
    if (builder && link.getAttribute('href')==='#quote') {
      // Keep existing selections when adding a service from the feedback section.
      checks.forEach(c=>{
        if (slugs.includes(c.dataset.service)) c.checked=true
        if (c.dataset.service==='unsure') c.checked=false
      })
      one('.form-alert',builder).textContent=''
      builder.hidden=false
      review.hidden=sent.hidden=true
      return
    }
    try { sessionStorage.setItem('fqbb.choice',link.dataset.quote) } catch {}
  })
  const builder=one('#quote-builder')
  if (!builder) return
  const review=one('#quote-review'), contact=one('#lead-form'), sent=one('#quote-sent')
  const checks=all('[data-service]',builder)
  function preselect(){
    try {
      const slugs=(sessionStorage.getItem('fqbb.choice')||'').split(',')
      sessionStorage.removeItem('fqbb.choice')
      if (location.hash==='#quote' && checks.some(c=>slugs.includes(c.dataset.service))) {
        checks.forEach(c=>c.checked=slugs.includes(c.dataset.service))
        builder.hidden=false
        review.hidden=sent.hidden=true
      }
    } catch {}
  }
  preselect()
  addEventListener('pageshow',preselect)
  checks.forEach(c=>c.onchange=()=>{
    if(c.checked) checks.forEach(box=>{
      if(box!==c && (c.dataset.service==='unsure'||box.dataset.service==='unsure')) box.checked=false
    })
    one('.form-alert',builder).textContent=''
  })
  let request=null
  const back=one('[data-back]'), copy=one('[data-copy]')
  function reveal(target,focusTarget) {
    ;[builder,review,sent].forEach(panel=>panel.hidden=target!==panel)
    focusTarget.focus({preventScroll:true})
    one('#quote').scrollIntoView({block:'start'})
  }
  builder.onsubmit=e=>{
    e.preventDefault()
    const data=new FormData(builder),services=data.getAll('service'),area=data.get('area').trim()
    if (!services.length) {
      one('.form-alert',builder).textContent='请先选一项服务，或选择“还没想好”。'
      checks[0].focus()
      return
    }
    if (/\d{7}/.test(area)) {
      one('.form-alert',builder).textContent='这里仅填写城市或区县，请勿填写电话或详细地址。'
      builder.elements.area.focus()
      return
    }
    const plan=data.get('plan')
    request={services,plan,area}
    one('.review-text').textContent=`您好，我想为爸妈咨询上门养老服务。${area?'所在区域是'+area+'。':''}${services[0]==='还没想好'?'具体项目还没想好，希望听听建议。':'想了解'+services.join('、')+'，'+plan+'。'}请问能否上门、由谁来、一次多长时间、包含哪些服务？想先确认总价、另付项目和改约规则。`
    one('span',copy).textContent='复制询价单'
    reveal(review,one('h3',review))
  }
  back.onclick=()=>reveal(builder,checks[0])
  copy.onclick=async()=>{
    const text=one('.review-text')
    try {
      await navigator.clipboard.writeText(text.textContent)
      one('span',copy).textContent='已复制，可粘贴给顾问'
    } catch {
      const range=document.createRange()
      range.selectNodeContents(text)
      const selection=window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      one('span',copy).textContent='已选中，请手动复制'
    }
  }
  contact.onsubmit=e=>{ e.preventDefault(); if(!request || !contact.elements.consent.checked) return; contact.reset(); builder.reset(); request=null; reveal(sent,sent) }
  one('[data-reset]').onclick=()=>reveal(builder,checks[0])
})()
