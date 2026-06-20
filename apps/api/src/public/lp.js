(function() {
  try {
    var w = window, d = document, n = navigator;
    var s = d.currentScript || d.querySelector('script[src*="lp.js"]');
    if (!s) return;

    var urlObj = new URL(s.src);
    var token = urlObj.searchParams.get('token');
    if (!token) return;

    var apiUrl = urlObj.origin;
    var endpoint = apiUrl + '/collect?token=' + token;

    var sid = sessionStorage.getItem('lp_sid');
    if (!sid) {
      sid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
      sessionStorage.setItem('lp_sid', sid);
    }

    var getDevice = function() {
      var width = w.innerWidth;
      if (width < 768) return 'mobile';
      if (width < 1024) return 'tablet';
      return 'desktop';
    };

    var getUtm = function(param) {
      var match = RegExp('[?&]' + param + '=([^&]*)').exec(w.location.search);
      return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : undefined;
    };

    var send = function() {
      var payload = {
        token: token,
        page_url: w.location.href,
        referrer: d.referrer,
        utm_source: getUtm('utm_source'),
        utm_medium: getUtm('utm_medium'),
        utm_campaign: getUtm('utm_campaign'),
        device_type: getDevice(),
        session_id: sid,
        ts: Date.now()
      };
      
      var data = JSON.stringify(payload);
      if (n.sendBeacon) {
        n.sendBeacon(endpoint, data);
      } else {
        fetch(endpoint, { method: 'POST', body: data, keepalive: true });
      }
    };

    send();

    var patch = function(type) {
      var orig = history[type];
      return function() {
        var rv = orig.apply(this, arguments);
        send();
        return rv;
      };
    };

    if (w.history) {
      w.history.pushState = patch('pushState');
      w.history.replaceState = patch('replaceState');
    }
    w.addEventListener('popstate', send);
  } catch(e) {}
})();
