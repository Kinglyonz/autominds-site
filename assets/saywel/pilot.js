// SayWel pilot sign-up. Sent from the visitor's browser straight to FormSubmit, which emails it to the AutoMinds
// inbox (the string below is FormSubmit's private alias for it). FormSubmit refuses requests from Vercel's servers
// (403, found 2026-12-02), so the page sends it, not /api/contact. On failure, it offers a prefilled email instead.
const PILOT_ENDPOINT = "https://formsubmit.co/ajax/7351a8293c37a8a4796399ff0b75ee6b";
(function () {
  const form = document.getElementById("pilot-form");
  if (!form) return;
  const done = document.getElementById("pilot-done");
  const error = document.getElementById("pilot-error");
  const button = form.querySelector('button[type="submit"]');
  const label = button.textContent;

  const plan = new URLSearchParams(location.search).get("plan");
  if (plan === "business") form.elements.plan.value = plan;
  form.elements._ts.value = String(Date.now());

  function summary(d) {
    return [
      "SayWel pilot request",
      "Computer: " + d.platform,
      "Use: " + d.use,
      "Anthropic key: " + d.key,
      "Plan interest: " + (d.plan || "pilot"),
      "Agreed to use SayWel only where AI help is allowed, and to tell people on the call: yes",
      d.note ? "Note: " + d.note : "",
    ].filter(Boolean).join("\n");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const d = Object.fromEntries(new FormData(form));
    if (d.website) return; // honeypot
    const message = summary(d);
    error.hidden = true;
    button.disabled = true;
    button.textContent = "Sending...";
    try {
      const response = await fetch(PILOT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: d.name.trim(),
          email: d.email.trim(),
          _replyto: d.email.trim(),
          _subject: "SayWel pilot: " + d.platform,
          message,
          _template: "table",
          _captcha: "false",
        }),
      });
      const reply = await response.json().catch(() => ({}));
      if (!response.ok || String(reply.success) !== "true") throw new Error("HTTP " + response.status);
      form.hidden = true;
      done.hidden = false;
      done.focus();
      if (window.dataLayer) window.dataLayer.push({ event: "saywel_pilot_request", platform: d.platform });
    } catch (err) {
      button.disabled = false;
      button.textContent = label;
      const mail = error.querySelector("a");
      mail.href = "mailto:admin@autominds.org?subject=" + encodeURIComponent("SayWel pilot request") +
        "&body=" + encodeURIComponent("Name: " + d.name + "\nEmail: " + d.email + "\n\n" + message);
      error.hidden = false;
    }
  });
})();
