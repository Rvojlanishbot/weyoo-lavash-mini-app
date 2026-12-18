const defaultProducts = [
  { id: 1, name: "Classic Lavash", category: "Lavash", description: "Mol go'shti, sabzavot, sous", price: 32000, emoji: "🌯", images: ["lavash.svg", "lavash-gallery.svg"] },
  { id: 2, name: "Tovuqli Lavash", category: "Lavash", description: "Tovuq, pishloq, firn", price: 29000, emoji: "🌯", images: ["lavash.svg"] },
  { id: 3, name: "Pishloqli Lavash", category: "Lavash", description: "Pishloq, sabzavot, sous", price: 30000, emoji: "🌯", images: ["lavash.svg"] },
  { id: 4, name: "Big Lavash", category: "Lavash", description: "Ikki barobar to'ldirma", price: 39000, emoji: "🌯", images: ["lavash-gallery.svg"] },
  { id: 5, name: "Katta Burger", category: "Burger", description: "Mol go'shti, pishloq, sabzavot", price: 35000, emoji: "🍔" },
  { id: 6, name: "Tovuqli Burger", category: "Burger", description: "Tovuq filesi, sous, salat", price: 29000, emoji: "🍔" },
  { id: 7, name: "Kartoshka Fri", category: "Garnir", description: "Aqlli qovurilgan kartoshka", price: 18000, emoji: "🍟" },
  { id: 8, name: "Halol Donar", category: "Donar", description: "Mol go'shti, kartoshka, sous", price: 34000, emoji: "🥙" },
  { id: 9, name: "Coca-Cola 0.5", category: "Ichimliklar", description: "Muzdek ichimlik", price: 9000, emoji: "🥤" },
  { id: 10, name: "Choco Donut", category: "Shirinlik", description: "Shokoladli donut", price: 12000, emoji: "🍩" }
];

let products = JSON.parse(localStorage.getItem("weyooProducts") || "null") || defaultProducts;
const categories = ["Mashhur", "Lavash", "Burger", "Garnir", "Ichimliklar", "Shirinlik"];
const cart = new Map();
let activeCategory = "Mashhur";
let deliveryMode = "delivery";
let paymentMode = "cash";
let telegramPaymentEnabled = localStorage.getItem("weyooTelegramPayment") === "on";
const ownerUsername = "@meboburr";
let couriers = JSON.parse(localStorage.getItem("weyooCouriers") || "[]");
let orders = JSON.parse(localStorage.getItem("weyooOrders") || "[]");

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor("#ffffff");
  tg.setBackgroundColor("#f7f5ed");
  if (tg.themeParams?.button_color) {
    document.documentElement.style.setProperty("--green", tg.themeParams.button_color);
  }
}

const categoryList = document.getElementById("categories");
const productList = document.getElementById("products");
const sectionTitle = document.getElementById("sectionTitle");

function formatPrice(value) {
  return new Intl.NumberFormat("uz-UZ").format(value) + " so'm";
}

function renderCategories() {
  categoryList.innerHTML = categories.map(category =>
    `<button type="button" class="category ${category === activeCategory ? "active" : ""}" data-category="${category}">
      ${category}
    </button>`
  ).join("");
}

function getVisibleProducts() {
  if (activeCategory === "Mashhur") return products.slice(0, 6);
  return products.filter(product => product.category === activeCategory);
}

function renderProducts() {
  sectionTitle.textContent = activeCategory;
  productList.innerHTML = getVisibleProducts().map(product => `
    <article class="product-card">
      <div class="product-image" role="img" aria-label="${product.name}">
        ${product.images?.length ? `<img src="${product.images[0]}" alt="${product.name}">` : product.emoji}
      </div>
      <div class="product-info">
        <h3>${product.name}</h3>
        <p>${product.description}</p>
        <div class="product-bottom">
          <span class="product-price">${formatPrice(product.price)}</span>
          <button type="button" class="add-button" data-add="${product.id}" aria-label="${product.name} qo'shish">+</button>
        </div>
      </div>
    </article>
  `).join("");
}

function updateCart() {
  const items = [...cart.values()];
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  document.getElementById("cartCount").textContent = count;
  document.getElementById("cartTotal").textContent = formatPrice(total);
  document.getElementById("checkoutTotal").textContent = formatPrice(total);
  document.getElementById("cartBar").hidden = count === 0;
  document.getElementById("orderButton").disabled = count === 0;
  renderCartItems();
  if (tg) {
    tg.MainButton.setText(`Buyurtma berish · ${formatPrice(total)}`);
    count ? tg.MainButton.show() : tg.MainButton.hide();
  }
}

