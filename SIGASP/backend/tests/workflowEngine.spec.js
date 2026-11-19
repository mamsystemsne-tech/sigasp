const { createWorkflow, purchaseWorkflow } = require("../src/common/workflowEngine");

describe("workflow engine", () => {
  it("allows configured transitions and rejects invalid ones", () => {
    const workflow = createWorkflow({
      name: "test",
      initial: "DRAFT",
      transitions: {
        DRAFT: ["SUBMITTED"],
        SUBMITTED: ["APPROVED"],
        APPROVED: []
      }
    });

    expect(workflow.canTransition("DRAFT", "SUBMITTED")).toBe(true);
    expect(workflow.canTransition("APPROVED", "DRAFT")).toBe(false);
    expect(() => workflow.assertTransition("APPROVED", "DRAFT")).toThrow(/Transition test invalide/);
  });

  it("models purchase receiving transitions", () => {
    expect(purchaseWorkflow.canTransition("PENDING", "PARTIALLY_RECEIVED")).toBe(true);
    expect(purchaseWorkflow.canTransition("PARTIALLY_RECEIVED", "RECEIVED")).toBe(true);
    expect(purchaseWorkflow.canTransition("RECEIVED", "PENDING")).toBe(false);
  });
});
