/*C3-MHC-BEGIN*/
/* C3 Mile High Club - scene viewer panel. F2 / Insert / the C3 tab. Single-player helper.
   Plays ANY of the game's scenes straight in its own theatre, whether or not you have unlocked them.
   Appended to the end of game.js by the installer (so it can use the game's own functions). */
;(function () {
  try {
    var ROOMS = ["lav", "cabin", "cockpit"];
    var state = { girl: null, room: "all" };
    var forced = null;

    function girls() {
      var ids = (typeof TRIO !== "undefined" ? TRIO.slice() : ["mei", "june", "coco"]);
      try { if (typeof hired === "function") ids = ids.concat(hired()); } catch (e) {}
      return ids.filter(function (g) { return SCENE_ART[g + "-lav-1"]; });
    }
    function nameOf(a) { try { return CREW[a].name; } catch (e) { return a.toUpperCase(); } }
    function listFor(a) {
      var re = new RegExp("^" + a + "-(lav|cabin|cockpit)-(\\d+)([a-z]*)$"), out = [];
      Object.keys(SCENE_ART).forEach(function (k) {
        var m = re.exec(k);
        if (m) out.push({ a: a, room: m[1], t: +m[2], v: m[3] });
      });
      out.sort(function (x, y) {
        return ROOMS.indexOf(x.room) - ROOMS.indexOf(y.room) || x.t - y.t || (x.v < y.v ? -1 : x.v > y.v ? 1 : 0);
      });
      out.forEach(function (e, i) { e.n = i + 1; });
      return out;
    }
    function entry(e) { return e.v ? [e.a, e.room, e.t, "pt:" + e.room + "-" + e.t + e.v] : [e.a, e.room, e.t]; }

    /* make the theatre's list ours, only while we open it */
    var prevList = thList;
    thList = function () { return forced ? forced : prevList.apply(this, arguments); };

    function say(msg) {
      try { if (typeof toast === "function") { toast(msg); return; } } catch (e) {}
      var d = document.createElement("div"); d.textContent = msg;
      d.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483647;background:#1c0208;color:#ff2a3d;border:1px solid #ff2a3d;padding:6px 12px;font:12px Consolas,monospace";
      document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500);
    }
    function play(list, i) {
      try {
        if ((typeof flying !== "undefined" && flying) || (typeof F !== "undefined" && F)) { say("LAND FIRST: SCENES PLAY ON THE GROUND"); return; }
        var all = list.map(entry), e = list[i];
        forced = all;
        thOpen(e.a, e.room, e.t, all[i][3]);
        forced = null;
        panel.style.display = "none";
      } catch (err) { forced = null; say("COULD NOT PLAY: " + (err && err.message)); }
    }
    function unlockAll() {
      var n = 0;
      girls().forEach(function (a) {
        listFor(a).forEach(function (e) { var k = a + "-" + e.room + "-" + e.t + e.v; if (!D.scenes[k]) { D.scenes[k] = 1; n++; } });
      });
      try { SCENE_CAT.forEach(function (s) { if (s && s.id && !D.scenes[s.id]) { D.scenes[s.id] = 1; n++; } }); } catch (e) {}
      try { D.galSeen = Object.keys(D.scenes).length; } catch (e) {}
      try { dSave(); } catch (e) {}
      say("MARKED " + n + " SCENES AS UNLOCKED");
    }

    /* ---- UI ---- */
    var panel = document.createElement("div");
    panel.style.cssText = "position:fixed;top:12px;right:12px;z-index:2147483646;width:330px;max-height:92vh;overflow-y:auto;" +
      "background:linear-gradient(180deg,rgba(26,2,6,.97),rgba(8,0,2,.97));color:#ffd6da;font:12px/1.4 Consolas,'Cascadia Mono','Courier New',monospace;" +
      "border:1px solid #ff2a3d;box-shadow:0 0 14px rgba(255,30,60,.55),inset 0 0 24px rgba(255,30,60,.12);" +
      "clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px));padding:12px;display:none;user-select:none;";
    var css = document.createElement("style");
    css.textContent =
      ".c3b{background:linear-gradient(180deg,#3a0610,#1c0208);color:#ff6b7a;border:1px solid #ff2a3d;padding:4px 8px;margin:2px;cursor:pointer;font:inherit;text-transform:uppercase}" +
      ".c3b:hover{background:#ff2a3d;color:#000;box-shadow:0 0 10px #ff2a3d}" +
      ".c3b.on{background:#ff2a3d;color:#000}" +
      ".c3h{margin:0 0 8px;font-size:14px;color:#ff2a3d;letter-spacing:3px;text-shadow:0 0 8px #ff2a3d;display:flex;justify-content:space-between}" +
      ".c3s{margin:10px 0 4px;font-size:11px;color:#ff2a3d;letter-spacing:2px;border-bottom:1px solid #7a1220}" +
      ".c3d{opacity:.55;font-size:10px;margin-top:8px}" +
      ".c3g{display:flex;flex-wrap:wrap}";
    document.head.appendChild(css);
    document.body.appendChild(panel);

    function render() {
      var gs = girls();
      if (!state.girl || gs.indexOf(state.girl) < 0) state.girl = gs[0];
      var L = listFor(state.girl), shown = L.filter(function (e) { return state.room === "all" || e.room === state.room; });
      panel.innerHTML = "";
      var h = document.createElement("div"); h.className = "c3h";
      h.innerHTML = "<span>&#9650; C3 MILE HIGH CLUB</span><span class='c3d' style='margin:0'>F2 hide</span>";
      panel.appendChild(h);

      var s1 = document.createElement("div"); s1.className = "c3s"; s1.textContent = "// GIRL"; panel.appendChild(s1);
      var g1 = document.createElement("div"); g1.className = "c3g";
      gs.forEach(function (a) {
        var b = document.createElement("button"); b.className = "c3b" + (a === state.girl ? " on" : ""); b.textContent = nameOf(a);
        b.onclick = function () { state.girl = a; render(); }; g1.appendChild(b);
      });
      panel.appendChild(g1);

      var s2 = document.createElement("div"); s2.className = "c3s"; s2.textContent = "// ROOM"; panel.appendChild(s2);
      var g2 = document.createElement("div"); g2.className = "c3g";
      ["all"].concat(ROOMS).forEach(function (r) {
        var b = document.createElement("button"); b.className = "c3b" + (r === state.room ? " on" : ""); b.textContent = r;
        b.onclick = function () { state.room = r; render(); }; g2.appendChild(b);
      });
      panel.appendChild(g2);

      var s3 = document.createElement("div"); s3.className = "c3s"; s3.textContent = "// SCENES (" + shown.length + " of " + L.length + ")"; panel.appendChild(s3);
      var pa = document.createElement("button"); pa.className = "c3b"; pa.textContent = "▶ Play all in order";
      pa.onclick = function () { play(shown, 0); }; panel.appendChild(pa);
      var g3 = document.createElement("div"); g3.className = "c3g";
      shown.forEach(function (e, i) {
        var b = document.createElement("button"); b.className = "c3b"; b.textContent = e.n;
        b.title = e.room.toUpperCase() + " tier " + e.t + e.v;
        b.onclick = function () { play(shown, i); }; g3.appendChild(b);
      });
      panel.appendChild(g3);

      var s4 = document.createElement("div"); s4.className = "c3s"; s4.textContent = "// SAVE"; panel.appendChild(s4);
      var ub = document.createElement("button"); ub.className = "c3b"; ub.textContent = "Mark all unlocked in save";
      ub.onclick = unlockAll; panel.appendChild(ub);
      var note = document.createElement("div"); note.className = "c3d";
      note.textContent = "Land first. Inside the player: arrows = next/previous, Esc = back. Hover a number to see its room.";
      panel.appendChild(note);
    }
    ["keydown", "keyup", "mousedown"].forEach(function (n) { panel.addEventListener(n, function (e) { e.stopPropagation(); }); });

    function toggle() {
      var show = panel.style.display === "none";
      if (show) render();
      panel.style.display = show ? "block" : "none";
    }
    window.addEventListener("keydown", function (e) {
      if (e.key === "F2" || e.code === "F2" || e.key === "Insert") { e.preventDefault(); toggle(); }
    }, true);

    var tab = document.createElement("button");
    tab.textContent = "C3";
    tab.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:2147483646;opacity:.7;background:#1c0208;color:#ff2a3d;border:1px solid #ff2a3d;padding:4px 8px;font:12px Consolas,monospace;cursor:pointer;box-shadow:0 0 8px #ff2a3d";
    tab.onclick = toggle; document.body.appendChild(tab);
    say("C3 MILE HIGH CLUB LOADED (F2, Insert, or the C3 tab)");
  } catch (err) {
    try {
      var d = document.createElement("div"); d.textContent = "C3 MOD ERROR: " + (err && err.message);
      d.style.cssText = "position:fixed;left:8px;top:8px;z-index:2147483647;background:#8a1c1c;color:#fff;padding:6px 10px;font:12px sans-serif";
      document.body.appendChild(d);
    } catch (e2) {}
  }
})();
/*C3-MHC-END*/
