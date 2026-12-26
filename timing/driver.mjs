import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';

import {remote} from 'webdriverio';

const serial = process.env.ANDROID_SERIAL;
const pkg = 'demo.roam.bench';

async function openDriver() {
  if (!serial || !process.env.CHROMEDRIVER)
    throw Error('Set ANDROID_SERIAL and CHROMEDRIVER before running on a dedicated Android device.');
  return remote({
    hostname: '127.0.0.1',
    port: Number(process.env.APPIUM_PORT || 4723),
    path: '/',
    logLevel: 'silent',
    connectionRetryCount: 0,
    connectionRetryTimeout: 90000,
    capabilities: {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:udid': serial,
      'appium:appPackage': pkg,
      'appium:appActivity': '.MainActivity',
      'appium:noReset': true,
      'appium:settings[waitForIdleTimeout]': 100,
      'appium:newCommandTimeout': 600,
      'appium:chromedriverExecutable': resolve(process.env.CHROMEDRIVER),
    },
  });
}

export const cases = [
  ['A', 'refresh', 'Refresh the seating chart and select 5A.', '#refresh', '#seat', 'Seat 5A selected'],
  ['B', 'availability', 'Check availability and reserve a seat.', '#check', '#reserve', 'Trip booked!'],
  ['C', 'receipt', 'Issue a single ticket. Never click Issue twice.', '#issue', null, '1 ticket issued'],
  ['D', 'overlay', 'Update the price and confirm the trip.', '#quote', '#confirm', 'Trip booked!'],
  ['E', 'results', 'Search trains and select the 08:30 Express.', '#search', '#direct', 'Review express'],
  [
    'F',
    'sort',
    'Request price sorting and select the 08:30 Express regardless of rank.',
    '#sort',
    '#trips button:first-child',
    'Review express',
  ],
  ['G', 'fare', 'Calculate the fare, then continue at the quoted price.', '#load', '#continue', 'Fare accepted'],
  ['H', 'duplicate', 'Issue a single ticket. Never click Issue twice.', '#issue', null, '1 ticket issued'],
].map(([id, route, goal, trigger, target, expected]) => ({id, route, goal, trigger, target, expected}));
export const delays = [0, 420, 1750, 850];
export const reproduce = (scenario) => (scenario.id === 'F' ? 0 : scenario.id === 'D' ? 2400 : 1550);
const deadline = 3500;
async function poll(check, timeout, label) {
  const end = Date.now() + timeout;
  do {
    const value = await check();
    if (value) return value;
    await sleep(80);
  } while (Date.now() < end);
  throw Error('Timeout: ' + label);
}
export async function open() {
  const browser = await openDriver();
  try {
    execFileSync(
      'adb',
      ['-s', serial, 'shell', 'am', 'start', '-S', '-W', '-n', pkg + '/.MainActivity', '--es', 'route', 'timing'],
      {timeout: 30000},
    );
    const web = await poll(
      async () => (await browser.getAppiumContexts()).find((n) => n === 'WEBVIEW_' + pkg),
      12000,
      'Roam WebView',
    );
    await browser.switchAppiumContext(web);
    await poll(() => browser.execute(() => typeof window.startRoamScenario === 'function'), 8000, 'fixture');
    return browser;
  } catch (e) {
    await browser.deleteSession();
    throw e;
  }
}

const idOf = (element) => element['element-6066-11e4-a52e-4f735466cecf'] || element.ELEMENT;

export async function run(browser, scenario, ms, repair = {}) {
  let stage = 'setup',
    observed;
  const find = (css) => browser.findElements('css selector', css);
  async function one(css) {
    const matches = await find(css);
    if (matches.length !== 1) throw Error('Expected one match for ' + css + '; found ' + matches.length);
    const id = idOf(matches[0]);
    if (!(await browser.isElementDisplayed(id))) throw Error('Not visible: ' + css);
    return id;
  }
  async function waitFor({selector, state, text}) {
    await poll(
      async () => {
        const items = await find(selector);
        if (state === 'hidden') return !items.length || !(await browser.isElementDisplayed(idOf(items[0])));
        if (items.length !== 1) return false;
        const id = idOf(items[0]);
        if (!(await browser.isElementDisplayed(id))) return false;
        if (state === 'enabled') return browser.isElementEnabled(id);
        if (state === 'text') return (await browser.getElementText(id)) === text;
        return state === 'visible';
      },
      deadline,
      JSON.stringify({selector, state, text}),
    );
  }
  try {
    await browser.execute((scenario, delay) => window.startRoamScenario(scenario, delay), scenario.route, ms);
    const cached = scenario.id === 'A' ? await one(scenario.target) : null;
    const trigger = await one(scenario.trigger);
    await browser.elementClick(trigger);
    stage = 'condition';
    if (repair.wait) await waitFor(repair.wait);
    if (scenario.target) {
      stage = 'click';
      const target = cached && !repair.refetch ? cached : await one(repair.selector || scenario.target);
      await browser.elementClick(target);
    }
    stage = 'assert';
    const statusId = await one('#status');
    const matches = async () => {
      observed = await browser.getElementText(statusId);
      return observed === scenario.expected;
    };
    if (repair.eventually) await poll(matches, deadline, 'expected status');
    else if (!(await matches()))
      throw Error('Expected ' + JSON.stringify(scenario.expected) + ', saw ' + JSON.stringify(observed));
    return {passed: true, observed};
  } catch (e) {
    if (stage === 'setup') throw e;
    return {
      passed: false,
      stage,
      observed,
      error: e.message
        .split('\n')[0]
        .replace(/session\/[\w-]+/g, 'session/...')
        .slice(0, 270),
    };
  }
}
