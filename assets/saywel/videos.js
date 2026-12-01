// "See it on a call": one player, three short videos (Interview, Meeting, Teacher). Nothing autoplays with sound.
(function () {
  "use strict";
  const box = document.getElementById("sw-videos");
  if (!box) return;
  const player = box.querySelector("video");
  const caption = box.querySelector(".vid-caption");
  const tabs = [...box.querySelectorAll("[data-vid]")];
  function pick(tab, play) {
    for (const t of tabs) { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; }
    player.poster = tab.dataset.poster;
    player.src = tab.dataset.vid;
    caption.textContent = tab.dataset.caption;
    if (play) player.play().catch(() => {});
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => pick(t, true));
    t.addEventListener("keydown", (e) => {
      const n = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      tabs[n].focus();
      pick(tabs[n], false);
    });
  });
})();
