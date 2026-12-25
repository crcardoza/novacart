# NovaCart

Build a cart, simulate checkout and print an invoice.

[Live demo](https://carlosrcardoza.uk/labs/novacart/) · [Portfolio](https://carlosrcardoza.uk/#labs) · English / Español

## Try it

Add Studio Keys, approve checkout, then print the invoice or save as PDF. Decline to keep the basket unchanged.

Session-only store. Inventory and prices are in memory. No card fields, charges, Stripe connection or user accounts.

## En español

Arma un carrito, simula un pago e imprime tu factura. Agrega dos teclados de 49 USD y retira uno. Rechaza primero, después aprueba y comprueba que el total sea 49 USD y el inventario baje una unidad.

## Run locally

Requires JDK 21. Run from the repository root.

```sh
javac --release 21 -encoding UTF-8 Labs.java
java Labs 8090
```

Open [127.0.0.1:8090](http://127.0.0.1:8090/). The server binds to loopback. The UI uses native browser JavaScript, HTML and CSS.

## Browser test

Keep the server running. In a second terminal with Node.js 20+ run

```sh
npm install --no-save playwright-core@1.60.0
npx playwright-core install chromium
node test.cjs
```

The test exercises the primary workflow and checks English, Spanish, persistence of the language preference and mobile layout. Set `CHROME` to use an installed Chromium executable.
