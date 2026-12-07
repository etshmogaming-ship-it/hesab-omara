/* ============================================================
   حساب العمارة — طبقة البيانات
   وضعين:
   live  = Supabase حقيقي (الكل بيشوف نفس البيانات)
   demo  = بيانات وهمية على الجهاز (للمعاينة بس)
   الاتنين بيرجعوا نفس شكل البيانات، فالشاشات واحدة.
   ============================================================ */
(function (root) {
  'use strict';
  var HC = root.HC;

  var CFG = root.HESAB_CONFIG || {};
  var API = {
    mode: 'demo',
    role: null,
    profile: null,
    client: null,
    _demo: null,
    onChange: null
  };

  /* ------------------------------------------------------------
     Supabase
     ------------------------------------------------------------ */
  function liveConfigured() {
    return !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  }

  function rpcErr(name, error) {
    var msg = (error && (error.message || error.error_description)) || 'مشكلة في الاتصال';
    var e = new Error(msg);
    e.rpc = name;
    e.code = error && error.code;
    return e;
  }

  function live() {
    API.mode = 'live';
    API.client = root.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });

    async function ensureSession() {
      var s = await API.client.auth.getSession();
      if (s.data && s.data.session) return s.data.session;
      var a = await API.client.auth.signInAnonymously();
      if (a.error) throw rpcErr('signInAnonymously', a.error);
      return a.data.session;
    }

    async function call(name, params) {
      await ensureSession();
      var r = await API.client.rpc(name, params || {});
      if (r.error) throw rpcErr(name, r.error);
      return r.data;
    }

    API.call = call;
    API.token = async function () {
      var s = await API.client.auth.getSession();
      return s.data && s.data.session ? s.data.session.access_token : null;
    };
    API.realtime = function (buildingId, cb) {
      try {
        return API.client.channel('hesab-' + buildingId)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'months' }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'charges' }, cb)
          .subscribe();
      } catch (e) { return null; }
    };
  }

  /* ------------------------------------------------------------
     وضع تجريبي: نفس الدوال على بيانات محلية
     ------------------------------------------------------------ */
  var DEMO_KEY = 'hesab_demo_v2';

  function demoId(p) { return p + Math.random().toString(36).slice(2, 10); }

  function seedDemo() {
    // نفس أسامي وأدوار ورق الصيانة — 28 شقة، ومن غير أي مبالغ.
    // أسامي وهمية للتجربة بس — مفيش أي ساكن حقيقي في ملفات البرنامج.
    var names = [
                 'أحمد فتحي',
                 'محمود عبد الله',
                 'سامي رشاد',
                 'كريم منصور',
                 'طارق سليم',
                 'حسن أبو زيد',
                 'إبراهيم شاكر',
                 'عمر لطفي',
                 'خالد رمزي',
                 'مصطفى نبيل',
                 'يوسف عادل',
                 'أمير فوزي',
                 'شريف حجازي',
                 'أشرف زكي',
                 'عمرو جمال',
                 'هاني سعيد',
                 'وليد سمير',
                 'رامي ماجد',
                 'رأفت الجندي',
                 'تامر صبري',
                 'زياد مرسي',
                 'باسم عزت',
                 'أنس رفعت',
                 'جمال شعبان',
                 'سيد الطيب',
                 'عصام حلمي',
                 'منير عطية',
                 'فتحي عبد الرحمن'
    ];
    var floors = [1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 9, 10, 10, 10, 10];
    var abc = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    var flats = floors.map(function (fl, i) {
      var code = '';
      for (var k = 0; k < 6; k++) code += abc[Math.floor(Math.random() * abc.length)];
      return {
        id: 'f' + (i + 1), floor: fl, no: String(i + 1),
        owner_name: names[i] || '', phone: i % 3 === 0 ? '010' + (10000000 + i * 137) : '',
        // القاعدة الوحيدة: الدور الأول مش بيدفع أسانسير، والباقي بيدفع
        pays_elevator: fl > 1, invite_code: code, claimed: i < 18
      };
    });

    return {
      // عرض تجريبي: اسم ورقم وهميين. الأرقام الحقيقية بتيجي من قاعدة البيانات بتاعته.
      building: { id: 'b1', name: 'عمارة تجريبية', wallet_number: '01000000000', wallet_label: 'فودافون كاش',
                  show_fund: false, cycle_start_month: 9 },
      flats: flats,
      // البنود بأسمائها بس. المبالغ بيدخلها أمين الصندوق كل شهر بنفسه.
      line_items: [
        { id: 'li1', name: 'كهرباء', applies: 'all', sort: 1, active: true },
        { id: 'li2', name: 'أسانسير', applies: 'elevator', sort: 2, active: true },
        { id: 'li3', name: 'منظفات', applies: 'all', sort: 3, active: true },
        { id: 'li4', name: 'صيانة المدخل', applies: 'all', sort: 4, active: true }
      ],
      months: [], month_items: [], flat_amounts: [],
      charges: [], expenses: [], payments: [], reminders: [], files: []
    };
  }

  function loadDemo(role) {
    API.mode = 'demo';
    var raw = null;
    try { raw = localStorage.getItem(DEMO_KEY); } catch (e) { }
    if (raw) { try { API._demo = JSON.parse(raw); } catch (e) { } }
    if (!API._demo || !API._demo.flats) API._demo = seedDemo();
    if (role) API._demoRole = role;
    saveDemo();
    API.call = async function (name, params) { return demoCall(name, params); };
    API.token = async function () { return null; };
    API.realtime = function () { return null; };
  }

  function saveDemo() {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(API._demo)); } catch (e) { }
  }

  function demoCall(name, p) {
    p = p || {};
    var db = API._demo;
    db.month_items = db.month_items || [];
    db.flat_amounts = db.flat_amounts || [];
    db.files = db.files || [];
    db.reminders = db.reminders || [];
    db.audit = db.audit || [];
    var logAudit = function (action, label, oldV, newV) {
      db.audit.push({ id: 'a' + (db.audit.length + 1), action: action, label: label,
        old: oldV || null, new: newV || null, at: new Date().toISOString(),
        who: API._demoRole === 'treasurer' ? 'أمين الصندوق' : 'شقة ' + ((flatOf(API._demoFlat) || {}).no || '') });
    };

    var flatOf = function (id) { return db.flats.filter(function (f) { return f.id === id; })[0]; };
    var monthOf = function (ym) {
      var m = db.months.filter(function (x) { return x.ym === ym; })[0];
      if (!m) { m = { id: 'm' + ym, ym: ym, status: 'draft', posted_at: null, note: '' }; db.months.push(m); }
      return m;
    };
    var manualOf = function (flatId, ym, kind) {
      var k = kind || 'month';
      var x = db.flat_amounts.filter(function (a) {
        return a.ym === ym && a.flat_id === flatId && (a.kind || 'month') === k;
      })[0];
      return x ? Number(x.amount) : null;
    };
    var computedOf = function (flatId, ym) {
      var list = db.charges.filter(function (c) { return c.ym === ym && c.flat_id === flatId; });
      if (!list.length) return null;
      return HC.round2(list.reduce(function (a, c) { return a + Number(c.amount); }, 0));
    };
    var monthChargeOf = function (flatId, ym) {
      var m = manualOf(flatId, ym);
      return m === null ? computedOf(flatId, ym) : m;
    };
    var paidIn = function (flatId, ym) {
      var start = ym + '-01', end = HC.ymNext(ym);
      return HC.round2(db.payments.filter(function (x) {
        return x.flat_id === flatId && x.paid_on >= start && x.paid_on < end;
      }).reduce(function (a, x) { return a + Number(x.amount); }, 0));
    };
    var paidBefore = function (flatId, ym) {
      var start = ym + '-01';
      return HC.round2(db.payments.filter(function (x) {
        return x.flat_id === flatId && x.paid_on < start;
      }).reduce(function (a, x) { return a + Number(x.amount); }, 0));
    };
    var arrearsBaseOf = function (flatId, ym) {
      var prev = db.months.filter(function (m) { return m.ym < ym; })
        .map(function (m) { return monthChargeOf(flatId, m.ym); })
        .filter(function (v) { return v !== null; });
      var pb = paidBefore(flatId, ym);
      if (!prev.length && !pb) return null;
      return HC.round2(prev.reduce(function (a, v) { return a + v; }, 0) - pb);
    };
    var arrearsOf = function (flatId, ym) {
      var ov = manualOf(flatId, ym, 'arrears');
      return ov === null ? arrearsBaseOf(flatId, ym) : ov;
    };
    var dueOf = function (flatId, ym) {
      var mc = monthChargeOf(flatId, ym), ar = arrearsOf(flatId, ym), pm = paidIn(flatId, ym);
      if (mc === null && ar === null) return null;  // مفيش مبلغ محدد: مفيش مطلوب
      return HC.round2((mc || 0) + (ar || 0) - pm);
    };
    var filesOf = function (ym, liId) {
      return db.files.filter(function (f) {
        return f.ym === ym && (!liId || f.line_item_id === liId);
      });
    };
    var reminderOf = function (flatId, ym) {
      return db.reminders.filter(function (x) { return x.flat_id === flatId && x.ym === ym; })[0];
    };
    var itemName = function (id) {
      var li = db.line_items.filter(function (x) { return x.id === id; })[0];
      return li ? li.name : '';
    };
    var ymOfMonthId = function (id) {
      var m = db.months.filter(function (x) { return x.id === id; })[0];
      return m ? m.ym : null;
    };
    var rebuildLines = function (ym) {
      db.charges = db.charges.filter(function (c) { return !(c.ym === ym && c.kind === 'line'); });
      var n = 0;
      db.line_items.forEach(function (li) {
        if (li.active === false) return;
        var mi = db.month_items.filter(function (x) { return x.ym === ym && x.line_item_id === li.id; })[0];
        if (!mi) return;
        // نفس حساب القاعدة: مبلغ لكل شقة، أو إجمالي بيتقسم على الشقق اللي بتدفع البند
        var payers = HC.payerFlats(db.flats, li.applies);
        var shares = HC.splitItem(mi.amount, mi.mode, payers.length);
        payers.forEach(function (f, i) {
          if (!shares[i]) return;
          db.charges.push({ id: demoId('c'), ym: ym, flat_id: f.id, kind: 'line',
            label: li.name, amount: shares[i], source_id: li.id });
          n++;
        });
      });
      return n;
    };
    var lineTotal = function (ym) {
      var list = db.charges.filter(function (c) { return c.ym === ym && c.kind === 'line'; });
      return list.length ? HC.round2(list.reduce(function (a, c) { return a + Number(c.amount); }, 0)) : null;
    };

    // نفس حساب fund_amounts في القاعدة
    var fundOf = function () {
      var collected = db.payments.reduce(function (a, x) { return a + Number(x.amount); }, 0);
      var bills = db.month_items.reduce(function (a, mi) {
        var li = db.line_items.filter(function (x) { return x.id === mi.line_item_id; })[0];
        if (!li) return a;
        var n = HC.payerFlats(db.flats, li.applies).length;
        return a + (mi.mode === 'total' ? Number(mi.amount) : Number(mi.amount) * n);
      }, 0) + db.expenses.reduce(function (a, e) { return a + Number(e.amount); }, 0);
      return { collected: HC.pound(collected), paid_out: HC.pound(bills), balance: HC.pound(collected - bills) };
    };

    function computeDash(ym) {
      var flats = db.flats.slice().sort(function (a, b) {
        return a.floor - b.floor || (+a.no) - (+b.no);
      }).map(function (f) {
        var r = reminderOf(f.id, ym);
        return {
          id: f.id, no: f.no, floor: f.floor, owner_name: f.owner_name, phone: f.phone,
          invite_code: f.invite_code, pays_elevator: f.pays_elevator, claimed: !!f.claimed,
          computed: computedOf(f.id, ym), manual: manualOf(f.id, ym),
          month_charge: monthChargeOf(f.id, ym), arrears: arrearsOf(f.id, ym),
          arrears_manual: manualOf(f.id, ym, 'arrears'),
          arrears_computed: arrearsBaseOf(f.id, ym),
          paid_this_month: paidIn(f.id, ym), due: dueOf(f.id, ym),
          reminder_at: r ? r.created_at : null, reminder_read: r ? !!r.read_at : null
        };
      });
      var sumOf = function (key) {
        var vals = flats.map(function (f) { return f[key]; })
          .filter(function (v) { return v !== null && v !== undefined; });
        return vals.length ? HC.round2(vals.reduce(function (a, v) { return a + v; }, 0)) : null;
      };
      var exps = db.expenses.filter(function (e) { return e.ym === ym; });
      var m = db.months.filter(function (x) { return x.ym === ym; })[0] || null;
      var moneySet = db.month_items.some(function (x) { return x.ym === ym; })
        || db.flat_amounts.some(function (x) { return x.ym === ym; })
        || exps.length > 0;
      return {
        ok: true, ym: ym, building_name: db.building.name,
        wallet: db.building.wallet_number, wallet_label: db.building.wallet_label,
        month: m ? { ym: m.ym, status: m.status, posted_at: m.posted_at, note: m.note } : null,
        flats: flats, money_set: moneySet,
        line_items: db.line_items.slice().sort(function (a, b) { return a.sort - b.sort; }).map(function (li) {
          var mi = db.month_items.filter(function (x) { return x.ym === ym && x.line_item_id === li.id; })[0];
          var prevYm = HC.shiftPeriod(ym, -1);
          var prev = db.month_items.filter(function (x) { return x.ym === prevYm && x.line_item_id === li.id; })[0];
          return { id: li.id, name: li.name, applies: li.applies, active: li.active !== false,
            amount: mi ? Number(mi.amount) : null,
            mode: mi ? (mi.mode || 'per_flat') : 'per_flat',
            payers: HC.payerFlats(db.flats, li.applies).length,
            last_amount: prev ? Number(prev.amount) : null,
            last_mode: prev ? (prev.mode || 'per_flat') : null,
            surplus: (mi && (mi.mode || 'per_flat') === 'total')
              ? Math.ceil(Number(mi.amount) / Math.max(1, HC.payerFlats(db.flats, li.applies).length))
                * Math.max(1, HC.payerFlats(db.flats, li.applies).length) - Number(mi.amount)
              : null,
            files: filesOf(ym, li.id).length };
        }),
        expenses: exps.map(function (e) {
          return { id: e.id, title: e.title, amount: e.amount, scope: e.scope, created_at: e.created_at,
            flats: db.charges.filter(function (c) { return c.source_id === e.id; }).length };
        }),
        totals: {
          month_charge: sumOf('month_charge'),
          collected: HC.round2(flats.reduce(function (a, f) { return a + f.paid_this_month; }, 0)),
          outstanding: sumOf('due'),
          expenses: HC.round2(exps.reduce(function (a, e) { return a + Number(e.amount); }, 0))
        },
        fund: (function () { var f = fundOf(); f.show_fund = !!db.building.show_fund; return f; })()
      };
    }

    switch (name) {
      case 'whoami': {
        if (!API._demoRole) return { ok: true, role: null, cycle_start_month: db.building.cycle_start_month };
        if (API._demoRole === 'treasurer') {
          return { ok: true, role: 'treasurer', building_id: 'b1', building_name: db.building.name,
            wallet: db.building.wallet_number, wallet_label: db.building.wallet_label, display_name: 'أ. هشام',
            cycle_start_month: db.building.cycle_start_month };
        }
        var f0 = flatOf(API._demoFlat) || db.flats[11];
        return { ok: true, role: 'resident', building_id: 'b1', building_name: db.building.name,
          wallet: db.building.wallet_number, wallet_label: db.building.wallet_label,
          flat_id: f0.id, flat_no: f0.no, floor: f0.floor, owner_name: f0.owner_name, phone: f0.phone,
          cycle_start_month: db.building.cycle_start_month };
      }
      case 'claim_flat': {
        var code = String(p.p_code || '').toUpperCase().trim();
        var hit = db.flats.filter(function (x) { return x.invite_code === code; })[0];
        if (!hit) return { ok: false, error: 'bad_code', message: 'الكود غلط. اسأل أمين الصندوق عن كود شقتك.' };
        API._demoRole = 'resident'; API._demoFlat = hit.id; saveDemo();
        return { ok: true, role: 'resident', building_name: db.building.name, flat_no: hit.no, floor: hit.floor };
      }
      case 'claim_treasurer':
        if (String(p.p_code || '').toUpperCase().trim() !== 'DEMO1234') {
          return { ok: false, error: 'bad_code', message: 'كود أمين الصندوق غلط.' };
        }
        API._demoRole = 'treasurer'; saveDemo();
        return { ok: true, role: 'treasurer', building_name: db.building.name };

      case 'my_summary': {
        var fid = API._demoFlat || db.flats[11].id;
        var ff = flatOf(fid) || db.flats[11];
        var ymS = p.p_ym || HC.curMonth();
        var manual = manualOf(ff.id, ymS);
        var arrManual = manualOf(ff.id, ymS, 'arrears');
        var s = HC.computeSummary(
          db.charges.filter(function (c) { return c.flat_id === ff.id; })
            .map(function (c) { return { ym: c.ym, amount: c.amount }; }),
          db.payments.filter(function (x) { return x.flat_id === ff.id; })
            .map(function (x) { return { paid_on: x.paid_on, amount: x.amount }; }),
          ymS, manual, arrManual);
        var lines;
        if (manual !== null) {
          lines = [{ label: 'مبلغ محدد من أمين الصندوق', amount: manual, manual: true }];
        } else {
          lines = db.charges.filter(function (c) { return c.flat_id === ff.id && c.ym === ymS; })
            .map(function (c) { return { label: c.label, amount: c.amount, manual: false }; });
        }
        var pays = db.payments.filter(function (x) { return x.flat_id === ff.id; })
          .sort(function (a, b) { return a.paid_on < b.paid_on ? 1 : -1; })
          .map(function (x) {
            return { id: x.id, amount: x.amount, paid_on: x.paid_on, method: x.method, ref: x.ref, note: x.note };
          });
        var mmS = db.months.filter(function (x) { return x.ym === ymS; })[0];
        return {
          ok: true, ym: ymS, building_name: db.building.name,
          month_status: mmS ? mmS.status : 'draft',
          money_set: s.month_charge !== null || s.arrears !== null,
          wallet: db.building.wallet_number, wallet_label: db.building.wallet_label,
          flat_no: ff.no, floor: ff.floor, owner_name: ff.owner_name, pays_elevator: ff.pays_elevator,
          month_charge: s.month_charge, manual: manual, arrears: s.arrears,
          arrears_manual: arrManual,
          paid_this_month: s.paid_this_month, due: s.due,
          lines: lines,
          files: filesOf(ymS).map(function (x) {
            return { id: x.id, line_item_id: x.line_item_id, item: itemName(x.line_item_id),
              filename: x.filename, mime: x.mime, size_bytes: x.size_bytes, data: x.data || '' };
          }),
          payments: pays, ref: ymS + ' · شقة ' + ff.no,
          fund: db.building.show_fund ? fundOf() : null
        };
      }
      case 'fund_status': {
        var canTog = API._demoRole === 'treasurer';
        if (!canTog && !db.building.show_fund) {
          return { ok: true, visible: false, can_toggle: false };
        }
        var f0s = fundOf();
        return { ok: true, visible: true, collected: f0s.collected, paid_out: f0s.paid_out,
          balance: f0s.balance, show_fund: !!db.building.show_fund, can_toggle: canTog };
      }
      case 'set_show_fund': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسموح' };
        db.building.show_fund = !!p.p_on; saveDemo();
        return { ok: true, show_fund: db.building.show_fund };
      }

      case 'treasurer_dashboard': return computeDash(p.p_ym || HC.curMonth());

      case 'post_month': {
        var ym2 = p.p_ym;
        var m2 = monthOf(ym2);
        var n2 = rebuildLines(ym2);
        m2.status = 'posted'; m2.posted_at = new Date().toISOString();
        saveDemo();
        var tot2 = lineTotal(ym2);
        return { ok: true, ym: ym2, charges: n2, total: tot2, status: 'posted',
          money_set: tot2 !== null };
      }

      case 'set_month_items': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسحوح' };
        var ymI = p.p_ym;
        if (!/^[0-9]{4}-[0-9]{2}$/.test(String(ymI || ''))) {
          return { ok: false, error: 'bad_month', message: 'الشهر غلط' };
        }
        var mI = monthOf(ymI);
        var arr = p.p_items || [];
        for (var ii = 0; ii < arr.length; ii++) {
          var it = arr[ii] || {};
          if (!it.line_item_id) continue;
          if (!db.line_items.some(function (x) { return x.id === it.line_item_id; })) continue;
          var raw = it.amount == null ? '' : String(it.amount).trim();
          if (raw === '') {
            db.month_items = db.month_items.filter(function (x) {
              return !(x.ym === ymI && x.line_item_id === it.line_item_id);
            });
          } else {
            var v = HC.parseNum(raw);
            if (!isFinite(v) || v < 0) return { ok: false, error: 'bad_amount', message: 'فيه مبلغ مش مظبوط' };
            var md = it.mode === 'total' ? 'total' : 'per_flat';
            var ex = db.month_items.filter(function (x) { return x.ym === ymI && x.line_item_id === it.line_item_id; })[0];
            var liName = (db.line_items.filter(function (x) { return x.id === it.line_item_id; })[0] || {}).name || '';
            if (ex) {
              if (HC.pound(ex.amount) !== HC.pound(v)) {
                logAudit('item_amount', liName, { amount: HC.pound(ex.amount) }, { amount: HC.pound(v), mode: md, ym: ymI });
              }
              ex.amount = HC.round2(v); ex.mode = md;
            } else {
              db.month_items.push({ id: demoId('mi'), ym: ymI, line_item_id: it.line_item_id,
                amount: HC.round2(v), mode: md });
              logAudit('item_amount', liName, { amount: null }, { amount: HC.pound(v), mode: md, ym: ymI });
            }
          }
        }
        var cnt = rebuildLines(ymI);
        var cntItems = db.month_items.filter(function (x) { return x.ym === ymI; }).length;
        if (cntItems > 0) { mI.status = 'posted'; mI.posted_at = mI.posted_at || new Date().toISOString(); }
        saveDemo();
        return { ok: true, ym: ymI, charges: cnt, items: cntItems, total: lineTotal(ymI), posted: cntItems > 0 };
      }

      case 'set_flat_amount': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسموح' };
        var kindA = p.p_kind === 'arrears' ? 'arrears' : 'month';
        var ymA = p.p_ym;
        if (!/^[0-9]{4}-[0-9]{2}$/.test(String(ymA || ''))) {
          return { ok: false, error: 'bad_month', message: 'الشهر غلط' };
        }
        var fA = flatOf(p.p_flat_id);
        if (!fA) return { ok: false, error: 'not_found', message: 'الشقة مش موجودة' };
        monthOf(ymA);
        var amtA = (p.p_amount === null || p.p_amount === undefined || p.p_amount === '') ? null : Number(p.p_amount);
        if (amtA !== null && (!isFinite(amtA) || amtA < 0)) {
          return { ok: false, error: 'bad_amount', message: 'المبلغ مش مظبوط' };
        }
        db.flat_amounts = db.flat_amounts.filter(function (x) {
          return !(x.ym === ymA && x.flat_id === fA.id && (x.kind || 'month') === kindA);
        });
        if (amtA !== null) {
          db.flat_amounts.push({ id: demoId('fa'), ym: ymA, flat_id: fA.id, amount: HC.round2(amtA),
            kind: kindA, note: p.p_note || '' });
        }
        logAudit(kindA === 'arrears' ? 'arrears_fix' : 'flat_manual', 'شقة ' + fA.no,
          null, { amount: amtA === null ? null : HC.pound(amtA), kind: kindA, ym: ymA });
        saveDemo();
        return { ok: true, ym: ymA, flat_id: fA.id, kind: kindA, amount: amtA,
          computed: computedOf(fA.id, ymA), arrears: arrearsOf(fA.id, ymA),
          effective: kindA === 'arrears' ? arrearsOf(fA.id, ymA)
            : (amtA !== null ? amtA : computedOf(fA.id, ymA)) };
      }

      case 'month_invoices': {
        var ymV = p.p_ym || HC.curMonth();
        return { ok: true, ym: ymV, files: filesOf(ymV).map(function (x) {
          return { id: x.id, line_item_id: x.line_item_id, item: itemName(x.line_item_id),
            filename: x.filename, mime: x.mime, size_bytes: x.size_bytes, path: x.path, data: x.data || '' };
        }) };
      }

      case 'attach_invoice': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسموح' };
        var ymF = p.p_ym;
        if (!db.line_items.some(function (x) { return x.id === p.p_line_item_id; })) {
          return { ok: false, error: 'not_found', message: 'البند مش موجود' };
        }
        monthOf(ymF);
        var idF = demoId('lf');
        db.files.push({ id: idF, ym: ymF, line_item_id: p.p_line_item_id,
          filename: p.p_filename || 'فاتورة', mime: p.p_mime || '', size_bytes: p.p_size || 0,
          path: 'demo/' + idF, data: p.p_data || '', created_at: new Date().toISOString() });
        saveDemo();
        return { ok: true, id: idF, ym: ymF };
      }

      case 'delete_invoice': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسموح' };
        var gone = db.files.filter(function (x) { return x.id === p.p_id; })[0];
        if (!gone) return { ok: false, error: 'not_found', message: 'الملف مش موجود' };
        db.files = db.files.filter(function (x) { return x.id !== p.p_id; });
        saveDemo();
        return { ok: true, path: gone.path };
      }

      case 'add_expense': {
        if (!(p.p_amount > 0)) return { ok: false, error: 'bad_amount', message: 'المبلغ لازم يكون أكبر من صفر' };
        var mm = monthOf(p.p_ym);
        var eid = demoId('e');
        db.expenses.push({ id: eid, ym: p.p_ym, title: String(p.p_title || '').trim(),
          amount: Number(p.p_amount), scope: p.p_scope || 'all', created_at: new Date().toISOString() });
        var list;
        if (p.p_scope === 'single') list = db.flats.filter(function (f) { return f.id === p.p_flat_id; });
        else if (p.p_scope === 'elevator') list = db.flats.filter(function (f) { return f.pays_elevator; });
        else list = db.flats.slice();
        var tot3 = 0;
        list.forEach(function (f, i) {
          var amt = HC.splitAmount(p.p_amount, list.length, i);
          tot3 += amt;
          db.charges.push({ id: demoId('c'), ym: p.p_ym, flat_id: f.id,
            kind: 'expense', label: String(p.p_title || '').trim(), amount: amt, source_id: eid });
        });
        saveDemo();
        return { ok: true, expense_id: eid, flats: list.length, total: HC.round2(tot3) };
      }

      case 'delete_expense':
        db.charges = db.charges.filter(function (c) { return c.source_id !== p.p_id; });
        db.expenses = db.expenses.filter(function (e) { return e.id !== p.p_id; });
        saveDemo(); return { ok: true };

      case 'record_payment': {
        if (!(p.p_amount > 0)) return { ok: false, error: 'bad_amount', message: 'المبلغ لازم يكون أكبر من صفر' };
        var pid = demoId('p');
        db.payments.push({ id: pid, flat_id: p.p_flat_id, amount: Number(p.p_amount),
          paid_on: p.p_paid_on || HC.todayCairo(), method: p.p_method || 'vodafone',
          ref: p.p_ref || '', note: p.p_note || '' });
        logAudit('payment', 'دفعة', null, { amount: HC.pound(p.p_amount), flat: (flatOf(p.p_flat_id) || {}).no,
          paid_on: p.p_paid_on || HC.todayCairo() });
        saveDemo();
        return { ok: true, payment_id: pid, due_after: dueOf(p.p_flat_id, HC.curMonth()) };
      }

      case 'delete_payment': {
        var gone = db.payments.filter(function (x) { return x.id === p.p_id; })[0];
        db.payments = db.payments.filter(function (x) { return x.id !== p.p_id; });
        if (gone) logAudit('payment_delete', 'مسح دفعة', { amount: HC.pound(gone.amount),
          flat: (flatOf(gone.flat_id) || {}).no }, null);
        saveDemo(); return { ok: true };
      }

      case 'audit_list': {
        var items = db.audit.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
        return { ok: true, items: items.slice(0, p.p_limit || 200) };
      }

      case 'set_wallet':
        db.building.wallet_number = String(p.p_number || '').trim();
        if (p.p_label) db.building.wallet_label = String(p.p_label).trim();
        saveDemo(); return { ok: true };

      case 'set_building_name':
        db.building.name = String(p.p_name || '').trim(); saveDemo(); return { ok: true };

      case 'add_resident': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسموح' };
        var nno = String(p.p_no || '').trim();
        if (!nno) return { ok: false, error: 'bad_no', message: 'اكتب رقم الشقة' };
        if (db.flats.some(function (f) { return f.no === nno; })) {
          return { ok: false, error: 'dup', message: 'فيه شقة بالرقم ده خلاص' };
        }
        var abc2 = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', ncode = '';
        for (var kk = 0; kk < 6; kk++) ncode += abc2[Math.floor(Math.random() * abc2.length)];
        var nf = {
          id: demoId('f'), floor: Number(p.p_floor) || 1, no: nno,
          owner_name: p.p_name || '', phone: p.p_phone || '',
          pays_elevator: p.p_pays_elevator !== false, invite_code: ncode, claimed: false
        };
        db.flats.push(nf);
        var ymAdd = p.p_ym || db.months.map(function (m) { return m.ym; }).sort().pop();
        var nch = 0;
        if (ymAdd) {
          db.line_items.forEach(function (li) {
            if (li.active === false) return;
            if (li.applies === 'elevator' && !nf.pays_elevator) return;
            var mi = db.month_items.filter(function (x) { return x.ym === ymAdd && x.line_item_id === li.id; })[0];
            if (!mi) return;
            db.charges.push({ id: demoId('c'), ym: ymAdd, flat_id: nf.id,
              kind: 'line', label: li.name, amount: Number(mi.amount), source_id: li.id });
            nch++;
          });
        }
        saveDemo();
        return { ok: true, id: nf.id, invite_code: ncode, ym: ymAdd, charges: nch };
      }
      case 'update_resident': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسموح' };
        var uf = flatOf(p.p_flat_id);
        if (!uf) return { ok: false, error: 'not_found', message: 'الشقة مش موجودة' };
        var uno = String(p.p_no || '').trim();
        if (!uno) return { ok: false, error: 'bad_no', message: 'اكتب رقم الشقة' };
        if (db.flats.some(function (f) { return f.no === uno && f.id !== uf.id; })) {
          return { ok: false, error: 'dup', message: 'فيه شقة بالرقم ده خلاص' };
        }
        uf.no = uno; uf.floor = Number(p.p_floor) || uf.floor;
        uf.owner_name = p.p_name || ''; uf.phone = p.p_phone || '';
        if (p.p_pays_elevator !== null && p.p_pays_elevator !== undefined) uf.pays_elevator = !!p.p_pays_elevator;
        saveDemo();
        return { ok: true, id: uf.id };
      }
      case 'bulk_names': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسموح' };
        var names2 = p.p_names || [], i2 = 0, done = 0;
        db.flats.slice().sort(function (a, b) { return (+a.no) - (+b.no); }).forEach(function (f) {
          var nm = String(names2[i2] || '').trim(); i2++;
          if (nm) { f.owner_name = nm; done++; }
        });
        saveDemo();
        return { ok: true, updated: done, flats: i2 };
      }
      case 'send_reminder': {
        if (API._demoRole !== 'treasurer') return { ok: false, error: 'forbidden', message: 'مش مسموح' };
        var rf = flatOf(p.p_flat_id);
        if (!rf) return { ok: false, error: 'not_found', message: 'الشقة مش موجودة' };
        var ymR = p.p_ym || HC.curMonth();
        var mcR = monthChargeOf(rf.id, ymR), arR = arrearsOf(rf.id, ymR);
        if (mcR === null && arR === null) {
          return { ok: false, error: 'no_amount',
            message: 'مفيش مبلغ متسجل على الشقة دي. حدد مبلغ الشهر الأول وبعدين ابعت تنبيه.' };
        }
        var dueR = dueOf(rf.id, ymR);
        if (dueR === null || dueR <= 0.004) {
          return { ok: false, error: 'nothing_due', message: 'مفيش حاجة على الشقة دي — مفيش داعي لتنبيه.' };
        }
        var old = reminderOf(rf.id, ymR);
        if (old) { old.amount = dueR; old.wallet = db.building.wallet_number; old.created_at = new Date().toISOString(); old.read_at = null; }
        else {
          db.reminders.push({ id: demoId('r'), flat_id: rf.id, ym: ymR, amount: dueR,
            wallet: db.building.wallet_number, created_at: new Date().toISOString(), read_at: null });
        }
        saveDemo();
        return { ok: true, ym: ymR, amount: dueR, wallet: db.building.wallet_number };
      }
      case 'my_reminders': {
        var meF = API._demoFlat || (db.flats[11] && db.flats[11].id);
        if (!meF) return { ok: false, error: 'no_flat', items: [] };
        var items = db.reminders.filter(function (x) { return x.flat_id === meF; })
          .sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; })
          .map(function (x) { return { id: x.id, ym: x.ym, amount: x.amount, wallet: x.wallet, created_at: x.created_at, read_at: x.read_at }; });
        return { ok: true, items: items };
      }
      case 'mark_reminder_read': {
        var meF2 = API._demoFlat || (db.flats[11] && db.flats[11].id);
        var rm = db.reminders.filter(function (x) { return x.id === p.p_id && x.flat_id === meF2; })[0];
        if (!rm) return { ok: false, read: false };
        rm.read_at = rm.read_at || new Date().toISOString();
        saveDemo();
        return { ok: true, read: true };
      }
      case '__flats_add': {
        var nf2 = { id: demoId('f'), floor: Number(p.floor) || 1, no: String(p.no || ''),
          owner_name: p.owner_name || '', phone: p.phone || '',
          pays_elevator: p.pays_elevator !== false, invite_code: demoId('').toUpperCase().slice(0, 6), claimed: false };
        db.flats.push(nf2); saveDemo(); return { ok: true, row: nf2 };
      }
      case '__flats_update': {
        var uf2 = flatOf(p.id);
        if (uf2) { uf2.floor = Number(p.floor) || uf2.floor; uf2.no = String(p.no || uf2.no);
          uf2.owner_name = p.owner_name || ''; uf2.phone = p.phone || '';
          uf2.pays_elevator = p.pays_elevator !== false; }
        saveDemo(); return { ok: true, row: uf2 };
      }
      case '__flats_delete':
        db.flats = db.flats.filter(function (f) { return f.id !== p.id; });
        db.charges = db.charges.filter(function (c) { return c.flat_id !== p.id; });
        db.payments = db.payments.filter(function (x) { return x.flat_id !== p.id; });
        saveDemo(); return { ok: true };
      case '__line_items_add': {
        var ni = { id: demoId('li'), name: p.name, applies: p.applies || 'all',
          sort: Number(p.sort) || 9, active: true };
        db.line_items.push(ni); saveDemo(); return { ok: true, row: ni };
      }
      case '__line_items_update': {
        var ui = db.line_items.filter(function (x) { return x.id === p.id; })[0];
        if (ui) { ui.name = p.name; ui.applies = p.applies || 'all'; ui.active = p.active !== false; }
        saveDemo(); return { ok: true, row: ui };
      }
      case '__line_items_delete':
        db.line_items = db.line_items.filter(function (x) { return x.id !== p.id; });
        db.month_items = db.month_items.filter(function (x) { return x.line_item_id !== p.id; });
        saveDemo(); return { ok: true };

      case 'month_statement': {
        var ymT = p.p_ym || HC.curMonth();
        var meId = API._demoRole === 'treasurer' ? null : (API._demoFlat || db.flats[11].id);
        var chs = db.charges.filter(function (c) { return c.ym === ymT; });
        // الأعمدة: بنود العمارة كلها (حتى لو فاضية) + مصاريف الشهر
        var cols = db.line_items.filter(function (li) { return li.active !== false; })
          .sort(function (a, b) { return a.sort - b.sort; })
          .map(function (li) { return { key: li.id, label: li.name, kind: 'line' }; });
        var seen = {};
        cols.forEach(function (c) { seen[c.key] = 1; });
        chs.forEach(function (c) {
          if (c.kind !== 'expense') return;
          var k = c.source_id || c.label;
          if (!seen[k]) { seen[k] = 1; cols.push({ key: k, label: c.label, kind: 'expense' }); }
        });
        var manualCount = db.flat_amounts.filter(function (x) {
          return x.ym === ymT && (x.kind || 'month') === 'month';
        }).length;
        if (manualCount > 0) cols.push({ key: '__manual', label: 'مبلغ يدوي', kind: 'manual' });

        var rows = db.flats.slice().sort(function (a, b) {
          return a.floor - b.floor || (+a.no) - (+b.no);
        }).map(function (f) {
          var man = manualOf(f.id, ymT);
          var cells = {};
          if (man === null) {
            chs.forEach(function (c) {
              if (c.flat_id !== f.id) return;
              var k = c.source_id || c.label;
              cells[k] = HC.round2((cells[k] || 0) + Number(c.amount));
            });
          } else {
            cells.__manual = man;
          }
          var comp = computedOf(f.id, ymT);
          var mTotal = man !== null ? man : comp;
          var sm = HC.computeSummary(
            db.charges.filter(function (c) { return c.flat_id === f.id; })
              .map(function (c) { return { ym: c.ym, amount: c.amount }; }),
            db.payments.filter(function (x) { return x.flat_id === f.id; })
              .map(function (x) { return { paid_on: x.paid_on, amount: x.amount }; }),
            ymT, man, manualOf(f.id, ymT, 'arrears'));
          return {
            id: f.id, no: f.no, floor: f.floor, owner_name: f.owner_name,
            cells: cells, manual: man, month_total: mTotal,
            arrears: sm.arrears, arrears_manual: manualOf(f.id, ymT, 'arrears'),
            paid: sm.paid_this_month,
            total: (mTotal === null && sm.arrears === null) ? null
              : HC.round2((mTotal || 0) + (sm.arrears || 0)),
            due: sm.due,
            mine: meId === f.id
          };
        });
        var sumOrNull = function (key) {
          var vals = rows.map(function (r) { return r[key]; })
            .filter(function (v) { return v !== null && v !== undefined; });
          return vals.length ? HC.round2(vals.reduce(function (a, v) { return a + v; }, 0)) : null;
        };
        var tot = { month_total: sumOrNull('month_total'), arrears: sumOrNull('arrears'),
          total: sumOrNull('total'), paid: sumOrNull('paid'), due: sumOrNull('due') };
        tot.has_money = tot.month_total !== null;
        var exps = db.expenses.filter(function (e) { return e.ym === ymT; }).map(function (e) {
          return { id: e.id, title: e.title, amount: e.amount, scope: e.scope,
            flats: db.charges.filter(function (c) { return c.source_id === e.id; }).length };
        });
        var mmT = db.months.filter(function (x) { return x.ym === ymT; })[0];
        return { ok: true, ym: ymT, month_status: mmT ? mmT.status : 'draft',
          posted_at: mmT ? mmT.posted_at : null,
          building_name: db.building.name, wallet: db.building.wallet_number,
          wallet_label: db.building.wallet_label,
          columns: cols, flats: rows, expenses: exps,
          files: filesOf(ymT).map(function (x) {
            return { id: x.id, line_item_id: x.line_item_id, item: itemName(x.line_item_id),
              filename: x.filename, mime: x.mime, size_bytes: x.size_bytes, data: x.data || '' };
          }),
          money_set: tot.has_money, totals: tot, my_flat_id: meId,
          fund: db.building.show_fund ? fundOf() : null };
      }

      case 'register_push':
      case 'unregister_push':
        return { ok: true };

      default: return { ok: false, error: 'unknown' };
    }
  }

  /* ------------------------------------------------------------
     الواجهة الموحدة
     ------------------------------------------------------------ */
  API.init = async function (demoRole) {
    var m = /[?&]demo=([a-z]+)/.exec(location.search);
    var role = demoRole || (m && (m[1] === 'treasurer' || m[1] === 'resident') ? m[1] : null);
    var isLive = liveConfigured();
    if (isLive) { live(); }
    else {
      // من غير أي إعداد لـ Supabase: البرنامج بيفتح وضع تجريبي على طول
      // وبيفتح كأمين الصندوق، ومن الشريط الأصفر بيتحوّل لشاشة الساكن بضغطة
      if (!role) role = 'treasurer';
      loadDemo(role);
    }

    if (API.mode === 'demo' && role) API._demoRole = role;
    API.profile = await API.call('whoami');
    API.role = API.profile && API.profile.role;
    return API.profile;
  };

  API.reloadProfile = async function () {
    API.profile = await API.call('whoami');
    API.role = API.profile && API.profile.role;
    return API.profile;
  };

  API.claimFlat = function (code, phone) {
    return API.call('claim_flat', { p_code: code, p_phone: phone });
  };
  API.claimTreasurer = function (code, name) {
    return API.call('claim_treasurer', { p_code: code, p_name: name });
  };
  API.summary = function (ym) { return API.call('my_summary', { p_ym: ym }); };
  API.dashboard = function (ym) { return API.call('treasurer_dashboard', { p_ym: ym }); };
  API.statement = function (ym) { return API.call('month_statement', { p_ym: ym }); };
  API.fund = function () { return API.call('fund_status'); };
  API.setShowFund = function (on) { return API.call('set_show_fund', { p_on: !!on }); };
  API.postMonth = function (ym, note) { return API.call('post_month', { p_ym: ym, p_note: note || '' }); };
  API.addExpense = function (o) {
    return API.call('add_expense', {
      p_ym: o.ym, p_title: o.title, p_amount: o.amount, p_scope: o.scope || 'all',
      p_flat_id: o.flat_id || null, p_paid_by: o.paid_by || null, p_note: o.note || ''
    });
  };
  API.deleteExpense = function (id) { return API.call('delete_expense', { p_id: id }); };
  API.recordPayment = function (o) {
    return API.call('record_payment', {
      p_flat_id: o.flat_id, p_amount: o.amount, p_paid_on: o.paid_on,
      p_method: o.method || 'vodafone', p_ref: o.ref || '', p_note: o.note || ''
    });
  };
  API.deletePayment = function (id) { return API.call('delete_payment', { p_id: id }); };
  API.setWallet = function (n, l) { return API.call('set_wallet', { p_number: n, p_label: l }); };
  API.setBuildingName = function (n) { return API.call('set_building_name', { p_name: n }); };
  API.registerPush = function (s) {
    return API.call('register_push', { p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth, p_ua: navigator.userAgent });
  };
  API.unregisterPush = function (ep) { return API.call('unregister_push', { p_endpoint: ep }); };

  /* --- الشقق والبنود: كتابة مباشرة (الحماية في قاعدة البيانات) --- */
  function direct(table, op, payload, id) {
    if (API.mode === 'demo') return demoCall('__' + table + '_' + op, Object.assign({}, payload || {}, { id: id }));
    var q = API.client.from(table);
    var r;
    if (op === 'add') r = q.insert(payload).select().single();
    else if (op === 'update') r = q.update(payload).eq('id', id).select().single();
    else r = q.delete().eq('id', id);
    return r.then(function (res) {
      if (res.error) throw rpcErr(table + '.' + op, res.error);
      return { ok: true, row: res.data };
    });
  }

  API.addResident = function (o, ym) {
    return API.call('add_resident', {
      p_no: o.no, p_floor: o.floor, p_name: o.owner_name || '',
      p_phone: o.phone || '', p_pays_elevator: o.pays_elevator !== false,
      p_ym: ym || null
    });
  };
  API.updateResident = function (id, o) {
    return API.call('update_resident', {
      p_flat_id: id, p_no: o.no, p_floor: o.floor, p_name: o.owner_name || '',
      p_phone: o.phone || '', p_pays_elevator: o.pays_elevator !== false
    });
  };
  API.bulkNames = function (names) { return API.call('bulk_names', { p_names: names }); };
  API.sendReminder = function (flatId, ym) {
    return API.call('send_reminder', { p_flat_id: flatId, p_ym: ym || null });
  };
  API.myReminders = function () { return API.call('my_reminders'); };
  API.markReminderRead = function (id) { return API.call('mark_reminder_read', { p_id: id }); };

  /* أسماء قديمة، بتستدعي نفس الدوال */
  API.addFlat = function (o) { return API.addResident(o); };
  API.updateFlat = function (id, o) { return API.updateResident(id, o); };
  API.deleteFlat = function (id) { return direct('flats', 'delete', null, id); };

  API.addLineItem = function (o) {
    return direct('line_items', 'add', {
      building_id: API.profile.building_id, name: o.name,
      applies: o.applies || 'all', sort: o.sort || 9, active: true
    });
  };
  API.updateLineItem = function (id, o) {
    return direct('line_items', 'update', {
      name: o.name, applies: o.applies || 'all', active: o.active !== false
    }, id);
  };
  API.deleteLineItem = function (id) { return direct('line_items', 'delete', null, id); };

  /* --- مبالغ الشهر: البنود لكل شهر + المبلغ اليدوي للشقة --- */
  API.setMonthItems = function (ym, items) {
    return API.call('set_month_items', { p_ym: ym, p_items: items || [] });
  };
  API.setFlatAmount = function (ym, flatId, amount, kind) {
    return API.call('set_flat_amount', {
      p_ym: ym, p_flat_id: flatId,
      p_amount: (amount === null || amount === undefined || amount === '') ? null : Number(amount),
      p_kind: kind === 'arrears' ? 'arrears' : 'month'
    });
  };

  /* --- فواتير البنود --- */
  API.monthInvoices = function (ym) { return API.call('month_invoices', { p_ym: ym }); };

  // بيرفع الملف على التخزين ويسجل سطره. أمين الصندوق بس (الحماية في قاعدة البيانات).
  API.attachInvoice = async function (o) {
    // o = {ym, lineItemId, file, filename, mime, size, data}
    if (API.mode === 'demo') {
      return demoCall('attach_invoice', {
        p_ym: o.ym, p_line_item_id: o.lineItemId, p_filename: o.filename || 'فاتورة',
        p_mime: o.mime || '', p_size: o.size || 0, p_data: o.data || ''
      });
    }
    var bid = API.profile && API.profile.building_id;
    if (!bid) throw new Error('مفيش عمارة');
    var safe = String(o.filename || 'invoice').replace(/[^\w.\-]+/g, '_').slice(-60);
    var path = bid + '/' + o.ym + '/' + Date.now().toString(36) + '-' + safe;
    var up = await API.client.storage.from('invoices')
      .upload(path, o.file, { contentType: o.mime || undefined, upsert: false });
    if (up.error) throw rpcErr('storage.upload', up.error);
    return API.call('attach_invoice', {
      p_ym: o.ym, p_line_item_id: o.lineItemId, p_path: path,
      p_filename: o.filename || 'فاتورة', p_mime: o.mime || '', p_size: o.size || 0
    });
  };

  // لينك مؤقت لفتح الملف. التخزين نفسه هو اللي بيسمح أو يمنع (نفس قواعد البرنامج).
  API.invoiceUrl = async function (f) {
    if (API.mode === 'demo') return f.data || '';
    var r = await API.client.storage.from('invoices').createSignedUrl(f.path, 3600);
    if (r.error) throw rpcErr('storage.url', r.error);
    return r.data.signedUrl;
  };

  API.deleteInvoice = async function (f) {
    if (API.mode === 'demo') return demoCall('delete_invoice', { p_id: f.id });
    var r = await API.call('delete_invoice', { p_id: f.id });
    if (r && r.ok && r.path) {
      try { await API.client.storage.from('invoices').remove([r.path]); } catch (e) { }
    }
    return r;
  };

  root.API = API;
})(typeof window !== 'undefined' ? window : globalThis);
