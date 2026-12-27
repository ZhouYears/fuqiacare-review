(() => {
  const one = (selector,root=document) => root.querySelector(selector)
  const all = (selector,root=document) => [...root.querySelectorAll(selector)]
  // Retry only the failed image. A matching picture source would otherwise win over img.src.
  function retryImage(img) {
    if (!(img instanceof HTMLImageElement) || !img.getAttribute('src')) return
    const picture=img.closest('picture')
    const attempt=Number(img.dataset.retried || 0)
    if (attempt >= (picture ? 2 : 1)) return
    const fallback=new URL(img.src,location.href)
    if (!['http:','https:'].includes(fallback.protocol) || fallback.origin!==location.origin) return
    img.dataset.retried=String(attempt+1)
    setTimeout(()=>{
      if (!img.isConnected || img.naturalWidth) return
      fallback.searchParams.set('retry',String(attempt+1))
      img.src=fallback.href
      if (picture) all('source',picture).forEach(source=>source.removeAttribute('srcset'))
    },700)
  }
  document.addEventListener('error',event=>retryImage(event.target),true)
  all('img').filter(img=>img.complete && !img.naturalWidth).forEach(retryImage)

  // Keep contact actions available on long pages, but clear the form and footer.
  const contactBar=one('.mobile-contact')
  if (contactBar && window.IntersectionObserver) {
    const visible=new Set()
    const observer=new IntersectionObserver(entries=>{
      for (const entry of entries) {
        if(entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      contactBar.hidden=visible.size>0
    })
    all('.site-head,.hero,#quote,.outro,.site-foot').forEach(el=>observer.observe(el))
  }
  const menu = one('.menu-toggle')
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded',String(open))
    menu.setAttribute('aria-label',open?'收起导航':'展开导航')
    one('.site-head').classList.toggle('open',open)
  }
  menu.onclick = () => {
    const open=menu.getAttribute('aria-expanded')!=='true'
    toggleMenu(open)
    // The navigation comes before the toggle in DOM order.
    if(open) one('#navigation a').focus({preventScroll:true})
  }
  if(window.ResizeObserver) {
    new ResizeObserver(()=>{
      if(!menu.offsetWidth) toggleMenu(false)
    }).observe(menu)
  }
  document.addEventListener('focusin',e=>{
    if(menu.getAttribute('aria-expanded')==='true' && !e.target.closest('.site-head')) toggleMenu(false)
  })
  document.addEventListener('click',e=>{
    if (!e.target.closest('.site-head') || e.target.closest('.site-head a')) toggleMenu(false)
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
    if (menu.getAttribute('aria-expanded')==='true') {
      toggleMenu(false)
      menu.focus({preventScroll:true})
    }
  })
  let recordChoice=''
  all('[data-record]').forEach(card=>{
    const select=one('select',card)
    function showRecord() {
      all('[data-example]',card).forEach(el=>el.hidden=el.dataset.example!==select.value)
    }
    select.onchange=()=>{recordChoice=select.value;showRecord()}
    showRecord()
  })

  const builder=one('#quote-builder')
  const checks=all('#quote-builder [data-service]')
  const detail=one('.in-intro [data-quote]')
  const matches=one('#matches [data-quote]')
  const review=one('#quote-review'), contact=one('#lead-form'), sent=one('#quote-sent')
  const back=one('[data-back]'), copy=one('[data-copy]')
  all('a[href]').forEach(link=>{
    const href=link.getAttribute('href')
    const fees=/(?:^|\/)fees(?:\.html|\/)?$/.test(href)
    if(!fees && !href.endsWith('#quote')) return
    link.onclick=()=>{
      if (builder && link.getAttribute('href')==='#quote') {
        if (back.disabled) return
        const choice=link.dataset.quote || (!checks.some(c=>c.checked) && recordChoice)
        if (!choice) {
          if (!sent.hidden) reveal(builder,checks[0])
          return
        }
        const slugs=choice.split(',')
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
      // Keep intent through the header, footer and fees page without putting
      // service choices, phone numbers or draft text into outgoing URLs.
      const choice=link.dataset.quote || detail?.dataset.quote || matches?.dataset.quote ||
        checks.filter(c=>c.checked).map(c=>c.dataset.service).join(',') || recordChoice
      try {
        if(choice) sessionStorage.setItem('fqbb.choice',JSON.stringify({choice,to:link.href}))
        else sessionStorage.removeItem('fqbb.choice')
      } catch {}
    }
  })
  if (!builder) return
  function preselect(){
    try {
      const saved=sessionStorage.getItem('fqbb.choice')
      if(!saved) return
      sessionStorage.removeItem('fqbb.choice')
      const {choice,to}=JSON.parse(saved)
      if(to!==location.href) return
      const slugs=choice.split(',')
      if (checks.some(c=>slugs.includes(c.dataset.service))) {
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
    if (/\d{7}/.test(area.normalize('NFKC').replace(/[\s()+-]/g,''))) {
      one('.form-alert',builder).textContent='这里仅填写城市或区县，请勿填写电话或详细地址。'
      builder.elements.area.focus()
      return
    }
    const plan=data.get('plan')
    request={services,plan,area}
    const needs=services[0]==='还没想好'?'具体项目还没想好，打算'+plan+'，希望听听建议。':'想了解'+services.join('、')+'，'+plan+'。'
    one('.review-text').textContent=`您好，我想为爸妈咨询上门养老服务。${area?'所在区域是'+area+'。':''}${needs}请问能否上门、由谁来、一次多长时间、包含哪些服务？想先确认总价、另付项目和改约规则。`
    one('.form-alert',contact).textContent=''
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
  contact.onsubmit=e=>{ e.preventDefault(); if(!request || !contact.elements.consent.checked) return; contact.reset(); builder.reset(); recordChoice=""; request=null; reveal(sent,sent) }
  one('[data-reset]').onclick=()=>reveal(builder,checks[0])
})()
