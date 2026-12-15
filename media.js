(() => {
  const links = [...document.querySelectorAll('.press-filters a')];
  const items = [...document.querySelectorAll('.press-item')];
  const groups = [...document.querySelectorAll('.press-month')];
  const periods = document.querySelector('#pressPeriod');
  const back = document.querySelector('[data-return]');
  const topicKey = () => new URLSearchParams(location.search).get('topic');
  const monthKey = () => new URLSearchParams(location.search).get('month');
  function makeURL(path, topic, month) {
    const url = new URL(path,location.href);
    if (topic && topic !== 'all') url.searchParams.set('topic',topic);
    if (month) url.searchParams.set('month',month);
    return url.href;
  }
  if (back) {
    const validTopic = [...document.querySelectorAll('.press-meta a')].some(a => new URL(a.href).searchParams.get('topic') === topicKey());
    const month = document.querySelector('.press-meta time').dateTime.slice(0,7);
    if (validTopic || month === monthKey()) {
      back.href = makeURL('media.html',validTopic?topicKey():null,month===monthKey()?month:null);
      back.textContent = 'К списку новостей';
    }
    return;
  }
  if (!items.length) return;
  const topicOK = (item,t) => t === 'all' || item.dataset.topics.split(' ').includes(t);
  const dateOK = (item,m) => !m || item.querySelector('time').dateTime.startsWith(m);
  const matches = (t,m) => items.some(item => topicOK(item,t) && dateOK(item,m));
  function display() {
    const active = links.find(a => a.dataset.topic === topicKey()) || links[0];
    const topic = active.dataset.topic;
    for (const opt of periods.options) opt.disabled = !matches(topic,opt.value);
    const month = [...periods.options].find(opt => opt.value === monthKey() && !opt.disabled)?.value || '';
    periods.value = month;
    document.querySelector('.period-value').textContent = periods.selectedOptions[0].textContent;
    links.forEach(a => {
      if (a === active) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
      a.href = makeURL('media.html',a.dataset.topic,matches(a.dataset.topic,month) ? month : '');
    });
    let count = 0;
    for (const item of items) {
      item.hidden = !topicOK(item,topic) || !dateOK(item,month);
      item.classList.remove('press-lead','press-compact','press-single');
      if (item.hidden) continue;
      item.href = makeURL('news-'+item.id+'.html',topic,month);
      if (++count === 1) {
        item.classList.add('press-lead');
        const img = item.querySelector('img');
        img.loading = 'eager';
        img.fetchPriority = 'high';
      }
    }
    for (const group of groups) {
      const shown = [...group.querySelectorAll('.press-item:not([hidden])')];
      const first = shown[0]?.classList.contains('press-lead');
      group.hidden = !shown.length;
      group.classList.toggle('press-opening', !!first);
      const rest = first ? shown.slice(1) : shown;
      rest.forEach((card, i) => {
        if (i===rest.length-1 && i%2===0) card.classList.add('press-single');
        else if (i%4 === 1 || i%4 === 2) card.classList.add('press-compact');
      });
    }
    document.querySelector('.press-live').textContent = active.textContent + '. Публикаций ' + count;
  }
  const go = href => {
    if (location.protocol==='file:') { location.href=href; return; }
    if (location.href!==href) history.pushState(null,'',href);
    display();
  };
  links.forEach(a=>a.addEventListener('click',e=>{
    if (e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    go(a.href);
  }));
  periods.addEventListener('change',()=>go(makeURL('media.html',topicKey(),periods.value)));
  window.addEventListener('popstate',display);
  display();
})();
