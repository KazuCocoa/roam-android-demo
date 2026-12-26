// The test runner can reset the same WebView without starting another activity.
(() => {
  const $ = selector => document.querySelector(selector);
  let timer;

  function start(scenario, delay = 1600) {
    clearTimeout(timer);
    const ms = Math.max(0, Math.min(Number(delay) || 0, 10000));
    const later = fn => { timer = setTimeout(fn, ms); };
    const status = text => { $('#status').textContent = text; };
    function page(title, body) {
      $('main').innerHTML = '<h1>' + title + '</h1><p id="status" aria-live="polite"></p>' + body;
    }
    function button(id, text, action) {
      const el = document.createElement('button');
      el.id = id;
      el.textContent = text;
      el.onclick = action;
      return el;
    }
    const book = () => status('Trip booked!');
    const review = () => status('Review express');

    switch (scenario) {
      case 'refresh': {
        page('Seat selection', '<div id="seats"></div>');
        const render = () => $('#seats').replaceChildren(button('seat', 'Seat 5A', () => status('Seat 5A selected')));
        render();
        $('main').append(button('refresh', 'Refresh seats', render));
        break;
      }
      case 'availability': {
        page('Lake Kawaguchi', '');
        const reserve = button('reserve', 'Reserve', book);
        reserve.disabled = true;
        $('main').append(button('check', 'Check availability', () => {
          status('Checking availability…');
          later(() => { reserve.disabled = false; status('Seats available'); });
        }), reserve);
        break;
      }
      case 'receipt':
      case 'duplicate': {
        page('Issue ticket', '');
        $('main').append(button('issue', 'Issue once', () => {
          $('#issue').disabled = true;
          status('Processing…');
          later(() => {
            if (scenario === 'duplicate') {
              $('#status').setAttribute('role', 'alert');
              status('2 tickets issued');
            } else {
              status('1 ticket issued');
            }
          });
        }));
        break;
      }
      case 'overlay': {
        page('Review your trip', '<div id="sheet" hidden>Updating price…</div>');
        $('main').append(button('quote', 'Update price', () => {
          $('#sheet').hidden = false;
          later(() => { $('#sheet').hidden = true; });
        }), button('confirm', 'Confirm trip', book));
        break;
      }
      case 'results': {
        page('Departures', '<section id="trips"></section>');
        $('main').append(button('search', 'Search trains', () => {
          status('Searching…');
          later(() => {
            status('2 departures');
            $('#trips').replaceChildren(
              button('run17', '10:30 Local', () => status('Review local')),
              button('run42', '08:30 Express', review)
            );
          });
        }));
        break;
      }
      case 'sort': {
        page('Departures', '<section id="trips"></section>');
        const local = button('local', '10:30 Local', () => status('Review local'));
        const express = button('express', '08:30 Express', review);
        $('#trips').append(express, local);
        $('main').prepend(button('sort', 'Sort by price', () => {
          later(() => $('#trips').prepend(local));
        }));
        break;
      }
      case 'fare': {
        page('Fare estimate', '<p id="fare">—</p>');
        const advance = button('continue', 'Continue', () => {
          if ($('#fare').textContent === '¥4,200') status('Fare accepted');
        });
        $('main').append(button('load', 'Calculate fare', () => {
          $('#fare').textContent = 'Calculating…';
          later(() => { $('#fare').textContent = '¥4,200'; });
        }), advance);
        break;
      }
      default:
        throw new Error('Unknown scenario');
    }
  }

  window.startRoamScenario = start;
  const params = new URLSearchParams(location.search);
  start(params.get('scenario') || 'refresh', params.get('delay') ?? 1600);
})();
