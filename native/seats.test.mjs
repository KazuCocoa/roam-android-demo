import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {test} from 'node:test';
import {remote} from 'webdriverio';

const serial = process.env.ANDROID_SERIAL;
const pkg = 'demo.roam.bench.lab';
const activity = 'demo.roam.bench.TriageActivity';
const seatId = pkg + ':id/seat';
const elementId = element => element['element-6066-11e4-a52e-4f735466cecf'];

test('Roam Lab seat grid', async t => {
  assert.ok(serial, 'Set ANDROID_SERIAL to the dedicated emulator');
  const driver = await remote({
    hostname: '127.0.0.1',
    port: Number(process.env.APPIUM_PORT || 4723),
    path: '/',
    logLevel: 'error',
    capabilities: {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:udid': serial,
      'appium:appPackage': pkg,
      'appium:appActivity': activity,
      'appium:noReset': true,
      'appium:settings[waitForIdleTimeout]': 100
    }
  });
  t.after(() => driver.deleteSession());
  async function one(strategy, selector) {
    const matches = await driver.findElements(strategy, selector);
    assert.equal(matches.length, 1, selector);
    return elementId(matches[0]);
  }
  const target = label => one('accessibility id', label);
  const tap = async label => driver.elementClick(await target(label));
  const text = async id => driver.getElementText(await one('id', 'android:id/' + id));
  async function open(scenario, delay = 0) {
    execFileSync('adb', ['-s', serial, 'shell', 'am', 'start', '-W', '-n', pkg + '/' + activity,
      '--es', 'scenario', scenario, '--ei', 'delayMs', String(delay)]);
    await driver.waitUntil(async () => (await driver.findElements('id', seatId)).length === 72,
      {timeout: 8000, interval: 150, timeoutMsg: 'Expected all 72 seats on screen'});
    assert.equal(await text('message'), 'Ready');
  }
  await t.test('refresh detaches the cached seat', async () => {
    await open('R');
    const old = await target('Seat 5A');
    await tap('Refresh seats');
    await assert.rejects(driver.getElementText(old), /stale|do not exist in DOM/i);
    await tap('Seat 5A');
    assert.equal(await text('message'), 'Seat 5A selected');
  });
  await t.test('reversing changes rank but keeps seat identity', async () => {
    const at25 = () => one('xpath', "(//*[@resource-id='" + seatId + "'])[25]");
    for (const delay of [0, 420, 1750, 850]) {
      await open('S', delay);
      assert.equal(await driver.getElementText(await at25()), '5A');
      await tap('Reverse order');
      // Wait for the reorder itself before resolving the live seat.
      const reversed = "(//*[@resource-id='" + seatId + "'])[1][@content-desc='Seat 12F']";
      await driver.waitUntil(async () => (await driver.findElements('xpath', reversed)).length === 1,
        {timeout: 5000, interval: 150});
      assert.equal(await driver.getElementText(await at25()), '8F');
      await tap('Seat 5A');
      assert.equal(await text('message'), 'Seat 5A selected');
    }
  });
  await t.test('wait for the quote before continuing', async () => {
    await open('T', 1750);
    await tap('Calculate fare');
    await driver.waitUntil(async () => await text('text1') === '¥4,200',
      {timeout: 6000, interval: 100});
    await tap('Continue');
    assert.equal(await text('message'), 'Fare accepted');
  });
});
