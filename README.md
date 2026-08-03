# Shipping Label Generator

A single, printable, **blank & fillable** shipping label that runs entirely in your browser — no build step, no framework, no server.

**Live:** https://ezdanapak.github.io/shipping-label/

## What it does

- One A5 shipping label with every field editable inline (`contenteditable`):
  sender, date/time, phone, tracking number, recipient (Georgian text supported),
  product description, weight, quantity, courier/city, zone, and a reference code.
- A **real, scannable Code128 barcode** ([JsBarcode](https://github.com/lindell/JsBarcode))
  and a **QR code** ([node-qrcode](https://github.com/soldair/node-qrcode)), both
  regenerated live as you type the tracking number.
- **Print / Save PDF** button (`window.print()`, `@page { size: A5 }`) and a **Clear** button.
- Edits are saved to `localStorage`, so they survive a page refresh.

## Privacy

**No data leaves the browser.** There is no backend — everything you type stays
on your device. The only network requests are for the two code-generating
libraries loaded from a CDN.

## Run locally

Just open `index.html` in a browser (or serve the folder with any static server).

## Files

| File | Purpose |
|------|---------|
| `index.html` | Label layout + CDN library tags |
| `style.css`  | Borders, cell dividers, placeholders, print rules |
| `app.js`     | Barcode/QR generation, persistence, toolbar |