function renderCartItems() {
  const container = document.getElementById("cartItems");
  const items = [...cart.values()];
  if (!items.length) {
    container.innerHTML = `<div class="empty-cart">Savatingiz hozircha bo'sh</div>`;
    return;
  }

  container.innerHTML = items.map(item => `
    <div class="cart-item">
      <div class="cart-item-image">${item.images?.length ? `<img src="${item.images[0]}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:14px">` : item.emoji}</div>
      <div>
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatPrice(item.price)}</div>
      </div>
      <div class="quantity">
        <button type="button" data-minus="${item.id}" aria-label="Kamaytirish">−</button>
        <span>${item.quantity}</span>
        <button type="button" data-plus="${item.id}" aria-label="Ko'paytirish">+</button>
      </div>
    </div>
  `).join("");
}

function addToCart(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  const existing = cart.get(id);
  cart.set(id, { ...product, quantity: existing ? existing.quantity + 1 : 1 });
  updateCart();
  showToast(`${product.name} savatga qo'shildi`);
  if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
}

function changeQuantity(id, delta) {
  const item = cart.get(id);
  if (!item) return;
  if (item.quantity + delta <= 0) cart.delete(id);
  else cart.set(id, { ...item, quantity: item.quantity + delta });
  updateCart();
}

function openCart() {
  document.getElementById("sheetBackdrop").hidden = false;
  document.getElementById("cartSheet").classList.add("open");
  document.getElementById("cartSheet").setAttribute("aria-hidden", "false");
}

function closeCart() {
  document.getElementById("cartSheet").classList.remove("open");
  document.getElementById("cartSheet").setAttribute("aria-hidden", "true");
  document.getElementById("sheetBackdrop").hidden = true;
}

let toastTimer;
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function submitOrder() {
  if (!cart.size) return;
  const customer = JSON.parse(localStorage.getItem("weyooCustomer") || "null");
  if (!customer) {
    openAuth();
    return;
  }
  const address = document.getElementById("deliveryAddress").value.trim();
  if (deliveryMode === "delivery" && !address) {
    showToast("Yetkazib berish manzilini kiriting");
    document.getElementById("deliveryAddress").focus();
    return;
  }
  const readyTime = document.getElementById("readyTime").value;
  if (!readyTime) {
    showToast("Tayyor bo'lish vaqtini tanlang");
    return;
  }
  if (paymentMode === "telegram" && !telegramPaymentEnabled) {
    showToast("Telegram to'lovi hozirda yopiq");
    paymentMode = "cash";
    syncPaymentOptions();
    return;
  }

  const items = [...cart.values()].map(item => ({
    id: item.id,
    name: item.name,
    price: item.price,
    quantity: item.quantity
  }));
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = {
    type: "weyoo_order",
    id: Date.now(),
    customer,
    deliveryMode,
    address: deliveryMode === "delivery" ? address : "O'zi olib ketadi",
    readyTime,
    paymentMode,
    items,
    total,
    status: "Yangi",
    courier: ""
  };
  orders.unshift(order);
  localStorage.setItem("weyooOrders", JSON.stringify(orders));

  if (tg) {
    tg.sendData(JSON.stringify(order));
  } else {
    showToast("Buyurtma qabul qilindi!");
  }

  cart.clear();
  updateCart();
  closeCart();
  document.getElementById("deliveryAddress").value = "";
}

function openAuth() {
  document.getElementById("modalBackdrop").hidden = false;
  document.getElementById("authModal").classList.add("open");
  document.getElementById("authModal").setAttribute("aria-hidden", "false");
}

function closeAuth() {
  document.getElementById("authModal").classList.remove("open");
  document.getElementById("authModal").setAttribute("aria-hidden", "true");
  document.getElementById("modalBackdrop").hidden = true;
}

function populateReadyTimes() {
  const select = document.getElementById("readyTime");
  for (let minutes = 1; minutes <= 5; minutes++) {
    const option = document.createElement("option");
    option.value = `${minutes} daqiqa`;
    option.textContent = `${minutes} daqiqa`;
    select.appendChild(option);
  }
}

function syncDeliveryOptions() {
  document.querySelectorAll("[data-delivery]").forEach(button =>
    button.classList.toggle("active", button.dataset.delivery === deliveryMode)
  );
  document.getElementById("addressField").hidden = deliveryMode === "pickup";
}

function syncPaymentOptions() {
  document.querySelectorAll("[data-payment]").forEach(button =>
    button.classList.toggle("active", button.dataset.payment === paymentMode)
  );
  const telegramOption = document.querySelector('[data-payment="telegram"]');
  telegramOption.disabled = !telegramPaymentEnabled;
  telegramOption.textContent = telegramPaymentEnabled ? "Telegram orqali to'lash" : "Telegram to'lovi yopiq";
}

