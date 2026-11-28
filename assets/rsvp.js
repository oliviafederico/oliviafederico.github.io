// =====================================================================
//  RSVP form (rsvp.qmd / en-rsvp.qmd)
// =====================================================================
//  Where the replies go: paste the web-app URL of the Google Apps Script
//  (tools/rsvp-apps-script.gs) between the quotes. Each reply becomes a
//  row in the "RSVP" tab of your Google Sheet; a guest who replies again
//  updates their own row instead of adding a new one.
//  Leave it empty while testing: the form works, but nothing is saved.
// =====================================================================
const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycbzGZC5B8EfLxZUtPmlT1Gx9VkNgGiKyNT68tbU6_hdXvuvY6IeSZ04wEAKFPqrduqP3/exec";

window.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("rsvp-form");
  if (!form) return;
  const lang = document.body.classList.contains("page-it") ? "it" : "en";
  const KEY = "of-rsvp";
  const MAX_GUESTS = 2;   // ✎ party size is at most 2

  const T = {
    it: {
      guest: n => "Nome dell'ospite " + n,
      errName: "Scrivete il vostro nome e cognome.",
      errAttend: "Fateci sapere se ci sarete.",
      errNames: "Scrivete il nome di ogni ospite.",
      errFrom: "Diteci da dove arrivate.",
      errNotFound: "Non troviamo questo nome nella lista degli invitati: scrivetelo come appare sul vostro invito.",
      partner: "Nome del vostro accompagnatore",
      partnerLabel: "Insieme a",
      partnerPh: "Nome e cognome dell'accompagnatore (facoltativo)",
      howMany: "In quanti verrete?",
      notYou: "Non siete voi? Uscite e rientrate con il vostro nome",
      errPizza: "Manca la domanda più importante: l'ananas sulla pizza!",
      sending: "Invio…",
      send: "Invia RSVP",
      yesTitle: "Che gioia!",
      yesText: n => n > 1 ? "Abbiamo ricevuto la vostra risposta: vi aspettiamo in " + n + "!" : "Abbiamo ricevuto la vostra risposta: vi aspettiamo!",
      noTitle: "Ci mancherete",
      noText: "Grazie per avercelo fatto sapere. Brinderemo anche a voi.",
      test: "Modalità di prova: l'RSVP non è ancora collegato, quindi questa risposta non è stata salvata.",
      fail: "Qualcosa non ha funzionato. Riprovate tra poco, oppure scriveteci a ogsteinke@gmail.com o fe.ascoli@gmail.com.",
      summaryYes: n => "Ci sarete · " + n + (n > 1 ? " persone" : " persona"),
      summaryNo: "Non potrete esserci"
    },
    en: {
      guest: n => "Name of guest " + n,
      errName: "Please write your first and last name.",
      errAttend: "Please let us know whether you can come.",
      errNames: "Please write the name of each guest.",
      errFrom: "Please tell us where you're traveling from.",
      errNotFound: "We can't find that name on our guest list. Please write it as it appears on your invitation.",
      partner: "Your guest's name",
      partnerLabel: "Coming with",
      partnerPh: "Your guest's first and last name (optional)",
      howMany: "How many of you are coming?",
      notYou: "Not you? Sign out and come back in with your name",
      errPizza: "You missed the most important question: pineapple on pizza!",
      sending: "Sending…",
      send: "Send RSVP",
      yesTitle: "Wonderful!",
      yesText: n => n > 1 ? "We've received your reply: we can't wait to see all " + n + " of you." : "We've received your reply: we can't wait to see you!",
      noTitle: "You'll be missed",
      noText: "Thank you for letting us know. We'll raise a glass to you.",
      test: "Test mode: the RSVP isn't connected yet, so this reply was not saved.",
      fail: "Something went wrong. Please try again in a moment, or write to us at ogsteinke@gmail.com or fe.ascoli@gmail.com.",
      summaryYes: n => "Attending · " + n + (n > 1 ? " guests" : " guest"),
      summaryNo: "Not attending"
    }
  }[lang];

  const $ = id => document.getElementById(id);
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  const nameEl = $("rsvp-name"), countEl = $("rsvp-count"), extraEl = $("rsvp-extra-names");
  const yesBlock = $("rsvp-yes"), errEl = $("rsvp-err"), btn = $("rsvp-send");

  // ---------- "log in" by name: match the guest list (assets/guests-data.js) ----------
  // A guest record can carry: f = full name as on the invitation, p = their partner's
  // full name, plus = true when they may bring an unnamed guest. Either partner can log in.
  const lookup = name => (window.LA && window.LA.findGuest && name) ? window.LA.findGuest(name) : null;
  const countLabel = form.querySelector('label[for="rsvp-count"]');
  let rec = null;

  // the partner box sits right under the name: locked when the guest list names the partner,
  // empty (and optional) when it doesn't, so a guest can add who they're coming with
  extraEl.hidden = true;
  const partnerWrap = document.createElement("div");
  partnerWrap.className = "rsvp-partner";
  partnerWrap.innerHTML = '<label class="rsvp-label" for="rsvp-partner"></label><input id="rsvp-partner" class="rsvp-input" type="text" autocomplete="off">';
  const partnerEl = partnerWrap.querySelector("input");
  partnerWrap.querySelector("label").textContent = T.partnerLabel;
  partnerEl.placeholder = T.partnerPh;

  let hadPartner = false;
  function partnerName() { return partnerEl.value.trim(); }
  function syncCount(keep) {
    const has = !!partnerName();
    const was = +countEl.value;
    countEl.innerHTML = "";
    for (let i = 1; i <= (has ? 2 : 1); i++) { const o = document.createElement("option"); o.value = i; o.textContent = i; countEl.appendChild(o); }
    countEl.value = has ? (keep && hadPartner && was === 1 ? 1 : 2) : 1;
    hadPartner = has;
    countEl.hidden = !has; if (countLabel) { countLabel.hidden = !has; countLabel.textContent = T.howMany; }
  }
  function setParty(r, keep) {
    rec = r;
    partnerEl.value = r && r.p ? r.p : (keep ? partnerEl.value : "");
    partnerEl.readOnly = !!(r && r.p);
    syncCount(keep);
  }
  function drawExtra() {}
  partnerEl.addEventListener("input", () => syncCount(true));

  function attending() { const r = form.querySelector('input[name="attending"]:checked'); return r ? r.value : ""; }
  function syncAttend() { yesBlock.hidden = attending() !== "yes"; }
  form.querySelectorAll('input[name="attending"]').forEach(r => r.addEventListener("change", syncAttend));

  // the name typed at the entrance is the login; the name box is locked to it, with a way to change
  const guest = load("of-guest") || {};
  const last = load(KEY);
  const startRec = lookup(guest.name) || (last ? lookup(last.name) : null);
  const notYou = document.createElement("a");
  notYou.href = "#"; notYou.className = "rsvp-hint rsvp-notyou"; notYou.textContent = T.notYou; notYou.hidden = true;
  nameEl.insertAdjacentElement("afterend", notYou);
  notYou.insertAdjacentElement("afterend", partnerWrap);
  function lockName(r, typed) {
    nameEl.value = (r && r.f) || typed || nameEl.value;
    nameEl.readOnly = !!r; notYou.hidden = !r;
  }
  notYou.addEventListener("click", e => {
    e.preventDefault();
    try { localStorage.removeItem("of-guest"); localStorage.removeItem(KEY); } catch (err) {}
    location.replace("index.html");
  });
  nameEl.addEventListener("change", () => {
    const r = lookup(nameEl.value.trim());
    if (r) { lockName(r); setParty(r); }
  });

  // fill the form with an earlier reply (from this browser, or looked up in the sheet)
  function fill(d) {
    const r = form.querySelector('input[name="attending"][value="' + d.attending + '"]'); if (r) r.checked = true;
    if (!partnerEl.readOnly && d.partner) partnerEl.value = d.partner;
    syncCount(); if (d.guests) countEl.value = Math.min(d.guests, countEl.options.length);
    $("rsvp-email").value = d.email || ""; $("rsvp-diet").value = d.dietary || "";
    $("rsvp-from").value = d.from || ""; $("rsvp-arrive").value = d.arrive || ""; $("rsvp-leave").value = d.leave || ""; $("rsvp-where").value = d.stayingAt || "";
    $("rsvp-msg").value = d.message || "";
    const pz = form.querySelector('input[name="pizza"][value="' + (d.song || "") + '"]'); if (pz) pz.checked = true;
    syncAttend();
  }

  setParty(startRec);
  if (last) { lockName(startRec, last.name); fill(last); }
  else lockName(startRec, guest.name);
  syncAttend();

  function showDone(data, testMode) {
    const yes = data.attending === "yes";
    $("rsvp-done-title").textContent = yes ? T.yesTitle : T.noTitle;
    $("rsvp-done-text").textContent = yes ? T.yesText(data.guests) : T.noText;
    $("rsvp-done-summary").textContent = data.name + " · " + (yes ? T.summaryYes(data.guests) : T.summaryNo);
    const tm = $("rsvp-test"); tm.textContent = T.test; tm.hidden = !testMode;
    form.hidden = true; $("rsvp-done").hidden = false;
    $("rsvp-done").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // a guest who already replied sees their reply, with a link to change it
  if (last && last.sent) showDone(last, false);

  // on any phone or computer: look up this guest's (or their partner's) reply in the sheet
  if (startRec && RSVP_ENDPOINT) {
    const q = "?lookup=" + encodeURIComponent(startRec.f || guest.name || "") + "&partner=" + encodeURIComponent(startRec.p || "");
    fetch(RSVP_ENDPOINT + q).then(r => r.json()).then(res => {
      const d = res && res.rsvp;
      if (!d || !d.attending) return;
      // the partner on the invitation is shown as "coming with", whichever of the two replied
      if (startRec.p && d.name && d.name.toLowerCase() !== (startRec.f || "").toLowerCase()) d.partner = d.name;
      d.name = nameEl.value; d.sent = true;
      fill(d); save(KEY, Object.assign({}, d, { type: "rsvp" }));
      if (form.hidden || !$("rsvp-done").hidden || !last) showDone(d, false);
    }).catch(() => {});
  }
  $("rsvp-change").addEventListener("click", e => {
    e.preventDefault(); $("rsvp-done").hidden = true; form.hidden = false; nameEl.focus();
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    errEl.hidden = true;
    const fail = msg => { errEl.textContent = msg; errEl.hidden = false; };
    const name = nameEl.value.trim();
    if (name.split(/\s+/).filter(Boolean).length < 2) { nameEl.focus(); return fail(T.errName); }
    if (!rec) { const r = lookup(name); if (r) { lockName(r); setParty(r, true); } }
    if (!rec && window.GUEST_DATA && Object.keys(window.GUEST_DATA).length) { nameEl.focus(); return fail(T.errNotFound); }
    const att = attending();
    if (!att) return fail(T.errAttend);
    const guests = att === "yes" ? (+countEl.value || 1) : 0;
    const guestNames = guests === 2 && partnerName() ? [partnerName()] : [];
    if (att === "yes" && !$("rsvp-from").value.trim()) { $("rsvp-from").focus(); return fail(T.errFrom); }
    if (!form.querySelector('input[name="pizza"]:checked')) return fail(T.errPizza);

    const data = {
      type: "rsvp", at: new Date().toISOString(), lang, name, attending: att, guests, guestNames,
      // the partner on the invitation: lets the sheet keep ONE row per couple, whichever partner replies
      partner: (rec && rec.p) || partnerName(),
      email: $("rsvp-email").value.trim(),
      dietary: att === "yes" ? $("rsvp-diet").value.trim() : "",
      from: att === "yes" ? $("rsvp-from").value.trim() : "",
      arrive: att === "yes" ? $("rsvp-arrive").value : "",
      leave: att === "yes" ? $("rsvp-leave").value : "",
      stayingAt: att === "yes" ? $("rsvp-where").value.trim() : "",
      // pineapple on pizza: sent in the "song" field, so the Google Sheet script needs no change
      song: (form.querySelector('input[name="pizza"]:checked') || {}).value || "",
      message: $("rsvp-msg").value.trim(),
      enteredAs: guest.name || "",
      invited: rec ? (rec.p || rec.plus ? 2 : (rec.f ? 1 : "")) : ""
    };

    if (!RSVP_ENDPOINT) { save(KEY, Object.assign({}, data, { sent: false })); return showDone(data, true); }

    btn.disabled = true; btn.textContent = T.sending;
    fetch(RSVP_ENDPOINT, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(data) })
      .then(() => { save(KEY, Object.assign({}, data, { sent: true })); showDone(data, false); })
      .catch(() => fail(T.fail))
      .finally(() => { btn.disabled = false; btn.textContent = T.send; });
  });
});
