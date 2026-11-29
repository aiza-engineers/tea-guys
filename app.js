/* Cafe ordering app: customer menu (QR link) + counter screen. */
(function () {
  'use strict';

  var CFG = window.CAFE_CONFIG || {};
  var DEF = Object.assign({ name: 'My Cafe', nameUr: '', tables: 10, currency: 'Rs', accepting: true }, CFG.defaults || {});
  var BRAND = Object.assign({
    tagline: 'Premium Chai & Coffee', taglineUr: 'پریمیم چائے اور کافی',
    slogan: 'Fresh · Fast · Premium', sloganUr: 'تازہ · فوری · پریمیم',
    poweredBy: 'Aiza Engineers'
  }, CFG.brand || {});
  var $app = document.getElementById('app');
  var $toast = document.getElementById('toast');

  /* ------------------------------ helpers ------------------------------ */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function money(n) { return (S.settings.currency || 'Rs') + ' ' + Number(n || 0).toLocaleString('en-US'); }
  function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) {
    var ks = p.split('.'), last = ks.pop();
    var t = ks.reduce(function (a, k) { return a[k]; }, o);
    t[last] = v;
  }
  var toastTimer = null;
  function toast(msg) {
    $toast.textContent = msg;
    $toast.className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $toast.className = ''; }, 3200);
  }
  function errText(e) {
    var c = e && e.code ? String(e.code) : '';
    if (c.indexOf('email-already-in-use') >= 0) return 'This username is already taken. Choose another.';
    if (c.indexOf('weak-password') >= 0) return 'Password is too short (at least 6 characters).';
    if (c.indexOf('permission-denied') >= 0) return 'Not allowed for this account.';
    if (c.indexOf('unavailable') >= 0 || c === 'timeout') return 'No connection. Check the internet and try again.';
    return (e && e.message) || 'Something went wrong';
  }
  function makeCode() {
    var L = 'ABCDEFGHJKLMNPRSTUVWXY';
    return L.charAt(Math.floor(Math.random() * L.length)) + (100 + Math.floor(Math.random() * 900));
  }

  /* ------------------------------ translations ------------------------------ */
  var I18N = {
    en: {
      tagline: 'Pick your favourites. Your order goes straight to the counter.',
      all: 'All', table: 'Table', takeaway: 'Takeaway', dinein: 'Dine-in', soldOut: 'Sold out',
      viewOrder: 'View order', yourOrder: 'Your order', yourName: 'Your name', optional: '(optional)',
      tableNo: 'Table number', note: 'Note for the kitchen', notePh: 'e.g. less sugar, no onions',
      total: 'Total', place: 'Place order', sending: 'Sending…', payNote: 'You pay at the counter.',
      paused: 'We are not taking orders right now. Please ask at the counter.',
      emptyMenu: 'The menu is not ready yet.', deals: 'Deals', dealTag: 'DEAL',
      needName: 'Please enter your name for takeaway.', needTable: 'Please enter your table number.',
      sendFail: 'Could not send the order. Check your internet and try again.',
      orderNo: 'Your order number', s_new: 'Received', s_preparing: 'Preparing', s_ready: 'Ready',
      m_new: 'Your order has reached the counter.', m_preparing: 'Your order is being prepared.',
      m_ready_dine: 'Your order is ready! It will be brought to your table.',
      m_ready_take: 'Your order is ready! Please collect it from the counter.',
      m_done: 'Thank you! Your order is complete.', m_cancel: 'This order was cancelled. Please ask at the counter.',
      orderMore: 'Order more', newOrder: 'Start a new order', orderWord: 'Order', tapTrack: 'Tap to track',
      back: 'Back to menu', loading: 'Loading your order…', lang: 'اردو', noData: 'Could not load data. Check the internet.',
      remove: 'Remove', qty: 'Quantity', search: 'Search the menu', noMatch: 'No items found.', sending2: 'Sending your order…'
    },
    ur: {
      tagline: 'اپنی پسند چنیں، آرڈر سیدھا کاؤنٹر پر پہنچ جائے گا۔',
      all: 'سب', table: 'ٹیبل', takeaway: 'ٹیک اوے', dinein: 'یہیں بیٹھ کر', soldOut: 'ختم ہو گیا',
      viewOrder: 'آرڈر دیکھیں', yourOrder: 'آپ کا آرڈر', yourName: 'آپ کا نام', optional: '(اختیاری)',
      tableNo: 'ٹیبل نمبر', note: 'کچن کے لیے ہدایت', notePh: 'مثلاً: چینی کم، پیاز کے بغیر',
      total: 'کل رقم', place: 'آرڈر بھیجیں', sending: 'بھیجا جا رہا ہے…', payNote: 'ادائیگی کاؤنٹر پر کریں گے۔',
      paused: 'ابھی آرڈر نہیں لیے جا رہے۔ براہ کرم کاؤنٹر پر پوچھ لیں۔',
      emptyMenu: 'مینیو ابھی تیار نہیں۔', deals: 'ڈیلز', dealTag: 'ڈیل',
      needName: 'ٹیک اوے کے لیے اپنا نام لکھیں۔', needTable: 'اپنا ٹیبل نمبر لکھیں۔',
      sendFail: 'آرڈر نہیں جا سکا۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔',
      orderNo: 'آپ کا آرڈر نمبر', s_new: 'موصول ہو گیا', s_preparing: 'تیار ہو رہا ہے', s_ready: 'تیار ہے',
      m_new: 'آپ کا آرڈر کاؤنٹر تک پہنچ گیا ہے۔', m_preparing: 'آپ کا آرڈر بن رہا ہے۔',
      m_ready_dine: 'آپ کا آرڈر تیار ہے! آپ کی ٹیبل پر پہنچا دیا جائے گا۔',
      m_ready_take: 'آپ کا آرڈر تیار ہے! براہ کرم کاؤنٹر سے لے لیں۔',
      m_done: 'شکریہ! آپ کا آرڈر مکمل ہو گیا۔', m_cancel: 'یہ آرڈر منسوخ ہو گیا ہے۔ براہ کرم کاؤنٹر پر پوچھ لیں۔',
      orderMore: 'مزید آرڈر کریں', newOrder: 'نیا آرڈر شروع کریں', orderWord: 'آرڈر', tapTrack: 'دیکھنے کے لیے دبائیں',
      back: 'مینیو پر واپس', loading: 'آپ کا آرڈر لوڈ ہو رہا ہے…', lang: 'English', noData: 'ڈیٹا نہیں مل سکا۔ انٹرنیٹ چیک کریں۔',
      remove: 'ہٹائیں', qty: 'تعداد', search: 'مینیو میں تلاش کریں', noMatch: 'کوئی آئٹم نہیں ملا۔', sending2: 'آرڈر بھیجا جا رہا ہے…'
    }
  };
  function tr(k) { return (I18N[S.lang] && I18N[S.lang][k]) || I18N.en[k] || k; }

  /* ------------------------------ state ------------------------------ */
  var params = new URLSearchParams(location.search);
  var qrT = (params.get('t') || '').trim().slice(0, 20);

  function currentRoute() { return location.hash.replace('#', '') === 'counter' ? 'counter' : 'customer'; }

  var S = {
    route: currentRoute(),
    lang: lsGet('cafe_lang') === 'ur' ? 'ur' : 'en',
    settings: Object.assign({}, DEF),
    menu: [], menuLoaded: false, dbErr: null, deals: [], dealsLoaded: false,
    cat: 'all', search: '', cart: {}, sheet: false, view: 'menu', busy: '',
    qrTable: qrT && qrT !== 'takeaway' ? qrT : '',
    form: { name: lsGet('cafe_name') || '', type: qrT === 'takeaway' ? 'takeaway' : 'dinein', table: qrT && qrT !== 'takeaway' ? qrT : '', note: '' },
    sending: false, pendingId: null, pendingCode: null,
    activeId: lsGet('cafe_active') || null, active: null, unsubActive: null,
    // counter
    user: null, authReady: false, loginErr: '', loginBusy: false, loginEmail: '',
    orders: [], ordersLoaded: false, ordersErr: null, unsubOrders: null,
    tab: 'orders', col: 'new', modal: null, confirm: null, sound: true,
    seen: new Set(), seenInit: false, fresh: new Set(),
    setForm: null, qrBase: '', counterStarted: false,
    pos: { cart: {}, type: 'dinein', table: '', name: '', note: '' }, posCat: 'all',
    staff: [], staffLoaded: false, staffErr: null, unsubStaff: null, staffForm: { name: '', username: '', password: '' },
    rep: { key: 'today', from: 0, to: 0, orders: [], loading: false, loaded: false, err: null, token: 0, cFrom: '', cTo: '' },
    att: { mine: [], loading: false, loaded: false, err: null, token: 0, msg: null, fake: false },
    leaves: [], unsubLeaves: null, leaveForm: { from: '', to: '', reason: '' },
    pay: { month: '', att: [], payrolls: [], loading: false, loaded: false, err: null, token: 0, rulesForm: null },
    myPay: { att: [], payrolls: [], loading: false, loaded: false, err: null, token: 0 }, slip: null,
    attRep: { key: 'today', from: '', to: '', list: [], loading: false, loaded: false, err: null, token: 0 }, geoForm: null
  };
  if (/^https?:$/.test(location.protocol)) S.qrBase = location.origin + location.pathname.replace(/index\.html$/, '');

  /* ------------------------------ sound ------------------------------ */
  var actx = null;
  function unlockAudio() {
    try {
      if (!actx) { var C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); }
      if (actx && actx.state === 'suspended') actx.resume();
    } catch (e) { /* ignore */ }
  }
  document.addEventListener('pointerdown', unlockAudio, { passive: true });
  function beep() {
    if (navigator.vibrate) { try { navigator.vibrate([200, 100, 200]); } catch (e) { /* ignore */ } }
    if (!S.sound || !actx || actx.state !== 'running') return;
    var now = actx.currentTime;
    [0, 0.25, 0.5].forEach(function (t, i) {
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, now + t);
      g.gain.exponentialRampToValueAtTime(0.4, now + t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.22);
      o.connect(g); g.connect(actx.destination);
      o.start(now + t); o.stop(now + t + 0.25);
    });
  }

  /* ------------------------------ menu helpers ------------------------------ */
  function cafeName() { return (S.lang === 'ur' && S.route === 'customer' && S.settings.nameUr) ? S.settings.nameUr : (S.settings.name || DEF.name); }
  function itemName(i) { return (S.lang === 'ur' && i.nameUr) ? i.nameUr : i.name; }
  var effPrice = DB.effPrice;
  function hasDisc(i) { return Number(i.discount) > 0 && effPrice(i) < (Number(i.price) || 0); }
  function discBadge(i) { return i.discountType === 'amt' ? '-' + money(i.discount) : '-' + Number(i.discount) + '%'; }
  // Old price struck through with a black line, new price next to it. No discount: only the price.
  function priceHtml(i) {
    if (!hasDisc(i)) return '<span class="price">' + money(effPrice(i)) + '</span>';
    return '<span class="old">' + money(i.price) + '</span><span class="price now">' + money(effPrice(i)) + '</span>';
  }
  function dealLive(d) {
    if (d.active === false) return false;
    if (d.until) { var t = new Date(d.until + 'T23:59:59').getTime(); if (!isNaN(t) && Date.now() > t) return false; }
    return true;
  }
  // A deal behaves like a menu item in the cart; its id starts with "d_".
  function dealItems(all) {
    return S.deals.filter(function (d) { return all || dealLive(d); })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); })
      .map(function (d) {
        return { id: 'd_' + d.id, rawId: d.id, isDeal: true, name: d.name, nameUr: d.nameUr, desc: d.desc, price: d.price,
          discount: d.discount, discountType: d.discountType, img: d.img, until: d.until, active: d.active,
          category: 'Deals', categoryUr: 'ڈیلز', available: true };
      });
  }
  function allItems() { return dealItems().concat(sortedMenu()); }
  function findItem(id) { return allItems().filter(function (i) { return i.id === id; })[0]; }
  function sortedMenu() {
    return S.menu.slice().sort(function (a, b) {
      return (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(String(b.name));
    });
  }
  function groups(list) {
    var map = [], idx = {};
    list.forEach(function (i) {
      var c = i.category || 'Menu';
      if (idx[c] == null) { idx[c] = map.length; map.push({ cat: c, catUr: '', items: [] }); }
      var g = map[idx[c]];
      if (!g.catUr && i.categoryUr) g.catUr = i.categoryUr;
      g.items.push(i);
    });
    return map;
  }
  function catLabel(g) { return (S.lang === 'ur' && g.catUr) ? g.catUr : g.cat; }
  function cartLines() {
    var out = [];
    allItems().forEach(function (i) {
      var q = S.cart[i.id];
      if (q > 0 && i.available !== false) out.push({ item: i, qty: q });
    });
    return out;
  }
  function cartTotal() { return cartLines().reduce(function (s, l) { return s + effPrice(l.item) * l.qty; }, 0); }
  function cartCount() { return cartLines().reduce(function (s, l) { return s + l.qty; }, 0); }
  function pruneCart() {
    var ok = {};
    allItems().forEach(function (i) { if (i.available !== false) ok[i.id] = true; });
    Object.keys(S.cart).forEach(function (id) { if (!ok[id]) delete S.cart[id]; });
    if (!cartCount()) S.sheet = false;
  }
  function finished(o) { return !o || o.status === 'done' || o.status === 'cancelled'; }

  /* ------------------------------ customer views ------------------------------ */
  function mark(sz) {
    return '<svg class="mark" width="' + sz + '" height="' + sz + '" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M14 33h34c0 10-7 17-17 17S14 43 14 33z"/><path d="M48 36c7-2 10 3 6 8-2 2-5 3-8 3"/><path d="M9 54c9 3 37 3 46 0"/>' +
      '<path d="M32 30c-2-9 1-16 9-21 2 9-1 16-9 21z"/><path d="M32 30c3-6 5-11 8-18"/><path d="M29 31c-6 0-10-3-11-8 6 0 10 3 11 8z"/></svg>';
  }

  function demoBar() {
    if (DB.mode !== 'demo') return '';
    return '<div class="demobar"><b>DEMO</b><span>Data stays in this browser only. Add the Firebase settings to go live.</span>' +
      '<button class="' + (S.route === 'customer' ? 'on' : '') + '" data-act="goto" data-to="menu">Customer</button>' +
      '<button class="' + (S.route === 'counter' ? 'on' : '') + '" data-act="goto" data-to="counter">Staff</button>' +
      '<button data-act="resetDemo">Reset</button></div>';
  }

  /* ---- loading: a cup with dots running above it ---- */
  var CUP = '<svg class="cupsvg" viewBox="0 0 120 84" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M22 28h66c0 24-14 38-33 38S22 52 22 28z"/><path d="M88 33c16-4 20 12 6 18-3 1.5-6 2-9 2"/><path d="M10 73c26 6 74 6 100 0"/></svg>';
  function loader(msg, cls) {
    return '<div class="loader ' + (cls || '') + '" role="status" aria-live="polite"><div class="ldots"><i></i><i></i><i></i><i></i></div>' + CUP +
      (msg ? '<p>' + esc(msg) + '</p>' : '') + '</div>';
  }
  function fullLoad(msg) { return '<div class="fullload">' + loader(msg, 'big') + '</div>'; }
  function poweredBy() {
    return BRAND.poweredBy ? '<footer class="powered">Powered by <b>' + esc(BRAND.poweredBy) + '</b></footer>' : '';
  }
  async function withBusy(msg, fn) {
    S.busy = msg; render();
    try { return await fn(); }
    finally { S.busy = ''; render(); }
  }

  /* ---- placeholder art for items without a photo ---- */
  var ART = {
    chai: '<path d="M24 52h40c0 15-9 25-20 25S24 67 24 52z"/><path d="M64 56c10-3 13 8 4 11"/><path d="M17 83c18 5 48 5 66 0"/>' +
      '<path d="M36 44c-4-6 4-9 0-16"/><path d="M46 44c-4-6 4-9 0-16"/><path d="M56 44c-4-6 4-9 0-16"/><path d="M74 30c-9 0-13 5-13 12 9 0 13-5 13-12z"/>',
    coffee: '<path d="M28 30h44a2 2 0 0 1 2 2v5H26v-5a2 2 0 0 1 2-2z"/><path d="M31 37l5 42h28l5-42"/><path d="M34 54h32"/><path d="M35 66h30"/>' +
      '<path d="M40 22c-3-5 3-7 0-12"/><path d="M50 22c-3-5 3-7 0-12"/><path d="M60 22c-3-5 3-7 0-12"/>',
    snack: '<path d="M50 24L83 77H17z"/><path d="M36 54c9 5 19 5 28 0"/><path d="M28 67c14 6 30 6 44 0"/><path d="M50 24l0 12"/>',
    deal: '<path d="M20 52L52 20h28v28L48 80z"/><circle cx="66" cy="34" r="4"/><path d="M40 62l22-22"/><circle cx="42" cy="44" r="2.6"/><circle cx="60" cy="62" r="2.6"/>',
    dessert: '<path d="M30 60h40l-6 22H36z"/><path d="M42 60l2 22M50 60v22M58 60l-2 22"/><path d="M26 60c-3-10 5-15 10-17c2-12 26-12 28 0c5 2 13 7 10 17z"/><circle cx="50" cy="26" r="4.5"/>'
  };
  function kindOf(i) {
    if (i.isDeal) return 'deal';
    var t = (String(i.category || '') + ' ' + String(i.name || '')).toLowerCase();
    if (/dessert|cake|brownie|sweet|ice cream|kulfi|pastry|donut/.test(t)) return 'dessert';
    if (/coffee|latte|espresso|cappuccino|mocha|americano|frappe|cold/.test(t)) return 'coffee';
    if (/snack|samosa|roll|fries|sandwich|burger|pizza|nugget|wrap|paratha|pakora|bite/.test(t)) return 'snack';
    return 'chai';
  }
  function picInner(i, sz) {
    if (i.img) return '<img src="' + esc(i.img) + '" alt="" loading="lazy" decoding="async">';
    return '<div class="ph"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ART[kindOf(i)] + '</svg></div>';
  }

  function customerView() {
    if (S.view === 'track' && S.activeId) return demoBar() + trackView();
    var h = demoBar() + '<div class="wrap">';
    var pill = S.qrTable ? '<span class="pill">' + tr('table') + ' ' + esc(S.qrTable) + '</span>'
      : (qrT === 'takeaway' ? '<span class="pill">' + tr('takeaway') + '</span>' : '<span></span>');
    h += '<header class="brandhero"><img src="logo-banner.jpg" alt="' + esc(S.settings.name || DEF.name) + '" width="1048" height="585">' +
      '<div class="hero-over">' + pill + '<button class="lang" data-act="lang">' + tr('lang') + '</button></div>' +
      '<div class="slogan">' + esc(S.lang === 'ur' ? BRAND.sloganUr : BRAND.slogan) + '</div></header>' +
      '<p class="lead">' + tr('tagline') + '</p>';

    if (S.dbErr) h += '<div class="live-err">' + tr('noData') + '</div>';
    if (S.settings.accepting === false) h += '<div class="notice">' + tr('paused') + '</div>';
    if (S.activeId && S.active && !finished(S.active)) {
      h += '<button class="banner" data-act="track"><span>' + tr('orderWord') + ' #' + esc(S.active.code) + ' · ' + tr('s_' + S.active.status) +
        '</span><small>' + tr('tapTrack') + '</small></button>';
    }

    var all = sortedMenu(), q = S.search.trim().toLowerCase();
    var list = q ? all.filter(function (i) {
      return (String(i.name) + ' ' + String(i.nameUr || '') + ' ' + String(i.desc || '') + ' ' + String(i.category || '')).toLowerCase().indexOf(q) >= 0;
    }) : all;
    if (!all.length) {
      h += S.menuLoaded ? '<div class="center">' + tr('emptyMenu') + '</div>' : fullLoad();
    } else {
      var gs = groups(all);
      h += '<div class="searchbox"><input id="q_search" type="search" data-bind="search" data-rerender="1" value="' + esc(S.search) + '" placeholder="' + esc(tr('search')) + '" autocomplete="off" enterkeyhint="search"></div>';
      h += '<nav class="cats" data-keep="cats"><button class="chip ' + (S.cat === 'all' ? 'on' : '') + '" data-act="cat" data-v="all">' + tr('all') + '</button>';
      gs.forEach(function (g) {
        h += '<button class="chip ' + (S.cat === g.cat ? 'on' : '') + '" data-act="cat" data-v="' + esc(g.cat) + '">' + esc(catLabel(g)) + '</button>';
      });
      h += '</nav>';
      h += dealsSection(q);
      var shown = 0;
      groups(list).forEach(function (g) {
        if (S.cat !== 'all' && S.cat !== g.cat) return;
        shown++;
        h += '<section class="group"><h2>' + esc(catLabel(g)) + '</h2>';
        g.items.forEach(function (i) { h += itemRow(i); });
        h += '</section>';
      });
      if (!shown) h += '<div class="center">' + tr('noMatch') + '</div>';
    }
    h += poweredBy() + '</div>';
    var n = cartCount();
    if (n && !S.sheet) {
      h += '<button class="cartbar" data-act="openSheet"><span class="cnt">' + n + '</span><span class="grow">' + tr('viewOrder') +
        '</span><span>' + money(cartTotal()) + '</span></button>';
    }
    if (S.sheet) h += sheetView();
    return h;
  }

  function dealCard(i) {
    var q = S.cart[i.id] || 0;
    var ctl = q ? stepper(i.id, q) : '<button class="add" data-act="inc" data-id="' + esc(i.id) + '" aria-label="+">+</button>';
    return '<article class="deal"><div class="dpic">' + picInner(i) + '<span class="ribbon">' + tr('dealTag') + '</span>' +
      (hasDisc(i) ? '<span class="dbadge">' + esc(discBadge(i)) + '</span>' : '') + '</div>' +
      '<div class="dbody"><h3>' + esc(itemName(i)) + '</h3>' + (i.desc ? '<p class="desc">' + esc(i.desc) + '</p>' : '') +
      '<div class="dfoot"><div class="pricerow">' + priceHtml(i) + '</div>' + ctl + '</div></div></article>';
  }
  // Deals row at the top of the customer menu (hidden while searching or filtering by category).
  function dealsSection(q) {
    var ds = dealItems();
    if (!ds.length || q || S.cat !== 'all') return '';
    return '<section class="deals"><h2>' + tr('deals') + '</h2><div class="dealrow" data-keep="deals">' + ds.map(dealCard).join('') + '</div></section>';
  }

  function itemRow(i) {
    var q = S.cart[i.id] || 0, sold = i.available === false;
    var ctl = '';
    if (!sold) ctl = q ? stepper(i.id, q) : '<button class="add" data-act="inc" data-id="' + esc(i.id) + '" aria-label="+">+</button>';
    return '<article class="item' + (sold ? ' sold' : '') + '"><div class="info"><h3>' + esc(itemName(i)) + '</h3>' +
      (i.desc ? '<p class="desc">' + esc(i.desc) + '</p>' : '') + '<div class="pricerow">' + priceHtml(i) + '</div>' +
      (sold ? '<span class="sold-tag">' + tr('soldOut') + '</span>' : '') + '</div>' +
      '<div class="pic">' + picInner(i) + (hasDisc(i) && !sold ? '<span class="dbadge">' + esc(discBadge(i)) + '</span>' : '') + (ctl ? '<div class="picctl">' + ctl + '</div>' : '') + '</div></article>';
  }
  function stepper(id, q) {
    return '<div class="step"><button data-act="dec" data-id="' + esc(id) + '" aria-label="-">−</button><b>' + q +
      '</b><button data-act="inc" data-id="' + esc(id) + '" aria-label="+">+</button></div>';
  }

  function sheetView() {
    var f = S.form, lines = cartLines();
    var h = '<div class="backdrop" data-act="closeSheet"></div><section class="sheet" data-keep="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' +
      '<h2>' + tr('yourOrder') + '</h2>';
    lines.forEach(function (l) {
      h += '<div class="line"><span class="nm">' + esc(itemName(l.item)) + '</span>' + stepper(l.item.id, l.qty) +
        '<span class="lt">' + money(effPrice(l.item) * l.qty) + '</span></div>';
    });
    h += '<div class="seg"><button class="' + (f.type === 'dinein' ? 'on' : '') + '" data-act="type" data-v="dinein">' + tr('dinein') + '</button>' +
      '<button class="' + (f.type === 'takeaway' ? 'on' : '') + '" data-act="type" data-v="takeaway">' + tr('takeaway') + '</button></div>';
    if (f.type === 'dinein') {
      h += '<label class="field"><span>' + tr('tableNo') + '</span><input id="f_table" data-bind="form.table" value="' + esc(f.table) + '" maxlength="20" inputmode="text" autocomplete="off"></label>';
    }
    h += '<label class="field"><span>' + tr('yourName') + (f.type === 'dinein' ? ' ' + tr('optional') : '') + '</span><input id="f_name" data-bind="form.name" value="' + esc(f.name) + '" maxlength="40" autocomplete="given-name"></label>';
    h += '<label class="field"><span>' + tr('note') + ' ' + tr('optional') + '</span><textarea id="f_note" data-bind="form.note" maxlength="200" placeholder="' + esc(tr('notePh')) + '">' + esc(f.note) + '</textarea></label>';
    h += '<div class="total-row"><span>' + tr('total') + '</span><span class="price">' + money(cartTotal()) + '</span></div>';
    h += '<p class="hint">' + tr('payNote') + '</p>';
    h += '<button class="btn primary block" data-act="place"' + (S.sending || S.settings.accepting === false ? ' disabled' : '') + '>' +
      (S.sending ? tr('sending') : tr('place')) + '</button></section>';
    return h;
  }

  function trackView() {
    var o = S.active, h = '<div class="wrap"><div class="hero-bar tbar"><span class="brandinline">' + mark(28) + '<b>' + esc(cafeName()) + '</b></span><button class="lang" data-act="lang">' + tr('lang') + '</button></div>';
    if (!o) {
      return h + fullLoad(tr('loading')) + '<button class="btn ghost block" data-act="back">' + tr('back') + '</button></div>';
    }
    var st = o.status, idx = { new: 0, preparing: 1, ready: 2, done: 3 }[st];
    h += '<div class="track"><div class="label">' + tr('orderNo') + '</div><div class="code">#' + esc(o.code) + '</div>';
    if (st !== 'cancelled') {
      h += '<div class="steps">';
      ['new', 'preparing', 'ready'].forEach(function (k, n) {
        var cls = idx > n ? 'done' : (idx === n ? 'now' : '');
        h += '<div class="stp ' + cls + '"><i>' + (idx > n ? '✓' : n + 1) + '</i>' + tr('s_' + k) + '</div>';
      });
      h += '</div>';
    }
    var msg, cls2 = 'wait';
    if (st === 'new') msg = tr('m_new');
    else if (st === 'preparing') msg = tr('m_preparing');
    else if (st === 'ready') { msg = o.type === 'takeaway' ? tr('m_ready_take') : tr('m_ready_dine'); cls2 = 'ready'; }
    else if (st === 'done') msg = tr('m_done');
    else { msg = tr('m_cancel'); cls2 = 'cancel'; }
    h += '<div class="status-msg ' + cls2 + '">' + msg + '</div></div>';

    h += '<div class="summary">';
    (o.items || []).forEach(function (i) {
      h += '<div class="line"><span class="nm">' + esc(i.qty) + ' × ' + esc(i.name) + '</span><span class="lt">' + money(i.price * i.qty) + '</span></div>';
    });
    h += '<div class="line"><span class="nm">' + tr('total') + '</span><span class="lt">' + money(o.total) + '</span></div></div>';
    if (st !== 'done' && st !== 'cancelled') h += '<p class="hint" style="text-align:center">' + tr('payNote') + '</p>';
    h += finished(o)
      ? '<button class="btn primary block" data-act="newOrder">' + tr('newOrder') + '</button>'
      : '<button class="btn ghost block" data-act="back">' + tr('orderMore') + '</button>';
    return h + poweredBy() + '</div>';
  }

  /* ------------------------------ staff views ------------------------------ */
  function isOwner() { return !!(S.user && S.user.role === 'owner'); }

  function loginView() {
    var demo = '';
    if (DB.mode === 'demo' && DB.demoAccounts) {
      demo = '<div class="demohint"><b>Demo logins</b>' + DB.demoAccounts.map(function (a) {
        return '<span>' + esc(a[0]) + ': <code>' + esc(a[1]) + '</code> / <code>' + esc(a[2]) + '</code></span>';
      }).join('') + '</div>';
    }
    return demoBar() + '<div class="login"><div class="loginbrand">' + mark(54) + '<h1>' + esc(cafeName()) + '</h1></div><p class="muted">Staff sign in</p>' +
      '<label class="field"><span>Username or email</span><input id="l_email" type="text" autocapitalize="none" autocorrect="off" autocomplete="username" data-bind="loginEmail" value="' + esc(S.loginEmail) + '" data-keyenter="login"></label>' +
      '<label class="field"><span>Password</span><input id="l_pw" type="password" autocomplete="current-password" data-keyenter="login"></label>' +
      '<button class="btn primary block" data-act="login"' + (S.loginBusy ? ' disabled' : '') + '>' + (S.loginBusy ? 'Signing in…' : 'Sign in') + '</button>' +
      (S.loginErr ? '<p class="err">' + esc(S.loginErr) + '</p>' : '') + demo + poweredBy() + '</div>';
  }

  function noAccessView() {
    return demoBar() + '<div class="login"><div class="loginbrand">' + mark(54) + '<h1>' + esc(cafeName()) + '</h1></div>' +
      '<div class="live-err">' + (S.user.disabled ? 'This account has been switched off by the owner.' : 'This account is not a staff account. Ask the owner to add you.') + '</div>' +
      '<button class="btn primary block" data-act="logout">Sign out</button>' + poweredBy() + '</div>';
  }

  function ago(ms) {
    var m = Math.floor((Date.now() - ms) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  }
  function byStatus(st) {
    return S.orders.filter(function (o) { return o.status === st; }).sort(function (a, b) { return a.createdAt - b.createdAt; });
  }
  function doneList() {
    return S.orders.filter(function (o) { return o.status === 'done' || o.status === 'cancelled'; }).sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function tabsFor() {
    return isOwner()
      ? [['orders', 'Orders'], ['pos', 'New order'], ['menu', 'Menu'], ['deals', 'Deals'], ['reports', 'Reports'], ['staff', 'Staff'], ['attendance', 'Attendance'], ['payroll', 'Payroll'], ['qr', 'QR codes'], ['settings', 'Settings']]
      : [['orders', 'Orders'], ['pos', 'New order'], ['menu', 'Menu'], ['mine', 'My sales'], ['attendance', 'Attendance'], ['mypay', 'My pay']];
  }

  function counterView() {
    if (!S.authReady) return demoBar() + fullLoad();
    if (!S.user) return loginView();
    if (!S.user.role) return noAccessView();
    var tabs = tabsFor();
    if (!tabs.some(function (t) { return t[0] === S.tab; })) S.tab = 'orders';
    var nNew = byStatus('new').length;
    var h = demoBar() + '<div class="cband"><div class="cwrap chead">' + mark(38) + '<h1><small>' + (isOwner() ? 'Admin' : 'Counter') + '</small>' + esc(S.settings.name || DEF.name) + '</h1><span class="sp"></span>' +
      '<span class="whoami">' + esc(S.user.name || S.user.email) + (String(S.user.name).toLowerCase() === 'owner' ? '' : '<small>' + (isOwner() ? 'Owner' : 'Salesman') + '</small>') + '</span>' +
      '<button class="btn sm ' + (S.sound ? 'dark' : 'ghost') + '" data-act="sound">Sound ' + (S.sound ? 'on' : 'off') + '</button>' +
      '<button class="btn sm ghost" data-act="logout">Sign out</button></div></div><div class="cwrap">';
    h += '<div class="tabs" data-keep="tabs">' + tabs.map(function (t) {
      return '<button class="tab ' + (S.tab === t[0] ? 'on' : '') + '" data-act="tab" data-v="' + t[0] + '">' + t[1] +
        (t[0] === 'orders' && nNew ? '<span class="badge">' + nNew + '</span>' : '') +
        (t[0] === 'attendance' && isOwner() && pendingLeaves() ? '<span class="badge">' + pendingLeaves() + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    if (S.tab === 'orders') h += ordersTab();
    else if (S.tab === 'pos') h += posTab();
    else if (S.tab === 'menu') h += menuTab();
    else if (S.tab === 'deals') h += dealsTab();
    else if (S.tab === 'mine') h += mineTab();
    else if (S.tab === 'reports') h += reportsTab();
    else if (S.tab === 'staff') h += staffTab();
    else if (S.tab === 'attendance') h += attendanceTab();
    else if (S.tab === 'payroll') h += payrollTab();
    else if (S.tab === 'mypay') h += myPayTab();
    else if (S.tab === 'qr') h += qrTab();
    else h += settingsTab();
    h += poweredBy() + '</div>';
    if (S.modal) h += modalView();
    if (S.slip) h += slipView();
    return h;
  }

  function nOrders(n) { return n + (n === 1 ? ' order' : ' orders'); }
  function validOrders(list) { return list.filter(function (o) { return o.status !== 'cancelled'; }); }
  function sumTotal(list) { return list.reduce(function (s, o) { return s + (Number(o.total) || 0); }, 0); }

  function ordersTab() {
    if (S.ordersErr) {
      return '<div class="live-err">' + (String(S.ordersErr.code || '').indexOf('permission') >= 0
        ? 'This account is not allowed to see orders. Ask the owner to check the staff list and the rules.'
        : esc(errText(S.ordersErr))) + '</div>';
    }
    if (!S.ordersLoaded) return fullLoad();
    var valid = validOrders(S.orders);
    var cols = [['new', 'New'], ['preparing', 'Preparing'], ['ready', 'Ready'], ['done', 'Done today']];
    var h = '<div class="stats">';
    if (isOwner()) h += '<span>Today: <b>' + valid.length + '</b> orders</span><span>Sales: <b>' + money(sumTotal(valid)) + '</b></span>';
    else {
      var mine = valid.filter(function (o) { return o.soldBy === S.user.uid; });
      h += '<span>Your orders today: <b>' + mine.length + '</b></span><span>Your sales: <b>' + money(sumTotal(mine)) + '</b></span>';
    }
    h += '</div><div class="colchips">' + cols.map(function (c) {
      var n = c[0] === 'done' ? doneList().length : byStatus(c[0]).length;
      return '<button class="chip ' + (S.col === c[0] ? 'on' : '') + '" data-act="col" data-v="' + c[0] + '">' + c[1] + ' (' + n + ')</button>';
    }).join('') + '</div><div class="board">';
    cols.forEach(function (c) {
      var list = c[0] === 'done' ? doneList() : byStatus(c[0]);
      h += '<section class="col c-' + c[0] + (S.col === c[0] ? ' show' : '') + '"><h2><span class="dot"></span>' + c[1] + ' · ' + list.length + '</h2>';
      if (!list.length) h += '<div class="empty">' + (c[0] === 'new' ? 'Waiting for orders…' : 'Nothing here') + '</div>';
      list.forEach(function (o) { h += orderCard(o); });
      h += '</section>';
    });
    return h + '</div>';
  }

  function orderCard(o) {
    var mins = Math.floor((Date.now() - o.createdAt) / 60000);
    var late = (o.status === 'new' || o.status === 'preparing') && mins >= 10;
    var h = '<article class="ocard ' + esc(o.status) + (S.fresh.has(o.id) && o.status === 'new' ? ' fresh' : '') + '">' +
      '<div class="ohead"><span class="ocode">#' + esc(o.code) + '</span><span class="age' + (late ? ' late' : '') + '">' +
      new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + ago(o.createdAt) + '</span></div>' +
      '<div class="otype"><span class="tag' + (o.type === 'takeaway' ? ' take' : '') + '">' + (o.type === 'takeaway' ? 'Takeaway' : 'Table ' + esc(o.table)) + '</span>' +
      (o.customerName ? '<span class="tag">' + esc(o.customerName) + '</span>' : '') +
      (o.soldByName ? '<span class="tag by">' + esc(o.soldByName) + '</span>' : '') + '</div>';
    if (o.status === 'done' || o.status === 'cancelled') {
      h += '<ul class="oitems">' + (o.items || []).map(function (i) { return '<li style="font-size:15px"><b>' + esc(i.qty) + '×</b> ' + esc(i.name) + '</li>'; }).join('') + '</ul>' +
        '<div class="otot"><span>' + (o.status === 'cancelled' ? 'Cancelled' : 'Completed') + '</span><span>' + money(o.total) + '</span></div>';
      if (isOwner()) {
        h += '<div class="oact"><button class="btn ghost sm" data-act="status" data-id="' + esc(o.id) + '" data-to="' + (o.status === 'cancelled' ? 'new' : 'ready') + '">' + (o.status === 'cancelled' ? 'Restore' : 'Undo') + '</button></div>';
      }
      return h + '</article>';
    }
    h += '<ul class="oitems">' + (o.items || []).map(function (i) { return '<li><b>' + esc(i.qty) + '×</b> ' + esc(i.name) + '</li>'; }).join('') + '</ul>';
    if (o.note) h += '<div class="onote">Note: ' + esc(o.note) + '</div>';
    h += '<div class="otot"><span>Pay at counter</span><span>' + money(o.total) + '</span></div><div class="oact">';
    var cKey = 'cancel:' + o.id, armed = S.confirm === cKey;
    if (o.status === 'new') h += '<button class="btn primary" data-act="status" data-id="' + esc(o.id) + '" data-to="preparing">Start preparing</button>';
    else if (o.status === 'preparing') h += '<button class="btn primary" data-act="status" data-id="' + esc(o.id) + '" data-to="ready">Mark ready</button>';
    else h += '<button class="btn ok" data-act="status" data-id="' + esc(o.id) + '" data-to="done">' + (o.type === 'takeaway' ? 'Collected' : 'Served') + '</button>';
    if (o.status !== 'ready') h += '<button class="btn danger" data-act="cancelOrder" data-id="' + esc(o.id) + '">' + (armed ? 'Tap again' : 'Cancel') + '</button>';
    return h + '</div></article>';
  }

  /* ---- New order taken at the counter ---- */
  function posLines() {
    var out = [];
    allItems().forEach(function (i) {
      var q = S.pos.cart[i.id];
      if (q > 0 && i.available !== false) out.push({ item: i, qty: q });
    });
    return out;
  }
  function posTotal() { return posLines().reduce(function (s, l) { return s + effPrice(l.item) * l.qty; }, 0); }
  function posCount() { return posLines().reduce(function (s, l) { return s + l.qty; }, 0); }

  function posTab() {
    var list = dealItems().concat(sortedMenu().filter(function (i) { return i.available !== false; }));
    if (!S.menuLoaded) return fullLoad();
    if (!list.length) return '<div class="empty">The menu is empty. Ask the owner to add items.</div>';
    var gs = groups(list), p = S.pos;
    var h = '<div class="poswrap"><div class="poslist"><nav class="cats poscats" data-keep="poscats"><button class="chip ' + (S.posCat === 'all' ? 'on' : '') + '" data-act="posCat" data-v="all">All</button>';
    gs.forEach(function (g) { h += '<button class="chip ' + (S.posCat === g.cat ? 'on' : '') + '" data-act="posCat" data-v="' + esc(g.cat) + '">' + esc(g.cat) + '</button>'; });
    h += '</nav><div class="posgrid">';
    gs.forEach(function (g) {
      if (S.posCat !== 'all' && S.posCat !== g.cat) return;
      g.items.forEach(function (i) {
        var q = p.cart[i.id] || 0;
        h += '<div class="pcard' + (q ? ' has' : '') + '"><div class="pthumb">' + picInner(i) + '</div><div class="pinfo"><b>' + esc(i.name) + '</b><span class="pp">' + priceHtml(i) + '</span></div>' +
          (q ? '<div class="step"><button data-act="posDec" data-id="' + esc(i.id) + '" aria-label="-">−</button><b>' + q + '</b><button data-act="posInc" data-id="' + esc(i.id) + '" aria-label="+">+</button></div>'
            : '<button class="add" data-act="posInc" data-id="' + esc(i.id) + '" aria-label="+">+</button>') + '</div>';
      });
    });
    h += '</div></div><aside class="possum"><h2>Current order</h2>';
    var lines = posLines();
    if (!lines.length) h += '<p class="hint">Tap + on an item to start an order.</p>';
    lines.forEach(function (l) {
      h += '<div class="line"><span class="nm">' + esc(l.item.name) + '</span><span class="lt">' + l.qty + ' × ' + effPrice(l.item).toLocaleString('en-US') + '</span></div>';
    });
    h += '<div class="seg"><button class="' + (p.type === 'dinein' ? 'on' : '') + '" data-act="posType" data-v="dinein">Dine-in</button>' +
      '<button class="' + (p.type === 'takeaway' ? 'on' : '') + '" data-act="posType" data-v="takeaway">Takeaway</button></div>';
    if (p.type === 'dinein') h += '<label class="field"><span>Table number</span><input id="p_table" data-bind="pos.table" value="' + esc(p.table) + '" maxlength="20" autocomplete="off"></label>';
    h += '<label class="field"><span>Customer name (optional)</span><input id="p_name" data-bind="pos.name" value="' + esc(p.name) + '" maxlength="40" autocomplete="off"></label>' +
      '<label class="field"><span>Note (optional)</span><input id="p_note" data-bind="pos.note" value="' + esc(p.note) + '" maxlength="200" autocomplete="off"></label>' +
      '<div class="total-row"><span>Total</span><span class="price">' + money(posTotal()) + '</span></div>' +
      '<button class="btn primary block" data-act="placePos"' + (lines.length ? '' : ' disabled') + '>Place order (' + posCount() + ')</button>' +
      '<p class="hint" style="margin-top:8px">The sale is recorded under <b>' + esc(S.user.name) + '</b>.</p></aside></div>';
    return h;
  }

  /* ---- Salesman: own sales today ---- */
  function mineTab() {
    if (!S.ordersLoaded) return fullLoad();
    var mine = S.orders.filter(function (o) { return o.soldBy === S.user.uid; });
    var valid = validOrders(mine);
    var h = '<div class="cards"><div class="card"><small>My orders today</small><b>' + valid.length + '</b></div>' +
      '<div class="card"><small>My sales today</small><b>' + money(sumTotal(valid)) + '</b></div></div>';
    if (!mine.length) return h + '<div class="empty">No sales yet today. Orders you start or place will show here.</div>';
    h += '<div class="panel" style="max-width:none;margin-top:12px">';
    mine.sort(function (a, b) { return b.createdAt - a.createdAt; }).forEach(function (o) {
      h += '<div class="mrow"><div class="info"><b>#' + esc(o.code) + ' · ' + (o.type === 'takeaway' ? 'Takeaway' : 'Table ' + esc(o.table)) + '</b><small>' +
        new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + esc(o.status) + '</small></div><b>' + money(o.total) + '</b></div>';
    });
    return h + '</div>';
  }

  /* ---- Menu ---- */
  function menuTab() {
    var own = isOwner();
    var h = '<div class="toolbar">';
    if (own) h += '<button class="btn primary" data-act="newItem">+ Add item</button>';
    if (own && !S.menu.length) h += '<button class="btn" data-act="seed">Load sample menu</button>';
    h += '</div><p class="hint">Use the switch to mark an item sold out or available again.' + (own ? ' Tap Edit to change price, name or photo.' : '') + '</p>';
    if (!S.menuLoaded) return h + fullLoad();
    groups(sortedMenu()).forEach(function (g) {
      h += '<h2 style="margin:18px 0 0;font-family:var(--display)">' + esc(g.cat) + '</h2>';
      g.items.forEach(function (i) {
        h += '<div class="mrow' + (i.available === false ? ' off' : '') + '"><div class="mthumb">' + picInner(i) + '</div><div class="info"><b>' + esc(i.name) + '</b><small>' + priceHtml(i) +
          (i.nameUr ? ' · ' + esc(i.nameUr) : '') + '</small></div>' +
          '<label class="switch" title="Available"><input type="checkbox" data-change="avail" data-id="' + esc(i.id) + '"' + (i.available === false ? '' : ' checked') + '></label>' +
          (own ? '<button class="btn sm" data-act="editItem" data-id="' + esc(i.id) + '">Edit</button>' : '') + '</div>';
      });
    });
    if (!S.menu.length) h += '<div class="empty" style="margin-top:12px">The menu is empty.' + (own ? ' Add items or load the sample menu.' : '') + '</div>';
    return h;
  }

  function dealsTab() {
    var h = '<div class="toolbar"><button class="btn primary" data-act="newDeal">+ Add deal</button></div>' +
      '<p class="hint">Deals show at the top of the customer menu with their picture. Add a discount if you like: the old price is struck through and the new price shows next to it. Use the switch to hide a deal.</p>';
    if (!S.dealsLoaded) return h + fullLoad();
    var list = dealItems(true);
    if (!list.length) return h + '<div class="empty" style="margin-top:12px">No deals yet. Tap “+ Add deal”.</div>';
    list.forEach(function (i) {
      var live = dealLive({ active: i.active, until: i.until });
      var expired = i.active !== false && !live;
      h += '<div class="mrow' + (live ? '' : ' off') + '"><div class="mthumb">' + picInner(i) + '</div><div class="info"><b>' + esc(i.name) + '</b><small>' + priceHtml(i) +
        (i.until ? ' · ' + (expired ? 'Ended ' : 'Until ') + esc(i.until) : '') + '</small></div>' +
        '<label class="switch" title="Show this deal"><input type="checkbox" data-change="dealActive" data-id="' + esc(i.rawId) + '"' + (i.active === false ? '' : ' checked') + '></label>' +
        '<button class="btn sm" data-act="editDeal" data-id="' + esc(i.rawId) + '">Edit</button></div>';
    });
    return h;
  }

  // Optional discount: a number plus % or Rs. Empty = no discount.
  function readDiscount(d, price) {
    var raw = String(d.discount == null ? '' : d.discount).trim(), dv = raw === '' ? 0 : Number(raw);
    var type = d.discountType === 'amt' ? 'amt' : 'pct';
    if (!(dv >= 0)) return { err: 'Enter a valid discount' };
    if (dv > 0 && type === 'pct' && dv >= 100) return { err: 'Percent discount must be below 100' };
    if (dv > 0 && type === 'amt' && dv >= price) return { err: 'Discount must be less than the price' };
    return { discount: dv, discountType: type };
  }
  function discountFields(d) {
    var pr = Number(d.price) || 0, type = d.discountType === 'amt' ? 'amt' : 'pct';
    var chk = readDiscount(d, pr), dv = Number(d.discount) || 0, note = '';
    if (dv > 0 && pr > 0) note = chk.err ? '<span class="bad">' + esc(chk.err) + '</span>'
      : 'Customer pays <b>' + money(effPrice({ price: pr, discount: dv, discountType: type })) + '</b> <s>' + money(pr) + '</s>';
    return '<div class="discrow"><label class="field"><span>Discount (optional)</span><input id="m_disc" type="number" inputmode="decimal" min="0" placeholder="0" data-bind="modal.data.discount" data-rerender="1" value="' + esc(d.discount) + '"></label>' +
      '<div class="seg mini"><button class="' + (type === 'pct' ? 'on' : '') + '" data-act="discType" data-v="pct">%</button><button class="' + (type === 'amt' ? 'on' : '') + '" data-act="discType" data-v="amt">Rs</button></div></div>' +
      '<p class="discnote">' + (note || 'Leave empty for no discount.') + '</p>';
  }

  function modalView() {
    if (S.modal.kind === 'deal') return dealModalView();
    if (S.modal.kind === 'pay') return payModalView();
    var m = S.modal, d = m.data;
    var cats = groups(sortedMenu()).map(function (g) { return '<option value="' + esc(g.cat) + '">'; }).join('');
    var armed = S.confirm === 'del:' + m.id;
    var prev = { img: d.img, name: d.name, category: d.category };
    return '<div class="modal-bg"><div class="modal" data-keep="modal"><h2>' + (m.id ? 'Edit item' : 'New item') + '</h2>' +
      '<div class="photorow"><div class="photo">' + picInner(prev) + '</div><div class="photoctl"><label class="btn sm photobtn">' + (d.img ? 'Change photo' : 'Add photo') +
      '<input type="file" accept="image/*" data-change="photo" hidden></label>' + (d.img ? '<button class="btn sm danger" data-act="photoRemove">Remove</button>' : '') +
      '<small>Square photos look best. Big pictures are shrunk automatically.</small></div></div>' +
      '<label class="field"><span>Name</span><input id="m_name" data-bind="modal.data.name" value="' + esc(d.name) + '" maxlength="60"></label>' +
      '<div class="row2"><label class="field"><span>Name in Urdu (optional)</span><input id="m_nameUr" dir="rtl" data-bind="modal.data.nameUr" value="' + esc(d.nameUr) + '" maxlength="60"></label>' +
      '<label class="field"><span>Price</span><input id="m_price" type="number" inputmode="decimal" min="0" data-bind="modal.data.price" data-rerender="1" value="' + esc(d.price) + '"></label></div>' +
      discountFields(d) +
      '<div class="row2"><label class="field"><span>Category</span><input id="m_cat" list="catlist" data-bind="modal.data.category" value="' + esc(d.category) + '" maxlength="40"><datalist id="catlist">' + cats + '</datalist></label>' +
      '<label class="field"><span>Category in Urdu (optional)</span><input id="m_catUr" dir="rtl" data-bind="modal.data.categoryUr" value="' + esc(d.categoryUr) + '" maxlength="40"></label></div>' +
      '<label class="field"><span>Short description (optional)</span><input id="m_desc" data-bind="modal.data.desc" value="' + esc(d.desc) + '" maxlength="120"></label>' +
      '<div class="btnrow"><button class="btn primary" data-act="saveItem">Save</button><button class="btn ghost" data-act="closeModal">Close</button>' +
      (m.id ? '<button class="btn danger" data-act="delItem" style="flex:0 0 auto">' + (armed ? 'Tap again' : 'Delete') + '</button>' : '') + '</div></div></div>';
  }

  function dealModalView() {
    var m = S.modal, d = m.data, armed = S.confirm === 'del:' + m.id;
    var prev = { img: d.img, name: d.name, category: 'Deals', isDeal: true };
    return '<div class="modal-bg"><div class="modal" data-keep="modal"><h2>' + (m.id ? 'Edit deal' : 'New deal') + '</h2>' +
      '<div class="photorow wide"><div class="photo wide">' + picInner(prev) + '</div><div class="photoctl"><label class="btn sm photobtn">' + (d.img ? 'Change picture' : 'Add picture') +
      '<input type="file" accept="image/*" data-change="photo" hidden></label>' + (d.img ? '<button class="btn sm danger" data-act="photoRemove">Remove</button>' : '') +
      '<small>Wide pictures look best. Big pictures are shrunk automatically.</small></div></div>' +
      '<label class="field"><span>Deal name</span><input id="m_name" data-bind="modal.data.name" value="' + esc(d.name) + '" maxlength="60"></label>' +
      '<div class="row2"><label class="field"><span>Name in Urdu (optional)</span><input id="m_nameUr" dir="rtl" data-bind="modal.data.nameUr" value="' + esc(d.nameUr) + '" maxlength="60"></label>' +
      '<label class="field"><span>Deal price</span><input id="m_price" type="number" inputmode="decimal" min="0" data-bind="modal.data.price" data-rerender="1" value="' + esc(d.price) + '"></label></div>' +
      discountFields(d) +
      '<label class="field"><span>What is in the deal (optional)</span><input id="m_desc" data-bind="modal.data.desc" value="' + esc(d.desc) + '" maxlength="120"></label>' +
      '<label class="field"><span>Show until (optional)</span><input id="m_until" type="date" data-bind="modal.data.until" value="' + esc(d.until) + '"></label>' +
      '<div class="btnrow"><button class="btn primary" data-act="saveItem">Save</button><button class="btn ghost" data-act="closeModal">Close</button>' +
      (m.id ? '<button class="btn danger" data-act="delItem" style="flex:0 0 auto">' + (armed ? 'Tap again' : 'Delete') + '</button>' : '') + '</div></div></div>';
  }

  /* ---- Reports (owner) ---- */
  function bizDayStart(offset) {
    var d = new Date();
    if (d.getHours() < 4) d.setDate(d.getDate() - 1);
    d.setHours(4, 0, 0, 0);
    d.setDate(d.getDate() + (offset || 0));
    return d.getTime();
  }
  function repRange(key) {
    var r = S.rep;
    if (key === 'today') return [bizDayStart(0), bizDayStart(1)];
    if (key === 'yesterday') return [bizDayStart(-1), bizDayStart(0)];
    if (key === 'week') return [bizDayStart(-6), bizDayStart(1)];
    if (key === 'month') {
      var d = new Date(bizDayStart(0)); d.setDate(1); d.setHours(4, 0, 0, 0);
      var e = new Date(d); e.setMonth(e.getMonth() + 1);
      return [d.getTime(), e.getTime()];
    }
    var f = new Date((r.cFrom || '') + 'T04:00:00'), t = new Date((r.cTo || r.cFrom || '') + 'T04:00:00');
    if (isNaN(f) || isNaN(t) || t < f) return null;
    t.setDate(t.getDate() + 1);
    return [f.getTime(), t.getTime()];
  }
  function loadReport(key) {
    var r = S.rep;
    if (key) r.key = key;
    var rg = repRange(r.key);
    if (!rg) { toast('Choose the dates'); return; }
    r.from = rg[0]; r.to = rg[1]; r.loading = true; r.err = null;
    var tok = ++r.token;
    DB.getOrdersRange(r.from, r.to).then(function (list) {
      if (tok !== S.rep.token) return;
      r.orders = list; r.loading = false; r.loaded = true; render();
    }, function (e) {
      if (tok !== S.rep.token) return;
      r.loading = false; r.err = e; render();
    });
    render();
  }
  function dayKey(ms) {
    var d = new Date(ms - 4 * 3600e3);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function dayLabel(k) {
    var p = k.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function repStats(list) {
    var ok = validOrders(list), st = { total: sumTotal(ok), count: ok.length, cancelled: list.length - ok.length, staff: {}, days: {}, items: {}, dine: 0, take: 0 };
    ok.forEach(function (o) {
      var key = o.soldBy || 'none', nm = o.soldByName || 'Not assigned';
      var s = st.staff[key] || (st.staff[key] = { name: nm, count: 0, total: 0 });
      s.count++; s.total += Number(o.total) || 0;
      var dk = dayKey(o.createdAt), d = st.days[dk] || (st.days[dk] = { count: 0, total: 0 });
      d.count++; d.total += Number(o.total) || 0;
      if (o.type === 'takeaway') st.take++; else st.dine++;
      (o.items || []).forEach(function (i) {
        var x = st.items[i.name] || (st.items[i.name] = { qty: 0, total: 0 });
        x.qty += Number(i.qty) || 0; x.total += (Number(i.price) || 0) * (Number(i.qty) || 0);
      });
    });
    return st;
  }
  function bar(v, max) { return '<span class="bar"><i style="width:' + (max ? Math.max(2, Math.round(v / max * 100)) : 0) + '%"></i></span>'; }

  function reportsTab() {
    var r = S.rep;
    var keys = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'Last 7 days'], ['month', 'This month'], ['custom', 'Custom']];
    var h = '<div class="colchips repchips">' + keys.map(function (k) {
      return '<button class="chip ' + (r.key === k[0] ? 'on' : '') + '" data-act="rep" data-v="' + k[0] + '">' + k[1] + '</button>';
    }).join('') + '<button class="chip" data-act="repRefresh">↻ Refresh</button></div>';
    if (r.key === 'custom') {
      h += '<div class="panel repcustom"><label class="field"><span>From</span><input type="date" data-bind="rep.cFrom" value="' + esc(r.cFrom) + '"></label>' +
        '<label class="field"><span>To</span><input type="date" data-bind="rep.cTo" value="' + esc(r.cTo) + '"></label>' +
        '<button class="btn primary" data-act="repApply">Show</button></div>';
    }
    if (r.err) return h + '<div class="live-err">' + esc(errText(r.err)) + '</div>';
    if (r.loading || !r.loaded) return h + fullLoad();
    var st = repStats(r.orders);
    var rangeTxt = dayLabel(dayKey(r.from)) + (dayKey(r.to - 1) !== dayKey(r.from) ? ' – ' + dayLabel(dayKey(r.to - 1)) : '');
    h += '<p class="hint" style="margin:8px 0">' + esc(rangeTxt) + ' · cancelled orders are not counted</p>';
    h += '<div class="cards"><div class="card"><small>Total sales</small><b>' + money(st.total) + '</b></div>' +
      '<div class="card"><small>Orders</small><b>' + st.count + '</b></div>' +
      '<div class="card"><small>Average order</small><b>' + money(st.count ? Math.round(st.total / st.count) : 0) + '</b></div>' +
      '<div class="card"><small>Cancelled</small><b>' + st.cancelled + '</b></div></div>';
    if (!st.count) return h + '<div class="empty" style="margin-top:12px">No orders in this period.</div>';

    var staff = Object.keys(st.staff).map(function (k) { return st.staff[k]; }).sort(function (a, b) { return b.total - a.total; });
    var smax = staff.length ? staff[0].total : 0;
    h += '<section class="panel repsec"><h2>Sales by salesman</h2>';
    staff.forEach(function (s) {
      h += '<div class="rrow"><div class="rname"><b>' + esc(s.name) + '</b><small>' + nOrders(s.count) + '</small></div>' + bar(s.total, smax) + '<b class="ramt">' + money(s.total) + '</b></div>';
    });
    h += '</section>';

    var days = Object.keys(st.days).sort();
    if (days.length > 1) {
      var dmax = days.reduce(function (m, k) { return Math.max(m, st.days[k].total); }, 0);
      h += '<section class="panel repsec"><h2>Sales by day</h2>';
      days.forEach(function (k) {
        h += '<div class="rrow"><div class="rname"><b>' + esc(dayLabel(k)) + '</b><small>' + nOrders(st.days[k].count) + '</small></div>' + bar(st.days[k].total, dmax) + '<b class="ramt">' + money(st.days[k].total) + '</b></div>';
      });
      h += '</section>';
    }

    var items = Object.keys(st.items).map(function (k) { return { name: k, qty: st.items[k].qty, total: st.items[k].total }; })
      .sort(function (a, b) { return b.qty - a.qty; }).slice(0, 10);
    var imax = items.length ? items[0].qty : 0;
    h += '<section class="panel repsec"><h2>Best sellers</h2>';
    items.forEach(function (i) {
      h += '<div class="rrow"><div class="rname"><b>' + esc(i.name) + '</b><small>' + money(i.total) + '</small></div>' + bar(i.qty, imax) + '<b class="ramt">' + i.qty + ' sold</b></div>';
    });
    h += '</section><section class="panel repsec"><h2>Order type</h2><div class="rrow"><div class="rname"><b>Dine-in</b></div><b class="ramt">' + st.dine + '</b></div>' +
      '<div class="rrow"><div class="rname"><b>Takeaway</b></div><b class="ramt">' + st.take + '</b></div></section>';
    return h + '<button class="btn dark" style="margin-top:6px" data-act="csv">Download list (CSV)</button>';
  }

  function downloadCsv() {
    var rows = [['Date', 'Time', 'Order', 'Type', 'Table', 'Customer', 'Salesman', 'Status', 'Items', 'Total']];
    S.rep.orders.slice().sort(function (a, b) { return a.createdAt - b.createdAt; }).forEach(function (o) {
      var d = new Date(o.createdAt);
      rows.push([dayKey(o.createdAt), d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), o.code, o.type, o.table || '', o.customerName || '',
        o.soldByName || '', o.status, (o.items || []).map(function (i) { return i.qty + 'x ' + i.name; }).join('; '), o.total]);
    });
    var csv = '﻿' + rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'sales-' + dayKey(S.rep.from) + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }


  /* ---- Attendance: staff check in / out only inside the cafe (GPS) ---- */
  function geoCfg() {
    var g = S.settings && S.settings.geo;
    if (!g) return null;
    var lat = Number(g.lat), lng = Number(g.lng), r = Number(g.radius) || 100;
    if (!isFinite(lat) || !isFinite(lng) || (lat === 0 && lng === 0)) return null;
    return { lat: lat, lng: lng, radius: r, sample: !!g.sample };
  }
  function distM(lat1, lng1, lat2, lng2) {
    var R = 6371000, rad = Math.PI / 180, dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function fmtDist(m) { return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km'; }
  function fmtT(ms) { return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  function fmtDur(ms) {
    var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60);
    return h ? h + 'h ' + (m % 60) + 'm' : m + 'm';
  }
  function attMs(r) {
    var out = r.outAt || (r.day === dayKey(Date.now()) ? Date.now() : null);
    return out ? Math.max(0, out - r.inAt) : 0;
  }
  // The phone's GPS position. In the demo, "pretend I'm at the cafe" skips the real GPS.
  function getPos(g, real) {
    if (!real && DB.mode === 'demo' && S.att.fake && g) {
      return new Promise(function (res) { setTimeout(function () { res({ lat: g.lat + 0.0002, lng: g.lng + 0.0001, acc: 12 }); }, 700); });
    }
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) { reject(new Error('This phone or browser cannot share its location.')); return; }
      navigator.geolocation.getCurrentPosition(function (p) {
        resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy || 0 });
      }, function (e) {
        var m = 'Could not get your location. Turn on Location (GPS) and try again.';
        if (e && e.code === 1) m = 'Location is blocked. Allow location for this page in your phone or browser settings, then try again.';
        else if (e && e.code === 3) m = 'Finding your location took too long. Go near a window or outside and try again.';
        reject(new Error(m));
      }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    });
  }

  function lastDays(n) {
    var out = [];
    for (var i = 0; i < n; i++) out.push(dayKey(Date.now() - i * 86400000));
    return out;
  }
  function loadAttMine() {
    var a = S.att;
    if (!S.user) return;
    a.loading = true; a.err = null;
    var tok = ++a.token;
    DB.getAttendanceMine(S.user.uid, lastDays(14)).then(function (list) {
      if (tok !== S.att.token) return;
      a.mine = list; a.loading = false; a.loaded = true; render();
    }, function (e) {
      if (tok !== S.att.token) return;
      a.loading = false; a.loaded = true; a.err = e; render();
    });
    render();
  }
  async function markAttendance(kind) {
    var a = S.att, g = geoCfg(), u = S.user;
    a.msg = null;
    if (!g) { a.msg = { t: 'bad', x: 'The owner has not set the cafe location yet. Please tell the owner.' }; render(); return; }
    var pos;
    try { pos = await withBusy('Checking your location…', function () { return getPos(g); }); }
    catch (e) { a.msg = { t: 'bad', x: e.message || 'Could not get your location.' }; render(); return; }
    var dist = Math.round(distM(pos.lat, pos.lng, g.lat, g.lng));
    if (pos.acc > 150) {
      a.msg = { t: 'bad', x: 'The GPS signal is weak (about ' + Math.round(pos.acc) + ' m off). Go near a window or outside and try again.' }; render(); return;
    }
    if (dist > g.radius) {
      a.msg = { t: 'bad', x: 'You are about ' + fmtDist(dist) + ' away from the cafe. Attendance only works inside the cafe (within ' + g.radius + ' m).' }; render(); return;
    }
    var p = { uid: u.uid, name: u.name || u.email, day: dayKey(Date.now()), lat: pos.lat, lng: pos.lng, dist: dist, acc: Math.round(pos.acc) };
    try {
      await withBusy(kind === 'in' ? 'Checking in…' : 'Checking out…', function () { return kind === 'in' ? DB.checkIn(p) : DB.checkOut(p); });
      a.msg = { t: 'ok', x: (kind === 'in' ? 'Checked in at ' : 'Checked out at ') + fmtT(Date.now()) + '. Thank you!' };
    } catch (e) {
      var denied = e && String(e.code || '').indexOf('permission-denied') >= 0;
      a.msg = { t: 'bad', x: denied ? (kind === 'in' ? 'Could not check in. You may already have checked in today, or the cafe location is not set.'
        : 'Could not check out. You are not checked in today, or you already checked out.') : errText(e) };
    }
    loadAttMine();
  }

  function attMineTab() {
    var a = S.att, g = geoCfg(), today = dayKey(Date.now());
    var mine = a.mine.slice().sort(function (x, y) { return y.inAt - x.inAt; });
    var rec = mine.filter(function (r) { return r.day === today; })[0];
    var h = '<section class="panel attcard">';
    if (!a.loaded) return fullLoad();
    if (!rec) h += '<div class="attstate none"><span class="dot"></span><b>Not checked in</b></div><p class="atttime">Tap the button when you arrive at the cafe.</p>';
    else if (!rec.outAt) h += '<div class="attstate in"><span class="dot"></span><b>Checked in</b></div><p class="atttime">Since ' + fmtT(rec.inAt) + ' · working ' + fmtDur(Date.now() - rec.inAt) + '</p>';
    else h += '<div class="attstate out"><span class="dot"></span><b>Done for today</b></div><p class="atttime">' + fmtT(rec.inAt) + ' → ' + fmtT(rec.outAt) + ' · ' + fmtDur(rec.outAt - rec.inAt) + '</p>';
    if (a.msg) h += '<div class="attmsg ' + a.msg.t + '">' + esc(a.msg.x) + '</div>';
    if (!g) h += '<div class="notice" style="margin:10px 0">The owner has not set the cafe location yet, so attendance is not available.</div>';
    if (!rec) h += '<button class="btn primary block attbtn" data-act="attIn"' + (g ? '' : ' disabled') + '>Check in</button>';
    else if (!rec.outAt) h += '<button class="btn dark block attbtn" data-act="attOut"' + (g ? '' : ' disabled') + '>Check out</button>';
    h += '<p class="hint">Attendance works only inside the cafe' + (g ? ' (within ' + g.radius + ' m of the cafe location)' : '') + '. Allow Location when your phone asks. The owner sees every check-in and check-out.</p>';
    if (DB.mode === 'demo') {
      h += '<label class="demofake"><input type="checkbox" data-bind="att.fake"' + (a.fake ? ' checked' : '') + '> Demo only: pretend I am at the cafe (skips GPS)</label>';
    }
    h += '</section>';
    if (a.err) return h + '<div class="live-err">' + esc(errText(a.err)) + '</div>';
    h += '<section class="panel repsec"><h2>Last 14 days</h2>';
    if (!mine.length) h += '<div class="empty">No attendance yet.</div>';
    mine.forEach(function (r) {
      var open = !r.outAt, stale = open && r.day !== today;
      h += '<div class="rrow"><div class="rname"><b>' + esc(dayLabel(r.day)) + '</b><small>' + fmtT(r.inAt) + ' → ' + (r.outAt ? fmtT(r.outAt) : (stale ? '<span class="warn">no check-out</span>' : 'still in')) + '</small></div>' +
        '<b class="ramt">' + (stale ? '–' : fmtDur(attMs(r))) + '</b></div>';
    });
    h += '</section>';
    return h + leaveFormHtml() + myLeavesHtml();
  }

  /* owner side */
  function attRange(key) {
    var now = Date.now(), t = dayKey(now);
    if (key === 'yesterday') { var y = dayKey(now - 86400000); return [y, y]; }
    if (key === 'week') return [dayKey(now - 6 * 86400000), t];
    if (key === 'month') return [t.slice(0, 8) + '01', t];
    return [t, t];
  }
  function loadAttRep(key) {
    var r = S.attRep;
    if (key) r.key = key;
    var rg = attRange(r.key);
    r.from = rg[0]; r.to = rg[1]; r.loading = true; r.err = null;
    var tok = ++r.token;
    DB.getAttendanceRange(r.from, r.to).then(function (list) {
      if (tok !== S.attRep.token) return;
      r.list = list; r.loading = false; r.loaded = true; render();
    }, function (e) {
      if (tok !== S.attRep.token) return;
      r.loading = false; r.loaded = true; r.err = e; render();
    });
    render();
  }
  function parseCoords(t) {
    var m = String(t || '').trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) return null;
    var lat = Number(m[1]), lng = Number(m[2]);
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || (lat === 0 && lng === 0)) return null;
    return { lat: lat, lng: lng };
  }
  async function geoHere() {
    var pos;
    try { pos = await withBusy('Finding your location…', function () { return getPos(null, true); }); }
    catch (e) { toast(e.message || 'Could not get your location'); return; }
    if (!S.geoForm) S.geoForm = { coords: '', radius: 100 };
    S.geoForm.coords = pos.lat.toFixed(6) + ', ' + pos.lng.toFixed(6);
    toast('Location found (about ' + Math.round(pos.acc) + ' m accuracy). Now tap Save location.');
    render();
  }
  async function geoSave() {
    var f = S.geoForm, c = parseCoords(f.coords), rad = Number(f.radius);
    if (!c) { toast('Enter the location like 31.520400, 74.358700'); return; }
    if (!(rad >= 30 && rad <= 1000)) { toast('Allowed distance must be between 30 and 1000 metres'); return; }
    try { await withBusy('Saving…', function () { return DB.saveSettings({ geo: { lat: c.lat, lng: c.lng, radius: Math.round(rad) } }); }); toast('Cafe location saved'); S.geoForm = null; }
    catch (e) { toast(errText(e)); }
    render();
  }

  function attendanceTab() {
    return isOwner() ? attOwnerTab() : attMineTab();
  }
  function attOwnerTab() {
    var g = geoCfg();
    if (!S.geoForm) S.geoForm = { coords: g ? g.lat.toFixed(6) + ', ' + g.lng.toFixed(6) : '', radius: g ? g.radius : 100 };
    var f = S.geoForm, r = S.attRep;
    var h = (g ? '' : '<div class="notice" style="margin-bottom:10px">Set the cafe location (at the bottom of this page) so staff can mark attendance.</div>') + leavesOwnerHtml();
    var loc = '<section class="panel geopanel"><h2>Cafe location</h2>';
    if (g) loc += '<p class="geostate ok">Location is set' + (g.sample ? ' (demo sample — set your real cafe location)' : '') + ' · allowed distance ' + g.radius + ' m · <a href="https://www.google.com/maps?q=' + g.lat + ',' + g.lng + '" target="_blank" rel="noopener">Open in Maps</a></p>';
    else loc += '<p class="geostate bad">Not set yet. Staff cannot mark attendance until you set the cafe location.</p>';
    loc += '<button class="btn dark" data-act="geoHere">Use my current location</button>' +
      '<p class="hint">Stand inside the cafe and tap the button. Or paste the coordinates from Google Maps (press and hold on the cafe, then copy the numbers).</p>' +
      '<label class="field"><span>Latitude, Longitude</span><input id="g_coords" data-bind="geoForm.coords" value="' + esc(f.coords) + '" placeholder="31.520400, 74.358700" autocomplete="off" autocapitalize="none"></label>' +
      '<label class="field"><span>Allowed distance from the cafe (metres)</span><input id="g_rad" type="number" inputmode="numeric" min="30" max="1000" data-bind="geoForm.radius" value="' + esc(f.radius) + '"></label>' +
      '<p class="hint">100 m works well inside a building. Very small values can fail when the phone GPS drifts.</p>' +
      '<button class="btn primary block" data-act="geoSave">Save location</button></section>';

    var keys = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'Last 7 days'], ['month', 'This month']];
    h += '<div class="colchips repchips" style="margin-top:14px">' + keys.map(function (k) {
      return '<button class="chip ' + (r.key === k[0] ? 'on' : '') + '" data-act="attRep" data-v="' + k[0] + '">' + k[1] + '</button>';
    }).join('') + '<button class="chip" data-act="attRefresh">↻ Refresh</button></div>';
    if (r.err) return h + '<div class="live-err">' + esc(errText(r.err)) + '</div>' + loc;
    if (r.loading || !r.loaded) return h + fullLoad() + loc;

    var list = r.list.slice(), today = dayKey(Date.now());
    var active = S.staff.filter(function (u) { return u.active !== false; });
    if (r.key === 'today') {
      var recs = {}; list.forEach(function (x) { recs[x.uid] = x; });
      var inNow = list.filter(function (x) { return !x.outAt; }).length, gone = list.length - inNow;
      var notIn = active.filter(function (u) { return !recs[u.uid]; });
      h += '<div class="cards"><div class="card"><small>Present now</small><b>' + inNow + '</b></div><div class="card"><small>Left</small><b>' + gone + '</b></div>' +
        '<div class="card"><small>Not in yet</small><b>' + notIn.length + '</b></div></div>';
      if (notIn.length) h += '<p class="hint" style="margin:8px 0">Not in yet: ' + notIn.map(function (u) { return esc(u.name); }).join(', ') + '</p>';
    }
    if (!list.length) return h + '<div class="empty" style="margin-top:12px">No attendance in this period.</div>' + loc;

    // per-person totals
    var per = {};
    list.forEach(function (x) {
      var p = per[x.uid] || (per[x.uid] = { name: x.name, days: 0, ms: 0, missed: 0 });
      p.days++; p.ms += attMs(x); if (!x.outAt && x.day !== today) p.missed++;
    });
    var people = Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    h += '<section class="panel repsec"><h2>Summary</h2>';
    people.forEach(function (p) {
      h += '<div class="rrow"><div class="rname"><b>' + esc(p.name) + '</b><small>' + p.days + (p.days === 1 ? ' day' : ' days') + (p.missed ? ' · <span class="warn">' + p.missed + ' without check-out</span>' : '') + '</small></div><b class="ramt">' + fmtDur(p.ms) + '</b></div>';
    });
    h += '</section>';

    var days = {};
    list.forEach(function (x) { (days[x.day] = days[x.day] || []).push(x); });
    Object.keys(days).sort().reverse().forEach(function (d) {
      h += '<section class="panel repsec"><h2>' + esc(dayLabel(d)) + '</h2>';
      days[d].sort(function (a, b) { return a.inAt - b.inAt; }).forEach(function (x) {
        var stale = !x.outAt && x.day !== today, armed = S.confirm === 'attdel:' + x.id;
        h += '<div class="mrow"><div class="info"><b>' + esc(x.name) + '</b><small>' + fmtT(x.inAt) + ' → ' + (x.outAt ? fmtT(x.outAt) : (stale ? '<span class="warn">no check-out</span>' : 'still in')) +
          ' · ' + (x.inDist != null ? fmtDist(x.inDist) : '–') + (x.outAt && x.outDist != null ? ' / ' + fmtDist(x.outDist) : '') + ' from cafe</small></div>' +
          '<b class="hrs">' + (stale ? '–' : fmtDur(attMs(x))) + '</b>' +
          '<button class="btn sm danger" data-act="attDel" data-id="' + esc(x.id) + '" title="Delete this record">' + (armed ? 'Sure?' : 'Delete') + '</button></div>';
      });
      h += '</section>';
    });
    return h + '<p class="hint">Delete a record only to fix a mistake (for example a missing check-out); the salesman can then check in again that day.</p>' +
      '<button class="btn dark" style="margin-top:6px" data-act="attCsv">Download attendance (CSV)</button>' + loc;
  }
  function attCsv() {
    var rows = [['Date', 'Salesman', 'Check-in', 'Check-out', 'Hours', 'Distance at check-in (m)', 'Distance at check-out (m)']];
    S.attRep.list.slice().sort(function (a, b) { return a.inAt - b.inAt; }).forEach(function (x) {
      rows.push([x.day, x.name, fmtT(x.inAt), x.outAt ? fmtT(x.outAt) : '', x.outAt ? (attMs(x) / 3600000).toFixed(2) : '', x.inDist != null ? x.inDist : '', x.outDist != null ? x.outDist : '']);
    });
    var csv = '﻿' + rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'attendance-' + S.attRep.from + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---- Pay: month slip from duty details, attendance, leaves and the owner's rules ---- */
  function payRules() {
    var p = (S.settings && S.settings.pay) || {};
    return {
      divisor: p.divisor === 'cal' ? 'cal' : 30,
      graceMin: p.graceMin != null && p.graceMin !== '' ? Math.max(0, Number(p.graceMin) || 0) : 15,
      lateMode: p.lateMode === 'fixed' || p.lateMode === 'perN' ? p.lateMode : 'off',
      lateAmount: Math.max(0, Number(p.lateAmount) || 0),
      lateEvery: Math.max(1, Math.round(Number(p.lateEvery) || 3))
    };
  }
  function monthDays(month) {
    var p = month.split('-'), y = +p[0], m = +p[1], n = new Date(y, m, 0).getDate(), out = [];
    for (var d = 1; d <= n; d++) out.push(month + '-' + (d < 10 ? '0' : '') + d);
    return out;
  }
  function shiftMs(day, hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
    if (!m) return null;
    var p = day.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2], +m[1], +m[2]).getTime();
  }
  function leaveDaysCount(from, to) {
    var a = new Date(from + 'T00:00:00'), b = new Date(to + 'T00:00:00');
    if (isNaN(a) || isNaN(b) || b < a) return 0;
    return Math.round((b - a) / 86400000) + 1;
  }
  // o: { month, profile, att[], leaves[], rules, adj, today }
  function payCalc(o) {
    var pr = o.profile || {}, rules = o.rules, adj = o.adj || {}, days = monthDays(o.month);
    var join = pr.joinDate || '', today = o.today;
    var lastElapsed = days.filter(function (d) { return d <= today; });
    var sl = { month: o.month, payType: pr.payType === 'daily' ? 'daily' : 'monthly', salary: Number(pr.salary) || 0, joinDate: join,
      present: 0, paidLeave: 0, unpaidLeave: 0, weekOff: 0, absent: 0, absentDates: [], unpaidDates: [], lateCount: 0, lateMinutes: 0,
      partial: days[days.length - 1] > today, started: !(join && join > days[days.length - 1]), notYet: !!(join && join > days[days.length - 1]) };
    var att = {}; (o.att || []).forEach(function (r) { att[r.day] = r; });
    var lv = {};
    (o.leaves || []).forEach(function (l) {
      if (l.status !== 'paid' && l.status !== 'unpaid') return;
      days.forEach(function (d) { if (d >= l.from && d <= l.to && lv[d] !== 'paid') lv[d] = l.status; });
    });
    lastElapsed.forEach(function (d) {
      if (join && d < join) return;
      var rec = att[d], wd = new Date(d + 'T12:00:00').getDay();
      if (rec) {
        sl.present++;
        var st = shiftMs(d, pr.shiftStart);
        if (st != null) {
          var late = Math.round((rec.inAt - st) / 60000);
          if (late > rules.graceMin) { sl.lateCount++; sl.lateMinutes += late; }
        }
      } else if (lv[d] === 'paid') sl.paidLeave++;
      else if (lv[d] === 'unpaid') { sl.unpaidLeave++; sl.unpaidDates.push(d); }
      else if (wd === pr.weekOff) sl.weekOff++;
      else if (d === today) { /* today is not over yet */ }
      else { sl.absent++; sl.absentDates.push(d); }
    });
    var E = days.filter(function (d) { return !join || d >= join; }).length;
    var div = rules.divisor === 'cal' ? days.length : 30;
    sl.dayRate = sl.payType === 'daily' ? sl.salary : sl.salary / div;
    if (sl.payType === 'daily') {
      sl.base = sl.dayRate * (sl.present + sl.paidLeave);
      sl.absentDed = 0;
    } else {
      sl.base = Math.min(sl.salary, sl.dayRate * E);
      sl.absentDed = pr.absentDeduct === false ? 0 : sl.dayRate * (sl.absent + sl.unpaidLeave);
    }
    sl.lateDed = 0;
    if (rules.lateMode !== 'off' && pr.lateDeduct !== false && !adj.waiveLate) {
      sl.lateDed = rules.lateMode === 'fixed' ? sl.lateCount * rules.lateAmount : Math.floor(sl.lateCount / rules.lateEvery) * sl.dayRate;
    }
    sl.bonus = Math.max(0, Number(adj.bonus) || 0);
    sl.otherDed = Math.max(0, Number(adj.deduction) || 0);
    sl.waiveLate = !!adj.waiveLate;
    sl.base = Math.round(sl.base); sl.absentDed = Math.round(sl.absentDed); sl.lateDed = Math.round(sl.lateDed); sl.dayRate = Math.round(sl.dayRate);
    sl.net = Math.max(0, sl.base - sl.absentDed - sl.lateDed + sl.bonus - sl.otherDed);
    if (sl.notYet) { sl.base = 0; sl.net = 0; }
    return sl;
  }
  window.__payCalc = payCalc; // used by the automatic tests only


  /* ---- Leave requests ---- */
  var LEAVE_TXT = { pending: 'Waiting', paid: 'Approved (paid)', unpaid: 'Approved (unpaid)', rejected: 'Rejected' };
  function leaveRange(l) { return l.from === l.to ? dayLabel(l.from) : dayLabel(l.from) + ' → ' + dayLabel(l.to); }
  function leaveChip(l) { return '<span class="lchip ' + esc(l.status) + '">' + esc(LEAVE_TXT[l.status] || l.status) + '</span>'; }
  function leaveFormHtml() {
    var f = S.leaveForm;
    return '<section class="panel repsec"><h2>Request leave</h2>' +
      '<div class="row2"><label class="field"><span>From</span><input id="lv_from" type="date" data-bind="leaveForm.from" value="' + esc(f.from) + '"></label>' +
      '<label class="field"><span>To</span><input id="lv_to" type="date" data-bind="leaveForm.to" value="' + esc(f.to) + '"></label></div>' +
      '<label class="field"><span>Reason</span><input id="lv_reason" data-bind="leaveForm.reason" value="' + esc(f.reason) + '" maxlength="200" placeholder="For example: family function"></label>' +
      '<button class="btn primary block" data-act="leaveSend">Send request</button></section>';
  }
  function myLeavesHtml() {
    var list = S.leaves.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 15);
    var h = '<section class="panel repsec"><h2>My leave requests</h2>';
    if (!list.length) return h + '<div class="empty">No leave requests yet.</div></section>';
    list.forEach(function (l) {
      h += '<div class="mrow"><div class="info"><b>' + esc(leaveRange(l)) + ' · ' + l.days + (l.days === 1 ? ' day' : ' days') + '</b><small>' + esc(l.reason || '') +
        (l.ownerNote ? ' · Owner: ' + esc(l.ownerNote) : '') + '</small></div>' + leaveChip(l) +
        (l.status === 'pending' ? '<button class="btn sm danger" data-act="leaveDel" data-id="' + esc(l.id) + '">Withdraw</button>' : '') + '</div>';
    });
    return h + '</section>';
  }
  function leavesOwnerHtml() {
    var list = S.leaves.slice().sort(function (a, b) {
      return (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || b.createdAt - a.createdAt;
    }).slice(0, 25);
    if (!list.length) return '';
    var h = '<section class="panel repsec leavesec"><h2>Leave requests' + (pendingLeaves() ? ' <span class="badge">' + pendingLeaves() + '</span>' : '') + '</h2>';
    list.forEach(function (l) {
      h += '<div class="lreq"><div class="info"><b>' + esc(l.name) + ' · ' + esc(leaveRange(l)) + ' · ' + l.days + (l.days === 1 ? ' day' : ' days') + '</b><small>' + esc(l.reason || 'No reason written') + '</small></div>' +
        '<div class="lact">' + leaveChip(l) + '<div class="lbtns">' +
        ['paid', 'unpaid', 'rejected'].map(function (st) {
          var lbl = st === 'paid' ? 'Approve (paid)' : st === 'unpaid' ? 'Approve (unpaid)' : 'Reject';
          return '<button class="btn sm' + (l.status === st ? ' dark' : '') + '" data-act="leaveSet" data-id="' + esc(l.id) + '" data-v="' + st + '">' + lbl + '</button>';
        }).join('') + '</div></div></div>';
    });
    return h + '<p class="hint">Paid leave: no deduction. Unpaid leave: one day’s pay is deducted. Rejected: the day counts as absent if the person did not come.</p></section>';
  }
  async function sendLeave() {
    var f = S.leaveForm, u = S.user, today = dayKey(Date.now());
    if (!f.from || !f.to) { toast('Choose the first and last day of leave'); return; }
    var n = leaveDaysCount(f.from, f.to);
    if (!n) { toast('The last day must not be before the first day'); return; }
    if (n > 30) { toast('Leave can be up to 30 days at a time'); return; }
    if (f.to < dayKey(Date.now() - 7 * 86400000)) { toast('That date is too far in the past'); return; }
    var reason = String(f.reason || '').trim();
    if (!reason) { toast('Write the reason for the leave'); return; }
    try {
      await withBusy('Sending…', function () { return DB.requestLeave({ uid: u.uid, name: u.name || u.email, from: f.from, to: f.to, days: n, reason: reason }); });
      S.leaveForm = { from: '', to: '', reason: '' };
      toast('Leave request sent to the owner');
    } catch (e) { toast(errText(e)); }
    render();
  }

  /* ---- Pay & duty details (owner) ---- */
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function staffById(uid) { return S.staff.filter(function (u) { return u.uid === uid; })[0]; }
  function payMissing(u) { return !(Number(u.salary) > 0) || !u.joinDate; }
  function openPayModal(uid) {
    var u = staffById(uid);
    if (!u) return;
    S.modal = { kind: 'pay', id: uid, name: u.name, data: {
      joinDate: u.joinDate || '', shiftStart: u.shiftStart || '', shiftEnd: u.shiftEnd || '', payType: u.payType === 'daily' ? 'daily' : 'monthly',
      salary: Number(u.salary) > 0 ? u.salary : '', weekOff: u.weekOff == null || u.weekOff === '' ? '-1' : String(u.weekOff),
      lateDeduct: u.lateDeduct !== false, absentDeduct: u.absentDeduct !== false } };
    S.confirm = null;
  }
  function payModalView() {
    var m = S.modal, d = m.data, daily = d.payType === 'daily';
    return '<div class="modal-bg"><div class="modal" data-keep="modal"><h2>Pay &amp; duty · ' + esc(m.name) + '</h2>' +
      '<label class="field"><span>Joining date</span><input id="p_join" type="date" data-bind="modal.data.joinDate" value="' + esc(d.joinDate) + '"></label>' +
      '<div class="row2"><label class="field"><span>Duty starts</span><input id="p_s1" type="time" data-bind="modal.data.shiftStart" value="' + esc(d.shiftStart) + '"></label>' +
      '<label class="field"><span>Duty ends</span><input id="p_s2" type="time" data-bind="modal.data.shiftEnd" value="' + esc(d.shiftEnd) + '"></label></div>' +
      '<div class="seg"><button class="' + (daily ? '' : 'on') + '" data-act="payType" data-v="monthly">Monthly salary</button><button class="' + (daily ? 'on' : '') + '" data-act="payType" data-v="daily">Daily wage</button></div>' +
      '<label class="field"><span>' + (daily ? 'Pay for each day worked' : 'Salary for a full month') + '</span><input id="p_sal" type="number" inputmode="decimal" min="0" data-bind="modal.data.salary" value="' + esc(d.salary) + '"></label>' +
      '<label class="field"><span>Weekly off day (paid)</span><select id="p_off" data-bind="modal.data.weekOff"><option value="-1"' + (d.weekOff === '-1' ? ' selected' : '') + '>No weekly off</option>' +
      WEEKDAYS.map(function (n, i) { return '<option value="' + i + '"' + (d.weekOff === String(i) ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
      '<label class="chk"><input type="checkbox" data-bind="modal.data.lateDeduct"' + (d.lateDeduct ? ' checked' : '') + '> Deduct pay for late arrival (uses the rule in the Payroll tab)</label>' +
      (daily ? '' : '<label class="chk"><input type="checkbox" data-bind="modal.data.absentDeduct"' + (d.absentDeduct ? ' checked' : '') + '> Deduct pay for absent days</label>') +
      '<p class="hint">Late arrival is counted from the duty start time. ' + (daily ? 'A daily wage is paid only for the days worked and for approved paid leave.' : 'Salary is paid in full; absent days and unpaid leave are deducted at one day’s pay (salary ÷ 30 by default).') + '</p>' +
      '<div class="btnrow"><button class="btn primary" data-act="saveItem">Save</button><button class="btn ghost" data-act="closeModal">Close</button></div></div></div>';
  }
  async function savePay() {
    var m = S.modal, d = m.data, sal = Number(d.salary);
    if (!d.joinDate) { toast('Enter the joining date'); return; }
    if (String(d.salary).trim() === '' || !(sal >= 0)) { toast('Enter the salary'); return; }
    var data = { joinDate: d.joinDate, shiftStart: d.shiftStart || '', shiftEnd: d.shiftEnd || '', payType: d.payType === 'daily' ? 'daily' : 'monthly',
      salary: sal, weekOff: Number(d.weekOff), lateDeduct: !!d.lateDeduct, absentDeduct: d.payType === 'daily' ? true : !!d.absentDeduct };
    try { await withBusy('Saving…', function () { return DB.saveStaffProfile(m.id, data); }); S.modal = null; toast('Saved'); } catch (e) { toast(errText(e)); }
    render();
  }

  /* ---- Payroll (owner) ---- */
  function curMonth() { return dayKey(Date.now()).slice(0, 7); }
  function monthLabel(m) { var p = m.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
  function shiftMonth(m, n) { var p = m.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function loadPay(month) {
    var p = S.pay;
    if (month) p.month = month;
    if (!p.month) p.month = curMonth();
    p.loading = true; p.err = null;
    var tok = ++p.token, days = monthDays(p.month);
    Promise.all([DB.getAttendanceRange(days[0], days[days.length - 1]), DB.getPayrollMonth(p.month)]).then(function (r) {
      if (tok !== S.pay.token) return;
      p.att = r[0]; p.payrolls = r[1]; p.loading = false; p.loaded = true; render();
    }, function (e) {
      if (tok !== S.pay.token) return;
      p.loading = false; p.loaded = true; p.err = e; render();
    });
    render();
  }
  function payDoc(uid) { return S.pay.payrolls.filter(function (x) { return x.uid === uid; })[0] || null; }
  function adjOf(doc) { return { bonus: doc ? doc.bonus : 0, deduction: doc ? doc.deduction : 0, waiveLate: !!(doc && doc.waiveLate), note: doc ? doc.note || '' : '' }; }
  // The slip for one salesman in the chosen month (owner view). A paid slip shows its saved copy.
  function ownerSlip(u, month, adj) {
    var doc = payDoc(u.uid);
    if (doc && doc.paid && doc.snap) return Object.assign({}, doc.snap, { name: u.name, paid: true, paidAt: doc.paidAt, note: doc.note || '' });
    var sl = payCalc({ month: month, profile: u, att: S.pay.att.filter(function (r) { return r.uid === u.uid; }), leaves: S.leaves.filter(function (l) { return l.uid === u.uid; }),
      rules: payRules(), adj: adj || adjOf(doc), today: dayKey(Date.now()) });
    sl.name = u.name; sl.paid = false; sl.note = (adj || adjOf(doc)).note || '';
    return sl;
  }
  function rulesFormInit() {
    var r = payRules();
    return { graceMin: r.graceMin, lateMode: r.lateMode, lateAmount: r.lateAmount || '', lateEvery: r.lateEvery, divisor: String(r.divisor) };
  }
  async function saveRules() {
    var f = S.pay.rulesForm, grace = Number(f.graceMin), amt = Number(f.lateAmount), every = Math.round(Number(f.lateEvery));
    if (!(grace >= 0 && grace <= 240)) { toast('Grace time must be between 0 and 240 minutes'); return; }
    if (f.lateMode === 'fixed' && !(amt > 0)) { toast('Enter the amount to deduct for each late arrival'); return; }
    if (f.lateMode === 'perN' && !(every >= 1)) { toast('Enter after how many late arrivals one day is deducted'); return; }
    var pay = { graceMin: grace, lateMode: f.lateMode, lateAmount: f.lateMode === 'fixed' ? amt : 0, lateEvery: f.lateMode === 'perN' ? every : 3, divisor: f.divisor === 'cal' ? 'cal' : 30 };
    try { await withBusy('Saving…', function () { return DB.saveSettings({ pay: pay }); }); S.pay.rulesForm = null; toast('Rules saved'); } catch (e) { toast(errText(e)); }
    render();
  }
  function payrollTab() {
    var p = S.pay;
    if (!p.month) p.month = curMonth();
    if (!p.rulesForm) p.rulesForm = rulesFormInit();
    var f = p.rulesForm, cur = curMonth();
    var h = '<div class="monthnav"><button class="btn sm" data-act="payMonth" data-v="-1" aria-label="Previous month">‹</button><b>' + esc(monthLabel(p.month)) + '</b>' +
      '<button class="btn sm" data-act="payMonth" data-v="1"' + (p.month >= cur ? ' disabled' : '') + ' aria-label="Next month">›</button></div>';
    if (p.err) h += '<div class="live-err">' + esc(errText(p.err)) + '</div>';
    if (p.loading || !p.loaded) return h + fullLoad();
    if (!S.staffLoaded) return h + fullLoad();
    var people = S.staff.filter(function (u) { return u.active !== false || p.att.some(function (r) { return r.uid === u.uid; }); })
      .sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    var total = 0, paid = 0, slips = people.map(function (u) { var sl = ownerSlip(u, p.month); total += sl.net; if (sl.paid) paid++; return sl; });
    h += '<div class="cards"><div class="card"><small>' + (p.month === cur ? 'Pay so far' : 'Total pay') + '</small><b>' + money(total) + '</b></div>' +
      '<div class="card"><small>Salaries paid</small><b>' + paid + ' / ' + people.length + '</b></div></div>';
    if (p.month === cur) h += '<p class="hint" style="margin:8px 0">This month is still running. The slip is final once the month ends; you can mark it paid at any time.</p>';
    if (!people.length) h += '<div class="empty">No salesmen yet. Add them in the Staff tab.</div>';
    people.forEach(function (u, i) {
      var sl = slips[i], miss = payMissing(u);
      h += '<div class="payrow' + (sl.paid ? ' paid' : '') + '"><div class="info"><b>' + esc(u.name) + (sl.paid ? ' <span class="lchip paid">Paid</span>' : '') + '</b><small>' +
        (miss ? '<span class="warn">Salary or joining date not set</span>' : (u.payType === 'daily' ? money(u.salary) + ' per day' : money(u.salary) + ' per month') +
          ' · present ' + sl.present + ' · absent ' + sl.absent + ' · late ' + sl.lateCount + (sl.paidLeave + sl.unpaidLeave ? ' · leave ' + (sl.paidLeave + sl.unpaidLeave) : '')) + '</small></div>' +
        '<div class="payamt"><b>' + money(sl.net) + '</b></div>' +
        '<div class="paybtns"><button class="btn sm primary" data-act="slipOpen" data-id="' + esc(u.uid) + '"' + (miss ? ' disabled' : '') + '>Slip</button>' +
        '<button class="btn sm" data-act="editPay" data-id="' + esc(u.uid) + '">Pay &amp; duty</button></div></div>';
    });

    h += '<section class="panel geopanel" style="margin-top:16px"><h2>Late arrival rule</h2>' +
      '<div class="row2"><label class="field"><span>Grace time (minutes)</span><input id="r_grace" type="number" inputmode="numeric" min="0" max="240" data-bind="pay.rulesForm.graceMin" value="' + esc(f.graceMin) + '"></label>' +
      '<label class="field"><span>Deduct for late arrival</span><select id="r_mode" data-bind="pay.rulesForm.lateMode" data-rerender="1">' +
      [['off', 'No deduction'], ['fixed', 'Fixed amount'], ['perN', '1 day per N lates']].map(function (o) { return '<option value="' + o[0] + '"' + (f.lateMode === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>';
    if (f.lateMode === 'fixed') h += '<label class="field"><span>Amount for each late arrival</span><input id="r_amt" type="number" inputmode="decimal" min="0" data-bind="pay.rulesForm.lateAmount" value="' + esc(f.lateAmount) + '"></label>';
    if (f.lateMode === 'perN') h += '<label class="field"><span>One day’s pay is deducted after this many late arrivals</span><input id="r_every" type="number" inputmode="numeric" min="1" data-bind="pay.rulesForm.lateEvery" value="' + esc(f.lateEvery) + '"></label>';
    h += '<label class="field"><span>Monthly salary is divided by</span><select id="r_div" data-bind="pay.rulesForm.divisor"><option value="30"' + (f.divisor === '30' ? ' selected' : '') + '>30 days</option><option value="cal"' + (f.divisor === 'cal' ? ' selected' : '') + '>Actual days in the month</option></select></label>' +
      '<p class="hint">Someone is late when they check in after duty start + grace time. You can also switch late deduction off for one person (Pay &amp; duty) or waive it for one month on the slip.</p>' +
      '<button class="btn primary block" data-act="saveRules">Save rules</button></section>';
    return h;
  }

  /* ---- Salary slip (both roles) ---- */
  function openOwnerSlip(uid) {
    S.slip = { uid: uid, month: S.pay.month, adj: adjOf(payDoc(uid)) };
  }
  function mySlipData(month) {
    var u = S.user, pr = u.profile || {}, doc = S.myPay.payrolls.filter(function (x) { return x.month === month; })[0] || null;
    if (doc && doc.paid && doc.snap) return Object.assign({}, doc.snap, { name: u.name, paid: true, paidAt: doc.paidAt, note: doc.note || '' });
    var att = S.slip && S.slip.att && S.slip.month === month ? S.slip.att : (month === curMonth() ? S.myPay.att : []);
    var sl = payCalc({ month: month, profile: pr, att: att, leaves: S.leaves.filter(function (l) { return l.uid === u.uid; }), rules: payRules(), adj: adjOf(doc), today: dayKey(Date.now()) });
    sl.name = u.name; sl.paid = false; sl.note = doc ? doc.note || '' : '';
    return sl;
  }
  function slipNow() {
    var sp = S.slip;
    if (isOwner()) { var u = staffById(sp.uid); return u ? ownerSlip(u, sp.month, sp.adj) : null; }
    return mySlipData(sp.month);
  }
  function ln(label, val, cls) { return '<div class="sline ' + (cls || '') + '"><span>' + label + '</span><b>' + val + '</b></div>'; }
  function slipDoc(sl) {
    var daily = sl.payType === 'daily', h = '<div class="slipdoc"><div class="sliphead"><img src="icon.png" alt="" width="44" height="44"><div><b>' + esc(S.settings.name || DEF.name) + '</b><small>Salary slip · تنخواہ کی پرچی</small></div></div>' +
      '<div class="slipmeta"><div><small>Employee</small><b>' + esc(sl.name) + '</b></div><div><small>Month</small><b>' + esc(monthLabel(sl.month)) + '</b></div>' +
      '<div><small>Joined</small><b>' + (sl.joinDate ? esc(dayLabel(sl.joinDate)) + ' ' + esc(sl.joinDate.slice(0, 4)) : '–') + '</b></div><div><small>Pay</small><b>' + (daily ? money(sl.salary) + ' / day' : money(sl.salary) + ' / month') + '</b></div></div>';
    if (sl.notYet) return h + '<p class="hint">Joining date is after this month. Nothing is due.</p></div>';
    h += '<div class="slipsec"><h3>Attendance</h3><div class="sgrid">' +
      '<div><b>' + sl.present + '</b><small>Present</small></div><div><b>' + sl.weekOff + '</b><small>Weekly off</small></div><div><b>' + sl.paidLeave + '</b><small>Paid leave</small></div>' +
      '<div><b>' + sl.unpaidLeave + '</b><small>Unpaid leave</small></div><div><b>' + sl.absent + '</b><small>Absent</small></div><div><b>' + sl.lateCount + '</b><small>Late arrivals</small></div></div>';
    if (sl.absentDates.length) h += '<p class="smallp">Absent on: ' + sl.absentDates.map(function (d) { return esc(dayLabel(d)); }).join(', ') + '</p>';
    h += '</div><div class="slipsec"><h3>Pay</h3>' +
      ln(daily ? 'Pay for ' + (sl.present + sl.paidLeave) + ' days × ' + money(sl.dayRate) : 'Basic pay' + (sl.joinDate && sl.joinDate.slice(0, 7) === sl.month && sl.joinDate.slice(8) !== '01' ? ' (from joining date)' : ''), money(sl.base));
    if (sl.bonus) h += ln('Bonus', '+ ' + money(sl.bonus));
    if (sl.absentDed) h += ln('Absent / unpaid leave (' + (sl.absent + sl.unpaidLeave) + (sl.absent + sl.unpaidLeave === 1 ? ' day' : ' days') + ')', '− ' + money(sl.absentDed), 'minus');
    if (sl.lateDed) h += ln('Late arrival (' + sl.lateCount + ' times)', '− ' + money(sl.lateDed), 'minus');
    if (sl.waiveLate && sl.lateCount) h += ln('Late deduction waived by owner', money(0));
    if (sl.otherDed) h += ln('Advance / other deduction', '− ' + money(sl.otherDed), 'minus');
    h += ln('Net pay', money(sl.net), 'net') + '</div>';
    if (sl.note) h += '<p class="smallp">Note: ' + esc(sl.note) + '</p>';
    h += '<p class="smallp muted">' + (sl.paid ? 'Paid' + (sl.paidAt ? ' on ' + esc(new Date(sl.paidAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) : '') : (sl.partial ? 'Month still running: this is the pay so far.' : 'Not marked as paid yet.')) +
      '</p>' + (BRAND.poweredBy ? '<p class="smallp muted pb">Powered by ' + esc(BRAND.poweredBy) + '</p>' : '') + '</div>';
    return h;
  }
  function slipView() {
    var sp = S.slip, sl = slipNow();
    if (!sl) return '';
    var own = isOwner(), a = sp.adj || {};
    var h = '<div class="slipbg"><div class="slipwrap" data-keep="slip">' + slipDoc(sl);
    if (own && !sl.paid && !sl.notYet) {
      h += '<section class="panel slipadj"><h2>Adjust this slip</h2><div class="row2">' +
        '<label class="field"><span>Bonus</span><input id="sl_bonus" type="number" inputmode="decimal" min="0" data-bind="slip.adj.bonus" data-rerender="1" value="' + esc(a.bonus || '') + '"></label>' +
        '<label class="field"><span>Advance / other deduction</span><input id="sl_ded" type="number" inputmode="decimal" min="0" data-bind="slip.adj.deduction" data-rerender="1" value="' + esc(a.deduction || '') + '"></label></div>' +
        '<label class="field"><span>Note (optional)</span><input id="sl_note" data-bind="slip.adj.note" data-rerender="1" value="' + esc(a.note || '') + '" maxlength="120"></label>' +
        '<label class="chk"><input type="checkbox" data-bind="slip.adj.waiveLate" data-change="rerender"' + (a.waiveLate ? ' checked' : '') + '> Do not deduct for late arrivals this month</label>' +
        '<div class="btnrow"><button class="btn" data-act="slipSave">Save adjustments</button><button class="btn primary" data-act="slipPaid">Mark as paid</button></div></section>';
    }
    h += '<div class="btnrow slipbtns"><button class="btn dark" data-act="slipPrint">Print / Save as PDF</button>' +
      (own && sl.paid ? '<button class="btn" data-act="slipReopen">Reopen</button>' : '') + '<button class="btn ghost" data-act="slipClose">Close</button></div></div></div>';
    return h;
  }
  function upsertPayLocal(uid, month, data) {
    var doc = payDoc(uid);
    if (doc) Object.assign(doc, data); else S.pay.payrolls.push(Object.assign({ id: uid + '_' + month, uid: uid, month: month }, data));
  }
  async function slipSave(paid) {
    var sp = S.slip, a = sp.adj, u = staffById(sp.uid);
    var data = { bonus: Math.max(0, Number(a.bonus) || 0), deduction: Math.max(0, Number(a.deduction) || 0), waiveLate: !!a.waiveLate, note: String(a.note || '').trim() };
    if (paid) {
      var sl = ownerSlip(u, sp.month, data);
      data.paid = true; data.paidAt = Date.now(); data.snap = JSON.parse(JSON.stringify(sl));
    }
    try {
      await withBusy('Saving…', function () { return DB.savePayroll(sp.uid, sp.month, data); });
      upsertPayLocal(sp.uid, sp.month, data);
      toast(paid ? 'Marked as paid' : 'Saved');
    } catch (e) { toast(errText(e)); }
    render();
  }
  async function slipReopen() {
    var sp = S.slip, data = { paid: false, paidAt: null, snap: null };
    try { await withBusy('Saving…', function () { return DB.savePayroll(sp.uid, sp.month, data); }); upsertPayLocal(sp.uid, sp.month, data); sp.adj = adjOf(payDoc(sp.uid)); toast('Reopened'); }
    catch (e) { toast(errText(e)); }
    render();
  }
  function slipPrint() {
    document.body.classList.add('print-slip');
    try { window.print(); } catch (e) { toast('Printing is not available here'); }
    setTimeout(function () { document.body.classList.remove('print-slip'); }, 600);
  }

  /* ---- My pay (salesman) ---- */
  function loadMyPay() {
    var m = S.myPay, u = S.user;
    if (!u) return;
    m.loading = true; m.err = null;
    var tok = ++m.token, cur = curMonth(), months = [cur, shiftMonth(cur, -1), shiftMonth(cur, -2), shiftMonth(cur, -3)];
    Promise.all([DB.getMyProfile(u.uid).catch(function () { return null; }), DB.getAttendanceMine(u.uid, monthDays(cur)), DB.getMyPayroll(u.uid, months)]).then(function (r) {
      if (tok !== S.myPay.token) return;
      if (r[0] && S.user) S.user.profile = r[0];
      m.att = r[1]; m.payrolls = r[2]; m.loading = false; m.loaded = true; render();
    }, function (e) {
      if (tok !== S.myPay.token) return;
      m.loading = false; m.loaded = true; m.err = e; render();
    });
    render();
  }
  async function openMySlip(month) {
    var doc = S.myPay.payrolls.filter(function (x) { return x.month === month; })[0];
    var att = null;
    if (month !== curMonth() && !(doc && doc.paid && doc.snap)) {
      try { att = await withBusy('Loading…', function () { return DB.getAttendanceMine(S.user.uid, monthDays(month)); }); }
      catch (e) { toast(errText(e)); return; }
    }
    S.slip = { month: month, att: att };
    render();
  }
  function myPayTab() {
    var m = S.myPay, cur = curMonth();
    if (m.err) return '<div class="live-err">' + esc(errText(m.err)) + '</div>';
    if (m.loading || !m.loaded) return fullLoad();
    var pr = S.user.profile || {}, sl = mySlipData(cur);
    var h = '';
    if (!(Number(pr.salary) > 0) || !pr.joinDate) h += '<div class="notice" style="margin-bottom:10px">Your salary details have not been set yet. Please ask the owner.</div>';
    h += '<section class="panel attcard"><small class="muted">' + esc(monthLabel(cur)) + ' · so far</small><div class="bignum">' + money(sl.net) + '</div>' +
      '<div class="sgrid"><div><b>' + sl.present + '</b><small>Present</small></div><div><b>' + sl.absent + '</b><small>Absent</small></div><div><b>' + sl.lateCount + '</b><small>Late</small></div></div>' +
      '<p class="hint">This is an estimate that updates every day. The final slip is ready when the month ends.</p>' +
      '<button class="btn primary block" data-act="mySlip" data-v="' + cur + '">View salary slip</button></section>';
    if (pr.shiftStart) h += '<p class="hint" style="margin:10px 2px">Your duty: ' + esc(pr.shiftStart) + (pr.shiftEnd ? ' – ' + esc(pr.shiftEnd) : '') + (pr.weekOff >= 0 ? ' · weekly off: ' + WEEKDAYS[pr.weekOff] : '') + '</p>';
    h += '<section class="panel repsec"><h2>Earlier months</h2>';
    [1, 2, 3].forEach(function (i) {
      var mo = shiftMonth(cur, -i), doc = m.payrolls.filter(function (x) { return x.month === mo; })[0];
      if (pr.joinDate && mo < pr.joinDate.slice(0, 7)) return;
      h += '<div class="rrow"><div class="rname"><b>' + esc(monthLabel(mo)) + '</b><small>' + (doc && doc.paid ? 'Paid' : 'Not marked paid yet') + '</small></div>' +
        '<button class="btn sm" data-act="mySlip" data-v="' + mo + '">Slip</button></div>';
    });
    return h + '</section>';
  }

  /* ---- Staff (owner) ---- */
  function staffTab() {
    var f = S.staffForm;
    var h = '<div class="panel"><h2 style="font-family:var(--display);margin-bottom:4px">Add a salesman</h2>' +
      '<label class="field"><span>Name</span><input id="st_name" data-bind="staffForm.name" value="' + esc(f.name) + '" maxlength="40" autocomplete="off"></label>' +
      '<div class="row2"><label class="field"><span>Username</span><input id="st_user" data-bind="staffForm.username" value="' + esc(f.username) + '" maxlength="20" autocapitalize="none" autocorrect="off" autocomplete="off"></label>' +
      '<label class="field"><span>Password</span><input id="st_pw" data-bind="staffForm.password" value="' + esc(f.password) + '" maxlength="40" autocapitalize="none" autocomplete="off"></label></div>' +
      '<p class="hint">Username: letters and numbers (3–20). Password: at least 6 characters. Give both to the salesman; the password cannot be viewed later.</p>' +
      '<button class="btn primary block" data-act="addStaff">Add salesman</button></div>';
    h += '<h2 style="margin:20px 0 4px;font-family:var(--display)">Salesmen</h2>';
    if (S.staffErr) return h + '<div class="live-err">' + esc(errText(S.staffErr)) + '</div>';
    if (!S.staffLoaded) return h + fullLoad();
    if (!S.staff.length) return h + '<div class="empty">No salesmen yet.</div>';
    var today = {};
    validOrders(S.orders).forEach(function (o) { if (o.soldBy) { var t = today[o.soldBy] || (today[o.soldBy] = { n: 0, s: 0 }); t.n++; t.s += Number(o.total) || 0; } });
    S.staff.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }).forEach(function (u) {
      var t = today[u.uid] || { n: 0, s: 0 };
      h += '<div class="mrow' + (u.active === false ? ' off' : '') + '"><div class="info"><b>' + esc(u.name) + '</b><small>@' + esc(u.username) + ' · today ' + nOrders(t.n) + ' · ' + money(t.s) + '</small></div>' +
        '<label class="switch" title="Active"><input type="checkbox" data-change="staffActive" data-id="' + esc(u.uid) + '"' + (u.active === false ? '' : ' checked') + '></label>' +
        '<button class="btn sm" data-act="editPay" data-id="' + esc(u.uid) + '">' + (payMissing(u) ? 'Set pay &amp; duty' : 'Pay &amp; duty') + '</button></div>';
    });
    return h + '<p class="hint" style="margin-top:10px">Switch a salesman off to stop them signing in. Their past sales stay in the reports.</p>';
  }

  function settingsTab() {
    if (!S.setForm) S.setForm = { name: S.settings.name || '', nameUr: S.settings.nameUr || '', tables: S.settings.tables || 10, currency: S.settings.currency || 'Rs', accepting: S.settings.accepting !== false };
    var f = S.setForm;
    return '<div class="panel"><label class="field"><span>Cafe name</span><input id="s_name" data-bind="setForm.name" value="' + esc(f.name) + '" maxlength="50"></label>' +
      '<label class="field"><span>Cafe name in Urdu (optional)</span><input id="s_nameUr" dir="rtl" data-bind="setForm.nameUr" value="' + esc(f.nameUr) + '" maxlength="50"></label>' +
      '<div class="row2"><label class="field"><span>Number of tables</span><input id="s_tables" type="number" min="0" max="200" data-bind="setForm.tables" value="' + esc(f.tables) + '"></label>' +
      '<label class="field"><span>Currency label</span><input id="s_cur" data-bind="setForm.currency" value="' + esc(f.currency) + '" maxlength="6"></label></div>' +
      '<div class="mrow" style="border:0"><div class="info"><b>Accepting orders</b><small>Switch off to pause orders from customers</small></div>' +
      '<label class="switch"><input type="checkbox" data-bind="setForm.accepting"' + (f.accepting ? ' checked' : '') + '></label></div>' +
      '<button class="btn primary block" data-act="saveSettings">Save settings</button></div>';
  }

  function qrUrls() {
    var base = (S.qrBase || '').trim(), u;
    try { u = new URL(base); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    u.hash = ''; u.search = '';
    var make = function (t) { var x = new URL(u.toString()); if (t) x.searchParams.set('t', t); return x.toString(); };
    var out = [{ title: 'Order here', sub: 'Dine-in or takeaway', url: make('') }, { title: 'Takeaway', sub: 'Takeaway', url: make('takeaway') }];
    var n = Math.max(0, Math.min(200, Number(S.settings.tables) || 0));
    for (var i = 1; i <= n; i++) out.push({ title: 'Table ' + i, sub: 'Table ' + i, url: make(String(i)) });
    return out;
  }
  function qrTab() {
    var h = '<div class="panel" style="max-width:none"><label class="field"><span>Your website address (the page this app is hosted on)</span>' +
      '<input id="q_base" data-bind="qrBase" data-rerender="1" value="' + esc(S.qrBase) + '" placeholder="https://your-cafe.web.app/" inputmode="url"></label>' +
      '<p class="hint">One QR per table. Print them and stick one on each table. Tables: ' + esc(S.settings.tables) + ' (change in Settings).</p>' +
      '<button class="btn dark" data-act="printQR">Print QR codes</button></div>';
    var list = qrUrls();
    if (!list) return h + '<div class="notice" style="margin-top:12px">Type your website address above (starting with https://) to create the QR codes.</div>';
    h += '<div class="qr-sheet">';
    list.forEach(function (c) {
      h += '<div class="qr-card"><img class="qr-logo" src="logo-banner.jpg" alt=""><div class="qr-panel">' + QR.svg(c.url) + '</div>' +
        '<div class="tb">' + esc(c.sub) + '</div><div class="sc">Scan to order</div><div class="ur">اسکین کر کے آرڈر کریں</div>' +
        (BRAND.poweredBy ? '<div class="pb">Powered by ' + esc(BRAND.poweredBy) + '</div>' : '') + '</div>';
    });
    return h + '</div>';
  }

  /* ------------------------------ render ------------------------------ */
  function render() {
    var a = document.activeElement, fid = null, s0 = 0, s1 = 0;
    if (a && a.id && $app.contains(a)) {
      fid = a.id;
      try { s0 = a.selectionStart; s1 = a.selectionEnd; } catch (e) { /* not a text field */ }
    }
    var keep = {};
    $app.querySelectorAll('[data-keep]').forEach(function (el) { keep[el.getAttribute('data-keep')] = [el.scrollLeft, el.scrollTop]; });

    var cust = S.route === 'customer';
    document.documentElement.lang = cust ? S.lang : 'en';
    document.documentElement.dir = cust && S.lang === 'ur' ? 'rtl' : 'ltr';
    $app.innerHTML = (cust ? customerView() : counterView()) + (S.busy ? '<div class="busy-ov">' + loader(S.busy) + '</div>' : '');
    var nNew = cust ? 0 : byStatus('new').length;
    document.title = cust ? cafeName() : (nNew ? '(' + nNew + ') New order · ' : '') + (S.settings.name || DEF.name) + ' · Counter';

    $app.querySelectorAll('[data-keep]').forEach(function (el) {
      var k = keep[el.getAttribute('data-keep')];
      if (k) { el.scrollLeft = k[0]; el.scrollTop = k[1]; }
    });
    var tb = $app.querySelector('.tabs'), on = tb && tb.querySelector('.tab.on');
    if (on) {
      var l = on.offsetLeft, r = l + on.offsetWidth;
      if (l < tb.scrollLeft) tb.scrollLeft = Math.max(0, l - 12);
      else if (r > tb.scrollLeft + tb.clientWidth) tb.scrollLeft = r - tb.clientWidth + 12;
    }
    if (fid) {
      var el = document.getElementById(fid);
      if (el) { el.focus(); try { el.setSelectionRange(s0, s1); } catch (e) { /* ignore */ } }
    }
  }

  /* ------------------------------ actions ------------------------------ */
  function changeCart(id, delta) {
    var item = findItem(id);
    if (!item || item.available === false) return;
    var q = Math.max(0, Math.min(20, (S.cart[id] || 0) + delta));
    if (q) S.cart[id] = q; else delete S.cart[id];
    S.pendingId = null; S.pendingCode = null;
    if (!cartCount()) S.sheet = false;
  }

  function clearActive() {
    if (S.unsubActive) { S.unsubActive(); S.unsubActive = null; }
    S.activeId = null; S.active = null; S.view = 'menu';
    lsSet('cafe_active', null);
  }
  function watchActive() {
    if (S.unsubActive) S.unsubActive();
    if (!S.activeId) return;
    var prev = null;
    S.unsubActive = DB.watchOrder(S.activeId, function (o) {
      if (!o || Date.now() - o.createdAt > 12 * 3600e3) { clearActive(); render(); return; }
      if (prev && prev !== o.status && o.status === 'ready') {
        if (navigator.vibrate) { try { navigator.vibrate([300, 150, 300]); } catch (e) { /* ignore */ } }
      }
      prev = o.status;
      S.active = o;
      render();
    }, function () { /* offline: keep what we have */ });
  }

  async function placeOrder() {
    if (S.sending) return;
    if (S.settings.accepting === false) { toast(tr('paused')); return; }
    var lines = cartLines();
    if (!lines.length) return;
    var f = S.form, name = f.name.trim(), table = f.table.trim();
    if (f.type === 'takeaway' && !name) { toast(tr('needName')); return; }
    if (f.type === 'dinein' && !table) { toast(tr('needTable')); return; }
    if (!S.pendingId) S.pendingId = DB.newOrderId();
    if (!S.pendingCode) S.pendingCode = makeCode();
    var items = lines.map(function (l) { return { id: l.item.id, name: l.item.name, price: effPrice(l.item), qty: l.qty }; });
    var total = items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var order = {
      code: S.pendingCode, type: f.type, table: f.type === 'dinein' ? table.slice(0, 20) : '',
      customerName: name.slice(0, 40), note: f.note.trim().slice(0, 200), items: items, total: total
    };
    S.sending = true; S.busy = tr('sending2'); render();
    try {
      var id = await DB.createOrder(S.pendingId, order);
      lsSet('cafe_name', name);
      S.activeId = id; lsSet('cafe_active', id);
      S.active = null; S.cart = {}; S.sheet = false; S.view = 'track';
      S.pendingId = null; S.pendingCode = null; S.form.note = '';
      watchActive();
    } catch (e) {
      toast(tr('sendFail'));
    }
    S.sending = false; S.busy = ''; render();
  }

  function setOrderStatus(id, to) {
    S.fresh.delete(id);
    S.confirm = null;
    var extra = {}, o = S.orders.filter(function (x) { return x.id === id; })[0];
    // The salesman who takes an order on is the one it is counted for.
    if (to === 'preparing' && o && !o.soldBy && S.user) { extra.soldBy = S.user.uid; extra.soldByName = S.user.name || S.user.email; }
    DB.setStatus(id, to, extra).catch(function (e) { toast(errText(e)); });
  }

  /* ---- counter: new order ---- */
  function changePos(id, delta) {
    var item = findItem(id);
    if (!item || item.available === false) return;
    var q = Math.max(0, Math.min(50, (S.pos.cart[id] || 0) + delta));
    if (q) S.pos.cart[id] = q; else delete S.pos.cart[id];
  }
  async function placePos() {
    var p = S.pos, lines = posLines();
    if (!lines.length) return;
    if (p.type === 'dinein' && !String(p.table).trim()) { toast('Enter the table number'); return; }
    var items = lines.map(function (l) { return { id: l.item.id, name: l.item.name, price: effPrice(l.item), qty: l.qty }; });
    var total = items.reduce(function (t, i) { return t + i.price * i.qty; }, 0);
    var code = makeCode();
    var order = {
      code: code, type: p.type, table: p.type === 'dinein' ? String(p.table).trim().slice(0, 20) : '', customerName: String(p.name).trim().slice(0, 40),
      note: String(p.note).trim().slice(0, 200), items: items, total: total, status: 'preparing', source: 'counter',
      soldBy: S.user.uid, soldByName: S.user.name || S.user.email
    };
    try {
      await withBusy('Saving…', async function () {
        var id = DB.newOrderId();
        await DB.createOrder(id, order);
        S.seen.add(id);
      });
      S.pos = { cart: {}, type: p.type, table: '', name: '', note: '' };
      S.tab = 'orders'; S.col = 'preparing';
      toast('Order #' + code + ' placed');
    } catch (e) { toast(errText(e)); }
    render();
  }

  /* ---- photos: shrink to a small square JPEG so it stays light on phones ---- */
  function shrinkImage(file, wide) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var W = wide ? 640 : 400, H = wide ? 360 : 400, cap = wide ? 90000 : 60000, c = document.createElement('canvas'); c.width = W; c.height = H;
        var x = c.getContext('2d'), r = Math.max(W / im.width, H / im.height), w = im.width * r, h = im.height * r;
        x.fillStyle = '#3a0510'; x.fillRect(0, 0, W, H);
        x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
        var q = 0.8, out = c.toDataURL('image/jpeg', q);
        while (out.length > cap && q > 0.4) { q -= 0.08; out = c.toDataURL('image/jpeg', q); }
        URL.revokeObjectURL(url); resolve(out);
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('That file is not a picture.')); };
      im.src = url;
    });
  }

  function openItemModal(id) {
    var it = id ? S.menu.filter(function (i) { return i.id === id; })[0] : null;
    S.modal = {
      id: id || null,
      kind: 'item',
      data: it ? { name: it.name || '', nameUr: it.nameUr || '', price: it.price, category: it.category || '', categoryUr: it.categoryUr || '', desc: it.desc || '', img: it.img || '',
          discount: Number(it.discount) > 0 ? it.discount : '', discountType: it.discountType === 'amt' ? 'amt' : 'pct' }
        : { name: '', nameUr: '', price: '', category: '', categoryUr: '', desc: '', img: '', discount: '', discountType: 'pct' }
    };
    S.confirm = null;
  }
  function openDealModal(id) {
    var it = id ? S.deals.filter(function (i) { return i.id === id; })[0] : null;
    S.modal = {
      id: id || null, kind: 'deal',
      data: it ? { name: it.name || '', nameUr: it.nameUr || '', price: it.price, desc: it.desc || '', img: it.img || '', until: it.until || '',
          discount: Number(it.discount) > 0 ? it.discount : '', discountType: it.discountType === 'amt' ? 'amt' : 'pct' }
        : { name: '', nameUr: '', price: '', desc: '', img: '', until: '', discount: '', discountType: 'pct' }
    };
    S.confirm = null;
  }
  async function saveDeal() {
    var m = S.modal, d = m.data, name = String(d.name || '').trim(), price = Number(d.price);
    if (!name) { toast('Enter the deal name'); return; }
    if (String(d.price).trim() === '' || !(price >= 0)) { toast('Enter a valid price'); return; }
    var dc = readDiscount(d, price);
    if (dc.err) { toast(dc.err); return; }
    var data = { name: name, nameUr: String(d.nameUr || '').trim(), price: price, discount: dc.discount, discountType: dc.discountType,
      desc: String(d.desc || '').trim(), until: String(d.until || ''), img: d.img || '' };
    if (!m.id) {
      data.active = true;
      data.order = S.deals.reduce(function (mx, i) { return Math.max(mx, i.order || 0); }, 0) + 1;
    }
    try { await withBusy('Saving…', function () { return DB.saveDeal(m.id, data); }); S.modal = null; toast('Deal saved'); } catch (e) { toast(errText(e)); }
    render();
  }

  async function saveItem() {
    if (S.modal.kind === 'deal') return saveDeal();
    if (S.modal.kind === 'pay') return savePay();
    var m = S.modal, d = m.data, name = String(d.name || '').trim(), price = Number(d.price);
    if (!name) { toast('Enter the item name'); return; }
    if (String(d.price).trim() === '' || !(price >= 0)) { toast('Enter a valid price'); return; }
    var dc = readDiscount(d, price);
    if (dc.err) { toast(dc.err); return; }
    var cat = String(d.category || '').trim() || 'Menu', catUr = String(d.categoryUr || '').trim();
    if (!catUr) {
      var same = S.menu.filter(function (i) { return (i.category || 'Menu') === cat && i.categoryUr; })[0];
      if (same) catUr = same.categoryUr;
    }
    var data = { name: name, nameUr: String(d.nameUr || '').trim(), price: price, category: cat, categoryUr: catUr, desc: String(d.desc || '').trim(), img: d.img || '',
      discount: dc.discount, discountType: dc.discountType };
    if (!m.id) {
      data.available = true;
      data.order = S.menu.reduce(function (mx, i) { return Math.max(mx, i.order || 0); }, 0) + 1;
    }
    try { await withBusy('Saving…', function () { return DB.saveItem(m.id, data); }); S.modal = null; toast('Saved'); } catch (e) { toast(errText(e)); }
    render();
  }

  async function addStaff() {
    var f = S.staffForm, name = String(f.name || '').trim(), user = String(f.username || '').trim().toLowerCase(), pw = String(f.password || '');
    if (!name) { toast('Enter the salesman name'); return; }
    if (!/^[a-z0-9._-]{3,20}$/.test(user)) { toast('Username: 3–20 letters or numbers, no spaces'); return; }
    if (pw.length < 6) { toast('Password must be at least 6 characters'); return; }
    try {
      await withBusy('Adding…', function () { return DB.createStaff({ name: name, username: user, password: pw }); });
      S.staffForm = { name: '', username: '', password: '' };
      toast(name + ' added. Username: ' + user);
    } catch (e) { toast(errText(e)); }
    render();
  }

  function act(name, el) {
    var id = el.getAttribute('data-id'), v = el.getAttribute('data-v');
    switch (name) {
      case 'lang': S.lang = S.lang === 'ur' ? 'en' : 'ur'; lsSet('cafe_lang', S.lang); break;
      case 'cat': S.cat = v; break;
      case 'posCat': S.posCat = v; break;
      case 'posInc': changePos(id, 1); break;
      case 'posDec': changePos(id, -1); break;
      case 'posType': S.pos.type = v; break;
      case 'placePos': placePos(); return;
      case 'rep': S.rep.key = v; if (v !== 'custom') loadReport(v); break;
      case 'repRefresh': loadReport(); return;
      case 'repApply': loadReport('custom'); return;
      case 'csv': downloadCsv(); return;
      case 'attIn': markAttendance('in'); return;
      case 'attOut': markAttendance('out'); return;
      case 'attRep': S.attRep.key = v; loadAttRep(v); return;
      case 'attRefresh': loadAttRep(); return;
      case 'attCsv': attCsv(); return;
      case 'editPay': openPayModal(id); break;
      case 'payType': if (S.modal) S.modal.data.payType = v === 'daily' ? 'daily' : 'monthly'; break;
      case 'payMonth': S.pay.month = shiftMonth(S.pay.month || curMonth(), Number(v)); if (S.pay.month > curMonth()) S.pay.month = curMonth(); loadPay(); return;
      case 'saveRules': saveRules(); return;
      case 'slipOpen': openOwnerSlip(id); break;
      case 'slipSave': slipSave(false); return;
      case 'slipPaid': slipSave(true); return;
      case 'slipReopen': slipReopen(); return;
      case 'slipPrint': slipPrint(); return;
      case 'slipClose': S.slip = null; break;
      case 'mySlip': openMySlip(v); return;
      case 'leaveSend': sendLeave(); return;
      case 'leaveDel': DB.deleteLeave(id).then(function () { toast('Request withdrawn'); }, function (e) { toast(errText(e)); }); return;
      case 'leaveSet': DB.decideLeave(id, v, '').then(function () { toast('Saved'); }, function (e) { toast(errText(e)); }); return;
      case 'geoHere': geoHere(); return;
      case 'geoSave': geoSave(); return;
      case 'attDel':
        if (S.confirm === 'attdel:' + id) {
          S.confirm = null;
          DB.deleteAttendance(id).then(function () { toast('Record deleted'); loadAttRep(); }, function (e) { toast(errText(e)); });
          return;
        }
        S.confirm = 'attdel:' + id;
        setTimeout(function () { if (S.confirm === 'attdel:' + id) { S.confirm = null; render(); } }, 3000);
        break;
      case 'addStaff': addStaff(); return;
      case 'photoRemove': if (S.modal) S.modal.data.img = ''; break;
      case 'inc': changeCart(id, 1); break;
      case 'dec': changeCart(id, -1); break;
      case 'openSheet': S.sheet = true; break;
      case 'closeSheet': S.sheet = false; break;
      case 'type': S.form.type = v; S.pendingId = null; break;
      case 'place': placeOrder(); return;
      case 'track': S.view = 'track'; break;
      case 'back': S.view = 'menu'; break;
      case 'newOrder': clearActive(); break;
      case 'goto': location.hash = '#' + el.getAttribute('data-to'); return;
      case 'resetDemo': if (DB.reset) { DB.reset(); S.orders = []; S.seen = new Set(); S.cart = {}; S.rep.loaded = false; clearActive(); } break;
      // counter
      case 'login': doLogin(); return;
      case 'logout': DB.logout(); S.tab = 'orders'; S.rep.loaded = false; S.att.loaded = false; S.att.msg = null; S.attRep.loaded = false; S.geoForm = null; S.pay.loaded = false; S.pay.rulesForm = null; S.myPay.loaded = false; S.slip = null; break;
      case 'sound': S.sound = !S.sound; unlockAudio(); if (S.sound) beep(); break;
      case 'tab': S.tab = v; S.modal = null; S.confirm = null; if (v === 'settings') S.setForm = null; if (v === 'attendance') { S.geoForm = null; S.att.msg = null; if (isOwner()) loadAttRep(S.attRep.key); else loadAttMine(); return; } if (v === 'payroll') { S.pay.rulesForm = null; loadPay(); return; } if (v === 'mypay') { loadMyPay(); return; } if (v === 'reports' && !S.rep.loaded && !S.rep.loading) { loadReport(S.rep.key); return; } break;
      case 'col': S.col = v; break;
      case 'status': setOrderStatus(id, el.getAttribute('data-to')); return;
      case 'cancelOrder':
        if (S.confirm === 'cancel:' + id) { setOrderStatus(id, 'cancelled'); return; }
        S.confirm = 'cancel:' + id;
        setTimeout(function () { if (S.confirm === 'cancel:' + id) { S.confirm = null; render(); } }, 3000);
        break;
      case 'newItem': openItemModal(null); break;
      case 'editItem': openItemModal(id); break;
      case 'newDeal': openDealModal(null); break;
      case 'editDeal': openDealModal(id); break;
      case 'discType': if (S.modal) S.modal.data.discountType = v === 'amt' ? 'amt' : 'pct'; break;
      case 'closeModal': S.modal = null; S.confirm = null; break;
      case 'saveItem': saveItem(); return;
      case 'delItem':
        if (S.confirm === 'del:' + S.modal.id) {
          var did = S.modal.id, isDeal = S.modal.kind === 'deal';
          (isDeal ? DB.deleteDeal(did) : DB.deleteItem(did)).then(function () { S.modal = null; S.confirm = null; render(); }, function (e) { toast(errText(e)); });
          return;
        }
        S.confirm = 'del:' + S.modal.id;
        setTimeout(function () { if (S.confirm === 'del:' + (S.modal && S.modal.id)) { S.confirm = null; render(); } }, 3000);
        break;
      case 'seed': DB.seedMenu().catch(function (e) { toast(errText(e)); }); return;
      case 'saveSettings':
        var f = S.setForm;
        DB.saveSettings({
          name: String(f.name || '').trim() || DEF.name, nameUr: String(f.nameUr || '').trim(),
          tables: Math.max(0, Math.min(200, Number(f.tables) || 0)), currency: String(f.currency || '').trim() || 'Rs', accepting: !!f.accepting
        }).then(function () { toast('Saved'); }, function (e) { toast(errText(e)); });
        return;
      case 'printQR': try { window.print(); } catch (e) { toast('Printing is not available here'); } return;
      default: return;
    }
    render();
  }

  async function doLogin() {
    var email = (document.getElementById('l_email') || {}).value || '', pw = (document.getElementById('l_pw') || {}).value || '';
    if (!email.trim() || !pw) { S.loginErr = 'Enter your username and password'; render(); return; }
    S.loginBusy = true; S.loginErr = ''; render();
    try { await DB.login(email.trim(), pw); S.loginErr = ''; }
    catch (e) {
      var c = String(e && e.code || '');
      S.loginErr = /invalid|wrong|user-not-found|credential/.test(c) ? 'Wrong username or password' : (c.indexOf('network') >= 0 ? 'No internet connection' : errText(e));
    }
    S.loginBusy = false; render();
  }

  /* ------------------------------ counter data ------------------------------ */
  function startCounter() {
    if (S.counterStarted) return;
    S.counterStarted = true;
    DB.onAuth(function (u) {
      S.user = u; S.authReady = true;
      if (u && u.role) subscribeOrders(); else unsubscribeOrders();
      if (u && u.role) subscribeLeaves(); else unsubscribeLeaves();
      if (u && u.role === 'owner') subscribeStaff(); else unsubscribeStaff();
      render();
    });
    keepAwake();
  }
  function subscribeOrders() {
    if (S.unsubOrders) return;
    S.ordersErr = null;
    S.unsubOrders = DB.watchTodayOrders(function (list) {
      if (S.seenInit) {
        var fresh = list.filter(function (o) { return o.status === 'new' && !S.seen.has(o.id); });
        if (fresh.length) { fresh.forEach(function (o) { S.fresh.add(o.id); }); beep(); }
      }
      list.forEach(function (o) { S.seen.add(o.id); });
      S.seenInit = true;
      S.orders = list; S.ordersLoaded = true; S.ordersErr = null;
      render();
    }, function (e) { S.ordersErr = e; S.ordersLoaded = true; render(); });
  }
  function subscribeLeaves() {
    if (S.unsubLeaves) return;
    var set = function (list) { S.leaves = list; render(); };
    S.unsubLeaves = isOwner() ? DB.watchLeaves(set, function () { /* ignore */ }) : DB.watchMyLeaves(S.user.uid, set, function () { /* ignore */ });
  }
  function unsubscribeLeaves() {
    if (S.unsubLeaves) { S.unsubLeaves(); S.unsubLeaves = null; }
    S.leaves = [];
  }
  function pendingLeaves() { return S.leaves.filter(function (l) { return l.status === 'pending'; }).length; }
  function subscribeStaff() {
    if (S.unsubStaff) return;
    S.staffErr = null;
    S.unsubStaff = DB.watchStaff(function (list) { S.staff = list; S.staffLoaded = true; S.staffErr = null; render(); },
      function (e) { S.staffErr = e; S.staffLoaded = true; render(); });
  }
  function unsubscribeStaff() {
    if (S.unsubStaff) { S.unsubStaff(); S.unsubStaff = null; }
    S.staff = []; S.staffLoaded = false;
  }
  function unsubscribeOrders() {
    if (S.unsubOrders) { S.unsubOrders(); S.unsubOrders = null; }
    S.orders = []; S.ordersLoaded = false; S.seenInit = false; S.seen = new Set();
  }
  var wakeLock = null;
  function keepAwake() {
    try {
      if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; }, function () { /* ignore */ });
    } catch (e) { /* ignore */ }
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && S.route === 'counter' && S.user) keepAwake();
  });

  /* ------------------------------ events ------------------------------ */
  $app.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (el && $app.contains(el)) act(el.getAttribute('data-act'), el);
  });
  $app.addEventListener('input', function (e) {
    var el = e.target, p = el.getAttribute && el.getAttribute('data-bind');
    if (!p) return;
    setPath(S, p, el.type === 'checkbox' ? el.checked : el.value);
    if (p.indexOf('form.') === 0) { S.pendingId = null; }
    if (el.getAttribute('data-rerender')) render();
  });
  $app.addEventListener('change', function (e) {
    var el = e.target, p = el.getAttribute && el.getAttribute('data-bind');
    if (p && el.type === 'checkbox') setPath(S, p, el.checked);
    var ch = el.getAttribute && el.getAttribute('data-change');
    if (ch === 'rerender') { render(); return; }
    if (ch === 'staffActive') {
      DB.setStaffActive(el.getAttribute('data-id'), el.checked).catch(function (err) { toast(errText(err)); el.checked = !el.checked; });
      return;
    }
    if (ch === 'photo') {
      var file = el.files && el.files[0];
      if (!file) return;
      withBusy('Processing photo…', function () { return shrinkImage(file, !!(S.modal && S.modal.kind === 'deal')); }).then(function (data) {
        if (S.modal) { S.modal.data.img = data; render(); }
      }, function (err) { toast(err.message || 'Could not use that photo'); });
      return;
    }
    if (ch === 'dealActive') {
      DB.saveDeal(el.getAttribute('data-id'), { active: el.checked }).catch(function (err) { toast(errText(err)); el.checked = !el.checked; });
      return;
    }
    if (ch === 'avail') {
      DB.saveItem(el.getAttribute('data-id'), { available: el.checked }).catch(function (err) { toast(errText(err)); el.checked = !el.checked; });
    }
  });
  $app.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.getAttribute && e.target.getAttribute('data-keyenter') === 'login') { e.preventDefault(); doLogin(); }
  });
  window.addEventListener('hashchange', function () {
    S.route = currentRoute();
    if (S.route === 'counter') startCounter();
    render();
  });

  /* ------------------------------ boot ------------------------------ */
  DB.watchSettings(function (s) { S.settings = Object.assign({}, DEF, s || {}); if (S.route === 'counter' && S.tab !== 'settings') S.setForm = null; render(); },
    function (e) { S.dbErr = e; render(); });
  DB.watchMenu(function (list) { S.menu = list; S.menuLoaded = true; S.dbErr = null; pruneCart(); render(); },
    function (e) { S.dbErr = e; S.menuLoaded = true; render(); });
  DB.watchDeals(function (list) { S.deals = list; S.dealsLoaded = true; pruneCart(); render(); },
    function () { S.deals = []; S.dealsLoaded = true; render(); });
  if (S.activeId) { S.view = 'track'; watchActive(); }
  if (S.route === 'counter') startCounter();
  setInterval(function () { if (S.route === 'counter' && S.user && !S.modal && !document.hidden) render(); }, 30000);
  render();
})();
