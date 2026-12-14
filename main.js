const today = new Date();
const launchDate = new Date(2026, 9, 4);
const puzzleNumber = Math.max(1, Math.floor((today - launchDate) / 86400000) + 1);
const dailyPuzzleEndpoint = 'https://qgomsmdzbxlujbtgebdw.supabase.co/functions/v1/daily-puzzle';

// This deliberately contains no answer. It only keeps the layout usable if the
// hosted endpoint is temporarily unreachable while previewing the page locally.
let puzzle = { number: String(puzzleNumber), title: '', year: '', genre: '', frames: ['', '', ''] };
let usingLivePuzzle = false;
let selectedArchivePuzzle = null;
let todayPuzzleNumber = String(puzzleNumber);

// Archive choices are intentionally one-time. A refresh always returns a player to today.
try {
  selectedArchivePuzzle = Number(sessionStorage.getItem('blrrdle-open-archive-puzzle')) || null;
  sessionStorage.removeItem('blrrdle-open-archive-puzzle');
} catch { /* session storage is optional */ }
if (new URLSearchParams(location.search).has('puzzle')) {
  history.replaceState(null, '', location.pathname);
}

// Suggestions are a public film-search starter list, not the private puzzle catalogue.
const movieIndex = [
  ['12 Angry Men', '1957'], ['2001: A Space Odyssey', '1968'], ['A Clockwork Orange', '1971'], ['Alien', '1979'],
  ['All the President’s Men', '1976'], ['Amadeus', '1984'], ['Apocalypse Now', '1979'], ['Arrival', '2016'],
  ['Back to the Future', '1985'], ['Barbie', '2023'], ['Beetlejuice', '1988'], ['Birdman', '2014'],
  ['Black Swan', '2010'], ['Blade Runner', '1982'], ['Boogie Nights', '1997'], ['The Breakfast Club', '1985'],
  ['Casablanca', '1942'], ['Catch Me If You Can', '2002'], ['Children of Men', '2006'], ['Chinatown', '1974'],
  ['The Conformist', '1970'], ['The Dark Knight', '2008'], ['The Departed', '2006'], ['Die Hard', '1988'],
  ['Do the Right Thing', '1989'], ['Donnie Darko', '2001'], ['Dune', '2021'], ['E.T. the Extra-Terrestrial', '1982'],
  ['Edward Scissorhands', '1990'], ['Everything Everywhere All at Once', '2022'], ['Ex Machina', '2014'], ['The Exorcist', '1973'],
  ['Fight Club', '1999'], ['The Florida Project', '2017'], ['The French Dispatch', '2021'], ['Get Out', '2017'],
  ['The Godfather', '1972'], ['The Godfather Part II', '1974'], ['Goodfellas', '1990'], ['The Grand Budapest Hotel', '2014'],
  ['Halloween', '1978'], ['Heat', '1995'], ['Her', '2013'], ['Inception', '2010'], ['Indiana Jones and the Raiders of the Lost Ark', '1981'],
  ['Inglourious Basterds', '2009'], ['Interstellar', '2014'], ['Jaws', '1975'], ['Kill Bill: Vol. 1', '2003'], ['Knives Out', '2019'],
  ['La La Land', '2016'], ['Lady Bird', '2017'], ['The Lighthouse', '2019'], ['Little Miss Sunshine', '2006'],
  ['Lost in Translation', '2003'], ['Mad Max: Fury Road', '2015'], ['The Matrix', '1999'], ['Memento', '2000'],
  ['Moonlight', '2016'], ['Mulholland Drive', '2001'], ['No Country for Old Men', '2007'], ['Nope', '2022'],
  ['Once Upon a Time in Hollywood', '2019'], ['The Others', '2001'], ['Oppenheimer', '2023'], ['Panic Room', '2002'],
  ['Parasite', '2019'], ['Past Lives', '2023'], ['The Prestige', '2006'], ['Prisoners', '2013'],
  ['Psycho', '1960'], ['Pulp Fiction', '1994'], ['The Princess Bride', '1987'], ['Raging Bull', '1980'],
  ['The Revenant', '2015'], ['The Royal Tenenbaums', '2001'], ['Scream', '1996'], ['Se7en', '1995'],
  ['The Shawshank Redemption', '1994'], ['The Shining', '1980'], ['Shutter Island', '2010'], ['The Silence of the Lambs', '1991'],
  ['Singin’ in the Rain', '1952'], ['The Social Network', '2010'], ['Spider-Man: Into the Spider-Verse', '2018'], ['Star Wars', '1977'],
  ['The Thing', '1982'], ['There Will Be Blood', '2007'], ['The Truman Show', '1998'], ['Uncut Gems', '2019'],
  ['Vertigo', '1958'], ['Whiplash', '2014'], ['The Wizard of Oz', '1939'], ['Zodiac', '2007'],
];

