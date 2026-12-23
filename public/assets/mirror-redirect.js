(function () {
  'use strict';
  var dest = document.documentElement.getAttribute('data-primary-url');
  if (!dest) return;
  try {
    var target = new URL(dest, location.href);
    if (location.search && !target.search) target.search = location.search;
    if (location.hash && !target.hash) target.hash = location.hash;
    if (target.origin === location.origin && target.pathname === location.pathname && target.search === location.search) return;
    location.replace(target.href);
  } catch (err) {
    location.replace(dest);
  }
})();
