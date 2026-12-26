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
    const button = name => page.getByRole('button', {name, exact: true}).first();
    const click = name => button(name).click();
    const has = text => page.getByText(text, {exact: true}).first().waitFor();
    const layout = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(url);
    await button('Studio Keys').waitFor();
    await click('Audio');
    assert.equal(await button('Studio Keys').count(), 0);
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
    await page.emulateMedia({media:'print'});
    assert.equal(await button('Admin').isVisible(),false);
    assert.ok((await page.pdf()).length>1000);
    await page.emulateMedia({media:'screen'});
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
    await button('Studio Keys').waitFor();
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
    await button('Studio Keys').waitFor();
    await layout();
    const other=await browser.newPage();
    await other.route('**/api/store', async route => {
      await new Promise(resolve => setTimeout(resolve,500));
      await route.continue();
    }, {times:1});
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

