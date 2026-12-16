
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyCw4nnBibAc3NDDyRv3mDa7KFEmKfv0O-w",
  authDomain: "purgabha-house-rj18.firebaseapp.com",
  projectId: "purgabha-house-rj18",
  storageBucket: "purgabha-house-rj18.firebasestorage.app",
  messagingSenderId: "393805445799",
  appId: "1:393805445799:web:8c2be6a6a2c6fbb3867982"
};

const OWNER_UID = "Bm6Ald9FI1VEb6dXKWWI0CA4iTw2";

// CLOUDINARY CONFIG
const CLOUD_NAME = "ikqeuikz";
const UPLOAD_PRESET = "purgabha_products";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

let products = [];
let cart = JSON.parse(localStorage.getItem("ph_cart") || "[]");

let settings = {
  whatsapp: "",
  tagline: "Streetwear for everyday expression."
};

let selectedProduct = null;
let selectedSize = "";
let currentOwner = null;

const money = n =>
  "₹" + Number(n || 0).toLocaleString("en-IN");

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function toast(message) {
  const el = $("#toast");
  if (!el) return;

  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => el.classList.remove("show"), 2500);
}

function saveCart() {
  localStorage.setItem("ph_cart", JSON.stringify(cart));
}

// PAGE NAVIGATION
function showPage(name) {
  $$(".page").forEach(p => p.classList.remove("active"));

  $("#" + name + "Page").classList.add("active");

  $$(".navlink").forEach(b =>
    b.classList.toggle("active", b.dataset.page === name)
  );

  $(".desktop-nav").classList.remove("open");
  window.scrollTo(0, 0);

  if (name === "explore") renderProducts();
}

