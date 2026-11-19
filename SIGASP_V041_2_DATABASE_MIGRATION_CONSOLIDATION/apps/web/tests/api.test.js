import { apiClient, session } from "@/lib/api";

describe("API client", () => {
  beforeEach(() => { window.localStorage.clear(); global.fetch = jest.fn(); });
  it("sends the stored session token to protected endpoints", async () => {
    session.set("session-token");
    global.fetch.mockResolvedValue({ ok: true, json: async () => ({ id: "user-1" }) });
    await expect(apiClient.me()).resolves.toEqual({ id: "user-1" });
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/users/me"), expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer session-token" }) }));
  });
  it("returns the API error to the caller", async () => { global.fetch.mockResolvedValue({ ok: false, json: async () => ({ message: "Unauthorized" }) }); await expect(apiClient.dashboard()).rejects.toThrow("Unauthorized"); });
});
