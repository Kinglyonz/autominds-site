const examples = {
  interview: {
    question: "Tell me about a time a project fell behind.",
    cue: "Start with the delayed analytics launch. Explain how you reduced the scope and protected the work that mattered most.",
    source: "Prioritized three launch metrics and moved lower-priority reports to the next sprint.",
    file: "Sample résumé · Analytics capstone",
  },
  meeting: {
    question: "Can we launch the pilot next week?",
    cue: "Yes. Start with the small group on Tuesday, then review their feedback on Friday.",
    source: "Tuesday kickoff with the first group. Friday review before expanding the pilot.",
    file: "Sample rollout brief · Pilot schedule",
  },
  classroom: {
    question: "Why did the sample get colder when the water evaporated?",
    cue: "The faster-moving water molecules were more likely to escape. The average energy of the molecules left behind fell.",
    source: "Evaporation removes higher-energy molecules from the liquid, lowering its average kinetic energy.",
    file: "Sample science notes · Changes of state",
  },
};

const buttons = document.querySelectorAll("[data-example]");
for (const button of buttons) {
  button.addEventListener("click", () => {
    const example = examples[button.dataset.example];
    for (const [field, value] of Object.entries(example)) {
      document.getElementById("demo-" + field).textContent = value;
    }
    for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
  });
}
