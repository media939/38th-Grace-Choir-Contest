import { slots as defaultSlots, parseVideos } from './festival.js';
import { parseLive, isLiveNow } from './live.js';
const $ = id => document.getElementById(id);
let slots = defaultSlots, expanded = false;
let liveSettings = null;
const create = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
};
function view(el, vertical) {
  $('media').replaceChildren(el);
  $('viewer').classList.toggle('short', !!vertical);
  $('viewer').showModal();
}
$('close').onclick = () => $('viewer').close();
$('viewer').onclose = () => $('media').replaceChildren();
function play(slot) {
  if (slot.youtube) {
    const frame = create('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + slot.youtube + '?autoplay=1';
    frame.title = slot.name;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    const panel = create('div');
    const link = create('a', 'btn outline', 'YouTube에서 보기');
    link.href = 'https://www.youtube.com/watch?v=' + slot.youtube;
    link.target = '_blank'; link.rel = 'noopener';
    panel.append(frame, link);
    view(panel, slot.kind === 'short');
  }
}
function videoCover(slot) {
  const cover = create('span', 'cover');
  cover.setAttribute('aria-hidden', 'true');
  if (!slot.youtube) {
    cover.append(create('span', 'music-note', '♫'));
    return cover;
  }

  // YouTube may return a tiny placeholder instead of a missing image error.
  const base = 'https://i.ytimg.com/vi/' + slot.youtube + '/';
  const sources = [
    ...(slot.kind === 'full' || slot.kind === 'short' ? [base + 'maxresdefault.jpg'] : []),
    base + 'hqdefault.jpg',
    'https://img.youtube.com/vi/' + slot.youtube + '/mqdefault.jpg'
  ];
  const image = create('img', 'thumbnail');
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  function tryNext() {
    const src = sources.shift();
    if (src) {
      image.src = src;
    } else {
      image.remove();
      cover.classList.add('fallback');
      cover.prepend(create('span', 'fallback-name', slot.name));
    }
  }
  image.onerror = tryNext;
  image.onload = () => {
    if (image.naturalWidth <= 120) return tryNext();
    image.classList.add('loaded');
  };
  cover.append(image, create('span', 'play-mark'));
  tryNext();
  return cover;
}
function enablePlayback(button, slot) {
  button.type = 'button';
  button.setAttribute('aria-label', [slot.name, slot.song, '영상 재생'].filter(Boolean).join(' · '));
  button.onclick = () => play(slot);
}
function card(slot) {
  const el = create(slot.youtube ? 'button' : 'article', 'card');
  const copy = create('span', 'copy');
  copy.append(create('strong', '', slot.name));
  if (slot.song) copy.append(create('small', '', slot.song));
  if (!slot.youtube) copy.append(create('small', '', '영상 준비 중'));
  el.append(videoCover(slot), copy);
  if (slot.youtube) enablePlayback(el, slot);
  return el;
}
function renderGroups() {
  const normalize = value => value.toLowerCase().replace(/[\s·]/g,'');
  const filter = $('filter').value, query = normalize($('search').value);
  const groups = slots.filter(s => s.kind !== 'full' && s.kind !== 'short'
    && (!filter || s.kind === filter || (filter === 'ready' && (s.youtube)))
    && normalize(s.name + ' ' + s.song).includes(query));
  const compact = !filter && !query;
  $('group-grid').replaceChildren(...(expanded || !compact ? groups : groups.slice(0,8)).map(card));
  $('expand').hidden = !compact;
  $('expand').textContent = expanded ? '찬양 영상 접기' : '전체 ' + groups.length + '개 찬양 영상 보기';
  $('load-state').textContent = groups.length ? '' : '표시할 영상이 없습니다.';
}
function render() {
  renderGroups();
  $('short-grid').replaceChildren(...slots.filter(s=>s.kind==='short').map(card));
  const full = slots.find(s=>s.kind==='full');
  $('full-name').textContent = full.name;
  $('full-state').textContent = full.song || (full.youtube ? '' : '영상 준비 중');
  if (full.youtube) {
    const button = $('full-play');
    button.querySelector('.cover').replaceWith(videoCover(full));
    button.disabled = false;
    $('full-cta').hidden = false;
    enablePlayback(button, full);
  }
}
function renderLive() {
  const active = isLiveNow(liveSettings);
  const button = $('live-button');
  if (liveSettings) button.href = liveSettings.url;
  button.classList.toggle('is-live', active);
  button.setAttribute('aria-label', active
    ? '생방송 중 · 생방송 보기 (YouTube 새 창)'
    : '생방송 보기 (YouTube 새 창)');
  $('live-status').hidden = !active;
  $('live-cta').hidden = !active;
}
async function refreshLive() {
  try {
    const response = await fetch('/live.json', {cache:'no-store'});
    if (!response.ok) throw Error('생방송 상태를 불러올 수 없습니다.');
    liveSettings = parseLive(await response.json());
  } catch {
    // 일시적인 통신 오류에도 페이지에 포함된 유효한 예약 설정으로 계속 동작합니다.
  }
  renderLive();
}
async function start() {
  try {
    liveSettings = parseLive(JSON.parse($('live-config').textContent));
  } catch {
    liveSettings = null;
  }
  renderLive();
  refreshLive();
  setInterval(() => { if (!document.hidden) renderLive(); }, 1000);
  setInterval(() => { if (!document.hidden) refreshLive(); }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { renderLive(); refreshLive(); }
  });
  window.addEventListener('pageshow', renderLive);
  for (let i=0;i<5;i++) {
    const button = create('button');
    const photo = create('img');
    photo.src = '/photo/' + i + '.jpg'; photo.loading = 'lazy'; photo.alt = '2025년 제37회 은혜성가제 현장 사진 ' + (i+1);
    button.append(photo); button.onclick = () => view(photo.cloneNode());
    $('photos').append(button);
  }
  $('filter').onchange = renderGroups; $('search').oninput = renderGroups;
  $('expand').onclick = () => {expanded = !expanded; renderGroups();};
  render();
  try {
    const response = await fetch('/videos.json', {cache:'no-store'});
    if (!response.ok) throw Error('영상 목록을 불러올 수 없습니다.');
    slots = parseVideos(await response.json());
    render();
  }
  catch { $('load-state').textContent = '영상 목록을 불러오지 못했습니다. 페이지를 새로고침해 주세요.'; }
}
start();