// A broader, deliberately non-spoiler title index. This is kept client-side so
// suggestions stay quick and private; puzzle answers themselves still remain
// behind the server endpoint until a player submits a guess.
movieIndex.push(
  ['About Time', '2013'], ['Adaptation.', '2002'], ['Aftersun', '2022'], ['Akira', '1988'],
  ['American Beauty', '1999'], ['American Psycho', '2000'], ['Anatomy of a Fall', '2023'], ['Annie Hall', '1977'],
  ['Annihilation', '2018'], ['Another Round', '2020'], ['Asteroid City', '2023'], ['Atlantics', '2019'],
  ['The Babadook', '2014'], ['Babylon', '2022'], ['Badlands', '1973'], ['Barry Lyndon', '1975'],
  ['The Batman', '2022'], ['Before Sunrise', '1995'], ['Before Sunset', '2004'], ['Before Midnight', '2013'],
  ['Being John Malkovich', '1999'], ['The Big Lebowski', '1998'], ['Blackkklansman', '2018'], ['Blue Velvet', '1986'],
  ['The Blues Brothers', '1980'], ['Bodies Bodies Bodies', '2022'], ['Booksmart', '2019'], ['The Bourne Identity', '2002'],
  ['Brazil', '1985'], ['Brokeback Mountain', '2005'], ['The Cabin in the Woods', '2011'], ['Call Me by Your Name', '2017'],
  ['Carol', '2015'], ['The Cat in the Hat', '2003'], ['The Celebration', '1998'], ['Charlie and the Chocolate Factory', '2005'],
  ['Clueless', '1995'], ['Close Encounters of the Third Kind', '1977'], ['Collateral', '2004'], ['Coming to America', '1988'],
  ['The Conversation', '1974'], ['Coraline', '2009'], ['The Craft', '1996'], ['Crazy, Stupid, Love.', '2011'],
  ['Crouching Tiger, Hidden Dragon', '2000'], ['The Curious Case of Benjamin Button', '2008'], ['Dazed and Confused', '1993'], ['Dead Poets Society', '1989'],
  ['Decision to Leave', '2022'], ['The Devil Wears Prada', '2006'], ['Django Unchained', '2012'], ['Drive', '2011'],
  ['Dr. Strangelove', '1964'], ['The Elephant Man', '1980'], ['Elf', '2003'], ['Emma.', '2020'],
  ['Empire Records', '1995'], ['Encounters at the End of the World', '2007'], ['Enter the Void', '2009'], ['Eternal Sunshine of the Spotless Mind', '2004'],
  ['The Evil Dead', '1981'], ['The Farewell', '2019'], ['Fargo', '1996'], ['Ferris Bueller’s Day Off', '1986'],
  ['First Reformed', '2017'], ['The First Wives Club', '1996'], ['The Fly', '1986'], ['Forrest Gump', '1994'],
  ['Frances Ha', '2012'], ['The French Connection', '1971'], ['Friday', '1995'], ['The Fugitive', '1993'],
  ['Full Metal Jacket', '1987'], ['Funny Games', '1997'], ['The Game', '1997'], ['The Gentlemen', '2019'],
  ['Ghostbusters', '1984'], ['Gladiator', '2000'], ['The Graduate', '1967'], ['Gremlins', '1984'],
  ['Groundhog Day', '1993'], ['Guardians of the Galaxy', '2014'], ['The Handmaiden', '2016'], ['Happy Gilmore', '1996'],
  ['Harry Potter and the Prisoner of Azkaban', '2004'], ['Heathers', '1988'], ['Hedwig and the Angry Inch', '2001'], ['Hell or High Water', '2016'],
  ['The Hateful Eight', '2015'], ['The Holiday', '2006'], ['Home Alone', '1990'], ['The Host', '2006'],
  ['Hot Fuzz', '2007'], ['Howl’s Moving Castle', '2004'], ['The Hurt Locker', '2008'], ['I Saw the Devil', '2010'],
  ['I, Tonya', '2017'], ['The Imitation Game', '2014'], ['In the Mood for Love', '2000'], ['Inland Empire', '2006'],
  ['Inside Llewyn Davis', '2013'], ['Inside Out', '2015'], ['The Iron Giant', '1999'], ['Jackie Brown', '1997'],
  ['Jojo Rabbit', '2019'], ['Juno', '2007'], ['Jurassic Park', '1993'], ['Kiki’s Delivery Service', '1989'],
  ['The Killer', '2023'], ['The Killing of a Sacred Deer', '2017'], ['King Kong', '1933'], ['The King’s Speech', '2010'],
  ['Kiss Kiss Bang Bang', '2005'], ['Koyaanisqatsi', '1982'], ['Lady Vengeance', '2005'], ['The Last Black Man in San Francisco', '2019'],
  ['The Last Emperor', '1987'], ['The Last Samurai', '2003'], ['Legally Blonde', '2001'], ['The Lego Movie', '2014'],
  ['Let the Right One In', '2008'], ['Life of Pi', '2012'], ['Little Women', '2019'], ['Lock, Stock and Two Smoking Barrels', '1998'],
  ['Logan', '2017'], ['Looper', '2012'], ['Lost Highway', '1997'], ['Love Actually', '2003'],
  ['M', '1931'], ['Magnolia', '1999'], ['Manchester by the Sea', '2016'], ['Marriage Story', '2019'],
  ['Mary Poppins', '1964'], ['Mean Girls', '2004'], ['Mean Streets', '1973'], ['Midnight Cowboy', '1969'],
  ['Midnight in Paris', '2011'], ['Midsommar', '2019'], ['Million Dollar Baby', '2004'], ['Minari', '2020'],
  ['Mission: Impossible', '1996'], ['Modern Times', '1936'], ['Moneyball', '2011'], ['Monsters, Inc.', '2001'],
  ['The Nice Guys', '2016'], ['Nightcrawler', '2014'], ['Night of the Living Dead', '1968'], ['A Nightmare on Elm Street', '1984'],
  ['The Notebook', '2004'], ['Ocean’s Eleven', '2001'], ['Oldboy', '2003'], ['The Once and Future King', 'N/A'],
  ['One Flew Over the Cuckoo’s Nest', '1975'], ['Only Lovers Left Alive', '2013'], ['The Outfit', '2022'], ['Paddington 2', '2017'],
  ['Palm Springs', '2020'], ['The Parent Trap', '1998'], ['Paterson', '2016'], ['Perfect Blue', '1997'],
  ['The Perks of Being a Wallflower', '2012'], ['Phantom Thread', '2017'], ['The Pianist', '2002'], ['Pineapple Express', '2008'],
  ['Planet of the Apes', '1968'], ['Portrait of a Lady on Fire', '2019'], ['Predator', '1987'], ['The Professional', '1994'],
  ['Promising Young Woman', '2020'], ['A Quiet Place', '2018'], ['Rashomon', '1950'], ['Rear Window', '1954'],
  ['The Red Shoes', '1948'], ['Requiem for a Dream', '2000'], ['Reservoir Dogs', '1992'], ['The Ring', '2002'],
  ['RoboCop', '1987'], ['Rocky', '1976'], ['Roman Holiday', '1953'], ['Romeo + Juliet', '1996'],
  ['Room', '2015'], ['Rushmore', '1998'], ['Sabrina', '1954'], ['Saltburn', '2023'],
  ['The Santa Clause', '1994'], ['Scott Pilgrim vs. the World', '2010'], ['The Searchers', '1956'], ['The Secret Life of Walter Mitty', '2013'],
  ['Selma', '2014'], ['The Sixth Sense', '1999'], ['Sorry to Bother You', '2018'], ['Soul', '2020'],
  ['Sound of Metal', '2019'], ['A Star Is Born', '2018'], ['Step Brothers', '2008'], ['Steve Jobs', '2015'],
  ['The Sting', '1973'], ['Stranger Than Fiction', '2006'], ['Strangers on a Train', '1951'], ['Sunset Boulevard', '1950'],
  ['Superbad', '2007'], ['Suspiria', '1977'], ['Tangerine', '2015'], ['Taxi Driver', '1976'],
  ['Tenet', '2020'], ['The Terminator', '1984'], ['The Texas Chain Saw Massacre', '1974'], ['Thelma & Louise', '1991'],
  ['The Third Man', '1949'], ['Three Billboards Outside Ebbing, Missouri', '2017'], ['Titanic', '1997'], ['Tokyo Story', '1953'],
  ['Tombstone', '1993'], ['Top Gun', '1986'], ['Toy Story', '1995'], ['Trainspotting', '1996'],
  ['True Romance', '1993'], ['The Umbrellas of Cherbourg', '1964'], ['Us', '2019'], ['V for Vendetta', '2005'],
  ['WALL·E', '2008'], ['The Warriors', '1979'], ['The Wicker Man', '1973'], ['The Wolf of Wall Street', '2013'],
  ['Working Girl', '1988'], ['The World’s End', '2013'], ['X', '2022'], ['Young Frankenstein', '1974']
);


