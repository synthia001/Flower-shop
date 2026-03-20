const CART_KEY = "add to cart";

function money(currency, amount) {
  return `${currency}${Number(amount).toLocaleString()}.00`;
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch {
    return [];
  }
}

function setCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  renderCartBadge();
}

function addToCart(item) {
  const cart = getCart();
  cart.push({ ...item, addedAt: Date.now() });
  setCart(cart);
}

function removeCartIndex(i) {
  const cart = getCart();
  cart.splice(i, 1);
  setCart(cart);
}

function renderCartBadge() {
  const el = document.getElementById("cartCount");
  if (!el) return;
  el.textContent = String(getCart().length);
}

function stars(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  let s = "★".repeat(full);
  if (half) s += "½";
  return s || "★";
}

function getById(id) {
  return (window.FLOWERS || []).find((p) => p.id === id) || null;
}

function placeholderSvgDataUrl(title = "Flower") {
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="650">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b4fd6" stop-opacity="0.25"/>
      <stop offset="1" stop-color="#e11d48" stop-opacity="0.20"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <text x="50%" y="48%" font-family="Arial" font-size="46" text-anchor="middle" fill="#0f172a" opacity="0.75">${title}</text>
  <text x="50%" y="56%" font-family="Arial" font-size="18" text-anchor="middle" fill="#0f172a" opacity="0.55">Put your image in flowers/assets and update data.js</text>
</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function renderHome() {
  renderCartBadge();

  const grid = document.getElementById("productGrid");
  if (!grid) return;

  const q = (document.getElementById("q")?.value || "").trim().toLowerCase();
  const products = (window.FLOWERS || []).filter((p) => {
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q)
    );
  });

  grid.innerHTML = "";
  products.forEach((p) => {
    const a = document.createElement("a");
    a.className = "card";
    a.href = `product.html?id=${encodeURIComponent(p.id)}`;
    a.style.textDecoration = "none";

    const imgUrl = p.image ? p.image : placeholderSvgDataUrl(p.name);

    a.innerHTML = `
      <div class="img">
        <img alt="${p.name}" src="${imgUrl}">
      </div>
      <div class="cardBody">
        <div class="name">${p.name}</div>
        <div class="meta">
          <span class="tag">${p.category}</span>
          <span><span class="stars">★★★★★</span> ${p.rating} (${p.reviews})</span>
        </div>
        <div class="priceRow">
          <div class="price">${money(p.currency, p.price)}</div>
          <span class="muted" style="font-size:12px;">View</span>
        </div>
      </div>
    `;

    grid.appendChild(a);
  });

  document.getElementById("countText")?.replaceChildren(
    document.createTextNode(`${products.length} items`)
  );
}

