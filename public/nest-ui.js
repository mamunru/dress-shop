// Front-end polish layer: daily-deal countdown + small UI helpers.
// Loaded after app.js so the storefront logic stays intact.
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');

// Countdown to the next local midnight (resets daily).
function tick() {
  const now = new Date();
  const end = new Date(now); end.setHours(24, 0, 0, 0);
  let s = Math.max(0, Math.floor((end - now) / 1000));
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  if ($('#ch')) $('#ch').textContent = pad(h);
  if ($('#cm')) $('#cm').textContent = pad(m);
  if ($('#cs')) $('#cs').textContent = pad(s);
}
tick(); setInterval(tick, 1000);

// Pause the marquee while the user hovers/focuses it (CSS also pauses on :hover).
const mq = $('.mq');
if (mq) mq.addEventListener('mouseenter', () => mq.classList.add('hold'));
if (mq) mq.addEventListener('mouseleave', () => mq.classList.remove('hold'));

// Keep hero copy clear of the taller header on small screens.
const hd = $('#hd');
const setH = () => document.documentElement.style.setProperty('--hh', (hd ? hd.offsetHeight : 120) + 'px');
setH(); addEventListener('resize', setH);
