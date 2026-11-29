/* Data layer: Firebase (live) or in-browser demo storage. */
(function () {
  'use strict';

  var CFG = window.CAFE_CONFIG || {};
  var FB = CFG.firebase || {};
  var LIVE = !!(FB.apiKey && FB.projectId && !/^(PASTE|YOUR)/i.test(FB.apiKey) && !/^PASTE/i.test(FB.projectId));
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';

  function toMs(v) {
    if (v && typeof v.toMillis === 'function') return v.toMillis();
    return typeof v === 'number' ? v : null;
  }

  // Orders placed before 4 am still belong to the previous business day.
  function businessDayStart() {
    var d = new Date();
    if (d.getHours() < 4) d.setDate(d.getDate() - 1);
    d.setHours(4, 0, 0, 0);
    return d.getTime();
  }

  // Attendance day key. The day changes at 4 am, same as the sales reports.
  function dayKeyOf(ms) {
    var d = new Date(ms - 4 * 3600000);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  // Pay and duty details the owner keeps on each salesman (stored on the staff record).
  function pickProfile(d) {
    return {
      joinDate: d.joinDate || '', shiftStart: d.shiftStart || '', shiftEnd: d.shiftEnd || '',
      payType: d.payType === 'daily' ? 'daily' : 'monthly', salary: Number(d.salary) || 0,
      weekOff: d.weekOff == null || d.weekOff === '' ? -1 : Number(d.weekOff),
      lateDeduct: d.lateDeduct !== false, absentDeduct: d.absentDeduct !== false
    };
  }

  var SAMPLE_MENU = [
    ['Chai', 'چائے', 'Karak Chai', 'کڑک چائے', 150, 'Strong tea with milk and cardamom'],
    ['Chai', 'چائے', 'Doodh Patti', 'دودھ پتی', 180, 'Rich and creamy'],
    ['Chai', 'چائے', 'Masala Chai', 'مسالہ چائے', 200, 'Ginger, cardamom and warm spices'],
    ['Chai', 'چائے', 'Kashmiri Chai', 'کشمیری چائے', 300, 'Pink tea with crushed nuts'],
    ['Chai', 'چائے', 'Kahwa', 'قہوہ', 150, 'Light green tea with cardamom'],
    ['Chai', 'چائے', 'Tea Guys Special Chai', 'ٹی گائز اسپیشل چائے', 250, 'Our signature blend'],
    ['Coffee', 'کافی', 'Espresso', 'ایسپریسو', 350, 'Double shot, rich and strong'],
    ['Coffee', 'کافی', 'Americano', 'امریکانو', 400, ''],
    ['Coffee', 'کافی', 'Cappuccino', 'کیپوچینو', 550, 'Espresso with steamed milk foam'],
    ['Coffee', 'کافی', 'Latte', 'لاٹے', 600, 'Smooth and milky'],
    ['Coffee', 'کافی', 'Cold Coffee', 'کولڈ کافی', 650, 'Blended with ice cream'],
    ['Coffee', 'کافی', 'Mocha', 'موکا', 650, 'Coffee and chocolate'],
    ['Snacks', 'اسنیکس', 'Samosa (2 pcs)', 'سموسہ (2 عدد)', 120, ''],
    ['Snacks', 'اسنیکس', 'Chicken Roll', 'چکن رول', 350, ''],
    ['Snacks', 'اسنیکس', 'French Fries', 'فرائز', 300, 'Salted, with dip'],
    ['Snacks', 'اسنیکس', 'Club Sandwich', 'کلب سینڈوچ', 650, 'Chicken, egg and cheese'],
    ['Desserts', 'میٹھا', 'Chocolate Brownie', 'چاکلیٹ براؤنی', 300, 'Warm, with chocolate sauce'],
    ['Desserts', 'میٹھا', 'Cheesecake Slice', 'چیز کیک', 500, '']
  ].map(function (r, i) {
    return { category: r[0], categoryUr: r[1], name: r[2], nameUr: r[3], price: r[4], desc: r[5], available: true, order: i + 1 };
  });

  // Price the customer pays: list price minus the optional discount (percent or fixed amount).
  function effPrice(i) {
    var p = Number(i.price) || 0, d = Number(i.discount) || 0;
    if (d <= 0) return p;
    var v = i.discountType === 'amt' ? p - d : Math.round(p * (1 - d / 100));
    return Math.max(0, v);
  }
  var SAMPLE_DEALS = [
    { name: 'Chai + Samosa Deal', nameUr: 'چائے + سموسہ ڈیل', desc: 'Any chai with 2 samosas', price: 500, discount: 10, discountType: 'pct', img: '', active: true, until: '', order: 1 },
    { name: 'Family Chai Deal', nameUr: 'فیملی چائے ڈیل', desc: '4 Karak Chai + French Fries', price: 900, discount: 0, discountType: 'pct', img: '', active: true, until: '', order: 2 }
  ];

  var STAFF_DOMAIN = '@staff.teaguys.app';
  function staffEmail(id) {
    id = String(id || '').trim().toLowerCase();
    return id.indexOf('@') >= 0 ? id : id + STAFF_DOMAIN;
  }
  function cleanUsername(u) { return String(u || '').trim().toLowerCase(); }

  function randomId() {
    var s = '', c = 'abcdefghijklmnopqrstuvwxyz0123456789';
    for (var i = 0; i < 20; i++) s += c.charAt(Math.floor(Math.random() * c.length));
    return s;
  }

  // Subscribe helper for async setup: returns an unsubscribe function right away.
  function watch(setup, onErr) {
    var off = null, dead = false;
    Promise.resolve().then(setup).then(function (u) {
      if (dead) { if (u) u(); } else off = u;
    }).catch(function (e) { if (onErr) onErr(e); });
    return function () { dead = true; if (off) off(); };
  }

  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(Object.assign(new Error('timeout'), { code: 'timeout' })); }, ms);
      p.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  /* ---------------------------- Firebase ---------------------------- */
  function firebaseImpl() {
    var corep = null, authp = null;

    function core() {
      if (!corep) {
        corep = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-firestore.js')])
          .then(function (m) {
            var app = m[0].initializeApp(FB);
            // Long-polling auto-detect keeps it working on networks that block WebChannel.
            var db = m[1].initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
            return { F: m[1], A: m[0], app: app, db: db };
          })
          .catch(function (e) { corep = null; throw e; });
      }
      return corep;
    }

    function auth() {
      if (!authp) {
        authp = Promise.all([core(), import(SDK + 'firebase-auth.js')])
          .then(function (m) { return { M: m[1], auth: m[1].getAuth(m[0].app) }; })
          .catch(function (e) { authp = null; throw e; });
      }
      return authp;
    }

    // Who is signed in? Owner = may read admin/probe (rules); salesman = has an active staff/{uid} document.
    function resolveUser(u) {
      return core().then(function (c) {
        var F = c.F, base = { uid: u.uid, email: u.email, name: '', role: null };
        return F.getDoc(F.doc(c.db, 'admin', 'probe')).then(function () {
          base.role = 'owner'; base.name = 'Owner'; return base;
        }, function () {
          return F.getDoc(F.doc(c.db, 'staff', u.uid)).then(function (s) {
            if (s.exists()) {
              var d = s.data();
              base.name = d.name || u.email; base.username = d.username || '';
              base.role = d.active === false ? null : 'salesman';
              base.disabled = d.active === false;
              base.profile = pickProfile(d);
            }
            return base;
          }, function () { return base; });
        });
      });
    }

    function mapLeave(snap) {
      var d = snap.data({ serverTimestamps: 'estimate' });
      d.id = snap.id; d.createdAt = toMs(d.createdAt) || Date.now(); d.decidedAt = toMs(d.decidedAt);
      return d;
    }
    function mapPay(snap) {
      var d = snap.data({ serverTimestamps: 'estimate' });
      d.id = snap.id; d.paidAt = toMs(d.paidAt); d.updatedAt = toMs(d.updatedAt);
      return d;
    }
    function mapAtt(snap) {
      var d = snap.data({ serverTimestamps: 'estimate' });
      d.id = snap.id;
      d.inAt = toMs(d.inAt) || Date.now();
      d.outAt = toMs(d.outAt);
      return d;
    }
    function mapOrder(snap) {
      var d = snap.data({ serverTimestamps: 'estimate' });
      d.id = snap.id;
      d.createdAt = toMs(d.createdAt) || Date.now();
      d.updatedAt = toMs(d.updatedAt);
      return d;
    }

    return {
      mode: 'live',
      watchSettings: function (cb, err) {
        return watch(function () {
          return core().then(function (c) {
            return c.F.onSnapshot(c.F.doc(c.db, 'settings', 'cafe'),
              function (s) { cb(s.exists() ? s.data() : null); }, err);
          });
        }, err);
      },
      watchMenu: function (cb, err) {
        return watch(function () {
          return core().then(function (c) {
            return c.F.onSnapshot(c.F.collection(c.db, 'menu'), function (s) {
              cb(s.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }));
            }, err);
          });
        }, err);
      },
      watchOrder: function (id, cb, err) {
        return watch(function () {
          return core().then(function (c) {
            return c.F.onSnapshot(c.F.doc(c.db, 'orders', id),
              function (s) { cb(s.exists() ? mapOrder(s) : null); }, err);
          });
        }, err);
      },
      watchTodayOrders: function (cb, err) {
        return watch(function () {
          return core().then(function (c) {
            var F = c.F;
            var q = F.query(F.collection(c.db, 'orders'),
              F.where('createdAt', '>=', F.Timestamp.fromMillis(businessDayStart())),
              F.orderBy('createdAt', 'desc'), F.limit(300));
            return F.onSnapshot(q, function (s) { cb(s.docs.map(mapOrder)); }, err);
          });
        }, err);
      },
      newOrderId: function () { return randomId(); },
      createOrder: function (id, order) {
        return core().then(function (c) {
          var F = c.F, ref = F.doc(c.db, 'orders', id);
          var data = Object.assign({ status: 'new' }, order, { createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() });
          return withTimeout(F.setDoc(ref, data), 20000).then(function () { return id; }, function (e) {
            // A retry of an order that already went through is refused by the rules; that is fine.
            return F.getDoc(ref).then(function (s) { if (s.exists()) return id; throw e; }, function () { throw e; });
          });
        });
      },
      setStatus: function (id, status, extra) {
        return core().then(function (c) {
          return c.F.updateDoc(c.F.doc(c.db, 'orders', id), Object.assign({ status: status, updatedAt: c.F.serverTimestamp() }, extra || {}));
        });
      },
      getOrdersRange: function (fromMs, toMs) {
        return core().then(function (c) {
          var F = c.F;
          var q = F.query(F.collection(c.db, 'orders'),
            F.where('createdAt', '>=', F.Timestamp.fromMillis(fromMs)), F.where('createdAt', '<', F.Timestamp.fromMillis(toMs)),
            F.orderBy('createdAt', 'desc'), F.limit(3000));
          return F.getDocs(q).then(function (s) { return s.docs.map(mapOrder); });
        });
      },
      watchStaff: function (cb, err) {
        return watch(function () {
          return core().then(function (c) {
            return c.F.onSnapshot(c.F.collection(c.db, 'staff'), function (s) {
              cb(s.docs.map(function (d) { var x = d.data(); x.uid = d.id; x.createdAt = toMs(x.createdAt); return x; }));
            }, err);
          });
        }, err);
      },
      // Creates the login on a second app instance so the owner stays signed in.
      createStaff: function (p) {
        var username = cleanUsername(p.username), email = staffEmail(username);
        return Promise.all([core(), import(SDK + 'firebase-auth.js')]).then(function (m) {
          var c = m[0], A = m[1], second;
          try { second = c.A.getApp('staffmaker'); } catch (e) { second = c.A.initializeApp(FB, 'staffmaker'); }
          var a2 = A.getAuth(second);
          return A.createUserWithEmailAndPassword(a2, email, p.password).then(function (cred) {
            var uid = cred.user.uid;
            return A.signOut(a2).catch(function () { /* ignore */ }).then(function () {
              return c.F.setDoc(c.F.doc(c.db, 'staff', uid), {
                name: p.name, username: username, email: email, role: 'salesman', active: true, createdAt: c.F.serverTimestamp()
              });
            }).then(function () { return uid; });
          });
        });
      },
      setStaffActive: function (uid, active) {
        return core().then(function (c) { return c.F.updateDoc(c.F.doc(c.db, 'staff', uid), { active: !!active }); });
      },
      // ---- pay & duty, leave requests, salary slips ----
      saveStaffProfile: function (uid, data) {
        return core().then(function (c) { return c.F.updateDoc(c.F.doc(c.db, 'staff', uid), data); });
      },
      getMyProfile: function (uid) {
        return core().then(function (c) {
          return c.F.getDoc(c.F.doc(c.db, 'staff', uid)).then(function (s) { return s.exists() ? pickProfile(s.data()) : null; });
        });
      },
      watchLeaves: function (cb, err) {
        return watch(function () {
          return core().then(function (c) {
            return c.F.onSnapshot(c.F.collection(c.db, 'leaves'), function (s) { cb(s.docs.map(mapLeave)); }, err);
          });
        }, err);
      },
      watchMyLeaves: function (uid, cb, err) {
        return watch(function () {
          return core().then(function (c) {
            var F = c.F;
            return F.onSnapshot(F.query(F.collection(c.db, 'leaves'), F.where('uid', '==', uid)), function (s) { cb(s.docs.map(mapLeave)); }, err);
          });
        }, err);
      },
      requestLeave: function (p) {
        return core().then(function (c) {
          var F = c.F;
          return F.setDoc(F.doc(F.collection(c.db, 'leaves')), {
            uid: p.uid, name: p.name, from: p.from, to: p.to, days: p.days, reason: p.reason, status: 'pending', createdAt: F.serverTimestamp()
          });
        });
      },
      decideLeave: function (id, status, note) {
        return core().then(function (c) {
          return c.F.updateDoc(c.F.doc(c.db, 'leaves', id), { status: status, ownerNote: note || '', decidedAt: c.F.serverTimestamp() });
        });
      },
      deleteLeave: function (id) {
        return core().then(function (c) { return c.F.deleteDoc(c.F.doc(c.db, 'leaves', id)); });
      },
      getPayrollMonth: function (month) {
        return core().then(function (c) {
          var F = c.F;
          return F.getDocs(F.query(F.collection(c.db, 'payroll'), F.where('month', '==', month))).then(function (s) { return s.docs.map(mapPay); });
        });
      },
      getMyPayroll: function (uid, months) {
        return core().then(function (c) {
          var F = c.F;
          return Promise.all(months.map(function (m) {
            return F.getDoc(F.doc(c.db, 'payroll', uid + '_' + m)).catch(function () { return null; });
          })).then(function (snaps) { return snaps.filter(function (x) { return x && x.exists(); }).map(mapPay); });
        });
      },
      savePayroll: function (uid, month, data) {
        return core().then(function (c) {
          var F = c.F;
          return F.setDoc(F.doc(c.db, 'payroll', uid + '_' + month), Object.assign({ uid: uid, month: month }, data, { updatedAt: F.serverTimestamp() }), { merge: true });
        });
      },
      // ---- attendance: one record per salesman per business day (id = uid_day) ----
      getAttendanceMine: function (uid, days) {
        return core().then(function (c) {
          var F = c.F;
          return Promise.all(days.map(function (d) {
            return F.getDoc(F.doc(c.db, 'attendance', uid + '_' + d)).catch(function () { return null; });
          })).then(function (snaps) { return snaps.filter(function (x) { return x && x.exists(); }).map(mapAtt); });
        });
      },
      getAttendanceRange: function (fromDay, toDay) {
        return core().then(function (c) {
          var F = c.F;
          var q = F.query(F.collection(c.db, 'attendance'), F.where('day', '>=', fromDay), F.where('day', '<=', toDay), F.limit(2000));
          return F.getDocs(q).then(function (s) { return s.docs.map(mapAtt); });
        });
      },
      checkIn: function (p) {
        return core().then(function (c) {
          var F = c.F;
          return F.setDoc(F.doc(c.db, 'attendance', p.uid + '_' + p.day), {
            uid: p.uid, name: p.name, day: p.day, inAt: F.serverTimestamp(), outAt: null,
            inLat: p.lat, inLng: p.lng, inDist: p.dist, inAcc: p.acc
          });
        });
      },
      checkOut: function (p) {
        return core().then(function (c) {
          var F = c.F;
          return F.updateDoc(F.doc(c.db, 'attendance', p.uid + '_' + p.day), {
            outAt: F.serverTimestamp(), outLat: p.lat, outLng: p.lng, outDist: p.dist, outAcc: p.acc
          });
        });
      },
      deleteAttendance: function (id) {
        return core().then(function (c) { return c.F.deleteDoc(c.F.doc(c.db, 'attendance', id)); });
      },
      saveItem: function (id, data) {
        return core().then(function (c) {
          var F = c.F, ref = id ? F.doc(c.db, 'menu', id) : F.doc(F.collection(c.db, 'menu'));
          return F.setDoc(ref, data, { merge: true }).then(function () { return ref.id; });
        });
      },
      watchDeals: function (cb, err) {
        return watch(function () {
          return core().then(function (c) {
            return c.F.onSnapshot(c.F.collection(c.db, 'deals'), function (s) {
              cb(s.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }));
            }, err);
          });
        }, err);
      },
      saveDeal: function (id, data) {
        return core().then(function (c) {
          var F = c.F, ref = id ? F.doc(c.db, 'deals', id) : F.doc(F.collection(c.db, 'deals'));
          return F.setDoc(ref, data, { merge: true }).then(function () { return ref.id; });
        });
      },
      deleteDeal: function (id) {
        return core().then(function (c) { return c.F.deleteDoc(c.F.doc(c.db, 'deals', id)); });
      },
      deleteItem: function (id) {
        return core().then(function (c) { return c.F.deleteDoc(c.F.doc(c.db, 'menu', id)); });
      },
      saveSettings: function (data) {
        return core().then(function (c) { return c.F.setDoc(c.F.doc(c.db, 'settings', 'cafe'), data, { merge: true }); });
      },
      seedMenu: function () {
        return core().then(function (c) {
          var F = c.F, batch = F.writeBatch(c.db);
          SAMPLE_MENU.forEach(function (it) { batch.set(F.doc(F.collection(c.db, 'menu')), it); });
          return batch.commit();
        });
      },
      onAuth: function (cb) {
        return watch(function () {
          return auth().then(function (a) {
            return a.M.onAuthStateChanged(a.auth, function (u) {
              if (!u) { cb(null); return; }
              resolveUser(u).then(cb, function () { cb({ uid: u.uid, email: u.email, name: '', role: null }); });
            });
          });
        }, function () { cb(null); });
      },
      login: function (id, pw) {
        return auth().then(function (a) { return a.M.signInWithEmailAndPassword(a.auth, staffEmail(id), pw); });
      },
      logout: function () {
        return auth().then(function (a) { return a.M.signOut(a.auth); });
      }
    };
  }

  /* ------------------------------ Demo ------------------------------ */
  function demoImpl() {
    var KEY = 'cafe_demo_v2', SESSION = 'cafe_demo_session', S = null, subs = [], authSubs = [];

    // Deterministic sample sales so the owner's Reports tab is not empty in the demo.
    function history(menu, staff) {
      var seed = 7, out = [];
      function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
      var sales = staff.filter(function (x) { return x.role === 'salesman'; });
      var start = businessDayStart(), now = Date.now(), DAY = 86400000;
      for (var d = 6; d >= 0; d--) {
        var from = start - d * DAY, to = d === 0 ? now - 15 * 60000 : from + 18 * 3600000;
        if (to - from < 40 * 60000) continue;
        var n = d === 0 ? 6 : 14 + Math.floor(rnd() * 14);
        for (var k = 0; k < n; k++) {
          var t = from + 2 * 3600000 + rnd() * Math.max(30 * 60000, to - from - 2 * 3600000);
          if (t > now - 12 * 60000) t = now - 12 * 60000 - rnd() * 3600000;
          if (t < from) t = from + 60000;
          var items = [], cnt = 1 + Math.floor(rnd() * 3), total = 0;
          for (var j = 0; j < cnt; j++) {
            var m = menu[Math.floor(rnd() * menu.length)], q = 1 + Math.floor(rnd() * 2);
            items.push({ id: m.id, name: m.name, price: effPrice(m), qty: q }); total += effPrice(m) * q;
          }
          var who = sales[Math.floor(rnd() * sales.length)], take = rnd() < .35;
          var cancelled = rnd() < .05;
          out.push({
            id: randomId(), code: 'DEMO' + k, type: take ? 'takeaway' : 'dinein', table: take ? '' : String(1 + Math.floor(rnd() * 10)),
            customerName: '', note: '', items: items, total: total, status: cancelled ? 'cancelled' : 'done', createdAt: Math.round(t), updatedAt: Math.round(t) + 600000,
            soldBy: who.uid, soldByName: who.name
          });
        }
      }
      return out;
    }

    // Sample attendance (last 60 days, from each person's joining date) so Attendance and Payroll are not empty in the demo.
    function sampleAtt(staff) {
      var out = [], DAY = 86400000, start = businessDayStart();
      staff.filter(function (x) { return x.role === 'salesman'; }).forEach(function (x, n) {
        for (var d = 60; d >= 1; d--) {
          var base = start - d * DAY, key = dayKeyOf(base + 3600000);
          if (x.joinDate && key < x.joinDate) continue;
          if (new Date(base + 3600000).getDay() === x.weekOff) continue; // weekly off
          if ((d * 7 + n * 3) % 13 === 0) continue; // an absent day
          var inAt = base + 5 * 3600000 + (((d * 7 + n * 11) % 30) - 10) * 60000; // about 9:00, a few late
          var outAt = inAt + (8 + ((d + n) % 3)) * 3600000 + ((d * 13) % 40) * 60000;
          out.push({ id: x.uid + '_' + key, uid: x.uid, name: x.name, day: key, inAt: inAt, outAt: outAt, inDist: 12 + (d * 9 + n * 5) % 40, outDist: 10 + (d * 5 + n * 9) % 35, inAcc: 15, outAcc: 18 });
        }
      });
      return out;
    }
    function sampleLeaves(staff) {
      var ali = staff.filter(function (x) { return x.uid === 'u_ali'; })[0];
      if (!ali) return [];
      var DAY = 86400000, now = Date.now();
      return [{ id: randomId(), uid: ali.uid, name: ali.name, from: dayKeyOf(now + 3 * DAY), to: dayKeyOf(now + 4 * DAY), days: 2, reason: 'Family function', status: 'pending', createdAt: now - 3600000 }];
    }
    function fresh() {
      var menu = SAMPLE_MENU.map(function (m) { var x = Object.assign({}, m); x.id = randomId(); return x; });
      // two sample discounts so the owner can see how a sale price looks
      menu.forEach(function (m) {
        if (m.name === 'Club Sandwich') { m.discount = 15; m.discountType = 'pct'; }
        if (m.name === 'French Fries') { m.discount = 50; m.discountType = 'amt'; }
      });
      var staff = [
        { uid: 'u_admin', name: 'Owner', username: 'admin', password: 'admin123', role: 'owner', active: true },
        { uid: 'u_ali', name: 'Ali', username: 'ali', password: 'ali123', role: 'salesman', active: true, joinDate: dayKeyOf(Date.now() - 75 * 86400000), shiftStart: '09:00', shiftEnd: '18:00', payType: 'monthly', salary: 30000, weekOff: 0, lateDeduct: true, absentDeduct: true },
        { uid: 'u_bilal', name: 'Bilal', username: 'bilal', password: 'bilal123', role: 'salesman', active: true, joinDate: dayKeyOf(Date.now() - 20 * 86400000), shiftStart: '09:00', shiftEnd: '18:00', payType: 'daily', salary: 1100, weekOff: 5, lateDeduct: true, absentDeduct: true }
      ];
      var deals = SAMPLE_DEALS.map(function (d) { return Object.assign({}, d, { id: randomId() }); });
      return { settings: null, menu: menu, deals: deals, staff: staff, orders: history(menu, staff), att: sampleAtt(staff), attV: 2, leaves: sampleLeaves(staff), payroll: [] };
    }
    function load() {
      try { var r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch (e) { /* ignore */ }
      return null;
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
    S = load() || fresh();
    if (!S.deals) S.deals = SAMPLE_DEALS.map(function (d) { return Object.assign({}, d, { id: randomId() }); });
    if (S.attV !== 2) {
      // older demo data: add the sample pay details, attendance and leaves
      S.staff.forEach(function (x) {
        if (x.salary == null && x.uid === 'u_ali') Object.assign(x, { joinDate: dayKeyOf(Date.now() - 75 * 86400000), shiftStart: '09:00', shiftEnd: '18:00', payType: 'monthly', salary: 30000, weekOff: 0, lateDeduct: true, absentDeduct: true });
        if (x.salary == null && x.uid === 'u_bilal') Object.assign(x, { joinDate: dayKeyOf(Date.now() - 20 * 86400000), shiftStart: '09:00', shiftEnd: '18:00', payType: 'daily', salary: 1100, weekOff: 5, lateDeduct: true, absentDeduct: true });
      });
      S.att = sampleAtt(S.staff); S.attV = 2; S.leaves = S.leaves || sampleLeaves(S.staff); S.payroll = S.payroll || [];
      save();
    }

    function clone(x) { return JSON.parse(JSON.stringify(x)); }
    function fire() { subs.slice().forEach(function (s) { s.run(); }); }
    function mutate(fn) { fn(); save(); setTimeout(fire, 0); }

    function sub(run) {
      var s = { run: run };
      subs.push(s);
      setTimeout(run, 0);
      return function () { subs = subs.filter(function (x) { return x !== s; }); };
    }
    window.addEventListener('storage', function (e) {
      if (e.key === KEY) { S = load() || fresh(); fire(); }
    });

    function sessionUser() {
      var uid = null;
      try { uid = localStorage.getItem(SESSION); } catch (e) { /* ignore */ }
      var u = S.staff.filter(function (x) { return x.uid === uid && x.active !== false; })[0];
      return u ? { uid: u.uid, email: u.username + STAFF_DOMAIN, name: u.name, username: u.username, role: u.role, demo: true, profile: pickProfile(u) } : null;
    }
    function fireAuth() { authSubs.slice().forEach(function (f) { f(sessionUser()); }); }

    return {
      mode: 'demo',
      demoAccounts: [['Owner (admin)', 'admin', 'admin123'], ['Salesman', 'ali', 'ali123'], ['Salesman', 'bilal', 'bilal123']],
      // The demo starts with a sample cafe location so attendance can be tried; the owner's own saved location replaces it.
      watchSettings: function (cb) { return sub(function () { cb(Object.assign({ geo: { lat: 31.5204, lng: 74.3587, radius: 100, sample: true }, pay: { divisor: 30, graceMin: 15, lateMode: 'fixed', lateAmount: 200, lateEvery: 3 } }, S.settings ? clone(S.settings) : {})); }); },
      watchMenu: function (cb) { return sub(function () { cb(clone(S.menu)); }); },
      watchDeals: function (cb) { return sub(function () { cb(clone(S.deals || [])); }); },
      saveDeal: function (id, data) {
        var rid = id || randomId();
        mutate(function () {
          S.deals = S.deals || [];
          var cur = S.deals.filter(function (m) { return m.id === rid; })[0];
          if (cur) Object.assign(cur, clone(data)); else S.deals.push(Object.assign({}, clone(data), { id: rid }));
        });
        return Promise.resolve(rid);
      },
      deleteDeal: function (id) {
        mutate(function () { S.deals = (S.deals || []).filter(function (m) { return m.id !== id; }); });
        return Promise.resolve();
      },
      watchOrder: function (id, cb) {
        return sub(function () {
          var o = S.orders.filter(function (x) { return x.id === id; })[0];
          cb(o ? clone(o) : null);
        });
      },
      watchTodayOrders: function (cb) {
        return sub(function () {
          var from = businessDayStart();
          cb(clone(S.orders.filter(function (o) { return o.createdAt >= from; }).sort(function (a, b) { return b.createdAt - a.createdAt; })));
        });
      },
      getOrdersRange: function (fromMs, toMs) {
        return new Promise(function (resolve) {
          setTimeout(function () {
            resolve(clone(S.orders.filter(function (o) { return o.createdAt >= fromMs && o.createdAt < toMs; }).sort(function (a, b) { return b.createdAt - a.createdAt; })));
          }, 350);
        });
      },
      watchStaff: function (cb) {
        return sub(function () {
          cb(clone(S.staff.filter(function (x) { return x.role === 'salesman'; }).map(function (x) {
            return Object.assign({ uid: x.uid, name: x.name, username: x.username, role: x.role, active: x.active !== false }, pickProfile(x));
          })));
        });
      },
      createStaff: function (p) {
        var username = cleanUsername(p.username);
        if (S.staff.some(function (x) { return x.username === username; })) {
          return Promise.reject({ code: 'auth/email-already-in-use' });
        }
        var uid = 'u_' + randomId().slice(0, 8);
        mutate(function () { S.staff.push({ uid: uid, name: p.name, username: username, password: p.password, role: 'salesman', active: true }); });
        return new Promise(function (resolve) { setTimeout(function () { resolve(uid); }, 300); });
      },
      setStaffActive: function (uid, active) {
        mutate(function () { S.staff.forEach(function (x) { if (x.uid === uid) x.active = !!active; }); });
        return Promise.resolve();
      },
      newOrderId: function () { return randomId(); },
      createOrder: function (id, order) {
        return new Promise(function (resolve) {
          mutate(function () {
            if (!S.orders.some(function (o) { return o.id === id; })) {
              S.orders.push(Object.assign({ status: 'new' }, clone(order), { id: id, createdAt: Date.now(), updatedAt: Date.now() }));
            }
          });
          setTimeout(function () { resolve(id); }, 600);
        });
      },
      setStatus: function (id, status, extra) {
        mutate(function () {
          S.orders.forEach(function (o) { if (o.id === id) { Object.assign(o, extra || {}); o.status = status; o.updatedAt = Date.now(); } });
        });
        return Promise.resolve();
      },
      saveStaffProfile: function (uid, data) {
        mutate(function () { S.staff.forEach(function (x) { if (x.uid === uid) Object.assign(x, clone(data)); }); });
        return Promise.resolve();
      },
      getMyProfile: function (uid) {
        var x = S.staff.filter(function (y) { return y.uid === uid; })[0];
        return Promise.resolve(x ? pickProfile(x) : null);
      },
      watchLeaves: function (cb) { return sub(function () { cb(clone(S.leaves || [])); }); },
      watchMyLeaves: function (uid, cb) { return sub(function () { cb(clone((S.leaves || []).filter(function (l) { return l.uid === uid; }))); }); },
      requestLeave: function (p) {
        mutate(function () { S.leaves.push({ id: randomId(), uid: p.uid, name: p.name, from: p.from, to: p.to, days: p.days, reason: p.reason, status: 'pending', createdAt: Date.now() }); });
        return new Promise(function (r) { setTimeout(r, 300); });
      },
      decideLeave: function (id, status, note) {
        mutate(function () { S.leaves.forEach(function (l) { if (l.id === id) { l.status = status; l.ownerNote = note || ''; l.decidedAt = Date.now(); } }); });
        return Promise.resolve();
      },
      deleteLeave: function (id) {
        mutate(function () { S.leaves = S.leaves.filter(function (l) { return l.id !== id; }); });
        return Promise.resolve();
      },
      getPayrollMonth: function (month) {
        return new Promise(function (r) { setTimeout(function () { r(clone((S.payroll || []).filter(function (p) { return p.month === month; }))); }, 200); });
      },
      getMyPayroll: function (uid, months) {
        return Promise.resolve(clone((S.payroll || []).filter(function (p) { return p.uid === uid && months.indexOf(p.month) >= 0; })));
      },
      savePayroll: function (uid, month, data) {
        mutate(function () {
          var id = uid + '_' + month, cur = S.payroll.filter(function (p) { return p.id === id; })[0];
          if (cur) Object.assign(cur, clone(data), { updatedAt: Date.now() });
          else S.payroll.push(Object.assign({ id: id, uid: uid, month: month, updatedAt: Date.now() }, clone(data)));
        });
        return Promise.resolve();
      },
      getAttendanceMine: function (uid, days) {
        return new Promise(function (resolve) {
          setTimeout(function () { resolve(clone(S.att.filter(function (a) { return a.uid === uid && days.indexOf(a.day) >= 0; }))); }, 200);
        });
      },
      getAttendanceRange: function (fromDay, toDay) {
        return new Promise(function (resolve) {
          setTimeout(function () { resolve(clone(S.att.filter(function (a) { return a.day >= fromDay && a.day <= toDay; }))); }, 300);
        });
      },
      checkIn: function (p) {
        return new Promise(function (resolve, reject) {
          setTimeout(function () {
            var id = p.uid + '_' + p.day;
            if (S.att.some(function (a) { return a.id === id; })) { reject({ code: 'permission-denied' }); return; }
            mutate(function () { S.att.push({ id: id, uid: p.uid, name: p.name, day: p.day, inAt: Date.now(), outAt: null, inLat: p.lat, inLng: p.lng, inDist: p.dist, inAcc: p.acc }); });
            resolve();
          }, 500);
        });
      },
      checkOut: function (p) {
        return new Promise(function (resolve, reject) {
          setTimeout(function () {
            var rec = S.att.filter(function (a) { return a.id === p.uid + '_' + p.day; })[0];
            if (!rec || rec.outAt) { reject({ code: 'permission-denied' }); return; }
            mutate(function () { rec.outAt = Date.now(); rec.outLat = p.lat; rec.outLng = p.lng; rec.outDist = p.dist; rec.outAcc = p.acc; });
            resolve();
          }, 500);
        });
      },
      deleteAttendance: function (id) {
        mutate(function () { S.att = S.att.filter(function (a) { return a.id !== id; }); });
        return Promise.resolve();
      },
      saveItem: function (id, data) {
        var rid = id || randomId();
        mutate(function () {
          var cur = S.menu.filter(function (m) { return m.id === rid; })[0];
          if (cur) Object.assign(cur, clone(data)); else S.menu.push(Object.assign({}, clone(data), { id: rid }));
        });
        return Promise.resolve(rid);
      },
      deleteItem: function (id) {
        mutate(function () { S.menu = S.menu.filter(function (m) { return m.id !== id; }); });
        return Promise.resolve();
      },
      saveSettings: function (data) {
        mutate(function () { S.settings = Object.assign({}, S.settings || {}, clone(data)); });
        return Promise.resolve();
      },
      seedMenu: function () {
        mutate(function () {
          SAMPLE_MENU.forEach(function (m) { S.menu.push(Object.assign({}, m, { id: randomId() })); });
        });
        return Promise.resolve();
      },
      reset: function () {
        S = fresh(); save();
        try { localStorage.removeItem(SESSION); } catch (e) { /* ignore */ }
        setTimeout(function () { fire(); fireAuth(); }, 0);
      },
      onAuth: function (cb) {
        authSubs.push(cb);
        setTimeout(function () { cb(sessionUser()); }, 0);
        return function () { authSubs = authSubs.filter(function (f) { return f !== cb; }); };
      },
      login: function (id, pw) {
        var key = cleanUsername(id).replace(STAFF_DOMAIN, '');
        var u = S.staff.filter(function (x) { return x.username === key; })[0];
        return new Promise(function (resolve, reject) {
          setTimeout(function () {
            if (!u || u.password !== pw) { reject({ code: 'auth/invalid-credential' }); return; }
            try { localStorage.setItem(SESSION, u.uid); } catch (e) { /* ignore */ }
            fireAuth(); resolve();
          }, 400);
        });
      },
      logout: function () {
        try { localStorage.removeItem(SESSION); } catch (e) { /* ignore */ }
        fireAuth();
        return Promise.resolve();
      }
    };
  }

  var impl = LIVE ? firebaseImpl() : demoImpl();
  impl.sampleMenuSize = SAMPLE_MENU.length;
  impl.staffEmail = staffEmail;
  impl.effPrice = effPrice;
  impl.dayKey = dayKeyOf;
  window.DB = impl;
})();
