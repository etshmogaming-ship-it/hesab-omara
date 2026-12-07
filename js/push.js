/* ============================================================
   حساب العمارة — إشعارات الموبايل
   ============================================================
   بيشتغل على أندرويد (كروم) وعلى آيفون من الإصدار 16.4
   بشرط إن البرنامج مضاف على الشاشة الرئيسية.
   لو مش متاح، البرنامج بيشتغل عادي وبيوري التحديث جواه.
   ============================================================ */
(function (root) {
  'use strict';
  var CFG = root.HESAB_CONFIG || {};

  var PUSH = {
    supported: false,
    enabled: false,
    permission: 'default'
  };

  function urlB64ToUint8(base64) {
    var pad = '='.repeat((4 - base64.length % 4) % 4);
    var s = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(s);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  PUSH.init = async function () {
    PUSH.supported = !!(
      'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window &&
      CFG.VAPID_PUBLIC_KEY
    );
    if ('Notification' in window) PUSH.permission = Notification.permission;
    if (!PUSH.supported) return;
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      PUSH.enabled = !!sub && Notification.permission === 'granted';
    } catch (e) { PUSH.enabled = false; }
  };

  PUSH.enable = async function () {
    if (!PUSH.supported) {
      throw new Error('الإشعارات مش متاحة على المتصفح ده. أضف البرنامج على الشاشة الرئيسية الأول.');
    }
    var perm = await Notification.requestPermission();
    PUSH.permission = perm;
    if (perm !== 'granted') throw new Error('لازم تسمح بالإشعارات من إعدادات المتصفح.');

    var reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlB64ToUint8(CFG.VAPID_PUBLIC_KEY)
      });
    }
    await root.API.registerPush(sub.toJSON());
    PUSH.enabled = true;
    return sub;
  };

  PUSH.disable = async function () {
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (sub) {
        await root.API.unregisterPush(sub.endpoint).catch(function () { });
        await sub.unsubscribe();
      }
    } catch (e) { }
    PUSH.enabled = false;
  };

  /* بعد ما أمين الصندوق ينشر، بينادي دالة الإرسال.
     لو الدالة مش مرفوعة، بيرجع بهدوء — السكان هيشوفوا التحديث جوه البرنامج. */
  PUSH.notifyBuilding = async function (title, body) {
    if (!CFG.PUSH_FUNCTION_URL || !root.API.token) return { sent: false, reason: 'not_configured' };
    try {
      var token = await root.API.token();
      if (!token) return { sent: false, reason: 'no_token' };
      var res = await fetch(CFG.PUSH_FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ title: title, body: body })
      });
      if (!res.ok) return { sent: false, reason: 'http_' + res.status };
      var j = await res.json().catch(function () { return {}; });
      return { sent: true, count: j.sent || 0 };
    } catch (e) {
      return { sent: false, reason: 'error' };
    }
  };

  /* إشعار محلي فوري (من غير سيرفر) — بيشتغل والبرنامج مفتوح */
  PUSH.local = function (title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try { new Notification(title, { body: body, icon: 'icons/icon-192.png', tag: 'hesab' }); } catch (e) { }
  };

  root.PUSH = PUSH;
})(typeof window !== 'undefined' ? window : globalThis);
