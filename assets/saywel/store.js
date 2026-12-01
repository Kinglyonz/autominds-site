// Show the preview notice everywhere except the live site (Vercel previews, localhost).
(function () {
  const bar = document.querySelector(".preview-bar");
  if (bar && !/(^|\.)autominds\.org$/.test(location.hostname)) bar.hidden = false;
})();
