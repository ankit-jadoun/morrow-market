const presets = {
  Clothing: { sizes: ["S", "M", "L", "XL"], colors: ["Natural", "Olive"] },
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
  Home: { sizes: ["One size"], colors: ["Natural"] },
};

export function createVariantRows(category, stock = 4) {
  const preset = presets[category] || presets.Accessories;
  return preset.sizes.flatMap((size, sizeIndex) =>
    preset.colors.map((color, colorIndex) => ({
      sku: `${category.slice(0, 3).toUpperCase()}-${sizeIndex + 1}-${colorIndex + 1}`,
      size,
      color,
      label: [size, color].filter(Boolean).join(" / "),
      stock,
    })),
  );
}
