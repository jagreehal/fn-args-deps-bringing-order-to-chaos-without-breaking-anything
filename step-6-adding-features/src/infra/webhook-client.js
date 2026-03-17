/**
 * Creates a webhook client that POSTs JSON payloads to a URL.
 * Compatible with Slack incoming webhooks, Discord, or any HTTP endpoint.
 */
function createWebhookClient(url) {
  return {
    async post(payload) {
      console.log(`[Webhook] POST ${url}`);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.status} ${response.statusText}`);
      }
    },
  };
}

module.exports = { createWebhookClient };
