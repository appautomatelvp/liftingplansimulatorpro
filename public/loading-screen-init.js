(function () {
  var y = document.getElementById('app-loading-year');
  if (y) y.textContent = String(new Date().getFullYear());
  var lang = 'en';
  try {
    var params = new URLSearchParams(window.location.search || '');
    var qLang = params.get('lang');
    if (localStorage.getItem('safelift-en-init') !== '1') {
      if (localStorage.getItem('safelift3d.lang') === '"vi"') {
        localStorage.removeItem('safelift3d.lang');
      }
      localStorage.setItem('safelift-en-init', '1');
    }
    if (qLang === 'en' || qLang === 'vi') {
      lang = qLang;
      localStorage.setItem('safelift3d.lang', JSON.stringify(qLang));
    } else {
      var savedLang = localStorage.getItem('safelift3d.lang');
      if (savedLang) {
        var cleaned = savedLang.replace(/^"|"$/g, '');
        if (cleaned === 'en' || cleaned === 'vi') lang = cleaned;
      } else if (document.referrer && document.referrer.indexOf('/vi/') !== -1) {
        lang = 'vi';
      }
    }
  } catch (e) {}
  document.documentElement.lang = lang;
  var status = document.getElementById('app-loading-status');
  var developer = document.getElementById('app-loading-developer');
  if (lang === 'en') {
    if (status) status.textContent = 'Loading Physics Engine…';
    if (developer) developer.textContent = 'Developed by Lê Việt Phương (Mr)';
  } else {
    if (status) status.textContent = 'Đang tải Physics Engine…';
    if (developer) developer.textContent = 'Phát triển bởi Lê Việt Phương (Mr)';
  }
})();
