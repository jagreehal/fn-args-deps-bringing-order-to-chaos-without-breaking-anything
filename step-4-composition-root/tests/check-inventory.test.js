const { checkInventory } = require("../src/domain/check-inventory.js");

const sampleItems = [
  { productId: "p1", name: "Widget", quantity: 2, priceInCents: 1000 },
];

describe("checkInventory", () => {
  it("should return available when stock exists", async () => {
    const deps = {
      checkStock: jest.fn().mockResolvedValue({
        available: true,
        unavailableItems: [],
      }),
    };

    const result = await checkInventory({ items: sampleItems }, deps);

    expect(result.available).toBe(true);
    expect(result.unavailableItems).toEqual([]);
    expect(deps.checkStock).toHaveBeenCalledWith(sampleItems);
  });

  it("should return unavailable items when out of stock", async () => {
    const deps = {
      checkStock: jest.fn().mockResolvedValue({
        available: false,
        unavailableItems: ["Widget"],
      }),
    };

    const result = await checkInventory({ items: sampleItems }, deps);

    expect(result.available).toBe(false);
    expect(result.unavailableItems).toEqual(["Widget"]);
  });
});
