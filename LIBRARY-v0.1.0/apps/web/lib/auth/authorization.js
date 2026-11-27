export function isAdminUser(user) {
  return user?.role === "ADMIN" && user.isActive === true;
}
