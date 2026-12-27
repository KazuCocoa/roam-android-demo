import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {test} from 'node:test';
import {remote} from 'webdriverio';

const serial = process.env.ANDROID_SERIAL;
const pkg = 'demo.roam.bench.lab';
const activity = 'demo.roam.bench.TriageActivity';

test('Roam Lab feedback', async t => {
  assert.ok(serial, 'Set ANDROID_SERIAL to the dedicated emulator');
  const driver = await remote({
    hostname: '127.0.0.1',
    port: Number(process.env.APPIUM_PORT || 4723),
    path: '/',
    logLevel: 'error',
    connectionRetryCount: 0,
    capabilities: {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:udid': serial,
      'appium:appPackage': pkg,
      'appium:appActivity': activity,
      'appium:noReset': true,
      'appium:settings[waitForIdleTimeout]': 100,
      ...(process.env.SYSTEM_PORT ? {'appium:systemPort': Number(process.env.SYSTEM_PORT)} : {})
    }
  });
  t.after(() => driver.deleteSession());
  const status = async () => {
    const message = await driver.findElement('id', 'android:id/message');
    return driver.getElementText(message['element-6066-11e4-a52e-4f735466cecf']);
  };
  const enabled = async label => {
    const matches = await driver.$$('~' + label);
    return matches.length === 1 && await matches[0].isEnabled();
  };
  const tap = label => driver.$('~' + label).click();
  const wait = async text => driver.waitUntil(async () => await status() === text,
    {timeout: 5000, interval: 75, timeoutMsg: 'Expected status ' + text});
  async function open(id, initial, ms) {
    execFileSync('adb', ['-s', serial, 'shell', 'am', 'start', '-W', '-n', pkg + '/' + activity,
      '--es', 'scenario', id, '--ei', 'delayMs', String(ms)]);
    await wait(initial);
  }

  await t.test('find the new seat after refresh', async () => {
    await open('A', 'Ready', 0);
    await tap('Refresh seats');
    await driver.waitUntil(async () => await enabled('Seat 5A'), { timeout: 5000, interval: 100 });
    await tap('Seat 5A');
    await wait('Seat 5A selected');
  });
  await t.test('reserve only when available', async () => {
    await open('B', 'Ready', 1800);
    await tap('Check availability');
    await driver.waitUntil(async () => await enabled('Reserve'), { timeout: 5000, interval: 100 });
    await tap('Reserve');
    await wait('Trip booked!');
  });
  await t.test('save requires a new confirmation', async () => {
    await open('resaved', 'Saved', 1100);
    await tap('Save trip');
    await wait('Saving');
    await wait('Saved');
  });
  await t.test('alerts change state after the request', async () => {
    await open('switch', 'Ready', 1300);
    const checked = () => driver.$('~Alerts').getAttribute('checked');
    assert.equal(await checked(), 'false');
    await tap('Enable alerts');
    await driver.waitUntil(async () => await checked() === 'true', {timeout: 5000, interval: 120});
  });
  await t.test('loading finishes on the expected screen', async () => {
    await open('loading', 'Loading', 1350);
    await tap('Finish loading');
    await wait('Ready');
  });
  for (const [id, initial, action, temporary] of [
    ['error', 'Ready', 'Check fare', 'Network error'],
    ['revert', 'Seat available', 'Hold seat', 'Seat held']
  ]) {
    await t.test('temporary feedback: ' + temporary, async () => {
      await open(id, initial, 430);
      await tap(action);
      await wait(temporary);
      await wait(initial);
    });
  }
});
