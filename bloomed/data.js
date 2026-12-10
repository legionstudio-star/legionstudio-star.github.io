/* Bloomed by Niky · datos editables de la tienda
   - Para cambiar el WhatsApp, el Instagram o el TikTok: CONFIG.
   - Para agregar una prenda: copia un objeto de PRODUCTS y cambia sus datos.
   - Precios en dólares (USD). Fotos temporales: reemplazar por las reales. */

window.CONFIG = {
  brand: "Bloomed by Niky",
  instagram: "bloomed.bn",
  tiktok: "bloomedbyniky",
  whatsapp: "573234953988", // número temporal de ejemplo, cambiar por el de Niky
  currency: "USD",
  sizes: ["XS", "S", "M", "L", "XL", "XXL"],
};

/* Cada prenda: id, colección, nombre por idioma, precio, color (nombre + muestra),
   foto en percha (img), fotos en modelo (ella / el) y la frase. */
window.PRODUCTS = [
  {
    id: "notluck-black", line: "notluck", type: "hoodie", price: 80, badge: "limited",
    color: { es: "Negro", en: "Black", pt: "Preto" }, swatch: "#2b2a29",
    img: "img/prendas/hoodie-black.webp", ella: "img/modelo/ella-black.webp", el: "img/modelo/el-black.webp",
  },
  {
    id: "notluck-navy", line: "notluck", type: "hoodie", price: 80, badge: "limited",
    color: { es: "Azul noche", en: "Navy", pt: "Azul-marinho" }, swatch: "#2a3550",
    img: "img/prendas/hoodie-navy.webp", ella: "img/modelo/ella-navy.webp", el: "img/modelo/el-navy.webp",
  },
  {
    id: "notluck-brown", line: "notluck", type: "hoodie", price: 80, badge: "limited",
    color: { es: "Chocolate", en: "Chocolate", pt: "Chocolate" }, swatch: "#4a362b",
    img: "img/prendas/hoodie-brown.webp", ella: "img/modelo/ella-brown.webp", el: "img/modelo/el-brown.webp",
  },
  {
    id: "notluck-cream", line: "notluck", type: "hoodie", price: 80, badge: "new",
    color: { es: "Crema", en: "Cream", pt: "Creme" }, swatch: "#ddd5c4",
    img: "img/prendas/hoodie-cream.webp", ella: "img/modelo/ella-cream.webp", el: "img/modelo/el-cream.webp",
  },
  {
    id: "purpose-white", line: "purpose", type: "tee", price: 45, badge: "new",
    color: { es: "Blanco", en: "White", pt: "Branco" }, swatch: "#f1ede4",
    img: "img/prendas/tee-white.webp", ella: "img/modelo/ella-tee.webp", el: "img/modelo/el-tee.webp",
  },
];

window.LINES = {
  notluck: {
    name: { es: "Hoodie It's Not Luck", en: "It's Not Luck Hoodie", pt: "Moletom It's Not Luck" },
    phrase: "It's not luck, it's God.",
    desc: {
      es: "Algodón pesado con lavado vintage, corte oversize unisex y la frase estampada en relieve en la espalda.",
      en: "Heavyweight cotton with a vintage wash, unisex oversized fit and a puff-print phrase across the back.",
      pt: "Algodão pesado com lavagem vintage, modelagem oversized unissex e a frase em relevo nas costas.",
    },
  },
  purpose: {
    name: { es: "Camiseta Purpose", en: "Purpose Tee", pt: "Camiseta Purpose" },
    phrase: "More than clothing. A purpose.",
    desc: {
      es: "Camiseta pesada de corte amplio, con una cruz fina y la frase de la marca en la espalda.",
      en: "Heavyweight boxy tee with a fine cross and the brand phrase on the back.",
      pt: "Camiseta pesada de modelagem ampla, com uma cruz fina e a frase da marca nas costas.",
    },
  },
};
