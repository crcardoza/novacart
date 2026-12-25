const $ = (id) => document.getElementById(id);
const key = "novacart";
const host = /(^|\.)carlosrcardoza\.uk$/.test(location.hostname);
function preference() {
  return host
    ? document.cookie.split("; ").includes("cc_lang=es")
    : localStorage.getItem("cc_lang") === "es";
}
let es = preference();
const t = (en, sp) => (es ? sp : en);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const money = (n) =>
  new Intl.NumberFormat(es ? "es-US" : "en-US", {
    style: "currency",
    currency: "USD",
  }).format(n / 100);
const btn = (action, label, value = "", alt = false) =>
  `<button type="button" data-action="${action}" data-id="${esc(value)}" class="${alt ? "alt" : ""}">${label}</button>`;
const notice = (text) => ($("notice").textContent = text);
function show() {
  document.documentElement.lang = es ? "es" : "en";
  $("lang").textContent = t("Español", "English");
  $("tag").textContent = t("Shop", "Tienda");
  $("intro").textContent = t(
    "Build a cart, simulate checkout and print an invoice.",
    "Arma un carrito, simula un pago e imprime tu factura.",
  );
  $("note").textContent = t(
    "Portfolio demo · Use fictional data only.",
    "Demo del portafolio · Usa solo datos ficticios.",
  );
  notice("");
  const drafts = [...document.querySelectorAll("input,select")]
    .filter((e) => e.id && e.type !== "file")
    .map((e) => [e.id, e.value]);
  render();
  for (const [id, value] of drafts) if ($(id)) $(id).value = value;
}
$("lang").onclick = () => {
  es = !es;
  const lang = t("en", "es");
  if (host)
    document.cookie =
      "cc_lang=" +
      lang +
      "; Domain=carlosrcardoza.uk; Path=/; Max-Age=31536000; Secure; SameSite=Lax";
  else localStorage.setItem("cc_lang", lang);
  show();
};
window.addEventListener("focus", () => {
  if (es !== preference()) {
    es = preference();
    show();
  }
});
function failure() {
  notice(
    t(
      "Could not complete this action. Check inputs or try again later.",
      "No se pudo completar la acción. Revisa los datos o vuelve a intentarlo.",
    ),
  );
}
$("stage").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  notice("");
  try {
    await action(b.dataset.action, b.dataset.id);
  } catch {
    failure();
  }
});
$("stage").addEventListener("submit", async (e) => {
  e.preventDefault();
  notice("");
  const b = e.target.querySelector("button:not([type=button])");
  if (b) b.disabled = true;
  try {
    await action(e.target.dataset.form, new FormData(e.target));
  } catch {
    failure();
  } finally {
    if (b) b.disabled = false;
  }
});
const products = [
  ["⌨", "Studio Keys", 4900, 6],
  ["◉", "Orbit Mouse", 3200, 8],
  ["◫", "Grid Pad", 1800, 12],
  ["◒", "Halo Light", 6500, 4],
];
const cart = [0, 0, 0, 0],
  orders = [];
let checkout = false,
  receipt = null;
function stock(i) {
  return products[i][3] - orders.reduce((n, o) => n + o.items[i], 0);
}
function total(items) {
  return items.reduce((n, q, i) => n + q * products[i][2], 0);
}
function lines(items) {
  return items
    .map((q, i) =>
      q
        ? `<div class="line row">${products[i][1]} × ${q}<strong>${money(q * products[i][2])}</strong>${receipt ? "" : btn("remove", "−", i, true)}</div>`
        : "",
    )
    .join("");
}
function render() {
  $("stage").innerHTML = receipt
    ? `<section><h2>${t("Invoice", "Factura")} #${receipt.id}</h2><p>${t("Paid · Simulation only", "Pagado · Simulación")}</p>${lines(receipt.items)}<div class="big">${money(total(receipt.items))}</div>${btn("print", t("Print / PDF", "Imprimir / PDF"))} ${btn("back", t("Store", "Tienda"), "", true)}</section>`
    : `<div class="pair"><div class="grid catalog">${products.map(([icon, name, price], i) => `<article><div class="art">${icon}</div><h2>${name}</h2><p>${stock(i) - cart[i]} ${t("available", "disponibles")}</p><div class="line"><strong>${money(price)}</strong>${cart[i] < stock(i) ? btn("add", t("Add", "Agregar"), i) : "—"}</div></article>`).join("")}</div>
 <section><h2>${t("Cart", "Carrito")}</h2>${lines(cart)}<div class="big">${money(total(cart))}</div>${checkout ? `<p>${t("Simulated payment · No charge", "Pago simulado · Sin cobro")}</p>${btn("pay", t("Approve", "Aprobar"))} ${btn("decline", t("Decline", "Rechazar"), "", true)}` : total(cart) ? btn("checkout", t("Checkout", "Pagar")) : t("Choose an item", "Elige un artículo")}<h3>${t("Orders", "Pedidos")}</h3>${orders.map((o) => btn("view", "#" + o.id + " · " + money(total(o.items)), o.id, true)).join(" ")}</section></div>`;
}
function action(a, i) {
  if (a === "print") return print();
  if (a === "add" && cart[i] < stock(i)) cart[i]++;
  if (a === "remove" && cart[i]) cart[i]--;
  if (a === "pay" && checkout && total(cart)) {
    receipt = { id: orders.length + 1, items: [...cart] };
    orders.push(receipt);
    cart.fill(0);
  }
  if (a === "view") receipt = orders[i - 1];
  if (a === "back") receipt = null;
  checkout = a === "checkout" && total(cart) > 0;
  render();
  if (a === "decline")
    notice(
      t(
        "Payment declined. Your cart is saved.",
        "Pago rechazado. Conservamos el carrito.",
      ),
    );
}
show();
