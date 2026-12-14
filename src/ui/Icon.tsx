/** The glass UI's line icons (24×24, 1.8 stroke), the same paths as design-system/icons. Static markup only. */
const PATHS = {
  'pin': '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  'chevron': '<path d="M7 10l5 5 5-5"/>',
  'help': '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7"/><path d="M12 16.8h.01"/>',
  'camera': '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.4-2h5.8l1.4 2h2.2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.4"/>',
  'sound-on': '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.8a7.5 7.5 0 0 1 0 10.4"/>',
  'sound-off': '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  'deco-stone': '<path d="M11.264 2.205A4 4 0 0 0 6.42 4.211l-4 8a4 4 0 0 0 1.359 5.117l6 4a4 4 0 0 0 4.438 0l6-4a4 4 0 0 0 1.576-4.592l-2-6a4 4 0 0 0-2.53-2.53z"/><path d="M11.99 22 14 12l7.822 3.184"/><path d="M14 12 8.47 2.302"/>',
  'deco-stick': '<path d="M3 21l5-4 3-5 5-2 5-7"/><path d="M16 10h5"/><path d="M11 12V4"/><path d="M8 17h7"/>',
  'deco-carrot': '<path d="M15 16a1 1 0 0 0-7-7q-4 4-5.987 12.385a.5.5 0 0 0 .602.602Q11 20 15 16l-3-3"/><path d="M15 9q4 4 7 0-3-4-7 0 4-4 0-7-4 3 0 7"/><path d="m8 15-2.58-2.58"/>',
  'deco-button': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="10.4" cy="10.4" r=".9" fill="currentColor" stroke="none"/><circle cx="13.6" cy="10.4" r=".9" fill="currentColor" stroke="none"/><circle cx="10.4" cy="13.6" r=".9" fill="currentColor" stroke="none"/><circle cx="13.6" cy="13.6" r=".9" fill="currentColor" stroke="none"/>',
  'deco-hat': '<path d="M7 16.2V5.5A1.5 1.5 0 0 1 8.5 4h7A1.5 1.5 0 0 1 17 5.5v10.7"/><path d="M7 12.5h10"/><path d="M2.5 17.6c0-1 4.25-1.6 9.5-1.6s9.5.6 9.5 1.6-4.25 1.6-9.5 1.6-9.5-.6-9.5-1.6z"/>',
  'deco-bucket': '<path d="M4 7a8 4 0 1 0 16 0 8 4 0 1 0-16 0"/><path d="M4 7c0 .664.088 1.324.263 1.965L7 19c.5 1.5 2.239 2 5 2s4.5-.5 5-2c.333-1 1.246-4.345 2.737-10.035A7.45 7.45 0 0 0 20 7"/>',
  'deco-scarf': '<path d="M3.5 5.5c2.5 1.6 5.4 2.4 8.5 2.4s6-.8 8.5-2.4V9c-2.5 1.6-5.4 2.4-8.5 2.4S6 10.6 3.5 9z"/><path d="M13.2 11.3 14.4 19h3.4l-1.1-8.4"/><path d="M15 19v2.5M17.2 19v2.5"/>',
  'decorate': '<path d="M12 3.5l1.7 4.4 4.6 1.6-4.6 1.6L12 15.5l-1.7-4.4-4.6-1.6 4.6-1.6z"/><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  'erase': '<path d="M4 15.5l8.6-8.6a2 2 0 0 1 2.8 0l2.7 2.7a2 2 0 0 1 0 2.8L11 19.5H8z"/><path d="M9 10.5l5.5 5.5"/><path d="M11 19.5h9"/>',
  'talk': '<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-8l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  'roll': '<path d="M5 8.2A8 8 0 0 1 18.6 7.6"/><path d="M19 4.6l-.4 3-3-.4"/><circle cx="12" cy="14.5" r="6"/><path d="M3 21.5h18"/>',
  'throw': '<circle cx="16.5" cy="7.5" r="3.5"/><path d="M4 20c1.8-4.2 4.6-7.2 8.2-8.8"/><path d="M4.5 14.2c1.4-1.9 3-3.3 4.8-4.2"/><path d="M10 20.2c1.5-1.8 3.2-3.1 5-3.9"/>',
  'letter': '<path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16V8A1.5 1.5 0 0 1 5 6.5z"/><path d="m4.5 8 7.5 5.5L19.5 8"/>',
  'signout': '<path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14"/><path d="M10.5 12H20"/><path d="M16.5 8.5 20 12l-3.5 3.5"/>',
  'chevron-left': '<path d="M15 5.5 8.5 12l6.5 6.5"/>',
  'chevron-right': '<path d="M9 5.5 15.5 12 9 18.5"/>',
  'close': '<path d="M6 6l12 12M18 6 6 18"/>',
  'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  'snowflake': '<path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9.5 3.8 12 6l2.5-2.2M9.5 20.2 12 18l2.5 2.2M3.6 10.2l3.3-.7-1-3.2M20.4 13.8l-3.3.7 1 3.2M3.6 13.8l3.3.7-1 3.2M20.4 10.2l-3.3-.7 1-3.2"/>',
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, class: cls }: { name: IconName; size?: number; class?: string }) {
  return <svg class={'sv-ico' + (cls ? ' ' + cls : '')} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PATHS[name] }} />;
}
