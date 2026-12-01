export function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    shopName: user.shopName,
    sellerStatus: user.sellerStatus,
  };
}