// Keep exact puzzle-answer forms in the client suggestion index. This is
// intentionally separate from the broader movie search pool: a franchise or
// alternate title must never displace the answer accepted by the daily puzzle.
const puzzleAnswerIndex = [
  ['Alien', '1979'], ['Lady Bird', '2017'], ['Moonlight', '2016'],
  ['The Prestige', '2006'], ['Blade Runner', '1982'], ['28 Days Later', '2002'],
  ['The Grand Budapest Hotel', '2014'], ['The Matrix', '1999'], ['12 Angry Men', '1957'],
  ['Barry Lyndon', '1975'], ['A Clockwork Orange', '1971'], ['A Serious Man', '2009'],
  ['The Hunger', '1983'], ['The Godfather', '1972'], ['Get Out', '2017'],
  ['Jurassic Park', '1993'], ['Full Metal Jacket', '1987'], ['2001: A Space Odyssey', '1968'],
  ['A Space Odyssey', '1968'], ['500 Days of Summer', '2009'], ['(500) Days of Summer', '2009'],
  ['Parasite', '2019'],
  ['Spirited Away', '2001'], ['Whiplash', '2014'], ['The Dark Knight', '2008'],
  ['Inception', '2010'], ['The Social Network', '2010'], ['Her', '2013'],
  ['Mad Max: Fury Road', '2015'],
  ['Mulholland Drive', '2001'], ['No Country for Old Men', '2007'], ['Arrival', '2016'],
  ['Lost in Translation', '2003'], ['The Silence of the Lambs', '1991'], ['Silence of the Lambs', '1991'],
  ['The Lighthouse', '2019'], ['Ex Machina', '2014'], ['The Royal Tenenbaums', '2001'],
  ['Royal Tenenbaums', '2001'], ['In the Mood for Love', '2000'], ['The Truman Show', '1998'],
  ['Truman Show', '1998'], ['The French Dispatch', '2021'], ['French Dispatch', '2021'],
  ['Fargo', '1996'], ['Do the Right Thing', '1989'], ['The Handmaiden', '2016'],
  ['The Florida Project', '2017'], ['Florida Project', '2017'],
  ['La La Land', '2016'], ['Eternal Sunshine of the Spotless Mind', '2004'], ['The Thing', '1982'],
  ['Drive', '2011'], ['The Big Lebowski', '1998'], ['Pulp Fiction', '1994'],
  ['Portrait of a Lady on Fire', '2019'], ['The Lobster', '2015'], ['Interstellar', '2014'],
  ['The Banshees of Inisherin', '2022'], ['The Green Knight', '2021'], ['Past Lives', '2023'],
  ['Uncut Gems', '2019'], ['The Worst Person in the World', '2021'], ['Moonrise Kingdom', '2012'],
  ['The Zone of Interest', '2023'], ['Everything Everywhere All at Once', '2022'], ['The Favourite', '2018'],
  ['The Witch', '2015'], ['The Northman', '2022'], ['The Babadook', '2014'],
];

