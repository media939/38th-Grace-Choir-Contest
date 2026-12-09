export function parseLive(settings) {
  if (!settings || typeof settings.url !== 'string') {
    throw new Error('live.json의 유튜브 주소를 확인해 주세요.');
  }
  const url = new URL(settings.url);
  if (url.protocol !== 'https:' || url.username || url.password || url.port
    || !['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(url.hostname)) {
    throw new Error('생방송 주소는 https://로 시작하는 유튜브 주소여야 합니다.');
  }
  const mode = settings.mode ?? 'manual';
  if (mode === 'manual') {
    if (typeof settings.isLive !== 'boolean') throw new Error('수동 모드의 isLive는 true 또는 false여야 합니다.');
    return { url: url.href, mode, isLive: settings.isLive };
  }
  if (mode !== 'scheduled') throw new Error('방송 표시 모드는 scheduled 또는 manual이어야 합니다.');
  const zonedDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
  for (const value of [settings.startsAt, settings.endsAt]) {
    if (typeof value !== 'string' || !zonedDate.test(value) || !Number.isFinite(Date.parse(value))) {
      throw new Error('방송 시작·종료 시간에 날짜와 시간대(-08:00 등)를 함께 입력해 주세요.');
    }
  }
  if (Date.parse(settings.endsAt) <= Date.parse(settings.startsAt)) {
    throw new Error('방송 종료 시간은 시작 시간보다 뒤여야 합니다.');
  }
  return { url: url.href, mode, startsAt: settings.startsAt, endsAt: settings.endsAt };
}

export function isLiveNow(settings, now = Date.now()) {
  if (!settings) return false;
  if (settings.mode === 'manual') return settings.isLive;
  return settings.mode === 'scheduled'
    && now >= Date.parse(settings.startsAt)
    && now < Date.parse(settings.endsAt);
}
