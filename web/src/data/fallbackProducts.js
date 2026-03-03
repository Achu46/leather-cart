export const fallbackProducts = [
  {
    id: "classic-leather-wallet",
    name: "Classic Leather Wallet",
    description: "Hand-stitched full-grain wallet with 8 card slots and RFID protection.",
    category: "wallet",
    price: 4999,
    currency: "inr",
    stock: 35,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    id: "urban-messenger-bag",
    name: "Urban Messenger Bag",
    description: "Durable leather messenger bag for work and travel.",
    category: "bag",
    price: 12999,
    currency: "inr",
    stock: 18,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1594223274512-ad4803739b7c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    id: "artisan-leather-belt",
    name: "Artisan Leather Belt",
    description: "Vegetable-tanned leather belt with brushed steel buckle.",
    category: "belt",
    price: 3999,
    currency: "inr",
    stock: 52,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1613390419743-73d48a5e7f5d?auto=format&fit=crop&w=1000&q=80"
    ]
  }
];

export function getFallbackByCategory(category) {
  if (category === "all") return fallbackProducts;
  return fallbackProducts.filter((p) => p.category === category);
}
