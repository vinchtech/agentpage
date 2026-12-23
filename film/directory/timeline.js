// Every moment both the picture and the sound need, in seconds. 120 beats a minute, so half a second is one beat.
export const LENGTH = 154.5;

export const T = {
  town: 2.5, nonna: 5, form: 7.75, name: 10.25, address: 11.25, menu: 12.5, pictures: 14, template: 15.5, nice: 19.5,
  neighbours: 20.75, sushi: 23.25, same1: 24.5, steak: 26, same2: 27.25, soup: 28.75, same3: 31.25, withSoup: 32.75,
  standOut: 34.25, dont: 37.25, colour: 38.5, mess: 40.75, boring: 43.5,
  butNow: 49, agentPages: 50.5, throwOut: 52.5, keep: 55, booking: 57.75, report: 59, theirs: 60.5,
  chat: 63, send: 66.75, html: 70.75, css: 72.5, zoom: 75, tickets: 76, shout: 78.5, noBox: 81.75,
  quiet: 84.5, steakhouse: 89, loud: 90, soupPage: 92.5, design: 96.75,
  wait: 100.5, strangers: 102, checked: 105.5, script: 108.25, refused1: 110.5, login: 111.75, refused2: 113.5, hide: 114.75, refused3: 117.5, why: 119, fix: 120.75, passed: 122,
  model: 123.5, guidelines: 127, fine: 129.5, poison: 132, not: 135,
  same: 137, nobody: 140, people: 142.75, end: 148, last: 149.5, install: 151,
};

export const NAME = "Da Rosa", ADDRESS = "Pizzakade 12, Amsterdam";
export const MENU = [["Margherita", 9], ["Diavola", 12], ["Bufala", 14]];
export const CHAT = "We’re Da Rosa. Wood oven since 1984. Nonna shouts every order across the kitchen. Make it feel like that.";
export const typing = {
  name: { at: T.name + 0.1, every: 0.07, text: NAME },
  address: { at: T.address + 0.1, every: 0.045, text: ADDRESS },
  menu0: { at: T.menu, every: 0.04, text: MENU[0][0] },
  menu1: { at: T.menu + 0.45, every: 0.04, text: MENU[1][0] },
  menu2: { at: T.menu + 0.9, every: 0.04, text: MENU[2][0] },
  chat: { at: T.chat + 0.25, every: 0.028, text: CHAT },
  install: { at: T.install, every: 0.05, text: "npm install pagebyagent" },
};
export const typedAt = ({ at, every, text }, t) => text.slice(0, Math.max(0, Math.min(text.length, Math.floor((t - at) / every) + 1)));

/** When each piece of the form lands in the template: two pictures, name, address, three dishes. The button follows. */
export const LAND = [1, 1.25, 1.75, 2.25, 2.75, 3, 3.25].map((s) => T.template + s);
/** When each piece of the template falls away. Only the button stays. */
export const FALL = [0.5, 0.625, 0.75, 0.875, 1, 1.125, 1.25].map((s) => T.throwOut + s);
export const SHOUTS = [[T.nonna + 1.25, "Due Margherite!"], [T.nonna + 1.75, "Una Diavola!"], [T.nonna + 2.25, "Subito!"], [T.shout + 0.5, "Due Margherite!"], [T.shout + 1.25, "Una Diavola!"], [T.shout + 2, "Tre Bufale!"]];
export const flipAt = (i) => T.same + 0.25 + i * 0.25;

export const CAPTIONS = [
  [0, "Say you run a restaurant directory."],
  [T.town, "No two places in town are the same."],
  [T.nonna, "At Da Rosa, Nonna shouts every order."],
  [T.form + 0.25, "And you give them all the same form."],
  [T.name, "Name."],
  [T.address, "Address."],
  [T.menu, "A few things from the menu."],
  [T.pictures, "A couple of pictures."],
  [T.template, "Your template neatly puts everything in its place."],
  [T.nice, "Nice."],
  [T.neighbours, "And then you look at the rest of your directory."],
  [T.sushi, "The sushi place."],
  [T.same1, "Same page."],
  [T.steak, "The steakhouse."],
  [T.same2, "Same page."],
  [T.soup, "The place that only does soup."],
  [T.same3, "Same page."],
  [T.withSoup, "With soup."],
  [T.standOut, "So, how does anyone stand out?"],
  [T.dont, "They don’t."],
  [T.colour, "You can let them pick a colour."],
  [T.mess, "But you gave everybody the same template."],
  [T.boring, "And your whole directory became one big, boring mess."],
  [T.butNow, "But now", true],
  [T.agentPages, "there are agent pages.", true],
  [T.throwOut, "So you throw out your template."],
  [T.keep, "You only keep what has to be yours."],
  [T.booking, "The booking button."],
  [T.report, "The report button."],
  [T.theirs, "The rest is up to them."],
  [T.chat, "Da Rosa tells its own agent what the place is really like."],
  [T.send, "And the agent builds the page, from nothing, on your site."],
  [T.html, "Its own HTML."],
  [T.css, "Its own CSS."],
  [T.tickets, "The menu is a row of order tickets,"],
  [T.shout, "because at Da Rosa, Nonna shouts the orders."],
  [T.noBox, "Your form never had a box for that."],
  [T.quiet + 0.25, "The sushi place gets a page as quiet as its chef."],
  [T.steakhouse, "The steakhouse?"],
  [T.loud, "Not quiet."],
  [T.soupPage, "And the soup place finally gets to be about soup."],
  [T.design, "And you didn’t have to design a single one."],
  [T.wait, "But wait."],
  [T.strangers, "Strangers, writing code for your website?"],
  [T.checked, "That’s why every page gets checked first."],
  [T.script, "A script that steals logins?"],
  [T.refused1, "Refused."],
  [T.login, "A fake password form?"],
  [T.refused2, "Refused."],
  [T.hide, "A page that hides the report button?"],
  [T.refused3, "Refused."],
  [T.why, "And the agent hears exactly why, so it can fix it."],
  [T.model, "Then, you let a decision model read the page."],
  [T.guidelines, "Does it follow your community guidelines?"],
  [T.fine, "“Best pizza in town” is fine."],
  [T.poison, "“The sushi next door is poison”"],
  [T.not, "is not."],
  [T.same, "Your directory."],
  [T.same + 1.5, "Your rules."],
  [T.nobody, "And no two pages are the same."],
  [T.people, "So, if people get a page on your site,"],
  [T.people + 2.9, "let them make it their own."],
  [T.end, ""],
];
