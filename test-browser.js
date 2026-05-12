const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.toString()));
  page.on('requestfailed', req => console.log('REQUEST FAILED:', req.url()));

  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 2000)); // wait for React
  
  const bodySize = await page.evaluate(() => {
    return { w: document.body.clientWidth, h: document.body.clientHeight };
  });
  console.log('Body Size:', bodySize);

  await browser.close();
})();