// A deeper English-language search pool keeps suggestions useful without
// exposing a puzzle catalogue in the game interface.
movieIndex.push(
  ['A Few Good Men', '1992'], ['A History of Violence', '2005'], ['A Simple Plan', '1998'],
  ['Airplane!', '1980'], ['Almost Famous', '2000'], ['American Graffiti', '1973'],
  ['Argo', '2012'], ['Babe', '1995'], ['Batman Begins', '2005'], ['Beverly Hills Cop', '1984'],
  ['Big Fish', '2003'], ['Black Panther', '2018'], ['Blood Simple', '1984'], ['Boyhood', '2014'],
  ['Bridesmaids', '2011'], ['The Bridge on the River Kwai', '1957'], ['Casino', '1995'],
  ['The Color Purple', '1985'], ['Contact', '1997'], ['The Crow', '1994'],
  ['The Curious Case of Benjamin Button', '2008'], ['The Deer Hunter', '1978'],
  ['The Descendants', '2011'], ['The Disaster Artist', '2017'], ['Doctor Sleep', '2019'],
  ['Drag Me to Hell', '2009'], ['Easy Rider', '1969'], ['Election', '1999'],
  ['Escape from New York', '1981'], ['Fantastic Mr. Fox', '2009'], ['Field of Dreams', '1989'],
  ['The Fighter', '2010'], ['Finding Nemo', '2003'], ['The Firm', '1993'],
  ['The Founder', '2016'], ['Frozen', '2013'], ['The Goonies', '1985'],
  ['Gran Torino', '2008'], ['The Green Mile', '1999'], ['Grease', '1978'],
  ['The Green Knight', '2021'], ['The Greatest Showman', '2017'], ['Hairspray', '2007'],
  ['The Hangover', '2009'], ['The Haunting', '1963'], ['The Help', '2011'],
  ['Hidden Figures', '2016'], ['The Hobbit: An Unexpected Journey', '2012'],
  ['Hocus Pocus', '1993'], ['Hustlers', '2019'], ['The Illusionist', '2006'],
  ['In Bruges', '2008'], ['Independence Day', '1996'], ['The Incredibles', '2004'],
  ['The Insider', '1999'], ['It Follows', '2014'], ['Jackass: The Movie', '2002'],
  ['Jerry Maguire', '1996'], ['John Wick', '2014'], ['The Jungle Book', '1967'],
  ['The Karate Kid', '1984'], ['The Kids Are All Right', '2010'], ['King Richard', '2021'],
  ['The Last Duel', '2021'], ['The Last of the Mohicans', '1992'], ['The Lion King', '1994'],
  ['The Little Mermaid', '1989'], ['The Lobster', '2015'], ['The Long Goodbye', '1973'],
  ['The Lost Boys', '1987'], ['The Martian', '2015'], ['The Mask', '1994'],
  ['Master and Commander: The Far Side of the World', '2003'], ['Me Before You', '2016'],
  ['Meet the Parents', '2000'], ['Men in Black', '1997'], ['The Menu', '2022'],
  ['The Muppet Movie', '1979'], ['Mystic River', '2003'], ['National Treasure', '2004'],
  ['The Northman', '2022'], ['The Number 23', '2007'],
  ['The Odd Couple', '1968'], ['Office Space', '1999'], ['The Old Guard', '2020'],
  ['The Other Guys', '2010'], ['The Patriot', '2000'], ['The Post', '2017'],
  ['The Proposal', '2009'], ['The Pursuit of Happyness', '2006'], ['The Quick and the Dead', '1995'],
  ['The Rock', '1996'], ['The Rocketeer', '1991'], ['The Room', '2003'],
  ['The Rookie', '2002'], ['The Sandlot', '1993'], ['The Score', '2001'],
  ['The Sea of Trees', '2015'], ['The Shape of Water', '2017'], ['The Skeleton Key', '2005'],
  ['The Smashing Machine', '2026'], ['The Spectacular Now', '2013'], ['The Spiderwick Chronicles', '2008'],
  ['The Talented Mr. Ripley', '1999'], ['The Town', '2010'], ['The Transporter', '2002'],
  ['The Trial of the Chicago 7', '2020'], ['The Usual Suspects', '1995'], ['The Verdict', '1982'],
  ['The Virgin Suicides', '1999'], ['The Visitor', '2007'], ['The Waterboy', '1998'],
  ['The Way Back', '2010'], ['The Wrestler', '2008'],
  ['The Wrong Man', '1956'], ['The Young Victoria', '2009'], ['Thelma', '2017'],
  ['True Grit', '2010'], ['Twister', '1996'], ['Up', '2009'], ['War Dogs', '2016'],
  ['War of the Worlds', '2005'], ['We’re the Millers', '2013'], ['When Harry Met Sally...', '1989'],
  ['Where the Wild Things Are', '2009'], ['Who Framed Roger Rabbit', '1988'], ['Wind River', '2017'],
  ['The Woman in Black', '2012'], ['Wonder Woman', '2017'], ['World War Z', '2013'], ['Zombieland', '2009']
);

// More recognizable titles make the three-result suggestion menu useful for a
// wider mix of players. These are only search options; release years are not
// shown in the UI.
movieIndex.push(
  ['All About Eve', '1950'], ['The Apartment', '1960'], ['Barton Fink', '1991'],
  ['The Banshees of Inisherin', '2022'], ['The Black Phone', '2021'], ['The Boy and the Heron', '2023'],
  ['The Break-Up', '2006'], ['The Color of Money', '1986'], ['The Commitments', '1991'],
  ['The Death of Stalin', '2017'], ['The Fall', '2006'], ['The Fabelmans', '2022'],
  ['The Favourite', '2018'], ['The Fog', '1980'], ['The Holdovers', '2023'],
  ['The Iron Claw', '2023'], ['The Girl with the Dragon Tattoo', '2011'], ['The Lives of Others', '2006'],
  ['The Mitchells vs. the Machines', '2021'], ['The Night of the Hunter', '1955'], ['The Raid', '2011'],
  ['The Red Turtle', '2016'], ['The Spanish Prisoner', '1997'], ['The Station Agent', '2003'],
  ['The Wind Rises', '2013'], ['The Zone of Interest', '2023'], ['Spirited Away', '2001'],
  ['The World Is Not Enough', '1999'], ['Your Name.', '2016']
);

movieIndex.push(
  ['8½', '1963'], ['The Age of Innocence', '1993'], ['The Artist', '2011'],
  ['The Band Wagon', '1953'], ['The Big Sick', '2017'], ['Black Narcissus', '1947'],
  ['The Black Stallion', '1979'], ['City of God', '2002'], ['The Cotton Club', '1984'],
  ['The Day of the Jackal', '1973'], ['Dog Day Afternoon', '1975'], ['The English Patient', '1996'],
  ['The Fisher King', '1991'], ['The Great Escape', '1963'], ['Green Book', '2018'],
  ['The Informant!', '2009'], ['The Italian Job', '1969'], ['The King and I', '1956'],
  ['The Last Detail', '1973'], ['The Last Picture Show', '1971'], ['The Life Aquatic with Steve Zissou', '2004'],
  ['The Manchurian Candidate', '1962'], ['The Master', '2012'], ['The Motorcycle Diaries', '2004'],
  ['The Naked Gun', '1988'], ['The Outlaw Josey Wales', '1976'], ['The Paper Chase', '1973'],
  ['The Philadelphia Story', '1940'], ['The Player', '1992'], ['The Remains of the Day', '1993']
);

