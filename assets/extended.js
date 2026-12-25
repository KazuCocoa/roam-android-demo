const main = document.querySelector('main');
const progress = document.querySelector('progress');
progress.max = 5;
document.querySelector('header').setAttribute('aria-hidden', 'true');
const style = document.createElement('style');
style.textContent = `
  svg {height: 112px}
  svg[hidden] {display:none}
  body:has(input[type=search]) svg {height:64px}
  body:has(input[type=password]) {padding:10px 20px}
  body:has(input[type=password]) :is(header,progress) {display:none}
  body:has(input[type=password]) h1 {font-size:23px;margin:0 0 4px}
  body:has(input[type=password]) p {font-size:14px;margin:4px 0}
  body:has(input[type=password]) input {padding:8px;margin-bottom:6px}
  body:has(input[type=password]) button {margin:4px 0 0;padding:11px}
  input {display:block; width:100%; font:17px -apple-system; padding:10px;
    box-sizing:border-box; border:1px solid #aac2ba; border-radius:10px; margin-bottom:10px}
  button.primary {margin-top:4px}
  [role=alert] {color:#a52a2a}
  p {margin:8px 0}
`;
document.head.append(style);

function page(step, title, content) {
  progress.value = step;
  document.querySelector('h1').textContent = title;
  document.querySelector('svg').toggleAttribute('hidden', step === 3);
  main.innerHTML = content;
  window.scrollTo(0, 0);
}

function search() {
  page(1, 'Find a day trip', `
    <form autocomplete="off">
      <input type="search" aria-label="Destination" placeholder="Destination" autocapitalize="off" autocorrect="off">
      <button class="primary">Search</button>
    </form><section aria-live="polite"></section>`);
  const results = main.querySelector('section');
  const field = main.querySelector('input');
  field.oninput = () => results.replaceChildren();
  main.querySelector('form').onsubmit = event => {
    event.preventDefault();
    field.blur();
    const term = field.value.trim().toLowerCase();
    const matches = ['Lake Kawaguchi', 'Hakone', 'Nikko'].filter(place => place.toLowerCase().includes(term));
    results.replaceChildren();
    if (!matches.length) results.textContent = 'No trips found.';
    for (const place of matches) {
      const button = document.createElement('button');
      button.textContent = place;
      button.onclick = () => train(place);
      results.append(button);
    }
  };
}

function train(place) {
  page(2, 'Choose a train', '<p></p><button class="primary">08:30 Express</button>');
  main.querySelector('p').textContent = place;
  main.querySelector('button').onclick = () => details(place);
}

function details(place) {
  page(3, 'Traveler details', `
    <p>Use fictional details only.</p>
    <form autocomplete="off" novalidate autocapitalize="off" autocorrect="off">
      <input aria-label="Traveler name" placeholder="Traveler name">
      <input type="email" aria-label="Email" placeholder="Email">
      <input type="password" inputmode="numeric" aria-label="Demo PIN" placeholder="Demo PIN">
      <p role="alert"></p>
      <button class="primary">Review</button>
    </form>`);
  main.querySelector('form').onsubmit = event => {
    event.preventDefault();
    document.activeElement.blur();
    const [name, email, pin] = main.querySelectorAll('input');
    const error = main.querySelector('[role=alert]');
    if (!name.value.trim()) error.textContent = 'Enter a traveler name.';
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value)) error.textContent = 'Enter a valid email address.';
    else if (!/^[0-9]{4}$/.test(pin.value)) error.textContent = 'Enter a four-digit demo PIN.';
    else review(place);
  };
}

function review(place) {
  page(4, 'Review trip', '<p></p><p>08:30 Express</p><button class="primary">Confirm trip</button>');
  main.querySelector('p').textContent = place;
  main.querySelector('button').onclick = () => {
    page(5, 'Trip booked!', '<p></p><button class="primary">Start over</button>');
    main.querySelector('p').textContent = place;
    main.querySelector('button').onclick = search;
  };
}

search();
