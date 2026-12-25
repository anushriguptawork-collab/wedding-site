(() => {
  const config = window.SITE_CONFIG;
  const $ = (selector) => document.querySelector(selector);
  const make = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text, ...props });
  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
  const preview = isLocal && new URLSearchParams(location.search).get("preview");
  if ((preview || config.phase) === "wedding") document.body.classList.add("phase-wedding");

  document.querySelectorAll("[data-text]").forEach((el) => (el.textContent = config[el.dataset.text]));
  document.querySelectorAll("[data-map]").forEach((el) => (el.href = config.mapUrl));
  config.stripPhotos.forEach((src) => $("#strip").append(make("img", "", { src, alt: "" })));
  // Tenor's own embed player. no-referrer keeps this site's address from being sent to Tenor.
  document.querySelectorAll("[data-gif]").forEach((box) => {
    const { id, ratio } = config.gifs[box.dataset.gif];
    const frame = make("iframe", "", { src: `https://tenor.com/embed/${id}`, title: "GIF", tabIndex: -1 });
    frame.referrerPolicy = "no-referrer";
    frame.style.aspectRatio = ratio;
    box.append(frame);
  });
  config.agenda.forEach((item) => {
    const li = make("li", "");
    const body = make("div", "");
    body.append(make("span", item.title, { className: "what" }));
    if (item.sub) body.append(make("span", `(${item.sub})`, { className: "sub" }));
    body.append(make("span", `${item.day} · ${item.time}`, { className: "when" }));
    li.append(body);
    if (item.doodle) li.append(make("img", "", { src: `doodles/${item.doodle}.svg`, alt: "", className: "doodle" }));
    $("#agenda").append(li);
  });
  config.tidbits.forEach((item) => {
    const figure = make("figure", "");
    const caption = make("figcaption", "");
    caption.append(make("h3", item.title), make("p", item.text));
    figure.append(make("img", "", { src: item.photo, alt: item.title, loading: "lazy" }), caption);
    $("#tidbits").append(figure);
  });

  // ---------- Pull-out card: pull the photos, flip them, fade into the page ----------
  const intro = $("#intro");
  const pull = $("#pull");
  const timers = [];
  function open() {
    if (pull.classList.contains("pulled")) return;
    pull.classList.add("pulled");
    timers.push(setTimeout(() => pull.classList.add("flipped"), 2000));
    timers.push(setTimeout(() => ($("#enter").hidden = false), 3200));
  }
  function enter() {
    timers.forEach(clearTimeout);
    intro.classList.add("gone");
    $("#music").pause();
    intro.inert = true;
    document.body.classList.remove("intro-open");
  }
  // A tap or a downward swipe anywhere on the card pulls it.
  let startY = 0;
  pull.addEventListener("pointerdown", (event) => (startY = event.clientY));
  pull.addEventListener("pointerup", (event) => event.clientY - startY > 24 && open());
  pull.addEventListener("click", open);
  $("#enter").addEventListener("click", enter);
  $("#skip").addEventListener("click", enter);

  // ---------- Opener: the Valentine's GIF alone for two seconds, then the card ----------
  const splash = $("#splash");
  intro.inert = true;
  let shown = false;
  function showCard() {
    if (shown) return;
    shown = true;
    splash.classList.add("gone");
    splash.inert = true;
    intro.inert = false;
    timers.push(setTimeout(open, 1000)); // in case nobody pulls
    startMusic(); // plays right away if the browser allows it, otherwise on the first tap
  }
  // Count the two seconds from when the GIF has loaded; never wait more than five.
  splash.querySelector("iframe").addEventListener("load", () => setTimeout(showCard, 2000));
  setTimeout(showCard, 5000);

  // ---------- Music: browsers only allow sound after a tap, so it starts on the first one ----------
  const music = $("#music");
  music.src = config.music;
  const startMusic = () => music.ended || music.play().catch(() => {}); // plays once only
  intro.addEventListener("pointerup", startMusic);
  intro.addEventListener("keydown", startMusic);

  // ---------- RSVP ----------
  const form = $("#rsvp-form");
  const status = (message) => ($("#status").textContent = message);
  const arrivalQuestions = {
    road: "When will you reach Manesar?",
    flight: "When does your flight land in Delhi?",
    train: "When does your train get into Delhi?",
  };

  // Show only the questions that apply.
  function update() {
    const coming = form.elements.attending.value === "yes";
    const type = $("#guest-type").value;
    const travel = form.elements.travel.value;
    $("#count-field").hidden = type !== "family";
    $("#attending-fields").hidden = !coming;
    const planned = coming && form.elements.travelPlan.value === "planned";
    $("#travel-step").hidden = !planned;
    $("#arrival-fields").hidden = !(planned && travel);
    $("#arrival-question").textContent = arrivalQuestions[travel] || "";
    form.querySelector("[name=stay]").required = coming;
    form.querySelector("[name=travelPlan]").required = coming;
    form.querySelector("[name=travel]").required = planned;
    $("#arrival-date").required = $("#arrival-time").required = planned && travel !== "";
  }
  form.addEventListener("change", (event) => {
    // Most people driving come on the day itself.
    if (event.target.name === "travel" && event.target.value === "road" && !$("#arrival-date").value) {
      $("#arrival-date").value = "2027-02-14";
    }
    update();
  });

  const ticketSound = new Audio(config.ticketSound);
  ticketSound.preload = "auto";
  // Phones only allow sound that starts from a tap, so unlock it silently on "Send".
  function unlockSound() {
    ticketSound.muted = true;
    return ticketSound.play().then(() => ticketSound.pause()).catch(() => {});
  }

  function printTicket(data) {
    ticketSound.muted = false;
    ticketSound.currentTime = 0;
    ticketSound.play().catch(() => {});
    const coming = data.attending === "yes";
    const count = data.guestType === "family" ? Number(data.count) : 1;
    $("#thanks").textContent = coming ? "You're on the list!" : "We'll miss you.";
    $("#t-kind").textContent = coming ? "request the honour to join us" : "hereby owes the couple";
    $("#t-title").textContent = "One Treat";
    $("#t-title").hidden = coming; // only the I.O.U. ticket has a title
    $("#t-name").textContent = `${data.firstName} ${data.lastName}`;
    $("#t-when").hidden = !coming;
    $("#t-admits").textContent = coming ? `ADMITS ${count}` : "I.O.U.";
    form.hidden = true;
    $("#printer").hidden = false;
    $("#thanks").focus({ preventScroll: true });
    $("#printer").scrollIntoView({ block: "center" });
  }

  // text/plain keeps the request "simple", which Google Apps Script requires.
  async function post(data) {
    const response = await fetch(config.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  // ---------- Coming back: fill in the earlier reply ----------
  const REMEMBER = "rsvp-guest"; // name and number, kept only in this guest's browser
  let loadedFor = "";

  async function loadReply() {
    const phone = form.elements.phone.value.replace(/\D/g, "").slice(-10);
    const firstName = form.elements.firstName.value.trim();
    const key = `${phone} ${firstName.toLowerCase()}`;
    if (phone.length < 10 || !firstName || key === loadedFor) return;
    try {
      const { reply } = await post({ action: "lookup", phone, firstName });
      $("#welcome").hidden = !reply;
      if (!reply) return;
      loadedFor = key;
      for (const [name, value] of Object.entries(reply)) {
        if (value && name !== "phone" && form.elements[name]) form.elements[name].value = value;
      }
      update();
    } catch {
      // Not critical: they can still fill in the form.
    }
  }
  form.elements.phone.addEventListener("change", loadReply);
  form.elements.firstName.addEventListener("change", loadReply);

  try {
    const saved = JSON.parse(localStorage.getItem(REMEMBER));
    if (saved) {
      form.elements.phone.value = saved.phone;
      form.elements.firstName.value = saved.firstName;
      loadReply();
    }
  } catch {
    // Storage can be blocked; typing the number again works too.
  }

  $("#not-me").addEventListener("click", () => {
    localStorage.removeItem(REMEMBER);
    loadedFor = "";
    form.reset();
    $("#welcome").hidden = true;
    update();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector(".button");
    const data = Object.fromEntries(new FormData(form));
    button.disabled = true;
    status("One moment…");
    const unlocked = unlockSound();
    try {
      const result = await post(data);
      if (!result.ok) return status(result.error);
      status("");
      try {
        localStorage.setItem(REMEMBER, JSON.stringify({ phone: data.phone, firstName: data.firstName }));
      } catch {
        // see above
      }
      await unlocked;
      printTicket(data);
    } catch {
      status("We couldn't reach the server. Please try again.");
    } finally {
      button.disabled = false;
    }
  });

  $("#again").addEventListener("click", () => {
    ticketSound.pause();
    update();
    form.hidden = false;
    $("#printer").hidden = true;
  });
})();
