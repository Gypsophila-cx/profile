(() => {
  'use strict';
  const article = document.querySelector('.prose');
  if (!article) return;
  const outline = document.querySelector('.contents');
  const wide = matchMedia('(min-width: 82rem)');
  if (outline) {
    const list = outline.querySelector('#outline');
    const summary = outline.querySelector('summary');
    const close = restore => {
      outline.open = false;
      if (restore) summary.focus({preventScroll:true});
    };
    const targets = Array.from(list.querySelectorAll('a[href^="#"]'), link => {
      let id = link.hash.slice(1);
      try { id = decodeURIComponent(id); } catch {}
      return {link, heading:document.getElementById(id)};
    }).filter(item => item.heading && article.contains(item.heading));
    let active, pending = false;
    function update() {
      pending = false;
      if (!outline.open) return;
      let current = targets[0];
      for (const item of targets) {
        if (item.heading.getBoundingClientRect().top > Math.min(innerHeight / 3, 160)) break;
        current = item;
      }
      if (!current || active === current) return;
      active?.link.removeAttribute('aria-current');
      active = current;
      active.link.setAttribute('aria-current','location');
      const box = list.getBoundingClientRect(), mark = active.link.getBoundingClientRect();
      if (mark.top < box.top + 52 || mark.bottom > box.bottom - 10) {
        list.scrollTop += mark.top - box.top - box.height * .38;
      }
    }
    function schedule() {
      if (pending || !outline.open) return;
      pending = true;
      requestAnimationFrame(update);
    }
    outline.classList.add('floating');
    outline.addEventListener('toggle', () => {
      if (outline.open) { active?.link.removeAttribute('aria-current'); active = null; schedule(); }
    });
    list.querySelector('button').addEventListener('click', () => close(true));
    list.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link) return;
      const target = targets.find(item => item.link === link)?.heading;
      if (target) {
        target.setAttribute('tabindex','-1');
        target.focus({preventScroll:true});
      }
      if (!wide.matches) close(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && outline.open && !document.querySelector('dialog[open]')) close(true);
    });
    document.addEventListener('pointerdown', event => {
      if (!wide.matches && outline.open && !outline.contains(event.target)) close(false);
    });
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
  }
  const dialog = document.getElementById('viewer');
  if (!dialog?.showModal) return;
  const canvas = dialog.querySelector('.canvas');
  const photo = canvas.querySelector('img');
  const caption = dialog.querySelector('.caption');
  let level = 0, source;
  function resize(step = 0) {
    const cx = (canvas.scrollLeft + canvas.clientWidth / 2) / canvas.scrollWidth;
    const cy = (canvas.scrollTop + canvas.clientHeight / 2) / canvas.scrollHeight;
    level = Math.max(0,Math.min(5,level + step));
    const ratio = source.naturalWidth / source.naturalHeight;
    const width = Math.min(canvas.clientWidth - 20,(canvas.clientHeight - 20)*ratio);
    photo.style.width = Math.round(width * Math.pow(1.5,level)) + 'px';
    canvas.scrollLeft = canvas.scrollWidth * cx - canvas.clientWidth / 2;
    canvas.scrollTop = canvas.scrollHeight * cy - canvas.clientHeight / 2;
    dialog.querySelector('[data-zoom="-1"]').disabled = !level;
    dialog.querySelector('[data-zoom="1"]').disabled = level === 5;
    photo.style.cursor = level ? 'zoom-out' : 'zoom-in';
  }
  for (const image of article.querySelectorAll('img')) {
    if (image.closest('pre,code,button,svg,mjx-container,.emoji')) continue;
    const anchor = image.closest('a');
    if (anchor && anchor.href !== image.src && !/\.(png|jpe?g|gif|webp|svg|avif)([?#]|$)/i.test(anchor.href)) continue;
    const legend = image.closest('figure')?.querySelector('figcaption');
    const label = image.alt.trim().replace(/^(?:something is wrong!?|image \d+|diagram)$/i,'') ||
      legend?.textContent.trim() || '';
    const trigger = anchor || image;
    if (!anchor) {
      trigger.tabIndex = 0;
      trigger.setAttribute('role','button');
    }
    trigger.classList.add('magnify');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-label', (document.documentElement.lang === 'en' ? 'Enlarge image' : '放大图片') + (label ? ' · ' + label : ''));
    trigger.addEventListener('click', event => {
      if (!image.naturalWidth || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      source = image;
      level = 0;
      photo.alt = label;
      photo.src = anchor?.href || image.currentSrc || image.src;
      if (legend) caption.replaceChildren(...Array.from(legend.childNodes, node => node.cloneNode(true)));
      else caption.textContent = label;
      dialog.showModal();
      resize();
      dialog.querySelector('.dismiss').focus();
    });
    trigger.addEventListener('keydown', e => {
      if (e.key === ' ' || (!anchor && e.key === 'Enter')) { e.preventDefault(); trigger.click(); }
    });
  }
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target === canvas || e.target.closest('.dismiss')) dialog.close();
    if (e.target === photo) resize(level ? -level : 2);
    const step = e.target.dataset.zoom;
    if (step !== undefined) resize(Number(step) || -level);
  });
  dialog.addEventListener('keydown', e => {
    if (['+', '=', '-', '0'].includes(e.key)) {
      e.preventDefault();
      resize(e.key === '0' ? -level : e.key === '-' ? -1 : 1);
    }
  });
  window.addEventListener('resize', () => { if (dialog.open) resize(); });
  dialog.addEventListener('close', () => { photo.removeAttribute('src'); });
})();
