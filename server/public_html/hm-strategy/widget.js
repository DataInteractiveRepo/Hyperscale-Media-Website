/*!
 * Hyperscale Media · strategy call request widget
 * Opens a three-step pop-up from any element with [data-hm-strategy].
 * Step 1 (contact) is saved server-side before step 2 is shown, so the
 * enquiry is kept even if the visitor leaves. Steps 2 and 3 are optional.
 *
 * Script attributes:
 *   data-endpoint  base URL of the intake API (default /hm-strategy)
 *   data-privacy   URL of the privacy notice (link hidden when empty)
 *   data-fallback  email used if the API cannot be reached
 */
(function () {
  "use strict";
  if (window.__hmStrategy) return;
  window.__hmStrategy = true;

  var script = document.currentScript || document.querySelector("script[src*='hm-strategy/widget']");
  var cfg = {
    endpoint: ((script && script.getAttribute("data-endpoint")) || "/hm-strategy").replace(/\/$/, ""),
    privacy: (script && script.getAttribute("data-privacy")) || "",
    fallback: (script && script.getAttribute("data-fallback")) || "hello@hyperscalemedia.com.au",
  };

  var SERVICES = [
    "AI UGC / creator ads",
    "AI TV commercial / brand film",
    "Static and Video Ads",
    "Do it all for me",
    "Growth strategy / funnels",
    "Help me choose",
  ];
  var BUDGETS = [
    "Under A$1,500",
    "A$1,500 – A$3,000",
    "A$3,000 – A$7,500",
    "A$7,500 – A$15,000",
    "A$15,000+",
    "Not sure yet",
  ];
  var TIMING = ["Within 30 days", "1 – 3 months", "3+ months", "Just exploring"];
  var LISTEN = [
    {
      id: "current_marketing",
      q: "Who looks after your marketing today?",
      a: ["I do", "An agency", "Our in-house team", "A freelancer", "A mix of people", "No one yet"],
    },
    {
      id: "change_reason",
      q: "What’s prompting the change?",
      a: ["Slow responses", "Too few results", "Too expensive", "Quality or volume falls short", "We’re starting fresh", "Something else"],
    },
    {
      id: "top_priority",
      q: "What’s the one thing you need most from us?",
      a: ["Great customer service", "On-time delivery", "Quality content", "Honesty", "Value for money"],
    },
  ];

  function newKey() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  }

  // One enquiry per page load. Reopening resumes; reloading starts fresh.
  var state = {
    key: newKey(),
    step: 1,
    openedAt: 0,
    contact: { name: "", email: "", business: "", phone: "", ai_callback: false },
    brief: { services: [], budget: "", start_timing: "" },
    listen: { current_marketing: "", change_reason: "", top_priority: "" },
    source: "",
  };

  var host, root, lastFocus, busy = false;

  var CSS = [
    ":host{all:initial}",
    "*{box-sizing:border-box}",
    ".ov{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,7,16,.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .2s ease;font-family:Archivo,'Helvetica Neue',Arial,sans-serif;color:#eff4f6}",
    ".ov.on{opacity:1}",
    ".dlg{position:relative;width:100%;max-width:560px;max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:linear-gradient(180deg,#0b1a30,#081426);border:1px solid rgba(226,240,245,.17);border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 1px rgba(254,94,16,.08);padding:30px 28px 26px;transform:translateY(10px);transition:transform .2s ease}",
    ".ov.on .dlg{transform:none}",
    "@media (max-width:520px){.ov{padding:0;align-items:flex-end}.dlg{max-height:100dvh;border-radius:18px 18px 0 0;padding:26px 20px 22px}}",
    ".hud{font-family:'JetBrains Mono',SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:.14em;text-transform:uppercase}",
    ".top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px}",
    ".rec{display:inline-flex;align-items:center;gap:8px;color:#17b6ba}",
    ".rec i{width:7px;height:7px;border-radius:50%;background:#ff5e10;box-shadow:0 0 10px #ff5e10}",
    ".x{appearance:none;border:1px solid rgba(226,240,245,.17);background:transparent;color:#8fa3b5;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:18px;line-height:1}",
    ".x:hover,.x:focus-visible{color:#eff4f6;border-color:#eff4f6}",
    ".bar{display:flex;gap:6px;margin-bottom:22px}",
    ".bar span{flex:1;height:3px;border-radius:3px;background:rgba(226,240,245,.12)}",
    ".bar span.on{background:#ff5e10}",
    "h2{margin:0 0 8px;font-size:26px;line-height:1.1;font-weight:800;letter-spacing:-.01em}",
    "p.lead{margin:0 0 20px;color:#8fa3b5;font-size:15px;line-height:1.55}",
    "label.f{display:block;margin-bottom:14px}",
    "label.f>span{display:block;margin-bottom:6px;color:#8fa3b5}",
    "label.f>span b{color:#ff5e10;font-weight:400}",
    "input[type=text],input[type=email],input[type=tel]{width:100%;font:inherit;font-size:16px;color:#eff4f6;background:#050d1c;border:1px solid rgba(226,240,245,.17);border-radius:10px;padding:12px 14px;outline:none}",
    "input:focus{border-color:#17b6ba;box-shadow:0 0 0 3px rgba(23,182,186,.18)}",
    "input[aria-invalid=true]{border-color:#ff5e10}",
    ".err{color:#ff8a4d;font-size:13px;margin-top:6px;min-height:0}",
    ".chk{display:flex;gap:10px;align-items:flex-start;margin:4px 0 16px;cursor:pointer;color:#c9d5de;font-size:14px;line-height:1.45}",
    ".chk input{margin-top:3px;width:17px;height:17px;accent-color:#ff5e10;flex:none}",
    "fieldset{border:0;margin:0 0 18px;padding:0}",
    "legend{padding:0;margin-bottom:9px;color:#eff4f6;font-size:15px;font-weight:600}",
    "legend small{color:#8fa3b5;font-weight:400}",
    ".chips{display:flex;flex-wrap:wrap;gap:8px}",
    ".chip{appearance:none;font:inherit;font-size:14px;color:#c9d5de;background:#050d1c;border:1px solid rgba(226,240,245,.17);border-radius:999px;padding:9px 14px;cursor:pointer;text-align:left}",
    ".chip:hover{border-color:rgba(226,240,245,.35)}",
    ".chip[aria-pressed=true],.chip[aria-checked=true]{background:rgba(23,182,186,.14);border-color:#17b6ba;color:#eff4f6}",
    ".chip:focus-visible,.btn:focus-visible,.lnk:focus-visible{outline:2px solid #17b6ba;outline-offset:2px}",
    ".acts{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-top:22px}",
    ".btn{appearance:none;font:inherit;border:0;cursor:pointer;display:inline-flex;align-items:center;gap:10px;border-radius:999px;background:#ff5e10;color:#fff7f2;padding:14px 24px;box-shadow:0 0 0 1px rgba(255,94,16,.4),0 10px 30px rgba(254,83,1,.28)}",
    ".btn:hover{background:#fe5301}",
    ".btn[disabled]{opacity:.6;cursor:progress}",
    ".lnk{appearance:none;font:inherit;background:none;border:0;color:#8fa3b5;cursor:pointer;padding:8px 0;text-decoration:underline;text-underline-offset:3px}",
    ".lnk:hover{color:#eff4f6}",
    ".note{margin-top:16px;color:#5c6f80;font-size:12.5px;line-height:1.5}",
    ".note a{color:#17b6ba}",
    ".alert{border:1px solid rgba(255,94,16,.45);background:rgba(255,94,16,.08);color:#ffd9c6;border-radius:10px;padding:10px 12px;font-size:14px;margin-top:14px}",
    ".alert a{color:#fff}",
    ".tag{display:inline-block;margin-bottom:12px;color:#17b6ba}",
    ".hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}",
    ".done{text-align:center;padding:12px 0 4px}",
    ".done .ok{width:54px;height:54px;border-radius:50%;margin:0 auto 18px;display:flex;align-items:center;justify-content:center;background:rgba(23,182,186,.14);border:1px solid #17b6ba;color:#17b6ba;font-size:26px}",
    "@media (prefers-reduced-motion:reduce){.ov,.dlg{transition:none}}",
  ].join("");

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var ARROW = '<svg width="13" height="12" viewBox="0 0 13 12" fill="none" aria-hidden="true"><path d="M1 6h10M7.5 1.5 12 6l-4.5 4.5" stroke="currentColor" stroke-width="1.4"/></svg>';

  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function validPhone(v) {
    var d = v.replace(/[^\d+]/g, "");
    if (d.charAt(0) === "+") d = d.slice(1);
    return /^\d{8,15}$/.test(d);
  }

  function post(path, body) {
    body.key = state.key;
    body.source = state.source;
    body.page = location.pathname;
    body.elapsed_ms = Date.now() - state.openedAt;
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : 0;
    return fetch(cfg.endpoint + "/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined,
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok || !j || j.saved !== true) {
            var e = new Error((j && j.error) || "HTTP " + r.status);
            e.fields = j && j.fields;
            throw e;
          }
          return j;
        });
      })
      .finally(function () { if (t) clearTimeout(t); });
  }

  /* ———————————— rendering ———————————— */

  function bar() {
    var s = "";
    for (var i = 1; i <= 3; i++) s += '<span class="' + (i <= state.step ? "on" : "") + '"></span>';
    return '<div class="bar" aria-hidden="true">' + s + "</div>";
  }

  function top(label) {
    return '<div class="top"><span class="hud rec"><i></i>' + esc(label) + '</span><button class="x" type="button" data-act="close" aria-label="Close">×</button></div>';
  }

  function chips(name, options, selected, multi) {
    return '<div class="chips" role="' + (multi ? "group" : "radiogroup") + '">' + options.map(function (o) {
      var on = multi ? selected.indexOf(o) > -1 : selected === o;
      return '<button type="button" class="chip" data-chip="' + name + '" data-val="' + esc(o) + '" ' +
        (multi ? 'aria-pressed="' + on + '"' : 'role="radio" aria-checked="' + on + '"') + ">" + esc(o) + "</button>";
    }).join("") + "</div>";
  }

  function view1() {
    var c = state.contact;
    return top("Strategy call · Step 1 of 3") + bar() +
      '<h2 id="hm-t">Request a strategy call</h2>' +
      '<p class="lead">Tell us who you are and we’ll be in touch to arrange a 30-minute call about your first AI creative drop.</p>' +
      '<form novalidate data-form="contact">' +
      field("name", "Your name", "text", c.name, true, "name") +
      field("email", "Work email", "email", c.email, true, "email") +
      field("business", "Business", "text", c.business, true, "organization") +
      field("phone", "Phone <small style=\"color:#5c6f80;text-transform:none;letter-spacing:0\">(optional)</small>", "tel", c.phone, false, "tel") +
      '<label class="chk"><input type="checkbox" name="ai_callback"' + (c.ai_callback ? " checked" : "") + '><span>Call me back with Hyperscale’s AI assistant to get started sooner. <span style="color:#8fa3b5">Needs a valid phone number.</span></span></label>' +
      '<div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<div data-alert></div>' +
      '<div class="acts"><span></span><button class="btn hud" type="submit">Request my call ' + ARROW + "</button></div>" +
      '<p class="note">We’ll use these details to respond to this enquiry. No mailing lists.' +
      (cfg.privacy ? ' <a href="' + esc(cfg.privacy) + '" target="_blank" rel="noopener">Privacy notice</a>' : "") + "</p>" +
      "</form>";
  }

  function field(name, label, type, val, req, ac) {
    return '<label class="f"><span class="hud">' + label + (req ? " <b>*</b>" : "") + '</span><input type="' + type + '" name="' + name + '" value="' + esc(val) + '" autocomplete="' + ac + '"' + (req ? ' required aria-required="true"' : "") + (type === "email" ? ' inputmode="email"' : "") + '><div class="err" data-err="' + name + '"></div></label>';
  }

  function view2() {
    var b = state.brief;
    return top("Strategy call · Step 2 of 3") + bar() +
      '<span class="hud tag">Request saved ✓</span>' +
      '<h2 id="hm-t">Your priorities</h2>' +
      '<p class="lead">Three quick answers help us come prepared. You can skip this page.</p>' +
      '<form novalidate data-form="brief">' +
      '<fieldset><legend>What can we help with? <small>(choose any)</small></legend>' + chips("services", SERVICES, b.services, true) + '<div class="err" data-err="services"></div></fieldset>' +
      '<fieldset><legend>First project or monthly budget (AUD)</legend>' + chips("budget", BUDGETS, b.budget, false) + '<div class="err" data-err="budget"></div></fieldset>' +
      '<fieldset><legend>When would you like to start?</legend>' + chips("start_timing", TIMING, b.start_timing, false) + '<div class="err" data-err="start_timing"></div></fieldset>' +
      '<div data-alert></div>' +
      '<div class="acts"><button class="lnk" type="button" data-act="skip2">Skip this step</button><button class="btn hud" type="submit">Continue ' + ARROW + "</button></div>" +
      "</form>";
  }

  function view3() {
    var l = state.listen;
    return top("Strategy call · Step 3 of 3") + bar() +
      '<span class="hud tag">Optional</span>' +
      '<h2 id="hm-t">Help us understand you</h2>' +
      '<p class="lead">A good working relationship starts with listening. Answer any questions you like, and we’ll use them to shape our first conversation.</p>' +
      '<form novalidate data-form="listen">' +
      LISTEN.map(function (q) {
        return "<fieldset><legend>" + esc(q.q) + "</legend>" + chips(q.id, q.a, l[q.id], false) + "</fieldset>";
      }).join("") +
      '<div data-alert></div>' +
      '<div class="acts"><button class="lnk" type="button" data-act="skip3">Skip</button><button class="btn hud" type="submit">Send answers ' + ARROW + "</button></div>" +
      "</form>";
  }

  function view4() {
    var first = (state.contact.name || "").trim().split(/\s+/)[0];
    return top("Strategy call · Request received") +
      '<div class="done"><div class="ok" aria-hidden="true">✓</div>' +
      '<h2 id="hm-t">Thanks' + (first ? ", " + esc(first) : "") + '. We’ve got it.</h2>' +
      '<p class="lead">We’ll email ' + esc(state.contact.email) + " shortly to arrange a time for your 30-minute strategy call." +
      (state.contact.ai_callback ? " You asked for an AI assistant callback, so expect a call on the number you gave." : "") + "</p>" +
      '<button class="btn hud" type="button" data-act="close">Back to the site ' + ARROW + "</button></div>";
  }

  function render() {
    var d = root.querySelector(".dlg");
    d.innerHTML = [view1, view2, view3, view4][state.step - 1]();
    d.scrollTop = 0;
    var first = d.querySelector("input:not([type=checkbox]):not([tabindex='-1']), .chip, .btn");
    if (state.step === 1) {
      var empty = Array.prototype.filter.call(d.querySelectorAll("input[required]"), function (i) { return !i.value; })[0];
      first = empty || first;
    }
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 30);
  }

  function showAlert(html) {
    var a = root.querySelector("[data-alert]");
    if (a) a.innerHTML = html ? '<div class="alert" role="alert">' + html + "</div>" : "";
  }
  function setErr(name, msg) {
    var e = root.querySelector('[data-err="' + name + '"]');
    if (e) e.textContent = msg || "";
    var i = root.querySelector('input[name="' + name + '"]');
    if (i) i.setAttribute("aria-invalid", msg ? "true" : "false");
  }
  function setBusy(b, label) {
    busy = b;
    var btn = root.querySelector(".btn[type=submit]");
    if (btn) {
      btn.disabled = b;
      if (b) { btn.dataset.label = btn.innerHTML; btn.textContent = label || "Saving…"; }
      else if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
    }
  }
  function failMsg() {
    var subj = encodeURIComponent("Strategy call request");
    return "We couldn’t save that just now. Please try again, or email <a href=\"mailto:" + esc(cfg.fallback) + "?subject=" + subj + "\">" + esc(cfg.fallback) + "</a>.";
  }

  /* ———————————— step handlers ———————————— */

  function submitContact(form) {
    var c = state.contact;
    c.name = form.name.value.trim();
    c.email = form.email.value.trim();
    c.business = form.business.value.trim();
    c.phone = form.phone.value.trim();
    c.ai_callback = form.ai_callback.checked;
    var bad = null;
    function chk(n, ok, msg) { setErr(n, ok ? "" : msg); if (!ok && !bad) bad = n; }
    chk("name", c.name.length >= 2, "Please enter your name.");
    chk("email", validEmail(c.email), "Please enter a valid email address.");
    chk("business", c.business.length >= 2, "Please enter your business name.");
    chk("phone", c.ai_callback ? validPhone(c.phone) : (!c.phone || validPhone(c.phone)),
      c.ai_callback ? "Add a valid phone number for the AI callback, or untick it." : "Please check this phone number.");
    if (bad) { form[bad].focus(); return; }
    showAlert("");
    setBusy(true);
    post("contact", {
      name: c.name, email: c.email, business: c.business, phone: c.phone,
      ai_callback: c.ai_callback, website: form.website.value,
    }).then(function () {
      busy = false;
      state.step = 2;
      render();
    }).catch(function (e) {
      setBusy(false);
      if (e.fields) Object.keys(e.fields).forEach(function (k) { setErr(k, e.fields[k]); });
      else showAlert(failMsg());
    });
  }

  function submitBrief() {
    var b = state.brief, bad = false;
    setErr("services", b.services.length ? "" : (bad = true, "Choose at least one."));
    setErr("budget", b.budget ? "" : (bad = true, "Choose a budget range."));
    setErr("start_timing", b.start_timing ? "" : (bad = true, "Choose a start time."));
    if (bad) { showAlert("Please answer all three, or skip this step."); return; }
    showAlert("");
    setBusy(true);
    post("brief", { services: b.services, budget: b.budget, start_timing: b.start_timing, skipped: false })
      .then(function () { busy = false; state.step = 3; render(); })
      .catch(function () { setBusy(false); showAlert(failMsg()); });
  }

  function skipBrief() {
    // Record the skip quietly; the contact is already saved.
    post("brief", { skipped: true }).catch(function () {});
    state.step = 3;
    render();
  }

  function submitListen(skipped) {
    var l = state.listen;
    var any = l.current_marketing || l.change_reason || l.top_priority;
    if (skipped || !any) {
      post("listen", { skipped: true }).catch(function () {});
      state.step = 4;
      render();
      return;
    }
    setBusy(true, "Sending…");
    post("listen", { current_marketing: l.current_marketing, change_reason: l.change_reason, top_priority: l.top_priority, skipped: false })
      .then(function () { busy = false; state.step = 4; render(); })
      .catch(function () { setBusy(false); showAlert(failMsg()); });
  }

  /* ———————————— open / close ———————————— */

  function build() {
    host = document.createElement("div");
    host.id = "hm-strategy-root";
    root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    root.innerHTML = "<style>" + CSS + '</style><div class="ov" role="presentation"><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="hm-t"></div></div>';
    document.body.appendChild(host);

    var ov = root.querySelector(".ov");
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });
    root.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-act],[data-chip]") : null;
      if (!t || busy) return;
      var act = t.getAttribute("data-act");
      if (act === "close") return close();
      if (act === "skip2") return skipBrief();
      if (act === "skip3") return submitListen(true);
      var name = t.getAttribute("data-chip"), val = t.getAttribute("data-val");
      if (name) {
        if (name === "services") {
          var arr = state.brief.services, i = arr.indexOf(val);
          if (i > -1) arr.splice(i, 1); else arr.push(val);
          t.setAttribute("aria-pressed", String(i === -1));
          setErr("services", "");
        } else {
          var bucket = name in state.brief ? state.brief : state.listen;
          bucket[name] = bucket[name] === val ? "" : val; // tap again to clear
          Array.prototype.forEach.call(t.parentNode.children, function (c) {
            c.setAttribute("aria-checked", String(c.getAttribute("data-val") === bucket[name]));
          });
          setErr(name, "");
        }
      }
    });
    root.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var f = e.target, kind = f.getAttribute("data-form");
      if (kind === "contact") submitContact(f);
      else if (kind === "brief") submitBrief();
      else if (kind === "listen") submitListen(false);
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") trap(e);
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && e.target.classList && e.target.classList.contains("chip")) {
        var sib = e.key === "ArrowRight" ? e.target.nextElementSibling : e.target.previousElementSibling;
        if (sib) { e.preventDefault(); sib.focus(); }
      }
    });
  }

  function trap(e) {
    var f = root.querySelectorAll("button:not([disabled]),input:not([tabindex='-1']),a[href]");
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    var active = root.activeElement || document.activeElement;
    if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  var prevOverflow = "";
  function open(src) {
    if (!host) build();
    lastFocus = document.activeElement;
    if (!state.openedAt) state.openedAt = Date.now();
    if (state.step === 4) state.step = 4; // keep confirmation if already done
    state.source = src || state.source;
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    host.style.display = "";
    render();
    var ov = root.querySelector(".ov");
    requestAnimationFrame(function () { ov.classList.add("on"); });
  }

  function close() {
    if (!host) return;
    var ov = root.querySelector(".ov");
    ov.classList.remove("on");
    document.documentElement.style.overflow = prevOverflow;
    setTimeout(function () { host.style.display = "none"; }, 180);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest("[data-hm-strategy]") : null;
    if (!a) return;
    e.preventDefault();
    open(a.getAttribute("data-hm-strategy") || "cta");
  });

  window.HMStrategy = { open: open, close: close };
})();
