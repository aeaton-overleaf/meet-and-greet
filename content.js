// Minimal Google Meet greeter.
// Assumptions (per user):
// - People panel button: <button>People</button>
// - Participants container: <div role="list" aria-label="Participants">
// - Participant row: <div role="listitem" aria-label="NAME">

const GREET_WINDOW_MINUTES = 10;

let meetingStartMs = null;
const seen = new Set();

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function withinWindow() {
  return meetingStartMs && (Date.now() - meetingStartMs) <= GREET_WINDOW_MINUTES * 60_000;
}

function findPeopleButton() {
  // Find any <button> whose visible text is exactly "People" (trimmed).
  for (const b of document.querySelectorAll("button")) {
    if ((b.textContent || "").trim() === "People") return b;
  }
  return null;
}

function openPeoplePanel() {
  const b = findPeopleButton();
  if (b) b.click();
}

function participantsList() {
  return document.querySelector('div[role="list"][aria-label="Participants"]');
}

function extractNames(listEl) {
  const names = [];
  listEl.querySelectorAll('div[role="listitem"][aria-label]').forEach((li) => {
    const name = (li.getAttribute("aria-label") || "").trim();
    if (name) names.push(name);
  });
  return names;
}

function greetNew(names) {
  if (!withinWindow()) return;
  for (const name of names) {
    if (!seen.has(name)) {
      seen.add(name);
      const [firstName] = name.split(' ');
      speak(`Hello, ${firstName}`);
    }
  }
}

function startWatching(listEl) {
  // Seed so we don't greet everyone already present
  for (const n of extractNames(listEl)) seen.add(n);

  const mo = new MutationObserver(() => {
    greetNew(extractNames(listEl));
  });

  mo.observe(listEl, { childList: true, subtree: true });

  // Optional lightweight polling fallback
  setInterval(() => greetNew(extractNames(listEl)), 2000);
}

(function init() {
  meetingStartMs = Date.now();

  // Try to open the People panel after joining the meeting.
  window.setTimeout(() => {
    openPeoplePanel();
  }, 5000)

  // Wait for the participants list to appear, then observe it.
  const deadline = Date.now() + 30_000;

  const t = setInterval(() => {
    const listEl = participantsList();
    if (listEl) {
      clearInterval(t);
      startWatching(listEl);
      return;
    }
    if (Date.now() > deadline) clearInterval(t);
  }, 500);
})();
