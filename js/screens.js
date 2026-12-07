/* ============================================================
   حساب العمارة — الشاشات
   ============================================================ */
(function (root) {
  'use strict';
  var HC = root.HC, API = root.API, UI = root.UI;
  var esc = UI.esc;


  var ICON = {
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3l1 1-2 2 1.5 1.5-2 2L17 8l-2.2 2.2"/></svg>',
    clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6M9 14h6M9 18h4"/></svg>',
    build: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V8l7-4 7 4v13"/><path d="M9 21v-5h6v5M9 11h.01M15 11h.01"/></svg>',
    lift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 3v18M9 8l1.5-2L12 8M15 16l-1.5 2L12 16"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;vertical-align:-3px"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>'
  };

  ICON.file = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
  ICON.photo = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h3l2-3h8l2 3h3v11H3z"/><circle cx="12" cy="13" r="3.4"/></svg>';
  ICON.calc = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;vertical-align:-3px"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/></svg>';

  ICON.vault = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="12" cy="12" r="4"/><path d="M12 9.5v1.2M12 13.3v1.2"/></svg>';

  /* كارت الصندوق: اتحصل كام، اتصرف كام، وفاضل كام.
     canToggle = أمين الصندوق بس هو اللي بيشوف الزرار. */
  function fundCard(f, canToggle) {
    if (!f) return '';
    var quiet = !Number(f.collected) && !Number(f.paid_out);
    var h = '<div class="card fund">' +
      '<div class="fhead">' + ICON.vault + ' الصندوق</div>' +
      (quiet
        ? '<div class="fquiet">الصندوق لسه فاضي. أول ما حد يدفع، الرصيد هيبدأ يبان هنا.</div>'
        : '<div class="fbal"><b>' + HC.fmt(f.balance) + '</b><i>ج.م فاضل في الصندوق</i></div>' +
          '<div class="frow"><span>اتحصل من الشقق</span><b>' + HC.egp(f.collected) + '</b></div>' +
          '<div class="frow"><span>اتصرف على العمارة</span><b>' + HC.egp(f.paid_out) + '</b></div>');
    if (canToggle) {
      h += '<div class="switchrow">' +
        '<div class="sgrow"><div class="s1">السكان يشوفوا رصيد الصندوق</div>' +
        '<div class="s2">' + (f.show_fund ? 'ظاهر للسكان دلوقتي' : 'مخفي عن السكان دلوقتي') + '</div></div>' +
        '<button type="button" class="switch' + (f.show_fund ? ' on' : '') + '" data-act="toggle-fund" ' +
          'role="switch" aria-checked="' + (f.show_fund ? 'true' : 'false') + '" ' +
          'aria-label="السكان يشوفوا رصيد الصندوق"><i></i></button>' +
        '</div>';
    }
    h += '</div>';
    return h;
  }

  // null = لسه محدش حدد مبلغ. بنعرضها شرطة، مش صفر.
  function amt(v) { return (v === null || v === undefined) ? '—' : HC.fmt(v); }
  function amtE(v) { return (v === null || v === undefined) ? '—' : HC.egp(v); }
  function isSet(v) { return v !== null && v !== undefined; }

  var S = {
    ym: HC.curMonth(),
    seen: {},
    lastSummary: null
  };

  function loadSeen() {
    try { S.seen = JSON.parse(localStorage.getItem('hesab_ui_v1') || '{}') || {}; } catch (e) { S.seen = {}; }
  }
  function saveSeen() {
    try { localStorage.setItem('hesab_ui_v1', JSON.stringify(S.seen)); } catch (e) { }
  }
  loadSeen();

  function flag(key) { return !!S.seen[key]; }
  function mark(key) { S.seen[key] = 1; saveSeen(); }

  /* ============================================================
     شاشة الدخول
     ============================================================ */
  function login() {
    var name = (root.HESAB_CONFIG && root.HESAB_CONFIG.APP_NAME) || 'حساب العمارة';
    return '<div class="login">' +
      '<div class="logo">' + ICON.build + '</div>' +
      '<h1>' + esc(name) + '</h1>' +
      '<p>مصاريف العمارة على موبايلك.<br>كل واحد بيشوف حسابه هو بس.</p>' +
      '<button class="pick" data-act="claim-flat">' +
        '<span class="ic">' + ICON.key + '</span>' +
        '<span><span class="t">أنا ساكن</span>' +
        '<span class="s">معايا كود الشقة من أمين الصندوق</span></span>' +
      '</button>' +
      '<button class="pick" data-act="claim-treasurer">' +
        '<span class="ic">' + ICON.clip + '</span>' +
        '<span><span class="t">أنا أمين الصندوق</span>' +
        '<span class="s">معايا كود التجهيز</span></span>' +
      '</button>' +
      '<p style="margin-top:22px;font-size:12px">الكود بيجي من أمين الصندوق.<br>لو مش معاك كود، كلمه.</p>' +
      '</div>';
  }

  function claimFlatSheet() {
    UI.openSheet(
      '<h2>دخول الساكن</h2>' +
      '<p class="hint">اكتب كود شقتك اللي جابه أمين الصندوق (6 حروف أو أرقام).</p>' +
      '<form data-form="claim-flat">' +
        '<div class="field"><label>كود الشقة</label>' +
          '<input name="code" class="code" required maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="A7K2M9"></div>' +
        '<div class="field"><label>رقم موبايلك (اختياري)</label>' +
          '<input name="phone" inputmode="tel" maxlength="14" placeholder="01xxxxxxxxx">' +
          '<div class="fh">بيساعد أمين الصندوق يعرف مين على البرنامج. مش لازم دلوقتي.</div></div>' +
        '<button class="btn primary" type="submit">دخول</button>' +
      '</form>', { focus: 'input[name=code]' });
  }

  function claimTreasurerSheet() {
    UI.openSheet(
      '<h2>دخول أمين الصندوق</h2>' +
      '<p class="hint">كود التجهيز بتاع العمارة. بيتكتب مرة واحدة بس.</p>' +
      '<form data-form="claim-treasurer">' +
        '<div class="field"><label>كود التجهيز</label>' +
          '<input name="code" class="code" required maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>' +
        '<div class="field"><label>اسمك</label>' +
          '<input name="name" maxlength="40" placeholder="اسمك"></div>' +
        '<button class="btn primary" type="submit">دخول</button>' +
      '</form>', { focus: 'input[name=code]' });
  }

  /* ============================================================
     شاشات الساكن
     ============================================================ */
  async function residentHome() {
    var s = await API.summary(S.ym);
    if (!s.ok) return UI.errBox({ message: 'مقدرتش أجيب حسابك' });
    S.lastSummary = s;

    var due = (s.due === null || s.due === undefined) ? null : Number(s.due);
    var mc = (s.month_charge === null || s.month_charge === undefined) ? null : Number(s.month_charge);
    var arr = (s.arrears === null || s.arrears === undefined) ? null : Number(s.arrears);
    var paid = Number(s.paid_this_month) || 0;
    var fresh = false;
    var sig = s.ym + '|' + mc + '|' + arr + '|' + due;
    if (S.seen['sig'] && S.seen['sig'] !== sig) fresh = true;
    if (S.seen['sig'] !== sig) { S.seen['sig'] = sig; saveSeen(); }

    var h = UI.roleBar('شقة ' + s.flat_no + (s.owner_name ? ' — ' + s.owner_name : ''), '', true);
    h += UI.topBar({ title: s.building_name, sub: 'حسابي في ' + HC.monthLabel(s.ym) });

    if (fresh && !flag('banner-' + sig)) {
      h += '<div class="banner">' + ICON.bell + ' <span>فيه تحديث في حسابك الفترة دي.</span>' +
           '<button class="x" data-act="dismiss" data-id="banner-' + esc(sig) + '">×</button></div>';
    }

    // تنبيه من أمين الصندوق (بيتحفظ في البرنامج، مش واتساب)
    var rem = null;
    try { rem = await API.myReminders(); } catch (e) { }
    var unread = (rem && rem.ok ? rem.items : []).filter(function (x) { return !x.read_at; });
    if (unread.length) {
      var rr = unread[0];
      h += '<div class="card remind">' +
        '<div class="rl">' + ICON.bell + ' تنبيه من أمين الصندوق</div>' +
        '<div class="rt">عليك <b>' + HC.egp(rr.amount) + '</b> عن ' + esc(HC.monthLabel(rr.ym)) + '</div>' +
        (rr.wallet ? '<div class="rw">تحوّل على ' + esc(rr.wallet) + '</div>' : '') +
        '<button class="btn primary" data-act="rem-read" data-id="' + esc(rr.id) + '">تم، شفت التنبيه</button>' +
        '</div>';
    }

    h += '<div class="card hero">' +
      '<div class="hl">المطلوب منك في ' + esc(HC.monthLabel(s.ym)) + '</div>' +
      (due === null
        ? '<div class="huge zero" style="font-size:26px">لسه محدش حدد</div>' +
          '<div class="hsub">أمين الصندوق لسه ماحددش مبالغ ' + esc(HC.monthLabel(s.ym)) + '.</div>'
        : (due > 0.004
          ? '<div class="huge">' + HC.fmt(due) + '</div><div class="hsub">ج.م — حوّله على المحفظة اللي تحت</div>'
          : '<div class="huge zero">خلصان ✓</div><div class="hsub">' +
            (due < -0.004 ? 'لك عند العمارة ' + HC.egp(-due) : 'مفيش حاجة عليك الفترة دي') + '</div>')) +
      '<div class="hrow">' +
        '<div class="hcell"><span>مصاريف الشهرين</span><b>' + amt(mc) + '</b></div>' +
        '<div class="hcell"><span>متأخرات</span><b style="color:' + ((arr || 0) > 0.004 ? '#ffd0c9' : '#fff') + '">' + amt(arr) + '</b></div>' +
        '<div class="hcell"><span>دفعت</span><b style="color:#c9f2dd">' + HC.fmt(paid) + '</b></div>' +
      '</div>' +
      '</div>';

    // رصيد الصندوق: بيظهر بس لو أمين الصندوق فعّله
    h += fundCard(s.fund, false);

    // المطلوب بيتكون من إيه: الفترة دي لوحده، ولا فيه متأخرات جاية من شهور فاتت
    if (due !== null) {
      h += '<div class="card">' +
        '<div class="kv"><span>مصروفات ' + esc(HC.monthLabel(s.ym)) + ' (الفترة دي)</span><b>' + amt(mc) + '</b></div>' +
        (arr !== null
          ? '<div class="kv"><span>متأخرات من شهور فاتت</span><b>' + HC.egp(arr) + '</b></div>' : '') +
        (paid > 0.004
          ? '<div class="kv"><span>دفعت في ' + esc(HC.monthLabel(s.ym)) + '</span><b>−' + HC.fmt(paid) + '</b></div>' : '') +
        '<div class="kv"><span>المطلوب</span><b>' + amtE(due) + '</b></div>' +
        (arr !== null && arr > 0.004
          ? '<div class="fh">المتأخرات دي جاية من شهور فاتت — بتزيد لوحدها لو الفترة ميتدفعتش.</div>' : '') +
        '</div>';
    }

    if (due !== null && due > 0.004) {
      var ref = HC.refText(s.building_name, s.ym, s.flat_no);
      h += '<div class="wallet">' +
        '<div class="wl">حوّل على ' + esc(s.wallet_label || 'المحفظة') + '</div>' +
        '<div class="wn">' + esc(s.wallet || '—') + '</div>' +
        '<div class="wref"><span><b style="opacity:.75;font-weight:600">المرجع:</b> ' +
          esc(HC.monthLabel(s.ym) + ' · شقة ' + s.flat_no) + '</span>' +
          '<button data-act="copy-ref">انسخ</button></div>' +
        '<div class="wact">' +
          '<button data-act="copy-wallet">انسخ الرقم</button>' +
          '<button data-act="copy-all">انسخ كل حاجة</button>' +
        '</div>' +
        '</div>';
      if (!s.wallet) {
        h += '<div class="banner">أمين الصندوق لسه مسجلش رقم المحفظة. كلمه.</div>';
      }
    }

    h += '<div class="sec-title"><span>تفصيل شهر ' + esc(HC.monthLabel(s.ym)) + '</span></div>' +
         '<div class="card">';
    if (!s.lines || !s.lines.length) {
      h += '<div class="miniempty">أمين الصندوق لسه ماحددش مبالغ الشهرين دي.</div>';
    } else {
      s.lines.forEach(function (l) {
        h += '<div class="item"><span>' + esc(l.label) + '</span><b>' + HC.fmt(l.amount) + '</b></div>';
      });
      h += '<div class="item total"><span>إجمالي الفترة</span><b>' + amt(mc) + '</b></div>';
    }
    h += '</div>';

    if ((s.files || []).length) {
      h += '<button class="btn" data-act="month-files">' + ICON.file +
        ' فواتير الفترة (' + s.files.length + ')</button>';
    }

    if (arr !== null && arr > 0.004) {
      h += '<div class="notice">عليك <b>' + HC.egp(arr) + '</b> متأخرات من شهور فاتت. ' +
           'دي داخلة في الرقم اللي فوق.</div>';
    }

    var last = (s.payments || []).slice(0, 3);
    h += '<div class="sec-title"><span>دفعاتي</span><a href="#/pays">كل الدفعات</a></div>';
    if (!last.length) {
      h += UI.empty('مفيش دفعات مسجلة', 'لما أمين الصندوق يسجل دفعتك هتظهر هنا.');
    } else {
      last.forEach(function (p) { h += payRow(p); });
    }

    h += '<a class="btn" href="#/table" style="text-decoration:none;margin-top:6px">' +
         'جدول حساب العمارة كامل</a>';
    h += '<div style="height:20px"></div>';
    return h;
  }

  function payRow(p) {
    return '<div class="row" style="cursor:default">' +
      '<div class="avatar alt">' + esc(HC.fmtDateShort(p.paid_on).split(' ')[0]) + '</div>' +
      '<div class="grow">' +
        '<div class="r1">' + HC.egp(p.amount) + '</div>' +
        '<div class="r2">' + esc(HC.fmtDate(p.paid_on)) + ' · ' + esc(methodLabel(p.method)) +
          (p.ref ? ' · ' + esc(p.ref) : '') + '</div>' +
      '</div>' +
      '<div class="amt pos" style="font-size:13px">اتقبلت</div>' +
      '</div>';
  }

  function methodLabel(m) {
    return { vodafone: 'فودافون كاش', cash: 'كاش', instapay: 'إنستاباي', bank: 'تحويل بنكي', other: 'طريقة تانية' }[m] || 'دفعة';
  }

  async function residentPays() {
    var s = await API.summary(S.ym);
    var total = (s.payments || []).reduce(function (a, p) { return a + Number(p.amount); }, 0);
    var h = UI.roleBar('شقة ' + s.flat_no, '', true);
    h += UI.topBar({ title: 'دفعاتي', sub: 'كل اللي اتدفع على شقة ' + s.flat_no });
    h += '<div class="grid3" style="margin-bottom:12px">' +
      '<div><div class="k">إجمالي المدفوع</div><div class="v" style="color:var(--green)">' + HC.fmt(total) + '</div></div>' +
      '<div><div class="k">عدد الدفعات</div><div class="v">' + (s.payments || []).length + '</div></div>' +
      '<div><div class="k">المطلوب دلوقتي</div><div class="v" style="color:' + (s.due > 0.004 ? 'var(--red)' : 'var(--green)') + '">' + HC.fmt(s.due) + '</div></div>' +
      '</div>';
    if (!(s.payments || []).length) {
      h += UI.empty('مفيش دفعات مسجلة', 'أمين الصندوق بيسجل الدفعة بعد ما يستلمها.');
    } else {
      s.payments.forEach(function (p) { h += payRow(p); });
    }
    h += '<div style="height:20px"></div>';
    return h;
  }

  async function residentInfo() {
    var s = await API.summary(S.ym);
    var h = UI.roleBar('شقة ' + s.flat_no, '', true);
    h += UI.topBar({ title: 'معلومات', sub: 'التحويل والإشعارات' });

    h += '<div class="wallet">' +
      '<div class="wl">محفظة العمارة — ' + esc(s.wallet_label || '') + '</div>' +
      '<div class="wn">' + esc(s.wallet || 'لسه مش متسجل') + '</div>' +
      '<div class="wref"><span><b style="opacity:.75;font-weight:600">المرجع:</b> ' +
        esc(HC.monthLabel(s.ym) + ' · شقة ' + s.flat_no) + '</span>' +
        '<button data-act="copy-ref">انسخ</button></div>' +
      '</div>';

    h += '<div class="sec-title"><span>إزاي تدفع</span></div>' +
      '<div class="card">' +
        '<div class="item"><span>1. حوّل المبلغ على رقم المحفظة</span><b>↑</b></div>' +
        '<div class="item"><span>2. اكتب المرجع في خانة الملاحظات</span><b>←</b></div>' +
        '<div class="item"><span>3. ابعت صورة التحويل لأمين الصندوق</span><b>✓</b></div>' +
        '<div class="item total" style="font-weight:600;font-size:12.5px;color:var(--ink-2)">' +
          'المرجع بيساعد أمين الصندوق يعرف إن الفلوس دي بتاعتك.</div>' +
      '</div>';

    h += '<div class="sec-title"><span>الإشعارات</span></div>' +
      '<div class="card">' +
        '<div class="switchrow">' +
          '<div><div class="t">إشعار لما الفترة تتفتح</div>' +
          '<div class="s">بيوصلك إشعار على الموبايل</div></div>' +
          '<label class="sw"><input type="checkbox" id="pushToggle"' +
            (root.PUSH && root.PUSH.enabled ? ' checked' : '') + '><i></i></label>' +
        '</div>' +
        '<div class="fh" id="pushHint" style="font-size:12px;color:var(--ink-2)">' +
          (root.PUSH && root.PUSH.supported
            ? 'لو الإشعارات مش شغالة، اتأكد إن البرنامج مضاف على الشاشة الرئيسية.'
            : 'الموبايل ده مش بيدعم الإشعارات من المتصفح. هتلاقي التحديث جوه البرنامج.') +
        '</div>' +
      '</div>';

    h += '<div class="sec-title"><span>عن البرنامج</span></div>' +
      '<div class="card">' +
        '<div class="kv"><span>العمارة</span><b>' + esc(s.building_name) + '</b></div>' +
        '<div class="kv"><span>شقتك</span><b>شقة ' + esc(s.flat_no) + ' — الدور ' + esc(s.floor) + '</b></div>' +
        '<div class="kv"><span>الأسانسير</span><b>' + (s.pays_elevator ? 'بتدفع' : 'مش بتدفع') + '</b></div>' +
        '<div class="kv"><span>الحساب</span><b>بيتحدث لوحده</b></div>' +
      '</div>' +
      '<button class="btn ghost" data-act="logout" style="margin-bottom:20px">خروج من الحساب</button>';
    return h;
  }

  /* ============================================================
     شاشات أمين الصندوق
     ============================================================ */
  async function treasurerHome() {
    var d = await API.dashboard(S.ym);
    var t = d.totals;
    var posted = d.month && d.month.status === 'posted';
    var moneySet = !!d.money_set;
    var owing = d.flats.filter(function (f) { return isSet(f.due) && f.due > 0.004; })
      .sort(function (a, b) { return b.due - a.due; });
    var settled = d.flats.filter(function (f) {
      return isSet(f.month_charge) && f.paid_this_month >= f.month_charge - 0.004;
    }).length;
    var notSet = d.flats.filter(function (f) { return !isSet(f.month_charge); }).length;
    var leftMonth = isSet(t.month_charge) ? Math.max(0, HC.round2(t.month_charge - t.collected)) : null;
    // المطلوب ما يطلعش بالسالب أبداً: لو الشهر من غير مبالغ، مفيش مطلوب والفلوس في الصندوق
    var outstanding = isSet(t.outstanding) ? Math.max(0, HC.round2(t.outstanding)) : null;

    var h = UI.roleBar('أمين الصندوق', '', true);
    h += UI.topBar({ title: d.building_name, sub: 'حساب الفترة' });
    h += UI.monthNav(S.ym);

    if (moneySet) {
      h += '<div class="mstate ' + (posted ? 'on' : '') + '">' +
        '<span class="b"></span>' +
        (posted ? 'الفترة مفتوحة — السكان شايفين مستحقاتهم'
                : 'الفترة لسه ماتفتحتش — المستحقات مش ظاهرة للسكان') +
        '</div>';
    }

    if (!moneySet) {
      h += '<div class="card hero">' +
        '<div class="hl">مستحق ' + esc(HC.monthLabel(S.ym)) + '</div>' +
        '<div class="ha empty">لسه محدش حدد</div>' +
        '<div class="hsub">اكتب مبالغ بنود الفترة مرة واحدة، وهتتوزع على الشقق لوحدها.</div>' +
        '</div>';
      h += '<div class="actions">' +
        '<button class="btn primary" data-act="go" data-to="items">حدد مبالغ الشهرين</button>' +
        '</div>';
    } else {
      h += '<div class="card hero">' +
        '<div class="hl">مستحق ' + esc(HC.monthLabel(S.ym)) + '</div>' +
        '<div class="ha">' + amtE(t.month_charge) + '</div>' +
        '<div class="hrow">' +
          '<div class="hcell"><span>اتحصل</span><b style="color:#c9f2dd">' + HC.fmt(t.collected) + '</b></div>' +
          '<div class="hcell"><span>لسه من الفترة</span><b style="color:#ffd0c9">' + amt(leftMonth) + '</b></div>' +
          '<div class="hcell"><span>دفعوا الفترة</span><b>' + settled + ' من ' + d.flats.length + '</b></div>' +
        '</div></div>';
      if (notSet > 0) {
        h += '<div class="banner">' + notSet + ' شقة لسه من غير مبلغ محدد الفترة دي.</div>';
      }
      h += '<div class="actions">' +
        '<button class="btn" data-act="go" data-to="items">مبالغ الشهرين</button>' +
        (posted
          ? '<button class="btn" data-act="notify">' + ICON.bell + ' بلّغ السكان</button>'
          : '<button class="btn primary" data-act="post-month">افتح الفترة</button>') +
        '</div>';
    }

    h += fundCard(d.fund, true);

    h += '<div class="actions">' +
      '<button class="btn primary" data-act="add-expense">+ مصروف</button>' +
      '<button class="btn" data-act="add-payment">سجل دفعة</button>' +
      '</div>';

    h += '<div class="sec-title"><span>اللي عليهم فلوس</span><a href="#/flats">كل الشقق</a></div>';
    if (!owing.length) {
      h += moneySet
        ? UI.empty('كله دفع ✓', 'مفيش شقة عليها حاجة الفترة دي.')
        : UI.empty('لسه مفيش مبالغ', 'حدد مبالغ الشهرين الأول عشان تعرف مين عليه فلوس.');
    } else {
      owing.slice(0, 8).forEach(function (f) { h += flatRow(f); });
      if (owing.length > 8) {
        h += '<div class="hintline" style="text-align:center;margin:8px 0 4px">و ' +
             (owing.length - 8) + ' شقة كمان في تبويب الشقق</div>';
      }
    }
    h += '<div style="height:20px"></div>';
    return h;
  }

  function flatRow(f, d) {
    var unpaid = isSet(f.due) && f.due > 0.004;
    var acts = '';
    if (unpaid) {
      acts = '<div class="rowacts">' +
        '<button class="btn mini' + (f.reminder_at ? ' ghost' : '') + '" data-act="remind" data-id="' + f.id + '">' +
          (f.reminder_at ? (f.reminder_read ? 'تنبيه اتقرأ ✓' : 'تنبيه اتبعت') : 'ابعت تنبيه') + '</button>' +
        (f.phone
          ? '<a class="btn mini wa" target="_blank" rel="noopener" href="https://wa.me/' + HC.waPhone(f.phone) +
            '?text=' + encodeURIComponent(waText(f, S.ym, d && d.building_name)) + '">واتساب</a>'
          : '<button class="btn mini ghost" data-act="no-phone" data-why="مفيش رقم موبايل للشقة دي. ضيفه من تعديل الشقة.">واتساب</button>') +
        '</div>';
    }
    return '<div class="flatro" data-act="open-flat" data-id="' + f.id + '">' +
      '<div class="avatar">' + esc(f.no) + '</div>' +
      '<div class="grow" style="flex:1;min-width:0">' +
        '<div class="n">شقة ' + esc(f.no) + (f.owner_name ? ' — ' + esc(f.owner_name) : '') + '</div>' +
        '<div class="m">' + (f.claimed ? '✓ على البرنامج' : 'لسه مادخلش') +
          ' · الدور ' + esc(f.floor) + '</div>' +
        acts +
      '</div>' + (isSet(f.due)
        ? UI.amtCol(-f.due)
        : '<div class="amtcol"><div class="amt zero">لسه</div></div>') + '</div>';
  }

  async function expensesScreen() {
    var d = await API.dashboard(S.ym);
    var h = UI.roleBar('أمين الصندوق', '', true);
    h += UI.topBar({ title: 'المصاريف', sub: HC.monthLabel(S.ym) });
    h += UI.monthNav(S.ym);

    h += '<div class="card" style="padding:13px 16px;display:flex;justify-content:space-between;align-items:center">' +
      '<span class="muted">إجمالي مستحق الفترة</span>' +
      '<b style="font-size:18px">' + HC.egp(d.totals.month_charge) + '</b></div>';

    h += '<div class="sec-title"><span>بنود الفترة الثابتة</span>' +
         '<a href="#/items">تعديل</a></div>';
    h += '<div class="card">';
    (d.line_items || []).forEach(function (li) {
      h += '<div class="item"><span>' + esc(li.name) +
        '<span class="muted" style="font-size:11.5px"> · ' +
        (li.applies === 'elevator' ? 'الشقق اللي بتدفع أسانسير' : 'كل الشقق') + '</span></span>' +
        '<b>' + HC.fmt(li.amount) + '</b></div>';
    });
    if (!(d.line_items || []).length) h += '<div class="miniempty">مفيش بنود</div>';
    h += '</div>';

    h += '<div class="sec-title"><span>مصاريف إضافية الفترة دي</span></div>';
    var exps = (d.expenses || []);
    if (!exps.length) {
      h += '<div class="empty"><b>مفيش مصاريف إضافية</b>لو فيه إصلاح أو مصروف خارج البنود، ضيفه من تحت.</div>';
    } else {
      exps.forEach(function (e) {
        h += '<div class="row" data-act="del-expense" data-id="' + e.id + '">' +
          '<div class="avatar alt">' + esc(HC.fmtDateShort(e.created_at).split(' ')[0]) + '</div>' +
          '<div class="grow"><div class="r1">' + esc(e.title) + '</div>' +
          '<div class="r2">' + scopeLabel(e.scope) + ' · ' + HC.fmt(e.amount / (e.flats || 1)) + ' على الشقة</div></div>' +
          '<div class="amt">' + HC.fmt(e.amount) + '</div></div>';
      });
    }

    h += '<div style="height:26px"></div>';
    h += '<div class="fab"><button data-act="add-expense">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>' +
      'مصروف جديد</button></div>';
    return h;
  }

  function scopeLabel(s) {
    return { all: 'على كل الشقق', elevator: 'على شقق الأسانسير', single: 'على شقة واحدة' }[s] || '';
  }

  async function flatsScreen() {
    var d = await API.dashboard(S.ym);
    var h = UI.roleBar('أمين الصندوق', '', true);
    h += UI.topBar({ title: 'الشقق', sub: d.flats.length + ' شقة · ' +
      d.flats.filter(function (f) { return f.claimed; }).length + ' على البرنامج' });
    h += UI.monthNav(S.ym);

    var byFloor = {};
    d.flats.forEach(function (f) { (byFloor[f.floor] = byFloor[f.floor] || []).push(f); });
    Object.keys(byFloor).sort(function (a, b) { return a - b; }).forEach(function (fl) {
      h += '<div class="sec-title"><span>الدور ' + esc(fl) + '</span>' +
           '<span style="font-weight:600;font-size:12px">' + byFloor[fl].length + ' شقة</span></div>';
      byFloor[fl].forEach(function (f) { h += flatRow(f, d); });
    });

    h += '<div style="height:8px"></div>';
    h += '<button class="btn" data-act="paste-names">لصق أسامي السكان من الورقة</button>';

    h += '<div style="height:26px"></div>';
    h += '<div class="fab"><button data-act="add-flat">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>' +
      'ساكن جديد</button></div>';
    return h;
  }

  async function flatScreen(id) {
    var d = await API.dashboard(S.ym);
    var f = d.flats.filter(function (x) { return x.id === id; })[0];
    if (!f) return UI.errBox({ message: 'الشقة مش موجودة' });

    var h = UI.roleBar('أمين الصندوق', '', true);
    h += UI.topBar({ title: 'شقة ' + f.no, sub: (f.owner_name || 'من غير اسم') + ' · الدور ' + f.floor, back: true });

    var fDue = isSet(f.due) ? Number(f.due) : null;
    h += '<div class="card hero">' +
      '<div class="hl">المطلوب في ' + esc(HC.monthLabel(S.ym)) + '</div>' +
      (fDue === null
        ? '<div class="huge zero" style="font-size:26px">لسه محدش حدد</div>' +
          '<div class="hsub">مفيش مبلغ على الشقة دي الفترة دي لحد ما تحدد مبالغ الشهرين.</div>'
        : '<div class="huge' + (fDue > 0.004 ? '' : ' zero') + '">' +
          (fDue > 0.004 ? HC.fmt(fDue) : 'خلصان ✓') + '</div>') +
      '<div class="hrow">' +
        '<div class="hcell"><span>مصاريف الشهرين</span><b>' + amt(f.month_charge) + '</b></div>' +
        '<div class="hcell"><span>متأخرات</span><b style="color:' + ((f.arrears || 0) > 0.004 ? '#ffd0c9' : '#fff') + '">' + amt(f.arrears) + '</b></div>' +
        '<div class="hcell"><span>دفعت</span><b style="color:#c9f2dd">' + HC.fmt(f.paid_this_month) + '</b></div>' +
      '</div></div>';

    h += '<div class="actions">' +
      '<button class="btn primary" data-act="add-payment" data-id="' + f.id + '">سجل دفعة</button>' +
      (f.phone ? '<a class="btn wa" style="text-decoration:none;flex:1" target="_blank" rel="noopener" href="' +
        'https://wa.me/' + HC.waPhone(f.phone) + '?text=' + encodeURIComponent(waText(f, S.ym, d.building_name)) + '">واتساب</a>' : '') +
      '</div>';

    // مبلغ الفترة: محسوب من البنود، أو مبلغ يدوي أمين الصندوق كتبه بنفسه
    h += '<div class="sec-title"><span>مبلغ الفترة</span></div>' +
      '<div class="card">' +
        '<div class="kv"><span>حساب البنود</span><b>' + amtE(f.computed) + '</b></div>' +
        '<div class="kv"><span>مبلغ يدوي</span><b>' + (isSet(f.manual) ? HC.egp(f.manual) : 'مفيش') + '</b></div>' +
        '<div class="kv"><span>المعتمد على الشقة</span><b>' + amtE(f.month_charge) + '</b></div>' +
        '<div class="actions" style="margin-top:10px">' +
          '<button class="btn" data-act="flat-amount" data-id="' + f.id + '">' +
            (isSet(f.manual) ? 'تغيير المبلغ اليدوي' : 'حدد مبلغ للشقة') + '</button>' +
        '</div>' +
      '</div>';

    // من إيه المطلوب؟ الفترة دي لوحده، ولا فيه متأخرات جاية من شهور فاتت
    var mLbl = HC.monthLabel(S.ym);
    h += '<div class="sec-title"><span>المطلوب بيتكون إزاي</span></div>' +
      '<div class="card">' +
        '<div class="kv"><span>مصروفات ' + esc(mLbl) + ' (الفترة دي)</span><b>' + amt(f.month_charge) + '</b></div>' +
        '<div class="kv"><span>متأخرات من شهور فاتت' +
          (isSet(f.arrears_manual) ? ' <i class="tagmod">معدلة بإيدك</i>' : '') + '</span><b>' +
          amt(f.arrears) + '</b></div>' +
        '<div class="kv"><span>دفع في ' + esc(mLbl) + '</span><b>' + HC.fmt(f.paid_this_month) + '</b></div>' +
        '<div class="kv"><span>الباقي عليه</span><b>' + amtE(f.due) + '</b></div>' +
        '<div class="fh">المتأخرات بتتحسب لوحدها: كل شهر متدفعش كامل بيدخل على الشهر اللي بعده ويكبر لوحده. ' +
          'لو فيها غلط تقدر تصححها بإيدك.</div>' +
        '<div class="actions" style="margin-top:10px">' +
          '<button class="btn ghost" data-act="flat-arrears" data-id="' + f.id + '">' +
            (isSet(f.arrears_manual) ? 'عدّل تصحيح المتأخرات' : 'صحح المتأخرات') + '</button>' +
        '</div>' +
      '</div>';

    // التنبيه: في البرنامج (الساكن بيشوفه لما يفتح) + واتساب اختياري
    if (fDue !== null && fDue > 0.004) {
      h += '<div class="card">' +
        '<div class="kv"><span>تنبيه في البرنامج</span><b>' +
          (f.reminder_at
            ? (f.reminder_read ? 'اتبعت واتقرأ ✓' : 'اتبعت — لسه مفتحوش')
            : 'مفيش') + '</b></div>' +
        '<div class="actions" style="margin-top:10px">' +
          '<button class="btn primary" data-act="remind" data-id="' + f.id + '">' +
            (f.reminder_at ? 'ابعت تاني' : 'ابعت تنبيه في البرنامج') + '</button>' +
        '</div>' +
        (f.phone
          ? '<a class="btn wa" style="text-decoration:none;display:block;text-align:center;margin-top:8px" target="_blank" rel="noopener" href="https://wa.me/' +
            HC.waPhone(f.phone) + '?text=' + encodeURIComponent(waText(f, S.ym, d.building_name)) + '">ابعتها واتساب كمان</a>'
          : '<div class="fh" style="margin-top:8px">مفيش رقم موبايل للشقة دي. ضيفه من تعديل الشقة لو عايز تبعت واتساب كمان.</div>') +
        '</div>';
    }

    h += '<div class="sec-title"><span>كود دخول الشقة</span></div>' +
      '<div class="card">' +
        '<div class="codebox"><span class="c">' + esc(f.invite_code) + '</span>' +
        '<button data-act="copy-code" data-id="' + esc(f.invite_code) + '">انسخ</button></div>' +
        '<div class="fh" style="margin-top:8px">ابعت الكود ده لصاحب الشقة. يكتبه مرة واحدة في البرنامج وخلاص.</div>' +
        '<div class="kv" style="margin-top:10px"><span>على البرنامج؟</span><b>' +
          (f.claimed ? '✓ أيوه' : 'لسه') + '</b></div>' +
        '<div class="kv"><span>الموبايل</span><b>' + esc(f.phone || 'مفيش') + '</b></div>' +
        '<div class="kv"><span>الأسانسير</span><b>' + (f.pays_elevator ? 'بتدفع' : 'مش بتدفع') + '</b></div>' +
      '</div>';

    h += '<div class="actions">' +
      '<button class="btn" data-act="edit-flat" data-id="' + f.id + '">تعديل الشقة</button>' +
      '</div>';
    h += '<div style="height:20px"></div>';
    return h;
  }


  /* ============================================================
     السجل: كل تغيير على حساب العمارة، مكتوب بعربي بسيط
     ============================================================ */
  function auditWhen(iso) {
    try {
      var d = new Date(iso);
      var day = d.toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });      // 2026-12-07
      var time = d.toLocaleTimeString('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' });
      var hh = +time.slice(0, 2), mm = time.slice(3, 5);
      var ap = hh < 12 ? 'ص' : 'م';
      return HC.fmtDate(day) + '، ' + (hh % 12 || 12) + ':' + mm + ' ' + ap;
    } catch (e) { return ''; }
  }

  function auditText(it) {
    var n = it.new || {}, o = it.old || {};
    var who = it.who || 'حد';
    var when = auditWhen(it.at);
    var amt = function (v) { return isSet(v) ? HC.egp(v) : '—'; };
    var tail = ' — ' + who + (when ? '، ' + when : '');
    switch (it.action) {
      case 'payment':
        return 'دفعة ' + amt(n.amount) + ' على شقة ' + esc(n.flat || '') +
          (n.paid_on ? ' يوم ' + HC.fmtDate(n.paid_on) : '') + tail;
      case 'payment_delete':
        return 'اتمسحت دفعة ' + amt(o.amount) + ' كانت على شقة ' + esc(o.flat || '') + tail;
      case 'item_amount':
        if (!isSet(o.amount) && isSet(n.amount)) {
          return who + ' حدّد مبلغ ' + esc(it.label || 'بند') + ' بـ ' + amt(n.amount) + ' لكل شقة' +
            (when ? '، ' + when : '');
        }
        if (isSet(o.amount) && !isSet(n.amount)) {
          return who + ' شال مبلغ ' + esc(it.label || 'بند') + ' (' + amt(o.amount) + ')' + (when ? '، ' + when : '');
        }
        return who + ' غيّر مبلغ ' + esc(it.label || 'بند') + ' من ' + amt(o.amount) + ' إلى ' + amt(n.amount) +
          ' لكل شقة' + (when ? '، ' + when : '');
      case 'expense_add':
        return who + ' سجّل مصروف ' + esc(it.label || '') + ' بـ ' + amt(n.amount) +
          (n.ym ? ' على فترة ' + HC.monthLabel(n.ym) : '') + (when ? '، ' + when : '');
      case 'flat_manual':
        return who + ' حدّد مبلغ ' + esc(it.label || 'شقة') + ' بـ ' + amt(n.amount) +
          (n.ym ? ' في ' + HC.monthLabel(n.ym) : '') + (when ? '، ' + when : '');
      case 'arrears_fix':
        return who + ' صحّح متأخرات ' + esc(it.label || 'شقة') + ' وخلاها ' + amt(n.amount) +
          (when ? '، ' + when : '');
      case 'code_issue':
        return who + ' طلّع كود أمين صندوق جديد' + (when ? '، ' + when : '');
      default:
        return who + ' عمل تغيير' + (it.label ? ' في ' + esc(it.label) : '') + (when ? '، ' + when : '');
    }
  }

  async function auditScreen() {
    var r = await API.call('audit_list', { p_limit: 200 });
    var items = (r && r.items) || [];
    var isT = API.role === 'treasurer';
    var h = UI.roleBar(isT ? 'أمين الصندوق' : 'ساكن', '', true);
    h += UI.topBar({ title: 'السجل', sub: 'كل تغيير على حساب العمارة' });

    h += '<div class="card" style="padding:14px 16px">' +
      '<div style="font-weight:800;margin-bottom:6px">السجل للقراءة بس</div>' +
      '<div class="muted" style="font-size:14px;line-height:1.7">كل مبلغ بيتحفظ أو بيتغير بيتكتب هنا باسم اللي عمله ووقته، ' +
      'ومحدش يقدر يعدّل سطر أو يمسحه — لا أمين الصندوق ولا أي حد تاني.</div></div>';

    if (!items.length) {
      h += UI.empty('لسه مفيش حاجة', 'أول ما يتحفظ مبلغ أو دفعة هيظهر هنا على طول.');
    } else {
      h += '<div class="card" style="padding:6px 4px">';
      items.forEach(function (it) {
        h += '<div class="audit-row"><div class="atxt">' + auditText(it) + '</div></div>';
      });
      h += '</div>';
    }
    h += UI.nav(API.role === 'treasurer' ? 'treasurer' : 'resident', 'audit');
    return h;
  }

  async function reportScreen() {
    var d = await API.dashboard(S.ym);
    var t = d.totals;
    var posted = d.month && d.month.status === 'posted';
    // نفس قاعدة الشهر: المطلوب ما يطلعش بالسالب
    var outstanding = isSet(t.outstanding) ? Math.max(0, HC.round2(t.outstanding)) : null;

    var h = UI.roleBar('أمين الصندوق', '', true);
    h += UI.topBar({ title: 'الحساب', sub: 'تقرير الفترة' });
    h += UI.monthNav(S.ym);

    h += '<div class="card hero">' +
      '<div class="hl">مستحق ' + esc(HC.monthLabel(S.ym)) + '</div>' +
      '<div class="ha">' + amtE(t.month_charge) + '</div>' +
      '<div class="hrow">' +
        '<div class="hcell"><span>اتحصل</span><b>' + HC.fmt(t.collected) + '</b></div>' +
        '<div class="hcell"><span>لسه من الفترة</span><b>' +
          (isSet(t.month_charge) ? amt(Math.max(0, HC.round2(t.month_charge - t.collected))) : '—') + '</b></div>' +
        '<div class="hcell"><span>إجمالي المطلوب</span><b>' + amt(outstanding) + '</b></div>' +
      '</div></div>';

    h += '<div class="card" style="padding:8px 12px">' +
      '<div class="scroll-x"><table class="tbl"><thead><tr>' +
        '<th>الشقة</th><th>نصيبها</th><th>متأخرات</th><th>دفعت</th><th>عليها</th>' +
      '</tr></thead><tbody>' +
      d.flats.map(function (f) {
        var due = isSet(f.due) ? Number(f.due) : null;
        var color = due === null ? '#8a958f' : (due > 0.004 ? '#ad3a2b' : (due < -0.004 ? '#1c7a4f' : '#61706a'));
        return '<tr data-act="open-flat" data-id="' + f.id + '" style="cursor:pointer">' +
          '<td>شقة ' + esc(f.no) + '</td>' +
          '<td class="n">' + amt(f.month_charge) + '</td>' +
          '<td class="n">' + amt(f.arrears) + '</td>' +
          '<td class="n">' + HC.fmt(f.paid_this_month) + '</td>' +
          '<td class="n" style="color:' + color + ';font-weight:700">' +
            (due === null ? 'لسه' : (Math.abs(due) < 0.004 ? '—' : HC.fmt(due))) + '</td></tr>';
      }).join('') +
      '</tbody></table></div></div>';

    h += '<div class="actions">' +
      '<button class="btn" data-act="copy-report">انسخ التقرير</button>' +
      '<button class="btn" data-act="notify">بلّغ السكان</button>' +
      '</div>';

    h += '<div class="sec-title"><span>الإعدادات</span></div>' +
      '<div class="card" style="padding:8px">' +
        row('جدول الحساب', 'زي الورقة اللي بتتبعتها كل شهر', 'go', 'table') +
        row('محفظة التحويل', d.wallet || 'لسه مش متسجل', 'edit-wallet') +
        row('مبالغ الشهرين', (d.line_items || []).length + ' بند — ' + (d.money_set ? 'متسجلة' : 'لسه'), 'go', 'items') +
        row('اسم العمارة', d.building_name, 'edit-building') +
        row('إشعار تجريبي', 'جرب الإشعار على موبايلك', 'test-push') +
      '</div>';

    h += '<button class="btn ghost" data-act="logout" style="margin-bottom:20px">خروج من الحساب</button>';
    return h;
  }

  function row(title, sub, act, id) {
    return '<div class="row" style="border:none;margin:0;box-shadow:none" data-act="' + act + '"' +
      (id ? ' data-id="' + id + '"' : '') + '>' +
      '<div class="grow"><div class="r1">' + esc(title) + '</div>' +
      '<div class="r2">' + esc(sub) + '</div></div>' +
      '<div class="amt zero">تعديل</div></div>';
  }

  /* معاينة مبالغ الشهرين: كل بند بيقسم إزاي، والشقة هتدفع كام في الآخر */
  function itemsPreviewHTML(plan) {
    var h = '<div class="card prev">' +
      '<div class="prevh">' + ICON.calc + ' معاينة قبل الحفظ</div>';
    if (!plan || !plan.count) {
      h += '<div class="miniempty">لسه مفيش مبالغ. اكتب مبلغ أي بند وهتشوف الشقة هتدفع كام.</div></div>';
      return h;
    }
    plan.items.forEach(function (r) {
      if (r.amount === null) return;
      var sh = r.mode === 'total'
        ? r.payers + ' شقة × ' + HC.fmt(r.share) + ' = ' + HC.fmt(r.payers * r.share)
        : r.payers + ' شقة × ' + HC.fmt(r.amount) + ' = ' + HC.fmt(r.payers * r.amount);
      h += '<div class="pvrow"><div class="pvn">' + esc(r.name) +
        '<i>' + (r.mode === 'total' ? 'إجمالي بيتقسم' : 'لكل شقة') + '</i></div>' +
        '<div class="pvs">' + esc(sh) + '</div>' +
        '<b>' + HC.fmt(r.sum) + '</b></div>' +
        (r.surplus > 0
          ? '<div class="pvsur">الزيادة في الصندوق ' + HC.egp(r.surplus) + '</div>' : '');
    });
    h += '<div class="kv"><span>الشقة هتدفع</span><b>' +
      (plan.min === null ? '—'
        : (plan.min === plan.max ? HC.egp(plan.min)
           : 'من ' + HC.fmt(plan.min) + ' لـ ' + HC.fmt(plan.max) + ' ج.م')) + '</b></div>' +
      '<div class="kv"><span>إجمالي الفترة</span><b>' + HC.egp(plan.total) + '</b></div>' +
      (plan.surplus > 0
        ? '<div class="kv"><span>الزيادة اللي بتفضل في الصندوق</span><b>' + HC.egp(plan.surplus) + '</b></div>'
        : '') +
      '<div class="fh">كل شقة بتدفع نفس الحصة بالجنيه الصحيح. لو الإجمالي مش بيتقسم بالتساوي، الحصة بتتقرب لفوق ' +
      'والزيادة بتفضل في الصندوق — مفيش قروش.</div>' +
      (plan.hasManual ? '<div class="fh">في شقق ليها مبلغ يدوي منك — المبلغ اليدوي هو اللي بيمشي عليها، مش الأرقام دي.</div>' : '') +
      '</div>';
    return h;
  }

  function planFromForm(form) {
    var dash = S.lastDash || {};
    var items = (dash.line_items || []).map(function (li) {
      var inp = form ? form.querySelector('input[name="amt_' + li.id + '"]') : null;
      var md = form ? form.querySelector('input[name="mode_' + li.id + '"]') : null;
      return {
        id: li.id, name: li.name, applies: li.applies,
        amount: inp ? String(inp.value).trim() : (isSet(li.amount) ? li.amount : ''),
        mode: md ? md.value : (li.mode || 'per_flat')
      };
    });
    var plan = HC.planMonth(items, dash.flats || []);
    plan.hasManual = (dash.flats || []).some(function (f) { return isSet(f.manual); });
    return plan;
  }

  async function itemsScreen() {
    var d = await API.dashboard(S.ym);
    S.lastDash = d;
    var items = d.line_items || [];
    var h = UI.roleBar('أمين الصندوق', '', true);
    h += UI.topBar({ title: 'مبالغ ' + HC.monthLabel(S.ym), sub: 'مرة واحدة، وبتتوزع على الشقق', back: true });
    h += '<p class="hintline">الخانات بتفتح فاضية. اكتب مبلغ كل بند للشهر ده بنفسك، وسيب الخانة فاضية لو البند ' +
         'مش على الفترة دي. اختار "لكل شقة" لو المبلغ ده على كل شقة، أو "إجمالي" لو ده مجموع البند والبرنامج ' +
         'يقسمه على الشقق. الأسانسير بيتحسب على الشقق اللي بتدفع أسانسير بس (الدور الأول مش بيدفع). ' +
         'لو عايز نفس مبالغ الشهرين اللي فات، دوس على التلميح اللي تحت الخانة.</p>';

    h += '<form data-form="month-items">' +
      '<div class="card">';
    items.forEach(function (li) {
      var mode = li.mode === 'total' ? 'total' : 'per_flat';
      h += '<div class="mrow mi">' +
        '<div class="grow">' +
          '<div class="r1">' + esc(li.name) + '</div>' +
          '<div class="r2">' + (li.applies === 'elevator'
            ? 'الشقق اللي بتدفع أسانسير — ' + li.payers + ' شقة'
            : 'كل الشقق — ' + li.payers + ' شقة') + '</div>' +
        '</div>' +
        '<div class="mseg">' +
          '<button type="button" data-act="item-mode" data-id="' + esc(li.id) + '" data-mode="per_flat"' +
            (mode === 'per_flat' ? ' class="on"' : '') + '>لكل شقة</button>' +
          '<button type="button" data-act="item-mode" data-id="' + esc(li.id) + '" data-mode="total"' +
            (mode === 'total' ? ' class="on"' : '') + '>إجمالي</button>' +
        '</div>' +
        '<input class="amtin" name="amt_' + esc(li.id) + '" inputmode="decimal" placeholder="—" value="' +
          (isSet(li.amount) ? esc(li.amount) : '') + '">' +
        '<button type="button" class="clipbtn" data-act="item-files" data-id="' + esc(li.id) + '" ' +
          'title="فواتير البند">' + ICON.clip + (li.files ? '<i>' + li.files + '</i>' : '') + '</button>' +
        '<input type="hidden" name="mode_' + esc(li.id) + '" value="' + mode + '">' +
        ((!isSet(li.amount) && isSet(li.last_amount))
          ? '<button type="button" class="hintchip" data-act="use-last" data-id="' + esc(li.id) + '" ' +
            'data-amount="' + esc(li.last_amount) + '" data-mode="' + (li.last_mode === 'total' ? 'total' : 'per_flat') + '">' +
            'زي الفترة اللي فاتت: ' + HC.fmt(li.last_amount) + '</button>'
          : '') +
        '</div>';
    });
    if (!items.length) h += '<div class="miniempty">مفيش بنود لسه — ضيف بند من تحت.</div>';
    h += '</div>';

    h += '<div id="items-preview">' + itemsPreviewHTML(planFromForm(null)) + '</div>';

    h += '<button class="btn primary" type="submit">احفظ مبالغ الشهرين</button>' +
      '</form>';

    if (d.money_set) {
      h += '<div class="hintline" style="margin-top:10px">' +
        'الإجمالي المحفوظ دلوقتي: <b>' + amtE(d.totals.month_charge) + '</b> على ' + d.flats.length + ' شقة.</div>';
    }

    h += '<div class="sec-title"><span>البنود نفسها</span><span style="font-weight:600;font-size:12px">اسم · على مين</span></div>';
    h += '<div class="card">';
    items.forEach(function (li) {
      h += '<div class="row" data-act="edit-item" data-id="' + esc(li.id) + '">' +
        '<div class="avatar">' + (li.applies === 'elevator' ? ICON.lift : ICON.doc) + '</div>' +
        '<div class="grow"><div class="r1">' + esc(li.name) + '</div>' +
        '<div class="r2">' + (li.applies === 'elevator' ? 'الشقق اللي بتدفع أسانسير' : 'كل الشقق') +
          (li.surplus > 0 ? ' · الزيادة في الصندوق ' + HC.egp(li.surplus) : '') + '</div></div>' +
        '<div class="amt zero">تعديل</div></div>';
    });
    if (!items.length) h += '<div class="miniempty">مفيش بنود</div>';
    h += '</div>';

    h += '<div style="height:20px"></div>';
    h += '<div class="fab"><button data-act="add-item">+ بند جديد</button></div>';
    return h;
  }

  /* ============================================================
     جدول حساب العمارة — زي الورقة اللي بتتبعت على واتساب
     ============================================================ */
  function floorLabel(n) {
    var ord = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس',
               'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
    return ord[n] || ('الدور ' + n);
  }

  function noteOf(f) {
    var paid = f.paid == null ? 0 : Number(f.paid);
    var due = f.due == null ? null : Number(f.due);
    var total = f.total == null ? null : Number(f.total);
    if (due === null) return paid > 0.004 ? 'دفع ' + HC.fmt(paid) : '';
    if (paid > 0.004 && due > 0.004) return 'دفع ' + HC.fmt(paid) + '، باقي ' + HC.fmt(due);
    if (paid > 0.004) return 'دفع ' + HC.fmt(paid) + ' ✓';
    if (due <= 0.004 && total > 0) return 'خلصان';
    return '';
  }

  async function statementScreen() {
    var st = await API.statement(S.ym);
    if (!st.ok) return UI.errBox({ message: 'مقدرتش أجيب الجدول' });
    var isRes = API.role === 'resident';
    var mineRow = st.flats.filter(function (f) { return f.mine; })[0];
    var tot = st.totals;
    var cols = st.columns || [];
    var files = st.files || [];
    var filesBy = {};
    files.forEach(function (f) { (filesBy[f.line_item_id] = filesBy[f.line_item_id] || []).push(f); });
    var moneySet = !!st.money_set;

    var h = UI.roleBar(isRes ? ('شقة ' + (mineRow ? mineRow.no : '') +
        (mineRow && mineRow.owner_name ? ' — ' + mineRow.owner_name : '')) : 'أمين الصندوق', '', true);
    h += UI.topBar({
      title: st.building_name,
      sub: 'جدول حساب ' + HC.monthLabel(st.ym),
      back: !isRes,
      gear: isRes,
      gearTo: 'info'
    });
    h += UI.monthNav(S.ym);

    if (!moneySet) {
      h += '<div class="banner">لسه محدش حدد مبالغ ' + esc(HC.monthLabel(st.ym)) +
           '. الجدول فيه الأسامي بس، من غير أي مبالغ.</div>';
    } else if (st.month_status !== 'posted') {
      h += '<div class="banner">الفترة دي لسه ماتفتحش. الجدول هيبان كامل بعد ما أمين الصندوق يفتحه.</div>';
    }

    h += '<div class="printonly">' + esc(st.building_name) + ' — جدول حساب ' +
      esc(HC.monthLabel(st.ym)) + (st.wallet ? ' — المحفظة: ' + esc(st.wallet) : '') + '</div>';

    h += '<div class="card" style="padding:10px 14px">' +
      '<div class="kv"><span>مستحق الفترة</span><b>' + amtE(tot.month_total) + '</b></div>' +
      '<div class="kv"><span>متأخرات من شهور فاتت</span><b>' + amtE(tot.arrears) + '</b></div>' +
      '<div class="kv"><span>الإجمالي</span><b>' + amtE(tot.total) + '</b></div>' +
      '<div class="kv"><span>اتحصل الفترة دي</span><b style="color:var(--green)">' +
        (moneySet ? HC.fmt(tot.paid || 0) : '—') + '</b></div>' +
      '<div class="kv"><span>لسه على الشقق</span><b style="color:var(--red)">' + amtE(tot.due) + '</b></div>' +
      '</div>';

    h += '<div class="hintline">اسحب الجدول يمين وشمال تشوف كل الأعمدة. صفك متعلّم بالأخضر.' +
      (files.length ? ' وعلامة ' + ICON.clip + ' جنب البند معناها فيه فاتورة مرفقة — اضغط عليها تشوفها.' : '') +
      '</div>';

    h += '<div class="card" style="padding:6px 4px">' +
      '<div class="scroll-x"><table class="stbl"><thead><tr>' +
      '<th class="c-no">م</th><th class="c-fl">الدور</th><th class="c-nm">الاسم</th>';

    cols.forEach(function (c) {
      var hasFiles = filesBy[c.key];
      h += '<th>' + esc(c.label) +
        (hasFiles ? '<button class="thclip" data-act="item-files" data-id="' + esc(c.key) + '" title="فاتورة مرفقة">' +
          ICON.clip + '<i>' + hasFiles.length + '</i></button>' : '') + '</th>';
    });
    h += '<th>متأخرات</th><th>الإجمالي</th><th class="c-nt">ملاحظات</th></tr></thead><tbody>';

    var byFloor = {};
    st.flats.forEach(function (f) { (byFloor[f.floor] = byFloor[f.floor] || []).push(f); });

    Object.keys(byFloor).sort(function (a, b) { return a - b; }).forEach(function (fl) {
      var rows = byFloor[fl];
      rows.forEach(function (f, i) {
        h += '<tr class="' + (f.mine ? 'me' : '') + '">';
        if (i === 0) {
          h += '<td class="c-fl" rowspan="' + rows.length + '">' + esc(floorLabel(+fl)) + '</td>';
        }
        h += '<td class="c-no">' + esc(f.no) + '</td>' +
             '<td class="c-nm">' + esc(f.owner_name || '—') + '</td>';
        cols.forEach(function (c) {
          var v = f.cells ? f.cells[c.key] : null;
          h += '<td class="n">' + (v === null || v === undefined ? '—' : HC.fmt(v)) + '</td>';
        });
        h += '<td class="n">' + (f.arrears === null || f.arrears === undefined ? '—' : HC.fmt(f.arrears)) + '</td>' +
             '<td class="n b">' + (f.total === null || f.total === undefined ? '' : HC.fmt(f.total)) + '</td>' +
             '<td class="c-nt">' + esc(noteOf(f)) + '</td></tr>';
      });
    });

    h += '</tbody><tfoot><tr>' +
      '<td colspan="2">الإجمالي</td><td class="c-nm">' + st.flats.length + ' شقة</td>';
    cols.forEach(function (c) {
      var vals = st.flats.map(function (f) {
        var v = f.cells ? f.cells[c.key] : null;
        return (v === null || v === undefined) ? null : Number(v);
      }).filter(function (v) { return v !== null; });
      h += '<td class="n">' + (vals.length ? HC.fmt(HC.round2(vals.reduce(function (a, v) { return a + v; }, 0))) : '') + '</td>';
    });
    h += '<td class="n">' + amt(tot.arrears) + '</td>' +
         '<td class="n">' + amt(tot.total) + '</td><td></td></tr></tfoot></table></div></div>';

    // رصيد الصندوق: بيظهر في الكشف بس لو أمين الصندوق فعّله
    if (st.fund) {
      h += '<div class="card fund">' +
        '<div class="fhead">' + ICON.vault + ' الصندوق</div>' +
        '<div class="fbal"><b>' + HC.fmt(st.fund.balance) + '</b><i>ج.م فاضل في الصندوق</i></div>' +
        '<div class="frow"><span>اتحصل من الشقق</span><b>' + HC.egp(st.fund.collected) + '</b></div>' +
        '<div class="frow"><span>اتصرف على العمارة</span><b>' + HC.egp(st.fund.paid_out) + '</b></div>' +
        '</div>';
    }

    h += '<div class="actions">' +
      '<button class="btn" data-act="copy-table">انسخ الجدول</button>' +
      '<button class="btn" data-act="print-table">اطبع / PDF</button>' +
      '</div>';

    if (files.length) {
      h += '<button class="btn" data-act="month-files">' + ICON.file +
        ' فواتير الفترة (' + files.length + ')</button>';
    }

    h += '<div class="sec-title"><span>مصاريف الشهرين</span></div>' +
         '<div class="card">';
    if (!(st.expenses || []).length) {
      h += '<div class="miniempty">مفيش مصاريف إضافية الفترة دي.</div>';
    } else {
      st.expenses.forEach(function (e) {
        h += '<div class="item"><span>' + esc(e.title) +
          '<span class="muted" style="font-size:11.5px"> · ' + scopeLabel(e.scope) + '</span></span>' +
          '<b>' + HC.fmt(e.amount) + '</b></div>';
      });
      var exSum = st.expenses.reduce(function (a, e) { return a + Number(e.amount); }, 0);
      h += '<div class="item total"><span>إجمالي المصاريف الإضافية</span><b>' + HC.fmt(HC.round2(exSum)) + '</b></div>';
    }
    h += '</div>';

    if (isRes) {
      h += '<div class="notice">الجدول ده للعلم بس. تسجيل الدفعات بيد أمين الصندوق.</div>';
    }
    h += '<div style="height:20px"></div>';
    return h;
  }

  /* ============================================================
     الفورمات
     ============================================================ */
  function expenseSheet() {
    UI.openSheet(
      '<h2>مصروف جديد</h2>' +
      '<p class="hint">مصروف خارج بنود الفترة. البرنامج هيقسمه على الشقق لوحده.</p>' +
      '<form data-form="expense">' +
        '<div class="field"><label>المصروف</label>' +
          '<input name="title" required maxlength="60" placeholder="إصلاح طلمبة المياه"></div>' +
        '<div class="two">' +
          '<div class="field"><label>المبلغ (ج.م)</label>' +
            '<input name="amount" inputmode="decimal" required placeholder="0"></div>' +
          '<div class="field"><label>التاريخ</label>' +
            '<input name="date" type="date" required value="' + HC.todayCairo() + '"></div>' +
        '</div>' +
        '<div class="field"><label>على مين؟</label>' +
          '<select name="scope">' +
            '<option value="all">كل الشقق — يتقسم بالتساوي</option>' +
            '<option value="elevator">الشقق اللي بتدفع أسانسير بس</option>' +
          '</select></div>' +
        '<button class="btn primary" type="submit">ضيف المصروف</button>' +
      '</form>', { focus: 'input[name=title]' });
  }

  function paymentSheet(flatId, prefill) {
    API.dashboard(S.ym).then(function (d) {
      var opts = d.flats.map(function (f) {
        return '<option value="' + f.id + '"' + (f.id === flatId ? ' selected' : '') + '>شقة ' +
          esc(f.no) + (f.owner_name ? ' — ' + esc(f.owner_name) : '') +
          (f.due > 0.004 ? ' (عليها ' + HC.fmt(f.due) + ')' : '') + '</option>';
      }).join('');
      UI.openSheet(
        '<h2>تسجيل دفعة</h2>' +
        '<p class="hint">فلوس استلمتها من شقة. بتتخصم من اللي عليها.</p>' +
        '<form data-form="payment">' +
          '<div class="field"><label>من شقة</label>' +
            '<select name="flatId">' + opts + '</select></div>' +
          '<div class="two">' +
            '<div class="field"><label>المبلغ (ج.م)</label>' +
              '<input name="amount" inputmode="decimal" required placeholder="0" value="' + (prefill || '') + '"></div>' +
            '<div class="field"><label>التاريخ</label>' +
              '<input name="date" type="date" required value="' + HC.todayCairo() + '"></div>' +
          '</div>' +
          '<div class="field"><label>طريقة الدفع</label>' +
            '<select name="method">' +
              '<option value="vodafone">فودافون كاش</option>' +
              '<option value="cash">كاش</option>' +
              '<option value="instapay">إنستاباي</option>' +
              '<option value="bank">تحويل بنكي</option>' +
              '<option value="other">تانية</option>' +
            '</select></div>' +
          '<div class="field"><label>رقم العملية / ملاحظة (اختياري)</label>' +
            '<input name="ref" maxlength="40" placeholder="آخر 4 أرقام من التحويل"></div>' +
          '<button class="btn primary" type="submit">سجل الدفعة</button>' +
        '</form>', { focus: 'input[name=amount]' });
    });
  }

  function flatSheet(f) {
    var isNew = !f;
    f = f || { no: '', floor: 1, owner_name: '', phone: '', pays_elevator: true };
    var monthAmt = 0;
    if (S.lastDash && S.lastDash.line_items) {
      S.lastDash.line_items.forEach(function (li) {
        if (!li.active) return;
        if (li.applies === 'elevator' && !f.pays_elevator) return;
        monthAmt += Number(li.amount) || 0;
      });
    }
    UI.openSheet(
      '<h2>' + (isNew ? 'ساكن جديد' : 'تعديل ساكن شقة ' + f.no) + '</h2>' +
      '<p class="hint">رقم الشقة والدور، واسم الساكن وموبايله.</p>' +
      '<form data-form="flat" data-id="' + esc(f.id || '') + '">' +
        '<div class="two">' +
          '<div class="field"><label>رقم الشقة</label>' +
            '<input name="no" required maxlength="6" placeholder="12" value="' + esc(f.no) + '"></div>' +
          '<div class="field"><label>الدور</label>' +
            '<input name="floor" inputmode="numeric" required maxlength="2" value="' + esc(f.floor) + '"></div>' +
        '</div>' +
        '<div class="field"><label>اسم الساكن</label>' +
          '<input name="owner" maxlength="40" placeholder="اكتب اسمه زي ما هو على الورقة" value="' + esc(f.owner_name || '') + '">' +
          '<div class="fh">الاسم ده بيبان في جدول الحساب المطبوع، وفي كل شاشة فيها الشقة.</div></div>' +
        '<div class="field"><label>الموبايل</label>' +
          '<input name="phone" inputmode="tel" maxlength="14" placeholder="01xxxxxxxxx" value="' + esc(f.phone || '') + '">' +
          '<div class="fh">اختياري. أمين الصندوق بس هو اللي بيشوفه، وبيستخدم في زرار الواتساب.</div></div>' +
        '<label class="chk" style="border:1px solid #e7e2d7;border-radius:13px;background:#fbfaf7;padding:12px">' +
          '<input type="checkbox" name="elevator"' + (f.pays_elevator ? ' checked' : '') + '>' +
          '<span class="cn">الشقة دي بتدفع أسانسير</span></label>' +
        '<div class="fh" style="margin-top:6px">المستحق على الشقة في الفترة: <b>' + HC.egp(monthAmt) + '</b>' +
          ' — بيتحسب من بنود الفترة. تغيير الأسانسير بيسري على الشهور الجديدة.</div>' +
        '<button class="btn primary" type="submit" style="margin-top:10px">' + (isNew ? 'ضيف الساكن' : 'احفظ') + '</button>' +
        (isNew ? '' : '<button class="btn danger" type="button" data-act="del-flat" data-id="' + esc(f.id) + '" style="margin-top:8px">امسح الشقة</button>') +
      '</form>', { focus: 'input[name=no]' });
  }

  /* لصق أسامي السكان من الورقة: سطر لكل شقة، بالترتيب */
  function namesSheet() {
    var d = S.lastDash || {};
    var flats = (d.flats || []).slice().sort(function (a, b) { return (+a.no) - (+b.no); });
    UI.openSheet(
      '<h2>أسامي السكان من الورقة</h2>' +
      '<p class="hint">انسخ عمود الأسماء من ورق الصيانة والصقه هنا، اسم في كل سطر. ' +
        'السطر الأول بيروح لشقة 1، والتاني لشقة 2، وهكذا.</p>' +
      '<form data-form="names">' +
        '<div class="field"><textarea name="names" rows="10" placeholder="ساكن 1&#10;ساكن 2&#10;ساكن 3"></textarea></div>' +
        '<div class="fh">الشقق اللي عندك: ' + flats.length + ' شقة. ' +
          'السطر الفاضي مش بيغيّر الاسم اللي موجود.</div>' +
        '<button class="btn primary" type="submit" style="margin-top:10px">حط الأسامي</button>' +
      '</form>');
  }

  function itemSheet(li) {
    var isNew = !li;
    li = li || { name: '', applies: 'all' };
    UI.openSheet(
      '<h2>' + (isNew ? 'بند جديد' : 'تعديل ' + li.name) + '</h2>' +
      '<p class="hint">البند اسم وقاعدة بس. المبلغ بتكتبه كل شهر في "مبالغ الشهرين".</p>' +
      '<form data-form="item" data-id="' + esc(li.id || '') + '">' +
        '<div class="field"><label>اسم البند</label>' +
          '<input name="name" required maxlength="30" value="' + esc(li.name) + '" placeholder="كهرباء"></div>' +
        '<div class="field"><label>على مين؟</label>' +
          '<select name="applies">' +
            '<option value="all"' + (li.applies === 'all' ? ' selected' : '') + '>كل الشقق</option>' +
            '<option value="elevator"' + (li.applies === 'elevator' ? ' selected' : '') + '>الشقق اللي بتدفع أسانسير بس</option>' +
          '</select></div>' +
        '<button class="btn primary" type="submit">احفظ</button>' +
        (isNew ? '' : '<button class="btn danger" type="button" data-act="del-item" data-id="' + esc(li.id) + '" style="margin-top:8px">امسح البند</button>') +
      '</form>', { focus: 'input[name=name]' });
  }


  /* مبلغ يدوي لشقة في الشهر */
  function flatAmountSheet(f) {
    if (!f) { UI.toast('الشقة مش موجودة'); return; }
    UI.openSheet(
      '<h2>مبلغ شقة ' + esc(f.no) + ' — ' + esc(HC.monthLabel(S.ym)) + '</h2>' +
      '<p class="hint">المبلغ اللي تكتبه هنا هو اللي بيتحسب على الشقة، بدل حساب البنود. ' +
        'لو مسحته، ترجع لحساب البنود.</p>' +
      '<div class="card" style="padding:10px 14px">' +
        '<div class="kv"><span>حساب البنود</span><b>' + amtE(f.computed) + '</b></div>' +
        '<div class="kv"><span>مبلغ يدوي</span><b>' + (isSet(f.manual) ? HC.egp(f.manual) : 'مفيش') + '</b></div>' +
        '<div class="kv"><span>المعتمد على الشقة</span><b>' + amtE(f.month_charge) + '</b></div>' +
      '</div>' +
      '<form data-form="flat-amount" data-id="' + esc(f.id) + '">' +
        '<div class="field"><label>مبلغ الشقة (ج.م)</label>' +
          '<input name="amount" inputmode="decimal" placeholder="مثال: 250" value="' +
            (isSet(f.manual) ? esc(f.manual) : '') + '"></div>' +
        '<button class="btn primary" type="submit">احفظ</button>' +
      '</form>' +
      (isSet(f.manual)
        ? '<button class="btn ghost" type="button" data-act="clear-flat-amount" data-id="' + esc(f.id) + '">' +
          'امسح المبلغ اليدوي وارجع لحساب البنود</button>'
        : ''), { focus: 'input[name=amount]' });
  }

  /* تصحيح المتأخرات بإيد أمين الصندوق */
  function arrearsSheet(f) {
    if (!f) { UI.toast('الشقة مش موجودة'); return; }
    UI.openSheet(
      '<h2>متأخرات شقة ' + esc(f.no) + '</h2>' +
      '<p class="hint">المتأخرات بتتحسب لوحدها من الشهور اللي فاتت: مجموع اللي عليها في الشهور اللي فاتت ' +
        'ناقص اللي دفعته. لو فيها غلط، اكتب الرقم الصح هنا — هيمشي على الفترة دي بس، والشهور الجاية ' +
        'بترجع تحسب لوحدها.</p>' +
      '<div class="card" style="padding:10px 14px">' +
        '<div class="kv"><span>المتأخرات المحسوبة</span><b>' + amt(f.arrears_computed) + '</b></div>' +
        '<div class="kv"><span>المتأخرات الماشية دلوقتي</span><b>' + amt(f.arrears) + '</b></div>' +
        (isSet(f.arrears_manual)
          ? '<div class="kv"><span>تصحيحك</span><b>' + HC.egp(f.arrears_manual) + '</b></div>' : '') +
      '</div>' +
      '<form data-form="flat-arrears" data-id="' + esc(f.id) + '">' +
        '<div class="field"><label>المتأخرات الصح (ج.م)</label>' +
          '<input name="amount" inputmode="decimal" placeholder="مثال: 125" value="' +
            (isSet(f.arrears_manual) ? esc(f.arrears_manual) : '') + '"></div>' +
        '<button class="btn primary" type="submit">احفظ التصحيح</button>' +
      '</form>' +
      (isSet(f.arrears_manual)
        ? '<button class="btn ghost" type="button" data-act="clear-flat-arrears" data-id="' + esc(f.id) + '">' +
          'امسح التصحيح وارجع للحساب التلقائي</button>'
        : ''), { focus: 'input[name=amount]' });
  }

  /* فواتير البند: عرض لكل السكان، ورفع لأمين الصندوق */
  async function filesSheet(list, title, liId) {
    var isT = API.role === 'treasurer';
    list = list || [];
    S.filesNow = list;
    S.filesItem = liId || '';
    var urls = {};
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      try {
        var u = await API.invoiceUrl(f);
        if (u && u.indexOf('data:') === 0) {
          var blob = await (await fetch(u)).blob();
          u = URL.createObjectURL(blob);
        }
        urls[f.id] = u || '';
      } catch (e) { urls[f.id] = ''; }
    }

    var h = '<h2>' + esc(title) + '</h2>';
    h += '<p class="hint">' + (isT
      ? 'صور أو PDF للفواتير. تقدر تضيف أكتر من ملف للبند الواحد.'
      : 'دي الفواتير اللي أمين الصندوق رفعها. تقدر تفتحها، ومش بتتغير من عندك.') + '</p>';

    if (!list.length) {
      h += '<div class="miniempty">مفيش فواتير مرفقة.</div>';
    } else {
      h += '<div class="card" style="padding:4px 12px">';
      list.forEach(function (f) {
        var isImg = String(f.mime || '').indexOf('image') === 0;
        h += '<div class="filerow">' +
          (isImg && urls[f.id]
            ? '<img class="fthumb" src="' + esc(urls[f.id]) + '" alt="">'
            : '<div class="ficon">' + (isImg ? ICON.photo : ICON.file) + '</div>') +
          '<div class="grow" style="flex:1;min-width:0">' +
            '<div class="r1">' + esc(f.filename) + '</div>' +
            '<div class="r2">' + esc(f.item || '') +
              (f.size_bytes ? ' · ' + Math.max(1, Math.round(f.size_bytes / 1024)) + ' ك.ب' : '') + '</div>' +
          '</div>' +
          (urls[f.id]
            ? '<a class="btn mini" href="' + esc(urls[f.id]) + '" target="_blank" rel="noopener" ' +
              'style="text-decoration:none">افتح</a>'
            : '') +
          (isT ? '<button class="btn mini ghost" data-act="del-file" data-id="' + esc(f.id) + '">امسح</button>' : '') +
          '</div>';
      });
      h += '</div>';
    }

    if (isT) {
      h += '<div class="two" style="margin-top:14px">' +
        '<label class="btn primary" style="text-align:center;cursor:pointer">' +
          ICON.photo + ' صوّر الفاتورة' +
          '<input type="file" accept="image/*" capture="environment" class="filein" ' +
            'data-item="' + esc(liId || '') + '"></label>' +
        '<label class="btn" style="text-align:center;cursor:pointer">' +
          ICON.file + ' اختار ملف' +
          '<input type="file" accept="image/*,application/pdf" class="filein" ' +
            'data-item="' + esc(liId || '') + '"></label>' +
        '</div>' +
        '<div class="fh" style="margin-top:8px">الصورة أو الـ PDF لحد 5 ميجا. السكان بيشوفوها على طول.</div>';
    }
    UI.openSheet(h);
  }

  async function openFiles(liId, title) {
    try {
      var r = await API.monthInvoices(S.ym);
      var list = (r && r.files ? r.files : []).filter(function (f) {
        return !liId || f.line_item_id === liId;
      });
      await filesSheet(list, title || ('فواتير ' + HC.monthLabel(S.ym)), liId);
    } catch (e) {
      UI.toast(e.message || 'مقدرتش أجيب الفواتير', 3400);
    }
  }

  function walletSheet(wallet, label) {
    UI.openSheet(
      '<h2>محفظة التحويل</h2>' +
      '<p class="hint">الرقم اللي السكان بيحولوا عليه. بيتغير من هنا في أي وقت.</p>' +
      '<form data-form="wallet">' +
        '<div class="field"><label>رقم المحفظة</label>' +
          '<input name="number" inputmode="tel" maxlength="20" value="' + esc(wallet || '') + '" placeholder="01xxxxxxxxx"></div>' +
        '<div class="field"><label>اسم الخدمة</label>' +
          '<input name="label" maxlength="20" value="' + esc(label || 'فودافون كاش') + '"></div>' +
        '<button class="btn primary" type="submit">احفظ</button>' +
      '</form>', { focus: 'input[name=number]' });
  }

  function buildingSheet(name) {
    UI.openSheet(
      '<h2>اسم العمارة</h2>' +
      '<p class="hint">بيظهر للسكان في البرنامج وفي رسايل الواتساب.</p>' +
      '<form data-form="building">' +
        '<div class="field"><label>الاسم</label>' +
          '<input name="name" required maxlength="40" value="' + esc(name) + '"></div>' +
        '<button class="btn primary" type="submit">احفظ</button>' +
      '</form>', { focus: 'input[name=name]' });
  }

  function notifySheet(d) {
    var posted = d.month && d.month.status === 'posted';
    var rows = d.flats.filter(function (f) { return f.due > 0.004; });
    var h = '<h2>بلّغ السكان</h2>' +
      '<p class="hint">' + (posted ? 'الفترة مفتوحة. ' : '') +
      'دي رسالة جاهزة لكل شقة عليها فلوس.</p>';

    if (root.PUSH) {
      h += '<div class="switchrow" style="border:1px solid var(--line);border-radius:13px;padding:12px;background:#fbfaf7;margin-bottom:12px">' +
        '<div><div class="t">إشعار على الموبايل</div>' +
        '<div class="s">' + (root.PUSH.enabled ? 'شغال على الموبايل ده' :
          (root.PUSH.supported ? 'لسه مفتوحش' : 'المتصفح ده مش بيدعمه')) + '</div></div>' +
        '<button class="btn sm" data-act="push-on" style="width:auto;padding:9px 14px">' +
          (root.PUSH.enabled ? 'جرب' : 'شغّل') + '</button>' +
      '</div>';
    }

    h += '<button class="btn primary" data-act="copy-broadcast" style="margin-bottom:8px">انسخ رسالة لكل الشقق</button>';
    h += '<div class="hintline" style="margin-top:12px">أو ابعت لواحدة واحدة:</div>';
    h += '<div style="max-height:44vh;overflow:auto">';
    if (!rows.length) h += '<div class="miniempty">مفيش شقة عليها فلوس.</div>';
    rows.forEach(function (f) {
      h += '<div class="row" style="cursor:default">' +
        '<div class="avatar">' + esc(f.no) + '</div>' +
        '<div class="grow"><div class="r1">شقة ' + esc(f.no) + '</div>' +
        '<div class="r2">' + HC.egp(f.due) + '</div></div>' +
        (f.phone
          ? '<a class="btn sm wa" style="width:auto;padding:9px 12px;text-decoration:none" target="_blank" rel="noopener" href="' +
            'https://wa.me/' + HC.waPhone(f.phone) + '?text=' + encodeURIComponent(waText(f, S.ym, d.building_name)) + '">واتساب</a>'
          : '<span class="amt zero">مفيش رقم</span>') +
        '</div>';
    });
    h += '</div>';
    UI.openSheet(h);
  }

  function waText(f, ym, buildingName) {
    var L = [];
    L.push('حساب ' + (buildingName || 'العمارة'));
    L.push('شهر ' + HC.monthLabel(ym));
    L.push('');
    L.push('شقة ' + f.no + ':');
    if (f.month_charge !== null && f.month_charge !== undefined) {
      L.push('مصاريف الشهرين: ' + HC.egp(f.month_charge));
    }
    if ((f.arrears || 0) > 0.004) L.push('متأخرات: ' + HC.egp(f.arrears));
    if ((f.paid_this_month || 0) > 0.004) L.push('اللي دفعت: ' + HC.egp(f.paid_this_month));
    L.push('');
    if (f.due === null || f.due === undefined) {
      L.push('لسه محدش حدد مبلغ الفترة.');
    } else if (f.due > 0.004) {
      L.push('المطلوب: ' + HC.egp(f.due));
      L.push('تحوّل على محفظة العمارة، واكتب المرجع:');
      L.push(HC.refText(buildingName, ym, f.no));
    } else if (f.due < -0.004) {
      L.push('لك عند العمارة: ' + HC.egp(-f.due));
    } else {
      L.push('حسابك خلصان ✓');
    }
    return L.join('\n');
  }

  root.SCREENS = {
    S: S,
    login: login, claimFlatSheet: claimFlatSheet, claimTreasurerSheet: claimTreasurerSheet,
    residentHome: residentHome, residentPays: residentPays, residentInfo: residentInfo,
    treasurerHome: treasurerHome, expensesScreen: expensesScreen, flatsScreen: flatsScreen,
    flatScreen: flatScreen, reportScreen: reportScreen, itemsScreen: itemsScreen,
    expenseSheet: expenseSheet, paymentSheet: paymentSheet, flatSheet: flatSheet,
    namesSheet: namesSheet,
    itemSheet: itemSheet, walletSheet: walletSheet, buildingSheet: buildingSheet,
    notifySheet: notifySheet, waText: waText, methodLabel: methodLabel, row: row,
    statementScreen: statementScreen, floorLabel: floorLabel, noteOf: noteOf, auditScreen: auditScreen,
    flatAmountSheet: flatAmountSheet, arrearsSheet: arrearsSheet,
    itemsPreviewHTML: itemsPreviewHTML, planFromForm: planFromForm,
    filesSheet: filesSheet, openFiles: openFiles,
    amt: amt, amtE: amtE, isSet: isSet
  };
})(typeof window !== 'undefined' ? window : globalThis);
