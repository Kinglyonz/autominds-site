// SayWel pilot sign-up. Sends through the site's existing /api/contact proxy (same spam checks as the
// contact form), so it needs no new serverless function. On failure, offers a prefilled email instead.
(function () {
  const form = document.getElementById("pilot-form");
  if (!form) return;
  const done = document.getElementById("pilot-done");
  const error = document.getElementById("pilot-error");
  const button = form.querySelector('button[type="submit"]');
  const label = button.textContent;

  const plan = new URLSearchParams(location.search).get("plan");
  if (plan === "personal" || plan === "business") {
    form.elements.plan.value = plan;
    const note = document.getElementById("plan-note");
    if (note && plan === "personal") note.hidden = false;
  }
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
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: d.name.trim(),
          email: d.email.trim(),
          subject: "SayWel pilot: " + d.platform,
          message,
          website: d.website,
          _ts: d._ts,
        }),
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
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
