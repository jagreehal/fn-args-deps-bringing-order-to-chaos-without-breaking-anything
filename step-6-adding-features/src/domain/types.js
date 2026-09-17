// JSDoc typedefs for the domain. checkJs reads these; there is no runtime.
// Domain code names its collaborators as function types, never as infra objects.

/** @typedef {{ productId: string, name: string, quantity: number, priceInCents: number }} Item */
/** @typedef {{ id: string, name: string, email: string, tier: string }} Customer */
/** @typedef {{ available: boolean, unavailableItems: string[] }} StockResult */
/** @typedef {{ success: boolean, transactionId?: string, error?: string }} PaymentResult */
/**
 * @typedef {{
 *   id: string, customerId: string, items: Item[],
 *   subtotalInCents: number, discountInCents: number, taxInCents: number, totalInCents: number,
 *   status: string, transactionId?: string, createdAt: Date
 * }} Order
 */

/** @typedef {{ items: Item[] }} CheckInventoryArgs */
/** @typedef {{ checkStock: (items: Item[]) => Promise<StockResult> }} CheckInventoryDeps */

/** @typedef {{ customerId: string, amountInCents: number }} ChargePaymentArgs */
/** @typedef {{ charge: (customerId: string, amountInCents: number) => Promise<PaymentResult> }} ChargePaymentDeps */

/** @typedef {{ email: string, orderId: string, totalInCents: number }} SendConfirmationArgs */
/** @typedef {{ sendEmail: (to: string, subject: string, body: string) => Promise<void> }} SendConfirmationDeps */

/** @typedef {{ customerId: string, items: Item[] }} ProcessOrderArgs */
/**
 * @typedef {{
 *   findCustomer: (customerId: string) => Promise<Customer | null>,
 *   checkInventory: (args: CheckInventoryArgs) => Promise<StockResult>,
 *   chargePayment: (args: ChargePaymentArgs) => Promise<PaymentResult>,
 *   reserveStock: (items: Item[]) => Promise<void>,
 *   saveOrder: (order: Order) => Promise<Order>,
 *   sendConfirmation: (args: SendConfirmationArgs) => Promise<void>,
 *   discountRules: Map<string, number>,
 *   taxRate: number,
 *   logger: import("pino").Logger,
 *   notifyOrder: (args: NotifyArgs) => Promise<void>
 * }} ProcessOrderDeps
 */


/** @typedef {{ orderId: string, customerId: string, customerName: string, tier: string, totalInCents: number, itemCount: number }} NotifyArgs */
/** @typedef {{ postWebhook: (payload: Record<string, unknown>) => Promise<void>, logger: import("pino").Logger }} NotifyDeps */

module.exports = {};
