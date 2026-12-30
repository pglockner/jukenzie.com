// The whole screen, without the browser's bars, where a browser gives it to a page:
// not on an iPhone, where only a page on the Home Screen has none (see `tip`).
//   changed(): it was entered or left, by whatever way: Escape, a swipe, the system's
//   own button
export function createWhole(page, changed = () => {}) {
  const root = page.documentElement, enter = root.requestFullscreen || root.webkitRequestFullscreen, leave = page.exitFullscreen || page.webkitExitFullscreen;
  for (const type of ["fullscreenchange", "webkitfullscreenchange"]) page.addEventListener(type, changed);
  const whole = {
    can: !!(enter && leave && (page.fullscreenEnabled ?? page.webkitFullscreenEnabled)),
    get on() { return !!(page.fullscreenElement || page.webkitFullscreenElement); },
    // Only inside a key press, or when a finger comes up again. Whoever is refused stays
    // where they are; an older browser gives no promise.
    toggle() {
      if (!whole.can) return;
      try { (whole.on ? leave.call(page) : enter.call(root, { navigationUI: "hide" }))?.catch?.(() => {}); } catch { /* refused */ }
    },
  };
  return whole;
}

// What there is to say on an iPhone, unless the game was opened from the Home Screen.
export const TIP = "WANT THE WHOLE SCREEN? SHARE, THEN ADD TO HOME SCREEN.";
export const tip = (browser, added) => (/iPhone|iPod/.test(browser.userAgent) && !browser.standalone && !added ? TIP : "");
