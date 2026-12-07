/* ============================================================
   حساب العمارة — التشغيل
   ============================================================ */
(function (root) {
  'use strict';
  var HC = root.HC, API = root.API, UI = root.UI, SC = root.SCREENS, PUSH = root.PUSH;
  var S = SC.S;

  var route = { name: 'me', id: null };
  var booted = false;
  var realtimeCh = null;

  function app() { return document.getElementById('app'); }

  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '');
    var p = h.split('/');
    if (p[0] === 'flat' && p[1]) return { name: 'flat', id: p[1] };
    if (['me', 'pays', 'info', 'home', 'expenses', 'flats', 'report', 'items', 'table', 'audit'].indexOf(p[0]) > -1) {
      return { name: p[0], id: null };
    }
    return null;
  }

  function homeRoute() {
    return API.role === 'treasurer' ? 'home' : 'me';
  }

  function navFor(name) {
    if (!API.role) return '';
    if (API.role === 'treasurer') {
      return UI.nav('treasurer', name === 'flat' ? 'flats' : name);
    }
    return UI.nav('resident', name === 'pays' ? 'pays' : (name === 'info' ? 'info' : (name === 'audit' ? 'audit' : 'me')));
  }

  function demoBanner() {
    if (API.mode !== 'demo') return '';
    var other = API.role === 'treasurer' ? 'resident' : 'treasurer';
    var label = API.role === 'treasurer' ? 'شوفها كساكن' : 'شوفها كأمين الصندوق';
    return '<div class="banner demo" style="margin:10px 0"><span>وضع تجريبي — البيانات وهمية على الجهاز ده بس.' +
      ' <a href="#" data-act="demo-switch" data-role="' + other + '" style="color:inherit;font-weight:800">' + label + '</a>' +
      ' · <a href="#" data-act="reset-demo" style="color:inherit;font-weight:800">إعادة</a></span></div>';
  }

  // بداية دورة التحصيل: لو العمارة بتحصّل من سبتمبر، الفترة الحالية نوفمبر-ديسمبر
  // بتتطبق أول ما نعرف الإعداد، وبعد كل claim وبعد أي تحديث للبروفايل.
  function applyCycleStart() {
    var cs = API.profile && API.profile.cycle_start_month;
    if (!cs) return false;
    if (S._cycle === cs) return false;
    S._cycle = cs;
    S.ym = HC.currentPeriod(cs);
    return true;
  }

  var renderSeq = 0;
  async function render() {
    var mySeq = ++renderSeq;   // عشان لو اتنين render اشتغلوا مع بعض، الأخير هو اللي يكتب
    var el = app();
    var r = parseHash();
    if (!r) { location.hash = '#/' + homeRoute(); return; }

    // الساكن مالوش دعوة بشاشات أمين الصندوق والعكس
    if (API.role === 'treasurer' && ['me', 'pays', 'info'].indexOf(r.name) > -1) r = { name: 'home', id: null };
    if (API.role === 'resident' && ['home', 'expenses', 'flats', 'report', 'items', 'flat'].indexOf(r.name) > -1) {
      r = { name: 'me', id: null };
    }
    route = r;
    if (applyCycleStart() && r.name !== 'audit') { /* الفترة اتظبطت على دورة العمارة */ }

    if (!API.role) {
      el.innerHTML = demoBanner() + SC.login();
      return;
    }

    el.innerHTML = demoBanner() + '<div id="screen">' + UI.spinner() + '</div>';

    var html;
    try {
      if (API.role === 'treasurer') {
        if (r.name === 'expenses') html = await SC.expensesScreen();
        else if (r.name === 'flats') html = await SC.flatsScreen();
        else if (r.name === 'flat') html = await SC.flatScreen(r.id);
        else if (r.name === 'report') html = await SC.reportScreen();
        else if (r.name === 'items') html = await SC.itemsScreen();
        else if (r.name === 'table') html = await SC.statementScreen();
        else if (r.name === 'audit') html = await SC.auditScreen();
        else html = await SC.treasurerHome();
      } else {
        if (r.name === 'pays') html = await SC.residentPays();
        else if (r.name === 'table') html = await SC.statementScreen();
        else if (r.name === 'info') html = await SC.residentInfo();
        else if (r.name === 'audit') html = await SC.auditScreen();
        else html = await SC.residentHome();
      }
    } catch (e) {
      console.error(e);
      html = UI.errBox(e);
    }

    if (mySeq !== renderSeq) return;   // نتيجة قديمة — شاشة أحدث بدأت، سيبها هي اللي تكتب

    var holder = document.getElementById('screen');
    if (holder) holder.innerHTML = html;
    else el.innerHTML = html;

    var oldNav = el.querySelector('.nav');
    if (oldNav) oldNav.parentNode.removeChild(oldNav);
    if (API.role) el.insertAdjacentHTML('beforeend', navFor(r.name));
    window.scrollTo(0, 0);
  }

  function go(name, id) {
    var hash = '#/' + name + (id ? '/' + id : '');
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function reload() { render(); }

  /* ---------------- الأحداث ---------------- */
  function onClick(ev) {
    // لينكات (واتساب) بتفتح لوحدها، وما نعملش حاجة تانية —
    // إلا اللينكات اللي ليها data-act (زى التبديل في الوضع التجريبي) فبتتكمل عادي
    var link = ev.target.closest('a[href]');
    if (link && !link.hasAttribute('data-act') && (link.getAttribute('href') || '') !== '#') return;
    // زرار الحفظ جوه فورم: الفورم هو اللي بيتصرف، مش أي data-act حواليه
    if (ev.target.closest('button[type=submit],input[type=submit]')) return;
    var t = ev.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    var id = t.getAttribute('data-id');
    var d = S.lastDash || {};

    switch (act) {
      case 'no-phone':
        ev.preventDefault();
        UI.toast(t.getAttribute('data-why') || 'مفيش رقم موبايل', 3400);
        return;
      case 'remind':
        ev.preventDefault();
        sendReminder(id);
        return;
      case 'rem-read':
        ev.preventDefault();
        API.markReminderRead(id).then(function (r) {
          UI.toast(r && r.ok ? 'تمام، التنبيه اتقري' : 'مقدرتش', 2500);
          render();
        });
        return;
      case 'paste-names':
        ev.preventDefault();
        SC.namesSheet();
        return;
      case 'item-files': {
        ev.preventDefault();
        var nm = '';
        ((S.lastDash && S.lastDash.line_items) || []).forEach(function (x) { if (x.id === id) nm = x.name; });
        SC.openFiles(id, 'فواتير ' + (nm || 'البند') + ' — ' + HC.monthLabel(S.ym));
        return;
      }
      case 'month-files':
        ev.preventDefault();
        SC.openFiles(null, 'فواتير ' + HC.monthLabel(S.ym));
        return;
      case 'item-mode': {
        ev.preventDefault();
        var mode = t.getAttribute('data-mode') === 'total' ? 'total' : 'per_flat';
        var row = t.closest('.mrow');
        if (row) {
          var hid = row.querySelector('input[type="hidden"][name^="mode_"]');
          if (hid) hid.value = mode;
          var segs = row.querySelectorAll('.mseg button');
          for (var si = 0; si < segs.length; si++) {
            segs[si].classList.toggle('on', segs[si] === t);
          }
        }
        refreshItemsPreview();
        return;
      }
      case 'use-last': {
        ev.preventDefault();
        var lrow = t.closest('.mrow');
        if (lrow) {
          var lmode = t.getAttribute('data-mode') === 'total' ? 'total' : 'per_flat';
          var lhid = lrow.querySelector('input[type="hidden"][name^="mode_"]');
          if (lhid) lhid.value = lmode;
          var lsegs = lrow.querySelectorAll('.mseg button');
          for (var li2 = 0; li2 < lsegs.length; li2++) {
            lsegs[li2].classList.toggle('on', lsegs[li2].getAttribute('data-mode') === lmode);
          }
          var linp = lrow.querySelector('input.amtin');
          if (linp) linp.value = t.getAttribute('data-amount') || '';
          t.remove();
        }
        refreshItemsPreview();
        return;
      }
      case 'flat-amount':
        ev.preventDefault();
        withFlat(id, SC.flatAmountSheet);
        return;
      case 'flat-arrears':
        ev.preventDefault();
        withFlat(id, SC.arrearsSheet);
        return;
      case 'clear-flat-arrears':
        ev.preventDefault();
        API.setFlatAmount(S.ym, id, null, 'arrears').then(function (r) {
          if (r && r.ok === false) { UI.toast(r.message || 'مقدرتش'); return; }
          UI.closeSheet(); UI.toast('التصحيح اتمسح — رجع للحساب التلقائي'); render();
        }).catch(function (e) { UI.toast(e.message); });
        return;
      case 'clear-flat-amount':
        ev.preventDefault();
        API.setFlatAmount(S.ym, id, null).then(function (r) {
          if (r && r.ok === false) { UI.toast(r.message || 'مقدرتش'); return; }
          UI.closeSheet(); UI.toast('المبلغ اليدوي اتمسح — رجع لحساب البنود'); render();
        }).catch(function (e) { UI.toast(e.message); });
        return;
      case 'del-file':
        if (confirm('تمسح الفاتورة دي؟')) {
          API.deleteInvoice({ id: id }).then(function (r) {
            if (r && r.ok === false) { UI.toast(r.message || 'مقدرتش'); return; }
            UI.toast('الفاتورة اتمسحت');
            SC.openFiles(SC.S.filesItem || null, 'فواتير ' + HC.monthLabel(S.ym));
          }).catch(function (e) { UI.toast(e.message); });
        }
        return;
      case 'go': ev.preventDefault(); go(t.getAttribute('data-to')); return;
      case 'back': ev.preventDefault(); history.length > 1 ? history.back() : go(homeRoute()); return;
      case 'close-sheet': UI.closeSheet(); return;
      case 'reload': reload(); return;
      case 'dismiss': SC.S.seen[id] = 1; try { localStorage.setItem('hesab_ui_v1', JSON.stringify(S.seen)); } catch (e) { } render(); return;
      case 'demo-switch':
        ev.preventDefault();
        location.href = location.pathname + '?demo=' + (t.getAttribute('data-role') || 'treasurer') +
          (t.getAttribute('data-role') === 'resident' ? '#/me' : '#/home');
        return;
      case 'reset-demo':
        ev.preventDefault();
        try { localStorage.removeItem('hesab_demo_v2'); } catch (e) { }
        location.reload(); return;

      case 'month-prev': S.ym = HC.shiftPeriod(S.ym, -1); reload(); return;
      case 'month-next': S.ym = HC.shiftPeriod(S.ym, 1); reload(); return;

      case 'logout': doLogout(); return;

      case 'copy-wallet':
        UI.copyText(String(d.wallet || '')).then(function (ok) {
          UI.toast(ok ? 'رقم المحفظة اتنسخ' : 'مقدرتش أنسخ');
        }); return;
      case 'copy-ref':
        UI.copyText(refLine()).then(function (ok) { UI.toast(ok ? 'المرجع اتنسخ' : 'مقدرتش أنسخ'); }); return;
      case 'copy-all':
        UI.copyText('حوّل ' + HC.egp(dueNow()) + ' على ' + (d.wallet || '') + '\nالمرجع: ' + refLine())
          .then(function (ok) { UI.toast(ok ? 'اتنسخ — الصقه في المحفظة' : 'مقدرتش أنسخ', 3200); }); return;
      case 'copy-code':
        UI.copyText(String(id || '')).then(function (ok) { UI.toast(ok ? 'الكود اتنسخ' : 'مقدرتش أنسخ'); }); return;

      case 'copy-report':
        copyReport(); return;
      case 'copy-table':
        copyTable(); return;
      case 'print-table':
        window.print(); return;
      case 'copy-broadcast':
        copyBroadcast(); return;

      case 'toggle-fund':
        ev.preventDefault();
        (function () {
          var cur = S.lastDash && S.lastDash.fund ? !!S.lastDash.fund.show_fund : false;
          API.setShowFund(!cur).then(function (r) {
            if (r && r.ok) {
              UI.toast(r.show_fund ? 'تمام، السكان هيشوفوا رصيد الصندوق' : 'رصيد الصندوق اتخبى عن السكان', 2600);
              reload();
            } else {
              UI.toast('مقدرتش أغيّر الإعداد', 2600);
            }
          });
        })();
        return;
      case 'add-expense': SC.expenseSheet(); return;
      case 'add-payment': SC.paymentSheet(id || null, id ? prefillFor(id) : ''); return;
      case 'add-flat': SC.flatSheet(null); return;
      case 'edit-flat': withFlat(id, SC.flatSheet); return;
      case 'add-item': SC.itemSheet(null); return;
      case 'edit-item': withItem(id, SC.itemSheet); return;
      case 'edit-wallet': SC.walletSheet(d.wallet, d.wallet_label); return;
      case 'edit-building': SC.buildingSheet(d.building_name); return;
      case 'notify': SC.notifySheet(d); return;
      case 'post-month': doPostMonth(); return;
      case 'test-push': doTestPush(); return;
      case 'push-on': doEnablePush(); return;

      case 'open-flat': go('flat', id); return;

      case 'claim-flat': SC.claimFlatSheet(); return;
      case 'claim-treasurer': SC.claimTreasurerSheet(); return;

      case 'del-expense':
        if (confirm('تمسح المصروف ده؟ الحساب هيرجع زي ما كان.')) {
          API.deleteExpense(id).then(function () { UI.toast('اتمسح'); reload(); })
            .catch(function (e) { UI.toast(e.message); });
        }
        return;

      case 'del-payment':
        if (confirm('تمسح الدفعة دي؟')) {
          API.deletePayment(id).then(function () { UI.toast('اتمسحت'); reload(); })
            .catch(function (e) { UI.toast(e.message); });
        }
        return;

      case 'del-flat':
        if (confirm('تمسح الشقة؟ كل مستحقاتها ودفعاتها هتتشال.')) {
          API.deleteFlat(id).then(function () { UI.closeSheet(); UI.toast('اتمسحت'); go('flats'); })
            .catch(function (e) { UI.toast(e.message); });
        }
        return;

      case 'del-item':
        if (confirm('تمسح البند؟ مش هيظهر في الشهور الجديدة.')) {
          API.deleteLineItem(id).then(function () { UI.closeSheet(); UI.toast('اتمسح'); reload(); })
            .catch(function (e) { UI.toast(e.message); });
        }
        return;
    }
  }

  function dueNow() {
    var s = S.lastSummary;
    return s ? Number(s.due) : 0;
  }
  function refLine() {
    var s = S.lastSummary;
    if (!s) return '';
    return HC.refText(s.building_name, s.ym, s.flat_no);
  }
  function prefillFor(id) {
    var d = S.lastDash;
    if (!d || !d.flats) return '';
    var f = d.flats.filter(function (x) { return x.id === id; })[0];
    return f && f.due > 0 ? String(HC.round2(f.due)) : '';
  }

  async function withFlat(id, fn) {
    var d = await API.dashboard(S.ym);
    var f = d.flats.filter(function (x) { return x.id === id; })[0];
    fn(f);
  }
  async function withItem(id, fn) {
    var d = await API.dashboard(S.ym);
    var li = (d.line_items || []).filter(function (x) { return x.id === id; })[0];
    fn(li);
  }

  function doLogout() {
    if (!confirm('تخرج من الحساب؟ هتحتاج الكود تاني عشان تدخل.')) return;
    try { localStorage.removeItem('hesab_ui_v1'); } catch (e) { }
    if (API.mode === 'demo') {
      API._demoRole = null;
      try { localStorage.removeItem('hesab_demo_v2'); } catch (e) { }
      location.hash = '#/me';
      location.reload();
      return;
    }
    API.client.auth.signOut().then(function () { location.reload(); });
  }

  var MAX_UPLOAD = 5 * 1024 * 1024;      // 5 ميجا
  var MAX_DEMO = 1200 * 1024;            // الوضع التجريبي بيتخزن في المتصفح، فخليناه أصغر

  function readDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || '')); };
      fr.onerror = function () { reject(new Error('مقدرتش أقرا الملف')); };
      fr.readAsDataURL(file);
    });
  }

  async function uploadInvoice(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    var liId = input.getAttribute('data-item') || '';
    var limit = API.mode === 'demo' ? MAX_DEMO : MAX_UPLOAD;
    if (file.size > limit) {
      UI.toast(API.mode === 'demo'
        ? 'في الوضع التجريبي خلي الملف أصغر من 1 ميجا'
        : 'الملف كبير — خليه أقل من 5 ميجا', 3600);
      input.value = '';
      return;
    }
    if (!liId) { UI.toast('اختار البند الأول'); return; }
    UI.toast('برفع الفاتورة...', 6000);
    try {
      var data = '';
      if (API.mode === 'demo') data = await readDataUrl(file);
      var r = await API.attachInvoice({
        ym: S.ym, lineItemId: liId, file: file,
        filename: file.name || 'فاتورة', mime: file.type || '', size: file.size, data: data
      });
      if (r && r.ok === false) throw new Error(r.message || 'مقدرتش أرفع');
      UI.toast('الفاتورة اترفعت — السكان هيشوفوها');
      await render();
      SC.openFiles(liId, 'فواتير ' + HC.monthLabel(S.ym));
    } catch (e) {
      UI.toast(e.message || 'مقدرتش أرفع الفاتورة', 4000);
    } finally {
      input.value = '';
    }
  }

  async function doPostMonth() {
    var posted = S.lastDash && S.lastDash.month && S.lastDash.month.status === 'posted';
    if (posted) { UI.toast('الشهر ده مفتوح خلاص'); return; }
    if (!confirm('هيتحسب على كل شقة مستحق ' + HC.monthLabel(S.ym) + '. نكمل؟')) return;
    try {
      UI.toast('بفتح الشهر...');
      var r = await API.postMonth(S.ym);
      if (r && r.ok === false) { UI.toast(r.message || 'مقدرتش'); return; }
      UI.toast('الشهر اتفتح — ' + ((r.total === null || r.total === undefined) ? 'من غير مبالغ' : HC.egp(r.total)));
      await render();
      var pr = await PUSH.notifyBuilding(
        'حساب ' + HC.monthLabel(S.ym),
        'الشهر اتفتح. افتح البرنامج تشوف المطلوب منك.'
      );
      if (pr && pr.sent && pr.count) UI.toast('اتبعت إشعار لـ ' + pr.count + ' موبايل', 3200);
    } catch (e) {
      UI.toast(e.message || 'حصلت مشكلة');
    }
  }

  async function doEnablePush() {
    try {
      await PUSH.enable();
      UI.toast('الإشعارات شغالة على الموبايل ده');
      reload();
    } catch (e) {
      UI.toast(e.message || 'مقدرتش أشغل الإشعارات', 3600);
    }
  }

  function doTestPush() {
    PUSH.local('حساب العمارة', 'ده إشعار تجريبي. لو شفته، الإشعارات شغالة.');
    UI.toast('لو مفيش إشعار ظهر، شغّل الإشعارات من "بلّغ السكان"', 3600);
  }

  function copyReport() {
    var d = S.lastDash;
    if (!d) return;
    var L = [];
    L.push('تقرير ' + d.building_name + ' — ' + HC.monthLabel(S.ym));
    var moneyOr = function (v) { return (v === null || v === undefined) ? 'لسه محدش حدد' : HC.egp(v); };
    L.push('مستحق الشهر: ' + moneyOr(d.totals.month_charge));
    L.push('اتحصل: ' + HC.egp(d.totals.collected));
    L.push('لسه: ' + moneyOr(d.totals.outstanding));
    L.push('');
    d.flats.forEach(function (f) {
      L.push('شقة ' + f.no + ': ' + (f.due === null || f.due === undefined ? 'لسه محدش حدد'
        : (f.due > 0.004 ? 'عليها ' + HC.egp(f.due)
        : (f.due < -0.004 ? 'ليها ' + HC.egp(-f.due) : 'خلصان'))));
    });
    UI.copyText(L.join('\n')).then(function (ok) { UI.toast(ok ? 'التقرير اتنسخ' : 'مقدرتش أنسخ'); });
  }

  function copyTable() {
    var st = S.lastStatement;
    if (!st) return;
    var L = [];
    L.push(st.building_name + ' — حساب ' + HC.monthLabel(st.ym));
    L.push(['م', 'الدور', 'الاسم'].concat(st.columns.map(function (c) { return c.label; }))
      .concat(['متأخرات', 'الإجمالي', 'ملاحظات']).join(' | '));
    st.flats.forEach(function (f) {
      var row = [f.no, floorLabel(f.floor), f.owner_name || '-'];
      st.columns.forEach(function (c) {
        var v = f.cells ? f.cells[c.key] : null;
        row.push((v === null || v === undefined) ? '' : HC.fmt(v));
      });
      row.push((f.arrears === null || f.arrears === undefined) ? '' : HC.fmt(f.arrears),
               (f.total === null || f.total === undefined) ? '' : HC.fmt(f.total), noteOf(f));
      L.push(row.join(' | '));
    });
    var moneyOr2 = function (v) { return (v === null || v === undefined) ? '—' : HC.egp(v); };
    L.push('');
    L.push('إجمالي الشهر: ' + moneyOr2(st.totals.month_total));
    L.push('متأخرات: ' + moneyOr2(st.totals.arrears));
    L.push('الإجمالي: ' + moneyOr2(st.totals.total));
    if (st.wallet) L.push('المحفظة: ' + st.wallet);
    UI.copyText(L.join('\n')).then(function (ok) { UI.toast(ok ? 'الجدول اتنسخ' : 'مقدرتش أنسخ', 3000); });
  }

  function floorLabel(n) { return SC.floorLabel(n); }
  function noteOf(f) { return SC.noteOf(f); }

  async function sendReminder(flatId) {
    var r = await API.sendReminder(flatId, S.ym);
    if (!r || r.ok === false) { UI.toast((r && r.message) || 'مقدرتش أبعت', 3200); return; }
    UI.toast('التنبيه اتبعت — الساكن هيشوفه لما يفتح البرنامج', 3400);
    render();
  }

  function copyBroadcast() {
    var d = S.lastDash;
    if (!d) return;
    var L = ['حساب ' + d.building_name + ' — ' + HC.monthLabel(S.ym), ''];
    d.flats.forEach(function (f) {
      if (f.due > 0.004) {
        L.push('شقة ' + f.no + ': ' + HC.egp(f.due) + ' — المرجع: ' + HC.refText(d.building_name, S.ym, f.no));
      }
    });
    if (d.wallet) { L.push(''); L.push('المحفظة: ' + d.wallet); }
    UI.copyText(L.join('\n')).then(function (ok) { UI.toast(ok ? 'الرسالة اتنسخت' : 'مقدرتش أنسخ', 3000); });
  }

  /* ---------------- الفورمات ---------------- */
  async function onSubmit(ev) {
    var form = ev.target.closest('form[data-form]');
    if (!form) return;
    ev.preventDefault();
    var kind = form.getAttribute('data-form');
    var fd = new FormData(form);
    var btn = form.querySelector('button[type=submit]');
    if (btn) btn.disabled = true;

    try {
      if (kind === 'claim-flat') {
        var r = await API.claimFlat(String(fd.get('code') || ''), String(fd.get('phone') || ''));
        if (!r.ok) { UI.toast(r.message || 'الكود غلط', 3200); if (btn) btn.disabled = false; return; }
        UI.closeSheet();
        await API.reloadProfile();
        applyCycleStart();
        UI.toast('أهلاً بيك — شقة ' + r.flat_no);
        go('me');
        return;
      }

      if (kind === 'claim-treasurer') {
        var r2 = await API.claimTreasurer(String(fd.get('code') || ''), String(fd.get('name') || ''));
        if (!r2.ok) { UI.toast(r2.message || 'الكود غلط', 3200); if (btn) btn.disabled = false; return; }
        UI.closeSheet();
        await API.reloadProfile();
        applyCycleStart();
        UI.toast('أهلاً يا أمين الصندوق');
        go('home');
        return;
      }

      if (kind === 'expense') {
        var title = String(fd.get('title') || '').trim();
        var amount = HC.parseNum(fd.get('amount'));
        if (!title) { UI.toast('اكتب اسم المصروف'); if (btn) btn.disabled = false; return; }
        if (amount <= 0) { UI.toast('اكتب مبلغ أكبر من صفر'); if (btn) btn.disabled = false; return; }
        var date = String(fd.get('date') || HC.todayCairo());
        var res = await API.addExpense({
          ym: date.slice(0, 7), title: title, amount: amount,
          scope: String(fd.get('scope') || 'all')
        });
        if (res && res.ok === false) { UI.toast(res.message || 'مقدرتش'); if (btn) btn.disabled = false; return; }
        UI.closeSheet();
        S.ym = date.slice(0, 7);
        UI.toast('اتضاف — اتقسم على ' + res.flats + ' شقة');
        await render();
        PUSH.notifyBuilding('مصروف جديد: ' + title,
          'اتضاف على حساب ' + HC.monthLabel(S.ym) + '. افتح البرنامج تشوف نصيبك.');
        return;
      }

      if (kind === 'payment') {
        var amt = HC.parseNum(fd.get('amount'));
        if (amt <= 0) { UI.toast('اكتب مبلغ أكبر من صفر'); if (btn) btn.disabled = false; return; }
        var pr = await API.recordPayment({
          flat_id: String(fd.get('flatId') || ''),
          amount: amt,
          paid_on: String(fd.get('date') || HC.todayCairo()),
          method: String(fd.get('method') || 'vodafone'),
          ref: String(fd.get('ref') || '').trim()
        });
        if (pr && pr.ok === false) { UI.toast(pr.message || 'مقدرتش'); if (btn) btn.disabled = false; return; }
        UI.closeSheet();
        UI.toast('اتسجلت — باقي ' + HC.egp(pr.due_after || 0));
        render();
        return;
      }

      if (kind === 'flat') {
        var no = String(fd.get('no') || '').trim();
        if (!no) { UI.toast('اكتب رقم الشقة'); if (btn) btn.disabled = false; return; }
        var ph = String(fd.get('phone') || '').trim();
        if (ph && !HC.isPhone(ph)) {
          UI.toast('رقم الموبايل مش مظبوط — 01xxxxxxxxx', 3400);
          if (btn) btn.disabled = false; return;
        }
        var obj = {
          no: no,
          floor: parseInt(fd.get('floor') || '1', 10) || 1,
          owner_name: String(fd.get('owner') || '').trim(),
          phone: ph,
          pays_elevator: fd.get('elevator') === 'on'
        };
        var fid = form.getAttribute('data-id');
        var fr = fid ? await API.updateResident(fid, obj) : await API.addResident(obj, S.ym);
        if (fr && fr.ok === false) { UI.toast(fr.message || 'مقدرتش', 3400); if (btn) btn.disabled = false; return; }
        UI.closeSheet();
        UI.toast(fid ? 'اتعدل' : ('اتضاف — كود دخوله ' + (fr.invite_code || '')));
        render();
        return;
      }

      if (kind === 'names') {
        var raw = String(fd.get('names') || '');
        var list = raw.split(/\r?\n/).map(function (x) { return x.trim(); });
        while (list.length && list[list.length - 1] === '') list.pop();
        if (!list.length) { UI.toast('الصق الأسامي الأول'); if (btn) btn.disabled = false; return; }
        var nr = await API.bulkNames(list);
        if (nr && nr.ok === false) { UI.toast(nr.message || 'مقدرتش', 3400); if (btn) btn.disabled = false; return; }
        UI.closeSheet();
        UI.toast('اتحطوا ' + nr.updated + ' اسم');
        render();
        return;
      }

      if (kind === 'item') {
        var nm = String(fd.get('name') || '').trim();
        if (!nm) { UI.toast('اكتب اسم البند'); if (btn) btn.disabled = false; return; }
        var it = { name: nm, applies: String(fd.get('applies') || 'all') };
        var iid = form.getAttribute('data-id');
        if (iid) await API.updateLineItem(iid, it); else await API.addLineItem(it);
        UI.closeSheet();
        UI.toast('اتحفظ');
        render();
        return;
      }

      if (kind === 'month-items') {
        // بنقرا الخانات من الفورم نفسه — مش من آخر بيانات محمّلة
        var mitems = [];
        var amtInputs = form.querySelectorAll('input[name^="amt_"]');
        for (var ai = 0; ai < amtInputs.length; ai++) {
          var inp = amtInputs[ai];
          var liId = inp.getAttribute('name').slice(4);
          var md = form.querySelector('input[name="mode_' + liId + '"]');
          mitems.push({
            line_item_id: liId,
            amount: String(inp.value).trim(),
            mode: md && md.value === 'total' ? 'total' : 'per_flat'
          });
        }
        var mir = await API.setMonthItems(S.ym, mitems);
        if (mir && mir.ok === false) { UI.toast(mir.message || 'مقدرتش', 3400); if (btn) btn.disabled = false; return; }
        UI.toast(mir.posted
          ? ('اتحفظ — إجمالي الشهر ' + HC.egp(mir.total || 0))
          : 'اتحفظ — مفيش مبالغ متسجلة للشهر ده', 3200);
        await render();
        return;
      }

      if (kind === 'flat-amount') {
        var faId = form.getAttribute('data-id');
        var faRaw = String(fd.get('amount') || '').trim();
        var faVal = faRaw === '' ? null : HC.parseNum(faRaw);
        if (faVal !== null && !(faVal >= 0)) { UI.toast('اكتب مبلغ صح'); if (btn) btn.disabled = false; return; }
        var far = await API.setFlatAmount(S.ym, faId, faVal);
        if (far && far.ok === false) { UI.toast(far.message || 'مقدرتش', 3400); if (btn) btn.disabled = false; return; }
        UI.closeSheet();
        UI.toast(faVal === null ? 'المبلغ اليدوي اتمسح' : ('مبلغ الشقة بقى ' + HC.egp(faVal)));
        await render();
        return;
      }

      if (kind === 'flat-arrears') {
        var arId = form.getAttribute('data-id');
        var arRaw = String(fd.get('amount') || '').trim();
        var arVal = arRaw === '' ? null : HC.parseNum(arRaw);
        if (arVal !== null && !(arVal >= 0)) { UI.toast('اكتب مبلغ صح'); if (btn) btn.disabled = false; return; }
        var arr2 = await API.setFlatAmount(S.ym, arId, arVal, 'arrears');
        if (arr2 && arr2.ok === false) { UI.toast(arr2.message || 'مقدرتش', 3400); if (btn) btn.disabled = false; return; }
        UI.closeSheet();
        UI.toast(arVal === null ? 'التصحيح اتمسح' : ('المتأخرات اتصححت — بقت ' + HC.egp(arVal)));
        await render();
        return;
      }

      if (kind === 'wallet') {
        await API.setWallet(String(fd.get('number') || '').trim(), String(fd.get('label') || '').trim());
        UI.closeSheet();
        UI.toast('رقم المحفظة اتغير');
        render();
        return;
      }

      if (kind === 'building') {
        var bn = String(fd.get('name') || '').trim();
        if (!bn) { UI.toast('اكتب الاسم'); if (btn) btn.disabled = false; return; }
        await API.setBuildingName(bn);
        UI.closeSheet();
        UI.toast('اتحفظ');
        render();
        return;
      }
    } catch (e) {
      UI.toast(e.message || 'حصلت مشكلة', 3600);
      if (btn) btn.disabled = false;
    }
  }

  // للتشخيص والاختبار: بنكشف الحالة الداخلية للفترة
  try { root.HESAB = { S: S, applyCycleStart: applyCycleStart }; } catch (e) { }

  /* ---------------- التشغيل ---------------- */
  async function boot() {
    try {
      await API.init();
    } catch (e) {
      app().innerHTML = UI.errBox(e);
      return;
    }

    applyCycleStart();

    if (!location.hash) location.hash = '#/' + homeRoute();

    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('input', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('form[data-form="month-items"]')) {
        refreshItemsPreview();
      }
    });
    document.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'pushToggle') {
        if (ev.target.checked) doEnablePush();
        else PUSH.disable().then(function () { UI.toast('الإشعارات اتقفلت'); });
      }
      if (ev.target && ev.target.classList && ev.target.classList.contains('filein')) {
        uploadInvoice(ev.target);
      }
    });
    window.addEventListener('hashchange', render);

    await PUSH.init();
    await render();

    // تحديث تلقائي لما البرنامج يرجع للمقدمة
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') render();
    });

    // تحديث حي: أي تغيير من أمين الصندوق يوصل للسكان
    if (API.role && API.profile && API.profile.building_id) {
      realtimeCh = API.realtime(API.profile.building_id, function () {
        if (document.visibilityState === 'visible') render();
      });
    }

    booted = true;
  }

  // معاينة مبالغ الشهر بتتحدث مع كل رقم أو تغيير في "لكل شقة / إجمالي"
  function refreshItemsPreview() {
    var form = document.querySelector('form[data-form="month-items"]');
    var box = document.getElementById('items-preview');
    if (!box) return;
    try {
      box.innerHTML = SC.itemsPreviewHTML(SC.planFromForm(form));
    } catch (e) { }
  }

  // بنخلي كل شاشة تحتفظ بآخر بيانات الشهر عشان الأزرار
  var origDash = API.dashboard;
  API.dashboard = async function (ym) {
    var d = await origDash(ym);
    S.lastDash = d;
    return d;
  };
  var origStatement = API.statement;
  API.statement = async function (ym) {
    var st = await origStatement(ym);
    S.lastStatement = st;
    return st;
  };
  var origSummary = API.summary;
  API.summary = async function (ym) {
    var s = await origSummary(ym);
    S.lastSummary = s;
    return s;
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : globalThis);
