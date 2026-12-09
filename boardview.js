// ============================================================================
// PinoutLab — Motor Web BoardView (OpenBoardView no navegador) +
// 7 Mapas Interativos de Bancada: AMD (B450/A320, B550/A520, AM5 B650/A620),
// Intel (H61/B75/H81, H110/H310/H510, H610/B660/B760) e GPU (RTX / RX)
// Suporta arquivos reais: .brd (Landrex + BRD2), .bdv, .asc, .bvr e .json
// ============================================================================

window.PinoutBoardView = (function () {
  "use strict";

  const COMP_TYPES = {
    coil:  { label: "Bobinas (L / PL)",         color: "#f59e0b", stroke: "#fef3c7", icon: "🧲" },
    cap:   { label: "Capacitores (C / PC)",     color: "#eab308", stroke: "#fef9c3", icon: "🔋" },
    mos:   { label: "MOSFETs / DrMOS (Q / D)",  color: "#ef4444", stroke: "#fee2e2", icon: "⚡" },
    ic:    { label: "Chipset & CIs (U / PU)",   color: "#8b5cf6", stroke: "#ede9fe", icon: "🧠" },
    res:   { label: "Resistores / Shunts (R)",  color: "#10b981", stroke: "#d1fae5", icon: "〰️" },
    conn:  { label: "Slots & Conectores (J/CN)",color: "#3b82f6", stroke: "#dbeafe", icon: "🔌" },
    other: { label: "Cristais / Bateria",       color: "#14b8a6", stroke: "#ccfbf1", icon: "💎" }
  };

  function classifyPartRef(name) {
    const u = String(name || "").toUpperCase().trim();
    if (/^(PL|L|FB|CH|IND)\d/.test(u) || /^L_/.test(u)) return "coil";
    if (/^(PC|EC|TC|BC|C)\d/.test(u) || /^C_/.test(u)) return "cap";
    if (/^(PQ|PD|Q|D|ZD|TVS|LED|CR|MOS)\d/.test(u)) return "mos";
    if (/^(PU|U|IC|PCH|CPU|GPU|BIOS|SIO|EC|MEM|VRAM|M_|M\d)/.test(u)) return "ic";
    if (/^(PR|RN|RP|R|SHUNT|F|PF|FU)\d/.test(u)) return "res";
    if (/^(J|CN|CON|P|JP|ATX|EPS|PCI|DIMM|SATA|USB|HDMI|DP|M2|BAT|FAN|FP|IO_)/.test(u)) return "conn";
    return "other";
  }

  // ==================== PARSERS REAIS DE BOARDVIEW (.BRD / .BDV / .ASC / .BVR) ====================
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
    return finalizeParsedBoard(fileName, "BoardView Real (.brd Landrex)", outline, parts, pins);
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
    return finalizeParsedBoard(fileName, "BoardView Real (.brd BRD2)", outline, parts, pins);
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
    return finalizeParsedBoard(fileName, "BoardView Real (.bvr)", outline, Array.from(partMap.values()), pins);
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
      if (pt.box) {
        [x1, y1, x2, y2] = pt.box;
      } else {
        x1 = Infinity; y1 = Infinity; x2 = -Infinity; y2 = -Infinity;
        pt.pins.forEach((p) => { if (p.x < x1) x1 = p.x; if (p.x > x2) x2 = p.x; if (p.y < y1) y1 = p.y; if (p.y > y2) y2 = p.y; });
        x1 -= padMargin; y1 -= padMargin; x2 += padMargin; y2 += padMargin;
      }
      return {
        ref: pt.name,
        title: `${COMP_TYPES[pt.type]?.label || "Componente"} — ${pt.name}`,
        type: pt.type,
        side: pt.side || "top",
        x: x1, y: y1, w: Math.max(x2 - x1, padMargin * 2), h: Math.max(y2 - y1, padMargin * 2),
        pins: pt.pins,
        nets: Array.from(new Set(pt.pins.map((p) => p.net).filter(Boolean)))
      };
    });

    return {
      id: `bv-${Date.now()}`,
      group: "custom",
      shortLabel: name.replace(/\.(brd|bdv|asc|bvr|bv|json)$/i, "").slice(0, 22),
      name: name.replace(/\.(brd|bdv|asc|bvr|bv|json)$/i, ""),
      subtitle: `${cleanParts.length.toLocaleString("pt-BR")} componentes • ${pins.length.toLocaleString("pt-BR")} pinos/pads`,
      source,
      isRealBoardView: true,
      bounds: { minX, maxX, minY, maxY },
      outline,
      parts: cleanParts,
      pins,
      powerSequence: []
    };
  }

  function parseBoardViewBuffer(arrayBuffer, fileName) {
    const u8 = new Uint8Array(arrayBuffer);
    const rawLatin = bytesToLatin1(u8);
    if (rawLatin.trimStart().startsWith("{")) {
      const obj = JSON.parse(new TextDecoder("utf-8").decode(u8));
      if (obj.parts && obj.bounds) return obj;
    }
    if (rawLatin.includes("BVRAW_FORMAT_1")) return parseBvr(rawLatin, fileName);
    if (rawLatin.includes("dd:1.3?,r?-=bb") || fileName.toLowerCase().endsWith(".bdv")) {
      const dec = rawLatin.includes("<<format.asc>>") ? rawLatin : decodeBdv(u8);
      if (dec.includes("<<pins.asc>>")) return parseBdvOrAsc(dec, fileName, "BoardView Real (.bdv Honhan)");
    }
    if (rawLatin.includes("<<pins.asc>>") || (rawLatin.includes("Part ") && rawLatin.includes("(T)"))) {
      return parseBdvOrAsc("<<pins.asc>>\n" + rawLatin, fileName, "BoardView Real (.asc ASUS)");
    }
    if (rawLatin.includes("BRDOUT:") && rawLatin.includes("NETS:")) return parseBrd2(rawLatin, fileName);
    const decBrd = decodeLandrexBrd(u8);
    if (decBrd.includes("var_data:") || decBrd.includes("Parts:") || decBrd.includes("Pins:")) return parseLandrexBrd(decBrd, fileName);
    throw new Error("Formato não suportado diretamente. Use .brd (Landrex/BRD2), .bdv (Honhan), .asc (ASUS), .bvr ou .json. (Arquivos .fz/.tvw proprietários exigem conversão no OpenBoardView/BoardViewer).");
  }

  // ==================== CONSTRUTOR DE MAPAS DE PLATAFORMAS POPULARES ====================
  function buildPlatformMotherboard(cfg) {
    const parts = [];
    const pins = [];

    function addComp(c) {
      const compPins = (c.pinDefs || []).map((pd, i) => {
        const p = {
          x: c.x + pd.rx * c.w,
          y: c.y + pd.ry * c.h,
          num: pd.num || String(i + 1),
          net: pd.net,
          partName: c.ref,
          side: c.side || "top"
        };
        pins.push(p);
        return p;
      });
      parts.push({
        ref: c.ref,
        title: c.title,
        type: c.type,
        side: c.side || "top",
        x: c.x, y: c.y, w: c.w, h: c.h,
        voltage: c.voltage || "",
        resistance: c.resistance || "",
        desc: c.desc || "",
        benchTip: c.benchTip || "",
        stage: c.stage || 0,
        nets: Array.from(new Set([...(c.nets || []), ...compPins.map((p) => p.net)])),
        pins: compPins
      });
    }

    // Painel traseiro I/O
    addComp({
      ref: "IO_REAR", title: `Painel Traseiro I/O (${cfg.ioDesc})`, type: "conn",
      x: 30, y: 40, w: 66, h: 310, nets: ["+5V_USB", "+3.3V_MAIN", "GND"], stage: 3,
      voltage: "+5.0V nas USBs (+5VSB em standby se habilitado)",
      resistance: "Linhas D+/D- USB: ~0.45V–0.65V em diodo. Curto aqui vai direto pro Chipset/CPU!",
      desc: `Portas traseiras típicas de placas ${cfg.shortLabel}: ${cfg.ioDesc}.`,
      benchTip: "Sempre teste curto nas linhas D+/D- das portas USB antes de condenar o Chipset ou CPU."
    });

    // EPS 12V 8-pin
    addComp({
      ref: "EPS_8P", title: `Conector EPS 12V ${cfg.epsLabel}`, type: "conn",
      x: 126, y: 34, w: 86, h: 42, stage: 3,
      voltage: "0V standby → +12.0V ligada",
      resistance: "> 500 Ω normal. < 10 Ω = CURTO no MOSFET de Alta / DrMOS do VRM!",
      desc: `Entrada de +12V dedicada ao VRM da CPU (${cfg.socketLabel}).`,
      benchTip: "Fonte desarma ao ligar? Desplugue o EPS 8p: se a placa girar os coolers sem desarmar, o curto está em uma fase do VRM da CPU!",
      pinDefs: [
        { rx: 0.25, ry: 0.25, num: "5-6", net: "+12V_EPS" },
        { rx: 0.75, ry: 0.25, num: "7-8", net: "+12V_EPS" },
        { rx: 0.25, ry: 0.75, num: "1-2", net: "GND" },
        { rx: 0.75, ry: 0.75, num: "3-4", net: "GND" }
      ]
    });

    // Controlador PWM
    addComp({
      ref: "PU1_PWM", title: `Controlador PWM VRM (${cfg.pwmModel})`, type: "ic",
      x: 128, y: 96, w: 62, h: 54, stage: 6,
      voltage: `VCC +5V (ou 3.3V) | EN (VR_ON) ~3.3V | Barramento ${cfg.svidBus}`,
      resistance: "VCC > 200 Ω contra GND",
      desc: `Controla as fases do VRM ${cfg.vcoreNet} e ${cfg.auxRailName}. Recebe comandos ${cfg.svidBus} diretamente da CPU.`,
      benchTip: `Sem tensão nas bobinas do VCore? Confira no PU1: VCC (+5V), VR_ON (~3.3V) e pulsos ${cfg.svidBus} da CPU.`,
      pinDefs: [
        { rx: 0.15, ry: 0.2, num: "VCC", net: "+5V_MAIN" },
        { rx: 0.85, ry: 0.2, num: "EN", net: "VR_ON" },
        { rx: 0.15, ry: 0.8, num: "PWM", net: "PWM_VCORE" },
        { rx: 0.85, ry: 0.8, num: "PG", net: "VRM_PWRGD" }
      ]
    });

    // Capacitores de entrada 12V
    const phases = cfg.vcorePhases || 4;
    for (let i = 0; i < 4; i++) {
      addComp({
        ref: `PC${i + 1}`, title: `Capacitor Sólido Entrada 12V (PC${i + 1} — 16V 270µF)`, type: "cap",
        x: 230 + i * 50, y: 38, w: 30, h: 30, stage: 3,
        voltage: "+12.0V ligada (0V standby)",
        resistance: "> 500 Ω contra GND (mesma malha do EPS 8p)",
        desc: "Filtra o +12V na entrada dos MOSFETs/DrMOS do VRM da CPU.",
        benchTip: "Curto em +12V_EPS pode ser um destes capacitores ou um MOSFET/DrMOS de fase.",
        pinDefs: [{ rx: 0.5, ry: 0.2, num: "+", net: "+12V_EPS" }, { rx: 0.5, ry: 0.8, num: "-", net: "GND" }]
      });
    }

    // Fases principais VCore (ou VCCIN em Haswell!)
    for (let i = 0; i < phases; i++) {
      const bx = 220 + i * 54;
      addComp({
        ref: `PQ${i * 2 + 1}`, title: `${cfg.mosType} Alta — Fase ${i + 1} (PQ${i * 2 + 1})`, type: "mos",
        x: bx, y: 84, w: 38, h: 28, stage: 6,
        voltage: "Dreno: +12V | Saída: Fase (bobina)",
        resistance: "Dreno ↔ Bobina NÃO pode dar ~0 Ω!",
        desc: `Estágio de potência de alta (${cfg.mosType}) da Fase ${i + 1} de ${cfg.vcoreNet}.`,
        benchTip: "Teste clássico: meça continuidade entre o pino +12V do EPS 8p e cada bobina PL1–PL4. Se bipar (~0 Ω), este MOSFET/DrMOS fechou curto!",
        pinDefs: [{ rx: 0.5, ry: 0.15, num: "D", net: "+12V_EPS" }, { rx: 0.15, ry: 0.85, num: "G", net: "PWM_VCORE" }, { rx: 0.85, ry: 0.85, num: "S", net: `PHASE_${i + 1}` }]
      });
      addComp({
        ref: `PQ${i * 2 + 2}`, title: `${cfg.mosType} Baixa — Fase ${i + 1} (PQ${i * 2 + 2})`, type: "mos",
        x: bx, y: 118, w: 38, h: 28, stage: 6,
        voltage: "Dreno: Fase | Source: GND",
        resistance: cfg.vcoreRes,
        desc: `Estágio de baixa (Low-Side) da Fase ${i + 1}.`,
        benchTip: "Sempre meça suspeita de curto no VCore SEM o processador no soquete!",
        pinDefs: [{ rx: 0.5, ry: 0.15, num: "D", net: `PHASE_${i + 1}` }, { rx: 0.15, ry: 0.85, num: "G", net: "PWM_VCORE" }, { rx: 0.85, ry: 0.85, num: "S", net: "GND" }]
      });
      addComp({
        ref: `PL${i + 1}`, title: `Bobina ${cfg.vcoreNet} — Fase ${i + 1} (PL${i + 1})`, type: "coil",
        x: bx, y: 154, w: 42, h: 42, stage: 6,
        voltage: cfg.vcoreVolt,
        resistance: cfg.vcoreRes,
        desc: cfg.vcoreDesc,
        benchTip: cfg.vcoreTip,
        pinDefs: [{ rx: 0.5, ry: 0.18, num: "1", net: `PHASE_${i + 1}` }, { rx: 0.5, ry: 0.82, num: "2", net: cfg.vcoreNet }]
      });
      addComp({
        ref: `PC${i + 10}`, title: `Capacitor Sólido Saída ${cfg.vcoreNet} (PC${i + 10})`, type: "cap",
        x: bx + 6, y: 204, w: 30, h: 30, stage: 6,
        voltage: cfg.vcoreVolt,
        resistance: cfg.vcoreRes,
        desc: `Capacitor sólido de baixa ESR (6.3V 560µF–820µF) estabilizando ${cfg.vcoreNet} junto ao soquete.`,
        benchTip: "Se estiver estufado ou com ESR alta, causa tela azul e reinício em carga.",
        pinDefs: [{ rx: 0.5, ry: 0.2, num: "+", net: cfg.vcoreNet }, { rx: 0.5, ry: 0.8, num: "-", net: "GND" }]
      });
    }

    // Bobinas Auxiliares (SoC em AMD / VCCAUX 1.8V em LGA 1700 / VAXG-VCCGT em Intel!)
    for (let i = 0; i < 2; i++) {
      const by = 240 + i * 64;
      addComp({
        ref: `PL${i + 5}`, title: `Bobina ${cfg.auxRailName} — Fase ${i + 1} (PL${i + 5})`, type: "coil",
        x: 128, y: by, w: 46, h: 42, stage: 6,
        voltage: cfg.auxRailVolt,
        resistance: cfg.auxRailRes,
        desc: cfg.auxRailDesc,
        benchTip: cfg.auxRailTip,
        pinDefs: [{ rx: 0.18, ry: 0.5, num: "1", net: "+12V_EPS" }, { rx: 0.82, ry: 0.5, num: "2", net: cfg.auxRailNet }]
      });
    }

    // Bobina extra específica da plataforma (ex.: 1.8VSB em AM4/AM5 ou VCCSA/VCCIO em Intel!)
    if (cfg.extraCoil) {
      addComp({
        ref: cfg.extraCoil.ref, title: cfg.extraCoil.title, type: "coil",
        x: 128, y: 374, w: 46, h: 40, stage: cfg.extraCoil.stage,
        voltage: cfg.extraCoil.voltage,
        resistance: cfg.extraCoil.resistance,
        desc: cfg.extraCoil.desc,
        benchTip: cfg.extraCoil.benchTip,
        pinDefs: [{ rx: 0.2, ry: 0.5, num: "IN", net: cfg.extraCoil.inNet }, { rx: 0.8, ry: 0.5, num: "OUT", net: cfg.extraCoil.outNet }]
      });
    }

    // Soquete CPU
    addComp({
      ref: cfg.socketRef, title: `Soquete ${cfg.socketLabel} (${cfg.cpuFamily})`, type: "ic",
      x: 220, y: 248, w: 220, h: 196, stage: 6,
      voltage: `${cfg.vcoreNet}: ${cfg.vcoreVolt} | ${cfg.auxRailName}: ${cfg.auxRailVolt}`,
      resistance: "Medir nas bobinas ao redor (nunca testar curto de VCore com CPU instalada!).",
      desc: `Soquete ${cfg.socketLabel} compatível com ${cfg.cpuFamily}.`,
      benchTip: cfg.socketTip,
      pinDefs: [
        { rx: 0.5, ry: 0.06, num: "VCC", net: cfg.vcoreNet },
        { rx: 0.06, ry: 0.35, num: "AUX", net: cfg.auxRailNet },
        { rx: 0.94, ry: 0.5, num: "MEM", net: cfg.ramNet },
        { rx: 0.5, ry: 0.94, num: "LINK", net: "CPU_CHIPSET_LINK" },
        { rx: 0.25, ry: 0.94, num: "RST", net: "CPU_RESET#" }
      ]
    });

    // Slots Memória RAM
    const dimmCount = cfg.dimmCount || 4;
    const dimmNames = dimmCount === 2 ? ["DIMM_A1", "DIMM_B1"] : ["DIMM_A1", "DIMM_A2", "DIMM_B1", "DIMM_B2"];
    for (let i = 0; i < dimmNames.length; i++) {
      addComp({
        ref: dimmNames[i], title: `Slot Memória ${cfg.ramType} (${dimmNames[i]})`, type: "conn",
        x: 500 + i * (dimmCount === 2 ? 52 : 32), y: 120, w: 22, h: 310, stage: 4,
        voltage: cfg.ramSlotVolt,
        resistance: cfg.ramRes,
        desc: `Slot ${dimmNames[i]} padrão ${cfg.ramType}. ${cfg.ramDesc}`,
        benchTip: cfg.ramTip,
        pinDefs: [
          { rx: 0.5, ry: 0.1, num: "PWR", net: cfg.ramNet },
          { rx: 0.5, ry: 0.5, num: "SPD", net: "+3.3V_MAIN" },
          { rx: 0.5, ry: 0.9, num: "GND", net: "GND" }
        ]
      });
    }

    // VRM Memória RAM
    addComp({
      ref: "PL10_RAM", title: `Bobina / Fonte Memória ${cfg.ramType} (PL10)`, type: "coil",
      x: 500, y: 54, w: 46, h: 42, stage: 4,
      voltage: cfg.ramCoilVolt,
      resistance: cfg.ramRes,
      desc: cfg.ramDesc,
      benchTip: cfg.ramTip,
      pinDefs: [{ rx: 0.2, ry: 0.5, num: "IN", net: "+5V_MAIN" }, { rx: 0.8, ry: 0.5, num: "OUT", net: cfg.ramNet }]
    });
    addComp({
      ref: "PQ20_RAM", title: `MOSFETs VRM Memória ${cfg.ramType} (PQ20/PQ21)`, type: "mos",
      x: 558, y: 58, w: 42, h: 36, stage: 4,
      voltage: `Entrada: +5V (ou +12V) → Saída: ${cfg.ramCoilVolt}`,
      resistance: "Dreno-Source > 100 Ω",
      desc: "Chaveamento da fonte principal da memória RAM.",
      benchTip: "Sem tensão em PL10_RAM? Confira alimentação do PWM da RAM e se PQ20 não está aberto/em curto.",
      pinDefs: [{ rx: 0.2, ry: 0.5, num: "IN", net: "+5V_MAIN" }, { rx: 0.8, ry: 0.5, num: "OUT", net: cfg.ramNet }]
    });
    addComp({
      ref: "PC30_RAM", title: `Capacitores Filtro ${cfg.ramType} (PC30/PC31)`, type: "cap",
      x: 612, y: 60, w: 30, h: 30, stage: 4,
      voltage: cfg.ramCoilVolt,
      resistance: cfg.ramRes,
      desc: "Capacitores sólidos filtrando a alimentação dos slots de RAM.",
      benchTip: "Verifique fuga ou curto se a linha da memória estiver zerada.",
      pinDefs: [{ rx: 0.5, ry: 0.2, num: "+", net: cfg.ramNet }, { rx: 0.5, ry: 0.8, num: "-", net: "GND" }]
    });

    // ATX 24p
    addComp({
      ref: "ATX_24P", title: "Conector Fonte ATX 24 Pinos", type: "conn",
      x: 668, y: 120, w: 46, h: 250, stage: 1,
      voltage: "Standby: +5VSB (pino 9) e PS_ON# ~3.3V–5V (pino 16) | Ligada: +12V, +5V, +3.3V, PWR_OK +5V",
      resistance: "5VSB > 300 Ω | 3.3V > 80 Ω | 5V > 150 Ω | 12V > 500 Ω",
      desc: "Entrada principal da fonte ATX.",
      benchTip: "Placa morta? Meça +5VSB (fio roxo) e PS_ON# (fio verde) aqui primeiro!",
      pinDefs: [
        { rx: 0.3, ry: 0.15, num: "9", net: "+5VSB" },
        { rx: 0.3, ry: 0.35, num: "16", net: "PS_ON#" },
        { rx: 0.3, ry: 0.55, num: "8", net: "PWR_OK" },
        { rx: 0.7, ry: 0.25, num: "10", net: "+12V_MAIN" },
        { rx: 0.7, ry: 0.55, num: "4", net: "+5V_MAIN" },
        { rx: 0.7, ry: 0.82, num: "1", net: "+3.3V_MAIN" }
      ]
    });

    // M.2 NVMe (quando a plataforma possui)
    if (cfg.hasM2 !== false) {
      addComp({
        ref: "M2_1", title: `Slot M.2 NVMe (${cfg.m2Spec || "PCIe 3.0/4.0 x4"})`, type: "conn",
        x: 160, y: 472, w: 240, h: 34, stage: 3,
        voltage: "+3.3V nos pinos de energia + PERST# 3.3V (pino 50)",
        resistance: "+3.3V > 80 Ω contra GND",
        desc: `Slot M.2 NVMe (${cfg.m2Spec || "PCIe x4"}) ligado diretamente à CPU.`,
        benchTip: "NVMe não aparece? Confira +3.3V, pino 50 (PERST#) e modo UEFI na BIOS.",
        pinDefs: [{ rx: 0.1, ry: 0.5, num: "3V3", net: "+3.3V_MAIN" }, { rx: 0.9, ry: 0.5, num: "GND", net: "GND" }]
      });
    }

    // Slot PCIe x16
    addComp({
      ref: "PCIEX16", title: `Slot PCIe x16 (${cfg.pcieSpec})`, type: "conn",
      x: 130, y: 528, w: 320, h: 40, stage: 3,
      voltage: "+12V (B1–B3, A2–A3) | +3.3V (B8, A9–A10) | PERST# 3.3V (A11)",
      resistance: "Meça diodo em +12V, +3.3V e A11 (PERST#)",
      desc: `Slot principal de placa de vídeo (${cfg.pcieSpec}) ligado diretamente ao processador.`,
      benchTip: "Se A11 (PERST#) ficar em 0V com a placa ligada, o sistema não saiu do reset!",
      pinDefs: [
        { rx: 0.08, ry: 0.5, num: "B1", net: "+12V_MAIN" },
        { rx: 0.2, ry: 0.5, num: "A9", net: "+3.3V_MAIN" },
        { rx: 0.32, ry: 0.5, num: "A11", net: "CPU_RESET#" }
      ]
    });

    // === CHIPSET (PCH / FCH / PROMONTORY) ===
    addComp({
      ref: "U1_CHIPSET", title: `Chipset ${cfg.chipsetName}`, type: "ic",
      x: 495, y: 500, w: 135, h: 125, stage: 5,
      voltage: cfg.chipsetVolt,
      resistance: cfg.chipsetRes,
      desc: cfg.chipsetDesc,
      benchTip: cfg.chipsetTip,
      pinDefs: [
        { rx: 0.2, ry: 0.08, num: "LINK", net: "CPU_CHIPSET_LINK" },
        { rx: 0.8, ry: 0.08, num: "3VSB", net: "+3.3VSB" },
        { rx: 0.08, ry: 0.5, num: "CORE", net: cfg.chipsetCoreNet },
        { rx: 0.92, ry: 0.5, num: "SPI", net: "BIOS_SPI" },
        { rx: 0.5, ry: 0.92, num: "RTC", net: "VBAT_3V" },
        { rx: 0.2, ry: 0.92, num: "RST", net: "CPU_RESET#" }
      ]
    });

    // Bobina do Chipset
    addComp({
      ref: "PL20_PCH", title: `Bobina Núcleo Chipset ${cfg.chipsetShort} (${cfg.chipsetCoreVolt} — PL20)`, type: "coil",
      x: 428, y: 584, w: 48, h: 42, stage: 5,
      voltage: cfg.chipsetCoreVolt,
      resistance: cfg.chipsetRes,
      desc: `Alimenta o núcleo do chipset ${cfg.chipsetName}.`,
      benchTip: "Ponto nº 1 para saber se o Chipset entrou em curto: meça resistência desta bobina contra GND!",
      pinDefs: [{ rx: 0.2, ry: 0.5, num: "IN", net: "+3.3V_MAIN" }, { rx: 0.8, ry: 0.5, num: "OUT", net: cfg.chipsetCoreNet }]
    });

    // Regulador/Bobina +3.3VSB
    addComp({
      ref: "PL21_3VSB", title: "Bobina / Regulador +3.3VSB Standby (PL21)", type: "coil",
      x: 652, y: 418, w: 46, h: 40, stage: 1,
      voltage: "+3.3V SEMPRE PRESENTE em Standby (fonte na tomada)",
      resistance: "> 200 Ω contra GND. Curto aqui mata a placa inteira!",
      desc: "Converte +5VSB em +3.3VSB para alimentar Super I/O, botão Power, Chipset standby e Rede.",
      benchTip: "Placa não dá nenhum sinal ao apertar o botão Power? Meça +5VSB e +3.3VSB aqui!",
      pinDefs: [{ rx: 0.5, ry: 0.18, num: "IN", net: "+5VSB" }, { rx: 0.5, ry: 0.82, num: "OUT", net: "+3.3VSB" }]
    });

    // Capacitores ao redor do Chipset
    for (let i = 0; i < 3; i++) {
      addComp({
        ref: `C10${i + 1}`, title: `Capacitor SMD Desacoplamento ${cfg.chipsetShort} (C10${i + 1})`, type: "cap",
        x: 500 + i * 44, y: 468, w: 28, h: 20, stage: 5,
        voltage: i === 0 ? cfg.chipsetCoreVolt : "+3.3VSB",
        resistance: i === 0 ? cfg.chipsetRes : "> 200 Ω",
        desc: `Capacitor cerâmico MLCC filtrando a alimentação do chipset ${cfg.chipsetShort}.`,
        benchTip: "Se um capacitor MLCC ao redor do chipset fechar curto, injete no máximo 1.0V (com corrente limitada) para localizar com álcool/câmera térmica!",
        pinDefs: [{ rx: 0.2, ry: 0.5, num: "1", net: i === 0 ? cfg.chipsetCoreNet : "+3.3VSB" }, { rx: 0.8, ry: 0.5, num: "2", net: "GND" }]
      });
    }

    // Chip BIOS SPI
    addComp({
      ref: "U2_BIOS", title: `Chip BIOS SPI (${cfg.biosSpec})`, type: "ic",
      x: 648, y: 494, w: 60, h: 46, stage: 2,
      voltage: cfg.biosVolt,
      resistance: "Pino 8 (VCC) > 300 Ω contra GND",
      desc: cfg.biosDesc,
      benchTip: cfg.biosTip,
      pinDefs: [{ rx: 0.15, ry: 0.5, num: "SPI", net: "BIOS_SPI" }, { rx: 0.85, ry: 0.2, num: "8", net: cfg.biosPowerNet || "+3.3VSB" }, { rx: 0.85, ry: 0.8, num: "4", net: "GND" }]
    });

    // Bateria CMOS + Cristal 32.768 kHz
    addComp({
      ref: "BAT1", title: "Bateria CMOS CR2032 (3.0V — RTC)", type: "other",
      x: 342, y: 604, w: 58, h: 58, stage: 1,
      voltage: "+2.8V a +3.3V",
      resistance: "> 10 kΩ contra GND",
      desc: "Alimenta o circuito RTC (relógio e CMOS) no Chipset/CPU.",
      benchTip: "Bateria fraca (< 2.5V) ou jumper Clear CMOS fechado impede muitas placas de iniciar!",
      pinDefs: [{ rx: 0.5, ry: 0.2, num: "+", net: "VBAT_3V" }, { rx: 0.5, ry: 0.8, num: "-", net: "GND" }]
    });

    addComp({
      ref: "Y2_32K", title: "Cristal RTC 32.768 kHz (Y2)", type: "other",
      x: 495, y: 642, w: 48, h: 24, stage: 1,
      voltage: "~0.2V a 0.6V nos terminais (oscilando a 32.768 kHz)",
      resistance: "Alta impedância (> 100 kΩ)",
      desc: cfg.crystalDesc || "Cristal oscilador de 32.768 kHz do bloco RTC. Essencial para a placa ligar!",
      benchTip: cfg.crystalTip || "Se a placa só liga quando você esquenta com secador/estação de ar, limpe a umidade e troque o cristal de 32.768 kHz e seus 2 capacitores SMD!",
      pinDefs: [{ rx: 0.2, ry: 0.5, num: "1", net: "VBAT_3V" }, { rx: 0.8, ry: 0.5, num: "2", net: "GND" }]
    });

    // Super I/O
    addComp({
      ref: "U3_SIO", title: `Super I/O (${cfg.sioModel})`, type: "ic",
      x: 175, y: 604, w: 84, h: 74, stage: 2,
      voltage: "Standby: +3.3VSB | PWR_SW: 3.3V → 0V ao pressionar | PS_ON#: cai para 0V",
      resistance: "VCC > 200 Ω contra GND",
      desc: `Controla o botão ligar, sinal PS_ON#, sensores de temperatura/ventoinhas e sequência de start (${cfg.sioModel}).`,
      benchTip: "Se PWR_SW cai para 0V mas PS_ON# continua alto, confira +3.3VSB, cristal 32.768 kHz, RSMRST# e o próprio Super I/O!",
      pinDefs: [
        { rx: 0.15, ry: 0.2, num: "3VSB", net: "+3.3VSB" },
        { rx: 0.85, ry: 0.2, num: "PSON", net: "PS_ON#" },
        { rx: 0.5, ry: 0.9, num: "SW", net: "PWR_SW" },
        { rx: 0.85, ry: 0.75, num: "PG", net: "PWR_OK" }
      ]
    });

    // Rede LAN + Áudio
    addComp({
      ref: "U4_LAN", title: "CI de Rede Ethernet (Realtek RTL8111 / RTL8125)", type: "ic",
      x: 42, y: 410, w: 48, h: 48, stage: 1,
      voltage: "+3.3VSB (alimentado em standby para Wake-on-LAN!)",
      resistance: "> 200 Ω contra GND",
      desc: "Campeão de queima por surto elétrico no cabo de rede — fecha curto direto no +3.3VSB!",
      benchTip: "Placa morta e CI de Rede aquecendo com a fonte na tomada? Remova U4_LAN e teste novamente!",
      pinDefs: [{ rx: 0.5, ry: 0.2, num: "3VSB", net: "+3.3VSB" }, { rx: 0.5, ry: 0.8, num: "GND", net: "GND" }]
    });

    addComp({
      ref: "U5_AUD", title: "Codec de Áudio (Realtek ALC887 / ALC897 / ALC1220)", type: "ic",
      x: 42, y: 500, w: 48, h: 48, stage: 3,
      voltage: "+5V analógico + +3.3V digital",
      resistance: "> 300 Ω contra GND",
      desc: "Chip de áudio onboard. Curto nele pode derrubar a linha +5V ou +3.3V.",
      benchTip: "Verifique aquecimento ou curto nos capacitores SMD ao lado do chip de áudio.",
      pinDefs: [{ rx: 0.5, ry: 0.2, num: "5V", net: "+5V_MAIN" }, { rx: 0.5, ry: 0.8, num: "3V3", net: "+3.3V_MAIN" }]
    });

    // F_PANEL + SATA
    addComp({
      ref: "F_PANEL", title: "Painel Frontal (PWR_SW / RESET)", type: "conn",
      x: 565, y: 650, w: 96, h: 32, stage: 2,
      voltage: "PWR_SW: +3.3V em standby (cai para 0V ao ligar)",
      resistance: "Alta impedância",
      desc: "Pinos de Power Switch, Reset e LEDs.",
      benchTip: "Sem 3.3V no PWR_SW? Volte para a etapa 1 (+5VSB / +3.3VSB)!",
      pinDefs: [{ rx: 0.3, ry: 0.5, num: "6", net: "PWR_SW" }, { rx: 0.7, ry: 0.5, num: "8", net: "GND" }]
    });

    addComp({
      ref: "SATA_1_4", title: "Portas SATA 1–4", type: "conn",
      x: 664, y: 565, w: 50, h: 92, stage: 5,
      voltage: "Sinais diferenciais (capacitores SMD em série)",
      resistance: "Sem curto contra GND",
      desc: `Portas SATA controladas pelo chipset ${cfg.chipsetShort}.`,
      benchTip: "Verifique capacitores SMD próximos às portas se apenas 1 porta falhar.",
      pinDefs: [{ rx: 0.2, ry: 0.5, num: "TX", net: "CPU_CHIPSET_LINK" }]
    });

    return {
      id: cfg.id,
      group: cfg.group,
      shortLabel: cfg.shortLabel,
      name: cfg.name,
      subtitle: cfg.subtitle,
      source: cfg.source,
      isRealBoardView: false,
      platformCard: cfg.platformCard,
      bounds: { minX: 0, maxX: 745, minY: 0, maxY: 710 },
      outline: [[18, 18], [728, 18], [728, 695], [18, 695], [18, 18]],
      parts,
      pins,
      powerSequence: cfg.powerSequence
    };
  }

  // ==================== OS 6 PERFIS DE PLACAS-MÃE MAIS POPULARES (AMD & INTEL) ====================
  const BUILTIN_MOTHERBOARDS = [
    // 1. AMD AM4 — B450 / A320
    buildPlatformMotherboard({
      id: "plat-am4-b450",
      group: "amd",
      shortLabel: "AM4 B450 / A320",
      name: "AMD AM4 — B450 / A320 (Mapa de Bancada & Tensões)",
      subtitle: "Ex.: B450M Steel Legend, B450M DS3H, Prime B450M-Gaming, A320M-HDV / S2H",
      source: "Referência Técnica Plataforma AMD AM4 (Promontory B450/A320)",
      platformCard: {
        bios: "⚠️ BIOS 1.8V (128Mb — usar adaptador 1.8V no CH341A!)",
        ram: "DDR4 (VDDQ 1.20V • VPP 2.50V • VTT 0.60V)",
        chipset: "Promontory B450/A320 (Core 1.05V + 2.5V + 1.8VSB)",
        topFault: "Umidade no cristal 32.768 kHz (placa só liga com secador!), falta de 1.8VSB, BIOS 1.8V corrompida ou curto no CI de Rede."
      },
      socketRef: "AM4_SKT", socketLabel: "AMD AM4 (PGA 1331)", cpuFamily: "Ryzen 1000 / 2000 / 3000 / 4000 / 5000 & Athlon",
      socketTip: "Pinos ficam no processador! Veja o mapa de todos os 1.331 pinos exatos em Catálogo → AMD AM4.",
      ioDesc: "USB 3.1/2.0 (CPU + FCH), HDMI/DVI (APUs G), RJ45, Áudio",
      epsLabel: "8 Pinos (4+4)", pwmModel: "Richtek RT8894A / ISL95712 / ASP1106", svidBus: "AMD SVI2",
      mosType: "MOSFET", vcorePhases: 4, vcoreNet: "VDDCR_CPU",
      vcoreVolt: "0.90V a 1.35V (com Ryzen instalado)",
      vcoreRes: "Sem CPU: > 40 Ω | Com Ryzen: 1.5 Ω a 12 Ω é normal",
      vcoreDesc: "Bobina de alimentação principal dos núcleos do Ryzen (VDDCR_CPU).",
      vcoreTip: "Em AM4, o VDDCR_CPU só sobe DEPOIS que 1.8VSB, 1.2V RAM, Chipset 1.05V e VDDCR_SOC estão OK!",
      auxRailName: "VDDCR_SOC (SoC / Controlador)", auxRailNet: "VDDCR_SOC",
      auxRailVolt: "0.95V a 1.15V (SEMPRE obrigatória em Ryzen!)",
      auxRailRes: "Com Ryzen: 3 Ω a 25 Ω normal",
      auxRailDesc: "Alimenta o controlador de memória, PCIe e vídeo integrado (em CPUs G) do processador Ryzen.",
      auxRailTip: "Diferente da Intel, em AMD AM4 a bobina de SoC PRECISA ter ~1.05V mesmo usando placa de vídeo dedicada!",
      extraCoil: {
        ref: "PL7_1V8SB", title: "Bobina / Regulador 1.8VSB (1.8V_S5 — Crítico AM4!)",
        stage: 1, inNet: "+3.3VSB", outNet: "+1.8VSB",
        voltage: "+1.80V em Standby (sempre presente com a fonte na tomada!)",
        resistance: "> 150 Ω normal. Curto aqui impede placa AM4 de ligar!",
        desc: "Tensão standby exclusiva e obrigatória das plataformas AMD AM4/AM5 (alimenta a BIOS 1.8V e o bloco S5 do Ryzen/FCH).",
        benchTip: "Placa AM4 não liga mesmo tendo 5VSB e 3.3VSB? Meça imediatamente o +1.8VSB (e o pino 8 da BIOS)!"
      },
      ramType: "DDR4", ramNet: "VDDQ_1V2", ramCoilVolt: "1.20V (VDDQ) + VPP 2.50V", ramSlotVolt: "VDD 1.20V | VPP 2.50V | VTT 0.60V | VDDSPD 3.3V",
      ramRes: "50 Ω a 250 Ω sem pentes", ramDesc: "Fonte principal dos módulos DDR4 e do IMC do Ryzen.",
      ramTip: "Se o Ryzen liga e trava no LED DRAM: confira 1.20V (PL10), VPP 2.5V, VTT 0.60V e pinos do Canal A/B no AM4.",
      pcieSpec: "PCIe 3.0 x16", m2Spec: "PCIe 3.0 x4 / SATA",
      chipsetName: "AMD Promontory B450 / A320", chipsetShort: "B450/A320", chipsetCoreNet: "FCH_1V05", chipsetCoreVolt: "1.05V (+ 2.5V aux)",
      chipsetVolt: "Standby: 3.3VSB + 1.8VSB | Ligada: 1.05V (Core) + 2.5V",
      chipsetRes: "15 Ω a 90 Ω normal. < 3 Ω = Chipset B450/A320 em curto!",
      chipsetDesc: "Controla portas SATA, USB secundárias, áudio, rede e PCIe do chipset (lembrando que em AM4 o PCIe x16 e 4 USBs vão direto na CPU!).",
      chipsetTip: "B450/A320 esquentando em standby? Verifique curto no +3.3VSB, +1.8VSB ou nas linhas USB!",
      biosSpec: "SOIC-8 128Mb — 1.8V! (W25Q128FW / MX25U128)", biosPowerNet: "+1.8VSB",
      biosVolt: "⚠️ +1.80V no Pino 8 (NUNCA gravar em 3.3V direto!)",
      biosDesc: "Quase todas as B450/A320 (Gigabyte, ASRock, MSI, ASUS) usam BIOS de 1.8V! Usar gravador 3.3V sem adaptador queima o chip.",
      biosTip: "Também lembre: Ryzen 5000 em placa B450/A320 antiga exige BIOS atualizada (AGESA ComboV2), senão liga sem vídeo!",
      crystalDesc: "Cristal de 32.768 kHz — o defeito MAIS FAMOSO de placas AM4 (B450M Steel Legend, A320M, etc.) em regiões úmidas!",
      crystalTip: "Se a placa AM4 só liga depois de passar secador de cabelo / ar quente: troque este cristal 32.768 kHz e os 2 capacitores cerâmicos minúsculos ligados a ele!",
      sioModel: "ITE IT8686E / IT8688E / Nuvoton NCT6779D",
      powerSequence: [
        { step: 1, title: "1. Standby (5VSB → 3.3VSB → 1.8VSB + 32kHz)", desc: "Fonte na tomada: precisa ter +5VSB, +3.3VSB (PL21), +1.8VSB (PL7 — vital em AM4!), 3.0V na BAT1 e cristal 32.768 kHz oscilando!" },
        { step: 2, title: "2. Power SW → Super I/O → BIOS 1.8V", desc: "PWR_SW cai de 3.3V para 0V; Super I/O aciona o bloco S5 do Ryzen/FCH e valida a linha da BIOS 1.8V." },
        { step: 3, title: "3. Fonte Liga (PS_ON# → 12V / 5V / 3.3V)", desc: "PS_ON# vai a 0V e a fonte libera +12V (EPS 8p), +5V e +3.3V." },
        { step: 4, title: "4. Memória DDR4 (VDDQ 1.20V + VPP 2.5V)", desc: "Sobe PL10_RAM (1.20V), VPP (2.5V) e VTT (0.60V)." },
        { step: 5, title: "5. Chipset B450/A320 (1.05V + 2.5V)", desc: "Sobe a bobina PL20_PCH (1.05V) do chipset Promontory." },
        { step: 6, title: "6. VDDCR_SOC (~1.05V) + VDDCR_CPU (~1.1V) → POST", desc: "Sobem as bobinas do SoC (PL5–PL6) e do VCore (PL1–PL4) via SVI2. Chipset/CPU leem a BIOS 1.8V e liberam vídeo!" }
      ]
    }),

    // 2. AMD AM4 — B550 / A520
    buildPlatformMotherboard({
      id: "plat-am4-b550",
      group: "amd",
      shortLabel: "AM4 B550 / A520",
      name: "AMD AM4 — B550 / A520 (Mapa de Bancada & Tensões)",
      subtitle: "Ex.: TUF Gaming B550M-Plus, B550M Aorus Elite, B550M Pro-VDH, A520M-A Pro / DS3H",
      source: "Referência Técnica Plataforma AMD AM4 Moderna (B550 / A520)",
      platformCard: {
        bios: "⚠️ BIOS 1.8V (256Mb W25Q256JW / 128Mb — usar adaptador 1.8V!)",
        ram: "DDR4 (VDDQ 1.20V • VPP 2.50V • VTT 0.60V)",
        chipset: "AMD B550 / A520 Promontory19 (Core ~0.90V–1.05V + 1.8VSB)",
        topFault: "Curto em 1.8VSB, DrMOS de fase VCore/SoC em curto no +12V, cristal 32 kHz (umidade) ou BIOS 256Mb 1.8V corrompida."
      },
      socketRef: "AM4_SKT", socketLabel: "AMD AM4 (PGA 1331 — Zen 2/Zen 3)", cpuFamily: "Ryzen 3000 / 4000G / 5000 (Atenção: não suporta Ryzen 1000/2000 oficial!)",
      socketTip: "Atenção: colocar Ryzen 5 2600 ou 3200G em muitas B550/A520 liga os coolers mas NÃO dá vídeo por incompatibilidade de chipset! Confira a CPU antes de condenar a placa.",
      ioDesc: "USB 3.2 Gen2 (10Gbps), HDMI/DP, LAN 2.5G (RTL8125), Botão BIOS Flashback",
      epsLabel: "8 Pinos (ou 8+4)", pwmModel: "Renesas RAA229004 / Richtek RT3667 / MP2855", svidBus: "AMD SVI2",
      mosType: "DrMOS", vcorePhases: 4, vcoreNet: "VDDCR_CPU",
      vcoreVolt: "0.90V a 1.38V (DrMOS de alta eficiência)",
      vcoreRes: "Sem CPU: > 40 Ω | Com Ryzen 5000: 1 Ω a 10 Ω normal",
      vcoreDesc: "Fases DrMOS (50A–60A por fase) alimentando os núcleos do Ryzen 3000/5000.",
      vcoreTip: "Em placas B550 com DrMOS, se um único DrMOS entrar em curto, a linha +12V_EPS fecha curto total — a câmera térmica ou teste de continuidade 12V↔Bobina aponta o culpado na hora!",
      auxRailName: "VDDCR_SOC (SoC / IMC / PCIe 4.0)", auxRailNet: "VDDCR_SOC",
      auxRailVolt: "1.00V a 1.15V (obrigatória!)",
      auxRailRes: "Com CPU: 2.5 Ω a 20 Ω normal",
      auxRailDesc: "Alimenta o I/O Die (cIOD) dos Ryzen 3000/5000 (memória + PCIe 4.0).",
      auxRailTip: "Sem VDDCR_SOC (~1.05V) o Ryzen 5000 não reconhece RAM nem GPU!",
      extraCoil: {
        ref: "PL7_1V8SB", title: "Bobina +1.8VSB / +1.8V_S5 (Standby AM4)",
        stage: 1, inNet: "+3.3VSB", outNet: "+1.8VSB",
        voltage: "+1.80V em Standby (obrigatório para ligar!)",
        resistance: "> 150 Ω normal",
        desc: "Alimenta o circuito standby do chipset B550/A520, o chip BIOS 256Mb (1.8V) e o microcontrolador BIOS Flashback.",
        benchTip: "Se a placa B550 está morta e +3.3VSB está normal, meça +1.8VSB aqui!"
      },
      ramType: "DDR4", ramNet: "VDDQ_1V2", ramCoilVolt: "1.20V (VDDQ) + VPP 2.50V", ramSlotVolt: "VDD 1.20V | VPP 2.50V | VTT 0.60V",
      ramRes: "50 Ω a 250 Ω sem pentes", ramDesc: "Alimentação DDR4 (suporta XMP/DOCP até 3600–4400MHz).",
      ramTip: "Se travou após ativar XMP agressivo, faça Clear CMOS removendo a BAT1 por 2 minutos.",
      pcieSpec: "PCIe 4.0 x16 (B550) / 3.0 (A520)", m2Spec: "M.2 PCIe 4.0 x4 (B550)",
      chipsetName: "AMD B550 / A520 (Promontory19)", chipsetShort: "B550/A520", chipsetCoreNet: "FCH_0V95", chipsetCoreVolt: "0.90V a 1.05V",
      chipsetVolt: "Standby: 3.3VSB + 1.8VSB | Ligada: 0.90V–1.05V Core + 2.5V",
      chipsetRes: "12 Ω a 80 Ω normal. < 2 Ω = curto no Chipset B550/A520!",
      chipsetDesc: "Chipset mais eficiente e frio que o B450, gerenciando PCIe 3.0 secundário, SATA e USBs.",
      chipsetTip: "Meça a resistência na bobina PL20_PCH antes de regravar BIOS se a placa não sobe VCore.",
      biosSpec: "SOIC-8 / WSON-8 256Mb — 1.8V! (W25Q256JW)", biosPowerNet: "+1.8VSB",
      biosVolt: "⚠️ +1.80V (256Mb / 32MB — adaptador 1.8V obrigatório!)",
      biosDesc: "Placas B550 modernas usam chip de 32MB (256Mb) em 1.8V. Muitas possuem botão Q-Flash Plus / BIOS Flashback para regravar direto via pendrive sem CPU!",
      biosTip: "Antes de dessoldar o chip BIOS de uma B550, veja se ela tem botão BIOS Flashback no painel traseiro!",
      crystalDesc: "Cristal de 32.768 kHz — defeito comum de umidade/oxidação em placas AM4.",
      crystalTip: "Trocar o cristal 32.768 kHz resolve muitas B550/A520 que só ligam após aquecer a placa.",
      sioModel: "ITE IT8688E / IT8689E / Nuvoton NCT6798D",
      powerSequence: [
        { step: 1, title: "1. Standby (5VSB → 3.3VSB → 1.8VSB)", desc: "Fonte na tomada: +5VSB, +3.3VSB (PL21), +1.8VSB (PL7), BAT1 3.0V e cristal 32.768 kHz." },
        { step: 2, title: "2. Power SW → Super I/O → BIOS 1.8V", desc: "PWR_SW vai a 0V; Super I/O valida RSMRST# e inicia o Start." },
        { step: 3, title: "3. Fonte Liga (PS_ON# → 12V / 5V / 3.3V)", desc: "Fonte libera +12V (EPS 8p para os DrMOS), +5V e +3.3V." },
        { step: 4, title: "4. Memória DDR4 (1.20V + VPP 2.5V)", desc: "Sobe PL10_RAM (1.20V) e VTT (0.60V)." },
        { step: 5, title: "5. Chipset B550/A520 (0.95V–1.05V)", desc: "Sobe PL20_PCH e libera VR_ON para o PWM da CPU." },
        { step: 6, title: "6. VDDCR_SOC (~1.05V) + VDDCR_CPU → Vídeo", desc: "Sobem DrMOS de SoC e VCore; CPU lê a BIOS 256Mb (1.8V) e dá POST." }
      ]
    }),

    // 3. AMD AM5 — B650 / A620
    buildPlatformMotherboard({
      id: "plat-am5-b650",
      group: "amd",
      shortLabel: "AM5 B650 / A620",
      name: "AMD AM5 — B650 / A620 (Mapa de Bancada & DDR5)",
      subtitle: "Ex.: B650M Gaming Plus, TUF B650M-E, B650M Aorus Elite, A620M-HDV/M.2",
      source: "Referência Técnica Plataforma AMD AM5 (LGA 1718 / DDR5 / Promontory21)",
      platformCard: {
        bios: "⚠️ BIOS 1.8V (256Mb / 32MB — adaptador 1.8V obrigatório!)",
        ram: "DDR5 (+5.0V vai direto ao slot! O PMIC DENTRO do pente gera 1.10V/1.8V!)",
        chipset: "Promontory21 B650/A620 (Core ~0.85V–1.05V + 1.8VSB)",
        topFault: "Pinos tortos no soquete LGA 1718, treino longo DDR5 (até 2–3 min sem imagem no 1º boot!), curto na linha 5V do slot DDR5 ou BIOS desatualizada para Ryzen 9000."
      },
      socketRef: "AM5_SKT", socketLabel: "AMD AM5 (LGA 1718 — Pinos na Placa!)", cpuFamily: "Ryzen 7000 / 8000G / 9000 (Zen 4 / Zen 5)",
      socketTip: "Pinos delicados na placa-mãe! Veja todos os 1.718 pinos exatos em Catálogo → AMD AM5.",
      ioDesc: "USB-C 10/20Gbps, HDMI 2.1 / DP, LAN 2.5G, Wi-Fi 6E, Botão BIOS Flashback",
      epsLabel: "8+4 ou 8+8 Pinos", pwmModel: "Renesas RAA229628 / Monolithic MP2857 / XDPE192C3", svidBus: "AMD SVI3",
      mosType: "DrMOS 60-80A", vcorePhases: 4, vcoreNet: "VDDCR_CPU",
      vcoreVolt: "0.85V a 1.32V (controlado por SVI3 digital)",
      vcoreRes: "Sem CPU: > 40 Ω | Com Ryzen 7000/9000: 0.8 Ω a 8 Ω normal!",
      vcoreDesc: "Fases DrMOS de altíssima corrente alimentando os núcleos Zen 4/5 via protocolo SVI3.",
      vcoreTip: "Atenção: em AM5 a resistência do VCore com a CPU instalada é bem baixa (~1 Ω). Sempre remova a CPU antes de diagnosticar curto!",
      auxRailName: "VDDCR_SOC (SoC — Máx. 1.30V!)", auxRailNet: "VDDCR_SOC",
      auxRailVolt: "1.02V a 1.25V (nunca ultrapassar 1.30V — limite seguro de BIOS!)",
      auxRailRes: "Com CPU: 2 Ω a 15 Ω normal",
      auxRailDesc: "Alimenta o controlador DDR5, PCIe 5.0 e a pequena iGPU RDNA2 integrada presente em TODOS os Ryzen 7000/9000!",
      auxRailTip: "Dica de ouro em AM5: quase TODOS os Ryzen 7000/9000 (mesmo não sendo 'G') têm vídeo integrado na placa-mãe — excelente para testar sem placa de vídeo!",
      extraCoil: {
        ref: "PL7_MISC", title: "Bobina VDD_MISC (~1.10V) / +1.8VSB AM5",
        stage: 1, inNet: "+3.3VSB", outNet: "VDD_MISC_1V1",
        voltage: "+1.10V (VDD_MISC) e +1.80V (1.8VSB)",
        resistance: "> 40 Ω normal",
        desc: "Alimentações auxiliares essenciais para a inicialização do I/O Die AM5.",
        benchTip: "Sem 1.8VSB ou VDD_MISC a placa AM5 não conclui a sequência de start."
      },
      ramType: "DDR5", ramNet: "+5V_DDR5", ramCoilVolt: "+5.0V (vai pro PMIC do pente DDR5!)", ramSlotVolt: "VIN_BULK +5.0V (o próprio pente DDR5 converte internamente para VDD 1.10V / VDDQ 1.10V / VPP 1.8V!)",
      ramRes: "+5V_DDR5 > 200 Ω sem pentes", ramDesc: "GRANDE DIFERENÇA DO DDR5: a placa-mãe NÃO gera mais 1.2V! Ela envia +5.0V limpos para o chip PMIC soldado em cima do próprio pente de memória DDR5!",
      ramTip: "No 1º boot ou após Clear CMOS, placas AM5 podem ficar de 1 a 3 minutos com o LED DRAM aceso fazendo Memory Training — NÃO desligue achando que está com defeito!",
      pcieSpec: "PCIe 4.0 / 5.0 x16", m2Spec: "M.2 PCIe 4.0 / 5.0 x4",
      chipsetName: "AMD Promontory21 (B650 / A620)", chipsetShort: "B650/A620", chipsetCoreNet: "FCH_0V85", chipsetCoreVolt: "0.85V / 1.05V",
      chipsetVolt: "Standby: 3.3VSB + 1.8VSB | Ligada: 0.85V Core + 1.05V + 1.8V",
      chipsetRes: "10 Ω a 70 Ω normal. < 2 Ω = curto no Promontory21!",
      chipsetDesc: "Chipset unificado da geração AM5 (B650 usa 1 chip Promontory21; X670 usa 2 chips em cascata).",
      chipsetTip: "Confira 1.8VSB e 0.85V/1.05V do Promontory21 se a placa liga sem POST.",
      biosSpec: "SOIC-8 / WSON-8 256Mb — 1.8V! (32MB)", biosPowerNet: "+1.8VSB",
      biosVolt: "⚠️ +1.80V (32MB — use botão Flashback ou adaptador 1.8V!)",
      biosDesc: "Firmware grande de 32MB (256Mb) em 1.8V. Essencial atualizar para suportar Ryzen 9000.",
      biosTip: "Use preferencialmente o recurso BIOS Flashback (pendrive FAT32) antes de dessoldar o chip WSON-8.",
      sioModel: "Nuvoton NCT6799D / ITE IT8689E",
      powerSequence: [
        { step: 1, title: "1. Standby (5VSB → 3.3VSB → 1.8VSB)", desc: "Fonte na tomada: +5VSB, +3.3VSB, +1.8VSB, BAT1 3.0V e cristal 32 kHz." },
        { step: 2, title: "2. Power SW → Super I/O → S5", desc: "Super I/O recebe PWR_SW e libera o start para o circuito S5." },
        { step: 3, title: "3. Fonte Liga (12V / 5V / 3.3V)", desc: "Fonte libera +12V para os DrMOS e +5V para os slots DDR5." },
        { step: 4, title: "4. DDR5 (+5V → PMIC do Pente gera 1.10V)", desc: "A placa entrega +5.0V nos slots DDR5; o PMIC dentro de cada pente gera 1.10V VDD/VDDQ e 1.8V VPP." },
        { step: 5, title: "5. Chipset Promontory21 (0.85V / 1.05V)", desc: "Sobe o núcleo do chipset B650/A620 e VDD_MISC (1.10V)." },
        { step: 6, title: "6. SVI3: VDDCR_SOC + VDDCR_CPU → Treino DDR5", desc: "Sobem SoC (~1.1V) e VCore; aguarde até 2 min no primeiro treino DDR5 até aparecer imagem!" }
      ]
    }),

    // 4. INTEL LGA 1155 / 1150 — H61 / B75 / H81
    buildPlatformMotherboard({
      id: "plat-intel-h61-h81",
      group: "intel",
      shortLabel: "Intel H61 / B75 / H81",
      name: "Intel LGA 1155 / 1150 — H61 / B75 / H81 (Mapa de Bancada)",
      subtitle: "Ex.: Gigabyte GA-H61M-DS2, ASUS P8H61-M LX, H81M-A/BR, B75M-D3H, H61 Chinesas",
      source: "Referência Técnica Intel 2ª/3ª Ger. (LGA 1155) & 4ª Ger. Haswell (LGA 1150)",
      platformCard: {
        bios: "✅ BIOS 3.3V (W25Q32 / W25Q64 — 4MB ou 8MB, grava direto em 3.3V!)",
        ram: "DDR3 (VDDQ 1.50V • VTT 0.75V • VDDSPD 3.3V)",
        chipset: "Intel PCH H61 / B75 / H81 (Core 1.05V + 3.3VSB)",
        topFault: "Atenção LGA 1150 (H81): VCore nas bobinas é VCCIN ~1.80V (FIVR interno — É NORMAL!). Campeões de defeito: BIOS 3.3V corrompida, CI de Rede RTL8111 em curto, MOSFET de alta 12V e bateria CMOS < 2.5V!"
      },
      socketRef: "LGA1155_50", socketLabel: "Intel LGA 1155 / LGA 1150", cpuFamily: "2ª/3ª Ger. Core (LGA 1155) e 4ª Ger. Haswell (LGA 1150)",
      socketTip: "Veja todos os 1.155 pinos do LGA 1155 e 1.150 pinos do LGA 1150 no Catálogo → Soquetes Intel!",
      ioDesc: "VGA / HDMI / DVI, USB 2.0/3.0, PS/2, Rede RTL8111, Áudio ALC887",
      epsLabel: "4 Pinos (ou 8 Pinos)", pwmModel: "ISL95836 / RT8859M / ASP1103 / UPI uP1641", svidBus: "Intel SVID",
      mosType: "MOSFET", vcorePhases: 4, vcoreNet: "VCORE_VCCIN",
      vcoreVolt: "LGA 1155 (H61/B75): 0.95V–1.25V | LGA 1150 (H81 Haswell FIVR): 1.75V–1.90V (NORMAL!)",
      vcoreRes: "Sem CPU: > 50 Ω | Com CPU: 3 Ω a 20 Ω normal",
      vcoreDesc: "Em H61/B75 alimenta o VCore (~1.1V). Já em H81/B85 (4ª geração Haswell), o regulador final (FIVR) fica DENTRO da CPU — por isso as bobinas da placa entregam ~1.80V (VCCIN)!",
      vcoreTip: "NUNCA se assuste ao medir 1.80V nas bobinas da CPU de uma H81 (LGA 1150) — essa tensão é o VCCIN oficial da 4ª geração Haswell!",
      auxRailName: "VAXG (iGPU) / VCCIO 1.05V", auxRailNet: "VAXG_VCCIO",
      auxRailVolt: "VAXG (iGPU): 0V com GPU offboard ou ~0.9V com onboard | VCCIO/VTT: 1.05V",
      auxRailRes: "5 Ω a 30 Ω com CPU",
      auxRailDesc: "Alimenta o vídeo integrado (VAXG) em LGA 1155 e o barramento de I/O (VCCIO 1.05V).",
      auxRailTip: "Em LGA 1155 com placa de vídeo dedicada espetada, é perfeitamente normal a bobina VAXG ficar em 0V!",
      extraCoil: {
        ref: "PL7_1V05", title: "Bobina VCCIO / VTT 1.05V (LGA 1155)",
        stage: 5, inNet: "+3.3V_MAIN", outNet: "VCCIO_1V05",
        voltage: "+1.05V (essencial para memória, PCIe e DMI em H61/B75!)",
        resistance: "15 Ω a 80 Ω normal",
        desc: "Tensão de 1.05V que alimenta o PCH e o barramento I/O da CPU em placas H61/B75/H67.",
        benchTip: "Se não houver 1.05V aqui, a placa liga os coolers mas nunca dá vídeo!"
      },
      dimmCount: 2, hasM2: false,
      ramType: "DDR3", ramNet: "VDDQ_1V5", ramCoilVolt: "1.50V (DDR3)", ramSlotVolt: "VDD 1.50V | VTT 0.75V | VDDSPD 3.3V",
      ramRes: "60 Ω a 300 Ω sem pentes", ramDesc: "Fonte principal da memória DDR3 (1.50V) e regulador linear VTT (0.75V).",
      ramTip: "Se a H61 bipa memória ou fica em loop infinito: meça 1.50V na bobina, 0.75V no VTT e limpe os contatos/pinos do soquete LGA 1155!",
      pcieSpec: "PCIe 2.0 / 3.0 x16",
      chipsetName: "Intel PCH H61 / B75 / H81", chipsetShort: "PCH H61/H81", chipsetCoreNet: "PCH_1V05", chipsetCoreVolt: "1.05V",
      chipsetVolt: "Standby: +3.3VSB + RTC 3.0V | Ligada: +1.05V Core + 1.8V",
      chipsetRes: "15 Ω a 90 Ω normal. < 3 Ω = PCH em curto!",
      chipsetDesc: "Chipset Intel Series 6/7/8. Em placas H61/H81 costuma ter um dissipador pequeno e queima se houver surto nas portas USB traseiras.",
      chipsetTip: "PCH fervendo em standby? Meça curto nos pinos de dados (D+/D-) das USBs!",
      biosSpec: "SOIC-8 32Mb/64Mb — 3.3V (W25Q32 / W25Q64)", biosPowerNet: "+3.3VSB",
      biosVolt: "✅ +3.30V no Pino 8 (compatível direto com CH341A 3.3V!)",
      biosDesc: "Chip BIOS 3.3V de 4MB ou 8MB (em Gigabyte geralmente tem 2 chips: M_BIOS principal + B_BIOS backup!).",
      biosTip: "H61 não reconhece Core i5/i7 de 3ª geração (Ivy Bridge)? Precisa atualizar a BIOS para versão com suporte a 22nm (ME8)!",
      sioModel: "ITE IT8728F / Nuvoton NCT6776F",
      powerSequence: [
        { step: 1, title: "1. Standby (5VSB → 3.3VSB + BAT1 3.0V)", desc: "Fonte na tomada: +5VSB, +3.3VSB (PL21), BAT1 > 2.8V e cristal 32.768 kHz." },
        { step: 2, title: "2. Power SW → Super I/O → PCH", desc: "PWR_SW cai para 0V; Super I/O manda PWRBTN# para o PCH H61/H81." },
        { step: 3, title: "3. Fonte Liga (PS_ON# → 12V / 5V / 3.3V)", desc: "Fonte arma e libera +12V (EPS 4p/8p), +5V e +3.3V." },
        { step: 4, title: "4. Memória DDR3 (1.50V + VTT 0.75V)", desc: "Sobe PL10_RAM (1.50V) e regulador VTT (0.75V)." },
        { step: 5, title: "5. PCH Core & VCCIO (1.05V)", desc: "Sobem PL20_PCH (1.05V) e PL7 (1.05V VCCIO)." },
        { step: 6, title: "6. VCore (~1.1V H61) ou VCCIN (~1.8V H81) → POST", desc: "Sobe o VRM da CPU via SVID, libera PWR_OK e CPU_RESET#, lê a BIOS 3.3V e dá imagem!" }
      ]
    }),

    // 5. INTEL LGA 1151 / 1200 — H110 / H310 / B460 / H510
    buildPlatformMotherboard({
      id: "plat-intel-h310-h510",
      group: "intel",
      shortLabel: "Intel H110 / H310 / H510",
      name: "Intel LGA 1151 / 1200 — H110 / H310 / B460 / H510 (Mapa de Bancada)",
      subtitle: "Ex.: H110M-CS/BR, Prime H310M-E R2.0, H310M M.2, H510M-A / H510M H, B460M Pro",
      source: "Referência Técnica Intel 6ª a 11ª Geração (LGA 1151 v1/v2 & LGA 1200)",
      platformCard: {
        bios: "✅ BIOS 3.3V (128Mb / 16MB — atenção à Intel ME Region!)",
        ram: "DDR4 (VDDQ 1.20V • VPP 2.50V • VTT 0.60V)",
        chipset: "Intel PCH H110 / H310 / B460 / H510 (Core 1.00V + 1.8V + 3.3VSB)",
        topFault: "Demora de 20–40s para dar vídeo (ME Region corrompida na BIOS!), confusão entre LGA 1151 v1 (6ª/7ª) e v2 (8ª/9ª), pinos tortos no soquete e falta de VCCSA/VCCIO."
      },
      socketRef: "LGA1151_1200", socketLabel: "Intel LGA 1151 / LGA 1200", cpuFamily: "6ª/7ª Ger. (H110), 8ª/9ª Ger. (H310/B360) e 10ª/11ª Ger. (H410/B460/H510)",
      socketTip: "Cuidado clássico: LGA 1151 de 6ª/7ª gen (H110/B250) NÃO funciona com CPUs 8ª/9ª gen (H310/B360) mesmo tendo o mesmo encaixe físico!",
      ioDesc: "HDMI / VGA / DP, USB 3.2 Gen1, LAN Gigabit, Áudio ALC887/897",
      epsLabel: "8 Pinos (ou 4 Pinos)", pwmModel: "ASP1400CTB / ISL95858 / RT3607BC / NCP81220", svidBus: "Intel SVID",
      mosType: "MOSFET / DrMOS", vcorePhases: 4, vcoreNet: "VCORE_CPU",
      vcoreVolt: "0.85V a 1.32V (CPU Core)",
      vcoreRes: "Sem CPU: > 40 Ω | Com CPU: 1.5 Ω a 12 Ω normal",
      vcoreDesc: "Fases principais do VCore da CPU (Core i3/i5/i7 6ª–11ª geração).",
      vcoreTip: "Sem VCore em H310/H510? Meça primeiro VCCSA (~1.05V) e VCCIO (~0.95V) — sem eles a CPU não conversa via SVID!",
      auxRailName: "VCCGT (iGPU) & VCCSA (System Agent)", auxRailNet: "VCCGT_SA",
      auxRailVolt: "VCCSA: ~1.05V (obrigatório!) | VCCGT: 0V sem vídeo integrado ou ~0.85V ativo",
      auxRailRes: "VCCSA: 8 Ω a 35 Ω com CPU",
      auxRailDesc: "VCCSA alimenta o controlador de memória e PCIe da CPU; VCCGT alimenta o vídeo integrado Intel UHD.",
      auxRailTip: "Em CPUs com final 'F' (ex.: i5-9400F, i5-10400F) NÃO existe vídeo integrado — a bobina VCCGT fica sempre em 0V (normal!).",
      extraCoil: {
        ref: "PL7_VCCIO", title: "Bobina VCCIO (0.95V) & 1.0V_PCH",
        stage: 5, inNet: "+3.3V_MAIN", outNet: "VCCIO_0V95",
        voltage: "+0.95V (VCCIO)",
        resistance: "15 Ω a 70 Ω normal",
        desc: "Alimentação crítica do barramento I/O do processador Intel 6ª–11ª geração.",
        benchTip: "Se VCCIO (0.95V) ou VCCSA (1.05V) faltarem, a placa liga e fica parada sem vídeo!"
      },
      dimmCount: 2,
      ramType: "DDR4", ramNet: "VDDQ_1V2", ramCoilVolt: "1.20V (DDR4) + VPP 2.50V", ramSlotVolt: "VDD 1.20V | VPP 2.50V | VTT 0.60V",
      ramRes: "50 Ω a 250 Ω sem pentes", ramDesc: "Fonte DDR4 dos slots DIMM e controlador de memória.",
      ramTip: "Se 1 slot de memória não funciona, inspecione os pinos do Canal A/B do soquete no microscópio.",
      pcieSpec: "PCIe 3.0 x16 (4.0 em 11ª Ger.)", m2Spec: "M.2 PCIe 3.0 x4",
      chipsetName: "Intel PCH H110 / H310 / B460 / H510", chipsetShort: "PCH 100–500", chipsetCoreNet: "PCH_1V0", chipsetCoreVolt: "1.00V (+ 1.8V aux)",
      chipsetVolt: "Standby: +3.3VSB + 1.0V_PRIM | Ligada: 1.00V + 1.80V",
      chipsetRes: "12 Ω a 80 Ω normal. < 2.5 Ω = PCH em curto!",
      chipsetDesc: "PCH Intel de 14nm/22nm integrando USB 3.0, SATA, Áudio HD e interface SPI da BIOS.",
      chipsetTip: "Em H310/H510 existe tensão 1.0V_PRIM já em standby em vários modelos — confira curto nela se a placa não liga!",
      biosSpec: "SOIC-8 128Mb (16MB) — 3.3V (W25Q128JV)", biosPowerNet: "+3.3VSB",
      biosVolt: "✅ +3.30V no Pino 8 (algumas H510 usam 1.8V — SEMPRE medir antes!)",
      biosDesc: "Contém BIOS UEFI + Intel Management Engine (ME Region).",
      biosTip: "Ao regravar BIOS baixada de outra placa, faça 'Clean ME' — senão a placa demora 30 segundos para dar imagem ou desliga exatamente após 30 minutos!",
      sioModel: "Nuvoton NCT5539D / NCT6798D / ITE IT8686E",
      powerSequence: [
        { step: 1, title: "1. Standby (5VSB → 3.3VSB → 1.0V_PRIM)", desc: "Fonte na tomada: +5VSB, +3.3VSB, BAT1 3.0V e tensão primária do PCH." },
        { step: 2, title: "2. Power SW → Super I/O → RSMRST#", desc: "PWR_SW cai para 0V; Super I/O envia sinal de start ao PCH." },
        { step: 3, title: "3. Fonte Liga (12V / 5V / 3.3V)", desc: "PS_ON# vai a 0V e a fonte libera +12V, +5V e +3.3V." },
        { step: 4, title: "4. Memória DDR4 (1.20V + VPP 2.5V)", desc: "Sobe PL10_RAM (1.20V) e VTT (0.60V)." },
        { step: 5, title: "5. PCH 1.0V + VCCIO (0.95V) + VCCSA (1.05V)", desc: "Sobem as tensões do PCH e barramentos da CPU." },
        { step: 6, title: "6. SVID: VCore (~1.1V) → Clean ME / BIOS → POST", desc: "Sobe o VCore, libera CPU_RESET#, lê a BIOS + ME Region e gera imagem!" }
      ]
    }),

    // 6. INTEL LGA 1700 — H610 / B660 / B760
    buildPlatformMotherboard({
      id: "plat-intel-b660-b760",
      group: "intel",
      shortLabel: "Intel H610 / B660 / B760",
      name: "Intel LGA 1700 — H610 / B660 / B760 (Mapa de Bancada)",
      subtitle: "Ex.: Prime H610M-E D4, H610M H, B660M Aorus Pro, B760M Gaming Plus, TUF B760M",
      source: "Referência Técnica Intel 12ª / 13ª / 14ª Geração (LGA 1700 — Series 600/700)",
      platformCard: {
        bios: "⚠️ BIOS 256Mb (32MB — pode ser 1.8V ou 3.3V conforme modelo: MEDIR Pino 8!)",
        ram: "DDR4 (1.20V) ou DDR5 (+5.0V direto no slot → PMIC no pente!)",
        chipset: "Intel PCH H610 / B660 / B760 (Core 0.82V + 1.05V + 1.8V_PRIM)",
        topFault: "Falta de VCCAUX 1.80V (nova malha vital da 12ª–14ª gen!), pinos tortos ou empenamento do ILM LGA 1700 matando canal de RAM, BIOS 32MB desatualizada para 13ª/14ª gen."
      },
      socketRef: "LGA1700_SKT", socketLabel: "Intel LGA 1700 (Retangular — 1.700 pinos)", cpuFamily: "12ª / 13ª / 14ª Geração Intel Core (Alder / Raptor Lake)",
      socketTip: "Atenção na bancada: o soquete LGA 1700 é retangular e muito sensível à pressão do cooler — empenamento leve faz falhar o Canal A ou B da RAM!",
      ioDesc: "HDMI 2.1 / DP 1.4, USB 3.2 Gen2x2, LAN 2.5G (Intel I225 / RTL8125), Wi-Fi",
      epsLabel: "8 Pinos (ou 8+4)", pwmModel: "Renesas RAA229131 / Richtek RT3628AE / MP2960", svidBus: "Intel SVID (IMVP9)",
      mosType: "DrMOS 50-70A", vcorePhases: 4, vcoreNet: "VCORE_CPU",
      vcoreVolt: "0.80V a 1.38V (IMVP9 — Fases DrMOS)",
      vcoreRes: "Sem CPU: > 40 Ω | Com CPU 12ª–14ª: 0.8 Ω a 6 Ω normal!",
      vcoreDesc: "Alimenta P-Cores e E-Cores do processador LGA 1700.",
      vcoreTip: "Em LGA 1700 o VCore só sobe DEPOIS que a nova malha VCCAUX (1.80V) estiver presente!",
      auxRailName: "VCCAUX 1.80V (Nova Linha Crítica!)", auxRailNet: "VCCAUX_1V8",
      auxRailVolt: "+1.80V (OBRIGATÓRIA em toda placa LGA 1700!)",
      auxRailRes: "10 Ω a 50 Ω com CPU",
      auxRailDesc: "A partir da 12ª geração Intel, os reguladores de VCCSA/VCCIO foram integrados na CPU alimentados por esta bobina de +1.80V (VCCAUX)!",
      auxRailTip: "Dica de ouro em H610/B660/B760: placa liga e não sobe VCore? Meça a bobina VCCAUX (1.80V) — sem ela, o processador LGA 1700 nem acorda!",
      extraCoil: {
        ref: "PL7_GT", title: "Bobina VCCGT (iGPU Intel UHD 730/770)",
        stage: 6, inNet: "+12V_EPS", outNet: "VCCGT_IGPU",
        voltage: "0V em CPUs 'F' ou com GPU dedicada | ~0.85V com vídeo onboard ativo",
        resistance: "3 Ω a 25 Ω com CPU",
        desc: "Alimenta a GPU integrada Intel UHD 730/770.",
        benchTip: "Normal ficar em 0V quando o cliente usa i5-12400F / i5-13400F / placa de vídeo dedicada!"
      },
      ramType: "DDR4 / DDR5", ramNet: "VDDQ_RAM", ramCoilVolt: "1.20V (versão D4) ou +5.0V → PMIC (versão DDR5)", ramSlotVolt: "D4: 1.20V + VPP 2.5V | D5: +5.0V (PMIC no pente gera 1.10V)",
      ramRes: "D4 > 50 Ω | D5 (+5V) > 200 Ω", ramDesc: "Placas H610/B660/B760 existem em versões DDR4 (bobina 1.20V) e DDR5 (+5V direto no slot).",
      ramTip: "Se trava no LED DRAM com 2 pentes mas liga com 1, afrouxe levemente o cooler (empenamento LGA 1700) e confira os pinos do soquete!",
      pcieSpec: "PCIe 4.0 / 5.0 x16", m2Spec: "M.2 PCIe 4.0 x4",
      chipsetName: "Intel PCH H610 / B660 / B760", chipsetShort: "PCH 600/700", chipsetCoreNet: "PCH_0V82", chipsetCoreVolt: "0.82V (+ 1.05V aux)",
      chipsetVolt: "Standby: +3.3VSB + 1.8V_PRIM + 0.82V_PRIM | Ligada: 0.82V + 1.05V + 1.8V",
      chipsetRes: "10 Ω a 60 Ω normal. < 2 Ω = curto no PCH!",
      chipsetDesc: "PCH Intel série 600/700 com núcleo em baixa tensão (0.82V).",
      chipsetTip: "Não confunda 0.82V na bobina do PCH com tensão baixa/defeito — em H610/B660/B760, 0.82V é a tensão nominal exata do PCH!",
      biosSpec: "SOIC-8 / WSON-8 256Mb (32MB) — Conferir 1.8V vs 3.3V!", biosPowerNet: "+3.3VSB",
      biosVolt: "⚠️ Medir Pino 8 (1.8V ou 3.3V conforme fabricante)!",
      biosDesc: "Firmware de 32MB com Intel ME v16. Placas H610/B660 de 2022 precisam de update de BIOS para ligar CPUs 13ª/14ª geração!",
      biosTip: "Liga coolers e trava no LED CPU com i5-13400/14400 em placa H610/B660? Quase sempre é BIOS antiga precisando de atualização!",
      sioModel: "Nuvoton NCT6798D / ITE IT8689E",
      powerSequence: [
        { step: 1, title: "1. Standby (5VSB → 3.3VSB → 1.8V/0.82V_PRIM)", desc: "Fonte na tomada: +5VSB, +3.3VSB, 1.8V primária e BAT1 3.0V." },
        { step: 2, title: "2. Power SW → Super I/O → PCH", desc: "PWR_SW cai para 0V; Super I/O aciona o PCH série 600/700." },
        { step: 3, title: "3. Fonte Liga (12V / 5V / 3.3V)", desc: "PS_ON# vai a 0V; fonte libera +12V (EPS 8p), +5V e +3.3V." },
        { step: 4, title: "4. Memória (1.20V D4 ou +5V D5) + PCH 0.82V", desc: "Sobe a alimentação da memória e o núcleo 0.82V / 1.05V do PCH." },
        { step: 5, title: "5. VCCAUX 1.80V (Crítico LGA 1700!)", desc: "Sobe a bobina VCCAUX (1.80V) que desperta os blocos internos da CPU LGA 1700." },
        { step: 6, title: "6. IMVP9 SVID: VCore (~1.1V) → BIOS 32MB → POST", desc: "DrMOS sobem o VCore, libera CPU_RESET#, lê BIOS 32MB + ME16 e dá vídeo!" }
      ]
    })
  ];

  // ==================== MAPA 7: PLACA DE VÍDEO (GPU RTX / RX) ====================
  function buildGpuReference() {
    const parts = [];
    const pins = [];
    function addComp(cfg) {
      const compPins = (cfg.pinDefs || []).map((pd, i) => {
        const p = { x: cfg.x + pd.rx * cfg.w, y: cfg.y + pd.ry * cfg.h, num: pd.num || String(i + 1), net: pd.net, partName: cfg.ref, side: cfg.side || "top" };
        pins.push(p);
        return p;
      });
      parts.push({
        ref: cfg.ref, title: cfg.title, type: cfg.type, side: cfg.side || "top",
        x: cfg.x, y: cfg.y, w: cfg.w, h: cfg.h,
        voltage: cfg.voltage || "", resistance: cfg.resistance || "", desc: cfg.desc || "", benchTip: cfg.benchTip || "",
        stage: cfg.stage || 0, nets: Array.from(new Set([...(cfg.nets || []), ...compPins.map((p) => p.net)])), pins: compPins
      });
    }

    addComp({
      ref: "HDMI_DP", title: "Saídas de Vídeo (HDMI + 3x DisplayPort)", type: "conn",
      x: 24, y: 70, w: 46, h: 250, stage: 6,
      voltage: "HDMI pino 18: +5V | HDMI pino 19 (HPD): +5V com monitor | DP HPD: 3.3V",
      resistance: "Linhas TMDS / Main Link: ~0.45V–0.65V em diodo",
      desc: "Portas digitais ligadas ao Die da GPU com proteção ESD.",
      benchTip: "Sem vídeo só no HDMI? Meça +5V no pino 18 — o fusível SMD dessa linha queima muito!",
      pinDefs: [{ rx: 0.8, ry: 0.2, num: "5V", net: "GPU_5V" }, { rx: 0.8, ry: 0.8, num: "GND", net: "GND" }]
    });
    addComp({
      ref: "PL13_5V", title: "Bobina 5V da GPU (PL13 — Drivers VRM & HDMI)", type: "coil",
      x: 108, y: 65, w: 46, h: 42, stage: 2,
      voltage: "+5.0V (1ª tensão buck a subir na GPU!)", resistance: "> 200 Ω normal. < 20 Ω = curto!",
      desc: "Alimenta os CIs PWM, DrMOS, regulador 1.8V e o +5V do HDMI.",
      benchTip: "Sem 5V aqui, nenhuma outra bobina da placa de vídeo sobe!",
      pinDefs: [{ rx: 0.2, ry: 0.5, num: "IN", net: "+12V_SLOT" }, { rx: 0.8, ry: 0.5, num: "OUT", net: "GPU_5V" }]
    });
    addComp({
      ref: "PL12_1V8", title: "Bobina 1.8V da GPU (PL12 — VBIOS, PLL & Lógica)", type: "coil",
      x: 108, y: 125, w: 46, h: 42, stage: 3,
      voltage: "+1.80V (2ª tensão da sequência!)", resistance: "200 Ω a 1.5 kΩ normal. < 30 Ω = curto grave!",
      desc: "Alimenta a lógica auxiliar do chip GPU e o chip VBIOS 1.8V.",
      benchTip: "Curto em 1.8V aquecendo o próprio Die da GPU normalmente condena o chip GPU!",
      pinDefs: [{ rx: 0.2, ry: 0.5, num: "IN", net: "GPU_5V" }, { rx: 0.8, ry: 0.5, num: "OUT", net: "GPU_1V8" }]
    });
    addComp({
      ref: "PL11_PEX", title: "Bobina PEX_VDD (~0.95V — Interface PCIe)", type: "coil",
      x: 108, y: 185, w: 46, h: 42, stage: 6,
      voltage: "0.90V a 1.00V (última tensão a subir!)", resistance: "5 Ω a 30 Ω normal. < 1 Ω = curto no bloco PCIe do Die!",
      desc: "Alimenta o controlador PCIe dentro da GPU.",
      benchTip: "Sem PEX 0.95V a placa liga os fans mas nunca é detectada!",
      pinDefs: [{ rx: 0.2, ry: 0.5, num: "IN", net: "GPU_5V" }, { rx: 0.8, ry: 0.5, num: "OUT", net: "PEX_0V95" }]
    });
    addComp({
      ref: "U2_VBIOS", title: "Chip VBIOS da GPU (SPI 8 Pinos — 1.8V!)", type: "ic",
      x: 108, y: 248, w: 50, h: 40, stage: 3,
      voltage: "⚠️ +1.80V no Pino 8 (usar adaptador 1.8V!)", resistance: "> 200 Ω contra GND",
      desc: "Armazena o firmware VBIOS da placa de vídeo.",
      benchTip: "Todas as tensões presentes (5V, 1.8V, VCore, VRAM, PEX) mas sem imagem? Regrave o VBIOS original!",
      pinDefs: [{ rx: 0.8, ry: 0.5, num: "VCC", net: "GPU_1V8" }, { rx: 0.2, ry: 0.5, num: "GND", net: "GND" }]
    });
    addComp({
      ref: "GPU_DIE", title: "Processador Gráfico — Chip GPU (BGA)", type: "ic",
      x: 248, y: 132, w: 148, h: 148, stage: 4,
      voltage: "VCore: 0.75V–1.05V | VRAM: 1.35V | PEX: 0.95V | Aux: 1.8V",
      resistance: "⚠️ ATENÇÃO: VCore da GPU mede 0.3 Ω a 2.5 Ω NORMALMENTE!",
      desc: "Chip gráfico principal (NVIDIA RTX / AMD RX).",
      benchTip: "Nunca condene uma GPU só porque o multímetro bipou no VCore — resistência abaixo de 1 Ω é normal em GPUs modernas!",
      pinDefs: [
        { rx: 0.08, ry: 0.3, num: "1V8", net: "GPU_1V8" }, { rx: 0.08, ry: 0.7, num: "PEX", net: "PEX_0V95" },
        { rx: 0.92, ry: 0.5, num: "NVVDD", net: "GPU_VCORE" }, { rx: 0.5, ry: 0.08, num: "FBVDD", net: "GPU_VRAM" },
        { rx: 0.5, ry: 0.92, num: "PCIe", net: "PCIE_LANES" }
      ]
    });

    [["M_A0", 200, 145], ["M_A1", 200, 215], ["M_B0", 262, 68], ["M_B1", 330, 68], ["M_C0", 408, 145], ["M_C1", 408, 215]].forEach(([ref, x, y]) => {
      addComp({
        ref, title: `Módulo Memória VRAM GDDR6 (${ref})`, type: "ic", x, y, w: 38, h: 48, stage: 5,
        voltage: "FBVDDQ: 1.35V (GDDR6) / 1.50V (GDDR5)", resistance: "15 Ω a 60 Ω normal (medir na PL10_MEM)",
        desc: `Chip VRAM (${ref}). Artefatos ou Código 43 costumam vir de solda BGA trincada nos módulos próximos ao slot PCIe.`,
        benchTip: "Rode MATS/MODS (NVIDIA) ou tserver (AMD) para identificar qual chip exato (A0..C1) está com erro!",
        pinDefs: [{ rx: 0.5, ry: 0.2, num: "VDD", net: "GPU_VRAM" }, { rx: 0.5, ry: 0.8, num: "1V8", net: "GPU_1V8" }]
      });
    });

    addComp({
      ref: "PL10_MEM", title: "Bobina Memórias VRAM (FBVDDQ — PL10)", type: "coil",
      x: 472, y: 66, w: 46, h: 42, stage: 5,
      voltage: "1.35V (GDDR6/6X) ou 1.50V (GDDR5)", resistance: "15 Ω a 65 Ω normal. < 5 Ω = curto em VRAM ou DrMOS!",
      desc: "Alimenta todos os chips de memória de vídeo.",
      benchTip: "Sobe logo após o VCore da GPU.",
      pinDefs: [{ rx: 0.8, ry: 0.5, num: "IN", net: "+12V_EXT" }, { rx: 0.2, ry: 0.5, num: "OUT", net: "GPU_VRAM" }]
    });

    for (let i = 0; i < 4; i++) {
      const by = 122 + i * 48;
      addComp({
        ref: `PL${i + 1}`, title: `Bobina VCore GPU — Fase ${i + 1} (NVVDD — PL${i + 1})`, type: "coil",
        x: 472, y: by, w: 46, h: 38, stage: 4,
        voltage: "0.75V a 1.05V", resistance: "0.3 Ω a 2.5 Ω normal!",
        desc: `Fase ${i + 1} do VCore (NVVDD) da GPU.`,
        benchTip: "Curto no 12V externo? Meça continuidade entre +12V_EXT e cada bobina PL1–PL4 para achar o DrMOS queimado!",
        pinDefs: [{ rx: 0.15, ry: 0.5, num: "OUT", net: "GPU_VCORE" }, { rx: 0.85, ry: 0.5, num: "SW", net: `GPU_SW${i + 1}` }]
      });
      addComp({
        ref: `PQ${i + 1}`, title: `DrMOS Fase ${i + 1} VCore GPU (PQ${i + 1})`, type: "mos",
        x: 530, y: by + 3, w: 38, h: 32, stage: 4,
        voltage: "Entrada: +12V | VCC: +5V", resistance: "+12V contra GND > 500 Ω",
        desc: `Estágio DrMOS da Fase ${i + 1}. Componente que mais fecha curto em GPUs.`,
        benchTip: "Se o DrMOS fechar curto entre +12V e SW, remova-o e teste se o curto sumiu antes de ligar!",
        pinDefs: [{ rx: 0.15, ry: 0.5, num: "SW", net: `GPU_SW${i + 1}` }, { rx: 0.85, ry: 0.25, num: "12V", net: "+12V_EXT" }, { rx: 0.85, ry: 0.75, num: "5V", net: "GPU_5V" }]
      });
      addComp({
        ref: `PC${i + 1}`, title: `Capacitor Sólido 12V GPU (PC${i + 1})`, type: "cap",
        x: 582, y: by + 5, w: 28, h: 28, stage: 1,
        voltage: "+12.0V", resistance: "> 500 Ω contra GND",
        desc: "Capacitor de entrada 12V da GPU.", benchTip: "Confira oxidação ou estufamento.",
        pinDefs: [{ rx: 0.5, ry: 0.2, num: "+", net: "+12V_EXT" }, { rx: 0.5, ry: 0.8, num: "-", net: "GND" }]
      });
    }

    addComp({
      ref: "PWR_8P_16P", title: "Conector Energia GPU (8-pin / 12VHPWR)", type: "conn",
      x: 632, y: 40, w: 80, h: 52, stage: 1,
      voltage: "+12.0V + Sense0/Sense1 (GND)", resistance: "> 500 Ω normal (< 20 Ω = CURTO!)",
      desc: "Entrada +12V externa de alta potência.", benchTip: "Meça sempre antes de energizar a GPU!",
      pinDefs: [{ rx: 0.3, ry: 0.8, num: "12V", net: "+12V_EXT" }, { rx: 0.7, ry: 0.8, num: "GND", net: "GND" }]
    });
    addComp({
      ref: "R005_SHUNT", title: "Resistor Shunt (R005 — Sensor de Corrente 12V)", type: "res",
      x: 642, y: 120, w: 58, h: 32, stage: 1,
      voltage: "+12.0V dos dois lados", resistance: "0.005 Ω entre terminais | > 500 Ω para GND",
      desc: "Mede consumo em Watts da GPU; se abrir, trava o clock no mínimo ou corta 12V.",
      benchTip: "Divide o lado do conector do lado dos DrMOS — ótimo para isolar curto!",
      pinDefs: [{ rx: 0.5, ry: 0.2, num: "1", net: "+12V_EXT" }, { rx: 0.5, ry: 0.8, num: "2", net: "+12V_EXT" }]
    });
    addComp({
      ref: "GPU_PCIE", title: "Dedos Dourados PCIe x16 da GPU", type: "conn",
      x: 118, y: 344, w: 360, h: 38, stage: 1,
      voltage: "+12V (B1–B3, A2–A3) | +3.3V (B8, A9–A10) | A11 PERST# (3.3V)",
      resistance: "+12V > 500 Ω | +3.3V > 200 Ω | Pistas PER: ~0.40V–0.60V em diodo",
      desc: "Conector edge x16. Veja todos os 164 pinos detalhados no Catálogo → GPU PCIe x16.",
      benchTip: "Confira os capacitores SMD minúsculos logo acima dos dedos dourados!",
      pinDefs: [{ rx: 0.06, ry: 0.2, num: "12V", net: "+12V_SLOT" }, { rx: 0.16, ry: 0.2, num: "3V3", net: "+3.3V_SLOT" }, { rx: 0.55, ry: 0.2, num: "TX", net: "PCIE_LANES" }]
    });

    return {
      id: "ref-gpu-pcb",
      group: "gpu",
      shortLabel: "GPU RTX / RX",
      name: "Placa de Vídeo / GPU — RTX & RX (Bobinas, VRM, VRAM & Start)",
      subtitle: "Referência interativa de reparo de GPUs NVIDIA RTX / GTX & AMD RX",
      source: "Arquitetura Padrão GPUs Modernas (Referência Técnica PinoutLab)",
      isRealBoardView: false,
      platformCard: {
        bios: "⚠️ VBIOS 1.8V (W25Q80/16 — usar adaptador 1.8V no gravador!)",
        ram: "GDDR6 / GDDR6X (FBVDDQ 1.35V • 15–65 Ω normal)",
        chipset: "GPU Die (VCore 0.3–2.5 Ω normal! • PEX 0.95V • 1.8V • 5V)",
        topFault: "DrMOS em curto no +12V, módulo VRAM perto do slot PCIe com solda trincada (Código 43/artefatos) ou fusível +5V do HDMI queimado."
      },
      bounds: { minX: 0, maxX: 740, minY: 0, maxY: 405 },
      outline: [[14, 24], [724, 24], [724, 344], [486, 344], [486, 388], [110, 388], [110, 344], [14, 344], [14, 24]],
      parts,
      pins,
      powerSequence: [
        { step: 1, title: "1. Entradas 12V & 3.3V (Sem curto!)", desc: "Meça +12V do slot, +12V do conector externo (R005) e +3.3V do slot antes de ligar." },
        { step: 2, title: "2. Bobina 5V (PL13_5V)", desc: "Primeira fonte a subir (+5.0V): alimenta PWMs, DrMOS, regulador 1.8V e +5V do HDMI." },
        { step: 3, title: "3. Bobina 1.8V (PL12_1V8) & VBIOS", desc: "Segunda tensão (+1.80V): alimenta lógica da GPU e o chip VBIOS." },
        { step: 4, title: "4. VCore NVVDD (PL1..PL4)", desc: "Sobe ~0.75V–1.05V (resistência normal 0.3 Ω–2.5 Ω)." },
        { step: 5, title: "5. Memórias VRAM FBVDDQ (PL10)", desc: "Sobe ~1.35V (GDDR6) para os módulos ao redor do Die." },
        { step: 6, title: "6. PEX 0.95V (PL11_PEX) → Vídeo!", desc: "Última tensão (~0.95V); GPU lê VBIOS e libera imagem no HDMI/DP." }
      ]
    };
  }

  return {
    COMP_TYPES,
    parseBoardViewBuffer,
    BUILTIN_BOARDS: [...BUILTIN_MOTHERBOARDS, buildGpuReference()]
  };
})();
