(function () {
  'use strict';
  var dest = document.documentElement.getAttribute('data-primary-url');
  if (!dest) return;
  try {
    var target = new URL(dest, location.href);
    if (target.origin === location.origin && target.pathname === location.pathname) return;
    location.replace(target.href);
  } catch (err) {
    location.replace(dest);
  }
})();
