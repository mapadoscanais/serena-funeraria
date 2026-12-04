// Live stream of a ceremony: who can watch, and what the page shows before, during and after.

export const STREAM_ACCESS = {
  public: 'Aberta, aparece na lista de velórios',
  link: 'Só quem tem o link da homenagem',
  password: 'Com senha, a família repassa',
};

export const REPLAY_DAYS = { 0: 'Sem gravação', 7: 'Gravação por 7 dias', 30: 'Gravação por 30 dias', 90: 'Gravação por 90 dias', 365: 'Gravação por 1 ano' };

export const STREAM_OPENS_MIN = 15;

export function embedFor(url) {
  // Sample data only: admins can save https links alone, so a local image never comes from the painel.
  if (/^\/img\/[a-z0-9-]+\.jpg$/.test(url ?? '')) return { kind: 'poster', src: url };
  const youtube = /(?:youtube\.com\/(?:watch\?v=|live\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(url ?? '');
  if (youtube) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${youtube[1]}` };
  const vimeo = /vimeo\.com\/(?:event\/)?(\d+)/.exec(url ?? '');
  if (vimeo) return { kind: 'vimeo', src: `https://player.vimeo.com/video/${vimeo[1]}` };
  return url ? { kind: 'link', src: url } : null;
}

export function streamState(ceremony, now) {
  const start = Date.parse(ceremony.startsAt);
  const end = start + (ceremony.durationMin || 120) * 60000;
  const replayUntil = end + Number(ceremony.replayDays || 0) * 86400e3;
  if (now < start - STREAM_OPENS_MIN * 60000) return { state: 'scheduled', opensAt: new Date(start - STREAM_OPENS_MIN * 60000).toISOString() };
  if (now <= end) return { state: 'live' };
  if (now <= replayUntil) return { state: 'replay', replayUntil: new Date(replayUntil).toISOString() };
  return { state: 'ended' };
}

// What any visitor may see. The link and the password never leave the server for locked streams.
export function publicStream(ceremony, now) {
  if (!ceremony.streamUrl) return null;
  const access = ceremony.streamAccess || 'link';
  const timing = streamState(ceremony, now);
  const locked = access === 'password';
  const paused = timing.state === 'live' && Boolean(ceremony.streamPaused);
  const playable = !paused && (timing.state === 'live' || timing.state === 'replay');
  return {
    ...timing,
    access,
    locked,
    paused,
    liveWall: Boolean(ceremony.liveWall),
    replayDays: Number(ceremony.replayDays || 0),
    embed: playable && !locked ? embedFor(ceremony.streamUrl) : null,
  };
}

export function publicCeremony(ceremony, now) {
  const { streamUrl, streamPassword, streamAccess, replayDays, liveWall, streamPaused, ...rest } = ceremony;
  return { ...rest, stream: publicStream(ceremony, now) };
}
