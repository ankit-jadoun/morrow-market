const galleryFallbacks = {
  Clothing: [
    "photo-1483985988355-763728e1935b",
    "photo-1598033129183-c4f50c736f10",
    "photo-1529139574466-a303027c1d8b",
  ],
  Shoes: [
    "photo-1543163521-1bf539c55dd2",
    "photo-1495555961986-6d4c1ecb7be3",
    "photo-1603487742131-4160ec999306",
  ],
  Jewellery: [
    "photo-1611652022419-a9419f74343d",
    "photo-1617038220319-276d3cfab638",
    "photo-1599643478518-a784e5dc4c8f",
  ],
  Watches: [
    "photo-1524592094714-0f0654e20314",
    "photo-1523170335258-f5ed11844a49",
    "photo-1508685096489-7aacd43bd3b1",
  ],
  Beauty: [
    "photo-1608248543803-ba4f8c70ae0b",
    "photo-1601049541289-9b1b7bbbfe19",
    "photo-1596462502278-27bfdc403348",
  ],
  "Personal Care": [
    "photo-1556228720-195a672e8a03",
    "photo-1556229010-6c3f2c9ca5f8",
    "photo-1608248543803-ba4f8c70ae0b",
  ],
  Accessories: [
    "photo-1490481651871-ab68de25d43d",
    "photo-1590874103328-eac38a683ce7",
    "photo-1591561954557-26941169b49e",
  ],
};

export function productImages(product) {
  const images = [
    ...new Set([product.image, ...(product.images || [])].filter(Boolean)),
  ];
  const fallbackIds =
    galleryFallbacks[product.category] || galleryFallbacks.Accessories;
  for (const id of fallbackIds) {
    if (images.length >= 4) break;
    const url = `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=85`;
    if (!images.includes(url)) images.push(url);
  }
  return images.slice(0, 4);
}
