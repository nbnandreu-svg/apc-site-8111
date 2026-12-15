(()=>{
"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const panel = $("#detail");
function run(video) { video.play().catch(()=>{}); }
const gallery=$(".gallery"), projects=$$(".case");
function move(delta){
  const step = projects[1].offsetLeft-projects[0].offsetLeft;
  const index=(Math.round(gallery.scrollLeft/step)+projects.length+delta)%projects.length;
  gallery.scrollTo({left:step*index});
  if(gallery.contains(document.activeElement))projects[index].focus({preventScroll:true});
}
$$("[data-step]").forEach(b=>b.onclick=()=>move(+b.dataset.step));
gallery.addEventListener("keydown",e=>{
  if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}
});

const clips = $$(".panel"), visible = new Set();
function updateClip(el){
  const v=$("video",el);
  const playing=!reduced.matches && visible.has(el) && el.matches(".expanded,.case") && !document.hidden && !panel.open;
  if(el.matches(".interpreting,.bio-film")) el.classList.toggle("playing",playing);
  if(!v)return;
  if(playing)run(v);
  else v.pause();
}
const watch=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.intersectionRatio>=.33)visible.add(entry.target);
    else visible.delete(entry.target);
    updateClip(entry.target);
  }
},{threshold:[0,.33]});
projects.filter(el=>$("video",el)).forEach(el=>watch.observe(el));
function expand(current){
  clips.forEach(el=>{
    const active=current===el;
    const wasOpen=el.classList.contains("expanded");
    const v=$("video",el);
    if(active && v && !wasOpen && (v.ended || el.matches(".farm-story")))v.currentTime=0;
    el.classList.toggle("expanded",active);
    $("button",el).setAttribute("aria-expanded",active);
    $(".panel-copy",el).inert=!active;
    updateClip(el);
  });
}
let hover;
const preview=location.hash.match(/^#show-(ecp|agroport|bio|bilingvo)$/)?.[1] || new URLSearchParams(location.search).get("service");
const selected=clips.find(el=>el.dataset.service===preview);
function openLinkedService(target){
  const strip=target.parentElement;
  strip.classList.add("instant");
  expand(target);
  // Resolve the new accordion geometry before the browser visits a fragment.
  void target.offsetHeight;
  strip.classList.remove("instant");
}
if(selected)openLinkedService(selected);
addEventListener("hashchange",()=>{
  const target=clips.find(el=>el.id && "#"+el.id===location.hash);
  if(target)openLinkedService(target);
});
clips.forEach(el=>{
  watch.observe(el);
  const button=$("button",el);
  el.addEventListener("pointermove",ev=>{
    if(ev.pointerType!=="mouse" || !fine.matches || innerWidth<=810 || el.matches(".expanded") || hover) return;
    hover=setTimeout(()=>{
      hover=null;
      if(el.matches(":hover") && !panel.open && !document.hidden)expand(el);
    },140);
  });
  el.addEventListener("pointerleave",()=>{clearTimeout(hover);hover=null;});
  button.onclick=()=>{
    clearTimeout(hover);hover=null;
    if(innerWidth>810 || el.classList.contains("expanded"))return expand(el);
    // Keep an opened mobile heading in view when the previous panel collapses.
    const above=clips.find(p=>p.classList.contains("expanded"));
    const shift=above && above.offsetTop<el.offsetTop ? above.offsetHeight-el.offsetHeight : 0;
    const y=el.getBoundingClientRect().top-shift;
    expand(el);
    if(y<78 || y+Math.min(innerHeight-80,470)>innerHeight)
      window.scrollBy({top:y-86,behavior:reduced.matches?"instant":"smooth"});
  };
});
document.addEventListener("visibilitychange",()=>visible.forEach(updateClip));
panel.addEventListener("close",()=>visible.forEach(updateClip));
const tasks=$$("[data-task]"), illustrations=$$(".illustration img");
const taskLayout=matchMedia("(max-width:730px)");
const photo=$(".illustration"), directions=$(".directions");
function positionPhoto(){
  const selected=tasks.find(b=>b.getAttribute("aria-expanded")==="true");
  if(taskLayout.matches && selected){
    const detail=document.getElementById(selected.getAttribute("aria-controls"));
    detail.querySelector("p").after(photo);
  }else if(photo.parentElement!==directions){
    directions.append(photo);
  }
  photo.hidden=taskLayout.matches&&!selected;
}
positionPhoto();
taskLayout.addEventListener("change",positionPhoto);
tasks.forEach(button=>button.onclick=()=>{
  const opening=button.getAttribute("aria-expanded")!=="true";
  tasks.forEach((b,i)=>{
    const active=b===button && opening;
    b.setAttribute("aria-expanded",active);
    document.getElementById(b.getAttribute("aria-controls")).hidden=!active;
    if(opening)illustrations[i].classList.toggle("visible",active);
    if(active)illustrations[i].loading="eager";
  });
  positionPhoto();
  if(opening && taskLayout.matches){
    const top=button.getBoundingClientRect().top;
    if(top<80||top>innerHeight*.38) window.scrollBy({top:top-86,behavior:"instant"});
  }
});
const industries = $$("#industries [role=tab]");
function showIndustry(selected) {
  for (const button of industries) {
    const active = selected === button;
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
    document.getElementById(button.getAttribute("aria-controls")).hidden = !active;
  }
}
const requestedIndustry = new URLSearchParams(location.search).get("industry");
const requestedTab = industries.find(tab => tab.id === "sector-" + requestedIndustry);
if (requestedTab) showIndustry(requestedTab);
industries.forEach((tab,i) => {
  tab.addEventListener("click", () => showIndustry(tab));
  tab.addEventListener("keydown", event => {
    const next = {ArrowDown:(i+1)%industries.length, ArrowUp:(i+industries.length-1)%industries.length,
      Home:0, End:industries.length-1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    showIndustry(industries[next]);
    industries[next].focus();
  });
});

const pages = {
  business: {
    title:"Бизнесу", image:"field0-1600",
    intro:"Связываем производство с закупками и продажами. Руководитель видит, на каких площадках есть запасы и как предприятия выполняют заказы.",
    blocks:[["Развитие ИТ на предприятии","Определяем, какие системы можно сохранить при переходе на российское ПО. Разрабатываем сервисы под задачи предприятия. На данных заказчика проверяем, где ИИ может сократить объем ручной работы."]], 
    links:[
      ["Как сократился срок проверки перед торгами зерном","#exchange"],
      ["Передача данных во ФГИС Зерно","#grain"],
      ["Работа с документами в Росагролизинге","#ral"],
      ["Биобезопасность фермы","#bio"],
      ["Каталог ИТ-решений АгроПорта","https://agroport-it.ru/marketplace/"]
    ]
  },
  government: {
    title:"Государству", image:"field2-1600",
    intro:"Связываем федеральные и региональные системы. Ведомства получают данные для управления отраслью, а аграриям не приходится повторно предоставлять те же сведения.",
    blocks:[["Управление отраслью","Развиваем Единую цифровую платформу АПК и системы Минсельхоза. Для регионов разрабатываем инструменты мониторинга и учета мер поддержки."]],
    links:[
      ["Единая цифровая платформа АПК","#platform"],
      ["Как вузы обучают работе с ФГИС","#academy"],
      ["Агрометеомониторинг в Татарстане","#weather"],
      ["Атлас мировых аграрных рынков с МГИМО","#atlas"],
      ["Селекционный учет во ВНИТИП","#selection"]
    ]
  },
  exchange: {
    title:"Допуск к торгам зерном", image:"exchange-1600",
    intro:"Чтобы участвовать в спот-торгах зерном, производитель проходит проверку. Раньше она занимала 21 день.",
    blocks:[
      ["Интеграция","Связали сервисы Национальной товарной биржи с информационными системами Минсельхоза. Для проверки можно использовать сведения, которые хозяйство уже передало государству."],
      ["Результат для хозяйства","Теперь на проверку участника уходит два дня."]
    ],
    links:[["Об интеграции на ПМЭФ, 3 июня 2026 года","https://agropromcifra.ru/news/500ab961-3d04-426d-9a33-366e51c914ac"],["Как устроена ЕЦП АПК","#platform"]],
    cta:"Обсудить интеграцию"
  },
  academy: {
    title:"АгроАкадемия",image:"field3-1600",
    intro:"В 44 аграрных вузах студенты учатся работать с отраслевыми информационными системами на тренажерах.",
    blocks:[["Как проходит занятие","Студент заполняет формы и проверяет результат на учебных данных. Ошибку можно исправить без риска изменить сведения реального хозяйства."],["Роль Агропромцифры","Агропромцифра поставила вузам образовательную платформу с тренажерами отраслевых систем."]],
    links:[["Карточка проекта на Global CIO","https://globalcio.ru/projectoftheyear/list/53964/"]],
    cta:"Обсудить обучение"
  },
  grain: {
    title:"Как данные попадают во ФГИС Зерно", image:"grain-poster",
    intro:"Сотрудник один раз вносит сведения о партии зерна в систему предприятия. Дальше работает коннектор Агропромцифры.",
    flow:[
      ["Учет на предприятии","Коннектор получает данные из учетной программы, базы данных или файла."],
      ["Преобразование данных","Приводит сведения к формату, который принимает государственная система."],
      ["Передача во ФГИС Зерно","Сотруднику не нужно заново заполнять те же поля вручную."]
    ],
    cta:"Обсудить интеграцию"
  },
  ral: {
    title:"Документы Росагролизинга", image:"ral-poster",
    intro:"Когда меняются условия договора, одну правку приходится вносить в целый пакет документов.",
    blocks:[
      ["Как устроена работа","Разработали сервис и внедрили его вместе с ИТ-командой Росагролизинга. Сотрудник описывает задачу своими словами. Ассистент может сравнить версии, внести правки или подготовить документы по шаблону из данных Excel."],
      ["Результат","Сотрудник запускает обработку всего пакета за один раз. Файлы остаются в системах Росагролизинга."]
    ]
  },
  selection: {
    title:"Учет в селекционном центре ВНИТИП", image:"poultry-1600",
    intro:"Селекционеры вели учет в программе 1993 года под MS-DOS. Исходный код не сохранился.",
    blocks:[
      ["Как восстановили логику учета","Изучили работу селекционеров и на этой основе спроектировали новую систему."],
      ["Результат","Завершили первый этап проекта. Создали веб-приложение для селекционного учета птицы."]
    ]
  },
  atlas: {
    title:"Атлас мировых аграрных рынков", image:"atlas-poster",
    intro:"Вместе с МГИМО представили рабочую версию Атласа для российских экспортеров.",
    blocks:[["Как сравнить рынки","Атлас собирает по странам данные о производстве, потреблении и внешней торговле. По этим данным экспортер может сравнить объем импорта и цены в разных странах."]], 
    links:[["Проект на сайте МГИМО","https://tech.mgimo.ru/atlasworld"]]
  },
  weather: {
    title:"Агрометеомониторинг в Татарстане", image:"field4-1600",
    intro:"Агропромцифра поддержала пилотный проект Ростелекома в Татарстане. Метеостанции на вышках сотовой связи собирают сведения о погоде.",
    blocks:[["Задача пилота","Локальные измерения помогают зафиксировать опасные погодные явления. Одно из направлений проекта связано с подтверждением страховых случаев в сельском хозяйстве."]],
    links:[["Подробнее о пилоте","https://agropromcifra.ru/news/pri-podderzhke-agropromtsifry-sozdana-pervaya-v-rossii-kompleksnaya-sistema-agrometeomonitoringa"]]
  },
  platform: {
    title:"Единая цифровая платформа АПК", image:"platform-1600",
    intro:"Агропромцифра развивает Единую цифровую платформу агропромышленного и рыбохозяйственного комплексов. В личном кабинете хозяйству доступны сведения из государственных систем и отраслевые сервисы.",
    blocks:[["Для хозяйства","В кабинете можно посмотреть статистику хозяйства и открыть сервис для участия в биржевых торгах."],["Для ведомства","Настраиваем обмен с действующими системами. Определяем, какие сведения уже собраны и откуда их можно получить для нового сервиса."]],
    links:[["Войти в ЕЦП АПК","https://myagro.mcx.ru/"],["Проверка участника перед торгами","#exchange"]],
    cta:"Обсудить интеграцию"
  },
  bio: {
    title:"БиоПульс", image:"biopulse-pasture",
    intro:"Вместе с компанией Смарт Технологии Инвест запустили пилотный проект по оценке биорисков в животноводстве. Первая площадка пилота входит в группу Таврос.",
    blocks:[["Как оценивают риск","БиоПульс сопоставляет внешние угрозы с данными ветеринарных проверок и лабораторных исследований. По каждой площадке специалисты смогут увидеть, где вырос риск и что требует внимания."],
    ["Участие Агропромцифры","Агропромцифра отвечает за архитектуру платформы и техническую разработку."]]
  },
  translation: {
    title:"Билингво", image:"conference-1600",
    intro:"Разработали программу для синхронного перевода лекций и выступлений с учетом аграрной терминологии.",
    blocks:[["На конференции или лекции","Участники слушают перевод и читают субтитры. Программа переводит и материалы доклада."]],
    links:[["Перейти на сайт Билингво","https://bilingvo.ru/"]]
  }
};

function drawPanel(key, parent) {
  const page = pages[key];
  const back = parent ? '<button class="return"><svg class="icon back" aria-hidden="true"><use href="#arrow"/></svg>Назад</button>' : "";
  const flow = page.flow ? '<ol class="flow">' + page.flow.map(([name, text]) =>
    `<li>${name}<span>${text}</span></li>`).join("") + "</ol>" : "";
  const blocks = (page.blocks || []).map(([title,text]) => `<h3>${title}</h3><p>${text}</p>`).join("");
  const links = page.links ? '<div class="more">' + page.links.map(([text, url]) =>
    `<a href="${url}" ${url.startsWith("https:") ? 'target="_blank" rel="noopener"' : ""}>${text}</a>`
  ).join("") + "</div>" : "";
  const action = 
    `<a href="#contact" class="action">${page.cta || "Обсудить проект"}</a>`;
  $(".dialog-body").innerHTML = `<div class="detail-grid">
    <div class="detail-image"><img src="assets/img/${page.image}.webp" alt=""></div>
    <div class="detail-copy" data-detail="${key}">
      ${back}<h2 tabindex="-1" id="detail-title">${page.title}</h2>
      ${page.intro ? "<p>" + page.intro + "</p>" : ""}
      ${blocks}${flow}${links}${action}
    </div>
  </div>`;

  if (parent) $(".return").onclick = () => history.back();
  $(".detail-copy .action").onclick=e=>{
    e.preventDefault();
    panel.addEventListener("close",()=>{const gov=["government","weather","atlas","selection","academy"].includes(key);
      $('.role-tab[data-role="'+(gov?"gov":"business")+'"]').click();
      if(key==="academy")$("#formTopic").value="Другой вопрос";
      if(key==="grain"||key==="platform"||key==="exchange")$("#formTopic").value="Системная интеграция";
      if(key==="ral")$("#formTopic").value="ИИ и работа с данными";
      if(key==="selection"||key==="atlas")$("#formTopic").value="Заказная разработка";
      $("#formTopic").dispatchEvent(new Event("change"));
      location.hash=innerWidth<=900?"leadForm":"contact";
      $("#leadName").focus({preventScroll:true});},{once:true});
    dismiss();
  };
  if (!panel.open) panel.showModal();
  visible.forEach(updateClip);
  panel.scrollTop = 0;
  $("#detail-title").focus({preventScroll:true});
}

// One history entry per view, including the two audience paths.
function route() {
  const key = location.hash.slice(1);
  if (Object.hasOwn(pages,key)) drawPanel(key,history.state?.parentKey);
  else if (panel.open) panel.close();
}
function dismiss() {
  const depth = history.state?.modalDepth;
  if (depth) history.go(-depth);
  else {
    history.replaceState(null,"",location.pathname + location.search);
    panel.close();
  }
}
document.addEventListener("click", event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (!anchor || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
  const key = anchor.hash.slice(1);
  if (!Object.hasOwn(pages,key)) return;
  event.preventDefault();
  const parentKey = panel.open ? location.hash.slice(1) : null;
  history.pushState({parentKey,modalDepth:(history.state?.modalDepth || 0) + 1}, "", anchor.hash);
  route();
});
$(".close").onclick = dismiss;
panel.addEventListener("click", event => {
  if (event.target !== panel) return;
  const r = panel.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dismiss();
});
panel.addEventListener("cancel", event => {
  event.preventDefault();
  dismiss();
});
addEventListener("popstate",route);
route();

reduced.addEventListener("change",()=>visible.forEach(updateClip));
document.querySelectorAll(".side").forEach(el=>el.addEventListener("focus",()=>el.classList.add("highlight")));

})();
