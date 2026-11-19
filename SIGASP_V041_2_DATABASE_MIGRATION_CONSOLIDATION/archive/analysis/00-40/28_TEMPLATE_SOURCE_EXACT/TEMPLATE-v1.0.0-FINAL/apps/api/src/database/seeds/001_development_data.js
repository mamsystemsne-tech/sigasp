const crypto = require("crypto");
const hashPassword = async password => { const salt = "template-development-seed"; const digest = await new Promise((resolve, reject) => crypto.scrypt(password, salt, 64, (error, value) => error ? reject(error) : resolve(value.toString("hex")))); return `${salt}:${digest}`; };
exports.seed = async knex => {
  if (process.env.NODE_ENV === "production") throw new Error("Development seed data cannot run in production.");
  const ownerId = "11111111-1111-4111-8111-111111111111";
  const peerId = "22222222-2222-4222-8222-222222222222";
  const password = process.env.SEED_ADMIN_PASSWORD || "template-local-development";
  await knex("users").insert([{ id: ownerId, email: "admin@example.test", name: "Template Admin", role: "admin", password_hash: await hashPassword(password) }, { id: peerId, email: "alex@example.test", name: "Alex", role: "member", password_hash: await hashPassword(password) }]).onConflict("email").merge(["name", "role", "password_hash", "updated_at"]);
  await knex("contacts").insert([
    { id: peerId, owner_id: ownerId, name: "Alex", email: "alex@example.test", status: "online" },
    { id: "22222222-2222-4222-8222-222222222223", owner_id: ownerId, name: "David Hopkins", email: "david@example.test", status: "away" },
    { id: "22222222-2222-4222-8222-222222222224", owner_id: ownerId, name: "Jessica Mitchell", email: "jessica@example.test", status: "offline" }
  ]).onConflict("id").merge(["owner_id", "name", "email", "status", "updated_at"]);
  await knex("invoices").insert([{ id: "44444444-4444-4444-8444-444444444444", owner_id: ownerId, number: "INV-1001", client: "Acme Corp", amount: 2840, status: "paid", issued_on: "2026-08-24" }]).onConflict("number").ignore();
  await knex("messages").insert([{ id: "55555555-5555-4555-8555-555555555555", sender_id: peerId, recipient_id: ownerId, subject: "Welcome to TEMPLATE", body: "Your local TEMPLATE workspace is ready." }]).onConflict("id").ignore();
  await knex("events").insert([{ id: "66666666-6666-4666-8666-666666666666", owner_id: ownerId, title: "Team meeting", starts_at: "2026-08-25T09:00:00.000Z", ends_at: "2026-08-25T10:00:00.000Z" }]).onConflict("id").ignore();
  await knex("products").insert([
    { id: "77777777-7777-4777-8777-777777777771", owner_id: ownerId, name: "Portable Speaker", category: "Audio", description: "Small format speaker with rich sound.", photo_path: "/gull-assets/images/products/speaker-1.jpg", stock_status: "in_stock" },
    { id: "77777777-7777-4777-8777-777777777772", owner_id: ownerId, name: "Portable Headphone", category: "Audio", description: "Noise-cancelling wireless headphones.", photo_path: "/gull-assets/images/products/headphone-1.jpg", stock_status: "in_stock" },
    { id: "77777777-7777-4777-8777-777777777773", owner_id: ownerId, name: "Watch", category: "Wearables", description: "Everyday smartwatch with activity tracking.", photo_path: "/gull-assets/images/products/watch-1.jpg", stock_status: "low_stock" }
  ]).onConflict("id").merge(["name", "category", "description", "photo_path", "stock_status", "updated_at"]);
};