// A fresh group of popular classics, family films, and seasonal favourites.
movieIndex.push(
  ['A Christmas Story', '1983'], ['A League of Their Own', '1992'], ['A Nightmare Before Christmas', '1993'],
  ['Avatar', '2009'], ['Bambi', '1942'], ['Big Hero 6', '2014'], ['Billy Elliot', '2000'],
  ['The Birdcage', '1996'], ['The Blind Side', '2009'], ['The Bodyguard', '1992'], ['The Bone Collector', '1999'],
  ['Braveheart', '1995'], ['The Chronicles of Narnia: The Lion, the Witch and the Wardrobe', '2005'],
  ['Cinderella', '1950'], ['Coco', '2017'], ['The Count of Monte Cristo', '2002'], ['The Dark Crystal', '1982'],
  ['The Fault in Our Stars', '2014'], ['The Fifth Element', '1997'], ['The Flintstones', '1994'], ['The Fox and the Hound', '1981'],
  ['Free Guy', '2021'], ['The Game Plan', '2007'], ['The General', '1926'], ['The Girl on the Train', '2016'],
  ['Godzilla', '1954'], ['The Good, the Bad and the Ugly', '1966'], ['The Greatest Show on Earth', '1952'],
  ['Harry Potter and the Sorcerer’s Stone', '2001'], ['Harry Potter and the Chamber of Secrets', '2002'],
  ['The Hunchback of Notre Dame', '1996'], ['The Impossible', '2012'], ['The Incredibles 2', '2018'],
  ['The Invisible Man', '2020'], ['The Iron Lady', '2011'], ['It’s a Wonderful Life', '1946'],
  ['James and the Giant Peach', '1996'], ['Jumanji', '1995'], ['The Little Prince', '2015'], ['The Little Rascals', '1994'],
  ['The Lord of the Rings: The Fellowship of the Ring', '2001'], ['The Lord of the Rings: The Two Towers', '2002'],
  ['The Lord of the Rings: The Return of the King', '2003'], ['The Lost City', '2022'], ['The Love Bug', '1968'],
  ['Mamma Mia!', '2008'], ['The Maze Runner', '2014'], ['The Meg', '2018'], ['Moana', '2016'],
  ['The Mummy', '1999'], ['The NeverEnding Story', '1984'], ['The Notebook', '2004'], ['Now You See Me', '2013'],
  ['The Nutcracker and the Four Realms', '2018'], ['The Parent Trap', '1961'], ['Peter Pan', '1953'],
  ['The Polar Express', '2004'], ['The Princess Diaries', '2001'], ['The Princess and the Frog', '2009'],
  ['The Pursuit of Happyness', '2006'], ['The Rocky Horror Picture Show', '1975'], ['The Santa Clause 2', '2002'],
  ['The Secret Garden', '1993'], ['The Sound of Music', '1965'], ['The SpongeBob SquarePants Movie', '2004'],
  ['The Tale of Princess Kaguya', '2013'], ['The Theory of Everything', '2014'], ['The Three Musketeers', '1993'],
  ['The Time Traveler’s Wife', '2009'], ['The Treasure Planet', '2002'], ['The Wedding Singer', '1998'],
  ['The Woman King', '2022'], ['The Year Without a Santa Claus', '1974'], ['To All the Boys I’ve Loved Before', '2018'],
  ['Trolls', '2016'], ['Willy Wonka & the Chocolate Factory', '1971'], ['Wonka', '2023'], ['Zootopia', '2016']
);

const indexedMovieTitles = new Map();
[...movieIndex, ...puzzleAnswerIndex].forEach(([title, year]) => {
  const key = normalize(title);
  if (!indexedMovieTitles.has(key)) indexedMovieTitles.set(key, [title, year]);
});
const searchableMovieIndex = [...indexedMovieTitles.values()];

let guesses = 0;
let complete = false;
const $ = (selector) => document.querySelector(selector);
const input = $('#guessInput');
const feedback = $('#feedback');
const frame = $('#filmFrame');
const analyticsIdKey = 'blrrdle-anonymous-player-id';
const statsKey = 'frame-by-frame-player-stats';
let playerStats = { wins: 0, plays: 0, streak: 0, lastDailyWin: null };
try { playerStats = { ...playerStats, ...JSON.parse(localStorage.getItem(statsKey)) }; } catch { /* first visit or private browsing */ }

function currentDayKey() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const day = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${day.year}-${day.month}-${day.day}`;
}

function easternOffsetMinutes(date) {
  const token = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', timeZoneName: 'longOffset',
  }).formatToParts(date).find(({ type }) => type === 'timeZoneName')?.value ?? 'GMT-0';
  const match = token.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!match) return 0;
  return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] || 0));
}

function nextEasternMidnight() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  let timestamp = Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day) + 1);
  // Resolve the target local midnight back to UTC; repeat once to handle offsets.
  timestamp = Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day) + 1) - easternOffsetMinutes(new Date(timestamp)) * 60000;
  return timestamp;
}

function updateNextPuzzleTimer() {
  const timer = $('#nextPuzzleTimer');
  if (!timer) return;
  const remaining = Math.max(0, nextEasternMidnight() - Date.now());
  const totalSeconds = Math.floor(remaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  timer.textContent = [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
  if (remaining === 0) window.setTimeout(() => location.reload(), 1200);
}

function dayDistance(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

function savePlayerStats() {
  try { localStorage.setItem(statsKey, JSON.stringify(playerStats)); } catch { /* stats remain available this round */ }
}

function clearMissedDailyStreak() {
  const todayKey = currentDayKey();
  // Legacy saved stats did not record a date, so they cannot establish a
  // consecutive streak. Clear them rather than carrying an unreliable count.
  if (playerStats.streak && (!playerStats.lastDailyWin || dayDistance(playerStats.lastDailyWin, todayKey) > 1)) {
    playerStats = { ...playerStats, streak: 0 };
    savePlayerStats();
  }
}

clearMissedDailyStreak();

function analyticsPlayerId() {
  try {
    let id = localStorage.getItem(analyticsIdKey);
    if (!id) {
      id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(analyticsIdKey, id);
    }
    return id;
  } catch {
    return null;
  }
}

$('#puzzleNumber').textContent = `#${puzzle.number}`;

