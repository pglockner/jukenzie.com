// A click on a link to the home page goes back through this tab's history when
// the home page is an earlier entry, so the browser restores it where it was
// left. Otherwise, and for clicks with a modifier key, it stays a plain link.
(() => {
  const home = new URL("./", document.currentScript.src).href;
  const isHome = url => !!url && url.split(/[?#]/)[0] === home;
  let pending = 0;

  addEventListener("pagehide", () => {
    clearTimeout(pending);
    pending = 0;
  });

  addEventListener("click", event => {
    const link = event.target.closest && event.target.closest("a[href]");
    if (!link || link.href !== home || event.defaultPrevented || event.button) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (window.navigation) {
      const earlier = navigation.entries().slice(0, navigation.currentEntry.index);
      const entry = earlier.reverse().find(e => isHome(e.url));
      if (!entry) return;
      event.preventDefault();
      navigation.traverseTo(entry.key);
    } else if (isHome(document.referrer) && history.length > 1) {
      event.preventDefault();
      if (pending) return;
      // Going back may stay on this page (an in-page link, or a new tab opened
      // from the home page); then the link is followed as usual.
      pending = setTimeout(() => { location.href = home; }, 500);
      history.back();
    }
  });
})();