$$("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

$("#menuToggle").onclick = () =>
  $(".desktop-nav").classList.toggle("open");

// PRODUCT CARDS
function productCard(p) {
  return `
    <article class="product-card" data-id="${esc(p.id)}">
      <img src="${esc(p.image || "")}" alt="${esc(p.name)}">

      <div class="product-info">
        <div>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.category)}</p>

          <div class="stock-label">
            ${Number(p.stock) > 0
              ? Number(p.stock) + " IN STOCK"
              : "OUT OF STOCK"}
          </div>
        </div>

        <span class="price">${money(p.price)}</span>
      </div>
    </article>
  `;
}

// RENDER PRODUCTS
function renderProducts() {
  const search =
    ($("#searchInput")?.value || "").toLowerCase();

  const category =
    $("#categoryFilter")?.value || "All";

  const sort =
    $("#sortFilter")?.value || "featured";

  let list = products.filter(p =>
    (category === "All" || p.category === category) &&
    (`${p.name} ${p.category}`.toLowerCase().includes(search))
  );

  if (sort === "low") {
    list.sort((a, b) => Number(a.price) - Number(b.price));
  }

  if (sort === "high") {
    list.sort((a, b) => Number(b.price) - Number(a.price));
  }

  $("#allProducts").innerHTML = list.length
    ? list.map(productCard).join("")
    : '<p class="muted">No products available yet.</p>';

  $("#homeProducts").innerHTML =
    products.slice(0, 3).map(productCard).join("");

  $$(".product-card").forEach(card => {
    card.onclick = () => openProduct(card.dataset.id);
  });
}

// SEARCH AND FILTERS
["searchInput", "categoryFilter", "sortFilter"].forEach(id => {
  const element = $("#" + id);

  if (element) {
    element.addEventListener("input", renderProducts);
    element.addEventListener("change", renderProducts);
  }
});

$$(".collection-card").forEach(button => {
  button.onclick = () => {
    showPage("explore");

    $("#categoryFilter").value = button.dataset.category;

    renderProducts();
  };
});

// PRODUCT DETAILS
function openProduct(id) {
  selectedProduct = products.find(p => p.id === id);
  selectedSize = "";

  if (!selectedProduct) return;

  const p = selectedProduct;

  $("#productDetail").innerHTML = `
    <div class="detail-layout">

      <img src="${esc(p.image || "")}" alt="${esc(p.name)}">

      <div>
        <p class="eyebrow">${esc(p.category)}</p>

        <h2>${esc(p.name)}</h2>

        <div class="detail-price">${money(p.price)}</div>

        <p>${esc(p.description || "")}</p>

        <p class="eyebrow">SELECT SIZE</p>

        <div class="size-options">
          ${(p.sizes || []).map(size => `
            <button data-size="${esc(size)}">
              ${esc(size)}
            </button>
          `).join("")}
        </div>

        <p class="small-note">
          ${Number(p.stock) > 0
            ? p.stock + " pieces available"
            : "Currently out of stock"}
        </p>

        <button
          class="dark-btn full"
          id="addToBag"
          ${Number(p.stock) <= 0 ? "disabled" : ""}
        >
          ADD TO BAG
        </button>

      </div>
    </div>
  `;

  $$("[data-size]").forEach(button => {
    button.onclick = () => {
      selectedSize = button.dataset.size;

      $$("[data-size]").forEach(b => {
        b.classList.toggle("selected", b === button);
      });
    };
  });

  $("#addToBag").onclick = () => {
    if (!selectedSize) {
      return toast("Please select a size");
    }

    const item = cart.find(x =>
      x.id === p.id && x.size === selectedSize
    );

    if (item) {
      item.qty++;
    } else {
      cart.push({
        id: p.id,
        size: selectedSize,
        qty: 1
      });
    }

    saveCart();
    renderCart();

    $("#productModal").classList.remove("show");

    toast("Added to your bag");
  };

  $("#productModal").classList.add("show");
}

// CART
function renderCart() {
  const count = cart.reduce(
    (total, item) => total + item.qty,
    0
  );

  $("#cartCount").textContent = count;

  $("#cartItems").innerHTML = cart.length
    ? cart.map(item => {
        const p = products.find(x => x.id === item.id);

        if (!p) return "";

        return `
          <div class="cart-row">

            <img src="${esc(p.image || "")}" alt="${esc(p.name)}">

            <div>
              <h4>${esc(p.name)}</h4>

              <p>
                Size: ${esc(item.size)} · ${money(p.price)}
              </p>

              <div class="qty">
                <button data-dec="${esc(p.id)}|${esc(item.size)}">−</button>

                ${item.qty}

                <button data-inc="${esc(p.id)}|${esc(item.size)}">+</button>
              </div>
            </div>

            <b>${money(p.price * item.qty)}</b>

          </div>
        `;
      }).join("")
    : '<p class="muted">Your bag is empty.</p>';

  const total = cart.reduce((sum, item) => {
    const p = products.find(x => x.id === item.id);

    return sum + (p ? p.price * item.qty : 0);
  }, 0);

  $("#cartTotal").textContent = money(total);

  $("#checkoutBtn").disabled =
    !cart.length || !settings.whatsapp;

  $("#checkoutNote").textContent = settings.whatsapp
    ? "Review your order in WhatsApp."
    : "WhatsApp number will be added by the owner.";

  $$("[data-dec]").forEach(b => {
    b.onclick = () => changeQty(b.dataset.dec, -1);
  });

  $$("[data-inc]").forEach(b => {
    b.onclick = () => changeQty(b.dataset.inc, 1);
  });
}

function changeQty(key, change) {
  const [id, size] = key.split("|");

  const item = cart.find(x =>
    x.id === id && x.size === size
  );

  if (!item) return;

  item.qty += change;

  if (item.qty <= 0) {
    cart = cart.filter(x => x !== item);
  }

  saveCart();
  renderCart();
}

$("#cartOpen").onclick = () => {
  $("#cartModal").classList.add("show");
  renderCart();
};

// WHATSAPP CHECKOUT
$("#checkoutBtn").onclick = () => {
  if (!settings.whatsapp) {
    return toast("WhatsApp number not set");
  }

  const lines = cart.map(item => {
    const p = products.find(x => x.id === item.id);

    if (!p) return "";

    return `${p.name} | Size ${item.size} | Qty ${item.qty} | ${money(p.price * item.qty)}`;
  }).filter(Boolean);

  const total = cart.reduce((sum, item) => {
    const p = products.find(x => x.id === item.id);

    return sum + (p ? p.price * item.qty : 0);
  }, 0);

  const message =
    `Hello PURGABHA HOUSE RJ 18!\nI want to place an order:\n` +
    lines.join("\n") +
    `\nTotal: ${money(total)}\nPlease confirm availability and delivery details.`;

  window.open(
    `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(message)}`,
    "_blank"
  );
};

// MODALS
$("#ownerOpen").onclick = () => {
  $("#ownerModal").classList.add("show");
};

$$("[data-close]").forEach(button => {
  button.onclick = () => {
    $("#" + button.dataset.close).classList.remove("show");
  };
});

$$(".overlay").forEach(overlay => {
  overlay.addEventListener("click", event => {
    if (event.target === overlay) {
      overlay.classList.remove("show");
    }
  });
});

// OWNER TABS
$$(".owner-tab").forEach(button => {
  button.onclick = () => {
    $$(".owner-tab").forEach(b => {
      b.classList.toggle("active", b === button);
    });

    $$(".owner-panel").forEach(panel => {
      panel.classList.remove("active");
    });

    $("#" + button.dataset.tab + "Tab").classList.add("active");
  };
});

// OWNER LOGIN FORM
$("#ownerLoginForm").onsubmit = async event => {
  event.preventDefault();

  const email = $("#ownerEmail").value.trim();
  const password = $("#ownerPassword").value;

  $("#loginMessage").textContent = "Signing in...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    console.error(error);

    $("#loginMessage").textContent =
      "Sign in failed. Check your email and password.";
  }
};

