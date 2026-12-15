// The picture you press grows into the top of the page it opens, and Back shrinks it home (rules M4 to M7).
// For a site of ordinary pages: no framework and no router. Load it in <head>, without defer, on every page, beside
// open-from-card.css.
//   A card:         <a data-card href="/themes/harbor/"><img …></a>
//   An opened page: <img data-opened …> at the top, cropped to the same proportions as the card's picture.
// A browser without cross-page view transitions ignores all of it and simply follows the link.
(() => {
  const NAME = "opened-picture";
  const page = (u) => { const x = new URL(u, location.href); return x.pathname + x.search; };
  const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  let pressed = null;
  addEventListener("click", (e) => { pressed = e.target.closest?.("a[data-card]") ?? null; }, true);

  const opened = () => document.querySelector("[data-opened]");
  // The same page can be listed twice (Similar, More by this artist), so the card that was pressed wins. Its place is
  // kept per history entry, because the browser may build the old page afresh on Back and forget what was pressed.
  const slot = (entry) => "open-from-card:" + entry.key;
  const cardFor = (url, entry) => {
    const cards = [...document.querySelectorAll("a[data-card]")], all = cards.filter((a) => page(a.href) === page(url));
    let kept = null; try { kept = sessionStorage.getItem(slot(entry)); } catch {}
    const before = kept === null ? null : cards[+kept];
    const pick = [pressed, before].find((a) => all.includes(a)) ?? all.find((a) => onScreen(a.querySelector("img") ?? a));
    if (pick) try { sessionStorage.setItem(slot(entry), cards.indexOf(pick)); } catch {}
    return pick?.querySelector("img") ?? null;
  };
  // One element may carry the name at a time; two, and the browser drops the whole transition.
  const name = (el) => {
    for (const x of document.querySelectorAll("[data-card] img, [data-opened]")) x.style.viewTransitionName = "none";
    if (el && onScreen(el)) el.style.viewTransitionName = NAME;
  };
  const goingBack = (a) => a.navigationType === "traverse" && a.entry.index < a.from.index;

  addEventListener("pageswap", (e) => {          // the page being left
    if (!e.viewTransition || !e.activation?.entry?.url) return;
    name(goingBack(e.activation) ? opened() : cardFor(e.activation.entry.url, e.activation.from));
  });
  addEventListener("pagereveal", (e) => {        // the page arriving
    const a = window.navigation?.activation;
    if (!e.viewTransition || !a?.from?.url) return;
    name(goingBack(a) ? cardFor(a.from.url, a.entry) : opened());
    e.viewTransition.finished.then(() => { name(null); pressed = null; });
  });
})();
