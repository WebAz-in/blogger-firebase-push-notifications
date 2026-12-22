# Security and privacy

This is a reference implementation for one consenting test browser. Do not expose the test gadget's token field on a production blog.

- Never commit service-account JSON, private keys, FCM tokens or visitor records.
- Keep credentials on a trusted server or local test machine, outside the repository.
- Use an explicit opt-in click. Respect denied permissions and make unsubscribe available.
- Do not expose an unauthenticated sending endpoint or send unsolicited messages.
- For production, design protected sending, abuse controls, private token storage, expiry and deletion.
- Report security issues privately using https://www.webaz.in/p/contact.html; do not include secrets or visitor data in a public issue.

The examples contain fictional configuration placeholders and no live subscriber data. The offline demo does not request permissions or store anything.
