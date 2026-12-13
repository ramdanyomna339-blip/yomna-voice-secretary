(function () {
  "use strict";

  var shareButton = document.querySelector("[data-share]");
  var shareStatus = document.querySelector("[data-share-status]");
  var micStatus = document.querySelector("[data-mic-status]");
  var toast = document.querySelector("[data-toast]");
  var holo = document.querySelector("[data-holo]");
  var callState = document.querySelector("[data-call-state]");
  var installHint = document.querySelector("[data-install-hint]");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var toastTimer = 0;
  var pointerUntil = 0;
  var live = false;

  function pageUrl() {
    return window.location.href.split("#")[0];
  }

  function setShareStatus(message) {
    if (!shareStatus) return;
    shareStatus.replaceChildren(document.createTextNode(message));
  }

  function showManualCopy(url) {
    if (!shareStatus) return;
    var link = document.createElement("span");
    link.className = "share-url";
    link.dir = "ltr";
    link.textContent = url;
    shareStatus.replaceChildren(document.createTextNode("انسخ الرابط يدويًا"), link);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("aria-hidden", "true");
      field.style.position = "fixed";
      field.style.top = "0";
      field.style.insetInlineStart = "0";
      field.style.width = "2em";
      field.style.height = "2em";
      field.style.padding = "0";
      field.style.border = "0";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.focus();
      field.select();
      var copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (error) {
        copied = false;
      }
      field.remove();
      if (copied) resolve();
      else reject(new Error("copy failed"));
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return legacyCopy(text);
  }

  function onShare() {
    var url = pageUrl();
    var payload = {
      title: "سوكا — سكرتيرة يمنى الصوتية",
      text: "اتكلم مع سوكا، السكرتيرة الصوتية الذكية ليمنى رمضان",
      url: url
    };
    var shareAttempt = navigator.share
      ? navigator.share(payload)
      : Promise.reject(new Error("share unavailable"));

    shareAttempt.then(function () {
      setShareStatus("تم فتح المشاركة");
    }).catch(function (error) {
      if (error && error.name === "AbortError") return;
      copyText(url).then(function () {
        setShareStatus("تم نسخ الرابط");
      }).catch(function () {
        showManualCopy(url);
      });
    });
  }

  function setMic(state, text) {
    if (!micStatus) return;
    micStatus.dataset.state = state;
    micStatus.textContent = text;
  }

  function watchMic() {
    if (!window.isSecureContext) {
      setMic("insecure", "الميكروفون محتاج صفحة آمنة (HTTPS)");
      return;
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      setMic("unsupported", "المتصفح ده مش بيدعم الميكروفون");
      return;
    }
    var promptText = "هيطلب إذن الميكروفون لما تبدأ المكالمة مع سوكا";
    setMic("prompt", promptText);
    if (!navigator.permissions || typeof navigator.permissions.query !== "function") return;
    navigator.permissions.query({ name: "microphone" }).then(function (status) {
      var labels = {
        granted: "الميكروفون جاهز للكلام مع سوكا",
        denied: "الميكروفون مرفوض — فعّله من إعدادات المتصفح",
        prompt: promptText
      };
      function apply() {
        setMic(status.state, labels[status.state] || promptText);
      }
      apply();
      status.onchange = apply;
    }).catch(function () {
      setMic("prompt", promptText);
    });
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 3400);
  }

  function setLive(next) {
    live = !!next;
    if (holo) holo.classList.toggle("is-live", live);
    if (callState) callState.hidden = !live;
  }

  function readCall(root) {
    var buttons = root.querySelectorAll("button");
    var onCall = false;
    var idle = false;
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      var box = button.getBoundingClientRect();
      if (box.width < 8 || box.height < 8) continue;
      var label = (button.textContent || "").replace(/\s+/g, " ");
      if (/إنهاء|End/.test(label)) onCall = true;
      if (/بدء|Start/.test(label)) idle = true;
    }
    if (onCall) setLive(true);
    else if (idle) setLive(false);
  }

  function pressStart() {
    var widget = document.querySelector("elevenlabs-convai");
    var root = widget && widget.shadowRoot;
    if (!root) return false;
    if (typeof widget.startConversation === "function") {
      try {
        widget.startConversation();
        return true;
      } catch (error) {
        /* Fall through to the visible call button. */
      }
    }
    var buttons = root.querySelectorAll("button");
    var fallback = null;
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      var box = button.getBoundingClientRect();
      if (box.width < 8 || box.height < 8) continue;
      var label = (button.textContent || "").replace(/\s+/g, " ");
      if (/إنهاء|End/.test(label)) return true;
      if (/بدء|Start|مكالم|كلّم/.test(label)) {
        button.click();
        return true;
      }
      if (!fallback) fallback = button;
    }
    if (fallback) {
      fallback.click();
      return true;
    }
    return false;
  }

  function onChip(event) {
    var line = event.currentTarget.getAttribute("data-line") || "";
    var started = pressStart();
    var copiedNote = started
      ? "اتنسخت الجملة. قوليها لسوكا في المكالمة."
      : "اتنسخت الجملة. اضغطي بدء المكالمة وقوليها لسوكا.";
    copyText(line).then(function () {
      showToast(copiedNote);
    }).catch(function () {
      showToast(line);
    });
  }

  function watchWidget() {
    var widget = document.querySelector("elevenlabs-convai");
    if (!widget) return;
    document.addEventListener("elevenlabs-convai:call", function () {
      setLive(true);
    });
    var tries = 0;
    var timer = window.setInterval(function () {
      tries += 1;
      if (widget.shadowRoot) {
        window.clearInterval(timer);
        readCall(widget.shadowRoot);
        var frame = false;
        var observer = new MutationObserver(function () {
          if (frame) return;
          frame = true;
          window.requestAnimationFrame(function () {
            frame = false;
            readCall(widget.shadowRoot);
          });
        });
        observer.observe(widget.shadowRoot, {
          subtree: true,
          childList: true,
          characterData: true
        });
      } else if (tries > 40) {
        window.clearInterval(timer);
      }
    }, 250);
  }

  function applyTilt(x, y) {
    document.documentElement.style.setProperty("--tilt-x", String(x));
    document.documentElement.style.setProperty("--tilt-y", String(y));
    document.documentElement.style.setProperty("--glint-x", (32 + y * 2.2) + "%");
    document.documentElement.style.setProperty("--glint-y", (22 + x * 1.6) + "%");
  }

  function startTilt() {
    if (reduced) return;
    window.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      var nx = (event.clientX / window.innerWidth - 0.5) * 2;
      var ny = (event.clientY / window.innerHeight - 0.5) * 2;
      pointerUntil = performance.now() + 1400;
      applyTilt(ny * -6, nx * 8);
    });
    window.addEventListener("deviceorientation", function (event) {
      if (event.beta == null || event.gamma == null) return;
      pointerUntil = performance.now() + 1400;
      var x = Math.max(-8, Math.min(8, (event.beta - 40) / 6));
      var y = Math.max(-8, Math.min(8, event.gamma / 5));
      applyTilt(x, y);
    });
    var running = true;
    document.addEventListener("visibilitychange", function () {
      running = !document.hidden;
    });
    function idle(now) {
      if (running && performance.now() > pointerUntil) {
        var t = now / 1000;
        applyTilt(Math.sin(t * 0.55) * 4.2, Math.cos(t * 0.42) * 5.2);
      }
      window.requestAnimationFrame(idle);
    }
    window.requestAnimationFrame(idle);
  }

  function setupInstallHint() {
    if (!installHint) return;
    var standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    var ios = /iPhone|iPad|iPod/.test(window.navigator.userAgent);
    var dismissed = false;
    try {
      dismissed = window.sessionStorage.getItem("soka-install-hint") === "1";
    } catch (error) {
      dismissed = false;
    }
    if (!ios || standalone || dismissed) return;
    installHint.hidden = false;
    var dismiss = installHint.querySelector("[data-install-dismiss]");
    if (!dismiss) return;
    dismiss.addEventListener("click", function () {
      installHint.hidden = true;
      try {
        window.sessionStorage.setItem("soka-install-hint", "1");
      } catch (error) {
        /* Private mode can block session storage. */
      }
    });
  }

  function registerWorker() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {});
    });
  }

  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", onChip);
  });
  var callButton = document.querySelector("[data-call]");
  if (callButton) {
    callButton.addEventListener("click", function () {
      if (!pressStart()) showToast("اضغطي زر سوكا تحت عشان تبدئي المكالمة.");
    });
  }
  if (shareButton) shareButton.addEventListener("click", onShare);
  watchMic();
  watchWidget();
  startTilt();
  setupInstallHint();
  registerWorker();
})();
