import "server-only";
import { randomUUID } from "node:crypto";
import { DEFAULT_SOCIALS, validSocialUrl } from "@/lib/social-links";
import { getCanonicalProductId } from "@/lib/products";
import { isRetiredProduct } from "@/lib/retired-products";
import { DISCOVERY_CATEGORIES, type HomeDiscovery } from "@/lib/home-discovery";
import type { StoreState, StoreProduct, StoreOrder, Discount, Customer, StoreReturn, HomepageContent, StoreCategory } from "@/lib/store-types";
import { DEFAULT_CATEGORIES } from "@/lib/store-types";
import { registerCategorySlug, unregisterCategorySlug } from "@/lib/categories-config";
import { StoreError } from "./store-repository";
import { expirePendingOrders } from "./payhere";
import { audShippingFee } from "@/lib/shipping";
import { syncCategoryToSupabase, deleteCategoryFromSupabase } from "./supabase-sync";
import { editorialUpdate } from "./editorial-validation";
import { DEFAULT_EDITORIAL, editorialEqual } from "@/lib/editorial-content";
type Input = Record<string, unknown>;
export function object(value: unknown): Input { if (!value || typeof value !== "object" || Array.isArray(value)) throw new StoreError("The submitted data is invalid."); return value as Input; }
export function text(value: unknown, max = 2000): string { if (value === undefined || value === null) return ""; if (typeof value !== "string" || value.length > max) throw new StoreError(`Text fields must contain no more than ${max} characters.`); return value.trim(); }
function required(value: unknown, label: string, max = 200) { const v = text(value, max); if (!v) throw new StoreError(`${label} is required.`); return v; }
export function number(value: unknown, max = 10000000): number { const n = Number(value); if (!Number.isFinite(n) || n < 0 || n > max) throw new StoreError("Enter a valid positive amount."); return Math.round(n * 100) / 100; }
function integer(value: unknown, max = 1000000) { const n = number(value, max); if (!Number.isInteger(n)) throw new StoreError("Stock and quantities must be whole numbers."); return n; }
function choice<T extends string>(value: unknown, values: readonly T[], label: string): T { if (!values.includes(value as T)) throw new StoreError(`Choose a valid ${label}.`); return value as T; }
export function imagePath(value: unknown) { const v = required(value, "Image", 500);const mediaOrigin=process.env.NEXT_PUBLIC_SUPABASE_URL; if(mediaOrigin){try{const u=new URL(v);if(u.protocol==="https:"&&u.origin===new URL(mediaOrigin).origin&&u.pathname.startsWith("/storage/v1/object/public/bindy-media/")&&!u.search&&!u.hash)return v;}catch{}} if (!/^\/(images|uploads)\/[\w\s./()…-]+$/.test(v) || v.includes("..")) throw new StoreError("Choose an image from your media library."); return v; }
function strings(value: unknown, max = 20): string[] { if (!Array.isArray(value) || value.length > max) throw new StoreError("The list contains too many items."); return value.map(v => required(v, "Value", 200)); }
function email(value: unknown) { const v = required(value, "Email").toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new StoreError("Enter a valid email address."); return v; }
function optionalDate(value: unknown) { const v = text(value, 30); if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new StoreError("Enter a valid date."); return v; }
export function saveProduct(state: StoreState, input: Input) {
  const id = required(input.id, "Product URL", 100);
  if (isRetiredProduct(id)) throw new StoreError("This product has been withdrawn from sale.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || getCanonicalProductId(id) !== id) throw new StoreError("Use a unique product URL with lowercase letters, numbers and hyphens.");
  const existing = state.products.find(p => p.id === id);
  if (!state.categories || !state.categories.length) state.categories = structuredClone(DEFAULT_CATEGORIES);
  const validCategories = state.categories.map(c => c.name);
  let categoryInput = input.category ? String(input.category).trim() : "";
  if (categoryInput && !validCategories.some(c => c.toLowerCase() === categoryInput.toLowerCase())) {
    const slug = categoryInput.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    state.categories.push({
      id: `cat-${randomUUID().slice(0, 8)}`,
      name: categoryInput,
      slug: slug || `cat-${Date.now()}`,
      description: "",
      subcategories: [],
      sortOrder: state.categories.length + 1,
      status: "active"
    });
    validCategories.push(categoryInput);
  }
  const category = choice(categoryInput, validCategories, "category") as any;
  const gallery = strings(input.gallery, 8).map(imagePath); if (!gallery.length) throw new StoreError("Add at least one product image.");
  const sizes = strings(input.sizes, 20); if (!sizes.length || new Set(sizes).size !== sizes.length) throw new StoreError("Choose at least one unique size.");
  const rawStock = object(input.stock); const stock = Object.fromEntries(sizes.map(size => [size, integer(rawStock[size] ?? 0)]));
  const sku = required(input.sku, "SKU", 80).toUpperCase(); if (state.products.some(p => p.id !== id && p.sku === sku)) throw new StoreError("That SKU is already in use.");
  const base = existing ?? { ...state.products[0], reviews: [], styleWith: [], story: "The BINDY wardrobe", storyPlace: "", destinations: ["Everyday" as const], quote: "", palette: [text(input.colorHex) || "#DCC7AF"], badge: undefined, imageSource: undefined, rating: undefined, reviewCount: 0, galleryZoom: undefined, galleryLabels: undefined, videoHover: undefined };
  const p: StoreProduct = { ...base, id, name: required(input.name, "Product name"), sku, category,
    description: required(input.description, "Description", 5000), fabric: required(input.fabric, "Fabric"), colorName: required(input.colorName, "Colour"),
    colorHex: /^#[0-9a-f]{6}$/i.test(text(input.colorHex)) ? text(input.colorHex) : "#DCC7AF",
    priceAud: number(input.priceAud), priceLkr: input.priceLkr===undefined?existing?.priceLkr:number(input.priceLkr), compareAtAud: number(input.compareAtAud ?? 0), costAud: number(input.costAud ?? 0),
    status: choice(input.status, ["active", "draft", "archived"] as const, "product status"), featured: input.featured === true,
    sizes, stock, trackInventory: input.trackInventory === undefined ? existing?.trackInventory !== false : input.trackInventory !== false, lowStockThreshold: integer(input.lowStockThreshold ?? state.settings.lowStockThreshold, 1000), gallery, image: existing && gallery.join() === existing.gallery.join() ? existing.image : gallery[0], imageHover: existing && gallery.join() === existing.gallery.join() ? existing.imageHover : gallery[1] ?? gallery[0],
    cardImage: input.cardImage === undefined ? existing?.cardImage : text(input.cardImage) ? imagePath(input.cardImage) : undefined,
    inventoryCount: Object.values(stock).reduce((s, n) => s + n, 0),
    parentCategory: (category === "Dresses" ? "Dresses" : category === "Tops & Blouses" ? "Tops" : category === "Skirts & Pants" ? "Bottoms" : category === "Two Piece Sets" ? "Resort Wear" : category) as any,
    subCategory: text(input.subCategory, 100) || "Casual", collectionName: choice(input.collectionName, ["Serendipity", "Collection 02", "Atelier Separates"] as const, "collection"),
    heritage: text(input.heritage, 10000), craftDetails: strings(input.craftDetails ?? [], 15), care: strings(input.care ?? [], 15),
    catalogueCode: input.catalogueCode === undefined ? existing?.catalogueCode : text(input.catalogueCode, 80),
    catalogueOrder: input.catalogueOrder === undefined || input.catalogueOrder === "" ? existing?.catalogueOrder : number(input.catalogueOrder, 100000),
    fitNote: input.fitNote === undefined ? existing?.fitNote : text(input.fitNote, 1000),
    bestFor: input.bestFor === undefined ? existing?.bestFor : text(input.bestFor, 1000),
    availableColors: input.availableColors === undefined ? existing?.availableColors : strings(input.availableColors, 20),
    soldSeparately: input.soldSeparately === true, updatedAt: new Date().toISOString(),
  };
  if (p.compareAtAud && p.compareAtAud <= p.priceAud) throw new StoreError("Compare-at price must be higher than the selling price.");
  if (existing && gallery.join() !== existing.gallery.join()) { p.galleryZoom = undefined; p.galleryLabels = undefined; }
  if (existing) state.products[state.products.indexOf(existing)] = p; else state.products.push(p);

  // Automatically register newly added subcategory to the category's master list
  if (p.subCategory && p.subCategory.trim() && p.subCategory.trim() !== "Casual") {
    if (!state.categories || !state.categories.length) state.categories = structuredClone(DEFAULT_CATEGORIES);
    const cat = state.categories.find(c => c.name.toLowerCase() === p.category.toLowerCase() || c.slug.toLowerCase() === p.category.toLowerCase());
    if (cat && !cat.subcategories.some(s => s.toLowerCase() === p.subCategory.trim().toLowerCase())) {
      cat.subcategories.push(p.subCategory.trim());
      syncCategoryToSupabase(cat).catch(() => {});
    }
  }

  return p;
}
export function discountTotal(state: StoreState, code: string, subtotal: number, shipping: number, currency: "AUD" | "LKR" = "AUD") {
  if (!code) return { discount: 0, shipping, coupon: undefined };
  const d = state.discounts.find(d => d.code === code.toUpperCase()); const today = new Date().toISOString().slice(0, 10);
  if (!d || !d.active || (d.startsAt && today < d.startsAt) || (d.endsAt && today > d.endsAt) || (d.usageLimit && d.used >= d.usageLimit)) throw new StoreError("This discount code is invalid or expired.");
  if (subtotal < d.minimum) throw new StoreError(`Spend at least $${d.minimum.toFixed(2)} to use this code.`);
  if (d.type === "shipping" && currency === "AUD" && state.settings.freeShippingEnabled === false) throw new StoreError("Free-shipping codes are not available for Australian orders.");
  return { discount: Math.round(Math.min(subtotal, d.type === "percentage" ? subtotal * d.value / 100 : d.type === "fixed" ? d.value : 0) * 100) / 100, shipping: d.type === "shipping" ? 0 : shipping, coupon: d };
}
export function createOrder(state: StoreState, input: Input): StoreOrder {
  expirePendingOrders(state);
  if (!state.settings.acceptingOrders) throw new StoreError("The store is temporarily not accepting new orders.");
  const requestId = required(input.requestId, "Request reference", 100);
  const person = object(input.customer); const customerEmail = email(person.email); const customerName = required(person.name, "Customer name");
  const prior = state.orders.find(o => o.requestId === requestId); if (prior) { if(prior.email!==customerEmail) throw new StoreError("This order reference cannot be reused.",409); return prior; }
  const address = required(person.address, "Shipping address", 1500); const phone = text(person.phone, 60);
  if (!Array.isArray(input.items) || !input.items.length || input.items.length > 50) throw new StoreError("Add between 1 and 50 order items.");
  const grouped = new Map<string, { productId: string; size: string; quantity: number }>();
  for (const raw of input.items) {
    const item = object(raw); const productId = getCanonicalProductId(required(item.productId, "Product")); const requestedSize = required(item.size, "Size"); const sizes = state.products.find(p=>p.id===productId)?.sizes ?? []; const size = sizes.find(s=>s===requestedSize) ?? sizes.find(s=>s.startsWith(`${requestedSize} (`)) ?? requestedSize; const quantity = integer(item.quantity, 99);
    if (quantity < 1) throw new StoreError("Order quantity must be at least one.");
    const key = `${productId}:${size}`; const existing = grouped.get(key); if (existing) existing.quantity += quantity; else grouped.set(key, { productId, size, quantity });
  }
  const items = Array.from(grouped.values()).map(item => {
    const p = state.products.find(p => p.id === item.productId && p.status === "active" && !isRetiredProduct(p.id));
    if (!p || !p.sizes.includes(item.size)) throw new StoreError("A selected product or size is no longer available.");
    if (p.trackInventory !== false && (p.stock[item.size] ?? 0) < item.quantity) throw new StoreError(`${p.name} has only ${p.stock[item.size] ?? 0} left in ${item.size}.`);
    const isCod = input.currency === "LKR" || input.paymentMethod === "cod";
    const unitPrice = isCod ? (p.priceLkr || Math.round(p.priceAud * (state.settings.cod?.demoMultiplier ?? 200))) : p.priceAud;
    return { ...item, inventoryTracked: p.trackInventory !== false, name: p.name, image: p.image, priceAud: p.priceAud, unitPrice };
  });
  const isCod = input.currency === "LKR" || input.paymentMethod === "cod";
  const currency = isCod ? "LKR" : "AUD";
  const subtotal = Math.round(items.reduce((s, i) => s + (i.unitPrice ?? i.priceAud) * i.quantity, 0) * 100) / 100;
  const shipping = isCod ? (state.settings.cod?.shippingLkr ?? 650) : audShippingFee(state.settings, subtotal, input.shippingMethod === "express" ? "express" : "standard");
  const code = text(input.discountCode, 30).toUpperCase(); const result = discountTotal(state, code, subtotal, shipping, currency);
  let customer = state.customers.find(c => c.email === customerEmail);
  if (!customer) { customer = { id: randomUUID(), name: customerName, email: customerEmail, phone, address, notes: "", createdAt: new Date().toISOString() }; state.customers.push(customer); }
  const now = new Date().toISOString();
  const order: StoreOrder = { id: randomUUID(), number: `${state.settings.orderPrefix}-${String(state.orders.length + 1001)}`, customerId: customer.id,
    customerName, email: customerEmail, phone, address, items, subtotal, discount: result.discount, shipping: result.shipping,
    total: Math.round((subtotal - result.discount + result.shipping) * 100) / 100, discountCode: code, payment: "unpaid", fulfillment: "unfulfilled", carrier: "", tracking: "", notes: text(input.notes, 5000), createdAt: now, updatedAt: now, requestId, currency, paymentMethod: isCod ? "cod" : undefined, testMode: (isCod && state.settings.cod?.testMode) || undefined };
  for (const item of items) if(item.inventoryTracked !== false) state.products.find(p => p.id === item.productId)!.stock[item.size] -= item.quantity;
  if (result.coupon) result.coupon.used++;
  state.orders.unshift(order); return order;
}
export function applyAction(state: StoreState, action: string, v: Input): unknown {
  switch (action) {
    case "promotions": {
      if(!Array.isArray(v.promotions)||v.promotions.length>12) throw new StoreError("Use up to 12 promotions.");
      state.promotions=v.promotions.map(raw=>{const p=object(raw);const link=required(p.link,"Promotion link",300);if(!/^\/(?!\/)/.test(link)||link.includes("\\")) throw new StoreError("Use a link to a page on this store."); const startsAt=optionalDate(p.startsAt),endsAt=optionalDate(p.endsAt);if(startsAt&&endsAt&&endsAt<startsAt)throw new StoreError("The end date must follow the start date.");const code=text(p.code,30).toUpperCase();if(code&&!state.discounts.some(d=>d.code===code&&d.active))throw new StoreError("Choose an active discount code, or leave the code blank.");return {id:text(p.id,100)||randomUUID(),title:required(p.title,"Promotion title",100),description:text(p.description,300),code,link,startsAt,endsAt,published:p.published===true};});return;
    }
    case "save-product": return saveProduct(state, v);
    case "remove-product-review": {
      const productId = required(v.productId, "Product ID");
      const reviewId = required(v.reviewId, "Review ID");
      const product = state.products.find(p => p.id === productId);
      if (!product) throw new StoreError("Product not found.", 404);
      const reviews = product.reviews ?? [];
      if (!reviews.some(review => review.id === reviewId)) throw new StoreError("Review not found on this product.", 404);

      product.reviews = reviews.filter(review => review.id !== reviewId);
      product.updatedAt = new Date().toISOString();
      return { removedReviewId: reviewId };
    }
    case "delete-product": {
      const id = required(v.id || v.slug, "Product ID");
      const idx = state.products.findIndex(p => p.id === id);
      if (idx === -1) throw new StoreError("Product not found.", 404);
      const [removed] = state.products.splice(idx, 1);
      for (const p of state.products) {
        if (p.styleWith) p.styleWith = p.styleWith.filter(sid => sid !== removed.id);
      }
      if (state.homepage) {
        for (const key of ["spotlight", "shopTheLook", "newsletter"] as const) {
          if (state.homepage[key]?.productIds) {
            state.homepage[key].productIds = state.homepage[key].productIds.filter(pid => pid !== removed.id);
            if (key !== "newsletter" && state.homepage[key].productIds.length < (key === "shopTheLook" ? 2 : 1)) {
              state.homepage[key].published = false;
            }
          }
        }
      }
      return { deletedId: removed.id, deleted: true, name: removed.name };
    }
    case "delete-products": {
      const ids = strings(v.ids, 200);
      if (!ids.length) throw new StoreError("Select products to delete.");
      state.products = state.products.filter(p => !ids.includes(p.id));
      for (const p of state.products) {
        if (p.styleWith) p.styleWith = p.styleWith.filter(sid => !ids.includes(sid));
      }
      if (state.homepage) {
        for (const key of ["spotlight", "shopTheLook", "newsletter"] as const) {
          if (state.homepage[key]?.productIds) {
            state.homepage[key].productIds = state.homepage[key].productIds.filter(pid => !ids.includes(pid));
            if (key !== "newsletter" && state.homepage[key].productIds.length < (key === "shopTheLook" ? 2 : 1)) {
              state.homepage[key].published = false;
            }
          }
        }
      }
      return { deletedIds: ids, deletedCount: ids.length };
    }
    case "product-status": {
      const ids = strings(v.ids, 200); const status = choice(v.status, ["active", "draft", "archived"] as const, "status");
      if (status !== "archived" && ids.some(isRetiredProduct)) throw new StoreError("A withdrawn product cannot be returned to sale.");
      if (!ids.length || ids.some(id => !state.products.some(p => p.id === id))) throw new StoreError("Select products to update.");
      for (const p of state.products.filter(p => ids.includes(p.id))) { p.status = status; p.updatedAt = new Date().toISOString(); } return;
    }
    case "inventory": {
      const product = state.products.find(p => p.id === v.id); if (!product) throw new StoreError("Product not found.", 404);
      const stock = object(v.stock); for (const size of product.sizes) product.stock[size] = integer(stock[size] ?? 0);
      product.trackInventory = v.trackInventory === undefined ? product.trackInventory !== false : v.trackInventory !== false;
      product.inventoryCount = Object.values(product.stock).reduce((s, n) => s + n, 0);
      product.updatedAt = new Date().toISOString(); return;
    }
    case "create-order": return createOrder(state, v);
    case "update-order": {
      const order = state.orders.find(o => o.id === v.id); if (!order) throw new StoreError("Order not found.", 404);
      const status = choice(v.fulfillment, ["unfulfilled", "packed", "shipped", "delivered", "cancelled"] as const, "fulfilment status");
      if(order.testMode&&(!["unfulfilled","cancelled"].includes(status)||v.payment!=="unpaid"))throw new StoreError("Test orders cannot be dispatched, collected or marked paid. Cancel the test when finished.");
      if ((order.fulfillment === "shipped" && !["shipped","delivered"].includes(status)) || (order.fulfillment === "delivered" && status !== "delivered")) throw new StoreError("Dispatched orders cannot move backwards. Use a return for items sent back.");
      if (order.fulfillment === "cancelled" && status !== "cancelled") throw new StoreError("Cancelled orders cannot be reopened. Create a new order instead.");
      if ((status === "shipped" || status === "delivered") && !text(v.tracking)) throw new StoreError("Add a real tracking number before marking this order as shipped.");
      if (status === "cancelled" && order.fulfillment !== "cancelled") {
        if (order.fulfillment === "shipped" || order.fulfillment === "delivered") throw new StoreError("Use a return for orders that have already shipped.");
        if(!order.testMode)for (const item of order.items) { const p = state.products.find(p => p.id === item.productId); if (p && item.inventoryTracked !== false) p.stock[item.size] = (p.stock[item.size] ?? 0) + item.quantity; }
      }
      const payment = choice(v.payment, ["unpaid", "paid", "refunded"] as const, "payment status");
      if(order.gateway && payment!==order.payment) throw new StoreError("PayHere payment status is updated by verified gateway notifications. Record refunds in PayHere first.");
      if(["packed","shipped","delivered"].includes(status)&&payment!=="paid"&&(order.paymentMethod!=="cod"||status==="delivered")) throw new StoreError("Confirm payment before dispatching a prepaid order or completing a COD delivery.");
      if (payment === "refunded" && order.payment === "unpaid") throw new StoreError("Only a paid order can be marked as refunded.");
      if (order.payment === "refunded" && payment !== "refunded") throw new StoreError("A refunded payment cannot be changed.");
      order.fulfillment = status; order.payment = payment; order.tracking = text(v.tracking, 150); order.carrier = text(v.carrier, 100); order.notes = text(v.notes, 5000); order.updatedAt = new Date().toISOString(); return order;
    }
    case "save-customer": {
      const id = text(v.id) || randomUUID(); const current = state.customers.find(c => c.id === id); const contact = email(v.email);
      if (state.customers.some(c => c.id !== id && c.email === contact)) throw new StoreError("A customer with this email already exists.");
      const customer: Customer = { id, name: required(v.name, "Name"), email: contact, phone: text(v.phone, 60), address: text(v.address, 1500), notes: text(v.notes, 5000), createdAt: current?.createdAt ?? new Date().toISOString() };
      if (current) Object.assign(current, customer); else state.customers.push(customer); return customer;
    }
    case "save-discount": {
      const id = text(v.id) || randomUUID(); const current = state.discounts.find(d => d.id === id); const code = required(v.code, "Discount code", 30).toUpperCase();
      if (!/^[A-Z0-9_-]+$/.test(code) || state.discounts.some(d => d.id !== id && d.code === code)) throw new StoreError("Use a unique code containing letters, numbers, hyphens or underscores.");
      const type = choice(v.type, ["percentage", "fixed", "shipping"] as const, "discount type");
      const d: Discount = { id, code, type, value: type === "shipping" ? 0 : number(v.value, type === "percentage" ? 100 : 100000), minimum: number(v.minimum), startsAt: optionalDate(v.startsAt), endsAt: optionalDate(v.endsAt), usageLimit: integer(v.usageLimit ?? 0), used: current?.used ?? 0, active: v.active === true };
      if (d.startsAt && d.endsAt && d.endsAt < d.startsAt) throw new StoreError("The end date must follow the start date.");
      if (current) Object.assign(current, d); else state.discounts.push(d); return d;
    }
    case "save-return": {
      const order = state.orders.find(o => o.id === v.orderId); if (!order || !["shipped","delivered"].includes(order.fulfillment)) throw new StoreError("Choose a dispatched order eligible for a return. Cancel unshipped orders instead.");
      const current = state.returns.find(r => r.id === v.id); const status = choice(v.status, ["requested", "approved", "received", "closed", "declined"] as const, "return status");
      if (current && (current.status === "closed" || current.status === "declined") && status !== current.status) throw new StoreError("This return has already been resolved.");
      if (current?.restocked && (status === "declined" || status === "requested" || status === "approved")) throw new StoreError("Received and restocked returns cannot be moved back to an earlier status.");
      if (current && current.orderId !== order.id) throw new StoreError("A return cannot be moved to a different order.");
      const amount = number(v.amount, order.total); const otherRefunds = state.returns.filter(r => r.orderId === order.id && r.id !== current?.id && r.status !== "declined").reduce((s, r) => s + r.amount, 0);
      if (amount + otherRefunds > order.total) throw new StoreError("The combined refund amount exceeds the order total.");
      const r: StoreReturn = { id: current?.id ?? randomUUID(), orderId: order.id, reason: required(v.reason, "Return reason", 2000), amount, status, restocked: current?.restocked ?? false, notes: text(v.notes, 5000), createdAt: current?.createdAt ?? new Date().toISOString() };
      if (v.restock === true && !r.restocked) {
        if (status !== "received" && status !== "closed") throw new StoreError("Mark the return as received before restocking.");
        if (state.returns.some(item => item.orderId === order.id && item.restocked)) throw new StoreError("This order has already been restocked.");
        for (const line of order.items) { const p = state.products.find(p => p.id === line.productId); if (p && line.inventoryTracked !== false) p.stock[line.size] = (p.stock[line.size] ?? 0) + line.quantity; } r.restocked = true;
      }
      if (current) Object.assign(current, r); else state.returns.unshift(r); return r;
    }
    case "message-status": {
      const message = state.messages.find(m => m.id === v.id); if (!message) throw new StoreError("Message not found.", 404);
      message.status = choice(v.status, ["new", "resolved"] as const, "message status"); message.notes = text(v.notes, 5000); return;
    }
    case "subscriber-status": {
      const subscriber = state.subscribers.find(s => s.id === v.id); if (!subscriber) throw new StoreError("Subscriber not found.", 404); subscriber.active = v.active === true; return;
    }
    case "tracking": {
      const ga4Id=text(v.ga4Id,22),searchConsoleToken=text(v.searchConsoleToken,160);
      if(ga4Id&&!/^G-[A-Z0-9]{4,20}$/.test(ga4Id))throw new StoreError("Use a GA4 measurement ID beginning G-.");
      if(searchConsoleToken&&!/^[A-Za-z0-9_-]{10,160}$/.test(searchConsoleToken))throw new StoreError("Paste the verification token only, without HTML.");
      state.settings.tracking={ga4Id,searchConsoleToken};return;
    }
    case "settings": {
      const s = state.settings;
      if(v.cod!==undefined){const c=object(v.cod);const demoMultiplier=number(c.demoMultiplier,10000);if(demoMultiplier<=0)throw new StoreError("Demo pricing multiplier must be positive.");s.cod={enabled:c.enabled===true,testMode:c.testMode!==false,demoMultiplier,shippingLkr:number(c.shippingLkr,100000)};}
      s.storeName = required(v.storeName, "Store name"); s.email = email(v.email); s.phone = text(v.phone, 60); s.address = text(v.address, 1000); s.announcement = text(v.announcement, 300);
      s.freeShippingThreshold = number(v.freeShippingThreshold); s.standardShipping = number(v.standardShipping); s.expressShipping = number(v.expressShipping); s.returnsDays = integer(v.returnsDays, 365); s.lowStockThreshold = integer(v.lowStockThreshold, 1000); s.acceptingOrders = v.acceptingOrders === true;
      if (v.freeShippingEnabled !== undefined) s.freeShippingEnabled = v.freeShippingEnabled === true;
      for (const key of ["instagram", "facebook", "tiktok"] as const) {
        const value = v[key] === undefined ? s[key] ?? DEFAULT_SOCIALS[key] : text(v[key], 300);
        if (value && !validSocialUrl(value, key)) throw new StoreError(`Use a full HTTPS ${key === "tiktok" ? "TikTok" : key[0].toUpperCase()+key.slice(1)} profile URL.`);
        s[key] = value;
      }
      s.orderPrefix = required(v.orderPrefix, "Order prefix", 10).replace(/[^A-Za-z0-9]/g, "").toUpperCase(); if (!s.orderPrefix) throw new StoreError("Use letters or numbers for the order prefix."); return;
    }
    case "discovery": {
      const input = object(v.discovery);
      if (!Array.isArray(input.features) || input.features.length !== 2) throw new StoreError("Use two editorial photo panels.");
      if (!Array.isArray(input.categories) || input.categories.length !== 4) throw new StoreError("Add a photo for each of the four clothing categories.");
      const mission = object(input.mission);
      const discovery: HomeDiscovery = {
        featuresEnabled: input.featuresEnabled === true,
        heading: input.featuresEnabled === true ? required(input.heading, "Editorial heading", 100) : text(input.heading, 100),
        categoryHeading: required(input.categoryHeading, "Category heading", 100),
        features: input.features.map(raw => { const p = object(raw); return { title: required(p.title, "Panel heading", 80), label: text(p.label, 100), action: required(p.action, "Button label", 80), image: imagePath(p.image), alt: required(p.alt, "Image description", 250), category: choice(p.category, DISCOVERY_CATEGORIES, "category") }; }),
        categories: input.categories.map(raw => { const p = object(raw); return { category: choice(p.category, DISCOVERY_CATEGORIES, "category"), image: imagePath(p.image), alt: required(p.alt, "Image description", 250) }; }),
        mission: { enabled: mission.enabled === true, label: text(mission.label, 100), title: text(mission.title, 100), body: text(mission.body, 600) },
      };
      if (new Set(discovery.categories.map(c => c.category)).size !== 4) throw new StoreError("Choose each clothing category once.");
      if (discovery.mission.enabled && (!discovery.mission.title || !discovery.mission.body)) throw new StoreError("Add a heading and message before showing the brand story.");
      state.discovery = discovery;
      return;
    }
    case "homepage": {
      const input = object(v.homepage);
      const homepage = {} as HomepageContent;
      for (const key of ["spotlight", "shopTheLook", "newsletter"] as const) {
        const section = object(input[key]);
        const published = section.published === true;
        const title = text(section.title, 100);
        const productIds = key === "newsletter" ? [] : strings(section.productIds, key === "spotlight" ? 3 : 2);
        if (new Set(productIds).size !== productIds.length) throw new StoreError("Choose each product only once in a section.");
        if (productIds.some(id => !state.products.some(p => p.id === id && p.status !== "archived"))) throw new StoreError("A selected product is unavailable. Choose another product.");
        if (published) {
          if (!title) throw new StoreError("Add a heading before publishing a homepage section.");
          if (key !== "newsletter" && productIds.length < (key === "shopTheLook" ? 2 : 1)) throw new StoreError(key === "shopTheLook" ? "Choose two products before publishing Shop the Look." : "Choose at least one spotlight product before publishing.");
          if (productIds.some(id => !state.products.some(p => p.id === id && p.status === "active"))) throw new StoreError("Only active products can appear in a published section.");
        }
        homepage[key] = { published, title, eyebrow: text(section.eyebrow, 100), description: text(section.description, 500), productIds };
      }
      state.homepage = homepage;
      return;
    }
    case "editorial-page": {
      if(v.key!=="about"&&v.key!=="stories")throw new StoreError("Choose About or Bindy Stories.");
      if(!editorialEqual(v.expectedPage,(state.editorial??DEFAULT_EDITORIAL)[v.key]))throw new StoreError("This page was edited elsewhere. Load the latest saved version before saving your draft.",409);
      editorialUpdate(state,v.key,v.page);
      return state.editorial![v.key];
    }
    case "content": {
      if (!Array.isArray(v.hero) || !v.hero.length || v.hero.length > 8) throw new StoreError("Use between 1 and 8 hero slides.");
      const hero = v.hero.map((slide, i) => { const s = object(slide); const link = required(s.link, "Slide link", 300); if (!link.startsWith("/") || link.startsWith("//") || link.includes("\\")) throw new StoreError("Hero links must point to a page on this store."); return { id: text(s.id) || randomUUID(), name: required(s.name, "Slide name", 80), label: text(s.label, 100), title: required(s.title, "Headline", 40), italic: required(s.italic, "Second headline line", 40), note: text(s.note, 300), image: imagePath(s.image), alt: required(s.alt, "Image description", 250), link, product: required(s.product, "Link caption", 80), position: /^\d{1,3}% \d{1,3}%$/.test(text(s.position)) ? text(s.position) : "50% 50%", mobile: /^\d{1,3}% \d{1,3}%$/.test(text(s.mobile)) ? text(s.mobile) : "50% 50%", enabled: s.enabled === true }; });
      if (!hero.some(s => s.enabled)) throw new StoreError("Keep at least one hero slide enabled.");
      state.hero = hero;
      if (Array.isArray(v.pages)) state.pages = v.pages.map(raw => { const p = object(raw); const slug = required(p.slug, "Page URL", 80); if (!/^[a-z0-9-]+$/.test(slug)) throw new StoreError("Page URLs may contain lowercase letters and hyphens."); return { slug, title: required(p.title, "Page title"), body: text(p.body, 30000), published: p.published === true }; });
      return;
    }
    case "delete-customer": {
      const id = required(v.id, "Customer ID");
      const idx = state.customers.findIndex(c => c.id === id);
      if (idx === -1) throw new StoreError("Customer not found.", 404);
      const customer = state.customers[idx];
      const hasOrders = state.orders.some(o => o.customerId === id);
      if (hasOrders) {
        customer.name = "Anonymised Customer";
        customer.email = `anonymised-${id.slice(0, 8)}@deleted.local`;
        customer.phone = "";
        customer.address = "";
        customer.notes = "Customer personal details erased upon request.";
        return { anonymized: true, customer };
      }
      state.customers.splice(idx, 1);
      return { deleted: true, id };
    }
    case "delete-discount": {
      const id = required(v.id, "Discount ID");
      const idx = state.discounts.findIndex(d => d.id === id);
      if (idx === -1) throw new StoreError("Discount not found.", 404);
      const [removed] = state.discounts.splice(idx, 1);
      return { deleted: true, code: removed.code };
    }
    case "delete-media": {
      const url = required(v.url, "Media URL");
      state.media = state.media.filter(m => m.url !== url);
      return { deleted: true, url };
    }
    case "delete-message": {
      const id = required(v.id, "Message ID");
      state.messages = state.messages.filter(m => m.id !== id);
      return { deleted: true, id };
    }
    case "save-category": {
      if (!state.categories || !state.categories.length) state.categories = structuredClone(DEFAULT_CATEGORIES);
      const id = text(v.id) || `cat-${randomUUID().slice(0, 8)}`;
      const name = required(v.name, "Category name", 60);
      const slug = required(v.slug, "Category URL slug", 60).toLowerCase();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new StoreError("Category slug must contain only lowercase letters, numbers, and hyphens.");
      }
      const reserved = ["all", "admin", "cart", "checkout", "account", "returns", "search", "api", "products", "product", "collection", "about", "faq"];
      if (reserved.includes(slug)) {
        throw new StoreError(`"${slug}" is a reserved system path and cannot be used as a category slug.`);
      }
      const existing = state.categories.find(c => c.id === id || c.slug === slug);
      if (state.categories.some(c => c.id !== id && c.slug === slug)) {
        throw new StoreError("Another category is already using this URL slug.");
      }
      if (state.categories.some(c => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
        throw new StoreError("A category with this name already exists.");
      }
      const description = text(v.description, 500);
      const image = text(v.image, 500) || undefined;
      const subcategories = Array.isArray(v.subcategories)
        ? Array.from(new Set(v.subcategories.map(s => text(s, 60)).filter(Boolean)))
        : [];
      const sortOrder = integer(v.sortOrder ?? state.categories.length + 1, 1000);
      const status = choice(v.status ?? "active", ["active", "hidden"] as const, "category status");

      const item: StoreCategory = {
        id,
        name,
        slug,
        description,
        image,
        subcategories,
        sortOrder,
        status
      };

      if (existing) {
        if (existing.name !== name) {
          for (const p of state.products) {
            if (p.category === existing.name) {
              p.category = name as any;
            }
          }
        }
        state.categories[state.categories.indexOf(existing)] = item;
      } else {
        state.categories.push(item);
      }
      registerCategorySlug(item.slug);
      syncCategoryToSupabase(item).catch(() => {});
      return item;
    }
    case "delete-category": {
      if (!state.categories || !state.categories.length) state.categories = structuredClone(DEFAULT_CATEGORIES);
      const id = required(v.id, "Category ID");
      const idx = state.categories.findIndex(c => c.id === id || c.slug === id);
      if (idx === -1) throw new StoreError("Category not found.", 404);
      const category = state.categories[idx];
      const assignedProducts = state.products.filter(p => p.category === category.name || p.category === category.slug);
      if (assignedProducts.length > 0) {
        throw new StoreError(`Cannot delete "${category.name}" because ${assignedProducts.length} product(s) are assigned to it. Reassign or delete those products first.`);
      }
      const [removed] = state.categories.splice(idx, 1);
      unregisterCategorySlug(removed.slug);
      deleteCategoryFromSupabase(removed.id).catch(() => {});
      return { deleted: true, category: removed };
    }
    default: throw new StoreError("This action is not supported.");
  }
}