let activeRole = "";

function renderCouriers() {
  document.getElementById("courierList").innerHTML = couriers.map(username => `
    <div class="courier-row">
      <span class="role-badge courier">Kuryer</span>
      <strong>${username}</strong>
      <button type="button" data-remove-courier="${username}" aria-label="O'chirish">×</button>
    </div>
  `).join("");
}

function renderOrders() {
  const container = document.getElementById("orderList");
  if (!orders.length) {
    container.innerHTML = `<div class="empty-cart">Buyurtmalar yo'q</div>`;
    return;
  }
  container.innerHTML = orders.map(order => `
    <div class="order-row">
      <div class="order-row-head">
        <strong>#${String(order.id).slice(-5)}</strong>
        <span>${order.status}</span>
      </div>
      <div style="width:100%;font-size:11px;color:#7a817d">
        ${order.customer.name} · ${order.customer.phone}<br>
        ${order.address} · ${order.readyTime}
      </div>
      ${activeRole === "courier" ? "" : `
        <div class="order-actions">
          <select data-courier-order="${order.id}" aria-label="Kuryerni tanlash">
            <option value="">Kuryerni tanlang</option>
            ${couriers.map(username => `<option value="${username}" ${order.courier === username ? "selected" : ""}>${username}</option>`).join("")}
          </select>
          <button type="button" data-complete-order="${order.id}">Ega berib bo'lish</button>
        </div>
      `}
      ${activeRole === "courier" ? `<button type="button" class="complete-button" style="height:38px" data-complete-order="${order.id}">Yetkazildi</button>` : ""}
    </div>
  `).join("");
}

document.querySelectorAll("[data-delivery]").forEach(button => {
  button.addEventListener("click", () => {
    deliveryMode = button.dataset.delivery;
    syncDeliveryOptions();
  });
});

document.querySelectorAll("[data-payment]").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.payment === "telegram" && !telegramPaymentEnabled) return;
    paymentMode = button.dataset.payment;
    syncPaymentOptions();
  });
});

document.getElementById("saveCustomer").addEventListener("click", () => {
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  if (!name || !phone) {
    showToast("Ism va telefon raqamini kiriting");
    return;
  }
  localStorage.setItem("weyooCustomer", JSON.stringify({ name, phone }));
  closeAuth();
  submitOrder();
});

document.getElementById("openAdmin").addEventListener("click", () => {
  document.getElementById("adminPanel").classList.add("open");
  document.getElementById("adminPanel").setAttribute("aria-hidden", "false");
});

document.getElementById("closeAdmin").addEventListener("click", () => {
  document.getElementById("adminPanel").classList.remove("open");
  document.getElementById("adminPanel").setAttribute("aria-hidden", "true");
});

document.getElementById("adminLoginButton").addEventListener("click", () => {
  const pin = document.getElementById("adminPin").value;
  const roles = { "1234": "owner", "2345": "admin", "3456": "courier" };
  activeRole = roles[pin];
  if (!activeRole) {
    showToast("PIN kod noto'g'ri");
    return;
  }
  document.getElementById("adminLogin").hidden = true;
  document.getElementById("adminContent").hidden = false;
  document.getElementById("telegramPaymentSetting").value = telegramPaymentEnabled ? "on" : "off";
  document.querySelector(".team-section").hidden = activeRole === "courier";
  document.querySelector(".product-form").hidden = activeRole === "courier";
  document.querySelector(".admin-products").hidden = activeRole === "courier";
  const roleLabel = activeRole === "owner" ? "Ega" : activeRole === "admin" ? "Admin" : "Kuryer";
  document.querySelector(".admin-header small").textContent = `Weyoo · ${roleLabel}`;
  renderAdminProducts();
  renderCouriers();
  renderOrders();
});

document.getElementById("addCourier").addEventListener("click", () => {
  if (!["owner", "admin"].includes(activeRole)) return;
  const input = document.getElementById("courierUsername");
  let username = input.value.trim();
  if (!username) return;
  if (!username.startsWith("@")) username = "@" + username;
  if (!couriers.includes(username)) couriers.push(username);
  localStorage.setItem("weyooCouriers", JSON.stringify(couriers));
  input.value = "";
  renderCouriers();
  renderOrders();
  showToast(`${username} kuryer qo'shildi`);
});

document.getElementById("courierList").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-courier]");
  if (!button) return;
  couriers = couriers.filter(username => username !== button.dataset.removeCourier);
  localStorage.setItem("weyooCouriers", JSON.stringify(couriers));
  renderCouriers();
  renderOrders();
});