// FIREBASE OWNER AUTH
// ONLY ONE AUTH LISTENER IN THIS FILE
onAuthStateChanged(auth, async user => {

  if (user && user.uid === OWNER_UID) {

    currentOwner = user;

    $("#ownerLogin").hidden = true;
    $("#ownerDashboard").hidden = false;

    $("#loginMessage").textContent = "";

    renderOwner();

  } else {

    if (user) {
      await signOut(auth);
    }

    currentOwner = null;

    $("#ownerLogin").hidden = false;
    $("#ownerDashboard").hidden = true;

  }
});

// OWNER LOGOUT
$("#ownerLogout").onclick = async () => {
  await signOut(auth);
  toast("Signed out");
};

// LIVE PRODUCTS FROM FIRESTORE
// IMPORTANT: THIS RUNS FOR EVERY VISITOR,
// INCLUDING CUSTOMERS WHO ARE NOT LOGGED IN.
function startProductsListener() {

  onSnapshot(
    collection(db, "products"),

    snapshot => {

      products = snapshot.docs.map(d => ({
        ...d.data(),
        id: d.id
      }));

      renderProducts();
      renderCart();
      renderOwner();

      console.log("Products loaded:", products.length);
    },

    error => {
      console.error("Firestore product error:", error);

      toast("Could not load products. Check Firestore rules.");
    }
  );
}

// START PUBLIC PRODUCT LISTENER ONCE
startProductsListener();

// CLOUDINARY PHOTO UPLOAD
async function uploadProductImage(file) {

  if (!file) {
    throw new Error("Please select a product photo.");
  }

  const allowed = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowed.includes(file.type)) {
    throw new Error("Choose a JPG, PNG or WEBP image.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Photo must be smaller than 5 MB.");
  }

  const data = new FormData();

  data.append("file", file);
  data.append("upload_preset", UPLOAD_PRESET);
  data.append("folder", "purgabha-products");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: data
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error?.message || "Photo upload failed."
    );
  }

  return result.secure_url;
}

// PHOTO PREVIEW
$("#imageFile").addEventListener("change", event => {

  const file = event.target.files[0];
  const preview = $("#imagePreview");

  if (!file) {
    preview.style.display = "none";
    return;
  }

  preview.src = URL.createObjectURL(file);
  preview.style.display = "block";

  $("#uploadStatus").textContent =
    "Photo selected. Ready to upload.";
});

// ADD PRODUCT
$("#productForm").onsubmit = async event => {

  event.preventDefault();

  if (!currentOwner || currentOwner.uid !== OWNER_UID) {
    return toast("Owner sign in required");
  }

  const form = event.currentTarget;
  const data = new FormData(form);

  const file = data.get("imageFile");

  const button = $("#addProductButton");

  button.disabled = true;
  button.textContent = "UPLOADING PHOTO...";

  $("#uploadStatus").textContent =
    "Uploading photo to Cloudinary...";

  try {

    const imageUrl = await uploadProductImage(file);

    $("#uploadStatus").textContent =
      "Saving product...";

    await addDoc(collection(db, "products"), {

      name: String(data.get("name")).trim(),

      category: data.get("category"),

      price: Number(data.get("price")),

      image: imageUrl,

      sizes: String(data.get("sizes"))
        .split(",")
        .map(x => x.trim())
        .filter(Boolean),

      stock: Number(data.get("stock")),

      description: String(data.get("description") || "").trim(),

      createdAt: new Date().toISOString()

    });

    form.reset();

    $("#imagePreview").style.display = "none";

    $("#uploadStatus").textContent =
      "Product added successfully!";

    toast("Product added!");

  } catch (error) {

    console.error(error);

    $("#uploadStatus").textContent = error.message;

    toast(error.message);

  } finally {

    button.disabled = false;

    button.textContent =
      "UPLOAD PHOTO & ADD PRODUCT";

  }
};

