(() => {
  const launcher = document.createElement("button");
  launcher.id = "ask-open";
  launcher.setAttribute("aria-label", "Ask Bhargavi AI");
  launcher.setAttribute("aria-haspopup", "dialog");
  launcher.innerHTML =
    '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M14 4H8a6 6 0 0 0-6 6v3a6 6 0 0 0 5 6v3l5-3h3a6 6 0 0 0 6-6v-2M7 11h7M7 14h4"/><path fill="currentColor" stroke="none" d="M19 0l1.5 4L24 5.5l-3.5 1.4L19 11l-1.4-4.1L14 5.5 17.6 4z"/></svg><span>Ask Bhargavi AI</span>';
  const box = document.createElement("dialog");
  box.id = "ask-box";
  box.setAttribute("aria-labelledby", "ask-title");
  box.setAttribute("data-lenis-prevent", "");
  box.innerHTML = `<div class="ask-head"><div><strong id="ask-title">Ask Bhargavi AI</strong><small>Portfolio assistant</small></div><button id="ask-clear">Clear</button><button id="ask-close" aria-label="Close chat">×</button></div>
<div id="ask-body"><p>What would you like to know about Bhargavi’s work?</p>
<div id="ask-options"><button>How has she used Terraform?</button><button>Show me her projects</button><button>What’s her education?</button><button>Download résumé</button></div>
<div role="log" aria-label="Conversation"></div></div>
<form><input aria-label="Question about Bhargavi" maxlength="500" required placeholder="Ask about skills or experience…" autocomplete="off"><button aria-label="Send question">↑</button></form>
<small class="ask-note">Questions may be sent to Groq. Avoid private details. Check AI answers against the portfolio.</small>`;
  document.body.append(launcher, box);
  const find = (s) => box.querySelector(s),
    history = find("[role=log]"),
    input = find("input"),
    body = find("#ask-body");
  const labels = {
    about: "About",
    projects: "Projects",
    experience: "Experience",
    education: "Education",
    contact: "Contact",
    skills: "Skills",
    resume: "Download résumé",
  };
  let previous = "",
    active;
  launcher.onclick = () => {
    box.showModal();
    input.focus({ preventScroll: true });
  };
  find("#ask-close").onclick = () => box.close();
  box.onclick = (e) => {
    if (e.target === box && !box.matches(":hover")) box.close();
  };
  function busy(on) {
    box
      .querySelectorAll("form button,#ask-options button")
      .forEach((el) => (el.disabled = on));
  }
  find("#ask-clear").onclick = () => {
    active?.abort();
    active = null;
    previous = "";
    history.replaceChildren();
    input.value = "";
    busy(false);
    input.focus();
  };
  function bubble(message, type) {
    const el = document.createElement("div");
    el.className = type;
    el.textContent = message;
    history.append(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }
  async function send(question) {
    if (active || !question) return;
    input.value = "";
    bubble(question, "ask-user");
    const pending = bubble("Looking through the portfolio…", "ask-answer");
    const task = (active = new AbortController());
    busy(true);
    try {
      const response = await fetch(
        "https://bhargavi-portfolio-chat.jayahareeswar.workers.dev/ask",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, previous }),
          signal: AbortSignal.any([task.signal, AbortSignal.timeout(16000)]),
        },
      );
      if (!response.ok) throw Error(String(response.status));
      const { answer, mode, section } = await response.json();
      if (active !== task) return;
      if (mode !== "chat") previous = question;
      pending.textContent = answer;
      const source = document.createElement("small");
      source.textContent = mode === "ai" ? "AI · Groq  " : "Portfolio guide  ";
      if (Object.hasOwn(labels, section)) {
        const link = document.createElement("a");
        link.textContent = labels[section] + " ↗";
        link.href =
          section === "resume" ? "./Bhargavi-Gudisa-Resume.pdf" : "#" + section;
        if (section === "resume") link.download = "Bhargavi-Gudisa-Resume.pdf";
        link.onclick = () => box.close();
        source.append(link);
      }
      if (mode !== "chat") pending.append(source);
    } catch (error) {
      pending.textContent =
        error.message === "429"
          ? "Please wait a minute before asking another question."
          : "Unable to connect. Please try again.";
    } finally {
      if (active === task) {
        active = null;
        busy(false);
        body.scrollTop = body.scrollHeight;
      }
    }
  }
  find("form").onsubmit = (e) => {
    e.preventDefault();
    send(input.value.trim());
  };
  find("#ask-options").onclick = (e) => {
    if (e.target.tagName === "BUTTON") send(e.target.textContent);
  };
})();
