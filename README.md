<img src="src/app/icon.svg" alt="" width="56">

# Astro

A map of your personal projects, the cloud services they rely on, and what needs your attention.

Free tiers add up: a repository here, a database there, an email provider, a domain. Astro is designed to answer three questions:

- Which projects use which service, and what breaks if you leave it?
- What is about to stop, expire or hit its limit?
- What is vulnerable?

It is a private, single-user app, read-only by default. Early development.

## Getting started

Requires Node.js 26, pnpm, PostgreSQL 18 and mkcert. Every setting is explained in `.env.example`.

```bash
pnpm install
cp .env.example .env
pnpm certs
pnpm dev
```

Not related to the [Astro web framework](https://astro.build).
