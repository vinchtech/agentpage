// Every moment both the picture and the sound need, in seconds. 120 beats a minute, so half a second is one beat.
export const BEAT = 0.5;
export const LENGTH = 59.5;

export const T = {
  user: 6.5, hydration: 8, angle: 10.25, closed: 12.5,
  simplify: 13.5, bland: 17.75, order: 19.25,
  butNow: 21, chat: 24.5, send: 27.25, burst: 27.5, filled: 30.5,
  complex: 31.5, melody: 34, fun: 36, all: 37,
  pages: 38.5, template: 41, code: 43, refused: 46.5, fixed: 47.75, published: 48.25, zoom: 48.75,
  gallery: 49.5, end: 54.5,
};

/** When each box pops up in the first seconds, falls away, and flies back. Filled in by film.js order. */
export const POP = ["pizza", "oven", "heat", "droop", "clock", "map", "toppings", "melody", "blister", "swirl", "hydration", "flour", "moon", "cheese", "who", "angle", "shape", "title", "allergies", "size", "smoke", "note", "color", "basil", "ferment", "tip", "order", "close"];
export const popAt = (i) => (i < 8 ? -1 : 0.25 + (i - 8) * 0.14);

// What goes first when the form is made simple. Slow at first, then in a rush.
export const CUT = ["moon", "droop", "melody", "swirl", "blister", "map", "oven", "angle", "cheese", "note", "heat", "hydration", "flour", "color", "who", "clock", "ferment", "tip", "toppings", "smoke", "shape", "basil", "allergies", "size", "title", "pizza", "order", "close"];
export const cutAt = (i) => (i < 4 ? 14.25 + i * 0.5 : i < 8 ? 16 + (i - 4) * 0.125 : 16.5 + (i - 8) * 0.05);

export const CHAT = "Pizza like that place in Naples. Tom hates olives. The kids want pineapple.";
export const typing = {
  hydration: { at: T.hydration + 0.25, every: 0.125, text: "yes" },
  angle: { at: T.angle, every: 0.09, text: "triangle" },
  chat: { at: T.chat + 0.25, every: 0.024, text: CHAT },
  install: { at: T.end + 1.5, every: 0.05, text: "npm install pagebyagent" },
};
export const typedAt = ({ at, every, text }, t) => text.slice(0, Math.max(0, Math.min(text.length, Math.floor((t - at) / every) + 1)));

export const CAPTIONS = [
  [0, "Developers want to build this form."],
  [3.5, "Every option. Every knob."],
  [T.user, "Then a user shows up."],
  [9.5, "You know how that goes."],
  [T.simplify, "So we simplify."],
  [15.75, "The good parts go too."],
  [T.bland + 0.25, "Nobody gets confused."],
  [19.5, "Nobody gets pineapple."],
  [T.butNow, "But now"],
  [T.butNow + 1.25, "we have agents to fill it all in."],
  [T.chat, "Just say what you want."],
  [T.burst, "Every box, filled in."],
  [T.complex, "So forms can be complex again."],
  [T.fun, "And fun."],
  [T.pages, "First up: agent pages."],
  [T.template, "Your page used to be a template."],
  [T.code, "Now the form asks for a whole web page."],
  [T.refused - 0.25, "An agent writes it. The site checks it."],
  [T.gallery, "And every page is its own."],
  [T.end, ""],
];
