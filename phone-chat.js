/* Phones: the chat window goes up to the top and stays still. When the keyboard opens only its bottom edge moves,
   the page behind never jumps, the keyboard stays open after sending, and the last message is always visible.
   phoneChat({ panel, log, fields: [inputs], buttons: [elements], isOpen: () => bool, max: px }) */
window.phoneChat = ({ panel, log, fields, buttons, isOpen, max }) => {
  const vv = window.visualViewport, touch = matchMedia('(pointer: coarse)').matches;
  // the Send button and the options must not take the focus, or the phone closes the keyboard
  buttons.forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
  // room changed (keyboard, options): keep the last message in view
  const seeLast = () => {
    const bubble = [...log.querySelectorAll('[data-last]')].pop(), L = log.getBoundingClientRect();
    log.scrollTop = log.scrollHeight;
    if (!bubble) return;
    const over = L.top + 10 - bubble.getBoundingClientRect().top;
    if (over > 0) log.scrollTop -= over; // longer than the window: start from its first line
  };
  if (window.ResizeObserver) new ResizeObserver(seeLast).observe(log);
  if (!vv || !touch) return { seeLast };
  let view = 0, wide = 0, kb = 0;
  const small = () => innerWidth <= max, typing = () => fields.includes(document.activeElement);
  const place = (h) => { Object.assign(panel.style, { top: vv.offsetTop + 8 + 'px', bottom: 'auto', height: h - 16 + 'px', maxHeight: 'none' }); };
  const unplace = () => { panel.style.top = panel.style.bottom = panel.style.height = panel.style.maxHeight = ''; };
  const fit = () => {
    if (!isOpen() || !small()) { unplace(); if (!typing()) { view = vv.height; wide = innerWidth; } return; }
    if (innerWidth !== wide) { wide = innerWidth; view = innerHeight; kb = 0; }
    if (vv.height < view - 120) { kb = vv.height; place(vv.height); }
    else { if (!typing()) view = Math.max(view, vv.height); if (!typing()) unplace(); }
  };
  view = vv.height; wide = innerWidth;
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
  let x = 0, y = 0;
  fields.forEach((f) => {
    f.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    f.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      if (!small() || document.activeElement === f || Math.hypot(t.clientX - x, t.clientY - y) > 10) return;
      e.preventDefault(); // Safari pushes the whole page up on a normal focus: make room first, then focus without scrolling
      place(kb || Math.round(view * 0.58));
      f.focus({ preventScroll: true });
    });
    const back = () => { if (vv.height >= view - 120) unplace(); };
    f.addEventListener('blur', () => setTimeout(() => { if (!typing()) back(); }, 120));
    f.addEventListener('focus', () => setTimeout(back, 900)); // hardware keyboard
  });
  document.addEventListener('touchmove', (e) => {
    if (!isOpen() || !small() || !e.target.closest) return;
    const inLog = log.contains(e.target), inPanel = panel.contains(e.target);
    if (inLog ? log.scrollHeight <= log.clientHeight : inPanel || panel.style.top) e.preventDefault();
  }, { passive: false });
  return { seeLast };
};
