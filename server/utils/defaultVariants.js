const optionsByCategory = {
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
};

export function variantsFor(product, seedIndex = 0) {
  const preset =
    optionsByCategory[product.category] || optionsByCategory.Accessories;
  const count = preset.sizes.length * preset.colors.length;
  const totalStock =
    product.stock === undefined
      ? count
      : Math.max(0, Number(product.stock) || 0);
  const stockPerVariant = Math.floor(totalStock / count);
  let remainder = totalStock % count;
  return preset.sizes.flatMap((size, sizeIndex) =>
    preset.colors.map((color, colorIndex) => ({
      sku: `MM-${seedIndex + 1}-${sizeIndex + 1}-${colorIndex + 1}`,
      label: [size, color].filter(Boolean).join(" / "),
      size,
      color,
      stock: stockPerVariant + (remainder-- > 0 ? 1 : 0),
    })),
  );
}
