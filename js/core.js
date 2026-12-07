/* ============================================================
   حساب العمارة — أدوات وأرقام (من غير أي اعتماد على الشاشة)
   ============================================================ */
(function (root) {
  'use strict';

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var MONTHS_SHORT = ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون',
                      'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'];

  function round2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  /* الفلوس كلها بالجنيه الصحيح — مفيش قروش في البرنامج */
  function pound(n) { return Math.round(num(n)); }
  function fmt(n) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(pound(n || 0));
  }
  function egp(n) { return fmt(n) + ' ج.م'; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  /* العمارة بتحصّل كل شهرين، فالفترة = شهرين: «سبتمبر وأكتوبر 2026».
     مفتاح الفترة (ym) بيفضل أول شهر فيها، فكل الحسابات القديمة شغالة زي ما هي. */
  function periodLabel(ym) {
    if (!ym) return '';
    var y = String(ym).slice(0, 4);
    var i = parseInt(String(ym).slice(5, 7), 10) - 1;
    var m1 = MONTHS[i] || '';
    var j = (i + 1) % 12, y2 = String(+y + (i === 11 ? 1 : 0));
    var m2 = MONTHS[j] || '';
    if (y2 !== y) return m1 + ' ' + y + ' و' + m2 + ' ' + y2;
    return m1 + ' و' + m2 + ' ' + y;
  }
  function monthLabel(ym) { return periodLabel(ym); }
  function shiftPeriod(ym, delta) { return shiftMonth(ym, delta * 2); }
  /* دورة العمارة بتبدأ من شهر معين (مثلاً سبتمبر): الفترات سبتمبر-أكتوبر، نوفمبر-ديسمبر...
     لو الشهر الحالي مش بداية فترة، بنرجّع لبدايتها. من غير إعداد، الشهر زي ما هو. */
  function alignedPeriod(ym, startMonth) {
    if (!ym) return ym;
    var sm = parseInt(startMonth, 10);
    if (!sm || sm < 1 || sm > 12) return ym;
    var m = parseInt(String(ym).slice(5, 7), 10);
    return ((((m - sm) % 2) + 2) % 2) ? shiftMonth(ym, -1) : ym;
  }
  function currentPeriod(startMonth) { return alignedPeriod(curMonth(), startMonth); }
  function monthLabelShort(ym) {
    if (!ym) return '';
    var i = parseInt(String(ym).slice(5, 7), 10) - 1;
    return (MONTHS_SHORT[i] || '') + ' ' + String(ym).slice(2, 4);
  }
  function shiftMonth(ym, delta) {
    var y = +ym.slice(0, 4), mo = (+ym.slice(5, 7) - 1) + delta;
    y += Math.floor(mo / 12);
    mo = ((mo % 12) + 12) % 12;
    return y + '-' + pad(mo + 1);
  }
  function todayCairo() {
    try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function curMonth() { return todayCairo().slice(0, 7); }
  function fmtDate(d) {
    var p = String(d || '').split('-');
    if (p.length < 3) return d || '';
    return (+p[2]) + ' ' + (MONTHS[(+p[1]) - 1] || '');
  }
  function fmtDateShort(d) {
    var p = String(d || '').split('-');
    if (p.length < 3) return d || '';
    return (+p[2]) + ' ' + (MONTHS_SHORT[(+p[1]) - 1] || '');
  }

  function parseNum(v) {
    var s = String(v == null ? '' : v).trim();
    s = s.replace(/[٠-٩]/g, function (c) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)); })
         .replace(/[,\s]/g, '')
         .replace(/[٫،]/g, '.');
    var n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }

  function normPhone(p) {
    var d = String(p || '').replace(/[^\d]/g, '');
    if (d.indexOf('0020') === 0) d = d.slice(4);
    if (d.indexOf('20') === 0 && d.length === 12) d = '0' + d.slice(2);
    return d;
  }
  function waPhone(p) {
    var d = normPhone(p);
    if (!d) return '';
    if (d.charAt(0) === '0') return '20' + d.slice(1);
    if (d.length === 10 && d.charAt(0) === '1') return '20' + d;
    return d;
  }
  function isPhone(p) { return /^01[0-9]{9}$/.test(normPhone(p)); }

  /* تقسيم مبلغ على عدد: نفس الحصة على كل شقة، مقربة لفوق للجنيه.
     الزيادة بتفضل في الصندوق. نفس حساب الدالة اللي في قاعدة البيانات بالظبط.
     مثال: 1000 على 28 = 36 لكل شقة. */
  function splitAmount(amount, n, i) {
    if (!n || n <= 0 || i == null || i < 0 || i >= n) return 0;
    return Math.ceil(pound(amount) / n);
  }

  /* الشقق اللي بتدفع بند معين، بترتيب الدور والمسلسل
     (نفس ترتيب قاعدة البيانات — عشان القروش الزايدة تقع على نفس الشقق) */
  function payerFlats(flats, applies) {
    return (flats || []).filter(function (f) {
      return applies === 'all' || (applies === 'elevator' && f.pays_elevator);
    }).slice().sort(function (a, b) {
      return (+a.floor) - (+b.floor) || (+a.no) - (+b.no);
    });
  }

  /* حصص بند واحد على الشقق اللي بتدفعه.
     per_flat: المبلغ زي ما هو لكل شقة | total: الإجمالي بيتقسم والقروش بتتوزع */
  function splitItem(amount, mode, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push(mode === 'total' ? splitAmount(amount, n, i) : pound(amount));
    }
    return out;
  }

  /* معاينة الشهر قبل الحفظ: حصة كل بند + إجمالي كل شقة
     نفس اللي هيحصل في القاعدة بالظبط (نفس الدالة ونفس الترتيب) */
  function planMonth(items, flats) {
    var perFlat = {};
    var rows = (items || []).map(function (it) {
      var payers = payerFlats(flats, it.applies || 'all');
      var raw = it.amount;
      var txt = String(raw === null || raw === undefined ? '' : raw).trim();
      // أرقام عربية أو إنجليزي، بفاصلة أو من غيرها
      var isNum = txt !== '' && /[0-9\u0660-\u0669]/.test(txt);
      var amount = isNum ? pound(parseNum(txt)) : null;
      var mode = it.mode === 'total' ? 'total' : 'per_flat';
      var shares = amount === null ? [] : splitItem(amount, mode, payers.length);
      var counts = {}, order = [];
      if (amount !== null) {
        payers.forEach(function (f, i) {
          var a = shares[i];
          perFlat[f.id] = pound(num(perFlat[f.id]) + a);
          if (counts[a] === undefined) { counts[a] = 0; order.push(a); }
          counts[a]++;
        });
      }
      // الحصة الواحدة + الزيادة اللي بتتلم في الصندوق (بند بإجمالي بس)
      var share = (amount !== null && payers.length) ? Math.ceil(amount / payers.length) : null;
      var collected = (share !== null) ? share * payers.length : null;
      var surplus = (collected !== null && mode === 'total') ? collected - amount : 0;
      return {
        id: it.id, name: it.name, applies: it.applies || 'all', mode: mode,
        amount: amount, payers: payers.length,
        share: mode === 'total' ? share : amount,
        collected: collected,
        surplus: surplus,
        shares: order.sort(function (a, b) { return b - a; })
          .map(function (a) { return { amount: a, flats: counts[a] }; }),
        sum: amount === null ? null : pound(shares.reduce(function (a, v) { return a + v; }, 0))
      };
    });
    var totals = Object.keys(perFlat).map(function (k) { return perFlat[k]; });
    return {
      items: rows, perFlat: perFlat,
      min: totals.length ? Math.min.apply(null, totals) : null,
      max: totals.length ? Math.max.apply(null, totals) : null,
      total: pound(rows.reduce(function (a, r) { return a + (r.sum || 0); }, 0)),
      surplus: pound(rows.reduce(function (a, r) { return a + (r.surplus || 0); }, 0)),
      count: rows.filter(function (r) { return r.amount !== null; }).length
    };
  }

  /* نفس حساب my_summary في قاعدة البيانات — للعرض وللمراجعة.
     المبلغ اليدوي (manual) بيكسب. لو مفيش مبلغ خالص، القيمة null مش صفر:
     null معناها "لسه محدش حدد"، وصفر معناها "محدد ومطلوب صفر". */
  function computeSummary(charges, payments, ym, manual, arrearsManual) {
    var start = ym + '-01';
    var monthCharge = null, beforeCharge = null, beforePaid = 0, paidMonth = 0, nMonth = 0;
    if (manual !== null && manual !== undefined && manual !== '') {
      monthCharge = pound(num(manual));
    } else {
      (charges || []).forEach(function (c) {
        var my = String(c.ym || '');
        if (my === ym) { monthCharge = pound(num(monthCharge) + num(c.amount)); nMonth++; }
      });
      if (!nMonth) monthCharge = null;
    }
    (charges || []).forEach(function (c) {
      var my = String(c.ym || '');
      if (my < ym) beforeCharge = pound(num(beforeCharge) + num(c.amount));
    });
    (payments || []).forEach(function (p) {
      var d = String(p.paid_on || '');
      if (d >= start && d < ymNext(ym)) paidMonth += num(p.amount);
      else if (d < start) beforePaid += num(p.amount);
    });
    var arrears = (beforeCharge === null && beforePaid === 0)
      ? null : pound(num(beforeCharge) - beforePaid);
    // تصحيح يدوي من أمين الصندوق للمتأخرات
    if (arrearsManual !== null && arrearsManual !== undefined && arrearsManual !== '') {
      arrears = pound(num(arrearsManual));
    }
    // مفيش مبلغ محدد ومفيش متأخرات: مفيش مطلوب، حتى لو دفع. الدفعة بتفضل في الصندوق.
    var due = (monthCharge === null && arrears === null)
      ? null : pound(num(monthCharge) + num(arrears) - paidMonth);
    return {
      month_charge: monthCharge,
      arrears: arrears,
      paid_this_month: pound(paidMonth),
      due: due
    };
  }
  function ymNext(ym) { return shiftMonth(ym, 2) + '-01'; }

  function refText(buildingName, ym, flatNo) {
    return (buildingName || 'العمارة') + ' - ' + monthLabel(ym) + ' - شقة ' + flatNo;
  }

  var HC = {
    MONTHS: MONTHS, MONTHS_SHORT: MONTHS_SHORT,
    round2: round2, pound: pound, num: num, fmt: fmt, egp: egp, pad: pad,
    monthLabel: monthLabel, monthLabelShort: monthLabelShort, periodLabel: periodLabel,
    shiftMonth: shiftMonth, shiftPeriod: shiftPeriod, alignedPeriod: alignedPeriod, currentPeriod: currentPeriod,
    todayCairo: todayCairo, curMonth: curMonth, fmtDate: fmtDate, fmtDateShort: fmtDateShort,
    parseNum: parseNum, normPhone: normPhone, waPhone: waPhone, isPhone: isPhone,
    splitAmount: splitAmount, payerFlats: payerFlats, splitItem: splitItem, planMonth: planMonth,
    computeSummary: computeSummary, ymNext: ymNext, refText: refText
  };

  if (typeof module === 'object' && module.exports) module.exports = HC;
  root.HC = HC;
})(typeof window !== 'undefined' ? window : globalThis);
