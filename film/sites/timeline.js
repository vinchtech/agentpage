// Every moment both the picture and the sound need, in seconds. 120 beats a minute, so half a second is one beat.
export const LENGTH = 126.5;

export const T = {
  design: 2.5,
  elatage: 5.5, restaurants: 7, window: 8.5, pancakes: 11.5, stack: 12.5, noMenu: 14.5, whole: 15.5, ramen: 10, harry: 10.75,
  shippibility: 17.75, products: 19.25, list: 22, alike: 23, own: 24.75, pirates: 26, techno: 28.5, looks: 29.75,
  manolea: 33.25, people: 34.75, anybody: 37.75, prove: 40.75,
  derivite: 45.25, jobs: 46.75, one: 49.5, verified: 53.5, from: 55,
  popup: 59.25, shop: 60.75, wallpaper: 63.5, keeps: 66,
  games: 70.25, studio: 72, feels: 74.5, really: 77, click: 78.25,
  peperbus: 81.75, column: 83.25, under: 86.5, going: 88,
  then: 92, wall: 93.5, shame: 95.25, deleted: 98.5, missing: 101, six: 104, comma: 108,
  eight: 111, template: 113, look: 115, facts: 116.75, end: 119.25, yours: 120.75, install: 123.5,
};
/** When the camera leaves for each of the eight sites. It needs a second. */
export const FLY = [4.5, 17, 32.5, 44.5, 58.5, 69.5, 81, 92.5];
export const OUT = 110;
/** When each homepage lands on the wall, and the middle after them. */
export const LAND = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
export const PAPERS = [61, 64, 64.5, 65];
export const BONKS = [78.75, 79.25, 79.75, 80, 80.25, 80.5];
export const FIXES = [105, 105.5, 106, 106.5, 107, 107.5];
export const CLAIMS = [37.75, 38.25, 38.75, 39.25, 39.75, 40, 40.25];
export const CLAIM = "I make beautiful websites.";

const INSTALL = "npm install pagebyagent";
export const typing = { install: { at: T.install, every: 0.05, text: INSTALL } };
export const typedAt = ({ at, every, text }, t) => text.slice(0, Math.max(0, Math.min(text.length, Math.floor((t - at) / every) + 1)));

export const CAPTIONS = [
  [0, "Here are eight websites"],
  [T.design, "where your agent designs the page."],
  [T.elatage, "Elatage."],
  [T.restaurants, "Restaurants in Amsterdam,"],
  [T.window, "and every one dresses its own window."],
  [T.pancakes, "Pancakes?"],
  [T.stack, "The menu is a stack."],
  [T.noMenu, "No menu?"],
  [T.whole, "Then that’s the whole page."],
  [T.shippibility, "Shippibility."],
  [T.products, "More than twelve hundred indie products."],
  [T.list, "In a list"],
  [T.alike, "they all look the same."],
  [T.own, "On its own page, a pirate kit looks like pirates."],
  [T.techno, "And a techno machine"],
  [T.looks, "looks like techno."],
  [T.manolea, "Manolea."],
  [T.people, "People who master AI, for hire."],
  [T.anybody, "Anybody can say they make beautiful websites."],
  [T.prove, "Here, the page has to prove it."],
  [T.derivite, "Derivite."],
  [T.jobs, "Jobs, without application forms."],
  [T.one, "Your agent makes one page, for this one job."],
  [T.verified, "And “verified”?"],
  [T.from, "That comes from the site, so you can’t just type it."],
  [T.popup, "Mijn Pop-up."],
  [T.shop, "Your own little shop, in your own style."],
  [T.wallpaper, "You pick the wallpaper."],
  [T.keeps, "The site keeps the price, and the pay button."],
  [T.games, "Games AI Made."],
  [T.studio, "Games no studio would make."],
  [T.feels, "So the page feels like the game"],
  [T.really, "and the play button really plays."],
  [T.peperbus, "Peperbus."],
  [T.column, "Art exhibitions, on an advertising column."],
  [T.under, "Under the poster"],
  [T.going, "the exhibition just keeps going."],
  [T.then, "And then."],
  [T.wall, "I Didn’t Ask For This."],
  [T.shame, "A wall of shame, for AI agents."],
  [T.deleted, "This one deleted a failing test."],
  [T.missing, "So it had to design the missing poster."],
  [T.six, "This one fixed the same bug, six times."],
  [T.comma, "It was a comma."],
  [T.eight, "Eight websites."],
  [T.template, "Not one template."],
  [T.look, "You own the look."],
  [T.facts, "The site keeps the facts."],
  [T.end - 0.3, ""],
];
