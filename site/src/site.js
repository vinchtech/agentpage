// The site works without this. It adds the copy buttons and plays the film in place.
for (const button of document.querySelectorAll("[data-copy]")) {
  button.hidden = false;
  // The same text as a link, for when this doesn't run.
  const link = button.previousElementSibling;
  if (link?.matches("[data-instead]")) link.hidden = true;
  button.addEventListener("click", async () => {
    const from = button.dataset.copy, text = document.querySelector(from).textContent.trim(), label = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Couldn’t copy";
    }
    setTimeout(() => (button.textContent = label), 2000);
  });
}

for (const play of document.querySelectorAll(".play"))
  play.addEventListener("click", (event) => {
    event.preventDefault();
    const film = Object.assign(document.createElement("video"), { src: play.href, controls: true, autoplay: true, playsInline: true });
    film.setAttribute("aria-label", play.textContent.replace("Play the film: ", ""));
    play.replaceWith(film);
    film.focus();
  });
