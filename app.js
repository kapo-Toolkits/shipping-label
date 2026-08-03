// Shipping Label Generator — plain JS, no build step.
// Everything runs in the browser. Nothing is uploaded.

(function () {
  "use strict";

  var STORAGE_KEY = "shipping-label-fields";
  var fields = Array.prototype.slice.call(document.querySelectorAll(".field"));
  var trackingEl = document.querySelector('[data-key="tracking"]');
  var barcodeEl = document.getElementById("barcode");
  var qrEl = document.getElementById("qrcode");

  // ---- Persistence -------------------------------------------------------
  function load() {
    var data = {};
    try {
      data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
    } catch (e) {
      data = {};
    }
    fields.forEach(function (el) {
      var key = el.getAttribute("data-key");
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        el.textContent = data[key];
      }
    });
  }

  function save() {
    var data = {};
    fields.forEach(function (el) {
      data[el.getAttribute("data-key")] = el.textContent;
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      /* storage may be unavailable (private mode) — ignore */
    }
  }

  // ---- Barcode + QR ------------------------------------------------------
  function renderCodes() {
    var value = (trackingEl.textContent || "").trim();

    // Barcode (Code128). Requires a non-empty value.
    if (value && typeof JsBarcode === "function") {
      try {
        JsBarcode(barcodeEl, value, {
          format: "CODE128",
          displayValue: false, // tracking number shown in its own editable field
          margin: 0,
          height: 70,
          width: 2
        });
      } catch (e) {
        clearBarcode();
      }
    } else {
      clearBarcode();
    }

    // QR code — encode the tracking number.
    qrEl.innerHTML = "";
    if (value && typeof QRCode === "function") {
      try {
        new QRCode(qrEl, {
          text: value,
          width: 90,
          height: 90,
          correctLevel: QRCode.CorrectLevel.M
        });
      } catch (e) {
        qrEl.innerHTML = "";
      }
    }
  }

  function clearBarcode() {
    while (barcodeEl.firstChild) barcodeEl.removeChild(barcodeEl.firstChild);
  }

  // ---- Wire up fields ----------------------------------------------------
  fields.forEach(function (el) {
    el.addEventListener("input", function () {
      save();
      if (el === trackingEl) renderCodes();
    });
    // Paste as plain text so formatting can't leak in.
    el.addEventListener("paste", function (e) {
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData("text");
      document.execCommand("insertText", false, text);
    });
  });

  // ---- Toolbar -----------------------------------------------------------
  document.getElementById("printBtn").addEventListener("click", function () {
    window.print();
  });

  document.getElementById("clearBtn").addEventListener("click", function () {
    if (!window.confirm("Clear all fields?")) return;
    fields.forEach(function (el) { el.textContent = ""; });
    save();
    renderCodes();
    fields[0].focus();
  });

  // ---- Init --------------------------------------------------------------
  load();
  renderCodes();
})();
