(() => {
  const S = window.SHOP, $ = id => document.getElementById(id);
  const DONE = ["Collected", "Cancelled"];
  let password = sessionStorage.getItem("console") || "", data = null;
  const money = n => `${S.currency} ${n.toLocaleString("en-KE")}`;
  function el(tag, props = {}, ...kids) {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  }
  async function api(body) {
    if (!S.apiUrl) throw new Error("The order sheet is not connected yet. Add its address to config.js.");
    let r;
    try { r = await (await fetch(S.apiUrl, { method: "POST", body: JSON.stringify({ password, ...body }) })).json(); }
    catch { throw new Error("Couldn't reach the order sheet. Check your connection and try again."); }
    if (!r.ok) throw new Error(r.error);
    return r;
  }
  function say(text) { $("message").textContent = text; $("message").hidden = !text; }

  async function run(body) {
    document.body.inert = true;
    say("");
    try { data = await api(body); }
    catch (err) {
      // Show the true numbers again before explaining what went wrong.
      if (body.action !== "orders") try { data = await api({ action: "orders" }); } catch {}
      say(err.message);
    }
    document.body.inert = false;
    if (data) draw();
  }

  function draw() {
    const find = $("search").value.trim().toLowerCase(), digits = find.replace(/\D/g, "").replace(/^0/, "");
    const match = o => !find || `${o.code} ${o.name}`.toLowerCase().includes(find) || (digits.length > 2 && o.phone.includes(digits));
    const shown = data.orders.filter(match);
    const pickups = [...new Set([...slotNames(), ...data.orders.map(o => o.pickup)])];
    $("orders").replaceChildren(...pickups.filter(p => shown.some(o => o.pickup === p)).map(p => {
      const here = shown.filter(o => o.pickup === p).sort((a, b) => DONE.includes(a.status) - DONE.includes(b.status));
      const waiting = data.orders.filter(o => o.pickup === p && !DONE.includes(o.status));
      const bring = data.cards.map(c => [c, waiting.reduce((n, o) => n + (o.items[c.id] || 0), 0)]).filter(([, n]) => n);
      return el("section", {},
        el("h2", { textContent: p }),
        el("p", { className: "bring", textContent: bring.length
          ? `Cards to bring for ${waiting.length} ${waiting.length === 1 ? "order" : "orders"}: ${bring.map(([c, n]) => `${n} × ${c.name}`).join(", ")}`
          : "Nothing left to hand over." }),
        ...here.map(orderRow));
    }));
    if (!shown.length) $("orders").append(el("p", { className: "bring",
      textContent: find ? "No order matches that. Check the code or try the name." : "No orders yet. They will appear here as people order." }));

    $("stock").replaceChildren(...data.cards.map(c => {
      const price = el("input", { type: "number", min: 0, step: "any", value: c.price ?? "" });
      const stock = el("input", { type: "number", min: 0, step: 1, value: c.stock });
      const save = el("button", { type: "button", textContent: "Save" });
      save.setAttribute("aria-label", `Save ${c.name}`);
      save.onclick = () => run({ action: "card", id: c.id, was: c.stock,
        price: price.value === "" ? null : Number(price.value), stock: stock.value === "" ? -1 : Number(stock.value) });
      return el("div", { className: "card-row" }, el("strong", { textContent: `${c.name}, ${c.size}` }),
        el("label", {}, `Price (${S.currency})`, price), el("label", {}, "In stock", stock), save);
    }));
  }

  function orderRow(o) {
    const status = el("select", {}, ...data.statuses.map(s => el("option", { value: s, textContent: s, selected: s === o.status })));
    status.setAttribute("aria-label", `Status of ${o.code}`);
    status.onchange = () => {
      if (status.value === "Cancelled" && !confirm(`Cancel ${o.code} for ${o.name}? Its cards go back into stock.`)) return status.value = o.status;
      run({ action: "status", code: o.code, status: status.value });
    };
    const hello = `Hello ${o.name}, this is about your card order ${o.code}: ${o.cards}. Pickup: ${o.pickup}.`;
    return el("article", { className: "row" + (DONE.includes(o.status) ? " over" : "") },
      el("p", { className: "code", textContent: o.code }),
      el("div", {}, el("p", { textContent: o.name }),
        el("a", { href: `https://wa.me/${o.phone.replace(/\D/g, "")}?text=${encodeURIComponent(hello)}`, target: "_blank", rel: "noopener", textContent: `WhatsApp ${o.phone}` })),
      el("div", {}, ...o.cards.split("; ").map(t => el("p", { textContent: t })),
        el("p", { textContent: o.total == null ? "Total to be confirmed" : `Total: ${money(o.total)}` })),
      status);
  }

  // Same wording as the order sheet, so pickups list in time order.
  const slotNames = () => window.pickupSlots().map(s => `${s.day}, ${s.mass}`);

  async function open() {
    const button = document.querySelector("#login button");
    button.disabled = true;
    $("login-error").hidden = true;
    try {
      data = await api({ action: "orders" });
      sessionStorage.setItem("console", password);
      $("login").hidden = true;
      $("app").hidden = false;
      draw();
    } catch (err) {
      $("login-error").textContent = err.message;
      $("login-error").hidden = false;
    }
    button.disabled = false;
  }
  $("login").addEventListener("submit", e => { e.preventDefault(); password = $("password").value.trim(); open(); });
  $("leave").onclick = () => { sessionStorage.removeItem("console"); location.reload(); };
  $("reload").onclick = () => run({ action: "orders" });
  $("search").addEventListener("input", draw);
  if (password) open();
})();
