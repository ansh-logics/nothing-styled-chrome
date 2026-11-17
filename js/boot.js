// Runs before first paint (classic script in <head>) so the page never flashes
// the wrong theme. chrome.storage stays the source of truth; this is a mirror.
(function () {
  var root = document.documentElement;
  var theme = 'nothing';
  var mode = 'system';
  try {
    var saved = JSON.parse(localStorage.getItem('ht-boot') || '{}');
    if (saved.theme === 'nothing' || saved.theme === 'apple') theme = saved.theme;
    if (saved.mode === 'light' || saved.mode === 'dark' || saved.mode === 'system') mode = saved.mode;
  } catch (e) {}
  if (mode === 'system') {
    mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.dataset.theme = theme;
  root.dataset.mode = mode;
})();
