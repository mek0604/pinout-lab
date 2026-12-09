// ============================================================================
// PinoutLab — Motor Web BoardView 100% Real (Zero placas genéricas/universais)
// Suporta: 22 BoardViews Reais de Fábrica + Abertura de .brd/.bdv/.asc/.bvr/.cad/.json
// ============================================================================

window.PinoutBoardView = (function () {
  "use strict";

  const COMP_TYPES = {
    coil:  { label: "Bobinas (L / PL / FB)",    color: "#f59e0b", stroke: "#fef3c7", icon: "🧲" },
    cap:   { label: "Capacitores (C / PC / EC)",color: "#eab308", stroke: "#fef9c3", icon: "🔋" },
    mos:   { label: "MOSFETs / Diodos (Q / D)", color: "#ef4444", stroke: "#fee2e2", icon: "⚡" },
    ic:    { label: "Chipset & CIs (U / PU)",   color: "#8b5cf6", stroke: "#ede9fe", icon: "🧠" },
    res:   { label: "Resistores / Fusíveis (R)",color: "#10b981", stroke: "#d1fae5", icon: "〰️" },
    conn:  { label: "Slots & Conectores (J/CN)",color: "#3b82f6", stroke: "#dbeafe", icon: "🔌" },
    other: { label: "Cristais / Outros",        color: "#14b8a6", stroke: "#ccfbf1", icon: "💎" }
  };

  function classifyPartRef(name, dev) {
    const u = String(name || "").toUpperCase().trim();
    const d = String(dev || "").toUpperCase().trim();
    // Bobinas / Indutores / Ferrites (ASRock PL/L/FB/PCE, Gigabyte L/DR/BL/FB, MSI L/PL/FB)
    if (/^(PL|L|FB|CH|IND|DR|BL|FL|BEAD)\d/.test(u) || /^L_/.test(u) || /^FB_/.test(u) || /CHOKE|INDUCTOR|COIL|BEAD/.test(d)) return "coil";
    // Capacitores (ASRock PC/CE/C/IEC/PCN/KCN, Gigabyte EC/BC/C/UBC/LAC, MSI C/PC/EC)
    if (/^(PC|EC|CE|TC|BC|SC|C|IEC|PCE|PCN|KCN|AC|DC|LC|UC|HC)\d/.test(u) || /^(U|LA|LAB|LAU|LED|M|P|D|V|A|S)?B?C\d/.test(u) || /^C_/.test(u) || /^C0(201|402|603|805|1206)|CAP|ELEC/.test(d)) return "cap";
    // MOSFETs / Transistores / Diodos (ASRock PQ/CQ/Q/PD/D, Gigabyte DQ/Q/D, MSI Q/PQ/D)
    if (/^(PQ|DQ|CQ|PD|Q|D|ZD|TVS|LED|CR|MOS|ESD|DA|DB|UQ|HQ|AQ)\d/.test(u) || /^DQ_/.test(u) || /MOSFET|DIODE|SOT23|DRMOS|TO252|DFN5X6/.test(d)) return "mos";
    // Chipset, CIs, BIOS, Super I/O, CPU
    if (/^(PU|UP|HU|U|IC|PCH|CPU|GPU|BIOS|M_BIOS|B_BIOS|SPI|SIO|EC|ECD_|MEM|VRAM|M_)/.test(u) || /BGA|QFN|TQFP|LQFP|SOIC|LGA|AM4|PCH|WSON/.test(d)) return "ic";
    // Resistores / Redes resistivas / Fusíveis (ASRock PR/RP/HR/RN/R/F/UF/U3F/KF, MSI R/PR)
    if (/^(PR|RP|RN|HR|RCR|R|SHUNT|F|PF|FU|UF|U3F|KF|AF)\d/.test(u) || /^R_/.test(u) || /^R0(201|402|603|805)|POLYSWITCH|RES|R8P4R/.test(d)) return "res";
    // Cristais / Bateria
    if (/^(Y|X|XTAL|LKX|BAT)\d/.test(u) || /XTAL|CRYSTAL|CR2032|25MHZ|32K/.test(d)) return "other";
    // Conectores / Slots
    if (/^(J|CN|CON|P|JP|ATX|EPS|PCI|PCIE|DIMM|DDR|SATA|USB|HDMI|DP|M2|FAN|FP|F_|IO_|AUD|LAN|SYS_FAN|CPU_FAN|COM|LPT|KB|VGA|DVI|HD_AUDIO|PANEL)/.test(u)) return "conn";
    return "other";
  }

  // ==================== INFLADOR DE BOARDVIEW REAL COMPACTO ====================
  function inflateRealBoard(raw) {
    const nets = raw.nets || [];
    const allPins = [];
    const parts = (raw.parts || []).map((arr) => {
      // [ref, dev, sideIdx, x, y, w, h, pinStart, pinCount]
      const ref = arr[0];
      const dev = arr[1] || "";
      const side = arr[2] === 1 ? "bottom" : "top";
      const x = arr[3], y = arr[4], w = arr[5], h = arr[6];
      const pinStart = arr[7] || 0, pinCount = arr[8] || 0;
      const type = classifyPartRef(ref, dev);
      const compPins = [];
      const netSet = new Set();
      for (let k = 0; k < pinCount; k++) {
        const pr = raw.pins[pinStart + k];
        if (!pr) continue;
        const netName = pr[3] >= 0 && pr[3] < nets.length ? nets[pr[3]] : "";
        const pinObj = { x: pr[0], y: pr[1], num: pr[2], net: netName, partName: ref, side };
        compPins.push(pinObj);
        allPins.push(pinObj);
        if (netName) netSet.add(netName);
      }
      return {
        ref,
        dev,
        title: dev ? `${ref} — ${dev}` : `${COMP_TYPES[type]?.label || "Componente"} (${ref})`,
        type,
        side,
        x, y, w, h,
        pins: compPins,
        nets: Array.from(netSet)
      };
    });

    // Ordenar da maior área para a menor para que peças pequenas fiquem sempre visíveis por cima
    parts.sort((a, b) => (b.w * b.h) - (a.w * a.h));

    const outline = (raw.outline && raw.outline.length >= 3)
      ? raw.outline
      : [[0, 0], [raw.w || 10000, 0], [raw.w || 10000, raw.h || 8000], [0, raw.h || 8000], [0, 0]];

    return {
      id: raw.id,
      brand: raw.brand || "Placa Real",
      socket: raw.socket || "",
      chipset: raw.chipset || "",
      name: raw.name,
      subtitle: `${raw.socket || ""} (${raw.chipset || ""}) • ${parts.length.toLocaleString("pt-BR")} peças reais • ${allPins.length.toLocaleString("pt-BR")} pinos/pads • ${nets.length.toLocaleString("pt-BR")} malhas`,
      source: raw.source || "BoardView Real de Fábrica",
      isRealBoardView: true,
      bounds: { minX: 0, maxX: raw.w || 10000, minY: 0, maxY: raw.h || 8000 },
      outline,
      parts,
      pins: allPins
    };
  }

  // ==================== PARSERS DE ARQUIVOS BOARDVIEW LOCAIS ====================
  function bytesToLatin1(u8) {
    let out = "";
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) {
      out += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    }
    return out;
  }

  function decodeLandrexBrd(u8) {
    if (u8.length > 4 && u8[0] === 0x23 && u8[1] === 0xe2 && u8[2] === 0x63 && u8[3] === 0x28) {
      const dec = new Uint8Array(u8.length);
      for (let i = 0; i < u8.length; i++) {
        const x = u8[i];
        dec[i] = (x === 13 || x === 10 || x === 0) ? x : ((~(((x >> 6) & 3) | ((x << 2) & 0xff))) & 0xff);
      }
      return bytesToLatin1(dec);
    }
    return bytesToLatin1(u8);
  }

  function decodeBdv(u8) {
    const dec = new Uint8Array(u8.length);
    let count = 0xa0;
    for (let i = 0; i < u8.length; i++) {
      if (u8[i] === 13 && i + 1 < u8.length && u8[i + 1] === 10) count++;
      const x = u8[i];
      dec[i] = (x === 13 || x === 10 || x === 0) ? x : ((count - x) & 0xff);
      if (count > 285) count = 159;
    }
    return bytesToLatin1(dec);
  }

  function parseLandrexBrd(text, fileName) {
    const lines = text.split(/\r?\n/);
    let block = 0;
    const outline = [], parts = [], pins = [], nails = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line === "str_length:") { block = 1; continue; }
      if (line === "var_data:") { block = 2; continue; }
      if (line === "Format:" || line === "format:") { block = 3; continue; }
      if (line === "Parts:" || line === "Pins1:") { block = 4; continue; }
      if (line === "Pins:" || line === "Pins2:") { block = 5; continue; }
      if (line === "Nails:") { block = 6; continue; }
      const tok = line.split(/\s+/);
      if (block === 3 && tok.length >= 2) {
        const x = parseInt(tok[0], 10), y = parseInt(tok[1], 10);
        if (!isNaN(x) && !isNaN(y)) outline.push([x, y]);
      } else if (block === 4 && tok.length >= 3) {
        const name = tok[0], tmp = parseInt(tok[1], 10) || 0;
        const side = (tmp === 1 || (tmp >= 4 && tmp < 8)) ? "top" : (tmp === 2 || tmp >= 8) ? "bottom" : "both";
        parts.push({ name, side, type: classifyPartRef(name), pins: [] });
      } else if (block === 5 && tok.length >= 4) {
        const x = parseInt(tok[0], 10), y = parseInt(tok[1], 10);
        const probe = parseInt(tok[2], 10) || 0, partIdx = (parseInt(tok[3], 10) || 1) - 1;
        if (!isNaN(x) && !isNaN(y)) pins.push({ x, y, probe, partIdx, net: tok[4] || "", num: "" });
      } else if (block === 6 && tok.length >= 5) {
        nails.push({ probe: parseInt(tok[0], 10) || 0, net: tok[4] || "" });
      }
    }
    const nailNetMap = new Map();
    nails.forEach((n) => { if (n.net) nailNetMap.set(n.probe, n.net); });
    pins.forEach((p) => {
      if (!p.net && nailNetMap.has(p.probe)) p.net = nailNetMap.get(p.probe);
      if (p.partIdx >= 0 && p.partIdx < parts.length) {
        const part = parts[p.partIdx];
        p.num = String(part.pins.length + 1);
        p.partName = part.name;
        p.side = part.side;
        part.pins.push(p);
      }
    });
    return finalizeParsedBoard(fileName, "BoardView (.brd Landrex)", outline, parts, pins);
  }

  function parseBrd2(text, fileName) {
    const lines = text.split(/\r?\n/);
    let block = 0;
    const outline = [], nets = new Map(), parts = [], pins = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("BRDOUT:")) { block = 1; continue; }
      if (line.startsWith("NETS:")) { block = 2; continue; }
      if (line.startsWith("PARTS:")) { block = 3; continue; }
      if (line.startsWith("PINS:")) { block = 4; continue; }
      if (line.startsWith("NAILS:")) { block = 5; continue; }
      const tok = line.split(/\s+/);
      if (block === 1 && tok.length >= 2) {
        const x = parseInt(tok[0], 10), y = parseInt(tok[1], 10);
        if (!isNaN(x) && !isNaN(y)) outline.push([x, y]);
      } else if (block === 2 && tok.length >= 2) {
        nets.set(parseInt(tok[0], 10), tok[1]);
      } else if (block === 3 && tok.length >= 7) {
        const x1 = parseInt(tok[1], 10), y1 = parseInt(tok[2], 10), x2 = parseInt(tok[3], 10), y2 = parseInt(tok[4], 10);
        const s = parseInt(tok[6], 10) || 0;
        parts.push({ name: tok[0], side: s === 1 ? "top" : s === 2 ? "bottom" : "both", startPin: parseInt(tok[5], 10) || 0, box: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)], type: classifyPartRef(tok[0]), pins: [] });
      } else if (block === 4 && tok.length >= 4) {
        const x = parseInt(tok[0], 10), y = parseInt(tok[1], 10), s = parseInt(tok[3], 10) || 0;
        if (!isNaN(x) && !isNaN(y)) pins.push({ x, y, net: nets.get(parseInt(tok[2], 10)) || "", side: s === 1 ? "top" : s === 2 ? "bottom" : "both", num: "", partName: "" });
      }
    }
    for (let i = 0; i < parts.length; i++) {
      const start = parts[i].startPin, end = i + 1 < parts.length ? parts[i + 1].startPin : pins.length;
      for (let j = start; j < end && j < pins.length; j++) {
        pins[j].partName = parts[i].name;
        pins[j].num = String(j - start + 1);
        parts[i].pins.push(pins[j]);
      }
    }
    return finalizeParsedBoard(fileName, "BoardView (.brd BRD2)", outline, parts, pins);
  }

  function parseBdvOrAsc(text, fileName, formatLabel) {
    const lines = text.split(/\r?\n/);
    let block = 0, currentPart = null;
    const outline = [], parts = [], pins = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line === "<<format.asc>>") { block = 1; continue; }
      if (line === "<<pins.asc>>") { block = 2; continue; }
      if (line === "<<nails.asc>>") { block = 3; continue; }
      if (block === 1) {
        const m = line.match(/^(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/);
        if (m) outline.push([Math.round(parseFloat(m[1]) * 1000), Math.round(parseFloat(m[2]) * 1000)]);
      } else if (block === 2) {
        if (line.startsWith("Part ")) {
          const tok = line.split(/\s+/);
          const name = tok[1] || `PART_${parts.length + 1}`;
          currentPart = { name, side: line.includes("(B)") ? "bottom" : "top", type: classifyPartRef(name), pins: [] };
          parts.push(currentPart);
        } else if (currentPart) {
          const tok = line.split(/\s+/);
          if (tok.length >= 6 && !isNaN(parseFloat(tok[2])) && !isNaN(parseFloat(tok[3]))) {
            const pin = { num: tok[1], x: Math.round(parseFloat(tok[2]) * 1000), y: Math.round(parseFloat(tok[3]) * 1000), net: tok[5] || "", side: currentPart.side, partName: currentPart.name };
            pins.push(pin);
            currentPart.pins.push(pin);
          }
        }
      }
    }
    return finalizeParsedBoard(fileName, formatLabel, outline, parts, pins);
  }

  function parseBvr(text, fileName) {
    const lines = text.split(/\r?\n/);
    let block = 0;
    const outline = [], partMap = new Map(), pins = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith("BVRAW")) continue;
      if (line === "<<Layout>>") { block = 1; continue; }
      if (line === "<<Pin>>") { block = 2; continue; }
      if (line === "<<Nail>>") { block = 3; continue; }
      if (block === 1) {
        const m = line.match(/^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/);
        if (m) outline.push([Math.round(parseFloat(m[1]) * 1000), Math.round(parseFloat(m[2]) * 1000)]);
      } else if (block === 2) {
        const cols = line.split("\t");
        if (cols.length >= 7 && !isNaN(parseFloat(cols[5])) && !isNaN(parseFloat(cols[6]))) {
          const partName = cols[1].trim() || "PART";
          const side = cols[3] && cols[3].includes("B") ? "bottom" : "top";
          if (!partMap.has(partName)) partMap.set(partName, { name: partName, side, type: classifyPartRef(partName), pins: [] });
          const pt = partMap.get(partName);
          const pin = { num: cols[2].trim() || String(pt.pins.length + 1), x: Math.round(parseFloat(cols[5]) * 1000), y: Math.round(parseFloat(cols[6]) * 1000), net: (cols[4] || "").trim(), side, partName };
          pins.push(pin);
          pt.pins.push(pin);
        }
      }
    }
    return finalizeParsedBoard(fileName, "BoardView (.bvr)", outline, Array.from(partMap.values()), pins);
  }

  function parseGenCad(text, fileName) {
    const lines = text.split(/\r?\n/);
    let sec = "", curShape = null, curSig = "";
    const shapes = new Map(), comps = [], pinNet = new Map();
    let cRef = null, cX = 0, cY = 0, cSide = "top", cRot = 0, cShape = "", cDev = "", cMirrorY = false;
    const flush = () => {
      if (cRef) comps.push({ ref: cRef, x: cX, y: cY, side: cSide, rot: cRot, shape: cShape, dev: cDev, mirrorY: cMirrorY });
      cRef = null; cShape = ""; cDev = ""; cX = 0; cY = 0; cRot = 0; cSide = "top"; cMirrorY = false;
    };
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("$")) {
        if (sec === "$COMPONENTS") flush();
        sec = line.split(/\s+/)[0].toUpperCase();
        continue;
      }
      if (sec === "$SHAPES") {
        if (line.startsWith("SHAPE ")) { curShape = line.slice(6).trim().split(/\s+/)[0]; if (!shapes.has(curShape)) shapes.set(curShape, []); }
        else if (line.startsWith("PIN ") && curShape) {
          const t = line.split(/\s+/);
          if (t.length >= 5) shapes.get(curShape).push({ num: t[1], lx: parseFloat(t[3]) || 0, ly: parseFloat(t[4]) || 0 });
        }
      } else if (sec === "$COMPONENTS") {
        if (line.startsWith("COMPONENT ")) { flush(); cRef = line.slice(10).trim().split(/\s+/)[0]; }
        else if (line.startsWith("PLACE ")) { const t = line.split(/\s+/); cX = parseFloat(t[1]) || 0; cY = parseFloat(t[2]) || 0; }
        else if (line.startsWith("LAYER ")) { cSide = line.toUpperCase().includes("BOTTOM") ? "bottom" : "top"; }
        else if (line.startsWith("ROTATION ")) { cRot = parseFloat(line.split(/\s+/)[1]) || 0; }
        else if (line.startsWith("SHAPE ")) { cShape = line.split(/\s+/)[1] || ""; cMirrorY = line.toUpperCase().includes("MIRRORY"); }
        else if (line.startsWith("DEVICE ")) { cDev = line.slice(7).trim(); }
      } else if (sec === "$SIGNALS") {
        if (line.startsWith("SIGNAL ")) curSig = line.slice(7).trim().split(/\s+/)[0];
        else if (line.startsWith("NODE ") && curSig) {
          const t = line.split(/\s+/);
          if (t.length >= 3) pinNet.set(`${t[1]}|${t[2]}`, curSig);
        }
      }
    }
    flush();

    const parts = [], pins = [];
    for (const c of comps) {
      const sp = shapes.get(c.shape);
      if (!sp || !sp.length) continue;
      const rad = (c.rot * Math.PI) / 180, ct = Math.cos(rad), st = Math.sin(rad);
      const pt = { name: c.ref, dev: c.dev || c.shape, side: c.side, type: classifyPartRef(c.ref, c.dev), pins: [] };
      for (const p of sp) {
        const lx = c.mirrorY ? -p.lx : p.lx;
        const wx = c.x + lx * ct - p.ly * st;
        const wy = -(c.y + lx * st + p.ly * ct);
        const pinObj = { x: wx, y: wy, num: p.num, net: pinNet.get(`${c.ref}|${p.num}`) || "", side: c.side, partName: c.ref };
        pt.pins.push(pinObj);
        pins.push(pinObj);
      }
      parts.push(pt);
    }
    return finalizeParsedBoard(fileName, "BoardView (GenCAD 1.4 .cad)", [], parts, pins);
  }

  function computeTrimmedBox(pins) {
    const xs = pins.map((p) => p.x).sort((a, b) => a - b);
    const ys = pins.map((p) => p.y).sort((a, b) => a - b);
    const n = xs.length;
    const q1x = xs[Math.floor(n * 0.25)], q3x = xs[Math.floor(n * 0.75)];
    const q1y = ys[Math.floor(n * 0.25)], q3y = ys[Math.floor(n * 0.75)];
    const iqrx = Math.max(q3x - q1x, 1e-3), iqry = Math.max(q3y - q1y, 1e-3);
    const fx1 = q1x - 0.85 * iqrx, fx2 = q3x + 0.85 * iqrx;
    const fy1 = q1y - 0.85 * iqry, fy2 = q3y + 0.85 * iqry;
    let cx = xs.filter((v) => v >= fx1 && v <= fx2);
    let cy = ys.filter((v) => v >= fy1 && v <= fy2);
    if (cx.length < n / 2) cx = xs;
    if (cy.length < n / 2) cy = ys;
    const padX = Math.max((cx[cx.length - 1] - cx[0]) * 0.04, 15);
    const padY = Math.max((cy[cy.length - 1] - cy[0]) * 0.04, 15);
    return [cx[0] - padX, cy[0] - padY, cx[cx.length - 1] + padX, cy[cy.length - 1] + padY];
  }

  function parseAsrockFzText(text, fileName) {
    const lines = text.split(/\r?\n/);
    const partsMap = new Map();
    const outlineSegs = [];
    let section = "", gRefCol = 15, gSubCol = 13;

    for (const rawLine of lines) {
      if (!rawLine) continue;
      if (rawLine.startsWith("A!")) {
        const hdr = rawLine.split("!");
        if (rawLine.startsWith("A!REFDES!")) section = "PARTS";
        else if (rawLine.startsWith("A!NET_NAME!")) section = "PINS";
        else if (rawLine.startsWith("A!GRAPHIC_DATA_NAME!")) {
          section = "GFX";
          hdr.forEach((h, idx) => {
            if (h === "REFDES") gRefCol = idx;
            if (h === "SUBCLASS") gSubCol = idx;
          });
        } else if (rawLine.startsWith("A!CLASS!SUBCLASS!")) section = "OUTLINE";
        else section = "";
        continue;
      }
      if (!rawLine.startsWith("S!")) continue;
      const c = rawLine.split("!");
      if (section === "PARTS" && c.length >= 8) {
        const r = c[1].trim();
        if (!r || partsMap.has(r)) continue;
        partsMap.set(r, {
          name: r,
          dev: c[3].trim(),
          side: c[4].trim().toUpperCase() === "YES" ? "bottom" : "top",
          type: classifyPartRef(r, c[3].trim()),
          pins: [],
          silk: null
        });
      } else if (section === "PINS" && c.length >= 7) {
        const net = c[1].trim(), r = c[2].trim(), pnum = c[3].trim();
        const px = parseFloat(c[5]) || 0, py = parseFloat(c[6]) || 0;
        if (!r) continue;
        if (!partsMap.has(r)) {
          partsMap.set(r, { name: r, dev: "", side: "top", type: classifyPartRef(r, ""), pins: [], silk: null });
        }
        const pt = partsMap.get(r);
        pt.pins.push({ x: px, y: py, num: pnum || String(pt.pins.length + 1), net, partName: r, side: pt.side });
      } else if (section === "GFX" && c.length > gRefCol) {
        const sub = c[gSubCol].trim();
        if (sub !== "SILKSCREEN_TOP" && sub !== "SILKSCREEN_BOTTOM") continue;
        const r = c[gRefCol].trim();
        const pt = partsMap.get(r);
        if (!pt) continue;
        const gType = c[1].trim();
        const d1 = parseFloat(c[4]) || 0, d2 = parseFloat(c[5]) || 0, d3 = parseFloat(c[6]) || 0, d4 = parseFloat(c[7]) || 0;
        const addPt = (gx, gy) => {
          if (!pt.silk) pt.silk = [gx, gy, gx, gy];
          else {
            if (gx < pt.silk[0]) pt.silk[0] = gx;
            if (gy < pt.silk[1]) pt.silk[1] = gy;
            if (gx > pt.silk[2]) pt.silk[2] = gx;
            if (gy > pt.silk[3]) pt.silk[3] = gy;
          }
        };
        if (gType === "LINE" || gType === "RECTANGLE") {
          addPt(d1, d2); addPt(d3, d4);
        } else if (gType === "ARC") {
          addPt(d1, d2); addPt(d3, d4);
          const cx = parseFloat(c[8]) || 0, cy = parseFloat(c[9]) || 0, rad = parseFloat(c[10]) || 0;
          if (rad > 0 && rad < 600 && Math.abs(d1 - d3) < 1 && Math.abs(d2 - d4) < 1) {
            addPt(cx - rad, cy - rad); addPt(cx + rad, cy + rad);
          }
        }
      } else if (section === "OUTLINE" && c.length >= 10) {
        if (c[1].trim() === "BOARD GEOMETRY" && c[2].trim() === "OUTLINE") {
          outlineSegs.push([parseFloat(c[6]) || 0, parseFloat(c[7]) || 0, parseFloat(c[8]) || 0, parseFloat(c[9]) || 0]);
        }
      }
    }

    let maxY = -Infinity;
    outlineSegs.forEach((s) => { if (s[1] > maxY) maxY = s[1]; if (s[3] > maxY) maxY = s[3]; });
    partsMap.forEach((pt) => {
      pt.pins.forEach((p) => { if (p.y > maxY) maxY = p.y; });
      if (pt.silk && pt.silk[3] > maxY) maxY = pt.silk[3];
    });
    if (!isFinite(maxY)) maxY = 0;

    const parts = [], allPins = [];
    partsMap.forEach((pt) => {
      if (!pt.pins.length) return;
      if (/^(HEATSINK|MOS_HEATSINK|PCH_HS|JPCHHS|JMOSHS|U300_1|U1_3)$/i.test(pt.name)) return;
      let px1 = Infinity, py1 = Infinity, px2 = -Infinity, py2 = -Infinity;
      pt.pins.forEach((p) => {
        p.y = maxY - p.y;
        if (p.x < px1) px1 = p.x; if (p.x > px2) px2 = p.x;
        if (p.y < py1) py1 = p.y; if (p.y > py2) py2 = p.y;
        allPins.push(p);
      });
      if (pt.silk) {
        const sx1 = pt.silk[0], sy1 = maxY - pt.silk[3], sx2 = pt.silk[2], sy2 = maxY - pt.silk[1];
        const sw = sx2 - sx1, sh = sy2 - sy1;
        const maxAllow = pt.pins.length >= 20 ? 7000 : 1200;
        if (sw > 1 && sh > 1 && sw <= maxAllow && sh <= maxAllow) {
          pt.box = [Math.min(px1, sx1), Math.min(py1, sy1), Math.max(px2, sx2), Math.max(py2, sy2)];
        }
      }
      parts.push(pt);
    });

    let outline = [];
    if (outlineSegs.length) {
      let ox1 = Infinity, oy1 = Infinity, ox2 = -Infinity, oy2 = -Infinity;
      outlineSegs.forEach((s) => {
        const fy1 = maxY - s[1], fy2 = maxY - s[3];
        if (s[0] < ox1) ox1 = s[0]; if (s[0] > ox2) ox2 = s[0];
        if (s[2] < ox1) ox1 = s[2]; if (s[2] > ox2) ox2 = s[2];
        if (fy1 < oy1) oy1 = fy1; if (fy1 > oy2) oy2 = fy1;
        if (fy2 < oy1) oy1 = fy2; if (fy2 > oy2) oy2 = fy2;
      });
      outline = [[ox1, oy1], [ox2, oy1], [ox2, oy2], [ox1, oy2], [ox1, oy1]];
    }
    return finalizeParsedBoard(fileName, "BoardView (.fz)", outline, parts, allPins);
  }

  function finalizeParsedBoard(name, source, outline, parts, pins) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const expand = (x, y) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; };
    outline.forEach(([x, y]) => expand(x, y));
    pins.forEach((p) => expand(p.x, p.y));
    if (!isFinite(minX)) throw new Error("Nenhum componente ou pino válido encontrado neste arquivo.");

    const padMargin = Math.max(8, (maxX - minX) * 0.0028);
    const cleanParts = parts.filter((pt) => pt.pins.length > 0 || pt.box).map((pt) => {
      let x1, y1, x2, y2;
      if (pt.pins.length >= 400) {
        [x1, y1, x2, y2] = computeTrimmedBox(pt.pins);
      } else if (pt.box) {
        [x1, y1, x2, y2] = pt.box;
      } else {
        x1 = Infinity; y1 = Infinity; x2 = -Infinity; y2 = -Infinity;
        pt.pins.forEach((p) => { if (p.x < x1) x1 = p.x; if (p.x > x2) x2 = p.x; if (p.y < y1) y1 = p.y; if (p.y > y2) y2 = p.y; });
        x1 -= padMargin; y1 -= padMargin; x2 += padMargin; y2 += padMargin;
      }
      return {
        ref: pt.name,
        dev: pt.dev || "",
        title: pt.dev ? `${pt.name} — ${pt.dev}` : `${COMP_TYPES[pt.type]?.label || "Componente"} (${pt.name})`,
        type: pt.type,
        side: pt.side || "top",
        x: x1, y: y1, w: Math.max(x2 - x1, padMargin * 2), h: Math.max(y2 - y1, padMargin * 2),
        pins: pt.pins,
        nets: Array.from(new Set(pt.pins.map((p) => p.net).filter(Boolean)))
      };
    });

    cleanParts.sort((a, b) => (b.w * b.h) - (a.w * a.h));
    const finalOutline = outline.length >= 3 ? outline : [[minX, minY], [maxX, minY], [maxX, maxY], [minX, maxY], [minX, minY]];
    return {
      id: `custom-bv-${Date.now()}`,
      brand: "Minha Biblioteca",
      socket: "Personalizado",
      chipset: "",
      name: name.replace(/\.(brd|bdv|asc|bvr|cad|fz|bv|json)$/i, ""),
      subtitle: `${cleanParts.length.toLocaleString("pt-BR")} componentes • ${pins.length.toLocaleString("pt-BR")} pinos/pads`,
      source,
      isRealBoardView: true,
      bounds: { minX, maxX, minY, maxY },
      outline: finalOutline,
      parts: cleanParts,
      pins
    };
  }

  function compactRealBoard(board) {
    const b = board.bounds || { minX: 0, maxX: 10000, minY: 0, maxY: 10000 };
    const spanX = Math.max(b.maxX - b.minX, 1);
    const spanY = Math.max(b.maxY - b.minY, 1);
    const sc = 10000 / Math.max(spanX, spanY);
    const w = Math.round(spanX * sc);
    const h = Math.round(spanY * sc);
    const outline = (board.outline || []).map(([x, y]) => [Math.round((x - b.minX) * sc), Math.round((y - b.minY) * sc)]);
    const netMap = new Map(), nets = [];
    const pins = [], parts = [];
    for (const pt of board.parts) {
      const pStart = pins.length;
      for (const pn of (pt.pins || [])) {
        let ni = -1;
        if (pn.net) {
          if (!netMap.has(pn.net)) { netMap.set(pn.net, nets.length); nets.push(pn.net); }
          ni = netMap.get(pn.net);
        }
        pins.push([Math.round((pn.x - b.minX) * sc), Math.round((pn.y - b.minY) * sc), pn.num || "1", ni]);
      }
      parts.push([
        pt.ref, pt.dev || "", pt.side === "bottom" ? 1 : 0,
        Math.round((pt.x - b.minX) * sc), Math.round((pt.y - b.minY) * sc),
        Math.max(14, Math.round(pt.w * sc)), Math.max(14, Math.round(pt.h * sc)),
        pStart, pins.length - pStart
      ]);
    }
    return {
      id: board.id,
      brand: board.brand || "Minha Biblioteca",
      name: board.name,
      socket: board.socket || "Minha Biblioteca",
      chipset: board.chipset || "",
      source: board.source || "BoardView Salvo",
      w, h, outline, parts, pins, nets
    };
  }

  const FZ_KEY_PARITY = [0,1,1,0,1,0,1,0,0,0,1,0,0,1,1,0,1,1,0,1,0,0,0,1,1,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,1,1,0,1];

  function parseFzKeyString(str) {
    const matches = String(str || "").match(/0x[0-9a-fA-F]{1,8}|[0-9a-fA-F]{8}/g);
    if (!matches || matches.length !== 44) return null;
    const out = new Uint32Array(44);
    for (let i = 0; i < 44; i++) out[i] = parseInt(matches[i], 16) >>> 0;
    return out;
  }

  function validateFzKey(keyArr) {
    if (!keyArr || keyArr.length !== 44) return false;
    for (let i = 0; i < 44; i++) {
      let tmp = keyArr[i] >>> 0;
      tmp ^= tmp >>> 16;
      tmp ^= tmp >>> 8;
      tmp ^= tmp >>> 4;
      tmp ^= tmp >>> 2;
      tmp ^= tmp >>> 1;
      tmp = (~tmp) & 1;
      if (tmp !== FZ_KEY_PARITY[i]) return false;
    }
    return true;
  }

  function rotl32(a, b) {
    const s = b & 31;
    return ((a << s) | (a >>> (32 - s))) >>> 0;
  }

  function decodeFzRc6(u8, key) {
    const out = new Uint8Array(u8.length);
    const ibuf = new Uint8Array(16);
    let A = 0, B = 0, C = 0, D = 0;
    for (let pos = 0; pos < u8.length; pos++) {
      B = (B + key[0]) >>> 0;
      D = (D + key[1]) >>> 0;
      for (let i = 1; i <= 20; i++) {
        const t = rotl32(Math.imul(B, (2 * B + 1) >>> 0) >>> 0, 5);
        const u = rotl32(Math.imul(D, (2 * D + 1) >>> 0) >>> 0, 5);
        A = (rotl32((A ^ t) >>> 0, u) + key[2 * i]) >>> 0;
        C = (rotl32((C ^ u) >>> 0, t) + key[2 * i + 1]) >>> 0;
        const tmp = A; A = B; B = C; C = D; D = tmp;
      }
      A = (A + key[42]) >>> 0;
      const cur = u8[pos];
      out[pos] = (cur ^ (A & 0xff)) & 0xff;
      for (let k = 0; k < 15; k++) ibuf[k] = ibuf[k + 1];
      ibuf[15] = cur;
      A = (ibuf[0] | (ibuf[1] << 8) | (ibuf[2] << 16) | (ibuf[3] << 24)) >>> 0;
      B = (ibuf[4] | (ibuf[5] << 8) | (ibuf[6] << 16) | (ibuf[7] << 24)) >>> 0;
      C = (ibuf[8] | (ibuf[9] << 8) | (ibuf[10] << 16) | (ibuf[11] << 24)) >>> 0;
      D = (ibuf[12] | (ibuf[13] << 8) | (ibuf[14] << 16) | (ibuf[15] << 24)) >>> 0;
    }
    return out;
  }

  async function decompressZlibSlice(u8Slice) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Seu navegador não suporta descompressão nativa de .fz (atualize Chrome/Edge).");
    }
    // Tenta zlib completo ('deflate') e fallback para raw deflate pulando 2 bytes de cabeçalho
    try {
      const ds = new DecompressionStream("deflate");
      const w = ds.writable.getWriter();
      w.write(u8Slice);
      w.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return bytesToLatin1(new Uint8Array(buf));
    } catch {
      const raw = u8Slice.length > 2 && u8Slice[0] === 0x78 ? u8Slice.subarray(2) : u8Slice;
      const ds = new DecompressionStream("deflate-raw");
      const w = ds.writable.getWriter();
      w.write(raw);
      w.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return bytesToLatin1(new Uint8Array(buf));
    }
  }

  function applyFzDescrToBoard(board, descrText) {
    if (!descrText) return;
    const descMap = new Map();
    const lines = descrText.split(/\r?\n/);
    for (let i = 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith("s")) continue;
      const cols = line.split("\t");
      if (cols.length < 4) continue;
      const desc = (cols[1] || "").trim();
      const locs = (cols[3] || "").trim().split(/[\s,]+/).filter(Boolean);
      if (!desc || !locs.length) continue;
      for (const ref of locs) descMap.set(ref.toUpperCase(), desc);
    }
    if (!descMap.size) return;
    for (const pt of board.parts) {
      const d = descMap.get(pt.ref.toUpperCase());
      if (d) {
        pt.dev = pt.dev ? `${d} (${pt.dev})` : d;
        pt.title = `${pt.ref} — ${pt.dev}`;
      }
    }
  }

  async function parseBoardViewBuffer(arrayBuffer, fileName, options) {
    const u8 = new Uint8Array(arrayBuffer);
    const opts = options || {};
    const isFzExt = fileName.toLowerCase().endsWith(".fz");
    const hasUnencZlibAt4 = u8.length > 8 && u8[4] === 0x78 && (u8[5] === 0x9c || u8[5] === 0xda || u8[5] === 0x01 || u8[5] === 0x5e);

    if (isFzExt || hasUnencZlibAt4) {
      let decoded = u8;
      let isEncryptedFz = false;

      if (!hasUnencZlibAt4 && !(u8.length > 4 && u8[0] === 0x78)) {
        // Verifica se é texto puro A!REFDES!
        const headAscii = bytesToLatin1(u8.subarray(0, Math.min(256, u8.length)));
        if (headAscii.includes("A!REFDES!") || headAscii.includes("A!UNIT!")) {
          return parseAsrockFzText(bytesToLatin1(u8).replace(/,/g, "."), fileName);
        }
        isEncryptedFz = true;
        const keyArr = opts.fzKey ? parseFzKeyString(opts.fzKey) : null;
        if (!keyArr || !validateFzKey(keyArr)) {
          const err = new Error("Este arquivo .fz da ASUS é criptografado. Configure sua chave FZKey (igual no OpenBoardView) clicando no botão 🔑 FZKey.");
          err.code = "FZ_KEY_REQUIRED";
          throw err;
        }
        decoded = decodeFzRc6(u8, keyArr);
      }

      // Split OpenBoardView (content + descr opcional)
      let contentText = null;
      let descrText = null;
      if (decoded.length > 12) {
        const view = new DataView(decoded.buffer, decoded.byteOffset, decoded.byteLength);
        const descrLen = view.getUint32(decoded.length - 4, true);
        if (descrLen > 0 && descrLen < decoded.length - 8) {
          const contentEnd = decoded.length - descrLen + 4;
          if (contentEnd > 6 && contentEnd <= decoded.length && decoded[4] === 0x78) {
            try {
              contentText = await decompressZlibSlice(decoded.subarray(4, contentEnd));
              if (contentEnd < decoded.length - 4 && decoded[contentEnd] === 0x78) {
                try { descrText = await decompressZlibSlice(decoded.subarray(contentEnd, decoded.length - 4)); } catch {}
              }
            } catch {}
          }
        }
      }

      // Fallback para ASRock .fz padrão (zlib único começando em [4..] ou [0..])
      if (!contentText) {
        if (decoded.length > 8 && decoded[4] === 0x78) {
          contentText = await decompressZlibSlice(decoded.subarray(4));
        } else if (decoded.length > 4 && decoded[0] === 0x78) {
          contentText = await decompressZlibSlice(decoded);
        }
      }

      if (contentText && (contentText.includes("A!REFDES!") || contentText.includes("A!NET_NAME!"))) {
        const board = parseAsrockFzText(contentText.replace(/,/g, "."), fileName);
        board.source = isEncryptedFz ? "BoardView (.fz ASUS)" : "BoardView (.fz)";
        if (descrText) applyFzDescrToBoard(board, descrText);
        return board;
      }

      const err = new Error(isEncryptedFz
        ? "A chave FZKey configurada não conseguiu decodificar este .fz. Confira se os 44 blocos hexadecimais da sua FZKey estão corretos."
        : "Não foi possível descompactar este arquivo .fz.");
      if (isEncryptedFz) err.code = "FZ_KEY_REQUIRED";
      throw err;
    }

    const rawLatin = bytesToLatin1(u8);
    if (rawLatin.trimStart().startsWith("{")) {
      const obj = JSON.parse(new TextDecoder("utf-8").decode(u8));
      if (obj.parts && obj.pins && obj.nets) return inflateRealBoard(obj);
      if (obj.parts && obj.bounds) return obj;
    }
    if (rawLatin.includes("GENCAD") && rawLatin.includes("$COMPONENTS")) return parseGenCad(rawLatin, fileName);
    if (rawLatin.includes("BVRAW_FORMAT_1")) return parseBvr(rawLatin, fileName);
    if (rawLatin.includes("dd:1.3?,r?-=bb") || fileName.toLowerCase().endsWith(".bdv")) {
      const dec = rawLatin.includes("<<format.asc>>") ? rawLatin : decodeBdv(u8);
      if (dec.includes("<<pins.asc>>")) return parseBdvOrAsc(dec, fileName, "BoardView (.bdv Honhan)");
    }
    if (rawLatin.includes("<<pins.asc>>") || (rawLatin.includes("Part ") && rawLatin.includes("(T)"))) {
      return parseBdvOrAsc("<<pins.asc>>\n" + rawLatin, fileName, "BoardView (.asc ASUS)");
    }
    if (rawLatin.includes("BRDOUT:") && rawLatin.includes("NETS:")) return parseBrd2(rawLatin, fileName);
    const decBrd = decodeLandrexBrd(u8);
    if (decBrd.includes("var_data:") || decBrd.includes("Parts:") || decBrd.includes("Pins:")) return parseLandrexBrd(decBrd, fileName);
    throw new Error("Formato não reconhecido. Use .brd (Landrex/BRD2), .bdv (Honhan), .asc (ASUS), .bvr, .cad (GenCAD), .fz (ASRock/ASUS) ou .json.");
  }

  return {
    COMP_TYPES,
    inflateRealBoard,
    compactRealBoard,
    parseFzKeyString,
    validateFzKey,
    parseBoardViewBuffer
  };
})();
