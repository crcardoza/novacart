const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    page.setDefaultTimeout(8500);
    const url = process.env.URL_TEST || 'http://127.0.0.1:18411/';
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const click = name => page.getByRole('button', {name, exact: true}).first().click();
    const has = text => page.getByText(text, {exact: true}).first().waitFor();
    const layout = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(url);
    await has('Studio Keys');
    await click('Audio');
    assert.equal(await page.getByText('Studio Keys',{exact:true}).count(), 0);
    await click('All');
    await page.locator('input[type=search]').fill('keys');
    await click('Español');
    assert.equal(await page.locator('input[type=search]').inputValue(),'keys');
    await click('English');
    await click('Studio Keys');
    await click('Add to cart');
    await click('Cart');
    await click('Checkout');
    await click('Decline');
    await has('Payment declined. Your cart is unchanged.');
    await click('Approve');
    await has('Invoice #1');
    await has('$49.00');
    await page.reload();
    await click('Orders');
    await has('Paid');
    await click('Admin');
    await click('Pack order');
    await has('Packed');
    await click('Ship order');
    await has('Shipped');
    await layout();
    await click('Store');
    await click('Español');
    await page.setViewportSize({width: 360, height: 800});
    await page.reload();
    await has('Studio Keys');
    assert.equal(await page.locator('html').getAttribute('lang'),'es');
    await layout();
    await click('Pedidos');
    await has('Enviado');
    await layout();
    await click('Administrar');
    await page.locator('input[type=number]').first().fill('13');
    await click('Guardar');
    await has('Inventario actualizado.');
    await layout();
    await click('Tienda');
    await click('English');
    const other=await browser.newPage();
    await other.goto(url);
    await other.getByRole('button',{name:'Orders',exact:true}).click();
    await other.getByText('No orders yet.', {exact:true}).waitFor();
    await other.close();
    assert.deepEqual(errors,[]);
    console.log('PASS NovaCart bilingual storefront, declined and paid checkout, shipping, stock and isolation');
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});