// OWNER INVENTORY
function renderOwner() {

  if (!currentOwner) return;

  $("#statProducts").textContent = products.length;

  $("#statStock").textContent =
    products.reduce(
      (sum, p) => sum + Number(p.stock || 0),
      0
    );

  $("#inventoryList").innerHTML = products.length

    ? products.map(p => `

      <div class="inventory-row">

        <span>
          <b>${esc(p.name)}</b><br>
          <small>
            ${esc(p.category)} · ${money(p.price)}
          </small>
        </span>

        <span>
          Stock: <b>${Number(p.stock || 0)}</b>
        </span>

        <span>
          <button data-stock="${esc(p.id)}">
            Update stock
          </button>

          <button data-del="${esc(p.id)}">
            Delete
          </button>
        </span>

      </div>

    `).join("")

    : '<p class="muted">No products added yet.</p>';

  // UPDATE STOCK
  $$("[data-stock]").forEach(button => {

    button.onclick = async () => {

      const id = button.dataset.stock;

      const p = products.find(x => x.id === id);

      const value = prompt(
        "Enter new stock quantity:",
        p.stock
      );

      if (value === null || value.trim() === "") return;

      const stock = Number(value);

      if (!Number.isInteger(stock) || stock < 0) {
        return toast("Enter a valid stock quantity");
      }

      try {

        await updateDoc(
          doc(db, "products", id),
          { stock }
        );

        toast("Stock updated");

      } catch (error) {

        console.error(error);

        toast("Could not update stock");

      }
    };
  });

  // DELETE PRODUCT
  $$("[data-del]").forEach(button => {

    button.onclick = async () => {

      if (!confirm("Delete this product?")) return;

      try {

        await deleteDoc(
          doc(db, "products", button.dataset.del)
        );

        toast("Product deleted");

      } catch (error) {

        console.error(error);

        toast("Could not delete product");

      }
    };
  });
}

// STORE SETTINGS
async function loadSettings() {

  try {

    const result = await getDoc(
      doc(db, "settings", "store")
    );

    if (result.exists()) {

      settings = {
        ...settings,
        ...result.data()
      };

    }

    $("#ownerWhatsApp").value =
      settings.whatsapp || "";

    $("#ownerTagline").value =
      settings.tagline || "";

    $("#supportStatus").textContent =
      settings.whatsapp
        ? "WhatsApp support is configured."
        : "WhatsApp number not configured yet.";

    renderCart();

  } catch (error) {

    console.error(error);

    toast("Could not load store settings");

  }
}

// LOAD SETTINGS FOR ALL VISITORS
loadSettings();

// SAVE WHATSAPP NUMBER
$("#saveWhatsApp").onclick = async () => {

  const number =
    $("#ownerWhatsApp").value.replace(/\D/g, "");

  if (number && number.length < 10) {
    return toast("Enter a valid number with country code");
  }

  try {

    await setDoc(
      doc(db, "settings", "store"),
      { whatsapp: number },
      { merge: true }
    );

    settings.whatsapp = number;

    renderCart();

    $("#supportStatus").textContent =
      number
        ? "WhatsApp support is configured."
        : "WhatsApp number not configured yet.";

    toast("WhatsApp number saved");

  } catch (error) {

    console.error(error);

    toast("Could not save WhatsApp number");

  }
};

// SAVE TAGLINE
$("#saveTagline").onclick = async () => {

  const tagline =
    $("#ownerTagline").value.trim();

  try {

    await setDoc(
      doc(db, "settings", "store"),
      { tagline },
      { merge: true }
    );

    settings.tagline = tagline;

    toast("Tagline saved");

  } catch (error) {

    console.error(error);

    toast("Could not save tagline");

  }
};

// SUPPORT WHATSAPP
$("#supportWhatsApp").onclick = () => {

  if (!settings.whatsapp) {
    return toast("WhatsApp number is not configured yet");
  }

  window.open(
    `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
      "Hello PURGABHA HOUSE RJ 18, I need help."
    )}`,
    "_blank"
  );
};

// FOOTER YEAR
$("#year").textContent =
  new Date().getFullYear();

// INITIAL RENDER
renderProducts();
renderCart();
