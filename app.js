(function () {
  "use strict";

  var shareButton = document.querySelector("[data-share]");
  var shareStatus = document.querySelector("[data-share-status]");
  var micStatus = document.querySelector("[data-mic-status]");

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

  function legacyCopy(url) {
    return new Promise(function (resolve, reject) {
      var field = document.createElement("textarea");
      field.value = url;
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

  function copyWithClipboard(url) {
    if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(url).catch(function () {
        return legacyCopy(url);
      });
    }
    return legacyCopy(url);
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
      copyWithClipboard(url).then(function () {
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

  if (shareButton) shareButton.addEventListener("click", onShare);
  watchMic();
})();
