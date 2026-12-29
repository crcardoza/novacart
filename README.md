# NovaCart

Sort the storefront by price with PrimeNG Select. Choose Featured to restore catalog order.

[Open the store / Abrir tienda](https://carlosrcardoza.uk/labs/novacart/) · [Portfolio](https://carlosrcardoza.uk/#projects)

A bilingual storefront for a fictional desk accessories shop. Try the customer and warehouse workflows in the same private demo. No personal details, real payments or deliveries.

### Try it in 60 seconds

1. Open **Studio Keys**, add it to your cart and choose **Checkout**.
2. **Decline** leaves your basket and inventory intact. **Approve** creates a $49.00 invoice. Use **Print / Save PDF** to keep a copy.
3. Open **Admin**. You now have five keyboards left. Choose **Pack order**, then **Ship order**.
4. Open **Orders** to see the updated status. Switch to Español at any time.

### Prueba en español

1. Pulsa **Español**, elige **Studio Keys** y agrégalo al carrito.
2. Pulsa **Pagar** y luego **Rechazar**. El carrito se conserva. Pulsa **Aprobar** y guarda la factura de 49 USD como PDF desde el diálogo de impresión.
3. En **Administrar**, verifica que queden cinco teclados. Empaca el pedido y márcalo como enviado.
4. En **Pedidos** verás el estado actualizado. Cada visitante dispone de su propia tienda temporal. Los pagos, productos y envíos son ficticios.

## How it works

- Angular 21, TypeScript and original SVG illustrations. Search, categories, product details, quantity controls, stock editing and a print layout. A relative base URL supports the portfolio subpath.
- Spring Boot 4.2, Java 21, Jakarta Validation and JDBC. The API accepts item identifiers and quantities. It calculates totals in integer US cents and stores a snapshot of each unit price.
- A transaction locks one shop row. A unique checkout key prevents duplicate orders on retries. Reusing a completed key for a different basket returns HTTP 409. An inventory revision prevents stale edits.
- Each visit creates a private shop tied to a server session. The role switch is intentional for demonstration. The server checks permissions and order transitions. There is no production identity system. An open tab keeps its cart in memory. Orders and inventory expire after 30 minutes or become inaccessible when the server session ends. Automatic cleanup runs once a minute.
- Bounded demo with at most 50 orders per shop and 50 units per product per checkout. No tax, shipping calculation or payment gateway. The invoice is a sample.

## Run locally

Use JDK 21, Maven 3.9 and Node.js 22.12+ on the 22.x line. From the repository root, build the UI first so Maven includes it in the executable JAR.

```sh
cd frontend
npm ci
npm run build
cd ../backend
mvn clean verify
java -jar target/novacart-1.0.0.jar
```

Open [http://127.0.0.1:18411/](http://127.0.0.1:18411/). H2 runs in memory by default. To use a dedicated PostgreSQL 16 database, provide `SPRING_DATASOURCE_URL` (e.g. `jdbc:postgresql://127.0.0.1:5432/novacart`), `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` via the environment before startup. The role needs permission to create the schema objects. Never commit secrets.

For live UI changes, keep the backend running, then run `npm start` in `frontend` and open [http://127.0.0.1:4211/](http://127.0.0.1:4211/).

## API

All writes require a session cookie, an allowed browser origin and a JSON body. The public demo uses same-origin requests.

| Route | Purpose |
| --- | --- |
| `GET /api/store` | Open or read this shop, its inventory and orders |
| `POST /api/role` | Switch this demo between `CUSTOMER` and `ADMIN` |
| `POST /api/checkout` | Customer sends `key` (UUID), `payment` (`APPROVE` or `DECLINE`) and `items` with `sku` and `quantity` |
| `POST /api/stock` | Admin sets `stock` for a `sku` with its current `revision` |
| `POST /api/advance` | Admin moves an order by `number` to the next `status` in `PAID → PACKED → SHIPPED` |

## Verification

`mvn clean verify` exercises the API through real HTTP, including four simultaneous buyers of the same stock, replayed requests, validation, session isolation and order transitions. CI also starts the packaged store on PostgreSQL and runs Chromium. To run the same browser test locally with the JAR running, set `CHROME` to your Chromium or Chrome executable and run the following from the repository root.

```sh
npm install --no-save playwright-core@1.60.0
node test.cjs
```

`URL_TEST` optionally overrides the base URL, including its trailing slash. Tests use a fresh browser context and only change their own demo data.
