
  var vt = {};
  function It(e, t) {
    if (vt[e.textureCacheIds[0] + "-" + t])
      var n = vt[e.textureCacheIds[0] + "-" + t];
    else {
      var i = t,
        a = t;
      (e.width > e.height && (a = (t / e.width) * e.height),
        e.width < e.height && (i = (t / e.height) * e.width));
      var o = wt(i, a);
      o.getContext("2d").drawImage(
        e.baseTexture.source,
        e.orig.x,
        e.orig.y,
        e.orig.width,
        e.orig.height,
        0,
        0,
        i,
        a,
      );
      n = o.toDataURL("image/png");
      vt[e.textureCacheIds[0] + "-" + t] = n;
    }
    var r = document.createElement("img");
    return ((r.src = n), (r.style.position = "absolute"), r);
  }
  function bt(e, t) {
    if (bt[e.textureCacheIds[0] + "-" + t])
      var n = bt[e.textureCacheIds[0] + "-" + t];
    else {
      var i = t,
        a = (t / e.width) * e.height,
        o = wt(i, a);
      o.getContext("2d").drawImage(
        e.baseTexture.source,
        e.orig.x,
        e.orig.y,
        e.orig.width,
        e.orig.height,
        0,
        0,
        i,
        a,
      );
      n = o.toDataURL("image/png");
      bt[e.textureCacheIds[0] + "-" + t] = n;
    }
    var r = document.createElement("img");
    return ((r.src = n), (r.style.position = "absolute"), r);
  }
  var xt = [
    1, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 1.1, 1, 1, 0.9, 0.8, 1, 0.9, 0.8, 1, 0.9,
    1, 1, 0.9, 0.8, 0.8, 0.8, 0.9, 1, 0.9, 1, 0.9, 0.8, 0.9, 0.9, 0.9, 0.9, 0.9,
    0.9, 0.9,
  ];
  function kt(e, t, n) {
    var i = be[e];
    Mt[i] || (i = 1);
    var a = i,
      o = document.createElement("div");
    ((o.style.position = "relative"),
      (o.style.display = "inline-block"),
      (o.style.width = t + "px"),
      (o.style.height = t + "px"));
    (s = V["p" + i + "c"]).height;
    var r = 0.9 * t,
      d = 0.9 * t;
    (s.width > s.height
      ? (r = (d / s.width) * s.height)
      : (d = (r / s.height) * s.width),
      n || ((r *= xt[i]), (d *= xt[i])));
    var l = It(s, Math.max(d, r));
    ((l.style.left = (t * (1 - 0.9)) / 2 + "px"),
      (l.style.top = (t * (1 - 0.9)) / 2 + "px"),
      (l.style.width = Math.floor(d) + "px"),
      (l.style.height = Math.floor(r) + "px"));
    var s,
      h = 278 / s.height,
      c = 312 / s.height,
      g = ((s = V["p" + a + "w"]).height / 427) * r * h * 1.6,
      p = (g / s.height) * s.width,
      u = It(s, g);
    ((u.style.width = Math.floor(p) + "px"),
      (u.style.height = Math.floor(g) + "px"));
    var m = v + I;
    return (
      (u.style.transformOrigin =
        100 * Mt[a].anchor[0] + "% " + 100 * Mt[a].anchor[1] + "%"),
      (u.style.transform = "rotate(" + m + "rad) scaleX(-1)"),
      (u.style.left =
        (t * (1 - 0.9)) / 2 +
        d / 2 -
        (Mt[a].anchor[0] * p + Mt[a].anchor[1] * g) / Math.sqrt(2) / 2 +
        "px"),
      (u.style.top =
        (t * (1 - 0.9)) / 2 +
        r / 2 -
        g * Mt[a].anchor[1] +
        (Math.min(d, r) / 2) * c +
        "px"),
      o.appendChild(u),
      o.appendChild(l),
      o
    );
  }
  var Mt = {
    1: {
      anchor: [59 / 115, 49 / 427],
      handShift: 35 / 427,
      polygon: [0.3, 0.3, 0.3, 0.95, 0.7, 0.95, 0.7, 0.3, 0.3, 0.3],
    },
    2: {
      anchor: [59 / 115, 49 / 427],
      handShift: 340 / 427,
      polygon: [0.3, 0.3, 0.3, 0.95, 0.7, 0.95, 0.7, 0.3, 0.3, 0.3],
    },
    3: {
      anchor: [59 / 115, 49 / 427],
      handShift: 340 / 427,
      polygon: [0.3, 0.3, 0.3, 0.95, 0.7, 0.95, 0.7, 0.3, 0.3, 0.3],
    },
    },
  };
  function Pt(e) {
    var t = be[e];
    Mt[t] || (t = 1);
    var n = t,
      i = new PIXI.Container(),
      a = new PIXI.Sprite(V["p" + t + "c"]),
      o = a.texture.height / 312;
    ((a.height = (312 / 278) * ie * 2 * o),
      (a.width = (a.height / a.texture.height) * a.texture.width),
      a.anchor.set(0.5, 0.5),
      i.addChild(a),
      (i.base = a));
    var r = new PIXI.Text(Ie[e] ? Ie[e] : "", {
      fontFamily: "Nunito",
      fontWeight: "bold",
      fontSize: Math.round(
        Math.min(window.innerHeight, window.innerWidth) / 30,
      ),
      fill: 4473924,
      align: "center",
    });
    (r.anchor.set(0.5),
      r.scale.set(1 / H.scale.x),
      _.addChild(r),
      (i.usernameText = r));
    var d = new PIXI.Sprite(V["p" + n + "w"]),
      l = d.texture.height / 427;
    ((d.height = l * ie * 2 * 1.6),
      (d.width = (d.height / d.texture.height) * d.texture.width),
      (i.weapon = d),
      (i.weaponScale = 1 / o));
    var s = new PIXI.Container();
    if (
      (s.pivot.set(Mt[n].anchor[0], Mt[n].anchor[1]),
      s.addChild(d),
      K.addChild(s),
      (i.weaponContainer = s),
      (i.weaponId = n),
      St(i),
      (i.sx = 0),
      (i.sy = 0),
      (i.name = name),
      (i.playerId = e),
      (Fe[e] = i),
      Y.addChild(i),
      (i.attacking = !1),
      (i.boosting = !1),
      (i.moving = !1),
      (i.ghosts = []),
      (i.lastGhostTurn = 0),
      (i.foodEaten = 0),
      (i.score = 0),
      (i.kills = 0),
      (i.lastKillTime = 0),
      (i.killCountInARow = 0),
      (i.weaponDamage = Yi[be[e]]),
      (i.fuel = E ? 0 : 100),
      (i.gameStart = new Date().getTime()),
      (i.weaponState = 0),
      (i.weaponRotation = v),
      (i.targetRotation = 0),
      (i.oldPosition = new PIXI.Point()),
      e == We &&
        (i.weaponContainer.filters = [
          new PIXI.filters.GlowFilter(
            (10 / 1024) * window.innerHeight,
            0,
            0,
            2913791,
            0.5,
          ),
        ]),
      !(R instanceof PIXI.CanvasRenderer))
    ) {
      var h = new PIXI.mesh.NineSlicePlane(
        V.box9filled,
        (1 * V.box9filled.width) / 8,
        V.box9filled.height / 2,
        (7 * V.box9filled.width) / 8,
        V.box9filled.height / 2,
      );
      ((h.tint = 16717089),
        (h.alpha = 0.5),
        (h.height = 0.3 * ie),
        (h.width = (h.height / h.texture.height) * h.texture.width),
        e === We && zt && (h.width *= 1.5),
        z.addChild(h));
      var c = new PIXI.Graphics();
      (c.beginFill(),
        c.drawRect(0, 0, h.width, h.height),
        c.endFill(),
        h.addChild(c),
        (h.mask = c),
        (c.width = 1 * c.parent.width));
      var g = new PIXI.mesh.NineSlicePlane(
        V.box9,
        (1 * V.box9.width) / 8,
        V.box9.height / 2,
        (7 * V.box9.width) / 8,
        V.box9.height / 2,
      );
      ((g.tint = 16717089),
        (g.height = h.height),
        (g.width = h.width),
        z.addChild(g),
        (i.bar = h),
        (i.barFrame = g),
        (i.barMask = c));
    }
    return (
      (i.health = zi[be[e]]),
      (i.maxHealth = zi[be[e]]),
      e === We &&
        zt &&
        ((zt = !1), (i.maxHealth *= 2), (i.health = i.maxHealth)),
      i
    );
  }
  function St(e) {
    e.debugPoly && e.weaponContainer.removeChild(e.debugPoly);
    var t = new PIXI.Graphics();
    t.lineStyle(0.01, 16711680);
    for (var n = [], i = Mt[e.weaponId].polygon, a = 0; a < i.length / 2; a++)
      (n.push(i[2 * a + 0] * e.weapon.width),
        n.push(i[2 * a + 1] * e.weapon.height));
    (t.drawPolygon(n),
      t.closePath(),
      (e.debugPoly = t),
      (t.visible = !1),
      e.weaponContainer.addChild(t));
  }
  function Et(e) {
    var t = 3;
    if (e.foodEaten < 5e3) {
      var n = e.foodEaten / 5e3;
      if (
        ((t =
          1 * Math.pow(1 - n, 3) +
          9 * Math.pow(1 - n, 2) * n +
          9 * Math.pow(n, 2) * (1 - n) +
          3 * Math.pow(n, 3)),
        B > 0)
      ) {
        var i = 2 / B;
        t = 1 + Math.floor((t - 1) / i) * i;
      }
    }
    (e.scale.set(t),
      e.bar && e.bar.scale.set(t),
      e.barFrame && e.barFrame.scale.set(t),
      e.weaponContainer.scale.set(t),
      s && 0 == e.weaponState && (e.weaponContainer.scale.x *= -1),
      St(e),
      e.weaponContainer.pivot.set(
        (Mt[e.weaponId].anchor[0] * e.weaponContainer.width) /
          e.weaponContainer.scale.x,
        (Mt[e.weaponId].anchor[1] * e.weaponContainer.height) /
          e.weaponContainer.scale.y,
      ),
      (e.playerId != _e && e.playerId != We) || fn(void 0, !0));
  }
  function Ct(e, t) {
    var n = new PIXI.Sprite(V["pet-" + e]);
    ((n.petId = e),
      (n.width = 1.8 * ie),
      (n.height = (n.width * n.texture.height) / n.texture.width),
      n.anchor.set(0.5),
      -1 != [3, 4, 5, 8].indexOf(e) ? K.addChildAt(n, 0) : q.addChildAt(n, 0));
    var i = Math.random() * Math.PI * 2;
    ((n.x = Fe[t].x + Math.cos(i) * ie * 18),
      (n.y = Fe[t].y + Math.sin(i) * ie * 18),
      (n.rotation = i + Math.PI),
      (n.targetOnPlayer = Math.random() * Math.PI * 2),
      (n.targetOnPlayerDirection = Math.random() < 0.5 ? -1 : 1),
      (Fe[t].pet = n));
  }
  function Bt() {
    var e = new PIXI.Sprite(V.chest),
      t = At(4 * ie);
    (e.position.set(t.x, t.y),
      (e.width = 3 * ie),
      (e.height = (e.width / e.texture.width) * e.texture.height),
      e.anchor.set(0.5),
      F.addChild(e),
      (e.foodValue = 100),
      ve.push(e));
  }
  function Tt(e) {
    var t = ve[e];
    F.removeChild(t);
    var n = t.foodValue;
    (Xt(t.x, t.y, n), ve.splice(e, 1));
  }
  function Xt(e, t, n) {
    for (var i = []; n > 0; ) {
      if (n > 100) {
        var a = 50;
        (o = new PIXI.Sprite(V.coins_b)).width = 0.8;
      } else if (n > 50) {
        a = 25;
        (o = new PIXI.Sprite(V.coins_m)).width = 0.4 * 1.5;
      } else {
        var o;
        a = Math.min(n, 5);
        (o = new PIXI.Sprite(V.coins_s)).width = 0.4;
      }
      ((o.isDeathFood = !0),
        (o.foodValue = a),
        (n -= o.foodValue),
        o.position.set(e, t),
        (o.height = o.width),
        o.anchor.set(0.5),
        N.addChild(o));
      var r = Math.random() * Math.PI * 2,
        d = ie + Math.random() * ie * 2;
      (anime({
        targets: o,
        x: [e, Math.max(0, Math.min(ae, e + Math.cos(r) * d))],
        y: [t, Math.max(0, Math.min(oe, t + Math.sin(r) * d))],
        easing: "easeOutCubic",
        duration: 500,
        complete: (function (e) {
          return function () {
            (we.push(e), te.add(e, e));
          };
        })(o),
      }),
        i.push(o));
    }
    return i;
  }
  function At(e) {
    for (var t = 0; t < 100; ) {
      var n = Math.random() * ae,
        i = Math.random() * oe;
      if (n >= ie && i >= ie && n <= ae - ie && i <= oe - ie) {
        for (
          var a = !0,
            o = Math.ceil(e / ne.gridSize),
            r = ne.getAllInRange(new PIXI.Point(n, i), o, o),
            d = 0;
          d < r.length;
          d++
        ) {
          var l = r[d];
          if (l)
            if (
              Math.sqrt(Math.pow(n - l.x, 2) + Math.pow(i - l.y, 2)) +
                l.width / 2 <
              e
            ) {
              a = !1;
              break;
            }
        }
        if (a)
          return {
            x: n,
            y: i,
          };
      }
      t++;
    }
    return {
      x: n,
      y: i,
    };
  }
  var Lt,
    Rt,
    Ht,
    Dt = [],
    Ot = [

    ];
  function Gt() {
    if (Math.random() < 0.1) {
      var e = Math.floor(Math.random() * Ot.length);
      return Ot[e];
    }
    e = Math.floor(Math.random() * Dt.length);
    return Dt[e];
  }
  var Nt = 0,
    Ft = !1,
    Wt = [];
  function _t(e, t, n, i, a) {
    for (var o = Array.isArray(n) ? n.length : 1, r = 0; r < t; r++) {
      var d = 1 == o ? n : n[Math.floor(Math.random() * o)],
        l = new PIXI.Sprite(V[d]);
      ((l.width = i),
        (l.height = (l.width / l.texture.width) * l.texture.height),
        l.position.set(
          a + Math.random() * (ae - l.width - 2 * a),
          a + Math.random() * (oe - l.height - 2 * a),
        ),
        e.addChild(l));
    }
  }
  var zt = !1;
  function Kt(e) {
    for (var t = anime.running.length - 1; t >= 0; t--)
      try {
        anime.running[t].pause();
      } catch (e) {
        console.error(e);
      }
    (D.removeChildren(),
      O.removeChildren(),
      G.removeChildren(),
      q.removeChildren(),
      N.removeChildren(),
      F.removeChildren(),
      W.removeChildren(),
      K.removeChildren(),
      _.removeChildren(),
      z.removeChildren(),
      Y.removeChildren(),
      U.removeChildren(),
      void 0,
      (Wn = []),
      (Fe = []),
      (we = []),
      (ve = []),
      (Wt = []),
      (ke = 0),
      (We = 0),
      (_e = 0),
      (ae = 50),
      (oe = 50),
      (ie = 0.3),
      (de = ((re = 12) / 16) * 9));
    var n = li(Wi),
      i = 50;
    (16 == Oe || 18 == Oe
      ? ((ae = oe = [10, 50, 50, 60, 70, 80, 90, 100, 100][n]),
        (i = [10, 50, 50, 60, 70, 80, 90, 100, 100][n]))
      : 15 == Oe
        ? ((ae = oe =
            [10, 50, 50, 50, 50, 60, 60, 70, 70, 80, 80, 90, 90, 100, 100][n]),
          (i = [10, 50, 50, 50, 50, 60, 60, 70, 70, 80, 80, 90, 90, 100, 100][
            n
          ]))
        : Oe >= 11
          ? ((ae = oe = [10, 50, 50, 60, 70, 80, 90, 100][n]),
            (i = [10, 50, 50, 60, 70, 80, 90, 100][n]))
          : (5 == n ? (ae = oe = 100) : n >= 3 && (ae = oe = 80),
            5 == n ? (i = 100) : n >= 3 && (i = 80)),
      void 0 === ae && console.error("invalid map width", ae, Oe, n),
      15 == Oe
        ? ((T = [0, 0.6, 0.6, 0.6, 0.7, 0.7, 0.8, 0.8, 0.9, 0.9, 1, 1, 1, 1, 1][
            n
          ]),
          (X = [
            0, 0.8, 0.8, 0.8, 0.9, 0.9, 1, 1, 1.1, 1.1, 1.2, 1.2, 1.2, 1.2, 1.2,
          ][n]))
        : 14 == Oe
          ? ((T = [0, 0.6, 0.6, 0.7, 0.7, 0.8, 0.9, 1][n]),
            (X = [0, 0.8, 0.8, 0.9, 0.9, 1, 1.1, 1.2][n]))
          : (1 == Oe
              ? (1 == n && ((T = 0.7), (X = 0.9)),
                2 == n && ((T = 0.8), (X = 1)))
              : -1 != [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].indexOf(Oe) &&
                (1 == n && ((T = 0.6), (X = 0.8)),
                2 == n && ((T = 0.7), (X = 0.9))),
            n >= 3 &&
              (Oe >= 7
                ? (3 == n && ((T = 0.8), (X = 1)),
                  4 == n && ((T = 0.9), (X = 1.1)),
                  n >= 5 && ((T = 1), (X = 1.2)))
                : ((T = 1), (X = 1.2)))),
      (4 == Oe || 6 == Oe || Oe >= 7) && (m = !1),
      5 == Oe && (m = n >= 3),
      (Ci = 1),
      (Bi = 0),
      (Ti = 0),
      ci && ci.clear(),
      gi && (gi.clear(), (gi.visible = !0)),
      pi && pi.clear(),
      ui && (ui.clear(), (ui.visible = !0)));
    var a = li(Wi),
      o = new PIXI.Graphics();
    if (
      (o.beginFill(16046768),
      o.drawRect(0, 0, ae, oe),
      D.addChild(o),
      15 == Oe || (16 == Oe && 8 == a))
    ) {
      var r = 3 * Ge;
      switch (
        (2 == a ? (r = 0.4 * ae) : 9 == a && (r = 0.2 * ae),
        4 != a &&
          11 != a &&
          ((Ht = new PIXI.extras.TilingSprite(V["04g"])).position.set(r, r),
          (Ht.width = ae - 2 * r),
          (Ht.height = oe - 2 * r),
          Ht.tileScale.set(
            ((1 / Ht.width / 8) * 300 * ae) / 50,
            ((1 / Ht.height / 8) * 300 * ae) / 50,
          ),
          D.addChild(Ht)),
        a)
      ) {
        case 1:
          (_t(G, 100, "rocks", 1.5 * ie, r),
            _t(q, 20, ["palms2-1", "palms2-2"], 12 * ie, r));
          break;
        case 2:
          (_t(G, 200, "shells", 1.5 * ie, 0),
            _t(q, 10, ["palms2-1", "palms2-2"], 12 * ie, 0),
            _t(q, 10, ["palms2-1", "palms2-2"], 12 * ie, r));
          break;
        case 3:
          (_t(q, 17, ["palms2-1", "palms2-2"], 12 * ie, r),
            _t(G, 17, "stonehead", 6 * ie, r));
          break;
        case 4:
          (((s = new PIXI.Sprite(V["large-ship"])).width = 20 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(r, oe - r - s.height),
            G.addChild(s),
            _t(G, 29, "crabs", 3 * ie, 0),
            _t(G, 29, "debris", 5 * ie, 0),
            _t(G, 179, ["bush-1", "bush-2"], 4 * ie, 0));
          break;
        case 5:
          (_t(q, 188, ["palms2-1", "palms2-2"], 12 * ie, r),
            (s = new PIXI.Sprite(V.temple)).anchor.set(0.5),
            (s.width = 25 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(ae / 2, oe / 2),
            G.addChild(s),
            _t(G, 375, ["bush-1", "bush-2"], 4 * ie, 0),
            _t(G, 23, ["ruins-1", "ruins-2", "ruins-3"], 10 * ie, 0));
          break;
        case 6:
          ((s = new PIXI.Sprite(V.volcano)).anchor.set(0.42, 0.4),
            (s.width = 40 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(ae / 2, oe / 2),
            G.addChild(s),
            _t(G, 34, "vsplash", 10 * ie, 0),
            _t(G, 134, ["bush-1", "bush-2"], 4 * ie, 0),
            _t(q, 17, ["palms2-1", "palms2-2"], 12 * ie, r),
            _t(q, 67, ["palms3-1", "palms3-2"], 12 * ie, r));
          break;
        case 7:
          (_t(q, 14, ["palms2-1", "palms2-2"], 12 * ie, r),
            _t(G, 70, "rocks", 1.5 * ie, r),
            _t(G, 140, ["bush-1", "bush-2"], 4 * ie, 0));
          for (t = 1; t < 28; t++) {
            var d = Math.random() < 0.5 ? "1" : "2";
            ((h = new PIXI.Sprite(V["house" + d + "-b"])).anchor.set(0.5),
              (h.width = ie * (1 == d ? 12 : 15)),
              (h.height = (h.width / h.texture.width) * h.texture.height),
              h.position.set(
                r + Math.random() * (ae - h.width - 2 * r),
                r + Math.random() * (oe - h.height - 2 * r),
              ),
              G.addChild(h),
              (c = new PIXI.Sprite(V["house" + d + "-t"])).anchor.set(0.5),
              (c.width = h.width),
              (c.height = h.height),
              c.position.set(h.x, h.y),
              q.addChild(c),
              Wt.push(c));
          }
          break;
        case 8:
          (_t(G, 140, "rocks", 1.5 * ie, r),
            16 == Oe || 18 == Oe
              ? (_t(G, 200, ["bush-1", "bush-2"], 4 * ie, 0),
                _t(q, 60, ["palms-1", "palms-2"], 12 * ie, r))
              : _t(q, 28, ["palms2-1", "palms2-2"], 12 * ie, r));
          break;
        case 9:
          (_t(G, 320, "shells", 1.5 * ie, 0),
            _t(q, 16, ["palms2-1", "palms2-2"], 12 * ie, 0),
            _t(q, 16, ["palms2-1", "palms2-2"], 12 * ie, r));
          break;
        case 10:
          (_t(q, 27, ["palms2-1", "palms2-2"], 12 * ie, r),
            _t(G, 27, "stonehead", 6 * ie, r));
          break;
        case 11:
          (((s = new PIXI.Sprite(V["large-ship"])).width = 20 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(ae - r - s.width, r, oe - r - s.height),
            G.addChild(s),
            _t(G, 51, "crabs", 3 * ie, 0),
            _t(G, 51, "debris", 5 * ie, 0),
            _t(G, 128, ["bush-1", "bush-2"], 4 * ie, 0));
          break;
        case 12:
          (_t(q, 280, ["palms2-1", "palms2-2"], 12 * ie, r),
            (s = new PIXI.Sprite(V.temple)).anchor.set(0.5),
            (s.width = 25 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(ae / 2, oe / 2),
            G.addChild(s),
            _t(G, 562, ["bush-1", "bush-2"], 4 * ie, 0),
            _t(G, 34, ["ruins-1", "ruins-2", "ruins-3"], 10 * ie, 0));
          break;
        case 13:
          ((s = new PIXI.Sprite(V.volcano)).anchor.set(0.42, 0.4),
            (s.width = 40 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(ae / 2, oe / 2),
            G.addChild(s),
            _t(G, 55, "vsplash", 10 * ie, 0),
            _t(G, 222, ["bush-1", "bush-2"], 4 * ie, 0),
            _t(q, 28, ["palms2-1", "palms2-2"], 12 * ie, r),
            _t(q, 111, ["palms3-1", "palms3-2"], 12 * ie, r));
          break;
        case 14:
          (_t(q, 20, ["palms2-1", "palms2-2"], 12 * ie, r),
            _t(G, 100, "rocks", 1.5 * ie, r),
            _t(G, 200, ["bush-1", "bush-2"], 4 * ie, 0));
          for (t = 1; t < 40; t++) {
            d = Math.random() < 0.5 ? "1" : "2";
            ((h = new PIXI.Sprite(V["house" + d + "-b"])).anchor.set(0.5),
              (h.width = ie * (1 == d ? 12 : 15)),
              (h.height = (h.width / h.texture.width) * h.texture.height),
              h.position.set(
                r + Math.random() * (ae - h.width - 2 * r),
                r + Math.random() * (oe - h.height - 2 * r),
              ),
              G.addChild(h),
              (c = new PIXI.Sprite(V["house" + d + "-t"])).anchor.set(0.5),
              (c.width = h.width),
              (c.height = h.height),
              c.position.set(h.x, h.y),
              q.addChild(c),
              Wt.push(c));
          }
      }
    } else {
      r = 3 * Ge;
      if (
        (2 == a && (r = 0.4 * ae),
        4 != a &&
          ((Ht = new PIXI.extras.TilingSprite(V["04g"])).position.set(r, r),
          (Ht.width = ae - 2 * r),
          (Ht.height = oe - 2 * r),
          Ht.tileScale.set(
            ((1 / Ht.width / 8) * 300 * ae) / 50,
            ((1 / Ht.height / 8) * 300 * ae) / 50,
          ),
          D.addChild(Ht)),
        1 == a)
      )
        for (t = 1; t < 100; t++) {
          (((s = new PIXI.Sprite(V.rocks)).width = 1.5 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              r + Math.random() * (ae - s.width - 2 * r),
              r + Math.random() * (oe - s.height - 2 * r),
            ),
            G.addChild(s));
        }
      if (2 == a)
        for (t = 1; t < 200; t++) {
          (((s = new PIXI.Sprite(V.shells)).width = 1.5 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
      if (2 == a) {
        for (t = 1; t < 10; t++) {
          (((s = new PIXI.Sprite(
            V["palms2-" + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 12 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            q.addChild(s));
        }
        for (t = 1; t < 10; t++) {
          (((s = new PIXI.Sprite(
            V["palms2-" + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 12 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              r + Math.random() * (ae - s.width - 2 * r),
              r + Math.random() * (oe - s.height - 2 * r),
            ),
            q.addChild(s));
        }
      } else if (4 != a && 6 != a && 7 != a)
        for (t = 1; t < (5 == a ? 250 : 20); t++) {
          var l = 1 == a ? "palms2-" : "palms-";
          (((s = new PIXI.Sprite(
            V[l + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 12 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              r + Math.random() * (ae - s.width - 2 * r),
              r + Math.random() * (oe - s.height - 2 * r),
            ),
            q.addChild(s));
        }
      if (3 == a)
        for (t = 1; t < 20; t++) {
          (((s = new PIXI.Sprite(V.stonehead)).width = 6 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              r + Math.random() * (ae - s.width - 2 * r),
              r + Math.random() * (oe - s.height - 2 * r),
            ),
            G.addChild(s));
        }
      if (4 == a) {
        (((s = new PIXI.Sprite(V["large-ship"])).width = 20 * ie),
          (s.height = (s.width / s.texture.width) * s.texture.height),
          s.position.set(r, oe - r - s.height),
          G.addChild(s));
        for (t = 1; t < 40; t++) {
          (((s = new PIXI.Sprite(V.crabs)).width = 3 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
        for (t = 1; t < 40; t++) {
          (((s = new PIXI.Sprite(V.debris)).width = 5 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
        for (t = 1; t < 100; t++) {
          (((s = new PIXI.Sprite(
            V["bush-" + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 4 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
      }
      if (5 == a) {
        ((s = new PIXI.Sprite(V.temple)).anchor.set(0.5),
          (s.width = 25 * ie),
          (s.height = (s.width / s.texture.width) * s.texture.height),
          s.position.set(ae / 2, oe / 2),
          G.addChild(s));
        for (t = 1; t < 500; t++) {
          (((s = new PIXI.Sprite(
            V["bush-" + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 4 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
        for (t = 1; t < 30; t++) {
          (((s = new PIXI.Sprite(
            V["ruins-" + Math.ceil(3 * Math.random())],
          )).width = 10 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
      }
      if (6 == a) {
        ((s = new PIXI.Sprite(V.volcano)).anchor.set(0.42, 0.4),
          (s.width = 40 * ie),
          (s.height = (s.width / s.texture.width) * s.texture.height),
          s.position.set(ae / 2, oe / 2),
          G.addChild(s));
        for (t = 1; t < 50; t++) {
          (((s = new PIXI.Sprite(V.vsplash)).width = 10 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
        for (t = 1; t < 200; t++) {
          (((s = new PIXI.Sprite(
            V["bush-" + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 4 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
        for (t = 1; t < 25; t++) {
          l = "palms-";
          (((s = new PIXI.Sprite(
            V[l + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 12 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              r + Math.random() * (ae - s.width - 2 * r),
              r + Math.random() * (oe - s.height - 2 * r),
            ),
            q.addChild(s));
        }
        for (t = 1; t < 100; t++) {
          l = "palms3-";
          (((s = new PIXI.Sprite(
            V[l + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 12 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              r + Math.random() * (ae - s.width - 2 * r),
              r + Math.random() * (oe - s.height - 2 * r),
            ),
            q.addChild(s));
        }
      }
      if (7 == a) {
        for (t = 1; t < 100; t++) {
          (((s = new PIXI.Sprite(V.rocks)).width = 1.5 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              r + Math.random() * (ae - s.width - 2 * r),
              r + Math.random() * (oe - s.height - 2 * r),
            ),
            G.addChild(s));
        }
        for (t = 1; t < 200; t++) {
          (((s = new PIXI.Sprite(
            V["bush-" + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 4 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              Math.random() * (ae - s.width),
              Math.random() * (oe - s.height),
            ),
            G.addChild(s));
        }
        for (t = 1; t < 100; t++) {
          var s;
          l = "palms-";
          (((s = new PIXI.Sprite(
            V[l + (Math.random() < 0.5 ? "1" : "2")],
          )).width = 12 * ie),
            (s.height = (s.width / s.texture.width) * s.texture.height),
            s.position.set(
              r + Math.random() * (ae - s.width - 2 * r),
              r + Math.random() * (oe - s.height - 2 * r),
            ),
            q.addChild(s));
        }
        for (t = 1; t < 40; t++) {
          var h, c;
          d = Math.random() < 0.5 ? "1" : "2";
          ((h = new PIXI.Sprite(V["house" + d + "-b"])).anchor.set(0.5),
            (h.width = ie * (1 == d ? 12 : 15)),
            (h.height = (h.width / h.texture.width) * h.texture.height),
            h.position.set(
              r + Math.random() * (ae - h.width - 2 * r),
              r + Math.random() * (oe - h.height - 2 * r),
            ),
            G.addChild(h),
            (c = new PIXI.Sprite(V["house" + d + "-t"])).anchor.set(0.5),
            (c.width = h.width),
            (c.height = h.height),
            c.position.set(h.x, h.y),
            q.addChild(c),
            Wt.push(c));
        }
      }
    }
    try {
      H.setTransform();
      var g = new PIXI.Graphics();
      (g.beginFill(1289136),
        g.drawRect(-Ne, -Ne, ae + 2 * Ne, oe + 2 * Ne),
        D.addChildAt(g, 0),
        H.position.set(Ne, Ne));
      var p = PIXI.RenderTexture.create(
        H.width,
        H.height,
        PIXI.settings.SCALE_MODE,
        256 / (ae + 2 * Ne),
      );
      (R.render(H, p), (V.minimap = p), D.removeChild(g), H.setTransform());
    } catch (e) {}
    ((te = new Sn(ae, oe, 1)),
      (ne = new Sn(ae, oe, 1)),
      (Ie[We] = L),
      (be[We] = j));
    var u = 100,
      y = 34;
    if (16 == Oe || 18 == Oe)
      ((u = [0, 100, 150, 200, 250, 300, 350, 400, 400][n]),
        (y = [0, 50, 67, 84, 100, 117, 134, 134, 134][n]));
    else if (15 == Oe)
      ((u = [
        0, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 400,
      ][n]),
        (y = [0, 34, 42, 50, 59, 67, 75, 84, 92, 100, 109, 117, 125, 134, 134][
          n
        ]));
    else
      switch (n) {
        case 2:
          ((u = 150), (y = 50));
          break;
        case 3:
          ((u = 200), (y = 67));
          break;
        case 4:
          ((u = 250), (y = 84));
          break;
        case 5:
          ((u = 300), (y = 100));
          break;
        case 6:
          ((u = 350), (y = 117));
          break;
        case 7:
          ((u = 400), (y = 134));
      }
    Nt = i;
    for (t = 1; t < i; t++) {
      ((Ie[t] = Gt()), (be[t] = ha(n)), Pt(t));
      var f = At(10 * ie);
      if (
        ((Fe[t].x = f.x),
        (Fe[t].y = f.y),
        ne.add(Fe[t], Fe[t].position),
        A
          ? (Fe[t].foodEaten = Math.floor(5e3 / i))
          : ((Fe[t].score = Math.floor(6e3 * Math.random()) + 100),
            (Fe[t].foodEaten = Fe[t].score / 5)),
        (Fe[t].moving = !0),
        Et(Fe[t]),
        (Fe[t].health = u),
        (Fe[t].maxHealth = u),
        (Fe[t].weaponDamage = y),
        Oe >= 13 && n >= aa[0])
      ) {
        if (15 == Oe) var w = [0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        else w = [0, 0, 1, 2, 3, 5, 8, 10, 10];
        Math.random() < w[n] / 100 && Ct(Math.ceil(9 * Math.random()), t);
      }
    }
    var v,
      I,
      b,
      x = 0,
      k = 0,
      M = -1 != [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].indexOf(Oe) ? 0 : 0.1;
    if (15 == Oe)
      ((x = [
        0, 0, 0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.175, 0.2, 0.225, 0.25,
        0.275, 0.3, 0.3,
      ][n]),
        (M = [
          0, 0, 0.05, 0.05, 0.1, 0.1, 0.2, 0.2, 0.3, 0.3, 0.4, 0.4, 0.5, 0.5,
          0.5,
        ][n]),
        (k = [
          0, 0, 0, 0.01, 0.01, 0.01, 0.02, 0.02, 0.02, 0.03, 0.03, 0.04, 0.04,
          0.05, 0.05,
        ][n]));
    else if (14 == Oe)
      ((x = [0, 0, 0.0333, 0.0666, 0.1, 0.1333, 0.1666, 0.2][n]),
        (M = [0, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3][n]),
        (k = [0, 0, 0, 0, 0, 0.01, 0.03, 0.05][n]));
    else if (Oe >= 11)
      ((x = [0, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.3][n]),
        (M = [0, 0, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.5][n]),
        (k = [0, 0, 0, 0, 0, 0.05, 0.05, 0.05, 0.05][n]));
    else
      switch (n) {
        case 5:
          ((x = -1 != [6, 7, 8, 9, 10].indexOf(Oe) ? 0.3 : 0.4),
            (M = -1 != [6, 7, 8, 9, 10].indexOf(Oe) ? 0.4 : 0.5),
            (k = 0.05));
          break;
        case 4:
          ((x = -1 != [6, 7, 8, 9, 10].indexOf(Oe) ? 0.2 : 0.3),
            (M = -1 != [6, 7, 8, 9, 10].indexOf(Oe) ? 0.3 : 0.4));
          break;
        case 3:
          ((x = -1 != [6, 7, 8, 9, 10].indexOf(Oe) ? 0.1 : 0.2),
            (M = -1 != [6, 7, 8, 9, 10].indexOf(Oe) ? 0.2 : 0.3));
          break;
        case 2:
          ((x = -1 != [6, 7, 8, 9, 10].indexOf(Oe) ? 0.05 : 0.1),
            (M = -1 != [2, 3, 4].indexOf(Oe) ? 0.1 : 0.2));
      }
    for (t = 1; t <= i * x; t++) Fe[t].level = 1;
    for (t = 1; t <= i * k; t++) Fe[t].level = 2;
    for (t = 1; t <= i * M; t++) Fe[t].canCharge = !0;
    if ((Pt(We), A && (Fe[We].foodEaten = 0), Et(Fe[We]), (Ft = e), e))
      ((Fe[We].x = -1e3), (Fe[We].y = -1e3), (Fe[We].dead = !0));
    else {
      anime({
        targets: Fe[We].usernameText,
        delay: 5e3,
        duration: 1e3,
        alpha: 0,
        easing: "linear",
      });
      f = At(20 * ie);
      ((Fe[We].x = f.x),
        (Fe[We].y = f.y),
        ne.add(Fe[We], Fe[We].position),
        Oe >= 13 &&
          void 0 !== J &&
          J > 0 &&
          (sa[J] ? Ct(J, We) : console.error("Player pet is invalid", J)));
    }
    ((_e = 0),
      clearInterval(Lt),
      clearTimeout(Rt),
      e &&
        (Rt = setTimeout(function () {
          Kt(!0);
        }, 6e4)));
    for (t = 0; t < 400; t++)
      ((v = 5),
        (I = void 0),
        void 0,
        (I = new PIXI.Sprite(V.coins_s)),
        (b = At(2 * ie)),
        I.position.set(b.x, b.y),
        (I.width = 0.4),
        (I.height = 0.4),
        I.anchor.set(0.5),
        N.addChild(I),
        (I.foodValue = v || 5),
        we.push(I),
        te.add(I, I));
    for (t = 0; t < ((16 != Oe && 18 != Oe) || 8 != a ? 10 : 20); t++) Bt();
    if (
      ((ue = e),
      fn(),
      MainLoop.start(),
      (pe = !0),
      (R.view.style.display = "block"),
      e ||
        ((document.getElementById("play-button").style.display =
          "inline-block"),
        (document.getElementById("play-spinner").style.display = "none"),
        (document.getElementById("homepage").style.display = "none"),
        jt(),
        "undefined" != typeof PokiSDK &&
          PokiSDK.destroyAd(document.getElementById("banner-on-homepage"))),
      et && !e && n <= 2)
    ) {
      var P = Math.min(0.4 * window.innerWidth, 0.3 * window.innerHeight),
        S = new PIXI.Sprite(V.hint1),
        E = new PIXI.Sprite(V.hint2);
      ((S.width = S.height = E.width = E.height = P),
        S.position.set(
          (window.innerWidth - 2 * P) / 3,
          0.98 * window.innerHeight - P,
        ),
        E.position.set((2 * (window.innerWidth - 2 * P)) / 3 + P, S.y),
        U.addChild(S),
        U.addChild(E),
        anime({
          targets: [S, E],
          alpha: 0,
          delay: 1 == n ? 5e3 : 3e3,
          duration: 1e3,
          easing: "linear",
          complete: function () {
            (U.removeChild(S), U.removeChild(E));
          },
        }));
    }
    (document.activeElement && document.activeElement.blur(), R.view.focus());
  }
  var Yt,
    qt,
    Ut,
    Vt = 0;
  function jt() {
    for (var e = [], t = 0; t < Fe.length; t++) {
      var n = Fe[t];
      if (!n.dead) {
        for (var i = 0; i < e.length && e[i].foodEaten > n.foodEaten; ) i++;
        e.splice(i, 0, n);
      }
    }
    ((Vt = e.length), (dn.text = Vt));
  }
  function Jt(e) {
    if (pe && ((me = e.clientX), (ye = e.clientY), Fe[We])) {
      var t = Math.atan2(
        ye - window.innerHeight / 2,
        me - window.innerWidth / 2,
      );
      ((Fe[We].targetRotation = t),
        (Math.sqrt(
          Math.pow(ye - window.innerHeight / 2, 2) +
            Math.pow(me - window.innerWidth / 2, 2),
        ) /
          H.scale.x) *
          H.transform.scale.x <
        window.innerHeight / 18
          ? (Fe[We].moving = !1)
          : (Fe[We].moving = !0));
    }
  }
  function Qt(e) {
    if (pe) {
      var t = new Date().getTime(),
        n = Math.min(
          1 * Je,
          Math.min(window.innerHeight, window.innerWidth) / 5,
        );
      if ("touchend" === e.type || "touchcancel" === e.type)
        for (var i = 0; i < e.changedTouches.length; i++) {
          var a = e.changedTouches[i];
          if (Yt && Yt.identifier == a.identifier) {
            if (((Fe[We].moving = !1), (Z.visible = !1), ($.visible = !1), P)) {
              if (!Ut)
                (o = Math.sqrt(
                  Math.pow(a.clientX - Yt.clientX, 2) +
                    Math.pow(a.clientY - Yt.clientY, 2),
                )) <
                  0.2 * n && Hn(Fe[We]);
            } else E && ((Fe[We].charging = !1), Hn(Fe[We]));
            Yt = null;
          } else
            Ut &&
              Ut.identifier == a.identifier &&
              (P && E && ((Fe[We].charging = !1), Hn(Fe[We])), (Ut = null));
        }
      else if ("touchstart" === e.type)
        for (i = 0; i < e.changedTouches.length; i++) {
          a = e.changedTouches[i];
          ((({
            clientX: a.clientX,
            clientY: a.clientY,
            identifier: a.identifier,
          }).time = t),
            Yt
              ? ((Ut = {
                  clientX: a.clientX,
                  clientY: a.clientY,
                  identifier: a.identifier,
                }),
                P && (E ? (Fe[We].charging = !0) : Hn(Fe[We])))
              : ((Yt = {
                  clientX: a.clientX,
                  clientY: a.clientY,
                  identifier: a.identifier,
                }),
                (Z.width = n),
                (Z.height = n),
                (Z.x = Yt.clientX),
                (Z.y = Yt.clientY),
                ($.width = n / 2),
                ($.height = n / 2),
                ($.x = Yt.clientX),
                ($.y = Yt.clientY),
                (Z.visible = !0),
                ($.visible = !0),
                P || (E ? (Fe[We].charging = !0) : Hn(Fe[We]))));
        }
      else if ("touchmove" === e.type)
        for (i = 0; i < e.changedTouches.length; i++) {
          var o;
          a = e.changedTouches[i];
          if (Yt && a.identifier == Yt.identifier && Fe[We])
            if (
              ((qt = {
                clientX: a.clientX,
                clientY: a.clientY,
                identifier: a.identifier,
              }),
              ($.x = qt.clientX),
              ($.y = qt.clientY),
              (o = Math.sqrt(
                Math.pow(qt.clientX - Yt.clientX, 2) +
                  Math.pow(qt.clientY - Yt.clientY, 2),
              )) >=
                0.2 * n)
            ) {
              var r = Math.atan2(
                qt.clientY - Yt.clientY,
                qt.clientX - Yt.clientX,
              );
              ((Fe[We].targetRotation = r),
                (Fe[We].moving = !0),
                o >= 0.4 * n &&
                  (($.x = Z.x + Math.cos(r) * n * 0.4),
                  ($.y = Z.y + Math.sin(r) * n * 0.4),
                  (Yt.clientX =
                    a.clientX + Math.cos(r + Math.PI) * Math.min(o, n)),
                  (Yt.clientY =
                    a.clientY + Math.sin(r + Math.PI) * Math.min(o, n)),
                  (Z.x = Yt.clientX),
                  (Z.y = Yt.clientY)));
            }
        }
      e.preventDefault();
    }
  }
  function Zt(e) {
    pe &&
      (0 == e.button ? (E ? (Fe[We].charging = !0) : Hn(Fe[We])) : e.button,
      e.preventDefault());
  }
  function $t(e) {
    pe &&
      (0 == e.button ? E && ((Fe[We].charging = !1), Hn(Fe[We])) : e.button);
  }
  var en,
    tn,
    nn,
    an,
    on,
    rn,
    dn,
    ln,
    sn,
    hn,
    cn,
    gn = [!1, !1, !1, !1];
  function pn() {
    if (gn[0] || gn[1] || gn[2] || gn[3]) {
      var e = 0,
        t = 0;
      (gn[0] ? (t -= 1) : gn[1] && (t += 1),
        gn[2] ? (e -= 1) : gn[3] && (e += 1));
      var n = Math.atan2(t, e);
      (Fe[We].moving && Fe[We].rotation == n) ||
        ((Fe[We].moving = !0), (Fe[We].targetRotation = n));
    } else Fe[We].moving = !1;
  }
  function un(e) {
    if (pe) {
      var t = void 0 !== e.code;
      if ((t && "KeyW" == e.code) || (!t && 87 == e.keyCode) || 38 == e.keyCode)
        ((gn[0] = !0), pn());
      else if (
        (t && "KeyS" == e.code) ||
        (!t && 83 == e.keyCode) ||
        40 == e.keyCode
      )
        ((gn[1] = !0), pn());
      else if (
        (t && "KeyA" == e.code) ||
        (!t && 65 == e.keyCode) ||
        37 == e.keyCode
      )
        ((gn[2] = !0), pn());
      else if (
        (t && "KeyD" == e.code) ||
        (!t && 68 == e.keyCode) ||
        39 == e.keyCode
      )
        ((gn[3] = !0), pn());
      else if ((t && "Space" == e.code) || (!t && 32 == e.keyCode))
        E ? (Fe[We].charging = !0) : Hn(Fe[We]);
      else if (
        !(
          9 == e.keyCode ||
          (e.keyCode >= 65 && e.keyCode <= 90) ||
          60 == e.keyCode
        )
      )
        return;
    }
  }
  function mn(e) {
    if (pe) {
      var t = void 0 !== e.code;
      if ((t && "KeyW" == e.code) || (!t && 87 == e.keyCode) || 38 == e.keyCode)
        ((gn[0] = !1), pn());
      else if (
        (t && "KeyS" == e.code) ||
        (!t && 83 == e.keyCode) ||
        40 == e.keyCode
      )
        ((gn[1] = !1), pn());
      else if (
        (t && "KeyA" == e.code) ||
        (!t && 65 == e.keyCode) ||
        37 == e.keyCode
      )
        ((gn[2] = !1), pn());
      else if (
        (t && "KeyD" == e.code) ||
        (!t && 68 == e.keyCode) ||
        39 == e.keyCode
      )
        ((gn[3] = !1), pn());
      else if ((t && "Space" == e.code) || (!t && 32 == e.keyCode))
        E && ((Fe[We].charging = !1), Hn(Fe[We]));
      else {
      }
      0;
    }
  }
  function yn(e) {}
  function fn(e, t) {
    (t || R.resize(window.innerWidth, window.innerHeight),
      (le = re),
      (se = de),
      window.innerHeight > window.innerWidth && ((le = de), (se = re)));
    var n = window.innerWidth / window.innerHeight;
    le < se * n ? (se = le / n) : (le = se * n);
    var i = Fe[_e] || Fe[We];
    if (i) {
      ((le *= 0.2 * (i.scale.x - 1) + 1), (se *= 0.2 * (i.scale.y - 1) + 1));
      var a = i.x - le / 2,
        o = i.y - se / 2,
        r = window.innerWidth / le,
        d = window.innerHeight / se;
      H.setTransform(-a * r, -o * d, r, d, 0, 0, 0, 0, 0);
    }
    O.removeChildren();
    for (
      var l = Ge,
        s = Math.floor(window.innerWidth / l / r) + 2,
        h = Math.floor(window.innerHeight / l / d) + 2,
        c = 0;
      c <= s;
      c++
    ) {
      (((g = new PIXI.Sprite(V.gridpixel)).width = 1 / r),
        (g.height = h * l),
        (g.x = c * l),
        (g.y = 0),
        O.addChild(g));
    }
    for (c = 0; c <= h; c++) {
      var g;
      (((g = new PIXI.Sprite(V.gridpixel)).width = s * l),
        (g.height = 1 / d),
        (g.x = 0),
        (g.y = c * l),
        O.addChild(g));
    }
    for (c = 0; c < _.children.length; c++)
      (_.children[c] != ee && _.children[c].scale.set(1 / H.scale.x),
        _.children[c].style &&
          (_.children[c].style.fontSize = Math.round(
            Math.min(window.innerHeight, window.innerWidth) / 30,
          )));
    if (!t && Fe[We]) {
      (en && U.removeChild(en),
        ((en = new PIXI.Sprite(V.minimap)).width =
          0.25 * Math.min(window.innerWidth, window.innerHeight)),
        (en.height = en.width),
        en.anchor.set(1, 0),
        en.position.set(
          window.innerWidth -
            0.01 * Math.min(window.innerWidth, window.innerHeight),
          0.01 * Math.min(window.innerWidth, window.innerHeight),
        ),
        U.addChild(en));
      var p = Ne / (ae + 2 * Ne),
        u = (en.width * (1 - 2 * p)) / ae,
        m = new PIXI.Graphics();
      (m.beginFill(16777215, 1),
        m.drawRect(0, 0, en.width, en.height),
        m.endFill(),
        m.position.set(en.x - en.width, en.y),
        ui && U.removeChild(ui));
      var y = new PIXI.Graphics();
      ((ui = y),
        y.scale.set(u, u),
        y.position.set(en.x - en.width + en.width * p, en.y + en.height * p),
        (ui.mask = m),
        U.addChild(ui),
        pi && U.removeChild(pi),
        ((y = new PIXI.Graphics()).alpha = 0.6),
        (pi = y),
        y.position.set(en.x - en.width + en.width * p, en.y + en.height * p),
        y.scale.set(u, u),
        (pi.mask = m),
        U.addChild(pi),
        tn && U.removeChild(tn),
        (tn = new PIXI.Sprite(V.circle)).anchor.set(0.5),
        (tn.width = tn.height = 0.025 * en.width),
        tn.position.set(en.x - en.width / 2, en.y + en.height / 2),
        U.addChild(tn),
        Ii(ki, Si),
        bi(Mi, Ei),
        nn && U.removeChild(nn),
        (nn = new PIXI.Container()),
        ((an = new PIXI.Sprite(V["icon-fog-1"])).width = an.height =
          0.1 * en.height * (et ? 1.25 : 1)),
        nn.addChild(an),
        (on = new PIXI.Text("0:15", {
          fontFamily: "Nunito",
          fontWeight: "bold",
          fontSize: 0.8 * an.height,
          fill: 16777215,
          align: "center",
        })).position.set(an.x + 1.2 * an.width, an.y),
        nn.addChild(on),
        ((rn = new PIXI.Sprite(V["icon-player"])).width = rn.height =
          an.height),
        rn.position.set(on.x + on.width + an.width * (et ? 0.5 : 1), on.y),
        nn.addChild(rn),
        (dn = new PIXI.Text("100", {
          fontFamily: "Nunito",
          fontWeight: "bold",
          fontSize: 0.8 * an.height,
          fill: 16777215,
          align: "center",
        })).position.set(rn.x + 1.2 * rn.width, rn.y),
        nn.addChild(dn),
        ((ln = new PIXI.Sprite(V["icon-kill"])).width = ln.height = an.height),
        ln.position.set(dn.x + dn.width + an.width * (et ? 0.25 : 1), dn.y),
        nn.addChild(ln),
        (sn = new PIXI.Text("99", {
          fontFamily: "Nunito",
          fontWeight: "bold",
          fontSize: 0.8 * an.height,
          fill: 16777215,
          align: "center",
        })).position.set(ln.x + 1.2 * ln.width, ln.y),
        nn.addChild(sn),
        nn.position.set(en.x - en.width, en.y + 1.025 * en.height),
        U.addChild(nn),
        (an.texture = V[0 == Ci ? "icon-fog-1" : "icon-fog-2"]),
        (on.text = "0:" + (Bi > 9 ? Math.ceil(Bi) : "0" + Math.ceil(Bi))),
        (dn.text = Vt),
        (sn.text = Fe[We].kills),
        hn && U.removeChild(hn),
        ((hn = new PIXI.Sprite(V.coins_m)).width = hn.height = 0.2 * en.height),
        hn.position.set(0.01 * window.innerWidth, 0.01 * window.innerHeight),
        U.addChild(hn),
        cn && U.removeChild(cn),
        (cn = new PIXI.Text("0", {
          fontFamily: "Nunito",
          fontWeight: "bold",
          fontSize: 0.8 * hn.height,
          fill: 16777215,
          align: "center",
        })).anchor.set(0.5),
        cn.position.set(
          hn.x + 1.2 * hn.width + cn.width / 2,
          hn.y + cn.height / 2,
        ),
        U.addChild(cn),
        (nn.visible = !ue),
        (en.visible = !ue),
        (tn.visible = !ue),
        (pi.visible = !ue),
        (ui.visible = !ue),
        (hn.visible = !ue),
        (cn.visible = !ue),
        void 0 !== V && (ya(!0), ma()));
    }
    (Da(), wn());
  }
  function wn() {
    window.innerWidth > window.innerHeight
      ? (document.body.classList.add("landscape"),
        document.body.classList.remove("portrait"))
      : (document.body.classList.remove("landscape"),
        document.body.classList.add("portrait"));
  }
  var vn,
    In,
    bn = 0,
    xn = 0;
  function kn(e, t, n, i) {
    var a = new Date().getTime();
    (a - bn < 1e3
      ? (xn++,
        vn.restart(),
        (vn.animations[0].animatable.target.text = "Size UP +" + xn))
      : ((vn = Mn("Size UP +1", 16777215, !0, !0)), (xn = 1)),
      (bn = a));
  }
  function Mn(e, t, n, i) {
    var a = new PIXI.Text(e, {
      fontFamily: "Nunito",
      fontWeight: "bold",
      fontSize: Math.round(
        Math.min(window.innerHeight, window.innerWidth) / 20,
      ),
      fill: t || 56576,
      align: "center",
    });
    (a.anchor.set(0.5),
      a.position.set(
        window.innerWidth / 2,
        window.innerHeight * (i ? 0.4 : 0.2),
      ),
      U.addChild(a));
    var o = anime({
      targets: a,
      easing: "linear",
      alpha: [1, 0],
      y: window.innerHeight * (i ? 0.3 : 0.1),
      duration: 2e3,
      complete: function () {
        U.removeChild(a);
      },
    });
    return (
      n &&
        anime({
          targets: a.scale,
          x: [0.5, 1],
          y: [0.5, 1],
          easing: "easeOutBack",
          duration: 500,
        }),
      o
    );
  }
  function Pn() {}
  function Sn(e, t, n) {
    this.gridSize = n;
    var i = Math.ceil((e + 1) / n),
      a = Math.ceil((t + 1) / n);
    this.grid = [];
    for (var o = 0; o < i; o++) {
      this.grid[o] = [];
      for (var r = 0; r < a; r++) this.grid[o][r] = [];
    }
  }
  function En(e, t, n, i, a) {
    var o = (n.x - e.x) * (t.x - e.x) + (n.y - e.y) * (t.y - e.y),
      r = e.dst(t);
    o /= r * r;
    var d = new PIXI.Point();
    if (o < 0) d.set(e.x, e.y);
    else if (o > 1) d.set(t.x, t.y);
    else {
      var l = new PIXI.Point(t.x, t.y).sub(e);
      (d.set(e.x, e.y), d.add(l.scl(o)));
    }
    return (r = d.dst(n)) < i
      ? (a.set(d.x, d.y), a.sub(n).nor(), i - r)
      : 1 / 0;
  }
  function Cn(e, t, n) {
    for (
      var i = e.x,
        a = e.y,
        o = t.x,
        r = t.y,
        d = n.length,
        l = n[d - 1].x,
        s = n[d - 1].y,
        h = 0;
      h < d;
      h++
    ) {
      var c = n[h].x,
        g = n[h].y,
        p = (g - s) * (o - i) - (c - l) * (r - a);
      if (0 != p) {
        var u = a - s,
          m = i - l,
          y = ((c - l) * u - (g - s) * m) / p;
        if (y >= 0 && y <= 1) {
          var f = ((o - i) * u - (r - a) * m) / p;
          if (f >= 0 && f <= 1) return !0;
        }
      }
      ((l = c), (s = g));
    }
    return !1;
  }
  function Bn(e, t) {
    for (var n = e - t; n < -Math.PI; ) n += 2 * Math.PI;
    for (; n > Math.PI; ) n -= 2 * Math.PI;
    return n;
  }
  function Tn(e, t, n, i) {
    var a = new PIXI.Sprite(V.dead);
    ((a.width = i.width),
      (a.height = (i.width / a.texture.width) * a.texture.height),
      (a.x = e),
      (a.y = t),
      (a.rotation = n),
      a.anchor.set(0.5),
      W.addChild(a),
      anime({
        targets: a,
        alpha: [1, 0],
        easing: "easeInQuint",
        duration: 5e3,
        complete: function () {
          W.removeChild(a);
        },
      }));
  }
  function Xn(e) {
    for (
      var t = null,
        n = Number.MAX_VALUE,
        i = Math.ceil(re / ne.gridSize),
        a = ne.getAllInRange(e, i, i),
        o = 0;
      o < a.length;
      o++
    )
      if (a[o] != e && !a[o].dead) {
        var r = a[o],
          d = Math.pow(e.x - r.x, 2) + Math.pow(e.y - r.y, 2);
        d < n && ((n = d), (t = r));
      }
    return t;
  }
  function An(e, t) {
    for (
      var n = void 0,
        i = Number.MAX_VALUE,
        a = te.getAllInRange(e, t, t),
        o = a.length - 1;
      o >= 0;
      o--
    ) {
      var r = e.position.dst2(a[o].position);
      r < i && ((i = r), (n = a[o]));
    }
    return n;
  }
  function Ln(e) {
    if (e.position.dst2(ki) <= Si * Si) return !0;
    var t = new PIXI.Point(
        Math.cos(e.targetRotation),
        Math.sin(e.targetRotation),
      ).add(e.position),
      n = (function (e, t, n, i) {
        var a = t.x - e.x,
          o = t.y - e.y,
          r = n.x - e.x,
          d = n.y - e.y,
          l = a * a + o * o,
          s = (a * r + o * d) / l,
          h = s * s - (r * r + d * d - i * i) / l;
        if (!(h < 0)) {
          var c = Math.sqrt(h),
            g = -s + c,
            p = -s - c,
            u = new PIXI.Point(e.x - a * g, e.y - o * g);
          if (0 == h) return u;
          var m = new PIXI.Point(e.x - a * p, e.y - o * p);
          return e.dst2(u) < t.dst2(m) ? u : m;
        }
      })(e.position, t, ki, Si);
    return (
      !!n &&
      Math.abs(Bn(Math.atan2(n.y - e.y, n.x - e.x), e.targetRotation)) <
        Math.PI / 4
    );
  }
  function Rn(e) {
    if (e.playerId != We || !ue) {
      if (
        (e.oldPosition.set(e.position.x, e.position.y),
        void 0 !== e.knockingTime &&
          ke - e.knockingTime > w &&
          (delete e.knockingTime, delete e.knockingDir),
        void 0 !== e.knockingTime)
      )
        ((e.x += (1 / 60) * p * e.scale.x * Math.cos(e.knockingDir)),
          (e.y += (1 / 60) * p * e.scale.x * Math.sin(e.knockingDir)));
      else if (e.attacking && E) {
        if (
          e.fuel / 100 > 0.2 &&
          (u - e.attackTurnsLeft) / u <= e.fuel / 100 &&
          ((e.x += (1 / 60) * k * Math.cos(e.rotation)),
          (e.y += (1 / 60) * k * Math.sin(e.rotation)),
          ke - e.lastGhostTurn >= 2)
        ) {
          var t = new PIXI.Sprite(e.base.texture);
          ((t.width = e.base.width * e.scale.x),
            (t.height = e.base.height * e.scale.y),
            (t.x = e.x),
            (t.y = e.y),
            (t.rotation = e.rotation),
            t.anchor.set(e.base.anchor.x, e.base.anchor.y),
            (t.tint = e.base.tint),
            W.addChild(t),
            e.ghosts.push(t),
            (t.alpha = 0.5),
            (e.lastGhostTurn = ke),
            (t.turn = ke));
        }
      } else if (e.attacking && x && e.fuel >= M)
        ((e.x += (1 / 60) * k * Math.cos(e.rotation)),
          (e.y += (1 / 60) * k * Math.sin(e.rotation)));
      else if (!e.attacking && e.moving) {
        var n = !x && e.boosting && e.fuel > 1 ? 1.5 : 1;
        ((e.x += (1 / 60) * h * n * Math.cos(e.rotation)),
          (e.y += (1 / 60) * h * n * Math.sin(e.rotation)));
      }
      if (
        (e.x < ie && (e.x = ie),
        e.y < ie && (e.y = ie),
        e.x >= ae - ie && (e.x = ae - ie),
        e.y >= oe - ie && (e.y = oe - ie),
        E && !e.attacking && e.charging && (e.fuel = Math.min(100, e.fuel + C)),
        e.attacking)
      )
        if ((e.attackTurnsLeft--, e.attackTurnsLeft < 0))
          ((e.attacking = !1),
            (e.recoveringAttack = !1),
            (e.weaponState = 1 == e.weaponState ? 0 : 1),
            s && (e.weaponContainer.scale.x *= -1),
            E ? (e.fuel = 0) : x && e.fuel >= M && (e.fuel -= M));
        else {
          l
            ? (e.weaponRotation += e.weaponState ? b : -b)
            : ((e.weaponRotation += e.attackTurnsLeft < u / 2 ? b : -b),
              (e.recoveringAttack = f && e.attackTurnsLeft < u / 2));
          var i = Fe[_e] || Fe[We];
          if (i == e || e.position.dst2(i) < re * re) {
            for (var a = [], o = e.weaponContainer, r = 0; r < 1; r++) {
              var d = new PIXI.Sprite(e.weapon.texture);
              ((d.width = ie),
                (d.height = (d.width / d.texture.width) * d.texture.height),
                (d.width = e.weaponContainer.width),
                (d.height = e.weaponContainer.height),
                d.anchor.set(
                  e.weaponContainer.pivot.x,
                  e.weaponContainer.pivot.y,
                ),
                (d.rotation = e.rotation + e.weaponRotation + I),
                (d.alpha = 0.2));
              e.weaponContainer.height;
              (0,
                d.position.set(
                  o.x + 0 * Math.cos(e.rotation + e.weaponRotation - I),
                  o.y + 0 * Math.sin(e.rotation + e.weaponRotation - I),
                ),
                z.addChild(d),
                a.push(d));
            }
            anime({
              targets: a,
              easing: "linear",
              duration: 200,
              alpha: 0,
              complete: function () {
                for (var e = 0; e < a.length; e++) z.removeChild(a[e]);
              },
            });
          }
        }
      if (
        !e.attacking &&
        void 0 !== e.targetRotation &&
        e.rotation != e.targetRotation
      ) {
        var m = Bn(e.targetRotation, e.rotation);
        e.rotation += g > 0 ? m * g : Math.max(-c, Math.min(c, m));
      }
      (!e.attacking && e.attackPending && Hn(e),
        ne.update(e, e.oldPosition, e.position));
    }
  }
  function Hn(e) {
    var t =
      void 0 !== e.targetRotation &&
      Math.abs(Bn(e.targetRotation, e.rotation)) > c;
    if (e.attacking || t) e.attackPending = !0;
    else if (
      ((e.attacking = !0),
      (e.attackTurnsLeft = u),
      delete e.attackPending,
      ze && e.playerId === We)
    )
      try {
        navigator.vibrate(10 + (e.fuel / 100) * 15);
      } catch (e) {}
  }
  function Dn(e) {
    var t = e.position.dst2(ki) > Si * Si;
    ((e.isInFog = t),
      t
        ? e.lastFogEntry
          ? ke - e.lastFogEntry > 180 &&
            ((e.lastFogEntry = ke),
            (e.health -= 0.1 * e.maxHealth),
            e.barMask &&
              (e.barMask.width =
                (e.health / e.maxHealth) * e.barMask.parent.width),
            e.health > 0 && Nn(e))
          : (e.lastFogEntry = ke)
        : (e.lastFogEntry = 0));
  }
  function On() {
    try {
      In && !In.completed && In.pause();
    } catch (e) {
      console.error(e);
    }
    var e = !1;
    In = anime({
      targets: cn.scale,
      x: [1, 1.3, 1],
      y: [1, 1.3, 1],
      easing: "linear",
      duration: 200,
      update: function (t) {
        !e &&
          t.progress >= 50 &&
          ((e = !0),
          (cn.text = Fe[We].foodEaten),
          cn.position.set(
            hn.x + 1.2 * hn.width + cn.width / cn.scale.x / 2,
            hn.y + cn.height / cn.scale.y / 2,
          ));
      },
    });
  }
  function Gn(e) {
    for (
      var t = Fe[_e] || Fe[We],
        n = Math.pow(2 * ie * e.scale.x, 2),
        i = te.getAllInRange(e, 1, 1),
        a = i.length - 1;
      a >= 0;
      a--
    ) {
      var o = i[a];
      if (Math.pow(e.x - o.x, 2) + Math.pow(e.y - o.y, 2) < n) {
        var r = (function (e, t) {
          return function () {
            (N.removeChild(e),
              (t.foodEaten += e.foodValue),
              (t.score += e.foodValue),
              E || (t.fuel = Math.min(100, t.fuel + 10)),
              t.playerId == We && On());
            var n = t.scale.x;
            (Et(t), t.playerId == We && B > 0 && n != t.scale.x && kn());
          };
        })(o, e);
        (o.position.dst2(t) < re * re
          ? anime({
              targets: o,
              x: [o.x, e.x + Math.cos(e.rotation) * ie * e.scale.x],
              y: [o.y, e.y + Math.sin(e.rotation) * ie * e.scale.x],
              duration: 100,
              easing: "linear",
              complete: r,
            })
          : setTimeout(r, 100),
          we.splice(we.indexOf(o), 1),
          te.remove(o, o),
          o.isDeathFood || 0);
      }
    }
  }
  function Nn(e) {
    ((e.base.tint = 16711680),
      anime({
        targets: e.base,
        duration: 500,
        easing: "easeInQuad",
        update: function (t) {
          var n = (255 * t.progress) / 100;
          e.base.tint = (255 << 16) + (n << 8) + n;
        },
        complete: function () {
          e.base.tint = 16777215;
        },
      }));
  }
  function Fn(e, t) {
    var n = Fe[_e] || Fe[We];
    if (Math.pow(e - n.x, 2) + Math.pow(t - n.y, 2) < re * re)
      for (var i = 0; i < 15; i++) {
        !(function () {
          var n = new PIXI.Sprite(V.spark),
            i = Math.random() * Math.PI * 2;
          ((n.width = 1 * ie),
            (n.height = (n.width / n.texture.width) * n.texture.height),
            (n.rotation = i),
            n.position.set(e, t),
            n.anchor.set(0.5),
            (n.tint = 16777215),
            Y.addChild(n),
            anime({
              targets: n,
              easing: "easeOutQuad",
              x: e + Math.cos(i) * ie,
              y: t + Math.sin(i) * ie,
              alpha: {
                value: 0,
                easing: "easeInQuad",
              },
              duration: 400,
              complete: function () {
                Y.removeChild(n);
              },
            }));
        })();
      }
  }
  ((Sn.prototype.add = function (e, t) {
    this.grid[Math.floor(t.x / this.gridSize)][
      Math.floor(t.y / this.gridSize)
    ].push(e);
  }),
    (Sn.prototype.remove = function (e, t) {
      var n =
          this.grid[Math.floor(t.x / this.gridSize)][
            Math.floor(t.y / this.gridSize)
          ],
        i = n.indexOf(e);
      i >= 0 && n.splice(i, 1);
    }),
    (Sn.prototype.update = function (e, t, n) {
      var i = Math.floor(t.x / this.gridSize),
        a = Math.floor(t.y / this.gridSize),
        o = Math.floor(n.x / this.gridSize),
        r = Math.floor(n.y / this.gridSize);
      if (i != o || a != r) {
        var d = this.grid[i][a],
          l = d.indexOf(e);
        (l >= 0 && d.splice(l, 1), this.grid[o][r].push(e));
      }
    }),
    (Sn.prototype.getAllInRange = function (e, t, n) {
      for (
        var i = new Set(),
          a = Math.floor(e.x / this.gridSize),
          o = Math.floor(e.y / this.gridSize),
          r = -t;
        r <= t;
        r++
      )
        for (var d = -n; d <= n; d++)
          a + r >= 0 &&
            a + r < this.grid.length &&
            o + d >= 0 &&
            o + d < this.grid[0].length &&
            this.grid[a + r][o + d].forEach(function (e) {
              i.add(e);
            });
      var l = [];
      return (
        i.forEach(function (e) {
          l.push(e);
        }),
        l
      );
    }),
    (PIXI.ObservablePoint.prototype.dst = function (e) {
      var t = e.x - this.x,
        n = e.y - this.y;
      return Math.sqrt(t * t + n * n);
    }),
    (PIXI.ObservablePoint.prototype.dst2 = function (e) {
      var t = e.x - this.x,
        n = e.y - this.y;
      return t * t + n * n;
    }),
    (PIXI.ObservablePoint.prototype.sub = function (e) {
      return ((this.x -= e.x), (this.y -= e.y), this);
    }),
    (PIXI.ObservablePoint.prototype.add = function (e) {
      return ((this.x += e.x), (this.y += e.y), this);
    }),
    (PIXI.ObservablePoint.prototype.scl = function (e) {
      return ((this.x *= e), (this.y *= e), this);
    }),
    (PIXI.ObservablePoint.prototype.len = function (e) {
      return Math.sqrt(this.x * this.x + this.y * this.y);
    }),
    (PIXI.ObservablePoint.prototype.len2 = function (e) {
      return this.x * this.x + this.y * this.y;
    }),
    (PIXI.ObservablePoint.prototype.nor = function () {
      var e = this.len2();
      return 0 == e || 1 == e ? this : this.scl(1 / Math.sqrt(e));
    }),
    (PIXI.ObservablePoint.prototype.cpy = function () {
      return new PIXI.Point(this.x, this.y);
    }),
    (PIXI.ObservablePoint.prototype.rotate90 = function (e) {
      var t = this.x;
      return (
        e >= 0
          ? ((this.x = -this.y), (this.y = t))
          : ((this.x = this.y), (y = -t)),
        this
      );
    }),
    (PIXI.ObservablePoint.prototype.dot = function (e) {
      return this.x * e.x + this.y * e.y;
    }),
    (PIXI.Point.prototype.dst = PIXI.ObservablePoint.prototype.dst),
    (PIXI.Point.prototype.dst2 = PIXI.ObservablePoint.prototype.dst2),
    (PIXI.Point.prototype.sub = PIXI.ObservablePoint.prototype.sub),
    (PIXI.Point.prototype.add = PIXI.ObservablePoint.prototype.add),
    (PIXI.Point.prototype.scl = PIXI.ObservablePoint.prototype.scl),
    (PIXI.Point.prototype.len = PIXI.ObservablePoint.prototype.len),
    (PIXI.Point.prototype.len2 = PIXI.ObservablePoint.prototype.len2),
    (PIXI.Point.prototype.nor = PIXI.ObservablePoint.prototype.nor),
    (PIXI.Point.prototype.cpy = PIXI.ObservablePoint.prototype.cpy),
    (PIXI.Point.prototype.rotate90 = PIXI.ObservablePoint.prototype.rotate90),
    (PIXI.Point.prototype.dot = PIXI.ObservablePoint.prototype.dot));
  var Wn = [];
  function _n() {
    !(function () {
      if (!(window.cordova && ke < 90) && ke % 8 == 0)
        for (var e = new Date().getTime(), t = 0; t < Fe.length; t++)
          if (t != We && !Fe[t].dead) {
            var n = Fe[t],
              i = null;
            if (
              ((!n.lastBoostActing || e - n.lastBoostActing > 3e3) &&
                ((n.lastBoostActing = e),
                (n.attackDistance = Math.random() * (X - T) + T)),
              2 == n.level && !ue && ke > 600)
            )
              n.targetRotation = Math.atan2(Fe[We].y - n.y, Fe[We].x - n.x);
            else if (1 == n.level && ke > 600)
              (i = Xn(n)) &&
                (n.targetRotation = Math.atan2(i.y - n.y, i.x - n.x));
            else if (n.position.dst2(ki) <= Si * Si) {
              var a = An(n, 4);
              if (a)
                (n.targetFood !== a &&
                  (n.targetRotation =
                    Math.atan2(a.y - n.y, a.x - n.x) +
                    (Math.random() * Math.PI) / 8 -
                    Math.PI / 16),
                  (n.targetFood = a));
              else if (Math.random() < 0.1 || !Ln(n))
                do {
                  n.targetRotation = Math.random() * Math.PI * 2;
                } while (!Ln(n));
              else
                (n.x <= 2 * ie && Math.cos(n.targetRotation) < 0) ||
                (n.y <= 2 * ie && Math.sin(n.targetRotation) < 0) ||
                (n.x >= ae - 2 * ie && Math.cos(n.targetRotation) > 0) ||
                (n.y >= oe - 2 * ie && Math.sin(n.targetRotation) > 0)
                  ? (n.targetRotation = Math.random() * Math.PI * 2)
                  : (n.targetRotation +=
                      (Math.random() * Math.PI) / 8 - Math.PI / 16);
            } else
              do {
                n.targetRotation = Math.random() * Math.PI * 2;
              } while (!Ln(n));
            if (
              (n.canCharge &&
                (n.charging && n.fuel >= 80 && Math.random() < 0.1
                  ? ((n.charging = !1), Hn(n))
                  : !n.charging && Math.random() < 0.1 && (n.charging = !0)),
              !n.attacking)
            ) {
              if ((i || (i = Xn(n)), !i)) continue;
              (i.playerId != We || !ue) &&
                i.position.dst(n.position) <
                  n.attackDistance *
                    (i.width / 2 +
                      n.width / 2 +
                      n.weaponContainer.height * (1 - 27 / 205)) &&
                ((n.charging = !1), Hn(n));
            }
          }
    })();
    (new Date().getTime(),
      new PIXI.Point(),
      new PIXI.Point(),
      new PIXI.Point());
    for (var e = {}, t = !1, n = 0; n < Fe.length; n++) {
      (B = Fe[n]).ghosts.length > 20 &&
        ke - B.ghosts[0].turn > 40 &&
        (W.removeChild(B.ghosts[0]), B.ghosts.splice(0, 1));
      for (var i = 0; i < B.ghosts.length; i++) {
        var a = B.ghosts[i];
        a.alpha = (1 - (ke - a.turn) / 40) / 2;
      }
      if (!e[n] && !B.dead && (Rn(B), !ue || n != We))
        if ((Gn(B), Dn(B), B.health <= 0))
          ((e[n] = !0),
            Tn(B.x, B.y, B.rotation, B),
            Xt(
              B.x,
              B.y,
              A ? B.foodEaten : Math.max(5, Math.floor(B.score / 40)),
            ));
        else {
          var o = B.weaponContainer,
            r = Math.min(B.width, B.height);
          (o.position.set(
            B.x +
              ((Math.cos(B.rotation + B.weaponRotation) * r) / 2) *
                B.weaponScale,
            B.y +
              ((Math.sin(B.rotation + B.weaponRotation) * r) / 2) *
                B.weaponScale,
          ),
            (o.rotation = B.rotation + B.weaponRotation + I),
            (B.visible || B.weaponContainer.filters) &&
              (B.visible
                ? B.fuel < 15
                  ? (B.weaponContainer.filters = null)
                  : (B.weaponContainer.filters ||
                      (B.weaponContainer.filters = [
                        new PIXI.filters.GlowFilter(
                          (10 / 1024) * window.innerHeight,
                          0,
                          0,
                          2913791,
                          0.5,
                        ),
                      ]),
                    B.fuel < 100
                      ? (B.weaponContainer.filters[0].outerStrength =
                          (20 * B.fuel) / 100)
                      : (B.weaponContainer.filters[0].outerStrength =
                          12 + 8 * Math.random()))
                : (B.weaponContainer.filters = null)));
          var d = Mt[B.weaponId].polygon;
          if ((o.updateTransform(), !B.realPoly)) {
            B.realPoly = [];
            for (i = 0; i < d.length / 2; i++) B.realPoly[i] = new PIXI.Point();
          }
          var l = B.weapon.width,
            p = B.weapon.height;
          for (i = 0; i < d.length / 2; i++) {
            var y = B.realPoly[i];
            (y.set(d[2 * i + 0] * l, d[2 * i + 1] * p),
              o.localTransform.apply(y, y));
          }
        }
    }
    for (var n in ((function (e) {
      for (var t = new PIXI.Point(), n = 0; n < Fe.length; n++)
        if (!e[n] && !Fe[n].dead) {
          var i = Fe[n];
          if ((!ue || n != We) && i.attacking && !i.recoveringAttack) {
            for (
              var a = i.realPoly,
                o = Math.ceil(
                  (3 * (ie + (2 * ie * 1.6) / i.weaponScale)) / ne.gridSize,
                ),
                r = ne.getAllInRange(i, o, o),
                d = 0;
              d < r.length;
              d++
            )
              if (r[d] != i && !e[r[d].playerId] && !Fe[n].dead) {
                var l = r[d];
                if (!(ke - l.knockingTime <= w)) {
                  var h =
                      ie * l.scale.x +
                      l.weapon.height * l.weaponContainer.scale.y +
                      ie * i.scale.x +
                      i.weapon.height * i.weaponContainer.scale.y,
                    c = Math.pow(h, 2);
                  if (
                    Math.abs(i.x - l.x) <= h &&
                    Math.abs(i.y - l.y) <= h &&
                    Math.pow(i.x - l.x, 2) + Math.pow(i.y - l.y, 2) < c
                  ) {
                    for (var g = 0; g < a.length - 1; g++) {
                      var p = En(
                        a[g],
                        a[g + 1],
                        l.position,
                        ie * l.scale.x * 0.8,
                        t,
                      );
                      if (isFinite(p)) {
                        if (
                          ((l.health -= E
                            ? Math.max(
                                i.weaponDamage,
                                (i.fuel * i.weaponDamage) / Yi[1],
                              )
                            : i.weaponDamage),
                          l.barMask &&
                            (l.barMask.width =
                              (l.health / l.maxHealth) *
                              l.barMask.parent.width),
                          l.health > 0)
                        ) {
                          if (
                            ((l.knockingTime = ke),
                            (l.knockingDir = Math.atan2(l.y - i.y, l.x - i.x)),
                            Nn(l),
                            ze)
                          ) {
                            if (l.playerId === We)
                              try {
                                navigator.vibrate(50);
                              } catch (e) {}
                            if (i.playerId === We)
                              try {
                                navigator.vibrate(25);
                              } catch (e) {}
                          }
                        } else {
                          if (ze) {
                            if (l.playerId === We)
                              try {
                                navigator.vibrate(200);
                              } catch (e) {}
                            if (i.playerId === We)
                              try {
                                navigator.vibrate(100);
                              } catch (e) {}
                          }
                          ((e[r[d].playerId] = !0),
                            i.kills++,
                            (i.score += 100),
                            Tn(l.x, l.y, l.rotation, l),
                            (l.killerId = n));
                          var y = new Date().getTime();
                          (y - i.lastKillTime < 3e3
                            ? i.killCountInARow++
                            : (i.killCountInARow = 1),
                            (i.lastKillTime = y));
                          var f = 0;
                          if (i.killCountInARow >= 2) {
                            var v = 10 * (i.killCountInARow - 1);
                            i.score += v;
                          } else
                            Math.abs(Bn(i.rotation, l.rotation)) <
                              Math.PI / 8 && ((f = 20), (i.score += f));
                          if (n == We && i.killCountInARow >= 1) {
                            var I =
                              "x" + i.killCountInARow + " Supernatural Kill!!!";
                            switch (i.killCountInARow) {
                              case 1:
                                I = "You killed " + Ie[l.playerId] + "!";
                                break;
                              case 2:
                                I = "Double Kill!";
                                break;
                              case 3:
                                I = "Triple Kill!";
                                break;
                              case 3:
                                I = "x" + i.killCountInARow + " Mega Kill!";
                                break;
                              case 4:
                                I = "x" + i.killCountInARow + " Epic Kill!";
                                break;
                              case 5:
                                I = "x" + i.killCountInARow + " Insane Kill!";
                                break;
                              case 6:
                                I =
                                  "x" + i.killCountInARow + " Legendary Kill!";
                            }
                            (Mn(I, 16717089, !0), (sn.text = Fe[We].kills));
                          }
                          if (A) {
                            var b = Xt(l.x, l.y, l.foodEaten);
                            2 == Vt && (Wn = b);
                          } else
                            Xt(l.x, l.y, Math.max(5, Math.floor(l.score / 40)));
                        }
                        break;
                      }
                    }
                    if (
                      m &&
                      !e[r[d].playerId] &&
                      (!l.attacking || l.playerId > n)
                    ) {
                      var x = a[a.length - 1];
                      for (g = 0; g < a.length; g++) {
                        var k = a[g];
                        if (Cn(x, k, l.realPoly)) {
                          ((i.knockingTime = ke),
                            (i.knockingDir = Math.atan2(i.y - l.y, i.x - l.x)),
                            (l.knockingTime = ke),
                            (l.knockingDir = i.knockingDir + Math.PI),
                            S ||
                              (i.attacking &&
                                ((i.attackTurnsLeft = u - i.attackTurnsLeft),
                                (i.weaponState = 1 == i.weaponState ? 0 : 1),
                                s && (i.weaponContainer.scale.x *= -1)),
                              l.attacking &&
                                ((l.attackTurnsLeft = u - l.attackTurnsLeft),
                                (l.weaponState = 1 == l.weaponState ? 0 : 1),
                                s && (l.weaponContainer.scale.x *= -1))),
                            Fn((x.x + k.x) / 2, (x.y + k.y) / 2));
                          break;
                        }
                        x = k;
                      }
                    }
                  }
                }
              }
            var M =
                2 * ie +
                ie * i.scale.x +
                i.weapon.height * i.weaponContainer.scale.y,
              P = Math.pow(M, 2);
            for (d = 0; d < ve.length; d++) {
              var C = ve[d];
              if (
                Math.abs(i.x - C.x) <= M &&
                Math.abs(i.y - C.y) <= M &&
                Math.pow(i.x - C.x, 2) + Math.pow(i.y - C.y, 2) < P
              ) {
                var B = C.position,
                  T = [
                    {
                      x: B.x - C.width / 2,
                      y: B.y - C.height / 2,
                    },
                    {
                      x: B.x + C.width / 2,
                      y: B.y - C.height / 2,
                    },
                    {
                      x: B.x + C.width / 2,
                      y: B.y + C.height / 2,
                    },
                    {
                      x: B.x - C.width / 2,
                      y: B.y + C.height / 2,
                    },
                  ];
                for (g = 0; g < a.length - 1; g++)
                  if (Cn(a[g], a[g + 1], T)) {
                    if ((Tt(d), ze && n === We))
                      try {
                        navigator.vibrate(100);
                      } catch (e) {}
                    break;
                  }
              }
            }
          }
        }
    })(e),
    Fe))
      if (Fe[n].pet) {
        var f = (B = Fe[n]).pet,
          v = B.position.dst(f),
          b = h;
        if (!B.dead && Vt > 1) {
          (B.moving &&
            (v < 6 * ie && (b *= 0.4 + (v / (6 * ie)) * 0.6),
            v > 8 * ie && (b *= 1.2)),
            v < 2 * ie && B.health < B.maxHealth && (b = 0.4 * h));
          var x = B.position.cpy();
          if (B.health == B.maxHealth) {
            var k = 4 * ie;
            (ke % 300 == 0 &&
              (f.targetOnPlayerDirection = Math.random() < 0.5 ? -1 : 1),
              (f.targetOnPlayer += (b / k / 60) * f.targetOnPlayerDirection),
              (x.x += Math.cos(f.targetOnPlayer) * k),
              (x.y += Math.sin(f.targetOnPlayer) * k));
          }
          if (v > ie * (B.health < B.maxHealth ? 1 : 3)) {
            var M = Bn(Math.atan2(x.y - f.y, x.x - f.x), f.rotation);
            f.rotation += g > 0 ? M * g : Math.max(-c, Math.min(c, M));
          }
          if (
            v < 1 * ie &&
            B.health < B.maxHealth &&
            !B.isInFog &&
            ((B.health += na[xe] / 60),
            B.health > B.maxHealth && (B.health = B.maxHealth),
            B.barMask &&
              (B.barMask.width =
                (B.health / B.maxHealth) * B.barMask.parent.width),
            ke % 6 == 0)
          ) {
            var P = new PIXI.Sprite(V.heart),
              C = sa[f.petId];
            (C ||
              console.error(
                "tint not found petId was",
                f.petId,
                "for player",
                n,
              ),
              (P.tint = C[Math.floor(Math.random() * C.length)]),
              (P.width = ie / 2),
              (P.height = (P.width / P.texture.width) * P.texture.height),
              P.anchor.set(0.5),
              P.position.set(
                f.x + ie * Math.random() - ie / 2,
                f.y + ie * Math.random() - ie / 2,
              ),
              Y.addChild(P),
              anime({
                targets: P,
                x: P.x + ie * Math.random() * 2 - ie,
                y: P.y - 5 * ie,
                alpha: {
                  value: 0,
                  easing: "easeInQuad",
                },
                easing: "linear",
                duration: 1e3,
                complete: function () {
                  Y.removeChild(P);
                },
              }));
          }
        }
        ((f.x += (Math.cos(f.rotation) * b * 1) / 60),
          (f.y += (Math.sin(f.rotation) * b * 1) / 60));
      }
    for (var n in e) {
      var B;
      if (
        ((t = !0), ((B = Fe[n]).dead = !0), ne.remove(B, B.position), n == We)
      )
        ((ue = !0),
          (B.visible = !1),
          (B.weapon.visible = !1),
          (B.usernameText.visible = !1),
          B.bar && (B.bar.visible = !1),
          B.barFrame && (B.barFrame.visible = !1),
          B.killerId ? fi(B.killerId) : fi(0),
          ei(B));
      else {
        if ((_e == n && ((_e = B.killerId), fn()), A))
          ((B.x = -1e4), (B.y = -1e4));
        else {
          (Math.random() < 0.25 && (Ie[n] = Gt()),
            (B.usernameText.text = Ie[n]));
          do {
            var L = At(8 * ie);
          } while (
            Math.abs(L.x - Fe[We].x) <= le + ie &&
            Math.abs(L.y - Fe[We].y) <= se + ie
          );
          ((B.x = L.x), (B.y = L.y));
        }
        ((B.score = 0),
          (B.foodEaten = 0),
          !ue && Fe[We].hasCrown && Math.random() < 0.1 && (B.level = 2));
      }
    }
    (t && jt(), ue || 1 != Vt || ti());
  }
  var zn = !1;
  function Kn() {
    return (
      19 == Oe &&
      !window.cordova &&
      !et &&
      document.getElementById("end-rewarded-button") &&
      (("undefined" != typeof aiptag &&
        aiptag.cmd &&
        aiptag.cmd.display &&
        void 0 !== aiptag.adplayer &&
        void 0 !== aiptag.adplayer.aipConfig) ||
        he)
    );
  }
  function Yn() {
    return (
      20 == Oe &&
      !window.cordova &&
      !et &&
      !(window.innerWidth < 1030) &&
      document.getElementById("homepage-rewarded-button") &&
      (("undefined" != typeof aiptag &&
        aiptag.cmd &&
        aiptag.cmd.display &&
        void 0 !== aiptag.adplayer &&
        void 0 !== aiptag.adplayer.aipConfig) ||
        he)
    );
  }
  var qn = !1,
    Un = !1,
    Vn = 0;
  function jn() {
    ((qn = !0),
      console.log("Rewarded ad loaded"),
      19 == Oe
        ? (document.getElementById("end-rewarded-button").style.display =
            "inline-block")
        : 20 == Oe &&
          ((document.getElementById("homepage-rewarded-button").style.display =
            "inline-block"),
          document.getElementById("play-button").classList.add("withreward")));
  }
  function Jn(e) {
    (console.log("Reward complete", e),
      (qn = !1),
      (Un = !1),
      (document.getElementById("end-rewarded-button").style.display = "none"),
      (document.getElementById("homepage-rewarded-button").style.display =
        "none"),
      document.getElementById("play-button").classList.remove("withreward"),
      20 == Oe && zt && "closed" === e && ot(),
      "undefined" != typeof gtag &&
        gtag("event", "RewardedAdComplete", {
          event_category: "Ads",
          event_label: e,
          rewardCompleteState: e,
          abBotSkillLevel: Oe,
        }));
  }
  function Qn() {
    if (Un) {
      if ((console.log("Reward granted"), (qn = !1), (Un = !1), 20 == Oe))
        ((document.getElementById("homepage-rewarded-button").style.display =
          "none"),
          document.getElementById("play-button").classList.remove("withreward"),
          (zt = !0));
      else if (19 == Oe) {
        ((document.getElementById("end-rewarded-button").style.display =
          "none"),
          (document.getElementById("end-coins").textContent += " + " + mi),
          hi(Fi, mi),
          (Fi += mi));
        try {
          Na.setItem("coinsOwned", Fi);
        } catch (e) {}
      }
      "undefined" != typeof gtag &&
        gtag("event", "RewardedAdGranted", {
          event_category: "Ads",
          event_label: "RewardedAdGranted",
          abBotSkillLevel: Oe,
        });
    }
  }
  function Zn() {
    (console.log("Preloading rewarded ad"),
      "undefined" != typeof aiptag &&
      aiptag.cmd &&
      aiptag.cmd.display &&
      void 0 !== aiptag.adplayer
        ? ((Vn = Date.now()),
          aiptag.cmd.player.push(function () {
            aiptag.adplayer.startRewardedAd({
              preload: !0,
              showLoading: !1,
            });
          }),
          "undefined" != typeof gtag &&
            gtag("event", "PreloadRewardedAd", {
              event_category: "Ads",
              event_label: "PreloadRewardedAd",
              abBotSkillLevel: Oe,
            }))
        : he && jn());
  }
  function $n() {
    if (qn) {
      if (
        "undefined" != typeof aiptag &&
        aiptag.cmd &&
        aiptag.cmd.display &&
        void 0 !== aiptag.adplayer
      )
        aiptag.cmd.player.push(function () {
          aiptag.adplayer.startRewardedAd({
            preload: !1,
            showLoading: !0,
          });
        });
      else if (he) {
        var e = document.createElement("div");
        ((e.style.zIndex = 9999999),
          (e.style.position = "fixed"),
          (e.style.width = "100%"),
          (e.style.top = "50%"),
          (e.style.transform = "translateY(-50%)"),
          (e.style.backgroundColor = "rgba(0,0,0,0.8)"),
          (e.style.color = "white"),
          (e.style.fontSize = "10vh"),
          (e.style.textAlign = "center"),
          (e.style.paddingTop = "45vh"),
          (e.style.paddingBottom = "45vh"),
          (e.innerHTML = "Rewarded Video"),
          document.body.appendChild(e),
          setTimeout(function () {
            (document.body.removeChild(e), Qn());
          }, 2e3));
      }
      ((Un = !0),
        "undefined" != typeof gtag &&
          gtag("event", "RewardedAdShow", {
            event_category: "Ads",
            event_label: "RewardedAdShow",
            abBotSkillLevel: Oe,
          }));
    } else _a("No video available");
  }
  function ei(e, t) {
    (t && Le++,
      (Me = e.kills),
      (Ce = e.foodEaten),
      (Te = Math.floor((new Date().getTime() - e.gameStart) / 1e3)),
      Me > Pe && (Pe = Me),
      Ce > Ee && (Ee = Ce),
      Te > Xe && (Xe = Te),
      (Se += Me),
      (Be += Ce),
      (Ae += Te),
      vi());
    try {
      (Na.setItem("lastKills", Me),
        Na.setItem("lastScore", Ce),
        Na.setItem("lastGameTime", Te),
        Na.setItem("bestKills", Pe),
        Na.setItem("bestScore", Ee),
        Na.setItem("bestGameTime", Xe),
        Na.setItem("totalKills", Se),
        Na.setItem("totalScore", Be),
        Na.setItem("totalGameTime", Ae),
        Na.setItem("totalWins", Le));
    } catch (e) {}
    try {
      if (
        (("undefined" != typeof aiptag && aiptag.cmd && aiptag.cmd.display) ||
          ce) &&
        window.innerHeight > 549 &&
        !zn
      ) {
        var n = document.getElementById("yohoho-io_970x250");
        n &&
          ((n.style.width = "970px"),
          (n.style.height = window.innerHeight < 650 ? "100px" : "250px"),
          (n.style.margin = "auto"));
      }
      (setTimeout(function () {
        ("undefined" != typeof aiptag && aiptag.cmd && aiptag.cmd.display
          ? (window.innerHeight > 549 &&
              (zn
                ? aiptag.cmd.display.push(function () {
                    aipDisplayTag.refresh("yohoho-io_970x250");
                  })
                : aiptag.cmd.display.push(function () {
                    aipDisplayTag.display("yohoho-io_970x250");
                  }),
              (zn = !0)),
            ((window.innerWidth > 900 && window.innerHeight > 300) ||
              "ipad-promo" == document.getElementById("homepage").className) &&
              aiptag.cmd.display.push(function () {
                aipDisplayTag.refresh("yohoho-io_300x250");
              }))
          : ce &&
            (zn ||
              document
                .getElementById("yohoho-io_970x250")
                .appendChild(ni(970, 250)),
            (zn = !0)),
          (document.getElementById("banner-on-end-popup").style.visibility =
            "visible"));
      }, 2e3),
        mi > 0 &&
          Kn() &&
          ((document.getElementById("end-rewarded-button").style.display =
            "none"),
          Zn()));
    } catch (e) {
      console.error(e);
    }
  }
  function ti() {
    ((ue = !0),
      setTimeout(function () {
        for (var e = Fe[We], t = 0; t < Wn.length; t++) {
          var n = Wn[t];
          anime({
            targets: n,
            x: [n.x, e.x + Math.cos(e.rotation) * ie * e.scale.x],
            y: [n.y, e.y + Math.sin(e.rotation) * ie * e.scale.x],
            duration: 100,
            easing: "linear",
            complete: (function (e, t) {
              return function () {
                (N.removeChild(e),
                  (t.foodEaten += e.foodValue),
                  (t.score += e.foodValue),
                  t.playerId == We && On());
                t.scale.x;
                Et(t);
              };
            })(n, e),
          });
        }
        ei(Fe[We], !0);
      }, 500),
      setTimeout(
        function () {
          (yi("Yo ho ho! They all feed the fish!"),
            "undefined" != typeof PokiSDK && PokiSDK.happyTime(1));
        },
        Oe >= 10 ? 1e3 : 500,
      ),
      Oe >= 10 &&
        (Sa(),
        setTimeout(function () {
          Ea();
        }, 5e3)));
  }
  function ni(e, t) {
    var n = document.createElement("div");
    return (
      (n.style.width = e + "px"),
      (n.style.height = t + "px"),
      (n.style.textAlign = "center"),
      (n.style.display = "flex"),
      (n.style.flexDirection = "column"),
      (n.style.justifyContent = "center"),
      (n.style.backgroundColor = "white"),
      (n.style.fontSize = "16px"),
      (n.style.margin = "auto"),
      (n.innerHTML = e + "x" + t),
      n
    );
  }
  var ii = [
      "",
      "Tortuga",
      "Beach",
      "Easter",
      "Wreck",
      "Aztec",
      "Volcano",
      "Village",
      "Paradise",
      "Shore",
      "Rapa Nui",
      "Port Royal",
      "Tenoch",
      "Nevis Peak",
      "Hideout",
      "",
    ],
    ai = [0, 200, 1600, 4200, 8300, 1e6],
    oi = [0, 140, 700, 2100, 4400, 7600, 13500, 1e6],
    ri = [
      0, 140, 800, 2e3, 3700, 5200, 7500, 9600, 12400, 14700, 17700, 20800,
      24700, 29700, 1e6,
    ],
    di = [0, 140, 700, 2100, 4400, 7600, 13500, 21e3, 1e6];
  function li(e) {
    for (var t = 0; t < ai.length; t++) if (e < ai[t]) return t;
    return ai.length + 1;
  }
  var si = [
    "Shiver me timbers!",
    "Dead men tell no tales...",
    "No prey, no pay...",
    "Sink me!",
  ];
  function hi(e, t) {
    var n = new Date().getTime(),
      i = setInterval(function () {
        var a = new Date().getTime() - n;
        a < 1e3
          ? (document.getElementById("end-booty-coins").innerHTML = Math.floor(
              e + (t * a) / 1e3,
            ))
          : (clearInterval(i),
            (e += t),
            (document.getElementById("end-booty-coins").innerHTML = e));
      }, 20);
    anime({
      targets: "#end-booty-coins",
      duration: 150,
      loop: 7,
      easing: "linear",
      scale: [1, 1.2],
      complete: function () {
        document.getElementById("end-booty-coins").style.transform = "";
      },
    });
  }
  var ci,
    gi,
    pi,
    ui,
    mi = 0;
  function yi(e) {
    var t, n, i;
    ((document.getElementById("end-result").innerHTML = e),
      (document.getElementById("end-time").innerHTML =
        ((t = ke / 60),
        (n = Math.floor(t / 60)),
        (i = Math.floor(t % 60)),
        n > 1
          ? n + " mins " + i + "s"
          : 1 == n
            ? n + " min " + i + "s"
            : i + "s")),
      (document.getElementById("end-rank").innerHTML = "#" + Vt),
      (document.getElementById("end-kills").innerHTML = Fe[We].kills),
      (document.getElementById("end-coins").innerHTML = Fe[We].foodEaten),
      (document.getElementById("end-booty-coins").innerHTML = Fi),
      (document.getElementById("end-quote").innerHTML =
        "&quot;" + si[Math.floor(Math.random() * si.length)] + "&quot;"));
    var a = Math.floor(Fe[We].foodEaten);
    mi = a;
    var o = 100 * (1 - (Vt - 1) / Nt);
    (3 == Oe && (o = 200 * (1 - (Vt - 1) / Nt)),
      Oe >= 11 && (o = 140 * (1 - (Vt - 1) / Nt)),
      (function (e, t, n, i) {
        for (var a = li(e), o = li(t), r = !1, d = 1; d < Qi.length - 1; d++) {
          var l = -1 === Gi.indexOf(d);
          if (l) {
            var s = Qi[d] <= a,
              h = Qi[d] <= o;
            if (!s && h) {
              r = !0;
              break;
            }
            if (s) {
              var c = Ui[d];
              if (n < c && c <= i) {
                r = !0;
                break;
              }
            }
          }
        }
        if (!r)
          for (var g = 1; g <= ta.length - 1; g++) {
            var l = -1 === Ni.indexOf(g);
            if (l) {
              var c = ta[d];
              if (n < c && c <= i) {
                r = !0;
                break;
              }
            }
          }
        r && ((ca = null), (ga = null));
      })(Wi, Wi + o, Fi, Fi + a));
    var r = li(Wi),
      d = li(Wi + o);
    ((document.getElementById("end-current-league").innerHTML = ii[r]),
      (document.getElementById("end-next-league").innerHTML =
        r + 1 >= ai.length ? "Elite" : ii[r + 1]),
      (document.getElementById("end-xp-line").style.opacity = 0),
      setTimeout(function () {
        (document.getElementById("continue-button") &&
          ((document.getElementById("continue-button").style.visibility =
            "hidden"),
          setTimeout(function () {
            ((document.getElementById("continue-button").style.visibility =
              "visible"),
              "undefined" != typeof admob && ut(!1));
          }, 3500)),
          (document.getElementById("end-popup").style.display = "block"),
          (_e =
            Fe[Fe[We].killerId] && !Fe[Fe[We].killerId].dead
              ? Fe[We].killerId
              : We),
          "undefined" != typeof gtag &&
            (gtag("set", {
              page_path: "/end-popup",
            }),
            gtag("event", "page_view", {
              playerXP: Wi + o,
              abBotSkillLevel: Oe,
              page_location: "/end-popup",
            })),
          setTimeout(function () {
            (hi(Fi, a), (Fi += a));
          }, 500));
        var e = ((Wi - ai[r - 1]) / (ai[r] - ai[r - 1])) * 100;
        ((document.getElementById("end-xp-bar-value").style.width = e + "%"),
          anime({
            targets: "#end-xp-line",
            opacity: [0, 1],
            delay: 2e3,
            duration: 200,
            easing: "linear",
          }),
          setTimeout(function () {
            var t =
              r == d ? ((Wi + o - ai[r - 1]) / (ai[r] - ai[r - 1])) * 100 : 100;
            anime({
              targets: "#end-xp-bar-value",
              width: [e + "%", t + "%"],
              easing: "linear",
              duration: 1e3,
              complete: function () {
                if (((Wi += o), r != d)) {
                  ((document.getElementById("end-current-league").innerHTML =
                    ii[d]),
                    (document.getElementById("end-next-league").innerHTML =
                      d + 1 >= ai.length ? "Elite" : ii[d + 1]));
                  var e = ((Wi - ai[d - 1]) / (ai[d] - ai[d - 1])) * 100;
                  (anime({
                    targets: "#end-xp-bar-value",
                    width: ["0%", e + "%"],
                    easing: "linear",
                    duration: 500,
                  }),
                    "undefined" != typeof gtag &&
                      gtag("event", "ReachLeague" + d, {
                        event_category: "Game",
                        event_label: "ReachLeague",
                        abBotSkillLevel: Oe,
                        value: d,
                        coinsOwned: Fi,
                      }));
                }
                Oa();
              },
            });
          }, 2500));
      }, 1e3));
    try {
      (Na.setItem("coinsOwned", Fi + a), Na.setItem("playerXP", Wi + o));
    } catch (e) {}
    if (
      ("undefined" != typeof PokiSDK &&
        (PokiSDK.gameplayStop(),
        et
          ? PokiSDK.displayAd(
              document.getElementById("banner-on-end-popup"),
              "320x50",
            )
          : window.innerWidth >= 728 &&
            PokiSDK.displayAd(
              document.getElementById("banner-on-end-popup"),
              "728x90",
            ),
        et
          ? PokiSDK.displayAd(
              document.getElementById("banner-on-homepage"),
              "320x50",
            )
          : window.innerWidth >= 728 &&
            PokiSDK.displayAd(
              document.getElementById("banner-on-homepage"),
              "728x90",
            )),
      window.cordova)
    )
      try {
        GameAnalytics.addProgressionEvent({
          progressionStatus:
            1 == Vt
              ? GameAnalytics.EGAProgressionStatus.Complete
              : GameAnalytics.EGAProgressionStatus.Fail,
          progression01: li(Wi),
          progression02: ii[li(Wi)],
          progression03: "",
          score: Vt,
        });
      } catch (e) {}
  }
  function fi(e) {
    yi(
      e
        ? 'Ye have been killed by <span class="killer">' + Ie[e] + "</span>"
        : "Ye died in the " + (12 == Oe ? "high tide" : "toxic storm"),
    );
  }
  function wi(e) {
    var t = Math.floor(e / 60),
      n = Math.floor(e % 60),
      i = Math.floor(t / 60),
      a = ((t = Math.floor(t % 60)), "");
    return (i > 0 && (a += i + "h "), t > 0 && (a += t + "m "), (a += n + "s"));
  }
  function vi() {
    ((document.getElementById("last-kills").innerHTML = Me),
      (document.getElementById("best-kills").innerHTML = Pe),
      (document.getElementById("total-kills").innerHTML = Se),
      (document.getElementById("last-score").innerHTML = Ce),
      (document.getElementById("best-score").innerHTML = Ee),
      (document.getElementById("total-score").innerHTML = Be),
      (document.getElementById("last-game-time").innerHTML = wi(Te)),
      (document.getElementById("best-game-time").innerHTML = wi(Xe)),
      (document.getElementById("total-game-time").innerHTML = wi(Ae)),
      (document.getElementById("total-wins").innerHTML = Le));
  }
  function Ii(e, t) {
    ci
      ? (i = ci).clear()
      : (((i = new PIXI.Graphics()).alpha = 0.6), (ci = i), H.addChild(ci));
    i.beginFill(12 == Oe ? 4021759 : 16711680, 1);
    var n = Math.max(0, t - Math.max(ae, oe) / 2);
    if (
      (i
        .moveTo(-n - 2 * re, -n - 2 * de)
        .lineTo(n + ae + 2 * re, -n - 2 * de)
        .lineTo(n + ae + 2 * re, n + oe + 2 * de)
        .lineTo(-n - 2 * re, n + oe + 2 * de),
      i
        .moveTo(e.x - t, e.y)
        .arcTo(e.x - t, e.y - t, e.x, e.y - t, t)
        .arcTo(e.x + t, e.y - t, e.x + t, e.y, t)
        .arcTo(e.x + t, e.y + t, e.x, e.y + t, t)
        .arcTo(e.x - t, e.y + t, e.x - t, e.y, t)
        .addHole(),
      pi)
    ) {
      var i;
      ((i = pi).clear(), i.beginFill(12 == Oe ? 4021759 : 16711680, 1));
      n = Math.max(0, t - Math.max(ae, oe) / 2);
      (i
        .moveTo(-n - 2 * re, -n - 2 * de)
        .lineTo(n + ae + 2 * re, -n - 2 * de)
        .lineTo(n + ae + 2 * re, n + oe + 2 * de)
        .lineTo(-n - 2 * re, n + oe + 2 * de),
        i
          .moveTo(e.x - t, e.y)
          .arcTo(e.x - t, e.y - t, e.x, e.y - t, t)
          .arcTo(e.x + t, e.y - t, e.x + t, e.y, t)
          .arcTo(e.x + t, e.y + t, e.x, e.y + t, t)
          .arcTo(e.x - t, e.y + t, e.x - t, e.y, t)
          .addHole());
    }
  }
  function bi(e, t) {
    if (gi) {
      (n = gi).clear();
    } else {
      var n = new PIXI.Graphics();
      ((gi = n), H.addChildAt(gi, H.children.indexOf(N)));
    }
    (n.lineStyle(ie / 10, 0, 0.5, 0.5), n.drawCircle(e.x, e.y, t), ui) &&
      ((n = ui).clear(),
      n.lineStyle(ie / 1, 0, 0.5, 0.5),
      n.drawCircle(e.x, e.y, t));
  }
  var xi,
    ki = new PIXI.Point(),
    Mi = new PIXI.Point(),
    Pi = new PIXI.Point(),
    Si = 0,
    Ei = 0,
    Ci = 1,
    Bi = 0,
    Ti = 0,
    Xi = [
      {
        delay: 0,
        radiusAtEnd: 0.75,
        duration: 0,
      },

    ];
  function Ai(e) {
    var t, n;
    new Date().getTime();
    if ((pe && (ke++, _n()), (Bi -= e / 1e3) > 0))
      ((on.text = "0:" + (Bi > 9 ? Math.ceil(Bi) : "0" + Math.ceil(Bi))),
        1 == Ci && (ki.add(Pi), Ii(ki, (Si -= xi))));
    else if (Bi < -1e3)
      ((on.text = "0:00"), (gi.visible = !1), (ui.visible = !1));
    else {
      if (1 == Ci)
        if (Ti < Xi.length) {
          ((Si = Xi[Ti].radiusAtEnd * ae),
            0 == Ti ? ki.set(ae / 2, oe / 2) : ki.set(Mi.x, Mi.y),
            (Bi = Ti < Xi.length - 1 ? Xi[++Ti].delay : -99999999),
            (Ei = Xi[Ti].radiusAtEnd * ae));
          var i = Si - Ei,
            a = Math.random() * Math.PI * 2,
            o = Math.random() * i;
          (Mi.set(ki.x + Math.cos(a) * o, ki.y + Math.sin(a) * o),
            (Pi = Mi.cpy()
              .sub(ki)
              .scl(1 / Xi[Ti].duration / 60)),
            (xi = (Si - Ei) / Xi[Ti].duration / 60),
            Ii(ki, Si),
            bi(Mi, Ei));
        } else ((xi = 0), Pi.set(0, 0));
      else Bi = Xi[Ti].duration;
      ((Ci = 0 == Ci ? 1 : 0),
        (an.texture = V[0 == Ci ? "icon-fog-1" : "icon-fog-2"]),
        (on.text = "0:" + (Bi > 9 ? Math.ceil(Bi) : "0" + Math.ceil(Bi))),
        ke > 0 &&
          !Ft &&
          ((t =
            (12 == Oe ? "High tide" : "Poison gas") +
            (1 == Ci
              ? " is advancing"
              : " advances in " + Math.ceil(Bi) + " seconds")),
          n || (n = 3e3),
          (t = new PIXI.Text(t, {
            fontFamily: "Nunito",
            fontWeight: "bold",
            fontSize: Math.round(
              Math.min(window.innerHeight, window.innerWidth) / 30,
            ),
            fill: 4473924,
            align: "center",
          })).anchor.set(0.5, 0),
          t.position.set(window.innerWidth / 2, -t.height),
          U.addChild(t),
          anime({
            targets: t,
            easing: "linear",
            alpha: [0, 1],
            y: 0.01 * window.innerHeight,
            duration: 200,
            complete: function () {
              setTimeout(function () {
                anime({
                  targets: t,
                  easing: "linear",
                  alpha: [1, 0],
                  y: -t.height,
                  duration: 200,
                  complete: function () {
                    U.removeChild(t);
                  },
                });
              }, n);
            },
          })));
    }
  }
  function Li() {
    var e = null;
    (_e > 0 && (e = Fe[_e]),
      e || Ft || ue || (e = Fe[We]),
      !e &&
        Ft &&
        (e = {
          x: ae / 2,
          y: oe / 2,
        }),
      e || (e = Fe[We]));
    var t = e.x,
      n = e.y;
    if (e) {
      var i = t - le / 2,
        a = n - se / 2;
      if (
        (H.position.set(-i * H.scale.x, -a * H.scale.y),
        O.position.set(Math.floor(i / Ge) * Ge, Math.floor(a / Ge) * Ge),
        O.x < 0 && (O.x = 0),
        O.y < 0 && (O.y = 0),
        O.x + O.width > ae && (O.x = ae - O.width),
        O.y + O.height > oe && (O.y = oe - O.height),
        tn)
      ) {
        var o = Ne / (ae + 2 * Ne);
        tn.position.set(
          en.x - en.width + en.width * o + (en.width * (1 - 2 * o) * t) / ae,
          en.y + en.height * o + (en.height * (1 - 2 * o) * n) / oe,
        );
      }
    }
    for (var r = 0; r < we.length; r++)
      we[r].visible =
        Math.abs(e.x - we[r].x) < 1.5 * le &&
        Math.abs(e.y - we[r].y) < 1.5 * se;
    for (var d = 0; d < Fe.length; d++) {
      d != We &&
        ((Fe[d].visible =
          !Fe[d].dead &&
          Math.abs(e.x - Fe[d].x) < 1.5 * le &&
          Math.abs(e.y - Fe[d].y) < 1.5 * se),
        (Fe[d].usernameText.visible = Fe[d].visible),
        (Fe[d].weaponContainer.visible = Fe[d].visible));
      var l = Fe[d].height;
      (Fe[d].usernameText.position.set(
        Fe[d].position.x,
        Fe[d].position.y - l / 2 - ie,
      ),
        Fe[d].bar &&
          Fe[d].bar.position.set(
            Fe[d].position.x - (Fe[d].bar.width * Fe[d].bar.scale.x) / 2,
            Fe[d].position.y + l / 2 + Fe[d].bar.height,
          ),
        Fe[d].barFrame && Fe[d].barFrame.position.set(Fe[d].bar.x, Fe[d].bar.y),
        Fe[d].hasCrown && ee.position.set(Fe[d].x, Fe[d].y - 0.5 * ie - l / 2));
    }
    for (r = 0; r < Wt.length; r++) {
      var s = Wt[r],
        h = s.position.dst2(e),
        c = Math.max(s.width, s.height) / 2;
      s.alpha = h > c * c ? 1 : 0;
    }
    (R.render(H), R.render(U, void 0, !1), fa && R.render(fa, void 0, !1));
  }
  var Ri,
    Hi = 60,
    Di = 0;
  function Oi(e, t) {
    (t &&
      (console.log("panic: simulation is too late, droping updates"),
      MainLoop.resetFrameDelta()),
      ke > Hi && ((Hi += ++Di < 10 ? 600 : 3600), Math.round(e)));
  }
  var Gi = [],
    Ni = [],
    Fi = 0,
    Wi = 0;
  function _i(e) {
    for (; e.firstChild; ) e.removeChild(e.firstChild);
  }