async function requestPuzzle(action, value, extra = {}) {
  const response = await fetch(dailyPuzzleEndpoint, {
    method: action ? 'POST' : 'GET',
    headers: action ? { 'Content-Type': 'application/json' } : undefined,
    body: action ? JSON.stringify({ action, value, puzzleNumber: selectedArchivePuzzle, ...extra }) : undefined,
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Unable to load today’s puzzle.');
  return payload;
}

async function loadLivePuzzle() {
  try {
    const todayResponse = await fetch(dailyPuzzleEndpoint);
    const todayPuzzle = await todayResponse.json();
    if (!todayResponse.ok) throw new Error(todayPuzzle.error || 'Unable to load today’s puzzle.');
    todayPuzzleNumber = String(todayPuzzle.number);

    let livePuzzle = todayPuzzle;
    if (selectedArchivePuzzle && String(selectedArchivePuzzle) !== todayPuzzleNumber) {
      const archiveResponse = await fetch(`${dailyPuzzleEndpoint}?puzzle=${selectedArchivePuzzle}`);
      livePuzzle = await archiveResponse.json();
      if (!archiveResponse.ok) throw new Error(livePuzzle.error || 'Unable to load puzzle.');
    }
    puzzle = { ...puzzle, number: String(livePuzzle.number), frames: [livePuzzle.frameUrl, '', ''] };
    usingLivePuzzle = true;
    $('#puzzleNumber').textContent = `#${puzzle.number}`;
    feedback.textContent = '';
  } catch {
    feedback.className = 'feedback failure';
    feedback.textContent = 'Today’s frame is unavailable. Please try again shortly.';
  }
  if (!usingLivePuzzle) document.querySelectorAll('.hint').forEach((hint) => { hint.disabled = true; });
}

function normalize(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function updateFrame() {
  frame.className = `film-frame reveal-${Math.min(guesses + 1, 3)}`;
  frame.style.backgroundImage = `url("${puzzle.frames[0]}")`;
  frame.style.backgroundPosition = guesses === 0 ? 'center' : guesses === 1 ? '45% center' : '55% center';
  $('#frameCount').textContent = Math.min(guesses + 1, 3);
  $('#frameStatus').textContent = guesses === 0 ? 'Look closely.' : guesses === 1 ? 'A little more to go on.' : 'Last look.';
  document.querySelectorAll('.attempt').forEach((attempt, index) => {
    attempt.classList.toggle('filled', index >= guesses);
    attempt.classList.toggle('used', index < guesses);
  });
}

function progressKey() {
  return `blrrdle-progress-${puzzle.number}`;
}

function saveProgress(won = null) {
  try {
    localStorage.setItem(progressKey(), JSON.stringify({ guesses, complete, won, title: puzzle.title }));
  } catch { /* progress remains available this visit */ }
}

function restoreProgress() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(progressKey())); } catch {
    try { localStorage.removeItem(progressKey()); } catch { /* nothing to restore */ }
    return;
  }
  if (!saved || !Number.isInteger(saved.guesses) || saved.guesses < 0 || saved.guesses > 3) return;

  guesses = saved.guesses;
  complete = saved.complete === true;
  if (!complete) {
    if (guesses > 0) feedback.textContent = `Your previous guess is saved. Here’s frame ${Math.min(guesses + 1, 3)}.`;
    return;
  }

  input.disabled = true;
  $('#guessForm button').disabled = true;
  if (saved.title) puzzle.title = String(saved.title);
  feedback.className = `feedback ${saved.won ? 'success' : 'failure'}`;
  feedback.textContent = 'This puzzle is already complete.';
  if (String(puzzle.number) === todayPuzzleNumber) window.setTimeout(showResult, 0);
}

function finish(won) {
  complete = true;
  saveProgress(won);
  try { localStorage.setItem(`blrrdle-complete-${puzzle.number}`, 'true'); } catch { /* progress remains available this visit */ }
  input.disabled = true;
  $('#guessForm button').disabled = true;
  hideSuggestions();
  $('#frameStatus').textContent = won ? 'That’s it.' : 'Tomorrow brings another frame.';
  feedback.className = `feedback ${won ? 'success' : 'failure'}`;
  if (won || puzzle.title) {
    const title = document.createElement('em');
    title.textContent = String(puzzle.title ?? '');
    feedback.replaceChildren(
      document.createTextNode(won ? 'Correct — ' : 'Today’s film was '),
      title,
      document.createTextNode(won ? ' is today’s film.' : '.'),
    );
  } else {
    feedback.textContent = 'No luck today. A fresh puzzle arrives tomorrow.';
  }
  const isCurrentDailyPuzzle = String(puzzle.number) === todayPuzzleNumber;
  if (won) {
    playerStats = { ...playerStats, wins: playerStats.wins + 1, plays: playerStats.plays + 1 };
    if (isCurrentDailyPuzzle) {
      const todayKey = currentDayKey();
      const consecutive = playerStats.lastDailyWin && dayDistance(playerStats.lastDailyWin, todayKey) === 1;
      playerStats = {
        ...playerStats,
        streak: playerStats.lastDailyWin === todayKey ? playerStats.streak : (consecutive ? playerStats.streak + 1 : 1),
        lastDailyWin: todayKey,
      };
    }
    savePlayerStats();
    const firstGuess = guesses === 0;
    $('#winToast').classList.toggle('first-guess', firstGuess);
    $('#winToast').hidden = false;
    if (firstGuess) {
      triggerFirstGuessCelebration();
      playFirstGuessSound();
    } else {
      playWinSound();
    }
    window.setTimeout(() => { $('#winToast').hidden = true; showResult(); }, 2000);
  } else {
    playerStats = { ...playerStats, plays: playerStats.plays + 1 };
    // An archived miss must never erase a current-day streak.
    if (isCurrentDailyPuzzle) playerStats = { ...playerStats, streak: 0, lastDailyWin: null };
    savePlayerStats();
    $('#lossToastText').textContent = puzzle.title ? `The answer: ${puzzle.title}` : 'Out of guesses.';
    $('#lossToast').hidden = false;
    window.setTimeout(() => { $('#lossToast').hidden = true; showResult(); }, 2000);
  }
}

