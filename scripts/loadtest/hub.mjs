/** The part of a Supabase client that makeRoom uses, delivering in memory and counting broadcasts. */
export function memoryHub(count = { sent: 0, received: 0 }) {
  const topics = new Map(); // topic -> channels on it
  const on = topic => topics.get(topic) ?? topics.set(topic, []).get(topic);
  const later = fn => setTimeout(fn, 0);
  return () => ({
    channel(topic, opts) {
      const handlers = {}, members = on(topic);
      const emit = (c, type, payload) => c.handlers[type]?.(payload);
      const ch = {
        key: opts.config.presence?.key, meta: null, handlers,
        on(type, filter, fn) { handlers[`${type}:${filter.event}`] = fn; return ch; },
        subscribe(fn) { later(() => { members.push(ch); fn('SUBSCRIBED'); later(() => emit(ch, 'presence:sync')); }); return ch; },
        presenceState: () => Object.fromEntries(members.filter(c => c.meta).map(c => [c.key, [{ ...c.meta }]])),
        async track(meta) {
          const currentPresences = ch.meta ? [ch.meta] : [];
          ch.meta = meta;
          later(() => members.forEach(c => { emit(c, 'presence:join', { key: ch.key, currentPresences }); emit(c, 'presence:sync'); }));
          return 'ok';
        },
        async send(msg) {
          const payload = JSON.stringify(msg.payload);
          count.sent++;
          members.forEach(c => { if (c !== ch) { count.received++; later(() => emit(c, `broadcast:${msg.event}`, { payload: JSON.parse(payload) })); } });
        },
        leave() {
          const i = members.indexOf(ch); if (i >= 0) members.splice(i, 1);
          if (ch.meta) later(() => members.forEach(c => { emit(c, 'presence:leave', { key: ch.key, currentPresences: [] }); emit(c, 'presence:sync'); }));
        },
      };
      return ch;
    },
    async removeChannel(ch) { ch.leave(); return 'ok'; },
  });
}
