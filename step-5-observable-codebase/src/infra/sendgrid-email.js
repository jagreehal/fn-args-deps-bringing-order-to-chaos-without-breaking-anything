function createEmailClient(host, port) {
  return {
    async send(to, subject, body) {
      console.log(`[Email] Sending to ${to}: "${subject}"`);
    },
  };
}

module.exports = { createEmailClient };
