import { expect, test } from "@playwright/test";

function createUnsignedJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.`;
}

async function loginAsAdmin(page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@sigasp.local");
  await page.getByLabel("Mot de passe").fill("Admin123!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
}

test.describe("SIGASP frontend e2e - errors", () => {
  test("shows login error on invalid credentials", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@sigasp.local");
    await page.getByLabel("Mot de passe").fill("wrong-password");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByText("Connexion impossible")).toBeVisible();
  });

  test("redirects to login with an expired local token", async ({ page }) => {
    const expiredToken = createUnsignedJwt({
      sub: "1",
      role: "ADMIN",
      exp: Math.floor(Date.now() / 1000) - 3600
    });

    await page.addInitScript((token) => {
      localStorage.setItem(
        "sigasp-auth",
        JSON.stringify({
          state: {
            token,
            user: {
              id: 1,
              fullName: "Admin",
              role: "ADMIN",
              email: "admin@sigasp.local"
            }
          },
          version: 0
        })
      );
    }, expiredToken);

    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Connexion à SIGASP" })).toBeVisible();
  });

  test("blocks payment submit on client-side validation without API call", async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole("link", { name: "Paiements" }).click();
    await expect(page.getByRole("heading", { name: "Paiements", exact: true })).toBeVisible();

    let paymentPostCount = 0;
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().includes("/api/payments")) {
        paymentPostCount += 1;
      }
    });

    await page.getByRole("button", { name: "Ajouter le paiement" }).click();
    expect(paymentPostCount).toBe(0);
  });
});
