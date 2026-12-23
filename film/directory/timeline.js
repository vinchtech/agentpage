// Every moment both the picture and the sound need, in seconds. 120 beats a minute, so half a second is one beat.
export const LENGTH = 134.5;

export const T = {
  street: 2.25, form: 4.75, name: 7, address: 8, menu: 9.25, pictures: 10.75, template: 12.25, nice: 16.25,
  neighbours: 17.5, sushi: 20, same1: 21.25, steak: 22.75, same2: 24, soup: 25.5, same3: 28, withSoup: 29.5,
  standOut: 31, dont: 34, colour: 35.25, mess: 37.5, boring: 40,
  butNow: 45.5, agentPages: 47, noTemplate: 49, chat: 51, send: 54.5, html: 56.75, css: 58.5, zoom: 61, tickets: 62, shout: 64.5, noBox: 67.75,
  quiet: 70.5, steakhouse: 75, loud: 76, soupPage: 78.5,
  wait: 83.5, strangers: 85, checked: 88.5, script: 91.25, refused1: 93.5, login: 94.75, refused2: 96.5, hide: 97.75, refused3: 100.5, why: 102, fix: 103.75, passed: 105,
  model: 106.5, guidelines: 110.5, fine: 113, poison: 115.5, not: 118.5,
  same: 120.5, nobody: 123.5, end: 128, last: 129.5, install: 131,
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

/** When each piece of the form lands in the template: two pictures, name, address, three dishes. */
export const LAND = [13.25, 13.5, 14, 14.5, 15, 15.25, 15.5];
/** When each piece of the template falls away. */
export const FALL = [49.5, 49.625, 49.75, 49.875, 50, 50.125, 50.25, 50.5];
export const SHOUTS = [[0.4, "Due Margherite!"], [1, "Una Diavola!"], [1.6, "Subito!"], [T.shout + 0.5, "Due Margherite!"], [T.shout + 1.25, "Una Diavola!"], [T.shout + 2, "Tre Bufale!"]];
export const flipAt = (i) => T.same + 0.25 + i * 0.25;

export const CAPTIONS = [
  [0, "Say you own a pizza restaurant."],
  [T.street + 0.25, "You want to be in the city’s restaurant directory."],
  [T.form + 0.25, "So, you fill in the form."],
  [T.name, "Name."],
  [T.address, "Address."],
  [T.menu, "A few things from the menu."],
  [T.pictures, "A couple of pictures."],
  [T.template, "And a template neatly puts everything in its place."],
  [T.nice, "Nice."],
  [T.neighbours, "And then you see the neighbours."],
  [T.sushi, "The sushi place."],
  [T.same1, "Same page."],
  [T.steak, "The steakhouse."],
  [T.same2, "Same page."],
  [T.soup, "The place that only does soup."],
  [T.same3, "Same page."],
  [T.withSoup, "With soup."],
  [T.standOut, "So, how do you stand out?"],
  [T.dont, "You don’t."],
  [T.colour, "You can pick a colour."],
  [T.mess, "Everybody used the same template."],
  [T.boring, "And the whole directory became one big, boring mess."],
  [T.butNow, "But now", true],
  [T.agentPages, "there are agent pages.", true],
  [T.noTemplate, "And there is no template."],
  [T.chat, "You tell your agent what your place is really like."],
  [T.send, "And it builds your page, from nothing."],
  [T.html, "Its own HTML."],
  [T.css, "Its own CSS."],
  [T.tickets, "The menu is a row of order tickets,"],
  [T.shout, "because at Da Rosa, Nonna shouts the orders."],
  [T.noBox, "No form has a box for that."],
  [T.quiet + 0.25, "The sushi place gets a page as quiet as its chef."],
  [T.steakhouse, "The steakhouse?"],
  [T.loud, "Not quiet."],
  [T.soupPage, "And the soup place finally gets to be about soup."],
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
  [T.model, "Then, the directory has a decision model read the page."],
  [T.guidelines, "Does it follow the community guidelines?"],
  [T.fine, "“Best pizza in town” is fine."],
  [T.poison, "“The sushi next door is poison”"],
  [T.not, "is not."],
  [T.same, "Same directory."],
  [T.same + 1.5, "Same rules."],
  [T.nobody, "And nobody looks like the neighbours."],
  [T.end, ""],
];
