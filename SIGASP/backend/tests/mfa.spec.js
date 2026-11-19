const { generateSecret, generateTotp, verifyTotp } = require("../src/common/mfa");

describe("mfa TOTP helpers", () => {
  it("generates and verifies a TOTP code", () => {
    const secret = generateSecret();
    const timeStep = 123456;
    const token = generateTotp(secret, timeStep);

    expect(token).toMatch(/^\d{6}$/);
    expect(verifyTotp(secret, token, { timeStep, window: 0 })).toBe(true);
    expect(verifyTotp(secret, "000000", { timeStep, window: 0 })).toBe(token === "000000");
  });
});
