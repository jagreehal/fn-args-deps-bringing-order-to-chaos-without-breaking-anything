const { checkInventory } = require("../src/check-inventory.js");

const sampleItems = [
  { productId: "p1", name: "Widget", quantity: 2, priceInCents: 1000 },
];

describe("checkInventory", () => {
  it("should return available when stock is sufficient", async () => {
    const deps = {
      checkStock: jest.fn().mockResolvedValue({ available: true, shortages: [] }),
    };

    const result = await checkInventory({ items: sampleItems }, deps);

    expect(result.available).toBe(true);
    expect(deps.checkStock).toHaveBeenCalledWith(sampleItems);
  });

  it("should return shortages when stock is insufficient", async () => {
    const shortages = [{ productId: "p1", requested: 2, available: 0 }];
    const deps = {
      checkStock: jest.fn().mockResolvedValue({ available: false, shortages }),
    };

    const result = await checkInventory({ items: sampleItems }, deps);

    expect(result.available).toBe(false);
    expect(result.shortages).toEqual(shortages);
  });
});
