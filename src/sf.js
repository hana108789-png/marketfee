/* sellerfee core: languages, common UI strings, field helpers. Market files register into SF.MARKETS. */
(function (root) {
  var SF = root.SF = { MARKETS: [], UPDATED: '2026-09-09' };
  SF.LANGS = ['en', 'de', 'fr', 'it', 'es', 'nl', 'ja', 'ko'];
  SF.LOCALE = { en: 'en-US', de: 'de-DE', fr: 'fr-FR', it: 'it-IT', es: 'es-ES', nl: 'nl-NL', ja: 'ja-JP', ko: 'ko-KR' };
  SF.n = function (x) { var y = Number(x); return isFinite(y) ? y : 0; };
  SF.extra = function (v, i) { return Number(String(v.cat).split('+')[i] || 0); };
  SF.add = function (m) { SF.MARKETS.push(m); };
  SF.get = function (id) { return SF.MARKETS.filter(function (m) { return m.id === id; })[0]; };
  SF.langsOf = function (m) { return SF.LANGS.filter(function (l) { return m.s[l]; }); };

  // Shared by the single-market calculator and the comparison table.
  SF.defaults = function (m) { var v = {}; m.fields.forEach(function (f) { v[f.k] = f.d; }); SF.derive(m, v); return v; };

  // The product itself follows the visitor between pages; fee settings stay per market.
  // Keyed by currency so a ₩29,900 product never lands in a EUR calculator.
  // Fields shown up front; everything else folds into an 'advanced' disclosure.
  SF.PRIMARY = ['price', 'shipping', 'cost', 'shipCost', 'cat', 'cond', 'commission', 'target'];
  SF.isPrimary = function (m, f) { return SF.PRIMARY.indexOf(f.k) >= 0 || (m.primary && m.primary.indexOf(f.k) >= 0); };

  SF.PRODUCT = ['price', 'shipping', 'cost', 'shipCost'];
  var pkey = function (cur) { return 'sf:p:' + cur; };
  SF.loadProduct = function (cur, v) {
    try {
      var p = JSON.parse(localStorage.getItem(pkey(cur)) || 'null');
      if (p) SF.PRODUCT.forEach(function (k) { if (k in v && p[k] !== undefined && p[k] !== '') v[k] = p[k]; });
    } catch (e) {}
    return v;
  };
  SF.saveProduct = function (cur, v) {
    var o = {};
    SF.PRODUCT.forEach(function (k) { if (v[k] !== undefined) o[k] = v[k]; });
    try { localStorage.setItem(pkey(cur), JSON.stringify(o)); } catch (e) {}
  };
  SF.clearProduct = function (cur) { try { localStorage.removeItem(pkey(cur)); } catch (e) {} };

  // A select with `sets` writes its option value into another field (category -> commission %).
  // Values may carry variants "7|8|10" chosen by `cond`, and extras after "+" that fees() reads.
  SF.derive = function (m, v, k) {
    m.fields.forEach(function (f) {
      if (!f.sets) return;
      if (k !== undefined && k !== f.k && k !== 'cond') return;
      var opt = (f.o || []).filter(function (o) { return String(o.v) === String(v[f.k]); })[0];
      if (!opt) return;
      var parts = String(opt.v).split('+')[0].split('|');
      v[f.sets] = Number(parts[Math.min(SF.n(v.cond), parts.length - 1)]);
    });
    if (m.derive) m.derive(v, k);
  };

  // Saved inputs keep the rate of the day they were saved. When a category's rate has changed since,
  // move them to today's rate, unless the visitor had typed a rate of their own.
  SF.refreshRates = function (m, v, idx) {
    m.fields.forEach(function (f) {
      if (!f.sets) return;
      var i = idx && idx[f.k] !== undefined ? idx[f.k] : f.o.map(function (o) { return String(o.v); }).indexOf(String(f.d));
      var o = f.o[i], was = String(v[f.k]);
      if (!o || String(o.v) === was) return;
      var p = was.split('+')[0].split('|');
      v[f.k] = o.v;
      if (SF.n(v[f.sets]) === Number(p[Math.min(SF.n(v.cond), p.length - 1)])) SF.derive(m, v, f.k);
    });
    return v;
  };

  SF.calc = function (m, v) {
    var n = SF.n;
    var rev = n(v.price) + n(v.shipping);
    var fees = m.fees(v).filter(function (x) { return n(x.a) !== 0; });
    var total = fees.reduce(function (acc, x) { return acc + n(x.a); }, 0);
    var payout = rev - total, spend = n(v.cost) + n(v.shipCost), profit = payout - spend;
    return { rev: rev, fees: fees, total: total, payout: payout, profit: profit, margin: rev ? profit / rev : 0, roi: spend ? profit / spend : 0 };
  };

  // Price where profit == target. Bisection: fees are piecewise but profit rises with price.
  SF.solve = function (m, v, target) {
    var lo = 0, hi = Math.max(100, (SF.n(v.cost) + SF.n(v.shipCost) + target) * 5, SF.n(v.price) * 5);
    for (var i = 0; i < 60; i++) {
      var mid = (lo + hi) / 2, o = {};
      for (var k in v) o[k] = v[k];
      o.price = mid;
      if (SF.calc(m, o).profit < target) lo = mid; else hi = mid;
    }
    return hi;
  };

  // Price where margin (profit ÷ revenue) reaches `rate`; null when fees alone already take that much.
  SF.solveMargin = function (m, v, rate) {
    var at = function (p) { var o = {}; for (var k in v) o[k] = v[k]; o.price = p; return SF.calc(m, o).margin; };
    var lo = 0, hi = Math.max(100, (SF.n(v.cost) + SF.n(v.shipCost)) * 2);
    while (at(hi) < rate) { hi *= 2; if (hi > 1e12) return null; }
    for (var i = 0; i < 60; i++) { var mid = (lo + hi) / 2; if (at(mid) < rate) lo = mid; else hi = mid; }
    return hi;
  };

  SF.COUNTRY = {
  'US': { 'en': 'United States', 'ko': '미국', 'ja': 'アメリカ', 'de': 'USA', 'fr': 'États-Unis', 'it': 'Stati Uniti', 'es': 'Estados Unidos', 'nl': 'Verenigde Staten' },
  'KR': {
    'en': 'South Korea',
    'ko': '한국',
    'ja': '韓国',
    'de': 'Südkorea',
    'fr': 'Corée du Sud',
    'it': 'Corea del Sud',
    'es': 'Corea del Sur',
    'nl': 'Zuid-Korea'
  },
  'JP': {
    'en': 'Japan',
    'ko': '일본',
    'ja': '日本',
    'de': 'Japan',
    'fr': 'Japon',
    'it': 'Giappone',
    'es': 'Japón',
    'nl': 'Japan'
  },
  'DE': {
    'en': 'Germany',
    'ko': '독일',
    'ja': 'ドイツ',
    'de': 'Deutschland',
    'fr': 'Allemagne',
    'it': 'Germania',
    'es': 'Alemania',
    'nl': 'Duitsland'
  },
  'FR': {
    'en': 'France',
    'ko': '프랑스',
    'ja': 'フランス',
    'de': 'Frankreich',
    'fr': 'France',
    'it': 'Francia',
    'es': 'Francia',
    'nl': 'Frankrijk'
  },
  'NL': {
    'en': 'Netherlands & Belgium',
    'ko': '네덜란드·벨기에',
    'ja': 'オランダ・ベルギー',
    'de': 'Niederlande & Belgien',
    'fr': 'Pays-Bas & Belgique',
    'it': 'Paesi Bassi e Belgio',
    'es': 'Países Bajos y Bélgica',
    'nl': 'Nederland & België'
  },
  'EU': {
    'en': 'Europe (multi-country)',
    'ko': '유럽 (여러 나라)',
    'ja': 'ヨーロッパ（複数国）',
    'de': 'Europa (mehrere Länder)',
    'fr': 'Europe (plusieurs pays)',
    'it': 'Europa (più paesi)',
    'es': 'Europa (varios países)',
    'nl': 'Europa (meerdere landen)'
  }
};
  SF.HOMECOUNTRY = {'ko':'KR','ja':'JP','de':'DE','fr':'FR','nl':'NL','it':'EU','es':'EU','en':''};


  // Markup builders shared by the generator and the browser, so the HTML shipped in the page
  // is byte-identical to what the runtime would draw. Without this the empty form/results
  // containers fill in after load and shove the whole page down (CLS was 1.0).
  SF.esc = function (x) {
    return String(x).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  };
  SF.fmt = function (m, lang) {
    var zero = m.currency === "JPY" || m.currency === "KRW";
    return new Intl.NumberFormat(SF.LOCALE[lang], { style: "currency", currency: m.currency, maximumFractionDigits: zero ? 0 : 2 });
  };
  SF.labels = function (m, lang) {
    var t = SF.I18N[lang], s = m.s[lang] || m.s.en;
    return {
      t: t, s: s,
      field: function (f) { return (s.f && s.f[f.l]) || t[f.l] || f.l; },
      opt: function (o) { return typeof o.l === "number" ? s.cats[o.l] : ((s.o && s.o[o.l]) || t[o.l] || o.l); },
      fee: function (k) { return (s.fee && s.fee[k]) || t[k] || k; }
    };
  };

  // idx: { fieldKey: selectedIndex } for selects. Option values are rates, and several categories
  // can share a rate, so the value alone cannot say which category was chosen.
  SF.formHtml = function (m, lang, v, idx) {
    var L = SF.labels(m, lang), esc = SF.esc, fmt = SF.fmt(m, lang), n = SF.n;
    idx = idx || {};
    var zero = m.currency === "JPY" || m.currency === "KRW";
    var unit = function (f) { return f.u === "cur" ? (n(v[f.k]) ? fmt.format(n(v[f.k])) : m.currency) : (f.u || ""); };
    var one = function (f) {
      var id = "f_" + f.k;
      if (f.t === "sel") {
        return "<label for=\"" + id + "\">" + esc(L.field(f)) + "</label><select id=\"" + id + "\" data-k=\"" + f.k + "\">" +
          f.o.map(function (o, i) {
            var sel = idx[f.k] !== undefined ? i === idx[f.k] : String(o.v) === String(v[f.k]);
            return "<option value=\"" + esc(String(o.v)) + "\"" + (sel ? " selected" : "") + ">" + esc(L.opt(o)) + "</option>";
          }).join("") + "</select>";
      }
      return "<label for=\"" + id + "\">" + esc(L.field(f)) + "</label><div class=\"in\"><input id=\"" + id +
        "\" data-k=\"" + f.k + "\" type=\"number\" inputmode=\"decimal\" min=\"0\" step=\"" +
        (f.step || (zero && f.u === "cur" ? "1" : "any")) + "\" value=\"" + esc(String(v[f.k])) +
        "\"><span data-u=\"" + f.k + "\">" + esc(unit(f)) + "</span></div>";
    };
    var primary = m.fields.filter(function (f) { return SF.isPrimary(m, f); });
    var advanced = m.fields.filter(function (f) { return !SF.isPrimary(m, f); });
    return primary.map(one).join("") +
      (advanced.length ? "<details class=\"adv\"><summary>" + esc(L.t.advanced) + "</summary><div>" + advanced.map(one).join("") + "</div></details>" : "") +
      "<button type=\"button\" id=\"reset\">" + esc(L.t.reset) + "</button>";
  };

  // How the two headline numbers are reached, written out with the visitor's own figures.
  // Every market goes through SF.calc, so these two lines hold for all of them.
  function formula(L, v, r, fmt) {
    var esc = SF.esc, n = SF.n, t = L.t;
    var lbl = function (k) { return esc(L.field({ l: k })) + " "; };
    var term = function (sign, k, x) { return n(x) ? " " + sign + " " + lbl(k) + fmt.format(n(x)) : ""; };
    return "<div class=\"calc-f\"><span>" + esc(t.formula) + "</span>" +
      "<p>" + lbl("price") + fmt.format(n(v.price)) + term("+", "shipping", v.shipping) +
      " − " + esc(t.feesTotal) + " " + fmt.format(r.total) +
      " = <b>" + esc(t.payout) + " " + fmt.format(r.payout) + "</b></p>" +
      "<p>" + esc(t.payout) + " " + fmt.format(r.payout) + term("−", "cost", v.cost) + term("−", "shipCost", v.shipCost) +
      " = <b>" + esc(t.profit) + " " + fmt.format(r.profit) + "</b></p></div>";
  }

  SF.outHtml = function (m, lang, v) {
    var L = SF.labels(m, lang), t = L.t, esc = SF.esc, fmt = SF.fmt(m, lang), n = SF.n;
    var r = SF.calc(m, v), target = n(v.target);
    var pct = function (x) { return (x * 100).toLocaleString(SF.LOCALE[lang], { maximumFractionDigits: 1 }) + " %"; };
    var kpi = function (l, val, cls) { return "<div class=\"kpi " + (cls || "") + "\"><span>" + esc(l) + "</span><b>" + val + "</b></div>"; };
    var need = target > 0
      ? "<div class=\"kpi wide goal\"><span>" + esc(t.requiredPrice) + "</span><b>" + fmt.format(SF.solve(m, v, target)) + "</b></div>"
      : "";
    var tm = n(v.tmargin), pm = tm > 0 ? SF.solveMargin(m, v, tm / 100) : 0;
    if (tm > 0) need += "<div class=\"kpi wide goal\"><span>" + esc(L.field({ l: "tmarginPrice" }).replace("{p}", tm)) + "</span><b>" + (pm === null ? "–" : fmt.format(pm)) + "</b></div>";
    // Wrapped so the panel keeps its full-height background while the numbers themselves
    // follow the scroll (see .stick): with the form beside it, the result stays in view.
    return "<div class=\"stick\"><h2>" + esc(t.results) + "</h2><div class=\"kpis\">" + need +
      kpi(t.payout, fmt.format(r.payout)) +
      kpi(t.profit, fmt.format(r.profit), r.profit >= 0 ? "pos" : "neg") +
      kpi(t.margin, pct(r.margin)) +
      kpi(L.field({ l: "roi" }), pct(r.roi)) + "</div>" +
      "<table class=\"fees\"><caption>" + esc(t.feeBreakdown) + "</caption><tbody>" +
      r.fees.map(function (x) { return "<tr><td>" + esc(L.fee(x.k)) + "</td><td>" + fmt.format(x.a) + "</td></tr>"; }).join("") +
      "<tr class=\"total\"><th>" + esc(t.feesTotal) + "</th><td>" + fmt.format(r.total) + "</td></tr></tbody></table>" +
      formula(L, v, r, fmt) +
      "<p class=\"be\">" + esc(t.breakEven) + ": <b>" + fmt.format(SF.solve(m, v, 0)) + "</b>" +
      "</p></div>";
  };


  // Saved products, newest first. items: [{ n: name, v: every field }]. Figures are recomputed on
  // each render, so a saved product always follows the current fee logic.
  SF.savedHtml = function (m, lang, items) {
    var t = SF.I18N[lang], esc = SF.esc, fmt = SF.fmt(m, lang), n = SF.n;
    return items.map(function (x, i) {
      var r = SF.calc(m, x.v);
      return "<li><button type=\"button\" class=\"load\" data-i=\"" + i + "\"><b>" + esc(x.n) + "</b><span>" + fmt.format(n(x.v.price)) + "</span>" +
        "<span class=\"" + (r.profit >= 0 ? "pos" : "neg") + "\">" + esc(t.profit) + " " + fmt.format(r.profit) + " · " +
        (r.margin * 100).toLocaleString(SF.LOCALE[lang], { maximumFractionDigits: 1 }) + " %</span></button>" +
        "<button type=\"button\" class=\"del\" data-del=\"" + i + "\" aria-label=\"" + esc(t.del) + "\">×</button></li>";
    }).join("");
  };

  // Same idea for the comparison page: ship the table as HTML so nothing jumps on load.
  SF.pname = function (m, lang) { return (m.names && m.names[lang]) || m.platform; };

  // "Same product on other marketplaces": the visitor's figures run through every marketplace of
  // the same country (other marketplaces on their default category), best net profit first.
  // ctx = { ids: [market ids], links: { id: href }, cmp: { href, label } | null } comes from the page,
  // because only the build knows which calculators exist in this language.
  SF.peersHtml = function (m, lang, v, ctx) {
    var t = SF.I18N[lang], esc = SF.esc, fmt = SF.fmt(m, lang);
    var pct = function (x) { return (x * 100).toLocaleString(SF.LOCALE[lang], { maximumFractionDigits: 1 }) + " %"; };
    // With Rocket Growth / FBA the visitor's shipping fields are 0; the others still ship it themselves.
    var fulfil = v.fm !== undefined && String(v.fm) !== "0";
    var rows = ctx.ids.map(function (id) {
      if (id === m.id) return { m: m, r: SF.calc(m, v), me: true };
      var p = SF.get(id), d = SF.defaults(p), shared = {};
      SF.PRODUCT.forEach(function (k) { shared[k] = fulfil && (k === "shipping" || k === "shipCost") ? d[k] : v[k]; });
      return { m: p, r: SF.calc(p, SF.cmpValues(p, shared)) };
    }).sort(function (a, b) { return b.r.profit - a.r.profit; });
    return "<h3>" + esc(t.peersH) + "</h3><ol>" + rows.map(function (x) {
      var name = esc(SF.pname(x.m, lang)), href = ctx.links[x.m.id];
      var label = x.me ? "<b>" + name + "</b> <small>" + esc(t.peersMe) + "</small>" : href ? "<a href=\"" + esc(href) + "\">" + name + "</a>" : name;
      return "<li" + (x.me ? " class=\"me\"" : "") + "><span>" + label + "</span><em class=\"" + (x.r.profit >= 0 ? "pos" : "neg") + "\">" +
        fmt.format(x.r.profit) + "</em><i>" + pct(x.r.margin) + "</i></li>";
    }).join("") + "</ol><p>" + esc(t.peersNote) + (ctx.cmp ? " <a href=\"" + esc(ctx.cmp.href) + "\">" + esc(ctx.cmp.label) + " →</a>" : "") + "</p>";
  };

  SF.cmpValues = function (m, shared, cats) {
    var v = SF.defaults(m);
    SF.PRODUCT.forEach(function (k) { if (k in v && shared[k] !== undefined) v[k] = shared[k]; });
    var f = m.fields.filter(function (x) { return x.k === "cat"; })[0];
    if (f && cats && cats[m.id] !== undefined && f.o[cats[m.id]]) { v.cat = f.o[cats[m.id]].v; SF.derive(m, v, "cat"); }
    return v;
  };
  SF.cmpDefaults = function (g) {
    var markets = g.markets.map(SF.get);
    var base = markets[0] ? SF.defaults(markets[0]) : {};
    var shared = {}, cats = {};
    SF.PRODUCT.forEach(function (k) { shared[k] = base[k] !== undefined ? base[k] : 0; });
    markets.forEach(function (m) {
      var f = m.fields.filter(function (x) { return x.k === "cat"; })[0];
      if (f) cats[m.id] = Math.max(0, f.o.map(function (o) { return String(o.v); }).indexOf(String(f.d)));
    });
    return { shared: shared, cats: cats };
  };
  SF.cmpFormHtml = function (g, lang, shared) {
    var t = SF.I18N[lang], esc = SF.esc, n = SF.n;
    var zero = g.currency === "JPY" || g.currency === "KRW";
    var fmt = new Intl.NumberFormat(SF.LOCALE[lang], { style: "currency", currency: g.currency, maximumFractionDigits: zero ? 0 : 2 });
    return "<h2>" + esc(t.sharedInputs) + "</h2>" + SF.PRODUCT.map(function (k) {
      var unit = n(shared[k]) ? fmt.format(n(shared[k])) : g.currency;
      // One box per field so phones can lay the four out as a 2×2 grid.
      return "<div class=\"fld\"><label for=\"c_" + k + "\">" + esc(t[k]) + "</label><div class=\"in\"><input id=\"c_" + k +
        "\" data-k=\"" + k + "\" type=\"number\" inputmode=\"decimal\" min=\"0\" step=\"" + (zero ? "1" : "any") +
        "\" value=\"" + esc(String(shared[k])) + "\"><span data-u=\"" + k + "\">" + esc(unit) + "</span></div></div>";
    }).join("") + "<button type=\"button\" id=\"reset\">" + esc(t.reset) + "</button>";
  };
  SF.cmpOutHtml = function (g, lang, shared, cats) {
    var t = SF.I18N[lang], esc = SF.esc;
    var zero = g.currency === "JPY" || g.currency === "KRW";
    var fmt = new Intl.NumberFormat(SF.LOCALE[lang], { style: "currency", currency: g.currency, maximumFractionDigits: zero ? 0 : 2 });
    var pct = function (x) { return (x * 100).toLocaleString(SF.LOCALE[lang], { maximumFractionDigits: 1 }) + " %"; };
    var rows = g.markets.map(SF.get).map(function (m) {
      var v = SF.cmpValues(m, shared, cats);
      return { m: m, v: v, r: SF.calc(m, v) };
    }).sort(function (a, b) { return b.r.profit - a.r.profit; });
    return "<h2>" + esc(t.results) + " <span class=\"sub\">· " + esc(t.bestFirst) + "</span></h2>" +
      "<div class=\"cmpwrap\"><table class=\"cmp\"><thead><tr>" +
      "<th>" + esc(t.marketplace) + "</th><th>" + esc(t.category) + "</th><th>" + esc(t.feesTotal) + "</th>" +
      "<th>" + esc(t.payout) + "</th><th>" + esc(t.profit) + "</th><th>" + esc(t.margin) + "</th>" +
      "</tr></thead><tbody>" + rows.map(function (row, i) {
        var m = row.m, L = SF.labels(m, lang), f = m.fields.filter(function (x) { return x.k === "cat"; })[0];
        var sel = f ? "<select data-m=\"" + m.id + "\">" + f.o.map(function (o, i) {
          return "<option value=\"" + i + "\"" + (i === Number(cats[m.id]) ? " selected" : "") + ">" + esc(L.opt(o)) + "</option>";
        }).join("") + "</select>" : "<span class=\"dash\">—</span>";
        var l = m.slug[lang] ? lang : "en";
        return "<tr" + (i === 0 ? " class=\"best\"" : "") + ">" +
          "<td class=\"name\"><a href=\"/" + l + "/" + m.slug[l] + "/\">" + esc((m.names && m.names[lang]) || m.platform) + "</a></td>" +
          "<td class=\"catcell\">" + sel + "</td>" +
          // data-l carries the column name into each cell for the phone layout, where rows become cards.
          "<td data-l=\"" + esc(t.feesTotal) + "\">" + fmt.format(row.r.total) + "</td>" +
          "<td data-l=\"" + esc(t.payout) + "\">" + fmt.format(row.r.payout) + "</td>" +
          "<td data-l=\"" + esc(t.profit) + "\" class=\"" + (row.r.profit >= 0 ? "pos" : "neg") + "\"><b>" + fmt.format(row.r.profit) + "</b></td>" +
          "<td data-l=\"" + esc(t.margin) + "\">" + pct(row.r.margin) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  };

  SF.I18N = {
    en: { newsH: "Fee change", newsListH: "Recent fee changes", peersH: "Same product on other marketplaces", peersMe: "this calculator", peersNote: "Other marketplaces use their default category.", guideCtaMine: "Calculate with your own product", savedH: "Saved products", saveBtn: "Save this product", saveName: "Product name", savedNote: "Kept in this browser only, nothing is uploaded. Tap a product to load it back.", savedItem: "Product", del: "Delete", formula: "Calculation", scenarioH: "Profit at different prices", scenarioLead: "The same item at five price points, so you can see where fees stop eating the margin. Item cost and shipping stay the same.", guidesH: "Fee guides", guideLink: "Read the full fee guide", guideCta: "Try it in the calculator", caseH: "Case", advanced: "Advanced settings", sysfeeShort: "System usage fee", marketplace: "Marketplace", compareH: "Compare marketplaces", sharedInputs: "Your product", bestFirst: "Sorted by net profit", langName: 'English', languages: 'Languages', price: 'Sale price', shipping: 'Shipping charged to buyer', cost: 'Item cost', shipCost: 'Your shipping cost', category: 'Category', commission: 'Commission %', orders: 'Orders per month', vatStatus: 'VAT status', vatDeduct: 'VAT registered – VAT on fees is recoverable', vatCost: 'Not VAT registered – VAT on fees is a cost', otherPct: 'Other costs % (ads etc.)', otherCost: 'Other costs', vatOnFees: 'VAT on fees', targetProfit: 'Target profit (optional)', results: 'Results', feesTotal: 'Total fees', payout: 'Payout', profit: 'Net profit', margin: 'Margin', roi: 'ROI', breakEven: 'Break-even price', requiredPrice: 'Price for target profit', feeBreakdown: 'Fee breakdown', editableNote: 'Rates are prefilled from the official fee schedule and fully editable.', disclaimer: 'Estimates only. Verify current rates in your seller account.', updated: 'Updated', sources: 'Sources', otherCalcs: 'Other calculators', reset: 'Reset', feeTableH: 'Fee overview', faqH: 'FAQ', home: 'All calculators', ratesH: 'Rate',
      hubTitle: "Marketplace Fee Calculators 2026 – Free, No Signup", hubDesc: "Free fee and profit calculators for {markets}, with 2026 rates prefilled and fully editable.", hubH1: 'Marketplace seller fee calculators', hubIntro: 'Free, no-signup fee and profit calculators for marketplaces the big tools ignore. 2026 rates are prefilled and editable: commission, VAT on fees, monthly plans spread per order, payout, net profit, margin and break-even price. Everything runs in your browser; nothing is uploaded.' },
    de: { newsH: "Gebührenänderung", newsListH: "Aktuelle Gebührenänderungen", peersH: "Dasselbe Produkt auf anderen Marktplätzen", peersMe: "dieser Rechner", peersNote: "Andere Marktplätze werden mit ihrer Standardkategorie berechnet.", guideCtaMine: "Mit deinem Produkt berechnen", savedH: "Gespeicherte Produkte", saveBtn: "Produkt speichern", saveName: "Produktname", savedNote: "Nur in diesem Browser gespeichert, nichts wird hochgeladen. Antippen lädt das Produkt wieder.", savedItem: "Produkt", del: "Löschen", formula: "Rechenweg", scenarioH: "Gewinn bei verschiedenen Preisen", scenarioLead: "Derselbe Artikel zu fünf Preispunkten. Einkaufspreis und Versand bleiben unverändert.", guidesH: "Gebühren-Guides", guideLink: "Zum ausführlichen Gebühren-Guide", guideCta: "Im Rechner ausprobieren", caseH: "Fall", advanced: "Erweiterte Einstellungen", sysfeeShort: "Systemnutzungsgebühr", marketplace: "Marktplatz", compareH: "Marktplätze vergleichen", sharedInputs: "Dein Produkt", bestFirst: "Nach Nettogewinn sortiert", langName: 'Deutsch', languages: 'Sprachen', price: 'Verkaufspreis', shipping: 'Versandkosten (vom Käufer gezahlt)', cost: 'Einkaufspreis', shipCost: 'Deine Versandkosten', category: 'Kategorie', commission: 'Provision %', orders: 'Bestellungen pro Monat', vatStatus: 'USt-Status', vatDeduct: 'Vorsteuerabzugsberechtigt – USt auf Gebühren ist erstattungsfähig', vatCost: 'Nicht vorsteuerabzugsberechtigt (z. B. Kleinunternehmer) – USt auf Gebühren ist Kosten', otherPct: 'Sonstige Kosten % (Ads etc.)', otherCost: 'Sonstige Kosten', vatOnFees: 'USt auf Gebühren', targetProfit: 'Zielgewinn (optional)', results: 'Ergebnis', feesTotal: 'Gebühren gesamt', payout: 'Auszahlung', profit: 'Nettogewinn', margin: 'Marge', roi: 'ROI', breakEven: 'Break-even-Preis', requiredPrice: 'Preis für Zielgewinn', feeBreakdown: 'Gebührenaufstellung', editableNote: 'Sätze sind aus der offiziellen Gebührentabelle vorausgefüllt und frei editierbar.', disclaimer: 'Nur Schätzung. Aktuelle Sätze bitte im Händlerkonto prüfen.', updated: 'Stand', sources: 'Quellen', otherCalcs: 'Weitere Rechner', reset: 'Zurücksetzen', feeTableH: 'Gebührenübersicht', faqH: 'Häufige Fragen', home: 'Alle Rechner', ratesH: 'Satz',
      hubTitle: "Marktplatz-Gebührenrechner 2026 – kostenlos, ohne Anmeldung", hubDesc: "Kostenlose Gebühren- und Gewinnrechner für {markets}, mit vorausgefüllten und editierbaren Sätzen 2026.", hubH1: 'Gebührenrechner für Marktplatz-Händler', hubIntro: 'Kostenlose Gebühren- und Gewinnrechner ohne Anmeldung für Marktplätze, die große Tools ignorieren. Sätze 2026 vorausgefüllt und editierbar: Provision, USt auf Gebühren, Grundgebühr pro Bestellung umgelegt, Auszahlung, Nettogewinn, Marge und Break-even-Preis. Alles läuft im Browser, nichts wird hochgeladen.' },
    fr: { newsH: "Changement de frais", newsListH: "Changements de frais récents", peersH: "Le même produit sur d’autres marketplaces", peersMe: "ce calculateur", peersNote: "Les autres marketplaces utilisent leur catégorie par défaut.", guideCtaMine: "Calculer avec votre produit", savedH: "Produits enregistrés", saveBtn: "Enregistrer ce produit", saveName: "Nom du produit", savedNote: "Conservé uniquement dans ce navigateur, rien n’est envoyé. Touchez un produit pour le recharger.", savedItem: "Produit", del: "Supprimer", formula: "Calcul", scenarioH: "Bénéfice selon le prix", scenarioLead: "Le même article à cinq niveaux de prix. Coût d’achat et expédition restent identiques.", guidesH: "Guides des frais", guideLink: "Lire le guide complet des frais", guideCta: "Essayer dans le calculateur", caseH: "Cas", advanced: "Paramètres avancés", sysfeeShort: "Frais système", marketplace: "Marketplace", compareH: "Comparer les marketplaces", sharedInputs: "Votre produit", bestFirst: "Trié par bénéfice net", langName: 'Français', languages: 'Langues', price: 'Prix de vente', shipping: 'Frais de port facturés à l’acheteur', cost: 'Coût d’achat', shipCost: 'Vos frais d’expédition', category: 'Catégorie', commission: 'Commission %', orders: 'Commandes par mois', vatStatus: 'Statut TVA', vatDeduct: 'Assujetti à la TVA – TVA sur les frais récupérable', vatCost: 'Non assujetti (franchise en base) – TVA sur les frais = coût', otherPct: 'Autres coûts % (pub, etc.)', otherCost: 'Autres coûts', vatOnFees: 'TVA sur les frais', targetProfit: 'Bénéfice cible (optionnel)', results: 'Résultats', feesTotal: 'Total des frais', payout: 'Montant reversé', profit: 'Bénéfice net', margin: 'Marge', roi: 'ROI', breakEven: 'Prix d’équilibre', requiredPrice: 'Prix pour le bénéfice cible', feeBreakdown: 'Détail des frais', editableNote: 'Les taux sont préremplis d’après la grille officielle et entièrement modifiables.', disclaimer: 'Estimation uniquement. Vérifiez les taux en vigueur dans votre espace vendeur.', updated: 'Mise à jour', sources: 'Sources', otherCalcs: 'Autres calculateurs', reset: 'Réinitialiser', feeTableH: 'Grille des frais', faqH: 'Questions fréquentes', home: 'Tous les calculateurs', ratesH: 'Taux',
      hubTitle: "Calculateurs de frais marketplace 2026 – gratuits", hubDesc: "Calculateurs gratuits de frais et de marge pour {markets}, taux 2026 préremplis et modifiables.", hubH1: 'Calculateurs de frais pour vendeurs marketplace', hubIntro: 'Calculateurs gratuits et sans inscription pour les marketplaces ignorées par les gros outils. Taux 2026 préremplis et modifiables : commission, TVA sur les frais, abonnement ramené par commande, montant reversé, bénéfice net, marge et prix d’équilibre. Tout se calcule dans votre navigateur, rien n’est envoyé.' },
    it: { newsH: "Variazione commissioni", newsListH: "Variazioni recenti delle commissioni", peersH: "Lo stesso prodotto su altri marketplace", peersMe: "questo calcolatore", peersNote: "Gli altri marketplace usano la categoria predefinita.", guideCtaMine: "Calcola con il tuo prodotto", savedH: "Prodotti salvati", saveBtn: "Salva questo prodotto", saveName: "Nome del prodotto", savedNote: "Salvato solo in questo browser, nulla viene inviato. Tocca un prodotto per ricaricarlo.", savedItem: "Prodotto", del: "Elimina", formula: "Calcolo", scenarioH: "Profitto a prezzi diversi", scenarioLead: "Lo stesso articolo a cinque livelli di prezzo. Costo del prodotto e spedizione restano invariati.", guidesH: "Guide alle commissioni", guideLink: "Leggi la guida completa alle commissioni", guideCta: "Prova nel calcolatore", caseH: "Caso", advanced: "Impostazioni avanzate", sysfeeShort: "Costo sistema", marketplace: "Marketplace", compareH: "Confronta i marketplace", sharedInputs: "Il tuo prodotto", bestFirst: "Ordinato per profitto netto", langName: 'Italiano', languages: 'Lingue', price: 'Prezzo di vendita', shipping: 'Spedizione addebitata all’acquirente', cost: 'Costo del prodotto', shipCost: 'Tuo costo di spedizione', category: 'Categoria', commission: 'Commissione %', orders: 'Ordini al mese', vatStatus: 'Regime IVA', vatDeduct: 'Partita IVA ordinaria – IVA sulle commissioni detraibile', vatCost: 'Regime forfettario / non detraibile – IVA sulle commissioni è un costo', otherPct: 'Altri costi % (ads ecc.)', otherCost: 'Altri costi', vatOnFees: 'IVA sulle commissioni', targetProfit: 'Profitto obiettivo (opzionale)', results: 'Risultati', feesTotal: 'Totale commissioni', payout: 'Importo accreditato', profit: 'Profitto netto', margin: 'Margine', roi: 'ROI', breakEven: 'Prezzo di pareggio', requiredPrice: 'Prezzo per il profitto obiettivo', feeBreakdown: 'Dettaglio commissioni', editableNote: 'Le aliquote sono precompilate dal listino ufficiale e modificabili.', disclaimer: 'Solo una stima. Verifica le aliquote attuali nel Seller Center.', updated: 'Aggiornato', sources: 'Fonti', otherCalcs: 'Altri calcolatori', reset: 'Reimposta', feeTableH: 'Tabella commissioni', faqH: 'Domande frequenti', home: 'Tutti i calcolatori', ratesH: 'Aliquota',
      hubTitle: "Calcolatori commissioni marketplace 2026 – gratuiti", hubDesc: "Calcolatori gratuiti di commissioni e profitto per {markets}, con aliquote 2026 precompilate e modificabili.", hubH1: 'Calcolatori di commissioni per venditori marketplace', hubIntro: 'Calcolatori gratuiti, senza registrazione, per i marketplace ignorati dai grandi strumenti. Aliquote 2026 precompilate e modificabili: commissione, IVA sulle commissioni, canone mensile ripartito per ordine, accredito, profitto netto, margine e prezzo di pareggio. Tutto gira nel browser, nulla viene inviato.' },
    es: { newsH: "Cambio de tarifas", newsListH: "Cambios recientes de tarifas", peersH: "El mismo producto en otros marketplaces", peersMe: "esta calculadora", peersNote: "Los demás marketplaces usan su categoría predeterminada.", guideCtaMine: "Calcular con tu producto", savedH: "Productos guardados", saveBtn: "Guardar este producto", saveName: "Nombre del producto", savedNote: "Se guarda solo en este navegador, no se envía nada. Toca un producto para volver a cargarlo.", savedItem: "Producto", del: "Eliminar", formula: "Cálculo", scenarioH: "Beneficio según el precio", scenarioLead: "El mismo artículo a cinco precios. El coste del producto y el envío se mantienen fijos.", guidesH: "Guías de comisiones", guideLink: "Leer la guía completa de comisiones", guideCta: "Probar en la calculadora", caseH: "Caso", advanced: "Ajustes avanzados", sysfeeShort: "Tarifa de sistema", marketplace: "Marketplace", compareH: "Comparar marketplaces", sharedInputs: "Tu producto", bestFirst: "Ordenado por beneficio neto", langName: 'Español', languages: 'Idiomas', price: 'Precio de venta', shipping: 'Envío cobrado al comprador', cost: 'Coste del producto', shipCost: 'Tu coste de envío', category: 'Categoría', commission: 'Comisión %', orders: 'Pedidos al mes', vatStatus: 'Situación de IVA', vatDeduct: 'Con IVA deducible – el IVA de las tarifas se recupera', vatCost: 'Sin IVA deducible – el IVA de las tarifas es un coste', otherPct: 'Otros costes % (publicidad, etc.)', otherCost: 'Otros costes', vatOnFees: 'IVA sobre las tarifas', targetProfit: 'Beneficio objetivo (opcional)', results: 'Resultados', feesTotal: 'Total de tarifas', payout: 'Importe recibido', profit: 'Beneficio neto', margin: 'Margen', roi: 'ROI', breakEven: 'Precio de equilibrio', requiredPrice: 'Precio para el beneficio objetivo', feeBreakdown: 'Desglose de tarifas', editableNote: 'Las tarifas vienen precargadas de la tabla oficial y se pueden editar.', disclaimer: 'Solo una estimación. Comprueba las tarifas vigentes en tu cuenta de vendedor.', updated: 'Actualizado', sources: 'Fuentes', otherCalcs: 'Otras calculadoras', reset: 'Restablecer', feeTableH: 'Tabla de tarifas', faqH: 'Preguntas frecuentes', home: 'Todas las calculadoras', ratesH: 'Tarifa',
      hubTitle: "Calculadoras de comisiones de marketplaces 2026 – gratis", hubDesc: "Calculadoras gratuitas de comisiones y beneficio para {markets}, con tarifas 2026 precargadas y editables.", hubH1: 'Calculadoras de comisiones para vendedores de marketplaces', hubIntro: 'Calculadoras gratuitas y sin registro para los marketplaces que las grandes herramientas ignoran. Tarifas 2026 precargadas y editables: comisión, IVA sobre las tarifas, cuota mensual repartida por pedido, importe recibido, beneficio neto, margen y precio de equilibrio. Todo se calcula en tu navegador; no se envía nada.' },
    nl: { newsH: "Tariefwijziging", newsListH: "Recente tariefwijzigingen", peersH: "Hetzelfde product op andere marketplaces", peersMe: "deze calculator", peersNote: "Andere marketplaces rekenen met hun standaardcategorie.", guideCtaMine: "Bereken met je eigen product", savedH: "Opgeslagen producten", saveBtn: "Dit product opslaan", saveName: "Productnaam", savedNote: "Alleen in deze browser bewaard, er wordt niets verstuurd. Tik op een product om het te laden.", savedItem: "Product", del: "Verwijderen", formula: "Berekening", scenarioH: "Winst bij verschillende prijzen", scenarioLead: "Hetzelfde artikel op vijf prijspunten. Inkoopprijs en verzending blijven gelijk.", guidesH: "Commissiegidsen", guideLink: "Lees de volledige commissiegids", guideCta: "Probeer het in de calculator", caseH: "Situatie", advanced: "Geavanceerde instellingen", sysfeeShort: "Systeemkosten", marketplace: "Marketplace", compareH: "Marketplaces vergelijken", sharedInputs: "Jouw product", bestFirst: "Gesorteerd op nettowinst", langName: 'Nederlands', languages: 'Talen', price: 'Verkoopprijs', shipping: 'Verzendkosten (betaald door koper)', cost: 'Inkoopprijs', shipCost: 'Jouw verzendkosten', category: 'Categorie', commission: 'Commissie %', orders: 'Bestellingen per maand', vatStatus: 'Btw-status', vatDeduct: 'Btw-plichtig – btw over kosten is aftrekbaar', vatCost: 'Niet btw-plichtig (bijv. KOR) – btw over kosten is een kostenpost', otherPct: 'Overige kosten % (ads etc.)', otherCost: 'Overige kosten', vatOnFees: 'Btw over kosten', targetProfit: 'Doelwinst (optioneel)', results: 'Resultaat', feesTotal: 'Totale kosten', payout: 'Uitbetaling', profit: 'Nettowinst', margin: 'Marge', roi: 'ROI', breakEven: 'Break-evenprijs', requiredPrice: 'Prijs voor doelwinst', feeBreakdown: 'Kostenoverzicht', editableNote: 'Tarieven zijn vooraf ingevuld op basis van de officiële tarievenlijst en aanpasbaar.', disclaimer: 'Alleen een schatting. Controleer de actuele tarieven in je verkoopaccount.', updated: 'Bijgewerkt', sources: 'Bronnen', otherCalcs: 'Andere calculators', reset: 'Reset', feeTableH: 'Tarievenoverzicht', faqH: 'Veelgestelde vragen', home: 'Alle calculators', ratesH: 'Tarief',
      hubTitle: "Marketplace-commissiecalculators 2026 – gratis", hubDesc: "Gratis commissie- en winstcalculators voor {markets}, met vooraf ingevulde en aanpasbare tarieven 2026.", hubH1: 'Commissiecalculators voor marketplace-verkopers', hubIntro: 'Gratis calculators zonder registratie voor marketplaces die de grote tools negeren. Tarieven 2026 vooraf ingevuld en aanpasbaar: commissie, btw over kosten, maandabonnement omgeslagen per bestelling, uitbetaling, nettowinst, marge en break-evenprijs. Alles draait in je browser; er wordt niets verstuurd.' },
    ja: { newsH: "手数料改定のお知らせ", newsListH: "最近の手数料改定", peersH: "同じ商品を他のモールで売ると", peersMe: "この計算ツール", peersNote: "他のモールは既定のカテゴリで計算しています。", guideCtaMine: "自分の商品で計算する", savedH: "保存した商品", saveBtn: "この商品を保存", saveName: "商品名", savedNote: "このブラウザにだけ保存され、送信はされません。タップで呼び出せます。", savedItem: "商品", del: "削除", formula: "計算式", scenarioH: "販売価格別の利益", scenarioLead: "同じ商品で販売価格だけを変えた場合の表です。仕入原価と送料は固定しています。", guidesH: "手数料の解説", guideLink: "手数料の詳しい解説を読む", guideCta: "計算ツールで試す", caseH: "条件", advanced: "詳細設定", sysfeeShort: "システム利用料", marketplace: "モール", compareH: "モールを比較", sharedInputs: "あなたの商品", bestFirst: "純利益順", langName: '日本語', languages: '言語', price: '販売価格', shipping: '送料（購入者負担）', cost: '仕入原価', shipCost: '送料（自己負担）', category: 'カテゴリ', commission: '販売手数料 %', orders: '月間注文数', vatStatus: '手数料にかかる税の扱い', vatDeduct: '課税事業者 – 手数料の税は控除できる', vatCost: '免税事業者など – 手数料の税は費用になる', otherPct: 'その他コスト %（広告など）', otherCost: 'その他コスト', vatOnFees: '手数料にかかる税', targetProfit: '目標利益（任意）', results: '計算結果', feesTotal: '手数料合計', payout: '入金額', profit: '純利益', margin: '利益率', roi: 'ROI', breakEven: '損益分岐価格', requiredPrice: '目標利益に必要な価格', feeBreakdown: '手数料内訳', editableNote: '料率は公式の手数料表をもとに自動入力され、自由に編集できます。', disclaimer: '概算です。最新の料率は管理画面でご確認ください。', updated: '更新日', sources: '出典', otherCalcs: '他の計算ツール', reset: 'リセット', feeTableH: '手数料一覧', faqH: 'よくある質問', home: '計算ツール一覧', ratesH: '料率',
      hubTitle: "マーケットプレイス手数料計算ツール 2026｜{markets}", hubDesc: "{markets}の手数料・利益を2026年料率で計算する無料ツール。料率は自動入力・編集可。", hubH1: 'マーケットプレイス出品者向け 手数料計算ツール', hubIntro: '大手ツールが扱わないマーケットプレイスの手数料・利益を、登録不要で計算できます。2026年の料率を自動入力（編集可）：手数料、手数料にかかる税、月額費用の1注文あたり按分、入金額、純利益、利益率、損益分岐価格。すべてブラウザ内で計算し、データは送信しません。' },
    ko: { newsH: "수수료 변경 소식", newsListH: "최근 수수료 변경 소식", peersH: "같은 상품, 다른 마켓에서는", peersMe: "이 계산기", peersNote: "다른 마켓은 기본 카테고리로 계산했습니다.", guideCtaMine: "내 상품으로 계산하기", savedH: "저장한 상품", saveBtn: "이 상품 저장", saveName: "상품 이름", savedNote: "이 브라우저에만 저장되고 어디로도 전송되지 않습니다. 누르면 다시 불러옵니다.", savedItem: "상품", del: "삭제", formula: "계산식", scenarioH: "판매가별 수익", scenarioLead: "같은 상품을 판매가만 바꿔서 계산한 표입니다. 원가와 배송비는 고정했습니다.", guidesH: "수수료 총정리", guideLink: "수수료 총정리 읽기", guideCta: "계산기에서 직접 계산하기", caseH: "조건", advanced: "상세 설정", sysfeeShort: "시스템이용료", marketplace: "마켓", compareH: "마켓 비교", sharedInputs: "내 상품", bestFirst: "순이익순 정렬", langName: '한국어', languages: '언어', price: '판매가', shipping: '배송비(구매자 부담)', cost: '상품 원가', shipCost: '실제 배송비(판매자 부담)', category: '카테고리', commission: '판매수수료 %', orders: '월 주문 수', vatStatus: '부가세 처리', vatDeduct: '매입세액공제 가능(일반과세자) – 수수료 부가세 환급', vatCost: '공제 불가(간이과세·면세 등) – 수수료 부가세는 비용', otherPct: '기타 비용 %(광고 등)', otherCost: '기타 비용', vatOnFees: '수수료 부가세', targetProfit: '목표 이익(선택)', results: '계산 결과', feesTotal: '수수료 합계', payout: '정산 금액', profit: '순이익', margin: '마진율', roi: 'ROI', breakEven: '손익분기 판매가', requiredPrice: '목표 이익 달성 판매가', feeBreakdown: '수수료 내역', editableNote: '수수료율은 공식 수수료표 기준으로 자동 입력되며 직접 수정할 수 있습니다.', disclaimer: '참고용 추정치입니다. 정확한 요율은 판매자 센터에서 확인하세요.', updated: '업데이트', sources: '출처', otherCalcs: '다른 계산기', reset: '초기화', feeTableH: '수수료 안내', faqH: '자주 묻는 질문', home: '전체 계산기', ratesH: '요율',
      hubTitle: "마켓플레이스 수수료 계산기 2026 | {markets}", hubDesc: "{markets}의 수수료와 순이익을 2026년 요율로 계산하는 무료 도구. 요율은 자동 입력되고 수정할 수 있습니다.", hubH1: '마켓플레이스 셀러 수수료 계산기', hubIntro: '대형 툴이 다루지 않는 마켓플레이스의 수수료·순이익을 회원가입 없이 계산합니다. 2026년 요율 자동 입력(수정 가능): 판매수수료, 수수료 부가세, 월정액 주문당 배분, 정산금액, 순이익, 마진율, 손익분기 판매가. 모든 계산은 브라우저에서 처리되며 아무것도 전송되지 않습니다.' }
  };

  // Field factories. l = label key (market s.f[key] first, then common I18N[key]). u = 'cur' | '%' | ''.
  SF.F = {
    price: function (d) { return { k: 'price', l: 'price', t: 'num', u: 'cur', d: d }; },
    shipping: function (d) { return { k: 'shipping', l: 'shipping', t: 'num', u: 'cur', d: d }; },
    cost: function (d) { return { k: 'cost', l: 'cost', t: 'num', u: 'cur', d: d }; },
    shipCost: function (d) { return { k: 'shipCost', l: 'shipCost', t: 'num', u: 'cur', d: d }; },
    cat: function (values, d) { return { k: 'cat', l: 'category', t: 'sel', d: d, o: values.map(function (v, i) { return { v: v, l: i }; }), sets: 'commission' }; },
    commission: function (d) { return { k: 'commission', l: 'commission', t: 'num', u: '%', d: d, step: 0.1 }; },
    orders: function (d) { return { k: 'orders', l: 'orders', t: 'num', u: '', d: d, step: 1 }; },
    vat: function (rate) { return { k: 'vat', l: 'vatStatus', t: 'sel', d: '0', o: [{ l: 'vatDeduct', v: '0' }, { l: 'vatCost', v: String(rate) }] }; },
    other: function () { return { k: 'other', l: 'otherPct', t: 'num', u: '%', d: 0, step: 0.1 }; },
    target: function () { return { k: 'target', l: 'targetProfit', t: 'num', u: 'cur', d: 0 }; }
  };
})(typeof window !== 'undefined' ? window : global);
