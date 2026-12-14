const coreMovies = [
  ['12 Angry Men',1957],['2001: A Space Odyssey',1968],['A Clockwork Orange',1971],['Jurassic Park',1993],['The Shining',1980],['500 Days of Summer',2009],['Moonlight',2016],['Alien',1979],['The Godfather',1972],['28 Days Later',2002],['Full Metal Jacket',1987],['A Serious Man',2009],['The Hunger',1983],['Barry Lyndon',1975],['The Prestige',2006],['Lady Bird',2017],['Blade Runner',1982],['Parasite',2019],['The Matrix',1999],['The Grand Budapest Hotel',2014],['Get Out',2017],['Spirited Away',2001],['Whiplash',2014],['The Dark Knight',2008],['Inception',2010],['The Social Network',2010],['Her',2013],['Mad Max: Fury Road',2015],['Mulholland Drive',2001],['No Country for Old Men',2007],['Arrival',2016],['Lost in Translation',2003],['The Silence of the Lambs',1991],['The Lighthouse',2019],['Ex Machina',2014],['The Royal Tenenbaums',2001],['In the Mood for Love',2000],['The Truman Show',1998],['The French Dispatch',2021],['Fargo',1996],['Do the Right Thing',1989],['The Handmaiden',2016],['The Florida Project',2017],['La La Land',2016],['Eternal Sunshine of the Spotless Mind',2004],['The Thing',1982],['Drive',2011],['The Big Lebowski',1998],['Pulp Fiction',1994],['Portrait of a Lady on Fire',2019],['The Lobster',2015],['Interstellar',2014],['The Banshees of Inisherin',2022],['The Green Knight',2021],['Past Lives',2023],['Uncut Gems',2019],['The Worst Person in the World',2021],['Moonrise Kingdom',2012],['The Zone of Interest',2023],['Everything Everywhere All at Once',2022],['The Favourite',2018],['The Witch',2015],['The Northman',2022],['The Babadook',2014]
];

const wheelAdditions = [
  ['The Holdovers',2023],['Rye Lane',2023],['The Iron Claw',2023],['The Fall Guy',2024],['The Wild Robot',2024],['Challengers',2024],['Hit Man',2024],['Thelma',2024],['The Substance',2024],['A Real Pain',2024],['Conclave',2024],['Flow',2024],['Anora',2024],['Sing Sing',2023],['The Boy and the Heron',2023],['Saltburn',2023],['BlackBerry',2023],['Society of the Snow',2023],['Perfect Days',2023],['The Taste of Things',2023]
];

const movies = [...new Map([...coreMovies, ...wheelAdditions].map(([title, year]) => [title, { title, year }])).values()];
const wheel = document.querySelector('#movieWheel');
const spinButton = document.querySelector('#spinButton');
const spinNote = document.querySelector('#spinNote');
const result = document.querySelector('#movieResult');
let currentRotation = 0;
let currentChoices = [];
let spinning = false;
let audioContext;

const shuffle = (items) => [...items].sort(() => Math.random() - .5);
const titleSearch = (title, source) => source + encodeURIComponent(title);
const movieLinks = (title) => ({
  imdb: titleSearch(title + ' IMDb rating', 'https://www.google.com/search?q='),
  justWatch: titleSearch(title + ' where to watch streaming', 'https://www.google.com/search?q='),
  googleTv: titleSearch(title + ' Google TV streaming', 'https://www.google.com/search?q='),
  appleTv: titleSearch(title + ' Apple TV streaming', 'https://www.google.com/search?q=')
});

function getAudioContext() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  return audioContext;
}
function blip(frequency, duration, gain = .045) {
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    const oscillator = ctx.createOscillator(); const volume = ctx.createGain();
    oscillator.type = 'triangle'; oscillator.frequency.setValueAtTime(frequency, now);
    volume.gain.setValueAtTime(.0001, now); volume.gain.exponentialRampToValueAtTime(gain, now + .008); volume.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(volume).connect(ctx.destination); oscillator.start(now); oscillator.stop(now + duration + .01);
  } catch {}
}
function fanfare() { [523,659,784,1047].forEach((f, index) => setTimeout(() => blip(f,.22,.075), index * 90)); }

function populateWheel() {
  currentChoices = shuffle(movies).slice(0, 12);
  wheel.replaceChildren(...currentChoices.map((movie, index) => {
    const label = document.createElement('span');
    label.className = 'wheel-label';
    label.textContent = movie.title;
    label.style.setProperty('--angle', `${index * 30}deg`);
    return label;
  }));
}
function tickSequence(duration) {
  const started = performance.now();
  const run = (now) => {
    const progress = Math.min(1, (now - started) / duration);
    if (Math.random() > .4 + progress * .48) blip(180 + progress * 230, .026, .026);
    if (progress < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}
function makeConfetti() {
  const field = document.querySelector('#confettiField');
  field.replaceChildren(...Array.from({ length: 115 }, (_, index) => {
    const piece = document.createElement('i'); piece.className = 'confetti';
    piece.style.setProperty('--x', `${Math.random() * 100}vw`);
    piece.style.setProperty('--drift', `${(Math.random() - .5) * 24}vw`);
    piece.style.setProperty('--r', `${Math.random() * 360}deg`);
    piece.style.setProperty('--duration', `${1.8 + Math.random() * 1.8}s`);
    piece.style.setProperty('--c', ['#e85e73','#f0ca67','#79b5eb','#74c29b','#b883d0'][index % 5]);
    return piece;
  }));
  setTimeout(() => field.replaceChildren(), 4000);
}
function showResult(movie) {
  const links = movieLinks(movie.title);
  document.querySelector('#resultTitle').textContent = movie.title;
  document.querySelector('#resultYear').textContent = String(movie.year);
  document.querySelector('#imdbRating').textContent = 'Google search';
  document.querySelector('#imdbLink').href = links.imdb;
  document.querySelector('#justWatchLink').href = links.justWatch;
  document.querySelector('#googleTvLink').href = links.googleTv;
  document.querySelector('#appleTvLink').href = links.appleTv;
  document.querySelector('#colorFlash').classList.remove('active');
  void document.querySelector('#colorFlash').offsetWidth;
  document.querySelector('#colorFlash').classList.add('active');
  makeConfetti(); fanfare(); result.showModal();
}
function spin() {
  if (spinning) return;
  spinning = true; spinButton.disabled = true; spinNote.textContent = 'The lights are spinning…';
  const winnerIndex = Math.floor(Math.random() * currentChoices.length);
  const targetMovie = currentChoices[winnerIndex];
  const step = 360 / currentChoices.length;
  const currentNormalized = ((currentRotation % 360) + 360) % 360;
  const landingAngle = (360 - ((currentNormalized + winnerIndex * step) % 360)) % 360;
  currentRotation += 2160 + landingAngle;
  wheel.style.transition = 'transform 6.5s cubic-bezier(.12,.78,.08,1)';
  wheel.style.transform = `rotate(${currentRotation}deg)`;
  tickSequence(6000);
  setTimeout(() => {
    spinning = false; spinButton.disabled = false; spinNote.textContent = 'Fate has spoken.';
    showResult(targetMovie);
    setTimeout(populateWheel, 350);
  }, 6500);
}
spinButton.addEventListener('click', spin);
document.querySelector('#closeResult').addEventListener('click', () => result.close());
document.querySelector('#spinAgain').addEventListener('click', () => { result.close(); spin(); });
populateWheel();