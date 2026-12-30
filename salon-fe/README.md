# Salon Manager

Booking, WhatsApp reminders and win-back offers for salons, beauty parlours and spas.
Mobile-first React + Vite prototype, English and Tamil.

## Run

```
npm install
npm run dev
```

| Page | URL | What it is |
|---|---|---|
| Website | `/` | Sales page for salon owners, with pricing |
| Booking page | `/book` | What a customer sees from the salon's link |
| App | `/app` | Owner / front-desk app (login needed) |

Demo sign-in: tap a name under "Demo" on the sign-in page, or type the PIN. GreenPark Saloon: owner `4444`, staff `1111` `2222` `3333`. Adams: owner `8888`, staff `5555` `6666` `7777`. Super admin: `/admin`, PIN `2580`. PINs are checked in the browser (demo only).

## Notes

- Prototype: all data lives in the browser (localStorage). Settings → Reset demo data restores the sample salon.
  Demo dates move forward with the calendar, so "today" always has bookings.
- WhatsApp buttons open WhatsApp with the message filled in. Automatic sending needs the
  WhatsApp Business API on a backend (planned for the Pro plan).
- The login check runs in the browser; a real version needs a server.
- `npm run check:ta` lists UI text that has no Tamil yet.
- `npm run deploy` publishes to GitHub Pages under `/salon/` (needs a git remote).
