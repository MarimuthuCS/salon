# Salon Manager

Salon software for owners with one or many salons: bookings, walk-in queue, billing, day book, staff commission, stock, WhatsApp reminders and a customer app. It is available in English and Tamil.

**Live demo:** https://marimuthucs.github.io/salon/

## Demo sign-in

On the sign-in page, tap a name under "Demo", or type the PIN. The PIN alone opens the right salon.

| Salon | Owner | Staff |
|---|---|---|
| GreenPark Saloon (men's) | 4444 | Murugan 1111 · Karthik 2222 · Ajith 3333 |
| Adams (unisex) | 8888 | Priya 5555 · Ravi 6666 · Nisha 7777 |

- Counter phones: GreenPark 0000, Adams 9999.
- **Super admin** (`/admin`, PIN 2580) adds salons, sets their plan (Starter ₹999 · Pro ₹1,499 · Multi-branch ₹2,499), pauses or activates them, and opens any salon as its owner.
- **Customer app** (`/me`): sign in with mobile 9840012345 and OTP 1234.

## Run

```bash
cd salon-fe
npm install
npm run dev        # http://localhost:5173
npm run deploy     # build and publish to GitHub Pages (gh-pages branch)
```

This is a prototype. All data lives in the browser (localStorage), and PINs and the OTP are checked in the browser. A real version needs a server, SMS OTP and the WhatsApp Business API.