function renderProduct() {
  renderCartBadge();

  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const p = id ? getById(id) : null;
  if (!p) {
    document.getElementById("productRoot").innerHTML =
      `<div class="miniCard"><h3>Product not found</h3><p class="muted">Go back to <a href="index.html">home</a>.</p></div>`;
    return;
  }

  const mainImg = document.getElementById("mainImg");
  const thumbs = document.getElementById("thumbs");
  const title = document.getElementById("pTitle");
  const price = document.getElementById("pPrice");
  const rating = document.getElementById("pRating");
  const desc = document.getElementById("pDesc");
  const size = document.getElementById("pSize");
  const qty = document.getElementById("pQty");

  title.textContent = p.name;
  desc.textContent = p.description;
  rating.innerHTML = `<span class="stars">★★★★★</span> ${p.rating} • ${p.reviews} reviews`;

  // sizes
  size.innerHTML = "";
  p.sizes.forEach((s, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = s.label;
    size.appendChild(opt);
  });

  const images = (p.gallery && p.gallery.length ? p.gallery : (p.image ? [p.image] : [])).slice();
  if (!images.length) images.push(placeholderSvgDataUrl(p.name));

  const setMain = (src) => { mainImg.src = src; };
  setMain(images[0]);

  thumbs.innerHTML = "";
  images.forEach((src) => {
    const t = document.createElement("div");
    t.className = "thumb";
    t.innerHTML = `<img alt="" src="${src}">`;
    t.addEventListener("click", () => setMain(src));
    thumbs.appendChild(t);
  });

  function computePrice() {
    const s = p.sizes[Number(size.value || 0)];
    const qn = Math.max(1, Number(qty.value || 1));
    const total = Math.round(p.price * s.multiplier) * qn;
    price.textContent = money(p.currency, total);
    return { sizeLabel: s.label, unit: Math.round(p.price * s.multiplier), qty: qn, total };
  }

  size.addEventListener("change", computePrice);
  qty.addEventListener("change", computePrice);
  computePrice();

  document.getElementById("qtyMinus").addEventListener("click", () => {
    qty.value = String(Math.max(1, Number(qty.value || 1) - 1));
    computePrice();
  });
  document.getElementById("qtyPlus").addEventListener("click", () => {
    qty.value = String(Math.max(1, Number(qty.value || 1) + 1));
    computePrice();
  });

  document.getElementById("addBtn").addEventListener("click", () => {
    const calc = computePrice();
    addToCart({
      productId: p.id,
      name: p.name,
      size: calc.sizeLabel,
      qty: calc.qty,
      unitPrice: calc.unit,
      currency: p.currency,
      image: p.image,
    });
    document.getElementById("addedMsg").textContent = "Added to cart.";
    setTimeout(() => (document.getElementById("addedMsg").textContent = ""), 1500);
  });
}

function renderCart() {
  renderCartBadge();
  const items = getCart();

  const tbody = document.getElementById("cartTbody");
  const totalEl = document.getElementById("cartTotal");
  const empty = document.getElementById("emptyCart");

  if (!tbody) return;

  if (!items.length) {
    empty.style.display = "block";
  } else {
    empty.style.display = "none";
  }

  tbody.innerHTML = "";

  let total = 0;
  let currency = "KSh";
  items.forEach((it, i) => {
    currency = it.currency || currency;
    const line = (Number(it.unitPrice) || 0) * (Number(it.qty) || 1);
    total += line;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><b>${it.name}</b><div style="color:#64748b;font-size:12px;margin-top:3px;">${it.size}</div></td>
      <td>${it.qty}</td>
      <td>${money(currency, it.unitPrice)}</td>
      <td>${money(currency, line)}</td>
      <td><button class="btn" data-remove="${i}" type="button">Remove</button></td>
    `;
    tbody.appendChild(tr);
  });

  totalEl.textContent = money(currency, total);

  // M-Pesa payment button
  const mpesaBtn = document.getElementById("mpesaPayBtn");
  if (mpesaBtn) {
    mpesaBtn.onclick = async () => {
      if (!items.length) {
        alert("Your cart is empty.");
        return;
      }

      // TODO: replace this with a real backend call to Safaricom Daraja STK Push
      const phone = prompt("Enter your M-Pesa phone number (e.g. 07XXXXXXXX):");
      if (!phone) return;

      alert(`Pretending to send M-Pesa STK Push for ${money(currency, total)} to ${phone}. In a real app this would call your server API.`);
      // example (when you have a backend):
      // await fetch("https://your-backend.com/api/mpesa-pay", {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify({ phone, total, currency, items }),
      // });
    };
  }

  document.querySelectorAll("[data-remove]").forEach((b) => {
    b.addEventListener("click", () => {
      removeCartIndex(Number(b.getAttribute("data-remove")));
      renderCart();
    });
  });
}

function boot() {
  renderCartBadge();

  if (document.getElementById("productGrid")) {
    document.getElementById("q")?.addEventListener("input", renderHome);
    renderHome();
  }
  if (document.getElementById("productRoot")) renderProduct();
  if (document.getElementById("cartRoot")) renderCart();
}

document.addEventListener("DOMContentLoaded", boot);

