// Older SayWel links point to a section on the previous homepage.
(() => {
  const sections = new Set(['#demo','#sw-demo','#control','#watch','#sw-videos','#pricing','#faq','#how','#trust','#compatibility']);
  function legacyLink() {
    if (sections.has(location.hash)) location.replace('/saywel' + location.search + location.hash);
  }
  legacyLink();
  window.addEventListener('hashchange', legacyLink);
})();
