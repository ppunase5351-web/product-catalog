// Register the service worker (PWA) if the browser supports it
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('Service worker registered, scope:', reg.scope))
      .catch(err => console.error('Service worker registration failed:', err));
  });
}
