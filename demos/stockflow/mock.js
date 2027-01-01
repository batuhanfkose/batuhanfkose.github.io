/* STOCKFLOW PUBLIC DEMO: tarayıcı içi sahte API. Java backend çalışmaz; kurallar ondan basitleştirilerek taklit edilir.
 * Veri örnektir ve yalnız bu sekmede (sessionStorage) tutulur. */
(() => {
  "use strict";
  const KEY = "stockflow-demo-v1";
  const USERS = { admin: ["ADMIN"], warehouse: ["WAREHOUSE"], sales: ["SALES"] };
  function seed() {
    const s = { categories: [], warehouses: [], products: [], stocks: {}, orders: [], audit: [], keys: {} };
    ["Electronics", "Stationery", "Kitchen"].forEach((name, i) => s.categories.push({ id: i + 1, name }));
    [["TYO", "Tokyo Warehouse"], ["OSA", "Osaka Warehouse"]].forEach(([code, name], i) => s.warehouses.push({ id: i + 1, code, name }));
    [["EL-001", "USB-C Cable", 1], ["EL-002", "Wireless Mouse", 1], ["EL-003", "LED Desk Lamp", 1], ["ST-001", "A5 Notebook", 2],
     ["ST-002", "Gel Pen Set", 2], ["KT-001", "Ceramic Mug", 3], ["KT-002", "Bento Box", 3]]
      .forEach(([sku, name, categoryId], i) => s.products.push({ id: i + 1, sku, name, categoryId }));
    s.products.forEach((p) => s.warehouses.forEach((w) => { s.stocks[`${w.id}:${p.id}`] = { onHand: (p.id * 13 * w.id) % 60 + 5, reserved: 0 }; }));
    order(s, "sales", { warehouseId: 1, items: [{ productId: 1, quantity: 3 }, { productId: 4, quantity: 10 }] });
    order(s, "sales", { warehouseId: 2, items: [{ productId: 6, quantity: 2 }] });
    return s;
  }
  class Fail { constructor(status) { this.status = status; } }
  function log(s, actor, eventType, resourceType, resourceId) {
    s.audit.unshift({ id: s.audit.length + 1, eventType, actor, resourceType, resourceId: String(resourceId), occurredAt: new Date().toISOString() });
  }
  function order(s, actor, body) {
    const want = new Map();
    (body.items || []).forEach((l) => want.set(l.productId, (want.get(l.productId) || 0) + l.quantity));
    if (!want.size || [...want.values()].some((q) => !(q > 0) || !Number.isInteger(q))) throw new Fail(400);
    const rows = [...want].map(([productId, quantity]) => [s.stocks[`${body.warehouseId}:${productId}`], quantity]);
    if (rows.some(([r, q]) => !r || q > r.onHand - r.reserved)) throw new Fail(409);
    rows.forEach(([r, q]) => { r.reserved += q; });
    const o = { id: s.orders.length + 1, warehouseId: body.warehouseId, status: "CREATED", items: [...want].map(([productId, quantity]) => ({ productId, quantity })) };
    s.orders.push(o);
    log(s, actor, "ORDER_CREATED", "ORDER", o.id);
    return o;
  }
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || seed(); } catch (_) { return seed(); } };
  let state = load();

  function page(list, q) {
    const p = Number(q.get("page") || 0), size = Number(q.get("size") || 20);
    return { items: list.slice(p * size, p * size + size), page: p, size, totalElements: list.length, totalPages: Math.ceil(list.length / size) };
  }
  function need(roles, ...ok) { if (!roles.some((r) => r === "ADMIN" || ok.includes(r))) throw new Fail(403); }
  function text(v) { const t = String(v || "").trim(); if (!t) throw new Fail(400); return t; }

  function route(method, url, body, user, headers) {
    const s = state, roles = USERS[user], q = url.searchParams, path = url.pathname.replace(/^.*\/api\/v1/, "");
    let m;
    if (method === "GET") {
      if (path === "/me") return { username: user, roles };
      if (path === "/categories") return page(s.categories, q);
      if (path === "/warehouses") return page(s.warehouses, q);
      if (path === "/products") {
        const f = (q.get("q") || "").toLowerCase();
        return page(s.products.filter((p) => !f || `${p.sku} ${p.name}`.toLowerCase().includes(f)), q);
      }
      if ((m = path.match(/^\/warehouses\/(\d+)\/stocks$/))) {
        const only = q.get("productId");
        return page(s.products.filter((p) => s.stocks[`${m[1]}:${p.id}`] && (!only || String(p.id) === only)).map((p) => {
          const r = s.stocks[`${m[1]}:${p.id}`];
          return { productId: p.id, sku: p.sku, name: p.name, onHand: r.onHand, reserved: r.reserved, available: r.onHand - r.reserved };
        }), q);
      }
      if (path === "/orders") { need(roles, "SALES", "WAREHOUSE"); return page([...s.orders].reverse(), q); }
      if (path === "/audit-events") { need(roles); return page(s.audit, q); }
      throw new Fail(404);
    }
    if (path === "/categories" && method === "POST") {
      need(roles); const name = text(body.name);
      if (s.categories.some((c) => c.name === name)) throw new Fail(409);
      const c = { id: s.categories.length + 1, name }; s.categories.push(c); log(s, user, "CATEGORY_CREATED", "CATEGORY", c.id); return c;
    }
    if (path === "/warehouses" && method === "POST") {
      need(roles); const code = text(body.code), name = text(body.name);
      if (s.warehouses.some((w) => w.code === code)) throw new Fail(409);
      const w = { id: s.warehouses.length + 1, code, name }; s.warehouses.push(w); log(s, user, "WAREHOUSE_CREATED", "WAREHOUSE", w.id); return w;
    }
    if (path === "/products" && method === "POST") {
      need(roles); const sku = text(body.sku), name = text(body.name);
      if (!s.categories.some((c) => c.id === Number(body.categoryId))) throw new Fail(404);
      if (s.products.some((p) => p.sku === sku)) throw new Fail(409);
      const p = { id: s.products.length + 1, sku, name, categoryId: Number(body.categoryId) }; s.products.push(p); log(s, user, "PRODUCT_CREATED", "PRODUCT", p.id); return p;
    }
    if (method === "PUT" && (m = path.match(/^\/warehouses\/(\d+)\/stocks\/(\d+)$/))) {
      need(roles, "WAREHOUSE");
      const key = `${m[1]}:${m[2]}`, r = s.stocks[key] || { onHand: 0, reserved: 0 }, n = body.quantity;
      if (!Number.isInteger(n) || n < 0) throw new Fail(400);
      if (n < r.reserved || (body.expectedOnHand != null && body.expectedOnHand !== r.onHand)) throw new Fail(409);
      r.onHand = n; s.stocks[key] = r; log(s, user, "STOCK_CHANGED", "STOCK", key); return { available: n - r.reserved };
    }
    if (path === "/orders" && method === "POST") {
      need(roles, "SALES");
      const key = headers["Idempotency-Key"] && `${user}:${headers["Idempotency-Key"]}`;
      if (key && s.keys[key]) return s.orders[s.keys[key] - 1];
      const o = order(s, user, body); if (key) s.keys[key] = o.id; return o;
    }
    if (method === "POST" && (m = path.match(/^\/orders\/(\d+)\/cancel$/))) {
      need(roles, "SALES");
      const o = s.orders[m[1] - 1];
      if (!o) throw new Fail(404);
      if (o.status !== "CANCELLED") {
        o.items.forEach((l) => { s.stocks[`${o.warehouseId}:${l.productId}`].reserved -= l.quantity; });
        o.status = "CANCELLED"; log(s, user, "ORDER_CANCELLED", "ORDER", o.id);
      }
      return o;
    }
    throw new Fail(404);
  }

  const real = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url, location.href);
    if (!/\/api\/v1\//.test(url.pathname)) return real(input, init);
    const headers = init.headers || {};
    let user = "";
    try { user = atob(String(headers.Authorization || "").replace(/^Basic /, "")).split(":")[0]; } catch (_) { /* geçersiz başlık */ }
    if (!USERS[user]) return new Response("", { status: 401 });
    try {
      const data = route(init.method || "GET", url, init.body ? JSON.parse(init.body) : {}, user, headers);
      sessionStorage.setItem(KEY, JSON.stringify(state));
      return new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } });
    } catch (e) {
      if (e instanceof Fail) return new Response("", { status: e.status });
      throw e;
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const note = document.createElement("div");
    note.style.cssText = "padding:10px 14px;background:#fff4ce;color:#3b2f00;font:14px/1.45 system-ui,sans-serif;text-align:center";
    note.innerHTML = "<strong>Demo</strong> — sample data, simulated API in your browser (no real backend). User <code>admin</code>, <code>warehouse</code> or <code>sales</code>; any password.<br>サンプルデータを使ったデモです（実際のバックエンドは動作していません）。";
    document.body.prepend(note);
    const u = document.getElementById("login-username"), p = document.getElementById("login-password");
    if (u && p) { u.value = "admin"; p.value = "demo"; }
  });
})();
