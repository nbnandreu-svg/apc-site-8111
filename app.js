(() => {
  "use strict";

  const progressBar = document.getElementById("scrollProgressBar");
  const manifestoSection = document.getElementById("manifesto");
  const manifestoStage = document.getElementById("manifestoStage");
  const manifestoCore = manifestoStage?.querySelector(".core-text") || manifestoStage;
  const routesSection = document.getElementById("routes");
  const routesSurface = document.getElementById("routesSurface");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let rafPending = false;

  function updateScrollEffects() {
    rafPending = false;
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && maxScroll > 0) {
      progressBar.style.width = `${Math.min(100, (scrollY / maxScroll) * 100)}%`;
    }

    if (manifestoSection && manifestoStage && !reducedMotion && !manifestoSection.classList.contains("wide-entry")) {
      const vh = window.innerHeight;
      const clamp = value => Math.max(0, Math.min(1, value));
      const desktop = window.innerWidth > 900;
      const top = manifestoSection.getBoundingClientRect().top;
      // Preserve the original 48vh approach. Light crosses the copy only after both rows settle.
      const distance = Math.max(1, manifestoSection.offsetHeight - vh);
      const approach = Math.min(distance, vh * .48);
      const row = desktop ? clamp(-top / approach) : 1;
      const light = desktop
        ? clamp((-top - approach) / Math.max(1, distance - approach - vh * .06))
        : clamp((vh * .85 - manifestoCore.getBoundingClientRect().top) / (vh * .41));
      manifestoStage.style.setProperty("--p", row.toFixed(4));
      manifestoStage.style.setProperty("--accent", (90 - 80 * light).toFixed(2) + "%");
      manifestoStage.style.setProperty("--resolved", light.toFixed(4));
    }

    // Zngr-style white portal expansion for Screen 4 (#routes)
    if (routesSection && routesSurface && window.innerWidth > 900) {
      const r = routesSection.getBoundingClientRect();
      const vh = window.innerHeight;
      const expand = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.62)));
      routesSurface.style.setProperty("--expand", expand.toFixed(4));
    }

    // Subtle depth scroll-parallax inside case cards
    if (!reducedMotion && window.innerWidth > 900) {
      const vh = window.innerHeight;
      document.querySelectorAll(".case-card").forEach((card) => {
        const cr = card.getBoundingClientRect();
        if (cr.bottom > -80 && cr.top < vh + 80) {
          const norm = (cr.top + cr.height * 0.5 - vh * 0.5) / vh;
          const py = Math.max(-26, Math.min(26, norm * -34));
          card.style.setProperty("--py", `${py.toFixed(1)}px`);
        }
      });
    }
  }

  // Cursor spotlight glow on Route cards & Case cards
  if (!reducedMotion) {
    document.querySelectorAll(".route-card, .case-card").forEach((el) => {
      el.addEventListener(
        "pointermove",
        (e) => {
          const r = el.getBoundingClientRect();
          el.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(0)}px`);
          el.style.setProperty("--my", `${(e.clientY - r.top).toFixed(0)}px`);
        },
        { passive: true }
      );
    });
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateScrollEffects);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize",updateScrollEffects);
  updateScrollEffects();

  /* --------------------------------------------------------------------------
     2. ADAPTIVE HEADER THEME (DARK <-> LIGHT SECTIONS)
     -------------------------------------------------------------------------- */
  const header = document.getElementById("siteHeader");
  const themedSections = Array.from(document.querySelectorAll("section[data-theme]"));

  function updateHeaderTheme() {
    if (!header || !themedSections.length) return;
    header.classList.toggle("scrolled",window.scrollY>85);
    const probeY = 78;
    let activeTheme = "dark";
    for (const sec of themedSections) {
      const r = sec.getBoundingClientRect();
      if (r.top <= probeY && r.bottom > probeY) {
        activeTheme = sec.dataset.theme || "dark";
        break;
      }
    }
    header.classList.toggle("is-light", activeTheme === "light");
    header.classList.toggle("is-dark", activeTheme !== "light");
  }

  window.addEventListener("scroll", updateHeaderTheme, { passive: true });
  window.addEventListener("resize", updateHeaderTheme);
  updateHeaderTheme();

  /* --------------------------------------------------------------------------
     Формы на сайте
     -------------------------------------------------------------------------- */
  // Lead form
  const ROLE_CONFIG = {
    business: {
      label: "Бизнес",
      orgPh: "Название организации",
      msgPh: "Какую задачу хотите решить?",
      defaultTopic: ""
    },
    gov: {
      label: "Государство",
      orgPh: "Название ведомства",
      msgPh: "Какой сервис нужен вашему ведомству или региону?",
      defaultTopic: "Государственные системы"
    },
    partner: {
      label: "Партнер",
      orgPh: "Название компании или вуза",
      msgPh: "В чем вы видите возможность для сотрудничества?",
      defaultTopic: "Партнерство"
    }
  };

  const roleTabs = Array.from(document.querySelectorAll(".role-tab"));
  const formRoleInput = document.getElementById("formRole");
  const leadOrgInput = document.getElementById("leadOrg");
  const leadMsgInput = document.getElementById("leadMessage");
  const formIndustryInput = document.getElementById("formIndustry");

  roleTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const cfg = ROLE_CONFIG[tab.dataset.role];
      if (!cfg) return;
      roleTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-pressed", String(active));
      });
      if (formRoleInput) formRoleInput.value = cfg.label;
      if (leadOrgInput) leadOrgInput.placeholder = cfg.orgPh;
      if (leadMsgInput) leadMsgInput.placeholder = cfg.msgPh;
      selectTopic(cfg.defaultTopic);
      if (tab.dataset.role==="gov") formIndustryInput.value="Госсектор";
      else if (formIndustryInput.value==="Госсектор") formIndustryInput.value="";
      updateExample();
    });
  });

  const formTopicInput = document.getElementById("formTopic");
  const leadForm = document.getElementById("leadForm");
  const formStatus = document.getElementById("formStatus");

  function selectTopic(topicName) {
    if (formTopicInput && Array.from(formTopicInput.options).some(option => option.value === topicName)) {
      formTopicInput.value = topicName;
    }
  }

  // Only change the example. The visitor's draft stays intact.
  const industryExamples = {
    "Сельское хозяйство": ["Системная интеграция", "Хотим передавать сведения об урожае из 1С в ФГИС Зерно."],
    "Переработка": ["Заказная разработка", "Нужна программа, чтобы по партии продукции найти поставщика сырья."],
    "Логистика": ["Системная интеграция", "Хотим передавать вес партии в документы на отгрузку."],
    "Рыбное хозяйство": ["Системная интеграция", "Хотим вести учет кормления рыбы по садкам."],
    "Химическая промышленность": ["Системная интеграция", "Нужно связать производственный учет с системой склада."]
  };
  const topicExamples = {
    "Заказная разработка": "Хотим перенести учет из старой программы в веб-приложение.",
    "Системная интеграция": "Хотим связать складскую программу с 1С.",
    "Импортозамещение": "Ищем российскую замену программе складского учета.",
    "ИИ и работа с данными": "Хотим сравнивать версии договоров автоматически.",
    "Кибербезопасность": "Нужно настроить доступ к данным для сотрудников филиалов.",
    "Государственные системы": ROLE_CONFIG.gov.msgPh,
    "Партнерство": ROLE_CONFIG.partner.msgPh,
    "Другой вопрос": "С чем вам нужна помощь?"
  };
  function updateExample() {
    const example = industryExamples[formIndustryInput.value];
    const topic = formTopicInput.value;
    const role = document.querySelector(".role-tab.is-active")?.dataset.role || "business";
    leadMsgInput.placeholder = example && (!topic || topic === example[0])
      ? example[1] : topicExamples[topic] || ROLE_CONFIG[role].msgPh;
  }
  formIndustryInput?.addEventListener("change", updateExample);
  formTopicInput?.addEventListener("change", updateExample);
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-prefill]");
    if (!trigger || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (trigger.dataset.industry) {
      document.querySelector('.role-tab[data-role="business"]').click();
      formIndustryInput.value = trigger.dataset.industry;
    }
    selectTopic(trigger.dataset.prefill);
    updateExample();
  });

  /* --------------------------------------------------------------------------
     7. MOBILE MENU
     -------------------------------------------------------------------------- */
  const burgerBtn = document.getElementById("burgerBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  matchMedia("(min-width:901px)").addEventListener("change",()=>closeMobileMenu());
  function closeMobileMenu() {
    if (!mobileMenu || !burgerBtn) return;
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
    burgerBtn.setAttribute("aria-expanded", "false");burgerBtn.setAttribute("aria-label","Открыть меню");
  }

  if (burgerBtn && mobileMenu) {
    burgerBtn.addEventListener("click", () => {
      const open = !mobileMenu.classList.contains("is-open");
      mobileMenu.classList.toggle("is-open", open);
      mobileMenu.setAttribute("aria-hidden", String(!open));
      burgerBtn.setAttribute("aria-expanded", String(open));burgerBtn.setAttribute("aria-label",open?"Закрыть меню":"Открыть меню");
    });
    mobileMenu.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", closeMobileMenu);
    });
  }

  /* --------------------------------------------------------------------------
     8. SCROLL REVEAL OBSERVER
     -------------------------------------------------------------------------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* --------------------------------------------------------------------------
     9. VERTICAL SECTION RAIL + MAGNETIC CTA
     -------------------------------------------------------------------------- */
  const sectionRail = document.getElementById("sectionRail");
  const railLinks = Array.from(document.querySelectorAll(".rail-item"));
  const railIds = railLinks.map((a) => a.dataset.rail).filter(Boolean);

  function updateRail() {
    if (!sectionRail || !railLinks.length) return;
    const probeY = window.innerHeight * 0.42;
    let activeId = railIds[0];
    let activeTheme = "dark";
    for (const id of railIds) {
      const sec = document.getElementById(id);
      if (!sec) continue;
      const r = sec.getBoundingClientRect();
      if (r.top <= probeY && r.bottom > probeY) {
        activeId = id;
        activeTheme = sec.dataset.theme || "dark";
        break;
      }
    }
    sectionRail.classList.toggle("is-light", activeTheme === "light");
    sectionRail.classList.toggle("is-dark", activeTheme !== "light");
    railLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.rail === activeId));
  }
  window.addEventListener("scroll", updateRail, { passive: true });
  window.addEventListener("resize", updateRail);
  updateRail();

  // Magnetic pull on flagship buttons (4-5px subtle tactile response)
  if (!reducedMotion && window.innerWidth > 900) {
    document.querySelectorAll(".btn-primary, .btn-header, .btn-dark-solid").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - 0.5) * 9;
        const dy = ((e.clientY - r.top) / r.height - 0.5) * 7;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }

  // Role pre-select trigger from CTA buttons (e.g., Partner CTA on /contacts.html)
  document.addEventListener("click", (e) => {
    const roleBtn = e.target.closest("[data-role-select]");
    if (roleBtn) {
      const targetTab = document.querySelector(`.role-tab[data-role="${roleBtn.dataset.roleSelect}"]`);
      if (targetTab) targetTab.click();
    }
  });


  // Copy buttons for office address & requisites (/contacts.html)
  document.querySelectorAll(".js-copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      let text = btn.dataset.copyText || "";
      if (!text && btn.dataset.copyTarget) {
        const el = document.getElementById(btn.dataset.copyTarget);
        if (el) text = el.innerText.trim();
      }
      if (!text) return;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        const prev = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = prev;
        btn.textContent = "Скопировано ✓";
        btn.classList.add("is-copied");
        window.setTimeout(() => {
          btn.textContent = prev;
          btn.classList.remove("is-copied");
        }, 2200);
      } catch (err) {
        btn.textContent="Выделите и скопируйте данные ниже";
      }
    });
  });

  if (leadForm) {
    leadForm.addEventListener("submit",event=>{
      event.preventDefault();
      const f=Object.fromEntries(new FormData(leadForm));
      const tel=f.contact.trim();
      const isMail=/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(tel);
      const isPhone=/^[+\d\s()\-]+$/.test(tel)&&/^\d{7,15}$/.test(tel.replace(/\D/g,''));
      if(!f.name.trim()||!(isMail||isPhone)){
        formStatus.textContent=!f.name.trim()?"Укажите имя.":"Укажите телефон с кодом или рабочую почту.";
        formStatus.classList.add("is-error");
        document.getElementById(!f.name.trim()?"leadName":"leadContact").focus();
        return;
      }
      const body=[f.role,f.industry,f.topic,f.message,f.name,f.org,tel].filter(Boolean).join("\r\n");
      formStatus.classList.remove("is-error");
      formStatus.textContent="Если почтовая программа не открылась, напишите на sales@agropromcifra.ru. Текст остался в форме.";
      location.href="mailto:sales@agropromcifra.ru?subject="+encodeURIComponent(f.topic || "Обсуждение проекта")+"&body="+encodeURIComponent(body);
    });
    leadForm.addEventListener("input",()=>formStatus.textContent="");
  }
  // Contextual calls near the start of the page open the same form in a side panel.
  // Keeping the original node preserves edits, role selection and field validation.
  const panelLinks = '.site-header .btn-header, .mobile-menu .mobile-cta, #heroSection a, #scale a, #industries a';
  const drawer = document.createElement('dialog');
  drawer.id = 'leadDrawer';
  drawer.setAttribute('aria-labelledby', 'leadDrawerTitle');
  drawer.innerHTML = '<div class="lead-sheet"><div class="sheet-head"><h2 id="leadDrawerTitle">Обсудить проект</h2><button class="sheet-close" aria-label="Закрыть форму" type="button"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m5 5 14 14m0-14L5 19"/></svg></button></div></div>';
  if (leadForm) document.body.append(drawer);
  const marker = document.createComment("lead form location");
  const dismiss = drawer.querySelector('button');
  let opener = null;
  let closing = false;
  function showLead(link) {
    if (drawer.open || !leadForm) return;
    opener = link.closest('.mobile-menu') ? burgerBtn : link;
    closeMobileMenu();
    drawer.querySelector('h2').textContent = link.dataset.industry ? 'Обсудить задачу' : 'Обсудить проект';
    leadForm.before(marker);
    drawer.firstElementChild.append(leadForm);
    drawer.showModal();
    drawer.scrollTop = 0;
    dismiss.focus({preventScroll:true});
  }
  function hideLead() {
    if (closing || !drawer.open) return;
    closing = true;
    const finish = () => {
      drawer.close();
      marker.replaceWith(leadForm);
      drawer.classList.remove('leaving');
      closing = false;
      opener?.focus({preventScroll:true});
    };
    drawer.classList.add('leaving');
    const exit = drawer.getAnimations().find(a => a.animationName === 'sheet-out');
    if (exit) exit.finished.then(finish, finish);
    else finish();
  }
  dismiss.addEventListener('click',hideLead);
  drawer.addEventListener('cancel',e=>{e.preventDefault();hideLead()});
  drawer.addEventListener('click',e=>{if(e.target===drawer)hideLead()});
  document.querySelectorAll('a[href$="#contact"]:not(.rail-item)').forEach(link=>{
    const opens = leadForm && link.matches(panelLinks);
    if (opens) {
      link.setAttribute('aria-haspopup','dialog');
      link.setAttribute('aria-controls',drawer.id);
    }
    link.addEventListener('click',ev=>{
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
      if (opens) {
        ev.preventDefault();
        showLead(link);
      } else if (leadForm && window.innerWidth<=900 && link.getAttribute("href")==="#contact") {
        ev.preventDefault();
        location.hash="leadForm";
        leadForm.scrollIntoView({block:"start"});
      }
    });
  });
  window.addEventListener("keydown",ev=>{
    if(ev.key==="Escape" && mobileMenu.classList.contains("is-open")){closeMobileMenu();burgerBtn.focus()}
  });
  const docBox=document.querySelector("#policy");
  function documentRoute(){
    const part=location.hash.slice(1);
    const target=[...docBox.querySelectorAll("article")].find(el=>el.dataset.doc===part);
    if(!target){if(docBox.open)docBox.close();return;}
    docBox.querySelectorAll("article").forEach(el=>el.hidden=el!==target);
    docBox.setAttribute("aria-label",target.querySelector("h2").textContent);
    docBox.showModal();
    docBox.scrollTop=0;
  }
  function closeDoc(){
    if(history.state?.doc)history.back();
    else{history.replaceState(null,"",location.pathname+location.search);docBox.close()}
  }
  document.querySelectorAll("a[data-policy]").forEach(link=>link.addEventListener("click",ev=>{
    if(ev.ctrlKey||ev.metaKey||ev.shiftKey)return;
    ev.preventDefault();history.pushState({doc:true},"",link.hash);documentRoute();
  }));
  docBox.querySelector("button").onclick=closeDoc;
  docBox.oncancel=ev=>{ev.preventDefault();closeDoc()};
  docBox.onclick=ev=>{if(ev.target===docBox)closeDoc()};
  window.addEventListener("popstate",documentRoute);
  documentRoute();
})();