document.getElementById("orderList").addEventListener("change", event => {
  const select = event.target.closest("[data-courier-order]");
  if (!select) return;
  const order = orders.find(item => item.id === Number(select.dataset.courierOrder));
  if (!order) return;
  order.courier = select.value;
  order.status = select.value ? "Kuryerga berildi" : "Yangi";
  localStorage.setItem("weyooOrders", JSON.stringify(orders));
  renderOrders();
});

document.getElementById("orderList").addEventListener("click", event => {
  const button = event.target.closest("[data-complete-order]");
  if (!button) return;
  const order = orders.find(item => item.id === Number(button.dataset.completeOrder));
  if (!order) return;
  order.status = "Berib bo'lindi";
  localStorage.setItem("weyooOrders", JSON.stringify(orders));
  renderOrders();
  showToast(`#${String(order.id).slice(-5)} buyurtma yakunlandi`);
});

document.getElementById("telegramPaymentSetting").addEventListener("change", event => {
  telegramPaymentEnabled = event.target.value === "on";
  localStorage.setItem("weyooTelegramPayment", telegramPaymentEnabled ? "on" : "off");
  if (!telegramPaymentEnabled && paymentMode === "telegram") paymentMode = "cash";
  syncPaymentOptions();
  showToast(telegramPaymentEnabled ? "Telegram to'lovi yoqildi" : "Telegram to'lovi yopildi");
});

document.getElementById("newProductImage").addEventListener("change", event => {
  const preview = document.getElementById("imagePreview");
  preview.innerHTML = "";
  [...event.target.files].slice(0, 6).forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = document.createElement("img");
      image.src = reader.result;
      preview.appendChild(image);
    };
    reader.readAsDataURL(file);
  });
});

function readProductImages(files) {
  return Promise.all([...files].slice(0, 6).map(file => new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  })));
}

function renderAdminProducts() {
  document.getElementById("adminProductList").innerHTML = products.map(product => `
    <div class="admin-product-row">
      ${product.images?.length ? `<img src="${product.images[0]}" alt="">` : `<span style="font-size:28px;text-align:center">${product.emoji}</span>`}
      <div>
        <strong>${product.name}</strong>
        <span>${formatPrice(product.price)}</span>
      </div>
      <button type="button" data-delete-product="${product.id}" aria-label="O'chirish">×</button>
    </div>
  `).join("");
}

document.getElementById("productForm").addEventListener("submit", async event => {
  event.preventDefault();
  const fileInput = document.getElementById("newProductImage");
  const images = fileInput.files.length ? await readProductImages(fileInput.files) : [];
  const product = {
    id: Date.now(),
    name: document.getElementById("newProductName").value.trim(),
    category: document.getElementById("newProductCategory").value,
    price: Number(document.getElementById("newProductPrice").value),
    emoji: document.getElementById("newProductEmoji").value.trim() || "🍽",
    description: document.getElementById("newProductDescription").value.trim() || "Yangi mahsulot",
    images
  };
  products.push(product);
  localStorage.setItem("weyooProducts", JSON.stringify(products));
  event.target.reset();
  document.getElementById("newProductEmoji").value = "🌯";
  document.getElementById("imagePreview").innerHTML = "";
  renderCategories();
  renderProducts();
  renderAdminProducts();
  showToast("Mahsulot qo'shildi");
});

document.getElementById("adminProductList").addEventListener("click", event => {
  const button = event.target.closest("[data-delete-product]");
  if (!button) return;
  products = products.filter(product => product.id !== Number(button.dataset.deleteProduct));
  localStorage.setItem("weyooProducts", JSON.stringify(products));
  renderProducts();
  renderAdminProducts();
  showToast("Mahsulot o'chirildi");
});

categoryList.addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderCategories();
  renderProducts();
});

productList.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(Number(button.dataset.add));
});

document.getElementById("cartItems").addEventListener("click", event => {
  const plus = event.target.closest("[data-plus]");
  const minus = event.target.closest("[data-minus]");
  if (plus) changeQuantity(Number(plus.dataset.plus), 1);
  if (minus) changeQuantity(Number(minus.dataset.minus), -1);
});

document.getElementById("openCart").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
document.getElementById("sheetBackdrop").addEventListener("click", closeCart);
document.getElementById("orderButton").addEventListener("click", submitOrder);
document.getElementById("sortButton").addEventListener("click", () => {
  document.getElementById("products").scrollIntoView({ behavior: "smooth" });
});

document.querySelectorAll(".bottom-nav button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".bottom-nav button").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    if (button.dataset.tab !== "home") showToast("Bu bo'lim tez orada qo'shiladi");
  });
});

if (tg) {
  tg.MainButton.onClick(submitOrder);
  tg.MainButton.hide();
}

populateReadyTimes();
syncDeliveryOptions();
syncPaymentOptions();
renderCategories();
renderProducts();
updateCart();
