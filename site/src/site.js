// The site works without this. It adds the copy buttons, a shortcut to the search, the mark for where you are on the
// page, and plays the film in place.
const words = document.createElement("span");
words.className = "unseen";
words.role = "status";
document.body.append(words);
for (const button of document.querySelectorAll("[data-copy]")) {
  button.hidden = false;
  // The same text as a link, for when this doesn't run.
  const link = button.previousElementSibling;
  if (link?.matches("[data-instead]")) link.hidden = true;
  const label = button.textContent;
  let timer;
  button.addEventListener("click", async () => {
    const from = button.dataset.copy ? document.querySelector(button.dataset.copy) : button.closest("figure").querySelector("pre");
    let said = "Copied";
    try {
      await navigator.clipboard.writeText(from.textContent.trim());
    } catch {
      said = "Couldn’t copy";
    }
    button.textContent = words.textContent = said;
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = label;
      words.textContent = "";
    }, 2000);
  });
}

const search = document.querySelector("#q"), key = document.querySelector(".search kbd"), apple = /Mac|iPhone|iPad/.test(navigator.platform);
if (matchMedia("(pointer: fine)").matches) {
  key.textContent = apple ? "⌘ K" : "Ctrl K";
  key.hidden = false;
}
addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() !== "k" || !(apple ? event.metaKey : event.ctrlKey) || event.shiftKey || event.altKey) return;
  event.preventDefault();
  search.focus();
  search.select();
});

const onpage = document.querySelector(".onpage");
if (onpage) {
  const links = [...onpage.querySelectorAll("a")], titles = links.map((link) => document.getElementById(link.hash.slice(1)));
  let waiting = false;
  const mark = () => {
    waiting = false;
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const at = end ? titles.length - 1 : titles.findLastIndex((title) => title.checkVisibility() && title.getBoundingClientRect().top <= 120);
    links.forEach((link, i) => (i === at ? link.setAttribute("aria-current", "location") : link.removeAttribute("aria-current")));
  };
  addEventListener("scroll", () => waiting || ((waiting = true), requestAnimationFrame(mark)), { passive: true });
  mark();
  // A filter can hide whole parts of the page.
  document.querySelector("main").addEventListener("change", () => {
    links.forEach((link, i) => (link.parentElement.hidden = !titles[i].checkVisibility()));
    mark();
  });
  // Opened over the page on a narrow screen, it closes when you choose something.
  onpage.addEventListener("click", (event) => event.target.closest("a") && onpage.matches(":popover-open") && onpage.hidePopover());
}

// The keyboard never goes on behind a list that covers the page.
for (const list of document.querySelectorAll(".links"))
  list.addEventListener("focusout", (event) => event.relatedTarget && !list.contains(event.relatedTarget) && list.matches(":popover-open") && list.hidePopover());

for (const play of document.querySelectorAll(".play"))
  play.addEventListener("click", (event) => {
    event.preventDefault();
    const film = Object.assign(document.createElement("video"), { src: play.href, controls: true, autoplay: true, playsInline: true });
    film.setAttribute("aria-label", play.querySelector("b").textContent.replace("Play the film: ", ""));
    play.replaceWith(film);
    film.focus();
  });
