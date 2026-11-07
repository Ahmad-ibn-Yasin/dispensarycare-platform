import puppeteer from 'puppeteer';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/ahmiii/.gemini/antigravity/brain/5de5285e-efa2-4c72-afcc-5c761d85a686';

async function fetchToken(username, password) {
  const res = await fetch('http://127.0.0.1:8000/api/auth/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) throw new Error(`Login failed for ${username}: ${res.statusText}`);
  return await res.json();
}

async function capture() {
  console.log('Launching Chrome browser for visual evidence capture...');
  const tempDir = path.join(process.cwd(), 'frontend', '.chrome_profile_' + Date.now());
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      `--user-data-dir=${tempDir}`,
      '--window-size=1440,900'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  try {
    // 1. Refined Public Homepage
    console.log('1. Capturing Refined Public Homepage...');
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'screenshot_homepage_refined.png'), fullPage: false });

    // 2. For Pharmacies Page
    console.log('2. Capturing Public For Pharmacies Page...');
    const forPharmBtn = await page.waitForSelector('button ::-p-text(For Pharmacies)');
    if (forPharmBtn) {
      await forPharmBtn.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'screenshot_public_for_pharmacies.png'), fullPage: false });
    }

    // 3. How It Works Page
    console.log('3. Capturing Public How It Works Page...');
    const howBtn = await page.waitForSelector('button ::-p-text(How It Works)');
    if (howBtn) {
      await howBtn.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'screenshot_public_how_it_works.png'), fullPage: false });
    }

    // 4. Dedicated Customer Login
    console.log('4. Capturing Customer Login View...');
    const custLoginBtn = await page.waitForSelector('button ::-p-text(Customer Login)');
    if (custLoginBtn) {
      await custLoginBtn.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'screenshot_customer_login.png'), fullPage: false });
    }

    // 5. Dedicated Pharmacy / Employee Login Tab
    console.log('5. Capturing Pharmacy / Staff Login View...');
    const pharmLoginBtn = await page.waitForSelector('button ::-p-text(Pharmacy Login)');
    if (pharmLoginBtn) {
      await pharmLoginBtn.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'screenshot_pharmacy_login_staff.png'), fullPage: false });

      // 6. Administrator Tab
      console.log('6. Capturing Administrator Tab in Pharmacy Login...');
      const adminTab = await page.waitForSelector('button ::-p-text(Administrator)');
      if (adminTab) {
        await adminTab.click();
        await new Promise(r => setTimeout(r, 800));
        await page.screenshot({ path: path.join(ARTIFACT_DIR, 'screenshot_pharmacy_login_admin.png'), fullPage: false });
      }
    }

    // 7. Customer Dashboard with Real Database Order
    console.log('7. Authenticating Regular Customer and Capturing Orders...');
    const custData = await fetchToken('regular_customer', 'CustomerPass123!');
    await page.evaluate((data) => {
      localStorage.setItem('dispensarycare_access_token', data.access);
      localStorage.setItem('dispensarycare_refresh_token', data.refresh);
      localStorage.setItem('dispensarycare_user', JSON.stringify(data.user));
    }, custData);

    await page.goto('http://localhost:5173/?view=dashboard', { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));

    // Click "Your Orders & Prescriptions" tab in Customer Portal if available
    const ordersTab = await page.waitForSelector('button ::-p-text(Your Orders & Prescriptions)');
    if (ordersTab) {
      await ordersTab.click();
      await new Promise(r => setTimeout(r, 1000));
    }
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'screenshot_customer_order_placed.png'), fullPage: false });

    // 8. Pharmacy Owner Dashboard with Incoming Marketplace Order Queue
    console.log('8. Authenticating Pharmacy Owner (owner_b) and Capturing Queue...');
    const ownerData = await fetchToken('owner_b', 'OwnerPass123!');
    await page.evaluate((data) => {
      localStorage.setItem('dispensarycare_access_token', data.access);
      localStorage.setItem('dispensarycare_refresh_token', data.refresh);
      localStorage.setItem('dispensarycare_user', JSON.stringify(data.user));
    }, ownerData);

    await page.goto('http://localhost:5173/?view=dashboard', { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));

    // Click "Marketplace Orders" tab in Pharmacy Owner Portal
    const onlineOrdersTab = await page.waitForSelector('button ::-p-text(Marketplace Orders)');
    if (onlineOrdersTab) {
      await onlineOrdersTab.click();
      await new Promise(r => setTimeout(r, 1000));
    }
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'screenshot_pharmacy_order_accepted.png'), fullPage: false });

    console.log('ALL SCREENSHOTS CAPTURED SUCCESSFULLY!');
  } catch (err) {
    console.error('Screenshot error:', err);
  } finally {
    await browser.close();
  }
}

capture();