let feedbackAudioContext;

function getFeedbackAudioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  if (!feedbackAudioContext || feedbackAudioContext.state === 'closed') feedbackAudioContext = new AudioContext();
  if (feedbackAudioContext.state === 'suspended') feedbackAudioContext.resume().catch(() => {});
  return feedbackAudioContext;
}

function playWinSound() {
  const context = getFeedbackAudioContext();
  if (!context) return;
  const scheduleClicks = () => {
    const now = context.currentTime + .03;
    [0, .16, .32, .52, .72].forEach((offset, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(1180 + index * 95, now + offset);
      oscillator.frequency.exponentialRampToValueAtTime(430 + index * 40, now + offset + .09);
      gain.gain.setValueAtTime(.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(.3, now + offset + .006);
      gain.gain.exponentialRampToValueAtTime(.0001, now + offset + .13);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now + offset); oscillator.stop(now + offset + .14);
    });
  };
  if (context.state === 'suspended') context.resume().then(scheduleClicks).catch(() => {});
  else scheduleClicks();
}

function playFirstGuessSound() {
  const context = getFeedbackAudioContext();
  if (!context) return;
  const scheduleFanfare = () => {
    const now = context.currentTime + .02;
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = index === 3 ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(frequency, now + index * .11);
      gain.gain.setValueAtTime(.0001, now + index * .11);
      gain.gain.exponentialRampToValueAtTime(index === 3 ? .2 : .12, now + index * .11 + .018);
      gain.gain.exponentialRampToValueAtTime(.0001, now + index * .11 + .34);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now + index * .11); oscillator.stop(now + index * .11 + .36);
    });
  };
  if (context.state === 'suspended') context.resume().then(scheduleFanfare).catch(() => {});
  else scheduleFanfare();
}

function playMissSound() {
  const context = getFeedbackAudioContext();
  if (!context) return;
  const scheduleHum = () => {
    const now = context.currentTime + .01;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(118, now);
    oscillator.frequency.exponentialRampToValueAtTime(72, now + .22);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(330, now);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.055, now + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .27);
    oscillator.connect(filter).connect(gain).connect(context.destination);
    oscillator.start(now); oscillator.stop(now + .29);
  };
  if (context.state === 'suspended') context.resume().then(scheduleHum).catch(() => {});
  else scheduleHum();
}

function showResult() {
  $('#resultEyebrow').textContent = complete && guesses === 3 ? 'Final frame' : 'Picture perfect';
  $('#resultTitle').textContent = complete && guesses === 3 ? 'The answer was.' : 'You got it.';
  $('#resultFilm').textContent = `${puzzle.title} · ${Math.min(guesses + 1, 3)}/3`;
  $('#streakValue').textContent = playerStats.streak;
  $('#winRateValue').textContent = `${Math.round((playerStats.wins / playerStats.plays) * 100)}%`;
  $('#resultDialog').showModal();
  updateGlobalScore();
}

async function updateGlobalScore() {
  if (!usingLivePuzzle) return;
  try {
    const result = await requestPuzzle('stats', null, { puzzleNumber: puzzle.number });
    const winnerCounts = [1, 2, 3].map((guess) => Number(result.guesses?.[guess - 1]) || 0);
    // The server counts distinct anonymous players who made at least one guess,
    // so this includes winners and players who used all three guesses.
    const totalPlays = Number(result.totalPlays) || 0;
    const highest = Math.max(1, ...winnerCounts);
    winnerCounts.forEach((count, index) => {
      $(`#guessBar${index + 1}`).style.setProperty('--bar', `${Math.round((count / highest) * 100)}%`);
      $(`#guessCount${index + 1}`).textContent = count;
    });
    $('#globalScoreMeta').textContent = `${totalPlays} recorded plays`;
    $('#scoreBars').setAttribute('aria-label', `Daily results: ${winnerCounts[0]} wins in one guess, ${winnerCounts[1]} wins in two guesses, ${winnerCounts[2]} wins in three guesses, and ${totalPlays} total plays after at least one guess, including losses.`);
  } catch {
    $('#globalScoreMeta').textContent = 'Results unavailable';
  }
}

function hideSuggestions() {
  const list = $('#suggestions');
  list.hidden = true;
  list.replaceChildren();
}

async function submitGuess(value) {
  if (complete || !value.trim()) return;
  let correct = normalize(value) === normalize(puzzle.title);
  try {
    if (usingLivePuzzle) {
      const result = await requestPuzzle('guess', value, { attempt: guesses + 1, playerId: analyticsPlayerId() });
      correct = result.correct;
      if (result.title) puzzle.title = result.title;
      else if (result.correct) puzzle.title = value.trim();
    }
  } catch {
    feedback.className = 'feedback failure';
    feedback.textContent = 'Could not check that guess. Please try again.';
    return;
  }
  if (correct) {
    finish(true);
    return;
  }
  playMissSound();
  triggerMissGlitch();
  guesses += 1;
  saveProgress();
  input.value = '';
  hideSuggestions();
  if (guesses === 3) {
    finish(false);
  } else {
    feedback.className = 'feedback';
    feedback.textContent = `Not quite. Here’s frame ${guesses + 1}.`;
    updateFrame();
    input.focus();
  }
}

function triggerMissGlitch() {
  const flash = $('#glitchFlash');
  flash.classList.remove('active');
  void flash.offsetWidth;
  flash.classList.add('active');
  window.setTimeout(() => flash.classList.remove('active'), 420);
}

function triggerFirstGuessCelebration() {
  const flash = $('#rainbowFlash');
  flash.classList.remove('active');
  void flash.offsetWidth;
  flash.classList.add('active');
  window.setTimeout(() => flash.classList.remove('active'), 920);
}

