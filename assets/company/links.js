// Only explicitly branded bookmarks leave AutoMinds.
(() => {
  const destinations = new Map([
    ['#sw-demo','https://sayw3l.com/#demo'],['#sw-videos','https://sayw3l.com/#sw-videos'],
    ['#features','/local-ai/features'],['#consulting','/consulting'],['#local-ai','/local-ai'],
    ['#demo','/workspace'],['#workspace','/workspace'],['#pricing','/local-ai#pricing'],
    ['#faq','/local-ai#faq'],['#how','/local-ai#examples'],['#watch','/local-ai#examples'],
    ['#calculator','/local-ai#costs'],['#trust','/local-ai#data-use']
  ]);
  function follow(){const target=destinations.get(location.hash);if(target)location.replace(target)}
  follow();
  window.addEventListener('hashchange',follow);
})();
