(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});

  const SHAPES = {
    volume: '<path d="M3 9h4l5-4v14l-5-4H3z" /><path d="M16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3z" /><path d="m16 9 5 6m0-6-5 6" />',
    play: '<path d="M7 4h3v2h3v2h3v2h3v4h-3v2h-3v2h-3v2H7z" fill="currentColor" stroke="none" />',
    resume: '<path d="M4 10a8 8 0 1 1 1.5 7.3M4 4v6h6" /><path d="m11 9 4 3-4 3z" fill="currentColor" stroke="none" />',
    pause: '<path d="M7 5h4v14H7zm6 0h4v14h-4z" fill="currentColor" stroke="none" />',
    keyboard: '<rect x="2" y="5" width="20" height="14" rx="1.5" /><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01m4 0h.01m4 0h.01m4 0h.01M8 16h8" />',
    pad: '<path d="M7.2 7h9.6a4 4 0 0 1 3.9 3.3l1 5.1a2.1 2.1 0 0 1-3.5 2l-3.2-3H9l-3.2 3a2.1 2.1 0 0 1-3.5-2l1-5.1A4 4 0 0 1 7.2 7Z" /><path d="M8 9.4v4m-2-2h4m6.3-.8h.01m2.4 1.8h.01" />',
    trophy: '<path d="M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 4v5m-4 1h8" /><path d="M12 6v5" />',
    left: '<path d="m12 6-6 6 6 6M6 12h13" />',
    right: '<path d="m12 6 6 6-6 6m6-6H5" />',
    up: '<path d="m6 12 6-6 6 6m-6-6v13" />',
    back: '<path d="m11 6-6 6 6 6m-6-6h14" />',
    help: '<circle cx="12" cy="12" r="9" /><path d="M9.6 9.1a2.5 2.5 0 0 1 4.9.6c0 1.7-2.5 2-2.5 3.7m0 2.7h.01" />',
    heart: '<path d="M3 4h6v2h2v2h2V6h2V4h6v2h2v7h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2H3v-2H1V6h2z" fill="currentColor" stroke="none" />',
    close: '<path d="m6 6 12 12M18 6 6 18" />',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2" /><path d="M10 18h4" />',
    external: '<path d="M14 4h6v6M20 4l-8 8" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />',
    video: '<rect x="2" y="5" width="20" height="14" rx="2" /><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />',
    live: '<path d="M4 6h12v9H4zM16 9l4-2v7l-4-2" /><path d="M8 19h4" />',
    users: '<circle cx="9" cy="8" r="3.2" /><path d="M3 20a6 6 0 0 1 12 0M16 5.2a3 3 0 0 1 0 5.8m1 3.2a5.4 5.4 0 0 1 4 5.8" />',
  };

  SA.iconMarkup = function iconMarkup(name, className) {
    const cls = className ? ` class="${className}"` : "";
    return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${cls}>${SHAPES[name] || ""}</svg>`;
  };

  SA.studioMarkMarkup = function studioMarkMarkup() {
    return '<svg viewBox="0 0 20 20" width="24" height="24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' +
      '<path fill-rule="evenodd" d="M7 1h6v1h1v7H6V2h1zm1 2v4h4V3zM2 10h7v8H1v-7h1zm1 2v4h4v-4zm8-2h7v1h1v7h-8zm2 2v4h4v-4z" />' +
      '<path d="M8 6h1V5h1V4h2v1h-1v1h-1v1H8zm-5 9h1v-1h1v-1h2v1H6v1H5v1H3zm10 0h1v-1h1v-1h2v1h-1v1h-1v1h-2z" opacity=".7" />' +
      "</svg>";
  };
})();
