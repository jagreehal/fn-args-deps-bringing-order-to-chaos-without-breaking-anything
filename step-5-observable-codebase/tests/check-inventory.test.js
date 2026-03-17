const { checkInventory } = require("../src/domain/check-inventory.js");

const sampleItems = [
  { productId: "p1", name: "Widget", quantity: 2, priceInCents: 1000 },
];

describe("checkInventory", () => {
  it("should return available when stock is sufficient", async () => {
    const deps = {
      checkStock: jest.fn().mockResolvedValue({ available: true, unavailableItems: [] }),
    };

    const result = await checkInventory({ items: sampleItems }, deps);

    expect(result.available).toBe(true);
    expect(deps.checkStock).toHaveBeenCalledWith(sampleItems);
  });

  it("should return unavailable items when stock is insufficient", async () => {
    const deps = {
      checkStock: jest.fn().mockResolvedValue({ available: false, unavailableItems: ["p1"] }),
    };

    const result = await checkInventory({ items: sampleItems }, deps);

    expect(result.available).toBe(false);
    expect(result.unavailableItems).toEqual(["p1"]);
  });
});
