// Black Friday Deal Finder — board rendering, search, filters, sort, detail view.
// Static: all data is imported from deals.js; nothing is fetched at run time.
import { DEALS, CATEGORIES, STORES, CHECKED_LABEL, discountPct, saveAmount, totalSaved, signalCounts } from "./deals.js";

const board = document.getElementById("board");
const detail = document.getElementById("detail");
const statsEl = document.getElementById("stats");
const countline = document.getElementById("countline");
const qInput = document.getElementById("q");
const categorySel = document.getElementById("category");
const storeSel = document.getElementById("store");
const minpctSel = document.getElementById("minpct");
const signalSel = document.getElementById("signal");
const sortSel = document.getElementById("sort");

document.getElementById("checked-badge").textContent = CHECKED_LABEL;

const SIGNAL_LABEL = {
  "new-low": "NEW LOW",
  strong: "STRONG DEAL",
  routine: "ROUTINE",
  inflated: "INFLATED LIST",
};

function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function moneyShort(n) {
  return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function fillSelect(sel, values, allLabel) {
  sel.textContent = "";
  const all = document.createElement("option");
  all.value = "";
  all.textContent = allLabel;
  sel.appendChild(all);
  for (const v of values) {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = v;
    sel.appendChild(o);
  }
}
fillSelect(categorySel, CATEGORIES, "All categories");
fillSelect(storeSel, STORES, "All stores");

function renderStats() {
  const counts = signalCounts();
  const topSave = Math.max(...DEALS.map((d) => saveAmount(d)));
  statsEl.innerHTML = "";
  const items = [
    ["73 deals", DEALS.length + " deals"],
    [STORES.length + " stores", STORES.length + " stores"],
    [CATEGORIES.length + " categories", CATEGORIES.length + " categories"],
    [moneyShort(totalSaved()) + " total saved", moneyShort(totalSaved()) + " total saved if you bought one of each"],
    [counts["new-low"] + " new lows", counts["new-low"] + " new lows"],
    [DEALS.filter((d) => discountPct(d) >= 50).length + " deals at 50%+ off", DEALS.filter((d) => discountPct(d) >= 50).length + " deals at 50%+ off"],
  ];
  for (const [text, title] of items) {
    const s = document.createElement("span");
    s.title = title;
    const b = document.createElement("b");
    b.textContent = text.split(" ")[0];
    s.appendChild(b);
    s.appendChild(document.createTextNode(" " + text.split(" ").slice(1).join(" ")));
    if (text.includes("new low")) s.className = "stat-newlow";
    statsEl.appendChild(s);
  }
  void topSave;
}

function state() {
  return {
    q: qInput.value.trim().toLowerCase(),
    category: categorySel.value,
    store: storeSel.value,
    minpct: Number(minpctSel.value),
    signal: signalSel.value,
    sort: sortSel.value,
  };
}

function filteredDeals(st) {
  let list = DEALS.filter((d) => {
    if (st.category && d.category !== st.category) return false;
    if (st.store && d.store !== st.store) return false;
    if (st.signal && d.signal !== st.signal) return false;
    if (discountPct(d) < st.minpct) return false;
    if (st.q) {
      const hay = (d.name + " " + d.store + " " + d.category + " " + d.source).toLowerCase();
      if (!hay.includes(st.q)) return false;
    }
    return true;
  });
  const by = {
    save: (a, b) => saveAmount(b) - saveAmount(a),
    pct: (a, b) => discountPct(b) - discountPct(a),
    "price-asc": (a, b) => a.sale - b.sale,
    "price-desc": (a, b) => b.sale - a.sale,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return list.sort(by[st.sort] || by.save);
}

function cardEl(d) {
  const card = document.createElement("article");
  card.className = "card";

  const chips = document.createElement("div");
  chips.className = "chips";
  const storeChip = document.createElement("span");
  storeChip.className = "chip";
  storeChip.textContent = d.store;
  chips.appendChild(storeChip);
  const catChip = document.createElement("span");
  catChip.className = "chip";
  catChip.textContent = d.category;
  chips.appendChild(catChip);
  const sig = document.createElement("span");
  sig.className = "chip badge-" + d.signal;
  sig.textContent = SIGNAL_LABEL[d.signal];
  chips.appendChild(sig);
  card.appendChild(chips);

  const h = document.createElement("h2");
  const a = document.createElement("a");
  a.href = "#/deal/" + d.id;
  a.textContent = d.name;
  h.appendChild(a);
  card.appendChild(h);

  const priceRow = document.createElement("div");
  priceRow.className = "price-row";
  const sale = document.createElement("span");
  sale.className = "sale";
  sale.textContent = money(d.sale);
  if (d.monthly) {
    const per = document.createElement("span");
    per.className = "per";
    per.textContent = "/mo";
    sale.appendChild(per);
  }
  priceRow.appendChild(sale);
  const usual = document.createElement("span");
  usual.className = "usual";
  usual.textContent = money(d.usual) + (d.monthly ? "/mo" : "");
  priceRow.appendChild(usual);
  const pct = document.createElement("span");
  pct.className = "pct";
  pct.textContent = "−" + discountPct(d) + "%";
  priceRow.appendChild(pct);
  card.appendChild(priceRow);

  const save = document.createElement("div");
  save.className = "save";
  save.textContent = "You save " + money(saveAmount(d)) + (d.monthly ? " per month" : "");
  card.appendChild(save);

  const why = document.createElement("p");
  why.className = "why";
  why.textContent = d.why;
  card.appendChild(why);

  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = "Source: " + d.source + " · checked 27 Nov 2026";
  card.appendChild(meta);

  const link = document.createElement("a");
  link.className = "deal-link";
  link.href = d.url;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "View deal at " + d.store + " →";
  card.appendChild(link);

  return card;
}

function renderBoard() {
  const st = state();
  const list = filteredDeals(st);
  board.textContent = "";
  if (list.length === 0) {
    const e = document.createElement("div");
    e.className = "empty";
    e.textContent = "No deals match those filters. Try clearing the search or lowering the discount filter.";
    board.appendChild(e);
  } else {
    for (const d of list) board.appendChild(cardEl(d));
  }
  const shown = list.length;
  countline.textContent =
    shown === DEALS.length
      ? "Showing all " + DEALS.length + " deals · " + moneyShort(totalSaved()) + " total savings"
      : "Showing " + shown + " of " + DEALS.length + " deals";
}

function renderDetail(id) {
  const d = DEALS.find((x) => x.id === id);
  board.hidden = true;
  detail.hidden = false;
  detail.textContent = "";
  if (!d) {
    const p = document.createElement("p");
    p.textContent = "That deal does not exist. ";
    const back = document.createElement("a");
    back.href = "#/";
    back.textContent = "Back to all deals";
    p.appendChild(back);
    detail.appendChild(p);
    return;
  }
  const back = document.createElement("a");
  back.className = "back";
  back.href = "#/";
  back.textContent = "← Back to all deals";
  detail.appendChild(back);

  const h = document.createElement("h2");
  h.textContent = d.name;
  detail.appendChild(h);

  const chips = document.createElement("div");
  chips.className = "chips";
  for (const [text, cls] of [[d.store, "chip"], [d.category, "chip"], [SIGNAL_LABEL[d.signal], "chip badge-" + d.signal]]) {
    const c = document.createElement("span");
    c.className = cls;
    c.textContent = text;
    chips.appendChild(c);
  }
  detail.appendChild(chips);

  const priceRow = document.createElement("div");
  priceRow.className = "price-row";
  const sale = document.createElement("span");
  sale.className = "sale";
  sale.textContent = money(d.sale) + (d.monthly ? "/mo" : "");
  priceRow.appendChild(sale);
  const usual = document.createElement("span");
  usual.className = "usual";
  usual.textContent = "usual " + money(d.usual) + (d.monthly ? "/mo" : "");
  priceRow.appendChild(usual);
  const pct = document.createElement("span");
  pct.className = "pct";
  pct.textContent = "−" + discountPct(d) + "%";
  priceRow.appendChild(pct);
  const save = document.createElement("span");
  save.className = "save";
  save.textContent = "You save " + money(saveAmount(d)) + (d.monthly ? " per month" : "");
  priceRow.appendChild(save);
  detail.appendChild(priceRow);

  const why = document.createElement("p");
  why.className = "why-full";
  why.textContent = d.why;
  detail.appendChild(why);

  const dl = document.createElement("dl");
  const rows = [
    ["Store", d.store],
    ["Category", d.category],
    ["Signal", SIGNAL_LABEL[d.signal]],
    ["Source", d.source],
    ["Price checked", "27 Nov 2026, 14:07 UTC"],
    ["Discount", discountPct(d) + "% off (" + money(saveAmount(d)) + " saved)"],
  ];
  for (const [k, v] of rows) {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    dl.appendChild(dt);
    dl.appendChild(dd);
  }
  detail.appendChild(dl);

  const link = document.createElement("a");
  link.className = "deal-link";
  link.href = d.url;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "View deal at " + d.store + " →";
  detail.appendChild(link);
}

function route() {
  const dealMatch = location.hash.match(/^#\/deal\/([\w-]+)$/);
  const catMatch = location.hash.match(/^#\/cat\/(.+)$/);
  if (dealMatch) {
    renderDetail(dealMatch[1]);
  } else {
    if (catMatch) {
      const cat = decodeURIComponent(catMatch[1]);
      if (CATEGORIES.includes(cat)) categorySel.value = cat;
    }
    detail.hidden = true;
    board.hidden = false;
    renderBoard();
  }
}

for (const el of [qInput, categorySel, storeSel, minpctSel, signalSel, sortSel]) {
  el.addEventListener("input", renderBoard);
  el.addEventListener("change", renderBoard);
}
window.addEventListener("hashchange", route);

renderStats();
route();
