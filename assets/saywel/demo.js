const captures = {
  scale: {
    alt: "SayWel showing a résumé excerpt about reducing deployment time from 20 minutes to 5 minutes.",
    caption: "Asked how the candidate cut deployment time while keeping release checks. SayWel retrieved the résumé line about artifact caching and parallel tests.",
  },
  rollback: {
    alt: "SayWel showing the failed database migration question and a matching résumé excerpt.",
    caption: "Asked how the candidate recovered a failed migration. SayWel retrieved the steps about pausing writes, restoring a verified snapshot, and reconciling record counts.",
  },
  verify: {
    alt: "SayWel showing an access controls question and a matching résumé excerpt.",
    caption: "Asked how the candidate verified access controls. SayWel retrieved the line about allowed and denied requests by role and reviewing audit logs.",
  },
};

const choices = document.querySelectorAll("[data-example]");
const screenshot = document.getElementById("demo-screenshot");
const caption = document.getElementById("demo-caption");

for (const button of choices) {
  button.addEventListener("click", () => {
    const key = button.dataset.example;
    const capture = captures[key];
    screenshot.src = "assets/saywel/SayWel-" + key + "-capture.png";
    screenshot.alt = capture.alt;
    caption.textContent = capture.caption;
    for (const choice of choices) choice.setAttribute("aria-pressed", String(choice === button));
  });
}
