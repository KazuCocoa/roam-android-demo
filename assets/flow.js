const rows = [
  [['Lake Kawaguchi','Fuji Five Lakes','2 h'],['Arashiyama','Kyoto','3 h'],['Kamakura','Sagami Bay','1 h']],
  [['08:30 Express','Shinjuku → Kawaguchiko','10:30'],['10:30 Local','Shinjuku → Kawaguchiko','13:05'],['12:30 Express','Shinjuku → Kawaguchiko','14:30']]
]
function show(step) {
  document.querySelector('progress').value = step + 1
  document.querySelector('h1').textContent = ['Find a day trip','Choose a train','Review your trip','Trip booked!'][step]
  const main = document.querySelector('main')
  main.innerHTML = step < 2 ? rows[step].map(([name,desc,time]) =>
    '<button aria-label="'+name+'"><time>'+time+' ›</time>'+name+'<span>'+desc+'</span></button>').join('') :
    '<h2>Lake Kawaguchi</h2><hr><b>Shinjuku → Kawaguchiko</b><p>08:30 Express • 1 traveler</p>'+
    (step === 2 ? 'Demo booking / No payment<button class="primary">Confirm trip</button>' :
      'Demo ticket / RM 0842<button class="primary">Start over</button>')
  main.querySelector('button').onclick = () => show((step+1)%4)
}
if (location.hash === '#hybrid') {
  show(1)
  mainConfirm()
} else show(0)

function mainConfirm() {
  document.querySelector('main').addEventListener('click', event => {
    if (event.target.closest('button.primary')?.textContent === 'Confirm trip') {
      event.stopPropagation()
      location.href = 'roam://booked'
    }
  }, true)
}
