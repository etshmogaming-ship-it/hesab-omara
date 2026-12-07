/* ============================================================
   حساب العمارة — الهيكل: توست، شيت، هيدر، ناف بار
   ============================================================ */
(function (root) {
  'use strict';
  var HC = root.HC;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(msg, ms) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, ms || 2600);
  }

  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt).then(function () { return true; })
        .catch(function () { return legacyCopy(txt); });
    }
    return Promise.resolve(legacyCopy(txt));
  }
  function legacyCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function openSheet(html, opts) {
    var el = document.getElementById('sheet');
    el.innerHTML = '<div class="sheet-backdrop" data-act="close-sheet"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
    el.hidden = false;
    document.body.classList.add('no-scroll');
    if (opts && opts.focus) {
      setTimeout(function () {
        var i = el.querySelector(opts.focus);
        if (i) { i.focus(); if (i.select) i.select(); }
      }, 120);
    }
  }
  function closeSheet() {
    var el = document.getElementById('sheet');
    el.hidden = true;
    el.innerHTML = '';
    document.body.classList.remove('no-scroll');
  }

  function topBar(o) {
    var right = o.back
      ? '<button class="icon-btn" data-act="back" aria-label="رجوع">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="#0e7a63" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button>'
      : (o.gear !== false
        ? '<button class="icon-btn" data-act="go" data-to="' + (o.gearTo || 'report') + '" aria-label="الحساب والإعدادات">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="#0e7a63" stroke-width="2" stroke-linecap="round">' +
              '<circle cx="12" cy="12" r="3"></circle>' +
              '<path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"></path>' +
            '</svg></button>'
        : '');
    return '<header class="top">' +
      '<div><div class="bname">' + esc(o.title) + '</div>' +
      (o.sub ? '<div class="sub">' + esc(o.sub) + '</div>' : '') + '</div>' + right +
      '</header>';
  }

  function roleBar(text, badge, showOut) {
    return '<div class="rolebar"><div class="who"><span class="dot"></span>' + esc(text) +
      (badge ? ' <span class="badge g">' + esc(badge) + '</span>' : '') + '</div>' +
      (showOut ? '<button class="out" data-act="logout">خروج</button>' : '') + '</div>';
  }

  function monthNav(ym) {
    return '<div class="monthnav">' +
      '<button class="mnav-btn" data-act="month-prev">الفترة اللي فاتت</button>' +
      '<span class="mlabel">' + esc(HC.monthLabel(ym)) + '</span>' +
      '<button class="mnav-btn" data-act="month-next">الفترة الجاية</button>' +
      '</div>';
  }

  function nav(role, active) {
    var items = role === 'treasurer'
      ? [['home', 'الرئيسية', 'M3 10.5 12 3l9 7.5V21H3z'],
         ['expenses', 'المصاريف', 'M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h5'],
         ['flats', 'الشقق', 'M4 21V6l8-3 8 3v15 M9 21v-5h6v5 M9 10h.01 M15 10h.01'],
         ['report', 'الحساب', 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2'],
         ['audit', 'السجل', 'M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h5']]
      : [['me', 'حسابي', 'M3 10.5 12 3l9 7.5V21H3z'],
         ['table', 'الجدول', 'M3 5h18v14H3z M3 10h18 M9 10v9'],
         ['pays', 'دفعاتي', 'M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h5'],
         ['info', 'معلومات', 'M12 16v-5 M12 8h.01 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z'],
         ['audit', 'السجل', 'M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h5']];
    return '<nav class="nav">' + items.map(function (it) {
      var on = (active === it[0]);
      return '<a href="#/' + it[0] + '" class="' + (on ? 'on' : '') + '">' +
        '<span class="pill" style="padding:3px 10px;border-radius:99px;display:grid;place-items:center">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + it[2] + '"/></svg>' +
        '</span><span>' + it[1] + '</span></a>';
    }).join('') + '</nav>';
  }

  function amtCol(balance) {
    var cap, txt, cls;
    if (balance < -0.004) { cap = 'عليه'; txt = HC.fmt(-balance); cls = 'neg'; }
    else if (balance > 0.004) { cap = 'ليه'; txt = HC.fmt(balance); cls = 'pos'; }
    else { cap = ''; txt = 'خلصان'; cls = 'zero'; }
    return '<div class="amtcol">' + (cap ? '<div class="cap">' + cap + '</div>' : '') +
      '<div class="amt ' + cls + '">' + txt + '</div></div>';
  }

  function empty(b, s) {
    return '<div class="empty"><b>' + esc(b) + '</b>' + esc(s || '') + '</div>';
  }

  function spinner() {
    return '<div class="miniempty">لحظة...</div>';
  }

  function errBox(e) {
    var msg = (e && e.message) || 'حصلت مشكلة';
    return '<div class="card" style="border-color:#f0d6d2;background:var(--red-soft)">' +
      '<div style="font-weight:800;color:var(--red);margin-bottom:4px">مشكلة</div>' +
      '<div style="font-size:13.5px;color:#7a2b20">' + esc(msg) + '</div>' +
      '<button class="btn" style="margin-top:10px" data-act="reload">جرب تاني</button></div>';
  }

  root.UI = {
    esc: esc, toast: toast, copyText: copyText,
    openSheet: openSheet, closeSheet: closeSheet,
    topBar: topBar, roleBar: roleBar, monthNav: monthNav, nav: nav,
    amtCol: amtCol, empty: empty, spinner: spinner, errBox: errBox
  };
})(typeof window !== 'undefined' ? window : globalThis);
