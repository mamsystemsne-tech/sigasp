const buildAuthService = require("../src/modules/auth/service");

describe("auth service", () => {
  it("rejects public registration until tenant onboarding is defined", async () => {
    const service = buildAuthService({
      authRepository: {
        findByEmail: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 1,
          full_name: "Admin",
          email: "admin@example.com",
          role: "AGENT",
          created_at: "2026-04-02",
          updated_at: "2026-04-02"
        })
      },
      authProvider: {
        hashPassword: vi.fn().mockResolvedValue("hash"),
        signAccessToken: vi.fn().mockReturnValue("token")
      }
    });

    await expect(
      service.register({
        fullName: "Admin",
        email: "admin@example.com",
        password: "Admin123!"
      })
    ).rejects.toMatchObject({
      statusCode: 403
    });
  });

  it("creates a managed user and maps legacy manager role to ORG_ADMIN", async () => {
    const create = vi.fn().mockResolvedValue({
      id: 2,
      full_name: "Manager User",
      email: "manager@example.com",
      role: "ORG_ADMIN",
      created_at: "2026-04-15",
      updated_at: "2026-04-15"
    });
    const service = buildAuthService({
      authRepository: {
        findByEmail: vi.fn().mockResolvedValue(null),
        create
      },
      authProvider: {
        hashPassword: vi.fn().mockResolvedValue("hash")
      }
    });

    const result = await service.createUser(
      {
        fullName: "Manager User",
        email: "manager@example.com",
        password: "Manager123!",
        role: "MANAGER"
      },
      {
        sub: 1,
        role: "ADMIN",
        organizationId: 10
      },
      vi.fn()
    );

    expect(result.role).toBe("ORG_ADMIN");
    expect(result.email).toBe("manager@example.com");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ role: "ORG_ADMIN" }),
      expect.any(Function)
    );
  });

  it("blocks non-platform admins from assigning platform roles", async () => {
    const service = buildAuthService({
      authRepository: {
        findByEmail: vi.fn()
      },
      authProvider: {
        hashPassword: vi.fn()
      }
    });

    await expect(
      service.createUser(
        {
          fullName: "Super Admin",
          email: "super@example.com",
          password: "Admin123!",
          role: "SUPER_ADMIN"
        },
        {
          sub: 2,
          role: "ORG_ADMIN",
          organizationId: 10
        },
        vi.fn()
      )
    ).rejects.toMatchObject({
      statusCode: 403
    });
  });

  it("blocks organization admins from promoting users to platform roles", async () => {
    const service = buildAuthService({
      authRepository: {
        findById: vi.fn().mockResolvedValue({
          id: 3,
          full_name: "Agent",
          email: "agent@example.com",
          role: "AGENT",
          organization_id: 10,
          created_at: "2026-04-15",
          updated_at: "2026-04-15"
        })
      },
      authProvider: {}
    });

    await expect(
      service.updateUser(
        3,
        { role: "SUPER_ADMIN" },
        {
          sub: 2,
          role: "ORG_ADMIN",
          organizationId: 10
        },
        vi.fn()
      )
    ).rejects.toMatchObject({
      statusCode: 403
    });
  });

  it("rejects deleting own user account", async () => {
    const service = buildAuthService({
      authRepository: {
        findById: vi.fn().mockResolvedValue({
          id: 1,
          full_name: "Admin",
          email: "admin@example.com",
          role: "ADMIN",
          created_at: "2026-04-15",
          updated_at: "2026-04-15"
        }),
        deleteById: vi.fn()
      },
      authProvider: {}
    });

    await expect(
      service.deleteUser(
        1,
        {
          sub: 1,
          role: "ADMIN",
          organizationId: 10
        },
        vi.fn()
      )
    ).rejects.toMatchObject({
      statusCode: 400
    });
  });

  it("resets user password for managed account", async () => {
    const updateMock = vi.fn().mockResolvedValue(1);
    const whereMock = vi.fn().mockReturnValue({ update: updateMock });
    const executor = Object.assign(vi.fn().mockImplementation(() => ({ where: whereMock })), {
      fn: { now: vi.fn().mockReturnValue("now") }
    });

    const service = buildAuthService({
      authRepository: {
        findById: vi.fn().mockResolvedValue({
          id: 2,
          full_name: "Agent",
          email: "agent@example.com",
          role: "AGENT",
          created_at: "2026-04-15",
          updated_at: "2026-04-15"
        })
      },
      authProvider: {
        hashPassword: vi.fn().mockResolvedValue("new_hash")
      }
    });

    const result = await service.resetUserPassword(
      2,
      { password: "NewPass123!" },
      {
        sub: 1,
        role: "ADMIN",
        organizationId: 10
      },
      executor
    );

    expect(result.success).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        password_hash: "new_hash"
      })
    );
  });
});
