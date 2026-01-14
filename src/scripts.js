import anime from "animejs";
import "import-jquery";
import jquery from "jquery";
import "jquery-ui-bundle";
import "jquery-ui-bundle/jquery-ui.css";
import * as PIXI from "pixi.js";
import addSkins from "./add-skins.json";
import skinCategoriesImport from "./skin-categories.json";

// Flickering chat in 1v1 mode
// Make modals dark in dark mode
// More space for text
// Search for "// FIX"

window.$ = jquery;

window.jQuery = jquery;

const DAMPING = -0.05;
const BADGE_COUNT = 61;
const LOAD_COOLDOWN = 10;
var skinCategoriesImport_categories = skinCategoriesImport.categories;
const SERVER_URL = "http://localhost:8000";

function loadBadges() {
  const badgeSelect = document.getElementById("badge-select");
  const currentBadge = parseInt(localStorage.getItem("badge") || 0);
  const empty = document.createElement("span");
  empty.classList.add("empty");
  empty.textContent = "NONE";
  if (!currentBadge) {
    empty.classList.add("selected");
  }
  empty.addEventListener("click", () => {
    localStorage.setItem("badge", 0);
    document.querySelectorAll("#badge-select .selected").forEach((el) => {
      el.classList.remove("selected");
    });
    empty.classList.add("selected");
    cachedSkins[-1] = selectedSkin;
    var [D] = skinPreviews;
    const updatedPreview = htmlSkinPreview(-1, 150, true);
    if (D.parentNode !== null) {
      D.parentNode.replaceChild(updatedPreview, D);
      skinPreviews[0] = updatedPreview;
    }
  });

  badgeSelect.appendChild(empty);

  for (let i = 1; i <= BADGE_COUNT; i++) {
    const imgNode = document.createElement("img");
    imgNode.src = `img/badges/${i}.png`;

    if (currentBadge && i === currentBadge) {
      imgNode.classList.add("selected");
    }

    badgeSelect.appendChild(imgNode);

    imgNode.addEventListener("click", () => {
      localStorage.setItem("badge", i);
      document.querySelectorAll("#badge-select .selected").forEach((el) => {
        el.classList.remove("selected");
      });
      imgNode.classList.add("selected");
      cachedSkins[-1] = selectedSkin;
      var [D] = skinPreviews;
      const updatedPreview = htmlSkinPreview(-1, 150, true);
      if (D.parentNode !== null) {
        D.parentNode.replaceChild(updatedPreview, D);
        skinPreviews[0] = updatedPreview;
      }
    });
  }
}

loadBadges();

function saveAs(data, filename = "download") {
  // Get global context (window, self, global)
  const globalScope =
    typeof window === "object" && window.window === window
      ? window
      : typeof self === "object" && self.self === self
        ? self
        : typeof global === "object" && global.global === global
          ? global
          : undefined;

  // Helper to trigger a click on an anchor
  function triggerClick(node) {
    setTimeout(() => {
      return node.dispatchEvent(new MouseEvent("click"));
    }, 0);
  }

  // Helper to check for cross-origin URLs
  function isCrossOrigin(url) {
    try {
      const u = new URL(url, location);
      return u.origin !== location.origin;
    } catch {
      return false;
    }
  }

  if (
    typeof HTMLAnchorElement !== "undefined" &&
    "download" in HTMLAnchorElement.prototype
  ) {
    const a = document.createElement("a");
    a.rel = "noopener";
    a.download = filename;
    if (typeof data === "string") {
      a.href = data;
      if (isCrossOrigin(data)) {
        // Open cross-origin URLs in a new tab
        a.target = "_blank";
      }
      triggerClick(a);
    } else {
      // Blob or File
      const url = (globalScope.URL || globalScope.webkitURL).createObjectURL(
        data,
      );
      a.href = url;
      triggerClick(a);
      setTimeout(() => {
        (globalScope.URL || globalScope.webkitURL).revokeObjectURL(url);
      }, 40000);
    }
    return;
  }

  // Fallback: Open in new tab/window
  if (typeof data === "string") {
    window.open(data, "_blank");
  }
}

const MainLoop = (() => {
  let c = 1000 / 60;
  let d = 0;
  let e = 0;
  let f = 60;
  let g = 0.9;
  let h = 1000;
  let i = 0;
  let j = 0;
  let k = 0;
  let l = 0;
  let m = false;
  let n = false;
  let o = false;
  let p = typeof window === "object" ? window : globalThis;
  let q =
    p.requestAnimationFrame ||
    (() => {
      let a = Date.now();
      let b;
      let d;
      return (e) => {
        b = Date.now();
        d = Math.max(0, c - (b - a));
        a = b + d;
        return setTimeout(() => {
          e(b + d);
        }, d);
      };
    })();
  let r = p.cancelAnimationFrame || clearTimeout;
  let s = () => {};
  let t = s;
  let u = s;
  let v = s;
  let w = s;
  let x;

  function mainLoopFrame(a) {
    x = q(mainLoopFrame);
    if (!(a < e + l)) {
      d += a - e;
      e = a;
      t(a, d);
      if (a > i + h) {
        f = (g * j * 1000) / (a - i) + (1 - g) * f;
        i = a;
        j = 0;
      }
      j++;
      k = 0;
      while (d >= c) {
        u(c);
        d -= c;
        if (++k >= 240) {
          o = true;
          break;
        }
      }
      v(d / c);
      w(f, o);
      o = false;
    }
  }

  return {
    getSimulationTimestep: () => {
      return c;
    },
    setSimulationTimestep: function (a) {
      c = a;
      return this;
    },
    getFPS: () => {
      return f;
    },
    getMaxAllowedFPS: () => {
      return 1000 / l;
    },
    setMaxAllowedFPS: function (a) {
      if (typeof a === "undefined") {
        a = Infinity;
      }
      if (a === 0) {
        this.stop();
      } else {
        l = 1000 / a;
      }
      return this;
    },
    resetFrameDelta: () => {
      var a = d;
      d = 0;
      return a;
    },
    setBegin: function (a) {
      t = a || t;
      return this;
    },
    setUpdate: function (a) {
      u = a || u;
      return this;
    },
    setDraw: function (a) {
      v = a || v;
      return this;
    },
    setEnd: function (a) {
      w = a || w;
      return this;
    },
    start: function () {
      if (!n) {
        n = true;
        x = q((a) => {
          v(1);
          m = true;
          e = a;
          i = a;
          j = 0;
          x = q(mainLoopFrame);
        });
      }
      return this;
    },
    stop: function () {
      m = false;
      n = false;
      r(x);
      return this;
    },
    isRunning: () => {
      return m;
    },
  };
})();

var z;
var V;
var opcode;
var v;
var regions;
var L;
var W;
var D;
var P;
var R;
var g;
var q;
var m;
var h;
var U;
var t;
var j;
var a;
var B;
var C;
var p;
var Y;
var o;
var Z;
var F;
var K;
var n;
var f;
var T;
var Q;
var minimapCanvas;
var minimapCanvasContext;
var J;
var x;
var S;
var b;
var X;
var H;
var r;
var M;
var u;
var E;
var _;
var i;
var w;
var deflyServer = "http://s.defly.io";
var serverUri = "192.168.0.12:3000";
var websocketConnections = {};
var A = {};
var O = false;
var e = 0;
var N = false;
var zz = 1;
var Vz = 0;
var lz = 0;
var Dz = [];
var vz = 0;
var cz = 0;
var Pz = 0;
var Lz = [];
var Wz = [];
var gz = 0;
var qz = 0;
var mz = 0;
var hz = 0;
var Uz = {};
var tz = false;
var jz = 20;
var az = [];
var Bz = [];
var Cz = [];
var pz = 0;
var Yz = 0;
var oz = -1;
var Zz = 0;
var Fz = false;
var Kz = 0;
var nz = {};
var fz = {};
var cachedSkins = {};
var selectedSkin = localStorage.getItem("playerSkin") || 1;
var selectedColor = localStorage.getItem("playerSkinColor") || -1;
var googleLoggedIn = false;
var facebookLoggedIn = false;
var xz = false;
var Sz = 0;
var Rz = 0;
var yz = 0;
var bz = 0;
var Xz = 0;
var Hz = false;
var rz = 0;
var Mz = [8, 8, 8, 8, 8, 8, 8];
var uz = 0;
var Ez = 0;
function _z() {
  var z = new Date();
  return (
    (z.getMonth() == 9 && z.getDate() == 31) ||
    (z.getMonth() == 10 && z.getDate() == 1)
  );
}
var playerLine;
var wz;
var Gz;
var kz;
var Iz;
var Az;
var Oz;
var ez;
var Nz;
var zV;
var lengthOfLine;
var lV;
var DV;
var vV = false;
var cV = false;
var PV = false;
var LV = false;
var WV = false;
var gV = 2;
var qV = false;
var mV = false;
var hV = false;
var UV = false;
var tV = false;
var kothCoordinates = null;
var aV = false;
var BV = false;
var CV = false;
var isTourneyOrganizer = false;
var YV = false;
var oV = false;
var ZV = 0;
var FV = false;
var initialGameMode = 0;
var nV = 2;
var fV = 9;
var TV = 48;
var $V = 24;
var QV = 0.6763066483560869;
var dV = 0.1;
var sV = 0;
var JV = 0;
var xV = 0;
var SV = false;
var RV = {};
var yV = {};
var bV = {};
var XV = {};
var HV = -1;
var rV = -1;
var MV = -1;
var uV = {};
var EV = {};
var _V = 0;
var iV = 0;
var wV = 4;
var GV = QV / 0.5036440950091954;
var colors1 = [
  4021759, 9587711, 16144895, 16736174, 16594229, 16747050, 9698816, 1630751,
  32823, 65468, 5625343,
];
var colors2 = [
  4021759, 16594229, 32823, 16747050, 9587711, 5625343, 1630751, 16144895,
  16252714, 16736174, 9698816, 65468,
];
var AV = colors2.slice();
var defuseColors = [5066061, 4021759, 16594229];
var colorNames = [
  "Blue",
  "Red",
  "Dark Green",
  "Orange",
  "Purple",
  "Sky Blue",
  "Green",
  "Pink",
  "Yellow",
  "Rose",
  "Lime",
  "Turquoise",
];
var colorNamesNew = colorNames.slice();
var zl = false;
var Vl = ["", "Blue", "Red"];
var superpowers = [
  "Dual Fire",
  "Speed Boost",
  "Clone",
  "Shield",
  "Flashbang",
  "Teleport",
  "Grenade",
];
var Dl = [10, 10, 10, 10, 10, 1, 10];
var vl = [30, 30, 30, 30, 30, 30, 30];
var cl = {};
function generateColor(z) {
  if (cl[z]) {
    return cl[z];
  }
  if (uV[z]) {
    cl[z] = AV[uV[z] - 1];
    return cl[z];
  }
  if (z == HV && selectedColor >= 0) {
    cl[z] = colors1[selectedColor];
    return cl[z];
  }
  do {
    var V = colors1[Math.floor(Math.random() * colors1.length)];
  } while (z != HV && cl[HV] == V);
  cl[z] = V;
  return V;
}
function generateColorWithTeams(z) {
  return AV[z - 1];
}
var keyboardCommands = {
  MUP: "Move up",
  MDOWN: "Move down",
  MLEFT: "Move left",
  MRIGHT: "Move right",
  SHOOT: "Shoot",
  BUILD: "Build",
  SUPERPOWER: "Superpower",
  TLEFT: "Turn left",
  TRIGHT: "Turn right",
  TEAMMATES: "Show teammates",
  MOVEWMOUSE: "Move with mouse",
};
var customKeyboardCommands = {
  MUP: [
    {
      code: "KeyW",
      keyCode: 87,
    },
    {
      code: "ArrowUp",
      keyCode: 38,
    },
  ],
  MDOWN: [
    {
      code: "KeyS",
      keyCode: 83,
    },
    {
      code: "ArrowDown",
      keyCode: 40,
    },
  ],
  MLEFT: [
    {
      code: "KeyA",
      keyCode: 65,
    },
    {
      code: "ArrowLeft",
      keyCode: 37,
    },
  ],
  MRIGHT: [
    {
      code: "KeyD",
      keyCode: 68,
    },
    {
      code: "ArrowRight",
      keyCode: 39,
    },
  ],
  SHOOT: [
    {
      button: 0,
    },
  ],
  BUILD: [
    {
      button: 2,
    },
    {
      code: "Space",
      keyCode: 32,
    },
  ],
  SUPERPOWER: [
    {
      code: "KeyE",
      keyCode: 69,
    },
    {
      code: "ShiftRight",
      keyCode: 16,
    },
  ],
  TLEFT: [],
  TRIGHT: [],
  TEAMMATES: [
    {
      code: "Tab",
      keyCode: 9,
    },
  ],
  MOVEWMOUSE: [
    {
      code: "KeyC",
      keyCode: 67,
    },
  ],
};
var servers = {
  EU1: "Europe",
  EU2: "Europe Central",
  USE1: "US East",
  USW1: "US West",
  TOK1: "Asia East",
  SA1: "South America",
  RU1: "Russia",
  TR: "Tournament",
  AU: "Australia",
  LOCAL: "Local",
};
function ml(z) {
  return z;
}
var hl;
hl = document.createElement("canvas").getContext("2d", {
  willReadFrequently: true,
});
var Ul =
  (window.devicePixelRatio || 1) /
  (hl.webkitBackingStorePixelRatio ||
    hl.mozBackingStorePixelRatio ||
    hl.msBackingStorePixelRatio ||
    hl.oBackingStorePixelRatio ||
    hl.backingStorePixelRatio ||
    1);
function tl() {
  var z = {
    dpi: 96,
    dpcm: 96 / 2.54,
  };
  function V() {
    if (typeof window == "undefined") {
      return 0;
    } else {
      return (
        +window.devicePixelRatio ||
        Math.sqrt(screen.deviceXDPI * screen.deviceYDPI) / z.dpi ||
        0
      );
    }
  }
  return {
    dppx: V,
    dpi: () => {
      return V() * z.dpi;
    },
    dpcm: () => {
      return V() * z.dpcm;
    },
  };
}
var jl = tl().dpcm();
function al(z) {
  zz = z;
  if (z == 1) {
    document
      .getElementById("button-quality-high")
      .classList.remove("unselected");
  } else {
    document.getElementById("button-quality-high").classList.add("unselected");
  }
  if (z == 0.8) {
    document
      .getElementById("button-quality-medium")
      .classList.remove("unselected");
  } else {
    document
      .getElementById("button-quality-medium")
      .classList.add("unselected");
  }
  if (z == 0.6) {
    document
      .getElementById("button-quality-low")
      .classList.remove("unselected");
  } else {
    document.getElementById("button-quality-low").classList.add("unselected");
  }
  try {
    if (typeof Storage != "undefined") {
      localStorage.setItem("quality", z);
    }
  } catch (z) {}
  if (h) {
    h.resolution = zz * Ul;
    if (h.rootRenderTarget) {
      h.rootRenderTarget.resolution = zz * Ul;
    }
    kc();
  }
}
function Bl(z, V) {
  var l = V < 0 ? 0 : 255;
  var D = V < 0 ? V * -1 : V;
  var v = z >> 16;
  var c = (z >> 8) & 255;
  var P = z & 255;
  return (
    (Math.round((l - v) * D) + v) * 65536 +
    (Math.round((l - c) * D) + c) * 256 +
    (Math.round((l - P) * D) + P)
  );
}
function Cl(z) {
  return z
    .replace(/&/g, "&amp;")
    .replace(/>/g, "&gt;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
}
var pl = [];
var Yl = {};
function ol(z, V) {
  for (
    var l = (z = z
        .replace(
          /[â–ˆâ¸»ååï·½ð’«à¯µá€ª\u00AD\u200A\u200B\u200C\u200D\u200E\u200F\u2060\ufeffÖ¼\u05BC\u202e\u202f]/g,
          "",
        )
        .replace(/ðŸ–•/g, "")
        .replace(/\u0391/g, "A")
        .replace(/\u0392/g, "B")
        .replace(/\u0395/g, "E")
        .replace(/\u0396/g, "Z")
        .replace(/\u0397/g, "H")
        .replace(/\u039A/g, "K")
        .replace(/\u039C/g, "M")
        .replace(/\u039D/g, "N")
        .replace(/\u039F/g, "O")
        .replace(/\u03A1/g, "P")
        .replace(/\u03A4/g, "T")
        .replace(/\u03A5/g, "Y")
        .replace(/\u03A7/g, "X")
        .replace(/\u03BF/g, "o")
        .replace(/\u0415/g, "E")
        .replace(/\u0405/g, "S")
        .replace(/\u0410/g, "A")
        .replace(/\u0412/g, "B")
        .replace(/\u041A/g, "K")
        .replace(/\u041C/g, "M")
        .replace(/\u041D/g, "H")
        .replace(/\u041E/g, "O")
        .replace(/\u0420/g, "P")
        .replace(/\u0421/g, "C")
        .replace(/\u0422/g, "T")
        .replace(/\u0425/g, "X")).split(" "),
      D = 0;
    D < l.length;
    D++
  ) {
    var v = l[D].toUpperCase();
    var c = (v.match(/[a-zA-Z0-9]/) || []).pop();
    if (Yl[c] !== undefined) {
      for (var P = 0; P < Yl[c].length; P++) {
        var L = Yl[c][P];
        if (v.indexOf(L) != -1) {
          l[D] = V;
        }
      }
    }
  }
  z = l.join(" ");
  return z;
}
(() => {
  for (var z = 0; z < pl.length; z++) {
    var V = pl[z].toUpperCase();
    var l = V.charAt(0);
    if (V.indexOf(" ") !== -1) {
      l = " ";
    }
    if (Yl[l] === undefined) {
      Yl[l] = [];
    }
    Yl[l].push(V);
  }
})();

var Zl = false;

var Fl =
  (() => {
    var z = navigator.userAgent || navigator.vendor || window.opera;
    return (
      !!/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino|android|ipad|playbook|silk/i.test(
        z,
      ) ||
      !!/1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw-(n|u)|c55\/|capi|ccwa|cdm-|cell|chtm|cldc|cmd-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc-s|devi|dica|dmob|do(c|p)o|ds(12|-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(-|_)|g1 u|g560|gene|gf-5|g-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd-(m|p|t)|hei-|hi(pt|ta)|hp( i|ip)|hs-c|ht(c(-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i-(20|go|ma)|i230|iac( |-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|-[a-w])|libw|lynx|m1-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|-([1-8]|c))|phil|pire|pl(ay|uc)|pn-2|po(ck|rt|se)|prox|psio|pt-g|qa-a|qc(07|12|21|32|60|-[2-7]|i-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h-|oo|p-)|sdk\/|se(c(-|0|1)|47|mc|nd|ri)|sgh-|shar|sie(-|m)|sk-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h-|v-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl-|tdg-|tel(i|m)|tim-|t-mo|to(pl|sh)|ts(70|m-|m3|m5)|tx-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas-|your|zeto|zte-/i.test(
        z.substr(0, 4),
      )
    );
  })() ||
  (navigator.platform === "MacIntel" &&
    navigator.maxTouchPoints !== undefined &&
    navigator.maxTouchPoints > 1);
var Kl =
  navigator.userAgent.indexOf("Safari") !== -1 &&
  navigator.userAgent.indexOf("Chrome") === -1 &&
  navigator.userAgent.indexOf("Chromium") === -1;
var nl = Fl && Kl;
var fl = document.referrer.indexOf("kongregate.com") !== -1;
var Tl = document.referrer.indexOf("newgrounds.com") !== -1;
var $l =
  document.referrer.indexOf("crazygames.com") !== -1 ||
  document.referrer.indexOf("speelspelletjes.nl") !== -1 ||
  document.referrer.indexOf("gioca.re") !== -1 ||
  document.referrer.indexOf(" onlinegame.co.id") !== -1 ||
  document.referrer.indexOf("1001juegos.com") !== -1 ||
  document.referrer.indexOf("crazygames.fr") !== -1 ||
  document.referrer.indexOf("crazygames.ru") !== -1 ||
  document.referrer.indexOf("crazygames.com.br") !== -1;

var Ql =
  document.referrer.indexOf("pacogames.com") !== -1 ||
  document.referrer.indexOf("gamearter.com") !== -1;

function dl(z, V, l) {
  var D = document.createElement("div");
  D.className = `alert-popup${V ? ` ${V}` : ""}`;
  var v = document.createElement("div");
  v.className = "popup-outer";
  D.appendChild(v);
  var c = document.createElement("div");
  c.className = "wrapper";
  D.appendChild(c);
  var P = document.createElement("div");
  P.innerHTML = z;
  c.appendChild(P);
  var L = document.createElement("div");
  function W() {
    anime({
      targets: D,
      duration: 100,
      easing: "easeInQuad",
      opacity: [1, 0],
      complete: () => {
        document.body.removeChild(D);
        if (typeof l == "function") {
          l();
        }
      },
    });
  }
  L.className = "close-button";
  L.textContent = "OK";
  c.appendChild(L);
  document.body.appendChild(D);
  anime({
    targets: D,
    duration: 100,
    easing: "easeInQuad",
    opacity: [0, 1],
  });
  v.addEventListener("click", W);
  L.addEventListener("click", W);
}

function sl(z, V, l) {
  var D = document.createElement("div");
  D.className = "confirm-popup" + (V ? " " + V : "");
  var v = document.createElement("div");
  v.className = "popup-outer";
  D.appendChild(v);
  var c = document.createElement("div");
  c.className = "wrapper";
  D.appendChild(c);
  var P = document.createElement("div");
  P.innerHTML = z;
  c.appendChild(P);
  var L = document.createElement("div");
  L.className = "yes-button";
  L.textContent = "YES";
  var W = document.createElement("div");
  function g(z) {
    anime({
      targets: D,
      duration: 100,
      easing: "easeInQuad",
      opacity: [1, 0],
      complete: () => {
        document.body.removeChild(D);
        if (typeof l == "function") {
          l(z);
        }
      },
    });
  }
  W.className = "no-button";
  W.textContent = "NO";
  c.appendChild(L);
  c.appendChild(W);
  document.body.appendChild(D);
  anime({
    targets: D,
    duration: 100,
    easing: "easeInQuad",
    opacity: [0, 1],
  });
  L.addEventListener("click", () => {
    return g(true);
  });
  W.addEventListener("click", () => {
    return g(false);
  });
}
function getWebsocketUri(z) {
  if (
    window.location.protocol.toLowerCase() === "https:" ||
    z.includes("localhost") ||
    z.includes("192.") ||
    z.includes("172.")
  ) {
    return `ws://${z}`;
  } else {
    return `wss://${z.replace(":", "/")}`;
  }
}
function checkServerPing(server) {
  websocketConnections[server] = new WebSocket(
    getWebsocketUri(regions[server].uri),
  );
  websocketConnections[server].binaryType = "arraybuffer";
  websocketConnections[server].pings = [];
  websocketConnections[server].sendPing = function () {
    this.lastPingTime = Date.now();
    this.send(Uint8Array.of(99));
  };
  websocketConnections[server].addEventListener("open", (z) => {
    z.target.sendPing();
  });
  websocketConnections[server].addEventListener("error", function (z) {
    if (!this.cancelled) {
      console.log(
        `${new Date().toLocaleTimeString()} - Error reaching server in ${server} ${
          z.type
        } ${z.code}`,
        "",
      );
    }
  });
  websocketConnections[server].addEventListener("close", () => {});
  websocketConnections[server].addEventListener("message", (l) => {
    var D = new DataView(l.data).getUint8(0);
    if (D == 99) {
      l.target.pings.push(Date.now() - l.target.lastPingTime);
      if (l.target.pings.length >= 3) {
        l.target.close();
        delete websocketConnections[server];
        A[server] = Math.min(...l.target.pings);
        console.log("Best ping for region", server, A[server]);
        (() => {
          var V = 999999;
          var l = "";
          for (var D in A) {
            if (A[D] < V) {
              V = A[D];
              if (v != D) {
                console.log("Best region", D);
              }
              v = D;
            }
            l += `<option value="${D}" data-ping="${A[D]}">${servers[D]}</option>`;
          }
          if (!z) {
            document.getElementById("server-block").style.display = "block";
          }
          document.getElementById("server").innerHTML = l;
          document.getElementById("server").value = v;
          $("#server").selectmenu("refresh");
          if (BV && YV) {
            startSession();
          }
        })();
      } else {
        l.target.sendPing();
      }
    } else {
      console.log("unexpected code from server", D);
    }
  });
}
var Sl;
var Rl;
var yl = 0;
function bl() {
  if (regions) {
    for (var z in regions) {
      if (websocketConnections[z]) {
        websocketConnections[z].cancelled = true;
        websocketConnections[z].close();
      }
      delete websocketConnections[z];
    }
    A = [];
    document.getElementById("server").innerHTML = "<option>Loading...</option>";
    $("#server").selectmenu("refresh");
    clearTimeout(Sl);
  }
  var z = new XMLHttpRequest();
  z.onreadystatechange = () => {
    if (z.readyState == 4 && z.status == 200) {
      try {
        var V = z.responseText.split("=");
        regions = JSON.parse(V[0]);
        // BV ? (regions = { TR: regions.TR }) : delete regions.TR;
        var l = false;
        for (const region in regions) {
          if (regions[region]) {
            checkServerPing(region);
            l = true;
          }
        }
        if (!l) {
          Sl = setTimeout(bl, 3000);
          xD(
            new Date().toLocaleTimeString() +
              (BV
                ? " - Please wait, tournament is opening... "
                : " - Downloaded server list was empty"),
            BV ? "" : "error",
          );
        }
        if (V.length > 1) {
          for (var v = 1; v < V.length; v++) {
            var V_v = V[v];
            if (V_v.startsWith("event=")) {
              V_v = V_v.slice(6);
              var L = JSON.parse(V_v);
              var W = new Date(L.ts ? parseInt(L.ts) : L.date).getTime();
              var g = Date.now();
              var q = W - g;
              var m = L.duration || 1;
              var h = document.getElementById("event-placeholder");
              if (h && q >= -86400000) {
                var U = document.createElement("div");
                U.className = "event";
                U.innerHTML =
                  "<span>" +
                  Cl(L.title) +
                  '</span> - <span class="date">' +
                  L.date +
                  "</span> - <a onclick=\"document.getElementById('event-popup').style.display='block';\">click for details</a>";
                h.parentNode.replaceChild(U, h);
                document.getElementById("event-title").innerHTML =
                  Cl(L.title) + '<span class="date">' + L.date + "</span>";
                document.getElementById("event-content").innerHTML = Cl(
                  L.details,
                );
              }
              if (h && q >= m * -3600000) {
                var t = () => {
                  var z = Date.now();
                  var V = W - z;
                  var l = Math.floor(V / 86400000);
                  var D = Math.floor((V % 86400000) / 3600000);
                  var v = Math.floor((V % 3600000) / 60000);
                  var c = Math.floor((V % 60000) / 1000);
                  document.getElementById("tourney-countdown").innerHTML =
                    '<button class="button back disabled" onclick="defly.joinTourney()">Tourney starts in ' +
                    (l > 0 ? l + "d " : "") +
                    (l > 0 || D > 0 ? D + "h " : "") +
                    (l > 0 || D > 0 || v > 0 ? v + "m " : "") +
                    c +
                    "s </button><a onclick=\"document.getElementById('event-popup').style.display='block'\"> ?</a>";
                  if (V < m * -3600000) {
                    document.getElementById("tourney-countdown").style.display =
                      "none";
                  } else if (V < 0) {
                    clearInterval(w);
                    document.getElementById("tourney-countdown").innerHTML =
                      '<button class="orange button animated pulse" onclick="defly.joinTourney()">Join the tournament</button>';
                  }
                };
                w = setInterval(t, 1000);
                t();
              }
            }
          }
        }
      } catch (V) {
        console.error(V);
        if (++yl < 100) {
          Sl = setTimeout(bl, 3000);
        }
        xD(
          new Date().toLocaleTimeString() +
            " - Downloaded server list was invalid: " +
            z.responseText,
          "error",
        );
      }
    } else if (z.readyState == 4 && z.status != 200) {
      z.onerror(z.status);
    }
  };
  z.onerror = () => {
    xD(
      new Date().toLocaleTimeString() + " - Error downloading server list",
      "error",
    );
    if (++yl < 40) {
      Sl = setTimeout(bl, 3000);
    }
  };
  z.open("GET", "/servers/" + hz + ".json", true);
  z.send();
}
function startSession() {
  clearTimeout(Rl);
  document.getElementById("play-button").style.display = "none";
  document.getElementById("play-spinner").style.display = "block";
  if (!v) {
    Rl = setTimeout(Xl, 3000);
    return;
  }
  var currentServer = document.getElementById("server").value || v;
  var usernameDefinition = document
    .getElementById("username")
    .value.substring(0, 12);

  // ✅ If LOCAL, bypass request and simulate a success response
  if (currentServer === "LOCAL") {
    serverUri = regions[currentServer].uri; // still assign server URI
    opcode = "local-session"; // dummy session ID
    hz = hz || 0; // keep hz valid

    if (typeof Storage !== "undefined") {
      try {
        localStorage.setItem("sessionId", opcode);
      } catch (err) {
        console.log(err);
      }
    }
    console.log("Server", serverUri, "reservationKey", V, "(LOCAL mode)");
    pingServer();
    return;
  }

  // 🔽 Normal remote server path
  var P = new XMLHttpRequest();
  P.onreadystatechange = () => {
    if (P.readyState === 4) {
      if (P.status === 200) {
        var P_responseText = P.responseText;
        if (P_responseText.indexOf("LOGIN_ERROR") !== -1) {
          dl(
            "The session has expired, please reload the page and try again",
            "",
            () => {
              return document.location.reload();
            },
          );
          return;
        }
        if (P_responseText.indexOf("ERROR") !== -1) {
          if (z) {
            alert(
              "Can't connect to the specified server, it's probably not open right now",
            );
            history.replaceState(
              "",
              document.title,
              window.location.pathname + window.location.search,
            );
            GL();
            document.getElementById("play-button").style.display = "block";
            document.getElementById("play-spinner").style.display = "none";
            N = false;
          } else {
            Rl = setTimeout(Xl, 3000);
            xD(
              new Date().toLocaleTimeString() +
                " - Error selecting server: " +
                P_responseText,
              "error",
            );
          }
          return;
        }
        if (P_responseText.indexOf("RESERVED_NICKNAME") !== -1) {
          document.getElementById("play-button").style.display = "block";
          document.getElementById("play-spinner").style.display = "none";
          N = false;
          dl(
            "This nickname is reserved by a premium account, please choose another one",
            "",
            () => {
              document.getElementById("username").value = "";
            },
          );
          return;
        }
        var parts = P_responseText.split(" ");
        // FIX
        if (currentServer === "LOCAL" || currentServer === "TR") {
          serverUri = regions[currentServer].uri;
        } else {
          serverUri = parts[0];
        }
        opcode = parts[1];
        if (parts.length >= 3) {
          hz = parseInt(parts[2], 10);
        }
        if (typeof Storage !== "undefined") {
          try {
            localStorage.setItem("sessionId", opcode);
          } catch (err) {
            console.log(err);
          }
        }
        console.log("Server", serverUri, "reservationKey", V);
        pingServer();
      } else {
        P.onerror(P.status);
      }
    }
  };
  P.onerror = () => {
    xD(`${new Date().toLocaleTimeString()} - Error selecting server`, "error");
    Rl = setTimeout(Xl, 3000);
  };
  console.log(currentServer);
  var url = `${deflyServer}?r=${
    currentServer || ""
  }&m=${hz}&u=${encodeURIComponent("Player")}&fu=${encodeURIComponent(
    ol("Player"),
  )}&s=${opcode || ""}`;
  if (googleLoggedIn) {
    url += "&a=1";
  }
  if (!googleLoggedIn && facebookLoggedIn) {
    url += "&a=2";
  }
  if (z) {
    url += `&p=${encodeURIComponent(z)}`;
  }
  P.open("POST", url, true);

  // Sends credentials
  if (googleLoggedIn) {
    P.send(googleCredentials);
  } else if (facebookLoggedIn) {
    P.send(facebookCredentials);
  } else {
    P.send(null);
  }
}
function pingServer() {
  if (q) {
    console.error("Already connected to server");
    return;
  }
  document.getElementById("play-button").style.display = "none";
  document.getElementById("play-spinner").style.display = "block";
  cl = {};
  cachedSkins = {};
  console.log("xxx", serverUri);
  q = new WebSocket(getWebsocketUri(serverUri));
  q.binaryType = "arraybuffer";
  q.addEventListener("open", () => {
    console.log("socket connected");
    m = document.getElementById("username").value.substring(0, 12);
    if (m.length === 0) {
      m = "Player";
    }
    if (typeof Storage !== "undefined") {
      try {
        localStorage.setItem("username", m);
      } catch (err) {
        console.log(err);
      }
    }
    D = opcode || "";
    const usernameLen = m.length * 2;
    const tokenLen = D.length * 2;
    const buffer = new ArrayBuffer(2 + usernameLen + 1 + tokenLen + 4 + 4 + 4);
    const view = new DataView(buffer);
    view.setUint8(0, 1);
    zD(view, 1, m);
    zD(view, 1 + usernameLen + 1, D);
    view.setInt32(2 + usernameLen + 1 + tokenLen, selectedSkin);
    console.log(selectedSkin);
    view.setInt32(2 + usernameLen + 1 + tokenLen + 4, qz);
    // FIX: Create;
    view.setUint8(
      2 + usernameLen + 1 + tokenLen + 4 + 4,
      parseInt(localStorage.getItem("badge")) ||
        Math.floor(Math.random() * (100 - BADGE_COUNT)) + BADGE_COUNT + 1,
    );
    q.send(view.buffer);
    if (isTourneyOrganizer) {
      hc(1, tourneyOrganizerCode);
    }
  });
  q.addEventListener("error", (e) => {
    console.error(e);
    xD(
      `${new Date().toLocaleTimeString()} - WebSocket error ${e.type} ${
        e.code
      }`,
      "error",
    );
  });
  q.addEventListener("close", (e) => {
    console.log("socket closed", e);
    if (O) {
      return;
    }
    if (e.reason === "no-session") {
      dl("Your session was not found, try again", "", () => {
        document.location.reload();
      });
    } else if (e.reason === "duplicate-session") {
      dl(
        "You have been kicked out because someone else just connected with the same account",
        "",
        () => {
          document.location.reload();
        },
      );
    } else if (e.code === 0 && xz) {
      dl("You have been kicked out for inactivity.", "", () => {
        document.location.reload();
      });
    } else if (e.code === 0) {
      dl(
        "Connection to the server failed. Please try again in a few minutes and contact us if the problem persists.",
        "",
        () => {
          document.location.reload();
        },
      );
    } else {
      if (XV[HV] && !n) {
        const retry = new DataView(new ArrayBuffer(10));
        retry.setUint8(0, 10);
        retry.setInt32(1, HV);
        retry.setUint8(5, 0);
        retry.setInt32(6, 0);
        xv(retry);
      }
      dl(
        xz
          ? "You have been kicked out for inactivity."
          : "The connection to the server has been lost.",
        "",
        () => {
          document.getElementById("internet-issue").style.display = "none";
          document.getElementById("respawn-buttons").style.display = "none";
          document.getElementById("respawn-buttons-gm2").style.display = "none";
          MainLoop.stop();
          if (hz === 4) {
            document.location.reload();
          }
        },
      );
    }
    q = null;
    O = false;
    Lz = [];
  });
  q.addEventListener("message", Ol);
}
var Ml;
var ul = false;
function El() {
  N = true;
  if (window.DEFLY_SERVER_URL) {
    serverUri = window.DEFLY_SERVER_URL;
    pingServer();
  } else {
    startSession();
  }
}
function _l() {
  if (!N) {
    if (Fl && !nl) {
      (() => {
        try {
          if (document.body.requestFullscreen) {
            document.body.requestFullscreen();
          } else if (document.body.mozRequestFullScreen) {
            return document.body.mozRequestFullScreen();
          } else if (document.body.webkitRequestFullscreen) {
            return document.body.webkitRequestFullscreen(
              Element.ALLOW_KEYBOARD_INPUT,
            );
          } else if (document.body.msRequestFullscreen) {
            document.body.msRequestFullscreen();
          }
        } catch (z) {
          console.error(z);
        }
      })();
      try {
        screen.orientation.lock("landscape");
      } catch (z) {}
    }
    Ml = El;
    if ((hz == 2 || qz == 2 || (qz > 2 && (qz - 2) % 2 == 0)) && Gl()) {
      if (typeof gtag != "undefined") {
        gtag("event", "StartGame", {
          event_category: "Click",
          event_label: "VideoAd",
          playerSkin: selectedSkin,
          playerSkinColor: selectedColor,
        });
      }
    } else {
      El();
    }
  }
}
function il() {
  for (var z = 0; z <= 4; z++) {
    if (document.getElementById("gamemode-" + z)) {
      if (hz == z) {
        document.getElementById("gamemode-" + z).classList.add("selected");
      } else {
        document.getElementById("gamemode-" + z).classList.remove("selected");
      }
    }
  }
}
var wl = false;
function Gl() {
  if (_P || isTourneyOrganizer) {
    return false;
  }
  try {
    wl = true;
    if (window.famobi) {
      window.famobi.showAd(kl);
    } else {
      if (
        typeof aiptag == "undefined" ||
        !aiptag.cmd.player.push ||
        aiptag.cmd.player.length != 0
      ) {
        wl = false;
        if (typeof gtag != "undefined") {
          gtag("event", "BlockedAdInPlayVideo", {
            event_category: "Ads",
          });
        }
        return false;
      }
      aiptag.cmd.player.push(() => {
        adplayer.startPreRoll();
      });
      document.getElementById("defly-io_300x250").style.display = "none";
    }
    return true;
  } catch (z) {
    console.error(z);
    wl = false;
    return false;
  }
}
function kl() {
  if (wl) {
    wl = false;
    Ez = Date.now();
    Ml();
    document.getElementById("defly-io_300x250").style.display = "block";
  }
}
function Il() {
  MainLoop.stop();
  if (q && q.readyState == 1) {
    O = true;
    q.close();
  }
  document.getElementById("fps").style.display = "none";
  h.view.style.display = "none";
  e = 0;
  if (typeof gtag != "undefined") {
    gtag("event", "BackToHomepage", {
      event_category: "Click",
    });
  }
  history.replaceState(
    "",
    document.title,
    window.location.pathname + window.location.search,
  );
  window.location.reload();
}
var Al = 0;
function Ol(z) {
  var view = new DataView(z.data);
  opcode = view.getUint8(0);
  switch (opcode) {
    case 1: {
      console.error("received map unavailable");
      Al++;
      if ((hz != 0 && hz != 1 && hz != 3) || e != 1) {
        if (hz == 1 && yv != -1) {
          setTimeout(() => {
            bv(yv);
          }, 250);
        } else {
          O = true;
          q.close();
          Rl = setTimeout(startSession, 250);
        }
      } else {
        setTimeout(Wc, 250);
      }
      if (Al >= 20) {
        document.getElementById("spawn-warning").style.display = "block";
      }
      break;
    }
    case 2: {
      ((z) => {
        try {
          var V = document.getElementById("cp-iframe");
          V.parentNode.replaceChild(V.cloneNode(), V);
        } catch (z) {}
        xL();
        t.removeChildren();
        j.removeChildren();
        Y.removeChildren();
        C.removeChildren();
        B.removeChildren();
        a.removeChildren();
        p.removeChildren();
        o.removeChildren();
        Z.removeChildren();
        S.removeChildren();
        Al = 0;
        XV = {};
        RV = {};
        yV = {};
        Uz = {};
        bV = {};
        n = null;
        JV = 0;
        T = 0;
        Q = 0;
        Bz = [0, 0, 0, 0, 0, 0, 0];
        Cz = [0, 0, 0, 0, 0, 0, 0];
        jz = 0;
        K = {
          shooting: false,
          moving: false,
          aimDirection: 0,
          moveDirection: 0,
        };
        Wz = [];
        Dz = [];
        rD = [];
        ownPlayer = null;
        oz = -1;
        Fz = false;
        Kz = 0;
        lz = 0;
        Vz = 0;
        nP = 60;
        HV = z.getInt32(1);
        lz = z.getInt32(5);
        Oz = z.getFloat32(9);
        ez = z.getFloat32(13);
        kz = z.getFloat32(17);
        kz *= GV;
        Iz = z.getFloat32(21);
        Az = z.getFloat32(25);
        QV = z.getFloat32(29);
        dV = z.getFloat32(33);
        (dV * 84) / 128;
        fV = z.getFloat32(37);
        TV = z.getFloat32(41);
        $V = z.getFloat32(45);
        z.getFloat32(49);
        lengthOfLine = z.getFloat32(53);
        Nz = z.getFloat32(57);
        zV = z.getFloat32(61);
        var l = z.getFloat32(65);
        D = z.getFloat32(69);
        if (z.byteLength >= 76) {
          MV = z.getInt32(73);
          uV[HV] = MV;
        }
        if (z.byteLength >= 80) {
          iV = z.getInt32(77);
        }
        if (z.byteLength >= 82) {
          Pz = z.getUint8(81);
          if ((hz == 0 || hz == 3 || hz == 4) && Pz >= 1) {
            cl[1] = 5066061;
          }
        }
        if (z.byteLength >= 83) {
          var v = z.getUint8(82);
          oV = (v & 1) > 0;
          FV = (v & 2) > 0;
          SV = hz != 2 && (v & 4) > 0;
        }
        if (z.byteLength >= 83 + Mz.length) {
          for (var c = 0; c < Mz.length; c++) {
            Mz[c] = z.getUint8(83 + c);
          }
        }
        var L = false;
        if (z.byteLength >= 83 + Mz.length + 1) {
          var W = 83 + Mz.length;
          for (
            var g = z.getUint8(W), U = "<tr>", f = "<tr>", c = 0;
            c < g;
            c++
          ) {
            var $ = z.getUint8(W + 1 + c);
            U += "<td>" + superpowers[$] + "</td>";
            f +=
              '<td><div class="icon" onclick="defly.selectSuperpower(' +
              $ +
              ');"><img src="img/sp' +
              $ +
              '.png"></div></td>';
          }
          U += "</tr>";
          f += "</tr>";
          document
            .getElementById("choose-superpower")
            .getElementsByTagName("table")[0].innerHTML = U + f;
          L = true;
          W += 1 + g;
          if (z.byteLength >= W + 1) {
            for (var s = z.getUint8(W), c = 0; c < s; c++) {
              Dl[c] = z.getFloat32(W + 1 + c * 8 + 0);
              vl[c] = z.getFloat32(W + 1 + c * 8 + 4);
            }
          }
        }
        jD();
        if (hz == 0 || hz == 1 || hz == 2 || hz == 4) {
          E = new zP(Oz, ez, 2);
          _ = new zP(Oz, ez, 2);
        } else if (hz == 3) {
          E = new zP(Oz, ez, 2);
          _ = new zP(Oz, ez, 2);
          i = new zP(Oz, ez, 2);
        }
        if (hz != 4) {
          nz[HV] = m;
        }
        cachedSkins[HV] = selectedSkin;
        gD(HV);
        var cl_HV = cl[HV];
        var x = {};
        for (var R in cl) {
          if (R != HV && cl[R] == cl_HV) {
            x[R] = true;
          }
        }
        for (var R in x) {
          delete cl[R];
        }
        XV[HV].x = l;
        XV[HV].y = D;
        (playerLine = new PIXI.Sprite(F["wall-line"])).anchor.set(0.5);
        playerLine.height = dV;
        playerLine.alpha = 0.2;
        playerLine.tint = generateColor(HV);
        playerLine.visible = false;
        B.addChild(playerLine);
        (wz = new PIXI.Sprite(F.dot1)).anchor.set(0.5);
        wz.width = Iz * 2;
        wz.height = Iz * 2;
        wz.alpha = 0.2;
        wz.tint = generateColor(HV);
        wz.visible = false;
        a.addChild(wz);
        e = 1;
        kc();
        Dz = [];
        MainLoop.start();
        h.view.style.display = "block";
        if ((y = document.getElementById("defly-io_300x250")) && !_P) {
          y.parentElement.removeChild(y);
          document
            .getElementById(
              `respawn-promo${hz == 2 ? "-gm2" : hz == 4 ? "-gm4" : ""}`,
            )
            .appendChild(y);
        }
        if (hz == 2 && !_P) {
          var y = document.getElementById("defly-io_728x90");
          if (y) {
            y.parentElement.removeChild(y);
            document.getElementById("curse-promo-gm2").appendChild(y);
          }
        }
        if (hz == 1) {
          var b = "";
          for (var c = 0; c < _V; c++) {
            var X = AV[c + (Pz >= 1 ? 1 : 0)];
            if (X == 16252714) {
              X = 13817893;
            }
            var H = Bl(X, 0.2);
            b +=
              '<div class="bar" ' +
              (MV == c + 1 + (Pz >= 1 ? 1 : 0)
                ? 'id="map-control-bar-value"'
                : 'id="map-control-bar-team-' + ((Pz >= 1 ? 2 : 0) + c) + '"') +
              ' style="background: linear-gradient(to bottom, ' +
              HP(X) +
              ", " +
              HP(H) +
              ');"></div>';
          }
          document.getElementById("score-bars").innerHTML = b;
        }
        document.getElementById("play-button").style.display = "block";
        document.getElementById("play-spinner").style.display = "none";
        document.getElementById("respawn-button").style.display =
          "inline-block";
        document.getElementById("respawn-spinner").style.display = "none";
        document.getElementById("spawn-warning").style.display = "none";
        document.getElementById("homepage").style.display = "none";
        document.getElementById("respawn").style.display = "none";
        document.getElementById("upgrade-block").style.display = "none";
        if (document.getElementById("choose-team-popup")) {
          document.getElementById("choose-team-popup").style.display = "none";
        }
        if (hz != 2) {
          document.getElementById("xp-block").style.display = "block";
        }
        if (hz == 4) {
          var r = document.getElementById("xp-block");
          r.getElementsByClassName("score-bar")[0].style.display = "none";
          document.getElementById("xp-bar").style.display = "none";
        }
        document.getElementById("level-value").innerHTML = 0;
        document.getElementById("xp-value").style.width = "0%";
        document.getElementById("upgrade-points").innerHTML = "0";
        document.getElementById("superpower-fuel").style.display = "none";
        document.getElementById("choose-superpower").style.display = "none";
        document.getElementById("lb-player-points").innerHTML = 0;
        document.getElementById("lb-player-name").innerHTML = Cl(m);
        document.getElementById("fps").style.display = "block";
        document.getElementById("hide-xp-block").style.display = "none";
        if (Oz > ez) {
          var M = Math.ceil((96 / Oz) * ez);
          minimapCanvas.width = 96;
          minimapCanvas.height = M;
        } else if (ez > Oz) {
          var u = Math.ceil((96 / ez) * Oz);
          document.getElementById("minimap").style.width = u + "px";
          minimapCanvas.width = u;
          minimapCanvas.height = 96;
        } else {
          minimapCanvas.width = 96;
          minimapCanvas.height = 96;
        }
        document.getElementById("minimap").style.width =
          minimapCanvas.width + "px";
        document.getElementById("minimap").style.height =
          minimapCanvas.height + "px";
        if (hz == 2) {
          var G = document.getElementById("minimap-target-positions");
          if (!G) {
            (G = document.createElement("div")).setAttribute(
              "id",
              "minimap-target-positions",
            );
            document
              .getElementById("minimap")
              .insertBefore(
                G,
                document.getElementById("minimap-team-positions"),
              );
          }
          G.innerHTML = "";
        }
        if (iV == 1) {
          document.getElementById("minimap").style.clipPath =
            "polygon(0 50%, 25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%)";
        } else if (iV == 2) {
          document.getElementById("minimap").style.borderRadius = "50%";
        }
        nv();
        if (hz != 4) {
          document.getElementById("minimap").style.display = "block";
        }
        if (Fl) {
          document.getElementById("minimap").style.right = "unset";
          document.getElementById("minimap").style.left = "4px";
          document.getElementById("minimap").style.transformOrigin =
            "bottom left";
          if (
            (hz == 1 || hz == 2) &&
            !!document.getElementById("chat-button")
          ) {
            document.getElementById("chat-button").style.display =
              "inline-block";
          }
        }
        document.getElementById("score").style.display = "block";
        for (var c = 0; c < 7; c++) {
          document.getElementById("skill-plus-" + c).style.display = "block";
        }
        if (document.getElementById("map-vote")) {
          document.getElementById("map-vote").style.display = "none";
        }
        (() => {
          P = new Date().getTime();
          var z = new Uint8Array(1);
          z.set([99], 0);
          q.send(z);
        })();
        if ((hz == 1 || hz == 2) && !Fl && !mc) {
          XD(
            "Welcome to Team " +
              colorNamesNew[MV - 1] +
              "." +
              (customKeyboardCommands.TEAMMATES.length > 0 &&
              customKeyboardCommands.TEAMMATES[0] &&
              Object.keys(customKeyboardCommands.TEAMMATES[0]).length > 0
                ? " Press [" +
                  oL(customKeyboardCommands.TEAMMATES[0]) +
                  "] to show your teammates positions"
                : ""),
            PV ? "info-dark" : "info",
            LV ||
              XD(
                "Press ENTER to chat with your teammates",
                PV ? "info-dark" : "info",
              ),
          );
        }
        if (hz != 2 || mc) {
          if (!L && hz == 3) {
            var I = document.getElementById("choose-superpower");
            var A = I.getElementsByTagName("td");
            A[3].innerHTML = "Grenade";
            A[9].innerHTML =
              '<div class="icon" onclick="defly.selectSuperpower(6);"><img src="img/sp6.png"></div>';
          }
        } else {
          document.getElementById("buy-screen").style.display = "block";
        }
        CD();
        oD = new Date().getTime();
        if (mc) {
          XV[HV].visible = false;
          playerLine.visible = false;
          wz.visible = false;
          n = XV[HV].position;
          clearTimeout(Sv);
        }
        if (!BV) {
          window.location.hash =
            "#" + hz + "-" + serverUri.replace(".defly.io", "");
        }
        if (!!isTourneyOrganizer && !hD && (hz == 0 || hz == 3)) {
          hc(5);
          hD = setInterval(() => {
            hc(5);
          }, 60000);
        }
        if (w) {
          clearInterval(w);
          w = null;
        }
        if (hz == 4) {
          if (ZV != 0) {
            document.getElementById("spectate-1v1-ui").style.display = "none";
            document.getElementById("gm-1v1-lobby").style.display = "none";
            document.getElementById("chat-block").classList.remove("typing");
            document
              .getElementById("chat-block")
              .classList.remove("gm-1v1-lobby");
            document.getElementById("chat-input").blur();
            K.moving = false;
            Sc[0] = false;
            Sc[1] = false;
            Sc[2] = false;
            Sc[3] = false;
            var O = document.createElement("div");
            O.setAttribute("id", "countdown-1v1");
            O.innerText = "5";
            document.body.appendChild(O);
            const z = Date.now();
            V = setInterval(() => {
              const l = Date.now() - z;
              if (l >= 5000) {
                clearInterval(V);
                O.innerText = "GO!";
                anime({
                  targets: O,
                  easing: "linear",
                  duration: 1000,
                  opacity: 0,
                  complete: () => {
                    document.body.removeChild(O);
                  },
                });
              } else {
                O.innerText = Math.ceil((5000 - l) / 1000);
              }
            }, 100);
          } else {
            n = XV[HV].position;
            XV[HV].visible = false;
          }
        }
      })(view);
      break;
    }
    case 3: {
      el(new Date().getTime() - Lz.shift());
      break;
    }
    case 4: {
      ((z) => {
        oD = new Date().getTime();
        var V = z.getInt32(1);
        if (lz - (Vz = V) >= 4) {
          var l = Math.max(1, Math.ceil((lz - Vz) / 10));
          0;
          lz -= Math.max(1, Math.ceil((lz - Vz) / 10));
          uv(-l);
        }
        if (Vz - lz >= 4) {
          var l = Math.max(1, Math.ceil((Vz - lz) / 10));
          0;
          lz += l;
          uv(l);
        }
        if (Vz > lz) {
          Dz.push({
            turn: Vz,
            dv: z,
          });
          return;
        }
        YD(z);
        if (lz - Vz > 0) {
          for (var D = 0; D < Math.min(60, lz - Vz); D++) {
            if ((hz != 2 || JV != 1) && (hz != 4 || !(lz < 300))) {
              WP(true, false);
              if (XV[HV]) {
                DP(XV[HV], true);
              }
            }
          }
        }
      })(view);
      break;
    }
    case 5: {
      ((z) => {
        var V = z.getUint8(1);
        if (V == 3) {
          return;
        }
        if (V == 2 && ++TD > 10) {
          return;
        }
        var l = document.getElementById("user-error");
        if (!l) {
          (l = document.createElement("div")).setAttribute(
            "class",
            "user-error",
          );
          l.setAttribute("id", "user-error");
          window.document.body.appendChild(l);
        }
        l.innerHTML = fD[V - 1];
        l.style.opacity = 1;
        clearTimeout(ZD);
        clearInterval(FD);
        ZD = setTimeout(() => {
          var z = new Date().getTime();
          FD = setInterval(() => {
            var V = new Date().getTime() - z;
            if (V > 500) {
              clearInterval(FD);
              window.document.body.removeChild(l);
            } else {
              l.style.opacity = 1 - V / 500;
            }
          }, 20);
        }, 1000);
      })(view);
      break;
    }
    case 6: {
      Pv(view);
      break;
    }
    case 49: {
      ((z) => {
        var V = Iz;
        for (var l = z.getInt16(1), D = 3, v = 0; v < l; v++) {
          var c = z.getInt32(D);
          var P = z.getInt32(D + 4);
          var L = z.getFloat32(D + 8);
          var W = z.getFloat32(D + 12);
          var g = z.getUint8(D + 16);
          var q = z.getUint8(D + 17);
          var m = z.getFloat32(D + 18);
          var h = z.getInt32(D + 22);
          D += 26;
          if (RV[c]) {
            // Do nothing if already exists
            0;
          } else {
            var U = Wv(P, g, q);
            var t = new PIXI.Sprite(F[U]);
            t.x = L;
            t.y = W;
            t.width = V * 2;
            t.height = V * 2;
            t.size = V;
            t.anchor.set(0.5);
            t.owner = P;
            t.hp = g;
            t.maxHP = q;
            t.creationTurn = h;
            t.alpha = 1;
            t.tint =
              hz == 1 || hz == 2 ? generateColorWithTeams(P) : generateColor(P);
            if (
              tV &&
              P == 1 &&
              L >= kothCoordinates.x1 &&
              L <= kothCoordinates.x2 &&
              W >= kothCoordinates.y1 &&
              W <= kothCoordinates.y2 &&
              F["tower-kh"]
            ) {
              t.texture = F["tower-kh"];
              t.tint = 15642415;
            }
            t.lines = [];
            t.dotId = c;
            a.addChild(t);
            RV[c] = t;
            if (t.hp != t.maxHP && hz != 3) {
              t.healthBar = Zv(t);
              p.addChild(t.healthBar);
              t.healthBar.outer.width = (t.healthBar.width * t.hp) / t.maxHP;
            }
            if (m > 0) {
              Lv(t, m);
            }
            if ((hz == 0 || hz == 3) && P == HV) {
              jP = true;
            }
            if (E) {
              E.add(t, t.position);
              if (hz == 3) {
                av(t);
              }
            }
          }
        }
      })(view);
      break;
    }
    case 7: {
      gv(view);
      break;
    }
    case 50: {
      ((z) => {
        for (var V = z.getInt16(1), l = 3, D = 0; D < V; D++) {
          var v = z.getInt32(l);
          var c = z.getInt32(l + 4);
          var P = z.getInt32(l + 8);
          var L = z.getInt32(l + 12);
          var W = z.getInt32(l + 16);
          var g = z.getInt32(l + 20);
          l += 24;
          var q = RV[P];
          var m = RV[L];
          if (!q) {
            console.error("could not find dot", P);
          }
          if (!m) {
            console.error("could not find dot", L);
          }
          if (yV[v]) {
            0;
          } else {
            var h = VD(q, m);
            h.lineId = v;
            h.owner = c;
            h.tint =
              hz == 1 || hz == 2 ? generateColorWithTeams(c) : generateColor(c);
            if (tV && q.tint == 15642415) {
              h.tint = 15642415;
            }
            h.dot1 = q;
            h.dot2 = m;
            h.leftZoneId = W;
            h.rightZoneId = g;
            B.addChild(h);
            yV[v] = h;
            if (_) {
              _.addLine(h, q.position, m.position);
            }
            if (V < 20) {
              h.alpha = 0;
              anime({
                targets: h,
                alpha: hz == 3 && q.isCaptured ? 0.6 : 1,
                duration: 250,
                easing: "linear",
              });
            } else if (hz == 3 && q.isCaptured) {
              h.alpha = 0.6;
            }
          }
        }
      })(view);
      break;
    }
    case 8: {
      updateZones(view, true);
      break;
    }
    case 20: {
      updateZones(view, false);
      break;
    }
    case 51: {
      ((z) => {
        for (var V = z.getInt16(1), l = 3, D = 0; D < V; D++) {
          l = Uv(z, l, false, false);
        }
        var v = z.getInt16(l);
        l += 2;
        for (var D = 0; D < v; D++) {
          l = Uv(z, l, false, true);
        }
        var c = z.getInt16(l);
        l += 2;
        for (var D = 0; D < c; D++) {
          var P = z.getUint8(l) == 0;
          l = Uv(z, ++l, true, P);
        }
      })(view);
      break;
    }
    case 9: {
      Tv(view);
      break;
    }
    case 10: {
      xv(view);
      break;
    }
    case 52: {
      ((z) => {
        sv(z.getInt32(1));
      })(view);
      break;
    }
    case 11: {
      ((z) => {
        var V = z.getInt16(1);
        var l = z.getInt16(3);
        var D = z.getInt32(5);
        var v = z.getFloat32(9);
        if (v < 0) {
          v = 0;
        }
        for (
          var c = z.getUint8(21), P = [], L = 22, W = "", g = 0;
          g < c;
          g++
        ) {
          P[g] = {
            id: z.getInt32(L),
            points: z.getInt32(L + 4),
          };
          L += 8;
          var q = l == g;
          if (!Fl || g < 5) {
            var m =
              hz == 1 || hz == 2
                ? generateColorWithTeams(uV[P[g].id])
                : generateColor(P[g].id);
            W += `<div class="lb-item${
              q ? " is-self" : ""
            }"><span class="color" style="background-color: ${HP(
              m,
            )}"></span><span class="rank">${
              g + 1
            }.</span><span class="player-name${g + 1 >= 10 ? " l" : ""}">${Cl(
              nz[P[g].id],
            )}</span><span class="points">${P[g].points}</span></div>`;
          }
        }
        document.getElementById("lb-top").innerHTML = W;
        document.getElementById("player-count").innerHTML = V;
        document.getElementById("lb-player-rank").innerHTML = l + 1;
        document.getElementById("lb-player-points").innerHTML = D;
        document.getElementById("lb-player-line").style.display =
          l < (Fl ? 5 : P.length) ? "none" : "block";
        if (!mc) {
          var h = (v * 100) / tD;
          if (hz != 1) {
            document.getElementById("map-control-value").innerHTML = rv(
              h > 99.9 ? 100 : h,
            );
            document.getElementById("map-control-bar-value").style.width =
              h + "%";
          }
          if (hz != 2 && hz != 3 && Mv < 80 && h >= 80 && !vv) {
            showAlert("You reached 80%, now kill everyone to win!", 20000);
          }
          Mv = h;
        }
        if (hz != 4) {
          document.getElementById("leaderboard-block").style.display =
            n && !mc ? "none" : "block";
        }
      })(view);
      break;
    }
    case 12: {
      ((z) => {
        var V = z.getInt32(1);
        if (V == 0) {
          ownPlayer = null;
          playerLine.visible = false;
        } else {
          var RV_V = RV[V];
          ownPlayer = RV_V;
        }
      })(view);
      break;
    }
    case 13: {
      ((z) => {
        var V = z.getInt32(1);
        var l = z.getInt32(5);
        var D = z.getInt32(9);
        var v = z.getInt32(13);
        var c = z.getFloat32(17);
        var P = z.getFloat32(21);
        var L = z.getFloat32(25);
        var W = z.getFloat32(29);
        var g = z.getInt32(33);
        if (Uz[l]) {
          var Uz_l = Uz[l];
        } else {
          if (!aV || (hz != 1 && hz != 2) || D == MV) {
            if (aV && hz == 0 && D != HV) {
              var m = "shoot-enemy";
            } else {
              var m = "shoot";
            }
          } else {
            var m = "shoot-enemy";
          }
          var q = new PIXI.Sprite(F[m]);
          q.width = Az * 2 * (qV ? 1.1 : 1);
          q.height = Az * 2 * (qV ? 1.1 : 1);
          q.anchor.set(0.5);
          q.owner = D;
          q.creator = v;
          q.tint = Bl(
            hz == 1 || hz == 2 ? generateColorWithTeams(D) : generateColor(D),
            m == "shoot-enemy" ? 0 : -0.2,
          );
          o.addChild(q);
          q.shootId = l;
          Uz[l] = q;
        }
        q.x = c;
        q.y = P;
        q.sx = L;
        q.sy = W;
        if (hV || UV) {
          q.rotation = Math.atan2(W, L);
        }
        q.initialTurn = V;
        q.initialX = c;
        q.initialY = P;
        q.lifetime = g;
        var h = lz - V;
        Ev(q, h);
        0;
      })(view);
      break;
    }
    case 14: {
      ((z) => {
        var V = z.getInt32(1);
        if (Uz[V]) {
          var Uz_V = Uz[V];
          delete Uz[V];
          o.removeChild(Uz_V);
        }
      })(view);
      break;
    }
    case 15: {
      _v(view);
      break;
    }
    case 32: {
      _v(view, true);
      break;
    }
    case 16: {
      iv(view, true, false);
      break;
    }
    case 17: {
      iv(view, true, true);
      break;
    }
    case 18: {
      iv(view, false, false);
      break;
    }
    case 19: {
      iv(view, false, true);
      break;
    }
    case 21: {
      ((z) => {
        var V = T;
        T = z.getUint8(1);
        Q = z.getFloat32(2);
        jz = z.getUint8(6);
        var l = 0;
        for (var D = 0; D < Bz.length; D++) {
          Bz[D] = z.getUint8(7 + D);
          l += Bz[D];
          document.getElementById("skill-bar-" + D).innerHTML =
            wv('<span class="full"></span>', Bz[D]) +
            wv("<span></span>", Mz[D] - Bz[D]);
          document.getElementById("skill-plus-" + D).style.display =
            jz == 0 || Bz[D] >= Mz[D] ? "none" : "block";
        }
        (() => {
          for (let z = 0; z < Bz.length; z++) {
            if (Bz[z] != Cz[z]) {
              az.push(z);
            }
            Cz[z] = Bz[z];
          }
        })();
        if (jz > 0) {
          document.getElementById("upgrade-points").innerHTML = jz;
          document.getElementById("upgrade-block").style.display = "block";
          anime({
            targets: "#upgrade-block",
            easing: "easeInQuad",
            left: "16px",
            duration: 250,
            complete: () => {
              if (jz <= 0) {
                document.getElementById("upgrade-block").style.left = "-264px";
                document.getElementById("upgrade-block").style.display = "none";
              }
            },
          });
        } else {
          document.getElementById("upgrade-points").innerHTML = jz;
        }
        if (jz > 0 && l == 0) {
          (() => {
            if (az.length > 0) {
              document
                .getElementById("upgrade-block")
                .classList.add("ask-redo");
              var z = [];
              for (var V = 0; V < Bz.length; V++) {
                document.getElementById("skill-plus-" + V).style.display =
                  "none";
                z[V] = 0;
              }
              for (
                var l = 0, V = 0;
                V < az.length &&
                (!(z[az[V]] < Mz[az[V]]) || !(z[az[V]]++, ++l >= jz));
                V++
              ) {}
              for (var V = 0; V < Bz.length; V++) {
                document.getElementById("skill-bar-" + V).innerHTML =
                  wv('<span class="full"></span>', z[V]) +
                  wv("<span></span>", Mz[V] - z[V]);
              }
            }
          })();
        }
        var v = V == T ? Q : 1;
        var c = true;
        var P = 1000 / (T - V + 1);
        var L = () => {
          if (!c && V < T) {
            document.getElementById("xp-value").style.width = "0%";
            V++;
            document.getElementById("level-value").innerHTML = V;
            v = V == T ? Q : 1;
          }
          c = false;
          var z = {
            targets: "#xp-value",
            width: [
              document.getElementById("xp-value").style.width,
              v * 100 + "%",
            ],
            easing: "linear",
            duration: P,
          };
          if (V < T) {
            z.complete = L;
          }
          anime(z);
        };
        L();
        if (T > V && T >= 32) {
          document.getElementById("hide-xp-block").style.display = "block";
          Av = new Date().getTime();
        } else if (V >= 32 && new Date().getTime() - Av > 60000) {
          document.getElementById("xp-bar").style.display = "none";
        }
        BP = l > 0;
      })(view);
      break;
    }
    case 22: {
      ((z) => {
        var V = z.getInt32(1);
        var l = z.getInt32(5);
        0;
        if (Uz[l]) {
          var Uz_l = Uz[l];
          delete Uz[l];
          o.removeChild(Uz_l);
        }
        if (RV[V]) {
          var RV_V = RV[V];
          if (!RV_V.healthBar && hz != 3) {
            RV_V.healthBar = Zv(RV_V);
            p.addChild(RV_V.healthBar);
          }
          RV_V.hp -= 1;
          if (hz == 3) {
            RV_V.texture = F["dot" + RV_V.hp + "-" + RV_V.maxHP];
          } else {
            RV_V.healthBar.outer.width =
              (RV_V.healthBar.width * RV_V.hp) / RV_V.maxHP;
          }
        }
      })(view);
      break;
    }
    case 30: {
      ((z) => {
        var V = z.getInt32(1);
        0;
        if (RV[V]) {
          var RV_V = RV[V];
          if (z.byteLength >= 10) {
            RV_V.maxHP = z.getUint8(5);
            var D = z.getFloat32(6);
            if (!RV_V.shield) {
              Lv(RV_V, D);
            }
            RV_V.shield.appearPercent = D;
            RV_V.shield.lastAppearTurn = -1000;
            RV_V.shield.state = 0;
            RV_V.shield.alpha = 0;
          }
          RV_V.hp = RV_V.maxHP;
          if (hz == 3) {
            RV_V.texture = F["dot" + RV_V.hp + "-" + RV_V.maxHP];
          } else if (RV_V.healthBar) {
            p.removeChild(RV_V.healthBar);
            delete RV_V.healthBar;
          }
        }
      })(view);
      break;
    }
    case 23: {
      document.getElementById("choose-superpower").style.display = "block";
      break;
    }
    case 24: {
      ((z) => {
        Zz = z.getFloat32(1);
        var V = Fz;
        Fz = z.getUint8(5) == 1;
        Ov();
        if (!V && Fz && oz != 4 && oz != 6) {
          anime({
            targets: "#superpower-fuel-value",
            width: ["100%", "0%"],
            easing: "linear",
            duration: Dl[oz] * 1000,
          });
        }
      })(view);
      break;
    }
    case 25: {
      var D = view.getInt32(1);
      var v = view.getInt32(5);
      if (!cl[v]) {
        generateColor(v);
      }
      cl[D] = cl[v];
      if (v == HV) {
        rV = D;
      }
      break;
    }
    case 26: {
      ((z) => {
        var V = z.getInt32(1);
        var l = z.getFloat32(5);
        var D = z.getFloat32(9);
        var v = z.getFloat32(13);
        var c = z.getFloat32(17);
        var P = new PIXI.Sprite(F.flashbang);
        P.anchor.set(0.5);
        P.position.set(l, D);
        P.width = kz * 0.75;
        P.height = kz * 0.75;
        o.addChild(P);
        var L = 0;
        if (V == HV) {
          L = 0.5;
        } else if (hz == 1 && uV[V] == MV) {
          L = 0.5;
        } else if (n) {
          L = 0.5;
        }
        anime({
          targets: P,
          duration: 1500,
          x: v,
          y: c,
          rotation: Math.PI * 2,
          easing: "easeOutCubic",
          complete: ((z) => {
            return () => {
              o.removeChild(z);
              anime({
                targets: U,
                alpha: [L, 1],
                easing: "easeInQuint",
                duration: 5000,
              });
            };
          })(P),
        });
      })(view);
      break;
    }
    case 43: {
      ((z) => {
        z.getInt32(1);
        var V = z.getFloat32(5);
        var l = z.getFloat32(9);
        var D = z.getFloat32(13);
        var v = z.getFloat32(17);
        var c = new PIXI.Sprite(F.emp);
        c.anchor.set(0.5);
        c.position.set(V, l);
        c.width = kz * 0.75;
        c.height = kz * 0.75;
        o.addChild(c);
        anime({
          targets: c,
          duration: 1500,
          x: D,
          y: v,
          rotation: Math.PI * 2,
          easing: "easeOutCubic",
          complete: ((z) => {
            return () => {
              setTimeout(() => {
                o.removeChild(z);
                $v(z.x, z.y, 6);
              }, 1400);
            };
          })(c),
        });
      })(view);
      break;
    }
    case 53: {
      ((z) => {
        var V = z.getInt32(1);
        var l = z.getFloat32(5);
        var D = z.getFloat32(9);
        var v = z.getFloat32(13);
        var c = z.getFloat32(17);
        var P = new PIXI.Sprite(F.grenade);
        P.tint = generateColor(V);
        P.anchor.set(0.5);
        P.position.set(l, D);
        P.width = kz;
        P.height = kz;
        o.addChild(P);
        anime({
          targets: P,
          duration: 1500,
          x: v,
          y: c,
          rotation: Math.PI * 2,
          easing: "easeOutCubic",
          complete: ((z) => {
            return () => {
              setTimeout(() => {
                o.removeChild(z);
                $v(z.x, z.y, 6);
              }, 1400);
            };
          })(P),
        });
      })(view);
      break;
    }
    case 27: {
      ((z) => {
        var V = z.getInt32(1);
        var l = z.getFloat32(5);
        var D = z.getFloat32(9);
        var v = new PIXI.Sprite(F.portal1);
        v.width = kz * 2;
        v.height = kz * 2;
        v.anchor.set(0.5);
        if (XV[V]) {
          v.position.set(XV[V].position.x, XV[V].position.y);
        } else {
          v.position.set(-10000, -10000);
        }
        Z.addChildAt(v, 0);
        var c = new PIXI.Sprite(F.portal2);
        c.width = kz * 2;
        c.height = kz * 2;
        c.anchor.set(0.5);
        c.position.set(l, D);
        Z.addChildAt(c, 1);
        var P = XV[V] ? XV[V].scale.x : 1;
        var L = XV[V] ? XV[V].scale.y : 1;
        anime({
          targets: XV[V]
            ? XV[V].scale
            : {
                x: 1,
                y: 1,
              },
          x: 0,
          y: 0,
          easing: "easeInCubic",
          duration: Dl[5] * 500,
          complete: ((z, v) => {
            return () => {
              Z.removeChild(z);
              if (XV[V]) {
                if (XV[V]) {
                  XV[V].position.set(l, D);
                }
                anime({
                  targets: XV[V]
                    ? XV[V].scale
                    : {
                        x: 0,
                        y: 0,
                      },
                  x: P,
                  y: L,
                  easing: "easeOutCubic",
                  duration: Dl[5] * 500,
                  complete: ((z) => {
                    return () => {
                      Z.removeChild(z);
                      if (XV[V]) {
                        XV[V].scale.set(1, 1);
                      }
                    };
                  })(v),
                });
              } else {
                Z.removeChild(v);
              }
            };
          })(v, c),
        });
      })(view);
      break;
    }
    case 28: {
      ((z) => {
        Kz = z.getInt32(1);
        if (hz != 2 || n) {
          if (hz == 4 && Kz != 0) {
            if (XV[HV]) {
              XV[HV].visible = false;
            }
            document.getElementById("gm-1v1-lobby").style.display = "none";
            document.getElementById("chat-block").classList.remove("typing");
            document
              .getElementById("chat-block")
              .classList.remove("gm-1v1-lobby");
            document.getElementById("chat-input").blur();
            document.getElementById("spectate-1v1-ui").style.display = "block";
          }
        } else {
          if (!(n = XV[HV].position)) {
            n = {
              x: Oz / 2,
              y: ez / 2,
            };
          }
          f = -1000;
          XV[HV].visible = false;
          Xz = -1;
          document.getElementById("buy-screen").style.display = "none";
          showAlert("You are spectating until end of round", 10000);
          Gv = setTimeout(() => {
            if (JV == 2) {
              showAlert(
                (Fl ? "Tap" : "Click") + " anywhere to spectate next teammate",
                10000,
              );
            }
            Gv = null;
          }, 10000);
        }
        if (isTourneyOrganizer && hD && mc && Kz == 0) {
          setTimeout(() => {
            hc(2);
          }, 3000);
        }
      })(view);
      break;
    }
    case 29: {
      ((z) => {
        var V = z.getInt32(1);
        var l = Nl(z, 5);
        var D = z.getInt32(6 + l.length * 2);
        var v = -1;
        if (z.byteLength >= 6 + l.length * 2 + 4 + 4 - 1) {
          v = z.getInt32(6 + l.length * 2 + 4);
        }
        var c = 0;
        if (z.byteLength >= 6 + l.length * 2 + 4 + 4 + 1) {
          c = z.getUint8(6 + l.length * 2 + 4 + 4);
          fz[V] = c;
        }
        0;
        nz[V] = ol(l, " ").substring(0, 12);
        if (V != HV || window.location.search !== "?skin-editor") {
          cachedSkins[V] = D;
        }
        if (XV[V]) {
          XV[V].usernameText.text = nz[V];
        }
        if (v != -1) {
          uV[V] = v;
          if (V == HV) {
            MV = v;
          }
        }
        if (hz == 2) {
          delete cl[V];
          if (V == HV) {
            playerLine.tint = generateColor(HV);
            wz.tint = generateColor(HV);
          }
          if (XV[V]) {
            zc(V);
          }
        }
        if (c > 0 && V == HV && V > 0 && XV[HV]) {
          zc(V);
        }
      })(view);
      break;
    }
    case 31: {
      ((z) => {
        var V = z.getInt32(1);
        if (V != 0) {
          var l =
            hz == 1 || hz == 2 ? generateColorWithTeams(V) : generateColor(V);
          var D = (l & 16711680) >> 16;
          var v = (l & 65280) >> 8;
          var c = l & 255;
          var P = 255;
        } else {
          var D = 0;
          var v = 0;
          var c = 0;
          var P = 0;
        }
        var L = 5;
        var W = [];
        while (L + 3 <= z.byteLength) {
          var g = z.getUint8(L);
          var q = z.getUint8(L + 1);
          var m = z.getUint8(L + 2);
          W.push({
            y: g,
            x1: q,
            x2: m,
          });
          L += 3;
        }
        if (V == 0 && !mc) {
          x.data.set(J.data);
        }
        ((z, V, l, D, v, c) => {
          for (var P = 0; P < z.length; P++) {
            for (var L = z[P].x1; L <= z[P].x2; L++) {
              var W = (z[P].y * J.width + L) * 4;
              if (
                !c ||
                J.data[W + 0] != 0 ||
                J.data[W + 1] != 0 ||
                J.data[W + 2] != 0 ||
                J.data[W + 3] != 255
              ) {
                J.data[W + 0] = V;
                J.data[W + 1] = l;
                J.data[W + 2] = D;
                J.data[W + 3] = v;
              }
            }
          }
        })(W, D, v, c, P, FV);
        if (kv) {
          clearTimeout(kv);
        }
        kv = setTimeout(() => {
          minimapCanvasContext.putImageData(J, 0, 0);
          if (Iv) {
            clearInterval(Iv);
          }
          if (V == 0 && !mc) {
            var z = 0;
            Iv = setInterval(() => {
              z++;
              minimapCanvasContext.putImageData(z % 2 == 0 ? J : x, 0, 0);
              if (z >= 10) {
                clearInterval(Iv);
              }
            }, 250);
          }
        }, 100);
      })(view);
      break;
    }
    case 34: {
      ((z) => {
        z.getUint8(1);
        var V = z.getFloat32(2);
        var l = z.getFloat32(6);
        var D = z.getFloat32(10);
        z.getFloat32(14);
        var v = (V * 100) / tD;
        if (hz == 1 && document.getElementById("respawn-max-control-label")) {
          document.getElementById("respawn-max-control-label").innerHTML =
            "Territory  built by you: ";
        }
        if (hz != 2) {
          document.getElementById("respawn-max-control").innerHTML = rv(v);
          document.getElementById("respawn-max-score").innerHTML =
            Math.floor(l);
        }
        document.getElementById(
          "respawn-earned-coins" + (hz == 2 ? "-gm2" : ""),
        ).innerHTML =
          googleLoggedIn || facebookLoggedIn || D < 1
            ? Math.floor(D)
            : '<span style="text-decoration: line-through;">' +
              Math.floor(D) +
              "</span> 0";
        document.getElementById(
          "respawn-panel-earnings" + (hz == 2 ? "-gm2" : ""),
        ).style.display = "table-cell";
        if (Zl && !_P) {
          document.getElementById(
            "respawn-promo" + (hz == 2 ? "-gm2" : ""),
          ).innerHTML =
            '<img style="cursor: pointer;" onclick="defly.showMyAccount();" src="img/premium-inc.png">';
          document.getElementById(
            "respawn-promo" + (hz == 2 ? "-gm2" : ""),
          ).style.backgroundColor = "transparent";
        }
        if (!_P && (googleLoggedIn || facebookLoggedIn) && !Zl && qz > 5) {
          var c = Math.random() < 0.5;
          document.getElementById(
            "respawn-feedback" + (hz == 2 ? "-gm2" : ""),
          ).style.display = c ? "none" : "block";
          document.getElementById(
            "respawn-get-premium" + (hz == 2 ? "-gm2" : ""),
          ).style.display = c ? "block" : "none";
        }
      })(view);
      break;
    }
    case 35: {
      ((z) => {
        var V = mc && e == 1;
        if (hz == 2) {
          AV = defuseColors;
          colorNamesNew = Vl;
        }
        var l = z.getUint8(1);
        _V = z.getUint8(2);
        var D = 3;
        var v = {};
        for (var c = 0; c < _V; c++) {
          var P = z.getInt32(D);
          if (hz != 2 && !Rv && c == 0 && P > 1) {
            AV.splice(0, 0, 5066061);
            colorNamesNew.splice(0, 0, "Walls");
            Rv = true;
          }
          var L = z.getFloat32(D + 4);
          if (L < 0) {
            L = 0;
          }
          var W = z.getUint8(D + 8) == 1;
          var g = z.getUint8(D + 9);
          D += 10;
          var q = [];
          for (var m = 0; m < g; m++) {
            var h = z.getInt32(D);
            D += 4;
            q.push(h);
          }
          v[P] = {
            mapPercent: L,
            members: q,
            available: W,
          };
        }
        var U = '<tr class="team-name">';
        for (var t in v) {
          var j = AV[t - 1];
          if (j == 16252714) {
            j = 13817893;
          }
          U +=
            "<td" +
            (V ? ' style="background-color: ' + HP(j) + ';"' : "") +
            ">" +
            colorNamesNew[t - 1] +
            "</td>";
        }
        if (hz == 1) {
          U += '</tr><tr class="map-percent">';
          for (var t in v) {
            var v_t = v[t];
            U += "<td>" + rv(v_t.mapPercent ? v_t.mapPercent : 0) + "%</td>";
          }
        }
        if (!V) {
          U += '</tr><tr class="player-count">';
          for (var t in v) {
            if (!v[t].members) {
              console.error(v, t, v[t]);
            }
            U += "<td>" + v[t].members.length + "/" + l + " players</td>";
          }
        }
        U += '</tr><tr class="player-names">';
        for (var t in v) {
          var v_t = v[t];
          U += "<td>";
          if (isTourneyOrganizer && V && v_t.members.length > 6) {
            var B = [];
            for (var c = 0; c < 7; c++) {
              var C;
              do {
                C = Math.floor(Math.random() * v_t.members.length);
              } while (B.indexOf(C) !== -1);
              B.push(C);
            }
            var p = [];
            for (var c = 0; c < B.length; c++) {
              p.push(v_t.members[B[c]]);
            }
            v_t.members = p;
          }
          for (var c = 0; c < Math.min(v_t.members.length, 6); c++) {
            var Y = v_t.members[c];
            var o = nz[Y] ? nz[Y] : "Unknown";
            if (c > 0) {
              U += "<br />";
            }
            U += Cl(o);
          }
          if (v_t.members.length > 6) {
            U += "<br />...";
          }
          U += "</td>";
        }
        U += "</tr><tr>";
        if (!V) {
          U += '<tr id="team-choice-buttons">';
          for (var t in v) {
            var j = AV[t - 1];
            if (j == 16252714) {
              j = 13817893;
            }
            U +=
              '<td><button class="button" style="background-color: ' +
              HP(j) +
              '" onclick="defly.selectTeam(' +
              t +
              ');">Select</button></td>';
          }
          U += "</tr>";
        }
        if (V) {
          var Z = document.createElement("table");
          Z.setAttribute("id", "admin-player-list");
          Z.innerHTML = U;
          document.body.appendChild(Z);
        } else {
          document.getElementById("team-choice-table").innerHTML = U;
          document.getElementById("team-choice-loading").style.display = "none";
          document.getElementById("choose-team-popup").style.display = "block";
          clearTimeout(Sv);
          Sv = setTimeout(Xv, CV ? 1000 : 10000);
          if (document.getElementById("youtube-live")) {
            document.getElementById("youtube-live").style.display = "none";
          }
        }
        if (isTourneyOrganizer && !hD) {
          hD = setInterval(() => {
            hc(5);
          }, 60000);
          UD = setInterval(() => {
            hc(8);
            setTimeout(() => {
              document.body.removeChild(
                document.getElementById("admin-player-list"),
              );
            }, 10000);
          }, 60000);
        }
      })(view);
      break;
    }
    case 36: {
      fv(view);
      break;
    }
    case 37: {
      fv(view, true);
      break;
    }
    case 38: {
      ((z) => {
        var V = 1;
        var l = Pz >= 1 ? 2 : 1;
        while (V + 4 <= z.byteLength) {
          var D = z.getFloat32(V);
          if (hz == 1 && l == MV && !mc) {
            document.getElementById("map-control-value").innerHTML = rv(
              D > 99.9 ? 100 : D,
            );
            document.getElementById("map-control-bar-value").style.width =
              D + "%";
          }
          V += 4;
          var v = document.getElementById(
            "map-control-bar-team-" + (l - (Pz >= 1 ? 0 : 1)),
          );
          if (v) {
            v.style.width = D + "%";
          }
          l++;
        }
      })(view);
      break;
    }
    case 39: {
      ((z) => {
        if (WV) {
          return;
        }
        var V = Cl(ol(Nl(z, 1), ""));
        if (mc) {
          var l = V.match(/^(.* joined the game in team )#([1-9])$/);
          if (l) {
            V = l[1] + colorNamesNew[parseInt(l[2]) - 1];
          }
        }
        XD(V, PV ? "info-dark" : "info");
      })(view);
      break;
    }
    case 40: {
      ((z) => {
        if (hz == 4) {
          var V = z.getInt32(1);
          var l = z.getInt32(5);
          var D = z.byteLength >= 10 && z.getUint8(9) == 1;
          document.getElementById("gm-1v1-result-title").innerHTML = D
            ? "Match cancelled (opponent disconnected)"
            : V == 0
              ? "No winner, rematch?"
              : V == HV
                ? "You defeated " + Cl(nz[l])
                : "You lost to " + Cl(nz[V]);
          document.getElementById("respawn-earned-coins-gm4").innerHTML = D
            ? 0
            : V == HV
              ? 10
              : 0;
          document.getElementById("respawn-total-earned-coins-gm4").innerHTML =
            Rz * 10;
        } else {
          if (document.getElementById("game-won")) {
            document.body.removeChild(document.getElementById("game-won"));
          }
          var v = Math.round((z.getInt32(1) * 1) / 60);
          var c = document.createElement("div");
          c.setAttribute("id", "game-won");
          if (PV) {
            c.style.color = "white";
          }
          document.body.appendChild(c);
          vv = true;
          var P = c;
          if (!n) {
            P = document.createElement("div");
            var L = document.createElement("div");
            L.className = "table-container";
            var W = document.createElement("table");
            var g = document.getElementById("lb-player-points").innerHTML;
            var q =
              document.getElementById("map-control-value").innerHTML + "%";
            var m = lz / 60;
            mz = m;
            var h = Math.floor(m / 60);
            var U = Math.floor(m % 60);
            var t = (h > 0 ? h + " min. " : "") + U + " s";
            W.innerHTML =
              '<tr><td class="stat">Score:</td><td class="value" >' +
              g +
              '</td></tr><tr><td class="stat">Map controlled:</td><td class="value">' +
              q +
              '</td></tr><tr><td class="stat">Time Alive:</td><td class="value">' +
              t +
              '</td></tr><tr><td class="stat">Kills:</td><td class="value">' +
              Rz +
              "</td></tr>";
            if (googleLoggedIn || facebookLoggedIn) {
              W.innerHTML +=
                '<tr><td class="stat">Coins earned:</td><td class="value"><span>' +
                CL(hz, g) +
                '</span> <img src="img/coin.png"></td></tr>';
            }
            c.appendChild(P);
            L.appendChild(W);
            c.appendChild(L);
            var j = document.createElement("div");
            j.className = "buttons";
            var a = document.createElement("button");
            var B = document.createElement("button");
            a.setAttribute("type", "button");
            B.setAttribute("type", "button");
            a.className = "back button";
            B.className = "button homepage";
            a.innerHTML = "Keep playing";
            B.innerHTML = "Back to homepage";
            j.appendChild(a);
            j.appendChild(B);
            c.appendChild(j);
            a.addEventListener("click", () => {
              L.style.display = "none";
              j.style.display = "none";
            });
            B.addEventListener("click", Il);
          }
          anime({
            targets: c,
            delay: 1000,
            opacity: [0, 1],
            easing: "linear",
            duration: 500,
          });
          setInterval(() => {
            v--;
            P.innerHTML =
              (n
                ? "Game has been won!"
                : "Congratulations, You won the game !") +
              '<div class="sub"> (server will restart in ' +
              v +
              " seconds...)</div>";
          }, 1000);
          if (!n) {
            (() => {
              eD = new PIXI.Container();
              window.innerWidth;
              window.innerHeight;
              var z = window.innerWidth * 0.05;
              var V = window.innerWidth * 0.12;
              var l = -Math.PI / 2;
              var D = l - Math.PI / 8;
              var v = l + Math.PI / 8;
              for (var c = 0; c < 300; c++) {
                var P = new PIXI.Sprite(F.confetti);
                var L =
                  (window.innerHeight / 40) *
                  ((m = 1.33), (q = 0.66) + Math.random() * (m - q));
                P.size = L;
                P.width = L;
                P.height = L / 2;
                P.x =
                  c < 150 ? window.innerWidth * 0.25 : window.innerWidth * 0.75;
                P.y = window.innerHeight;
                var W =
                  Math.random() * (v - D) +
                  D +
                  (c < 150 ? 0 : (-Math.PI * 0) / 2);
                var g = Math.random() * (V - z) + z;
                P.sx = Math.cos(W) * g;
                P.sy = Math.sin(W) * g;
                P.tint = (Dv(30, 255) << 16) + (Dv(30, 230) << 8) + Dv(30, 230);
                P.r = L;
                P.d = Math.random() * 300 + 11;
                P.tilt = Math.floor(Math.random() * 33) - 11;
                P.tiltAngleIncremental = Math.random() * 0.07 + 0.05;
                P.tiltAngle = 0;
                P.anchor.set(0.5);
                eD.addChild(P);
              }
              var q;
              var m;
              clearInterval(ND);
              ND = setInterval(() => {
                for (var z = 0; z < eD.children.length; z++) {
                  var V = eD.children[z];
                  V.x += V.sx;
                  V.y += V.sy;
                  V.sx *= 0.9;
                  V.sy *= 0.9;
                  V.tiltAngle += V.tiltAngleIncremental;
                  V.y += (Math.cos(V.d) + 3 + V.r / 2) / 2;
                  V.tilt = Math.sin(V.tiltAngle - z / 3) * 15;
                  V.rotation = V.tilt / 30 + Math.PI / 2;
                  V.width =
                    V.size * (Math.abs(Math.sin(V.tiltAngle)) * 0.8 + 0.2);
                  V.height =
                    (V.size / 2) *
                    (Math.abs(Math.cos(V.tiltAngle)) * 0.8 + 0.2);
                }
              }, 20);
            })();
            setTimeout(() => {
              clearInterval(ND);
              eD = null;
            }, 10000);
          }
        }
      })(view);
      break;
    }
    case 54: {
      ((z) => {
        var V = z.getInt32(1);
        if (V == HV) {
          showAlert("You reached 80%, now kill everyone to win!", 20000, true);
        } else if (V == 0 || V == HV || n) {
          if (V == 0 && cv != 0 && !n) {
            showAlert("Your position is no longer being shown!", 5000, true);
          }
        } else {
          showAlert(
            "A player reached 80%, your position is shown to them!",
            20000,
            true,
          );
        }
        cv = V;
      })(view);
      break;
    }
    case 41: {
      ((z) => {
        var V = z.getInt32(1);
        var l = Nl(z, 5);
        if (V == -2) {
          showAlert(l, 5000);
          return;
        }
        if (hz == 4 && V == 0 && l.startsWith("1v1RESULT/")) {
          var D = l.split("/");
          var v = parseInt(D[1]) == 1;
          var c = parseInt(D[1]) == 2;
          var P = parseInt(D[2]);
          var L = parseInt(D[3]);
          var W = P == HV || L == HV;
          XD(
            c
              ? P == HV || L == HV
                ? "Your match was cancelled"
                : "Match between " +
                  Cl(nz[P]) +
                  " and " +
                  Cl(nz[L]) +
                  " was cancelled"
              : v
                ? (P == HV ? "You" : Cl(nz[P])) +
                  " and " +
                  (L == HV ? "you" : Cl(nz[L])) +
                  " stupidly collided"
                : (L == HV ? "You are " : Cl(nz[L]) + " is ") +
                  "victorious over " +
                  (P == HV ? "you" : Cl(nz[P])),
            W ? "bold" : PV ? "info-dark" : "info",
          );
          return;
        }
        if (V == 0) {
          l = ol(l, "");
        } else if (V != -1 && V != 0 && V != HV) {
          l = ol(l, "$#&@%");
        }
        if (V != -1 && V != 0) {
          l = Cl(l);
        }
        if (V == -1) {
          XD(l, "system");
        } else if (V != 0 || WV) {
          if (l.length > 0 && !LV) {
            XD(
              '<span class="name">' +
                Cl(nz[V]) +
                ": </span><span>" +
                l +
                "</span>",
            );
          }
        } else {
          XD(l, PV ? "info-dark" : "info");
        }
      })(view);
      break;
    }
    case 42: {
      ((z) => {
        var V = z.getInt32(1);
        var l = z.getFloat32(5);
        var D = z.getFloat32(9);
        var v = z.getFloat32(13);
        switch (V) {
          case 0: {
            var c = "capture-blue-A";
            break;
          }
          case 1: {
            var c = "capture-blue-B";
          }
        }
        var P = new PIXI.Graphics();
        P.position.set(l, D);
        P.visible = false;
        P.alpha = 0.5;
        a.addChild(P);
        var L = new PIXI.Sprite(F[c]);
        L.position.set(l, D);
        L.width = v * 2;
        L.height = v * 2;
        L.anchor.set(0.5);
        a.addChild(L);
        rD[V] = {
          x: l,
          y: D,
          type: V,
          radius: v,
          progress: P,
          sprite: L,
        };
        var W = document.getElementById("minimap-target-positions");
        if (l >= -12 && D >= -12 && l <= Oz + 12 && D <= ez + 12) {
          var g = document.createElement("div");
          g.innerHTML = V == 0 ? "A" : "B";
          g.style.left = (l / Oz) * 100 + "%";
          g.style.top = (D / ez) * 100 + "%";
          W.appendChild(g);
        }
      })(view);
      break;
    }
    case 44: {
      ((z) => {
        var V = JV;
        JV = z.getUint8(1);
        xV = z.getFloat32(2);
        0;
        document.getElementById("countdown").style.display = "block";
        lv();
        if (V != JV) {
          if (JV == 1) {
            showAlert("Round will start shortly", (xV - 1) * 1000);
            if (!mc) {
              n = null;
              Kz = 0;
              if (XV[HV]) {
                XV[HV].visible = true;
              }
              ownPlayer = null;
              document.getElementById("respawn-gm2").style.display = "none";
              document.getElementById("bs-kills").innerHTML = Rz;
              document.getElementById("bs-deaths").innerHTML = yz;
              document.getElementById("bs-rounds-won").innerHTML =
                bz + "/" + Xz;
              document.getElementById("buy-screen").style.display = "block";
              Sc = [false, false, false, false];
              Xc();
            }
          } else if (JV == 2) {
            showAlert(
              uV[HV] == 2
                ? "Protect the blue bomb spots or kill every red player to win"
                : "Plant the bomb at blue spots or kill every blue player to win",
              10000,
            );
          } else if (JV == 3) {
            var l = z.getUint8(6);
            var D = z.getUint8(7);
            if (D == 2) {
              Hz = true;
              rz = new Date().getTime();
            }
            showAlert(MD[(l == MV ? 0 : 4) + D], 5000);
            if (l == MV) {
              bz++;
            }
            Xz++;
            document.getElementById("countdown-value").className = "";
            document.getElementById("countdown-bomb-message").style.display =
              "none";
            document.getElementById("respawn-gm2").style.display = "none";
            if (typeof gtag != "undefined") {
              gtag("event", "RoundEnded", {
                event_category: "Game",
                event_label: l == MV ? "Win" : "Lose",
              });
            }
          } else if (JV == 4) {
            showAlert(
              uV[HV] == 2
                ? "The bomb has been planted! Defuse it by staying still inside the bomb spot"
                : "Your team planted the bomb, defend it until the countdown reaches 0",
              10000,
            );
            document.getElementById("countdown-value").className =
              "animated pulse bigger";
            document.getElementById("countdown-bomb-message").style.display =
              "block";
          }
        }
        if (Gv) {
          clearTimeout(Gv);
          Gv = null;
        }
      })(view);
      break;
    }
    case 45: {
      ((z) => {
        var V = z.getUint8(1);
        var l = rD[z.getUint8(2)];
        var D = z.getInt32(3);
        var l_progress = l.progress;
        if (V == 0) {
          l_progress.clear();
          l_progress.visible = true;
          if (l_progress.animInterval) {
            clearInterval(l_progress.animInterval);
          }
          l_progress.startTime = new Date().getTime();
          l_progress.animInterval = setInterval(() => {
            var z = new Date().getTime() - l_progress.startTime;
            l_progress.clear();
            var V = Math.min(z, D) / D;
            if (JV == 4) {
              V = 1 - V;
            }
            if (V > 0) {
              l_progress.beginFill(AV[2]);
              l_progress.arc(
                0,
                0,
                l.radius,
                -Math.PI / 2,
                -Math.PI / 2 + Math.PI * 2 * V,
              );
              l_progress.lineTo(0, 0);
              l_progress.endFill();
            }
            if (z > D) {
              clearInterval(l_progress.animInterval);
              delete l_progress.animInterval;
              delete l_progress.startTime;
            }
          }, 20);
        } else if (V == 1) {
          l.progress.visible = false;
        } else if (V == 2) {
          if (l_progress.animInterval) {
            clearInterval(l_progress.animInterval);
          }
          l_progress.clear();
          l_progress.beginFill(AV[2]);
          l_progress.arc(
            0,
            0,
            l.radius,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2,
          );
          l_progress.lineTo(0, 0);
          l_progress.endFill();
        }
      })(view);
      break;
    }
    case 46: {
      ((z) => {
        var V = z.getFloat32(1);
        document.getElementById("money-left-gm2").innerHTML = V;
        var l = z.getFloat32(5);
        document.getElementById("money-spent-gm2").innerHTML = l;
        var D = z.getFloat32(9);
        document.getElementById("money-earned-gm2").innerHTML = D;
        var v = z.getUint8(13);
        for (var c = 0; c <= 5; c++) {
          document.getElementById("vehicule-" + c + "-gm2").className =
            v == c ? "selected" : "";
        }
        document.getElementById("gear-100-gm2").innerHTML = z.getUint8(14);
        document.getElementById("gear-101-gm2").innerHTML = z.getUint8(15);
        document.getElementById("gear-102-gm2").innerHTML = z.getUint8(16);
        document.getElementById("gear-103-gm2").innerHTML = z.getUint8(17);
        document.getElementById("gear-104-gm2").innerHTML = z.getUint8(18);
        dD();
      })(view);
      break;
    }
    case 47: {
      ((z) => {
        var V = z.getInt32(1);
        document.getElementById("respawn-button").innerHTML =
          V > 0 ? "Respawn<div>at level " + V + "</div>" : "Respawn";
      })(view);
      break;
    }
    case 48: {
      ((z) => {
        var V = z.getUint8(1);
        uD = [];
        var l = 2;
        var D = "";
        for (var v = 0; v < V; v++) {
          var c = z.getUint8(l);
          var P = Nl(z, l + 1);
          l += 2 + P.length * 2;
          uD.push({
            id: c,
            name: P,
          });
          D += '<div onclick="defly.voteForMap(' + v + ');">' + P + "</div>";
        }
        console.log("received map to vote for", uD);
        document.getElementById("map-vote-candidates").innerHTML = D;
        document.getElementById("map-vote").style.display = "block";
      })(view);
      break;
    }
    case 55: {
      document.getElementById("spawn-lose").style.display = "block";
      document.getElementById("respawn-button").style.display = "none";
      break;
    }
    case 56: {
      ((z) => {
        kothCoordinates = {
          x1: z.getFloat32(1),
          y1: z.getFloat32(5),
          x2: z.getFloat32(9),
          y2: z.getFloat32(13),
        };
        tV = true;
        F["tower-kh"] = PIXI.Texture.fromImage("img/tower-kh.png");
      })(view);
      break;
    }
    case 57: {
      ((z) => {
        if (Rv) {
          return;
        }
        for (
          var V = Nl(z, 1).replace(/ +/g, "").split("-"), l = 0;
          l < V.length;
          l++
        ) {
          var D = parseInt(V[l]);
          if (isFinite(D) && D >= 1 && D <= colors2.length) {
            AV[l] = colors2[D - 1];
            if (!zl) {
              colorNamesNew[l] = colorNames[D - 1];
            }
          }
        }
      })(view);
      break;
    }
    case 58: {
      ((z) => {
        var V = z.getInt32(1);
        var l = z.getFloat32(5);
        var D = z.getFloat32(9);
        var v = z.getUint8(13) > 0;
        var c = z.getFloat32(14);
        var P = z.getFloat32(18);
        console.log("INPUT", V, v, l, D, c, P);
        if (XV[Kz]) {
          var L = new PIXI.Sprite(F.shoot);
          L.anchor.set(0.5);
          if (isFinite(c)) {
            L.width = L.height = kz * 0.2;
            L.tint = 255;
            L.x = c;
            L.y = P;
          } else {
            L.width = L.height = kz * 0.1;
            L.tint = 16711680;
            L.x = XV[Kz].x + Math.cos(l) * D;
            L.y = XV[Kz].y + Math.sin(l) * D;
          }
          Z.addChild(L);
          anime({
            targets: L,
            alpha: 0,
            easing: "linear",
            duration: 500,
            complete: () => {
              Z.removeChild(L);
            },
          });
          var W =
            XV[Kz].filters && XV[Kz].filters.length > 0
              ? XV[Kz].filters[0]
              : null;
          if (!W) {
            W = new PIXI.filters.ColorMatrixFilter();
            XV[Kz].filters = [W];
          }
          if (v) {
            W.brightness(2);
          } else {
            W.reset();
          }
        }
      })(view);
      break;
    }
    case 59: {
      ((z) => {
        if (Rv) {
          return;
        }
        for (var V = Nl(z, 1).split(";"), l = 0; l < V.length; l++) {
          colorNamesNew[l] = V[l];
        }
        zl = true;
      })(view);
      break;
    }
    case 60: {
      ((z) => {
        var V = false;
        if (!wD) {
          document.getElementById("homepage").style.display = "none";
          document.getElementById("homepage").style.display = "none";
          _D();
          V = true;
          document
            .getElementById("gm-1v1-button-continue")
            .addEventListener("click", ED);
          document
            .getElementById("gm-1v1-button-back")
            .addEventListener("click", Il);
          document
            .getElementById("gm-1v1-button-back2")
            .addEventListener("click", Il);
          document
            .getElementById("back-to-1v1-lobby-button")
            .addEventListener("click", () => {
              Tc(-1);
              _D();
              if (
                typeof aiptag != "undefined" &&
                aiptag.cmd.display.push &&
                !_P &&
                Date.now() - uz > 30000
              ) {
                aiptag.cmd.display.push(() => {
                  aipDisplayTag.display("defly-io_300x250");
                });
                uz = Date.now();
              }
            });
          document
            .getElementById("spectate-1v1-previous-button")
            .addEventListener("click", () => {
              Tc(0, true);
            });
          document
            .getElementById("spectate-1v1-next-button")
            .addEventListener("click", () => {
              Tc(0, false);
            });
          if (document.getElementById("gm-1v1-players-header")) {
            const z = document
              .getElementById("gm-1v1-players-header")
              .getElementsByTagName("th");
            for (let V = 0; V < z.length; V++) {
              z[V].addEventListener("click", () => {
                AD(V);
              });
            }
          }
          if (typeof aiptag != "undefined" && aiptag.cmd.display.push && !_P) {
            aiptag.cmd.display.push(() => {
              aipDisplayTag.display("defly-io_300x250");
            });
            uz = Date.now();
          }
          wD = true;
        }
        for (var l = z.getInt32(1), D = 5, v = 0; v < l; v++) {
          var c = z.getInt32(D);
          var P = z.getInt32(D + 4);
          var L = z.getInt32(D + 8);
          var W = z.getUint8(D + 12);
          D += 13;
          var nz_c = nz[c];
          if (!V && !EV[c]) {
            XD(Cl(nz_c) + " entered the lobby", PV ? "info-dark" : "info");
          }
          EV[c] = {
            name: nz_c,
            kills: P,
            deaths: L,
            status: W,
          };
          if (zv == c && ((Vv && W == 1) || (!Vv && W == 0))) {
            document.getElementById("gm-1v1-confirm-duel").style.visibility =
              "hidden";
          }
        }
        OD();
      })(view);
      break;
    }
    case 61: {
      ((z) => {
        var V = z.getInt32(1);
        XD(Cl(EV[V].name) + " left the lobby", PV ? "info-dark" : "info");
        delete EV[V];
        OD();
        delete cl[V];
        delete nz[V];
        if (zv == V) {
          document.getElementById("gm-1v1-confirm-duel").style.visibility =
            "hidden";
        }
      })(view);
      break;
    }
    case 62: {
      ((z) => {
        var V = z.getInt32(1);
        if (V) {
          XD(Cl(EV[V].name) + " is challenging you!", "bold");
        }
        var l = z.getInt32(5);
        var D = "";
        for (let V = 0; V < l; V++) {
          const l = z.getInt32(9 + V * 4);
          D +=
            '<div><div class="duel-text">' +
            Cl(EV[l].name) +
            ' is challenging you, accept?</div> <div onclick="if (event.isTrusted) defly.answerChallenge(' +
            l +
            ', true);" class="button orange">YES</div> <div onclick="if (event.isTrusted) defly.answerChallenge(' +
            l +
            ', false);" class="button">NO</div></div>';
        }
        document.getElementById("gm-1v1-duel-list").innerHTML = D;
      })(view);
      break;
    }
    case 63: {
      ((z) => {
        var V = z.getInt32(1);
        var l = z.getUint8(5);
        if (l < 2) {
          XD(
            Cl(EV[V].name) +
              (l ? " accepted" : " rejected") +
              " your challenge",
            "bold",
          );
          EV[V].challenged = false;
          OD();
        }
        if (l == 1 || l == 2) {
          ZV = V;
          for (var V in EV) {
            EV[V].challenged = false;
          }
        }
      })(view);
      break;
    }
    case 64: {
      ((z) => {
        var V = Nl(z, 1)
          .replace(/[ ,-]+/g, " ")
          .split(" ");
        Gz = [];
        for (var l = 0; l < V.length; l++) {
          var D = parseInt(V[l]);
          if (DD[D]) {
            Gz.push(D);
          } else {
            console.error("Skin id does not exists", D);
          }
        }
      })(view);
      break;
    }
    case 98: {
      xz = true;
      console.log("Received: kicked for inactivity");
      try {
        q.close();
      } catch (z) {}
      if (n || vv) {
        document.location.reload();
      }
      break;
    }
    case 99: {
      var c = new Date().getTime() - P;
      el(c);
      console.log("ping is", c);
      0;
      break;
    }
    default: {
      console.log("unhandled message code", opcode);
    }
  }
}
function el(z) {
  new Date().getTime();
  if (L) {
    L = L * 0.9 + z * 0.1;
    if (z > W) {
      W = z;
    }
    if (z < g) {
      g = z;
    }
  } else {
    W = z;
    L = z;
    g = L;
  }
}
function Nl(z, V) {
  for (var l = z.getUint8(V++), D = "", v = 0; v < l; v++) {
    var c = z.getUint8(V + v * 2 + 1) | (z.getUint8(V + v * 2 + 0) << 8);
    D += String.fromCharCode(c);
  }
  return D;
}
function zD(z, V, l) {
  z.setUint8(V, l.length);
  for (var D = 0; D < l.length; D++) {
    var v = l.charCodeAt(D);
    z.setUint8(V + 1 + D * 2 + 1, v & 255);
    z.setUint8(V + 1 + D * 2 + 0, v >>> 8);
  }
}
function VD(z, V) {
  var l = new PIXI.Sprite(F["wall-line"]);
  l.dot1 = z;
  l.dot2 = V;
  l.rotation = Math.atan2(V.y - z.y, V.x - z.x);
  l.x = (z.x + V.x) / 2;
  l.y = (z.y + V.y) / 2;
  l.anchor.set(0.5);
  l.height = dV;
  l.width =
    Math.sqrt((V.x - z.x) ** 2 + (V.y - z.y) ** 2) - (z.size + V.size) * 0.9;
  z.lines.push(l);
  V.lines.push(l);
  return l;
}
var lD;
var DD = {
  1: {
    base: "player1",
    notint: "player1-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 0.6329729782327356,
      },
    ],
    size: 1,
  },
  2: {
    base: "player2",
    notint: "player2-notint",
    rotors: [
      {
        img: "rotor2",
        x: -30.96 / 46.24,
        y: -30.96 / 46.24,
        speed: Math.PI * 8,
        size: 19.593 / 65.333,
      },
      {
        img: "rotor3",
        x: -30.96 / 46.24,
        y: 30.96 / 46.24,
        speed: Math.PI * 8,
        size: 19.593 / 65.333,
      },
      {
        img: "rotor3",
        x: 30.96 / 46.24,
        y: -30.96 / 46.24,
        speed: Math.PI * 8,
        size: 19.593 / 65.333,
      },
      {
        img: "rotor2",
        x: 30.96 / 46.24,
        y: 30.96 / 46.24,
        speed: Math.PI * 8,
        size: 19.593 / 65.333,
      },
    ],
    size: 65.333 / 102.769,
  },
  3: {
    base: "player3",
    notint: "player3-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 0.6329729782327356,
      },
    ],
    size: 104.789 / 102.769,
  },
  4: {
    base: "player4",
    notint: "player4-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 0.6329729782327356,
      },
    ],
    size: 102.621 / 102.769,
  },
  5: {
    base: "player5",
    notint: "player5-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 0.6329729782327356,
      },
    ],
    size: 97.57 / 102.769,
  },
  6: {
    base: "player6",
    notint: "player6-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 0.6329729782327356,
      },
    ],
    size: 102.621 / 102.769,
  },
  7: {
    base: "player7",
    notint: "player7-notint",
    rotors: [
      {
        img: "rotor2",
        x: -21.97 / 38.3945,
        y: -21.72 / 38.3945,
        speed: Math.PI * 8,
        size: 19.593 / 76.789,
      },
      {
        img: "rotor3",
        x: -21.72 / 38.3945,
        y: 21.72 / 38.3945,
        speed: Math.PI * 8,
        size: 19.593 / 76.789,
      },
      {
        img: "rotor3",
        x: 21.97 / 38.3945,
        y: -21.72 / 38.3945,
        speed: Math.PI * 8,
        size: 19.593 / 76.789,
      },
      {
        img: "rotor2",
        x: 21.97 / 38.3945,
        y: 21.72 / 38.3945,
        speed: Math.PI * 8,
        size: 19.593 / 76.789,
      },
    ],
    size: 76.789 / 102.769,
  },
  8: {
    base: "player8",
    notint: "player8-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: (17.22 / 97.641) * 2,
        speed: Math.PI * 4,
        size: 16.545 / 97.641,
      },
      {
        img: "rotor1",
        x: 0,
        y: (-17.22 / 97.641) * 2,
        speed: Math.PI * 4,
        size: 16.545 / 97.641,
      },
    ],
    size: 97.641 / 102.769,
  },
  9: {
    base: "player9",
    notint: "player9-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 51.183 / 64.879,
      },
    ],
    size: 64.879 / 102.769,
  },
  10: {
    base: "player10",
    notint: "player10-notint",
    rotors: [
      {
        img: "rotor1",
        x: (-22.48 / 72.412) * 2,
        y: 0,
        speed: Math.PI * 4,
        size: 33.953 / 72.412,
      },
      {
        img: "rotor1",
        x: (22.48 / 72.412) * 2,
        y: 0,
        speed: Math.PI * 4,
        size: 33.953 / 72.412,
      },
    ],
    size: 72.412 / 102.769,
  },
  11: {
    base: "player11",
    notint: "player11-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 65.05 / 82.769,
      },
    ],
    size: 82.769 / 102.769,
  },
  12: {
    base: "player12",
    notint: "player12-notint",
    rotors: [
      {
        img: "rotor2",
        x: -15.95 / 39.848,
        y: -24.85 / 39.848,
        speed: Math.PI * 8,
        size: 15.577 / 79.696,
      },
      {
        img: "rotor3",
        x: -15.95 / 39.848,
        y: 24.85 / 39.848,
        speed: Math.PI * 8,
        size: 15.577 / 79.696,
      },
      {
        img: "rotor3",
        x: 15.95 / 39.848,
        y: -24.85 / 39.848,
        speed: Math.PI * 8,
        size: 15.577 / 79.696,
      },
      {
        img: "rotor2",
        x: 15.95 / 39.848,
        y: 24.85 / 39.848,
        speed: Math.PI * 8,
        size: 15.577 / 79.696,
      },
    ],
    size: 79.696 / 102.769,
  },
  13: {
    base: "player13",
    notint: "player13-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 65.05 / 88.841,
      },
    ],
    size: 88.841 / 102.769,
  },
  14: {
    base: "player14",
    notint: "player14-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 34.038 / 88.841,
      },
    ],
    size: 88.841 / 102.769,
  },
  15: {
    base: "player15",
    notint: "player15-notint",
    rotors: [
      {
        img: "rotor4",
        x: 0,
        y: 0,
        speed: Math.PI * 2,
        size: 44.206 / 59.912,
      },
    ],
    size: 0.6412750926835914,
  },
  16: {
    base: "player16",
    notint: "player16-notint",
    rotors: [
      {
        img: "rotor1",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 0.6329729782327356,
      },
    ],
    size: 113.538 / 102.769,
  },
  17: {
    base: "player17",
    notint: "player17-notint",
    rotors: [
      {
        img: "rotor3",
        x: 0,
        y: -22.05 / 37.365,
        speed: Math.PI * 4,
        size: 19.289 / 74.73,
      },
      {
        img: "rotor3",
        x: 0,
        y: 22.05 / 37.365,
        speed: Math.PI * 4,
        size: 19.289 / 74.73,
      },
      {
        img: "rotor3",
        x: 21.82 / 37.365,
        y: -22.83 / 37.365,
        speed: Math.PI * 4,
        size: 19.289 / 74.73,
      },
      {
        img: "rotor3",
        x: 21.82 / 37.365,
        y: 22.83 / 37.365,
        speed: Math.PI * 4,
        size: 19.289 / 74.73,
      },
    ],
    size: 74.73 / 102.769,
  },
  18: {
    base: "player18",
    notint: "player18-notint",
    rotors: [
      {
        img: "rotor2",
        x: -25.63 / 38.7155,
        y: 0,
        speed: Math.PI * 4,
        size: 16.111 / 96.214,
      },
      {
        img: "rotor2",
        x: 11.5 / 38.7155,
        y: 22.28 / 38.7155,
        speed: Math.PI * 4,
        size: 20.019 / 96.214,
      },
      {
        img: "rotor2",
        x: 11.5 / 38.7155,
        y: -22.28 / 38.7155,
        speed: Math.PI * 4,
        size: 20.019 / 96.214,
      },
    ],
    size: 96.214 / 102.769,
  },
  19: {
    base: "player19",
    notint: "player19-notint",
    rotors: [
      {
        img: "rotor1",
        x: -3.4 / 35.1875,
        y: 16.14 / 35.1875,
        speed: Math.PI * 4,
        size: 9.354 / 70.375,
      },
      {
        img: "rotor1",
        x: -3.4 / 35.1875,
        y: -16.14 / 35.1875,
        speed: Math.PI * 4,
        size: 9.354 / 70.375,
      },
    ],
    size: 79.214 / 102.769,
  },
  20: {
    base: "player20",
    notint: "player20-notint",
    rotors: [
      {
        img: "rotor3",
        x: 0,
        y: 23.61 / 35.6755,
        speed: Math.PI * 8,
        size: 42.767 / 71.351,
      },
      {
        img: "rotor3",
        x: 0,
        y: -23.61 / 35.6755,
        speed: Math.PI * 8,
        size: 42.767 / 71.351,
      },
    ],
    size: 71.351 / 102.769,
  },
  21: {
    base: "player21",
    notint: "player21-notint",
    rotors: [
      {
        img: "rotor5",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 68.192 / 100.233,
      },
    ],
    size: 113.491 / 102.769,
  },
  22: {
    base: "player22",
    notint: "player22-notint",
    rotors: [
      {
        img: "rotor6",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 1,
      },
    ],
    size: 225 / 256,
  },
  23: {
    base: "player23",
    notint: "player23-notint",
    rotors: [
      {
        img: "rotor6",
        x: 0,
        y: 0,
        speed: Math.PI * 4,
        size: 1,
      },
    ],
    size: 225 / 256,
  },
  24: {
    base: "player24",
    notint: "player24-notint",
    rotors: [
      {
        img: "rotor7c",
        x: 0,
        y: 0,
        speed: Math.PI * 2,
        size: 1,
        layer: 0,
      },
    ],
    size: 0.6412750926835914,
  },
  25: {
    base: "player25",
    notint: "player25-notint",
    rotors: [
      {
        img: "rotor8b",
        x: 0,
        y: 0,
        speed: Math.PI * 2,
        size: 1,
        layer: 1,
      },
    ],
    size: 0.6412750926835914,
  },
};
function vD(z, V) {
  if (!lD || lD.width != z || lD.height != V) {
    lD = document.createElement("canvas");
    lD.width = z;
    lD.height = V;
  }
  return lD;
}
var cD = {};
function PD(z, V) {
  if (cD[z.textureCacheIds[0] + "-" + V]) {
    var l = cD[z.textureCacheIds[0] + "-" + V];
  } else {
    var D = V;
    var v = V;
    if (z.width > z.height) {
      v = (V / z.width) * z.height;
    }
    if (z.width < z.height) {
      D = (V / z.height) * z.width;
    }
    var c = vD(D, v);
    var P = c.getContext("2d");
    P.clearRect(0, 0, D, v);
    P.drawImage(
      z.baseTexture.source,
      z.orig.x,
      z.orig.y,
      z.orig.width,
      z.orig.height,
      0,
      0,
      D,
      v,
    );
    l = c.toDataURL("image/png");
    cD[z.textureCacheIds[0] + "-" + V] = l;
  }
  return l;
}
function LD(z, V) {
  for (
    var l = z.getImageData(0, 0, z.canvas.width, z.canvas.height),
      D = (V & 16711680) >> 16,
      v = (V & 65280) >> 8,
      c = V & 255,
      P = 0;
    P < l.data.length;
    P += 4
  ) {
    var L = l.data[P + 0];
    var W = l.data[P + 1];
    var g = l.data[P + 2];
    l.data[P + 0] = (L * D) / 255;
    l.data[P + 1] = (W * v) / 255;
    l.data[P + 2] = (g * c) / 255;
  }
  z.putImageData(l, 0, 0);
}
function htmlSkinPreview(z, size, showName) {
  const canvas = vD(256, 256);
  const ctx = canvas.getContext("2d", {
    willReadFrequently: true,
  });
  const skinId = parseInt(cachedSkins[z]) || 1;
  let DD_skinId = DD[skinId];
  if (!DD_skinId && window.location.search === "?skin-editor") {
    DD_skinId = DD[1];
  }
  const container = document.createElement("div");
  container.skinId = skinId;
  container.style.position = "relative";
  container.style.display = "inline-block";
  container.style.width = `${size}px`;
  container.style.height = `${size + (showName ? 10 : 0)}px`; // leave space for name
  container.style.fontFamily = "Arial";
  if (!DD_skinId) {
    container.className = "loading";
    return container;
  }
  ctx.clearRect(0, 0, 256, 256);
  ctx.globalCompositeOperation = "source-over";
  const baseImage = document.createElement("img");
  baseImage.style.position = "absolute";
  baseImage.style.top = `${(size * 0.09999999999999998) / 2}px`;
  baseImage.style.left = `${(size * 0.09999999999999998) / 2}px`;
  baseImage.style.width = `${size * 0.9}px`;
  baseImage.style.height = `${size * 0.9}px`;
  baseImage.draggable = false;
  baseImage.style.cursor = "pointer";
  baseImage.addEventListener("click", () => {
    defly.chooseSkin();
  });
  if (F[DD_skinId.base]) {
    const base = F[DD_skinId.base];
    ctx.drawImage(
      base.baseTexture.source,
      base.orig.x,
      base.orig.y,
      base.orig.width,
      base.orig.height,
      0,
      0,
      256,
      256,
    );
    LD(ctx, generateColor(z));
  }
  if (F[DD_skinId.notint]) {
    const overlay = F[DD_skinId.notint];
    ctx.drawImage(
      overlay.baseTexture.source,
      overlay.orig.x,
      overlay.orig.y,
      overlay.orig.width,
      overlay.orig.height,
      0,
      0,
      256,
      256,
    );
  }
  baseImage.src = canvas.toDataURL("image/png");
  baseImage.style.pointerEvents = false;
  container.appendChild(baseImage);

  // Rotor logic (unchanged)...
  const visibilityGroup = [
    81, 82, 83, 84, 85, 86, 87, 88, 90, 95, 57, 62, 63, 70,
  ];
  const visibility = visibilityGroup.includes(skinId) ? 1 : 2;
  container.rotors = [];
  for (const rotor of DD_skinId.rotors) {
    if (!F[rotor.img] || parseInt(rotor.visibility) === visibility) {
      continue;
    }
    const rotorImg = document.createElement("img");
    rotorImg.draggable = false;
    rotorImg.style.cursor = "pointer";
    rotorImg.addEventListener("click", () => {
      defly.chooseSkin();
    });
    const tex = F[rotor.img];
    const scale = size * 0.9 * Math.abs(rotor.size);
    const height = (scale / tex.orig.width) * tex.orig.height;
    rotorImg.style.position = "absolute";
    rotorImg.style.left =
      (size * 0.09999999999999998) / 2 -
      (-rotor.x * 0.9 * size) / 2 -
      scale / 2 +
      (size * 0.9) / 2 +
      "px";
    rotorImg.style.top =
      (size * 0.09999999999999998) / 2 -
      (-rotor.y * 0.9 * size) / 2 -
      height / 2 +
      (size * 0.9) / 2 +
      "px";
    rotorImg.style.width = `${scale}px`;
    rotorImg.style.height = `${height}px`;
    let rotorSrc;
    if (rotor.tinted) {
      ctx.clearRect(0, 0, 256, 256);
      ctx.save();
      if (rotor.size < 0) {
        ctx.translate(256, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(
        tex.baseTexture.source,
        tex.orig.x,
        tex.orig.y,
        tex.orig.width,
        tex.orig.height,
        0,
        0,
        256,
        256,
      );
      ctx.restore();
      LD(ctx, generateColor(z));
      rotorSrc = canvas.toDataURL("image/png");
    } else {
      rotorSrc = PD(tex, 256);
    }
    rotorImg.src = rotorSrc;
    if (rotor.speed > 0) {
      rotorImg.style.animation = `spinInverse ${
        (Math.PI * 2) / rotor.speed
      }s linear infinite`;
    } else if (rotor.speed < 0) {
      rotorImg.style.animation = `spin ${
        (Math.PI * 2) / -rotor.speed
      }s linear infinite`;
    }
    if (rotor.layer !== undefined) {
      container.insertBefore(rotorImg, container.childNodes[rotor.layer]);
    } else {
      container.appendChild(rotorImg);
    }
  }
  if (!showName) {
    return container;
  }

  // Create wrapper below the container
  const nameWrapper = document.createElement("div");
  nameWrapper.style.display = "flex";
  nameWrapper.style.alignItems = "center";
  nameWrapper.style.justifyContent = "center";
  nameWrapper.style.marginTop = "140px";
  nameWrapper.style.gap = "10px";
  nameWrapper.style.fontFamily = "Arial";

  // Create editable name field
  const nameInput = document.createElement("input");
  nameInput.style.border = "none";
  nameInput.style.background = "transparent";
  nameInput.style.fontFamily = "Arial";
  nameInput.style.fontSize = "16px";
  nameInput.style.textAlign = "center";
  nameInput.style.outline = "none";
  nameInput.style.zIndex = 100;
  nameInput.maxLength = 12;
  nameInput.placeHolder = "Player";
  nameInput.id = "username";
  nameInput.style.width = "120px";
  nameInput.style.marginLeft = "auto";
  nameInput.style.marginRight = "auto";
  nameInput.addEventListener("change", (event) => {
    localStorage.setItem("username", event.target.value);
  });
  if (localStorage.getItem("username")) {
    nameInput.value = localStorage.getItem("username");
  } else {
    nameInput.value = "Player";
  }

  // Badge image placeholder
  const badgeNumber = parseInt(localStorage.getItem("badge") || 0);
  const badgeKey = `badge-${badgeNumber}`;

  // Badge wrapper for vertical alignment
  const badgeWrapper = document.createElement("div");
  badgeWrapper.style.display = "flex";
  badgeWrapper.style.alignItems = "center";
  badgeWrapper.style.justifyContent = "center";
  badgeWrapper.style.height = "20px";
  badgeWrapper.style.width = "20px";
  badgeWrapper.style.position = "absolute";
  badgeWrapper.style.right = "-8px";
  badgeWrapper.style.top = "154px";

  // Create either badge image or black dot
  let badgeElement;
  if (!badgeNumber) {
    badgeElement = document.createElement("div");
    badgeElement.textContent = "⚫"; // Unicode black circle
    badgeElement.style.fontSize = "20px";
    badgeElement.style.color = "black";
    badgeElement.style.cursor = "pointer";
  } else {
    badgeElement = document.createElement("img");
    badgeElement.style.height = "25px";
    badgeElement.draggable = false;
    badgeElement.style.cursor = "pointer";
  }
  badgeElement.addEventListener("click", () => {
    defly.chooseBadge();
  });
  badgeWrapper.appendChild(badgeElement);

  // Append name input and badge to wrapper
  nameWrapper.appendChild(nameInput);
  nameWrapper.appendChild(badgeWrapper);
  container.appendChild(nameWrapper);
  if (badgeNumber && badgeNumber > 0 && badgeElement.tagName === "IMG") {
    if (F[badgeKey]) {
      const F_badgeKey = F[badgeKey];
      const badgeCanvas = document.createElement("canvas");
      badgeCanvas.width = F_badgeKey.width;
      badgeCanvas.height = F_badgeKey.height;
      const badgeCtx = badgeCanvas.getContext("2d");
      badgeCtx.drawImage(
        F_badgeKey.baseTexture.source,
        F_badgeKey.orig.x,
        F_badgeKey.orig.y,
        F_badgeKey.orig.width,
        F_badgeKey.orig.height,
        0,
        0,
        badgeCanvas.width,
        badgeCanvas.height,
      );
      badgeElement.src = badgeCanvas.toDataURL("image/png");
    } else {
      const loader = new PIXI.loaders.Loader();
      loader.add(badgeKey, `img/badges/${badgeNumber}.png`);
      loader.load((_loader, res) => {
        const texture = res[badgeKey].texture;
        F[badgeKey] = texture;
        const badgeCanvas = document.createElement("canvas");
        badgeCanvas.width = texture.width;
        badgeCanvas.height = texture.height;
        const badgeCtx = badgeCanvas.getContext("2d");
        badgeCtx.drawImage(
          texture.baseTexture.source,
          texture.orig.x,
          texture.orig.y,
          texture.orig.width,
          texture.orig.height,
          0,
          0,
          badgeCanvas.width,
          badgeCanvas.height,
        );
        badgeElement.src = badgeCanvas.toDataURL("image/png");
      });
    }
  }
  return container;
}
function gD(z) {
  if (hz != 2) {
    if (SV) {
      cachedSkins[z] = Math.floor(Math.random() * 7) + 72;
    }
    if (Gz && Gz.length > 0) {
      cachedSkins[z] = Gz[Math.floor(Math.random() * Gz.length)];
    }
    if (hV) {
      cachedSkins[z] = Math.floor(Math.random() * 7) + 114;
      if (Math.random() <= 0.01) {
        cachedSkins[z] = 121;
      }
    }
    if (UV) {
      cachedSkins[z] = Math.floor(Math.random() * 6) + 130;
    }
  }
  var V = DD[cachedSkins[z] ? cachedSkins[z] : 1];
  V ||= DD[1];
  var l = new PIXI.Container();
  var D = new PIXI.Sprite(F[V.base]);
  D.width = kz * 2 * V.size;
  D.height = kz * 2 * V.size;
  D.anchor.set(0.5);
  D.tint = generateColor(z);
  l.addChild(D);
  var v = new PIXI.Sprite(F[V.notint]);
  v.width = kz * 2 * V.size;
  v.height = kz * 2 * V.size;
  v.anchor.set(0.5);
  l.addChild(v);
  l.rotors = [];
  for (var c = 0; c < V.rotors.length; c++) {
    var P = V.rotors[c];
    var L = new PIXI.Sprite(F[P.img]);
    L.width = kz * 2 * V.size * P.size;
    L.height = (L.width / L.texture.width) * L.texture.height;
    L.anchor.set(0.5);
    L.baseRotation = 0;
    L.x = P.x * kz * V.size;
    L.y = P.y * kz * V.size;
    if (P.layer !== undefined && P.layer <= l.children.length) {
      l.addChildAt(L, P.layer);
    } else {
      l.addChild(L);
    }
    if (P.tinted !== undefined && P.tinted) {
      L.tint = generateColor(z);
    }
    l.rotors.push({
      sprite: L,
      speed: P.speed,
      visibility: P.visibility !== undefined ? P.visibility : 0,
      fixedRotation: P.fixedRotation !== undefined && P.fixedRotation,
      noRotation: P.noRotation !== undefined && P.noRotation,
    });
  }
  var W = new PIXI.Sprite(F.shield);
  W.width = kz * 2;
  W.height = kz * 2;
  W.anchor.set(0.5);
  W.tint = generateColor(z);
  W.visible = false;
  var g = new PIXI.Text(nz[z] ? nz[z] : "", {
    fontFamily: "Arial",
    fontSize: Math.round(window.innerHeight / 60),
    fill: PV ? 16777215 : 0,
    align: "center",
  });
  g.anchor.set(0.5);
  g.scale.set(1 / U.scale.x);
  l.sx = 0;
  l.sy = 0;
  l.name = name;
  l.playerId = z;
  XV[z] = l;
  Z.addChild(l);
  l.shield = W;
  Z.addChild(W);
  l.usernameText = g;
  Y.addChild(g);
  if (n && z == HV) {
    l.visible = false;
    g.visible = false;
  }
  if (fz[z]) {
    if (F["badge-" + fz[z]]) {
      var q = new PIXI.Sprite(F["badge-" + fz[z]]);
      q.height = kz * 0.6;
      q.width = (q.height / q.texture.height) * q.texture.width;
      Y.addChild(q);
      q.anchor.set(0.5);
      l.badge = q;
    } else {
      var m = new PIXI.loaders.Loader();
      m.add("badge-" + fz[z], "img/badges/" + fz[z] + ".png");
      m.load((_V, D) => {
        F["badge-" + fz[z]] = D["badge-" + fz[z]].texture;
        if (l.parent) {
          var v = new PIXI.Sprite(F["badge-" + fz[z]]);
          v.height = kz * 0.6;
          v.width = (v.height / v.texture.height) * v.texture.width;
          Y.addChild(v);
          v.anchor.set(0.5);
          l.badge = v;
        }
      });
    }
  }
  return l;
}
var qD;
var mD;
var hD;
var UD;
var tD = 0;
function jD() {
  tD =
    iV == 1
      ? ((Math.sqrt(3) * 3) / 2) * (Oz / 2) ** 2
      : iV == 2
        ? (((Math.PI * Oz) / 2) * ez) / 2
        : Oz * ez;
  mD = [
    0 -
      (((qD = [
        (ez / Oz) * 2,
        (ez / -Oz) * 2,
        (ez / -Oz) * 2,
        (ez / Oz) * 2,
      ])[0] *
        3) /
        4) *
        Oz,
    ez - ((qD[1] * 3) / 4) * Oz,
    0 - ((qD[2] * 1) / 4) * Oz,
    ez - ((qD[3] * 1) / 4) * Oz,
  ];
}
function aD(z) {
  if (iV == 0) {
    if (z.x < 0) {
      z.x = 0;
    }
    if (z.x > Oz) {
      z.x = Oz;
    }
    if (z.y < 0) {
      z.y = 0;
    }
    if (z.y > ez) {
      z.y = ez;
    }
  } else if (iV == 1) {
    if (z.x < 0) {
      z.x = 0;
    }
    if (z.x > Oz) {
      z.x = Oz;
    }
    if (z.y < 0) {
      z.y = 0;
    }
    if (z.y > ez) {
      z.y = ez;
    }
    if (z.x > (Oz * 3) / 4) {
      var V = qD[z.y < ez / 2 ? 0 : 1];
      var l = mD[z.y < ez / 2 ? 0 : 1];
      var D = (z.y - l) / V;
      if (z.x > D) {
        z.x = D;
      }
    } else if (z.x < (Oz * 1) / 4) {
      V = qD[z.y < ez / 2 ? 2 : 3];
      l = mD[z.y < ez / 2 ? 2 : 3];
      var v = (z.y - l) / V;
      if (z.x < v) {
        z.x = v;
      }
    }
  } else if (iV == 2) {
    if (z.dst2XY(Oz / 2, Oz / 2) > (Oz / 2) ** 2) {
      var c = Math.atan2(z.y - ez / 2, z.x - Oz / 2);
      z.x = Oz / 2 + (Math.cos(c) * Oz) / 2;
      z.y = ez / 2 + (Math.sin(c) * ez) / 2;
    }
  }
}
function BD(z) {
  if (z) {
    var V = az.slice();
    az = [];
    for (var l = 0; l < V.length; l++) {
      getUpgrade(V[l], true);
    }
  } else {
    az = [];
    if (jz > 0) {
      for (l = 0; l < Bz.length; l++) {
        document.getElementById("skill-plus-" + l).style.display =
          Bz[l] >= Mz[l] ? "none" : "block";
        document.getElementById("skill-bar-" + l).innerHTML =
          wv('<span class="full"></span>', Bz[l]) +
          wv("<span></span>", Mz[l] - Bz[l]);
      }
    }
  }
  document.getElementById("upgrade-block").classList.remove("ask-redo");
}
function CD() {
  document.getElementById("respawn").style.color = PV ? "white" : "";
  document.getElementById("respawn").style.backgroundColor = PV
    ? "rgba(255, 255, 255, 0.2)"
    : "";
  document.getElementById("respawn-gm2").style.color = PV ? "white" : "";
  document.getElementById("respawn-gm2").style.backgroundColor = PV
    ? "rgba(255, 255, 255, 0.2)"
    : "";
  document.getElementById("chat-input").style.color = PV ? "white" : "";
  document.getElementById("chat-history").style.color = PV ? "white" : "";
  document.getElementById("chat-history-full").style.color = PV ? "white" : "";
  document.getElementById("fps").style.color = PV ? "white" : "";
  document.getElementById("choose-superpower").style.color = PV ? "white" : "";
  document.getElementById("upgrade-block").style.color = PV ? "white" : "";
  document.getElementById("countdown").style.color = PV ? "white" : "";
  for (
    var z = document.getElementsByClassName("bars-bg"), V = 0;
    V < z.length;
    V++
  ) {
    z[V].style.backgroundColor = PV ? "rgba(84, 84, 84, 0.7)" : "";
  }
  z = document.getElementsByClassName("score-bar");
  V = 0;
  for (; V < z.length; V++) {
    z[V].style.backgroundColor = PV ? "rgba(255, 255, 255, 0.5)" : "";
  }
  z = document.getElementsByClassName("xp-bar");
  V = 0;
  for (; V < z.length; V++) {
    z[V].style.backgroundColor = PV ? "rgba(255, 255, 255, 0.5)" : "";
  }
  if (PV) {
    document.body.classList.add("dark-theme");
  } else {
    document.body.classList.remove("dark-theme");
  }
}
function pD(z, V, l) {
  var D = (l.x - z) ** 2 + (l.y - V) ** 2;
  if (D < 0.01 || D > 1) {
    l.x = z;
    l.y = V;
  } else {
    var v = 0.01 / D;
    l.x = v * l.x + (1 - v) * z;
    l.y = v * l.y + (1 - v) * V;
  }
}
function YD(z) {
  var V = 5;
  var l = z.getInt16(V);
  V += 2;
  var D = {};
  for (var v = 0; v < l; v++) {
    var c = z.getInt32(V);
    var P = z.getFloat32(V + 4);
    var L = z.getFloat32(V + 8);
    var W = z.getFloat32(V + 12);
    var g = z.getFloat32(V + 16);
    var q = z.getFloat32(V + 20);
    var m = z.getUint8(V + 24);
    V += 25;
    if (!XV[c]) {
      gD(c);
    }
    D[c] = true;
    if (c != HV) {
      XV[c].x = P;
      XV[c].y = L;
      XV[c].sx = W;
      XV[c].sy = g;
      XV[c].rotation = q;
      XV[c].superpower = m == 255 ? -1 : m;
      XV[c].shield.visible = m == 3;
      if (XV[c].shield.visible) {
        XV[c].shield.position.set(P, L);
      }
    } else {
      XV[c].sx = W;
      XV[c].sy = g;
      XV[c].shield.visible = m == 3;
    }
    pD(P, L, XV[c]);
  }
  for (var c in XV) {
    if (c != "ghost" && !D[c]) {
      var XV_c = XV[c];
      delete XV[c];
      Z.removeChild(XV_c);
      Y.removeChild(XV_c.usernameText);
      if (XV_c.shield) {
        Z.removeChild(XV_c.shield);
      }
      if (XV_c.badge) {
        Y.removeChild(XV_c.badge);
      }
    }
  }
  if (XV[HV]) {
    (U = document.getElementById("minimap-position")).style.left =
      (XV[HV].x / Oz) * 100 + "%";
    U.style.top = (XV[HV].y / ez) * 100 + "%";
  } else if (XV[Kz]) {
    var U;
    (U = document.getElementById("minimap-position")).style.left =
      (XV[Kz].x / Oz) * 100 + "%";
    U.style.top = (XV[Kz].y / ez) * 100 + "%";
  }
  if (!oV && (hz == 1 || hz == 2 || hz == 3)) {
    var t = "";
    for (var c in XV) {
      if (c != HV && uV[c] == MV && !mc) {
        t +=
          '<div class="minimap-position" style="left: ' +
          (XV[c].x / Oz) * 100 +
          "%; top: " +
          (XV[c].y / ez) * 100 +
          '%;"></div>';
      }
    }
    document.getElementById("minimap-team-positions").innerHTML = t;
  }
}

var oD = 0;
var ZD;
var FD;
var KD;
var nD;
var fD = [
  "Can't cross enemy lines",
  "Can't build: too close from existing dot",
  "Can't build line so long",
  "Can't build line on existing dot",
  "Can't build dot on existing line",
];
var TD = 0;
function showAlert(z, V, l) {
  var D = document.getElementById("user-info");
  if (D && l) {
    window.document.body.removeChild(D);
    D = null;
  }
  if (!D) {
    (D = document.createElement("div")).setAttribute("class", "user-info");
    D.setAttribute("id", "user-info");
    window.document.body.appendChild(D);
  }
  D.innerHTML = z;
  if (PV) {
    D.style.color = "white";
  }
  D.style.opacity = 1;
  clearTimeout(KD);
  clearInterval(nD);
  KD = setTimeout(() => {
    var z = new Date().getTime();
    nD = setInterval(() => {
      var V = new Date().getTime() - z;
      if (V > 500) {
        clearInterval(nD);
        window.document.body.removeChild(D);
      } else {
        D.style.opacity = 1 - V / 500;
      }
    }, 20);
  }, V);
}
function QD(z) {
  var V = document.getElementById("fade-screen");
  if (!V) {
    (V = document.createElement("div")).setAttribute("id", "fade-screen");
    window.document.body.appendChild(V);
  }
  anime({
    targets: V,
    opacity: [0, 1],
    easing: "linear",
    duration: 500,
    complete: z,
  });
}
function dD(z) {
  var V = document.getElementById("fade-screen");
  if (V) {
    anime({
      targets: V,
      opacity: [1, 0],
      easing: "linear",
      duration: 500,
      complete: () => {
        window.document.body.removeChild(V);
        if (typeof z == "function") {
          z();
        }
      },
    });
  }
}
var sD = [];
function JD() {
  var z = document.getElementById("toasts");
  var V = "";
  var l = new Date().getTime();
  for (var D = sD.length - 1; D >= 0; D--) {
    if (l - sD[D].t >= 9900) {
      sD.splice(D, 1);
    } else {
      V =
        "<div" +
        (sD[D].c ? " class=" + sD[D].c : "") +
        ">" +
        sD[D].s +
        "</div>" +
        V;
    }
  }
  z.innerHTML = V;
}
function xD(z, V) {
  sD.push({
    t: new Date().getTime(),
    s: z,
    c: V,
  });
  JD();
  setTimeout(JD, 10000);
}
var SD = [];
var RD = [];
function yD() {
  var z = document.getElementById("chat-history");
  var V = "";
  var l = new Date().getTime();
  for (var D = SD.length - 1; D >= 0; D--) {
    if (l - SD[D].t >= 20000) {
      SD.splice(D, 1);
    } else {
      V =
        "<div" +
        (SD[D].c ? " class=" + SD[D].c : "") +
        ">" +
        SD[D].s +
        "</div>" +
        V;
    }
  }
  z.innerHTML = V;
}
function bD(z) {
  var V =
    document.getElementById("chat-history-full").scrollHeight -
      document.getElementById("chat-history-full").scrollTop -
      document.getElementById("chat-history-full").offsetHeight <=
    1;
  var l = document.getElementById("chat-history-full");
  var D = "";
  for (var v = 0; v < RD.length; v++) {
    D +=
      "<div" + (RD[v].c ? " class=" + RD[v].c : "") + ">" + RD[v].s + "</div>";
  }
  l.innerHTML = D;
  if (z && V) {
    document.getElementById("chat-history-full").scrollTop =
      document.getElementById("chat-history-full").scrollHeight;
  }
}
function XD(z, V) {
  for (
    SD.push({
      t: new Date().getTime(),
      s: z,
      c: V,
    });
    SD.length > 10;

  ) {
    SD.splice(0, 1);
  }
  yD();
  setTimeout(yD, 20000);
  RD.push({
    s: z,
    c: V,
  });
  while (RD.length > 100) {
    RD.splice(0, 1);
  }
  if (document.getElementById("chat-block").classList.contains("typing")) {
    bD(true);
  }
}
function HD(z) {
  z = z.substring(0, 255);
  var V = new DataView(new ArrayBuffer(2 + z.length * 2));
  V.setUint8(0, 10);
  V.setUint8(1, z.length);
  for (var l = 0; l < z.length; l++) {
    var D = z.charCodeAt(l);
    V.setUint8(2 + l * 2 + 1, D & 255);
    V.setUint8(2 + l * 2 + 0, D >>> 8);
  }
  q.send(V.buffer);
}
var rD = [];
var MD = [
  "You win! You protected your bomb spots until the end",
  "You win! All enemies have been killed!",
  "You win! The bomb exploded",
  "You win! You defused the bomb",
  "You lose! You failed to plant the bomb before the countdown",
  "You lose! All your teammates have been killed",
  "You lose! You failed to defuse the bomb",
  "You lose! The enemy defused the bomb",
];
var uD = [];
function ED() {
  document.getElementById("gm-1v1-continue-spinner").style.display =
    "inline-block";
  document.getElementById("gm-1v1-button-continue").style.display = "none";
  Ml = iD;
  if (!BV && Date.now() - Ez > 120000 && Gl()) {
    if (typeof gtag != "undefined") {
      gtag("event", "Respawn", {
        event_category: "Click",
        event_label: "VideoAd",
      });
    }
  } else {
    iD();
    if (typeof gtag != "undefined") {
      gtag("event", "Respawn", {
        event_category: "Click",
        event_label: "NoVideoAd",
      });
    }
  }
}
function _D() {
  document.getElementById("gm-1v1-lobby").style.display = "block";
  document.getElementById("chat-block").classList.add("typing");
  document.getElementById("chat-block").classList.add("gm-1v1-lobby");
  document.getElementById("spectate-1v1-ui").style.display = "none";
  console.log(googleLoggedIn, facebookLoggedIn);
  if (!googleLoggedIn && !facebookLoggedIn) {
    //  document.getElementById("chat-input").style.display = "none";
  }
}
function iD() {
  var z = document.getElementById("gm-1v1-main");
  var V = {
    v: 1,
  };
  anime({
    targets: V,
    v: 0,
    easing: "easeOutQuad",
    duration: 500,
    update: () => {
      z.style.gridTemplateRows = `${50 + V.v * 50}% 50%`;
    },
    complete: () => {
      z.style.gridTemplateRows = "50% 50%";
      document.getElementById("gm-1v1-continue-spinner").style.display = "none";
      document.getElementById("gm-1v1-button-continue").style.display = "none";
      document.getElementById("gm-1v1-button-back").style.display =
        "inline-block";
    },
  });
}
var wD = false;
let GD = 0;
let kD = 0;
let ID = ["name", "kills", "deaths", "statusText"];
function AD(z) {
  if (GD == z) {
    kD = (kD + 1) % 3;
  } else {
    GD = z;
    kD = 1;
  }
  OD();
}
function OD() {
  const z = [];
  for (var V in EV) {
    z.push(V);
    var EV_V = EV[V];
    EV[V].statusText = EV_V.challenged
      ? "Asked"
      : EV_V.status == 0
        ? "Lobby"
        : "Arena";
  }
  if (kD != 0) {
    ((z, V, l) => {
      z.sort((z, D) => {
        return typeof EV[z][V] == "string"
          ? EV[z][V].localeCompare(EV[D][V]) * (l ? 1 : -1)
          : (EV[z][V] - EV[D][V]) * (l ? 1 : -1);
      });
    })(z, ID[GD], kD == 1);
  }
  const D = document
    .getElementById("gm-1v1-players-header")
    .getElementsByTagName("th");
  for (let z = 0; z < D.length; z++) {
    D[z].classList = GD == z && kD != 0 ? (kD == 1 ? "sortA" : "sortD") : "";
  }
  var v = "";
  for (var c = 0; c < z.length; c++) {
    const z_c = z[c];
    l = EV[z_c];
    v +=
      '<tr id="gm1-player-"+id ' +
      (z_c == HV ? 'class="is-local-player" ' : "") +
      'onclick="defly.select1v1Player(' +
      z_c +
      ');"><td>' +
      Cl(l.name) +
      "</td><td>" +
      l.kills +
      "</td><td>" +
      l.deaths +
      "</td><td>" +
      l.statusText +
      "</td></tr>";
  }
  document.getElementById("gm-1v1-players").innerHTML = v;
}
var eD;
var ND;
var zv = 0;
var Vv = false;
function lv() {
  var z = Math.floor(xV / 60);
  var V = Math.ceil(xV % 60);
  if (V == 60) {
    V = 0;
    z++;
  }
  document.getElementById("countdown-value").textContent =
    (z > 0 ? "0" + z + ":" : "00:") + (V > 9 ? V : "0" + V);
}
function Dv(z, V) {
  return z + Math.floor(Math.random() * (V - z));
}
var vv = false;
var cv = 0;
function Pv(z) {
  var V = z.getInt32(1);
  var l = z.getInt32(5);
  var D = z.getFloat32(9);
  var v = z.getFloat32(13);
  var c = z.getUint8(17);
  var P = z.getUint8(18);
  var L = z.getFloat32(19);
  var W = z.getInt32(23);
  var g = Iz;
  if (RV[V]) {
    0;
  } else {
    var q = new PIXI.Sprite(F.dot1);
    q.x = D;
    q.y = v;
    q.width = g * 2;
    q.height = g * 2;
    q.size = g;
    q.anchor.set(0.5);
    q.owner = l;
    q.hp = c;
    q.maxHP = P;
    q.creationTurn = W;
    q.alpha = 1;
    q.tint = hz == 1 || hz == 2 ? generateColorWithTeams(l) : generateColor(l);
    if (
      tV &&
      l == 1 &&
      D >= kothCoordinates.x1 &&
      D <= kothCoordinates.x2 &&
      v >= kothCoordinates.y1 &&
      v <= kothCoordinates.y2 &&
      F["tower-kh"]
    ) {
      q.texture = F["tower-kh"];
      q.tint = 15642415;
    }
    q.lines = [];
    q.dotId = V;
    a.addChild(q);
    RV[V] = q;
    if (q.hp != q.maxHP) {
      q.healthBar = Zv(q);
      p.addChild(q.healthBar);
      q.healthBar.outer.width = (q.healthBar.width * q.hp) / q.maxHP;
    }
    if (L > 0) {
      Lv(q, L);
    }
    if ((hz == 0 || hz == 3) && l == HV) {
      jP = true;
    }
  }
}
function Lv(z, V) {
  var l = new PIXI.Sprite(F.shield);
  l.x = z.x;
  l.y = z.y;
  l.width = z.width * 1.709089011247097;
  l.height = z.height * 1.709089011247097;
  l.anchor.set(0.5);
  l.tint =
    hz == 1 || hz == 2
      ? generateColorWithTeams(z.owner)
      : generateColor(z.owner);
  l.lastAppearTurn = -1000;
  l.appearPercent = V;
  l.state = 0;
  l.alpha = 0;
  a.addChild(l);
  z.shield = l;
}
function Wv(z, V, l) {
  if (hz == 3 && l != 0) {
    return "dot" + V + "-" + l;
  } else if (SV || !aV || (hz != 1 && hz != 2) || z == MV) {
    if (!SV && aV && hz == 0 && z != HV) {
      return "dot1-enemy";
    } else {
      return "dot1";
    }
  } else {
    return "dot1-enemy";
  }
}
function gv(z) {
  var V = z.getInt32(1);
  var l = z.getInt32(5);
  var D = z.getInt32(9);
  var v = z.getInt32(13);
  var c = z.getInt32(17);
  var P = z.getInt32(21);
  var L = RV[D];
  var W = RV[v];
  if (!L) {
    console.error("could not find dot", D);
  }
  if (!W) {
    console.error("could not find dot", v);
  }
  if (yV[V]) {
    0;
  } else {
    var g = VD(L, W);
    g.lineId = V;
    g.owner = l;
    g.tint = hz == 1 || hz == 2 ? generateColorWithTeams(l) : generateColor(l);
    if (tV && L.tint == 15642415) {
      g.tint = 15642415;
    }
    g.dot1 = L;
    g.dot2 = W;
    g.leftZoneId = c;
    g.rightZoneId = P;
    B.addChild(g);
    yV[V] = g;
    if (_) {
      _.addLine(g, L.position, W.position);
    }
    g.alpha = 0;
    anime({
      targets: g,
      alpha: 1,
      duration: 250,
      easing: "linear",
    });
  }
}
function qv(z, V, l, D, v, c) {
  return z >= l && z <= D && V >= v && V <= c;
}
function mv(z, V, l, D, v, c, P, L) {
  if (z > c) {
    var W = (c - l) / (z - l);
    z = c;
    V = (V - D) * W + D;
  } else if (z < v) {
    W = (v - l) / (z - l);
    z = v;
    V = (V - D) * W + D;
  }
  if (V > L) {
    W = (L - D) / (V - D);
    V = L;
    z = (z - l) * W + l;
  } else if (V < P) {
    W = (P - D) / (V - D);
    V = P;
    z = (z - l) * W + l;
  }
  return {
    x: z,
    y: V,
  };
}
function updateZones(data, isUpdate) {
  var l = data.getInt32(1);
  var D = data.getInt32(5);
  var v = data.getFloat32(9);
  var c = data.getInt16(13);
  var P = data.byteLength > 15 + c * 5;
  if (P && bV[l]) {
    for (var L = bV[l], W = 0; W < L.linePath.length; W++) {
      if (L.linePath[W].leftZoneId == l) {
        L.linePath[W].leftZoneId = 0;
      }
      if (L.linePath[W].rightZoneId == l) {
        L.linePath[W].rightZoneId = 0;
      }
    }
    C.removeChild(L);
    delete bV[l];
    if (i) {
      i.removeZone(
        L,
        L.zoneBounds.minX,
        L.zoneBounds.maxX,
        L.zoneBounds.minY,
        L.zoneBounds.maxY,
      );
    }
  }
  if (bV[l]) {
    0;
  } else {
    var g;
    var q;
    var m = [];
    var h = [];
    for (W = 0; W < c; W++) {
      var U = data.getInt32(15 + W * 5);
      var t = data.getUint8(15 + W * 5 + 4) == 0;
      if (!yV[U]) {
        console.error("new zone: line not found: " + U);
      }
      var yV_U = yV[U];
      m.push(yV_U);
      if (t) {
        yV_U.leftZoneId = l;
      } else {
        yV_U.rightZoneId = l;
      }
      if (W == 1) {
        var a;
        if (yV_U.dot1 == g.dot1 || yV_U.dot1 == g.dot2) {
          a = yV_U.dot1;
        } else if (yV_U.dot2 == g.dot1 || yV_U.dot2 == g.dot2) {
          a = yV_U.dot2;
        }
        var B = g.dot1 == a ? g.dot2 : g.dot1;
        if (!P) {
          h.push(B.x, B.y);
          h.push(a.x, a.y);
        }
        q = yV_U.dot1 == a ? yV_U.dot2 : yV_U.dot1;
      } else if (W > 1) {
        if (!P) {
          h.push(q.x, q.y);
        }
        q = yV_U.dot1 != q ? yV_U.dot1 : yV_U.dot2;
      }
      g = yV_U;
    }
    if (P) {
      var p = 15 + c * 5;
      var Y = data.getInt16(p);
      var o = [];
      for (W = 0; W < Y; W++) {
        var Z = data.getInt32(p + 2 + W * 4);
        if (!RV[Z]) {
          console.error("new simplified zone: dot not found: " + Z);
        }
        var F = RV[Z].x;
        var K = RV[Z].y;
        h.push(F, K);
        o.push(RV[Z]);
      }
      var n = 0;
      var f = 0;
      var T = Oz;
      var $ = ez;
      if (data.byteLength >= p + 2 + Y * 4 + 16) {
        n = data.getFloat32(p + 2 + Y * 4);
        T = data.getFloat32(p + 2 + Y * 4 + 4);
        f = data.getFloat32(p + 2 + Y * 4 + 8);
        $ = data.getFloat32(p + 2 + Y * 4 + 12);
        var Q = [];
        var d = h[h.length - 2];
        var s = h[h.length - 1];
        var [J, x] = h;
        for (W = 0; W < h.length / 2; W++) {
          F = J;
          K = x;
          if (W < h.length / 2 - 1) {
            J = h[(W + 1) * 2 + 0];
            x = h[(W + 1) * 2 + 1];
          } else {
            J = h[0];
            x = h[1];
          }
          var S = qv(d, s, n, T, f, $);
          var R = qv(F, K, n, T, f, $);
          var y = qv(J, x, n, T, f, $);
          if (R) {
            Q.push(F, K);
          } else if (S || R || y) {
            if (S) {
              var b = mv(F, K, d, s, n, T, f, $);
              Q.push(b.x, b.y);
            }
            if (y) {
              b = mv(F, K, J, x, n, T, f, $);
              Q.push(b.x, b.y);
            }
          } else {
            Q.push(Math.max(n, Math.min(T, F)), Math.max(f, Math.min($, K)));
          }
          d = F;
          s = K;
        }
        h = Q;
      }
    }
    L = new PIXI.Graphics();
    L.simplified = P;
    if (P) {
      L.simplifiedDotPath = o;
    }
    L.zoneId = l;
    L.owner = D;
    L.linePath = m;
    L.areaScore = v;
    L.beginFill(
      hz == 1 || hz == 2 ? generateColorWithTeams(D) : generateColor(D),
      0.5,
    );
    if (tV && m.length > 0 && m[0].tint == 15642415) {
      L.beginFill(15642415, 0.5);
    }
    L.drawPolygon(h);
    L.endFill();
    L.polygon = h;
    C.addChild(L);
    bV[l] = L;
    if (isUpdate && D == HV) {
      pz++;
      Oc(L.areaScore / 4);
      var X = Math.ceil(L.areaScore / 4);
      if (pz <= 5 || X >= 50) {
        var H = {
          x: (L.linePath[0].dot1.x + L.linePath[0].dot2.x) / 2,
          y: (L.linePath[0].dot1.y + L.linePath[0].dot2.y) / 2,
        };
        Ic(H.x, H.y, "+" + X);
      }
    }
    if (isUpdate) {
      L.alpha = 0;
      anime({
        targets: L,
        alpha: 1,
        duration: 250,
        easing: "linear",
      });
    }
    if ((hz == 0 || hz == 3) && D == HV) {
      aP = true;
    }
  }
}
function Uv(z, V, l, D) {
  var v = z.getInt32(V);
  var c = z.getInt32(V + 4);
  var P = z.getFloat32(V + 8);
  var L = z.getInt16(V + 12);
  V += 14;
  if (l && bV[v]) {
    for (var W = bV[v], g = 0; g < W.linePath.length; g++) {
      if (W.linePath[g].leftZoneId == v) {
        W.linePath[g].leftZoneId = 0;
      }
      if (W.linePath[g].rightZoneId == v) {
        W.linePath[g].rightZoneId = 0;
      }
    }
    C.removeChild(W);
    delete bV[v];
    if (i) {
      i.removeZone(
        W,
        W.zoneBounds.minX,
        W.zoneBounds.maxX,
        W.zoneBounds.minY,
        W.zoneBounds.maxY,
      );
    }
  }
  if (bV[v]) {
    V += L * 5;
  } else {
    var q;
    var m;
    var h = [];
    var U = [];
    for (g = 0; g < L; g++) {
      var t = z.getInt32(V);
      var j = z.getUint8(V + 4) == 0;
      V += 5;
      if (!yV[t]) {
        console.error("new zone: line not found: " + t);
      }
      var yV_t = yV[t];
      h.push(yV_t);
      if (j) {
        yV_t.leftZoneId = v;
      } else {
        yV_t.rightZoneId = v;
      }
      if (g == 1) {
        var B;
        if (yV_t.dot1 == q.dot1 || yV_t.dot1 == q.dot2) {
          B = yV_t.dot1;
        } else if (yV_t.dot2 == q.dot1 || yV_t.dot2 == q.dot2) {
          B = yV_t.dot2;
        }
        var p = q.dot1 == B ? q.dot2 : q.dot1;
        if (!l) {
          U.push(p.x, p.y);
          U.push(B.x, B.y);
        }
        m = yV_t.dot1 == B ? yV_t.dot2 : yV_t.dot1;
      } else if (g > 1) {
        if (!l) {
          U.push(m.x, m.y);
        }
        m = yV_t.dot1 != m ? yV_t.dot1 : yV_t.dot2;
      }
      q = yV_t;
    }
    if (l) {
      var Y = z.getInt16(V);
      V += 2;
      var o = [];
      for (g = 0; g < Y; g++) {
        var Z = z.getInt32(V);
        V += 4;
        if (!RV[Z]) {
          console.error("new simplified zone: dot not found: " + Z);
        }
        var F = RV[Z].x;
        var K = RV[Z].y;
        U.push(F, K);
        o.push(RV[Z]);
      }
      var n = z.getFloat32(V);
      var f = z.getFloat32(V + 4);
      var T = z.getFloat32(V + 8);
      var $ = z.getFloat32(V + 12);
      V += 16;
      var Q = [];
      var d = U[U.length - 2];
      var s = U[U.length - 1];
      var [J, x] = U;
      for (g = 0; g < U.length / 2; g++) {
        F = J;
        K = x;
        if (g < U.length / 2 - 1) {
          J = U[(g + 1) * 2 + 0];
          x = U[(g + 1) * 2 + 1];
        } else {
          J = U[0];
          x = U[1];
        }
        var S = qv(d, s, n, f, T, $);
        var R = qv(F, K, n, f, T, $);
        var y = qv(J, x, n, f, T, $);
        if (R) {
          Q.push(F, K);
        } else if (S || R || y) {
          if (S) {
            var b = mv(F, K, d, s, n, f, T, $);
            Q.push(b.x, b.y);
          }
          if (y) {
            b = mv(F, K, J, x, n, f, T, $);
            Q.push(b.x, b.y);
          }
        } else {
          Q.push(Math.max(n, Math.min(f, F)), Math.max(T, Math.min($, K)));
        }
        d = F;
        s = K;
      }
      U = Q;
    }
    W = new PIXI.Graphics();
    W.simplified = l;
    if (l) {
      W.simplifiedDotPath = o;
    }
    W.zoneId = v;
    W.owner = c;
    W.linePath = h;
    W.areaScore = P;
    W.beginFill(
      hz == 1 || hz == 2 ? generateColorWithTeams(c) : generateColor(c),
      0.5,
    );
    if (tV && h.length > 0 && h[0].tint == 15642415) {
      W.beginFill(15642415, 0.5);
    }
    W.drawPolygon(U);
    W.endFill();
    W.polygon = U;
    C.addChild(W);
    bV[v] = W;
    if (D && c == HV) {
      pz++;
      Oc(W.areaScore / 4);
      var X = Math.floor(W.areaScore / 4);
      if (pz <= 10 || X >= 200) {
        var H = {
          x: (W.linePath[0].dot1.x + W.linePath[0].dot2.x) / 2,
          y: (W.linePath[0].dot1.y + W.linePath[0].dot2.y) / 2,
        };
        Ic(H.x, H.y, "+" + X);
      }
    }
    if (D) {
      W.alpha = 0;
      anime({
        targets: W,
        alpha: 1,
        duration: 250,
        easing: "linear",
      });
    }
    if ((hz == 0 || hz == 3) && c == HV) {
      aP = true;
    }
    if (i) {
      n = U[0];
      f = U[0];
      T = U[1];
      $ = U[1];
      g = 0;
      for (; g < U.length / 2; g++) {
        var r;
        if ((r = U[g * 2]) < n) {
          n = r;
        } else if (r > f) {
          f = r;
        }
        if ((r = U[g * 2 + 1]) < T) {
          T = r;
        } else if (r > $) {
          $ = r;
        }
      }
      W.zoneBounds = {
        minX: n,
        maxX: f,
        minY: T,
        maxY: $,
      };
      i.addZone(W, n, f, T, $);
      if (hz == 3) {
        ((z) => {
          for (
            var V = E.getAllInRect(
                z.zoneBounds.minX,
                z.zoneBounds.maxX,
                z.zoneBounds.minY,
                z.zoneBounds.maxY,
              ),
              l = 0;
            l < V.length;
            l++
          ) {
            var V_l = V[l];
            if (V_l.owner != z.owner && Cv(z.polygon, V_l.position)) {
              tv(V_l);
            }
          }
        })(W);
      }
    }
  }
  return V;
}
function tv(z) {
  z.alpha = 0.6;
  z.isCaptured = true;
  for (var V = 0; V < z.lines.length; V++) {
    z.lines[V].alpha = 0.6;
  }
}
function jv(z) {
  z.alpha = 1;
  z.isCaptured = false;
  for (var V = 0; V < z.lines.length; V++) {
    z.lines[V].alpha = 1;
  }
}
function av(z) {
  for (var V = i.getAllInRange(z.position, 0, 0), l = 0; l < V.length; l++) {
    var V_l = V[l];
    if (z.owner != V_l.owner && Cv(V_l.polygon, z.position)) {
      tv(z);
    }
  }
}
function Bv(z) {
  for (
    var V = E.getAllInRect(
        z.zoneBounds.minX,
        z.zoneBounds.maxX,
        z.zoneBounds.minY,
        z.zoneBounds.maxY,
      ),
      l = 0;
    l < V.length;
    l++
  ) {
    var V_l = V[l];
    if (V_l.owner != z.owner && Cv(z.polygon, V_l.position)) {
      jv(V_l);
    }
  }
}
function Cv(z, V) {
  var l = z[z.length - 2];
  var D = z[z.length - 1];
  var v = false;
  for (var c = 0; c < z.length; c += 2) {
    var z_c = z[c];
    var L = z[c + 1];
    if (
      ((L < V.y && D >= V.y) || (D < V.y && L >= V.y)) &&
      z_c + ((V.y - L) / (D - L)) * (l - z_c) < V.x
    ) {
      v = !v;
    }
    l = z_c;
    D = L;
  }
  return v;
}
function pv(z) {
  var V = XV[HV] || XV[Kz] || n;
  if (!V) {
    console.log("Unkown current position in isDotOutOfView", HV, Kz);
    return true;
  }
  var l = Math.floor(V.x / wV);
  var D = Math.floor(V.y / wV);
  var v = Math.floor(z.x / wV);
  var c = Math.floor(z.y / wV);
  var P = Math.ceil(Nz / 2 / wV);
  var L = Math.ceil(zV / 2 / wV);
  return v < l - P || v > l + P || c < D - L || c > D + L;
}
function Yv(z) {
  if (z.shieldAppearAnim) {
    try {
      z.shieldAppearAnim.pause();
    } catch (z) {}
    z.shieldAppearAnim = null;
  }
  z.shield.alpha = 1;
  var V = z.shield.width;
  z.dotBlastAnim = anime({
    targets: z.shield,
    width: [V, V * 1.5],
    height: [V, V * 1.5],
    alpha: 0,
    duration: 300,
    easing: "linear",
    complete: () => {
      z.shield.width = V;
      z.shield.height = V;
      z.dotBlastAnim = null;
    },
  });
}
function ov(z, V, l) {
  delete bV[z.zoneId];
  if (i) {
    i.removeZone(
      z,
      z.zoneBounds.minX,
      z.zoneBounds.maxX,
      z.zoneBounds.minY,
      z.zoneBounds.maxY,
    );
    if (hz == 3 && V) {
      Bv(z);
    }
  }
  if (V) {
    anime({
      targets: z,
      alpha: 0,
      duration: 250,
      easing: "linear",
      complete: ((z) => {
        return () => {
          C.removeChild(z);
        };
      })(z),
    });
  } else {
    C.removeChild(z);
  }
  if (z.owner == HV && V && !l) {
    Oc(-z.areaScore / 4);
  }
  var D = {};
  for (var v = 0; v < z.linePath.length; v++) {
    var c = z.linePath[v];
    if (c.leftZoneId == z.zoneId) {
      c.leftZoneId = 0;
    }
    if (c.rightZoneId == z.zoneId) {
      c.rightZoneId = 0;
    }
    if (V && !l) {
      if (!c.leftZoneId && !c.rightZoneId) {
        if (c.dot1.shield && !gP(c.dot1)) {
          D[c.dot1.dotId] = true;
          c.dot1.shield.state = 0;
          c.dot1.shield.alpha = 0;
        }
        if (c.dot2.shield && !gP(c.dot2)) {
          D[c.dot2.dotId] = true;
          c.dot2.shield.state = 0;
          c.dot2.shield.alpha = 0;
        }
      }
    }
    if (!bV[c.leftZoneId] && !bV[c.rightZoneId] && !isMapEditor) {
      if (pv(c.dot1) && pv(c.dot2)) {
        B.removeChild(c);
        delete yV[c.lineId];
        if (_) {
          _.removeLine(c, c.dot1.position, c.dot2.position);
        }
        c.dot1.lines.splice(c.dot1.lines.indexOf(c), 1);
        c.dot2.lines.splice(c.dot2.lines.indexOf(c), 1);
        Fv(c.dot1);
        Fv(c.dot2);
      }
    }
  }
  for (var P in D) {
    var RV_P = RV[P];
    if (RV_P) {
      Yv(RV_P);
    }
  }
}
function Zv(z) {
  var V = new PIXI.Container();
  var l = new PIXI.Graphics();
  l.beginFill(32768);
  l.drawRoundedRect(0, 0, Iz * 4, Iz, Iz / 4);
  l.endFill();
  V.addChild(l);
  var D = new PIXI.Graphics();
  D.beginFill(65280);
  D.drawRoundedRect(0, 0, Iz * 4, Iz, Iz / 4);
  D.endFill();
  V.addChild(D);
  V.outer = D;
  V.position.set(z.position.x - V.width / 2, z.position.y + Iz * 1.5);
  return V;
}
function Fv(z) {
  if (z.lines.length == 0 && pv(z)) {
    a.removeChild(z);
    delete RV[z.dotId];
    if (E) {
      E.remove(z, z.position);
    }
    if (z.healthBar) {
      p.removeChild(z.healthBar);
    }
    if (z.shield) {
      a.removeChild(z.shield);
    }
    if (z.text) {
      a.removeChild(z.text);
    }
  }
}
function Kv(z, V, l, D, v, c, P) {
  if (z < 0) {
    z = 0;
  }
  if (V >= J.width) {
    V = J.width - 1;
  }
  var L = (l * J.width + z) * 4;
  for (var W = (l * J.width + V) * 4, g = L; g <= W; g += 4) {
    J.data[g + 0] = D;
    J.data[g + 1] = v;
    J.data[g + 2] = c;
    J.data[g + 3] = P;
  }
}
function nv() {
  J = minimapCanvasContext.createImageData(
    minimapCanvas.width,
    minimapCanvas.height,
  );
  x = minimapCanvasContext.createImageData(
    minimapCanvas.width,
    minimapCanvas.height,
  );
  minimapCanvasContext.putImageData(J, 0, 0);
}
function fv(z, V) {
  if (mc && V && BV) {
    if (Oz > ez) {
      var l = Math.ceil((256 / Oz) * ez);
      minimapCanvas.width = 256;
      minimapCanvas.height = l;
    } else if (ez > Oz) {
      var D = Math.ceil((256 / ez) * Oz);
      document.getElementById("minimap").style.width = D + "px";
      minimapCanvas.width = D;
      minimapCanvas.height = 256;
    } else {
      minimapCanvas.width = 256;
      minimapCanvas.height = 256;
    }
    minimapCanvas.style.transformOrigin = "top left";
    if (document.getElementById("minimap").style.width != "256px") {
      minimapCanvas.style.transform = "scale(0.375)";
    }
  }
  nv();
  var v = generateColor(HV);
  var c = (v & 16711680) >> 16;
  var P = (v & 65280) >> 8;
  var L = v & 255;
  for (var W = 1, g = V ? 7 : 3; W + g <= z.byteLength; ) {
    if (V) {
      var q = z.getInt32(W);
      c =
        ((v =
          (Pz >= 1 || hz == 2) && q == 1
            ? 0
            : hz == 1 || hz == 2
              ? generateColorWithTeams(q)
              : generateColor(q)) &
          16711680) >>
        16;
      P = (v & 65280) >> 8;
      L = v & 255;
      W += 4;
    }
    var m = z.getUint8(W);
    var h = z.getUint8(W + 1);
    var U = z.getUint8(W + 2);
    W += 3;
    Kv(h, U, m, c, P, L, 255);
  }
  if (kv) {
    clearTimeout(kv);
  }
  kv = setTimeout(() => {
    minimapCanvasContext.putImageData(J, 0, 0);
  }, 100);
}
function Tv(z) {
  var V = z.getInt32(1);
  var l = z.getInt32(5);
  var Uz_l = Uz[l];
  if (RV[V]) {
    var RV_V = RV[V];
    delete RV[V];
    if (E) {
      E.remove(RV_V, RV_V.position);
    }
    a.removeChild(RV_V);
    Hv(
      hz == 1 || hz == 2
        ? generateColorWithTeams(RV_V.owner)
        : generateColor(RV_V.owner),
      RV_V.x,
      RV_V.y,
      6,
      Iz,
      2,
      Uz_l
        ? {
            x: Uz_l.sx * 0.25,
            y: Uz_l.sy * 0.25,
          }
        : undefined,
      hz == 3 && RV_V.isCaptured ? 0.6 : 1,
    );
    if (RV_V.healthBar) {
      p.removeChild(RV_V.healthBar);
    }
    if (RV_V.shield) {
      a.removeChild(RV_V.shield);
    }
    if (RV_V.text) {
      a.removeChild(RV_V.text);
    }
    for (var c = 0; c < RV_V.lines.length; c++) {
      var P = RV_V.lines[c];
      delete yV[P.lineId];
      if (_) {
        _.removeLine(P, P.dot1.position, P.dot2.position);
      }
      anime({
        targets: P,
        alpha: 0,
        duration: 250,
        easing: "linear",
        complete: ((z) => {
          return () => {
            B.removeChild(z);
          };
        })(P),
      });
      if (P.leftZoneId && bV[P.leftZoneId]) {
        ov(bV[P.leftZoneId], true);
      }
      if (P.rightZoneId && bV[P.rightZoneId]) {
        ov(bV[P.rightZoneId], true);
      }
      var L = P.dot1 == RV_V ? P.dot2 : P.dot1;
      L.lines.splice(L.lines.indexOf(P), 1);
      Fv(L);
    }
  } else if (z.byteLength >= 21) {
    const V = z.getInt32(9);
    const l = z.getFloat32(13);
    const v = z.getFloat32(17);
    Hv(
      hz == 1 || hz == 2 ? generateColorWithTeams(V) : generateColor(V),
      l,
      v,
      6,
      Iz,
      2,
      Uz_l
        ? {
            x: Uz_l.sx * 0.25,
            y: Uz_l.sy * 0.25,
          }
        : undefined,
      1,
    );
  }
  if (Uz_l) {
    delete Uz[l];
    o.removeChild(Uz_l);
    if (Uz_l.creator == HV && qz < 3 && v && ++Yz <= 10) {
      Ic(v.x, v.y, "+10");
    }
  }
}
function $v(z, V, l) {
  var D = new PIXI.Sprite(F["death-blast"] ? F["death-blast"] : F.shoot);
  D.x = z;
  D.y = V;
  D.anchor.set(0.5);
  if (!mV) {
    D.tint = 16739353;
  }
  p.addChild(D);
  anime({
    targets: D,
    alpha: [1, 0],
    width: [0, l * 2 * 1.2],
    height: [0, l * 2 * 1.2],
    duration: 500,
    easing: "linear",
    complete: ((z) => {
      return () => {
        p.removeChild(z);
      };
    })(D),
  });
}
var Qv = false;
function dv(z, V, l) {
  var D = new PIXI.Text(z, {
    fontFamily: "Arial",
    fontWeight: "bold",
    fontSize: Math.round(Math.min(window.innerHeight, window.innerWidth) / 30),
    fill: V || 56576,
    align: "center",
  });
  D.anchor.set(0.5);
  D.position.set(window.innerWidth / 2, window.innerHeight * 0.1);
  S.addChild(D);
  anime({
    targets: D,
    easing: "linear",
    alpha: [1, 0],
    y: window.innerHeight * 0.02,
    duration: 2000,
    complete: () => {
      S.removeChild(D);
    },
  });
  if (l) {
    anime({
      targets: D.scale,
      x: [0.5, 1],
      y: [0.5, 1],
      easing: "easeOutBack",
      duration: 500,
    });
  }
}
function sv(z) {
  var V = {};
  var l = {};
  var D = {};
  for (var v in bV) {
    if (bV[v].owner == z) {
      V[v] = true;
    }
  }
  for (var v in yV) {
    if (yV[v].owner == z) {
      l[v] = true;
    }
  }
  for (var v in RV) {
    if (RV[v].owner == z) {
      D[v] = true;
    }
  }
  for (var v in V) {
    anime({
      targets: bV[v],
      alpha: 0,
      duration: 250,
      easing: "linear",
      complete: ((z) => {
        return () => {
          C.removeChild(z);
        };
      })(bV[v]),
    });
    var bV_v = bV[v];
    delete bV[v];
    if (i) {
      i.removeZone(
        bV_v,
        bV_v.zoneBounds.minX,
        bV_v.zoneBounds.maxX,
        bV_v.zoneBounds.minY,
        bV_v.zoneBounds.maxY,
      );
      if (hz == 3) {
        Bv(bV_v);
      }
    }
  }
  for (var v in l) {
    var yV_v = yV[v];
    anime({
      targets: yV_v,
      alpha: 0,
      duration: 250,
      easing: "linear",
      complete: ((z) => {
        return () => {
          B.removeChild(z);
        };
      })(yV_v),
    });
    delete yV[v];
    if (_) {
      _.removeLine(yV_v, yV_v.dot1.position, yV_v.dot2.position);
    }
  }
  for (var v in D) {
    if (RV[v].healthBar) {
      p.removeChild(RV[v].healthBar);
    }
    if (RV[v].shield) {
      a.removeChild(RV[v].shield);
    }
    if (RV[v].text) {
      a.removeChild(RV[v].text);
    }
    anime({
      targets: RV[v],
      alpha: 0,
      duration: 250,
      easing: "linear",
      complete: ((z) => {
        return () => {
          a.removeChild(z);
        };
      })(RV[v]),
    });
    var RV_v = RV[v];
    delete RV[v];
    if (E) {
      E.remove(RV_v, RV_v.position);
    }
  }
}
function Jv(z) {
  return (
    '<span style="font-weight:700;color:' +
    HP(generateColor(z)) +
    '">' +
    Cl(nz[z]) +
    (aV ? " (" + colorNamesNew[uV[z] - 1] + ")" : "") +
    "</span>"
  );
}
function xv(z) {
  var V = z.getInt32(1);
  var l = z.getUint8(5);
  var D = z.getInt32(6);
  var v = 50;
  if (z.byteLength >= 14) {
    v = z.getFloat32(10);
  }
  var c = 0;
  if (z.byteLength >= 18) {
    c = z.getInt32(14);
  }
  if (V == HV) {
    yz++;
  }
  if (
    (l == 1 && D == HV) ||
    (l == 2 && c == HV) ||
    (l == 5 && D == HV) ||
    D == rV
  ) {
    Rz++;
  }
  if (hz != 1 && hz != 2) {
    if (hz != 3 || l == 0) {
      sv(V);
    }
    if (V != HV && XV[V]) {
      if (l == 1) {
        if (D == HV) {
          dv(
            "You killed " + nz[V] + "!",
            PV ? 16777215 : Bl(generateColor(HV), -0.7),
            true,
          );
          XD(
            "<span>You killed </span><span>" +
              Cl(nz[V]) +
              "</span><span> (kills: " +
              Rz +
              ")</span>",
            PV ? "info-dark" : "info",
          );
        } else if (!WV) {
          XD(
            "<span>" + Cl(nz[V]) + "</span><span> has been killed</span>",
            PV ? "info-dark" : "info",
          );
        }
      } else if (l == 2) {
        if (!WV) {
          XD(
            "<span>" +
              Cl(nz[V]) +
              "</span><span> crashed into a wall</span>" +
              (c == HV ? "<span> (you get the kill)</span>" : ""),
            PV ? "info-dark" : "info",
          );
        }
        if (c == HV) {
          dv(
            "You killed " + nz[V] + "!",
            PV ? 16777215 : Bl(generateColor(HV), -0.7),
            true,
          );
        }
      } else if (l == 3) {
        if (!WV) {
          XD(
            "<span>" + Cl(nz[V]) + "</span><span> died in a collision</span>",
            PV ? "info-dark" : "info",
          );
        }
      } else if (l == 5) {
        if (D == HV) {
          dv(
            "You exploded " + nz[V] + "!",
            PV ? 16777215 : Bl(generateColor(HV), -0.7),
            true,
          );
          XD(
            "<span>You exploded </span><span>" +
              Cl(nz[V]) +
              "</span><span> (kills: " +
              Rz +
              ")</span>",
            PV ? "info-dark" : "info",
          );
        } else if (!WV) {
          XD(
            "<span>" + Cl(nz[V]) + "</span><span> has been exploded</span>",
            PV ? "info-dark" : "info",
          );
        }
      }
    }
  } else {
    try {
      if (l == 1 && (uV[V] == MV || uV[D] == MV || (BV && mc))) {
        if (D == HV) {
          dv(
            "You killed " + nz[V] + "!",
            PV ? 16777215 : Bl(generateColor(HV), -0.7),
            true,
          );
          XD(
            "<span>You killed </span>" +
              Jv(V) +
              "<span> (kills: " +
              Rz +
              ")</span>",
            PV ? "info-dark" : "info",
          );
        } else if (!WV) {
          XD(
            Jv(V) + "<span> has been killed by </span>" + Jv(D),
            PV ? "info-dark" : "info",
          );
        }
      } else if (l == 2 && (uV[V] == MV || c == HV || (BV && mc))) {
        if (!WV) {
          XD(
            Jv(V) +
              "<span> crashed into a wall</span>" +
              (c == HV ? "<span> (you get the kill)</span>" : ""),
            PV ? "info-dark" : "info",
          );
        }
        if (c == HV) {
          dv(
            "You killed " + nz[V] + "!",
            PV ? 16777215 : Bl(generateColor(HV), -0.7),
            true,
          );
        }
      } else if (l == 3 && (uV[V] == MV || (BV && mc))) {
        if (!WV) {
          XD(
            Jv(V) + "<span> died colliding with </span>" + Jv(D),
            PV ? "info-dark" : "info",
          );
        }
      }
    } catch (z) {}
  }
  if (!!XV[V] && l != 0 && (hz == 1 || hz == 2 || hz == 3)) {
    $v(XV[V].x, XV[V].y, v);
  }
  if (V == HV) {
    qz++;
    if (typeof Storage != "undefined") {
      try {
        localStorage.setItem("gamesPlayed", qz);
      } catch (z) {
        console.log(z);
      }
    }
    playerLine.visible = false;
    wz.visible = false;
    n = XV[HV]
      ? XV[HV].position
      : {
          x: Oz / 2,
          y: ez / 2,
        };
    f = lz;
    if (!!XV[HV] && (hz != 4 || l != 4)) {
      XV[HV].visible = false;
    }
    switch (l) {
      case 0: {
        var P = "The connection with the server has been lost";
        break;
      }
      case 1: {
        P = "You were killed by " + (nz[D] ? Cl(nz[D]) : " an unknown player");
        break;
      }
      case 2: {
        var L = nz[D] ? Cl(nz[D]) : "somebody";
        if (hz == 1 || hz == 2) {
          L = "Team " + colorNamesNew[D - 1];
        }
        P = "You crashed into " + L + "'s wall";
        break;
      }
      case 3: {
        P = "You collided with " + (nz[D] ? Cl(nz[D]) : " an unknown player");
        break;
      }
      case 5: {
        P =
          "You were exploded by " + (nz[D] ? Cl(nz[D]) : " an unknown player");
      }
    }
    if (hz == 4) {
      Wz = [];
      K.moving = false;
      XV[HV].moving = false;
      Sc[0] = false;
      Sc[1] = false;
      Sc[2] = false;
      Sc[3] = false;
      mz = q = lz / 60;
      var W = Math.floor(q / 60);
      var g = Math.floor(q % 60);
      document.getElementById("gm-1v1-fight-duration").innerHTML =
        (W > 0 ? W + " min. " : "") + g + " s";
      ZV = 0;
    } else if (hz == 2) {
      document.getElementById("respawn-kill-reason-gm2").innerHTML = P;
      document.getElementById("respawn-score-gm2").innerHTML =
        document.getElementById("lb-player-points").innerHTML;
      document.getElementById("respawn-kills-gm2").innerHTML = Rz;
      Rz = 0;
      document.getElementById("respawn-deaths-gm2").innerHTML = yz;
      document.getElementById("respawn-rounds-won-gm2").innerHTML =
        bz + "/" + Xz;
    } else {
      var q;
      document.getElementById("respawn-kill-reason").innerHTML = P;
      document.getElementById("respawn-score").innerHTML =
        document.getElementById("lb-player-points").innerHTML;
      document.getElementById("respawn-map").innerHTML =
        document.getElementById("map-control-value").innerHTML + "%";
      mz = q = lz / 60;
      W = Math.floor(q / 60);
      g = Math.floor(q % 60);
      document.getElementById("respawn-alive").innerHTML =
        (W > 0 ? W + " min. " : "") + g + " s";
      document.getElementById("respawn-level").innerHTML =
        document.getElementById("level-value").innerHTML;
    }
    document.getElementById("choose-superpower").style.display = "none";
    document.getElementById("xp-block").style.display = "none";
    document.getElementById("upgrade-block").style.display = "none";
    Qv = true;
    setTimeout(() => {
      if (mc || hz != 4) {
        if (!mc && (hz != 2 || JV != 3)) {
          document.getElementById(
            "respawn" + (hz == 2 ? "-gm2" : ""),
          ).style.display = "block";
        }
      } else {
        QD(() => {
          document.getElementById("gm-1v1-button-back").style.display = "none";
          document.getElementById("gm-1v1-button-continue").style.display =
            "inline-block";
          document.getElementById("gm-1v1-main").style.gridTemplateRows =
            "100% 50%";
          _D();
          if (!LV) {
            XD(
              "Welcome to the 1v1 lobby. Chat is disabled for anonymous players. Sign-in with an account to use the chat.",
              PV ? "info-dark" : "info",
            );
          }
          document.getElementById("gm-1v1-result").style.display = "block";
          document.getElementById("gm-1v1-noresult").style.display = "none";
          bD();
          document.getElementById("chat-history-full").scrollTop =
            document.getElementById("chat-history-full").scrollHeight;
          dD();
        });
        if (
          typeof aiptag != "undefined" &&
          aiptag.cmd.display.push &&
          !_P &&
          Date.now() - uz > 30000
        ) {
          aiptag.cmd.display.push(() => {
            aipDisplayTag.display("defly-io_300x250");
          });
          uz = Date.now();
        }
      }
      Qv = false;
    }, 1500);
    playerLine.visible = false;
    wz.visible = false;
    ownPlayer = null;
    if (typeof aiptag != "undefined" && aiptag.cmd.display.push && !_P) {
      aiptag.cmd.display.push(() => {
        aipDisplayTag.display("defly-io_300x250");
      });
      aiptag.cmd.display.push(() => {
        aipDisplayTag.display("defly-io_728x90");
      });
    }
    parseInt(document.getElementById("lb-player-points").innerHTML);
    parseInt(
      Math.floor(document.getElementById("map-control-value").innerHTML * 100),
    );
    Math.floor(q);
    document.getElementById("level-value").innerHTML;
    if (typeof gtag != "undefined") {
      gtag("event", "PlayerKilled", {
        event_category: "Game",
        score: parseInt(document.getElementById("lb-player-points").innerHTML),
        mapPercent: parseInt(
          Math.floor(
            document.getElementById("map-control-value").innerHTML * 100,
          ),
        ),
        gameDuration: Math.floor(q),
      });
      gtag("set", {
        page_title: "respawn" + (hz == 2 ? "-gm2" : ""),
        page_path: "/respawn" + (hz == 2 ? "-gm2" : ""),
      });
      gtag("event", "page_view");
    }
    document.getElementById("respawn-panel-earnings").style.display = "none";
    document.getElementById("respawn-panel-earnings-gm2").style.display =
      "none";
    document.getElementById("buy-screen").style.display = "none";
    if (document.getElementById("game-won")) {
      document.body.removeChild(document.getElementById("game-won"));
    }
  } else if (V == Kz && XV[V]) {
    n = XV[V].position;
  }
  if (hz == 4 && XV[V]) {
    if (l != 4) {
      XV[V].visible = false;
      XV[V].usernameText.visible = false;
      if (XV[V].badge) {
        XV[V].badge.visible = false;
      }
    }
    XV[V].moving = false;
    XV[V].sx = 0;
    XV[V].sy = 0;
  }
  if (!!XV[V] && (hz != 4 || l != 4)) {
    Hv(generateColor(V), XV[V].x, XV[V].y, 10, kz * 0.5, 6);
  }
  if (hz != 3 && hz != 4) {
    delete cl[V];
  }
  if (hz != 4 && (l == 1 || l == 5) && D == HV && !!XV[V]) {
    Ic(XV[V].x, XV[V].y, hz == 2 ? "+1000" : "+500");
    Oc(500);
  }
}
var Sv;
var Rv = false;
var yv = -1;
function bv(z) {
  clearTimeout(Sv);
  yv = z;
  var V = new DataView(new ArrayBuffer(5));
  V.setUint8(0, 8);
  V.setInt32(1, z);
  q.send(V.buffer);
  if (document.getElementById("team-choice-buttons")) {
    document.getElementById("team-choice-buttons").style.display = "none";
  }
  document.getElementById("team-choice-loading").style.display = "block";
}
function Xv() {
  var z = new DataView(new ArrayBuffer(1));
  z.setUint8(0, 9);
  q.send(z.buffer);
}
function Hv(z, V, l, D, v, c, P, L = 1) {
  var W = P ? Math.atan2(P.y, P.x) : null;
  for (var g = 0; g < D; g++) {
    var q = new PIXI.Sprite(F.debris);
    q.tint = z;
    q.alpha = L;
    q.width = v;
    q.height = (v / q.texture.width) * q.texture.height;
    var m = W
      ? W + Math.random() * Math.PI - Math.PI / 2
      : Math.random() * Math.PI * 2;
    var h = Math.random() * kz * c;
    var U = (Math.random() * Math.PI) / 4;
    q.x = V + Math.cos(m) * kz * DAMPING;
    q.y = l + Math.sin(m) * kz * DAMPING;
    q.rotation = Math.random() * Math.PI * 2;
    Z.addChild(q);
    anime({
      targets: q,
      x: V + Math.cos(m) * h + (P ? P.x : 0),
      y: l + Math.sin(m) * h + (P ? P.y : 0),
      rotation: q.rotation + U,
      alpha: 0,
      duration: 2000,
      easing: "easeOutQuart",
      complete: ((z) => {
        return () => {
          Z.removeChild(z);
        };
      })(q),
    });
  }
}
function rv(z) {
  return z.toFixed(2).replace(/[.]?0+$/, "");
}
var Mv = 0;
function uv(z) {
  for (var V in Uz) {
    Ev(Uz[V], z);
  }
}
function Ev(z, V) {
  if (lz + V <= z.initialTurn) {
    z.x = z.initialX;
    z.y = z.initialY;
    return;
  }
  z.lifetime -= V;
  z.x += ((z.sx * 1) / 60) * V;
  z.y += ((z.sy * 1) / 60) * V;
}
function _v(z, V) {
  var l = z.getInt32(1);
  if (bV[l]) {
    ov(bV[l], true, V);
  }
}
function iv(z, V, l) {
  var D = z.getFloat32(1);
  var v = (z) => {
    if (V) {
      if (l) {
        return z.x >= D;
      }

      return z.x < D;
    }

    if (l) {
      return z.y >= D;
    }

    return z.y < D;
  };
  var c = {};
  var P = {};
  var L = {};
  for (var W in bV) {
    var g = true;
    if ((m = bV[W]).simplified) {
      for (var q = 0; q < m.simplifiedDotPath.length; q++) {
        if (!v((t = m.simplifiedDotPath[q]))) {
          g = false;
          break;
        }
      }
    } else {
      for (q = 0; q < m.linePath.length; q++) {
        if (!v((h = m.linePath[q]).dot1) || !v(h.dot2)) {
          g = false;
          break;
        }
      }
    }
    if (g) {
      c[W] = true;
    }
  }
  for (var W in c) {
    var bV_W = bV[W];
    0;
    delete bV[W];
    if (i) {
      i.removeZone(
        bV_W,
        bV_W.zoneBounds.minX,
        bV_W.zoneBounds.maxX,
        bV_W.zoneBounds.minY,
        bV_W.zoneBounds.maxY,
      );
    }
    C.removeChild(bV_W);
    for (q = 0; q < bV_W.linePath.length; q++) {
      if ((h = bV_W.linePath[q]).leftZoneId == bV_W.zoneId) {
        h.leftZoneId = 0;
      }
      if (h.rightZoneId == bV_W.zoneId) {
        h.rightZoneId = 0;
      }
      if (!h.leftZoneId && !h.rightZoneId) {
        if (h.dot1.shield && !gP(h.dot1)) {
          h.dot1.shield.state = 0;
          h.dot1.shield.alpha = 0;
        }
        if (h.dot2.shield && !gP(h.dot2)) {
          h.dot2.shield.state = 0;
          h.dot2.shield.alpha = 0;
        }
      }
    }
  }
  for (var W in yV) {
    var yV_W = yV[W];
    if (!bV[yV_W.leftZoneId] && !bV[yV_W.rightZoneId]) {
      if (v(yV_W.dot1) && v(yV_W.dot2)) {
        P[yV_W.lineId] = true;
      }
    }
  }
  for (var W in P) {
    if (!yV[W]) {
      console.error("could not find line ", W);
    }
    h = yV[W];
    delete yV[W];
    if (_) {
      _.removeLine(h, h.dot1.position, h.dot2.position);
    }
    B.removeChild(h);
    h.dot1.lines.splice(h.dot1.lines.indexOf(h), 1);
    h.dot2.lines.splice(h.dot2.lines.indexOf(h), 1);
  }
  for (var W in RV) {
    if ((t = RV[W]).lines.length == 0) {
      if (v(t)) {
        L[W] = true;
      }
    } else {
      for (var U = 0; U < t.lines.length; U++) {
        if (!yV[t.lines[U].lineId]) {
          console.error("dot has removed line", W, t, t.lines[U].lineId);
        }
      }
    }
  }
  for (var W in L) {
    var RV_W = RV[W];
    delete RV[W];
    if (E) {
      E.remove(RV_W, RV_W.position);
    }
    a.removeChild(RV_W);
    if (RV_W.healthBar) {
      p.removeChild(RV_W.healthBar);
    }
    if (RV_W.shield) {
      a.removeChild(RV_W.shield);
    }
    if (RV_W.text) {
      a.removeChild(RV_W.text);
    }
  }
}
function wv(z, V) {
  var l = "";
  for (var D = 0; D < V; D++) {
    l += z;
  }
  return l;
}
var Gv;
var kv;
var Iv;
var Av = 0;
function Ov() {
  var z = "";
  if (
    customKeyboardCommands.SUPERPOWER.length >= 1 &&
    customKeyboardCommands.SUPERPOWER[0] &&
    Object.keys(customKeyboardCommands.SUPERPOWER[0]).length > 0
  ) {
    z = oL(customKeyboardCommands.SUPERPOWER[0]);
  }
  if (
    customKeyboardCommands.SUPERPOWER.length >= 2 &&
    customKeyboardCommands.SUPERPOWER[1] &&
    Object.keys(customKeyboardCommands.SUPERPOWER[1]).length > 0
  ) {
    z +=
      (z.length > 0 ? " or " : "") + oL(customKeyboardCommands.SUPERPOWER[1]);
  }
  var V = Fz
    ? superpowers[oz] + " active"
    : Zz >= 100
      ? superpowers[oz] + " ready, " + (Fl ? "double-tap" : "press " + z)
      : "Recharging " + superpowers[oz] + "...";
  if (document.getElementById("superpower-label").textContent != V) {
    document.getElementById("superpower-label").textContent = V;
  }
  var l = Math.min(100, Zz) + "%";
  if (document.getElementById("superpower-fuel-value").style.width != l) {
    document.getElementById("superpower-fuel-value").style.width = l;
  }
}
function useSuperpower() {
  var z = new DataView(new ArrayBuffer(9));
  z.setUint8(0, 7);
  z.setFloat32(1, K.aimDirection);
  z.setFloat32(5, K.aimDistance);
  q.send(z.buffer);
}
function snapToGrid(z) {
  if (tz) {
    return Math.round(z / nV) * nV + (nV / 2) * 0;
  } else {
    return z;
  }
}
function zc(z) {
  XV[z].parent.removeChild(XV[z]);
  XV[z].usernameText.parent.removeChild(XV[z].usernameText);
  if (XV[z].shield) {
    XV[z].shield.parent.removeChild(XV[z].shield);
  }
  if (XV[z].badge) {
    XV[z].badge.parent.removeChild(XV[z].badge);
  }
  var XV_z = XV[z];
  delete XV[z];
  gD(z);
  XV[z].position.set(XV_z.x, XV_z.y);
  XV[z].rotation = XV_z.rotation;
}
anime.easings.flashbangCurve = (z) => {
  return z < 0.5
    ? anime.easings.easeInQuad(z * 2) / 2
    : anime.easings.easeInQuad((0.5 - (z - 0.5)) * 2) + 0.5;
};
var Vc = [];
var lc = false;
function Dc() {
  for (var z = 0; z < Vc.length; z++) {
    p.removeChild(Vc[z].playerText);
    p.removeChild(Vc[z]);
  }
  Vc = [];
  lc = false;
}
function vc(z) {
  var V = window.innerWidth / 2;
  var l = window.innerHeight / 2;
  var D = (z.y - l) / (z.x - V);
  var v = D * V;
  var c = l / D;
  if (-l <= v && v <= l) {
    if (z.x > V) {
      return {
        x: window.innerWidth,
        y: l + D * V,
        s: 0,
      };
    } else {
      return {
        x: 0,
        y: l - D * V,
        s: 2,
      };
    }
  } else if (-V <= c && c <= V) {
    if (z.y > l) {
      return {
        x: V + l / D,
        y: window.innerHeight,
        s: 3,
      };
    } else {
      return {
        x: V - l / D,
        y: 0,
        s: 1,
      };
    }
  } else {
    return null;
  }
}
function getLocationWithBuildDistance(z) {
  if (n) {
    return n;
  }
  var V = Bz[4] / 2;
  if (!Fl && K.aimDistance > 0) {
    V = Math.min(K.aimDistance, V);
  }
  var l = new PIXI.Point(
    (z ? z.x : XV[HV].x) + V * Math.cos(K.aimDirection),
    (z ? z.y : XV[HV].y) + V * Math.sin(K.aimDirection),
  );
  aD(l);
  return l;
}
function Pc() {
  if (!n) {
    var z = getLocationWithBuildDistance();
    if (isMapEditor) {
      for (var V in RV) {
        var RV_V = RV[V];
        if (RV_V.owner == MV) {
          z = getLocationWithBuildDistance();
          z.x = snapToGrid(z.x);
          z.y = snapToGrid(z.y);
          if (RV_V.position.dst(z) < Iz) {
            if (ownPlayer && ownPlayer != RV_V) {
              if (!EL(RV_V, ownPlayer)) {
                (D = new DataView(new ArrayBuffer(25))).setInt32(1, RL++);
                D.setInt32(5, RV_V.owner);
                D.setInt32(9, ownPlayer.dotId);
                D.setInt32(13, RV_V.dotId);
                D.setInt32(17, 0);
                D.setInt32(21, 0);
                gv(D);
              }
            }
            ownPlayer = RV_V;
            playerLine.visible = true;
            return;
          }
        }
      }
      var D = new DataView(new ArrayBuffer(27));
      var v = RL++;
      D.setInt32(1, v);
      D.setInt32(5, MV);
      D.setFloat32(9, snapToGrid(z.x));
      D.setFloat32(13, snapToGrid(z.y));
      D.setUint8(17, 1);
      D.setUint8(18, 1);
      D.setFloat32(19, 0);
      D.setInt32(23, 0);
      Pv(D);
      if (ownPlayer != null) {
        (D = new DataView(new ArrayBuffer(25))).setInt32(1, RL++);
        D.setInt32(5, MV);
        D.setInt32(9, ownPlayer.dotId);
        D.setInt32(13, v);
        D.setInt32(17, 0);
        D.setInt32(21, 0);
        gv(D);
      }
      ownPlayer = RV[v];
      playerLine.visible = true;
      sc = false;
    } else {
      (D = new DataView(new ArrayBuffer(1))).setUint8(0, 16);
      q.send(D.buffer);
      sc = false;
    }
  }
}
function getUpgrade(z, V) {
  if (
    document.getElementById("upgrade-block").classList.contains("ask-redo") &&
    !V
  ) {
    BD(false);
  }
  if (jz <= 0) {
    setTimeout(() => {
      document.getElementById("upgrade-block").style.left = "-264px";
      document.getElementById("upgrade-block").style.display = "none";
    }, 300);
  } else {
    var l = new DataView(new ArrayBuffer(2));
    l.setUint8(0, 5);
    l.setUint8(1, z);
    q.send(l.buffer);
    if (Bz[z] < Mz[z] && --jz <= 0) {
      anime({
        targets: "#upgrade-block",
        easing: "easeInQuad",
        left: "-264px",
        duration: 250,
        complete: () => {
          if (jz <= 0) {
            document.getElementById("upgrade-block").style.left = "-264px";
            document.getElementById("upgrade-block").style.display = "none";
          }
        },
      });
    }
    if (window.event) {
      window.event.preventDefault();
    }
  }
}
function Wc() {
  var z = new DataView(new ArrayBuffer(5));
  z.setUint8(0, 4);
  z.setInt32(1, selectedSkin);
  q.send(z.buffer);
}
function gc() {
  document.getElementById("respawn-gm2").style.display = "none";
  showAlert(
    (Fl ? "Tap" : "Click") + " anywhere to spectate next player",
    10000,
  );
}
var tourneyOrganizerCode;
var mc = false;
function hc(z, V) {
  if (q && q.readyState == 1) {
    V ||= "";
    var l = new DataView(new ArrayBuffer(3 + V.length * 2));
    l.setUint8(0, 128);
    l.setUint8(1, z);
    zD(l, 2, V);
    q.send(l.buffer);
    mc = true;
  }
}
var Uc = 0;
function tc() {
  if (q && q.readyState === 1 && ((XV[HV] && !n) || mc)) {
    const buffer = new ArrayBuffer(20);
    const view = new DataView(buffer);
    view.setUint8(0, 2);

    // Compose flags:
    // shooting: 1, moving: 2, sV === 1: 4
    const flags =
      (K.shooting ? 1 : 0) + (K.moving ? 2 : 0) + (sV === 1 ? 4 : 0);
    view.setUint8(1, flags);
    view.setFloat32(2, K.moveDirection);
    view.setFloat32(6, K.aimDirection);
    view.setInt16(10, L || 0);
    view.setFloat32(12, K.aimDistance);
    q.send(buffer);
    Uc = Date.now();
    Lz.push(Uc);
    Wz.push({
      turn: lz + ((L || 0) * 60) / 1000,
      input: {
        shooting: K.shooting,
        moving: K.moving,
        aimDirection: K.aimDirection,
        moveDirection: K.moveDirection,
      },
    });
    Fc = false;
  }
  if (isMapEditor) {
    Wz.push({
      turn: lz,
      input: {
        shooting: K.shooting,
        moving: K.moving,
        aimDirection: K.aimDirection,
        moveDirection: K.moveDirection,
      },
    });
  }
}
var jc;
var ac;
var Bc;
var Cc;
var pc;
var Yc;
var oc;
var Zc = 0;
var Fc = false;
function Kc(z) {
  if ((e != 0 || isMapEditor) && (hz != 4 || !n)) {
    vz = z.clientX;
    cz = z.clientY;
    if (XV[HV]) {
      var V = Math.atan2(
        cz - window.innerHeight / 2,
        vz - window.innerWidth / 2,
      );
      XV[HV].rotation = V;
      K.aimDirection = V;
      K.aimDistance =
        Math.sqrt(
          (cz - window.innerHeight / 2) ** 2 +
            (vz - window.innerWidth / 2) ** 2,
        ) / U.scale.x;
      if (gz == 1) {
        K.moveDirection = V + (Rc ? Math.PI : 0);
        K.moving = true;
      }
      if (cV) {
        K.moveDirection = K.aimDirection;
        K.moving = K.aimDistance > kz * 4;
      }
      var l = new Date().getTime();
      if (l - Zc > 20) {
        tc();
        Zc = l;
      } else {
        Fc = true;
      }
    }
    if (isMapEditor) {
      var D = getLocationWithBuildDistance();
      document.getElementById("defuse-editor-position").innerHTML =
        snapToGrid(D.x).toFixed(2) + " " + snapToGrid(D.y).toFixed(2);
    }
  }
}
function nc(z) {
  return (z.clientX - M.x) ** 2 + (z.clientY - M.y) ** 2 <= M.width ** 2;
}
function fc(z) {
  if (e != 0) {
    if (Kz && hz != 2 && hz != 4) {
      document.getElementById(
        "respawn" + (hz == 2 ? "-gm2" : ""),
      ).style.display = "block";
    } else if (hz != 4 || !n) {
      if (hz == 2 && n) {
        Tc();
      } else {
        var V = new Date().getTime();
        var l = jl * 1;
        if (z.type === "touchend" || z.type === "touchcancel") {
          for (var D = 0; D < z.changedTouches.length; D++) {
            var v = z.changedTouches[D];
            if (jc && jc.identifier == v.identifier) {
              K.moving = false;
              tc();
              b.visible = false;
              X.visible = false;
              jc = null;
            } else if (Cc && Cc.identifier == v.identifier) {
              K.shooting = false;
              tc();
              H.visible = false;
              r.visible = false;
              Cc = null;
            } else if (Bc && Bc.identifier == v.identifier) {
              sc = false;
              Bc = null;
            }
            if (Yc && v.identifier == Yc.identifier && V - Yc.time < 250) {
              if (
                (W = Math.sqrt(
                  (Yc.clientX - v.clientX) ** 2 + (Yc.clientY - v.clientY) ** 2,
                )) <
                jl * 0.2
              ) {
                if (oc && V - oc.time < 250) {
                  if (
                    (W = Math.sqrt(
                      (oc.clientX - v.clientX) ** 2 +
                        (oc.clientY - v.clientY) ** 2,
                    )) <
                    jl * 0.2
                  ) {
                    var { aimDirection, aimDistance } = K;

                    K.aimDirection = Math.atan2(
                      v.clientY - window.innerHeight / 2,
                      v.clientX - window.innerWidth / 2,
                    );
                    K.aimDistance =
                      Math.sqrt(
                        (window.innerWidth / 2 - v.clientX) ** 2 +
                          (window.innerHeight / 2 - v.clientY) ** 2,
                      ) / U.scale.x;
                    useSuperpower();
                    aimDirection = aimDirection;
                    K.aimDirection = aimDirection;
                    aimDistance = aimDistance;
                    K.aimDistance = aimDistance;
                  }
                }

                oc = {
                  clientX: v.clientX,
                  clientY: v.clientY,
                  identifier: v.identifier,
                };

                oc.time = V;
              }
            }
          }
        } else if (z.type === "touchstart") {
          for (D = 0; D < z.changedTouches.length; D++) {
            v = z.changedTouches[D];

            Yc = {
              clientX: v.clientX,
              clientY: v.clientY,
              identifier: v.identifier,
            };

            Yc.time = V;
            if (nc(v) && !K.shooting) {
              if ((V = new Date().getTime()) - dc > 200) {
                Pc();
                dc = V;
              } else {
                sc = true;
              }
              if (hz == 3) {
                sc = true;
                Bc = {
                  clientX: v.clientX,
                  clientY: v.clientY,
                  identifier: v.identifier,
                };
              }
              Yc = null;
            } else if (v.clientX <= window.innerWidth / 2) {
              jc = {
                clientX: v.clientX,
                clientY: v.clientY,
                identifier: v.identifier,
              };
              b.width = l;
              b.height = l;
              b.x = jc.clientX;
              b.y = jc.clientY;
              X.width = l / 2;
              X.height = l / 2;
              X.x = jc.clientX;
              X.y = jc.clientY;
              b.visible = true;
              X.visible = true;
            } else {
              Cc = {
                clientX: v.clientX,
                clientY: v.clientY,
                identifier: v.identifier,
              };
              H.width = l;
              H.height = l;
              H.x = Cc.clientX;
              H.y = Cc.clientY;
              r.width = l / 2;
              r.height = l / 2;
              r.x = Cc.clientX;
              r.y = Cc.clientY;
              H.visible = true;
              r.visible = true;
            }
          }
        } else if (z.type === "touchmove") {
          for (D = 0; D < z.changedTouches.length; D++) {
            v = z.changedTouches[D];
            if (jc && v.identifier == jc.identifier && XV[HV]) {
              ac = {
                clientX: v.clientX,
                clientY: v.clientY,
                identifier: v.identifier,
              };
              X.x = ac.clientX;
              X.y = ac.clientY;
              if (
                (W = Math.sqrt(
                  (ac.clientX - jc.clientX) ** 2 +
                    (ac.clientY - jc.clientY) ** 2,
                )) >=
                l * 0.2
              ) {
                var L = Math.atan2(
                  ac.clientY - jc.clientY,
                  ac.clientX - jc.clientX,
                );
                K.moveDirection = L;
                K.moving = true;
                if ((V = new Date().getTime()) - Zc > 20) {
                  tc();
                  Zc = V;
                } else {
                  Fc = true;
                }
                if (W >= l * 0.4) {
                  X.x = b.x + Math.cos(L) * l * 0.4;
                  X.y = b.y + Math.sin(L) * l * 0.4;
                  jc.clientX =
                    v.clientX + Math.cos(L + Math.PI) * Math.min(W, l);
                  jc.clientY =
                    v.clientY + Math.sin(L + Math.PI) * Math.min(W, l);
                  b.x = jc.clientX;
                  b.y = jc.clientY;
                }
              }
            } else if (Cc && v.identifier == Cc.identifier && XV[HV]) {
              pc = {
                clientX: v.clientX,
                clientY: v.clientY,
                identifier: v.identifier,
              };
              r.x = pc.clientX;
              r.y = pc.clientY;
              var W = Math.sqrt(
                (pc.clientX - Cc.clientX) ** 2 + (pc.clientY - Cc.clientY) ** 2,
              );
              L = Math.atan2(pc.clientY - Cc.clientY, pc.clientX - Cc.clientX);
              K.aimDirection = L;
              XV[HV].rotation = L;
              K.shooting = true;
              if ((V = new Date().getTime()) - Zc > 20) {
                tc();
                Zc = V;
              } else {
                Fc = true;
              }
              if (W >= l * 0.4) {
                r.x = H.x + Math.cos(L) * l * 0.4;
                r.y = H.y + Math.sin(L) * l * 0.4;
              }
            }
          }
        }
        z.preventDefault();
      }
    }
  }
}
function Tc(z, V) {
  var l = new DataView(new ArrayBuffer(2 + (z ? 4 : 0)));
  l.setUint8(0, 12);
  l.setUint8(1, V ? 1 : 0);
  if (z) {
    l.setInt32(2, z);
  }
  q.send(l.buffer);
}
function Qc() {
  if (Sz == 1) {
    return;
  }
  if (Sz == -1 && !settings.chatEnabled) {
    return;
  }
  const z = document.getElementById("chat-guidelines-popup");
  if (z) {
    z.classList.add("visible");
    if (document.activeElement == document.getElementById("chat-input")) {
      hideChatInput();
    }
  }
}
var dc = 0;
var sc = false;
function Jc(z) {
  if (!mc && !!n && !Qv && hz != 2 && hz != 4) {
    document.getElementById("respawn").style.display = "block";
  }
  if ((e != 0 || isMapEditor) && (hz != 4 || !n)) {
    if (hz == 2 && n) {
      Tc();
    } else {
      if (JL[z.button] !== undefined) {
        rc(JL[z.button]);
        z.preventDefault();
      }
      window.focus();
      var V = document.getElementById("chat-input");
      if (V && document.activeElement == V) {
        document.getElementById("chat-block").classList.remove("typing");
        V.blur();
      }
    }
  }
}
function xc(z) {
  if (e != 0 || isMapEditor) {
    if (
      (!isMapEditor ||
        !z.target.parentElement ||
        z.target.parentElement.id != "defuse-help-content") &&
      (hz != 4 || !n)
    ) {
      if (JL[z.button] !== undefined) {
        Mc(JL[z.button]);
      }
    }
  }
}
var Sc = [false, false, false, false];
var Rc = false;
var yc = false;
var bc = false;
function Xc() {
  if ((mc || XV[HV]) && gz != 1) {
    if (Sc[0] || Sc[1] || Sc[2] || Sc[3]) {
      var z = 0;
      var V = 0;
      if (Sc[0]) {
        V -= 1;
      } else if (Sc[1]) {
        V += 1;
      }
      if (Sc[2]) {
        z -= 1;
      } else if (Sc[3]) {
        z += 1;
      }
      var l = Math.atan2(V, z);
      if (!K.moving || K.moveDirection != l) {
        K.moving = true;
        K.moveDirection = l;
        tc();
      }
      if (mc) {
        Kz = 0;
      }
    } else {
      K.moving = false;
      tc();
    }
  }
}
var Hc = false;
function rc(z) {
  switch (z) {
    case "MUP": {
      Sc[0] = true;
      Xc();
      break;
    }
    case "MDOWN": {
      Sc[1] = true;
      Xc();
      break;
    }
    case "MLEFT": {
      Sc[2] = true;
      Xc();
      break;
    }
    case "MRIGHT": {
      Sc[3] = true;
      Xc();
      break;
    }
    case "TLEFT": {
      yc = true;
      break;
    }
    case "TRIGHT": {
      bc = true;
      break;
    }
    case "SHOOT": {
      K.shooting = true;
      tc();
      playerLine.visible = false;
      break;
    }
    case "BUILD": {
      if (!Hc && !K.shooting) {
        Hc = true;
        const now = Date.now();
        if (now - dc > 200) {
          Pc();
          dc = now;
        } else {
          sc = true;
        }
        if (hz === 3) {
          sc = true;
        }
      }
      break;
    }
    case "SUPERPOWER": {
      if (!Fz) {
        useSuperpower();
      }
    }
  }
}
function Mc(z) {
  switch (z) {
    case "MUP": {
      Sc[0] = false;
      Xc();
      break;
    }
    case "MDOWN": {
      Sc[1] = false;
      Xc();
      break;
    }
    case "MLEFT": {
      Sc[2] = false;
      Xc();
      break;
    }
    case "MRIGHT": {
      Sc[3] = false;
      Xc();
      break;
    }
    case "TLEFT": {
      yc = false;
      break;
    }
    case "TRIGHT": {
      bc = false;
      break;
    }
    case "SHOOT": {
      K.shooting = false;
      tc();
      playerLine.visible = !!ownPlayer;
      if (isMapEditor) {
        ownPlayer = null;
        playerLine.visible = false;
        for (var V in RV) {
          var RV_V = RV[V];
          var D = getLocationWithBuildDistance();
          D.x = snapToGrid(D.x);
          D.y = snapToGrid(D.y);
          if (RV_V.position.dst(D) < Iz) {
            var v = new DataView(new ArrayBuffer(9));
            v.setInt32(1, RV_V.dotId);
            v.setInt32(5, 0);
            Tv(v);
            return;
          }
        }
      }
      break;
    }
    case "BUILD": {
      Hc = false;
      if (hz == 3) {
        sc = false;
      }
      break;
    }
    case "MOVEWMOUSE": {
      if (vV) {
        Ec++;
        cV = !cV;
        kc();
        K.moving = false;
        tc();
        if (Ec < 4) {
          showAlert(
            "Move with mouse " +
              (cV ? "ENABLED" : "DISABLED") +
              (customKeyboardCommands.MOVEWMOUSE.length > 0 &&
              customKeyboardCommands.MOVEWMOUSE[0] &&
              Object.keys(customKeyboardCommands.MOVEWMOUSE[0]).length > 0
                ? " (shortcut: " +
                  oL(customKeyboardCommands.MOVEWMOUSE[0]) +
                  ")"
                : ""),
            2000,
          );
        }
      }
      break;
    }
    case "TEAMMATES": {
      if (hz == 1 || hz == 2) {
        if (lc) {
          Dc();
        } else {
          Dc();
          lc = true;
        }
      }
    }
  }
}
function uc(z) {
  if (
    z.isTrusted &&
    z instanceof KeyboardEvent &&
    (e != 0 || isMapEditor) &&
    (hz != 4 || !n)
  ) {
    var V = typeof z.code === "string" && z.code.length > 0;
    var l = document.getElementById("chat-input");
    if (!l || document.activeElement != l) {
      if (z.metaKey) {
        return;
      }
      if (V && dL[z.code]) {
        rc(dL[z.code]);
      } else if ((V && z.code == "Digit1") || (!V && z.keyCode == 49)) {
        getUpgrade(0);
      } else if ((V && z.code == "Digit2") || (!V && z.keyCode == 50)) {
        getUpgrade(1);
      } else if ((V && z.code == "Digit3") || (!V && z.keyCode == 51)) {
        getUpgrade(2);
      } else if ((V && z.code == "Digit4") || (!V && z.keyCode == 52)) {
        getUpgrade(3);
      } else if ((V && z.code == "Digit5") || (!V && z.keyCode == 53)) {
        getUpgrade(4);
      } else if ((V && z.code == "Digit6") || (!V && z.keyCode == 54)) {
        getUpgrade(5);
      } else if ((V && z.code == "Digit7") || (!V && z.keyCode == 55)) {
        getUpgrade(6);
      } else if (z.keyCode == 66) {
        if (
          (D = document.getElementById("xp-block")).style.opacity &&
          D.style.opacity != 1
        ) {
          if (D.style.opacity == 0) {
            D.style.opacity = 1;
          } else if (D.style.opacity == 0.5) {
            D.style.opacity = 0;
          }
        } else {
          D.style.opacity = 0.5;
        }
      } else if (z.keyCode == 76) {
        var D;
        if (
          (D = document.getElementById("leaderboard-block")).style.opacity &&
          D.style.opacity != 1
        ) {
          if (D.style.opacity == 0) {
            D.style.opacity = 1;
          } else if (D.style.opacity == 0.5) {
            D.style.opacity = 0;
          }
        } else {
          D.style.opacity = 0.5;
        }
      } else if (z.keyCode == 73) {
        document.getElementById("settings-popup").style.display =
          document.getElementById("settings-popup").style.display == "block"
            ? "none"
            : "block";
      } else if (
        z.keyCode != 9 &&
        (!(z.keyCode >= 65) || !(z.keyCode <= 90)) &&
        z.keyCode != 60
      ) {
        return;
      }
    }
  }
}
var Ec = 0;
function _c(z) {
  if (z.isTrusted && z instanceof KeyboardEvent) {
    var V = hz == 4 && !!n;
    if (e != 0 || isMapEditor || V) {
      var l = document.getElementById("chat-input");
      var D = l && document.activeElement == l;
      var v = typeof z.code === "string" && z.code.length > 0;
      if (V) {
        if (z.keyCode == 13) {
          if (D) {
            if (l.value.length > 0) {
              HD(l.value);
            }
            l.value = "";
            l.blur();
          } else {
            ic();
          }
        }
      } else if (D) {
        if (z.keyCode == 13) {
          if (l.value.length > 0) {
            HD(l.value);
          }
          l.value = "";
          l.blur();
          document.getElementById("chat-block").classList.remove("typing");
        }
      } else if (v && dL[z.code]) {
        Mc(dL[z.code]);
      } else if (mc && ((v && z.code == "KeyJ") || (!v && z.keyCode == 74))) {
        var c = document.getElementById("xp-block");
        c.style.display = c.style.display == "block" ? "none" : "block";
        c.getElementsByClassName("xp-bar")[0].style.display = "none";
        c.getElementsByClassName("text")[1].style.display = "none";
        var P = "";
        for (var L = 0; L < _V; L++) {
          var W = AV[L + (Pz >= 1 ? 1 : 0)];
          if (W == 16252714) {
            W = 13817893;
          }
          var g = Bl(W, 0.2);
          P +=
            '<div class="bar" id="map-control-bar-team-' +
            ((Pz >= 1 ? 1 : 0) + L) +
            '" style="background: linear-gradient(to bottom, ' +
            HP(W) +
            ", " +
            HP(g) +
            ');"></div>';
        }
        document.getElementById("score-bars").innerHTML = P;
      } else if (mc && ((v && z.code == "KeyI") || (!v && z.keyCode == 73))) {
        var q = document.getElementById("fps");
        q.style.display = q.style.display == "block" ? "none" : "block";
      } else if (mc && ((v && z.code == "KeyO") || (!v && z.keyCode == 79))) {
        hc(2);
      } else if (mc && ((v && z.code == "KeyR") || (!v && z.keyCode == 82))) {
        hc(5);
      } else if (mc && ((v && z.code == "KeyT") || (!v && z.keyCode == 84))) {
        clearInterval(hD);
        hD = null;
      } else if (mc && ((v && z.code == "KeyY") || (!v && z.keyCode == 89))) {
        clearInterval(UD);
      } else if (mc && ((v && z.code == "KeyN") || (!v && z.keyCode == 78))) {
        hc(6);
      } else if (mc && ((v && z.keyCode == 77) || (!v && z.keyCode == 77))) {
        if (minimapCanvas.style.transform == "none") {
          document.getElementById("minimap").style.width =
            minimapCanvas.width * 0.375 + "px";
          document.getElementById("minimap").style.height =
            minimapCanvas.height * 0.375 + "px";
          minimapCanvas.style.transform = "scale(0.375)";
        } else {
          document.getElementById("minimap").style.width =
            minimapCanvas.width + "px";
          document.getElementById("minimap").style.height =
            minimapCanvas.height + "px";
          minimapCanvas.style.transform = "none";
        }
      } else if (mc && ((v && z.keyCode == 70) || (!v && z.keyCode == 70))) {
        var m = Math.min(window.innerWidth, window.innerHeight) - 32;
        document.getElementById("minimap").style.width = m + "px";
        document.getElementById("minimap").style.height = `${
          (m / minimapCanvas.width) * minimapCanvas.height
        }px`;
        minimapCanvas.style.transform = `scale(${m / 256})`;
      } else if (mc && ((v && z.code == "KeyH") || (!v && z.keyCode == 72))) {
        var adminList = document.getElementById("admin-player-list");
        if (adminList) {
          document.body.removeChild(adminList);
        } else {
          hc(8);
        }
      } else if (z.keyCode == 13) {
        ic();
      } else if (z.code == "KeyP") {
        showAlert(`grid version = ${(Gc = (Gc + 1) % 2)}`, 3000);
        kc();
      } else if (z.code != "KeyO" || isMapEditor) {
        showAlert(`interpolation = ${(CP = !CP)}`, 3000);
      }
    }
  }
}
function ic() {
  var z = document.getElementById("chat-input");
  if (!LV && (hz == 1 || hz == 2 || hz == 4 || mc)) {
    bD();
    document.getElementById("chat-block").classList.add("typing");
    document.getElementById("chat-history-full").scrollTop =
      document.getElementById("chat-history-full").scrollHeight;
    z.focus();
    Sc = [false, false, false, false];
    Xc();
    if (
      hz == 4 &&
      document.getElementById("chat-block").classList.contains("gm-1v1-lobby")
    ) {
      anime
        .timeline({
          targets: "#chat-input",
          delay: 200,
          duration: 0,
          easing: "linear",
          loop: 2,
        })
        .add({
          targets: "#chat-input",
          backgroundColor: "#b4d9fc",
        })
        .add({
          targets: "#chat-input",
          backgroundColor: "rgba(180, 217, 252, 0)",
        });
    }
    Qc();
  }
}
function wc(z) {}
var Gc = 0;
function kc() {
  h.resize(window.innerWidth, window.innerHeight);
  lV = Nz;
  DV = zV;
  var z = window.innerWidth / window.innerHeight;
  if (lV < DV * z) {
    DV = lV / z;
  } else {
    lV = DV * z;
  }
  if (Fl) {
    jl = Math.min(tl().dpcm(), window.innerHeight / 6);
    lV *= 0.75;
    DV *= 0.75;
    if (M) {
      M.width = jl * 1;
      M.height = jl * 1;
      M.x = window.innerWidth - jl * 0.75;
      M.y = window.innerHeight - jl * 0.75;
      M.visible = true;
    }
  }
  if (e != 0 || isMapEditor) {
    var V = XV[HV] || XV[Kz] || n;
    if (V) {
      var l = V.x - lV / 2;
      var D = V.y - DV / 2;
      var v = window.innerWidth / lV;
      var c = window.innerHeight / DV;
      U.setTransform(-l * v, -D * c, v, c, 0, 0, 0, 0, 0);
    }
    t.removeChildren();
    var P = 1 / v;
    if (P <= 1) {
      var L = Math.round(nV / P) * P;
      if (L <= 0) {
        L = 0.000001;
      }
      var W = Math.floor(window.innerWidth / L / v) + 2;
      var g = Math.floor(window.innerHeight / L / c) + 2;
      if (Gc == 0) {
        for (var q = 0; q <= W; q++) {
          m = new PIXI.Sprite(F.gridpixel);
          m.width = 1 / v;
          m.height = Math.min(ez, g * L);
          m.x = q * L;
          m.y = 0;
          if (m.x <= Oz) {
            t.addChild(m);
          }
          if (iV != 0 || (q != 0 && q != W && m.x != Oz)) {
            m.tint = PV ? 2236962 : 14540253;
          } else {
            m.tint = 4473924;
          }
        }
        for (q = 0; q <= g; q++) {
          var m;
          m = new PIXI.Sprite(F.gridpixel);
          m.width = Math.min(Oz, W * L);
          m.height = 1 / c;
          m.x = 0;
          m.y = q * L;
          if (m.y <= ez) {
            t.addChild(m);
          }
          if (iV != 0 || (q != 0 && q != g && m.y != ez)) {
            m.tint = PV ? 2236962 : 14540253;
          } else {
            m.tint = 4473924;
          }
        }
        var a = t.children[0];
        t.removeChild(a);
        t.addChild(a);
      } else if (Gc == 1) {
        var B = new PIXI.Graphics();
        for (q = 0; q <= W; q++) {
          if (iV != 0 || (q != 0 && q != W)) {
            B.lineStyle(1 / v / 2 / 2, PV ? 4473924 : 8947848);
          } else {
            B.lineStyle(1 / v, PV ? 8947848 : 4473924);
          }
          B.moveTo(q * L, 0).lineTo(q * L, g * L);
        }
        for (q = 0; q <= g; q++) {
          if (iV != 0 || (q != 0 && q != g)) {
            B.lineStyle(1 / v / 2 / 2, PV ? 4473924 : 8947848);
          } else {
            B.lineStyle(1 / v, PV ? 8947848 : 4473924);
          }
          B.moveTo(0, q * L).lineTo(W * L, q * L);
        }
        t.addChild(B);
      }
    }
    if (iV == 0) {
      j.removeChildren();
    } else if (iV == 1) {
      j.removeChildren();
      (C = new PIXI.Graphics()).lineStyle(1 / v, 4473924, 1, 0.5);
      C.moveTo(0, ez / 2)
        .lineTo(Oz / 4, 0)
        .lineTo((Oz * 3) / 4, 0)
        .lineTo(Oz, ez / 2)
        .lineTo((Oz * 3) / 4, ez)
        .lineTo(Oz / 4, ez)
        .lineTo(0, ez / 2);
      j.addChild(C);
    } else if (iV == 2) {
      var C;
      j.removeChildren();
      (C = new PIXI.Graphics()).lineStyle(1 / v, 4473924, 1, 0.5);
      C.drawEllipse(Oz / 2, ez / 2, Oz / 2, ez / 2);
      j.addChild(C);
    }
    for (q = 0; q < Y.children.length; q++) {
      if (Y.children[q] instanceof PIXI.Text) {
        Y.children[q].scale.set(1 / U.scale.x);
        Y.children[q].style.fontSize = Math.round(window.innerHeight / 60);
      }
    }
    if (u) {
      R.removeChild(u);
    }
    if (cV) {
      u = new PIXI.Sprite(F.shoot);
      u.width = kz * 4 * 2 * U.scale.x;
      u.height = kz * 4 * 2 * U.scale.y;
      u.tint = PV ? 16777215 : 0;
      u.alpha = 0.1;
      u.anchor.set(0.5);
      u.position.set(window.innerWidth / 2, window.innerHeight / 2);
      R.addChild(u);
    }
  }
}
function Ic(z, V, l) {
  var D = new PIXI.Text(l, {
    fontFamily: "Arial",
    fontSize: 26,
    fontWeight: 700,
    fill: PV ? 16777215 : Bl(generateColor(HV), -0.7),
    align: "center",
  });
  D.x = z;
  D.y = V;
  D.anchor.set(0.5);
  D.scale.set(0.03);
  a.addChild(D);
  anime({
    targets: D,
    y: V - 5,
    alpha: {
      value: 0,
      easing: "easeInQuad",
    },
    easing: "linear",
    duration: 1000,
    complete: ((z) => {
      return () => {
        a.removeChild(z);
      };
    })(D),
  });
}
function Ac() {}
function Oc(z) {
  z;
}
function ec(z) {
  while (z < Math.PI * 2) {
    z += Math.PI * 2;
  }
  while (z > Math.PI * 2) {
    z -= Math.PI * 2;
  }
  return z;
}
var ownPlayer = null;
function zP(z, V, l) {
  this.gridSize = l;
  var D = Math.ceil((z + 1) / l);
  var v = Math.ceil((V + 1) / l);
  this.grid = [];
  for (var c = 0; c < D; c++) {
    this.grid[c] = [];
    for (var P = 0; P < v; P++) {
      this.grid[c][P] = new Set();
    }
  }
}
function VP(z, V, l, D) {
  var v = 0;
  var c = Math.abs(l - z);
  var P = Math.abs(D - V);
  var L = c * 2;
  var W = P * 2;
  var g = z < l ? 1 : -1;
  var q = V < D ? 1 : -1;
  var m = z;
  var h = V;
  var U = [];
  if (c >= P) {
    while ((U.push(m, h), m != l)) {
      m += g;
      if ((v += W) > c) {
        h += q;
        v -= L;
      }
    }
  } else {
    while ((U.push(m, h), h != D)) {
      h += q;
      if ((v += L) > P) {
        m += g;
        v -= W;
      }
    }
  }
  return U;
}
function lP(z, V, l, D, v) {
  var c = (l.x - z.x) * (V.x - z.x) + (l.y - z.y) * (V.y - z.y);
  var P = z.dst(V);
  if ((c /= P * P) < 0) {
    var L = new PIXI.Point(z.x, z.y);
  } else if (c > 1) {
    L = new PIXI.Point(V.x, V.y);
  } else {
    var W = new PIXI.Point(V.x, V.y).sub(z);
    L = new PIXI.Point(z.x, z.y).add(W.scl(c));
  }
  if ((P = L.dst(l)) < D) {
    v.copy(L);
    v.sub(l).nor();
    return D - P;
  } else {
    return Infinity;
  }
}
function DP(z, V) {
  var l = new PIXI.Point();
  z.lastX = z.x;
  z.lastY = z.y;
  var D = V ? (1 + (Bz[0] * 0.3) / 8) * (oz == 1 && Fz ? 1.5 : 1) : 1;
  if (z.moving) {
    z.sx += (Math.cos(z.moveDirection) * TV * D * 1) / 60;
    z.sy += (Math.sin(z.moveDirection) * TV * D * 1) / 60;
  } else {
    var v = Math.sqrt(z.sx * z.sx + z.sy * z.sy);
    var c = Math.atan2(z.sy, z.sx) + Math.PI;
    z.sx += Math.cos(c) * Math.min(v, ($V * D * 1) / 60);
    z.sy += Math.sin(c) * Math.min(v, ($V * D * 1) / 60);
  }
  var P = Math.sqrt(z.sx * z.sx + z.sy * z.sy);
  var L = fV * D;
  if (P > L) {
    c = Math.atan2(z.sy, z.sx);
    z.sx = Math.cos(c) * L;
    z.sy = Math.sin(c) * L;
  }
  z.x += (z.sx * 1) / 60;
  z.y += (z.sy * 1) / 60;
  aD(z.position);
  if (z.moving && (Pz >= 1 || hz == 2) && uV[z.playerId] != 1) {
    if (_) {
      for (
        var W = _.getAllInRange(z.position, 1, 1), g = 0;
        g < W.length;
        g++
      ) {
        if ((h = W[g]).owner == 1) {
          var q = lP(
            h.dot1.position,
            h.dot2.position,
            z.position,
            (kz / GV) * QV,
            l,
          );
          if (isFinite(q)) {
            z.x = z.lastX + l.x * dV * -0.25;
            z.y = z.lastY + l.y * dV * -0.25;
            break;
          }
        }
      }
    } else {
      for (var m in yV) {
        var h;
        if ((h = yV[m]).owner == 1) {
          q = lP(
            h.dot1.position,
            h.dot2.position,
            z.position,
            (kz / GV) * QV,
            l,
          );
          if (isFinite(q)) {
            z.x = z.lastX + l.x * dV * -0.25;
            z.y = z.lastY + l.y * dV * -0.25;
            break;
          }
        }
      }
    }
  }
}
function vP(z, V, l) {
  return (z.x - V.x) * (l.y - V.y) - (z.y - V.y) * (l.x - V.x);
}
function cP(z, V) {
  if (
    z.position.dst(V.position) < Iz + Az &&
    V.shield &&
    V.shield.state == 1 &&
    z.lastPosition
  ) {
    var l = ((z, V, l, D) => {
      var v = V.x - z.x;
      var c = V.y - z.y;
      var P = l.x - z.x;
      var L = l.y - z.y;
      var W = v * v + c * c;
      var g = (v * P + c * L) / W;
      var q = g * g - (P * P + L * L - D * D) / W;
      if (q < 0) {
        return null;
      }
      var m = Math.sqrt(q);
      var h = -g + m;
      var U = -g - m;
      var t = new PIXI.Point(z.x - v * h, z.y - c * h);
      if (t.dst(z) <= z.dst(V)) {
        return t;
      } else if (q == 0) {
        console.error("error getCircleSegmentIntersectionPoint", z, V, l, D);
        return null;
      } else {
        t.set(z.x - v * U, z.y - c * U);
        return t;
      }
    })(z.lastPosition, z.position, V.position, Iz + Az);
    if (l) {
      var D = z.position.cpy().sub(z.lastPosition);
      var v = V.position.cpy().sub(l).nor();
      var c = D.cpy().sub(v.cpy().scl(D.dot(v) * 2));
      var P = z.position.cpy();
      z.position.set(l.x, l.y);
      z.position.add(c.nor().scl(l.dst(P)));
      var L = Math.sqrt(z.sx * z.sx + z.sy * z.sy);
      c.nor().scl(L);
      z.sx = c.x;
      z.sy = c.y;
      if (hV || UV) {
        z.rotation = Math.atan2(z.sy, z.sx);
      }
      return true;
    }
  }
  return false;
}
zP.prototype.add = function (z, V) {
  this.grid[Math.floor(V.x / this.gridSize)][
    Math.floor(V.y / this.gridSize)
  ].add(z);
};
zP.prototype.addLine = function (z, V, l) {
  for (
    var D = VP(
        Math.floor(V.x / this.gridSize),
        Math.floor(V.y / this.gridSize),
        Math.floor(l.x / this.gridSize),
        Math.floor(l.y / this.gridSize),
      ),
      v = 0;
    v < D.length;
    v += 2
  ) {
    this.grid[D[v]][D[v + 1]].add(z);
  }
};
zP.prototype.addZone = function (z, V, l, D, v) {
  var c = Math.floor(V / this.gridSize);
  var P = Math.floor(D / this.gridSize);
  for (
    var L = Math.floor(l / this.gridSize),
      W = Math.floor(v / this.gridSize),
      g = c;
    g <= L;
    g++
  ) {
    for (var q = P; q <= W; q++) {
      this.grid[g][q].add(z);
    }
  }
};
zP.prototype.remove = function (z, V) {
  this.grid[Math.floor(V.x / this.gridSize)][
    Math.floor(V.y / this.gridSize)
  ].delete(z);
};
zP.prototype.removeLine = function (z, V, l) {
  for (
    var D = VP(
        Math.floor(V.x / this.gridSize),
        Math.floor(V.y / this.gridSize),
        Math.floor(l.x / this.gridSize),
        Math.floor(l.y / this.gridSize),
      ),
      v = 0;
    v < D.length;
    v += 2
  ) {
    this.grid[D[v]][D[v + 1]].delete(z);
  }
};
zP.prototype.removeZone = function (z, V, l, D, v) {
  var c = Math.floor(V / this.gridSize);
  var P = Math.floor(D / this.gridSize);
  for (
    var L = Math.floor(l / this.gridSize),
      W = Math.floor(v / this.gridSize),
      g = c;
    g <= L;
    g++
  ) {
    for (var q = P; q <= W; q++) {
      this.grid[g][q].delete(z);
    }
  }
};
zP.prototype.update = function (z, V, l) {
  var D = Math.floor(V.x / this.gridSize);
  var v = Math.floor(V.y / this.gridSize);
  var c = Math.floor(l.x / this.gridSize);
  var P = Math.floor(l.y / this.gridSize);
  if (D != c || v != P) {
    this.grid[D][v].delete(z);
    this.grid[c][P].add(z);
  }
};
zP.prototype.getAllInRange = function (z, V, l) {
  var D = new Set();
  var v = Math.floor(z.x / this.gridSize);
  var c = Math.floor(z.y / this.gridSize);
  for (var P = -V; P <= V; P++) {
    for (var L = -l; L <= l; L++) {
      if (
        v + P >= 0 &&
        v + P < this.grid.length &&
        c + L >= 0 &&
        c + L < this.grid[0].length
      ) {
        this.grid[v + P][c + L].forEach((z) => {
          D.add(z);
        });
      }
    }
  }
  var W = [];
  D.forEach((z) => {
    W.push(z);
  });
  return W;
};
zP.prototype.getAllInRect = function (z, V, l, D) {
  var v = new Set();
  var c = Math.floor(z / this.gridSize);
  var P = Math.floor(l / this.gridSize);
  for (
    var L = Math.floor(V / this.gridSize),
      W = Math.floor(D / this.gridSize),
      g = c;
    g <= L;
    g++
  ) {
    for (var q = P; q <= W; q++) {
      this.grid[g][q].forEach((z) => {
        v.add(z);
      });
    }
  }
  var m = [];
  v.forEach((z) => {
    m.push(z);
  });
  return m;
};
PIXI.ObservablePoint.prototype.dst = function (z) {
  var V = z.x - this.x;
  var l = z.y - this.y;
  return Math.sqrt(V * V + l * l);
};
PIXI.ObservablePoint.prototype.dst2 = function (z) {
  var V = z.x - this.x;
  var l = z.y - this.y;
  return V * V + l * l;
};
PIXI.ObservablePoint.prototype.dst2XY = function (z, V) {
  var l = z - this.x;
  var D = V - this.y;
  return l * l + D * D;
};
PIXI.ObservablePoint.prototype.sub = function (z) {
  this.x -= z.x;
  this.y -= z.y;
  return this;
};
PIXI.ObservablePoint.prototype.add = function (z) {
  this.x += z.x;
  this.y += z.y;
  return this;
};
PIXI.ObservablePoint.prototype.scl = function (z) {
  this.x *= z;
  this.y *= z;
  return this;
};
PIXI.ObservablePoint.prototype.len = function (z) {
  return Math.sqrt(this.x * this.x + this.y * this.y);
};
PIXI.ObservablePoint.prototype.len2 = function (z) {
  return this.x * this.x + this.y * this.y;
};
PIXI.ObservablePoint.prototype.nor = function () {
  var z = this.len2();
  if (z == 0 || z == 1) {
    return this;
  } else {
    return this.scl(1 / Math.sqrt(z));
  }
};
PIXI.ObservablePoint.prototype.cpy = function () {
  return new PIXI.Point(this.x, this.y);
};
PIXI.ObservablePoint.prototype.rotate90 = function (z) {
  var V = this.x;
  if (z >= 0) {
    this.x = -this.y;
    this.y = V;
  } else {
    this.x = this.y;
    y = -V;
  }
  return this;
};
PIXI.ObservablePoint.prototype.dot = function (z) {
  return this.x * z.x + this.y * z.y;
};
PIXI.Point.prototype.dst = PIXI.ObservablePoint.prototype.dst;
PIXI.Point.prototype.dst2 = PIXI.ObservablePoint.prototype.dst2;
PIXI.Point.prototype.dst2XY = PIXI.ObservablePoint.prototype.dst2XY;
PIXI.Point.prototype.sub = PIXI.ObservablePoint.prototype.sub;
PIXI.Point.prototype.add = PIXI.ObservablePoint.prototype.add;
PIXI.Point.prototype.scl = PIXI.ObservablePoint.prototype.scl;
PIXI.Point.prototype.len = PIXI.ObservablePoint.prototype.len;
PIXI.Point.prototype.len2 = PIXI.ObservablePoint.prototype.len2;
PIXI.Point.prototype.nor = PIXI.ObservablePoint.prototype.nor;
PIXI.Point.prototype.cpy = PIXI.ObservablePoint.prototype.cpy;
PIXI.Point.prototype.rotate90 = PIXI.ObservablePoint.prototype.rotate90;
PIXI.Point.prototype.dot = PIXI.ObservablePoint.prototype.dot;
var PP = new PIXI.Point();
function LP(z, V) {
  var l = ((z, V, l, D, v) => {
    var c = (l.x - z.x) * (V.x - z.x) + (l.y - z.y) * (V.y - z.y);
    var P = z.dst(V);
    if ((c /= P * P) < 0 || c > 1) {
      return Infinity;
    }
    var L = new PIXI.Point(V.x, V.y).sub(z);
    var W = new PIXI.Point(z.x, z.y).add(L.scl(c));
    if ((P = W.dst(l)) < D) {
      v.copy(l);
      v.sub(W).nor();
      return P;
    } else {
      return Infinity;
    }
  })(V.dot1.position, V.dot2.position, z.position, Az, PP);
  if (isFinite(l) && z.lastPosition) {
    var D = z.position.cpy().sub(z.lastPosition);
    if (
      Math.sign(vP(z.position, V.dot1.position, V.dot2.position)) !=
      Math.sign(vP(z.lastPosition, V.dot1.position, V.dot2.position))
    ) {
      PP.scl(-1);
    }
    if (D.dot(PP) < 0) {
      var v = V.dot2.position.cpy().sub(V.dot1.position).rotate90(1).nor();
      var c = D.cpy().sub(v.cpy().scl(D.dot(v) * 2));
      z.position.sub(D.scl(l / Iz)).add(c.cpy().scl(Iz - l / Iz));
      var P = Math.sqrt(z.sx * z.sx + z.sy * z.sy);
      c.nor().scl(P);
      z.sx = c.x;
      z.sy = c.y;
      if (hV || UV) {
        z.rotation = Math.atan2(z.sy, z.sx);
      }
      return true;
    }
  }
  return false;
}
function WP(z, V) {
  var l = new PIXI.Point();
  if (z) {
    for (var D in XV) {
      if (D != HV) {
        var XV_D = XV[D];
        XV_D.lastX = XV_D.x;
        XV_D.lastY = XV_D.y;
        XV_D.x += (XV_D.sx * 1) / 60;
        XV_D.y += (XV_D.sy * 1) / 60;
        aD(XV_D.position);
        if (
          (hz == 2 || hz == 4) &&
          (XV_D.sx != 0 || XV_D.sy != 0) &&
          uV[D] != 1
        ) {
          if (_) {
            for (
              var c = _.getAllInRange(XV_D.position, 1, 1), P = 0;
              P < c.length;
              P++
            ) {
              if ((h = c[P]).owner == 1) {
                var L = lP(
                  h.dot1.position,
                  h.dot2.position,
                  XV_D.position,
                  (kz / GV) * QV,
                  l,
                );
                if (isFinite(L)) {
                  XV_D.x = XV_D.lastX + l.x * dV * -0.25;
                  XV_D.y = XV_D.lastY + l.y * dV * -0.25;
                  break;
                }
              }
            }
          } else {
            for (var W in yV) {
              if ((h = yV[W]).owner == 1) {
                L = lP(
                  h.dot1.position,
                  h.dot2.position,
                  XV_D.position,
                  (kz / GV) * QV,
                  l,
                );
                if (isFinite(L)) {
                  XV_D.x = XV_D.lastX + l.x * dV * -0.25;
                  XV_D.y = XV_D.lastY + l.y * dV * -0.25;
                  break;
                }
              }
            }
          }
        }
      }
    }
  }
  if (V) {
    var g = {};
    for (var q in Uz) {
      Uz[q].lifetime--;
      if (Uz[q].lifetime <= 0) {
        g[q] = true;
      } else {
        Uz[q].lastPosition = Uz[q].position.cpy();
        Uz[q].x += (Uz[q].sx * 1) / 60;
        Uz[q].y += (Uz[q].sy * 1) / 60;
        if (!Uz[q].endoflife && Uz[q].lifetime <= 20) {
          Uz[q].endoflife = true;
          anime({
            targets: Uz[q],
            alpha: 0,
            width: Uz[q].width * 1.25,
            height: Uz[q].height * 1.25,
            duration: 1000 / 3,
            easing: "easeInCubic",
          });
        }
      }
    }
    for (var q in g) {
      o.removeChild(Uz[q]);
      delete Uz[q];
    }
    for (var q in Uz) {
      if (!((m = Uz[q]).initialTurn >= lz)) {
        if (E) {
          c = E.getAllInRange(m.position, 0, 0);
          P = 0;
          for (; P < c.length; P++) {
            if ((L = c[P]).owner != m.owner && cP(m, L)) {
              break;
            }
          }
        } else {
          for (var P in RV) {
            if ((L = RV[P]).owner != m.owner && cP(m, L)) {
              break;
            }
          }
        }
      }
    }
    z: for (var q in Uz) {
      var Uz_q = Uz[q];
      if (_) {
        c = _.getAllInRange(Uz_q.position, 0, 0);
        P = 0;
        for (; P < c.length; P++) {
          if ((h = c[P]).owner != Uz_q.owner && LP(Uz_q, h)) {
            continue z;
          }
        }
      } else {
        for (var P in yV) {
          var h;
          if ((h = yV[P]).owner != Uz_q.owner && LP(Uz_q, h)) {
            continue z;
          }
        }
      }
    }
  }
}
function gP(z) {
  for (var V = 0; V < z.lines.length; V++) {
    var l = z.lines[V];
    if (
      (l.leftZoneId && bV[l.leftZoneId]) ||
      (l.rightZoneId && bV[l.rightZoneId])
    ) {
      return true;
    }
  }
  return false;
}
function qP(z) {
  var V = new Date().getTime();
  if (e > 0 || isMapEditor) {
    lz++;
    var l = false;

    while (Dz.length > 0 && Dz[0].turn <= lz) {
      YD(Dz[0].dv);
      l = true;
      Dz.splice(0, 1);
    }

    WP(!l && (hz != 2 || JV != 1), true);
    if (n) {
      if (!l) {
        if (XV[HV] && !XV[HV].visible) {
          DP(XV[HV], true);
        }
      }
    } else {
      while (Wz.length > 0 && Wz[0].turn <= lz) {
        if (XV[HV]) {
          XV[HV].shooting = Wz[0].input.shooting;
          XV[HV].moving = Wz[0].input.moving;
          XV[HV].aimDirection = Wz[0].input.aimDirection;
          XV[HV].moveDirection = Wz[0].input.moveDirection;
        }
        Wz.splice(0, 1);
      }
      if (
        !l &&
        !tP &&
        (!Fz || oz != 5) &&
        (hz != 2 || JV != 1) &&
        (hz != 4 || !(lz < 300))
      ) {
        DP(XV[HV], true);
      }
    }
  }
  var D = hz == 3 && XV[HV];
  for (var v in RV) {
    var RV_v = RV[v];
    if (RV_v.shield) {
      var RV_v_shield = RV_v.shield;
      var L =
        D &&
        RV_v.owner != HV &&
        RV_v.owner != Kz &&
        RV_v.position.dst2(XV[HV].position) <= 6.25;
      if (
        RV_v_shield.state == 0 &&
        RV_v_shield.lastAppearTurn <= lz - 300 &&
        gP(RV_v) &&
        !L
      ) {
        RV_v_shield.width = Iz * 2 * 1.709089011247097;
        RV_v_shield.height = Iz * 2 * 1.709089011247097;
        if (RV_v.dotBlastAnim) {
          try {
            RV_v.dotBlastAnim.pause();
          } catch (z) {}
          RV_v.dotBlastAnim = null;
        }
        if (TP) {
          RV_v_shield.alpha = 1;
        } else {
          RV_v.shieldAppearAnim = anime({
            targets: RV_v_shield,
            alpha: 1,
            duration: 250,
            easing: "linear",
            complete: ((z) => {
              return () => {
                if (z.state == 0 && !RV_v.dotBlastAnim) {
                  z.alpha = 0;
                }
                RV_v.shieldAppearAnim = null;
              };
            })(RV_v_shield),
          });
        }
        RV_v_shield.state = 1;
        RV_v_shield.lastAppearTurn =
          RV_v.creationTurn + Math.floor((lz - RV_v.creationTurn) / 300) * 300;
      }
      if (
        RV_v_shield.state == 1 &&
        lz >= RV_v_shield.lastAppearTurn + RV_v_shield.appearPercent * 300 &&
        RV_v_shield.appearPercent < 1
      ) {
        if (TP) {
          RV_v_shield.alpha = 0;
        } else {
          anime({
            targets: RV_v_shield,
            alpha: 0,
            duration: 250,
            easing: "linear",
          });
        }
        RV_v_shield.state = 0;
      } else if (RV_v_shield.state == 1 && L) {
        RV_v_shield.alpha = 0;
        RV_v_shield.state = 0;
        RV_v_shield.lastAppearTurn = 0;
        Yv(RV_v);
      }
    }
  }
  if (oz >= 0) {
    Zz += 100 / (vl[oz] * 60);
    if (!Fz) {
      Ov();
    }
  }
  V = new Date().getTime();
  if (Fc && V - Uc >= 20) {
    tc();
  } else if ((yc || bc) && XV[HV]) {
    if (yc) {
      K.aimDirection -= 0.05;
    }
    if (bc) {
      K.aimDirection += 0.05;
    }
    XV[HV].rotation = K.aimDirection;
    tc();
  }
  if ((!n || mc) && V - Uc > 500) {
    tc();
  }
  if (sc && V - dc > 200) {
    Pc();
    dc = V;
    if (hz == 3) {
      sc = true;
    }
  }
  if (
    hz == 2 &&
    xV > 0 &&
    (JV == 4 &&
      xV > 20 &&
      xV - z / 1000 <= 20 &&
      (document.getElementById("countdown-value").className =
        "animated pulse huge"),
    (JV == 3) & (xV > 0.5) && xV - z / 1000 <= 0.5 && QD(),
    (xV -= z / 1000),
    lv(),
    K.moving && !n && ((MV == 2 && JV == 4) || (MV == 3 && JV == 2)))
  ) {
    for (var W = 0; W < rD.length; W++) {
      if (JV != 4 || rD[W].progress.visible) {
        if (
          Math.sqrt((rD[W].x - XV[HV].x) ** 2 + (rD[W].y - XV[HV].y) ** 2) <
          rD[W].radius
        ) {
          showAlert(
            MV == 2
              ? "Stay still to defuse the bomb"
              : "Stay still to plant the bomb",
            100,
          );
        }
      }
    }
  }
}
function mP(z, V, l) {
  var D = z * Math.PI * 2 * V;
  var v = z * (Math.PI * 2 * l + Math.PI / 2);
  return Math.sin(D) * Math.cos(v);
}
function hP(z) {
  return z * (2 - z);
}
var UP;
var tP = false;
var jP = false;
var aP = false;
var BP = false;
var CP = false;
var pP = 0;
function YP(z) {
  var V = performance.now();
  var l = pP ? V - pP : 0;
  pP = V;
  var D;
  var v;
  var c;
  var P = XV[Kz] || XV[HV] || n;
  if (P) {
    var L = {
      x: P.x,
      y: P.y,
    };
    if (n && lz - f <= 90) {
      L = n;
    } else if (n && lz - f > 90 && lz - f < 120) {
      var W = (lz - f - 90) / 30;
      L = {
        x: n.x * (1 - W) + P.x * W,
        y: n.y * (1 - W) + P.y * W,
      };
    }
    if (CP) {
      var g = {
        x: L.x,
        y: L.y,
      };
      if (UP) {
        L.x = L.x * z + UP.x * (1 - z);
        L.y = L.y * z + UP.y * (1 - z);
      }
      UP = g;
    }
    var q = L.x - lV / 2;
    var m = L.y - DV / 2;
    var j = 0;
    var a = 0;
    if (Hz) {
      var B = new Date().getTime() - rz;
      if (B > 1000) {
        Hz = false;
        U.rotation = 0;
      } else {
        var C = B / 1000;
        j = mP(C, Math.PI, Math.PI / 2) * 1 * hP(1 - C);
        a = mP(C, Math.PI * 0.33, Math.PI * 0.66) * 1 * hP(1 - C);
      }
    }
    U.position.set((-q + j) * U.scale.x, (-m + a) * U.scale.y);
    t.position.set(Math.floor(q / nV) * nV, Math.floor(m / nV) * nV);
    if (t.x < 0) {
      t.x = 0;
    }
    if (t.y < 0) {
      t.y = 0;
    }
    if (t.x + t.width > Oz) {
      t.x = Oz - t.width;
    }
    if (t.y + t.height > ez) {
      t.y = ez - t.height;
    }
    if (Gc == 0) {
      var Y = 1 / U.scale.x;
      var o = (U.position.x % 1) * Y;
      var Z = (U.position.y % 1) * Y;
      t.position.x = Math.round(t.position.x / Y) * Y - o + (Y / 2) * 0;
      t.position.y = Math.round(t.position.y / Y) * Y - Z + (Y / 2) * 0;
    }
    var location = getLocationWithBuildDistance(L);
    if (playerLine && ownPlayer) {
      v = ownPlayer;
      c = location;
      D = playerLine;

      D.rotation = Math.atan2(snapToGrid(c.y) - v.y, snapToGrid(c.x) - v.x);

      D.x =
        (v.x +
          Math.cos(D.rotation) * (v.size * 0.9) +
          snapToGrid(c.x) -
          Math.cos(D.rotation) * ((wz.width * 0.9) / 2)) /
        2;
      D.y =
        (v.y +
          Math.sin(D.rotation) * (v.size * 0.9) +
          snapToGrid(c.y) -
          Math.sin(D.rotation) * ((wz.width * 0.9) / 2)) /
        2;
      D.width =
        Math.sqrt((v.x - snapToGrid(c.x)) ** 2 + (v.y - snapToGrid(c.y)) ** 2) -
        (v.size + wz.width / 2) * 0.9;
      var Q = ownPlayer.position.dst(location);
      playerLine.visible = !n && !K.shooting && Q < lengthOfLine;
      playerLine.height =
        Q > lengthOfLine * 0.8 ? ((1 - Q / lengthOfLine) / 0.2) * dV : dV;
    }
    wz.visible = !n && !K.shooting;
    if (wz.visible) {
      wz.position.set(snapToGrid(location.x), snapToGrid(location.y));
    }
  }
  if (CP) {
    for (var d in XV) {
      s = XV[d];
      s.realX = s.x;
      s.realY = s.y;
      if (s.lastVisualX) {
        s.x = s.x * z + s.lastVisualX * (1 - z);
        s.y = s.y * z + s.lastVisualY * (1 - z);
      }
      s.lastVisualX = s.realX;
      s.lastVisualY = s.realY;
    }
    for (var d in Uz) {
      b = Uz[d];
      b.realX = b.x;
      b.realY = b.y;
      if (b.lastVisualX) {
        b.x = b.x * z + b.lastVisualX * (1 - z);
        b.y = b.y * z + b.lastVisualY * (1 - z);
      }
      b.lastVisualX = b.realX;
      b.lastVisualY = b.realY;
    }
  }
  for (var d in XV) {
    for (var s = XV[d], J = 0; J < s.rotors.length; J++) {
      var x = s.rotors[J];
      if (x.noRotation) {
        x.sprite.rotation = -s.rotation;
      } else if (x.speed != 0) {
        x.sprite.baseRotation -= (x.speed * l) / 1000;
        if (x.fixedRotation) {
          x.sprite.rotation = x.sprite.baseRotation;
        } else {
          x.sprite.rotation = x.sprite.baseRotation - s.rotation;
        }
      }
      if (x.visibility == 1) {
        var y = d == HV ? XV[d].moving : XV[d].sx != 0 || XV[d].sy != 0;
        x.sprite.visible = y;
        if (SV && d != HV) {
          XV[d].usernameText.visible = y;
          if (XV[d].badge) {
            XV[d].badge.visible = y;
          }
        }
      } else if (x.visibility == 2) {
        y = d == HV ? XV[d].moving : XV[d].sx != 0 || XV[d].sy != 0;
        x.sprite.visible = !y;
      }
    }
  }
  for (var d in XV) {
    XV[d].shield.position.set(XV[d].position.x, XV[d].position.y);
    XV[d].usernameText.position.set(
      XV[d].position.x,
      XV[d].position.y - kz * 1.3,
    );
    if (XV[d].badge) {
      XV[d].badge.position.set(
        XV[d].position.x -
          XV[d].usernameText.width / 2 -
          XV[d].badge.width / 2 -
          kz * 0.5,
        XV[d].usernameText.y,
      );
    }
  }
  if (XV[HV] && lz > 300) {
    XV[HV].usernameText.alpha = lz > 360 ? 0 : 1 - (lz - 300) / 60;
    if (XV[HV].badge) {
      XV[HV].badge.alpha = XV[HV].usernameText.alpha;
    }
  }
  if (hz == 1 || hz == 2) {
    (() => {
      if (lc) {
        for (var z in XV) {
          if (uV[z] == MV) {
            var V = false;
            for (var l = 0; l < Vc.length; l++) {
              if (Vc[l].playerId == z) {
                V = true;
                break;
              }
            }
            if (!V) {
              var D = new PIXI.Sprite(F.marker2);
              D.width = kz;
              D.height = (D.width / D.texture.width) * D.texture.height;
              D.anchor.set(0.5);
              D.tint = generateColor(z);
              D.playerId = z;
              p.addChild(D);
              Vc.push(D);
              var v = new PIXI.Text(nz[z] ? nz[z] : "", {
                fontFamily: "Arial",
                fontSize: Math.round(window.innerHeight / 60),
                fill: PV ? 16777215 : 0,
                align: "center",
              });
              v.anchor.set(0.5);
              v.scale.set(1 / U.scale.x);
              D.playerText = v;
              p.addChild(v);
            }
          }
        }
        for (l = 0; l < Vc.length; l++) {
          var Vc_l = Vc[l];
          var P = XV[Vc_l.playerId];
          if (P) {
            var L = U.localTransform.apply(P.position, new PIXI.Point());
            if (
              L.x < 0 ||
              L.y < 0 ||
              L.x > window.innerWidth ||
              L.y > window.innerHeight
            ) {
              var W = vc(L);
              if (W) {
                Vc_l.visible = true;
                Vc_l.playerText.visible = true;
                U.localTransform.applyInverse(
                  new PIXI.Point(W.x, W.y),
                  Vc_l.position,
                );
                Vc_l.rotation = Math.atan2(
                  L.y - window.innerHeight / 2,
                  L.x - window.innerWidth / 2,
                );
                if (W.s == 0) {
                  Vc_l.x -= Vc_l.width / 2;
                  Vc_l.playerText.x =
                    Vc_l.x - Vc_l.width / 2 - Vc_l.playerText.width / 2;
                  Vc_l.playerText.y =
                    Vc_l.y +
                    Math.sin(Vc_l.rotation + Math.PI) * Vc_l.width * 1.2;
                } else if (W.s == 1) {
                  Vc_l.y += Vc_l.height / 2;
                  Vc_l.playerText.x =
                    Vc_l.x +
                    Math.cos(Vc_l.rotation + Math.PI) * Vc_l.height * 1.2;
                  Vc_l.playerText.y =
                    Vc_l.y + Vc_l.height + Vc_l.playerText.height / 2;
                } else if (W.s == 2) {
                  Vc_l.x += Vc_l.width / 2;
                  Vc_l.playerText.x =
                    Vc_l.x + Vc_l.width / 2 + Vc_l.playerText.width / 2;
                  Vc_l.playerText.y =
                    Vc_l.y +
                    Math.sin(Vc_l.rotation + Math.PI) * Vc_l.width * 1.2;
                } else {
                  Vc_l.y -= Vc_l.height / 2;
                  Vc_l.playerText.x =
                    Vc_l.x +
                    Math.cos(Vc_l.rotation + Math.PI) * Vc_l.height * 1.2;
                  Vc_l.playerText.y =
                    Vc_l.y - Vc_l.height - Vc_l.playerText.height / 2;
                }
              }
            } else {
              Vc_l.visible = false;
              Vc_l.playerText.visible = false;
            }
          } else {
            p.removeChild(Vc[l].playerText);
            p.removeChild(Vc[l]);
            Vc.splice(l, 1);
            l--;
          }
        }
      }
    })();
  }
  h.render(U);
  h.render(S, undefined, false);
  if (CP) {
    for (var d in XV) {
      s = XV[d];
      s.x = s.realX;
      s.y = s.realY;
    }
    for (var d in Uz) {
      var b;
      b = Uz[d];
      b.x = b.realX;
      b.y = b.realY;
    }
  }
  if (Fl || cV) {
    h.render(R, undefined, false);
  }
  if (eD) {
    h.render(eD, undefined, false);
  }
  if (e > 0 && !n && new Date().getTime() - oD > 1000) {
    tP = true;
    document.getElementById("internet-issue").style.display = "block";
  } else if (tP) {
    document.getElementById("internet-issue").style.display = "none";
    tP = false;
  }
}
var googleCredentials;
var facebookCredentials;
var FP;
var KP;
var nP = 60;
var fP = 0;
var TP = false;
function $P(z, V) {
  document.getElementById("fps").textContent =
    "server: " +
    serverUri +
    " fps: " +
    Math.round(z) +
    " ping: " +
    Math.round(L);
  if (V) {
    console.log("panic: simulation is too late, dropping updates");
    MainLoop.resetFrameDelta();
    if (!isMapEditor) {
      lz = Vz;
    }
  }
  if (lz > nP) {
    nP += ++fP < 10 ? 600 : 3600;
    Math.round(z);
    Math.round(L);
  }
  TP = z < 30;
}
function QP(z) {
  var V = z.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  var l = decodeURIComponent(
    window
      .atob(V)
      .split("")
      .map((z) => {
        return "%" + ("00" + z.charCodeAt(0).toString(16)).slice(-2);
      })
      .join(""),
  );
  return JSON.parse(l);
}
function dP(z) {
  return (
    !z.endsWith("@gmail.com") &&
    !z.endsWith("@googlemail.com") &&
    !z.endsWith("@icloud.com") &&
    !z.endsWith("@hotmail.com") &&
    !z.endsWith("@yahoo.com") &&
    !z.endsWith("@outlook.com")
  );
}
function sP(z, V) {
  googleLoggedIn = true;
  googleCredentials = z;
  FP = V.picture;
  KP = V.email;
  yP();
  if (dP(KP)) {
    document.getElementById("account-warning").style.display = "block";
  }
}
function JP() {
  opcode = null;
  if (typeof Storage != "undefined") {
    try {
      localStorage.removeItem("sessionId");
    } catch (z) {
      console.log(z);
    }
  }
}
function RP() {
  var z = new XMLHttpRequest();
  z.onreadystatechange = () => {
    if (z.readyState == 4 && z.status == 200) {
      if (z.responseText.indexOf("ERROR") != -1) {
        console.error("loginOnServer returned ERROR");
        bP();
      } else {
        var V = z.responseText.split("\n");
        opcode = V[0];
        var [, v] = V;
        uP = V[2].split(" ").map(Number);
        V[3];
        EP = new Number(V[4]);
        if (V.length >= 6 && (_P = new Number(V[5]) > 0)) {
          if (document.getElementById("curse-promo")) {
            document.getElementById("curse-promo").style.display = "none";
          }
          if (document.getElementById("banner-on-homepage")) {
            document.getElementById("banner-on-homepage").style.display =
              "none";
          }
        }
        if (V.length >= 7) {
          iP = parseInt(V[6]);
        }
        if (typeof Storage != "undefined") {
          try {
            localStorage.setItem("sessionId", opcode);
          } catch (z) {
            console.log(z);
          }
        }
        if (F) {
          showSkins(true);
        }
        if (window.location.search == "?tourney-mgr") {
          kL();
        } else if (window.location.search.indexOf("?tourney-join") == 0) {
          (() => {
            var z = document.getElementById("username").value.substring(0, 14);
            if (
              (z = window.prompt(
                "Please enter your tournament username. Warning: this can't be changed afterwards: ",
                z,
              ))
            ) {
              var V = new XMLHttpRequest();
              V.onreadystatechange = () => {
                if (V.readyState == 4 && V.status == 200) {
                  if (V.responseText.indexOf("ERROR") != -1) {
                    alert(V.responseText.replace("ERROR\n", ""));
                  } else {
                    kL();
                  }
                } else if (V.readyState == 4 && V.status != 200) {
                  V.onerror(V.status);
                }
              };
              V.onerror = (z) => {
                xD(
                  new Date().toLocaleTimeString() + " - Error joining team",
                  "error",
                );
              };
              var D = window.location.search.replace("?tourney-join&c=", "");
              V.open(
                "GET",
                deflyServer +
                  "/tourney/useInviteCode?s=" +
                  (opcode || "") +
                  "&c=" +
                  encodeURIComponent(D) +
                  "&n=" +
                  encodeURIComponent(z),
                true,
              );
              V.send(null);
            }
          })();
        }
        if (v && D !== undefined && D != opcode) {
          xD(
            "Attention: your account was connected after you joined, your game won't be recorded and you won't earn coins",
            "error",
          );
        }
        Qc();
      }
    } else if (z.readyState == 4 && z.status != 200) {
      z.onerror(z.status);
    }
  };
  z.onerror = (z) => {
    bP();
    xD(
      new Date().toLocaleTimeString() + " - Error at login on server",
      "error",
    );
    console.error("loginOnServer error");
  };
  z.open(
    "POST",
    deflyServer +
      "/login?s=" +
      (opcode || "") +
      (googleLoggedIn ? "&a=1" : "") +
      (!googleLoggedIn && facebookLoggedIn ? "&a=2" : "") +
      "&app=" +
      (document.getElementById("privacy-policy-checkbox").checked ? 1 : 0) +
      "&ecs=" +
      (document.getElementById("emailing-consent-checkbox").checked ? 1 : 0) +
      "&ect=" +
      encodeURIComponent(
        document.getElementById("emailing-consent-text").innerHTML,
      ),
    true,
  );
  if (googleLoggedIn) {
    z.send(googleCredentials);
  } else if (facebookLoggedIn) {
    z.send(facebookCredentials);
  } else {
    z.send(null);
  }
}
function yP() {
  document.getElementById("login-popup").style.display = "none";
  document.getElementById("unconnected-block").style.display = "none";
  document.getElementById("connected-block").style.display = "block";
  document.getElementById("profile-picture").src = FP;
  document.getElementById("respawn-not-connected").style.display = "none";
  document.getElementById("respawn-not-connected-gm2").style.display = "none";
  document.getElementById("respawn-not-connected-gm4").style.display = "none";
  RP();
}
function bP() {
  document.getElementById("connected-block").style.display = "none";
  document.getElementById("unconnected-block").style.display = "block";
  changeSkin(1);
  changeColor(0);
  return false;
}
function HP(z) {
  return (
    "rgb(" +
    [((z >>>= 0) & 16711680) >>> 16, (z & 65280) >>> 8, z & 255].join(",") +
    ")"
  );
}
var skinPreviews = [];
var uP = [];
var EP = 0;
var _P = false;
var iP = 0;
var IP = -1;
function AP(z) {
  for (var V = 0; V < skinCategoriesImport_categories.length; V++) {
    if (skinCategoriesImport_categories[V].list.indexOf(z) !== -1) {
      return V;
    }
  }
  return -1;
}
function NP(z) {
  document.getElementById("skin-tab-" + IP).className = "skin-tab";
  document.getElementById("skin-tab-" + z).className = "skin-tab selected";
  IP = z;
  showSkins(true);
}
function zL(z, V, l) {
  var D = document.createElement("div");
  D.setAttribute("id", "skin-tab-" + z);
  D.className = "skin-tab" + (l ? " selected" : "");
  D.innerHTML = V;
  D.addEventListener("click", () => {
    NP(z);
  });
  return D;
}
function showSkins(z) {
  if (z) {
    document.getElementById("skin-homepage-canvas").innerHTML = "";
    document.getElementById("skin-popup-canvas").innerHTML = "";
    document.getElementById("skin-list").innerHTML = "";
  }
  cl[-1] = colors1[selectedColor >= 0 ? selectedColor : 0];
  cachedSkins[-1] = selectedSkin;
  const V = htmlSkinPreview(-1, 150, true);
  document.getElementById("skin-homepage-canvas").appendChild(V);
  const l = htmlSkinPreview(-1, 100);
  document.getElementById("skin-popup-canvas").appendChild(l);
  skinPreviews = [V, l];
  const D = document.getElementById("skin-tabs");
  while (D.firstChild) {
    D.removeChild(D.firstChild);
  }
  D.appendChild(zL(-1, "All", IP == -1));
  for (let v = 0; v < skinCategoriesImport_categories.length; v++) {
    D.appendChild(zL(v, skinCategoriesImport_categories[v].name, IP == v));
  }
  var allSkins = [
    // skinCategories.find((i) => i.name === "Helicopter").list,
    // skinCategories.find((i) => i.name === "Holidays").list,
    // skinCategories.find((i) => i.name === "Drone").list,
    // skinCategories.find((i) => i.name === "Gyrocopter").list,
    // skinCategories.find((i) => i.name === "UFO").list,
    // skinCategories.find((i) => i.name === "Space").list,
    // skinCategories.find((i) => i.name === "Jet").list,
    // skinCategories.find((i) => i.name === "Beast").list,
    // skinCategories.find((i) => i.name === "Blades").list,
    // skinCategories.find((i) => i.name === "Mythical").list,
    // skinCategories.find((i) => i.name === "Insects").list,
    // skinCategories.find((i) => i.name === "Astrorace.io").list,
    // skinCategories.find((i) => i.name === "Crystals").list,
    skinCategoriesImport.single,
    skinCategoriesImport_categories.find((i) => {
      return i.name === "Harp";
    }).list,
  ].flat();
  if (IP != -1) {
    allSkins = skinCategoriesImport_categories[IP].list;
  }
  for (let v = 0; v < allSkins.length; v++) {
    const allSkins_v = allSkins[v];
    let t;
    if (DD[allSkins_v]) {
      cl[-1] = colors1[selectedColor >= 0 ? selectedColor : 0];
      cachedSkins[-1] = allSkins_v;
      t = htmlSkinPreview(-1, 64);
    } else {
      t = document.createElement("div");
      t.innerHTML = "?";
      t.style.width = "64px";
      t.style.height = "64px";
      t.style.position = "relative";
      t.style.display = "inline-block";
      t.style.lineHeight = "64px";
      t.style.fontSize = "3vh";
    }
    const j = document.createElement("div");
    j.className = "card";
    j.style.cursor = "pointer";
    j.appendChild(t);
    document.getElementById("skin-list").appendChild(j);
    skinPreviews.push(t);
    j.addEventListener(
      "click",
      ((z) => {
        return () => {
          changeSkin(z);
        };
      })(allSkins_v),
    );
  }
  if (!z) {
    for (let v = 0; v < colors1.length; v++) {
      const Y = document.createElement("div");
      Y.style.backgroundColor = HP(colors1[v]);
      Y.style.width = "32px";
      Y.style.height = "32px";
      Y.style.display = "inline-block";
      Y.style.cursor = "pointer";
      Y.style.marginLeft = "2px";
      Y.addEventListener(
        "click",
        ((z) => {
          return () => {
            return changeColor(z);
          };
        })(v),
      );
      document.getElementById("color-list").appendChild(Y);
    }
  }
}
function changeSkin(z) {
  selectedSkin = z;
  for (var l = 0; l < 2; l++) {
    cachedSkins[-1] = z;
    var skinPreviews_l = skinPreviews[l];
    var v = htmlSkinPreview(
      -1,
      skinPreviews_l.offsetWidth,
      Boolean(skinPreviews_l.querySelector("input")),
    );
    if (skinPreviews_l.parentNode !== null) {
      skinPreviews_l.parentNode.replaceChild(v, skinPreviews_l);
      skinPreviews[l] = v;
    }
  }
  localStorage.setItem("playerSkin", selectedSkin);
}
function changeColor(z) {
  selectedColor = z;
  for (var l = 0; l < skinPreviews.length; l++) {
    if (skinPreviews[l].skinId) {
      cl[-1] = colors1[selectedColor >= 0 ? selectedColor : 0];
      cachedSkins[-1] = skinPreviews[l].skinId;
      var skinPreviews_l = skinPreviews[l];
      var v = htmlSkinPreview(
        -1,
        skinPreviews_l.offsetWidth,
        Boolean(skinPreviews_l.querySelector("input")),
      );
      skinPreviews_l.parentNode.replaceChild(v, skinPreviews_l);
      skinPreviews[l] = v;
    }
  }
  localStorage.setItem("playerSkinColor", selectedColor);
}
var vL;
var cL;
var skinId = 999;
var LL = {};
function WL(z) {
  var V = new FileReader();
  V.onload = () => {
    var l =
      "data:image/png;base64," +
      btoa(String.fromCharCode.apply(null, new Uint8Array(V.result)));
    LL[z.name] = l;
    F[z.name] = PIXI.Texture.fromImage(l);
    localStorage.setItem("skinEditorImages", JSON.stringify(LL));
    mL();
  };
  V.readAsArrayBuffer(z);
}
function gL() {
  delete XV[-2];
  cachedSkins[-2] = skinId;
  gD(-2);
  cL.stage.removeChildren();
  cL.stage.addChild(XV[-2]);
  if (document.getElementById("show-collision-circle").checked) {
    var z = new PIXI.Graphics();
    z.lineStyle(1, 16711680);
    z.drawCircle(0, 0, (kz / GV) * QV);
    XV[-2].addChild(z);
  }
  cL.stage.setTransform(
    cL.width / 2 / cL.resolution,
    cL.height / 2 / cL.resolution,
    1 / DD[skinId].size,
    1 / DD[skinId].size,
    0,
    0,
    0,
    0,
    0,
  );
  localStorage.setItem("skinEditorSkinModel", JSON.stringify(DD[skinId]));
}
function qL(z, V) {
  var l = '<option name=""></option>';
  for (var D in LL) {
    l +=
      "<option " +
      (z.img == D ? "selected " : "") +
      'name="' +
      D +
      '">' +
      D +
      "</option>";
  }
  var v = document.createElement("div");
  var c = document.createElement("span");
  c.innerHTML = "Rotor: ";
  var P = document.createElement("select");
  P.innerHTML = l;
  var L = document.createElement("span");
  L.innerHTML = " X: ";
  var W = document.createElement("input");
  W.setAttribute("type", "number");
  W.setAttribute("step", "0.1");
  W.setAttribute("value", z.x);
  var g = document.createElement("span");
  g.innerHTML = " Y: ";
  var q = document.createElement("input");
  q.setAttribute("type", "number");
  q.setAttribute("step", "0.1");
  q.setAttribute("value", z.y);
  var m = document.createElement("span");
  m.innerHTML = " RPS: ";
  var h = document.createElement("input");
  h.setAttribute("type", "number");
  h.setAttribute("step", "0.1");
  h.setAttribute("value", z.speed / Math.PI / 2);
  var U = document.createElement("span");
  U.innerHTML = " Size: ";
  var t = document.createElement("input");
  t.setAttribute("type", "number");
  t.setAttribute("step", "0.1");
  t.setAttribute("value", z.size);
  var j = document.createElement("span");
  j.innerHTML = " Layer: ";
  var a = document.createElement("input");
  a.setAttribute("type", "number");
  a.setAttribute("value", z.layer);
  var B = document.createElement("span");
  B.innerHTML = " Visibility: ";
  var C = document.createElement("input");
  C.setAttribute("type", "number");
  C.setAttribute(
    "title",
    "0=always\n1=only when moving\n2=only when standing still",
  );
  C.setAttribute("value", z.visibility);
  var p = document.createElement("span");
  p.innerHTML = " FixedRot";
  var Y = document.createElement("input");
  Y.setAttribute("type", "checkbox");
  Y.setAttribute("title", "on = rotation is not cumulative with copter hull");
  if (z.fixedRotation) {
    Y.setAttribute("checked", "");
  }
  var o = document.createElement("span");
  o.innerHTML = " NoRot";
  var Z = document.createElement("input");
  Z.setAttribute("type", "checkbox");
  Z.setAttribute(
    "title",
    "on = the rotor does not rotate and has fixed direction independent from copter direction",
  );
  if (z.noRotation) {
    Z.setAttribute("checked", "");
  }
  var F = document.createElement("span");
  F.innerHTML = " Tinted";
  var K = document.createElement("input");
  K.setAttribute("type", "checkbox");
  K.setAttribute("title", "on = rotor is tinted with player color");
  if (z.tinted) {
    K.setAttribute("checked", "");
  }
  var n = document.createElement("button");
  function f() {
    z.img = P.value;
    z.x = parseFloat(W.value);
    z.y = parseFloat(q.value);
    z.speed = parseFloat(h.value) * Math.PI * 2;
    z.size = parseFloat(t.value);
    z.layer = Math.max(0, a.value);
    z.visibility = C.value;
    z.fixedRotation = Y.checked;
    z.noRotation = Z.checked;
    z.tinted = K.checked;
    gL();
  }
  n.className = "button";
  n.innerHTML = "remove";
  v.appendChild(c);
  v.appendChild(P);
  v.appendChild(L);
  v.appendChild(W);
  v.appendChild(g);
  v.appendChild(q);
  v.appendChild(m);
  v.appendChild(h);
  v.appendChild(U);
  v.appendChild(t);
  v.appendChild(j);
  v.appendChild(a);
  v.appendChild(B);
  v.appendChild(C);
  v.appendChild(p);
  v.appendChild(Y);
  v.appendChild(o);
  v.appendChild(Z);
  v.appendChild(F);
  v.appendChild(K);
  v.appendChild(n);
  P.addEventListener("change", f);
  W.addEventListener("input", f);
  q.addEventListener("input", f);
  h.addEventListener("input", f);
  t.addEventListener("input", f);
  a.addEventListener("input", f);
  C.addEventListener("input", f);
  Y.addEventListener("input", f);
  Z.addEventListener("input", f);
  K.addEventListener("input", f);
  n.addEventListener("click", () => {
    DD[skinId].rotors.splice(V, 1);
    gL();
    mL();
  });
  return v;
}
function mL() {
  var z = '<option name=""></option>';
  for (var V in LL) {
    z += `<option name="${V}">${V}</option>`;
  }
  document.getElementById("skin-editor-base").innerHTML = z;
  document.getElementById("skin-editor-notint").innerHTML = z;
  document.getElementById("skin-editor-size").value = DD[skinId].size;
  for (var l = document.getElementById("skin-editor-rotors"); l.firstChild; ) {
    l.removeChild(l.firstChild);
  }
  for (var V in DD[skinId].rotors) {
    var D = qL(DD[skinId].rotors[V], V);
    l.appendChild(D);
  }
  var v = document.createElement("button");
  v.innerHTML = "Add rotor";
  v.className = "button";
  l.appendChild(v);
  v.addEventListener("click", () => {
    DD[skinId].rotors.push({
      img: "rotor1",
      x: 0,
      y: 0,
      speed: Math.PI * 4,
      size: 1,
    });
    mL();
  });
  document.getElementById("skin-editor-base").value = DD[skinId].base;
  document.getElementById("skin-editor-notint").value = DD[skinId].notint;
}
function skinEditorPreview() {
  kz = 64;
  var z = PIXI.autoDetectRenderer(128, 128, {
    antialias: true,
    transparent: false,
    resolution: zz * Ul,
  });

  // Disable default plugins
  if (z.plugins.interaction) {
    z.plugins.interaction.destroy();
    z.plugins.interaction = null;
  }
  if (z.plugins.accessibility) {
    z.plugins.accessibility.destroy();
    z.plugins.accessibility = null;
  }
  z.backgroundColor = 15921906;
  cL = z;
  var V = new PIXI.Container();
  z.stage = V;
  V.setTransform(z.width / 2 / zz, z.height / 2 / zz, 1, 1, 0, 0, 0, 0, 0);
  document.getElementById("skin-editor-canvas").appendChild(z.view);
  DD[skinId] = {
    base: "",
    notint: "",
    rotors: [],
    size: 1,
  };
  try {
    if (localStorage.getItem("skinEditorSkinModel")) {
      DD[skinId] = JSON.parse(localStorage.getItem("skinEditorSkinModel"));
    }
    if (localStorage.getItem("skinEditorImages")) {
      LL = JSON.parse(localStorage.getItem("skinEditorImages"));
      for (var l in LL) {
        F[l] = PIXI.Texture.fromImage(LL[l]);
      }
    }
  } catch (err) {}
  mL();
  cachedSkins[-2] = skinId;
  cl[-2] = colors1[selectedColor >= 0 ? selectedColor : 0];
  setTimeout(gL, 0);
  cL.stance = 1;
  vL = setInterval(() => {
    var l = XV[-2];
    for (var D = 0; D < l.rotors.length; D++) {
      var v = l.rotors[D];
      if (v.noRotation) {
        v.sprite.rotation = -l.rotation;
      } else if (v.speed !== 0) {
        v.sprite.baseRotation -= (v.speed * (1000 / 60)) / 1000;
        v.sprite.rotation = v.fixedRotation
          ? v.sprite.baseRotation
          : v.sprite.baseRotation - l.rotation;
      }
      var c = cL.stance !== 0;
      v.sprite.visible =
        v.visibility === 1 ? c : v.visibility === 2 ? !c : v.sprite.visible;
    }
    z.render(V);
  }, 1000 / 60);
  defly.closeSkinEditor = UL;
  defly.saveSkin = tL;
  defly.clearSkin = () => {
    localStorage.removeItem("skinEditorImages");
    localStorage.removeItem("skinEditorSkinModel");
    DD[skinId] = {
      base: "",
      notint: "",
      rotors: [],
      size: 1,
    };
    LL = {};
    gL();
    mL();
  };
  document.getElementById("skin-upload-input").addEventListener("change", jL);
  document
    .getElementById("skin-editor-input")
    .addEventListener("change", () => {
      let input = document.getElementById("skin-editor-input");
      for (var i = 0; i < input.files.length; i++) {
        WL(input.files[i]);
      }
    });
  document.getElementById("skin-editor-size").addEventListener("input", () => {
    DD[skinId].size = parseFloat(
      document.getElementById("skin-editor-size").value,
    );
    gL();
  });
  document.getElementById("skin-editor-base").addEventListener("change", () => {
    DD[skinId].base = document.getElementById("skin-editor-base").value;
    gL();
  });
  document
    .getElementById("skin-editor-notint")
    .addEventListener("change", () => {
      DD[skinId].notint = document.getElementById("skin-editor-notint").value;
      gL();
    });
  document
    .getElementById("show-collision-circle")
    .addEventListener("change", gL);
  document.getElementById("stance-idle").addEventListener("click", () => {
    cL.stance = 0;
    document.getElementById("stance-idle").classList.remove("back");
    document.getElementById("stance-moving").classList.add("back");
  });
  document.getElementById("stance-moving").addEventListener("click", () => {
    cL.stance = 1;
    document.getElementById("stance-idle").classList.add("back");
    document.getElementById("stance-moving").classList.remove("back");
  });
  var D = "";
  for (var l in F) {
    D += `<option name="${l}">${l}</option>`;
  }
  document.getElementById("skin-editor-game-sprites").innerHTML = D;
  document
    .getElementById("skin-editor-input2")
    .addEventListener("change", () => {
      var file = document.getElementById("skin-editor-input2").files[0];
      var reader = new FileReader();
      reader.onload = () => {
        var base64 =
          "data:image/png;base64," +
          btoa(String.fromCharCode.apply(null, new Uint8Array(reader.result)));
        var img = document.createElement("img");
        img.src = base64;
        F[document.getElementById("skin-editor-game-sprites").value] =
          PIXI.Texture.fromImage(img.src);
        document.getElementById("skin-editor-input2").value = "";
      };
      reader.readAsArrayBuffer(file);
    });
  document.getElementById("skin-editor").style.display = "block";
}
function UL() {
  clearInterval(vL);
  document.getElementById("skin-editor").style.display = "none";
  changeSkin(skinId, true);
}
function tL() {
  var z = {
    [DD[skinId].base]: LL[DD[skinId].base],
    [DD[skinId].notint]: LL[DD[skinId].notint],
  };
  for (var V in DD[skinId].rotors) {
    z[DD[skinId].rotors[V].img] = LL[DD[skinId].rotors[V].img];
  }
  var l = new Blob(
    [
      JSON.stringify({
        spec: DD[skinId],
        images: z,
      }),
    ],
    {
      type: "text/plain;charset=utf-8",
    },
  );
  saveAs(l, new Date().toISOString() + " defly.io skin.txt");
}
function jL() {
  var z = document.getElementById("skin-upload-input").files[0];
  var V = new FileReader();
  V.onload = () => {
    var z = JSON.parse(V.result);
    console.log(z);
    DD[skinId] = z.spec;
    for (var l in z.images) {
      var D = document.createElement("img");
      D.src = z.images[l];
      LL[l] = z.images[l];
      F[l] = PIXI.Texture.fromImage(D.src);
    }
    localStorage.setItem("skinEditorImages", JSON.stringify(LL));
    gL();
    mL();
    document.getElementById("skin-upload-input").value = "";
  };
  V.readAsText(z);
}
function CL(z, V, l, D) {
  switch (z) {
    case 0:
    case 3:
    case 2: {
      return Math.floor(V / 100);
    }
    case 1: {
      return Math.floor(V / 200);
    }
    case 4: {
      return D * 10;
    }
  }
}
var keys = {
  3: "Break",
  8: "Backspace",
  9: "Tab",
  12: "Clear",
  13: "Enter",
  16: "Shift",
  17: "Ctrl",
  18: "Alt",
  19: "Pause",
  20: "Caps Lock",
  21: "Hangul",
  22: "Hanja",
  27: "Escape",
  28: "Conversion",
  29: "Non-conversion",
  32: "Space",
  33: "PgUp",
  34: "PgDown",
  35: "End",
  36: "Home",
  37: "ArrowLeft",
  38: "ArrowUp",
  39: "ArrowRight",
  40: "ArrowDown",
  41: "Select",
  42: "Print",
  43: "Execute",
  44: "PrtnScreen",
  45: "Insert",
  46: "Delete",
  47: "Help",
  48: "Digit0",
  49: "Digit1",
  50: "Digit2",
  51: "Digit3",
  52: "Digit4",
  53: "Digit5",
  54: "Digit6",
  55: "Digit7",
  56: "Digit8",
  57: "Digit9",
  58: ":",
  59: "=",
  60: "<",
  61: "=",
  63: "ÃŸ",
  64: "@",
  65: "a",
  66: "b",
  67: "c",
  68: "d",
  69: "e",
  70: "f",
  71: "g",
  72: "h",
  73: "i",
  74: "j",
  75: "k",
  76: "l",
  77: "m",
  78: "n",
  79: "o",
  80: "p",
  81: "q",
  82: "r",
  83: "s",
  84: "t",
  85: "u",
  86: "v",
  87: "w",
  88: "x",
  89: "y",
  90: "z",
  91: "MetaLeft",
  92: "MetaRight",
  93: "ContextMenu",
  95: "Sleep",
  96: "Numpad0",
  97: "Numpad1",
  98: "Numpad2",
  99: "Numpad3",
  100: "Numpad4",
  101: "Numpad5",
  102: "Numpad6",
  103: "Numpad7",
  104: "Numpad8",
  105: "Numpad9",
  106: "NumpadMultiply",
  107: "NumpadAdd",
  108: "Underscore",
  109: "NumpadSubtract",
  111: "NumpadDivide",
  112: "F1",
  113: "F2",
  114: "F3",
  115: "F4",
  116: "F5",
  117: "F6",
  118: "F7",
  119: "F8",
  120: "F9",
  121: "F10",
  122: "F11",
  123: "F12",
  144: "NumLock",
  145: "ScrollLock",
  160: "^",
  161: "!",
  162: "Ø›",
  163: "#",
  164: "$",
  165: "Ã¹",
  166: "Page Backward",
  167: "Page Forward",
  168: "Refresh",
  173: "Mute",
  174: "Volume-",
  175: "Volume+",
  176: "Next",
  177: "Previous",
  178: "Stop",
  179: "Play/pause",
  180: "E-mail",
  181: "Mute",
  182: "Volume-",
  183: "Volume+",
  186: "BracketRight",
  187: "Equal",
  188: "Comma",
  189: "Minus",
  190: "Period",
  191: "Slash",
  192: "BackQuote",
  193: "?",
  194: "Numpad.",
  219: "BracketLeft",
  220: "Backslash",
  221: "BracketRight",
  222: "Quote",
  223: "`",
  224: "Cmd",
  225: "AltGr",
  226: "IntlBackslash",
};
function oL(z) {
  if (z.code) {
    return z.code.replace(/^Key/, "");
  } else if (z.keyCode) {
    if (keys[z.keyCode]) {
      return keys[z.keyCode];
    } else {
      return z.keyCode;
    }
  } else if (z.button !== undefined) {
    if (z.button == 0) {
      return "Left Click";
    } else if (z.button == 1) {
      return "Middle Click";
    } else if (z.button == 2) {
      return "Right Click";
    } else {
      return "Mouse button " + z.button;
    }
  } else {
    return "&nbsp;";
  }
}
var ZL;
var FL;
var KL;
var nL = 0;
function promptKeyboardCommand(z, V, l) {
  if (!(new Date().getTime() - nL < 500)) {
    z.innerHTML = "Press a key / click";
    z.className = "waiting";
    window.addEventListener("keydown", TL, true);
    window.addEventListener("mousedown", $L, true);
    ZL = z;
    FL = V;
    KL = l;
    customKeyboardCommands[V][l] = {};
  }
}
function TL(z) {
  if (
    z.code == "KeyB" ||
    z.code == "KeyI" ||
    z.code == "KeyL" ||
    z.code == "Enter"
  ) {
    dl("This key is reserved");
    QL({
      keyCode: 27,
    });
  } else {
    QL({
      code: z.code,
      keyCode: z.keyCode,
    });
  }
  z.preventDefault();
  z.stopPropagation();
  z.returnValue = false;
}
function $L(z) {
  QL({
    button: z.button,
  });
  z.preventDefault();
  z.stopPropagation();
  z.returnValue = false;
}
function QL(z) {
  window.removeEventListener("keydown", TL, true);
  window.removeEventListener("mousedown", $L, true);
  ZL.className = "";
  nL = new Date().getTime();
  if (z.keyCode !== undefined && z.keyCode == 27) {
    ZL.innerHTML = "&nbsp;";
  } else {
    customKeyboardCommands[FL][KL] = z;
    ZL.innerHTML = oL(z);
  }
  localStorage.setItem("keyBindings", JSON.stringify(customKeyboardCommands));
  if (e > 0) {
    xL();
  }
}
var dL = {};
var sL = {};
var JL = {};
function xL() {
  dL = {};
  sL = {};
  JL = {};
  for (var z in customKeyboardCommands) {
    for (var V = 0; V < customKeyboardCommands[z].length; V++) {
      var l = customKeyboardCommands[z][V];
      if (l) {
        if (l.code !== undefined) {
          dL[l.code] = z;
        }
        if (l.keyCode !== undefined) {
          sL[l.keyCode] = z;
        }
        if (l.button !== undefined) {
          JL[l.button] = z;
        }
      }
    }
  }
}
var isMapEditor = false;
var RL = 1;
var yL = [];
var bL = [];
function XL(z, V, l) {
  if (!yL[z]) {
    yL[z] = new PIXI.Sprite(F["capture-blue-" + (z == 0 ? "A" : "B")]);
    yL[z].width = 12;
    yL[z].height = 12;
    yL[z].anchor.set(0.5);
    a.addChild(yL[z]);
  }
  yL[z].position.set(V, l);
}
function HL(z, V, l, D) {
  function v(z, V, l) {
    z.removeChildren();
    for (var D = 0; D < 16; D++) {
      var v = new PIXI.Text(D + 1, {
        fontSize: 24,
        fill: V,
        align: "center",
      });
      v.scale.set(1 / 24, 1 / 24);
      v.anchor.set(0.5, 0.5);
      v.position.x = l >= 2 ? (D % 4) * 3 : (Math.floor(D / 4) % 4) * 3;
      v.position.y = l >= 2 ? (Math.floor(D / 4) % 4) * 3 : (D % 4) * 3;
      if (l == 1) {
        v.position.x = 9 - v.position.x;
      }
      if (l == 3) {
        v.position.y = 9 - v.position.y;
      }
      z.addChild(v);
    }
    var c = new PIXI.Sprite(F.marker);
    c.anchor.set(0.5, 0.5);
    c.position.set(4.5, 4.5);
    c.rotation =
      l == 0 ? Math.PI : l == 1 ? 0 : l == 2 ? -Math.PI / 2 : Math.PI / 2;
    c.scale.set(0.25 / 24, 0.25 / 24);
    c.tint = V;
    z.addChild(c);
  }
  if (bL[z]) {
    if (bL[z].position.x == V && bL[z].position.y == l) {
      bL[z].spawnDirection = (bL[z].spawnDirection + 1) % 4;
      v(bL[z], defuseColors[z], bL[z].spawnDirection);
    }
  } else {
    bL[z] = new PIXI.Graphics();
    bL[z].beginFill(defuseColors[z], 0.5);
    bL[z].drawRect(0, 0, 9, 9);
    a.addChild(bL[z]);
    bL[z].spawnDirection = D === undefined ? 0 : D;
    v(bL[z], defuseColors[z], bL[z].spawnDirection);
  }
  bL[z].position.set(V, l);
}
function rL(z, V, l) {
  var D = z.dst2(V);
  if (D == 0) {
    return z;
  }
  var v = ((l.x - z.x) * (V.x - z.x) + (l.y - z.y) * (V.y - z.y)) / D;
  if (v < 0) {
    return z;
  } else if (v > 1) {
    return V;
  } else {
    return new PIXI.Point(z.x + v * (V.x - z.x), z.y + v * (V.y - z.y));
  }
}
function ML(z, V) {
  if (z.dot1 == V) {
    return z.rotation;
  } else if (z.rotation > 0) {
    return z.rotation - Math.PI;
  } else {
    return z.rotation + Math.PI;
  }
}
function uL(z) {
  var V = [];
  for (var l in yV) {
    if (yV[l].dot1 == z || yV[l].dot2 == z) {
      V.push(yV[l]);
    }
  }
  V.sort((V, l) => {
    var D = ec(ML(V, z));
    return ec(ML(l, z)) - D;
  });
  return V;
}
function EL(z, V) {
  for (var l = uL(z), D = 0; D < l.length; D++) {
    if (l[D].dot1 == V || l[D].dot2 == V) {
      return true;
    }
  }
  return false;
}
function _L(z, V, l = []) {
  var D = [];
  for (var v = 0; v < z.length; v++) {
    var z_v = z[v];
    var P = z[(v + 1) % z.length];
    if (V !== undefined) {
      var V_v = V[v];
    } else {
      for (var W in yV) {
        if (
          (yV[W].dot1 == z_v && yV[W].dot2 == P) ||
          (yV[W].dot1 == P && yV[W].dot2 == z_v)
        ) {
          L = yV[W];
          break;
        }
      }
    }
    D[v] = ML(L, z_v);
    l[v] = L.dot1 == z_v;
  }
  var g = 0;
  var q = 0;
  for (v = 0; v < D.length; v++) {
    g += ec(ec(D[v]) - ec(D[(v + 1) % D.length] + Math.PI));
    q += ec(ec(D[(v + 1) % D.length]) - ec(D[v] + Math.PI));
  }
  return g > q;
}
function iL(z) {
  var V = [];
  var l = null;
  for (var D = 0; D < z.length; D++) {
    var z_D = z[D];
    if (l) {
      for (var c in yV) {
        if (
          (yV[c].dot1 == z_D && yV[c].dot2 == l) ||
          (yV[c].dot2 == z_D && yV[c].dot1 == l)
        ) {
          V.push(yV[c]);
          break;
        }
      }
    }
    l = z_D;
  }
  for (var c in yV) {
    if (
      (yV[c].dot1 == z[0] && yV[c].dot2 == l) ||
      (yV[c].dot2 == z[0] && yV[c].dot1 == l)
    ) {
      V.push(yV[c]);
      break;
    }
  }
  var P = [];
  var L = _L(z, V, P);
  var W = new DataView(new ArrayBuffer(15 + z.length * 5));
  W.setInt32(1, RL++);
  W.setInt32(5, z[0].owner);
  W.setFloat32(9, 0);
  W.setInt16(13, z.length);
  for (D = 0; D < V.length; D++) {
    var V_D = V[D];
    W.setInt32(15 + D * 5, V_D.lineId);
    W.setUint8(15 + D * 5 + 4, (L && P[D]) || (!L && !P[D]) ? 0 : 1);
  }
  updateZones(W, false);
}
function getMap() {
  var z = "MAP_WIDTH " + Oz + "\nMAP_HEIGHT " + ez + "\n";
  if (tV) {
    z +=
      "KOTH " +
      kothCoordinates.x1 +
      " " +
      kothCoordinates.y1 +
      " " +
      kothCoordinates.x2 +
      " " +
      kothCoordinates.y2 +
      "\n";
  }
  for (var V = 0; V < yL.length; V++) {
    if (yL[V]) {
      z += "t " + V + " " + yL[V].x + " " + yL[V].y + "\n";
    }
  }
  for (V = 0; V < bL.length; V++) {
    if (bL[V]) {
      z +=
        "s " +
        V +
        " " +
        bL[V].x +
        " " +
        bL[V].y +
        " " +
        bL[V].spawnDirection +
        "\n";
    }
  }
  for (var l in RV) {
    z +=
      "d " +
      l +
      " " +
      RV[l].x +
      " " +
      RV[l].y +
      (RV[l].owner == 1 ? "" : " " + RV[l].owner) +
      "\n";
  }
  for (var l in yV) {
    z += "l " + yV[l].dot1.dotId + " " + yV[l].dot2.dotId + "\n";
  }
  for (var l in bV) {
    z += "z";
    var D = bV[l].linePath;
    var v = D[D.length - 1];
    for (V = 0; V < D.length; V++) {
      var D_V = D[V];
      z +=
        " " +
        (D_V.dot1 == v.dot1 || D_V.dot1 == v.dot2 ? D_V.dot1 : D_V.dot2).dotId;
      v = D_V;
    }
    z += "\n";
  }
  return z;
}
function wL() {
  var z;
  var V;
  isMapEditor = true;
  xL();
  AV.splice(0, 0, 5066061);
  colorNamesNew.splice(0, 0, "Walls");
  Oz = 210;
  ez = 120;
  kz = 1;
  Iz = 0.6;
  Az = 0.3;
  QV = 0.6763066483560869;
  dV = 0.6;
  fV = 7;
  TV = 96;
  $V = 48;
  (kz *= GV) * 2;
  lengthOfLine = 1000;
  Nz = 70;
  zV = 40;
  MV = 1;
  F["tower-kh"] = PIXI.Texture.fromImage("img/tower-kh.png");
  K = {
    shooting: false,
    moving: false,
    aimDirection: 0,
    moveDirection: 0,
  };
  (z = document.createElement("div")).setAttribute("id", "defuse-editor-help");
  z.innerHTML = `<div style="text-align:center"><div id="defuse-help-hide" class="button" onclick="$(\'#defuse-help-content\').toggle();$(\'#defuse-help-hide\').toggle();$(\'#defuse-help-show\').toggle();">Hide menu</div><div style="display:none" id="defuse-help-show" class="button" onclick="$(\'#defuse-help-content\').toggle();$(\'#defuse-help-hide\').toggle();$(\'#defuse-help-show\').toggle();">Show menu</div></div><div id="defuse-help-content"><div onclick="defly.editor.downloadMap();" class="button">Download the map file</div><div onclick="defly.editor.loadMap();" class="button">Load a map file</div><div onclick="defly.editor.uploadMap();" id="upload-button" class="button">Upload map to server</div><div onclick="defly.editor.mapDim();" class="button">Change map dimensions</div><div onclick="defly.editor.mapShape();" class="button">Switch map shape</div><div onclick="defly.editor.kothBounds();" class="button">Edit KOTH Bounds</div><div style="margin-top:16px;">Key bindings:</div><ul><li> WASD: move</li><li>Right-Click/space: build a tower</li><li>Left-Click: remove tower/cancel wall</li><li>+/- and mouse wheel: zoom</li><li>=: Reset zoom</li><li>F: color grey enclosed area (grey areas appear on the minimap)</li><li>G: snap cursor to grid</li><li>X: view/hide helicopter</li><li>Y: (DEFUSE) place bomb spot A</li><li>U: (DEFUSE) place bomb spot B</li><li>R: (DEFUSE) place blue spawn area / rotate blue spawn</li><li>T: (DEFUSE) place red spawn area / rotate red spawn</li><li>N: Change Team Color</li><li>B: Load background image trace</li></ul></div>`;
  if (localStorage.getItem("admin") !== null) {
    requestAnimationFrame(() => {
      document.getElementById("upload-button").style.display = "block";
    });
  }
  document.body.appendChild(z);
  (z = document.createElement("div")).setAttribute(
    "id",
    "defuse-editor-position",
  );
  document.body.appendChild(z);
  MainLoop.start();
  document.getElementById("homepage").style.display = "none";
  h.view.style.display = "block";
  hz = 2;
  uV[(HV = 1)] = 1;
  gD(HV);
  XV[HV].visible = false;
  XV[HV].position.set(Oz / 2, ez / 2);
  (playerLine = new PIXI.Sprite(F["wall-line"])).anchor.set(0.5);
  playerLine.height = dV;
  playerLine.alpha = 0.2;
  playerLine.tint = generateColor(HV);
  playerLine.visible = false;
  B.addChild(playerLine);
  (wz = new PIXI.Sprite(F.dot1)).anchor.set(0.5);
  wz.width = Iz * 2;
  wz.height = Iz * 2;
  wz.alpha = 0.2;
  wz.tint = generateColor(HV);
  a.addChild(wz);
  Bz = [128, 8, 8, 8, 2048, 8, 8];
  kc();
  window.addEventListener(
    "wheel",
    (z) => {
      if (z.deltaY < 0) {
        Nz /= 1.1;
        zV /= 1.1;
        fV /= 1.1;
        TV /= 1.1;
        $V /= 1.1;
        kc();
      }
      if (z.deltaY > 0) {
        Nz *= 1.1;
        zV *= 1.1;
        fV *= 1.1;
        TV *= 1.1;
        $V *= 1.1;
        kc();
      }
    },
    true,
  );
  var l = new PIXI.Container();
  U.addChildAt(l, 0);
  window.addEventListener(
    "keydown",
    (z) => {
      if (z.key == "+") {
        Nz /= 1.1;
        zV /= 1.1;
        fV /= 1.1;
        TV /= 1.1;
        $V /= 1.1;
        kc();
      } else if (z.key == "-") {
        Nz *= 1.1;
        zV *= 1.1;
        fV *= 1.1;
        TV *= 1.1;
        $V *= 1.1;
        kc();
      } else if (z.key == "=") {
        Nz = 70;
        zV = 40;
        fV = 7;
        TV = 96;
        $V = 48;
        kc();
      } else if (z.key == "g") {
        tz = !tz;
      } else if (z.key == "x") {
        XV[HV].visible = !XV[HV].visible;
      } else if (z.key == "n") {
        var D = window.prompt("Team ID? 1=grey, 2 = blue, etc up to 13", MV);
        if (D) {
          MV = D;
          playerLine.tint = generateColorWithTeams(MV);
          wz.tint = generateColorWithTeams(MV);
          ownPlayer = null;
        }
      } else if (z.key == "b") {
        (o = document.createElement("input")).setAttribute("type", "file");
        o.setAttribute("accept", "image/*");
        o.addEventListener("change", () => {
          var z = new FileReader();
          z.onload = () => {
            var z_result = z.result;
            var v = new Image();
            v.onload = () => {
              var z = new PIXI.Texture(new PIXI.BaseTexture(v));
              (V = new PIXI.Sprite(z)).anchor.set(0.5, 0.5);
              V.width = Oz;
              V.height = (Oz / z.width) * z.height;
              if (V.height > ez) {
                V.height = ez;
                V.width = (ez / z.height) * z.width;
              }
              V.x = Oz / 2;
              V.y = ez / 2;
              l.removeChildren();
              l.addChild(V);
            };
            v.src = z_result;
          };
          z.readAsDataURL(o.files[0]);
        });
        setTimeout(() => {
          o.click();
        }, 200);
      } else if (z.key == "y") {
        XL(
          0,
          snapToGrid((v = getLocationWithBuildDistance()).x),
          snapToGrid(v.y),
        );
      } else if (z.key == "u") {
        XL(
          1,
          snapToGrid((v = getLocationWithBuildDistance()).x),
          snapToGrid(v.y),
        );
      } else if (z.key == "r") {
        HL(
          1,
          snapToGrid((v = getLocationWithBuildDistance()).x) - 4.5,
          snapToGrid(v.y) - 4.5,
        );
      } else if (z.key == "t") {
        HL(
          2,
          snapToGrid((v = getLocationWithBuildDistance()).x) - 4.5,
          snapToGrid(v.y) - 4.5,
        );
      } else if (z.key == "f") {
        var v = getLocationWithBuildDistance();
        var c = null;
        var Number_MAX_VALUE = Number.MAX_VALUE;
        for (var L in yV) {
          var W = rL((m = yV[L]).dot1.position, m.dot2.position, v).dst2(v);
          if (W < Number_MAX_VALUE) {
            Number_MAX_VALUE = W;
            c = m;
          }
        }
        if (c) {
          var g;
          var q = vP(v, c.dot1.position, c.dot2.position) >= 0;
          if (q && c.leftZoneId > 0) {
            (g = new DataView(new ArrayBuffer(5))).setInt32(1, c.leftZoneId);
            _v(g);
            return;
          }
          if (!q && c.rightZoneId > 0) {
            (g = new DataView(new ArrayBuffer(5))).setInt32(1, c.rightZoneId);
            _v(g);
            return;
          }
          for (
            var m, h = [(m = c).dot1], U = m, t = m.dot1, j = m.dot2, a = false;
            j != t;

          ) {
            if (j != t) {
              var B = h.indexOf(j);
              if (B != -1) {
                while (h.length > B) {
                  h.splice(B, 1);
                }
              }
              var C = uL(j);
              var p = C.indexOf(U);
              if (p === -1) {
                console.error("currentLine not found");
                return;
              }
              if (q) {
                var Y = C[(p - 1 + C.length) % C.length];
              } else {
                Y = C[(p + 1) % C.length];
              }
              h.push(j);
              U = Y;
              if ((j = Y.dot1 == j ? Y.dot2 : Y.dot1) == t) {
                if (q == _L(h)) {
                  a = true;
                  break;
                }
              }
            }
          }
          if (j == t && h.length > 2 && a) {
            iL(h);
          }
        }
      }
      var o;
    },
    true,
  );
  window.defly.editor = {
    downloadMap: () => {
      const mapString = getMap();
      var skinBlob = new Blob([mapString], {
        type: "text/plain;charset=utf-8",
      });
      saveAs(skinBlob, new Date().toISOString() + " defly.io map.txt");
    },
    loadMap: () => {
      var z = document.createElement("input");
      z.setAttribute("type", "file");
      z.setAttribute("accept", ".txt");
      z.addEventListener("change", () => {
        var V = new FileReader();
        V.onload = () => {
          // Split file content by line
          var l = V.result.split(/\r?\n/);

          // Reset and prepare containers and variables
          a.removeChildren();
          B.removeChildren();
          C.removeChildren();
          B.addChild(playerLine);
          a.addChild(wz);
          RV = {};
          yV = {};
          bV = {};
          ownPlayer = null;
          wz.visible = true;
          playerLine.visible = false;
          yL = [];
          bL = [];
          RL = 1;

          // Parse each line
          for (var D = 0; D < l.length; D++) {
            var v = l[D].split(" ");
            switch (v[0]) {
              case "MAP_WIDTH": {
                Oz = parseFloat(v[1]);
                break;
              }
              case "MAP_HEIGHT": {
                ez = parseFloat(v[1]);
                if (iV === 1) {
                  if (ez > (Math.sqrt(3) * Oz) / 2) {
                    Oz = (ez / Math.sqrt(3)) * 2;
                  } else if (Oz > (ez / Math.sqrt(3)) * 2) {
                    ez = (Math.sqrt(3) * Oz) / 2;
                  }
                } else if (iV === 2) {
                  if (Oz >= ez) {
                    ez = Oz;
                  } else {
                    Oz = ez;
                  }
                }
                jD();
                break;
              }
              case "KOTH": {
                kothCoordinates = {
                  x1: parseFloat(v[1]),
                  y1: parseFloat(v[2]),
                  x2: parseFloat(v[3]),
                  y2: parseFloat(v[4]),
                };
                tV = true;
                break;
              }
              case "t": {
                XL(
                  parseInt(v[1]),
                  parseFloat(v[2]),
                  parseFloat(v[3]),
                  v.length >= 5 && parseInt(v[4]),
                );
                break;
              }
              case "s": {
                HL(
                  parseInt(v[1]),
                  parseFloat(v[2]),
                  parseFloat(v[3]),
                  v.length >= 5 ? parseInt(v[4]) : 0,
                );
                break;
              }
              case "d": {
                // Create a DataView for dot info
                var c = new DataView(new ArrayBuffer(27));
                c.setInt32(1, parseInt(v[1]));
                c.setInt32(5, v.length >= 5 ? parseInt(v[4]) : 1);
                c.setFloat32(9, parseFloat(v[2]));
                c.setFloat32(13, parseFloat(v[3]));
                c.setUint8(17, 1);
                c.setUint8(18, 1);
                c.setFloat32(19, 0);
                c.setInt32(23, 0);
                Pv(c);
                RL = Math.max(RL, parseInt(v[1]) + 1);
                break;
              }
              case "l": {
                var P = RV[parseInt(v[1])];
                var L = RV[parseInt(v[2])];
                if (!EL(P, L)) {
                  var c = new DataView(new ArrayBuffer(25));
                  c.setInt32(1, RL++);
                  c.setInt32(5, P.owner);
                  c.setInt32(9, P.dotId);
                  c.setInt32(13, L.dotId);
                  c.setInt32(17, 0);
                  c.setInt32(21, 0);
                  gv(c);
                }
                break;
              }
              case "z": {
                var W = [];
                for (var g = 1; g < v.length; g++) {
                  var q = RV[parseInt(v[g])];
                  W.push(q);
                }
                iL(W);
                break;
              }
            }
          }
          XV[HV].position.set(Oz / 2, ez / 2);
          kc();
          xD("File loaded: " + z.files[0].name);
        };
        V.readAsText(z.files[0]);
      });
      setTimeout(() => {
        z.click();
      }, 200);
    },
    uploadMap: () => {
      const mapString = getMap();
      const authentication = localStorage.getItem("admin");
      fetch(`${SERVER_URL}/api/createMap`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${btoa(authentication)}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: mapString,
          name: new Date().toISOString() + " defly.io map.txt",
        }),
      }).then((res) => {
        if (res.ok) {
          xD("Map uploaded successfully");
        } else {
          xD("Failed to upload map");
        }
      });
    },
    mapDim: () => {
      var z = parseInt(prompt("Map Width?", Oz));
      if (z) {
        var V = parseInt(prompt("Map Height?", ez));
        if (V) {
          Oz = z;
          ez = V;
          if (XV[HV].x > Oz) {
            XV[HV].x = Oz;
          }
          if (XV[HV].y > ez) {
            XV[HV].y = ez;
          }
          kc();
        }
      }
    },
    mapShape: () => {
      if ((iV = (iV + 1) % 3) == 1) {
        ez = (Math.sqrt(3) * Oz) / 2;
      } else if (iV == 2) {
        ez = Oz;
      }
      jD();
      kc();
    },
    kothBounds: () => {
      var z = prompt(
        "Upper-left X coordinate? (empty to remove KOTH bounds)",
        kothCoordinates ? kothCoordinates.x1 : "",
      );
      if (z) {
        var V = prompt(
          "Upper-left Y coordinate?",
          kothCoordinates ? kothCoordinates.y1 : "",
        );
        var l = prompt(
          "Lower-right X coordinate?",
          kothCoordinates ? kothCoordinates.x2 : "",
        );
        var D = prompt(
          "Lower-right Y coordinate?",
          kothCoordinates ? kothCoordinates.y2 : "",
        );
        kothCoordinates = {
          x1: parseFloat(z),
          y1: parseFloat(V),
          x2: parseFloat(l),
          y2: parseFloat(D),
        };
        tV = true;
      } else {
        kothCoordinates = null;
        tV = false;
      }
      for (var v in RV) {
        var RV_v = RV[v];
        var P = RV_v.tint == 15642415;
        if (
          tV &&
          RV_v.x >= kothCoordinates.x1 &&
          RV_v.x <= kothCoordinates.x2 &&
          RV_v.y >= kothCoordinates.y1 &&
          RV_v.y <= kothCoordinates.y2
        ) {
          RV_v.texture = F["tower-kh"];
          RV_v.tint = 15642415;
        } else {
          RV_v.texture = F.dot1;
          RV_v.tint = generateColorWithTeams(RV_v.owner);
        }
        if (P ^ (RV_v.tint == 15642415)) {
          for (var L = 0; L < RV_v.lines.length; L++) {
            RV_v.lines[L].tint = RV_v.tint;
          }
        }
      }
    },
  };
}
function GL() {
  try {
    if (v) {
      document.getElementById("server-block").style.display = "block";
    }
    document.getElementById("preferred-server-block").style.display = "none";
    z = null;
    if (window.location.hash.length > 0) {
      var V = window.location.hash.replace(/^#/, "").split("-");
      if (V.length >= 2) {
        hz = parseInt(V.shift());
        il();
        z = V.join("-");
        document.getElementById("server-block").style.display = "none";
        document.getElementById("preferred-server-block").style.display =
          "block";
        document.getElementById("preferred-server").innerHTML = z;
      }
    }
  } catch (z) {
    console.error(z);
  }
}
function kL() {
  document.getElementById("homepage-loading").style.display = "block";
  document.getElementById("homepage-loaded").style.display = "none";
  var z = new XMLHttpRequest();
  z.onreadystatechange = () => {
    if (z.readyState == 4 && z.status == 200) {
      var V = z.responseText.split("\n");
      var D = document.createElement("div");
      D.className = "tourney-mgr";
      v = document.createElement("div");
      v.className = "title";
      v.innerHTML = "My Team";
      D.appendChild(v);
      var v;
      var c = false;
      for (var P = 0; P < V.length - 1; P += 3) {
        if (V[P] == iP && V[P + 2] == 1) {
          c = true;
        }
      }
      for (P = 0; P < V.length - 1; P += 3) {
        var L = document.createElement("div");
        L.className = "member";
        L.innerHTML = (V[P + 2] == 1 ? "CAPTAIN - " : "") + V[P + 1];
        if (c && V[P + 2] != 1) {
          var W = document.createElement("span");
          W.className = "button remove";
          W.innerHTML = "Remove";
          L.appendChild(W);
          W.addEventListener(
            "click",
            ((z) => {
              return () => {
                if (
                  window.confirm("Really remove this player from the team?")
                ) {
                  var V = new XMLHttpRequest();
                  V.onreadystatechange = () => {
                    if (V.readyState == 4 && V.status == 200) {
                      kL();
                    } else if (V.readyState == 4 && V.status != 200) {
                      V.onerror(V.status);
                    }
                  };
                  V.onerror = (z) => {
                    xD(
                      new Date().toLocaleTimeString() +
                        " - Error removing member",
                      "error",
                    );
                  };
                  V.open(
                    "GET",
                    deflyServer +
                      "/tourney/remove?s=" +
                      (opcode || "") +
                      "&u=" +
                      z,
                    true,
                  );
                  V.send(null);
                }
              };
            })(V[P]),
          );
        }
        D.appendChild(L);
      }
      if (c) {
        v = document.createElement("div");
        v.className = "bottom button";
        v.innerHTML = "Generate invite link";
        D.appendChild(v);
        v.addEventListener("click", () => {
          var z = new XMLHttpRequest();
          z.onreadystatechange = () => {
            if (z.readyState == 4 && z.status == 200) {
              D.removeChild(v);
              var V = document.createElement("div");
              V.className = "bottom link";
              V.innerHTML =
                "http://" +
                document.location.host +
                "?tourney-join&c=" +
                z.responseText;
              D.appendChild(V);
            } else if (z.readyState == 4 && z.status != 200) {
              z.onerror(z.status);
            }
          };
          z.onerror = (z) => {
            xD(
              new Date().toLocaleTimeString() + " - Error changing invite code",
              "error",
            );
          };
          z.open(
            "GET",
            deflyServer + "/tourney/changeInviteCode?s=" + (opcode || ""),
            true,
          );
          z.send(null);
        });
      }
      document.body.appendChild(D);
    }
  };
  z.onerror = (z) => {
    xD(
      new Date().toLocaleTimeString() + " - Error fetching team members",
      "error",
    );
  };
  z.open("GET", deflyServer + "/tourney/members?s=" + (opcode || ""), true);
  z.send(null);
}
function IL() {
  var z = "none";
  if (h && h.view) {
    document.body.removeChild(h.view);
    z = h.view.style.display;
  }
  PIXI.utils.isWebGLSupported();
  if (
    (h = PIXI.autoDetectRenderer(256, 256, {
      antialias: true,
      transparent: false,
      resolution: zz * Ul,
    })).plugins.interaction
  ) {
    h.plugins.interaction.destroy();
    h.plugins.interaction = null;
  }
  if (h.plugins.accessibility) {
    h.plugins.accessibility.destroy();
    h.plugins.accessibility = null;
  }
  h.view.addEventListener("touchstart", fc, true);
  h.view.addEventListener("touchmove", fc, true);
  h.view.addEventListener("touchend", fc, true);
  h.view.addEventListener("touchcancel", fc, true);
  h.view.addEventListener("mousedown", Jc, true);
  h.view.tabindex = 1;
  h.backgroundColor = PV ? 0 : 15923199;
  h.view.style.position = "fixed";
  h.view.style.top = 0;
  h.view.style.left = 0;
  h.autoResize = true;
  h.view.style.display = z;
  h.view.oncontextmenu = (z) => {
    z.preventDefault();
    return false;
  };
  document.body.appendChild(h.view);
  kc();
  h.view.addEventListener(
    "webglcontextlost",
    (z) => {
      console.error("WebGL context lost", z);
      z.preventDefault();
      MainLoop.stop();
      setTimeout(() => {
        if (h.view.getContext("webgl").isContextLost()) {
          console.error("Context was not restored after 1 second, recreating");
          IL();
          MainLoop.start();
        }
      }, 1000);
    },
    false,
  );
  h.view.addEventListener(
    "webglcontextrestored",
    () => {
      console.error("WebGL context restored, recreating");
      IL();
      MainLoop.start();
    },
    false,
  );
}
function AL() {
  F.dot1 = PIXI.Texture.fromImage("img/dot1s.png");
  F.debris = PIXI.Texture.fromImage("img/debrishw.png");
  F.shoot = PIXI.Texture.fromImage("img/hwbullet.png");
  F["death-blast"] = PIXI.Texture.fromImage("img/hwdeathblast.png");
  qV = true;
  document.querySelector("#homepage .logo img").src = "img/logohw5.png";
}
function onLoad() {
  try {
    var D = localStorage.getItem("quality");
    if (D) {
      al(D);
    }
  } catch (z) {
    console.error(z);
  }
  try {
    if (typeof Storage != "undefined") {
      if (localStorage.getItem("sessionId")) {
        opcode = localStorage.getItem("sessionId");
      }
      if (localStorage.getItem("keyBindings")) {
        customKeyboardCommands = JSON.parse(
          localStorage.getItem("keyBindings"),
        );
      } else if (localStorage.getItem("trackPadFriendlyMode")) {
        if (localStorage.getItem("trackPadFriendlyMode") == "1") {
          customKeyboardCommands.MUP = [
            {
              code: "KeyW",
              keyCode: 87,
            },
          ];
          customKeyboardCommands.MDOWN = [
            {
              code: "KeyS",
              keyCode: 83,
            },
          ];
          customKeyboardCommands.MLEFT = [
            {
              code: "KeyA",
              keyCode: 65,
            },
          ];
          customKeyboardCommands.MRIGHT = [
            {
              code: "KeyD",
              keyCode: 68,
            },
          ];
          customKeyboardCommands.SHOOT = [
            {
              button: 0,
            },
            {
              code: "ArrowUp",
              keyCode: 38,
            },
          ];
          customKeyboardCommands.TLEFT = [
            {
              code: "ArrowLeft",
              keyCode: 37,
            },
          ];
          customKeyboardCommands.TRIGHT = [
            {
              code: "ArrowRight",
              keyCode: 39,
            },
          ];
        }
        localStorage.removeItem("trackPadFriendlyMode");
        localStorage.setItem(
          "keyBindings",
          JSON.stringify(customKeyboardCommands),
        );
      }
      if (localStorage.getItem("moveWithMouse")) {
        vV = localStorage.getItem("moveWithMouse") == "1";
        document.getElementById("controls-mwm").checked = vV;
        cV = vV;
      }
      if (localStorage.getItem("colorBlindMode")) {
        aV = localStorage.getItem("colorBlindMode") == "1";
        document.getElementById("controls-colorblind").checked = aV;
      }
      if (localStorage.getItem("darkTheme")) {
        PV = localStorage.getItem("darkTheme") == "1";
        document.getElementById("theme-radio1").checked = !PV;
        document.getElementById("theme-radio2").checked = PV;
        CD();
      }
      if (localStorage.getItem("chatDisabled")) {
        LV = localStorage.getItem("chatDisabled") == "1";
        document.getElementById("settings-disablechat").checked = LV;
      }
      if (localStorage.getItem("infologDisabled")) {
        WV = localStorage.getItem("infologDisabled") == "1";
        document.getElementById("settings-disableinfolog").checked = WV;
      }
      if (localStorage.getItem("chatSize")) {
        gV = parseInt(localStorage.getItem("chatSize"));
        for (
          var v = document.getElementsByName("settings-chat-size"), c = 0;
          c < v.length;
          c++
        ) {
          v[c].checked = v[c].value == gV;
        }
        document.getElementById("chat-history").className = "size" + gV;
      }
      if (localStorage.getItem("gameMode")) {
        hz = parseInt(localStorage.getItem("gameMode"));
        il();
      } else if (localStorage.getItem("initialGameMode")) {
        initialGameMode = parseInt(localStorage.getItem("initialGameMode"));
      } else if (!localStorage.getItem("gameMode")) {
        localStorage.setItem("initialGameMode", initialGameMode);
        localStorage.setItem("gameMode", initialGameMode);
        hz = initialGameMode;
        il();
      }
      var P = document.getElementById("settings-bindings");
      for (var L in keyboardCommands) {
        var W = document.createElement("div");
        W.className = "binding";
        var g = document.createElement("div");
        g.className = "name";
        g.innerHTML = keyboardCommands[L];
        W.appendChild(g);
        var q = document.createElement("div");
        q.className = "value";
        W.appendChild(q);
        var m = document.createElement("div");
        q.appendChild(m);
        var K = document.createElement("div");
        K.className = "value";
        W.appendChild(K);
        var n = document.createElement("div");
        K.appendChild(n);
        P.appendChild(W);
        var customKeyboardCommands_L = customKeyboardCommands[L];
        m.innerHTML =
          customKeyboardCommands_L.length >= 1 &&
          customKeyboardCommands_L[0] &&
          Object.keys(customKeyboardCommands_L[0]).length > 0
            ? oL(customKeyboardCommands_L[0])
            : "&nbsp;";
        n.innerHTML =
          customKeyboardCommands_L.length >= 2 &&
          customKeyboardCommands_L[1] &&
          Object.keys(customKeyboardCommands_L[1]).length > 0
            ? oL(customKeyboardCommands_L[1])
            : "&nbsp;";
        m.addEventListener(
          "click",
          ((z, V, l) => {
            return () => {
              promptKeyboardCommand(z, V, 0);
            };
          })(m, L),
          false,
        );
        n.addEventListener(
          "click",
          ((z, V, l) => {
            return () => {
              promptKeyboardCommand(z, V, 1);
            };
          })(n, L),
          false,
        );
      }
      if (localStorage.getItem("chatGuidelines")) {
        Sz = parseInt(localStorage.getItem("chatGuidelines"));
      }
    }
  } catch (z) {
    console.error(z);
  }
  PIXI.ticker.shared.stop();
  IL();
  window.addEventListener("resize", kc, true);
  window.addEventListener("mousemove", Kc, true);
  window.addEventListener("mouseup", xc, true);
  window.addEventListener("wheel", wc, true);
  window.addEventListener("keydown", uc, true);
  window.addEventListener("keyup", _c, true);
  window.oncontextmenu = (z) => {
    z.preventDefault();
    return false;
  };
  window.addEventListener(
    "blur",
    () => {
      if (e != 0) {
        Sc = [false, false, false, false];
        Xc();
      }
    },
    true,
  );
  document.getElementById("chat-input").onpaste = (z) => {
    z.preventDefault();
  };
  U = new PIXI.Container();
  t = new PIXI.Container();
  U.addChild(t);
  j = new PIXI.Container();
  U.addChild(j);
  C = new PIXI.Container();
  U.addChild(C);
  B = new PIXI.Container();
  U.addChild(B);
  a = new PIXI.Container();
  U.addChild(a);
  Y = new PIXI.Container();
  U.addChild(Y);
  p = new PIXI.Container();
  U.addChild(p);
  o = new PIXI.Container();
  U.addChild(o);
  Z = new PIXI.Container();
  U.addChild(Z);
  R = new PIXI.Container();
  S = new PIXI.Container();
  MainLoop.setBegin(Ac).setUpdate(qP).setDraw(YP).setEnd($P);
  PIXI.loader
    .add("img/spritesheet9.json")
    .add("img/spritesheet92.json")
    .add("wall-line", "img/line1.png")
    .add("gridpixel", "img/gridpixel.png")
    .load((z, V) => {
      if (
        window.location.search.indexOf("playEpicTourney") != -1 ||
        window.location.search.indexOf("streamEpicTourney") != -1
      ) {
        BV = true;
        CV = true;
        hz = 1;
        document.getElementById("gamemode-0").style.display = "none";
        document.getElementById("gamemode-2").style.display = "none";
        document.getElementById("gamemode-3").style.display = "none";
        document.getElementById("gamemode-1").classList.add("selected");
        if (document.getElementById("gamemode-4")) {
          document.getElementById("gamemode-4").style.display = "none";
        }
      }
      if (
        window.location.search == "?streamTourney" ||
        window.location.search == "?streamEpicTourney"
      ) {
        isTourneyOrganizer = true;
        BV = true;
      }
      bl();
      for (var l in V) {
        if (V[l].error) {
          console.error("error loading asset", V[l].error);
          ml(
            "Error loading game images, please reload the page. Clear your browser cache if this happens repeatedly.",
          );
          V[l].error;
          break;
        }
      }
      F = PIXI.loader.resources["img/spritesheet9.json"].textures;
      for (var D in PIXI.loader.resources["img/spritesheet92.json"].textures) {
        F[D] = PIXI.loader.resources["img/spritesheet92.json"].textures[D];
      }
      var v;
      F.gridpixel = PIXI.loader.resources.gridpixel.texture;
      F.gridpixel.baseTexture.mipmap = false;
      F["wall-line"] = PIXI.loader.resources["wall-line"].texture;
      if (_z() || window.location.search.indexOf("halloween") != -1) {
        AL();
      }
      if (
        ((v = new Date()).getMonth() == 11 &&
          v.getDate() >= 21 &&
          v.getDate() <= 27) ||
        window.location.search.indexOf("winter") != -1
      ) {
        F.dot1 = PIXI.Texture.fromImage("img/tower-gift.png");
        F.shoot = PIXI.Texture.fromImage("img/bullet-snowflake.png");
        F["death-blast"] = PIXI.Texture.fromImage("img/death-santa.png");
        mV = true;
      }
      if (window.location.search.indexOf("starwars") != -1) {
        F.dot1 = PIXI.Texture.fromImage("img/tower-starwars.png");
        F.shoot = PIXI.Texture.fromImage("img/bullet-laser.png");
        F["death-blast"] = PIXI.Texture.fromImage("img/death-starwars.png");
        hV = true;
        PV = true;
        h.backgroundColor = PV ? 0 : 15923199;
        kc();
        CD();
      }
      if (window.location.search.indexOf("paper") != -1) {
        F.dot1 = PIXI.Texture.fromImage("img/tower-paper.png");
        F.shoot = PIXI.Texture.fromImage("img/bullet-paper.png");
        F["wall-line"] = PIXI.Texture.fromImage("img/wall-line-paper.png");
        F["death-blast"] = PIXI.Texture.fromImage("img/explosion-paper.png");
        UV = true;
      }
      if (Fl && document.getElementById("youtube-live")) {
        document.getElementById("youtube-live").style.display = "none";
      }
      if (document.getElementById("chat-guidelines-popup")) {
        document
          .getElementById("chat-guidelines-accept")
          .addEventListener("click", () => {
            return $c(true);
          });
        document
          .getElementById("chat-guidelines-deny")
          .addEventListener("click", () => {
            return $c(false);
          });
      }
      document.getElementById("homepage-loading").style.display = "none";
      document.getElementById("homepage-loaded").style.display = "block";
      GL();
      showSkins();
      b = new PIXI.Sprite(F.shoot);
      b.visible = false;
      b.tint = 0;
      b.alpha = 0.1;
      b.anchor.set(0.5);
      X = new PIXI.Sprite(F.shoot);
      X.visible = false;
      X.tint = 0;
      X.alpha = 0.3;
      X.anchor.set(0.5);
      R.addChild(b);
      R.addChild(X);
      H = new PIXI.Sprite(F.shoot);
      H.visible = false;
      H.tint = 0;
      H.alpha = 0.1;
      H.anchor.set(0.5);
      r = new PIXI.Sprite(F.shoot);
      r.visible = false;
      r.tint = 0;
      r.alpha = 0.3;
      r.anchor.set(0.5);
      R.addChild(H);
      R.addChild(r);
      M = new PIXI.Sprite(F.build);
      M.visible = false;
      M.anchor.set(0.5);
      M.alpha = 0.5;
      R.addChild(M);
      if (qV && PIXI.loader.resources.pumpkin) {
        F.dot1 = PIXI.loader.resources.dot1s.texture;
        F.debris = PIXI.loader.resources.debris.texture;
        F.shoot = PIXI.loader.resources.pumpkin.texture;
      }
      if (mV && PIXI.loader.resources["tower-winter"]) {
        F.dot1 = PIXI.loader.resources["tower-winter"].texture;
        F.debris = PIXI.loader.resources["debris-winter"].texture;
      }
      if (window.location.search == "?skin-editor") {
        skinEditorPreview();
      }
      PIXI.loader.load((_z) => {
        D = [];
        const addSkinsWithoutPreloaded = {
          images: addSkins.images,
          specs: Object.keys(addSkins.specs)
            .filter((key) => {
              return parseInt(key) >= 26;
            })
            .reduce((obj, key) => {
              obj[key] = addSkins.specs[key];
              return obj;
            }, {}),
        };
        for (var v in addSkinsWithoutPreloaded.images) {
          F[v] = PIXI.Texture.fromImage(addSkins.images[v]);
        }
        for (var c in addSkinsWithoutPreloaded.specs) {
          DD[parseInt(c)] = addSkins.specs[c];
          D.push(parseInt(c));
        }
        setTimeout(() => {
          showSkins(true);
          for (var z in cachedSkins) {
            if (XV[z] && D.indexOf(cachedSkins[z]) !== -1) {
              var XV_z = XV[z];
              Z.removeChild(XV_z);
              Y.removeChild(XV_z.usernameText);
              if (XV_z.shield) {
                Z.removeChild(XV_z.shield);
              }
              if (XV_z.badge) {
                Y.removeChild(XV_z.badge);
              }
              gD(z);
              XV[z].x = XV_z.x;
              XV[z].y = XV_z.y;
              XV[z].sx = XV_z.sx;
              XV[z].sy = XV_z.sy;
            }
          }
        }, LOAD_COOLDOWN);
      });
      if (
        window.location.search == "?defuse-editor" ||
        window.location.search == "?map-editor"
      ) {
        wL();
      }
      document
        .getElementById("preferred-server-block")
        .getElementsByClassName("close")[0]
        .addEventListener("click", () => {
          history.replaceState(
            "",
            document.title,
            window.location.pathname + window.location.search,
          );
          GL();
        });
      if (document.getElementById("redo-last-upgrade-yes-button")) {
        document
          .getElementById("redo-last-upgrade-yes-button")
          .addEventListener("click", () => {
            BD(true);
          });
      }
      if (document.getElementById("redo-last-upgrade-no-button")) {
        document
          .getElementById("redo-last-upgrade-no-button")
          .addEventListener("click", () => {
            BD(false);
          });
      }
    });
  $(() => {
    $("#server").selectmenu().data("ui-selectmenu")._renderItem = (z, V) => {
      var l = $("<li>");
      var D = $("<div>", {
        text: V.label,
      });
      if (V.element.attr("data-ping")) {
        $("<span>", {
          class: "ping",
          text: "(ping: " + V.element.attr("data-ping") + ")",
        }).appendTo(D);
      }
      return l.append(D).appendTo(z);
    };
    $("#server-button").removeAttr("aria-owns");
  });
  Zl = (() => {
    var z = false;
    var V = document.createElement("div");
    V.setAttribute(
      "class",
      "pub_300x250 pub_300x250m pub_728x90 text-ad textAd text_ad text_ads text-ads text-ad-links ad-text adSense adBlock adContent adBanner",
    );
    V.setAttribute(
      "style",
      "width: 1px ! important; height: 1px !important; position: absolute !important; left: -10000px !important; top: -1000px !important;",
    );
    window.document.body.appendChild(V);
    if (
      window.document.body.getAttribute("abp") !== null ||
      V.offsetParent === null ||
      V.offsetHeight == 0 ||
      V.offsetLeft == 0 ||
      V.offsetTop == 0 ||
      V.offsetWidth == 0 ||
      V.clientHeight == 0 ||
      V.clientWidth == 0
    ) {
      z = true;
    } else if (window.getComputedStyle !== undefined) {
      var l = window.getComputedStyle(V, null);
      if (
        !!l &&
        (l.getPropertyValue("display") == "none" ||
          l.getPropertyValue("visibility") == "hidden")
      ) {
        z = true;
      }
    }
    window.document.body.removeChild(V);
    return z;
  })();
  minimapCanvas = document.getElementById("minimap-canvas");
  minimapCanvasContext = document
    .getElementById("minimap-canvas")
    .getContext("2d");
  if ((fl || Tl || Ql || $l) && document.getElementById("portal-button")) {
    document.getElementById("portal-button").style.display = "none";
  }
  try {
    if (
      navigator.language.startsWith("ru") ||
      navigator.language.startsWith("uk")
    ) {
      document
        .getElementById("portal-button")
        .getElementsByTagName("a")[0].href = "http://vseigru.net";
      document
        .getElementById("portal-button")
        .getElementsByTagName("a")[0].innerHTML = "More Games";
    }
  } catch (z) {
    console.error(z);
  }
  if (document.getElementById("gsignin-blocker")) {
    document.getElementById("gsignin-blocker").addEventListener(
      "click",
      () => {
        if (!document.getElementById("privacy-policy-checkbox").checked) {
          dl("You must accept the terms of service and privacy policy");
        }
      },
      true,
    );
    document
      .getElementById("privacy-policy-checkbox")
      .addEventListener("click", () => {
        document.getElementById("gsignin-blocker").style.pointerEvents =
          document.getElementById("privacy-policy-checkbox").checked
            ? "none"
            : "all";
      });
  }
}
if (document.readyState !== "loading") {
  onLoad();
} else {
  document.addEventListener("DOMContentLoaded", onLoad, false);
}
window.addEventListener("beforeunload", (z) => {
  if ((e != 0 && !n && !xz) || mc || isMapEditor) {
    z.returnValue = "Exit the game?";
    return "Exit the game?";
  }
});
window.defly = (() => {
  return {
    selectMode: (V) => {
      if (!BV) {
        if (document.getElementById("play-button").style.display !== "none") {
          hz = V;
          il();
          bl();
          if (z) {
            history.replaceState(
              "",
              document.title,
              window.location.pathname + window.location.search,
            );
            GL();
          }
        }
      }
    },
    clickPlay: () => {
      if (isTourneyOrganizer && !tourneyOrganizerCode) {
        tourneyOrganizerCode = window.prompt("?", "");
      }
      if (true) {
        _l();
        try {
          localStorage.setItem("gameMode", hz);
        } catch (error) {
          console.error(error);
        }
      } else {
        dl("You must sign-in to participate in the tournament", "", () => {
          XP();
        });
      }
    },
    backToHomepage: Il,
    respawn: () => {
      Ml = Wc;
      if (
        !BV &&
        (mz > 600 || qz == 2 || (qz > 2 && (qz - 2) % 2 == 0)) &&
        Gl()
      ) {
        if (typeof gtag != "undefined") {
          gtag("event", "Respawn", {
            event_category: "Click",
            event_label: "VideoAd",
          });
        }
      } else {
        Wc();
      }
      Rz = 0;
      document.getElementById("respawn-spinner").style.display = "inline-block";
      document.getElementById("respawn-button").style.display = "none";
      document.getElementById("xp-bar").style.display = "block";
    },
    spectate: () => {
      if (hz == 2) {
        if (xV >= 30) {
          Ml = gc;
          if ((qz == 2 || (qz > 2 && (qz - 2) % 2 == 0)) && Gl()) {
            if (typeof gtag != "undefined") {
              gtag("event", "Spectate", {
                event_category: "Click",
                event_label: "VideoAd",
              });
            }
          } else {
            gc();
          }
        } else {
          gc();
        }
      } else {
        document.getElementById("respawn").style.display = "none";
      }
    },
    upgrade: getUpgrade,
    selectSuperpower: (z) => {
      document.getElementById("choose-superpower").style.display = "none";
      var V = new DataView(new ArrayBuffer(2));
      V.setUint8(0, 6);
      V.setUint8(1, z);
      q.send(V.buffer);
      oz = z;
      Zz = 0;
      document.getElementById("superpower-fuel").style.display = "block";
      if (window.event) {
        window.event.preventDefault();
      }
    },
    promoComplete: kl,
    setQuality: al,
    chooseSkin: () => {
      document.getElementById("skin-popup").style.display = "block";
      document.getElementById("homepage").classList.add("blurred");
    },
    closeSkinSelector: () => {
      document.getElementById("skin-popup").style.display = "none";
      document.getElementById("homepage").classList.remove("blurred");
    },
    chooseBadge: () => {
      document.getElementById("badge-popup").style.display = "block";
      document.getElementById("homepage").classList.add("blurred");
    },
    closeBadgeSelector: () => {
      document.getElementById("badge-popup").style.display = "none";
      document.getElementById("homepage").classList.remove("blurred");
    },
    changeSkinColor: changeColor,
    changeSkinTab: NP,
    sac: hc,
    selectTeam: bv,
    buyGear: (z) => {
      var V = new DataView(new ArrayBuffer(3));
      V.setUint8(0, 11);
      V.setUint8(1, z);
      V.setUint8(2, 0);
      q.send(V.buffer);
    },
    sellGear: (z) => {
      var V = new DataView(new ArrayBuffer(3));
      V.setUint8(0, 11);
      V.setUint8(1, z);
      V.setUint8(2, 1);
      q.send(V.buffer);
    },
    changeControls: () => {
      aV = document.getElementById("controls-colorblind").checked;
      vV = document.getElementById("controls-mwm").checked;
      cV = vV;
      try {
        localStorage.setItem("moveWithMouse", vV ? 1 : 0);
        localStorage.setItem("colorBlindMode", aV ? 1 : 0);
      } catch (z) {
        console.log(z);
      }
      if (e > 0) {
        for (var z in RV) {
          RV[z].texture = F[Wv(RV[z].owner, RV[z].hp, RV[z].maxHP)];
        }
      }
    },
    changeTheme: () => {
      PV = document.getElementById("theme-radio2").checked;
      h.backgroundColor = PV ? 0 : 15923199;
      try {
        localStorage.setItem("darkTheme", PV ? 1 : 0);
      } catch (z) {
        console.log(z);
      }
      kc();
      if (e > 0) {
        for (var z in XV) {
          XV[z].usernameText._style.fill = PV ? 16777215 : 0;
        }
      }
      CD();
    },
    changeChatSettings: () => {
      LV = document.getElementById("settings-disablechat").checked;
      WV = document.getElementById("settings-disableinfolog").checked;
      for (
        var z = document.getElementsByName("settings-chat-size"), V = 0;
        V < z.length;
        V++
      ) {
        if (z[V].checked) {
          gV = z[V].value;
        }
      }
      document.getElementById("chat-history").className = `size${gV}`;
      try {
        localStorage.setItem("chatDisabled", LV ? 1 : 0);
        localStorage.setItem("infologDisabled", WV ? 1 : 0);
        localStorage.setItem("chatSize", gV);
      } catch (z) {
        console.log(z);
      }
    },
    joinTourney: () => {
      // Always allow joining tourneys

      if (isTourneyOrganizer || true) {
        N = true;
        BV = true;
        YV = true;
        if (isTourneyOrganizer) {
          tourneyOrganizerCode = window.prompt("?", "");
        }
        hz = 0;
        for (var z = 0; z <= 4; z++) {
          if (document.getElementById("gamemode-" + z)) {
            document.getElementById("gamemode-" + z).style.display = "none";
          }
        }
        document.getElementById("server-block").style.display = "none";
        document.getElementById("play-button").style.display = "none";
        document.getElementById("play-spinner").style.display = "block";
        bl();
        if (_z() && !qV) {
          AL();
        }
      }
    },
    showChatInput: ic,
    toggleChatInput: () => {
      if (document.getElementById("chat-block").classList.contains("typing")) {
        document.getElementById("chat-input").blur();
        document.getElementById("chat-block").classList.remove("typing");
      } else {
        ic();
      }
    },
    voteForMap: (z) => {
      document.getElementById("map-vote").style.display = "none";
      var V = new DataView(new ArrayBuffer(2));
      V.setUint8(0, 13);
      V.setUint8(1, uD[z].id);
      q.send(V.buffer);
    },
    recreateRenderer: IL,
    select1v1Player: (z) => {
      if (z && z != HV) {
        zv = z;
        var EV_z = EV[z];
        if (EV_z.challenged) {
          return false;
        }
        switch (EV_z.status) {
          case 0:
          case 2: {
            document.getElementById("gm-1v1-confirm-duel-text").innerHTML =
              `Challenge ${Cl(EV_z.name)} ?`;
            Vv = true;
            break;
          }
          case 1: {
            document.getElementById("gm-1v1-confirm-duel-text").innerHTML =
              `Spectate ${Cl(EV_z.name)} ?`;
            Vv = false;
          }
        }
        document.getElementById("gm-1v1-confirm-duel").style.visibility =
          "visible";
      } else {
        document.getElementById("gm-1v1-confirm-duel").style.visibility =
          "hidden";
      }
      return false;
    },
    confirmChallenge: (z) => {
      if (Vv) {
        if (z) {
          XD("You challenged " + Cl(EV[zv].name), "bold");
          var V = new DataView(new ArrayBuffer(5));
          V.setUint8(0, 14);
          V.setInt32(1, zv);
          q.send(V.buffer);
          EV[zv].challenged = true;
          OD();
        }
      } else if (z) {
        Tc(zv);
      }
      zv = 0;
      document.getElementById("gm-1v1-confirm-duel").style.visibility =
        "hidden";
    },
    answerChallenge: (playerId, isAccepted) => {
      const data = new DataView(new ArrayBuffer(6));
      data.setUint8(0, 15);
      data.setInt32(1, playerId);
      data.setUint8(5, isAccepted ? 1 : 0);
      q.send(data.buffer);
      XD(
        "You " +
          (isAccepted ? "accepted" : "rejected") +
          " the challenge from " +
          Cl(EV[playerId].name),
        "bold",
      );
    },
  };
})();
