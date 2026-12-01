// SayWel, clickable: the real app's answer window with sample cues for each kind of call.
// Labels, line kinds and the "not in your files" wording are the app's own (lean/app.js, cueRow).
// The content is a sample: a made-up candidate, client brief and course notes. In the app, every cue comes
// from your own files, live, while the other person is still talking.
(function () {
  "use strict";

  const RESUME = "Résumé";
  const MODES = {
    interview: {
      tab: "Interview", kind: "Interview",
      call: [{ name: "Hiring manager", initials: "DK" }, { name: "You", initials: "MB" }],
      files: "Maya Brooks résumé · Cloud Support Engineer job post",
      who: "For the interview you're practicing for.",
      tip: "Bring your résumé and the job post to a mock interview. When a follow-up catches you off guard, the cue shows what you actually did, so you answer in your own words.",
      gap: (t) => `Not on your resume: ${t}. Lab saved for after the call.`,
      questions: [
        { chip: "Something broke in production", q: "Tell me about a time something broke in production. What did you do?", cues: [
          { k: "read", t: "She wants your part in the fix, and what you changed after." },
          { k: "say", t: "Our patient portal went down during a Monday login rush, and I led the fix." },
          { k: "did", t: "At Northwind Health, restored the portal by rolling back a bad load balancer rule.", s: RESUME },
          { k: "did", t: "Added a health check and an alert so the same failure pages on-call right away.", s: RESUME },
          { k: "say", t: "The bigger win was making sure that failure could never hide again." },
          { k: "ask", t: "How does your team run reviews after an incident?" }] },
        { chip: "Keeping cloud costs down", q: "How do you keep cloud costs under control?", cues: [
          { k: "say", t: "I start with what nobody uses, then right-size what's left." },
          { k: "did", t: "Cut the monthly AWS bill 18% by rightsizing EC2 and adding S3 lifecycle rules.", s: RESUME },
          { k: "say", t: "Then I put a monthly review on the calendar so the savings stick." },
          { k: "ask", t: "Who owns the cloud budget on this team?" }] },
        { chip: "Kubernetes (not on her résumé)", q: "Have you worked with Kubernetes in production?", cues: [
          { k: "read", t: "They want to know if you can run containers at scale." },
          { k: "say", t: "Not in production yet, so I'll be straight about that." },
          { k: "did", t: "Runs the scheduling app's Docker containers on Amazon ECS.", s: RESUME },
          { k: "say", t: "The same ideas carry over: health checks, rolling updates and tight permissions." },
          { k: "ask", t: "Does the team run Kubernetes today, or is it on the roadmap?" },
          { k: "gap", t: "Kubernetes" }] },
        { chip: "What least privilege means", q: "What does least privilege mean to you?", cues: [
          { k: "what", t: "Least privilege: each person or app gets only the access its job needs." },
          { k: "say", t: "I start every role from no access and add one permission at a time." },
          { k: "did", t: "Wrote Python scripts that flag unused IAM users and access keys older than 90 days.", s: RESUME },
          { k: "ask", t: "How do you review access here, every quarter or by request?" }] },
      ],
    },
    meeting: {
      tab: "Meeting", kind: "Meeting", hold: true,
      call: [{ name: "Brightline Dental", initials: "BD" }, { name: "You", initials: "JR" }],
      files: "Client workspace: Brightline Dental · brief · kickoff agenda",
      who: "For client calls, check-ins and team meetings.",
      tip: "Give each client a workspace with their brief, agenda and files. When they ask what was agreed, the cue shows the page it came from. Hold a cue on screen if the next question comes early.",
      gap: (t) => `Not in your notes: ${t}. Saved as a follow-up.`,
      questions: [
        { chip: "What we agreed for phase two", q: "Remind me, what did we agree on for phase two?", cues: [
          { k: "say", t: "Phase two is online booking for all three offices, starting March 3." },
          { k: "src", t: "Phase 2: online booking for all 3 offices, start March 3.", s: "Brightline brief", loc: "page 2" },
          { k: "src", t: "Text reminders approved. Email reminders still open.", s: "Kickoff agenda", loc: "item 3" },
          { k: "ask", t: "Should we settle the email reminders today?" }] },
        { chip: "Move the launch up a week?", q: "Can we move the launch up a week?", cues: [
          { k: "read", t: "They're under pressure to show results sooner." },
          { k: "say", t: "We can open one office a week early and keep the other two on plan." },
          { k: "src", t: "Front desk training is booked for February 27.", s: "Kickoff agenda", loc: "item 4" },
          { k: "ask", t: "Which office is the most ready to go first?" }] },
        { chip: "Price of an extra dashboard", q: "What would the extra reporting dashboard cost?", cues: [
          { k: "say", t: "I don't have that number in front of me, so I'll send it by Friday." },
          { k: "src", t: "Reporting is listed as out of scope for phase two.", s: "Brightline brief", loc: "page 3" },
          { k: "ask", t: "Which reports matter most, so I price the right thing?" },
          { k: "gap", t: "reporting dashboard price" }] },
      ],
    },
    class: {
      tab: "Teacher", kind: "Class",
      call: [{ name: "Students (24)", initials: "24" }, { name: "You", initials: "AT" }],
      files: "Intro to Networking · Module 4 slides · syllabus",
      who: "For teachers and trainers, in class or online.",
      tip: "Load the slides and the syllabus. When a student asks something you didn't plan for, the cue answers from your material, quotes grading rules exactly, and gives you a question to ask the class.",
      gap: (t) => `Not in your course files: ${t}. Saved to follow up after class.`,
      questions: [
        { chip: "Why do we need subnets?", q: "Why do we even need subnets?", cues: [
          { k: "say", t: "Subnets split one big network into smaller ones, so traffic and problems stay local." },
          { k: "src", t: "A /24 network holds 254 hosts. Splitting it cuts broadcast traffic.", s: "Module 4 slides", loc: "slide 12" },
          { k: "say", t: "Think of a school with one hallway per grade instead of one hallway for everyone." },
          { k: "ask", t: "What happens to a network when one device floods it?" }] },
        { chip: "Is it on the midterm?", q: "Is this going to be on the midterm?", cues: [
          { k: "say", t: "Yes. Subnetting is 15% of the midterm, so practice the /26 examples." },
          { k: "src", t: "Midterm: Module 4 counts for 15% of the grade.", s: "Syllabus", loc: "page 3" },
          { k: "ask", t: "Want five practice problems at the end of class?" }] },
        { chip: "Hub vs. switch", q: "What's the difference between a hub and a switch?", cues: [
          { k: "what", t: "A hub repeats every message to every port. A switch sends it only where it needs to go." },
          { k: "say", t: "A switch learns which device is on which port, so traffic goes straight to its target." },
          { k: "src", t: "Switches keep a MAC address table.", s: "Module 4 slides", loc: "slide 7" },
          { k: "ask", t: "Which one makes a busy network faster, and why?" }] },
        { chip: "IPv6 (not in the slides)", q: "Does IPv6 still use subnets?", cues: [
          { k: "what", t: "IPv6 uses subnets too, usually in blocks called /64." },
          { k: "say", t: "Good question. It's in the next module, and I'll bring an example Thursday." },
          { k: "ask", t: "Who has seen an IPv6 address on their own phone?" },
          { k: "gap", t: "IPv6 subnetting" }] },
      ],
    },
    quiz: {
      tab: "Student", kind: "Quiz me", quiz: true,
      call: [{ name: "Study session", initials: "QZ" }, { name: "You", initials: "SL" }],
      files: "Biology notes · Chapter 7: Cells",
      who: "For students studying on their own.",
      tip: "Quiz me asks you questions from your own notes, out loud. Answer out loud, and it checks you against your notes only and shows the page to reread.",
      questions: [
        { chip: "What mitochondria do", q: "What do mitochondria do in a cell?", said: "They make energy for the cell.",
          check: { level: "right", t: "Right. Your notes add that they make ATP through cellular respiration." }, page: "page 142" },
        { chip: "Plant vs. animal cells", q: "How is a plant cell different from an animal cell?", said: "Plant cells have a cell wall.",
          check: { level: "almost", t: "Almost. You left out chloroplasts and the large central vacuole." }, page: "page 145" },
        { chip: "Where proteins are made", q: "Where are proteins made?", said: "In the nucleus.",
          check: { level: "miss", t: "Not quite. Your notes say ribosomes make proteins. The nucleus holds the DNA." }, page: "page 143" },
      ],
    },
  };
  const SWITCH = ["interview", "meeting", "class"];       // what the app's "This call" menu switches between

  const root = document.getElementById("sw-demo");
  if (!root) return;
  const $ = (sel) => root.querySelector(sel);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const wait = (ms) => new Promise((r) => setTimeout(r, still.matches ? 0 : ms));

  const state = { mode: "interview", index: 0, run: 0, theme: "dark", layout: "focus", n: 1 };

  // ---- the parts of the page this drives
  const asker = $(".sw-asker");
  const tabs = $(".sw-tabs"), chips = $(".sw-chips"), island = $(".sw-island"), qtext = $(".sw-q"), qnum = $(".sw-qnum"),
        status = $(".sw-status"), body = $(".sw-body"), hold = $(".sw-hold"), menu = $(".sw-menu"), menuBtn = $(".sw-more"),
        who = $(".sw-who"), tip = $(".sw-tip"), files = $(".sw-files"), tiles = root.querySelectorAll(".sw-tile");

  function paintTabs() {
    for (const b of tabs.querySelectorAll("[data-mode]")) {
      const on = b.dataset.mode === state.mode;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    }
    for (const b of menu.querySelectorAll("[data-mode]")) b.setAttribute("aria-checked", String(b.dataset.mode === state.mode));
    menu.querySelector(".sw-menu-modes").hidden = !SWITCH.includes(state.mode);
  }

  function paintChips() {
    chips.textContent = "";
    MODES[state.mode].questions.forEach((item, i) => {
      const b = el("button", "sw-chip", item.chip);
      b.type = "button";
      b.setAttribute("aria-pressed", String(i === state.index));
      b.addEventListener("click", () => ask(i));
      chips.append(b);
    });
  }

  function paintCall() {
    const m = MODES[state.mode];
    tiles.forEach((tile, i) => {
      tile.querySelector(".sw-face").textContent = m.call[i].initials;
      tile.querySelector(".sw-name").textContent = m.call[i].name;
    });
    who.textContent = m.who;
    tip.textContent = m.tip;
    files.textContent = "Loaded: " + m.files;
    hold.hidden = !m.hold;
    island.dataset.mode = state.mode;
  }

  // One cue line, the way the app draws it: a small label, then the line, then where it came from.
  function cueRow(c, mode) {
    // A gap line carries its own words ("Not on your resume: ..."), so like the app it has no label above it.
    const labels = { say: "Answer", did: "Resume / experience", src: "From your files", what: "Definition", read: "They mean",
                     ask: "Ask back", gap: "" };
    const color = { say: "answer", did: "source", src: "source", what: "definition", read: "definition", ask: "ask", gap: "gap" }[c.k];
    const row = el("div", "sw-cue sw-" + c.k);
    row.dataset.color = color;
    if (labels[c.k]) row.append(el("span", "sw-tag", labels[c.k]));
    const text = el("span", "sw-text", c.k === "gap" ? MODES[mode].gap(c.t) : c.t);
    if (c.s) text.append(el("span", "sw-from", " · " + c.s + (c.loc ? ", " + c.loc : "")));
    row.append(text);
    return row;
  }

  function quizRows(item) {
    return [
      { cls: "sw-say", color: "answer", tag: "Question from your notes", t: item.q },
      { cls: "sw-said", color: "you", tag: "Your answer", t: item.said },
      { cls: "sw-check", color: item.check.level, tag: "Check", t: item.check.t },
      { cls: "sw-src", color: "source", tag: "Reread", t: "Biology notes, chapter 7, " + item.page },
    ].map((r) => { const row = el("div", "sw-cue " + r.cls); row.dataset.color = r.color; row.append(el("span", "sw-tag", r.tag), el("span", "sw-text", r.t)); return row; });
  }

  // Where each line goes: in Focus, one column (what they mean, the answer, your proof, then what to ask);
  // in Wide, the answer and proof on the left and the rest on the right, like the app's Wide view.
  function place(row, c) {
    const side = state.layout === "wide" && ["ask", "gap", "read", "what"].includes(c.k);
    const col = side ? body.querySelector(".sw-side") : body.querySelector(".sw-main");
    if (!side && (c.k === "ask" || c.k === "gap") && !col.querySelector(".sw-rule")) col.append(el("div", "sw-rule"));
    if (c.k === "say" && !col.querySelector(".sw-lead")) row.classList.add("sw-lead");
    col.append(row);
  }

  async function ask(i) {
    const run = ++state.run;
    state.index = i;
    paintChips();
    const m = MODES[state.mode], item = m.questions[i];
    body.textContent = "";
    body.append(el("div", "sw-main"), el("div", "sw-side"));
    qnum.textContent = m.quiz ? "Quiz" : "Q" + state.n++;
    island.dataset.state = "listening";
    status.textContent = m.quiz ? "Asking from your notes" : "Listening";
    qtext.textContent = "";
    asker.textContent = m.quiz ? "Quiz me, from your notes" : m.call[0].name + " asks";
    // The other person speaks (the quiz speaks for itself): their tile lights up and their words appear as
    // captions, and SayWel's bar fills in the question at the same time.
    const speaker = m.quiz ? null : tiles[0], you = tiles[1];
    you.classList.remove("speaking");
    if (speaker) speaker.classList.add("speaking");
    const words = item.q.split(" ");
    for (let w = 0; w < words.length; w++) {
      if (run !== state.run) return;
      const said = words.slice(0, w + 1).join(" ");
      qtext.textContent = said;
      if (speaker) caption(speaker, said);
      await wait(70);
    }
    if (speaker) setTimeout(() => { if (run === state.run) { speaker.classList.remove("speaking"); caption(speaker, ""); } }, 900);
    if (m.quiz) {
      const rows = quizRows(item);
      island.dataset.state = "answer";
      body.querySelector(".sw-main").append(rows[0]);
      status.textContent = "Listening to your answer";
      await wait(900);
      for (const row of rows.slice(1)) {
        if (run !== state.run) return;
        body.querySelector(".sw-main").append(row);
        await wait(650);
      }
      return;
    }
    status.textContent = "Writing";
    await wait(450);
    if (run !== state.run) return;
    island.dataset.state = "answer";
    for (const c of item.cues) {
      if (run !== state.run) return;
      place(cueRow(c, state.mode), c);
      if (c.k === "say") you.classList.add("speaking");       // and you answer, in your own words
      await wait(c.k === "say" ? 420 : 300);
    }
  }

  function caption(tile, text) {
    let cap = tile.querySelector(".sw-caption");
    if (!cap) { cap = el("span", "sw-caption"); tile.append(cap); }
    cap.textContent = text;
    cap.hidden = !text;
  }

  function setMode(mode, from) {
    if (!MODES[mode]) return;
    state.mode = mode;
    state.index = 0;
    paintTabs();
    paintCall();
    paintChips();
    if (from === "menu") flash(`${MODES[mode].kind} mode from here on`);
    ask(0);
  }

  let flashTimer = 0;
  function flash(text) {
    const note = $(".sw-note");
    note.textContent = text;
    note.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { note.hidden = true; }, 2600);
  }

  // ---- controls
  tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) setMode(b.dataset.mode); });
  tabs.addEventListener("keydown", (e) => {
    const order = [...tabs.querySelectorAll("[data-mode]")].map((b) => b.dataset.mode);
    const at = order.indexOf(state.mode);
    const next = { ArrowRight: (at + 1) % order.length, ArrowLeft: (at + order.length - 1) % order.length, Home: 0, End: order.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setMode(order[next]);
    tabs.querySelector(`[data-mode="${order[next]}"]`).focus();
  });
  for (const b of root.querySelectorAll("[data-theme-set]")) {
    b.addEventListener("click", () => {
      state.theme = b.dataset.themeSet;
      island.dataset.theme = state.theme;
      for (const o of root.querySelectorAll("[data-theme-set]")) o.setAttribute("aria-pressed", String(o === b));
    });
  }
  for (const b of root.querySelectorAll("[data-colors-set]")) {
    b.addEventListener("click", () => {
      island.dataset.colors = b.dataset.colorsSet;
      for (const o of root.querySelectorAll("[data-colors-set]")) o.setAttribute("aria-pressed", String(o === b));
    });
  }
  for (const b of root.querySelectorAll("[data-layout-set]")) {
    b.addEventListener("click", () => {
      state.layout = b.dataset.layoutSet;
      island.dataset.layout = state.layout;
      for (const o of root.querySelectorAll("[data-layout-set]")) o.setAttribute("aria-pressed", String(o === b));
      ask(state.index);
    });
  }
  menuBtn.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  for (const b of menu.querySelectorAll("[data-mode]")) {
    b.addEventListener("click", () => { menu.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); if (b.dataset.mode !== state.mode) setMode(b.dataset.mode, "menu"); });
  }
  document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest(".sw-menu, .sw-more")) { menu.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); } });
  hold.addEventListener("click", () => { const on = hold.getAttribute("aria-pressed") !== "true"; hold.setAttribute("aria-pressed", String(on)); flash(on ? "Cue held on screen" : "Cue released"); });
  $(".sw-stop").addEventListener("click", () => { state.run++; tiles.forEach((t) => { t.classList.remove("speaking"); caption(t, ""); }); island.dataset.state = "listening"; status.textContent = "Stopped. Pick a question to start again."; qtext.textContent = ""; qnum.textContent = ""; body.textContent = ""; });

  // Start once the demo scrolls into view, so the first cue is seen arriving.
  paintTabs(); paintCall(); paintChips();
  const go = () => ask(0);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => { if (entries.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { threshold: 0.35 });
    io.observe(island);
  } else go();
})();
