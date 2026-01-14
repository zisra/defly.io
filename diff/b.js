("use strict");
var defly = (function () {
  var D,
    W,
    R,
    f,
    j,
    C,
    e,
    s,
    G,
    X,
    N,
    d,
    i,
    o,
    M,
    b,
    l,
    H,
    c,
    p,
    B,
    v,
    F,
    J,
    k,
    T,
    u,
    P,
    w,
    S,
    a,
    E,
    L,
    n,
    t,
    Z,
    h,
    r,
    m,
    _,
    V,
    Q,
    z,
    A,
    x,
    I = "http://s.defly.io",
    Y = "192.168.0.12:3000",
    O = {},
    g = {},
    q = !1,
    U = 0,
    K = !1,
    DD = 1,
    WD = 0,
    RD = 0,
    fD = [],
    jD = 0,
    CD = 0,
    eD = 0,
    sD = [],
    GD = [],
    XD = 0,
    ND = 0,
    dD = 0,
    iD = 0,
    oD = {},
    MD = !1,
    yD = 20,
    $D = [],
    bD = [],
    lD = [],
    HD = 0,
    cD = 0,
    pD = -1,
    BD = 0,
    vD = !1,
    FD = 0,
    JD = {},
    kD = {},
    TD = {},
    uD = 1,
    PD = -1,
    wD = !0,
    SD = !1,
    aD = !1,
    ED = !1,
    LD = 0,
    nD = 0,
    tD = 0,
    ZD = 0,
    hD = 0,
    rD = !1,
    mD = 0,
    _D = [8, 8, 8, 8, 8, 8, 8],
    VD = 0,
    QD = 0;
  function zD() {
    var D = new Date();
    return (
      (9 == D.getMonth() && 31 == D.getDate()) ||
      (10 == D.getMonth() && 1 == D.getDate())
    );
  }
  var AD,
    xD,
    ID,
    YD,
    OD,
    gD,
    qD,
    UD,
    KD,
    DW,
    WW,
    RW,
    fW,
    jW = !1,
    CW = !1,
    eW = !1,
    sW = !1,
    GW = !1,
    XW = 2,
    NW = !1,
    dW = !1,
    iW = !1,
    oW = !1,
    MW = !1,
    yW = null,
    $W = !1,
    bW = !1,
    lW = !1,
    HW = !1,
    cW = !1,
    pW = !1,
    BW = 0,
    vW = !1,
    FW = -1,
    JW = 2,
    kW = 9,
    TW = 48,
    uW = 24,
    PW = 0.6763066483560869,
    wW = 0.1,
    SW = 0,
    aW = 0,
    EW = 0,
    LW = !1,
    nW = {},
    tW = {},
    ZW = {},
    hW = {},
    rW = -1,
    mW = -1,
    _W = -1,
    VW = {},
    QW = {},
    zW = 0,
    AW = 0,
    xW = 4,
    IW = PW / 0.5036440950091954,
    YW = [
      4021759, 9587711, 16144895, 16736174, 16594229, 16747050, 9698816,
      1630751, 32823, 65468, 5625343,
    ],
    OW = [
      4021759, 16594229, 32823, 16747050, 9587711, 5625343, 1630751, 16144895,
      16252714, 16736174, 9698816, 65468,
    ],
    gW = OW.slice(),
    qW = [5066061, 4021759, 16594229],
    UW = [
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
    ],
    KW = UW.slice(),
    DR = !1,
    WR = ["", "Blue", "Red"],
    RR = [
      "Dual Fire",
      "Speed Boost",
      "Clone",
      "Shield",
      "Flashbang",
      "Teleport",
      "Grenade",
    ],
    fR = [10, 10, 10, 10, 10, 1, 10],
    jR = [30, 30, 30, 30, 30, 30, 30],
    CR = {};
  function eR(D) {
    if (CR[D]) return CR[D];
    if (VW[D]) return ((CR[D] = gW[VW[D] - 1]), CR[D]);
    if (D == rW && PD >= 0) return ((CR[D] = YW[PD]), CR[D]);
    do {
      var W = YW[Math.floor(Math.random() * YW.length)];
    } while (D != rW && CR[rW] == W);
    return ((CR[D] = W), W);
  }
  function sR(D) {
    return gW[D - 1];
  }
  var GR = {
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
    },
    XR = {
      MUP: [
        { code: "KeyW", keyCode: 87 },
        { code: "ArrowUp", keyCode: 38 },
      ],
      MDOWN: [
        { code: "KeyS", keyCode: 83 },
        { code: "ArrowDown", keyCode: 40 },
      ],
      MLEFT: [
        { code: "KeyA", keyCode: 65 },
        { code: "ArrowLeft", keyCode: 37 },
      ],
      MRIGHT: [
        { code: "KeyD", keyCode: 68 },
        { code: "ArrowRight", keyCode: 39 },
      ],
      SHOOT: [{ button: 0 }],
      BUILD: [{ button: 2 }, { code: "Space", keyCode: 32 }],
      SUPERPOWER: [
        { code: "KeyE", keyCode: 69 },
        { code: "ShiftRight", keyCode: 16 },
      ],
      TLEFT: [],
      TRIGHT: [],
      TEAMMATES: [{ code: "Tab", keyCode: 9 }],
      MOVEWMOUSE: [{ code: "KeyC", keyCode: 67 }],
    },
    NR = {
      EU1: "Europe",
      EU2: "Europe Central",
      USE1: "US East",
      USW1: "US West",
      TOK1: "Asia East",
      SA1: "South America",
      RU1: "Russia",
      TR: "Tournament",
      AU: "Australia",
    };
  function dR(D) {
    return D;
  }
  var iR,
    oR =
      ((iR = document.createElement("canvas").getContext("2d")),
      (window.devicePixelRatio || 1) /
        (iR.webkitBackingStorePixelRatio ||
          iR.mozBackingStorePixelRatio ||
          iR.msBackingStorePixelRatio ||
          iR.oBackingStorePixelRatio ||
          iR.backingStorePixelRatio ||
          1));
  function MR() {
    var D = { dpi: 96, dpcm: 96 / 2.54 };
    function W() {
      return "undefined" == typeof window
        ? 0
        : +window.devicePixelRatio ||
            Math.sqrt(screen.deviceXDPI * screen.deviceYDPI) / D.dpi ||
            0;
    }
    return {
      dppx: W,
      dpi: function () {
        return W() * D.dpi;
      },
      dpcm: function () {
        return W() * D.dpcm;
      },
    };
  }
  var yR = MR().dpcm();
  function $R(D) {
    ((DD = D),
      1 == D
        ? document
            .getElementById("button-quality-high")
            .classList.remove("unselected")
        : document
            .getElementById("button-quality-high")
            .classList.add("unselected"),
      0.8 == D
        ? document
            .getElementById("button-quality-medium")
            .classList.remove("unselected")
        : document
            .getElementById("button-quality-medium")
            .classList.add("unselected"),
      0.6 == D
        ? document
            .getElementById("button-quality-low")
            .classList.remove("unselected")
        : document
            .getElementById("button-quality-low")
            .classList.add("unselected"));
    try {
      "undefined" != typeof Storage && localStorage.setItem("quality", D);
    } catch (D) {}
    i &&
      ((i.resolution = DD * oR),
      i.rootRenderTarget && (i.rootRenderTarget.resolution = DD * oR),
      OC());
  }
  function bR(D, W) {
    var R = W < 0 ? 0 : 255,
      f = W < 0 ? -1 * W : W,
      j = D >> 16,
      C = (D >> 8) & 255,
      e = 255 & D;
    return (
      65536 * (Math.round((R - j) * f) + j) +
      256 * (Math.round((R - C) * f) + C) +
      (Math.round((R - e) * f) + e)
    );
  }
  function lR(D) {
    return D.replace(/&/g, "&amp;")
      .replace(/>/g, "&gt;")
      .replace(/</g, "&lt;")
      .replace(/"/g, "&quot;");
  }
  var HR = [
      "4r5e",
      "5h1t",
      "5hit",
      "a_s_s",
      "a55",
      "analbead",
      "anal",
      "analconda",
      "anus",
      "ar5e",
      "arrse",
      "arse",
      "arsehole",
      "ass",
      "ass fuck",
      "asses",
      "assfucker",
      "ass-fucker",
      "assfukka",
      "asshole",
      "assholes",
      "assmucus",
      "asswhole",
      "b!tch",
      "b00bs",
      "b17ch",
      "b1tch",
      "ballbag",
      "balls",
      "bangmywife",
      "ballsack",
      "bastard",
      "bastards",
      "beastial",
      "beastiality",
      "bellend",
      "bestial",
      "bestiality",
      "bi+ch",
      "biatch",
      "bitch",
      "bitcher",
      "bitchers",
      "bitches",
      "bitchin",
      "bitching",
      "bloody",
      "blow job",
      "blowjob",
      "blowjobs",
      "blumpkin",
      "boiolas",
      "bollock",
      "bollocks",
      "bollok",
      "boner",
      "boob",
      "boobs",
      "booobs",
      "boooobs",
      "booooobs",
      "booooooobs",
      "breasts",
      "buceta",
      "bugger",
      "buggery",
      "bum",
      "bunny fucker",
      "butt",
      "butthole",
      "buttmuch",
      "buttplug",
      "c0ck",
      "c0cksucker",
      "carpet muncher",
      "cawk",
      "chink",
      "cipa",
      "cl1t",
      "clit",
      "clitoris",
      "clits",
      "cnut",
      "cock",
      "cockface",
      "cockhead",
      "cockmunch",
      "cockmuncher",
      "cocks",
      "cocksuck",
      "cocksucked",
      "cocksucker",
      "cock-sucker",
      "cocksucker",
      "cocksucking",
      "cocksucks",
      "cocksuka",
      "cocksukka",
      "cok",
      "cokmuncher",
      "coksucka",
      "coon",
      "cox",
      "crap",
      "cum",
      "cum freak",
      "cumdump",
      "cumjunkie",
      "cummer",
      "cumming",
      "cums",
      "cumshot",
      "cunilingus",
      "cunillingus",
      "cunnilingus",
      "cunt",
      "cuntbag",
      "cuntlick",
      "cuntlicker",
      "cuntlicking",
      "cunts",
      "cuntsicle",
      "cyalis",
      "cyberfuc",
      "cyberfuck",
      "cyberfucked",
      "cyberfucker",
      "cyberfuckers",
      "cyberfucking",
      "d1ck",
      "damn",
      "darn",
      "dick",
      "dickhead",
      "dildo",
      "dildos",
      "dink",
      "dinks",
      "dirsa",
      "dlck",
      "dog-fucker",
      "doggin",
      "dogging",
      "donkeyribber",
      "doosh",
      "douche",
      "duche",
      "dyke",
      "ejaculate",
      "ejaculated",
      "ejaculates",
      "ejaculating",
      "ejaculatings",
      "ejaculation",
      "ejakulate",
      "f u c k",
      "f u c k e r",
      "f_u_c_k",
      "f4nny",
      "facialize",
      "fag",
      "fagging",
      "faggitt",
      "faggot",
      "faggs",
      "fagot",
      "fagots",
      "fags",
      "fanny",
      "fannyflaps",
      "fannyfucker",
      "fanyy",
      "fart",
      "fatass",
      "fcuk",
      "fcuker",
      "fcuking",
      "feck",
      "fecker",
      "felch",
      "felching",
      "fellate",
      "fellatio",
      "fingerfuck",
      "fingerfucked",
      "fingerfucker",
      "fingerfuckers",
      "fingerfucking",
      "fingerfucks",
      "fistfuck",
      "fistfucked",
      "fistfucker",
      "fistfuckers",
      "fistfucking",
      "fistfuckings",
      "fistfucks",
      "flange",
      "fook",
      "fooker",
      "fuck",
      "fucka",
      "fuck-bitch",
      "fucked",
      "fucker",
      "fuckers",
      "fuckhead",
      "fuckheads",
      "fuckin",
      "fucking",
      "fucking ",
      "fuckings",
      "fuckingshitmotherfucker",
      "fuckme",
      "fuckmeat",
      "fucks",
      "fucktoy",
      "fuckwhit",
      "fuckwit",
      "fudge packer",
      "fudgepacker",
      "fuk",
      "fuker",
      "fukker",
      "fukkin",
      "fuks",
      "fukwhit",
      "fukwit",
      "fux",
      "fux0r",
      "gangbang",
      "gangbang",
      "gangbanged",
      "gangbangs",
      "gaylord",
      "gaysex",
      "goatse",
      "God",
      "god-dam",
      "goddamn",
      "goddamned",
      "god-damned",
      "hardcoresex",
      "heshe",
      "hoar",
      "hoare",
      "hoer",
      "homo",
      "hore",
      "horniest",
      "horny",
      "hotsex",
      "jackoff",
      "jack-off",
      "jap",
      "jerk-off",
      "jism",
      "jiz",
      "jizm",
      "jizz",
      "kawk",
      "knob",
      "knobead",
      "knobed",
      "knobend",
      "knobhead",
      "knobjocky",
      "knobjokey",
      "kock",
      "kondum",
      "kondums",
      "kum",
      "kummer",
      "kumming",
      "kums",
      "kunilingus",
      "l3i+ch",
      "l3itch",
      "labia",
      "liter",
      "lust",
      "lusting",
      "m0f0",
      "m0fo",
      "m45terbate",
      "ma5terb8",
      "ma5terbate",
      "masochist",
      "masterb8",
      "masterbat*",
      "masterbat3",
      "masterbate",
      "master-bate",
      "masterbation",
      "masterbations",
      "masturbate",
      "mof0",
      "mofo",
      "mo-fo",
      "mothafuck",
      "mothafucka",
      "mothafuckas",
      "mothafuckaz",
      "mothafucked",
      "mothafucker",
      "mothafuckers",
      "mothafuckin",
      "mothafucking",
      "mothafuckings",
      "mothafucks",
      "mother fucker",
      "motherfuck",
      "motherfucked",
      "motherfucker",
      "motherfucker",
      "motherfuckers",
      "motherfuckin",
      "motherfucking",
      "motherfucking",
      "motherfuckings",
      "motherfuckka",
      "motherfucks",
      "muff",
      "mutha",
      "muthafecker",
      "muthafuckker",
      "muther",
      "mutherfucker",
      "n1gga",
      "n1gger",
      "nazi",
      "nigg3r",
      "nigg4h",
      "nigga",
      "niqqa",
      "nÅ‚gga",
      "niggah",
      "niggas",
      "niqqas",
      "niggaz",
      "n.igger",
      "nigger",
      "niggers",
      "nlgga",
      "nlgger",
      "nlggers",
      "niger",
      "ngga",
      "nggas",
      "nÃ­gga",
      "nob",
      "nob jokey",
      "nobhead",
      "nobjocky",
      "nobjokey",
      "numbnuts",
      "nutsack",
      "orgasim",
      "orgasims",
      "orgasm",
      "orgasms",
      "p0rn",
      "pawn",
      "pecker",
      "penis",
      "penisfucker",
      "phonesex",
      "phuck",
      "phuk",
      "phuked",
      "phuking",
      "phukked",
      "phukking",
      "phuks",
      "phuq",
      "pigfucker",
      "pimpis",
      "piss",
      "pissed",
      "pisser",
      "pissers",
      "pisses",
      "pissflaps",
      "pissin",
      "pissing",
      "pissoff",
      "poop",
      "porn",
      "porno",
      "pornography",
      "pornos",
      "prick",
      "pricks",
      "pron",
      "pube",
      "pusse",
      "pussi",
      "pussies",
      "pussy",
      "pussys",
      "rapist",
      "rectum",
      "retard",
      "rimjaw",
      "rimming",
      "s hit",
      "s_h_i_t",
      "sadist",
      "schlong",
      "screwing",
      "scroat",
      "scrote",
      "scrotum",
      "semen",
      "sex",
      "sh!+",
      "sh!t",
      "sh1t",
      "shag",
      "shagger",
      "shaggin",
      "shagging",
      "shemale",
      "shi+",
      "shit",
      "shit ass",
      "shitass",
      "shitdick",
      "shite",
      "shited",
      "shitey",
      "shitfuck",
      "shitfull",
      "shithead",
      "shiting",
      "shitings",
      "shits",
      "shitted",
      "shitter",
      "shitters",
      "shitting",
      "shittings",
      "shitty",
      "skank",
      "skullfuck",
      "slaptard",
      "slich",
      "slut",
      "sluts",
      "smegma",
      "smut",
      "snatch",
      "sob",
      "son-of-a-bitch",
      "spac",
      "spunk",
      "sucker",
      "suckmydick",
      "suckmydlck",
      "t1tt1e5",
      "t1tties",
      "teets",
      "teez",
      "testical",
      "testicle",
      "tit",
      "titfuck",
      "tits",
      "titt",
      "tittie5",
      "tittiefucker",
      "titties",
      "tittyfuck",
      "tittywank",
      "titwank",
      "tosser",
      "turd",
      "tw4t",
      "twat",
      "twathead",
      "twatty",
      "twunt",
      "twunter",
      "v14gra",
      "v1gra",
      "vagina",
      "viagra",
      "vulva",
      "w00se",
      "wang",
      "wank",
      "wanker",
      "wanky",
      "whoar",
      "whore",
      "willies",
      "willy",
      "xrated",
      "xxx",
      "rape",
      "rapist",
      "adolf",
      "hitler",
      "a$$",
      "jews",
    ],
    cR = {};
  function pR(D, W) {
    for (
      var R = (D = D.replace(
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
        f = 0;
      f < R.length;
      f++
    ) {
      var j = R[f].toUpperCase(),
        C = (j.match(/[a-zA-Z0-9]/) || []).pop();
      if (void 0 !== cR[C])
        for (var e = 0; e < cR[C].length; e++) {
          var s = cR[C][e];
          -1 != j.indexOf(s) && (R[f] = W);
        }
    }
    D = R.join(" ");
    for (e = 0; e < cR[" "].length; e++) {
      s = cR[" "][e];
      -1 !== D.toUpperCase().indexOf(s.toUpperCase()) &&
        (D = D.replace(new RegExp(cR[" "][e], "ig"), W));
    }
    return D;
  }
  !(function () {
    for (var D = 0; D < HR.length; D++) {
      var W = HR[D].toUpperCase(),
        R = W.charAt(0);
      (-1 !== W.indexOf(" ") && (R = " "),
        void 0 === cR[R] && (cR[R] = []),
        cR[R].push(W));
    }
  })();
  var BR = !1;
  var vR =
      (function () {
        var D = navigator.userAgent || navigator.vendor || window.opera;
        return !(
          !/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino|android|ipad|playbook|silk/i.test(
            D,
          ) &&
          !/1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(
            D.substr(0, 4),
          )
        );
      })() ||
      ("MacIntel" === navigator.platform &&
        void 0 !== navigator.maxTouchPoints &&
        navigator.maxTouchPoints > 1),
    FR =
      -1 !== navigator.userAgent.indexOf("Safari") &&
      -1 === navigator.userAgent.indexOf("Chrome") &&
      -1 === navigator.userAgent.indexOf("Chromium"),
    JR = vR && FR,
    kR = -1 !== document.referrer.indexOf("kongregate.com"),
    TR = -1 !== document.referrer.indexOf("newgrounds.com"),
    uR =
      -1 !== document.referrer.indexOf("crazygames.com") ||
      -1 !== document.referrer.indexOf("speelspelletjes.nl") ||
      -1 !== document.referrer.indexOf("gioca.re") ||
      -1 !== document.referrer.indexOf(" onlinegame.co.id") ||
      -1 !== document.referrer.indexOf("1001juegos.com") ||
      -1 !== document.referrer.indexOf("crazygames.fr") ||
      -1 !== document.referrer.indexOf("crazygames.ru") ||
      -1 !== document.referrer.indexOf("crazygames.com.br"),
    PR =
      -1 !== document.referrer.indexOf("pacogames.com") ||
      -1 !== document.referrer.indexOf("gamearter.com");
  function wR(D, W, R) {
    var f = document.createElement("div");
    f.className = "alert-popup" + (W ? " " + W : "");
    var j = document.createElement("div");
    ((j.className = "popup-outer"), f.appendChild(j));
    var C = document.createElement("div");
    ((C.className = "wrapper"), f.appendChild(C));
    var e = document.createElement("div");
    ((e.innerHTML = D), C.appendChild(e));
    var s = document.createElement("div");
    function G() {
      anime({
        targets: f,
        duration: 100,
        easing: "easeInQuad",
        opacity: [1, 0],
        complete: function () {
          (document.body.removeChild(f), "function" == typeof R && R());
        },
      });
    }
    ((s.className = "close-button"),
      (s.textContent = "OK"),
      C.appendChild(s),
      document.body.appendChild(f),
      anime({
        targets: f,
        duration: 100,
        easing: "easeInQuad",
        opacity: [0, 1],
      }),
      j.addEventListener("click", G),
      s.addEventListener("click", G));
  }
  function SR(D, W, R) {
    var f = document.createElement("div");
    f.className = "confirm-popup" + (W ? " " + W : "");
    var j = document.createElement("div");
    ((j.className = "popup-outer"), f.appendChild(j));
    var C = document.createElement("div");
    ((C.className = "wrapper"), f.appendChild(C));
    var e = document.createElement("div");
    ((e.innerHTML = D), C.appendChild(e));
    var s = document.createElement("div");
    ((s.className = "yes-button"), (s.textContent = "YES"));
    var G = document.createElement("div");
    function X(D) {
      anime({
        targets: f,
        duration: 100,
        easing: "easeInQuad",
        opacity: [1, 0],
        complete: function () {
          (document.body.removeChild(f), "function" == typeof R && R(D));
        },
      });
    }
    ((G.className = "no-button"),
      (G.textContent = "NO"),
      C.appendChild(s),
      C.appendChild(G),
      document.body.appendChild(f),
      anime({
        targets: f,
        duration: 100,
        easing: "easeInQuad",
        opacity: [0, 1],
      }),
      s.addEventListener("click", () => X(!0)),
      G.addEventListener("click", () => X(!1)));
  }
  function aR(D) {
    return "https:" === window.location.protocol.toLowerCase() ||
      I.startsWith("https")
      ? "wss://" + D.replace(":", "/")
      : "ws://" + D;
  }
  function ER(W) {
    ((O[W] = new WebSocket(aR(C[W].uri))),
      (O[W].binaryType = "arraybuffer"),
      (O[W].pings = []),
      (O[W].sendPing = function () {
        this.lastPingTime = new Date().getTime();
        var D = new Uint8Array(1);
        (D.set([99], 0), this.send(D));
      }),
      O[W].addEventListener("open", function (D) {
        D.target.sendPing();
      }),
      O[W].addEventListener("error", function (D) {
        this.cancelled ||
          Lf(
            new Date().toLocaleTimeString() +
              " - Error reaching server in " +
              W +
              " " +
              D.type +
              " " +
              D.code,
            "",
          );
      }),
      O[W].addEventListener("close", function (D) {}),
      O[W].addEventListener("message", function (R) {
        var f = new DataView(R.data).getUint8(0);
        99 == f
          ? (R.target.pings.push(new Date().getTime() - R.target.lastPingTime),
            R.target.pings.length >= 3
              ? (R.target.close(),
                delete O[W],
                (g[W] = Math.min.apply(Math, R.target.pings)),
                console.log("Best ping for region", W, g[W]),
                (function () {
                  var W = 999999,
                    R = "";
                  for (var f in g)
                    (g[f] < W &&
                      ((W = g[f]),
                      j != f && console.log("Best region", f),
                      (j = f)),
                      (R +=
                        '<option value="' +
                        f +
                        '" data-ping="' +
                        g[f] +
                        '">' +
                        NR[f] +
                        "</option>"));
                  (D ||
                    (document.getElementById("server-block").style.display =
                      "block"),
                    (document.getElementById("server").innerHTML = R),
                    (document.getElementById("server").value = j),
                    $("#server").selectmenu("refresh"),
                    bW && cW && hR());
                })())
              : R.target.sendPing())
          : console.log("unexpected code from server", f);
      }));
  }
  var LR,
    nR,
    tR = 0;
  function ZR() {
    C &&
      (!(function () {
        for (var D in C)
          (O[D] && ((O[D].cancelled = !0), O[D].close()), delete O[D]);
        ((g = []),
          (document.getElementById("server").innerHTML =
            "<option>Loading...</option>"),
          $("#server").selectmenu("refresh"));
      })(),
      clearTimeout(LR));
    var D = new XMLHttpRequest();
    ((D.onreadystatechange = function () {
      if (4 == D.readyState && 200 == D.status)
        try {
          var W = D.responseText.split("\n");
          ((C = JSON.parse(W[0])), bW ? (C = { TR: C.TR }) : delete C.TR);
          var R = !1;
          for (var f in C) C[f] && (ER(f), (R = !0));
          if (
            (R ||
              ((LR = setTimeout(ZR, 3e3)),
              bW
                ? Lf(
                    new Date().toLocaleTimeString() +
                      " - Please wait, tournament is opening... ",
                  )
                : Lf(
                    new Date().toLocaleTimeString() +
                      " - Downloaded server list was empty",
                    "error",
                  )),
            W.length > 1)
          )
            for (var j = 1; j < W.length; j++) {
              var e = W[j];
              if (e.startsWith("event=")) {
                e = e.slice(6);
                var s = JSON.parse(e),
                  G = new Date(s.ts ? parseInt(s.ts) : s.date).getTime(),
                  X = new Date().getTime(),
                  N = G - X,
                  d = s.duration || 1,
                  i = document.getElementById("event-placeholder");
                if (i) {
                  if (N >= -864e5) {
                    var o = document.createElement("div");
                    ((o.className = "event"),
                      (o.innerHTML =
                        "<span>" +
                        lR(s.title) +
                        '</span> - <span class="date">' +
                        s.date +
                        "</span> - <a onclick=\"document.getElementById('event-popup').style.display='block';\">click for details</a>"),
                      i.parentNode.replaceChild(o, i),
                      (document.getElementById("event-title").innerHTML =
                        lR(s.title) +
                        '<span class="date">' +
                        s.date +
                        "</span>"),
                      (document.getElementById("event-content").innerHTML = lR(
                        s.details,
                      )));
                  }
                  if (N >= -36e5 * d) {
                    var M = function () {
                      var D = new Date().getTime(),
                        W = G - D,
                        R = Math.floor(W / 864e5),
                        f = Math.floor((W % 864e5) / 36e5),
                        j = Math.floor((W % 36e5) / 6e4),
                        C = Math.floor((W % 6e4) / 1e3);
                      ((document.getElementById("tourney-countdown").innerHTML =
                        '<button class="button back disabled" onclick="defly.joinTourney()">Tourney starts in ' +
                        (R > 0 ? R + "d " : "") +
                        (R > 0 || f > 0 ? f + "h " : "") +
                        (R > 0 || f > 0 || j > 0 ? j + "m " : "") +
                        C +
                        "s </button><a onclick=\"document.getElementById('event-popup').style.display='block'\"> ?</a>"),
                        W < -36e5 * d
                          ? (document.getElementById(
                              "tourney-countdown",
                            ).style.display = "none")
                          : W < 0 &&
                            (clearInterval(x),
                            (document.getElementById(
                              "tourney-countdown",
                            ).innerHTML =
                              '<button class="orange button animated pulse" onclick="defly.joinTourney()">Join the tournament</button>')));
                    };
                    ((x = setInterval(M, 1e3)), M());
                  }
                }
              }
            }
        } catch (W) {
          (console.error(W),
            ++tR < 100 && (LR = setTimeout(ZR, 3e3)),
            Lf(
              new Date().toLocaleTimeString() +
                " - Downloaded server list was invalid: " +
                D.responseText,
              "error",
            ));
        }
      else 4 == D.readyState && 200 != D.status && D.onerror(D.status);
    }),
      (D.onerror = function (D) {
        (Lf(
          new Date().toLocaleTimeString() + " - Error downloading server list",
          "error",
        ),
          ++tR < 40 && (LR = setTimeout(ZR, 3e3)));
      }),
      D.open("GET", I + "/servers?m=" + iD, !0),
      D.send(null));
  }
  function hR() {
    if (
      (clearTimeout(nR),
      (document.getElementById("play-button").style.display = "none"),
      (document.getElementById("play-spinner").style.display = "block"),
      j)
    ) {
      var f = document.getElementById("server").value
          ? document.getElementById("server").value
          : j,
        C = document.getElementById("username").value.substring(0, 12),
        e = new XMLHttpRequest();
      ((e.onreadystatechange = function () {
        if (4 == e.readyState && 200 == e.status)
          if (-1 != e.responseText.indexOf("LOGIN_ERROR"))
            wR(
              "The session has expired, please reload the page and try again",
              "",
              () => {
                document.location.reload();
              },
            );
          else if (-1 != e.responseText.indexOf("ERROR"))
            D
              ? (alert(
                  "Can't connect to the specified server, it's probably not open right now",
                ),
                history.replaceState(
                  "",
                  document.title,
                  window.location.pathname + window.location.search,
                ),
                Ys(),
                (document.getElementById("play-button").style.display =
                  "block"),
                (document.getElementById("play-spinner").style.display =
                  "none"),
                (K = !1))
              : ((nR = setTimeout(hR, 3e3)),
                Lf(
                  new Date().toLocaleTimeString() +
                    " - Error selecting server: " +
                    e.responseText,
                  "error",
                ));
          else if (-1 != e.responseText.indexOf("RESERVED_NICKNAME"))
            ((document.getElementById("play-button").style.display = "block"),
              (document.getElementById("play-spinner").style.display = "none"),
              (K = !1),
              wR(
                "This nickname is reserved by a premium account, please choose another one",
                "",
                function () {
                  document.getElementById("username").value = "";
                },
              ));
          else {
            var f = e.responseText.split(" ");
            if (
              ((Y = f[0]),
              (R = f[1]),
              f.length >= 3 && (iD = parseInt(f[2])),
              "undefined" != typeof Storage)
            )
              try {
                localStorage.setItem("sessionId", R);
              } catch (D) {
                console.log(D);
              }
            (console.log("Server", Y, "reservationKey", W), rR());
          }
        else 4 == e.readyState && 200 != e.status && e.onerror(e.status);
      }),
        (e.onerror = function (D) {
          (Lf(
            new Date().toLocaleTimeString() + " - Error selecting server",
            "error",
          ),
            (nR = setTimeout(hR, 3e3)));
        }),
        e.open(
          "POST",
          I +
            "?r=" +
            (f || "") +
            "&m=" +
            iD +
            "&u=" +
            encodeURIComponent(C) +
            "&fu=" +
            encodeURIComponent(pR(C)) +
            "&s=" +
            (R || "") +
            (SD ? "&a=1" : "") +
            (!SD && aD ? "&a=2" : "") +
            (D ? "&p=" + encodeURIComponent(D) : ""),
          !0,
        ),
        SD ? e.send(Be) : aD ? e.send(ve) : e.send(null));
    } else nR = setTimeout(hR, 3e3);
  }
  function rR() {
    N
      ? console.error("Already connected to server")
      : ((document.getElementById("play-button").style.display = "none"),
        (document.getElementById("play-spinner").style.display = "block"),
        (CR = {}),
        (TD = {}),
        ((N = new WebSocket(aR(Y))).binaryType = "arraybuffer"),
        N.addEventListener("open", function (D) {
          (console.log("socket connected"),
            (function () {
              0 ==
                (d = document.getElementById("username").value.substring(0, 12))
                  .length && (d = "Player");
              if ("undefined" != typeof Storage)
                try {
                  localStorage.setItem("username", d);
                } catch (D) {
                  console.log(D);
                }
              var D = R || "";
              f = D;
              var W = new DataView(
                new ArrayBuffer(2 + 2 * d.length + 1 + 2 * D.length + 4 + 4),
              );
              (W.setUint8(0, 1),
                Df(W, 1, d),
                Df(W, 2 + 2 * d.length, D),
                W.setInt32(2 + 2 * d.length + 1 + 2 * D.length, uD),
                W.setInt32(2 + 2 * d.length + 1 + 2 * D.length + 4, ND),
                N.send(W.buffer),
                HW && oC(1, dC));
            })());
        }),
        N.addEventListener("error", function (D) {
          (console.error(D),
            Lf(
              new Date().toLocaleTimeString() +
                " - Websocket error " +
                D.type +
                " " +
                D.code,
              "error",
            ),
            D.type);
        }),
        N.addEventListener("close", function (D) {
          if ((console.log("socket closed", D), !q))
            if ("no-session" === D.reason)
              wR("Your session was not found, try again", "", () => {
                document.location.reload();
              });
            else if ("duplicate-session" === D.reason)
              wR(
                "You have been kicked out because someone else just connected with the same account",
                "",
                () => {
                  document.location.reload();
                },
              );
            else if (0 == U)
              ED
                ? wR(
                    "You have been kicked out for inactivity.",
                    "",
                    function () {
                      document.location.reload();
                    },
                  )
                : wR(
                    "Connection to the server failed. Please try again in a few minutes and contact us if the problem persists.",
                    "",
                    function () {
                      (D.code, document.location.reload());
                    },
                  );
            else {
              if ((D.code, hW[rW] && !T)) {
                var W = new DataView(new ArrayBuffer(10));
                (W.setUint8(0, 10),
                  W.setInt32(1, rW),
                  W.setUint8(5, 0),
                  W.setInt32(6, 0),
                  Lj(W));
              }
              wR(
                ED
                  ? "You have been kicked out for inactivity."
                  : "The connection to the server has been lost.",
                "",
                function () {
                  ((document.getElementById("internet-issue").style.display =
                    "none"),
                    (document.getElementById("respawn-buttons").style.display =
                      "none"),
                    (document.getElementById(
                      "respawn-buttons-gm2",
                    ).style.display = "none"),
                    MainLoop.stop(),
                    4 == iD && document.location.reload());
                },
              );
            }
          ((N = null), (q = !1), 0, (sD = []));
        }),
        N.addEventListener("message", qR));
  }
  function mR() {
    ((document.getElementById("tuto-checkbox").checked = !wD),
      document.getElementById("homepage").classList.add("blurred"),
      (document.getElementById("tuto-popup").style.display = "table-row"),
      (document.getElementById("tuto-video").currentTime = 0),
      document.getElementById("tuto-video").play());
  }
  var _R,
    VR = !1;
  function QR() {
    ((K = !0),
      window.DEFLY_SERVER_URL ? ((Y = window.DEFLY_SERVER_URL), rR()) : hR());
  }
  function zR() {
    if (!K) {
      if (vR && !JR) {
        !(function () {
          try {
            document.body.requestFullscreen
              ? document.body.requestFullscreen()
              : document.body.mozRequestFullScreen
                ? document.body.mozRequestFullScreen()
                : document.body.webkitRequestFullscreen
                  ? document.body.webkitRequestFullscreen(
                      Element.ALLOW_KEYBOARD_INPUT,
                    )
                  : document.body.msRequestFullscreen &&
                    document.body.msRequestFullscreen();
          } catch (D) {
            console.error(D);
          }
        })();
        try {
          screen.orientation.lock("landscape");
        } catch (D) {}
      }
      ((_R = QR),
        (2 == iD || 2 == ND || (ND > 2 && (ND - 2) % 2 == 0)) && IR()
          ? "undefined" != typeof gtag &&
            gtag("event", "StartGame", {
              event_category: "Click",
              event_label: "VideoAd",
              playerSkin: uD,
              playerSkinColor: PD,
            })
          : (QR(),
            "undefined" != typeof gtag &&
              gtag("event", "StartGame", {
                event_category: "Click",
                event_label: "NoVideoAd",
                playerSkin: uD,
                playerSkinColor: PD,
              })));
    }
  }
  function AR() {
    for (var D = 0; D <= 4; D++)
      document.getElementById("gamemode-" + D) &&
        (iD == D
          ? document.getElementById("gamemode-" + D).classList.add("selected")
          : document
              .getElementById("gamemode-" + D)
              .classList.remove("selected"));
  }
  var xR = !1;
  function IR() {
    if (Ae || HW) return !1;
    try {
      if (((xR = !0), window.famobi))
        (window.famobi.showAd(YR),
          "undefined" != typeof gtag &&
            gtag("event", "ShowFamobiVideo", { event_category: "Ads" }));
      else {
        if (
          "undefined" == typeof aiptag ||
          !aiptag.cmd.player.push ||
          0 != aiptag.cmd.player.length
        )
          return (
            (xR = !1),
            "undefined" != typeof gtag &&
              gtag("event", "BlockedAdInPlayVideo", { event_category: "Ads" }),
            !1
          );
        (aiptag.cmd.player.push(function () {
          adplayer.startPreRoll();
        }),
          "undefined" != typeof gtag &&
            gtag("event", "ShowAdInPlayVideo", { event_category: "Ads" }),
          (document.getElementById("defly-io_300x250").style.display = "none"));
      }
      return !0;
    } catch (D) {
      return (console.error(D), (xR = !1), !1);
    }
  }
  function YR() {
    xR &&
      ((xR = !1),
      (QD = Date.now()),
      _R(),
      (document.getElementById("defly-io_300x250").style.display = "block"));
  }
  function OR() {
    (MainLoop.stop(),
      N && 1 == N.readyState && ((q = !0), N.close()),
      (document.getElementById("fps").style.display = "none"),
      (i.view.style.display = "none"),
      (U = 0),
      "undefined" != typeof gtag &&
        gtag("event", "BackToHomepage", { event_category: "Click" }),
      history.replaceState(
        "",
        document.title,
        window.location.pathname + window.location.search,
      ),
      window.location.reload());
  }
  var gR = 0;
  function qR(D) {
    var W = new DataView(D.data),
      R = W.getUint8(0);
    switch (R) {
      case 1:
        (console.error("received map unavailable"),
          gR++,
          (0 != iD && 1 != iD && 3 != iD) || 1 != U
            ? 1 == iD && -1 != Zj
              ? setTimeout(function () {
                  hj(Zj);
                }, 250)
              : ((q = !0), N.close(), (nR = setTimeout(hR, 250)))
            : setTimeout(XC, 250),
          gR >= 20 &&
            (document.getElementById("spawn-warning").style.display = "block"));
        break;
      case 2:
        !(function (D) {
          try {
            var W = document.getElementById("cp-iframe");
            W.parentNode.replaceChild(W.cloneNode(), W);
          } catch (D) {}
          (Ls(),
            M.removeChildren(),
            b.removeChildren(),
            B.removeChildren(),
            c.removeChildren(),
            H.removeChildren(),
            l.removeChildren(),
            p.removeChildren(),
            v.removeChildren(),
            F.removeChildren(),
            n.removeChildren(),
            (gR = 0),
            (hW = {}),
            (nW = {}),
            (tW = {}),
            (oD = {}),
            (ZW = {}),
            (T = null),
            (aW = 0),
            (P = 0),
            (w = 0),
            (bD = [0, 0, 0, 0, 0, 0, 0]),
            (lD = [0, 0, 0, 0, 0, 0, 0]),
            (yD = 0),
            (k = {
              shooting: !1,
              moving: !1,
              aimDirection: 0,
              moveDirection: 0,
            }),
            (GD = []),
            (fD = []),
            (_f = []),
            (De = null),
            (pD = -1),
            (vD = !1),
            (FD = 0),
            (RD = 0),
            (WD = 0),
            (ke = 60),
            (rW = D.getInt32(1)),
            (RD = D.getInt32(5)),
            (qD = D.getFloat32(9)),
            (UD = D.getFloat32(13)),
            (YD = D.getFloat32(17)),
            (YD *= IW),
            (OD = D.getFloat32(21)),
            (gD = D.getFloat32(25)),
            (PW = D.getFloat32(29)),
            (wW = D.getFloat32(33)),
            (84 * wW) / 128,
            (kW = D.getFloat32(37)),
            (TW = D.getFloat32(41)),
            (uW = D.getFloat32(45)),
            D.getFloat32(49),
            (WW = D.getFloat32(53)),
            (KD = D.getFloat32(57)),
            (DW = D.getFloat32(61)));
          var R = D.getFloat32(65),
            f = D.getFloat32(69);
          D.byteLength >= 76 && ((_W = D.getInt32(73)), (VW[rW] = _W));
          D.byteLength >= 80 && (AW = D.getInt32(77));
          D.byteLength >= 82 &&
            ((eD = D.getUint8(81)),
            (0 == iD || 3 == iD || 4 == iD) && eD >= 1 && (CR[1] = 5066061));
          if (D.byteLength >= 83) {
            var j = D.getUint8(82);
            ((pW = (1 & j) > 0),
              (vW = (2 & j) > 0),
              (LW = 2 != iD && (4 & j) > 0));
          }
          if (D.byteLength >= 83 + _D.length)
            for (var C = 0; C < _D.length; C++) _D[C] = D.getUint8(83 + C);
          var s = !1;
          if (D.byteLength >= 83 + _D.length + 1) {
            for (
              var G = 83 + _D.length,
                X = D.getUint8(G),
                o = "<tr>",
                y = "<tr>",
                C = 0;
              C < X;
              C++
            ) {
              var $ = D.getUint8(G + 1 + C);
              ((o += "<td>" + RR[$] + "</td>"),
                (y +=
                  '<td><div class="icon" onclick="defly.selectSuperpower(' +
                  $ +
                  ');"><img src="img/sp' +
                  $ +
                  '.png"></div></td>'));
            }
            if (
              ((o += "</tr>"),
              (y += "</tr>"),
              (document
                .getElementById("choose-superpower")
                .getElementsByTagName("table")[0].innerHTML = o + y),
              (s = !0),
              (G += 1 + X),
              D.byteLength >= G + 1)
            )
              for (var u = D.getUint8(G), C = 0; C < u; C++)
                ((fR[C] = D.getFloat32(G + 1 + 8 * C + 0)),
                  (jR[C] = D.getFloat32(G + 1 + 8 * C + 4)));
          }
          ($f(),
            0 == iD || 1 == iD || 2 == iD || 4 == iD
              ? ((Q = new We(qD, UD, 2)), (z = new We(qD, UD, 2)))
              : 3 == iD &&
                ((Q = new We(qD, UD, 2)),
                (z = new We(qD, UD, 2)),
                (A = new We(qD, UD, 2))));
          4 != iD && (JD[rW] = d);
          ((TD[rW] = uD), Xf(rW));
          var a = CR[rW],
            E = {};
          for (var L in CR) L != rW && CR[L] == a && (E[L] = !0);
          for (var L in E) delete CR[L];
          ((hW[rW].x = R),
            (hW[rW].y = f),
            (AD = new PIXI.Sprite(J["wall-line"])).anchor.set(0.5),
            (AD.height = wW),
            (AD.alpha = 0.2),
            (AD.tint = eR(rW)),
            (AD.visible = !1),
            H.addChild(AD),
            (xD = new PIXI.Sprite(J.dot1)).anchor.set(0.5),
            (xD.width = 2 * OD),
            (xD.height = 2 * OD),
            (xD.alpha = 0.2),
            (xD.tint = eR(rW)),
            (xD.visible = !1),
            l.addChild(xD),
            (U = 1),
            OC(),
            (fD = []),
            MainLoop.start(),
            (i.view.style.display = "block"),
            (t = document.getElementById("defly-io_300x250")) &&
              !Ae &&
              (t.parentElement.removeChild(t),
              document
                .getElementById(
                  "respawn-promo" + (2 == iD ? "-gm2" : 4 == iD ? "-gm4" : ""),
                )
                .appendChild(t)));
          if (2 == iD && !Ae) {
            var t = document.getElementById("defly-io_728x90");
            t &&
              (t.parentElement.removeChild(t),
              document.getElementById("curse-promo-gm2").appendChild(t));
          }
          if (1 == iD) {
            for (var Z = "", C = 0; C < zW; C++) {
              var h = gW[C + (eD >= 1 ? 1 : 0)];
              16252714 == h && (h = 13817893);
              var r = bR(h, 0.2);
              Z +=
                '<div class="bar" ' +
                (_W == C + 1 + (eD >= 1 ? 1 : 0)
                  ? 'id="map-control-bar-value"'
                  : 'id="map-control-bar-team-' +
                    ((eD >= 1 ? 2 : 0) + C) +
                    '"') +
                ' style="background: linear-gradient(to bottom, ' +
                me(h) +
                ", " +
                me(r) +
                ');"></div>';
            }
            document.getElementById("score-bars").innerHTML = Z;
          }
          ((document.getElementById("play-button").style.display = "block"),
            (document.getElementById("play-spinner").style.display = "none"),
            (document.getElementById("respawn-button").style.display =
              "inline-block"),
            (document.getElementById("respawn-spinner").style.display = "none"),
            (document.getElementById("spawn-warning").style.display = "none"),
            (document.getElementById("homepage").style.display = "none"),
            (document.getElementById("respawn").style.display = "none"),
            (document.getElementById("upgrade-block").style.display = "none"),
            document.getElementById("choose-team-popup") &&
              (document.getElementById("choose-team-popup").style.display =
                "none"));
          2 != iD &&
            (document.getElementById("xp-block").style.display = "block");
          if (4 == iD) {
            var m = document.getElementById("xp-block");
            ((m.getElementsByClassName("score-bar")[0].style.display = "none"),
              (document.getElementById("xp-bar").style.display = "none"));
          }
          if (
            ((document.getElementById("level-value").innerHTML = 0),
            (document.getElementById("xp-value").style.width = "0%"),
            (document.getElementById("upgrade-points").innerHTML = "0"),
            (document.getElementById("superpower-fuel").style.display = "none"),
            (document.getElementById("choose-superpower").style.display =
              "none"),
            (document.getElementById("lb-player-points").innerHTML = 0),
            (document.getElementById("lb-player-name").innerHTML = lR(d)),
            (document.getElementById("fps").style.display = "block"),
            (document.getElementById("hide-xp-block").style.display = "none"),
            qD > UD)
          ) {
            var _ = Math.ceil((96 / qD) * UD);
            ((S.width = 96), (S.height = _));
          } else if (UD > qD) {
            var V = Math.ceil((96 / UD) * qD);
            ((document.getElementById("minimap").style.width = V + "px"),
              (S.width = V),
              (S.height = 96));
          } else ((S.width = 96), (S.height = 96));
          if (
            ((document.getElementById("minimap").style.width = S.width + "px"),
            (document.getElementById("minimap").style.height = S.height + "px"),
            2 == iD)
          ) {
            var I = document.getElementById("minimap-target-positions");
            (I ||
              ((I = document.createElement("div")).setAttribute(
                "id",
                "minimap-target-positions",
              ),
              document
                .getElementById("minimap")
                .insertBefore(
                  I,
                  document.getElementById("minimap-team-positions"),
                )),
              (I.innerHTML = ""));
          }
          1 == AW
            ? (document.getElementById("minimap").style.clipPath =
                "polygon(0 50%, 25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%)")
            : 2 == AW &&
              (document.getElementById("minimap").style.borderRadius = "50%");
          (kj(),
            4 != iD &&
              (document.getElementById("minimap").style.display = "block"));
          vR &&
            ((document.getElementById("minimap").style.right = "unset"),
            (document.getElementById("minimap").style.left = "4px"),
            (document.getElementById("minimap").style.transformOrigin =
              "bottom left"),
            (1 != iD && 2 != iD) ||
              !document.getElementById("chat-button") ||
              (document.getElementById("chat-button").style.display =
                "inline-block"));
          document.getElementById("score").style.display = "block";
          for (var C = 0; C < 7; C++)
            document.getElementById("skill-plus-" + C).style.display = "block";
          document.getElementById("map-vote") &&
            (document.getElementById("map-vote").style.display = "none");
          ((function () {
            e = new Date().getTime();
            var D = new Uint8Array(1);
            (D.set([99], 0), N.send(D));
          })(),
            (1 != iD && 2 != iD) ||
              vR ||
              iC ||
              (rf(
                "Welcome to Team " +
                  KW[_W - 1] +
                  "." +
                  (XR.TEAMMATES.length > 0 &&
                  XR.TEAMMATES[0] &&
                  Object.keys(XR.TEAMMATES[0]).length > 0
                    ? " Press [" +
                      Bs(XR.TEAMMATES[0]) +
                      "] to show your teammates positions"
                    : ""),
                eW ? "info-dark" : "info",
              ),
              sW ||
                rf(
                  SD || aD
                    ? "Press ENTER to chat with your teammates"
                    : "Chat is disabled for anonymous players. Sign-in with an account to use the chat.",
                  eW ? "info-dark" : "info",
                )));
          if (2 != iD || iC) {
            if (!s && 3 == iD) {
              var O = document.getElementById("choose-superpower"),
                g = O.getElementsByTagName("td");
              ((g[3].innerHTML = "Grenade"),
                (g[9].innerHTML =
                  '<div class="icon" onclick="defly.selectSuperpower(6);"><img src="img/sp6.png"></div>'));
            }
          } else document.getElementById("buy-screen").style.display = "block";
          (Hf(),
            (Bf = new Date().getTime()),
            iC &&
              ((hW[rW].visible = AD.visible = xD.visible = !1),
              (T = hW[rW].position),
              clearTimeout(nj)));
          bW ||
            (window.location.hash =
              "#" + iD + "-" + Y.replace(".defly.io", ""));
          !HW ||
            of ||
            (0 != iD && 3 != iD) ||
            (oC(5),
            (of = setInterval(function () {
              oC(5);
            }, 6e4)));
          x && (clearInterval(x), (x = null));
          if (4 == iD)
            if (0 != BW) {
              ((document.getElementById("spectate-1v1-ui").style.display =
                "none"),
                (document.getElementById("gm-1v1-lobby").style.display =
                  "none"),
                document
                  .getElementById("chat-block")
                  .classList.remove("typing"),
                document
                  .getElementById("chat-block")
                  .classList.remove("gm-1v1-lobby"),
                document.getElementById("chat-input").blur(),
                (k.moving = !1),
                (nC[0] = !1),
                (nC[1] = !1),
                (nC[2] = !1),
                (nC[3] = !1));
              var q = document.createElement("div");
              (q.setAttribute("id", "countdown-1v1"),
                (q.innerText = "5"),
                document.body.appendChild(q));
              let D = Date.now(),
                W = setInterval(function () {
                  let R = Date.now() - D;
                  R >= 5e3
                    ? (clearInterval(W),
                      (q.innerText = "GO!"),
                      anime({
                        targets: q,
                        easing: "linear",
                        duration: 1e3,
                        opacity: 0,
                        complete: function () {
                          document.body.removeChild(q);
                        },
                      }))
                    : (q.innerText = Math.ceil((5e3 - R) / 1e3));
                }, 100);
            } else ((T = hW[rW].position), (hW[rW].visible = !1));
        })(W);
        break;
      case 3:
        UR(new Date().getTime() - sD.shift());
        break;
      case 4:
        !(function (D) {
          Bf = new Date().getTime();
          var W = D.getInt32(1);
          if (RD - (WD = W) >= 4) {
            var R = Math.max(1, Math.ceil((RD - WD) / 10));
            (0, (RD -= Math.max(1, Math.ceil((RD - WD) / 10))), Qj(-R));
          }
          if (WD - RD >= 4) {
            var R = Math.max(1, Math.ceil((WD - RD) / 10));
            (0, (RD += R), Qj(R));
          }
          if (WD > RD) return void fD.push({ turn: WD, dv: D });
          if ((pf(D), RD - WD > 0))
            for (var f = 0; f < Math.min(60, RD - WD); f++)
              (2 == iD && 1 == aW) ||
                (4 == iD && RD < 300) ||
                (Xe(!0, !1), hW[rW] && je(hW[rW], !0));
        })(W);
        break;
      case 5:
        !(function (D) {
          var W = D.getUint8(1);
          if (3 == W) return;
          if (2 == W && ++uf > 10) return;
          var R = document.getElementById("user-error");
          R ||
            ((R = document.createElement("div")).setAttribute(
              "class",
              "user-error",
            ),
            R.setAttribute("id", "user-error"),
            window.document.body.appendChild(R));
          ((R.innerHTML = Tf[W - 1]),
            (R.style.opacity = 1),
            clearTimeout(vf),
            clearInterval(Ff),
            (vf = setTimeout(function () {
              var D = new Date().getTime();
              Ff = setInterval(function () {
                var W = new Date().getTime() - D;
                W > 500
                  ? (clearInterval(Ff), window.document.body.removeChild(R))
                  : (R.style.opacity = 1 - W / 500);
              }, 20);
            }, 1e3)));
        })(W);
        break;
      case 6:
        sj(W);
        break;
      case 49:
        !(function (D) {
          for (var W = OD, R = D.getInt16(1), f = 3, j = 0; j < R; j++) {
            var C = D.getInt32(f),
              e = D.getInt32(f + 4),
              s = D.getFloat32(f + 8),
              G = D.getFloat32(f + 12),
              X = D.getUint8(f + 16),
              N = D.getUint8(f + 17),
              d = D.getFloat32(f + 18),
              i = D.getInt32(f + 22);
            if (((f += 26), nW[C])) 0;
            else {
              var o = Xj(e, X, N),
                M = new PIXI.Sprite(J[o]);
              ((M.x = s),
                (M.y = G),
                (M.width = 2 * W),
                (M.height = 2 * W),
                (M.size = W),
                M.anchor.set(0.5),
                (M.owner = e),
                (M.hp = X),
                (M.maxHP = N),
                (M.creationTurn = i),
                (M.alpha = 1),
                (M.tint = 1 == iD || 2 == iD ? sR(e) : eR(e)),
                MW &&
                  1 == e &&
                  s >= yW.x1 &&
                  s <= yW.x2 &&
                  G >= yW.y1 &&
                  G <= yW.y2 &&
                  J["tower-kh"] &&
                  ((M.texture = J["tower-kh"]), (M.tint = 15642415)),
                (M.lines = []),
                (M.dotId = C),
                l.addChild(M),
                (nW[C] = M),
                M.hp != M.maxHP &&
                  3 != iD &&
                  ((M.healthBar = vj(M)),
                  p.addChild(M.healthBar),
                  (M.healthBar.outer.width =
                    (M.healthBar.width * M.hp) / M.maxHP)),
                d > 0 && Gj(M, d),
                (0 != iD && 3 != iD) || e != rW || ($e = !0),
                Q && (Q.add(M, M.position), 3 == iD && bj(M)));
            }
          }
        })(W);
        break;
      case 7:
        Nj(W);
        break;
      case 50:
        !(function (D) {
          for (var W = D.getInt16(1), R = 3, f = 0; f < W; f++) {
            var j = D.getInt32(R),
              C = D.getInt32(R + 4),
              e = D.getInt32(R + 8),
              s = D.getInt32(R + 12),
              G = D.getInt32(R + 16),
              X = D.getInt32(R + 20);
            R += 24;
            var N = nW[e],
              d = nW[s];
            if (
              (N || console.error("could not find dot", e),
              d || console.error("could not find dot", s),
              tW[j])
            )
              0;
            else {
              var i = Wf(N, d);
              ((i.lineId = j),
                (i.owner = C),
                (i.tint = 1 == iD || 2 == iD ? sR(C) : eR(C)),
                MW && 15642415 == N.tint && (i.tint = 15642415),
                (i.dot1 = N),
                (i.dot2 = d),
                (i.leftZoneId = G),
                (i.rightZoneId = X),
                H.addChild(i),
                (tW[j] = i),
                z && z.addLine(i, N.position, d.position),
                W < 20
                  ? ((i.alpha = 0),
                    anime({
                      targets: i,
                      alpha: 3 == iD && N.isCaptured ? 0.6 : 1,
                      duration: 250,
                      easing: "linear",
                    }))
                  : 3 == iD && N.isCaptured && (i.alpha = 0.6));
            }
          }
        })(W);
        break;
      case 8:
        oj(W, !0);
        break;
      case 20:
        oj(W, !1);
        break;
      case 51:
        !(function (D) {
          for (var W = D.getInt16(1), R = 3, f = 0; f < W; f++)
            R = Mj(D, R, !1, !1);
          var j = D.getInt16(R);
          R += 2;
          for (var f = 0; f < j; f++) R = Mj(D, R, !1, !0);
          var C = D.getInt16(R);
          R += 2;
          for (var f = 0; f < C; f++) {
            var e = 0 == D.getUint8(R);
            R = Mj(D, ++R, !0, e);
          }
        })(W);
        break;
      case 9:
        uj(W);
        break;
      case 10:
        Lj(W);
        break;
      case 52:
        !(function (D) {
          aj(D.getInt32(1));
        })(W);
        break;
      case 11:
        !(function (D) {
          var W = D.getInt16(1),
            R = D.getInt16(3),
            f = D.getInt32(5),
            j = D.getFloat32(9);
          j < 0 && (j = 0);
          for (
            var C = D.getUint8(21), e = [], s = 22, G = "", X = 0;
            X < C;
            X++
          ) {
            ((e[X] = { id: D.getInt32(s), points: D.getInt32(s + 4) }),
              (s += 8));
            var N = R == X;
            if (!vR || X < 5) {
              var d = 1 == iD || 2 == iD ? sR(VW[e[X].id]) : eR(e[X].id);
              G +=
                '<div class="lb-item' +
                (N ? " is-self" : "") +
                '"><span class="color" style="background-color: ' +
                me(d) +
                '"></span><span class="rank">' +
                (X + 1) +
                '.</span><span class="player-name' +
                (X + 1 >= 10 ? " l" : "") +
                '">' +
                lR(JD[e[X].id]) +
                '</span><span class="points">' +
                e[X].points +
                "</span></div>";
            }
          }
          if (
            ((document.getElementById("lb-top").innerHTML = G),
            (document.getElementById("player-count").innerHTML = W),
            (document.getElementById("lb-player-rank").innerHTML = R + 1),
            (document.getElementById("lb-player-points").innerHTML = f),
            (document.getElementById("lb-player-line").style.display =
              R < (vR ? 5 : e.length) ? "none" : "block"),
            !iC)
          ) {
            var i = (100 * j) / yf;
            (1 != iD &&
              ((document.getElementById("map-control-value").innerHTML = _j(
                i > 99.9 ? 100 : i,
              )),
              (document.getElementById("map-control-bar-value").style.width =
                i + "%")),
              2 != iD &&
                3 != iD &&
                Vj < 80 &&
                i >= 80 &&
                !Cj &&
                Pf("You reached 80%, now kill everyone to win!", 2e4),
              (Vj = i));
          }
          4 != iD &&
            (document.getElementById("leaderboard-block").style.display =
              T && !iC ? "none" : "block");
        })(W);
        break;
      case 12:
        !(function (D) {
          var W = D.getInt32(1);
          if (0 == W) ((De = null), (AD.visible = !1));
          else {
            var R = nW[W];
            De = R;
          }
        })(W);
        break;
      case 13:
        !(function (D) {
          var W = D.getInt32(1),
            R = D.getInt32(5),
            f = D.getInt32(9),
            j = D.getInt32(13),
            C = D.getFloat32(17),
            e = D.getFloat32(21),
            s = D.getFloat32(25),
            G = D.getFloat32(29),
            X = D.getInt32(33);
          if (oD[R]) var N = oD[R];
          else {
            if (!$W || (1 != iD && 2 != iD) || f == _W)
              if ($W && 0 == iD && f != rW) var d = "shoot-enemy";
              else var d = "shoot";
            else var d = "shoot-enemy";
            var N = new PIXI.Sprite(J[d]);
            ((N.width = 2 * gD * (NW ? 1.1 : 1)),
              (N.height = 2 * gD * (NW ? 1.1 : 1)),
              N.anchor.set(0.5),
              (N.owner = f),
              (N.creator = j),
              (N.tint = bR(
                1 == iD || 2 == iD ? sR(f) : eR(f),
                "shoot-enemy" == d ? 0 : -0.2,
              )),
              v.addChild(N),
              (N.shootId = R),
              (oD[R] = N));
          }
          ((N.x = C),
            (N.y = e),
            (N.sx = s),
            (N.sy = G),
            (iW || oW) && (N.rotation = Math.atan2(G, s)));
          ((N.initialTurn = W),
            (N.initialX = C),
            (N.initialY = e),
            (N.lifetime = X));
          var i = RD - W;
          (zj(N, i), 0);
        })(W);
        break;
      case 14:
        !(function (D) {
          var W = D.getInt32(1);
          if (oD[W]) {
            var R = oD[W];
            (delete oD[W], v.removeChild(R));
          }
        })(W);
        break;
      case 15:
        Aj(W);
        break;
      case 32:
        Aj(W, !0);
        break;
      case 16:
        xj(W, !0, !1);
        break;
      case 17:
        xj(W, !0, !0);
        break;
      case 18:
        xj(W, !1, !1);
        break;
      case 19:
        xj(W, !1, !0);
        break;
      case 21:
        !(function (D) {
          var W = P;
          P = D.getUint8(1);
          ((w = D.getFloat32(2)), (yD = D.getUint8(6)));
          for (var R = 0, f = 0; f < bD.length; f++)
            ((bD[f] = D.getUint8(7 + f)),
              (R += bD[f]),
              (document.getElementById("skill-bar-" + f).innerHTML =
                Ij('<span class="full"></span>', bD[f]) +
                Ij("<span></span>", _D[f] - bD[f])),
              (document.getElementById("skill-plus-" + f).style.display =
                0 == yD || bD[f] >= _D[f] ? "none" : "block"));
          ((function () {
            for (let D = 0; D < bD.length; D++)
              (bD[D] != lD[D] && $D.push(D), (lD[D] = bD[D]));
          })(),
            yD > 0
              ? ((document.getElementById("upgrade-points").innerHTML = yD),
                (document.getElementById("upgrade-block").style.display =
                  "block"),
                anime({
                  targets: "#upgrade-block",
                  easing: "easeInQuad",
                  left: "16px",
                  duration: 250,
                  complete: function () {
                    yD <= 0 &&
                      ((document.getElementById("upgrade-block").style.left =
                        "-264px"),
                      (document.getElementById("upgrade-block").style.display =
                        "none"));
                  },
                }))
              : (document.getElementById("upgrade-points").innerHTML = yD));
          yD > 0 &&
            0 == R &&
            (function () {
              if ($D.length > 0) {
                document
                  .getElementById("upgrade-block")
                  .classList.add("ask-redo");
                for (var D = [], W = 0; W < bD.length; W++)
                  ((document.getElementById("skill-plus-" + W).style.display =
                    "none"),
                    (D[W] = 0));
                for (
                  var R = 0, W = 0;
                  W < $D.length &&
                  !(D[$D[W]] < _D[$D[W]] && (D[$D[W]]++, ++R >= yD));
                  W++
                );
                for (var W = 0; W < bD.length; W++)
                  document.getElementById("skill-bar-" + W).innerHTML =
                    Ij('<span class="full"></span>', D[W]) +
                    Ij("<span></span>", _D[W] - D[W]);
              }
            })();
          var j = W == P ? w : 1,
            C = !0,
            e = 1e3 / (P - W + 1),
            s = function () {
              (!C &&
                W < P &&
                ((document.getElementById("xp-value").style.width = "0%"),
                W++,
                (document.getElementById("level-value").innerHTML = W),
                (j = W == P ? w : 1)),
                (C = !1));
              var D = {
                targets: "#xp-value",
                width: [
                  document.getElementById("xp-value").style.width,
                  100 * j + "%",
                ],
                easing: "linear",
                duration: e,
              };
              (W < P && (D.complete = s), anime(D));
            };
          s();
          P > W && P >= 32
            ? ((document.getElementById("hide-xp-block").style.display =
                "block"),
              (qj = new Date().getTime()))
            : W >= 32 &&
              new Date().getTime() - qj > 6e4 &&
              (document.getElementById("xp-bar").style.display = "none");
          le = R > 0;
        })(W);
        break;
      case 22:
        !(function (D) {
          var W = D.getInt32(1),
            R = D.getInt32(5);
          0;
          if (oD[R]) {
            var f = oD[R];
            (delete oD[R], v.removeChild(f));
          }
          if (nW[W]) {
            var j = nW[W];
            (j.healthBar ||
              3 == iD ||
              ((j.healthBar = vj(j)), p.addChild(j.healthBar)),
              (j.hp -= 1),
              3 == iD
                ? (j.texture = J["dot" + j.hp + "-" + j.maxHP])
                : (j.healthBar.outer.width =
                    (j.healthBar.width * j.hp) / j.maxHP));
          }
        })(W);
        break;
      case 30:
        !(function (D) {
          var W = D.getInt32(1);
          0;
          if (nW[W]) {
            var R = nW[W];
            if (D.byteLength >= 10) {
              R.maxHP = D.getUint8(5);
              var f = D.getFloat32(6);
              (R.shield || Gj(R, f),
                (R.shield.appearPercent = f),
                (R.shield.lastAppearTurn = -1e3),
                (R.shield.state = 0),
                (R.shield.alpha = 0));
            }
            ((R.hp = R.maxHP),
              3 == iD
                ? (R.texture = J["dot" + R.hp + "-" + R.maxHP])
                : R.healthBar &&
                  (p.removeChild(R.healthBar), delete R.healthBar));
          }
        })(W);
        break;
      case 23:
        document.getElementById("choose-superpower").style.display = "block";
        break;
      case 24:
        !(function (D) {
          BD = D.getFloat32(1);
          var W = vD;
          ((vD = 1 == D.getUint8(5)),
            Uj(),
            !W &&
              vD &&
              4 != pD &&
              6 != pD &&
              anime({
                targets: "#superpower-fuel-value",
                width: ["100%", "0%"],
                easing: "linear",
                duration: 1e3 * fR[pD],
              }));
        })(W);
        break;
      case 25:
        var f = W.getInt32(1),
          j = W.getInt32(5);
        (CR[j] || eR(j), (CR[f] = CR[j]), j == rW && (mW = f));
        break;
      case 26:
        !(function (D) {
          var W = D.getInt32(1),
            R = D.getFloat32(5),
            f = D.getFloat32(9),
            j = D.getFloat32(13),
            C = D.getFloat32(17),
            e = new PIXI.Sprite(J.flashbang);
          (e.anchor.set(0.5),
            e.position.set(R, f),
            (e.width = 0.75 * YD),
            (e.height = 0.75 * YD),
            v.addChild(e));
          var s = 0;
          W == rW
            ? (s = 0.5)
            : 1 == iD && VW[W] == _W
              ? (s = 0.5)
              : T && (s = 0.5);
          anime({
            targets: e,
            duration: 1500,
            x: j,
            y: C,
            rotation: 2 * Math.PI,
            easing: "easeOutCubic",
            complete: (function (D) {
              return function () {
                (v.removeChild(D),
                  anime({
                    targets: o,
                    alpha: [s, 1],
                    easing: "easeInQuint",
                    duration: 5e3,
                  }));
              };
            })(e),
          });
        })(W);
        break;
      case 43:
        !(function (D) {
          D.getInt32(1);
          var W = D.getFloat32(5),
            R = D.getFloat32(9),
            f = D.getFloat32(13),
            j = D.getFloat32(17),
            C = new PIXI.Sprite(J.emp);
          (C.anchor.set(0.5),
            C.position.set(W, R),
            (C.width = 0.75 * YD),
            (C.height = 0.75 * YD),
            v.addChild(C),
            anime({
              targets: C,
              duration: 1500,
              x: f,
              y: j,
              rotation: 2 * Math.PI,
              easing: "easeOutCubic",
              complete: (function (D) {
                return function () {
                  setTimeout(function () {
                    (v.removeChild(D), Pj(D.x, D.y, 6));
                  }, 1400);
                };
              })(C),
            }));
        })(W);
        break;
      case 53:
        !(function (D) {
          var W = D.getInt32(1),
            R = D.getFloat32(5),
            f = D.getFloat32(9),
            j = D.getFloat32(13),
            C = D.getFloat32(17),
            e = new PIXI.Sprite(J.grenade);
          ((e.tint = eR(W)),
            e.anchor.set(0.5),
            e.position.set(R, f),
            (e.width = YD),
            (e.height = YD),
            v.addChild(e),
            anime({
              targets: e,
              duration: 1500,
              x: j,
              y: C,
              rotation: 2 * Math.PI,
              easing: "easeOutCubic",
              complete: (function (D) {
                return function () {
                  setTimeout(function () {
                    (v.removeChild(D), Pj(D.x, D.y, 6));
                  }, 1400);
                };
              })(e),
            }));
        })(W);
        break;
      case 27:
        !(function (D) {
          var W = D.getInt32(1),
            R = D.getFloat32(5),
            f = D.getFloat32(9),
            j = new PIXI.Sprite(J.portal1);
          ((j.width = 2 * YD),
            (j.height = 2 * YD),
            j.anchor.set(0.5),
            hW[W]
              ? j.position.set(hW[W].position.x, hW[W].position.y)
              : j.position.set(-1e4, -1e4));
          F.addChildAt(j, 0);
          var C = new PIXI.Sprite(J.portal2);
          ((C.width = 2 * YD),
            (C.height = 2 * YD),
            C.anchor.set(0.5),
            C.position.set(R, f),
            F.addChildAt(C, 1));
          var e = hW[W] ? hW[W].scale.x : 1,
            s = hW[W] ? hW[W].scale.y : 1;
          anime({
            targets: hW[W] ? hW[W].scale : { x: 1, y: 1 },
            x: 0,
            y: 0,
            easing: "easeInCubic",
            duration: 500 * fR[5],
            complete: (function (D, j) {
              return function () {
                (F.removeChild(D),
                  hW[W]
                    ? (hW[W] && hW[W].position.set(R, f),
                      anime({
                        targets: hW[W] ? hW[W].scale : { x: 0, y: 0 },
                        x: e,
                        y: s,
                        easing: "easeOutCubic",
                        duration: 500 * fR[5],
                        complete: (function (D) {
                          return function () {
                            (F.removeChild(D), hW[W] && hW[W].scale.set(1, 1));
                          };
                        })(j),
                      }))
                    : F.removeChild(j));
              };
            })(j, C),
          });
        })(W);
        break;
      case 28:
        !(function (D) {
          ((FD = D.getInt32(1)),
            2 != iD || T
              ? 4 == iD &&
                0 != FD &&
                (hW[rW] && (hW[rW].visible = !1),
                (document.getElementById("gm-1v1-lobby").style.display =
                  "none"),
                document
                  .getElementById("chat-block")
                  .classList.remove("typing"),
                document
                  .getElementById("chat-block")
                  .classList.remove("gm-1v1-lobby"),
                document.getElementById("chat-input").blur(),
                (document.getElementById("spectate-1v1-ui").style.display =
                  "block"))
              : ((T = hW[rW].position) || (T = { x: qD / 2, y: UD / 2 }),
                (u = -1e3),
                (hW[rW].visible = !1),
                (hD = -1),
                (document.getElementById("buy-screen").style.display = "none"),
                Pf("You are spectating until end of round", 1e4),
                (Yj = setTimeout(function () {
                  (2 == aW &&
                    Pf(
                      (vR ? "Tap" : "Click") +
                        " anywhere to spectate next teammate",
                      1e4,
                    ),
                    (Yj = null));
                }, 1e4))));
          HW &&
            of &&
            iC &&
            0 == FD &&
            setTimeout(function () {
              oC(2);
            }, 3e3);
        })(W);
        break;
      case 29:
        !(function (D) {
          var W = D.getInt32(1),
            R = KR(D, 5),
            f = D.getInt32(6 + 2 * R.length),
            j = -1;
          D.byteLength >= 6 + 2 * R.length + 4 + 4 - 1 &&
            (j = D.getInt32(6 + 2 * R.length + 4));
          var C = 0;
          D.byteLength >= 6 + 2 * R.length + 4 + 4 + 1 &&
            ((C = D.getUint8(6 + 2 * R.length + 4 + 4)), (kD[W] = C));
          0;
          ((JD[W] = pR(R, " ").substring(0, 12)),
            (W != rW || "?skin-editor" !== window.location.search) &&
              (TD[W] = f));
          hW[W] && (hW[W].usernameText.text = JD[W]);
          -1 != j && ((VW[W] = j), W == rW && (_W = j));
          2 == iD &&
            (delete CR[W],
            W == rW && ((AD.tint = eR(rW)), (xD.tint = eR(rW))),
            hW[W] && WC(W));
          C > 0 && W == rW && W > 0 && hW[rW] && WC(W);
        })(W);
        break;
      case 31:
        !(function (D) {
          var W = D.getInt32(1);
          if (0 != W)
            var R = 1 == iD || 2 == iD ? sR(W) : eR(W),
              f = (16711680 & R) >> 16,
              j = (65280 & R) >> 8,
              C = 255 & R,
              e = 255;
          else
            var f = 0,
              j = 0,
              C = 0,
              e = 0;
          var s = 5,
            G = [];
          for (; s + 3 <= D.byteLength; ) {
            var X = D.getUint8(s),
              N = D.getUint8(s + 1),
              d = D.getUint8(s + 2);
            (G.push({ y: X, x1: N, x2: d }), (s += 3));
          }
          0 != W || iC || L.data.set(E.data);
          ((function (D, W, R, f, j, C) {
            for (var e = 0; e < D.length; e++)
              for (var s = D[e].x1; s <= D[e].x2; s++) {
                var G = 4 * (D[e].y * E.width + s);
                (C &&
                  0 == E.data[G + 0] &&
                  0 == E.data[G + 1] &&
                  0 == E.data[G + 2] &&
                  255 == E.data[G + 3]) ||
                  ((E.data[G + 0] = W),
                  (E.data[G + 1] = R),
                  (E.data[G + 2] = f),
                  (E.data[G + 3] = j));
              }
          })(G, f, j, C, e, vW),
            Oj && clearTimeout(Oj));
          Oj = setTimeout(function () {
            if (
              (a.putImageData(E, 0, 0), gj && clearInterval(gj), 0 == W && !iC)
            ) {
              var D = 0;
              gj = setInterval(function () {
                (D++,
                  a.putImageData(D % 2 == 0 ? E : L, 0, 0),
                  D >= 10 && clearInterval(gj));
              }, 250);
            }
          }, 100);
        })(W);
        break;
      case 34:
        !(function (D) {
          D.getUint8(1);
          var W = D.getFloat32(2),
            R = D.getFloat32(6),
            f = D.getFloat32(10),
            j = (D.getFloat32(14), (100 * W) / yf);
          1 == iD &&
            document.getElementById("respawn-max-control-label") &&
            (document.getElementById("respawn-max-control-label").innerHTML =
              "Territory  built by you: ");
          2 != iD &&
            ((document.getElementById("respawn-max-control").innerHTML = _j(j)),
            (document.getElementById("respawn-max-score").innerHTML =
              Math.floor(R)));
          document.getElementById(
            "respawn-earned-coins" + (2 == iD ? "-gm2" : ""),
          ).innerHTML =
            SD || aD || f < 1
              ? Math.floor(f)
              : '<span style="text-decoration: line-through;">' +
                Math.floor(f) +
                "</span> 0";
          ((document.getElementById(
            "respawn-panel-earnings" + (2 == iD ? "-gm2" : ""),
          ).style.display = "table-cell"),
            BR &&
              !Ae &&
              ((document.getElementById(
                "respawn-promo" + (2 == iD ? "-gm2" : ""),
              ).innerHTML =
                '<img style="cursor: pointer;" onclick="defly.showMyAccount();" src="img/premium-inc.png">'),
              (document.getElementById(
                "respawn-promo" + (2 == iD ? "-gm2" : ""),
              ).style.backgroundColor = "transparent")));
          if (!Ae && (SD || aD) && !BR && ND > 5) {
            var C = Math.random() < 0.5;
            ((document.getElementById(
              "respawn-feedback" + (2 == iD ? "-gm2" : ""),
            ).style.display = C ? "none" : "block"),
              (document.getElementById(
                "respawn-get-premium" + (2 == iD ? "-gm2" : ""),
              ).style.display = C ? "block" : "none"));
          }
        })(W);
        break;
      case 35:
        !(function (D) {
          var W = iC && 1 == U;
          2 == iD && ((gW = qW), (KW = WR));
          var R = D.getUint8(1);
          zW = D.getUint8(2);
          for (var f = 3, j = {}, C = 0; C < zW; C++) {
            var e = D.getInt32(f);
            2 != iD &&
              !tj &&
              0 == C &&
              e > 1 &&
              (gW.splice(0, 0, 5066061), KW.splice(0, 0, "Walls"), (tj = !0));
            var s = D.getFloat32(f + 4);
            s < 0 && (s = 0);
            var G = 1 == D.getUint8(f + 8),
              X = D.getUint8(f + 9);
            f += 10;
            for (var N = [], d = 0; d < X; d++) {
              var i = D.getInt32(f);
              ((f += 4), N.push(i));
            }
            j[e] = { mapPercent: s, members: N, available: G };
          }
          var o = '<tr class="team-name">';
          for (var M in j) {
            var y = gW[M - 1];
            (16252714 == y && (y = 13817893),
              (o +=
                "<td" +
                (W ? ' style="background-color: ' + me(y) + ';"' : "") +
                ">" +
                KW[M - 1] +
                "</td>"));
          }
          if (1 == iD)
            for (var M in ((o += '</tr><tr class="map-percent">'), j)) {
              var $ = j[M];
              o += "<td>" + _j($.mapPercent ? $.mapPercent : 0) + "%</td>";
            }
          if (!W)
            for (var M in ((o += '</tr><tr class="player-count">'), j))
              (j[M].members || console.error(j, M, j[M]),
                (o +=
                  "<td>" + j[M].members.length + "/" + R + " players</td>"));
          for (var M in ((o += '</tr><tr class="player-names">'), j)) {
            var $ = j[M];
            if (((o += "<td>"), HW && W && $.members.length > 6)) {
              for (var b = [], C = 0; C < 7; C++) {
                var l;
                do {
                  l = Math.floor(Math.random() * $.members.length);
                } while (-1 !== b.indexOf(l));
                b.push(l);
              }
              for (var H = [], C = 0; C < b.length; C++)
                H.push($.members[b[C]]);
              $.members = H;
            }
            for (var C = 0; C < Math.min($.members.length, 6); C++) {
              var c = $.members[C],
                p = JD[c] ? JD[c] : "Unknown";
              (C > 0 && (o += "<br />"), (o += lR(p)));
            }
            ($.members.length > 6 && (o += "<br />..."), (o += "</td>"));
          }
          if (((o += "</tr><tr>"), !W)) {
            for (var M in ((o += '<tr id="team-choice-buttons">'), j)) {
              var y = gW[M - 1];
              (16252714 == y && (y = 13817893),
                j[M].available
                  ? (o +=
                      '<td><button class="button" style="background-color: ' +
                      me(y) +
                      '" onclick="defly.selectTeam(' +
                      M +
                      ');">Select</button></td>')
                  : (o +=
                      '<td><button class="button disabled" style="background-color: ' +
                      me(y) +
                      '">Unavailable</button></td>'));
            }
            o += "</tr>";
          }
          if (W) {
            var B = document.createElement("table");
            (B.setAttribute("id", "admin-player-list"),
              (B.innerHTML = o),
              document.body.appendChild(B));
          } else
            ((document.getElementById("team-choice-table").innerHTML = o),
              (document.getElementById("team-choice-loading").style.display =
                "none"),
              (document.getElementById("choose-team-popup").style.display =
                "block"),
              clearTimeout(nj),
              (nj = setTimeout(rj, lW ? 1e3 : 1e4)),
              document.getElementById("youtube-live") &&
                (document.getElementById("youtube-live").style.display =
                  "none"));
          HW &&
            !of &&
            ((of = setInterval(function () {
              oC(5);
            }, 6e4)),
            (Mf = setInterval(function () {
              (oC(8),
                setTimeout(function () {
                  document.body.removeChild(
                    document.getElementById("admin-player-list"),
                  );
                }, 1e4));
            }, 6e4)));
        })(W);
        break;
      case 36:
        Tj(W);
        break;
      case 37:
        Tj(W, !0);
        break;
      case 38:
        !(function (D) {
          var W = 1,
            R = eD >= 1 ? 2 : 1;
          for (; W + 4 <= D.byteLength; ) {
            var f = D.getFloat32(W);
            (1 != iD ||
              R != _W ||
              iC ||
              ((document.getElementById("map-control-value").innerHTML = _j(
                f > 99.9 ? 100 : f,
              )),
              (document.getElementById("map-control-bar-value").style.width =
                f + "%")),
              (W += 4));
            var j = document.getElementById(
              "map-control-bar-team-" + (R - (eD >= 1 ? 0 : 1)),
            );
            (j && (j.style.width = f + "%"), R++);
          }
        })(W);
        break;
      case 39:
        !(function (D) {
          if (GW) return;
          var W = lR(pR(KR(D, 1), ""));
          if (iC) {
            var R = W.match(/^(.* joined the game in team )#([1-9])$/);
            R && (W = R[1] + KW[parseInt(R[2]) - 1]);
          }
          rf(W, eW ? "info-dark" : "info");
        })(W);
        break;
      case 40:
        !(function (D) {
          if (4 == iD) {
            var W = D.getInt32(1),
              R = D.getInt32(5),
              f = D.byteLength >= 10 && 1 == D.getUint8(9);
            ((document.getElementById("gm-1v1-result-title").innerHTML = f
              ? "Match cancelled (opponent disconnected)"
              : 0 == W
                ? "No winner, rematch?"
                : W == rW
                  ? "You defeated " + lR(JD[R])
                  : "You lost to " + lR(JD[W])),
              (document.getElementById("respawn-earned-coins-gm4").innerHTML = f
                ? 0
                : W == rW
                  ? 10
                  : 0),
              (document.getElementById(
                "respawn-total-earned-coins-gm4",
              ).innerHTML = 10 * nD));
          } else {
            document.getElementById("game-won") &&
              document.body.removeChild(document.getElementById("game-won"));
            var j = Math.round((1 * D.getInt32(1)) / 60),
              C = document.createElement("div");
            (C.setAttribute("id", "game-won"),
              eW && (C.style.color = "white"),
              document.body.appendChild(C),
              (Cj = !0));
            var e = C;
            if (!T) {
              e = document.createElement("div");
              var s = document.createElement("div");
              s.className = "table-container";
              var G = document.createElement("table"),
                X = document.getElementById("lb-player-points").innerHTML,
                N =
                  document.getElementById("map-control-value").innerHTML + "%",
                d = RD / 60;
              dD = d;
              var i = Math.floor(d / 60),
                o = Math.floor(d % 60),
                M = (i > 0 ? i + " min. " : "") + o + " s";
              ((G.innerHTML =
                '<tr><td class="stat">Score:</td><td class="value" >' +
                X +
                '</td></tr><tr><td class="stat">Map controlled:</td><td class="value">' +
                N +
                '</td></tr><tr><td class="stat">Time Alive:</td><td class="value">' +
                M +
                '</td></tr><tr><td class="stat">Kills:</td><td class="value">' +
                nD +
                "</td></tr>"),
                (SD || aD) &&
                  (G.innerHTML +=
                    '<tr><td class="stat">Coins earned:</td><td class="value"><span>' +
                    Hs(iD, X) +
                    '</span> <img src="img/coin.png"></td></tr>'),
                C.appendChild(e),
                s.appendChild(G),
                C.appendChild(s));
              var y = document.createElement("div");
              y.className = "buttons";
              var $ = document.createElement("button"),
                b = document.createElement("button");
              ($.setAttribute("type", "button"),
                b.setAttribute("type", "button"),
                ($.className = "back button"),
                (b.className = "button homepage"),
                ($.innerHTML = "Keep playing"),
                (b.innerHTML = "Back to homepage"),
                y.appendChild($),
                y.appendChild(b),
                C.appendChild(y),
                $.addEventListener("click", function () {
                  ((s.style.display = "none"), (y.style.display = "none"));
                }),
                b.addEventListener("click", OR));
            }
            (anime({
              targets: C,
              delay: 1e3,
              opacity: [0, 1],
              easing: "linear",
              duration: 500,
            }),
              setInterval(function () {
                (j--,
                  (e.innerHTML =
                    (T
                      ? "Game has been won!"
                      : "Congratulations, You won the game !") +
                    '<div class="sub"> (server will restart in ' +
                    j +
                    " seconds...)</div>"));
              }, 1e3),
              T ||
                (!(function () {
                  Kf = new PIXI.Container();
                  (window.innerWidth, window.innerHeight);
                  for (
                    var D = 0.05 * window.innerWidth,
                      W = 0.12 * window.innerWidth,
                      R = -Math.PI / 2,
                      f = R - Math.PI / 8,
                      j = R + Math.PI / 8,
                      C = 0;
                    C < 300;
                    C++
                  ) {
                    var e = new PIXI.Sprite(J.confetti),
                      s =
                        (window.innerHeight / 40) *
                        ((d = 1.33), (N = 0.66) + Math.random() * (d - N));
                    ((e.size = s),
                      (e.width = s),
                      (e.height = s / 2),
                      (e.x =
                        C < 150
                          ? 0.25 * window.innerWidth
                          : 0.75 * window.innerWidth),
                      (e.y = window.innerHeight));
                    var G =
                        Math.random() * (j - f) +
                        f +
                        (C < 150 ? 0 : (0 * -Math.PI) / 2),
                      X = Math.random() * (W - D) + D;
                    ((e.sx = Math.cos(G) * X),
                      (e.sy = Math.sin(G) * X),
                      (e.tint =
                        (jj(30, 255) << 16) + (jj(30, 230) << 8) + jj(30, 230)),
                      (e.r = s),
                      (e.d = 300 * Math.random() + 11),
                      (e.tilt = Math.floor(33 * Math.random()) - 11),
                      (e.tiltAngleIncremental = 0.07 * Math.random() + 0.05),
                      (e.tiltAngle = 0),
                      e.anchor.set(0.5),
                      Kf.addChild(e));
                  }
                  var N, d;
                  (clearInterval(Dj),
                    (Dj = setInterval(function () {
                      for (var D = 0; D < Kf.children.length; D++) {
                        var W = Kf.children[D];
                        ((W.x += W.sx),
                          (W.y += W.sy),
                          (W.sx *= 0.9),
                          (W.sy *= 0.9),
                          (W.tiltAngle += W.tiltAngleIncremental),
                          (W.y += (Math.cos(W.d) + 3 + W.r / 2) / 2),
                          (W.tilt = 15 * Math.sin(W.tiltAngle - D / 3)),
                          (W.rotation = W.tilt / 30 + Math.PI / 2),
                          (W.width =
                            W.size *
                            (0.8 * Math.abs(Math.sin(W.tiltAngle)) + 0.2)),
                          (W.height =
                            (W.size / 2) *
                            (0.8 * Math.abs(Math.cos(W.tiltAngle)) + 0.2)));
                      }
                    }, 20)));
                })(),
                setTimeout(function () {
                  (clearInterval(Dj), (Kf = null));
                }, 1e4)));
          }
        })(W);
        break;
      case 54:
        !(function (D) {
          var W = D.getInt32(1);
          W == rW
            ? Pf("You reached 80%, now kill everyone to win!", 2e4, !0)
            : 0 == W || W == rW || T
              ? 0 != W ||
                0 == ej ||
                T ||
                Pf("Your position is no longer being shown!", 5e3, !0)
              : Pf(
                  "A player reached 80%, your position is shown to them!",
                  2e4,
                  !0,
                );
          ej = W;
        })(W);
        break;
      case 41:
        !(function (D) {
          var W = D.getInt32(1),
            R = KR(D, 5);
          if (-2 == W) return void Pf(R, 5e3);
          if (4 == iD && 0 == W && R.startsWith("1v1RESULT/")) {
            var f = R.split("/"),
              j = 1 == parseInt(f[1]),
              C = 2 == parseInt(f[1]),
              e = parseInt(f[2]),
              s = parseInt(f[3]),
              G = e == rW || s == rW;
            return void rf(
              C
                ? e == rW || s == rW
                  ? "Your match was cancelled"
                  : "Match between " +
                    lR(JD[e]) +
                    " and " +
                    lR(JD[s]) +
                    " was cancelled"
                : j
                  ? (e == rW ? "You" : lR(JD[e])) +
                    " and " +
                    (s == rW ? "you" : lR(JD[s])) +
                    " stupidly collided"
                  : (s == rW ? "You are " : lR(JD[s]) + " is ") +
                    "victorious over " +
                    (e == rW ? "you" : lR(JD[e])),
              G ? "bold" : eW ? "info-dark" : "info",
            );
          }
          0 == W
            ? (R = pR(R, ""))
            : -1 != W && 0 != W && W != rW && (R = pR(R, "$#&@%"));
          -1 != W && 0 != W && (R = lR(R));
          -1 == W
            ? rf(R, "system")
            : 0 != W || GW
              ? R.length > 0 &&
                !sW &&
                rf(
                  '<span class="name">' +
                    lR(JD[W]) +
                    ": </span><span>" +
                    R +
                    "</span>",
                )
              : rf(R, eW ? "info-dark" : "info");
        })(W);
        break;
      case 42:
        !(function (D) {
          var W = D.getInt32(1),
            R = D.getFloat32(5),
            f = D.getFloat32(9),
            j = D.getFloat32(13);
          switch (W) {
            case 0:
              var C = "capture-blue-A";
              break;
            case 1:
              var C = "capture-blue-B";
          }
          var e = new PIXI.Graphics();
          (e.position.set(R, f),
            (e.visible = !1),
            (e.alpha = 0.5),
            l.addChild(e));
          var s = new PIXI.Sprite(J[C]);
          (s.position.set(R, f),
            (s.width = 2 * j),
            (s.height = 2 * j),
            s.anchor.set(0.5),
            l.addChild(s),
            (_f[W] = {
              x: R,
              y: f,
              type: W,
              radius: j,
              progress: e,
              sprite: s,
            }));
          var G = document.getElementById("minimap-target-positions");
          if (R >= -12 && f >= -12 && R <= qD + 12 && f <= UD + 12) {
            var X = document.createElement("div");
            ((X.innerHTML = 0 == W ? "A" : "B"),
              (X.style.left = (R / qD) * 100 + "%"),
              (X.style.top = (f / UD) * 100 + "%"),
              G.appendChild(X));
          }
        })(W);
        break;
      case 44:
        !(function (D) {
          var W = aW;
          ((aW = D.getUint8(1)), (EW = D.getFloat32(2)), 0);
          if (
            ((document.getElementById("countdown").style.display = "block"),
            fj(),
            W != aW)
          )
            if (1 == aW)
              (Pf("Round will start shortly", 1e3 * (EW - 1)),
                iC ||
                  ((T = null),
                  (FD = 0),
                  hW[rW] && (hW[rW].visible = !0),
                  (De = null),
                  (document.getElementById("respawn-gm2").style.display =
                    "none"),
                  (document.getElementById("bs-kills").innerHTML = nD),
                  (document.getElementById("bs-deaths").innerHTML = tD),
                  (document.getElementById("bs-rounds-won").innerHTML =
                    ZD + "/" + hD),
                  (document.getElementById("buy-screen").style.display =
                    "block"),
                  (nC = [!1, !1, !1, !1]),
                  rC()));
            else if (2 == aW)
              Pf(
                2 == VW[rW]
                  ? "Protect the blue bomb spots or kill every red player to win"
                  : "Plant the bomb at blue spots or kill every blue player to win",
                1e4,
              );
            else if (3 == aW) {
              var R = D.getUint8(6),
                f = D.getUint8(7);
              (2 == f && ((rD = !0), (mD = new Date().getTime())),
                Pf(Vf[(R == _W ? 0 : 4) + f], 5e3),
                R == _W && ZD++,
                hD++,
                (document.getElementById("countdown-value").className = ""),
                (document.getElementById(
                  "countdown-bomb-message",
                ).style.display = "none"),
                (document.getElementById("respawn-gm2").style.display = "none"),
                "undefined" != typeof gtag &&
                  gtag("event", "RoundEnded", {
                    event_category: "Game",
                    event_label: R == _W ? "Win" : "Lose",
                  }));
            } else
              4 == aW &&
                (Pf(
                  2 == VW[rW]
                    ? "The bomb has been planted! Defuse it by staying still inside the bomb spot"
                    : "Your team planted the bomb, defend it until the countdown reaches 0",
                  1e4,
                ),
                (document.getElementById("countdown-value").className =
                  "animated pulse bigger"),
                (document.getElementById(
                  "countdown-bomb-message",
                ).style.display = "block"));
          Yj && (clearTimeout(Yj), (Yj = null));
        })(W);
        break;
      case 45:
        !(function (D) {
          var W = D.getUint8(1),
            R = _f[D.getUint8(2)],
            f = D.getInt32(3),
            j = R.progress;
          0 == W
            ? (j.clear(),
              (j.visible = !0),
              j.animInterval && clearInterval(j.animInterval),
              (j.startTime = new Date().getTime()),
              (j.animInterval = setInterval(function () {
                var D = new Date().getTime() - j.startTime;
                j.clear();
                var W = Math.min(D, f) / f;
                (4 == aW && (W = 1 - W),
                  W > 0 &&
                    (j.beginFill(gW[2]),
                    j.arc(
                      0,
                      0,
                      R.radius,
                      -Math.PI / 2,
                      -Math.PI / 2 + 2 * Math.PI * W,
                    ),
                    j.lineTo(0, 0),
                    j.endFill()),
                  D > f &&
                    (clearInterval(j.animInterval),
                    delete j.animInterval,
                    delete j.startTime));
              }, 20)))
            : 1 == W
              ? (R.progress.visible = !1)
              : 2 == W &&
                (j.animInterval && clearInterval(j.animInterval),
                j.clear(),
                j.beginFill(gW[2]),
                j.arc(0, 0, R.radius, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI),
                j.lineTo(0, 0),
                j.endFill());
        })(W);
        break;
      case 46:
        !(function (D) {
          var W = D.getFloat32(1);
          document.getElementById("money-left-gm2").innerHTML = W;
          var R = D.getFloat32(5);
          document.getElementById("money-spent-gm2").innerHTML = R;
          var f = D.getFloat32(9);
          document.getElementById("money-earned-gm2").innerHTML = f;
          for (var j = D.getUint8(13), C = 0; C <= 5; C++)
            document.getElementById("vehicule-" + C + "-gm2").className =
              j == C ? "selected" : "";
          ((document.getElementById("gear-100-gm2").innerHTML = D.getUint8(14)),
            (document.getElementById("gear-101-gm2").innerHTML =
              D.getUint8(15)),
            (document.getElementById("gear-102-gm2").innerHTML =
              D.getUint8(16)),
            (document.getElementById("gear-103-gm2").innerHTML =
              D.getUint8(17)),
            (document.getElementById("gear-104-gm2").innerHTML =
              D.getUint8(18)),
            Sf());
        })(W);
        break;
      case 47:
        !(function (D) {
          var W = D.getInt32(1);
          document.getElementById("respawn-button").innerHTML =
            W > 0 ? "Respawn<div>at level " + W + "</div>" : "Respawn";
        })(W);
        break;
      case 48:
        !(function (D) {
          var W = D.getUint8(1);
          Qf = [];
          for (var R = 2, f = "", j = 0; j < W; j++) {
            var C = D.getUint8(R),
              e = KR(D, R + 1);
            ((R += 2 + 2 * e.length),
              Qf.push({ id: C, name: e }),
              (f +=
                '<div onclick="defly.voteForMap(' + j + ');">' + e + "</div>"));
          }
          (console.log("received map to vote for", Qf),
            (document.getElementById("map-vote-candidates").innerHTML = f),
            (document.getElementById("map-vote").style.display = "block"));
        })(W);
        break;
      case 55:
        ((document.getElementById("spawn-lose").style.display = "block"),
          (document.getElementById("respawn-button").style.display = "none"));
        break;
      case 56:
        !(function (D) {
          ((yW = {
            x1: D.getFloat32(1),
            y1: D.getFloat32(5),
            x2: D.getFloat32(9),
            y2: D.getFloat32(13),
          }),
            (MW = !0),
            (J["tower-kh"] = PIXI.Texture.fromImage("img/tower-kh.png")));
        })(W);
        break;
      case 57:
        !(function (D) {
          if (tj) return;
          for (
            var W = KR(D, 1).replace(/ +/g, "").split("-"), R = 0;
            R < W.length;
            R++
          ) {
            var f = parseInt(W[R]);
            isFinite(f) &&
              f >= 1 &&
              f <= OW.length &&
              ((gW[R] = OW[f - 1]), DR || (KW[R] = UW[f - 1]));
          }
        })(W);
        break;
      case 58:
        !(function (D) {
          var W = D.getInt32(1),
            R = D.getFloat32(5),
            f = D.getFloat32(9),
            j = D.getUint8(13) > 0,
            C = D.getFloat32(14),
            e = D.getFloat32(18);
          if ((console.log("INPUT", W, j, R, f, C, e), hW[FD])) {
            var s = new PIXI.Sprite(J.shoot);
            (s.anchor.set(0.5),
              isFinite(C)
                ? ((s.width = s.height = 0.2 * YD),
                  (s.tint = 255),
                  (s.x = C),
                  (s.y = e))
                : ((s.width = s.height = 0.1 * YD),
                  (s.tint = 16711680),
                  (s.x = hW[FD].x + Math.cos(R) * f),
                  (s.y = hW[FD].y + Math.sin(R) * f)),
              F.addChild(s),
              anime({
                targets: s,
                alpha: 0,
                easing: "linear",
                duration: 500,
                complete: function () {
                  F.removeChild(s);
                },
              }));
            var G =
              hW[FD].filters && hW[FD].filters.length > 0
                ? hW[FD].filters[0]
                : null;
            (G ||
              ((G = new PIXI.filters.ColorMatrixFilter()),
              (hW[FD].filters = [G])),
              j ? G.brightness(2) : G.reset());
          }
        })(W);
        break;
      case 59:
        !(function (D) {
          if (tj) return;
          for (var W = KR(D, 1).split(";"), R = 0; R < W.length; R++)
            KW[R] = W[R];
          DR = !0;
        })(W);
        break;
      case 60:
        !(function (D) {
          var W = !1;
          if (!If) {
            if (
              ((document.getElementById("homepage").style.display = "none"),
              (document.getElementById("homepage").style.display = "none"),
              Af(),
              sW ||
                rf(
                  SD || aD
                    ? "Welcome to the 1v1 lobby. Press ENTER to chat."
                    : "Welcome to the 1v1 lobby. Chat is disabled for anonymous players. Sign-in with an account to use the chat.",
                  eW ? "info-dark" : "info",
                ),
              (W = !0),
              document
                .getElementById("gm-1v1-button-continue")
                .addEventListener("click", zf),
              document
                .getElementById("gm-1v1-button-back")
                .addEventListener("click", OR),
              document
                .getElementById("gm-1v1-button-back2")
                .addEventListener("click", OR),
              document
                .getElementById("back-to-1v1-lobby-button")
                .addEventListener("click", function () {
                  (uC(-1),
                    Af(),
                    "undefined" != typeof aiptag &&
                      aiptag.cmd.display.push &&
                      !Ae &&
                      Date.now() - VD > 3e4 &&
                      (aiptag.cmd.display.push(function () {
                        aipDisplayTag.display("defly-io_300x250");
                      }),
                      (VD = Date.now())));
                }),
              document
                .getElementById("spectate-1v1-previous-button")
                .addEventListener("click", function () {
                  uC(0, !0);
                }),
              document
                .getElementById("spectate-1v1-next-button")
                .addEventListener("click", function () {
                  uC(0, !1);
                }),
              document.getElementById("gm-1v1-players-header"))
            ) {
              let D = document
                .getElementById("gm-1v1-players-header")
                .getElementsByTagName("th");
              for (let W = 0; W < D.length; W++)
                D[W].addEventListener("click", function () {
                  qf(W);
                });
            }
            ("undefined" != typeof aiptag &&
              aiptag.cmd.display.push &&
              !Ae &&
              (aiptag.cmd.display.push(function () {
                aipDisplayTag.display("defly-io_300x250");
              }),
              (VD = Date.now())),
              (If = !0));
          }
          for (var R = D.getInt32(1), f = 5, j = 0; j < R; j++) {
            var C = D.getInt32(f),
              e = D.getInt32(f + 4),
              s = D.getInt32(f + 8),
              G = D.getUint8(f + 12);
            f += 13;
            var X = JD[C];
            (W ||
              QW[C] ||
              rf(lR(X) + " entered the lobby", eW ? "info-dark" : "info"),
              (QW[C] = { name: X, kills: e, deaths: s, status: G }),
              Wj == C &&
                ((Rj && 1 == G) || (!Rj && 0 == G)) &&
                (document.getElementById(
                  "gm-1v1-confirm-duel",
                ).style.visibility = "hidden"));
          }
          Uf();
        })(W);
        break;
      case 61:
        !(function (D) {
          var W = D.getInt32(1);
          (rf(lR(QW[W].name) + " left the lobby", eW ? "info-dark" : "info"),
            delete QW[W],
            Uf(),
            delete CR[W],
            delete JD[W],
            Wj == W &&
              (document.getElementById("gm-1v1-confirm-duel").style.visibility =
                "hidden"));
        })(W);
        break;
      case 62:
        !(function (D) {
          var W = D.getInt32(1);
          W && rf(lR(QW[W].name) + " is challenging you!", "bold");
          var R = D.getInt32(5),
            f = "";
          for (let W = 0; W < R; W++) {
            let R = D.getInt32(9 + 4 * W);
            f +=
              '<div><div class="duel-text">' +
              lR(QW[R].name) +
              ' is challenging you, accept?</div> <div onclick="if (event.isTrusted) defly.answerChallenge(' +
              R +
              ', true);" class="button orange">YES</div> <div onclick="if (event.isTrusted) defly.answerChallenge(' +
              R +
              ', false);" class="button">NO</div></div>';
          }
          document.getElementById("gm-1v1-duel-list").innerHTML = f;
        })(W);
        break;
      case 63:
        !(function (D) {
          var W = D.getInt32(1),
            R = D.getUint8(5);
          R < 2 &&
            (rf(
              lR(QW[W].name) +
                (R ? " accepted" : " rejected") +
                " your challenge",
              "bold",
            ),
            (QW[W].challenged = !1),
            Uf());
          if (1 == R || 2 == R)
            for (var W in ((BW = W), QW)) QW[W].challenged = !1;
        })(W);
        break;
      case 64:
        !(function (D) {
          var W = KR(D, 1)
            .replace(/[ ,-]+/g, " ")
            .split(" ");
          ID = [];
          for (var R = 0; R < W.length; R++) {
            var f = parseInt(W[R]);
            ff[f] ? ID.push(f) : console.error("Skin id does not exists", f);
          }
        })(W);
        break;
      case 98:
        ((ED = !0), console.log("Received: kicked for inactivity"));
        try {
          N.close();
        } catch (D) {}
        (T || Cj) && document.location.reload();
        break;
      case 99:
        var C = new Date().getTime() - e;
        (UR(C), console.log("ping is", C), 0);
        break;
      default:
        console.log("unhandled message code", R);
    }
  }
  function UR(D) {
    new Date().getTime();
    s
      ? ((s = 0.9 * s + 0.1 * D), D > G && (G = D), D < X && (X = D))
      : ((G = s = D), (X = s));
  }
  function KR(D, W) {
    for (var R = D.getUint8(W++), f = "", j = 0; j < R; j++) {
      var C = D.getUint8(W + 2 * j + 1) | (D.getUint8(W + 2 * j + 0) << 8);
      f += String.fromCharCode(C);
    }
    return f;
  }
  function Df(D, W, R) {
    D.setUint8(W, R.length);
    for (var f = 0; f < R.length; f++) {
      var j = R.charCodeAt(f);
      (D.setUint8(W + 1 + 2 * f + 1, 255 & j),
        D.setUint8(W + 1 + 2 * f + 0, j >>> 8));
    }
  }
  function Wf(D, W) {
    var R = new PIXI.Sprite(J["wall-line"]);
    return (
      (R.dot1 = D),
      (R.dot2 = W),
      (R.rotation = Math.atan2(W.y - D.y, W.x - D.x)),
      (R.x = (D.x + W.x) / 2),
      (R.y = (D.y + W.y) / 2),
      R.anchor.set(0.5),
      (R.height = wW),
      (R.width =
        Math.sqrt(Math.pow(W.x - D.x, 2) + Math.pow(W.y - D.y, 2)) -
        0.9 * (D.size + W.size)),
      D.lines.push(R),
      W.lines.push(R),
      R
    );
  }
  var Rf,
    ff = {
      1: {
        base: "player1",
        notint: "player1-notint",
        rotors: [
          {
            img: "rotor1",
            x: 0,
            y: 0,
            speed: 4 * Math.PI,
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
            speed: 8 * Math.PI,
            size: 19.593 / 65.333,
          },
          {
            img: "rotor3",
            x: -30.96 / 46.24,
            y: 30.96 / 46.24,
            speed: 8 * Math.PI,
            size: 19.593 / 65.333,
          },
          {
            img: "rotor3",
            x: 30.96 / 46.24,
            y: -30.96 / 46.24,
            speed: 8 * Math.PI,
            size: 19.593 / 65.333,
          },
          {
            img: "rotor2",
            x: 30.96 / 46.24,
            y: 30.96 / 46.24,
            speed: 8 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 8 * Math.PI,
            size: 19.593 / 76.789,
          },
          {
            img: "rotor3",
            x: -21.72 / 38.3945,
            y: 21.72 / 38.3945,
            speed: 8 * Math.PI,
            size: 19.593 / 76.789,
          },
          {
            img: "rotor3",
            x: 21.97 / 38.3945,
            y: -21.72 / 38.3945,
            speed: 8 * Math.PI,
            size: 19.593 / 76.789,
          },
          {
            img: "rotor2",
            x: 21.97 / 38.3945,
            y: 21.72 / 38.3945,
            speed: 8 * Math.PI,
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
            speed: 4 * Math.PI,
            size: 16.545 / 97.641,
          },
          {
            img: "rotor1",
            x: 0,
            y: (-17.22 / 97.641) * 2,
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
            size: 33.953 / 72.412,
          },
          {
            img: "rotor1",
            x: (22.48 / 72.412) * 2,
            y: 0,
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 8 * Math.PI,
            size: 15.577 / 79.696,
          },
          {
            img: "rotor3",
            x: -15.95 / 39.848,
            y: 24.85 / 39.848,
            speed: 8 * Math.PI,
            size: 15.577 / 79.696,
          },
          {
            img: "rotor3",
            x: 15.95 / 39.848,
            y: -24.85 / 39.848,
            speed: 8 * Math.PI,
            size: 15.577 / 79.696,
          },
          {
            img: "rotor2",
            x: 15.95 / 39.848,
            y: 24.85 / 39.848,
            speed: 8 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 2 * Math.PI,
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
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
            size: 19.289 / 74.73,
          },
          {
            img: "rotor3",
            x: 0,
            y: 22.05 / 37.365,
            speed: 4 * Math.PI,
            size: 19.289 / 74.73,
          },
          {
            img: "rotor3",
            x: 21.82 / 37.365,
            y: -22.83 / 37.365,
            speed: 4 * Math.PI,
            size: 19.289 / 74.73,
          },
          {
            img: "rotor3",
            x: 21.82 / 37.365,
            y: 22.83 / 37.365,
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
            size: 16.111 / 96.214,
          },
          {
            img: "rotor2",
            x: 11.5 / 38.7155,
            y: 22.28 / 38.7155,
            speed: 4 * Math.PI,
            size: 20.019 / 96.214,
          },
          {
            img: "rotor2",
            x: 11.5 / 38.7155,
            y: -22.28 / 38.7155,
            speed: 4 * Math.PI,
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
            speed: 4 * Math.PI,
            size: 9.354 / 70.375,
          },
          {
            img: "rotor1",
            x: -3.4 / 35.1875,
            y: -16.14 / 35.1875,
            speed: 4 * Math.PI,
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
            speed: 8 * Math.PI,
            size: 42.767 / 71.351,
          },
          {
            img: "rotor3",
            x: 0,
            y: -23.61 / 35.6755,
            speed: 8 * Math.PI,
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
            speed: 4 * Math.PI,
            size: 68.192 / 100.233,
          },
        ],
        size: 113.491 / 102.769,
      },
      22: {
        base: "player22",
        notint: "player22-notint",
        rotors: [{ img: "rotor6", x: 0, y: 0, speed: 4 * Math.PI, size: 1 }],
        size: 225 / 256,
      },
      23: {
        base: "player23",
        notint: "player23-notint",
        rotors: [{ img: "rotor6", x: 0, y: 0, speed: 4 * Math.PI, size: 1 }],
        size: 225 / 256,
      },
      24: {
        base: "player24",
        notint: "player24-notint",
        rotors: [
          { img: "rotor7c", x: 0, y: 0, speed: 2 * Math.PI, size: 1, layer: 0 },
        ],
        size: 0.6412750926835914,
      },
      25: {
        base: "player25",
        notint: "player25-notint",
        rotors: [
          { img: "rotor8b", x: 0, y: 0, speed: 2 * Math.PI, size: 1, layer: 1 },
        ],
        size: 0.6412750926835914,
      },
    };
  function jf(D, W) {
    return (
      (Rf && Rf.width == D && Rf.height == W) ||
        (((Rf = document.createElement("canvas")).width = D), (Rf.height = W)),
      Rf
    );
  }
  var Cf = {};
  function ef(D, W) {
    if (Cf[D.textureCacheIds[0] + "-" + W])
      var R = Cf[D.textureCacheIds[0] + "-" + W];
    else {
      var f = W,
        j = W;
      (D.width > D.height && (j = (W / D.width) * D.height),
        D.width < D.height && (f = (W / D.height) * D.width));
      var C = jf(f, j),
        e = C.getContext("2d");
      (e.clearRect(0, 0, f, j),
        e.drawImage(
          D.baseTexture.source,
          D.orig.x,
          D.orig.y,
          D.orig.width,
          D.orig.height,
          0,
          0,
          f,
          j,
        ));
      R = C.toDataURL("image/png");
      Cf[D.textureCacheIds[0] + "-" + W] = R;
    }
    return R;
  }
  function sf(D, W) {
    for (
      var R = D.getImageData(0, 0, D.canvas.width, D.canvas.height),
        f = (16711680 & W) >> 16,
        j = (65280 & W) >> 8,
        C = 255 & W,
        e = 0;
      e < R.data.length;
      e += 4
    ) {
      var s = R.data[e + 0],
        G = R.data[e + 1],
        X = R.data[e + 2];
      ((R.data[e + 0] = (s * f) / 255),
        (R.data[e + 1] = (G * j) / 255),
        (R.data[e + 2] = (X * C) / 255));
    }
    D.putImageData(R, 0, 0);
  }
  function Gf(D, W) {
    var R = jf(256, 256),
      f = R.getContext("2d"),
      j = ff[TD[D] ? TD[D] : 1],
      C = document.createElement("div");
    if (
      ((C.skinId = TD[D] ? TD[D] : 1),
      (C.style.position = "relative"),
      (C.style.display = "inline-block"),
      (C.style.width = W + "px"),
      (C.style.height = W + "px"),
      (C.style.backgroundColor = "#F2F7FF"),
      !j)
    )
      return ((C.className = "loading"), C);
    (f.clearRect(0, 0, 256, 256), (f.globalCompositeOperation = "source-over"));
    var e = document.createElement("img");
    ((e.style.position = "absolute"),
      (e.style.top = (W * (1 - 0.9)) / 2 + "px"),
      (e.style.left = (W * (1 - 0.9)) / 2 + "px"),
      (e.style.width = 0.9 * W + "px"),
      (e.style.height = 0.9 * W + "px"),
      J[j.base] &&
        (f.drawImage(
          J[j.base].baseTexture.source,
          J[j.base].orig.x,
          J[j.base].orig.y,
          J[j.base].orig.width,
          J[j.base].orig.height,
          0,
          0,
          256,
          256,
        ),
        sf(f, eR(D))),
      J[j.notint] &&
        f.drawImage(
          J[j.notint].baseTexture.source,
          J[j.notint].orig.x,
          J[j.notint].orig.y,
          J[j.notint].orig.width,
          J[j.notint].orig.height,
          0,
          0,
          256,
          256,
        ));
    var s = R.toDataURL("image/png");
    ((e.src = s), C.appendChild(e));
    var G =
      -1 !=
      [81, 82, 83, 84, 85, 86, 87, 88, 90, 95, 57, 62, 63, 70].indexOf(TD[D])
        ? 1
        : 2;
    C.rotors = [];
    for (var X = 0; X < j.rotors.length; X++) {
      var N = j.rotors[X];
      if (J[N.img] && N.visibility != G) {
        var d = document.createElement("img");
        if (
          ((d.style.position = "absolute"),
          (d.style.left =
            (W * (1 - 0.9)) / 2 -
            (0.9 * -N.x * W) / 2 -
            (0.9 * W * Math.abs(N.size)) / 2 +
            (0.9 * W) / 2 +
            "px"),
          (d.style.top =
            (W * (1 - 0.9)) / 2 -
            (0.9 * -N.y * W) / 2 -
            (((0.9 * W * Math.abs(N.size)) / J[N.img].orig.width) *
              J[N.img].orig.height) /
              2 +
            (0.9 * W) / 2 +
            "px"),
          (d.style.width = 0.9 * W * Math.abs(N.size) + "px"),
          (d.style.height =
            ((0.9 * W * Math.abs(N.size)) / J[N.img].orig.width) *
              J[N.img].orig.height +
            "px"),
          N.tinted)
        ) {
          (f.clearRect(0, 0, 256, 256),
            f.save(),
            N.size < 0 && (f.translate(256, 0), f.scale(-1, 1)),
            f.drawImage(
              J[N.img].baseTexture.source,
              J[N.img].orig.x,
              J[N.img].orig.y,
              J[N.img].orig.width,
              J[N.img].orig.height,
              0,
              0,
              256,
              256,
            ),
            f.restore(),
            sf(f, eR(D)));
          s = R.toDataURL("image/png");
        } else s = ef(J[N.img], 256);
        ((d.src = s),
          N.speed > 0
            ? (d.style.animation =
                "spinInverse " + (2 * Math.PI) / N.speed + "s linear infinite")
            : N.speed < 0 &&
              (d.style.animation =
                "spin " + (2 * Math.PI) / -N.speed + "s linear infinite"),
          void 0 !== N.layer
            ? C.insertBefore(d, C.childNodes[N.layer])
            : C.appendChild(d));
      }
    }
    return C;
  }
  function Xf(D) {
    2 != iD &&
      (LW && (TD[D] = Math.floor(7 * Math.random()) + 72),
      ID &&
        ID.length > 0 &&
        (TD[D] = ID[Math.floor(Math.random() * ID.length)]),
      iW &&
        ((TD[D] = Math.floor(7 * Math.random()) + 114),
        Math.random() <= 0.01 && (TD[D] = 121)),
      oW && (TD[D] = Math.floor(6 * Math.random()) + 130));
    var W = ff[TD[D] ? TD[D] : 1];
    W || (W = ff[1]);
    var R = new PIXI.Container(),
      f = new PIXI.Sprite(J[W.base]);
    ((f.width = 2 * YD * W.size),
      (f.height = 2 * YD * W.size),
      f.anchor.set(0.5),
      (f.tint = eR(D)),
      R.addChild(f));
    var j = new PIXI.Sprite(J[W.notint]);
    ((j.width = 2 * YD * W.size),
      (j.height = 2 * YD * W.size),
      j.anchor.set(0.5),
      R.addChild(j),
      (R.rotors = []));
    for (var C = 0; C < W.rotors.length; C++) {
      var e = W.rotors[C],
        s = new PIXI.Sprite(J[e.img]);
      ((s.width = 2 * YD * W.size * e.size),
        (s.height = (s.width / s.texture.width) * s.texture.height),
        s.anchor.set(0.5),
        (s.baseRotation = 0),
        (s.x = e.x * YD * W.size),
        (s.y = e.y * YD * W.size),
        void 0 !== e.layer && e.layer <= R.children.length
          ? R.addChildAt(s, e.layer)
          : R.addChild(s),
        void 0 !== e.tinted && e.tinted && (s.tint = eR(D)),
        R.rotors.push({
          sprite: s,
          speed: e.speed,
          visibility: void 0 !== e.visibility ? e.visibility : 0,
          fixedRotation: void 0 !== e.fixedRotation && e.fixedRotation,
          noRotation: void 0 !== e.noRotation && e.noRotation,
        }));
    }
    var G = new PIXI.Sprite(J.shield);
    ((G.width = 2 * YD),
      (G.height = 2 * YD),
      G.anchor.set(0.5),
      (G.tint = eR(D)),
      (G.visible = !1));
    var X = new PIXI.Text(JD[D] ? JD[D] : "", {
      fontFamily: "Arial",
      fontSize: Math.round(window.innerHeight / 60),
      fill: eW ? 16777215 : 0,
      align: "center",
    });
    if (
      (X.anchor.set(0.5),
      X.scale.set(1 / o.scale.x),
      (R.sx = 0),
      (R.sy = 0),
      (R.name = name),
      (R.playerId = D),
      (hW[D] = R),
      F.addChild(R),
      (R.shield = G),
      F.addChild(G),
      (R.usernameText = X),
      B.addChild(X),
      T && D == rW && ((R.visible = !1), (X.visible = !1)),
      kD[D])
    )
      if (J["badge-" + kD[D]]) {
        var N = new PIXI.Sprite(J["badge-" + kD[D]]);
        ((N.height = 0.6 * YD),
          (N.width = (N.height / N.texture.height) * N.texture.width),
          B.addChild(N),
          N.anchor.set(0.5),
          (R.badge = N));
      } else {
        var d = new PIXI.loaders.Loader();
        (d.add("badge-" + kD[D], "img/badges/" + kD[D] + ".png"),
          d.load(function (W, f) {
            if (
              ((J["badge-" + kD[D]] = f["badge-" + kD[D]].texture), R.parent)
            ) {
              var j = new PIXI.Sprite(J["badge-" + kD[D]]);
              ((j.height = 0.6 * YD),
                (j.width = (j.height / j.texture.height) * j.texture.width),
                B.addChild(j),
                j.anchor.set(0.5),
                (R.badge = j));
            }
          }));
      }
    return R;
  }
  var Nf,
    df,
    of,
    Mf,
    yf = 0;
  function $f() {
    ((yf =
      1 == AW
        ? ((3 * Math.sqrt(3)) / 2) * Math.pow(qD / 2, 2)
        : 2 == AW
          ? (((Math.PI * qD) / 2) * UD) / 2
          : qD * UD),
      (df = [
        0 -
          ((3 *
            (Nf = [
              (UD / qD) * 2,
              (UD / -qD) * 2,
              (UD / -qD) * 2,
              (UD / qD) * 2,
            ])[0]) /
            4) *
            qD,
        UD - ((3 * Nf[1]) / 4) * qD,
        0 - ((1 * Nf[2]) / 4) * qD,
        UD - ((1 * Nf[3]) / 4) * qD,
      ]));
  }
  function bf(D) {
    if (0 == AW)
      (D.x < 0 && (D.x = 0),
        D.x > qD && (D.x = qD),
        D.y < 0 && (D.y = 0),
        D.y > UD && (D.y = UD));
    else if (1 == AW) {
      if (
        (D.x < 0 && (D.x = 0),
        D.x > qD && (D.x = qD),
        D.y < 0 && (D.y = 0),
        D.y > UD && (D.y = UD),
        D.x > (3 * qD) / 4)
      ) {
        var W = Nf[D.y < UD / 2 ? 0 : 1],
          R = df[D.y < UD / 2 ? 0 : 1],
          f = (D.y - R) / W;
        D.x > f && (D.x = f);
      } else if (D.x < (1 * qD) / 4) {
        ((W = Nf[D.y < UD / 2 ? 2 : 3]), (R = df[D.y < UD / 2 ? 2 : 3]));
        var j = (D.y - R) / W;
        D.x < j && (D.x = j);
      }
    } else if (2 == AW) {
      if (D.dst2XY(qD / 2, qD / 2) > Math.pow(qD / 2, 2)) {
        var C = Math.atan2(D.y - UD / 2, D.x - qD / 2);
        ((D.x = qD / 2 + (Math.cos(C) * qD) / 2),
          (D.y = UD / 2 + (Math.sin(C) * UD) / 2));
      }
    }
  }
  function lf(D) {
    if (D) {
      var W = $D.slice();
      $D = [];
      for (var R = 0; R < W.length; R++) GC(W[R], !0);
    } else if ((($D = []), yD > 0))
      for (R = 0; R < bD.length; R++)
        ((document.getElementById("skill-plus-" + R).style.display =
          bD[R] >= _D[R] ? "none" : "block"),
          (document.getElementById("skill-bar-" + R).innerHTML =
            Ij('<span class="full"></span>', bD[R]) +
            Ij("<span></span>", _D[R] - bD[R])));
    document.getElementById("upgrade-block").classList.remove("ask-redo");
  }
  function Hf() {
    ((document.getElementById("respawn").style.color = eW ? "white" : ""),
      (document.getElementById("respawn").style.backgroundColor = eW
        ? "rgba(255, 255, 255, 0.2)"
        : ""),
      (document.getElementById("respawn-gm2").style.color = eW ? "white" : ""),
      (document.getElementById("respawn-gm2").style.backgroundColor = eW
        ? "rgba(255, 255, 255, 0.2)"
        : ""),
      (document.getElementById("chat-input").style.color = eW ? "white" : ""),
      (document.getElementById("chat-history").style.color = eW ? "white" : ""),
      (document.getElementById("chat-history-full").style.color = eW
        ? "white"
        : ""),
      (document.getElementById("fps").style.color = eW ? "white" : ""),
      (document.getElementById("choose-superpower").style.color = eW
        ? "white"
        : ""),
      (document.getElementById("upgrade-block").style.color = eW
        ? "white"
        : ""),
      (document.getElementById("countdown").style.color = eW ? "white" : ""));
    for (
      var D = document.getElementsByClassName("bars-bg"), W = 0;
      W < D.length;
      W++
    )
      D[W].style.backgroundColor = eW ? "rgba(84, 84, 84, 0.7)" : "";
    for (
      D = document.getElementsByClassName("score-bar"), W = 0;
      W < D.length;
      W++
    )
      D[W].style.backgroundColor = eW ? "rgba(255, 255, 255, 0.5)" : "";
    for (
      D = document.getElementsByClassName("xp-bar"), W = 0;
      W < D.length;
      W++
    )
      D[W].style.backgroundColor = eW ? "rgba(255, 255, 255, 0.5)" : "";
    eW
      ? document.body.classList.add("dark-theme")
      : document.body.classList.remove("dark-theme");
  }
  function cf(D, W, R) {
    var f = Math.pow(R.x - D, 2) + Math.pow(R.y - W, 2);
    if (f < 0.01 || f > 1) ((R.x = D), (R.y = W));
    else {
      var j = 0.01 / f;
      ((R.x = j * R.x + (1 - j) * D), (R.y = j * R.y + (1 - j) * W));
    }
  }
  function pf(D) {
    var W = 5,
      R = D.getInt16(W);
    W += 2;
    for (var f = {}, j = 0; j < R; j++) {
      var C = D.getInt32(W),
        e = D.getFloat32(W + 4),
        s = D.getFloat32(W + 8),
        G = D.getFloat32(W + 12),
        X = D.getFloat32(W + 16),
        N = D.getFloat32(W + 20),
        d = D.getUint8(W + 24);
      ((W += 25),
        hW[C] || Xf(C),
        (f[C] = !0),
        C != rW
          ? ((hW[C].x = e),
            (hW[C].y = s),
            (hW[C].sx = G),
            (hW[C].sy = X),
            (hW[C].rotation = N),
            (hW[C].superpower = 255 == d ? -1 : d),
            (hW[C].shield.visible = 3 == d),
            hW[C].shield.visible && hW[C].shield.position.set(e, s))
          : ((hW[C].sx = G), (hW[C].sy = X), (hW[C].shield.visible = 3 == d)),
        cf(e, s, hW[C]));
    }
    for (var C in hW)
      if ("ghost" != C && !f[C]) {
        var i = hW[C];
        (delete hW[C],
          F.removeChild(i),
          B.removeChild(i.usernameText),
          i.shield && F.removeChild(i.shield),
          i.badge && B.removeChild(i.badge));
      }
    if (hW[rW])
      (((o = document.getElementById("minimap-position")).style.left =
        (hW[rW].x / qD) * 100 + "%"),
        (o.style.top = (hW[rW].y / UD) * 100 + "%"));
    else if (hW[FD]) {
      var o;
      (((o = document.getElementById("minimap-position")).style.left =
        (hW[FD].x / qD) * 100 + "%"),
        (o.style.top = (hW[FD].y / UD) * 100 + "%"));
    }
    if (!pW && (1 == iD || 2 == iD || 3 == iD)) {
      var M = "";
      for (var C in hW) {
        if (C != rW && VW[C] == _W && !iC)
          M +=
            '<div class="minimap-position" style="left: ' +
            (hW[C].x / qD) * 100 +
            "%; top: " +
            (hW[C].y / UD) * 100 +
            '%;"></div>';
      }
      document.getElementById("minimap-team-positions").innerHTML = M;
    }
  }
  var Bf = 0;
  var vf,
    Ff,
    Jf,
    kf,
    Tf = [
      "Can't cross enemy lines",
      "Can't build: too close from existing dot",
      "Can't build line so long",
      "Can't build line on existing dot",
      "Can't build dot on existing line",
    ],
    uf = 0;
  function Pf(D, W, R) {
    var f = document.getElementById("user-info");
    (f && R && (window.document.body.removeChild(f), (f = null)),
      f ||
        ((f = document.createElement("div")).setAttribute("class", "user-info"),
        f.setAttribute("id", "user-info"),
        window.document.body.appendChild(f)),
      (f.innerHTML = D),
      eW && (f.style.color = "white"),
      (f.style.opacity = 1),
      clearTimeout(Jf),
      clearInterval(kf),
      (Jf = setTimeout(function () {
        var D = new Date().getTime();
        kf = setInterval(function () {
          var W = new Date().getTime() - D;
          W > 500
            ? (clearInterval(kf), window.document.body.removeChild(f))
            : (f.style.opacity = 1 - W / 500);
        }, 20);
      }, W)));
  }
  function wf(D) {
    var W = document.getElementById("fade-screen");
    (W ||
      ((W = document.createElement("div")).setAttribute("id", "fade-screen"),
      window.document.body.appendChild(W)),
      anime({
        targets: W,
        opacity: [0, 1],
        easing: "linear",
        duration: 500,
        complete: D,
      }));
  }
  function Sf(D) {
    var W = document.getElementById("fade-screen");
    W &&
      anime({
        targets: W,
        opacity: [1, 0],
        easing: "linear",
        duration: 500,
        complete: function () {
          (window.document.body.removeChild(W), "function" == typeof D && D());
        },
      });
  }
  var af = [];
  function Ef() {
    for (
      var D = document.getElementById("toasts"),
        W = "",
        R = new Date().getTime(),
        f = af.length - 1;
      f >= 0;
      f--
    ) {
      if (R - af[f].t >= 9900) af.splice(f, 1);
      else
        W =
          "<div" +
          (af[f].c ? " class=" + af[f].c : "") +
          ">" +
          af[f].s +
          "</div>" +
          W;
    }
    D.innerHTML = W;
  }
  function Lf(D, W) {
    (af.push({ t: new Date().getTime(), s: D, c: W }),
      Ef(),
      setTimeout(Ef, 1e4));
  }
  var nf = [],
    tf = [];
  function Zf() {
    for (
      var D = document.getElementById("chat-history"),
        W = "",
        R = new Date().getTime(),
        f = nf.length - 1;
      f >= 0;
      f--
    ) {
      if (R - nf[f].t >= 2e4) nf.splice(f, 1);
      else
        W =
          "<div" +
          (nf[f].c ? " class=" + nf[f].c : "") +
          ">" +
          nf[f].s +
          "</div>" +
          W;
    }
    D.innerHTML = W;
  }
  function hf(D) {
    for (
      var W =
          document.getElementById("chat-history-full").scrollHeight -
            document.getElementById("chat-history-full").scrollTop -
            document.getElementById("chat-history-full").offsetHeight <=
          1,
        R = document.getElementById("chat-history-full"),
        f = "",
        j = 0;
      j < tf.length;
      j++
    ) {
      f +=
        "<div" +
        (tf[j].c ? " class=" + tf[j].c : "") +
        ">" +
        tf[j].s +
        "</div>";
    }
    ((R.innerHTML = f),
      D &&
        W &&
        (document.getElementById("chat-history-full").scrollTop =
          document.getElementById("chat-history-full").scrollHeight));
  }
  function rf(D, W) {
    for (nf.push({ t: new Date().getTime(), s: D, c: W }); nf.length > 10; )
      nf.splice(0, 1);
    for (Zf(), setTimeout(Zf, 2e4), tf.push({ s: D, c: W }); tf.length > 100; )
      tf.splice(0, 1);
    document.getElementById("chat-block").classList.contains("typing") &&
      hf(!0);
  }
  function mf(D) {
    D = D.substring(0, 255);
    var W = new DataView(new ArrayBuffer(2 + 2 * D.length));
    (W.setUint8(0, 10), W.setUint8(1, D.length));
    for (var R = 0; R < D.length; R++) {
      var f = D.charCodeAt(R);
      (W.setUint8(2 + 2 * R + 1, 255 & f), W.setUint8(2 + 2 * R + 0, f >>> 8));
    }
    N.send(W.buffer);
  }
  var _f = [];
  var Vf = [
    "You win! You protected your bomb spots until the end",
    "You win! All enemies have been killed!",
    "You win! The bomb exploded",
    "You win! You defused the bomb",
    "You lose! You failed to plant the bomb before the countdown",
    "You lose! All your teammates have been killed",
    "You lose! You failed to defuse the bomb",
    "You lose! The enemy defused the bomb",
  ];
  var Qf = [];
  function zf() {
    ((document.getElementById("gm-1v1-continue-spinner").style.display =
      "inline-block"),
      (document.getElementById("gm-1v1-button-continue").style.display =
        "none"),
      (_R = xf),
      !bW && Date.now() - QD > 12e4 && IR()
        ? "undefined" != typeof gtag &&
          gtag("event", "Respawn", {
            event_category: "Click",
            event_label: "VideoAd",
          })
        : (xf(),
          "undefined" != typeof gtag &&
            gtag("event", "Respawn", {
              event_category: "Click",
              event_label: "NoVideoAd",
            })));
  }
  function Af() {
    ((document.getElementById("gm-1v1-lobby").style.display = "block"),
      document.getElementById("chat-block").classList.add("typing"),
      document.getElementById("chat-block").classList.add("gm-1v1-lobby"),
      (document.getElementById("spectate-1v1-ui").style.display = "none"),
      SD ||
        aD ||
        (document.getElementById("chat-input").style.display = "none"));
  }
  function xf() {
    var D = document.getElementById("gm-1v1-main"),
      W = { v: 1 };
    anime({
      targets: W,
      v: 0,
      easing: "easeOutQuad",
      duration: 500,
      update: function () {
        D.style.gridTemplateRows = 50 + 50 * W.v + "% 50%";
      },
      complete: function () {
        ((D.style.gridTemplateRows = "50% 50%"),
          (document.getElementById("gm-1v1-continue-spinner").style.display =
            "none"),
          (document.getElementById("gm-1v1-button-continue").style.display =
            "none"),
          (document.getElementById("gm-1v1-button-back").style.display =
            "inline-block"));
      },
    });
  }
  var If = !1;
  let Yf = 0,
    Of = 0,
    gf = ["name", "kills", "deaths", "statusText"];
  function qf(D) {
    (Yf == D ? (Of = (Of + 1) % 3) : ((Yf = D), (Of = 1)), Uf());
  }
  function Uf() {
    let D = [];
    for (var W in QW) {
      D.push(W);
      var R = QW[W];
      QW[W].statusText = R.challenged
        ? "Asked"
        : 0 == R.status
          ? "Lobby"
          : "Arena";
    }
    0 != Of &&
      (function (D, W, R) {
        D.sort(function (D, f) {
          return "string" == typeof QW[D][W]
            ? QW[D][W].localeCompare(QW[f][W]) * (R ? 1 : -1)
            : (QW[D][W] - QW[f][W]) * (R ? 1 : -1);
        });
      })(D, gf[Yf], 1 == Of);
    let f = document
      .getElementById("gm-1v1-players-header")
      .getElementsByTagName("th");
    for (let D = 0; D < f.length; D++)
      f[D].classList = Yf == D && 0 != Of ? (1 == Of ? "sortA" : "sortD") : "";
    for (var j = "", C = 0; C < D.length; C++) {
      let W = D[C];
      R = QW[W];
      j +=
        '<tr id="gm1-player-"+id ' +
        (W == rW ? 'class="is-local-player" ' : "") +
        'onclick="defly.select1v1Player(' +
        W +
        ');"><td>' +
        lR(R.name) +
        "</td><td>" +
        R.kills +
        "</td><td>" +
        R.deaths +
        "</td><td>" +
        R.statusText +
        "</td></tr>";
    }
    document.getElementById("gm-1v1-players").innerHTML = j;
  }
  var Kf,
    Dj,
    Wj = 0,
    Rj = !1;
  function fj() {
    var D = Math.floor(EW / 60),
      W = Math.ceil(EW % 60);
    (60 == W && ((W = 0), D++),
      (document.getElementById("countdown-value").textContent =
        (D > 0 ? "0" + D + ":" : "00:") + (W > 9 ? W : "0" + W)));
  }
  function jj(D, W) {
    return D + Math.floor(Math.random() * (W - D));
  }
  var Cj = !1;
  var ej = 0;
  function sj(D) {
    var W = D.getInt32(1),
      R = D.getInt32(5),
      f = D.getFloat32(9),
      j = D.getFloat32(13),
      C = D.getUint8(17),
      e = D.getUint8(18),
      s = D.getFloat32(19),
      G = D.getInt32(23),
      X = OD;
    if (nW[W]) 0;
    else {
      var N = new PIXI.Sprite(J.dot1);
      ((N.x = f),
        (N.y = j),
        (N.width = 2 * X),
        (N.height = 2 * X),
        (N.size = X),
        N.anchor.set(0.5),
        (N.owner = R),
        (N.hp = C),
        (N.maxHP = e),
        (N.creationTurn = G),
        (N.alpha = 1),
        (N.tint = 1 == iD || 2 == iD ? sR(R) : eR(R)),
        MW &&
          1 == R &&
          f >= yW.x1 &&
          f <= yW.x2 &&
          j >= yW.y1 &&
          j <= yW.y2 &&
          J["tower-kh"] &&
          ((N.texture = J["tower-kh"]), (N.tint = 15642415)),
        (N.lines = []),
        (N.dotId = W),
        l.addChild(N),
        (nW[W] = N),
        N.hp != N.maxHP &&
          ((N.healthBar = vj(N)),
          p.addChild(N.healthBar),
          (N.healthBar.outer.width = (N.healthBar.width * N.hp) / N.maxHP)),
        s > 0 && Gj(N, s),
        (0 != iD && 3 != iD) || R != rW || ($e = !0));
    }
  }
  function Gj(D, W) {
    var R = new PIXI.Sprite(J.shield);
    ((R.x = D.x),
      (R.y = D.y),
      (R.width = 1.709089011247097 * D.width),
      (R.height = 1.709089011247097 * D.height),
      R.anchor.set(0.5),
      (R.tint = 1 == iD || 2 == iD ? sR(D.owner) : eR(D.owner)),
      (R.lastAppearTurn = -1e3),
      (R.appearPercent = W),
      (R.state = 0),
      (R.alpha = 0),
      l.addChild(R),
      (D.shield = R));
  }
  function Xj(D, W, R) {
    return 3 == iD && 0 != R
      ? "dot" + W + "-" + R
      : LW || !$W || (1 != iD && 2 != iD) || D == _W
        ? !LW && $W && 0 == iD && D != rW
          ? "dot1-enemy"
          : "dot1"
        : "dot1-enemy";
  }
  function Nj(D) {
    var W = D.getInt32(1),
      R = D.getInt32(5),
      f = D.getInt32(9),
      j = D.getInt32(13),
      C = D.getInt32(17),
      e = D.getInt32(21),
      s = nW[f],
      G = nW[j];
    if (
      (s || console.error("could not find dot", f),
      G || console.error("could not find dot", j),
      tW[W])
    )
      0;
    else {
      var X = Wf(s, G);
      ((X.lineId = W),
        (X.owner = R),
        (X.tint = 1 == iD || 2 == iD ? sR(R) : eR(R)),
        MW && 15642415 == s.tint && (X.tint = 15642415),
        (X.dot1 = s),
        (X.dot2 = G),
        (X.leftZoneId = C),
        (X.rightZoneId = e),
        H.addChild(X),
        (tW[W] = X),
        z && z.addLine(X, s.position, G.position),
        (X.alpha = 0),
        anime({ targets: X, alpha: 1, duration: 250, easing: "linear" }));
    }
  }
  function dj(D, W, R, f, j, C) {
    return D >= R && D <= f && W >= j && W <= C;
  }
  function ij(D, W, R, f, j, C, e, s) {
    if (D > C) {
      var G = (C - R) / (D - R);
      ((D = C), (W = (W - f) * G + f));
    } else if (D < j) {
      G = (j - R) / (D - R);
      ((D = j), (W = (W - f) * G + f));
    }
    if (W > s) {
      G = (s - f) / (W - f);
      ((W = s), (D = (D - R) * G + R));
    } else if (W < e) {
      G = (e - f) / (W - f);
      ((W = e), (D = (D - R) * G + R));
    }
    return { x: D, y: W };
  }
  function oj(D, W) {
    var R = D.getInt32(1),
      f = D.getInt32(5),
      j = D.getFloat32(9),
      C = D.getInt16(13),
      e = D.byteLength > 15 + 5 * C;
    if (e && ZW[R]) {
      for (var s = ZW[R], G = 0; G < s.linePath.length; G++)
        (s.linePath[G].leftZoneId == R && (s.linePath[G].leftZoneId = 0),
          s.linePath[G].rightZoneId == R && (s.linePath[G].rightZoneId = 0));
      (c.removeChild(s),
        delete ZW[R],
        A &&
          A.removeZone(
            s,
            s.zoneBounds.minX,
            s.zoneBounds.maxX,
            s.zoneBounds.minY,
            s.zoneBounds.maxY,
          ));
    }
    if (ZW[R]) 0;
    else {
      var X,
        N,
        d = [],
        i = [];
      for (G = 0; G < C; G++) {
        var o = D.getInt32(15 + 5 * G),
          M = 0 == D.getUint8(15 + 5 * G + 4);
        tW[o] || console.error("new zone: line not found: " + o);
        var y = tW[o];
        if ((d.push(y), M ? (y.leftZoneId = R) : (y.rightZoneId = R), 1 == G)) {
          var $;
          y.dot1 == X.dot1 || y.dot1 == X.dot2
            ? ($ = y.dot1)
            : (y.dot2 != X.dot1 && y.dot2 != X.dot2) || ($ = y.dot2);
          var b = X.dot1 == $ ? X.dot2 : X.dot1;
          (e || (i.push(b.x, b.y), i.push($.x, $.y)),
            (N = y.dot1 == $ ? y.dot2 : y.dot1));
        } else
          G > 1 && (e || i.push(N.x, N.y), (N = y.dot1 != N ? y.dot1 : y.dot2));
        X = y;
      }
      if (e) {
        var l = 15 + 5 * C,
          H = D.getInt16(l),
          p = [];
        for (G = 0; G < H; G++) {
          var B = D.getInt32(l + 2 + 4 * G);
          nW[B] || console.error("new simplified zone: dot not found: " + B);
          var v = nW[B].x,
            F = nW[B].y;
          (i.push(v, F), p.push(nW[B]));
        }
        var J = 0,
          k = 0,
          T = qD,
          u = UD;
        if (D.byteLength >= l + 2 + 4 * H + 16) {
          ((J = D.getFloat32(l + 2 + 4 * H)),
            (T = D.getFloat32(l + 2 + 4 * H + 4)),
            (k = D.getFloat32(l + 2 + 4 * H + 8)),
            (u = D.getFloat32(l + 2 + 4 * H + 12)));
          var P = [],
            w = i[i.length - 2],
            S = i[i.length - 1],
            a = i[0],
            E = i[1];
          for (G = 0; G < i.length / 2; G++) {
            if (((v = a), (F = E), G < i.length / 2 - 1))
              ((a = i[2 * (G + 1) + 0]), (E = i[2 * (G + 1) + 1]));
            else ((a = i[0]), (E = i[1]));
            var L = dj(w, S, J, T, k, u),
              n = dj(v, F, J, T, k, u),
              t = dj(a, E, J, T, k, u);
            if (n) P.push(v, F);
            else if (L || n || t) {
              if (L) {
                var Z = ij(v, F, w, S, J, T, k, u);
                P.push(Z.x, Z.y);
              }
              if (t) {
                Z = ij(v, F, a, E, J, T, k, u);
                P.push(Z.x, Z.y);
              }
            } else
              P.push(Math.max(J, Math.min(T, v)), Math.max(k, Math.min(u, F)));
            ((w = v), (S = F));
          }
          i = P;
        }
      }
      if (
        (((s = new PIXI.Graphics()).simplified = e),
        e && (s.simplifiedDotPath = p),
        (s.zoneId = R),
        (s.owner = f),
        (s.linePath = d),
        (s.areaScore = j),
        s.beginFill(1 == iD || 2 == iD ? sR(f) : eR(f), 0.5),
        MW &&
          d.length > 0 &&
          15642415 == d[0].tint &&
          s.beginFill(15642415, 0.5),
        s.drawPolygon(i),
        s.endFill(),
        (s.polygon = i),
        c.addChild(s),
        (ZW[R] = s),
        W && f == rW)
      ) {
        (HD++, UC(s.areaScore / 4));
        var h = Math.ceil(s.areaScore / 4);
        if (HD <= 5 || h >= 50) {
          var r = {
            x: (s.linePath[0].dot1.x + s.linePath[0].dot2.x) / 2,
            y: (s.linePath[0].dot1.y + s.linePath[0].dot2.y) / 2,
          };
          gC(r.x, r.y, "+" + h);
        }
      }
      (W &&
        ((s.alpha = 0),
        anime({ targets: s, alpha: 1, duration: 250, easing: "linear" })),
        (0 != iD && 3 != iD) || f != rW || (be = !0));
    }
  }
  function Mj(D, W, R, f) {
    var j = D.getInt32(W),
      C = D.getInt32(W + 4),
      e = D.getFloat32(W + 8),
      s = D.getInt16(W + 12);
    if (((W += 14), R && ZW[j])) {
      for (var G = ZW[j], X = 0; X < G.linePath.length; X++)
        (G.linePath[X].leftZoneId == j && (G.linePath[X].leftZoneId = 0),
          G.linePath[X].rightZoneId == j && (G.linePath[X].rightZoneId = 0));
      (c.removeChild(G),
        delete ZW[j],
        A &&
          A.removeZone(
            G,
            G.zoneBounds.minX,
            G.zoneBounds.maxX,
            G.zoneBounds.minY,
            G.zoneBounds.maxY,
          ));
    }
    if (ZW[j]) W += 5 * s;
    else {
      var N,
        d,
        i = [],
        o = [];
      for (X = 0; X < s; X++) {
        var M = D.getInt32(W),
          y = 0 == D.getUint8(W + 4);
        ((W += 5), tW[M] || console.error("new zone: line not found: " + M));
        var $ = tW[M];
        if ((i.push($), y ? ($.leftZoneId = j) : ($.rightZoneId = j), 1 == X)) {
          var b;
          $.dot1 == N.dot1 || $.dot1 == N.dot2
            ? (b = $.dot1)
            : ($.dot2 != N.dot1 && $.dot2 != N.dot2) || (b = $.dot2);
          var l = N.dot1 == b ? N.dot2 : N.dot1;
          (R || (o.push(l.x, l.y), o.push(b.x, b.y)),
            (d = $.dot1 == b ? $.dot2 : $.dot1));
        } else
          X > 1 && (R || o.push(d.x, d.y), (d = $.dot1 != d ? $.dot1 : $.dot2));
        N = $;
      }
      if (R) {
        var H = D.getInt16(W);
        W += 2;
        var p = [];
        for (X = 0; X < H; X++) {
          var B = D.getInt32(W);
          ((W += 4),
            nW[B] || console.error("new simplified zone: dot not found: " + B));
          var v = nW[B].x,
            F = nW[B].y;
          (o.push(v, F), p.push(nW[B]));
        }
        var J = D.getFloat32(W),
          k = D.getFloat32(W + 4),
          T = D.getFloat32(W + 8),
          u = D.getFloat32(W + 12);
        W += 16;
        var P = [],
          w = o[o.length - 2],
          S = o[o.length - 1],
          a = o[0],
          E = o[1];
        for (X = 0; X < o.length / 2; X++) {
          if (((v = a), (F = E), X < o.length / 2 - 1))
            ((a = o[2 * (X + 1) + 0]), (E = o[2 * (X + 1) + 1]));
          else ((a = o[0]), (E = o[1]));
          var L = dj(w, S, J, k, T, u),
            n = dj(v, F, J, k, T, u),
            t = dj(a, E, J, k, T, u);
          if (n) P.push(v, F);
          else if (L || n || t) {
            if (L) {
              var Z = ij(v, F, w, S, J, k, T, u);
              P.push(Z.x, Z.y);
            }
            if (t) {
              Z = ij(v, F, a, E, J, k, T, u);
              P.push(Z.x, Z.y);
            }
          } else
            P.push(Math.max(J, Math.min(k, v)), Math.max(T, Math.min(u, F)));
          ((w = v), (S = F));
        }
        o = P;
      }
      if (
        (((G = new PIXI.Graphics()).simplified = R),
        R && (G.simplifiedDotPath = p),
        (G.zoneId = j),
        (G.owner = C),
        (G.linePath = i),
        (G.areaScore = e),
        G.beginFill(1 == iD || 2 == iD ? sR(C) : eR(C), 0.5),
        MW &&
          i.length > 0 &&
          15642415 == i[0].tint &&
          G.beginFill(15642415, 0.5),
        G.drawPolygon(o),
        G.endFill(),
        (G.polygon = o),
        c.addChild(G),
        (ZW[j] = G),
        f && C == rW)
      ) {
        (HD++, UC(G.areaScore / 4));
        var h = Math.floor(G.areaScore / 4);
        if (HD <= 10 || h >= 200) {
          var r = {
            x: (G.linePath[0].dot1.x + G.linePath[0].dot2.x) / 2,
            y: (G.linePath[0].dot1.y + G.linePath[0].dot2.y) / 2,
          };
          gC(r.x, r.y, "+" + h);
        }
      }
      if (
        (f &&
          ((G.alpha = 0),
          anime({ targets: G, alpha: 1, duration: 250, easing: "linear" })),
        (0 != iD && 3 != iD) || C != rW || (be = !0),
        A)
      ) {
        for (
          J = o[0], k = o[0], T = o[1], u = o[1], X = 0;
          X < o.length / 2;
          X++
        ) {
          var m;
          ((m = o[2 * X]) < J ? (J = m) : m > k && (k = m),
            (m = o[2 * X + 1]) < T ? (T = m) : m > u && (u = m));
        }
        ((G.zoneBounds = { minX: J, maxX: k, minY: T, maxY: u }),
          A.addZone(G, J, k, T, u),
          3 == iD &&
            (function (D) {
              for (
                var W = Q.getAllInRect(
                    D.zoneBounds.minX,
                    D.zoneBounds.maxX,
                    D.zoneBounds.minY,
                    D.zoneBounds.maxY,
                  ),
                  R = 0;
                R < W.length;
                R++
              ) {
                var f = W[R];
                f.owner != D.owner && Hj(D.polygon, f.position) && yj(f);
              }
            })(G));
      }
    }
    return W;
  }
  function yj(D) {
    ((D.alpha = 0.6), (D.isCaptured = !0));
    for (var W = 0; W < D.lines.length; W++) D.lines[W].alpha = 0.6;
  }
  function $j(D) {
    ((D.alpha = 1), (D.isCaptured = !1));
    for (var W = 0; W < D.lines.length; W++) D.lines[W].alpha = 1;
  }
  function bj(D) {
    for (var W = A.getAllInRange(D.position, 0, 0), R = 0; R < W.length; R++) {
      var f = W[R];
      D.owner != f.owner && Hj(f.polygon, D.position) && yj(D);
    }
  }
  function lj(D) {
    for (
      var W = Q.getAllInRect(
          D.zoneBounds.minX,
          D.zoneBounds.maxX,
          D.zoneBounds.minY,
          D.zoneBounds.maxY,
        ),
        R = 0;
      R < W.length;
      R++
    ) {
      var f = W[R];
      f.owner != D.owner && Hj(D.polygon, f.position) && $j(f);
    }
  }
  function Hj(D, W) {
    for (
      var R = D[D.length - 2], f = D[D.length - 1], j = !1, C = 0;
      C < D.length;
      C += 2
    ) {
      var e = D[C],
        s = D[C + 1];
      (((s < W.y && f >= W.y) || (f < W.y && s >= W.y)) &&
        e + ((W.y - s) / (f - s)) * (R - e) < W.x &&
        (j = !j),
        (R = e),
        (f = s));
    }
    return j;
  }
  function cj(D) {
    var W = hW[rW] || hW[FD] || T;
    if (!W)
      return (
        console.log("Unkown current position in isDotOutOfView", rW, FD),
        !0
      );
    var R = Math.floor(W.x / xW),
      f = Math.floor(W.y / xW),
      j = Math.floor(D.x / xW),
      C = Math.floor(D.y / xW),
      e = Math.ceil(KD / 2 / xW),
      s = Math.ceil(DW / 2 / xW);
    return j < R - e || j > R + e || C < f - s || C > f + s;
  }
  function pj(D) {
    if (D.shieldAppearAnim) {
      try {
        D.shieldAppearAnim.pause();
      } catch (D) {}
      D.shieldAppearAnim = null;
    }
    D.shield.alpha = 1;
    var W = D.shield.width;
    D.dotBlastAnim = anime({
      targets: D.shield,
      width: [W, 1.5 * W],
      height: [W, 1.5 * W],
      alpha: 0,
      duration: 300,
      easing: "linear",
      complete: function () {
        ((D.shield.width = W), (D.shield.height = W), (D.dotBlastAnim = null));
      },
    });
  }
  function Bj(D, W, R) {
    (delete ZW[D.zoneId],
      A &&
        (A.removeZone(
          D,
          D.zoneBounds.minX,
          D.zoneBounds.maxX,
          D.zoneBounds.minY,
          D.zoneBounds.maxY,
        ),
        3 == iD && W && lj(D)),
      W
        ? anime({
            targets: D,
            alpha: 0,
            duration: 250,
            easing: "linear",
            complete: (function (D) {
              return function () {
                c.removeChild(D);
              };
            })(D),
          })
        : c.removeChild(D),
      D.owner == rW && W && !R && UC(-D.areaScore / 4));
    for (var f = {}, j = 0; j < D.linePath.length; j++) {
      var C = D.linePath[j];
      (C.leftZoneId == D.zoneId && (C.leftZoneId = 0),
        C.rightZoneId == D.zoneId && (C.rightZoneId = 0),
        W &&
          !R &&
          (C.leftZoneId ||
            C.rightZoneId ||
            (C.dot1.shield &&
              !Ne(C.dot1) &&
              ((f[C.dot1.dotId] = !0),
              (C.dot1.shield.state = 0),
              (C.dot1.shield.alpha = 0)),
            C.dot2.shield &&
              !Ne(C.dot2) &&
              ((f[C.dot2.dotId] = !0),
              (C.dot2.shield.state = 0),
              (C.dot2.shield.alpha = 0)))),
        ZW[C.leftZoneId] ||
          ZW[C.rightZoneId] ||
          ns ||
          (cj(C.dot1) &&
            cj(C.dot2) &&
            (H.removeChild(C),
            delete tW[C.lineId],
            z && z.removeLine(C, C.dot1.position, C.dot2.position),
            C.dot1.lines.splice(C.dot1.lines.indexOf(C), 1),
            C.dot2.lines.splice(C.dot2.lines.indexOf(C), 1),
            Fj(C.dot1),
            Fj(C.dot2))));
    }
    for (var e in f) {
      var s = nW[e];
      s && pj(s);
    }
  }
  function vj(D) {
    var W = new PIXI.Container(),
      R = new PIXI.Graphics();
    (R.beginFill(32768),
      R.drawRoundedRect(0, 0, 4 * OD, OD, OD / 4),
      R.endFill(),
      W.addChild(R));
    var f = new PIXI.Graphics();
    return (
      f.beginFill(65280),
      f.drawRoundedRect(0, 0, 4 * OD, OD, OD / 4),
      f.endFill(),
      W.addChild(f),
      (W.outer = f),
      W.position.set(D.position.x - W.width / 2, D.position.y + 1.5 * OD),
      W
    );
  }
  function Fj(D) {
    0 == D.lines.length &&
      cj(D) &&
      (l.removeChild(D),
      delete nW[D.dotId],
      Q && Q.remove(D, D.position),
      D.healthBar && p.removeChild(D.healthBar),
      D.shield && l.removeChild(D.shield),
      D.text && l.removeChild(D.text));
  }
  function Jj(D, W, R, f, j, C, e) {
    (D < 0 && (D = 0), W >= E.width && (W = E.width - 1));
    for (
      var s = 4 * (R * E.width + D), G = 4 * (R * E.width + W), X = s;
      X <= G;
      X += 4
    )
      ((E.data[X + 0] = f),
        (E.data[X + 1] = j),
        (E.data[X + 2] = C),
        (E.data[X + 3] = e));
  }
  function kj() {
    ((E = a.createImageData(S.width, S.height)),
      (L = a.createImageData(S.width, S.height)),
      a.putImageData(E, 0, 0));
  }
  function Tj(D, W) {
    if (iC && W && bW) {
      if (qD > UD) {
        var R = Math.ceil((256 / qD) * UD);
        ((S.width = 256), (S.height = R));
      } else if (UD > qD) {
        var f = Math.ceil((256 / UD) * qD);
        ((document.getElementById("minimap").style.width = f + "px"),
          (S.width = f),
          (S.height = 256));
      } else ((S.width = 256), (S.height = 256));
      ((S.style.transformOrigin = "top left"),
        "256px" != document.getElementById("minimap").style.width &&
          (S.style.transform = "scale(0.375)"));
    }
    kj();
    for (
      var j = eR(rW),
        C = (16711680 & j) >> 16,
        e = (65280 & j) >> 8,
        s = 255 & j,
        G = 1,
        X = W ? 7 : 3;
      G + X <= D.byteLength;

    ) {
      if (W) {
        var N = D.getInt32(G);
        ((C =
          (16711680 &
            (j =
              (eD >= 1 || 2 == iD) && 1 == N
                ? 0
                : 1 == iD || 2 == iD
                  ? sR(N)
                  : eR(N))) >>
          16),
          (e = (65280 & j) >> 8),
          (s = 255 & j),
          (G += 4));
      }
      var d = D.getUint8(G),
        i = D.getUint8(G + 1),
        o = D.getUint8(G + 2);
      ((G += 3), Jj(i, o, d, C, e, s, 255));
    }
    (Oj && clearTimeout(Oj),
      (Oj = setTimeout(function () {
        a.putImageData(E, 0, 0);
      }, 100)));
  }
  function uj(D) {
    var W = D.getInt32(1),
      R = D.getInt32(5),
      f = oD[R];
    if (nW[W]) {
      var j = nW[W];
      (delete nW[W],
        Q && Q.remove(j, j.position),
        l.removeChild(j),
        mj(
          1 == iD || 2 == iD ? sR(j.owner) : eR(j.owner),
          j.x,
          j.y,
          6,
          OD,
          2,
          f ? { x: 0.25 * f.sx, y: 0.25 * f.sy } : void 0,
          3 == iD && j.isCaptured ? 0.6 : 1,
        ),
        j.healthBar && p.removeChild(j.healthBar),
        j.shield && l.removeChild(j.shield),
        j.text && l.removeChild(j.text));
      for (var C = 0; C < j.lines.length; C++) {
        var e = j.lines[C];
        (delete tW[e.lineId],
          z && z.removeLine(e, e.dot1.position, e.dot2.position),
          anime({
            targets: e,
            alpha: 0,
            duration: 250,
            easing: "linear",
            complete: (function (D) {
              return function () {
                H.removeChild(D);
              };
            })(e),
          }),
          e.leftZoneId && ZW[e.leftZoneId] && Bj(ZW[e.leftZoneId], !0),
          e.rightZoneId && ZW[e.rightZoneId] && Bj(ZW[e.rightZoneId], !0));
        var s = e.dot1 == j ? e.dot2 : e.dot1;
        (s.lines.splice(s.lines.indexOf(e), 1), Fj(s));
      }
    } else if (D.byteLength >= 21) {
      let W = D.getInt32(9),
        R = D.getFloat32(13),
        j = D.getFloat32(17);
      mj(
        1 == iD || 2 == iD ? sR(W) : eR(W),
        R,
        j,
        6,
        OD,
        2,
        f ? { x: 0.25 * f.sx, y: 0.25 * f.sy } : void 0,
        1,
      );
    }
    f &&
      (delete oD[R],
      v.removeChild(f),
      f.creator == rW && ND < 3 && j && ++cD <= 10 && gC(j.x, j.y, "+10"));
  }
  function Pj(D, W, R) {
    var f = new PIXI.Sprite(J["death-blast"] ? J["death-blast"] : J.shoot);
    ((f.x = D),
      (f.y = W),
      f.anchor.set(0.5),
      dW || (f.tint = 16739353),
      p.addChild(f),
      anime({
        targets: f,
        alpha: [1, 0],
        width: [0, 2 * R * 1.2],
        height: [0, 2 * R * 1.2],
        duration: 500,
        easing: "linear",
        complete: (function (D) {
          return function () {
            p.removeChild(D);
          };
        })(f),
      }));
  }
  var wj = !1;
  function Sj(D, W, R) {
    var f = new PIXI.Text(D, {
      fontFamily: "Arial",
      fontWeight: "bold",
      fontSize: Math.round(
        Math.min(window.innerHeight, window.innerWidth) / 30,
      ),
      fill: W || 56576,
      align: "center",
    });
    (f.anchor.set(0.5),
      f.position.set(window.innerWidth / 2, 0.1 * window.innerHeight),
      n.addChild(f),
      anime({
        targets: f,
        easing: "linear",
        alpha: [1, 0],
        y: 0.02 * window.innerHeight,
        duration: 2e3,
        complete: function () {
          n.removeChild(f);
        },
      }),
      R &&
        anime({
          targets: f.scale,
          x: [0.5, 1],
          y: [0.5, 1],
          easing: "easeOutBack",
          duration: 500,
        }));
  }
  function aj(D) {
    var W = {},
      R = {},
      f = {};
    for (var j in ZW) ZW[j].owner == D && (W[j] = !0);
    for (var j in tW) tW[j].owner == D && (R[j] = !0);
    for (var j in nW) nW[j].owner == D && (f[j] = !0);
    for (var j in W) {
      anime({
        targets: ZW[j],
        alpha: 0,
        duration: 250,
        easing: "linear",
        complete: (function (D) {
          return function () {
            c.removeChild(D);
          };
        })(ZW[j]),
      });
      var C = ZW[j];
      (delete ZW[j],
        A &&
          (A.removeZone(
            C,
            C.zoneBounds.minX,
            C.zoneBounds.maxX,
            C.zoneBounds.minY,
            C.zoneBounds.maxY,
          ),
          3 == iD && lj(C)));
    }
    for (var j in R) {
      var e = tW[j];
      (anime({
        targets: e,
        alpha: 0,
        duration: 250,
        easing: "linear",
        complete: (function (D) {
          return function () {
            H.removeChild(D);
          };
        })(e),
      }),
        delete tW[j],
        z && z.removeLine(e, e.dot1.position, e.dot2.position));
    }
    for (var j in f) {
      (nW[j].healthBar && p.removeChild(nW[j].healthBar),
        nW[j].shield && l.removeChild(nW[j].shield),
        nW[j].text && l.removeChild(nW[j].text),
        anime({
          targets: nW[j],
          alpha: 0,
          duration: 250,
          easing: "linear",
          complete: (function (D) {
            return function () {
              l.removeChild(D);
            };
          })(nW[j]),
        }));
      var s = nW[j];
      (delete nW[j], Q && Q.remove(s, s.position));
    }
  }
  function Ej(D) {
    return (
      '<span style="font-weight:700;color:' +
      me(eR(D)) +
      '">' +
      lR(JD[D]) +
      ($W ? " (" + KW[VW[D] - 1] + ")" : "") +
      "</span>"
    );
  }
  function Lj(D) {
    var W = D.getInt32(1),
      R = D.getUint8(5),
      f = D.getInt32(6),
      j = 50;
    D.byteLength >= 14 && (j = D.getFloat32(10));
    var C = 0;
    if (
      (D.byteLength >= 18 && (C = D.getInt32(14)),
      W == rW && tD++,
      ((1 == R && f == rW) ||
        (2 == R && C == rW) ||
        (5 == R && f == rW) ||
        f == mW) &&
        nD++,
      1 != iD && 2 != iD)
    )
      ((3 == iD && 0 != R) || aj(W),
        W != rW &&
          hW[W] &&
          (1 == R
            ? f == rW
              ? (Sj(
                  "You killed " + JD[W] + "!",
                  eW ? 16777215 : bR(eR(rW), -0.7),
                  !0,
                ),
                rf(
                  "<span>You killed </span><span>" +
                    lR(JD[W]) +
                    "</span><span> (kills: " +
                    nD +
                    ")</span>",
                  eW ? "info-dark" : "info",
                ))
              : GW ||
                rf(
                  "<span>" + lR(JD[W]) + "</span><span> has been killed</span>",
                  eW ? "info-dark" : "info",
                )
            : 2 == R
              ? (GW ||
                  rf(
                    "<span>" +
                      lR(JD[W]) +
                      "</span><span> crashed into a wall</span>" +
                      (C == rW ? "<span> (you get the kill)</span>" : ""),
                    eW ? "info-dark" : "info",
                  ),
                C == rW &&
                  Sj(
                    "You killed " + JD[W] + "!",
                    eW ? 16777215 : bR(eR(rW), -0.7),
                    !0,
                  ))
              : 3 == R
                ? GW ||
                  rf(
                    "<span>" +
                      lR(JD[W]) +
                      "</span><span> died in a collision</span>",
                    eW ? "info-dark" : "info",
                  )
                : 5 == R &&
                  (f == rW
                    ? (Sj(
                        "You exploded " + JD[W] + "!",
                        eW ? 16777215 : bR(eR(rW), -0.7),
                        !0,
                      ),
                      rf(
                        "<span>You exploded </span><span>" +
                          lR(JD[W]) +
                          "</span><span> (kills: " +
                          nD +
                          ")</span>",
                        eW ? "info-dark" : "info",
                      ))
                    : GW ||
                      rf(
                        "<span>" +
                          lR(JD[W]) +
                          "</span><span> has been exploded</span>",
                        eW ? "info-dark" : "info",
                      ))));
    else
      try {
        1 == R && (VW[W] == _W || VW[f] == _W || (bW && iC))
          ? f == rW
            ? (Sj(
                "You killed " + JD[W] + "!",
                eW ? 16777215 : bR(eR(rW), -0.7),
                !0,
              ),
              rf(
                "<span>You killed </span>" +
                  Ej(W) +
                  "<span> (kills: " +
                  nD +
                  ")</span>",
                eW ? "info-dark" : "info",
              ))
            : GW ||
              rf(
                Ej(W) + "<span> has been killed by </span>" + Ej(f),
                eW ? "info-dark" : "info",
              )
          : 2 == R && (VW[W] == _W || C == rW || (bW && iC))
            ? (GW ||
                rf(
                  Ej(W) +
                    "<span> crashed into a wall</span>" +
                    (C == rW ? "<span> (you get the kill)</span>" : ""),
                  eW ? "info-dark" : "info",
                ),
              C == rW &&
                Sj(
                  "You killed " + JD[W] + "!",
                  eW ? 16777215 : bR(eR(rW), -0.7),
                  !0,
                ))
            : 3 == R &&
              (VW[W] == _W || (bW && iC)) &&
              (GW ||
                rf(
                  Ej(W) + "<span> died colliding with </span>" + Ej(f),
                  eW ? "info-dark" : "info",
                ));
      } catch (D) {}
    if (
      (!hW[W] ||
        0 == R ||
        (1 != iD && 2 != iD && 3 != iD) ||
        Pj(hW[W].x, hW[W].y, j),
      W == rW)
    ) {
      if ((ND++, "undefined" != typeof Storage))
        try {
          localStorage.setItem("gamesPlayed", ND);
        } catch (D) {
          console.log(D);
        }
      switch (
        ((AD.visible = !1),
        (xD.visible = !1),
        (T = hW[rW] ? hW[rW].position : { x: qD / 2, y: UD / 2 }),
        (u = RD),
        !hW[rW] || (4 == iD && 4 == R) || (hW[rW].visible = !1),
        R)
      ) {
        case 0:
          var e = "The connection with the server has been lost";
          break;
        case 1:
          e =
            "You were killed by " + (JD[f] ? lR(JD[f]) : " an unknown player");
          break;
        case 2:
          var s = JD[f] ? lR(JD[f]) : "somebody";
          (1 != iD && 2 != iD) || (s = "Team " + KW[f - 1]);
          e = "You crashed into " + s + "'s wall";
          break;
        case 3:
          e = "You collided with " + (JD[f] ? lR(JD[f]) : " an unknown player");
          break;
        case 5:
          e =
            "You were exploded by " +
            (JD[f] ? lR(JD[f]) : " an unknown player");
      }
      if (4 == iD) {
        ((GD = []),
          (k.moving = !1),
          (hW[rW].moving = !1),
          (nC[0] = !1),
          (nC[1] = !1),
          (nC[2] = !1),
          (nC[3] = !1),
          (dD = N = RD / 60));
        var G = Math.floor(N / 60),
          X = Math.floor(N % 60);
        ((document.getElementById("gm-1v1-fight-duration").innerHTML =
          (G > 0 ? G + " min. " : "") + X + " s"),
          (BW = 0));
      } else if (2 == iD)
        ((document.getElementById("respawn-kill-reason-gm2").innerHTML = e),
          (document.getElementById("respawn-score-gm2").innerHTML =
            document.getElementById("lb-player-points").innerHTML),
          (document.getElementById("respawn-kills-gm2").innerHTML = nD),
          (nD = 0),
          (document.getElementById("respawn-deaths-gm2").innerHTML = tD),
          (document.getElementById("respawn-rounds-won-gm2").innerHTML =
            ZD + "/" + hD));
      else {
        var N;
        ((document.getElementById("respawn-kill-reason").innerHTML = e),
          (document.getElementById("respawn-score").innerHTML =
            document.getElementById("lb-player-points").innerHTML),
          (document.getElementById("respawn-map").innerHTML =
            document.getElementById("map-control-value").innerHTML + "%"),
          (dD = N = RD / 60));
        ((G = Math.floor(N / 60)), (X = Math.floor(N % 60)));
        ((document.getElementById("respawn-alive").innerHTML =
          (G > 0 ? G + " min. " : "") + X + " s"),
          (document.getElementById("respawn-level").innerHTML =
            document.getElementById("level-value").innerHTML));
      }
      ((document.getElementById("choose-superpower").style.display = "none"),
        (document.getElementById("xp-block").style.display = "none"),
        (document.getElementById("upgrade-block").style.display = "none"),
        (wj = !0),
        setTimeout(function () {
          (iC || 4 != iD
            ? iC ||
              (2 == iD && 3 == aW) ||
              (document.getElementById(
                "respawn" + (2 == iD ? "-gm2" : ""),
              ).style.display = "block")
            : (wf(function () {
                ((document.getElementById("gm-1v1-button-back").style.display =
                  "none"),
                  (document.getElementById(
                    "gm-1v1-button-continue",
                  ).style.display = "inline-block"),
                  (document.getElementById(
                    "gm-1v1-main",
                  ).style.gridTemplateRows = "100% 50%"),
                  Af(),
                  (document.getElementById("gm-1v1-result").style.display =
                    "block"),
                  (document.getElementById("gm-1v1-noresult").style.display =
                    "none"),
                  hf(),
                  (document.getElementById("chat-history-full").scrollTop =
                    document.getElementById("chat-history-full").scrollHeight),
                  Sf());
              }),
              "undefined" != typeof aiptag &&
                aiptag.cmd.display.push &&
                !Ae &&
                Date.now() - VD > 3e4 &&
                (aiptag.cmd.display.push(function () {
                  aipDisplayTag.display("defly-io_300x250");
                }),
                (VD = Date.now()))),
            (wj = !1));
        }, 1500),
        (AD.visible = !1),
        (xD.visible = !1),
        (De = null),
        "undefined" != typeof aiptag &&
          aiptag.cmd.display.push &&
          !Ae &&
          (aiptag.cmd.display.push(function () {
            aipDisplayTag.display("defly-io_300x250");
          }),
          aiptag.cmd.display.push(function () {
            aipDisplayTag.display("defly-io_728x90");
          })),
        parseInt(document.getElementById("lb-player-points").innerHTML),
        parseInt(
          Math.floor(
            100 * document.getElementById("map-control-value").innerHTML,
          ),
        ),
        Math.floor(N),
        document.getElementById("level-value").innerHTML,
        "undefined" != typeof gtag &&
          (gtag("event", "PlayerKilled", {
            event_category: "Game",
            score: parseInt(
              document.getElementById("lb-player-points").innerHTML,
            ),
            mapPercent: parseInt(
              Math.floor(
                100 * document.getElementById("map-control-value").innerHTML,
              ),
            ),
            gameDuration: Math.floor(N),
          }),
          gtag("set", {
            page_title: "respawn" + (2 == iD ? "-gm2" : ""),
            page_path: "/respawn" + (2 == iD ? "-gm2" : ""),
          }),
          gtag("event", "page_view")),
        (document.getElementById("respawn-panel-earnings").style.display =
          "none"),
        (document.getElementById("respawn-panel-earnings-gm2").style.display =
          "none"),
        (document.getElementById("buy-screen").style.display = "none"),
        document.getElementById("game-won") &&
          document.body.removeChild(document.getElementById("game-won")));
    } else W == FD && hW[W] && (T = hW[W].position);
    (4 == iD &&
      hW[W] &&
      (4 != R &&
        ((hW[W].visible = !1),
        (hW[W].usernameText.visible = !1),
        hW[W].badge && (hW[W].badge.visible = !1)),
      (hW[W].moving = !1),
      (hW[W].sx = 0),
      (hW[W].sy = 0)),
      !hW[W] ||
        (4 == iD && 4 == R) ||
        mj(eR(W), hW[W].x, hW[W].y, 10, 0.5 * YD, 6),
      3 != iD && 4 != iD && delete CR[W],
      4 == iD ||
        (1 != R && 5 != R) ||
        f != rW ||
        !hW[W] ||
        (gC(hW[W].x, hW[W].y, 2 == iD ? "+1000" : "+500"), UC(500)));
  }
  var nj,
    tj = !1;
  var Zj = -1;
  function hj(D) {
    (clearTimeout(nj), (Zj = D));
    var W = new DataView(new ArrayBuffer(5));
    (W.setUint8(0, 8),
      W.setInt32(1, D),
      N.send(W.buffer),
      document.getElementById("team-choice-buttons") &&
        (document.getElementById("team-choice-buttons").style.display = "none"),
      (document.getElementById("team-choice-loading").style.display = "block"));
  }
  function rj() {
    var D = new DataView(new ArrayBuffer(1));
    (D.setUint8(0, 9), N.send(D.buffer));
  }
  function mj(D, W, R, f, j, C, e, s) {
    void 0 === s && (s = 1);
    for (var G = e ? Math.atan2(e.y, e.x) : null, X = 0; X < f; X++) {
      var N = new PIXI.Sprite(J.debris);
      ((N.tint = D),
        (N.alpha = s),
        (N.width = j),
        (N.height = (j / N.texture.width) * N.texture.height));
      var d = G
          ? G + Math.random() * Math.PI - Math.PI / 2
          : Math.random() * Math.PI * 2,
        i = Math.random() * YD * C,
        o = (Math.random() * Math.PI) / 4;
      ((N.x = W + Math.cos(d) * YD * 0.25),
        (N.y = R + Math.sin(d) * YD * 0.25),
        (N.rotation = Math.random() * Math.PI * 2),
        F.addChild(N),
        anime({
          targets: N,
          x: W + Math.cos(d) * i + (e ? e.x : 0),
          y: R + Math.sin(d) * i + (e ? e.y : 0),
          rotation: N.rotation + o,
          alpha: 0,
          duration: 2e3,
          easing: "easeOutQuart",
          complete: (function (D) {
            return function () {
              F.removeChild(D);
            };
          })(N),
        }));
    }
  }
  function _j(D) {
    return D.toFixed(2).replace(/[.]?0+$/, "");
  }
  var Vj = 0;
  function Qj(D) {
    for (var W in oD) zj(oD[W], D);
  }
  function zj(D, W) {
    if (RD + W <= D.initialTurn)
      return ((D.x = D.initialX), void (D.y = D.initialY));
    ((D.lifetime -= W),
      (D.x += ((1 * D.sx) / 60) * W),
      (D.y += ((1 * D.sy) / 60) * W));
  }
  function Aj(D, W) {
    var R = D.getInt32(1);
    ZW[R] && Bj(ZW[R], !0, W);
  }
  function xj(D, W, R) {
    var f = D.getFloat32(1);
    var j = function (D) {
        return W ? (R ? D.x >= f : D.x < f) : R ? D.y >= f : D.y < f;
      },
      C = {},
      e = {},
      s = {};
    for (var G in ZW) {
      var X = !0;
      if ((d = ZW[G]).simplified)
        for (var N = 0; N < d.simplifiedDotPath.length; N++) {
          if (!j((M = d.simplifiedDotPath[N]))) {
            X = !1;
            break;
          }
        }
      else
        for (N = 0; N < d.linePath.length; N++) {
          if (!j((i = d.linePath[N]).dot1) || !j(i.dot2)) {
            X = !1;
            break;
          }
        }
      X && (C[G] = !0);
    }
    for (var G in C) {
      var d = ZW[G];
      (0,
        delete ZW[G],
        A &&
          A.removeZone(
            d,
            d.zoneBounds.minX,
            d.zoneBounds.maxX,
            d.zoneBounds.minY,
            d.zoneBounds.maxY,
          ),
        c.removeChild(d));
      for (N = 0; N < d.linePath.length; N++) {
        ((i = d.linePath[N]).leftZoneId == d.zoneId && (i.leftZoneId = 0),
          i.rightZoneId == d.zoneId && (i.rightZoneId = 0),
          i.leftZoneId ||
            i.rightZoneId ||
            (i.dot1.shield &&
              !Ne(i.dot1) &&
              ((i.dot1.shield.state = 0), (i.dot1.shield.alpha = 0)),
            i.dot2.shield &&
              !Ne(i.dot2) &&
              ((i.dot2.shield.state = 0), (i.dot2.shield.alpha = 0))));
      }
    }
    for (var G in tW) {
      var i = tW[G];
      ZW[i.leftZoneId] ||
        ZW[i.rightZoneId] ||
        (j(i.dot1) && j(i.dot2) && (e[i.lineId] = !0));
    }
    for (var G in e) {
      tW[G] || console.error("could not find line ", G);
      i = tW[G];
      (delete tW[G],
        z && z.removeLine(i, i.dot1.position, i.dot2.position),
        H.removeChild(i),
        i.dot1.lines.splice(i.dot1.lines.indexOf(i), 1),
        i.dot2.lines.splice(i.dot2.lines.indexOf(i), 1));
    }
    for (var G in nW) {
      if (0 == (M = nW[G]).lines.length) j(M) && (s[G] = !0);
      else
        for (var o = 0; o < M.lines.length; o++)
          tW[M.lines[o].lineId] ||
            console.error("dot has removed line", G, M, M.lines[o].lineId);
    }
    for (var G in s) {
      var M = nW[G];
      (delete nW[G],
        Q && Q.remove(M, M.position),
        l.removeChild(M),
        M.healthBar && p.removeChild(M.healthBar),
        M.shield && l.removeChild(M.shield),
        M.text && l.removeChild(M.text));
    }
  }
  function Ij(D, W) {
    for (var R = "", f = 0; f < W; f++) R += D;
    return R;
  }
  var Yj,
    Oj,
    gj,
    qj = 0;
  function Uj() {
    var D = "";
    (XR.SUPERPOWER.length >= 1 &&
      XR.SUPERPOWER[0] &&
      Object.keys(XR.SUPERPOWER[0]).length > 0 &&
      (D = Bs(XR.SUPERPOWER[0])),
      XR.SUPERPOWER.length >= 2 &&
        XR.SUPERPOWER[1] &&
        Object.keys(XR.SUPERPOWER[1]).length > 0 &&
        (D += (D.length > 0 ? " or " : "") + Bs(XR.SUPERPOWER[1])));
    var W = vD
      ? RR[pD] + " active"
      : BD >= 100
        ? RR[pD] + " ready, " + (vR ? "double-tap" : "press " + D)
        : "Recharging " + RR[pD] + "...";
    document.getElementById("superpower-label").textContent != W &&
      (document.getElementById("superpower-label").textContent = W);
    var R = Math.min(100, BD) + "%";
    document.getElementById("superpower-fuel-value").style.width != R &&
      (document.getElementById("superpower-fuel-value").style.width = R);
  }
  function Kj() {
    var D = new DataView(new ArrayBuffer(9));
    (D.setUint8(0, 7),
      D.setFloat32(1, k.aimDirection),
      D.setFloat32(5, k.aimDistance),
      N.send(D.buffer));
  }
  function DC(D) {
    return MD ? Math.round(D / JW) * JW + (JW / 2) * 0 : D;
  }
  function WC(D) {
    (hW[D].parent.removeChild(hW[D]),
      hW[D].usernameText.parent.removeChild(hW[D].usernameText),
      hW[D].shield && hW[D].shield.parent.removeChild(hW[D].shield),
      hW[D].badge && hW[D].badge.parent.removeChild(hW[D].badge));
    var W = hW[D];
    (delete hW[D],
      Xf(D),
      hW[D].position.set(W.x, W.y),
      (hW[D].rotation = W.rotation));
  }
  anime.easings.flashbangCurve = function (D) {
    return D < 0.5
      ? anime.easings.easeInQuad(2 * D) / 2
      : anime.easings.easeInQuad(2 * (0.5 - (D - 0.5))) + 0.5;
  };
  var RC = [],
    fC = !1;
  function jC() {
    for (var D = 0; D < RC.length; D++)
      (p.removeChild(RC[D].playerText), p.removeChild(RC[D]));
    ((RC = []), (fC = !1));
  }
  function CC(D) {
    var W = window.innerWidth / 2,
      R = window.innerHeight / 2,
      f = (D.y - R) / (D.x - W),
      j = f * W,
      C = R / f;
    return -R <= j && j <= R
      ? D.x > W
        ? { x: window.innerWidth, y: R + f * W, s: 0 }
        : { x: 0, y: R - f * W, s: 2 }
      : -W <= C && C <= W
        ? D.y > R
          ? { x: W + R / f, y: window.innerHeight, s: 3 }
          : { x: W - R / f, y: 0, s: 1 }
        : null;
  }
  function eC(D) {
    if (T) return T;
    var W = bD[4] / 2;
    !vR && k.aimDistance > 0 && (W = Math.min(k.aimDistance, W));
    var R = new PIXI.Point(
      (D ? D.x : hW[rW].x) + W * Math.cos(k.aimDirection),
      (D ? D.y : hW[rW].y) + W * Math.sin(k.aimDirection),
    );
    return (bf(R), R);
  }
  function sC() {
    if (!T) {
      var D = eC();
      if (ns) {
        for (var W in nW) {
          var R = nW[W];
          if (R.owner == _W)
            if (
              (((D = eC()).x = DC(D.x)),
              (D.y = DC(D.y)),
              R.position.dst(D) < OD)
            ) {
              if (De && De != R)
                if (!zs(R, De))
                  ((f = new DataView(new ArrayBuffer(25))).setInt32(1, ts++),
                    f.setInt32(5, R.owner),
                    f.setInt32(9, De.dotId),
                    f.setInt32(13, R.dotId),
                    f.setInt32(17, 0),
                    f.setInt32(21, 0),
                    Nj(f));
              return ((De = R), void (AD.visible = !0));
            }
        }
        var f = new DataView(new ArrayBuffer(27)),
          j = ts++;
        if (
          (f.setInt32(1, j),
          f.setInt32(5, _W),
          f.setFloat32(9, DC(D.x)),
          f.setFloat32(13, DC(D.y)),
          f.setUint8(17, 1),
          f.setUint8(18, 1),
          f.setFloat32(19, 0),
          f.setInt32(23, 0),
          sj(f),
          null != De)
        )
          ((f = new DataView(new ArrayBuffer(25))).setInt32(1, ts++),
            f.setInt32(5, _W),
            f.setInt32(9, De.dotId),
            f.setInt32(13, j),
            f.setInt32(17, 0),
            f.setInt32(21, 0),
            Nj(f));
        ((De = nW[j]), (AD.visible = !0), (aC = !1));
      } else {
        ((f = new DataView(new ArrayBuffer(1))).setUint8(0, 16),
          N.send(f.buffer),
          (aC = !1));
      }
    }
  }
  function GC(D, W) {
    if (
      (document
        .getElementById("upgrade-block")
        .classList.contains("ask-redo") &&
        !W &&
        lf(!1),
      yD <= 0)
    )
      setTimeout(function () {
        ((document.getElementById("upgrade-block").style.left = "-264px"),
          (document.getElementById("upgrade-block").style.display = "none"));
      }, 300);
    else {
      var R = new DataView(new ArrayBuffer(2));
      (R.setUint8(0, 5),
        R.setUint8(1, D),
        N.send(R.buffer),
        bD[D] < _D[D] &&
          --yD <= 0 &&
          anime({
            targets: "#upgrade-block",
            easing: "easeInQuad",
            left: "-264px",
            duration: 250,
            complete: function () {
              yD <= 0 &&
                ((document.getElementById("upgrade-block").style.left =
                  "-264px"),
                (document.getElementById("upgrade-block").style.display =
                  "none"));
            },
          }),
        window.event && window.event.preventDefault());
    }
  }
  function XC() {
    var D = new DataView(new ArrayBuffer(5));
    (D.setUint8(0, 4), D.setInt32(1, uD), N.send(D.buffer));
  }
  function NC() {
    ((document.getElementById("respawn-gm2").style.display = "none"),
      Pf((vR ? "Tap" : "Click") + " anywhere to spectate next player", 1e4));
  }
  var dC,
    iC = !1;
  function oC(D, W) {
    if (N && 1 == N.readyState) {
      W || (W = "");
      var R = new DataView(new ArrayBuffer(3 + 2 * W.length));
      (R.setUint8(0, 128),
        R.setUint8(1, D),
        Df(R, 2, W),
        N.send(R.buffer),
        (iC = !0));
    }
  }
  var MC = 0;
  function yC() {
    if (N && 1 == N.readyState && ((hW[rW] && !T) || iC)) {
      var D = new DataView(new ArrayBuffer(20));
      D.setUint8(0, 2);
      var W = (k.shooting ? 1 : 0) + (k.moving ? 2 : 0) + (1 == SW ? 4 : 0);
      (D.setUint8(1, W),
        D.setFloat32(2, k.moveDirection),
        D.setFloat32(6, k.aimDirection),
        D.setInt16(10, s || 0),
        D.setFloat32(12, k.aimDistance),
        N.send(D.buffer),
        (MC = new Date().getTime()),
        sD.push(MC),
        GD.push({
          turn: RD + (60 * (s || 0)) / 1e3,
          input: {
            shooting: k.shooting,
            moving: k.moving,
            aimDirection: k.aimDirection,
            moveDirection: k.moveDirection,
          },
        }),
        (FC = !1));
    }
    ns &&
      GD.push({
        turn: RD,
        input: {
          shooting: k.shooting,
          moving: k.moving,
          aimDirection: k.aimDirection,
          moveDirection: k.moveDirection,
        },
      });
  }
  var $C,
    bC,
    lC,
    HC,
    cC,
    pC,
    BC,
    vC = 0,
    FC = !1;
  function JC(D) {
    if ((0 != U || ns) && (4 != iD || !T)) {
      if (((jD = D.clientX), (CD = D.clientY), hW[rW])) {
        var W = Math.atan2(
          CD - window.innerHeight / 2,
          jD - window.innerWidth / 2,
        );
        ((hW[rW].rotation = W),
          (k.aimDirection = W),
          (k.aimDistance =
            Math.sqrt(
              Math.pow(CD - window.innerHeight / 2, 2) +
                Math.pow(jD - window.innerWidth / 2, 2),
            ) / o.scale.x),
          1 == XD &&
            ((k.moveDirection = W + (tC ? Math.PI : 0)), (k.moving = !0)),
          CW &&
            ((k.moveDirection = k.aimDirection),
            (k.moving = k.aimDistance > 4 * YD)));
        var R = new Date().getTime();
        R - vC > 20 ? (yC(), (vC = R)) : (FC = !0);
      }
      if (ns) {
        var f = eC();
        document.getElementById("defuse-editor-position").innerHTML =
          DC(f.x).toFixed(2) + " " + DC(f.y).toFixed(2);
      }
    }
  }
  function kC(D) {
    return (
      Math.pow(D.clientX - _.x, 2) + Math.pow(D.clientY - _.y, 2) <=
      Math.pow(_.width, 2)
    );
  }
  function TC(D) {
    if (0 != U)
      if (FD && 2 != iD && 4 != iD)
        document.getElementById(
          "respawn" + (2 == iD ? "-gm2" : ""),
        ).style.display = "block";
      else if (4 != iD || !T)
        if (2 == iD && T) uC();
        else {
          var W = new Date().getTime(),
            R = 1 * yR;
          if ("touchend" === D.type || "touchcancel" === D.type)
            for (var f = 0; f < D.changedTouches.length; f++) {
              var j = D.changedTouches[f];
              if (
                ($C && $C.identifier == j.identifier
                  ? ((k.moving = !1),
                    yC(),
                    (Z.visible = !1),
                    (h.visible = !1),
                    ($C = null))
                  : HC && HC.identifier == j.identifier
                    ? ((k.shooting = !1),
                      yC(),
                      (r.visible = !1),
                      (m.visible = !1),
                      (HC = null))
                    : lC &&
                      lC.identifier == j.identifier &&
                      ((aC = !1), (lC = null)),
                pC && j.identifier == pC.identifier && W - pC.time < 250)
              )
                if (
                  (G = Math.sqrt(
                    Math.pow(pC.clientX - j.clientX, 2) +
                      Math.pow(pC.clientY - j.clientY, 2),
                  )) <
                  0.2 * yR
                ) {
                  if (BC && W - BC.time < 250)
                    if (
                      (G = Math.sqrt(
                        Math.pow(BC.clientX - j.clientX, 2) +
                          Math.pow(BC.clientY - j.clientY, 2),
                      )) <
                      0.2 * yR
                    ) {
                      var C = k.aimDirection,
                        e = k.aimDistance;
                      ((k.aimDirection = Math.atan2(
                        j.clientY - window.innerHeight / 2,
                        j.clientX - window.innerWidth / 2,
                      )),
                        (k.aimDistance =
                          Math.sqrt(
                            Math.pow(window.innerWidth / 2 - j.clientX, 2) +
                              Math.pow(window.innerHeight / 2 - j.clientY, 2),
                          ) / o.scale.x),
                        Kj(),
                        (C = k.aimDirection = C),
                        (e = k.aimDistance = e));
                    }
                  (BC = {
                    clientX: j.clientX,
                    clientY: j.clientY,
                    identifier: j.identifier,
                  }).time = W;
                }
            }
          else if ("touchstart" === D.type)
            for (f = 0; f < D.changedTouches.length; f++) {
              j = D.changedTouches[f];
              if (
                (((pC = {
                  clientX: j.clientX,
                  clientY: j.clientY,
                  identifier: j.identifier,
                }).time = W),
                kC(j) && !k.shooting)
              )
                ((W = new Date().getTime()) - SC > 200
                  ? (sC(), (SC = W))
                  : (aC = !0),
                  3 == iD &&
                    ((aC = !0),
                    (lC = {
                      clientX: j.clientX,
                      clientY: j.clientY,
                      identifier: j.identifier,
                    })),
                  (pC = null));
              else
                j.clientX <= window.innerWidth / 2
                  ? (($C = {
                      clientX: j.clientX,
                      clientY: j.clientY,
                      identifier: j.identifier,
                    }),
                    (Z.width = R),
                    (Z.height = R),
                    (Z.x = $C.clientX),
                    (Z.y = $C.clientY),
                    (h.width = R / 2),
                    (h.height = R / 2),
                    (h.x = $C.clientX),
                    (h.y = $C.clientY),
                    (Z.visible = !0),
                    (h.visible = !0))
                  : ((HC = {
                      clientX: j.clientX,
                      clientY: j.clientY,
                      identifier: j.identifier,
                    }),
                    (r.width = R),
                    (r.height = R),
                    (r.x = HC.clientX),
                    (r.y = HC.clientY),
                    (m.width = R / 2),
                    (m.height = R / 2),
                    (m.x = HC.clientX),
                    (m.y = HC.clientY),
                    (r.visible = !0),
                    (m.visible = !0));
            }
          else if ("touchmove" === D.type)
            for (f = 0; f < D.changedTouches.length; f++) {
              j = D.changedTouches[f];
              if ($C && j.identifier == $C.identifier && hW[rW]) {
                if (
                  ((bC = {
                    clientX: j.clientX,
                    clientY: j.clientY,
                    identifier: j.identifier,
                  }),
                  (h.x = bC.clientX),
                  (h.y = bC.clientY),
                  (G = Math.sqrt(
                    Math.pow(bC.clientX - $C.clientX, 2) +
                      Math.pow(bC.clientY - $C.clientY, 2),
                  )) >=
                    0.2 * R)
                ) {
                  var s = Math.atan2(
                    bC.clientY - $C.clientY,
                    bC.clientX - $C.clientX,
                  );
                  ((k.moveDirection = s),
                    (k.moving = !0),
                    (W = new Date().getTime()) - vC > 20
                      ? (yC(), (vC = W))
                      : (FC = !0),
                    G >= 0.4 * R &&
                      ((h.x = Z.x + Math.cos(s) * R * 0.4),
                      (h.y = Z.y + Math.sin(s) * R * 0.4),
                      ($C.clientX =
                        j.clientX + Math.cos(s + Math.PI) * Math.min(G, R)),
                      ($C.clientY =
                        j.clientY + Math.sin(s + Math.PI) * Math.min(G, R)),
                      (Z.x = $C.clientX),
                      (Z.y = $C.clientY)));
                }
              } else if (HC && j.identifier == HC.identifier && hW[rW]) {
                ((cC = {
                  clientX: j.clientX,
                  clientY: j.clientY,
                  identifier: j.identifier,
                }),
                  (m.x = cC.clientX),
                  (m.y = cC.clientY));
                var G = Math.sqrt(
                  Math.pow(cC.clientX - HC.clientX, 2) +
                    Math.pow(cC.clientY - HC.clientY, 2),
                );
                s = Math.atan2(
                  cC.clientY - HC.clientY,
                  cC.clientX - HC.clientX,
                );
                ((k.aimDirection = s),
                  (hW[rW].rotation = s),
                  (k.shooting = !0),
                  (W = new Date().getTime()) - vC > 20
                    ? (yC(), (vC = W))
                    : (FC = !0),
                  G >= 0.4 * R &&
                    ((m.x = r.x + Math.cos(s) * R * 0.4),
                    (m.y = r.y + Math.sin(s) * R * 0.4)));
              }
            }
          D.preventDefault();
        }
  }
  function uC(D, W) {
    var R = new DataView(new ArrayBuffer(2 + (D ? 4 : 0)));
    (R.setUint8(0, 12),
      R.setUint8(1, W ? 1 : 0),
      D && R.setInt32(2, D),
      N.send(R.buffer));
  }
  function PC(D) {
    LD = D ? 1 : -1;
    try {
      localStorage.setItem("chatGuidelines", LD);
    } catch (D) {}
    ((sW = !D), (document.getElementById("settings-disablechat").checked = sW));
    try {
      localStorage.setItem("chatDisabled", sW ? 1 : 0);
    } catch (D) {}
    document
      .getElementById("chat-guidelines-popup")
      .classList.remove("visible");
  }
  function wC() {
    if (1 == LD) return;
    if (-1 == LD && !settings.chatEnabled) return;
    let D = document.getElementById("chat-guidelines-popup");
    D &&
      (D.classList.add("visible"),
      document.activeElement == document.getElementById("chat-input") &&
        hideChatInput());
  }
  var SC = 0,
    aC = !1;
  function EC(D) {
    if (
      (iC ||
        !T ||
        wj ||
        2 == iD ||
        4 == iD ||
        (document.getElementById("respawn").style.display = "block"),
      (0 != U || ns) && (4 != iD || !T))
    )
      if (2 == iD && T) uC();
      else {
        (void 0 !== Es[D.button] && (_C(Es[D.button]), D.preventDefault()),
          window.focus());
        var W = document.getElementById("chat-input");
        W &&
          document.activeElement == W &&
          (document.getElementById("chat-block").classList.remove("typing"),
          W.blur());
      }
  }
  function LC(D) {
    (0 != U || ns) &&
      ((ns &&
        D.target.parentElement &&
        "defuse-help-content" == D.target.parentElement.id) ||
        (4 == iD && T) ||
        (void 0 !== Es[D.button] && VC(Es[D.button])));
  }
  var nC = [!1, !1, !1, !1],
    tC = !1,
    ZC = !1,
    hC = !1;
  function rC() {
    if ((iC || hW[rW]) && 1 != XD)
      if (nC[0] || nC[1] || nC[2] || nC[3]) {
        var D = 0,
          W = 0;
        (nC[0] ? (W -= 1) : nC[1] && (W += 1),
          nC[2] ? (D -= 1) : nC[3] && (D += 1));
        var R = Math.atan2(W, D);
        ((k.moving && k.moveDirection == R) ||
          ((k.moving = !0), (k.moveDirection = R), yC()),
          iC && (FD = 0));
      } else ((k.moving = !1), yC());
  }
  var mC = !1;
  function _C(D) {
    switch (D) {
      case "MUP":
        ((nC[0] = !0), rC());
        break;
      case "MDOWN":
        ((nC[1] = !0), rC());
        break;
      case "MLEFT":
        ((nC[2] = !0), rC());
        break;
      case "MRIGHT":
        ((nC[3] = !0), rC());
        break;
      case "TLEFT":
        ZC = !0;
        break;
      case "TRIGHT":
        hC = !0;
        break;
      case "SHOOT":
        ((k.shooting = !0), yC(), (AD.visible = !1));
        break;
      case "BUILD":
        if (!mC && !k.shooting) {
          mC = !0;
          var W = new Date().getTime();
          (W - SC > 200 ? (sC(), (SC = W)) : (aC = !0), 3 == iD && (aC = !0));
        }
        break;
      case "SUPERPOWER":
        vD || Kj();
    }
  }
  function VC(D) {
    switch (D) {
      case "MUP":
        ((nC[0] = !1), rC());
        break;
      case "MDOWN":
        ((nC[1] = !1), rC());
        break;
      case "MLEFT":
        ((nC[2] = !1), rC());
        break;
      case "MRIGHT":
        ((nC[3] = !1), rC());
        break;
      case "TLEFT":
        ZC = !1;
        break;
      case "TRIGHT":
        hC = !1;
        break;
      case "SHOOT":
        if (((k.shooting = !1), yC(), (AD.visible = !!De), ns))
          for (var W in ((De = null), (AD.visible = !1), nW)) {
            var R = nW[W],
              f = eC();
            if (((f.x = DC(f.x)), (f.y = DC(f.y)), R.position.dst(f) < OD)) {
              var j = new DataView(new ArrayBuffer(9));
              return (j.setInt32(1, R.dotId), j.setInt32(5, 0), void uj(j));
            }
          }
        break;
      case "BUILD":
        ((mC = !1), 3 == iD && (aC = !1));
        break;
      case "MOVEWMOUSE":
        jW &&
          (zC++,
          (CW = !CW),
          OC(),
          (k.moving = !1),
          yC(),
          zC < 4 &&
            Pf(
              "Move with mouse " +
                (CW ? "ENABLED" : "DISABLED") +
                (XR.MOVEWMOUSE.length > 0 &&
                XR.MOVEWMOUSE[0] &&
                Object.keys(XR.MOVEWMOUSE[0]).length > 0
                  ? " (shortcut: " + Bs(XR.MOVEWMOUSE[0]) + ")"
                  : ""),
              2e3,
            ));
        break;
      case "TEAMMATES":
        (1 != iD && 2 != iD) || (fC ? jC() : (jC(), (fC = !0)));
    }
  }
  function QC(D) {
    if (
      D.isTrusted &&
      D instanceof KeyboardEvent &&
      (0 != U || ns) &&
      (4 != iD || !T)
    ) {
      var W = "string" == typeof D.code && D.code.length > 0,
        R = document.getElementById("chat-input");
      if (!(R && document.activeElement == R)) {
        if (W && Ss[D.code]) _C(Ss[D.code]);
        else if ((W && "Digit1" == D.code) || (!W && 49 == D.keyCode)) GC(0);
        else if ((W && "Digit2" == D.code) || (!W && 50 == D.keyCode)) GC(1);
        else if ((W && "Digit3" == D.code) || (!W && 51 == D.keyCode)) GC(2);
        else if ((W && "Digit4" == D.code) || (!W && 52 == D.keyCode)) GC(3);
        else if ((W && "Digit5" == D.code) || (!W && 53 == D.keyCode)) GC(4);
        else if ((W && "Digit6" == D.code) || (!W && 54 == D.keyCode)) GC(5);
        else if ((W && "Digit7" == D.code) || (!W && 55 == D.keyCode)) GC(6);
        else if (66 == D.keyCode) {
          (f = document.getElementById("xp-block")).style.opacity &&
          1 != f.style.opacity
            ? 0 == f.style.opacity
              ? (f.style.opacity = 1)
              : 0.5 == f.style.opacity && (f.style.opacity = 0)
            : (f.style.opacity = 0.5);
        } else if (76 == D.keyCode) {
          var f;
          (f = document.getElementById("leaderboard-block")).style.opacity &&
          1 != f.style.opacity
            ? 0 == f.style.opacity
              ? (f.style.opacity = 1)
              : 0.5 == f.style.opacity && (f.style.opacity = 0)
            : (f.style.opacity = 0.5);
        } else if (73 == D.keyCode)
          document.getElementById("settings-popup").style.display =
            "block" == document.getElementById("settings-popup").style.display
              ? "none"
              : "block";
        else if (
          !(
            9 == D.keyCode ||
            (D.keyCode >= 65 && D.keyCode <= 90) ||
            60 == D.keyCode
          )
        )
          return;
        T || D.preventDefault();
      }
    }
  }
  var zC = 0;
  function AC(D) {
    if (D.isTrusted && D instanceof KeyboardEvent) {
      var W = 4 == iD && !!T;
      if (0 != U || ns || W) {
        var R = document.getElementById("chat-input"),
          f = R && document.activeElement == R,
          j = "string" == typeof D.code && D.code.length > 0;
        if (W)
          13 == D.keyCode &&
            (f
              ? (R.value.length > 0 && mf(R.value), (R.value = ""), R.blur())
              : xC());
        else if (f)
          13 == D.keyCode &&
            (R.value.length > 0 && mf(R.value),
            (R.value = ""),
            R.blur(),
            document.getElementById("chat-block").classList.remove("typing"));
        else if (j && Ss[D.code]) VC(Ss[D.code]);
        else if (iC && ((j && "KeyJ" == D.code) || (!j && 74 == D.keyCode))) {
          var C = document.getElementById("xp-block");
          ((C.style.display = "block" == C.style.display ? "none" : "block"),
            (C.getElementsByClassName("xp-bar")[0].style.display = "none"),
            (C.getElementsByClassName("text")[1].style.display = "none"));
          for (var e = "", s = 0; s < zW; s++) {
            var G = gW[s + (eD >= 1 ? 1 : 0)];
            16252714 == G && (G = 13817893);
            var X = bR(G, 0.2);
            e +=
              '<div class="bar" id="map-control-bar-team-' +
              ((eD >= 1 ? 1 : 0) + s) +
              '" style="background: linear-gradient(to bottom, ' +
              me(G) +
              ", " +
              me(X) +
              ');"></div>';
          }
          document.getElementById("score-bars").innerHTML = e;
        } else if (iC && ((j && "KeyI" == D.code) || (!j && 73 == D.keyCode))) {
          var N = document.getElementById("fps");
          N.style.display = "block" == N.style.display ? "none" : "block";
        } else if (iC && ((j && "KeyO" == D.code) || (!j && 79 == D.keyCode)))
          oC(2);
        else if (iC && ((j && "KeyR" == D.code) || (!j && 82 == D.keyCode)))
          oC(5);
        else if (iC && ((j && "KeyT" == D.code) || (!j && 84 == D.keyCode)))
          (clearInterval(of), (of = null));
        else if (iC && ((j && "KeyY" == D.code) || (!j && 89 == D.keyCode)))
          clearInterval(Mf);
        else if (iC && ((j && "KeyN" == D.code) || (!j && 78 == D.keyCode)))
          oC(6);
        else if (iC && ((j && 77 == D.keyCode) || (!j && 77 == D.keyCode)))
          "none" == S.style.transform
            ? ((document.getElementById("minimap").style.width =
                0.375 * S.width + "px"),
              (document.getElementById("minimap").style.height =
                0.375 * S.height + "px"),
              (S.style.transform = "scale(0.375)"))
            : ((document.getElementById("minimap").style.width =
                S.width + "px"),
              (document.getElementById("minimap").style.height =
                S.height + "px"),
              (S.style.transform = "none"));
        else if (iC && ((j && 70 == D.keyCode) || (!j && 70 == D.keyCode))) {
          var d = Math.min(window.innerWidth, window.innerHeight) - 32;
          ((document.getElementById("minimap").style.width = d + "px"),
            (document.getElementById("minimap").style.height =
              (d / S.width) * S.height + "px"),
            (S.style.transform = "scale(" + d / 256 + ")"));
        } else if (iC && ((j && "KeyH" == D.code) || (!j && 72 == D.keyCode)))
          document.getElementById("admin-player-list")
            ? document.body.removeChild(
                document.getElementById("admin-player-list"),
              )
            : oC(8);
        else {
          13 == D.keyCode
            ? xC()
            : "KeyP" == D.code
              ? (Pf("grid version = " + (YC = (YC + 1) % 2), 3e3), OC())
              : "KeyO" != D.code ||
                ns ||
                Pf("interpolation = " + (He = !He), 3e3);
        }
      }
    }
  }
  function xC() {
    var D = document.getElementById("chat-input");
    if (!sW && (1 == iD || 2 == iD || 4 == iD || iC)) {
      if (!SD && !aD)
        return void rf(
          "Chat is disabled for anonymous players. Sign-in with an account to use the chat.",
          eW ? "info-dark" : "info",
        );
      (hf(),
        document.getElementById("chat-block").classList.add("typing"),
        (document.getElementById("chat-history-full").scrollTop =
          document.getElementById("chat-history-full").scrollHeight),
        D.focus(),
        (nC = [!1, !1, !1, !1]),
        rC(),
        4 == iD &&
          document
            .getElementById("chat-block")
            .classList.contains("gm-1v1-lobby") &&
          anime
            .timeline({
              targets: "#chat-input",
              delay: 200,
              duration: 0,
              easing: "linear",
              loop: 2,
            })
            .add({ targets: "#chat-input", backgroundColor: "#b4d9fc" })
            .add({
              targets: "#chat-input",
              backgroundColor: "rgba(180, 217, 252, 0)",
            }),
        wC());
    }
  }
  function IC(D) {}
  var YC = 0;
  function OC() {
    (i.resize(window.innerWidth, window.innerHeight), (RW = KD), (fW = DW));
    var D = window.innerWidth / window.innerHeight;
    if (
      (RW < fW * D ? (fW = RW / D) : (RW = fW * D),
      vR &&
        ((yR = Math.min(MR().dpcm(), window.innerHeight / 6)),
        (RW *= 0.75),
        (fW *= 0.75),
        _ &&
          ((_.width = 1 * yR),
          (_.height = 1 * yR),
          (_.x = window.innerWidth - 0.75 * yR),
          (_.y = window.innerHeight - 0.75 * yR),
          (_.visible = !0))),
      0 != U || ns)
    ) {
      var W = hW[rW] || hW[FD] || T;
      if (W) {
        var R = W.x - RW / 2,
          f = W.y - fW / 2,
          j = window.innerWidth / RW,
          C = window.innerHeight / fW;
        o.setTransform(-R * j, -f * C, j, C, 0, 0, 0, 0, 0);
      }
      M.removeChildren();
      var e = 1 / j;
      if (e <= 1) {
        var s = Math.round(JW / e) * e;
        s <= 0 && (s = 1e-6);
        var G = Math.floor(window.innerWidth / s / j) + 2,
          X = Math.floor(window.innerHeight / s / C) + 2;
        if (0 == YC) {
          for (var N = 0; N <= G; N++) {
            (((d = new PIXI.Sprite(J.gridpixel)).width = 1 / j),
              (d.height = Math.min(UD, X * s)),
              (d.x = N * s),
              (d.y = 0),
              d.x <= qD && M.addChild(d),
              0 != AW || (0 != N && N != G && d.x != qD)
                ? (d.tint = eW ? 2236962 : 14540253)
                : (d.tint = 4473924));
          }
          for (N = 0; N <= X; N++) {
            var d;
            (((d = new PIXI.Sprite(J.gridpixel)).width = Math.min(qD, G * s)),
              (d.height = 1 / C),
              (d.x = 0),
              (d.y = N * s),
              d.y <= UD && M.addChild(d),
              0 != AW || (0 != N && N != X && d.y != UD)
                ? (d.tint = eW ? 2236962 : 14540253)
                : (d.tint = 4473924));
          }
          var y = M.children[0];
          (M.removeChild(y), M.addChild(y));
        } else if (1 == YC) {
          var $ = new PIXI.Graphics();
          for (N = 0; N <= G; N++)
            (0 != AW || (0 != N && N != G)
              ? $.lineStyle(1 / j / 2 / 2, eW ? 4473924 : 8947848)
              : $.lineStyle(1 / j, eW ? 8947848 : 4473924),
              $.moveTo(N * s, 0).lineTo(N * s, X * s));
          for (N = 0; N <= X; N++)
            (0 != AW || (0 != N && N != X)
              ? $.lineStyle(1 / j / 2 / 2, eW ? 4473924 : 8947848)
              : $.lineStyle(1 / j, eW ? 8947848 : 4473924),
              $.moveTo(0, N * s).lineTo(G * s, N * s));
          M.addChild($);
        }
      }
      if (0 == AW) b.removeChildren();
      else if (1 == AW) {
        (b.removeChildren(),
          (l = new PIXI.Graphics()).lineStyle(1 / j, 4473924, 1, 0.5),
          l
            .moveTo(0, UD / 2)
            .lineTo(qD / 4, 0)
            .lineTo((3 * qD) / 4, 0)
            .lineTo(qD, UD / 2)
            .lineTo((3 * qD) / 4, UD)
            .lineTo(qD / 4, UD)
            .lineTo(0, UD / 2),
          b.addChild(l));
      } else if (2 == AW) {
        var l;
        (b.removeChildren(),
          (l = new PIXI.Graphics()).lineStyle(1 / j, 4473924, 1, 0.5),
          l.drawEllipse(qD / 2, UD / 2, qD / 2, UD / 2),
          b.addChild(l));
      }
      for (N = 0; N < B.children.length; N++)
        B.children[N] instanceof PIXI.Text &&
          (B.children[N].scale.set(1 / o.scale.x),
          (B.children[N].style.fontSize = Math.round(window.innerHeight / 60)));
      (V && t.removeChild(V),
        CW &&
          (((V = new PIXI.Sprite(J.shoot)).width = 4 * YD * 2 * o.scale.x),
          (V.height = 4 * YD * 2 * o.scale.y),
          (V.tint = eW ? 16777215 : 0),
          (V.alpha = 0.1),
          V.anchor.set(0.5),
          V.position.set(window.innerWidth / 2, window.innerHeight / 2),
          t.addChild(V)));
    }
  }
  function gC(D, W, R) {
    var f = new PIXI.Text(R, {
      fontFamily: "Arial",
      fontSize: 26,
      fontWeight: 700,
      fill: eW ? 16777215 : bR(eR(rW), -0.7),
      align: "center",
    });
    ((f.x = D),
      (f.y = W),
      f.anchor.set(0.5),
      f.scale.set(0.03),
      l.addChild(f),
      anime({
        targets: f,
        y: W - 5,
        alpha: { value: 0, easing: "easeInQuad" },
        easing: "linear",
        duration: 1e3,
        complete: (function (D) {
          return function () {
            l.removeChild(D);
          };
        })(f),
      }));
  }
  function qC() {}
  function UC(D) {
    D;
  }
  function KC(D) {
    for (; D < 2 * Math.PI; ) D += 2 * Math.PI;
    for (; D > 2 * Math.PI; ) D -= 2 * Math.PI;
    return D;
  }
  var De = null;
  function We(D, W, R) {
    this.gridSize = R;
    var f = Math.ceil((D + 1) / R),
      j = Math.ceil((W + 1) / R);
    this.grid = [];
    for (var C = 0; C < f; C++) {
      this.grid[C] = [];
      for (var e = 0; e < j; e++) this.grid[C][e] = new Set();
    }
  }
  function Re(D, W, R, f) {
    var j = 0,
      C = Math.abs(R - D),
      e = Math.abs(f - W),
      s = 2 * C,
      G = 2 * e,
      X = D < R ? 1 : -1,
      N = W < f ? 1 : -1,
      d = D,
      i = W,
      o = [];
    if (C >= e)
      for (; o.push(d, i), d != R; )
        ((d += X), (j += G) > C && ((i += N), (j -= s)));
    else
      for (; o.push(d, i), i != f; )
        ((i += N), (j += s) > e && ((d += X), (j -= G)));
    return o;
  }
  function fe(D, W, R, f, j) {
    var C = (R.x - D.x) * (W.x - D.x) + (R.y - D.y) * (W.y - D.y),
      e = D.dst(W);
    if ((C /= e * e) < 0) var s = new PIXI.Point(D.x, D.y);
    else if (C > 1) s = new PIXI.Point(W.x, W.y);
    else {
      var G = new PIXI.Point(W.x, W.y).sub(D);
      s = new PIXI.Point(D.x, D.y).add(G.scl(C));
    }
    return (e = s.dst(R)) < f ? (j.copy(s), j.sub(R).nor(), f - e) : 1 / 0;
  }
  function je(D, W) {
    var R = new PIXI.Point();
    ((D.lastX = D.x), (D.lastY = D.y));
    var f = W ? (1 + (0.3 * bD[0]) / 8) * (1 == pD && vD ? 1.5 : 1) : 1;
    if (D.moving)
      ((D.sx += (Math.cos(D.moveDirection) * TW * f * 1) / 60),
        (D.sy += (Math.sin(D.moveDirection) * TW * f * 1) / 60));
    else {
      var j = Math.sqrt(D.sx * D.sx + D.sy * D.sy),
        C = Math.atan2(D.sy, D.sx) + Math.PI;
      ((D.sx += Math.cos(C) * Math.min(j, (uW * f * 1) / 60)),
        (D.sy += Math.sin(C) * Math.min(j, (uW * f * 1) / 60)));
    }
    var e = Math.sqrt(D.sx * D.sx + D.sy * D.sy),
      s = kW * f;
    if (e > s) {
      C = Math.atan2(D.sy, D.sx);
      ((D.sx = Math.cos(C) * s), (D.sy = Math.sin(C) * s));
    }
    if (
      ((D.x += (1 * D.sx) / 60),
      (D.y += (1 * D.sy) / 60),
      bf(D.position),
      D.moving && (eD >= 1 || 2 == iD) && 1 != VW[D.playerId])
    )
      if (z)
        for (
          var G = z.getAllInRange(D.position, 1, 1), X = 0;
          X < G.length;
          X++
        ) {
          if (1 == (i = G[X]).owner) {
            var N = fe(
              i.dot1.position,
              i.dot2.position,
              D.position,
              (YD / IW) * PW,
              R,
            );
            if (isFinite(N)) {
              ((D.x = D.lastX + R.x * wW * -0.25),
                (D.y = D.lastY + R.y * wW * -0.25));
              break;
            }
          }
        }
      else
        for (var d in tW) {
          var i;
          if (1 == (i = tW[d]).owner) {
            N = fe(
              i.dot1.position,
              i.dot2.position,
              D.position,
              (YD / IW) * PW,
              R,
            );
            if (isFinite(N)) {
              ((D.x = D.lastX + R.x * wW * -0.25),
                (D.y = D.lastY + R.y * wW * -0.25));
              break;
            }
          }
        }
  }
  function Ce(D, W, R) {
    return (D.x - W.x) * (R.y - W.y) - (D.y - W.y) * (R.x - W.x);
  }
  function ee(D, W) {
    if (
      D.position.dst(W.position) < OD + gD &&
      W.shield &&
      1 == W.shield.state &&
      D.lastPosition
    ) {
      var R = (function (D, W, R, f) {
        var j = W.x - D.x,
          C = W.y - D.y,
          e = R.x - D.x,
          s = R.y - D.y,
          G = j * j + C * C,
          X = (j * e + C * s) / G,
          N = X * X - (e * e + s * s - f * f) / G;
        if (N < 0) return null;
        var d = Math.sqrt(N),
          i = -X + d,
          o = -X - d,
          M = new PIXI.Point(D.x - j * i, D.y - C * i);
        return M.dst(D) <= D.dst(W)
          ? M
          : 0 == N
            ? (console.error(
                "error getCircleSegmentIntersectionPoint",
                D,
                W,
                R,
                f,
              ),
              null)
            : (M.set(D.x - j * o, D.y - C * o), M);
      })(D.lastPosition, D.position, W.position, OD + gD);
      if (R) {
        var f = D.position.cpy().sub(D.lastPosition),
          j = W.position.cpy().sub(R).nor(),
          C = f.cpy().sub(j.cpy().scl(2 * f.dot(j))),
          e = D.position.cpy();
        (D.position.set(R.x, R.y), D.position.add(C.nor().scl(R.dst(e))));
        var s = Math.sqrt(D.sx * D.sx + D.sy * D.sy);
        return (
          C.nor().scl(s),
          (D.sx = C.x),
          (D.sy = C.y),
          (iW || oW) && (D.rotation = Math.atan2(D.sy, D.sx)),
          !0
        );
      }
    }
    return !1;
  }
  ((We.prototype.add = function (D, W) {
    this.grid[Math.floor(W.x / this.gridSize)][
      Math.floor(W.y / this.gridSize)
    ].add(D);
  }),
    (We.prototype.addLine = function (D, W, R) {
      for (
        var f = Re(
            Math.floor(W.x / this.gridSize),
            Math.floor(W.y / this.gridSize),
            Math.floor(R.x / this.gridSize),
            Math.floor(R.y / this.gridSize),
          ),
          j = 0;
        j < f.length;
        j += 2
      )
        this.grid[f[j]][f[j + 1]].add(D);
    }),
    (We.prototype.addZone = function (D, W, R, f, j) {
      for (
        var C = Math.floor(W / this.gridSize),
          e = Math.floor(f / this.gridSize),
          s = Math.floor(R / this.gridSize),
          G = Math.floor(j / this.gridSize),
          X = C;
        X <= s;
        X++
      )
        for (var N = e; N <= G; N++) this.grid[X][N].add(D);
    }),
    (We.prototype.remove = function (D, W) {
      this.grid[Math.floor(W.x / this.gridSize)][
        Math.floor(W.y / this.gridSize)
      ].delete(D);
    }),
    (We.prototype.removeLine = function (D, W, R) {
      for (
        var f = Re(
            Math.floor(W.x / this.gridSize),
            Math.floor(W.y / this.gridSize),
            Math.floor(R.x / this.gridSize),
            Math.floor(R.y / this.gridSize),
          ),
          j = 0;
        j < f.length;
        j += 2
      )
        this.grid[f[j]][f[j + 1]].delete(D);
    }),
    (We.prototype.removeZone = function (D, W, R, f, j) {
      for (
        var C = Math.floor(W / this.gridSize),
          e = Math.floor(f / this.gridSize),
          s = Math.floor(R / this.gridSize),
          G = Math.floor(j / this.gridSize),
          X = C;
        X <= s;
        X++
      )
        for (var N = e; N <= G; N++) this.grid[X][N].delete(D);
    }),
    (We.prototype.update = function (D, W, R) {
      var f = Math.floor(W.x / this.gridSize),
        j = Math.floor(W.y / this.gridSize),
        C = Math.floor(R.x / this.gridSize),
        e = Math.floor(R.y / this.gridSize);
      (f == C && j == e) || (this.grid[f][j].delete(D), this.grid[C][e].add(D));
    }),
    (We.prototype.getAllInRange = function (D, W, R) {
      for (
        var f = new Set(),
          j = Math.floor(D.x / this.gridSize),
          C = Math.floor(D.y / this.gridSize),
          e = -W;
        e <= W;
        e++
      )
        for (var s = -R; s <= R; s++)
          j + e >= 0 &&
            j + e < this.grid.length &&
            C + s >= 0 &&
            C + s < this.grid[0].length &&
            this.grid[j + e][C + s].forEach(function (D) {
              f.add(D);
            });
      var G = [];
      return (
        f.forEach(function (D) {
          G.push(D);
        }),
        G
      );
    }),
    (We.prototype.getAllInRect = function (D, W, R, f) {
      for (
        var j = new Set(),
          C = Math.floor(D / this.gridSize),
          e = Math.floor(R / this.gridSize),
          s = Math.floor(W / this.gridSize),
          G = Math.floor(f / this.gridSize),
          X = C;
        X <= s;
        X++
      )
        for (var N = e; N <= G; N++)
          this.grid[X][N].forEach(function (D) {
            j.add(D);
          });
      var d = [];
      return (
        j.forEach(function (D) {
          d.push(D);
        }),
        d
      );
    }),
    (PIXI.ObservablePoint.prototype.dst = function (D) {
      var W = D.x - this.x,
        R = D.y - this.y;
      return Math.sqrt(W * W + R * R);
    }),
    (PIXI.ObservablePoint.prototype.dst2 = function (D) {
      var W = D.x - this.x,
        R = D.y - this.y;
      return W * W + R * R;
    }),
    (PIXI.ObservablePoint.prototype.dst2XY = function (D, W) {
      var R = D - this.x,
        f = W - this.y;
      return R * R + f * f;
    }),
    (PIXI.ObservablePoint.prototype.sub = function (D) {
      return ((this.x -= D.x), (this.y -= D.y), this);
    }),
    (PIXI.ObservablePoint.prototype.add = function (D) {
      return ((this.x += D.x), (this.y += D.y), this);
    }),
    (PIXI.ObservablePoint.prototype.scl = function (D) {
      return ((this.x *= D), (this.y *= D), this);
    }),
    (PIXI.ObservablePoint.prototype.len = function (D) {
      return Math.sqrt(this.x * this.x + this.y * this.y);
    }),
    (PIXI.ObservablePoint.prototype.len2 = function (D) {
      return this.x * this.x + this.y * this.y;
    }),
    (PIXI.ObservablePoint.prototype.nor = function () {
      var D = this.len2();
      return 0 == D || 1 == D ? this : this.scl(1 / Math.sqrt(D));
    }),
    (PIXI.ObservablePoint.prototype.cpy = function () {
      return new PIXI.Point(this.x, this.y);
    }),
    (PIXI.ObservablePoint.prototype.rotate90 = function (D) {
      var W = this.x;
      return (
        D >= 0
          ? ((this.x = -this.y), (this.y = W))
          : ((this.x = this.y), (y = -W)),
        this
      );
    }),
    (PIXI.ObservablePoint.prototype.dot = function (D) {
      return this.x * D.x + this.y * D.y;
    }),
    (PIXI.Point.prototype.dst = PIXI.ObservablePoint.prototype.dst),
    (PIXI.Point.prototype.dst2 = PIXI.ObservablePoint.prototype.dst2),
    (PIXI.Point.prototype.dst2XY = PIXI.ObservablePoint.prototype.dst2XY),
    (PIXI.Point.prototype.sub = PIXI.ObservablePoint.prototype.sub),
    (PIXI.Point.prototype.add = PIXI.ObservablePoint.prototype.add),
    (PIXI.Point.prototype.scl = PIXI.ObservablePoint.prototype.scl),
    (PIXI.Point.prototype.len = PIXI.ObservablePoint.prototype.len),
    (PIXI.Point.prototype.len2 = PIXI.ObservablePoint.prototype.len2),
    (PIXI.Point.prototype.nor = PIXI.ObservablePoint.prototype.nor),
    (PIXI.Point.prototype.cpy = PIXI.ObservablePoint.prototype.cpy),
    (PIXI.Point.prototype.rotate90 = PIXI.ObservablePoint.prototype.rotate90),
    (PIXI.Point.prototype.dot = PIXI.ObservablePoint.prototype.dot));
  var se = new PIXI.Point();
  function Ge(D, W) {
    var R = (function (D, W, R, f, j) {
      var C = (R.x - D.x) * (W.x - D.x) + (R.y - D.y) * (W.y - D.y),
        e = D.dst(W);
      if ((C /= e * e) < 0 || C > 1) return 1 / 0;
      var s = new PIXI.Point(W.x, W.y).sub(D),
        G = new PIXI.Point(D.x, D.y).add(s.scl(C));
      return (e = G.dst(R)) < f ? (j.copy(R), j.sub(G).nor(), e) : 1 / 0;
    })(W.dot1.position, W.dot2.position, D.position, gD, se);
    if (isFinite(R) && D.lastPosition) {
      var f = D.position.cpy().sub(D.lastPosition);
      if (
        (Math.sign(Ce(D.position, W.dot1.position, W.dot2.position)) !=
          Math.sign(Ce(D.lastPosition, W.dot1.position, W.dot2.position)) &&
          se.scl(-1),
        f.dot(se) < 0)
      ) {
        var j = W.dot2.position.cpy().sub(W.dot1.position).rotate90(1).nor(),
          C = f.cpy().sub(j.cpy().scl(2 * f.dot(j)));
        D.position.sub(f.scl(R / OD)).add(C.cpy().scl(OD - R / OD));
        var e = Math.sqrt(D.sx * D.sx + D.sy * D.sy);
        return (
          C.nor().scl(e),
          (D.sx = C.x),
          (D.sy = C.y),
          (iW || oW) && (D.rotation = Math.atan2(D.sy, D.sx)),
          !0
        );
      }
    }
    return !1;
  }
  function Xe(D, W) {
    var R = new PIXI.Point();
    if (D)
      for (var f in hW)
        if (f != rW) {
          var j = hW[f];
          if (
            ((j.lastX = j.x),
            (j.lastY = j.y),
            (j.x += (1 * j.sx) / 60),
            (j.y += (1 * j.sy) / 60),
            bf(j.position),
            !((2 != iD && 4 != iD) || (0 == j.sx && 0 == j.sy) || 1 == VW[f]))
          )
            if (z)
              for (
                var C = z.getAllInRange(j.position, 1, 1), e = 0;
                e < C.length;
                e++
              ) {
                if (1 == (i = C[e]).owner) {
                  var s = fe(
                    i.dot1.position,
                    i.dot2.position,
                    j.position,
                    (YD / IW) * PW,
                    R,
                  );
                  if (isFinite(s)) {
                    ((j.x = j.lastX + R.x * wW * -0.25),
                      (j.y = j.lastY + R.y * wW * -0.25));
                    break;
                  }
                }
              }
            else
              for (var G in tW) {
                if (1 == (i = tW[G]).owner) {
                  s = fe(
                    i.dot1.position,
                    i.dot2.position,
                    j.position,
                    (YD / IW) * PW,
                    R,
                  );
                  if (isFinite(s)) {
                    ((j.x = j.lastX + R.x * wW * -0.25),
                      (j.y = j.lastY + R.y * wW * -0.25));
                    break;
                  }
                }
              }
        }
    if (W) {
      var X = {};
      for (var N in oD)
        (oD[N].lifetime--,
          oD[N].lifetime <= 0
            ? (X[N] = !0)
            : ((oD[N].lastPosition = oD[N].position.cpy()),
              (oD[N].x += (1 * oD[N].sx) / 60),
              (oD[N].y += (1 * oD[N].sy) / 60),
              !oD[N].endoflife &&
                oD[N].lifetime <= 20 &&
                ((oD[N].endoflife = !0),
                anime({
                  targets: oD[N],
                  alpha: 0,
                  width: 1.25 * oD[N].width,
                  height: 1.25 * oD[N].height,
                  duration: 1e3 / 3,
                  easing: "easeInCubic",
                }))));
      for (var N in X) (v.removeChild(oD[N]), delete oD[N]);
      for (var N in oD) {
        if (!((d = oD[N]).initialTurn >= RD))
          if (Q)
            for (
              C = Q.getAllInRange(d.position, 0, 0), e = 0;
              e < C.length;
              e++
            ) {
              if ((s = C[e]).owner != d.owner && ee(d, s)) break;
            }
          else
            for (var e in nW) {
              if ((s = nW[e]).owner != d.owner && ee(d, s)) break;
            }
      }
      D: for (var N in oD) {
        var d = oD[N];
        if (z)
          for (
            C = z.getAllInRange(d.position, 0, 0), e = 0;
            e < C.length;
            e++
          ) {
            if ((i = C[e]).owner != d.owner && Ge(d, i)) continue D;
          }
        else
          for (var e in tW) {
            var i;
            if ((i = tW[e]).owner != d.owner && Ge(d, i)) continue D;
          }
      }
    }
  }
  function Ne(D) {
    for (var W = 0; W < D.lines.length; W++) {
      var R = D.lines[W];
      if (
        (R.leftZoneId && ZW[R.leftZoneId]) ||
        (R.rightZoneId && ZW[R.rightZoneId])
      )
        return !0;
    }
    return !1;
  }
  function de(D) {
    var W = new Date().getTime();
    if (U > 0 || ns) {
      RD++;
      for (var R = !1; fD.length > 0 && fD[0].turn <= RD; )
        (pf(fD[0].dv), (R = !0), fD.splice(0, 1));
      if ((Xe(!R && (2 != iD || 1 != aW), !0), T))
        R || (hW[rW] && !hW[rW].visible && je(hW[rW], !0));
      else {
        for (; GD.length > 0 && GD[0].turn <= RD; )
          (hW[rW] &&
            ((hW[rW].shooting = GD[0].input.shooting),
            (hW[rW].moving = GD[0].input.moving),
            (hW[rW].aimDirection = GD[0].input.aimDirection),
            (hW[rW].moveDirection = GD[0].input.moveDirection)),
            GD.splice(0, 1));
        R ||
          ye ||
          (vD && 5 == pD) ||
          (2 == iD && 1 == aW) ||
          (4 == iD && RD < 300) ||
          je(hW[rW], !0);
      }
    }
    var f = 3 == iD && hW[rW];
    for (var j in nW) {
      var C = nW[j];
      if (C.shield) {
        var e = C.shield,
          s =
            f &&
            C.owner != rW &&
            C.owner != FD &&
            C.position.dst2(hW[rW].position) <= 6.25;
        if (0 == e.state && e.lastAppearTurn <= RD - 300 && Ne(C) && !s) {
          if (
            ((e.width = 2 * OD * 1.709089011247097),
            (e.height = 2 * OD * 1.709089011247097),
            C.dotBlastAnim)
          ) {
            try {
              C.dotBlastAnim.pause();
            } catch (D) {}
            C.dotBlastAnim = null;
          }
          (ue
            ? (e.alpha = 1)
            : (C.shieldAppearAnim = anime({
                targets: e,
                alpha: 1,
                duration: 250,
                easing: "linear",
                complete: (function (D) {
                  return function () {
                    (0 != D.state || C.dotBlastAnim || (D.alpha = 0),
                      (C.shieldAppearAnim = null));
                  };
                })(e),
              })),
            (e.state = 1),
            (e.lastAppearTurn =
              C.creationTurn + 300 * Math.floor((RD - C.creationTurn) / 300)));
        }
        1 == e.state &&
        RD >= e.lastAppearTurn + 300 * e.appearPercent &&
        e.appearPercent < 1
          ? (ue
              ? (e.alpha = 0)
              : anime({
                  targets: e,
                  alpha: 0,
                  duration: 250,
                  easing: "linear",
                }),
            (e.state = 0))
          : 1 == e.state &&
            s &&
            ((e.alpha = 0), (e.state = 0), (e.lastAppearTurn = 0), pj(C));
      }
    }
    pD >= 0 && ((BD += 100 / (60 * jR[pD])), vD || Uj());
    W = new Date().getTime();
    if (
      (FC && W - MC >= 20
        ? yC()
        : (ZC || hC) &&
          hW[rW] &&
          (ZC && (k.aimDirection -= 0.05),
          hC && (k.aimDirection += 0.05),
          (hW[rW].rotation = k.aimDirection),
          yC()),
      (!T || iC) && W - MC > 500 && yC(),
      aC && W - SC > 200 && (sC(), (SC = W), 3 == iD && (aC = !0)),
      2 == iD &&
        EW > 0 &&
        (4 == aW &&
          EW > 20 &&
          EW - D / 1e3 <= 20 &&
          (document.getElementById("countdown-value").className =
            "animated pulse huge"),
        (3 == aW) & (EW > 0.5) && EW - D / 1e3 <= 0.5 && wf(),
        (EW -= D / 1e3),
        fj(),
        k.moving && !T && ((2 == _W && 4 == aW) || (3 == _W && 2 == aW))))
    )
      for (var G = 0; G < _f.length; G++) {
        if (4 != aW || _f[G].progress.visible)
          Math.sqrt(
            Math.pow(_f[G].x - hW[rW].x, 2) + Math.pow(_f[G].y - hW[rW].y, 2),
          ) < _f[G].radius &&
            Pf(
              2 == _W
                ? "Stay still to defuse the bomb"
                : "Stay still to plant the bomb",
              100,
            );
      }
  }
  function ie(D, W, R) {
    var f = D * Math.PI * 2 * W,
      j = D * (2 * Math.PI * R + Math.PI / 2);
    return Math.sin(f) * Math.cos(j);
  }
  function oe(D) {
    return D * (2 - D);
  }
  var Me,
    ye = !1,
    $e = !1,
    be = !1,
    le = !1,
    He = !1,
    ce = 0;
  function pe(D) {
    var W = performance.now(),
      R = ce ? W - ce : 0;
    ce = W;
    var f,
      j,
      C,
      e = hW[FD] || hW[rW] || T;
    if (e) {
      var s = { x: e.x, y: e.y };
      if (T && RD - u <= 90) s = T;
      else if (T && RD - u > 90 && RD - u < 120) {
        var G = (RD - u - 90) / 30;
        s = { x: T.x * (1 - G) + e.x * G, y: T.y * (1 - G) + e.y * G };
      }
      if (He) {
        var X = { x: s.x, y: s.y };
        (Me &&
          ((s.x = s.x * D + Me.x * (1 - D)), (s.y = s.y * D + Me.y * (1 - D))),
          (Me = X));
      }
      var N = s.x - RW / 2,
        d = s.y - fW / 2,
        y = 0,
        $ = 0;
      if (rD) {
        var b = new Date().getTime() - mD;
        if (b > 1e3) ((rD = !1), (o.rotation = 0));
        else {
          var l = b / 1e3;
          ((y = 1 * ie(l, Math.PI, Math.PI / 2) * oe(1 - l)),
            ($ = 1 * ie(l, 0.33 * Math.PI, 0.66 * Math.PI) * oe(1 - l)));
        }
      }
      if (
        (o.position.set((-N + y) * o.scale.x, (-d + $) * o.scale.y),
        M.position.set(Math.floor(N / JW) * JW, Math.floor(d / JW) * JW),
        M.x < 0 && (M.x = 0),
        M.y < 0 && (M.y = 0),
        M.x + M.width > qD && (M.x = qD - M.width),
        M.y + M.height > UD && (M.y = UD - M.height),
        0 == YC)
      ) {
        var H = 1 / o.scale.x,
          c = (o.position.x % 1) * H,
          B = (o.position.y % 1) * H;
        ((M.position.x = Math.round(M.position.x / H) * H - c + (H / 2) * 0),
          (M.position.y = Math.round(M.position.y / H) * H - B + (H / 2) * 0));
      }
      var v = eC(s);
      if (AD && De) {
        ((j = De),
          (C = v),
          ((f = AD).rotation = Math.atan2(DC(C.y) - j.y, DC(C.x) - j.x)),
          (f.x =
            (j.x +
              Math.cos(f.rotation) * (0.9 * j.size) +
              DC(C.x) -
              Math.cos(f.rotation) * ((0.9 * xD.width) / 2)) /
            2),
          (f.y =
            (j.y +
              Math.sin(f.rotation) * (0.9 * j.size) +
              DC(C.y) -
              Math.sin(f.rotation) * ((0.9 * xD.width) / 2)) /
            2),
          (f.width =
            Math.sqrt(Math.pow(j.x - DC(C.x), 2) + Math.pow(j.y - DC(C.y), 2)) -
            0.9 * (j.size + xD.width / 2)));
        var F = De.position.dst(v);
        ((AD.visible = !T && !k.shooting && F < WW),
          (AD.height = F > 0.8 * WW ? ((1 - F / WW) / 0.2) * wW : wW));
      }
      ((xD.visible = !T && !k.shooting),
        xD.visible && xD.position.set(DC(v.x), DC(v.y)));
    }
    if (He) {
      for (var w in hW) {
        (((S = hW[w]).realX = S.x),
          (S.realY = S.y),
          S.lastVisualX &&
            ((S.x = S.x * D + S.lastVisualX * (1 - D)),
            (S.y = S.y * D + S.lastVisualY * (1 - D))),
          (S.lastVisualX = S.realX),
          (S.lastVisualY = S.realY));
      }
      for (var w in oD) {
        (((Z = oD[w]).realX = Z.x),
          (Z.realY = Z.y),
          Z.lastVisualX &&
            ((Z.x = Z.x * D + Z.lastVisualX * (1 - D)),
            (Z.y = Z.y * D + Z.lastVisualY * (1 - D))),
          (Z.lastVisualX = Z.realX),
          (Z.lastVisualY = Z.realY));
      }
    }
    for (var w in hW)
      for (var S = hW[w], a = 0; a < S.rotors.length; a++) {
        var E = S.rotors[a];
        if (
          (E.noRotation
            ? (E.sprite.rotation = -S.rotation)
            : 0 != E.speed &&
              ((E.sprite.baseRotation -= (E.speed * R) / 1e3),
              E.fixedRotation
                ? (E.sprite.rotation = E.sprite.baseRotation)
                : (E.sprite.rotation = E.sprite.baseRotation - S.rotation)),
          1 == E.visibility)
        ) {
          var L = w == rW ? hW[w].moving : 0 != hW[w].sx || 0 != hW[w].sy;
          ((E.sprite.visible = L),
            LW &&
              w != rW &&
              ((hW[w].usernameText.visible = L),
              hW[w].badge && (hW[w].badge.visible = L)));
        } else if (2 == E.visibility) {
          L = w == rW ? hW[w].moving : 0 != hW[w].sx || 0 != hW[w].sy;
          E.sprite.visible = !L;
        }
      }
    for (var w in hW)
      (hW[w].shield.position.set(hW[w].position.x, hW[w].position.y),
        hW[w].usernameText.position.set(
          hW[w].position.x,
          hW[w].position.y - 1.3 * YD,
        ),
        hW[w].badge &&
          hW[w].badge.position.set(
            hW[w].position.x -
              hW[w].usernameText.width / 2 -
              hW[w].badge.width / 2 -
              0.5 * YD,
            hW[w].usernameText.y,
          ));
    if (
      (hW[rW] &&
        RD > 300 &&
        ((hW[rW].usernameText.alpha = RD > 360 ? 0 : 1 - (RD - 300) / 60),
        hW[rW].badge && (hW[rW].badge.alpha = hW[rW].usernameText.alpha)),
      (1 != iD && 2 != iD) ||
        (function () {
          if (fC) {
            for (var D in hW)
              if (VW[D] == _W) {
                for (var W = !1, R = 0; R < RC.length; R++)
                  if (RC[R].playerId == D) {
                    W = !0;
                    break;
                  }
                if (!W) {
                  var f = new PIXI.Sprite(J.marker2);
                  ((f.width = YD),
                    (f.height = (f.width / f.texture.width) * f.texture.height),
                    f.anchor.set(0.5),
                    (f.tint = eR(D)),
                    (f.playerId = D),
                    p.addChild(f),
                    RC.push(f));
                  var j = new PIXI.Text(JD[D] ? JD[D] : "", {
                    fontFamily: "Arial",
                    fontSize: Math.round(window.innerHeight / 60),
                    fill: eW ? 16777215 : 0,
                    align: "center",
                  });
                  (j.anchor.set(0.5),
                    j.scale.set(1 / o.scale.x),
                    (f.playerText = j),
                    p.addChild(j));
                }
              }
            for (R = 0; R < RC.length; R++) {
              var C = RC[R],
                e = hW[C.playerId];
              if (e) {
                var s = o.localTransform.apply(e.position, new PIXI.Point());
                if (
                  s.x < 0 ||
                  s.y < 0 ||
                  s.x > window.innerWidth ||
                  s.y > window.innerHeight
                ) {
                  var G = CC(s);
                  G &&
                    ((C.visible = !0),
                    (C.playerText.visible = !0),
                    o.localTransform.applyInverse(
                      new PIXI.Point(G.x, G.y),
                      C.position,
                    ),
                    (C.rotation = Math.atan2(
                      s.y - window.innerHeight / 2,
                      s.x - window.innerWidth / 2,
                    )),
                    0 == G.s
                      ? ((C.x -= C.width / 2),
                        (C.playerText.x =
                          C.x - C.width / 2 - C.playerText.width / 2),
                        (C.playerText.y =
                          C.y + Math.sin(C.rotation + Math.PI) * C.width * 1.2))
                      : 1 == G.s
                        ? ((C.y += C.height / 2),
                          (C.playerText.x =
                            C.x +
                            Math.cos(C.rotation + Math.PI) * C.height * 1.2),
                          (C.playerText.y =
                            C.y + C.height + C.playerText.height / 2))
                        : 2 == G.s
                          ? ((C.x += C.width / 2),
                            (C.playerText.x =
                              C.x + C.width / 2 + C.playerText.width / 2),
                            (C.playerText.y =
                              C.y +
                              Math.sin(C.rotation + Math.PI) * C.width * 1.2))
                          : ((C.y -= C.height / 2),
                            (C.playerText.x =
                              C.x +
                              Math.cos(C.rotation + Math.PI) * C.height * 1.2),
                            (C.playerText.y =
                              C.y - C.height - C.playerText.height / 2)));
                } else ((C.visible = !1), (C.playerText.visible = !1));
              } else
                (p.removeChild(RC[R].playerText),
                  p.removeChild(RC[R]),
                  RC.splice(R, 1),
                  R--);
            }
          }
        })(),
      i.render(o),
      i.render(n, void 0, !1),
      He)
    ) {
      for (var w in hW) {
        (((S = hW[w]).x = S.realX), (S.y = S.realY));
      }
      for (var w in oD) {
        var Z;
        (((Z = oD[w]).x = Z.realX), (Z.y = Z.realY));
      }
    }
    ((vR || CW) && i.render(t, void 0, !1),
      Kf && i.render(Kf, void 0, !1),
      U > 0 && !T && new Date().getTime() - Bf > 1e3
        ? ((ye = !0),
          (document.getElementById("internet-issue").style.display = "block"))
        : ye &&
          ((document.getElementById("internet-issue").style.display = "none"),
          (ye = !1)),
      (0 == iD || 3 == iD) &&
        ND < 3 &&
        RD >= 600 &&
        !iC &&
        ($e
          ? !be && RD >= 1800
            ? Pf("Level up by enclosing big areas with your towers", 100)
            : P >= 1 &&
              !le &&
              Pf(
                "Upgrade your copter! " +
                  (vR ? "Tap" : "Click") +
                  ' a <img src="img/plus-4-64.png">',
                100,
              )
          : Pf(
              vR
                ? "Build a tower by pressing the BUILD button"
                : "Build a tower with right-click or SPACE key",
              100,
            )));
  }
  var Be,
    ve,
    Fe,
    Je,
    ke = 60,
    Te = 0,
    ue = !1;
  function Pe(D, W) {
    ((document.getElementById("fps").textContent =
      "server: " + Y + " fps: " + Math.round(D) + " ping: " + Math.round(s)),
      W &&
        (console.log("panic: simulation is too late, dropping updates"),
        MainLoop.resetFrameDelta(),
        ns || (RD = WD)),
      RD > ke && ((ke += ++Te < 10 ? 600 : 3600), Math.round(D), Math.round(s)),
      (ue = D < 30));
  }
  function we(D) {
    var W = D.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"),
      R = decodeURIComponent(
        window
          .atob(W)
          .split("")
          .map(function (D) {
            return "%" + ("00" + D.charCodeAt(0).toString(16)).slice(-2);
          })
          .join(""),
      );
    return JSON.parse(R);
  }
  function Se(D) {
    return !(
      D.endsWith("@gmail.com") ||
      D.endsWith("@googlemail.com") ||
      D.endsWith("@icloud.com") ||
      D.endsWith("@hotmail.com") ||
      D.endsWith("@yahoo.com") ||
      D.endsWith("@outlook.com")
    );
  }
  function ae(D, W) {
    ((SD = !0),
      (Be = D),
      (Fe = W.picture),
      (Je = W.email),
      Ze(),
      Se(Je) &&
        (document.getElementById("account-warning").style.display = "block"));
  }
  function Ee() {
    if (((R = null), "undefined" != typeof Storage))
      try {
        localStorage.removeItem("sessionId");
      } catch (D) {
        console.log(D);
      }
  }
  function Le() {
    google.accounts.id.revoke(Je, function (D) {
      (console.log("User signed out from google."),
        D.successful ||
          (alert("Google logout error: " + D.error),
          console.error("Google logout error: " + D.error)),
        (SD = !1),
        Ee(),
        (document.getElementById("account-warning").style.display = "none"),
        google.accounts.id.disableAutoSelect());
      try {
        localStorage.removeItem("previousGoogleCredential");
      } catch (D) {}
    });
  }
  function ne(D) {
    if ((console.log("Facebook login status", D), !SD))
      if ("connected" === D.status) {
        ((aD = !0),
          (ve = D.authResponse.accessToken),
          FB.api("/me?fields=picture,email&redirect=false", function (D) {
            (D && D.picture && D.picture.data && (Fe = D.picture.data.url),
              D && D.email && (Je = D.email),
              Ze());
          }));
        try {
          localStorage.removeItem("wasLoggedInWithGoogle");
        } catch (D) {}
      } else (aD && Ee(), (aD = !1));
  }
  function te() {
    var D = new XMLHttpRequest();
    ((D.onreadystatechange = function () {
      if (4 == D.readyState && 200 == D.status)
        if (-1 != D.responseText.indexOf("ERROR"))
          (console.error("loginOnServer returned ERROR"), he());
        else {
          var W = D.responseText.split("\n");
          R = W[0];
          var j = W[1];
          Qe = W[2].split(" ").map(Number);
          W[3];
          if (
            ((ze = new Number(W[4])),
            W.length >= 6 &&
              (Ae = new Number(W[5]) > 0) &&
              (document.getElementById("curse-promo") &&
                (document.getElementById("curse-promo").style.display = "none"),
              document.getElementById("banner-on-homepage") &&
                (document.getElementById("banner-on-homepage").style.display =
                  "none")),
            W.length >= 7 && (xe = parseInt(W[6])),
            (document.getElementById("coins-owned").innerHTML = Math.floor(ze)),
            "undefined" != typeof Storage)
          )
            try {
              localStorage.setItem("sessionId", R);
            } catch (D) {
              console.log(D);
            }
          (J && Rs(!0),
            window.location.search.startsWith("?my-account")
              ? ls()
              : "?tourney-mgr" == window.location.search
                ? Os()
                : 0 == window.location.search.indexOf("?tourney-join") &&
                  (function () {
                    var D = document
                      .getElementById("username")
                      .value.substring(0, 14);
                    if (
                      (D = window.prompt(
                        "Please enter your tournament username. Warning: this can't be changed afterwards: ",
                        D,
                      ))
                    ) {
                      var W = new XMLHttpRequest();
                      ((W.onreadystatechange = function () {
                        4 == W.readyState && 200 == W.status
                          ? -1 != W.responseText.indexOf("ERROR")
                            ? alert(W.responseText.replace("ERROR\n", ""))
                            : Os()
                          : 4 == W.readyState &&
                            200 != W.status &&
                            W.onerror(W.status);
                      }),
                        (W.onerror = function (D) {
                          Lf(
                            new Date().toLocaleTimeString() +
                              " - Error joining team",
                            "error",
                          );
                        }));
                      var f = window.location.search.replace(
                        "?tourney-join&c=",
                        "",
                      );
                      (W.open(
                        "GET",
                        I +
                          "/tourney/useInviteCode?s=" +
                          (R || "") +
                          "&c=" +
                          encodeURIComponent(f) +
                          "&n=" +
                          encodeURIComponent(D),
                        !0,
                      ),
                        W.send(null));
                    }
                  })(),
            j &&
              void 0 !== f &&
              f != R &&
              Lf(
                "Attention: your account was connected after you joined, your game won't be recorded and you won't earn coins",
                "error",
              ),
            wC());
        }
      else 4 == D.readyState && 200 != D.status && D.onerror(D.status);
    }),
      (D.onerror = function (D) {
        (he(),
          Lf(
            new Date().toLocaleTimeString() + " - Error at login on server",
            "error",
          ),
          console.error("loginOnServer error"));
      }),
      D.open(
        "POST",
        I +
          "/login?s=" +
          (R || "") +
          (SD ? "&a=1" : "") +
          (!SD && aD ? "&a=2" : "") +
          "&app=" +
          (document.getElementById("privacy-policy-checkbox").checked ? 1 : 0) +
          "&ecs=" +
          (document.getElementById("emailing-consent-checkbox").checked
            ? 1
            : 0) +
          "&ect=" +
          encodeURIComponent(
            document.getElementById("emailing-consent-text").innerHTML,
          ),
        !0,
      ),
      SD ? D.send(Be) : aD ? D.send(ve) : D.send(null));
  }
  function Ze() {
    ((document.getElementById("login-popup").style.display = "none"),
      (document.getElementById("unconnected-block").style.display = "none"),
      (document.getElementById("connected-block").style.display = "block"),
      (document.getElementById("profile-picture").src = Fe),
      (document.getElementById("respawn-not-connected").style.display = "none"),
      (document.getElementById("respawn-not-connected-gm2").style.display =
        "none"),
      (document.getElementById("respawn-not-connected-gm4").style.display =
        "none"),
      te());
  }
  function he() {
    return (
      SD && Le(),
      aD && FB.logout(ne),
      (document.getElementById("connected-block").style.display = "none"),
      (document.getElementById("unconnected-block").style.display = "block"),
      fs(1),
      js(0),
      !1
    );
  }
  function re() {
    ((document.getElementById("login-popup").style.display = "block"),
      (void 0 !== window.google &&
        void 0 !== window.google.accounts &&
        void 0 !== window.google.accounts.id) ||
        (document.getElementById("google-login-button").innerHTML =
          '<div class="blocked">Your browser is blocking Google API. Unblock to sign-in with Google.</div>'));
  }
  function me(D) {
    return (
      "rgb(" +
      [(16711680 & (D >>>= 0)) >>> 16, (65280 & D) >>> 8, 255 & D].join(",") +
      ")"
    );
  }
  window.onGoogleLibraryLoad = function () {
    try {
      var D = localStorage.getItem("previousGoogleCredential");
      if (D) {
        var W;
        try {
          W = we(D);
        } catch (D) {}
        W && Date.now() / 1e3 < W.exp - 60
          ? ae(D, W)
          : google.accounts.id.prompt(function (D) {
              0;
            });
      } else
        localStorage.getItem("wasLoggedInWithGoogle") &&
          google.accounts.id.prompt(function (D) {
            0;
          });
    } catch (D) {}
  };
  var _e = [],
    Ve = {
      skinFacebookLiked: !1,
      skinTwitterTweet: !1,
      skinTwitterFollow: !1,
      skinYoutubeSubscribe: !1,
      skinFacebookShare: !1,
      skinDiscordJoin: !1,
    },
    Qe = [],
    ze = 0,
    Ae = !1,
    xe = 0;
  function Ie(D, W, R, f, j, C, e, s) {
    D.className += " locked";
    var G = document.createElement("a");
    (R && ((G.href = R), (G.target = "_blank")),
      (G.innerHTML = f),
      (G.className = "button " + j),
      D.appendChild(G),
      s ||
        G.addEventListener("click", function () {
          if (
            ((D.className = "card"),
            (D.getElementsByTagName("a")[0].style.display = "none"),
            C)
          ) {
            Ve[C] = !0;
            try {
              localStorage.setItem(C, !0);
            } catch (D) {}
          }
          "undefined" != typeof gtag &&
            gtag("event", e, { event_category: "Click" });
        }));
  }
  function Ye(D, W) {
    document.getElementById("skin-popup").style.pointerEvents = "none";
    var f = new XMLHttpRequest();
    ((f.onreadystatechange = function () {
      if (4 == f.readyState && 200 == f.status) {
        if (
          ((document.getElementById("skin-popup").style.pointerEvents = "auto"),
          "OK" != f.responseText)
        )
          return void alert(
            "An error occured during the transation, please try again or contact us",
          );
        ((ze -= W),
          Qe.push(D),
          Rs(!0),
          (document.getElementById("coins-owned").innerHTML = Math.floor(ze)));
      } else 4 == f.readyState && 200 != f.status && f.onerror(f.status);
    }),
      (f.onerror = function (D) {
        ((document.getElementById("skin-popup").style.pointerEvents = "auto"),
          console.log(D),
          alert(
            "An error occured during the transation, please try again or contact us",
          ));
      }),
      f.open("POST", I + "/buyskin?s=" + R + "&skin=" + D, !0),
      f.send(null));
  }
  var Oe = [
      { name: "Holidays", list: [68, 64, 65, 66, 67, 69, 70] },
      { name: "Helicopter", list: [1, 3, 4, 5, 6, 21, 26] },
      { name: "Drone", list: [2, 7, 14, 18, 19, 12, 27] },
      { name: "Gyrocopter", list: [8, 9, 10, 13, 11, 20, 28] },
      { name: "UFO", list: [15, 29, 24, 25, 30, 31, 32] },
      { name: "Space", list: [17, 40, 41, 42, 43, 44, 45] },
      { name: "Jet", list: [33, 34, 35, 36, 37, 38, 39] },
      { name: "Beast", list: [16, 46, 47, 23, 48, 22, 49] },
      { name: "Blades", list: [50, 51, 52, 53, 54, 55, 56] },
      { name: "Mythical", list: [57, 58, 59, 60, 61, 62, 63] },
      { name: "Insects", list: [89, 90, 91, 92, 93, 94, 95] },
      { name: "Astrorace.io", list: [107, 108, 109, 110, 111, 112, 113] },
      { name: "Crystals", list: [122, 123, 124, 125, 126, 127, 128] },
      {
        name: "Premium",
        list: [
          81, 82, 83, 84, 85, 86, 87, 88, 100, 101, 102, 103, 104, 105, 106,
        ],
      },
      {
        name: "Elite",
        list: [71, 79, 96, 97, 98, 99, 136, 137, 138, 139, 140],
      },
    ],
    ge = -1;
  function qe(D) {
    for (var W = 0; W < Oe.length; W++)
      if (-1 !== Oe[W].list.indexOf(D)) return W;
    return -1;
  }
  function Ue(D) {
    return (
      1 == D ||
      (2 == D
        ? Ve.skinFacebookLiked
        : 3 == D ||
          (4 == D
            ? Ve.skinTwitterFollow
            : 5 == D
              ? Ve.skinTwitterTweet
              : 6 == D
                ? Ve.skinYoutubeSubscribe
                : 7 == D
                  ? SD || aD
                  : 8 == D
                    ? Ve.skinDiscordJoin
                    : -1 !== Qe.indexOf(D)))
    );
  }
  function Ke(D) {
    for (var W = qe(D), R = 0; R < Oe[W].list.length; R++)
      if (Oe[W].list[R] != D && !Ue(Oe[W].list[R])) return !1;
    return !0;
  }
  function Ds(D) {
    ((document.getElementById("skin-tab-" + ge).className = "skin-tab"),
      (document.getElementById("skin-tab-" + D).className =
        "skin-tab selected"),
      (ge = D),
      Rs(!0));
  }
  function Ws(D, W, R) {
    var f = document.createElement("div");
    return (
      f.setAttribute("id", "skin-tab-" + D),
      (f.className = "skin-tab" + (R ? " selected" : "")),
      (f.innerHTML = W),
      f.addEventListener("click", function () {
        Ds(D);
      }),
      f
    );
  }
  function Rs(D) {
    (D &&
      ((document.getElementById("skin-homepage-canvas").innerHTML = ""),
      (document.getElementById("skin-popup-canvas").innerHTML = ""),
      (document.getElementById("skin-list").innerHTML = "")),
      (CR[-1] = YW[PD >= 0 ? PD : 0]),
      (TD[-1] = uD));
    var W = Gf(-1, 50);
    document.getElementById("skin-homepage-canvas").appendChild(W);
    var R = Gf(-1, 100);
    (document.getElementById("skin-popup-canvas").appendChild(R),
      (_e = [W, R]));
    for (var f = document.getElementById("skin-tabs"); f.firstChild; )
      f.removeChild(f.firstChild);
    f.appendChild(Ws(-1, "All", -1 == ge));
    for (var j = 0; j < Oe.length; j++)
      f.appendChild(Ws(j, Oe[j].name, ge == j));
    var C,
      e,
      s,
      G,
      X =
        ((C = new Date()),
        (e = C.getMonth() + 1),
        (s = C.getDate()),
        (G = []),
        2 == e && G.push(64),
        ((3 == e && s >= 15) || (4 == e && s <= 14)) && G.push(65),
        4 == e && G.push(66),
        ((10 == e && s >= 15) || (11 == e && s <= 14)) && G.push(67),
        12 == e && G.push(68),
        1 == e && G.push(69),
        G),
      N = [71, 79, 80, 96, 97, 98, 99, 136, 137, 138, 139, 140],
      d = [64, 65, 66, 67, 68, 69],
      i = X.concat([
        1, 2, 3, 4, 5, 6, 8, 7, 9, 10, 107, 13, 14, 18, 108, 81, 19, 11, 12, 89,
        109, 110, 90, 122, 123, 124, 91, 17, 40, 33, 34, 16, 50, 51, 111, 125,
        92, 20, 21, 93, 15, 29, 41, 35, 46, 52, 53, 94, 112, 126, 127, 42, 43,
        36, 37, 24, 25, 47, 54, 44, 38, 23, 30, 31, 55, 57, 58, 59, 60, 61, 62,
        95, 113, 128, 48, 22, 26, 27, 28, 32, 45, 39, 49, 56, 63,
      ]);
    -1 != ge && (i = Oe[ge].list);
    for (j = 0; j < i.length; j++) {
      var o = i[j];
      if (ff[o]) {
        ((CR[-1] = YW[PD >= 0 ? PD : 0]), (TD[-1] = o));
        var M = Gf(-1, 64);
      } else {
        (((M = document.createElement("div")).innerHTML = "?"),
          (M.style.width = "64px"),
          (M.style.height = M.style.width),
          (M.style.position = "relative"),
          (M.style.display = "inline-block"),
          (M.style.lineHeight = M.style.height),
          (M.style.fontSize = "3vh"));
      }
      var y = document.createElement("div"),
        $ =
          -1 !==
          [26, 27, 28, 32, 39, 45, 49, 56, 63, 70, 95, 113, 128].indexOf(o);
      ((y.className =
        "card" +
        ($ ? " highlight" : "") +
        (o >= 64 && o <= 70 ? " season" : "")),
        (y.style.cursor = "pointer"),
        y.appendChild(M));
      var b = -1 == Qe.indexOf(o);
      if (
        !ff[o] ||
        (b &&
          (-1 !== N.indexOf(o) || (-1 !== d.indexOf(o) && -1 === X.indexOf(o))))
      )
        -1 != N.indexOf(o)
          ? Ie(y, 0, void 0, "Tourney prize", "disabled", void 0, void 0, !0)
          : Ie(y, 0, void 0, "Unavailable", "disabled", void 0, void 0, !0);
      else if (2 != o || Ve.skinFacebookLiked)
        if (4 != o || Ve.skinTwitterFollow)
          if (5 != o || Ve.skinTwitterTweet)
            if (6 != o || Ve.skinYoutubeSubscribe)
              if (8 != o || Ve.skinDiscordJoin)
                if (7 != o || SD || aD) {
                  if (((o >= 81 && o <= 88) || (o >= 100 && o <= 106)) && b)
                    SD || aD
                      ? Ae
                        ? (function (D) {
                            (Ie(
                              y,
                              0,
                              void 0,
                              "Premium",
                              "login",
                              void 0,
                              "SkinActivatePremiumSkin",
                              !0,
                            ),
                              y
                                .getElementsByTagName("a")[0]
                                .addEventListener("click", function () {
                                  return (Ye(D, 0), !1);
                                }));
                          })(o)
                        : (Ie(
                            y,
                            0,
                            void 0,
                            "Premium",
                            "login",
                            void 0,
                            "SkinShowAccount",
                            !0,
                          ),
                          y
                            .getElementsByTagName("a")[0]
                            .addEventListener("click", function () {
                              return (ls(), !1);
                            }))
                      : (Ie(
                          y,
                          0,
                          void 0,
                          "Premium",
                          "login",
                          void 0,
                          "SkinCreateAccount",
                          !0,
                        ),
                        y
                          .getElementsByTagName("a")[0]
                          .addEventListener("click", function () {
                            return (re(), !1);
                          }));
                  else if (o >= 9 && b) {
                    var l = 1e6;
                    if (
                      ((9 != o && 10 != o) || (l = 500),
                      (13 != o && 14 != o) || (l = 1e3),
                      (11 != o && 12 != o) || (l = 2e3),
                      17 == o && (l = 5e3),
                      18 == o && (l = 1e3),
                      19 == o && (l = 2e3),
                      64 == o && (l = 5e3),
                      65 == o && (l = 5e3),
                      66 == o && (l = 5e3),
                      67 == o && (l = 5e3),
                      68 == o && (l = 5e3),
                      69 == o && (l = 5e3),
                      70 == o && (l = 1e4),
                      20 == o && (l = 7500),
                      21 == o && (l = 7500),
                      15 == o && (l = 1e4),
                      29 == o && (l = 1e4),
                      24 == o && (l = 15e3),
                      25 == o && (l = 15e3),
                      30 == o && (l = 2e4),
                      26 == o && (l = 2e4),
                      27 == o && (l = 2e4),
                      28 == o && (l = 2e4),
                      31 == o && (l = 2e4),
                      32 == o && (l = 3e4),
                      16 == o && (l = 5e3),
                      46 == o && (l = 1e4),
                      47 == o && (l = 15e3),
                      23 == o && (l = 2e4),
                      48 == o && (l = 25e3),
                      22 == o && (l = 25e3),
                      49 == o && (l = 3e4),
                      40 == o && (l = 5e3),
                      41 == o && (l = 1e4),
                      42 == o && (l = 15e3),
                      43 == o && (l = 15e3),
                      44 == o && (l = 2e4),
                      45 == o && (l = 3e4),
                      33 == o && (l = 5e3),
                      34 == o && (l = 5e3),
                      35 == o && (l = 1e4),
                      36 == o && (l = 15e3),
                      37 == o && (l = 15e3),
                      38 == o && (l = 2e4),
                      39 == o && (l = 3e4),
                      50 == o && (l = 5e3),
                      51 == o && (l = 5e3),
                      52 == o && (l = 1e4),
                      53 == o && (l = 1e4),
                      54 == o && (l = 15e3),
                      55 == o && (l = 2e4),
                      56 == o && (l = 25e3),
                      o >= 57 && o <= 62 && (l = 2e4),
                      63 == o && (l = 2e4),
                      89 == o && (l = 2e3),
                      90 == o && (l = 3e3),
                      91 == o && (l = 4e3),
                      92 == o && (l = 6e3),
                      93 == o && (l = 8e3),
                      94 == o && (l = 1e4),
                      95 == o && (l = 2e4),
                      107 == o && (l = 500),
                      108 == o && (l = 1e3),
                      109 == o && (l = 2e3),
                      110 == o && (l = 2e3),
                      111 == o && (l = 5e3),
                      112 == o && (l = 1e4),
                      113 == o && (l = 2e4),
                      122 == o && (l = 3e3),
                      123 == o && (l = 3e3),
                      124 == o && (l = 3e3),
                      125 == o && (l = 5e3),
                      126 == o && (l = 1e4),
                      127 == o && (l = 1e4),
                      128 == o && (l = 2e4),
                      $ && !Ke(o))
                    ) {
                      !(function (D) {
                        (Ie(
                          y,
                          0,
                          void 0,
                          "Unavailable",
                          "disabled",
                          void 0,
                          void 0,
                          !0,
                        ),
                          y
                            .getElementsByTagName("a")[0]
                            .addEventListener("click", function () {
                              alert(
                                "You must buy all skins in " +
                                  Oe[qe(D)].name +
                                  " to unlock this skin",
                              );
                            }));
                      })(o);
                    } else
                      (Ie(
                        y,
                        0,
                        void 0,
                        '<img src="img/coin.png"> <span>' + l + "</span>",
                        "buy",
                        void 0,
                        "SkinBuy",
                        !0,
                      ),
                        y.getElementsByTagName("a")[0].addEventListener(
                          "click",
                          (function (D, W) {
                            return function () {
                              if (!SD && !aD)
                                return (
                                  wR(
                                    "You must login first to buy skins",
                                    "",
                                    re,
                                  ),
                                  !1
                                );
                              ze < W
                                ? wR(
                                    "You don't have enough coins to buy this skin (you own " +
                                      Math.floor(ze) +
                                      " coins)",
                                  )
                                : SR(
                                    "You own " +
                                      Math.floor(ze) +
                                      " coins. Buy skin for " +
                                      W +
                                      " coins?",
                                    "",
                                    function (R) {
                                      R && Ye(D, W);
                                    },
                                  );
                            };
                          })(o, l),
                        ));
                  }
                } else
                  (Ie(
                    y,
                    0,
                    void 0,
                    "Sign up",
                    "login",
                    void 0,
                    "SkinCreateAccount",
                    !0,
                  ),
                    y
                      .getElementsByTagName("a")[0]
                      .addEventListener("click", function () {
                        return (re(), !1);
                      }));
              else
                Ie(
                  y,
                  0,
                  "https://discord.gg/NXuuhv7",
                  "Join discord",
                  "discord",
                  "skinDiscordJoin",
                  "SkinDiscordJoin",
                );
            else
              Ie(
                y,
                0,
                "https://www.youtube.com/channel/UCJw-612ZzkWmZuU5QsP_T-g?sub_confirmation=1",
                "Subscribe",
                "youtube",
                "skinYoutubeSubscribe",
                "SkinYoutubeSubscribe",
              );
          else {
            var H = [
              "I've played this game way too much today",
              "I'm loving this game!",
              "don't play this game it will ruin your social life",
              "this game is going to ruin my social life",
              "I'm addicted to this game",
              "This game is so addictive",
              "Best game ever!",
            ];
            Ie(
              y,
              0,
              "https://twitter.com/intent/tweet?url=http%3A%2F%2Fdefly.io&hashtags=gaming,indiegames,deflyio&text=" +
                encodeURIComponent(H[Math.floor(Math.random() * H.length)]),
              "Tweet",
              "twitter",
              "skinTwitterTweet",
              "SkinTwitterTweet",
            );
          }
        else
          Ie(
            y,
            0,
            "https://twitter.com/DeflyIo",
            "Follow",
            "twitter",
            "skinTwitterFollow",
            "SkinTwitterFollow",
          );
      else
        Ie(
          y,
          0,
          "https://www.facebook.com/deflyiogame/",
          "Like",
          "facebook",
          "skinFacebookLiked",
          "SkinFacebookLiked",
        );
      (document.getElementById("skin-list").appendChild(y),
        _e.push(M),
        y.addEventListener(
          "click",
          (function (D) {
            return function () {
              (2 != D || Ve.skinFacebookLiked) &&
                (4 != D || Ve.skinTwitterFollow) &&
                (5 != D || Ve.skinTwitterTweet) &&
                (6 != D || Ve.skinYoutubeSubscribe) &&
                (8 != D || Ve.skinDiscordJoin) &&
                (7 != D || SD || aD) &&
                ((D >= 9 && !SD && !aD) ||
                  (D >= 9 && -1 == Qe.indexOf(D)) ||
                  fs(D));
            };
          })(o),
        ));
    }
    if (!D)
      for (j = 0; j < YW.length; j++) {
        var c = document.createElement("div");
        ((c.style.backgroundColor = me(YW[j])),
          (c.style.width = "32px"),
          (c.style.height = "32px"),
          (c.style.display = "inline-block"),
          (c.style.cursor = "pointer"),
          (c.style.marginLeft = "2px"),
          c.addEventListener(
            "click",
            (function (D) {
              return function () {
                js(D);
              };
            })(j),
          ),
          document.getElementById("color-list").appendChild(c));
      }
  }
  function fs(D, W) {
    uD = D;
    for (var R = 0; R < 2; R++) {
      TD[-1] = D;
      var f = _e[R],
        j = Gf(-1, f.offsetWidth);
      (f.parentNode.replaceChild(j, f), (_e[R] = j));
    }
    if (!W && "undefined" != typeof Storage)
      try {
        localStorage.setItem("playerSkin", uD);
      } catch (D) {
        console.log(D);
      }
    "undefined" != typeof gtag &&
      gtag("event", "ChangeSkinModel", { event_category: "Click", value: D });
  }
  function js(D, W) {
    PD = D;
    for (var R = 0; R < _e.length; R++)
      if (_e[R].skinId) {
        ((CR[-1] = YW[PD >= 0 ? PD : 0]), (TD[-1] = _e[R].skinId));
        var f = _e[R],
          j = Gf(-1, f.offsetWidth);
        (f.parentNode.replaceChild(j, f), (_e[R] = j));
      }
    if (!W && "undefined" != typeof Storage)
      try {
        localStorage.setItem("playerSkinColor", PD);
      } catch (D) {
        console.log(D);
      }
    "undefined" != typeof gtag &&
      gtag("event", "ChangeSkinColor", { event_category: "Click", value: D });
  }
  var Cs,
    es,
    ss = 999,
    Gs = {};
  function Xs(D) {
    var W = new FileReader();
    ((W.onload = function () {
      var R =
        "data:image/png;base64," +
        btoa(String.fromCharCode.apply(null, new Uint8Array(W.result)));
      ((Gs[D.name] = R),
        (J[D.name] = PIXI.Texture.fromImage(R)),
        localStorage.setItem("skinEditorImages", JSON.stringify(Gs)),
        is());
    }),
      W.readAsArrayBuffer(D));
  }
  function Ns() {
    if (
      (delete hW[-2],
      (TD[-2] = ss),
      Xf(-2),
      es.stage.removeChildren(),
      es.stage.addChild(hW[-2]),
      document.getElementById("show-collision-circle").checked)
    ) {
      var D = new PIXI.Graphics();
      (D.lineStyle(1, 16711680),
        D.drawCircle(0, 0, (YD / IW) * PW),
        hW[-2].addChild(D));
    }
    (es.stage.setTransform(
      es.width / 2 / es.resolution,
      es.height / 2 / es.resolution,
      1 / ff[ss].size,
      1 / ff[ss].size,
      0,
      0,
      0,
      0,
      0,
    ),
      localStorage.setItem("skinEditorSkinModel", JSON.stringify(ff[ss])));
  }
  function ds(D, W) {
    var R = '<option name=""></option>';
    for (var f in Gs)
      R +=
        "<option " +
        (D.img == f ? "selected " : "") +
        'name="' +
        f +
        '">' +
        f +
        "</option>";
    var j = document.createElement("div"),
      C = document.createElement("span");
    C.innerHTML = "Rotor: ";
    var e = document.createElement("select");
    e.innerHTML = R;
    var s = document.createElement("span");
    s.innerHTML = " X: ";
    var G = document.createElement("input");
    (G.setAttribute("type", "number"),
      G.setAttribute("step", "0.1"),
      G.setAttribute("value", D.x));
    var X = document.createElement("span");
    X.innerHTML = " Y: ";
    var N = document.createElement("input");
    (N.setAttribute("type", "number"),
      N.setAttribute("step", "0.1"),
      N.setAttribute("value", D.y));
    var d = document.createElement("span");
    d.innerHTML = " RPS: ";
    var i = document.createElement("input");
    (i.setAttribute("type", "number"),
      i.setAttribute("step", "0.1"),
      i.setAttribute("value", D.speed / Math.PI / 2));
    var o = document.createElement("span");
    o.innerHTML = " Size: ";
    var M = document.createElement("input");
    (M.setAttribute("type", "number"),
      M.setAttribute("step", "0.1"),
      M.setAttribute("value", D.size));
    var y = document.createElement("span");
    y.innerHTML = " Layer: ";
    var $ = document.createElement("input");
    ($.setAttribute("type", "number"), $.setAttribute("value", D.layer));
    var b = document.createElement("span");
    b.innerHTML = " Visibility: ";
    var l = document.createElement("input");
    (l.setAttribute("type", "number"),
      l.setAttribute(
        "title",
        "0=always\n1=only when moving\n2=only when standing still",
      ),
      l.setAttribute("value", D.visibility));
    var H = document.createElement("span");
    H.innerHTML = " FixedRot";
    var c = document.createElement("input");
    (c.setAttribute("type", "checkbox"),
      c.setAttribute(
        "title",
        "on = rotation is not cumulative with copter hull",
      ),
      D.fixedRotation && c.setAttribute("checked", ""));
    var p = document.createElement("span");
    p.innerHTML = " NoRot";
    var B = document.createElement("input");
    (B.setAttribute("type", "checkbox"),
      B.setAttribute(
        "title",
        "on = the rotor does not rotate and has fixed direction independent from copter direction",
      ),
      D.noRotation && B.setAttribute("checked", ""));
    var v = document.createElement("span");
    v.innerHTML = " Tinted";
    var F = document.createElement("input");
    (F.setAttribute("type", "checkbox"),
      F.setAttribute("title", "on = rotor is tinted with player color"),
      D.tinted && F.setAttribute("checked", ""));
    var J = document.createElement("button");
    function k() {
      ((D.img = e.value),
        (D.x = parseFloat(G.value)),
        (D.y = parseFloat(N.value)),
        (D.speed = parseFloat(i.value) * Math.PI * 2),
        (D.size = parseFloat(M.value)),
        (D.layer = Math.max(0, $.value)),
        (D.visibility = l.value),
        (D.fixedRotation = c.checked),
        (D.noRotation = B.checked),
        (D.tinted = F.checked),
        Ns());
    }
    return (
      (J.className = "button"),
      (J.innerHTML = "remove"),
      j.appendChild(C),
      j.appendChild(e),
      j.appendChild(s),
      j.appendChild(G),
      j.appendChild(X),
      j.appendChild(N),
      j.appendChild(d),
      j.appendChild(i),
      j.appendChild(o),
      j.appendChild(M),
      j.appendChild(y),
      j.appendChild($),
      j.appendChild(b),
      j.appendChild(l),
      j.appendChild(H),
      j.appendChild(c),
      j.appendChild(p),
      j.appendChild(B),
      j.appendChild(v),
      j.appendChild(F),
      j.appendChild(J),
      e.addEventListener("change", k),
      G.addEventListener("input", k),
      N.addEventListener("input", k),
      i.addEventListener("input", k),
      M.addEventListener("input", k),
      $.addEventListener("input", k),
      l.addEventListener("input", k),
      c.addEventListener("input", k),
      B.addEventListener("input", k),
      F.addEventListener("input", k),
      J.addEventListener("click", function () {
        (ff[ss].rotors.splice(W, 1), Ns(), is());
      }),
      j
    );
  }
  function is() {
    var D = '<option name=""></option>';
    for (var W in Gs) D += '<option name="' + W + '">' + W + "</option>";
    ((document.getElementById("skin-editor-base").innerHTML = D),
      (document.getElementById("skin-editor-notint").innerHTML = D),
      (document.getElementById("skin-editor-size").value = ff[ss].size));
    for (var R = document.getElementById("skin-editor-rotors"); R.firstChild; )
      R.removeChild(R.firstChild);
    for (var W in ff[ss].rotors) {
      var f = ds(ff[ss].rotors[W], W);
      R.appendChild(f);
    }
    var j = document.createElement("button");
    ((j.innerHTML = "Add rotor"),
      (j.className = "button"),
      R.appendChild(j),
      j.addEventListener("click", function () {
        (ff[ss].rotors.push({
          img: "rotor1",
          x: 0,
          y: 0,
          speed: 4 * Math.PI,
          size: 1,
        }),
          is());
      }),
      (document.getElementById("skin-editor-base").value = ff[ss].base),
      (document.getElementById("skin-editor-notint").value = ff[ss].notint));
  }
  function os() {
    YD = 64;
    var D = PIXI.autoDetectRenderer(128, 128, {
      antialias: !0,
      transparent: !1,
      resolution: DD * oR,
    });
    (D.plugins.interaction &&
      (D.plugins.interaction.destroy(), (D.plugins.interaction = null)),
      D.plugins.accessibility &&
        (D.plugins.accessibility.destroy(), (D.plugins.accessibility = null)),
      (D.backgroundColor = 15923199),
      (es = D));
    var W = new PIXI.Container();
    ((D.stage = W),
      W.setTransform(D.width / 2 / DD, D.height / 2 / DD, 1, 1, 0, 0, 0, 0, 0),
      document.getElementById("skin-editor-canvas").appendChild(D.view),
      (ff[ss] = { base: "", notint: "", rotors: [], size: 1 }));
    try {
      if (
        (localStorage.getItem("skinEditorSkinModel") &&
          (ff[ss] = JSON.parse(localStorage.getItem("skinEditorSkinModel"))),
        localStorage.getItem("skinEditorImages"))
      )
        for (var R in (Gs = JSON.parse(
          localStorage.getItem("skinEditorImages"),
        )))
          J[R] = PIXI.Texture.fromImage(Gs[R]);
    } catch (D) {}
    (is(),
      (TD[-2] = ss),
      (CR[-2] = YW[PD >= 0 ? PD : 0]),
      setTimeout(Ns, 0),
      (es.stance = 1),
      (Cs = setInterval(function () {
        for (var R = hW[-2], f = 0; f < R.rotors.length; f++) {
          var j = R.rotors[f];
          j.noRotation
            ? (j.sprite.rotation = -R.rotation)
            : 0 != j.speed &&
              ((j.sprite.baseRotation -= (j.speed * (1e3 / 60)) / 1e3),
              j.fixedRotation
                ? (j.sprite.rotation = j.sprite.baseRotation)
                : (j.sprite.rotation = j.sprite.baseRotation - R.rotation));
          var C = 0 != es.stance;
          1 == j.visibility
            ? (j.sprite.visible = C)
            : 2 == j.visibility && (j.sprite.visible = !C);
        }
        D.render(W);
      }, 1e3 / 60)),
      (defly.closeSkinEditor = Ms),
      (defly.saveSkin = ys),
      (defly.clearSkin = function () {
        (localStorage.removeItem("skinEditorImages"),
          localStorage.removeItem("skinEditorSkinModel"),
          (ff[ss] = { base: "", notint: "", rotors: [], size: 1 }),
          (Gs = {}),
          Ns(),
          is());
      }),
      document
        .getElementById("skin-upload-input")
        .addEventListener("change", $s),
      document
        .getElementById("skin-editor-input")
        .addEventListener("change", function () {
          !(function (D) {
            for (var W = 0; W < D.files.length; W++) Xs(D.files[W]);
          })(document.getElementById("skin-editor-input"));
        }),
      document
        .getElementById("skin-editor-size")
        .addEventListener("input", function () {
          ((ff[ss].size = parseFloat(
            document.getElementById("skin-editor-size").value,
          )),
            Ns());
        }),
      document
        .getElementById("skin-editor-base")
        .addEventListener("change", function () {
          ((ff[ss].base = document.getElementById("skin-editor-base").value),
            Ns());
        }),
      document
        .getElementById("skin-editor-notint")
        .addEventListener("change", function () {
          ((ff[ss].notint =
            document.getElementById("skin-editor-notint").value),
            Ns());
        }),
      document
        .getElementById("show-collision-circle")
        .addEventListener("change", Ns),
      document
        .getElementById("stance-idle")
        .addEventListener("click", function () {
          ((es.stance = 0),
            document.getElementById("stance-idle").classList.remove("back"),
            document.getElementById("stance-moving").classList.add("back"));
        }),
      document
        .getElementById("stance-moving")
        .addEventListener("click", function () {
          ((es.stance = 1),
            document.getElementById("stance-idle").classList.add("back"),
            document.getElementById("stance-moving").classList.remove("back"));
        }));
    var f = "";
    for (var R in J) f += '<option name="' + R + '">' + R + "</option>";
    ((document.getElementById("skin-editor-game-sprites").innerHTML = f),
      document
        .getElementById("skin-editor-input2")
        .addEventListener("change", function () {
          var D = document.getElementById("skin-editor-input2").files[0],
            W = new FileReader();
          ((W.onload = function () {
            var D =
                "data:image/png;base64," +
                btoa(String.fromCharCode.apply(null, new Uint8Array(W.result))),
              R = document.createElement("img");
            ((R.src = D),
              (J[document.getElementById("skin-editor-game-sprites").value] =
                PIXI.Texture.fromImage(R.src)),
              (document.getElementById("skin-editor-input2").value = ""));
          }),
            W.readAsArrayBuffer(D));
        }),
      (document.getElementById("skin-editor").style.display = "block"));
  }
  function Ms() {
    (clearInterval(Cs),
      (document.getElementById("skin-editor").style.display = "none"),
      fs(ss, !0));
  }
  function ys() {
    var D = {};
    for (var W in ((D[ff[ss].base] = Gs[ff[ss].base]),
    (D[ff[ss].notint] = Gs[ff[ss].notint]),
    ff[ss].rotors))
      D[ff[ss].rotors[W].img] = Gs[ff[ss].rotors[W].img];
    var R = new Blob([JSON.stringify({ spec: ff[ss], images: D })], {
      type: "text/plain;charset=utf-8",
    });
    saveAs(R, new Date().toISOString() + " defly.io skin.txt");
  }
  function $s() {
    var D = document.getElementById("skin-upload-input").files[0],
      W = new FileReader();
    ((W.onload = function () {
      var D = JSON.parse(W.result);
      for (var R in (console.log(D), (ff[ss] = D.spec), D.images)) {
        var f = document.createElement("img");
        ((f.src = D.images[R]),
          (Gs[R] = D.images[R]),
          (J[R] = PIXI.Texture.fromImage(f.src)));
      }
      (localStorage.setItem("skinEditorImages", JSON.stringify(Gs)),
        Ns(),
        is(),
        (document.getElementById("skin-upload-input").value = ""));
    }),
      W.readAsText(D));
  }
  function bs(D) {
    var W = D,
      f = new XMLHttpRequest();
    ((f.onreadystatechange = function () {
      4 == f.readyState && f.status;
    }),
      (f.onerror = function (D) {
        (wR("Error updating badge"), console.log(D));
      }),
      f.open("POST", I + "/account/updateBadge?s=" + R + "&b=" + W, !0),
      f.send(null));
  }
  function ls() {
    if (SD || aD) {
      var D = new XMLHttpRequest();
      ((D.onreadystatechange = function () {
        if (4 == D.readyState && 200 == D.status) {
          var W = D.responseText.split("\n");
          ((Ae = parseInt(W[0]) > 0),
            (ze = W[1]),
            (document.getElementById("ma-coins").innerHTML = Math.floor(ze)),
            (document.getElementById("account-premium").style.display = Ae
              ? "block"
              : "none"),
            (document.getElementById("account-standard").style.display = Ae
              ? "none"
              : "block"),
            (document.getElementById("reserved-nickname").value = W[2]),
            (document.getElementById("ma-player-name").innerHTML =
              document.getElementById("username").value));
          var R = parseInt(W[3]);
          W.length >= 5 &&
            ((document.getElementById("discord-id").value = W[4]),
            W.length >= 6 &&
              W[5].length > 0 &&
              (document.getElementById("discord-id").value = "@" + W[5]));
          for (
            var f =
                '<span class="empty' +
                (0 == R ? " selected" : "") +
                '">NONE</span>',
              j = 1;
            j <= 53;
            j++
          )
            f +=
              "<img " +
              (j == R ? 'class="selected" ' : "") +
              'src="img/badges/' +
              j +
              '.png">';
          if (
            ((document.getElementById("badge-select").innerHTML = f),
            document
              .getElementById("badge-select")
              .addEventListener("click", function (D) {
                if ((console.log(D), "IMG" == D.target.tagName)) {
                  var W = D.target.src.split("/");
                  bs(parseInt(W[W.length - 1]));
                } else bs(0);
                (document
                  .getElementById("badge-select")
                  .childNodes.forEach(function (D) {
                    D.classList.remove("selected");
                  }),
                  D.target.classList.add("selected"));
              }),
            document.getElementById("my-account-button") &&
              ((document.getElementById("my-account-button").enabled = !0),
              (document.getElementById("my-account-button").innerHTML =
                dR("My Account"))),
            (document.getElementById("my-account").style.display = "block"),
            !Ae)
          ) {
            var C = document.getElementById("change-discord-id-block");
            (C.parentElement.removeChild(C),
              document.getElementById("change-discord-id-np").appendChild(C));
          }
        } else 4 == D.readyState && 200 != D.status && D.onerror(D.status);
      }),
        (D.onerror = function (D) {
          (Lf(
            new Date().toLocaleTimeString() + " - Error getting account info",
            "error",
          ),
            console.log(D));
        }),
        D.open("POST", I + "/account/myInfo?s=" + R, !0),
        D.send(null),
        document.getElementById("my-account-button") &&
          ((document.getElementById("my-account-button").enabled = !1),
          (document.getElementById("my-account-button").innerHTML =
            dR("Loading..."))));
    } else re();
  }
  function Hs(D, W, R, f) {
    switch (D) {
      case 0:
      case 3:
      case 2:
        return Math.floor(W / 100);
      case 1:
        return Math.floor(W / 200);
      case 4:
        return 10 * f;
    }
  }
  var cs = ["FFA", "Team", "Defuse", "E-FFA", "1v1"];
  var ps = {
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
  function Bs(D) {
    return D.code
      ? D.code.replace(/^Key/, "")
      : D.keyCode
        ? ps[D.keyCode]
          ? ps[D.keyCode]
          : D.keyCode
        : void 0 !== D.button
          ? 0 == D.button
            ? "Left Click"
            : 1 == D.button
              ? "Middle Click"
              : 2 == D.button
                ? "Right Click"
                : "Mouse button " + D.button
          : "&nbsp;";
  }
  var vs,
    Fs,
    Js,
    ks = 0;
  function Ts(D, W, R) {
    new Date().getTime() - ks < 500 ||
      ((D.innerHTML = "Press a key / click"),
      (D.className = "waiting"),
      window.addEventListener("keydown", us, !0),
      window.addEventListener("mousedown", Ps, !0),
      (vs = D),
      (Fs = W),
      (Js = R),
      (XR[W][R] = {}));
  }
  function us(D) {
    ("KeyB" == D.code ||
    "KeyI" == D.code ||
    "KeyL" == D.code ||
    "Enter" == D.code
      ? (wR("This key is reserved"), ws({ keyCode: 27 }))
      : ws({ code: D.code, keyCode: D.keyCode }),
      D.preventDefault(),
      D.stopPropagation(),
      (D.returnValue = !1));
  }
  function Ps(D) {
    (ws({ button: D.button }),
      D.preventDefault(),
      D.stopPropagation(),
      (D.returnValue = !1));
  }
  function ws(D) {
    (window.removeEventListener("keydown", us, !0),
      window.removeEventListener("mousedown", Ps, !0),
      (vs.className = ""),
      (ks = new Date().getTime()),
      void 0 !== D.keyCode && 27 == D.keyCode
        ? (vs.innerHTML = "&nbsp;")
        : ((XR[Fs][Js] = D), (vs.innerHTML = Bs(D))),
      localStorage.setItem("keyBindings", JSON.stringify(XR)),
      U > 0 && Ls());
  }
  var Ss = {},
    as = {},
    Es = {};
  function Ls() {
    for (var D in ((Ss = {}), (as = {}), (Es = {}), XR))
      for (var W = 0; W < XR[D].length; W++) {
        var R = XR[D][W];
        R &&
          (void 0 !== R.code && (Ss[R.code] = D),
          void 0 !== R.keyCode && (as[R.keyCode] = D),
          void 0 !== R.button && (Es[R.button] = D));
      }
  }
  var ns = !1,
    ts = 1,
    Zs = [],
    hs = [];
  function rs(D, W, R) {
    (Zs[D] ||
      ((Zs[D] = new PIXI.Sprite(J["capture-blue-" + (0 == D ? "A" : "B")])),
      (Zs[D].width = 12),
      (Zs[D].height = 12),
      Zs[D].anchor.set(0.5),
      l.addChild(Zs[D])),
      Zs[D].position.set(W, R));
  }
  function ms(D, W, R, f) {
    function j(D, W, R) {
      D.removeChildren();
      for (var f = 0; f < 16; f++) {
        var j = new PIXI.Text(f + 1, {
          fontSize: 24,
          fill: W,
          align: "center",
        });
        (j.scale.set(1 / 24, 1 / 24),
          j.anchor.set(0.5, 0.5),
          (j.position.x = R >= 2 ? (f % 4) * 3 : (Math.floor(f / 4) % 4) * 3),
          (j.position.y = R >= 2 ? (Math.floor(f / 4) % 4) * 3 : (f % 4) * 3),
          1 == R && (j.position.x = 9 - j.position.x),
          3 == R && (j.position.y = 9 - j.position.y),
          D.addChild(j));
      }
      var C = new PIXI.Sprite(J.marker);
      (C.anchor.set(0.5, 0.5),
        C.position.set(4.5, 4.5),
        (C.rotation =
          0 == R ? Math.PI : 1 == R ? 0 : 2 == R ? -Math.PI / 2 : Math.PI / 2),
        C.scale.set(0.25 / 24, 0.25 / 24),
        (C.tint = W),
        D.addChild(C));
    }
    (hs[D]
      ? hs[D].position.x == W &&
        hs[D].position.y == R &&
        ((hs[D].spawnDirection = (hs[D].spawnDirection + 1) % 4),
        j(hs[D], qW[D], hs[D].spawnDirection))
      : ((hs[D] = new PIXI.Graphics()),
        hs[D].beginFill(qW[D], 0.5),
        hs[D].drawRect(0, 0, 9, 9),
        l.addChild(hs[D]),
        (hs[D].spawnDirection = void 0 === f ? 0 : f),
        j(hs[D], qW[D], hs[D].spawnDirection)),
      hs[D].position.set(W, R));
  }
  function _s(D, W, R) {
    var f = D.dst2(W);
    if (0 == f) return D;
    var j = ((R.x - D.x) * (W.x - D.x) + (R.y - D.y) * (W.y - D.y)) / f;
    return j < 0
      ? D
      : j > 1
        ? W
        : new PIXI.Point(D.x + j * (W.x - D.x), D.y + j * (W.y - D.y));
  }
  function Ce(D, W, R) {
    return (D.x - W.x) * (R.y - W.y) - (D.y - W.y) * (R.x - W.x);
  }
  function Vs(D, W) {
    return D.dot1 == W
      ? D.rotation
      : D.rotation > 0
        ? D.rotation - Math.PI
        : D.rotation + Math.PI;
  }
  function Qs(D) {
    var W = [];
    for (var R in tW) (tW[R].dot1 != D && tW[R].dot2 != D) || W.push(tW[R]);
    return (
      W.sort(function (W, R) {
        var f = KC(Vs(W, D));
        return KC(Vs(R, D)) - f;
      }),
      W
    );
  }
  function zs(D, W) {
    for (var R = Qs(D), f = 0; f < R.length; f++)
      if (R[f].dot1 == W || R[f].dot2 == W) return !0;
    return !1;
  }
  function As(D, W, R) {
    void 0 === R && (R = []);
    for (var f = [], j = 0; j < D.length; j++) {
      var C = D[j],
        e = D[(j + 1) % D.length];
      if (void 0 !== W) var s = W[j];
      else
        for (var G in tW)
          if (
            (tW[G].dot1 == C && tW[G].dot2 == e) ||
            (tW[G].dot1 == e && tW[G].dot2 == C)
          ) {
            s = tW[G];
            break;
          }
      ((f[j] = Vs(s, C)), (R[j] = s.dot1 == C));
    }
    var X = 0,
      N = 0;
    for (j = 0; j < f.length; j++)
      ((X += KC(KC(f[j]) - KC(f[(j + 1) % f.length] + Math.PI))),
        (N += KC(KC(f[(j + 1) % f.length]) - KC(f[j] + Math.PI))));
    return X > N;
  }
  function xs(D) {
    for (var W = [], R = null, f = 0; f < D.length; f++) {
      var j = D[f];
      if (R)
        for (var C in tW)
          if (
            (tW[C].dot1 == j && tW[C].dot2 == R) ||
            (tW[C].dot2 == j && tW[C].dot1 == R)
          ) {
            W.push(tW[C]);
            break;
          }
      R = j;
    }
    for (var C in tW)
      if (
        (tW[C].dot1 == D[0] && tW[C].dot2 == R) ||
        (tW[C].dot2 == D[0] && tW[C].dot1 == R)
      ) {
        W.push(tW[C]);
        break;
      }
    var e = [],
      s = As(D, W, e),
      G = new DataView(new ArrayBuffer(15 + 5 * D.length));
    (G.setInt32(1, ts++),
      G.setInt32(5, D[0].owner),
      G.setFloat32(9, 0),
      G.setInt16(13, D.length));
    for (f = 0; f < W.length; f++) {
      var X = W[f];
      (G.setInt32(15 + 5 * f, X.lineId),
        G.setUint8(15 + 5 * f + 4, (s && e[f]) || (!s && !e[f]) ? 0 : 1));
    }
    oj(G, !1);
  }
  function Is() {
    var D, W;
    ((ns = !0),
      Ls(),
      gW.splice(0, 0, 5066061),
      KW.splice(0, 0, "Walls"),
      (qD = 210),
      (UD = 120),
      (YD = 1),
      (OD = 0.6),
      (gD = 0.3),
      (PW = 0.6763066483560869),
      (wW = 0.6),
      (kW = 7),
      (TW = 96),
      (uW = 48),
      2 * (YD *= IW),
      (WW = 1e3),
      (KD = 70),
      (DW = 40),
      (_W = 1),
      (J["tower-kh"] = PIXI.Texture.fromImage("img/tower-kh.png")),
      (k = { shooting: !1, moving: !1, aimDirection: 0, moveDirection: 0 }),
      (D = document.createElement("div")).setAttribute(
        "id",
        "defuse-editor-help",
      ),
      (D.innerHTML =
        '<div style="text-align:center"><div id="defuse-help-hide" class="button" onclick="$(\'#defuse-help-content\').toggle();$(\'#defuse-help-hide\').toggle();$(\'#defuse-help-show\').toggle();">Hide menu</div><div style="display:none" id="defuse-help-show" class="button" onclick="$(\'#defuse-help-content\').toggle();$(\'#defuse-help-hide\').toggle();$(\'#defuse-help-show\').toggle();">Show menu</div></div><div id="defuse-help-content"><div onclick="defly.editor.downloadMap();" class="button">Download the map file</div><div onclick="defly.editor.loadMap();" class="button">Load a map file</div><div onclick="defly.editor.mapDim();" class="button">Change map dimensions</div><div onclick="defly.editor.mapShape();" class="button">Switch map shape</div><div onclick="defly.editor.kothBounds();" class="button">Edit KOTH Bounds</div><div style="margin-top:16px;">Key bindings:</div><ul><li> WASD: move</li><li>Right-Click/space: build a tower</li><li>Left-Click: remove tower/cancel wall</li><li>+/- and mouse wheel: zoom</li><li>=: Reset zoom</li><li>F: color grey enclosed area (grey areas appear on the minimap)</li><li>G: snap cursor to grid</li><li>X: view/hide helicopter</li><li>Y: (DEFUSE) place bomb spot A</li><li>U: (DEFUSE) place bomb spot B</li><li>R: (DEFUSE) place blue spawn area / rotate blue spawn</li><li>T: (DEFUSE) place red spawn area / rotate red spawn</li><li>N: Change Team Color</li><li>B: Load background image trace</li></ul></div>'),
      document.body.appendChild(D),
      (D = document.createElement("div")).setAttribute(
        "id",
        "defuse-editor-position",
      ),
      document.body.appendChild(D),
      MainLoop.start(),
      (document.getElementById("homepage").style.display = "none"),
      (i.view.style.display = "block"),
      (iD = 2),
      (VW[(rW = 1)] = 1),
      Xf(rW),
      (hW[rW].visible = !1),
      hW[rW].position.set(qD / 2, UD / 2),
      (AD = new PIXI.Sprite(J["wall-line"])).anchor.set(0.5),
      (AD.height = wW),
      (AD.alpha = 0.2),
      (AD.tint = eR(rW)),
      (AD.visible = !1),
      H.addChild(AD),
      (xD = new PIXI.Sprite(J.dot1)).anchor.set(0.5),
      (xD.width = 2 * OD),
      (xD.height = 2 * OD),
      (xD.alpha = 0.2),
      (xD.tint = eR(rW)),
      l.addChild(xD),
      (bD = [128, 8, 8, 8, 2048, 8, 8]),
      OC(),
      window.addEventListener(
        "wheel",
        function (D) {
          (D.deltaY < 0 &&
            ((KD /= 1.1),
            (DW /= 1.1),
            (kW /= 1.1),
            (TW /= 1.1),
            (uW /= 1.1),
            OC()),
            D.deltaY > 0 &&
              ((KD *= 1.1),
              (DW *= 1.1),
              (kW *= 1.1),
              (TW *= 1.1),
              (uW *= 1.1),
              OC()));
        },
        !0,
      ));
    var R = new PIXI.Container();
    (o.addChildAt(R, 0),
      window.addEventListener(
        "keydown",
        function (D) {
          if ("+" == D.key)
            ((KD /= 1.1),
              (DW /= 1.1),
              (kW /= 1.1),
              (TW /= 1.1),
              (uW /= 1.1),
              OC());
          else if ("-" == D.key)
            ((KD *= 1.1),
              (DW *= 1.1),
              (kW *= 1.1),
              (TW *= 1.1),
              (uW *= 1.1),
              OC());
          else if ("=" == D.key)
            ((KD = 70), (DW = 40), (kW = 7), (TW = 96), (uW = 48), OC());
          else if ("g" == D.key) MD = !MD;
          else if ("x" == D.key) hW[rW].visible = !hW[rW].visible;
          else if ("n" == D.key) {
            var f = window.prompt(
              "Team ID? 1=grey, 2 = blue, etc up to 13",
              _W,
            );
            f &&
              ((_W = f), (AD.tint = sR(_W)), (xD.tint = sR(_W)), (De = null));
          } else if ("b" == D.key)
            ((p = document.createElement("input")).setAttribute("type", "file"),
              p.setAttribute("accept", "image/*"),
              p.addEventListener("change", function () {
                var D = new FileReader();
                ((D.onload = function () {
                  var f = D.result,
                    j = new Image();
                  ((j.onload = function () {
                    var D = new PIXI.Texture(new PIXI.BaseTexture(j));
                    ((W = new PIXI.Sprite(D)).anchor.set(0.5, 0.5),
                      (W.width = qD),
                      (W.height = (qD / D.width) * D.height),
                      W.height > UD &&
                        ((W.height = UD),
                        (W.width = (UD / D.height) * D.width)),
                      (W.x = qD / 2),
                      (W.y = UD / 2),
                      R.removeChildren(),
                      R.addChild(W));
                  }),
                    (j.src = f));
                }),
                  D.readAsDataURL(p.files[0]));
              }),
              setTimeout(function () {
                p.click();
              }, 200));
          else if ("y" == D.key) {
            rs(0, DC((j = eC()).x), DC(j.y));
          } else if ("u" == D.key) {
            rs(1, DC((j = eC()).x), DC(j.y));
          } else if ("r" == D.key) {
            ms(1, DC((j = eC()).x) - 4.5, DC(j.y) - 4.5);
          } else if ("t" == D.key) {
            ms(2, DC((j = eC()).x) - 4.5, DC(j.y) - 4.5);
          } else if ("f" == D.key) {
            var j = eC(),
              C = null,
              e = Number.MAX_VALUE;
            for (var s in tW) {
              var G = _s((d = tW[s]).dot1.position, d.dot2.position, j).dst2(j);
              G < e && ((e = G), (C = d));
            }
            if (C) {
              var X,
                N = Ce(j, C.dot1.position, C.dot2.position) >= 0;
              if (N && C.leftZoneId > 0)
                return (
                  (X = new DataView(new ArrayBuffer(5))).setInt32(
                    1,
                    C.leftZoneId,
                  ),
                  void Aj(X)
                );
              if (!N && C.rightZoneId > 0)
                return (
                  (X = new DataView(new ArrayBuffer(5))).setInt32(
                    1,
                    C.rightZoneId,
                  ),
                  void Aj(X)
                );
              for (
                var d,
                  i = [(d = C).dot1],
                  o = d,
                  M = d.dot1,
                  y = d.dot2,
                  $ = !1;
                y != M;

              )
                if (y != M) {
                  var b = i.indexOf(y);
                  if (-1 != b) for (; i.length > b; ) i.splice(b, 1);
                  var l = Qs(y),
                    H = l.indexOf(o);
                  if (-1 === H)
                    return void console.error("currentLine not found");
                  if (N) var c = l[(H - 1 + l.length) % l.length];
                  else c = l[(H + 1) % l.length];
                  if (
                    (i.push(y),
                    (o = c),
                    (y = c.dot1 == y ? c.dot2 : c.dot1) == M)
                  )
                    if (N == As(i)) {
                      $ = !0;
                      break;
                    }
                }
              y == M && i.length > 2 && $ && xs(i);
            }
          }
          var p;
        },
        !0,
      ),
      (window.defly.editor = {
        downloadMap: function () {
          var D = "MAP_WIDTH " + qD + "\nMAP_HEIGHT " + UD + "\n";
          MW &&
            (D +=
              "KOTH " + yW.x1 + " " + yW.y1 + " " + yW.x2 + " " + yW.y2 + "\n");
          for (var W = 0; W < Zs.length; W++)
            Zs[W] && (D += "t " + W + " " + Zs[W].x + " " + Zs[W].y + "\n");
          for (W = 0; W < hs.length; W++)
            hs[W] &&
              (D +=
                "s " +
                W +
                " " +
                hs[W].x +
                " " +
                hs[W].y +
                " " +
                hs[W].spawnDirection +
                "\n");
          for (var R in nW)
            D +=
              "d " +
              R +
              " " +
              nW[R].x +
              " " +
              nW[R].y +
              (1 == nW[R].owner ? "" : " " + nW[R].owner) +
              "\n";
          for (var R in tW)
            D += "l " + tW[R].dot1.dotId + " " + tW[R].dot2.dotId + "\n";
          for (var R in ZW) {
            D += "z";
            var f = ZW[R].linePath,
              j = f[f.length - 1];
            for (W = 0; W < f.length; W++) {
              var C = f[W];
              ((D +=
                " " +
                (C.dot1 == j.dot1 || C.dot1 == j.dot2 ? C.dot1 : C.dot2).dotId),
                (j = C));
            }
            D += "\n";
          }
          var e = new Blob([D], { type: "text/plain;charset=utf-8" });
          saveAs(e, new Date().toISOString() + " defly.io defuse map.txt");
        },
        loadMap: function () {
          var D = document.createElement("input");
          (D.setAttribute("type", "file"),
            D.setAttribute("accept", ".txt"),
            D.addEventListener("change", function () {
              var W = new FileReader();
              ((W.onload = function () {
                var R = W.result.split(/\r?\n/);
                (l.removeChildren(),
                  H.removeChildren(),
                  c.removeChildren(),
                  H.addChild(AD),
                  l.addChild(xD),
                  (nW = {}),
                  (tW = {}),
                  (ZW = {}),
                  (De = null),
                  (xD.visible = !0),
                  (AD.visible = !1),
                  (Zs = []),
                  (hs = []),
                  (ts = 1));
                for (var f = 0; f < R.length; f++) {
                  var j = R[f].split(" ");
                  switch (j[0]) {
                    case "MAP_WIDTH":
                      qD = parseFloat(j[1]);
                      break;
                    case "MAP_HEIGHT":
                      ((UD = parseFloat(j[1])),
                        1 == AW
                          ? UD > (Math.sqrt(3) * qD) / 2
                            ? (qD = (UD / Math.sqrt(3)) * 2)
                            : qD > (UD / Math.sqrt(3)) * 2 &&
                              (UD = (Math.sqrt(3) * qD) / 2)
                          : 2 == AW && (qD >= UD ? (UD = qD) : (qD = UD)),
                        $f());
                      break;
                    case "KOTH":
                      ((yW = {
                        x1: parseFloat(j[1]),
                        y1: parseFloat(j[2]),
                        x2: parseFloat(j[3]),
                        y2: parseFloat(j[4]),
                      }),
                        (MW = !0));
                      break;
                    case "t":
                      rs(
                        parseInt(j[1]),
                        parseFloat(j[2]),
                        parseFloat(j[3]),
                        j.length >= 5 && parseInt(j[4]),
                      );
                      break;
                    case "s":
                      ms(
                        parseInt(j[1]),
                        parseFloat(j[2]),
                        parseFloat(j[3]),
                        j.length >= 5 ? parseInt(j[4]) : 0,
                      );
                      break;
                    case "d":
                      ((C = new DataView(new ArrayBuffer(27))).setInt32(
                        1,
                        parseInt(j[1]),
                      ),
                        C.setInt32(5, j.length >= 5 ? parseInt(j[4]) : 1),
                        C.setFloat32(9, parseFloat(j[2])),
                        C.setFloat32(13, parseFloat(j[3])),
                        C.setUint8(17, 1),
                        C.setUint8(18, 1),
                        C.setFloat32(19, 0),
                        C.setInt32(23, 0),
                        sj(C),
                        (ts = Math.max(ts, parseInt(j[1]) + 1)));
                      break;
                    case "l":
                      var C,
                        e = nW[parseInt(j[1])],
                        s = nW[parseInt(j[2])];
                      zs(e, s) ||
                        ((C = new DataView(new ArrayBuffer(25))).setInt32(
                          1,
                          ts++,
                        ),
                        C.setInt32(5, e.owner),
                        C.setInt32(9, e.dotId),
                        C.setInt32(13, s.dotId),
                        C.setInt32(17, 0),
                        C.setInt32(21, 0),
                        Nj(C));
                      break;
                    case "z":
                      for (var G = [], X = 1; X < j.length; X++) {
                        var N = nW[parseInt(j[X])];
                        G.push(N);
                      }
                      xs(G);
                  }
                }
                (hW[rW].position.set(qD / 2, UD / 2),
                  OC(),
                  Lf("File loaded: " + D.files[0].name));
              }),
                W.readAsText(D.files[0]));
            }),
            setTimeout(function () {
              D.click();
            }, 200));
        },
        mapDim: function () {
          var D = parseInt(prompt("Map Width?", qD));
          if (D) {
            var W = parseInt(prompt("Map Height?", UD));
            W &&
              ((qD = D),
              (UD = W),
              hW[rW].x > qD && (hW[rW].x = qD),
              hW[rW].y > UD && (hW[rW].y = UD),
              OC());
          }
        },
        mapShape: function () {
          (1 == (AW = (AW + 1) % 3)
            ? (UD = (Math.sqrt(3) * qD) / 2)
            : 2 == AW && (UD = qD),
            $f(),
            OC());
        },
        kothBounds: function () {
          var D = prompt(
            "Upper-left X coordinate? (empty to remove KOTH bounds)",
            yW ? yW.x1 : "",
          );
          if (D) {
            var W = prompt("Upper-left Y coordinate?", yW ? yW.y1 : ""),
              R = prompt("Lower-right X coordinate?", yW ? yW.x2 : ""),
              f = prompt("Lower-right Y coordinate?", yW ? yW.y2 : "");
            ((yW = {
              x1: parseFloat(D),
              y1: parseFloat(W),
              x2: parseFloat(R),
              y2: parseFloat(f),
            }),
              (MW = !0));
          } else ((yW = null), (MW = !1));
          for (var j in nW) {
            var C = nW[j],
              e = 15642415 == C.tint;
            if (
              (MW &&
              C.x >= yW.x1 &&
              C.x <= yW.x2 &&
              C.y >= yW.y1 &&
              C.y <= yW.y2
                ? ((C.texture = J["tower-kh"]), (C.tint = 15642415))
                : ((C.texture = J.dot1), (C.tint = sR(C.owner))),
              e ^ (15642415 == C.tint))
            )
              for (var s = 0; s < C.lines.length; s++) C.lines[s].tint = C.tint;
          }
        },
      }));
  }
  function Ys() {
    try {
      if (
        (j && (document.getElementById("server-block").style.display = "block"),
        (document.getElementById("preferred-server-block").style.display =
          "none"),
        (D = null),
        window.location.hash.length > 0)
      ) {
        var W = window.location.hash.replace(/^#/, "").split("-");
        W.length >= 2 &&
          ((iD = parseInt(W.shift())),
          AR(),
          (D = W.join("-")),
          (document.getElementById("server-block").style.display = "none"),
          (document.getElementById("preferred-server-block").style.display =
            "block"),
          (document.getElementById("preferred-server").innerHTML = D));
      }
    } catch (D) {
      console.error(D);
    }
  }
  function Os() {
    ((document.getElementById("homepage-loading").style.display = "block"),
      (document.getElementById("homepage-loaded").style.display = "none"));
    var D = new XMLHttpRequest();
    ((D.onreadystatechange = function () {
      if (4 == D.readyState && 200 == D.status) {
        var W = D.responseText.split("\n"),
          f = document.createElement("div");
        ((f.className = "tourney-mgr"),
          ((j = document.createElement("div")).className = "title"),
          (j.innerHTML = "My Team"),
          f.appendChild(j));
        for (var j, C = !1, e = 0; e < W.length - 1; e += 3)
          W[e] == xe && 1 == W[e + 2] && (C = !0);
        for (e = 0; e < W.length - 1; e += 3) {
          var s = document.createElement("div");
          if (
            ((s.className = "member"),
            (s.innerHTML = (1 == W[e + 2] ? "CAPTAIN - " : "") + W[e + 1]),
            C && 1 != W[e + 2])
          ) {
            var G = document.createElement("span");
            ((G.className = "button remove"),
              (G.innerHTML = "Remove"),
              s.appendChild(G),
              G.addEventListener(
                "click",
                (function (D) {
                  return function () {
                    if (
                      window.confirm("Really remove this player from the team?")
                    ) {
                      var W = new XMLHttpRequest();
                      ((W.onreadystatechange = function () {
                        4 == W.readyState && 200 == W.status
                          ? Os()
                          : 4 == W.readyState &&
                            200 != W.status &&
                            W.onerror(W.status);
                      }),
                        (W.onerror = function (D) {
                          Lf(
                            new Date().toLocaleTimeString() +
                              " - Error removing member",
                            "error",
                          );
                        }),
                        W.open(
                          "GET",
                          I + "/tourney/remove?s=" + (R || "") + "&u=" + D,
                          !0,
                        ),
                        W.send(null));
                    }
                  };
                })(W[e]),
              ));
          }
          f.appendChild(s);
        }
        if (C)
          (((j = document.createElement("div")).className = "bottom button"),
            (j.innerHTML = "Generate invite link"),
            f.appendChild(j),
            j.addEventListener("click", function () {
              var D = new XMLHttpRequest();
              ((D.onreadystatechange = function () {
                if (4 == D.readyState && 200 == D.status) {
                  f.removeChild(j);
                  var W = document.createElement("div");
                  ((W.className = "bottom link"),
                    (W.innerHTML =
                      "http://" +
                      document.location.host +
                      "?tourney-join&c=" +
                      D.responseText),
                    f.appendChild(W));
                } else
                  4 == D.readyState && 200 != D.status && D.onerror(D.status);
              }),
                (D.onerror = function (D) {
                  Lf(
                    new Date().toLocaleTimeString() +
                      " - Error changing invite code",
                    "error",
                  );
                }),
                D.open(
                  "GET",
                  I + "/tourney/changeInviteCode?s=" + (R || ""),
                  !0,
                ),
                D.send(null));
            }));
        document.body.appendChild(f);
      }
    }),
      (D.onerror = function (D) {
        Lf(
          new Date().toLocaleTimeString() + " - Error fetching team members",
          "error",
        );
      }),
      D.open("GET", I + "/tourney/members?s=" + (R || ""), !0),
      D.send(null));
  }
  function gs() {
    var D = "none";
    i &&
      i.view &&
      (document.body.removeChild(i.view), (D = i.view.style.display));
    (PIXI.utils.isWebGLSupported(),
      (i = PIXI.autoDetectRenderer(256, 256, {
        antialias: !0,
        transparent: !1,
        resolution: DD * oR,
      })).plugins.interaction &&
        (i.plugins.interaction.destroy(), (i.plugins.interaction = null)),
      i.plugins.accessibility &&
        (i.plugins.accessibility.destroy(), (i.plugins.accessibility = null)),
      i.view.addEventListener("touchstart", TC, !0),
      i.view.addEventListener("touchmove", TC, !0),
      i.view.addEventListener("touchend", TC, !0),
      i.view.addEventListener("touchcancel", TC, !0),
      i.view.addEventListener("mousedown", EC, !0),
      (i.view.tabindex = 1),
      (i.backgroundColor = eW ? 0 : 15923199),
      (i.view.style.position = "fixed"),
      (i.view.style.top = 0),
      (i.view.style.left = 0),
      (i.autoResize = !0),
      (i.view.style.display = D),
      (i.view.oncontextmenu = function (D) {
        return (D.preventDefault(), !1);
      }),
      document.body.appendChild(i.view),
      OC(),
      i.view.addEventListener(
        "webglcontextlost",
        function (D) {
          (console.error("WebGL context lost", D),
            D.preventDefault(),
            MainLoop.stop(),
            setTimeout(function () {
              i.view.getContext("webgl").isContextLost() &&
                (console.error(
                  "Context was not restored after 1 second, recreating",
                ),
                gs(),
                MainLoop.start());
            }, 1e3));
        },
        !1,
      ),
      i.view.addEventListener(
        "webglcontextrestored",
        function () {
          (console.error("WebGL context restored, recreating"),
            gs(),
            MainLoop.start());
        },
        !1,
      ));
  }
  function qs() {
    ((J.dot1 = PIXI.Texture.fromImage("img/dot1s.png")),
      (J.debris = PIXI.Texture.fromImage("img/debrishw.png")),
      (J.shoot = PIXI.Texture.fromImage("img/hwbullet.png")),
      (J["death-blast"] = PIXI.Texture.fromImage("img/hwdeathblast.png")),
      (NW = !0),
      (document.querySelector("#homepage .logo img").src = "img/logohw5.png"));
  }
  function Us() {
    if ("https:" === window.location.protocol.toLowerCase())
      I = I.replace("http", "https");
    else {
      var D = document.getElementById("fb-login-button"),
        W = document.createElement("div");
      ((W.innerHTML =
        '<div>SSL is required <a class="button" style="color:white" href="' +
        window.location.href.replace("http", "https") +
        '">Reload with SSL</a></div>'),
        D.parentNode.replaceChild(W, D));
    }
    "undefined" != typeof Raven &&
      Raven.config &&
      Raven.config(
        window.location.protocol +
          "//cac34828573e48f99770f28f2b29bd17@sentry.exodragon.io/7",
        { whitelistUrls: ["scripts.js", "game.js"] },
      ).install();
    try {
      var f = localStorage.getItem("quality");
      f && $R(f);
    } catch (D) {
      console.error(D);
    }
    try {
      if ("undefined" != typeof Storage) {
        if (
          (localStorage.getItem("username") &&
            (document.getElementById("username").value =
              localStorage.getItem("username")),
          localStorage.getItem("sessionId") &&
            (R = localStorage.getItem("sessionId")),
          localStorage.getItem("keyBindings")
            ? (XR = JSON.parse(localStorage.getItem("keyBindings")))
            : localStorage.getItem("trackPadFriendlyMode") &&
              ("1" == localStorage.getItem("trackPadFriendlyMode") &&
                ((XR.MUP = [{ code: "KeyW", keyCode: 87 }]),
                (XR.MDOWN = [{ code: "KeyS", keyCode: 83 }]),
                (XR.MLEFT = [{ code: "KeyA", keyCode: 65 }]),
                (XR.MRIGHT = [{ code: "KeyD", keyCode: 68 }]),
                (XR.SHOOT = [{ button: 0 }, { code: "ArrowUp", keyCode: 38 }]),
                (XR.TLEFT = [{ code: "ArrowLeft", keyCode: 37 }]),
                (XR.TRIGHT = [{ code: "ArrowRight", keyCode: 39 }])),
              localStorage.removeItem("trackPadFriendlyMode"),
              localStorage.setItem("keyBindings", JSON.stringify(XR))),
          localStorage.getItem("moveWithMouse") &&
            ((jW = "1" == localStorage.getItem("moveWithMouse")),
            (document.getElementById("controls-mwm").checked = jW),
            (CW = jW)),
          localStorage.getItem("colorBlindMode") &&
            (($W = "1" == localStorage.getItem("colorBlindMode")),
            (document.getElementById("controls-colorblind").checked = $W)),
          localStorage.getItem("darkTheme") &&
            ((eW = "1" == localStorage.getItem("darkTheme")),
            (document.getElementById("theme-radio1").checked = !eW),
            (document.getElementById("theme-radio2").checked = eW),
            Hf()),
          localStorage.getItem("chatDisabled") &&
            ((sW = "1" == localStorage.getItem("chatDisabled")),
            (document.getElementById("settings-disablechat").checked = sW)),
          localStorage.getItem("infologDisabled") &&
            ((GW = "1" == localStorage.getItem("infologDisabled")),
            (document.getElementById("settings-disableinfolog").checked = GW)),
          localStorage.getItem("chatSize"))
        ) {
          XW = parseInt(localStorage.getItem("chatSize"));
          for (
            var j = document.getElementsByName("settings-chat-size"), C = 0;
            C < j.length;
            C++
          )
            j[C].checked = j[C].value == XW;
          document.getElementById("chat-history").className = "size" + XW;
        }
        (localStorage.getItem("gameMode") &&
          ((iD = parseInt(localStorage.getItem("gameMode"))), AR()),
          localStorage.getItem("initialGameMode")
            ? (FW = parseInt(localStorage.getItem("initialGameMode")))
            : localStorage.getItem("gameMode") ||
              ((FW = Math.random() < 0.5 ? 0 : 3),
              localStorage.setItem("initialGameMode", FW),
              localStorage.setItem("gameMode", FW),
              (iD = FW),
              AR()));
        var e = document.getElementById("settings-bindings");
        for (var s in GR) {
          var G = document.createElement("div");
          G.className = "binding";
          var X = document.createElement("div");
          ((X.className = "name"), (X.innerHTML = GR[s]), G.appendChild(X));
          var N = document.createElement("div");
          ((N.className = "value"), G.appendChild(N));
          var d = document.createElement("div");
          N.appendChild(d);
          var y = document.createElement("div");
          ((y.className = "value"), G.appendChild(y));
          var k = document.createElement("div");
          (y.appendChild(k), e.appendChild(G));
          var T = XR[s];
          ((d.innerHTML =
            T.length >= 1 && T[0] && Object.keys(T[0]).length > 0
              ? Bs(T[0])
              : "&nbsp;"),
            (k.innerHTML =
              T.length >= 2 && T[1] && Object.keys(T[1]).length > 0
                ? Bs(T[1])
                : "&nbsp;"),
            d.addEventListener(
              "click",
              (function (D, W, R) {
                return function () {
                  Ts(D, W, 0);
                };
              })(d, s),
              !1,
            ),
            k.addEventListener(
              "click",
              (function (D, W, R) {
                return function () {
                  Ts(D, W, 1);
                };
              })(k, s),
              !1,
            ));
        }
        localStorage.getItem("chatGuidelines") &&
          (LD = parseInt(localStorage.getItem("chatGuidelines")));
      }
    } catch (D) {
      console.error(D);
    }
    (PIXI.ticker.shared.stop(),
      gs(),
      window.addEventListener("resize", OC, !0),
      window.addEventListener("mousemove", JC, !0),
      window.addEventListener("mouseup", LC, !0),
      window.addEventListener("wheel", IC, !0),
      window.addEventListener("keydown", QC, !0),
      window.addEventListener("keyup", AC, !0),
      (window.oncontextmenu = function (D) {
        return (D.preventDefault(), !1);
      }),
      window.addEventListener(
        "blur",
        function () {
          0 != U && ((nC = [!1, !1, !1, !1]), rC());
        },
        !0,
      ),
      (document.getElementById("chat-input").onpaste = function (D) {
        D.preventDefault();
      }),
      (o = new PIXI.Container()),
      (M = new PIXI.Container()),
      o.addChild(M),
      (b = new PIXI.Container()),
      o.addChild(b),
      (c = new PIXI.Container()),
      o.addChild(c),
      (H = new PIXI.Container()),
      o.addChild(H),
      (l = new PIXI.Container()),
      o.addChild(l),
      (B = new PIXI.Container()),
      o.addChild(B),
      (p = new PIXI.Container()),
      o.addChild(p),
      (v = new PIXI.Container()),
      o.addChild(v),
      (F = new PIXI.Container()),
      o.addChild(F),
      (t = new PIXI.Container()),
      (n = new PIXI.Container()),
      MainLoop.setBegin(qC).setUpdate(de).setDraw(pe).setEnd(Pe),
      PIXI.loader
        .add("img/spritesheet9.json")
        .add("img/spritesheet92.json")
        .add("wall-line", "img/line1.png")
        .add("gridpixel", "img/gridpixel.png")
        .load(function (D, W) {
          for (var R in ((-1 ==
            window.location.search.indexOf("playEpicTourney") &&
            -1 == window.location.search.indexOf("streamEpicTourney")) ||
            ((bW = !0),
            (lW = !0),
            (iD = 1),
            (document.getElementById("gamemode-0").style.display = "none"),
            (document.getElementById("gamemode-2").style.display = "none"),
            (document.getElementById("gamemode-3").style.display = "none"),
            document.getElementById("gamemode-1").classList.add("selected"),
            document.getElementById("gamemode-4") &&
              (document.getElementById("gamemode-4").style.display = "none")),
          ("?streamTourney" != window.location.search &&
            "?streamEpicTourney" != window.location.search) ||
            ((HW = !0), (bW = !0)),
          ZR(),
          W))
            if (W[R].error) {
              (console.error("error loading asset", W[R].error),
                alert(
                  dR(
                    "Error loading game images, please reload the page. Clear your browser cache if this happens repeatedly.",
                  ),
                ),
                W[R].error);
              break;
            }
          for (var f in ((J =
            PIXI.loader.resources["img/spritesheet9.json"].textures),
          PIXI.loader.resources["img/spritesheet92.json"].textures))
            J[f] = PIXI.loader.resources["img/spritesheet92.json"].textures[f];
          var j;
          ((J.gridpixel = PIXI.loader.resources.gridpixel.texture),
            (J.gridpixel.baseTexture.mipmap = !1),
            (J["wall-line"] = PIXI.loader.resources["wall-line"].texture),
            (zD() || -1 != window.location.search.indexOf("halloween")) && qs(),
            ((11 == (j = new Date()).getMonth() &&
              j.getDate() >= 21 &&
              j.getDate() <= 27) ||
              -1 != window.location.search.indexOf("winter")) &&
              ((J.dot1 = PIXI.Texture.fromImage("img/tower-gift.png")),
              (J.shoot = PIXI.Texture.fromImage("img/bullet-snowflake.png")),
              (J["death-blast"] = PIXI.Texture.fromImage(
                "img/death-santa.png",
              )),
              (dW = !0)),
            -1 != window.location.search.indexOf("starwars") &&
              ((J.dot1 = PIXI.Texture.fromImage("img/tower-starwars.png")),
              (J.shoot = PIXI.Texture.fromImage("img/bullet-laser.png")),
              (J["death-blast"] = PIXI.Texture.fromImage(
                "img/death-starwars.png",
              )),
              (iW = !0),
              (eW = !0),
              (i.backgroundColor = eW ? 0 : 15923199),
              OC(),
              Hf()),
            -1 != window.location.search.indexOf("paper") &&
              ((J.dot1 = PIXI.Texture.fromImage("img/tower-paper.png")),
              (J.shoot = PIXI.Texture.fromImage("img/bullet-paper.png")),
              (J["wall-line"] = PIXI.Texture.fromImage(
                "img/wall-line-paper.png",
              )),
              (J["death-blast"] = PIXI.Texture.fromImage(
                "img/explosion-paper.png",
              )),
              (oW = !0)),
            vR &&
              document.getElementById("youtube-live") &&
              (document.getElementById("youtube-live").style.display = "none"),
            document.getElementById("chat-guidelines-popup") &&
              (document
                .getElementById("chat-guidelines-accept")
                .addEventListener("click", () => PC(!0)),
              document
                .getElementById("chat-guidelines-deny")
                .addEventListener("click", () => PC(!1))),
            (document.getElementById("homepage-loading").style.display =
              "none"),
            (document.getElementById("homepage-loaded").style.display =
              "block"),
            Ys(),
            Rs(),
            ((Z = new PIXI.Sprite(J.shoot)).visible = !1),
            (Z.tint = 0),
            (Z.alpha = 0.1),
            Z.anchor.set(0.5),
            ((h = new PIXI.Sprite(J.shoot)).visible = !1),
            (h.tint = 0),
            (h.alpha = 0.3),
            h.anchor.set(0.5),
            t.addChild(Z),
            t.addChild(h),
            ((r = new PIXI.Sprite(J.shoot)).visible = !1),
            (r.tint = 0),
            (r.alpha = 0.1),
            r.anchor.set(0.5),
            ((m = new PIXI.Sprite(J.shoot)).visible = !1),
            (m.tint = 0),
            (m.alpha = 0.3),
            m.anchor.set(0.5),
            t.addChild(r),
            t.addChild(m),
            ((_ = new PIXI.Sprite(J.build)).visible = !1),
            _.anchor.set(0.5),
            (_.alpha = 0.5),
            t.addChild(_),
            NW &&
              PIXI.loader.resources.pumpkin &&
              ((J.dot1 = PIXI.loader.resources.dot1s.texture),
              (J.debris = PIXI.loader.resources.debris.texture),
              (J.shoot = PIXI.loader.resources.pumpkin.texture)),
            dW &&
              PIXI.loader.resources["tower-winter"] &&
              ((J.dot1 = PIXI.loader.resources["tower-winter"].texture),
              (J.debris = PIXI.loader.resources["debris-winter"].texture)),
            "?skin-editor" == window.location.search && os(),
            PIXI.loader
              .add("add-skins", "img/add-skins.js")
              .load(function (D, W) {
                var R = JSON.parse(W["add-skins"].data),
                  f = [];
                for (var j in R.images)
                  J[j] = PIXI.Texture.fromImage(R.images[j]);
                for (var C in R.specs)
                  ((ff[parseInt(C)] = R.specs[C]), f.push(parseInt(C)));
                setTimeout(function () {
                  for (var D in (Rs(!0), TD))
                    if (hW[D] && -1 !== f.indexOf(TD[D])) {
                      var W = hW[D];
                      (F.removeChild(W),
                        B.removeChild(W.usernameText),
                        W.shield && F.removeChild(W.shield),
                        W.badge && B.removeChild(W.badge),
                        Xf(D),
                        (hW[D].x = W.x),
                        (hW[D].y = W.y),
                        (hW[D].sx = W.sx),
                        (hW[D].sy = W.sy));
                    }
                });
              }),
            ("?defuse-editor" != window.location.search &&
              "?map-editor" != window.location.search) ||
              Is(),
            document
              .getElementById("preferred-server-block")
              .getElementsByClassName("close")[0]
              .addEventListener("click", function () {
                (history.replaceState(
                  "",
                  document.title,
                  window.location.pathname + window.location.search,
                ),
                  Ys());
              }),
            document.getElementById("redo-last-upgrade-yes-button") &&
              document
                .getElementById("redo-last-upgrade-yes-button")
                .addEventListener("click", function () {
                  lf(!0);
                }),
            document.getElementById("redo-last-upgrade-no-button") &&
              document
                .getElementById("redo-last-upgrade-no-button")
                .addEventListener("click", function () {
                  lf(!1);
                }));
        }),
      $(function () {
        (($("#server").selectmenu().data("ui-selectmenu")._renderItem =
          function (D, W) {
            var R = $("<li>"),
              f = $("<div>", { text: W.label });
            return (
              W.element.attr("data-ping") &&
                $("<span>", {
                  class: "ping",
                  text: "(ping: " + W.element.attr("data-ping") + ")",
                }).appendTo(f),
              R.append(f).appendTo(D)
            );
          }),
          $("#server-button").removeAttr("aria-owns"));
      }));
    try {
      "undefined" != typeof Storage &&
        (localStorage.getItem("gamesPlayed") &&
          (ND = localStorage.getItem("gamesPlayed")),
        localStorage.getItem("showTuto") &&
          (wD = "true" == localStorage.getItem("showTuto")),
        localStorage.getItem("playerSkin") &&
          (uD = parseInt(localStorage.getItem("playerSkin"))),
        localStorage.getItem("playerSkinColor") &&
          (PD = parseInt(localStorage.getItem("playerSkinColor"))),
        localStorage.getItem("skinFacebookLiked") &&
          (Ve.skinFacebookLiked =
            "true" == localStorage.getItem("skinFacebookLiked")),
        localStorage.getItem("skinTwitterTweet") &&
          (Ve.skinTwitterTweet =
            "true" == localStorage.getItem("skinTwitterTweet")),
        localStorage.getItem("skinTwitterFollow") &&
          (Ve.skinTwitterFollow =
            "true" == localStorage.getItem("skinTwitterFollow")),
        localStorage.getItem("skinYoutubeSubscribe") &&
          (Ve.skinYoutubeSubscribe =
            "true" == localStorage.getItem("skinYoutubeSubscribe")),
        localStorage.getItem("skinFacebookShare") &&
          (Ve.skinFacebookShare =
            "true" == localStorage.getItem("skinFacebookShare")),
        localStorage.getItem("skinDiscordJoin") &&
          (Ve.skinDiscordJoin =
            "true" == localStorage.getItem("skinDiscordJoin")));
    } catch (D) {
      console.log(D);
    }
    ((BR = (function () {
      var D = !1,
        W = document.createElement("div");
      if (
        (W.setAttribute(
          "class",
          "pub_300x250 pub_300x250m pub_728x90 text-ad textAd text_ad text_ads text-ads text-ad-links ad-text adSense adBlock adContent adBanner",
        ),
        W.setAttribute(
          "style",
          "width: 1px ! important; height: 1px !important; position: absolute !important; left: -10000px !important; top: -1000px !important;",
        ),
        window.document.body.appendChild(W),
        null !== window.document.body.getAttribute("abp") ||
          null === W.offsetParent ||
          0 == W.offsetHeight ||
          0 == W.offsetLeft ||
          0 == W.offsetTop ||
          0 == W.offsetWidth ||
          0 == W.clientHeight ||
          0 == W.clientWidth)
      )
        D = !0;
      else if (void 0 !== window.getComputedStyle) {
        var R = window.getComputedStyle(W, null);
        !R ||
          ("none" != R.getPropertyValue("display") &&
            "hidden" != R.getPropertyValue("visibility")) ||
          (D = !0);
      }
      return (window.document.body.removeChild(W), D);
    })()),
      document
        .getElementById("tuto-video")
        .setAttribute(
          "src",
          vR ? "img/tutorial-mobile.mp4" : "img/tutorial.mp4",
        ),
      (S = document.getElementById("minimap-canvas")),
      (a = document.getElementById("minimap-canvas").getContext("2d")),
      (kR || TR || PR || uR) &&
        document.getElementById("portal-button") &&
        (document.getElementById("portal-button").style.display = "none"));
    try {
      (navigator.language.startsWith("ru") ||
        navigator.language.startsWith("uk")) &&
        ((document
          .getElementById("portal-button")
          .getElementsByTagName("a")[0].href = "http://vseigru.net"),
        (document
          .getElementById("portal-button")
          .getElementsByTagName("a")[0].innerHTML = "More Games"));
    } catch (D) {
      console.error(D);
    }
    document.getElementById("gsignin-blocker") &&
      (document.getElementById("gsignin-blocker").addEventListener(
        "click",
        function (D) {
          document.getElementById("privacy-policy-checkbox").checked ||
            wR("You must accept the terms of service and privacy policy");
        },
        !0,
      ),
      document
        .getElementById("privacy-policy-checkbox")
        .addEventListener("click", function () {
          document.getElementById("gsignin-blocker").style.pointerEvents =
            document.getElementById("privacy-policy-checkbox").checked
              ? "none"
              : "all";
        }));
  }
  ("loading" !== document.readyState
    ? Us()
    : document.addEventListener("DOMContentLoaded", Us, !1),
    window.addEventListener("beforeunload", function (D) {
      if ((0 != U && !T && !ED) || iC || ns) {
        return ((D.returnValue = "Exit the game?"), "Exit the game?");
      }
    }));
  var Ks = {
    selectMode: function (W) {
      bW ||
        ("none" !== document.getElementById("play-button").style.display &&
          ((iD = W),
          AR(),
          ZR(),
          D &&
            (history.replaceState(
              "",
              document.title,
              window.location.pathname + window.location.search,
            ),
            Ys())));
    },
    clickPlay: function () {
      if (
        ((-1 == document.referrer.indexOf("deflyio.com") &&
          -1 == document.referrer.indexOf("deflyio.net") &&
          -1 == document.referrer.indexOf("deflyio.org") &&
          -1 == document.referrer.indexOf("difly.io") &&
          -1 == document.referrer.indexOf("defly-io.com") &&
          -1 == document.referrer.indexOf("difly.io")) ||
          (window.top.location.href = "http://defly.io"),
        HW && !dC && (dC = window.prompt("?", "")),
        HW || !bW || SD || aD)
      ) {
        ((function () {
          try {
            if (-1 === (WebSocket + "").indexOf("native code")) return !0;
            if (-1 === (WebSocket.prototype.send + "").indexOf("native code"))
              return !0;
          } catch (D) {}
          return !1;
        })(),
          wD
            ? ((VR = !0),
              mR(),
              "undefined" != typeof gtag &&
                gtag("event", "PlayShowTuto", {
                  event_category: "Click",
                  gamesPlayed: ND,
                  initialGameMode: -1 == FW ? null : FW,
                }))
            : (zR(),
              "undefined" != typeof gtag &&
                gtag("event", "Play", {
                  event_category: "Click",
                  gamesPlayed: ND,
                  initialGameMode: -1 == FW ? null : FW,
                })));
        try {
          localStorage.setItem("gameMode", iD);
        } catch (D) {
          console.error(D);
        }
      } else
        wR("You must sign-in to participate the tournament", "", function () {
          re();
        });
    },
    backToHomepage: OR,
    showTutorial: mR,
    clickTutoButton: function () {
      if (
        (document.getElementById("homepage").classList.remove("blurred"),
        (document.getElementById("tuto-popup").style.display = "none"),
        (wD = !document.getElementById("tuto-checkbox").checked),
        "undefined" != typeof Storage)
      )
        try {
          localStorage.setItem("showTuto", wD);
        } catch (D) {
          console.log(D);
        }
      (VR && zR(),
        (VR = !1),
        "undefined" != typeof gtag &&
          gtag(
            "event",
            wD ? "CloseTutoShowAgain" : "CloseTutoDotNotShowAgain",
            { event_category: "Click" },
          ));
    },
    respawn: function () {
      ((_R = XC),
        !bW && (dD > 600 || 2 == ND || (ND > 2 && (ND - 2) % 2 == 0)) && IR()
          ? "undefined" != typeof gtag &&
            gtag("event", "Respawn", {
              event_category: "Click",
              event_label: "VideoAd",
            })
          : (XC(),
            "undefined" != typeof gtag &&
              gtag("event", "Respawn", {
                event_category: "Click",
                event_label: "NoVideoAd",
              })),
        (nD = 0),
        (document.getElementById("respawn-spinner").style.display =
          "inline-block"),
        (document.getElementById("respawn-button").style.display = "none"),
        (document.getElementById("xp-bar").style.display = "block"));
    },
    spectate: function () {
      2 == iD
        ? EW >= 30
          ? ((_R = NC),
            (2 == ND || (ND > 2 && (ND - 2) % 2 == 0)) && IR()
              ? "undefined" != typeof gtag &&
                gtag("event", "Spectate", {
                  event_category: "Click",
                  event_label: "VideoAd",
                })
              : NC())
          : NC()
        : (document.getElementById("respawn").style.display = "none");
    },
    upgrade: GC,
    selectSuperpower: function (D) {
      document.getElementById("choose-superpower").style.display = "none";
      var W = new DataView(new ArrayBuffer(2));
      (W.setUint8(0, 6),
        W.setUint8(1, D),
        N.send(W.buffer),
        (pD = D),
        (BD = 0),
        (document.getElementById("superpower-fuel").style.display = "block"),
        window.event && window.event.preventDefault());
    },
    promoComplete: YR,
    setQuality: $R,
    chooseSkin: function () {
      ((document.getElementById("skin-popup").style.display = "block"),
        document.getElementById("homepage").classList.add("blurred"),
        "undefined" != typeof gtag &&
          gtag("event", "SelectSkin", { event_category: "Click" }));
    },
    closeSkinSelector: function () {
      ((document.getElementById("skin-popup").style.display = "none"),
        document.getElementById("homepage").classList.remove("blurred"),
        "undefined" != typeof gtag &&
          gtag("event", "CloseSkinPopup", {
            event_category: "Click",
            playerSkin: uD,
            playerSkinColor: PD,
          }));
    },
    changeSkinColor: js,
    changeSkinTab: Ds,
    sac: oC,
    onGoogleSignIn: function (D) {
      if (!aD) {
        var W = we(D.credential);
        if (!W.email_verified)
          return void wR(
            "Your email for this google account is not verified",
            "",
          );
        ae(D.credential, W);
        try {
          var R,
            f = localStorage.getItem("previousGoogleCredential");
          if (f)
            try {
              R = we(f).sub;
            } catch (D) {}
          (R ||
            ((R = localStorage.getItem("wasLoggedInWithGoogle")) &&
              localStorage.removeItem("wasLoggedInWithGoogle")),
            localStorage.setItem("previousGoogleCredential", Be),
            R &&
              R != W.sub &&
              google.accounts.id.revoke(R, function (D) {
                (console.log("User signed out from previous google account."),
                  D.successful ||
                    console.error(
                      "Google logout error for previous sub: " + D.error,
                    ));
              }));
        } catch (D) {}
      }
    },
    googleSignOut: Le,
    onFacebookLoginStatus: ne,
    logout: he,
    clickFacebookLogin: function () {
      document.getElementById("privacy-policy-checkbox").checked
        ? FB.login(ne, { scope: "email" })
        : wR("You must accept the terms of service and privacy policy", "");
    },
    showMyStats: function () {
      var D = new XMLHttpRequest();
      ((D.onreadystatechange = function () {
        if (4 == D.readyState && 200 == D.status) {
          for (
            var W = D.responseText.split("\n"),
              R = JSON.parse(W[0]),
              f = W[1],
              j =
                "<thead><th>GameMode<th>Start</th><th>Duration</th><th>Level reached/<br/>Rounds played</th><th>Towers destroyed</th><th>Players killed</th><th>Max Map %/<br/>Rounds win%</th><th>Max Score</th><th>Coins earnings</th><th>Kill reason</th></thead><tbody>",
              C = 0;
            C < R.length;
            C++
          ) {
            var e = R[C],
              s =
                4 == e.game_mode
                  ? 100 * e.max_area
                  : 2 == e.game_mode
                    ? 100 * e.max_area
                    : (100 * e.max_area) /
                      (e.map_area
                        ? e.map_area
                        : Math.pow(3 == e.game_mode ? 500 : 800, 2));
            s = _j(s);
            var G = 4 == e.game_mode ? "" : "Disconnect";
            switch (e.kill_reason) {
              case 1:
                G = "Bullet";
                break;
              case 2:
                G = "Wall";
                break;
              case 3:
                G = "Player collision";
                break;
              case 4:
                G = "Victory";
                break;
              case 5:
                G = "Grenade";
            }
            j +=
              "<tr><td>" +
              cs[e.game_mode] +
              "</td><td>" +
              new Date(e.start).toLocaleString() +
              "</td><td>" +
              ((X = (e.end - e.start) / 1e3),
              (N = void 0),
              (d = void 0),
              (i = void 0),
              (N = Math.floor(X / 3600)),
              (d = Math.floor((X - 3600 * N) / 60)),
              (i = Math.floor(X - 3600 * N - 60 * d)),
              N < 10 && (N = "0" + N),
              d < 10 && (d = "0" + d),
              i < 10 && (i = "0" + i),
              N + "h" + d + "m" + i + "s") +
              "</td><td>" +
              e.level +
              "</td><td>" +
              e.dot_kills +
              "</td><td>" +
              e.player_kills +
              "</td><td>" +
              s +
              "</td><td>" +
              Math.round(e.max_score) +
              "</td><td>" +
              Hs(e.game_mode, e.max_score, e.dot_kills, e.player_kills) +
              "</td><td>" +
              G +
              "</td></tr>";
          }
          ((j += "</tbody>"),
            (document.getElementById("my-statistics-table").innerHTML = j),
            (document.getElementById("ms-coins").innerHTML = Math.floor(f)),
            (document.getElementById("ma-coins").innerHTML = Math.floor(f)),
            (document.getElementById("ms-player-name").innerHTML =
              document.getElementById("username").value),
            (document.getElementById("my-statistics").style.display = "block"),
            (document.getElementById("my-stats-button").enabled = !0),
            (document.getElementById("my-stats-button").innerHTML =
              dR("My Statistics")));
        } else 4 == D.readyState && 200 != D.status && D.onerror(D.status);
        var X, N, d, i;
      }),
        (D.onerror = function (D) {
          (Lf(
            new Date().toLocaleTimeString() + " - Error getting stats",
            "error",
          ),
            console.log(D));
        }),
        D.open("POST", I + "/mystats?s=" + R, !0),
        D.send(null),
        (document.getElementById("my-stats-button").enabled = !1),
        (document.getElementById("my-stats-button").innerHTML =
          dR("Loading...")));
    },
    showMyAccount: ls,
    selectTeam: hj,
    buyGear: function (D) {
      var W = new DataView(new ArrayBuffer(3));
      (W.setUint8(0, 11), W.setUint8(1, D), W.setUint8(2, 0), N.send(W.buffer));
    },
    sellGear: function (D) {
      var W = new DataView(new ArrayBuffer(3));
      (W.setUint8(0, 11), W.setUint8(1, D), W.setUint8(2, 1), N.send(W.buffer));
    },
    changeControls: function () {
      (($W = document.getElementById("controls-colorblind").checked),
        (jW = document.getElementById("controls-mwm").checked),
        (CW = jW));
      try {
        (localStorage.setItem("moveWithMouse", jW ? 1 : 0),
          localStorage.setItem("colorBlindMode", $W ? 1 : 0));
      } catch (D) {
        console.log(D);
      }
      if (U > 0)
        for (var D in nW)
          nW[D].texture = J[Xj(nW[D].owner, nW[D].hp, nW[D].maxHP)];
    },
    changeTheme: function () {
      ((eW = document.getElementById("theme-radio2").checked),
        (i.backgroundColor = eW ? 0 : 15923199));
      try {
        localStorage.setItem("darkTheme", eW ? 1 : 0);
      } catch (D) {
        console.log(D);
      }
      if ((OC(), U > 0))
        for (var D in hW) hW[D].usernameText._style.fill = eW ? 16777215 : 0;
      Hf();
    },
    changeChatSettings: function () {
      ((sW = document.getElementById("settings-disablechat").checked),
        (GW = document.getElementById("settings-disableinfolog").checked));
      for (
        var D = document.getElementsByName("settings-chat-size"), W = 0;
        W < D.length;
        W++
      )
        D[W].checked && (XW = D[W].value);
      document.getElementById("chat-history").className = "size" + XW;
      try {
        (localStorage.setItem("chatDisabled", sW ? 1 : 0),
          localStorage.setItem("infologDisabled", GW ? 1 : 0),
          localStorage.setItem("chatSize", XW));
      } catch (D) {
        console.log(D);
      }
    },
    showLoginPopup: re,
    joinTourney: function () {
      if (HW || SD || aD) {
        if (!K) {
          ((K = !0),
            (bW = !0),
            (cW = !0),
            HW && (dC = window.prompt("?", "")),
            (iD = 0));
          for (var D = 0; D <= 4; D++)
            document.getElementById("gamemode-" + D) &&
              (document.getElementById("gamemode-" + D).style.display = "none");
          ((document.getElementById("server-block").style.display = "none"),
            (document.getElementById("play-button").style.display = "none"),
            (document.getElementById("play-spinner").style.display = "block"),
            ZR(),
            zD() && !NW && qs());
        }
      } else wR("Log-in first to participate the tournament", "", re);
    },
    buyPremium: function (D) {
      if (
        (SD &&
          Se(Je) &&
          wR(
            "Warning : buying premium with a school/work google account is not recommended because you will lose access to your account in the future. We recommend using a personal google account instead.",
          ),
        3 == D || 4 == D || 5 == D)
      ) {
        var W = document.getElementById("buy-premium-button");
        ((W.textContent = "Please wait..."), (W.disabled = !0));
        var f = new XMLHttpRequest();
        return (
          (f.onreadystatechange = function () {
            if (4 == f.readyState && 200 == f.status) {
              var W = f.responseText.split("\n"),
                R = W[0],
                j = W[1];
              console.log("Got xsolla token", j);
              var C = { access_token: j, sandbox: -1 !== R.indexOf("sandbox") };
              if (5 == D) {
                let D =
                  "https://" +
                  (-1 !== R.indexOf("sandbox") ? "sandbox-" : "") +
                  "secure.xsolla.com/paystation3/?access_token=" +
                  j;
                var e = document.createElement("div");
                ((e.style.marginTop = "3vh"),
                  (e.innerHTML =
                    'Payment link (valid 24 hours): <div class="button" onclick="document.getElementById(\'xsolla-share-link\').select();        document.execCommand(\'copy\');alert(\'Link copied\');">Copy</div><input id="xsolla-share-link" value="' +
                    D +
                    '" size="85">'));
                let W = document.getElementById("after-buy-message");
                return void W.parentNode.insertBefore(e, W);
              }
              var s = document.createElement("script");
              ((s.type = "text/javascript"),
                (s.async = !0),
                (s.src =
                  "https://static.xsolla.com/embed/paystation/1.0.7/widget.min.js"),
                s.addEventListener(
                  "load",
                  function (D) {
                    (XPayStationWidget.init(C),
                      XPayStationWidget.on("close", function () {
                        window.location.search = "?my-account";
                      }),
                      XPayStationWidget.open());
                  },
                  !1,
                ),
                document.getElementsByTagName("head")[0].appendChild(s));
            } else 4 == f.readyState && 200 != f.status && f.onerror(f.status);
          }),
          (f.onerror = function (D) {
            (console.log(D),
              alert(
                "An error occured during the transation, please try again or contact us",
              ));
          }),
          f.open("GET", I + "/account/xsollaToken?s=" + R, !0),
          void f.send(null)
        );
      }
      var j = xe > 0 ? xe : encodeURIComponent(Je);
      if (1 == D)
        var C = window.open(
          "https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=serial@defly.io&item_name=Premium%20Account%20for%20Defly.io%20%28inside%20EU%29&item_number=" +
            j +
            "&currency_code=EUR&country=GB&lc=US&no_shipping=1&amount=5",
        );
      else
        C = window.open(
          "https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=serial@defly.io&item_name=Premium%20Account%20for%20Defly.io%20%28outside%20EU%29&item_number=" +
            j +
            "&currency_code=USD&country=US&lc=US&no_shipping=1&amount=5",
        );
      var e = setInterval(function () {
        C.closed &&
          (clearInterval(e),
          (document.getElementById("after-buy-message").style.display =
            "block"));
      }, 100);
    },
    updateReservedNickname: function () {
      var D = document.getElementById("reserved-nickname").value,
        W = document.getElementById("reserved-nickname-button");
      ((W.disabled = !0), (W.innerHTML = "Updating..."));
      var f = new XMLHttpRequest();
      ((f.onreadystatechange = function () {
        if (4 == f.readyState && 200 == f.status) {
          ((W.disabled = !1), (W.innerHTML = "Update"));
          var D = f.responseText.split("\n");
          "ERROR" == D[0] && alert(D[1]);
        } else 4 == f.readyState && 200 != f.status && f.onerror(f.status);
      }),
        (f.onerror = function (D) {
          ((W.disabled = !1),
            (W.innerHTML = "Update"),
            wR("Error updating reserved nickname"),
            console.log(D));
        }),
        f.open(
          "POST",
          I + "/account/updateReserved?s=" + R + "&n=" + encodeURIComponent(D),
          !0,
        ),
        f.send(null));
    },
    updateDiscordID: function () {
      var D = document.getElementById("discord-id-button"),
        W = D.innerHTML;
      ((D.disabled = !0), (D.innerHTML = "Authorizing..."));
      let f = Math.min(400, window.innerWidth),
        j = Math.min(800, window.innerHeight),
        C = (screen.availWidth - f) / 2,
        e = (screen.availHeight - j) / 2,
        s = window.open(
          "https://discord.com/api/oauth2/authorize?client_id=473845898728964096&response_type=token&redirect_uri=" +
            encodeURIComponent(window.location.origin) +
            "%2FdiscordOAuth.html&scope=identify+email",
          "_blank",
          "popup=1,width=" + f + ",height=" + j + ",left=" + C + ",top=" + e,
        ),
        G = setInterval(function () {
          try {
            if (s.closed)
              (clearInterval(G), (D.disabled = !1), (D.innerHTML = W));
            else if (s.location.hash) {
              clearInterval(G);
              var f = new URLSearchParams(s.location.hash).get("access_token");
              if ((s.close(), f)) {
                var j = new XMLHttpRequest();
                ((j.onreadystatechange = function () {
                  if (4 == j.readyState && 200 == j.status) {
                    ((D.disabled = !1), (D.innerHTML = W));
                    var R = j.responseText.split("\n");
                    if ("ERROR" == R[0]) alert(R[1]);
                    else {
                      var f = R[1],
                        C = R[2];
                      document.getElementById("discord-id").value = C
                        ? "@" + C
                        : f;
                    }
                  } else
                    4 == j.readyState && 200 != j.status && j.onerror(j.status);
                }),
                  (j.onerror = function (R) {
                    ((D.disabled = !1),
                      (D.innerHTML = W),
                      wR("Error updating discord ID"),
                      console.log(R));
                  }),
                  j.open(
                    "POST",
                    I +
                      "/account/updateDiscordID?s=" +
                      R +
                      "&at=" +
                      encodeURIComponent(f),
                    !0,
                  ),
                  j.send(null));
              } else ((D.disabled = !1), (D.innerHTML = W));
            }
          } catch (D) {}
        }, 100);
    },
    showChatInput: xC,
    toggleChatInput: function () {
      document.getElementById("chat-block").classList.contains("typing")
        ? (document.getElementById("chat-input").blur(),
          document.getElementById("chat-block").classList.remove("typing"))
        : xC();
    },
    voteForMap: function (D) {
      document.getElementById("map-vote").style.display = "none";
      var W = new DataView(new ArrayBuffer(2));
      (W.setUint8(0, 13), W.setUint8(1, Qf[D].id), N.send(W.buffer));
    },
    addStatsFilters: function () {
      ($(".button.filters").hide(),
        $.getScript("tablefilter/tablefilter.js", function () {
          (new TableFilter(
            document.querySelector("#my-statistics-table"),
            { base_path: "./tablefilter/" },
            {
              col_0: "select",
              col_9: "select",
              col_types: [
                "string",
                "date",
                "string",
                "number",
                "number",
                "number",
                { type: "formatted-number", decimal: "." },
                "number",
                "number",
                "string",
              ],
              extensions: [
                { name: "sort" },
                {
                  name: "colOps",
                  id: [
                    "dotkills-sum",
                    "dotkills-mean",
                    "kills-sum",
                    "kills-mean",
                    "maxarea-sum",
                    "maxarea-mean",
                    "maxscore-sum",
                    "maxscore-mean",
                  ],
                  col: [4, 4, 5, 5, 6, 6, 7, 7],
                  operation: [
                    "sum",
                    "mean",
                    "sum",
                    "mean",
                    "sum",
                    "mean",
                    "sum",
                    "mean",
                  ],
                  decimal_precision: [0, 0, 0, 0, 2, 2, 0, 0],
                },
              ],
              status_bar: !0,
              rows_counter: { text: "Games: " },
              alternate_rows: !0,
              btn_reset: !0,
              auto_filter: { delay: 1e3 },
              themes: [{ name: "default" }],
            },
          ).init(),
            $("#ms-sums").show());
        }));
    },
    recreateRenderer: gs,
    select1v1Player: function (D) {
      if (D && D != rW) {
        Wj = D;
        var W = QW[D];
        if (W.challenged) return !1;
        switch (W.status) {
          case 0:
          case 2:
            ((document.getElementById("gm-1v1-confirm-duel-text").innerHTML =
              "Challenge " + lR(W.name) + " ?"),
              (Rj = !0));
            break;
          case 1:
            ((document.getElementById("gm-1v1-confirm-duel-text").innerHTML =
              "Spectate " + lR(W.name) + " ?"),
              (Rj = !1));
        }
        document.getElementById("gm-1v1-confirm-duel").style.visibility =
          "visible";
      } else
        document.getElementById("gm-1v1-confirm-duel").style.visibility =
          "hidden";
      return !1;
    },
    confirmChallenge: function (D) {
      if (Rj) {
        if (D) {
          rf("You challenged " + lR(QW[Wj].name), "bold");
          var W = new DataView(new ArrayBuffer(5));
          (W.setUint8(0, 14),
            W.setInt32(1, Wj),
            N.send(W.buffer),
            (QW[Wj].challenged = !0),
            Uf());
        }
      } else D && uC(Wj);
      ((Wj = 0),
        (document.getElementById("gm-1v1-confirm-duel").style.visibility =
          "hidden"));
    },
    answerChallenge: function (D, W) {
      var R = new DataView(new ArrayBuffer(6));
      (R.setUint8(0, 15),
        R.setInt32(1, D),
        R.setUint8(5, W ? 1 : 0),
        N.send(R.buffer),
        rf(
          "You " +
            (W ? "accepted" : "rejected") +
            " the challenge from " +
            lR(QW[D].name),
          "bold",
        ));
    },
  };
  return Ks;
})();
