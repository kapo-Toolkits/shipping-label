// Shipping Label Generator — plain JS, no build step.
// Everything runs in the browser. Nothing is uploaded.

(function () {
  "use strict";

  var STORAGE_KEY = "shipping-label-fields";
  var fields = Array.prototype.slice.call(document.querySelectorAll(".field"));
  var trackingEl = document.querySelector('[data-key="tracking"]');
  var barcodeEl = document.getElementById("barcode");
  var qrEl = document.getElementById("qrcode");
  var masterLabel = document.getElementById("label");
  var sheet = document.getElementById("print-sheet");
  var layoutSelect = document.getElementById("layoutSelect");
  var copiesInput = document.getElementById("copiesInput");

  // Per-layout print config. `zoom` scales the whole A5-base label (layout box
  // included) so that `perPage` copies physically fit the chosen sheet.
  var LAYOUTS = {
    "a5-1": { page: "148mm 210mm", margin: "0",   zoom: 1,    perPage: 1 },
    "a4-2": { page: "297mm 210mm", margin: "4mm", zoom: 0.9,  perPage: 2 }, // A4 landscape, 2 side by side
    "a4-4": { page: "210mm 297mm", margin: "4mm", zoom: 0.63, perPage: 4 }, // A4 portrait, 2x2
    "a6-1": { page: "105mm 148mm", margin: "0",   zoom: 0.7,  perPage: 1 }
  };
  var DEFAULT_LAYOUT = "a5-1";

  // A <style> element whose contents define the active @page size.
  var pageStyle = document.createElement("style");
  document.head.appendChild(pageStyle);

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
    if (data.__layout && LAYOUTS[data.__layout]) layoutSelect.value = data.__layout;
    if (data.__copies) copiesInput.value = data.__copies;
  }

  function save() {
    var data = {};
    fields.forEach(function (el) {
      data[el.getAttribute("data-key")] = el.textContent;
    });
    data.__layout = layoutSelect.value;
    data.__copies = copiesInput.value;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      /* storage may be unavailable (private mode) — ignore */
    }
  }

  // ---- Barcode + QR (live master) ----------------------------------------
  function renderCodes() {
    var value = (trackingEl.textContent || "").trim();
    drawBarcode(barcodeEl, value);
    drawQR(qrEl, value);
  }

  function drawBarcode(svgEl, value) {
    while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
    if (value && typeof JsBarcode === "function") {
      try {
        JsBarcode(svgEl, value, {
          format: "CODE128",
          displayValue: false, // tracking number shown in its own editable field
          margin: 0,
          height: 70,
          width: 2
        });
      } catch (e) {
        while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
      }
    }
  }

  function drawQR(el, value) {
    el.innerHTML = "";
    if (value && typeof QRCode === "function") {
      try {
        new QRCode(el, {
          text: value,
          width: 90,
          height: 90,
          correctLevel: QRCode.CorrectLevel.M
        });
      } catch (e) {
        el.innerHTML = "";
      }
    }
  }

  // ---- Print-sheet: clone the label N times for the chosen layout --------
  function applyPageStyle(cfg) {
    pageStyle.textContent = "@page { size: " + cfg.page + "; margin: " + cfg.margin + "; }";
  }

  function currentCopies() {
    var n = parseInt(copiesInput.value, 10);
    if (isNaN(n) || n < 1) n = 1;
    if (n > 50) n = 50;
    return n;
  }

  function buildPrintSheet() {
    var cfg = LAYOUTS[layoutSelect.value] || LAYOUTS[DEFAULT_LAYOUT];
    applyPageStyle(cfg);

    var value = (trackingEl.textContent || "").trim();
    var copies = currentCopies();

    sheet.innerHTML = "";
    for (var i = 0; i < copies; i++) {
      var cell = document.createElement("div");
      cell.className = "print-cell";
      cell.style.setProperty("--z", cfg.zoom);

      var clone = masterLabel.cloneNode(true);
      clone.removeAttribute("id");

      // Make the copy static (not editable) and drop duplicate ids.
      Array.prototype.forEach.call(
        clone.querySelectorAll("[contenteditable]"),
        function (el) { el.setAttribute("contenteditable", "false"); }
      );
      var bc = clone.querySelector(".barcode");
      var qr = clone.querySelector(".qr");
      if (bc) bc.removeAttribute("id");
      if (qr) { qr.removeAttribute("id"); qr.innerHTML = ""; }

      cell.appendChild(clone);
      sheet.appendChild(cell);

      // Regenerate codes inside the clone (canvas content doesn't survive cloneNode).
      if (bc) drawBarcode(bc, value);
      if (qr) drawQR(qr, value);
    }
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
  layoutSelect.addEventListener("change", function () {
    // Default the copies count to "fill one page" for the chosen layout.
    var cfg = LAYOUTS[layoutSelect.value] || LAYOUTS[DEFAULT_LAYOUT];
    copiesInput.value = cfg.perPage;
    applyPageStyle(cfg);
    save();
  });

  copiesInput.addEventListener("input", save);

  document.getElementById("printBtn").addEventListener("click", function () {
    buildPrintSheet();
    window.print();
  });

  document.getElementById("clearBtn").addEventListener("click", function () {
    if (!window.confirm("Clear all fields?")) return;
    fields.forEach(function (el) { el.textContent = ""; });
    save();
    renderCodes();
    fields[0].focus();
  });

  // Also rebuild for the browser's own print (Ctrl/Cmd+P).
  window.addEventListener("beforeprint", buildPrintSheet);

  // ---- Init --------------------------------------------------------------
  load();
  applyPageStyle(LAYOUTS[layoutSelect.value] || LAYOUTS[DEFAULT_LAYOUT]);
  renderCodes();
})();
