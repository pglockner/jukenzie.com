// Plays a silent loop over the still picture of a card, like an arcade cabinet that
// nobody is playing: <div class="attract" data-video="..."> around the card's link.
// The still picture is all there is without this script, with Reduce Motion or a data
// saver, if the video can't be had, and until it is really playing.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const ICON = { Pause: "M5 3h2.5v10H5zM8.5 3H11v10H8.5z", Play: "M5 3l8 5-8 5z" };

  for (const card of document.querySelectorAll(".attract")) {
    const link = card.querySelector("a"), button = document.createElement("button");
    let video = null, near = false, ratio = 0; // so much of the card is on the screen
    let stopped = false; // by the visitor, who is the only one to start it again
    let ready = false, refused = false; // has it played? did the browser not let it start by itself?

    // In view: a good part of it is, or any of it while the keyboard is on the button.
    const seen = () => ratio >= 0.3 || (ratio > 0 && button.matches(":focus-visible"));
    const plays = () => seen() && !calm.matches && !document.hidden;
    // Off by choice, or by the browser; not because the card is out of view.
    const off = () => stopped || (plays() && video.paused);

    function show() {
      card.classList.toggle("playing", ready && !calm.matches);
      button.hidden = !(ready || refused) || calm.matches;
      // Out of view it can't be seen or touched, but the Tab key still finds it.
      button.classList.toggle("away", !seen());
      const does = !video || off() ? "Play" : "Pause";
      button.setAttribute("aria-label", `${does} the animation`);
      button.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICON[does]}"/></svg>`;
    }

    // Only now is the video fetched.
    function load() {
      video = document.createElement("video");
      Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto", tabIndex: -1, poster: link.querySelector("img").src, src: card.dataset.video });
      video.setAttribute("aria-hidden", "true"); // the picture below it says what it is
      for (const type of ["play", "pause"]) video.addEventListener(type, show);
      video.addEventListener("playing", () => { ready = true; refused = false; show(); });
      video.addEventListener("error", () => { ready = refused = false; show(); });
      link.append(video);
    }

    function update() {
      if (near && !video && !calm.matches && !navigator.connection?.saveData) load();
      if (!video) return;
      if (plays() && !stopped) {
        video.play().catch((e) => { if (e.name === "NotAllowedError") { stopped = refused = true; show(); } });
      } else video.pause();
      show();
    }

    button.type = "button";
    button.className = "attract-button";
    button.addEventListener("click", () => { stopped = !off(); update(); });
    for (const type of ["focus", "blur"]) button.addEventListener(type, update);
    show();
    card.append(button);

    new IntersectionObserver((all) => { near = all.at(-1).isIntersecting; update(); }, { rootMargin: "300px" }).observe(card);
    new IntersectionObserver((all) => { ratio = all.at(-1).intersectionRatio; update(); }, { threshold: [0, 0.3] }).observe(card);
    document.addEventListener("visibilitychange", update);
    addEventListener("pageshow", update); // back from the game, the page may be as it was left
    calm.addEventListener("change", update);
  }
})();