function showSuggestions(query) {
  const list = $('#suggestions');
  const cleanedQuery = query.trim().toLowerCase();
  const matches = searchableMovieIndex
    .filter(([title]) => title.toLowerCase().includes(cleanedQuery))
    .sort(([firstTitle], [secondTitle]) => {
      const first = firstTitle.toLowerCase();
      const second = secondTitle.toLowerCase();
      const firstRank = first === cleanedQuery ? 0 : first.startsWith(cleanedQuery) ? 1 : 2;
      const secondRank = second === cleanedQuery ? 0 : second.startsWith(cleanedQuery) ? 1 : 2;
      return firstRank - secondRank || firstTitle.localeCompare(secondTitle);
    })
    .slice(0, 3);
  if (!cleanedQuery || !matches.length || complete) return hideSuggestions();
  list.replaceChildren(...matches.map(([title]) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.addEventListener('click', () => {
      getFeedbackAudioContext();
      submitGuess(title);
    });
    item.append(button);
    return item;
  }));
  list.hidden = false;
}

$('#guessForm').addEventListener('submit', (event) => {
  event.preventDefault();
  getFeedbackAudioContext();
  submitGuess(input.value);
});

input.addEventListener('input', () => showSuggestions(input.value));
input.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') hideSuggestions();
});

function lockHints(chosenHint) {
  document.querySelectorAll('.hint').forEach((hint) => {
    hint.disabled = true;
    hint.classList.toggle('chosen', hint === chosenHint);
  });
}

function saveHint(type, value) {
  try { localStorage.setItem(`blrrdle-hint-${puzzle.number}`, JSON.stringify({ type, value })); } catch { /* private browsing: value remains visible this visit */ }
}

async function revealHint(type, button, valueElement) {
  if (!usingLivePuzzle) {
    feedback.className = 'feedback failure';
    feedback.textContent = 'Hints are unavailable until today\'s frame has loaded.';
    return;
  }
  try {
    const result = await requestPuzzle('hint', type);
    const value = result?.value;
    if (value === undefined || value === null || value === '') throw new Error('Missing hint value');
    puzzle[type] = String(value);
    valueElement.textContent = puzzle[type];
    lockHints(button);
    saveHint(type, puzzle[type]);
  } catch {
    feedback.className = 'feedback failure';
    feedback.textContent = 'That hint could not be loaded. Please try again.';
  }
}

$('#yearHint').addEventListener('click', (event) => revealHint('year', event.currentTarget, $('#yearValue')));
$('#genreHint').addEventListener('click', (event) => revealHint('genre', event.currentTarget, $('#genreValue')));

function restoreHint() {
  let savedHint;
  const storageKey = `blrrdle-hint-${puzzle.number}`;
  try { savedHint = JSON.parse(localStorage.getItem(storageKey)); } catch {
    try { localStorage.removeItem(storageKey); } catch { /* nothing to restore */ }
    return;
  }
  if (!savedHint || !['year', 'genre'].includes(savedHint.type) || !savedHint.value) return;
  puzzle[savedHint.type] = String(savedHint.value);
  const valueElement = savedHint.type === 'year' ? $('#yearValue') : $('#genreValue');
  const button = savedHint.type === 'year' ? $('#yearHint') : $('#genreHint');
  valueElement.textContent = puzzle[savedHint.type];
  lockHints(button);
}

$('#helpButton').addEventListener('click', () => $('#helpDialog').showModal());
$('#closeHelp').addEventListener('click', () => $('#helpDialog').close());
$('#startButton').addEventListener('click', () => { $('#helpDialog').close(); input.focus(); });
async function renderArchive() {
  const list = $('#archiveList');
  list.innerHTML = '<li class="archive-empty">Loading past puzzles…</li>';
  try {
    const archive = await requestPuzzle('archive');
    const puzzles = archive.puzzles ?? [];
    if (!puzzles.length) {
      list.innerHTML = '<li class="archive-empty">No past puzzles yet. Come back tomorrow.</li>';
      return;
    }
    list.replaceChildren(...puzzles.map((archivePuzzle) => {
    const item = document.createElement('li');
    const done = localStorage.getItem(`blrrdle-complete-${archivePuzzle.puzzle_number}`) === 'true';
    const isToday = String(archivePuzzle.puzzle_number) === todayPuzzleNumber;
    const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${archivePuzzle.puzzle_date}T00:00:00Z`));
    const number = document.createElement('span');
    number.textContent = '#' + String(archivePuzzle.puzzle_number);
    const label = document.createElement('em');
    label.textContent = date + (done ? ' · Completed' : '');
    item.append(number, label);
    if (isToday || !done) {
      const play = document.createElement('button');
      play.type = 'button';
      play.textContent = isToday ? 'Today' : 'Play';
      play.addEventListener('click', () => {
        try {
          if (isToday) sessionStorage.removeItem('blrrdle-open-archive-puzzle');
          else sessionStorage.setItem('blrrdle-open-archive-puzzle', String(archivePuzzle.puzzle_number));
        } catch { /* session storage is optional */ }
        location.assign(location.pathname);
      });
      item.append(play);
    }
    return item;
    }));
  } catch {
    list.innerHTML = '<li class="archive-empty">The archive is temporarily unavailable.</li>';
  }
}
$('#archiveButton').addEventListener('click', () => { $('#archiveDialog').showModal(); renderArchive(); });
$('#closeArchive').addEventListener('click', () => $('#archiveDialog').close());
async function shareResult() {
  const text = `Blrrdle ${puzzle.number}: ${Math.min(guesses + 1, 3)}/3 ✦\nhttps://blrrdle.com`;
  try { await navigator.clipboard.writeText(text); return 'Copied'; } catch { return 'Copy unavailable'; }
}
$('#resultShare').addEventListener('click', async (event) => {
  event.currentTarget.textContent = await shareResult();
});
$('#closeResult').addEventListener('click', () => $('#resultDialog').close());

async function initialiseGame() {
  feedback.textContent = 'Loading today’s frame…';
  await loadLivePuzzle();
  restoreProgress();
  updateFrame();
  restoreHint();
  updateNextPuzzleTimer();
  window.setInterval(updateNextPuzzleTimer, 1000);
}

initialiseGame();
