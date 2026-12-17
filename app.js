(() => {
  const S = window.SHOP, $ = id => document.getElementById(id);
  const cart = Object.fromEntries(S.cards.map(c => [c.id, 0]));
  const money = n => `${S.currency} ${n.toLocaleString("en-KE")}`;

  function el(tag, props = {}, ...kids) {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  }

  /* ---------- Order sheet ---------- */
  // Plain text keeps this a simple request, which Google's web apps need.
  async function api(body) {
    let r;
    try {
      r = await (await fetch(S.apiUrl, body ? { method: "POST", body: JSON.stringify(body) } : {})).json();
    } catch { throw new Error("We couldn't reach the order list. Check your connection and try again."); }
    if (r.cards) useCards(r.cards);
    if (!r.ok) throw new Error(r.error);
    return r;
  }
  let stockState = S.apiUrl ? "loading" : "ready";
  function useCards(list) {
    for (const card of S.cards) {
      const live = list.find(c => c.id === card.id);
      card.price = live ? live.price : null;
      card.stock = live ? live.stock : 0;
      if ($("done").hidden) cart[card.id] = Math.min(cart[card.id], card.stock);
    }
    stockState = "ready";
    refresh();
  }
  async function loadStock() {
    try { await api(); }
    catch { if (stockState !== "ready") { stockState = "failed"; refresh(); } }
  }

  /* ---------- Slow rotation ---------- */
  const spinners = [], calm = matchMedia("(prefers-reduced-motion: reduce)");
  let rotating = !calm.matches, lastFrame = 0;
  function turn(now) {
    const step = Math.min(now - lastFrame, 50) * 0.024; // degrees: one full turn in 15 seconds
    lastFrame = now;
    if (rotating && !$("zoom").open) spinners.forEach(s => s.spin(step, now));
    requestAnimationFrame(turn);
  }
  function labelRotation() { $("rotation").textContent = rotating ? "Stop the cards turning" : "Turn the cards"; }
  $("rotation").onclick = () => {
    rotating = !rotating;
    labelRotation();
    spinners.forEach(s => s.settle());
  };
  labelRotation();
  requestAnimationFrame(turn);

  /* ---------- 3D card ---------- */
  function makeStage(card) {
    const folds = card.pages === 4;
    const face = (cls, n, alt) => el("div", { className: "face " + cls },
      el("img", { src: `${card.folder}/${n}.jpg`, alt, draggable: false, loading: card === S.cards[0] ? "eager" : "lazy" }));
    const obj = el("div", { className: "card3d" });
    if (folds) {
      obj.append(
        el("div", { className: "leaf base" }, face("front", 3, `${card.name}, inside right`), face("rear", 4, `${card.name}, back`)),
        el("div", { className: "leaf cover" }, face("front", 1, `${card.name}, front`), face("rear", 2, `${card.name}, inside left`)));
    } else {
      obj.append(el("div", { className: "leaf" }, face("front", 1, `${card.name}, front`), face("rear", 2, `${card.name}, back`)));
    }
    const stage = el("div", { className: "stage" }, obj);
    stage.style.setProperty("--tallest", card.heightMm);
    obj.style.setProperty("--wmm", card.widthMm);
    obj.style.setProperty("--hmm", card.heightMm);

    const openBtn = el("button", { type: "button" });
    const turnBtn = el("button", { type: "button" });
    let view = "front", rx = 0, ry = 0, restUntil = 0, onScreen = false, start = null, touched = false;

    const apply = () => {
      obj.style.setProperty("--rx", rx + "deg");
      obj.style.setProperty("--ry", ry + "deg");
    };
    function show(next) {
      view = next;
      const open = view === "open";
      rx = open ? 12 : 5;
      // Take the short way round from wherever the card has turned to.
      const aim = open ? 0 : view === "back" ? 155 : -32;
      ry = aim + 360 * Math.round((ry - aim) / 360);
      obj.classList.remove("spinning");
      restUntil = performance.now() + 2500;
      // An open card is twice as wide, so shrink it only as far as the stage needs.
      const room = stage.clientWidth * 0.94 / (obj.offsetWidth * 2);
      obj.style.setProperty("--fit", open ? Math.min(1, room) : 1);
      obj.style.setProperty("--shift", open ? obj.offsetWidth / 2 + "px" : "0px");
      obj.style.setProperty("--open", open ? "-166deg" : view === "back" ? "0deg" : "-3deg");
      openBtn.textContent = open ? "Close card" : "Open card";
      turnBtn.textContent = view === "back" ? "See the front" : "See the back";
      apply();
    }
    openBtn.onclick = () => show(view === "open" ? "front" : "open");
    turnBtn.onclick = () => show(view === "back" ? "front" : "back");

    // A card turns by itself until someone uses it, then stays as they left it.
    spinners.push({
      spin(step, now) {
        if (!onScreen || touched || start || now < restUntil) return;
        obj.classList.add("spinning");
        ry += step;
        apply();
      },
      settle() {
        if (view !== "front") return;
        if (rotating) touched = false;
        show("front");
      }
    });
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(stage);

    const zoomBtn = el("button", { type: "button", textContent: "Zoom" });
    zoomBtn.onclick = () => { show(view); openZoom(card, view === "open" ? 2 : view === "back" ? card.pages : 1); };

    stage.addEventListener("pointerdown", e => {
      if (e.button) return;
      start = { x: e.clientX, y: e.clientY, rx, ry, moved: false };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", e => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < 6) return;
      start.moved = true;
      obj.classList.add("dragging");
      ry = start.ry + dx * 0.5;
      rx = Math.max(-35, Math.min(35, start.rx - dy * 0.3));
      apply();
    });
    const end = e => {
      if (!start) return;
      obj.classList.remove("dragging");
      if (!start.moved && e.type === "pointerup") (folds ? openBtn : turnBtn).click();
      start = null;
      if (e.type === "pointerup") touched = true; // a cancelled touch was only the page scrolling
    };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    addEventListener("resize", () => { if (view === "open") show("open"); });

    for (const b of [openBtn, turnBtn, zoomBtn]) b.addEventListener("click", () => { touched = true; });
    const views = el("div", { className: "views" }, ...(folds ? [openBtn, turnBtn, zoomBtn] : [turnBtn, zoomBtn]));
    return { stage, views, ready: () => {
      // Start already angled, then allow movement, so the first view never sticks flat.
      stage.classList.add("still");
      show("front");
      restUntil = performance.now() + 1200;
      obj.getBoundingClientRect();
      requestAnimationFrame(() => stage.classList.remove("still"));
    } };
  }

  /* ---------- Zoom ---------- */
  const zoomView = $("zoom-view"), zoomImg = $("zoom-img"), fingers = new Map();
  let scale = 1, px = 0, py = 0, travelled = 0;

  function paintZoom() {
    scale = Math.max(1, Math.min(5, scale));
    const w = zoomView.clientWidth, h = zoomView.clientHeight;
    const ratio = zoomImg.naturalWidth ? zoomImg.naturalWidth / zoomImg.naturalHeight : w / h;
    const fitW = Math.min(w, h * ratio), fitH = fitW / ratio;
    // Keep the page on screen: pan only as far as its edges.
    const mx = Math.max(0, (fitW * scale - w) / 2), my = Math.max(0, (fitH * scale - h) / 2);
    px = Math.max(-mx, Math.min(mx, px));
    py = Math.max(-my, Math.min(my, py));
    zoomImg.style.transform = `translate(${px}px,${py}px) scale(${scale})`;
    zoomView.classList.toggle("in", scale > 1);
    $("zoom-amount").value = Math.round(scale * 100) + "%";
    $("zoom-out").disabled = scale <= 1;
    $("zoom-in").disabled = scale >= 5;
  }
  // Zoom while keeping the point under the finger or mouse still.
  function zoomTo(next, clientX, clientY) {
    const b = zoomView.getBoundingClientRect();
    const x = (clientX ?? b.left + b.width / 2) - b.left - b.width / 2;
    const y = (clientY ?? b.top + b.height / 2) - b.top - b.height / 2;
    next = Math.max(1, Math.min(5, next));
    px = x - (x - px) * next / scale;
    py = y - (y - py) * next / scale;
    scale = next;
    paintZoom();
  }
  function openZoom(card, page) {
    const names = card.pages === 4 ? ["Front", "Inside left", "Inside right", "Back"] : ["Front", "Back"];
    const pick = n => {
      zoomImg.src = `${card.folder}/${n}-large.jpg`;
      zoomImg.alt = `${card.name}, ${names[n - 1].toLowerCase()}`;
      [...$("zoom-pages").children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === n - 1)));
      scale = 1; px = py = 0;
      paintZoom();
    };
    $("zoom-title").textContent = card.name;
    $("zoom-pages").replaceChildren(...names.map((t, i) =>
      el("button", { type: "button", textContent: t, onclick: () => pick(i + 1) })));
    fingers.clear();
    $("zoom").showModal();
    pick(page);
  }
  zoomImg.onload = paintZoom;
  addEventListener("resize", () => { if ($("zoom").open) paintZoom(); });
  $("zoom-close").onclick = () => $("zoom").close();
  $("zoom-in").onclick = () => zoomTo(scale * 1.5);
  $("zoom-out").onclick = () => zoomTo(scale / 1.5);
  zoomView.addEventListener("wheel", e => {
    e.preventDefault();
    zoomTo(scale * Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY);
  }, { passive: false });
  zoomView.addEventListener("pointerdown", e => {
    if (e.button) return;
    if (!fingers.size) travelled = 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    zoomView.setPointerCapture(e.pointerId);
  });
  zoomView.addEventListener("pointermove", e => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const now = { x: e.clientX, y: e.clientY };
    travelled += Math.hypot(now.x - old.x, now.y - old.y);
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    const share = other ? 2 : 1; // two fingers: the midpoint moves half as far
    px += (now.x - old.x) / share;
    py += (now.y - old.y) / share;
    if (other) {
      travelled += 10; // a pinch is never a tap
      const before = Math.hypot(old.x - other.x, old.y - other.y) || 1;
      zoomTo(scale * Math.hypot(now.x - other.x, now.y - other.y) / before, (now.x + other.x) / 2, (now.y + other.y) / 2);
    } else paintZoom();
    fingers.set(e.pointerId, now);
  });
  const lift = e => {
    if (!fingers.delete(e.pointerId) || fingers.size || e.type !== "pointerup" || travelled > 8) return;
    scale > 1 ? zoomTo(1) : zoomTo(2.5, e.clientX, e.clientY);
  };
  zoomView.addEventListener("pointerup", lift);
  zoomView.addEventListener("pointercancel", lift);

  /* ---------- Shop ---------- */
  const refreshers = [];
  for (const card of S.cards) {
    const { stage, views, ready } = makeStage(card);
    const out = el("output", { value: "0" });
    out.setAttribute("aria-label", `Number of ${card.name} cards`);
    const less = el("button", { type: "button", textContent: "−" });
    const more = el("button", { type: "button", textContent: "+" });
    less.setAttribute("aria-label", `Remove one ${card.name} card`);
    more.setAttribute("aria-label", `Add one ${card.name} card`);
    less.onclick = () => { cart[card.id]--; refresh(); };
    more.onclick = () => { cart[card.id]++; $("err-cards").hidden = true; refresh(); };
    const stock = el("span", { className: "stock" }), price = el("span");
    const details = el("div", { className: "details" },
      el("h3", { textContent: card.name }),
      el("p", { className: "about", textContent: card.about }),
      el("p", { className: "facts" },
        price,
        el("span", { textContent: `${card.size}, ${card.pages === 4 ? "folds open" : "single card"}` }),
        stock),
      el("div", { className: "qty" }, less, out, more));
    $("cards").append(el("article", { className: "item" }, stage, views, details));
    ready();
    refreshers.push(() => {
      out.value = cart[card.id];
      const placed = !$("done").hidden || stockState !== "ready";
      less.disabled = placed || cart[card.id] === 0;
      more.disabled = placed || cart[card.id] >= card.stock;
      price.textContent = stockState !== "ready" ? "" : card.price == null ? "Price to be confirmed" : `${money(card.price)} each`;
      stock.textContent = stockState === "loading" ? "Checking stock"
        : stockState === "failed" ? "Stock not loaded. Reload the page to order."
        : card.stock ? `${card.stock} available` : "Sold out";
    });
  }

  const chosen = () => S.cards.filter(c => cart[c.id] > 0);
  const total = () => chosen().some(c => c.price == null) ? null
    : chosen().reduce((sum, c) => sum + c.price * cart[c.id], 0);

  function refresh() {
    refreshers.forEach(f => f());
    const lines = chosen(), sum = total();
    $("summary").replaceChildren(...(lines.length
      ? [...lines.map(c => el("p", { className: "line" },
            el("span", { textContent: `${cart[c.id]} × ${c.name}, ${c.size}` }),
            el("span", { textContent: c.price == null ? "" : money(c.price * cart[c.id]) }))),
          el("p", { className: "line total" }, el("span", { textContent: "Total" }),
            el("span", { textContent: sum == null ? "To be confirmed" : money(sum) }))]
      : [el("p", { textContent: "No cards yet. Tap + beside a card to add it." })]));
    const count = lines.reduce((n, c) => n + cart[c.id], 0);
    $("bar").hidden = !count || orderInView || !$("done").hidden;
    $("bar").textContent = `Continue with ${count} ${count === 1 ? "card" : "cards"}`;
  }

  // Every day and Mass still to come, in Nairobi time.
  const slots = window.pickupSlots();
  const openSlots = () => slots.filter(s => s.at > Date.now());
  function showSlots() {
    const open = openSlots(), day = $("day").value;
    const days = [...new Set(open.map(s => s.day))];
    $("day").replaceChildren(
      el("option", { value: "", textContent: days.length ? "Choose a day" : "Pickup has finished, so orders are closed" }),
      ...days.map(d => el("option", { value: d, textContent: d })));
    $("day").value = days.includes(day) ? day : "";
    $("day").disabled = $("place").disabled = !days.length;
    showMasses();
  }
  function showMasses() {
    const here = openSlots().filter(s => s.day === $("day").value);
    $("mass-field").hidden = !here.length;
    $("masses").replaceChildren(...here.map(s => el("label", {},
      el("input", { type: "radio", name: "mass", value: s.at.toISOString() }), el("span", {}, s.mass))));
  }
  showSlots();
  $("day").addEventListener("change", () => { fail("day", "", $("day")); fail("mass", ""); showMasses(); });

  let orderInView = false;
  new IntersectionObserver(([e]) => { orderInView = e.isIntersecting; refresh(); },
    { rootMargin: "0px 0px -25% 0px" }).observe($("order"));

  /* ---------- Order ---------- */
  // Accepts 07…, 01…, 254… or any number written with its + country code.
  function cleanPhone(raw) {
    const t = raw.replace(/[\s().-]/g, "");
    if (/^0[17]\d{8}$/.test(t)) return "+254" + t.slice(1);
    if (/^254[17]\d{8}$/.test(t)) return "+" + t;
    if (/^\+254/.test(t)) return /^\+254[17]\d{8}$/.test(t) ? t : null;
    return /^\+[1-9]\d{7,14}$/.test(t) ? t : null;
  }

  function newCode() {
    const abc = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O or 1/I/L
    const r = crypto.getRandomValues(new Uint32Array(4));
    return "CARD-" + [...r].map(n => abc[n % abc.length]).join("");
  }

  // Trying the same order again reuses its reference, so it is saved only once.
  let lastOrder = "", ref = "";
  async function saveOrder(order) {
    if (!S.apiUrl) return newCode();
    const key = JSON.stringify(order);
    if (key !== lastOrder) { lastOrder = key; ref = crypto.randomUUID(); }
    const { code } = await api({ action: "order", ref, ...order });
    lastOrder = "";
    return code;
  }

  function fail(id, text, input) {
    $("err-" + id).textContent = text || "";
    $("err-" + id).hidden = !text;
    if (input) input.setAttribute("aria-invalid", String(!!text));
    return !!text;
  }
  ["name", "phone"].forEach(id => $(id).addEventListener("input", () => fail(id, "", $(id))));
  $("masses").addEventListener("change", () => fail("mass", ""));

  $("order-form").addEventListener("submit", async e => {
    e.preventDefault();
    const name = $("name").value.trim(), phone = cleanPhone($("phone").value);
    const picked = document.querySelector("[name=mass]:checked")?.value;
    const slot = openSlots().find(s => s.at.toISOString() === picked);
    if (picked && !slot) showSlots(); // that Mass passed while the page was open
    const bad = [
      fail("cards", chosen().length ? "" : "Add at least one card to your order.") && document.querySelector(".qty button:last-child"),
      fail("name", name ? "" : "Enter your name so we can find your order.", $("name")) && $("name"),
      fail("phone", phone ? "" : "Enter a number like 0712 345 678, or start with + and your country code.", $("phone")) && $("phone"),
      fail("day", $("day").value ? "" : "Choose the day you will collect your cards.", $("day")) && $("day"),
      fail("mass", slot || !$("day").value ? "" : "Choose the Mass after which you will collect your cards.") && document.querySelector("[name=mass]")
    ].filter(Boolean);
    if (bad.length || !slot) return bad[0]?.focus();

    if ($("place").disabled) return;
    // Keep what was ordered: stock numbers may change the cart while we wait.
    const ordered = chosen().map(c => `${cart[c.id]} × ${c.name}, ${c.size}`), sum = total();
    $("place").disabled = true;
    $("place").textContent = "Placing order";
    fail("send", "");
    let code;
    try { code = await saveOrder({ name, phone, pickup: slot.at.toISOString(), cards: { ...cart } }); }
    catch (err) { return fail("send", err.message); }
    finally { $("place").disabled = false; $("place").textContent = "Place order"; }
    const text = [
      `New card order: ${code}`, `Name: ${name}`, `WhatsApp: ${phone}`, "Cards:",
      ...ordered,
      ...(sum == null ? [] : [`Total: ${money(sum)}`]),
      `Pickup: ${slot.day}, ${slot.mass}`
    ].join("\n");
    $("code").textContent = code;
    // Without a number to send to, a saved order is already complete.
    const send = !!S.whatsapp || !S.apiUrl;
    $("done-title").textContent = send ? "One last step: send it to us" : "Your order is placed";
    $("wa").hidden = !send;
    $("done-text").textContent = `Show this code after the ${slot.mass} on ${slot.day}. ` + (send
      ? "WhatsApp will open with your order written out, so you only need to press Send."
      : "Take a screenshot so you have it with you.");
    $("wa").href = `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;
    $("order-form").hidden = true;
    $("done").hidden = false;
    $("done").focus();
    refresh();
  });

  $("again").onclick = () => {
    S.cards.forEach(c => cart[c.id] = 0);
    $("order-form").reset();
    showSlots();
    $("done").hidden = true;
    $("order-form").hidden = false;
    refresh();
    scrollTo(0, 0);
  };

  /* ---------- Check an order ---------- */
  $("track").hidden = !S.apiUrl;
  $("track-form").addEventListener("submit", async e => {
    e.preventDefault();
    let code = $("track-code").value.trim().toUpperCase().replace(/\s/g, "");
    if (/^\w{4}$/.test(code)) code = "CARD-" + code;
    $("track-result").replaceChildren();
    if (fail("track", code ? "" : "Enter the code you got when you ordered.", $("track-code"))) return;
    const button = e.target.querySelector("button");
    button.disabled = true;
    try {
      const o = await api({ action: "track", code });
      const says = { New: "We have your order.", Confirmed: "Your order is confirmed.", Ready: "Your cards are ready to collect.",
        Collected: "These cards have been collected.", Cancelled: "This order was cancelled." };
      $("track-result").append(
        el("h3", { textContent: says[o.status] || o.status }),
        el("p", { textContent: o.items }),
        ...(o.total == null ? [] : [el("p", { textContent: `Total: ${money(o.total)}` })]),
        el("p", { textContent: `Pickup: ${o.pickup}` }));
    } catch (err) { fail("track", err.message, $("track-code")); }
    finally { button.disabled = false; }
  });
  $("track-code").addEventListener("input", () => fail("track", "", $("track-code")));

  if (S.apiUrl) {
    loadStock();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) loadStock(); });
  }
  $("preview-strip").hidden = !S.preview;
  refresh();
})();
