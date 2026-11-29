/* Minimal QR Code generator: byte mode, error correction level M, versions 1-10.
   Usage: QR.svg("https://example.com/?t=5")  -> SVG string
          QR.make(text) -> { size, get(x, y) } */
(function () {
  'use strict';

  // Index = version (1..10), level M.
  var ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  var NUM_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

  function rawModules(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) {
      var n = Math.floor(v / 7) + 2;
      r -= (25 * n - 10) * n - 55;
      if (v >= 7) r -= 36;
    }
    return r;
  }

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }

  function rsDivisor(degree) {
    var result = [];
    for (var i = 0; i < degree; i++) result.push(0);
    result[degree - 1] = 1;
    var root = 1;
    for (var k = 0; k < degree; k++) {
      for (var j = 0; j < result.length; j++) {
        result[j] = gfMul(result[j], root);
        if (j + 1 < result.length) result[j] ^= result[j + 1];
      }
      root = gfMul(root, 2);
    }
    return result;
  }

  function rsRemainder(data, divisor) {
    var result = divisor.map(function () { return 0; });
    data.forEach(function (b) {
      var factor = b ^ result.shift();
      result.push(0);
      divisor.forEach(function (coef, i) { result[i] ^= gfMul(coef, factor); });
    });
    return result;
  }

  function getBit(x, i) { return ((x >>> i) & 1) !== 0; }

  function utf8(text) {
    if (window.TextEncoder) return Array.prototype.slice.call(new TextEncoder().encode(text));
    var s = unescape(encodeURIComponent(text)), out = [];
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  function dataCodewords(bytes) {
    for (var ver = 1; ver <= 10; ver++) {
      var cap = Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];
      var ccBits = ver <= 9 ? 8 : 16;
      if (Math.ceil((4 + ccBits + bytes.length * 8) / 8) <= cap) {
        var bits = [];
        var push = function (val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
        push(4, 4);
        push(bytes.length, ccBits);
        bytes.forEach(function (b) { push(b, 8); });
        push(0, Math.min(4, cap * 8 - bits.length));
        push(0, (8 - bits.length % 8) % 8);
        var cw = [];
        for (var i = 0; i < bits.length; i += 8) {
          var v = 0;
          for (var j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
          cw.push(v);
        }
        for (var pad = 0xec; cw.length < cap; pad ^= 0xec ^ 0x11) cw.push(pad);
        return { ver: ver, cw: cw };
      }
    }
    throw new Error('Text is too long for the QR code');
  }

  function addEccAndInterleave(data, ver) {
    var nb = NUM_BLOCKS[ver], ecl = ECC_PER_BLOCK[ver];
    var raw = Math.floor(rawModules(ver) / 8);
    var numShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
    var div = rsDivisor(ecl), blocks = [], k = 0;
    for (var i = 0; i < nb; i++) {
      var datLen = shortLen - ecl + (i < numShort ? 0 : 1);
      var dat = data.slice(k, k + datLen);
      k += datLen;
      var ecc = rsRemainder(dat, div);
      if (i < numShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var out = [];
    for (var c = 0; c < blocks[0].length; c++) {
      for (var j = 0; j < blocks.length; j++) {
        if (c !== shortLen - ecl || j >= numShort) out.push(blocks[j][c]);
      }
    }
    return out;
  }

  function alignPositions(ver, size) {
    if (ver === 1) return [];
    var n = Math.floor(ver / 7) + 2;
    var step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
    var res = [6];
    for (var pos = size - 7; res.length < n; pos -= step) res.splice(1, 0, pos);
    return res;
  }

  function maskBit(m, x, y) {
    switch (m) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return x * y % 2 + x * y % 3 === 0;
      case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
      default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
    }
  }

  function penalty(mod, size) {
    var total = 0, x, y, run, i;
    // Rule 1: runs of 5+ in rows and columns
    for (var dir = 0; dir < 2; dir++) {
      for (y = 0; y < size; y++) {
        run = 1;
        for (x = 1; x < size; x++) {
          var a = dir ? mod[x][y] : mod[y][x], b = dir ? mod[x - 1][y] : mod[y][x - 1];
          if (a === b) { run++; if (run === 5) total += 3; else if (run > 5) total += 1; } else run = 1;
        }
      }
    }
    // Rule 2: 2x2 blocks
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
      var c = mod[y][x];
      if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) total += 3;
    }
    // Rule 3: finder-like patterns
    var p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (dir = 0; dir < 2; dir++) {
      for (y = 0; y < size; y++) {
        for (x = 0; x + 11 <= size; x++) {
          var m1 = true, m2 = true;
          for (i = 0; i < 11; i++) {
            var v = (dir ? mod[x + i][y] : mod[y][x + i]) ? 1 : 0;
            if (v !== p1[i]) m1 = false;
            if (v !== p2[i]) m2 = false;
            if (!m1 && !m2) break;
          }
          if (m1 || m2) total += 40;
        }
      }
    }
    // Rule 4: dark/light balance
    var dark = 0;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (mod[y][x]) dark++;
    var all = size * size;
    total += (Math.ceil(Math.abs(dark * 20 - all * 10) / all) - 1) * 10;
    return total;
  }

  function make(text) {
    var enc = dataCodewords(utf8(String(text)));
    var ver = enc.ver, size = ver * 4 + 17;
    var all = addEccAndInterleave(enc.cw, ver);
    var mod = [], fn = [], i, j;
    for (i = 0; i < size; i++) {
      mod.push(new Array(size).fill(false));
      fn.push(new Array(size).fill(false));
    }
    function setFn(x, y, dark) { mod[y][x] = dark; fn[y][x] = true; }

    for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, d !== 2 && d !== 4);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var pos = alignPositions(ver, size), n = pos.length;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
        setFn(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }

    function formatBits(mask) {
      var data = mask; // level M = 0b00
      var rem = data;
      for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var bits = ((data << 10) | rem) ^ 0x5412;
      for (var a = 0; a <= 5; a++) setFn(8, a, getBit(bits, a));
      setFn(8, 7, getBit(bits, 6)); setFn(8, 8, getBit(bits, 7)); setFn(7, 8, getBit(bits, 8));
      for (var b = 9; b < 15; b++) setFn(14 - b, 8, getBit(bits, b));
      for (var c = 0; c < 8; c++) setFn(size - 1 - c, 8, getBit(bits, c));
      for (var d = 8; d < 15; d++) setFn(8, size - 15 + d, getBit(bits, d));
      setFn(8, size - 8, true);
    }
    formatBits(0);

    if (ver >= 7) {
      var rem = ver;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var vbits = (ver << 12) | rem;
      for (i = 0; i < 18; i++) {
        var col = getBit(vbits, i), a = size - 11 + i % 3, b = Math.floor(i / 3);
        setFn(a, b, col); setFn(b, a, col);
      }
    }

    // Place data bits in the zigzag order
    var bi = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (j = 0; j < 2; j++) {
          var x = right - j, upward = ((right + 1) & 2) === 0, y = upward ? size - 1 - vert : vert;
          if (!fn[y][x] && bi < all.length * 8) {
            mod[y][x] = getBit(all[bi >>> 3], 7 - (bi & 7));
            bi++;
          }
        }
      }
    }

    function applyMask(m) {
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        if (!fn[y][x] && maskBit(m, x, y)) mod[y][x] = !mod[y][x];
      }
    }
    var best = 0, bestScore = Infinity;
    for (var m = 0; m < 8; m++) {
      applyMask(m); formatBits(m);
      var s = penalty(mod, size);
      if (s < bestScore) { bestScore = s; best = m; }
      applyMask(m);
    }
    applyMask(best); formatBits(best);

    return { size: size, get: function (x, y) { return mod[y][x]; } };
  }

  function svg(text, opts) {
    opts = opts || {};
    var margin = opts.margin == null ? 3 : opts.margin;
    var q = make(text), n = q.size, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (q.get(x, y)) d += 'M' + (x + margin) + ',' + (y + margin) + 'h1v1h-1z';
    }
    var t = n + margin * 2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + ' ' + t +
      '" shape-rendering="crispEdges" role="img"><rect width="' + t + '" height="' + t +
      '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  window.QR = { make: make, svg: svg };
})();
