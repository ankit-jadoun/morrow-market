const demoCatalog = [
  {
    id: "demo-1",
    name: "The Everyday Knit",
    category: "Clothing",
    price: 2890,
    compareAt: 3490,
    image:
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85",
    badge: "Bestseller",
    sellerName: "Studio Loom",
    featured: true,
    description: "A soft cotton knit with a relaxed fit for everyday layering.",
    stock: 16,
  },
  {
    id: "demo-2",
    name: "City Runner 02",
    category: "Shoes",
    price: 4590,
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
    badge: "Just in",
    sellerName: "Form Footwear",
    featured: true,
    description: "Light on your feet, made for all-day city wandering.",
    stock: 12,
  },
  {
    id: "demo-3",
    name: "Weekend Carryall",
    category: "Accessories",
    price: 3290,
    image:
      "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85",
    sellerName: "Objects & Co.",
    featured: true,
    description: "A roomy everyday carryall in tactile, hard-wearing canvas.",
    stock: 8,
  },
  {
    id: "demo-4",
    name: "Relaxed Linen Shirt",
    category: "Clothing",
    price: 3490,
    image:
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85",
    badge: "Easy days",
    sellerName: "Studio Loom",
    featured: true,
    description: "Breathable linen with a little extra room to move.",
    stock: 15,
  },
  {
    id: "demo-5",
    name: "Sculpted Leather Slide",
    category: "Shoes",
    price: 3990,
    compareAt: 4490,
    image:
      "https://images.unsplash.com/photo-1603487742131-4160ec999306?auto=format&fit=crop&w=900&q=85",
    sellerName: "Form Footwear",
    featured: false,
    description:
      "An effortless leather slide with a comfortable sculpted footbed.",
    stock: 9,
  },
  {
    id: "demo-6",
    name: "Soft Form Tote",
    category: "Accessories",
    price: 2690,
    image:
      "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=900&q=85",
    sellerName: "Objects & Co.",
    featured: false,
    description: "A versatile carryall designed to go where you do.",
    stock: 20,
  },
  {
    id: "demo-7",
    name: "Sunday Crew Sweat",
    category: "Clothing",
    price: 3190,
    compareAt: 3790,
    image:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85",
    badge: "Staff pick",
    sellerName: "North Standard",
    featured: false,
    description: "A brushed cotton layer that feels like a slow Sunday.",
    stock: 13,
  },
  {
    id: "demo-8",
    name: "Everywhere Low Top",
    category: "Shoes",
    price: 4290,
    image:
      "https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=900&q=85",
    sellerName: "Form Footwear",
    featured: false,
    description: "A clean, versatile sneaker with an easy everyday profile.",
    stock: 7,
  },
  {
    id: "demo-9",
    name: "Goldline Hoops",
    category: "Jewellery",
    price: 1890,
    compareAt: 2290,
    image:
      "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=85",
    badge: "Bestseller",
    sellerName: "Forma Fine",
    featured: true,
    description: "Lightweight everyday hoops with a warm gold finish.",
    stock: 11,
  },
  {
    id: "demo-10",
    name: "Little Loop Chain",
    category: "Jewellery",
    price: 2490,
    image:
      "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=85",
    sellerName: "Forma Fine",
    featured: false,
    description: "A fine, easy layering chain made for daily wear.",
    stock: 9,
  },
  {
    id: "demo-11",
    name: "Field Watch No. 3",
    category: "Watches",
    price: 7490,
    compareAt: 8990,
    image:
      "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=85",
    badge: "Just in",
    sellerName: "Good Time Studio",
    featured: true,
    description: "A clear, considered dial with a comfortable everyday strap.",
    stock: 6,
  },
  {
    id: "demo-12",
    name: "Petite Dial Watch",
    category: "Watches",
    price: 8290,
    image:
      "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=85",
    sellerName: "Good Time Studio",
    featured: false,
    description: "An understated timepiece with a polished, minimal profile.",
    stock: 5,
  },
  {
    id: "demo-13",
    name: "Daily Dew Serum",
    category: "Beauty",
    price: 1290,
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85",
    badge: "Daily ritual",
    sellerName: "Kindred Skin",
    featured: true,
    description: "A lightweight, hydrating serum for a simple morning routine.",
    stock: 15,
  },
  {
    id: "demo-14",
    name: "Soft Tint Lip Balm",
    category: "Beauty",
    price: 690,
    image:
      "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=900&q=85",
    sellerName: "Kindred Skin",
    featured: false,
    description: "A sheer hint of colour with a soft, comfortable finish.",
    stock: 20,
  },
  {
    id: "demo-15",
    name: "Gentle Daily Cleanser",
    category: "Personal Care",
    price: 890,
    image:
      "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=85",
    sellerName: "Soft Habit",
    featured: true,
    description: "A mild daily cleanser that leaves skin feeling comfortable.",
    stock: 13,
  },
  {
    id: "demo-16",
    name: "Hand & Body Wash",
    category: "Personal Care",
    price: 790,
    image:
      "https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=900&q=85",
    badge: "Good daily",
    sellerName: "Soft Habit",
    featured: false,
    description: "A gentle, fresh-scented wash for everyday use.",
    stock: 18,
  },
];

const variantPresets = {
  Clothing: { sizes: ["S", "M", "L", "XL"], colors: ["Natural", "Olive",] },
  Shoes: {
    sizes: ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10"],
    colors: ["Bone", "Black"],
  },
  Jewellery: {
    sizes: ["Ring 6", "Ring 7", "Ring 8", "18 in chain"],
    colors: ["Gold"],
  },
  Watches: { sizes: ["38 mm", "42 mm"], colors: ["Steel", "Black"] },
  Beauty: { sizes: ["30 ml", "50 ml"], colors: ["Standard"] },
  "Personal Care": { sizes: ["Standard"], colors: ["Standard"] },
  Accessories: { sizes: ["One size"], colors: ["Natural", "Black"] },
};

export const catalog = demoCatalog.map((product, index) => {
  const preset = variantPresets[product.category] || variantPresets.Accessories;
  const combinations = preset.sizes.length * preset.colors.length;
  const totalStock = Math.max(product.stock, combinations);
  const stockPerVariant = Math.floor(totalStock / combinations);
  let stockRemainder = totalStock % combinations;
  const variants = preset.sizes.flatMap((size, sizeIndex) =>
    preset.colors.map((color, colorIndex) => ({
      sku: `MM-${index + 1}-${sizeIndex + 1}-${colorIndex + 1}`,
      label: `${size} / ${color}`,
      size,
      color,
      stock: stockPerVariant + (stockRemainder-- > 0 ? 1 : 0),
    })),
  );
  return {
    ...product,
    variants,
    stock: variants.reduce((sum, variant) => sum + variant.stock, 0),
  };
});
