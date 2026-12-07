(function () {
  var s = document.currentScript;
  var to = s && s.getAttribute('data-redirect');
  if (to) location.replace(to);
})();
