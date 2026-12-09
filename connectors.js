// ============================================================================
// PinoutLab — Banco Oficial de Conectores de Placas de Vídeo (GPU),
// Saídas de Vídeo, Alimentação ATX/EPS e Conectores de Placa-Mãe
// 100% baseado nos padrões oficiais PCI-SIG, VESA, HDMI, ATX12V, SATA e USB-IF
// ============================================================================

window.PINOUT_CONNECTORS = (function () {
  // Gerador oficial exato do barramento PCIe x16 (164 pinos: B1..B82 e A1..A82)
  function buildPcieX16() {
    const sideB = [
      ["B1", "+12V", "pwr", "Alimentação +12V principal do slot (máx. 5.5A somados nos pinos +12V — até 66W). Medição crítica de curto em GPUs!"],
      ["B2", "+12V", "pwr", "Alimentação +12V principal do slot PCIe. Em curto com GND impede a placa-mãe de ligar (desarma proteção da fonte)."],
      ["B3", "+12V", "pwr", "Alimentação +12V principal do slot PCIe (compartilhado com A2 e A3)."],
      ["B4", "GND", "gnd", "Terra de referência (Ground) de retorno de corrente."],
      ["B5", "SMCLK", "ctrl", "Clock do barramento SMBus (I2C de gerenciamento do sistema). Opcional em muitas GPUs."],
      ["B6", "SMDAT", "ctrl", "Dados do barramento SMBus (I2C de gerenciamento)."],
      ["B7", "GND", "gnd", "Terra de referência (Ground)."],
      ["B8", "+3.3V", "pwr33", "Alimentação +3.3V principal do slot (máx. 3A / 9.9W). Alimenta lógica auxiliar e BIOS SPI em muitas placas de vídeo!"],
      ["B9", "JTAG1 (TRST#)", "debug", "Reset JTAG (teste de fábrica)."],
      ["B10", "+3.3Vaux", "pwr33", "Alimentação auxiliar +3.3V standby (mantida em suspensão)."],
      ["B11", "WAKE#", "ctrl", "Sinal para acordar o sistema (Wake from sleep), ativo baixo."],
      // CHANFRO / KEY NOTCH entre 11 e 12
      ["B12", "CLKREQ#", "clk", "Clock Request / Reservado (economia de energia do clock PCIe)."],
      ["B13", "GND", "gnd", "Terra de blindagem para pares diferenciais PCIe."],
      ["B14", "PETp0", "pcie", "Transmissão da placa-mãe para a GPU — Pista (Lane) 0 Positivo (TX+). Essencial para detecção x1/x16!"],
      ["B15", "PETn0", "pcie", "Transmissão da placa-mãe para a GPU — Pista (Lane) 0 Negativo (TX-). Capacitores SMD de acoplamento ficam na placa-mãe."],
      ["B16", "GND", "gnd", "Terra de blindagem diferencial."],
      ["B17", "PRSNT2# (x1)", "ctrl", "Detecção de presença de placa x1 (interligado ao PRSNT1# na placa)."],
      ["B18", "GND", "gnd", "Terra de blindagem diferencial."]
    ];

    const sideA = [
      ["A1", "PRSNT1#", "ctrl", "Detecção de presença (Hot-Plug Present 1). Ligado internamente na GPU ao pino PRSNT2# (B81 em x16)."],
      ["A2", "+12V", "pwr", "Alimentação +12V principal do slot PCIe. Testar resistência/diodo contra GND ao diagnosticar GPU morta."],
      ["A3", "+12V", "pwr", "Alimentação +12V principal do slot PCIe."],
      ["A4", "GND", "gnd", "Terra de referência (Ground)."],
      ["A5", "JTAG2 (TCK)", "debug", "Clock JTAG (teste de fábrica)."],
      ["A6", "JTAG3 (TDI)", "debug", "Entrada de dados JTAG."],
      ["A7", "JTAG4 (TDO)", "debug", "Saída de dados JTAG."],
      ["A8", "JTAG5 (TMS)", "debug", "Seleção de modo JTAG."],
      ["A9", "+3.3V", "pwr33", "Alimentação +3.3V principal do slot PCIe. Curto aqui mata a linha de 3.3V da GPU!"],
      ["A10", "+3.3V", "pwr33", "Alimentação +3.3V principal do slot PCIe."],
      ["A11", "PERST#", "ctrl", "Reset fundamental do PCIe (3.3V lógico). Se ficar em 0V ou sem continuidade, a GPU nunca dá vídeo nem é detectada!"],
      // CHANFRO / KEY NOTCH entre 11 e 12
      ["A12", "GND", "gnd", "Terra de blindagem do sinal de clock."],
      ["A13", "REFCLK+", "clk", "Clock de referência PCIe 100 MHz (Positivo). Essencial para sincronismo entre CPU e GPU!"],
      ["A14", "REFCLK-", "clk", "Clock de referência PCIe 100 MHz (Negativo). Medir par diferencial em escala de diodo!"],
      ["A15", "GND", "gnd", "Terra de blindagem do sinal de clock."],
      ["A16", "PERp0", "pcie", "Recepção da placa-mãe (TX da GPU) — Pista 0 Positivo. Atenção: capacitor SMD de acoplamento fica na GPU perto do conector!"],
      ["A17", "PERn0", "pcie", "Recepção da placa-mãe (TX da GPU) — Pista 0 Negativo. Se capacitor SMD perto desse dedo cair, a GPU pode não detectar ou cair para velocidade menor."],
      ["A18", "GND", "gnd", "Terra de blindagem diferencial."]
    ];

    // Pistas 1..3 (seção x4: pinos 19..32)
    const sec4B = [
      ["B19", "PETp1", "pcie", "TX Placa-mãe -> GPU, Pista 1 (+)."],
      ["B20", "PETn1", "pcie", "TX Placa-mãe -> GPU, Pista 1 (-)."],
      ["B21", "GND", "gnd", "Terra de blindagem."],
      ["B22", "GND", "gnd", "Terra de blindagem."],
      ["B23", "PETp2", "pcie", "TX Placa-mãe -> GPU, Pista 2 (+)."],
      ["B24", "PETn2", "pcie", "TX Placa-mãe -> GPU, Pista 2 (-)."],
      ["B25", "GND", "gnd", "Terra de blindagem."],
      ["B26", "GND", "gnd", "Terra de blindagem."],
      ["B27", "PETp3", "pcie", "TX Placa-mãe -> GPU, Pista 3 (+)."],
      ["B28", "PETn3", "pcie", "TX Placa-mãe -> GPU, Pista 3 (-)."],
      ["B29", "GND", "gnd", "Terra de blindagem."],
      ["B30", "PWRBRK#", "rsvd", "Power Brake (redução emergencial de consumo) / Reservado."],
      ["B31", "PRSNT2# (x4)", "ctrl", "Detecção de presença para placas x4."],
      ["B32", "GND", "gnd", "Terra de blindagem."]
    ];
    const sec4A = [
      ["A19", "RSVD", "rsvd", "Reservado (não conectado)."],
      ["A20", "GND", "gnd", "Terra de blindagem."],
      ["A21", "PERp1", "pcie", "TX GPU -> Placa-mãe, Pista 1 (+). Verificar capacitor SMD de acoplamento na GPU."],
      ["A22", "PERn1", "pcie", "TX GPU -> Placa-mãe, Pista 1 (-). Verificar capacitor SMD de acoplamento na GPU."],
      ["A23", "GND", "gnd", "Terra de blindagem."],
      ["A24", "GND", "gnd", "Terra de blindagem."],
      ["A25", "PERp2", "pcie", "TX GPU -> Placa-mãe, Pista 2 (+)."],
      ["A26", "PERn2", "pcie", "TX GPU -> Placa-mãe, Pista 2 (-)."],
      ["A27", "GND", "gnd", "Terra de blindagem."],
      ["A28", "GND", "gnd", "Terra de blindagem."],
      ["A29", "PERp3", "pcie", "TX GPU -> Placa-mãe, Pista 3 (+)."],
      ["A30", "PERn3", "pcie", "TX GPU -> Placa-mãe, Pista 3 (-)."],
      ["A31", "GND", "gnd", "Terra de blindagem."],
      ["A32", "RSVD", "rsvd", "Reservado."]
    ];

    sideB.push(...sec4B);
    sideA.push(...sec4A);

    // Pistas 4..7 (seção x8: pinos 33..49)
    for (let lane = 4; lane <= 7; lane++) {
      const idxB = 33 + (lane - 4) * 4;
      sideB.push([`B${idxB}`, `PETp${lane}`, "pcie", `TX Placa-mãe -> GPU, Pista ${lane} (+).`]);
      sideB.push([`B${idxB + 1}`, `PETn${lane}`, "pcie", `TX Placa-mãe -> GPU, Pista ${lane} (-).`]);
      sideB.push([`B${idxB + 2}`, "GND", "gnd", "Terra de blindagem."]);
      if (lane < 7) sideB.push([`B${idxB + 3}`, "GND", "gnd", "Terra de blindagem."]);
    }
    sideB.push(["B48", "PRSNT2# (x8)", "ctrl", "Detecção de presença para placas x8."]);
    sideB.push(["B49", "GND", "gnd", "Terra de blindagem."]);

    sideA.push(["A33", "RSVD", "rsvd", "Reservado."]);
    sideA.push(["A34", "GND", "gnd", "Terra de blindagem."]);
    for (let lane = 4; lane <= 7; lane++) {
      const idxA = 35 + (lane - 4) * 4;
      sideA.push([`A${idxA}`, `PERp${lane}`, "pcie", `TX GPU -> Placa-mãe, Pista ${lane} (+). Capacitor SMD na GPU.`]);
      sideA.push([`A${idxA + 1}`, `PERn${lane}`, "pcie", `TX GPU -> Placa-mãe, Pista ${lane} (-). Capacitor SMD na GPU.`]);
      sideA.push([`A${idxA + 2}`, "GND", "gnd", "Terra de blindagem."]);
      if (lane < 7) sideA.push([`A${idxA + 3}`, "GND", "gnd", "Terra de blindagem."]);
    }

    // Pistas 8..15 (seção x16: pinos 50..82)
    for (let lane = 8; lane <= 15; lane++) {
      const idxB = 50 + (lane - 8) * 4;
      sideB.push([`B${idxB}`, `PETp${lane}`, "pcie", `TX Placa-mãe -> GPU, Pista ${lane} (+).`]);
      sideB.push([`B${idxB + 1}`, `PETn${lane}`, "pcie", `TX Placa-mãe -> GPU, Pista ${lane} (-).`]);
      sideB.push([`B${idxB + 2}`, "GND", "gnd", "Terra de blindagem."]);
      if (lane < 15) sideB.push([`B${idxB + 3}`, "GND", "gnd", "Terra de blindagem."]);
    }
    sideB.push(["B81", "PRSNT2# (x16)", "ctrl", "Detecção de presença para placas x16 (curto intencional com A1 dentro da GPU)."]);
    sideB.push(["B82", "RSVD", "rsvd", "Reservado."]);

    sideA.push(["A50", "RSVD", "rsvd", "Reservado."]);
    sideA.push(["A51", "GND", "gnd", "Terra de blindagem."]);
    for (let lane = 8; lane <= 15; lane++) {
      const idxA = 52 + (lane - 8) * 4;
      sideA.push([`A${idxA}`, `PERp${lane}`, "pcie", `TX GPU -> Placa-mãe, Pista ${lane} (+). Capacitor SMD na GPU.`]);
      sideA.push([`A${idxA + 1}`, `PERn${lane}`, "pcie", `TX GPU -> Placa-mãe, Pista ${lane} (-). Capacitor SMD na GPU.`]);
      sideA.push([`A${idxA + 2}`, "GND", "gnd", "Terra de blindagem."]);
      if (lane < 15) sideA.push([`A${idxA + 3}`, "GND", "gnd", "Terra de blindagem."]);
    }

    // Montar pinos com x = coluna (0..82, deixando espaço do chanfro na coluna 11) e y = 0 (Lado B) / 1 (Lado A)
    const pins = [];
    for (let i = 0; i < 82; i++) {
      const col = i < 11 ? i : i + 1; // coluna 11 é o chanfro físico!
      pins.push({ c: sideB[i][0], s: sideB[i][1], cat: sideB[i][2], desc: sideB[i][3], x: col, y: 0 });
      pins.push({ c: sideA[i][0], s: sideA[i][1], cat: sideA[i][2], desc: sideA[i][3], x: col, y: 1 });
    }

    return {
      id: "gpu-pcie-x16",
      name: "Slot / Conector PCIe x16 (Placa de Vídeo)",
      brand: "PCI-SIG",
      category: "gpu",
      family: "Placas de Vídeo NVIDIA / AMD / Intel (PCIe 1.0 a 5.0)",
      year: "Padrão Universal",
      source: "Especificação Oficial PCI-SIG CEM (164 pinos)",
      pinCount: 164,
      layout: "edge",
      notchAfterCol: 11,
      rowLabels: ["Lado B (Frente/Cooler)", "Lado A (Traseira/Backplate)"],
      viewNote: "Pinos 1–11 ficam à esquerda do chanfro (energia +12V, +3.3V, PERST#, SMBus). Pinos 12–82 ficam à direita (REFCLK 100 MHz e 16 pistas de dados). Dica de bancada: meça diodo em B1–B3/A2–A3 (+12V), B8/A9–A10 (+3.3V) e A11 (PERST#) antes de energizar uma GPU com suspeita de curto.",
      pins
    };
  }

  return [
    buildPcieX16(),

    // ==================== 12VHPWR / 12V-2x6 (RTX 40 / 50) ====================
    {
      id: "gpu-12vhpwr",
      name: "Conector GPU 12VHPWR / 12V-2x6 (16 Pinos)",
      brand: "PCI-SIG / ATX 3.0",
      category: "gpu",
      family: "RTX 3090 Ti / RTX 4070–4090 / RTX 5070–5090 (até 600W)",
      year: "2022–Atual",
      source: "Especificação Oficial PCI-SIG CEM 5.0 / 5.1 (12V-2x6)",
      pinCount: 16,
      layout: "connector",
      colsCount: 6,
      rowsCount: 3,
      viewNote: "Vista frontal do conector na Placa de Vídeo (trava no topo). Os 4 pinos finos (S1–S4) negociam a potência máxima: S3+S4 aterrados = 600W | S3 aterrado + S4 aberto = 450W | S3 aberto + S4 aterrado = 300W | Ambos abertos = 150W.",
      pins: [
        { c: "S1", s: "CARD_PWR_STABLE", cat: "ctrl", x: 1, y: 0, desc: "Sinal de estabilidade de energia (opcional / reservado para telemetria da placa)." },
        { c: "S2", s: "CARD_CBL_PRES#", cat: "ctrl", x: 2, y: 0, desc: "Detecção de cabo conectado (opcional)." },
        { c: "S3", s: "SENSE0", cat: "ctrl", x: 3, y: 0, desc: "Pino de codificação de potência 0. Ligado ao GND no cabo indica 450W (sozinho) ou 600W (junto com SENSE1)." },
        { c: "S4", s: "SENSE1", cat: "ctrl", x: 4, y: 0, desc: "Pino de codificação de potência 1. Ligado ao GND junto com SENSE0 libera 600W; sozinho libera 300W." },
        { c: "1", s: "+12V", cat: "pwr", x: 0, y: 1, desc: "Entrada de potência +12V (máx. 9.2A por pino). Verificar escurecimento/derretimento por mau contato!" },
        { c: "2", s: "+12V", cat: "pwr", x: 1, y: 1, desc: "Entrada de potência +12V (linha principal de VRM da GPU)." },
        { c: "3", s: "+12V", cat: "pwr", x: 2, y: 1, desc: "Entrada de potência +12V." },
        { c: "4", s: "+12V", cat: "pwr", x: 3, y: 1, desc: "Entrada de potência +12V." },
        { c: "5", s: "+12V", cat: "pwr", x: 4, y: 1, desc: "Entrada de potência +12V." },
        { c: "6", s: "+12V", cat: "pwr", x: 5, y: 1, desc: "Entrada de potência +12V." },
        { c: "7", s: "GND", cat: "gnd", x: 0, y: 2, desc: "Terra de alta corrente (retorno de +12V)." },
        { c: "8", s: "GND", cat: "gnd", x: 1, y: 2, desc: "Terra de alta corrente." },
        { c: "9", s: "GND", cat: "gnd", x: 2, y: 2, desc: "Terra de alta corrente." },
        { c: "10", s: "GND", cat: "gnd", x: 3, y: 2, desc: "Terra de alta corrente." },
        { c: "11", s: "GND", cat: "gnd", x: 4, y: 2, desc: "Terra de alta corrente." },
        { c: "12", s: "GND", cat: "gnd", x: 5, y: 2, desc: "Terra de alta corrente." }
      ]
    },

    // ==================== PCIe 8-PIN (150W) ====================
    {
      id: "gpu-pcie-8pin",
      name: "Conector GPU PCIe 8 Pinos (150W)",
      brand: "PCI-SIG",
      category: "gpu",
      family: "Placas de Vídeo (Alimentação Auxiliar 150W)",
      year: "Padrão Universal",
      source: "Especificação Oficial PCI-SIG 8-pin Auxiliary Power",
      pinCount: 8,
      layout: "connector",
      colsCount: 4,
      rowsCount: 2,
      viewNote: "Vista frontal olhando para o conector da Placa de Vídeo (trava na fileira superior: pinos 5–8 GND, fileira inferior: pinos 1–3 +12V e pino 4 Sense1). CUIDADO: NÃO confundir com o conector EPS 8 pinos da CPU, que tem polaridade INVERTIDA!",
      pins: [
        { c: "5", s: "GND", cat: "gnd", x: 0, y: 0, desc: "Terra (lado da trava do conector)." },
        { c: "6", s: "SENSE0 (GND)", cat: "ctrl", x: 1, y: 0, desc: "Sense0 (GND). Informa à GPU que um cabo de 6 ou 8 pinos está plugado." },
        { c: "7", s: "GND", cat: "gnd", x: 2, y: 0, desc: "Terra (lado da trava)." },
        { c: "8", s: "GND", cat: "gnd", x: 3, y: 0, desc: "Terra (pino extra do 6+2 pinos)." },
        { c: "1", s: "+12V", cat: "pwr", x: 0, y: 1, desc: "Alimentação +12V (alimenta fases do VRM e memórias da GPU)." },
        { c: "2", s: "+12V", cat: "pwr", x: 1, y: 1, desc: "Alimentação +12V." },
        { c: "3", s: "+12V", cat: "pwr", x: 2, y: 1, desc: "Alimentação +12V." },
        { c: "4", s: "SENSE1 (GND)", cat: "ctrl", x: 3, y: 1, desc: "Sense1 (aterrado no cabo 8-pin). Se ficar aberto, a GPU entende apenas 75W ou exibe alerta de cabo desconectado!" }
      ]
    },

    // ==================== PCIe 6-PIN (75W) ====================
    {
      id: "gpu-pcie-6pin",
      name: "Conector GPU PCIe 6 Pinos (75W)",
      brand: "PCI-SIG",
      category: "gpu",
      family: "Placas de Vídeo (Alimentação Auxiliar 75W)",
      year: "Padrão Universal",
      source: "Especificação Oficial PCI-SIG 6-pin Auxiliary Power",
      pinCount: 6,
      layout: "connector",
      colsCount: 3,
      rowsCount: 2,
      viewNote: "Vista frontal olhando para o conector na Placa de Vídeo (trava na fileira superior: pinos 4–6 GND; fileira inferior: pinos 1–3 +12V).",
      pins: [
        { c: "4", s: "GND", cat: "gnd", x: 0, y: 0, desc: "Terra (lado da trava)." },
        { c: "5", s: "SENSE (GND)", cat: "ctrl", x: 1, y: 0, desc: "Detecção de cabo PCIe 6 pinos (ligado ao GND)." },
        { c: "6", s: "GND", cat: "gnd", x: 2, y: 0, desc: "Terra (lado da trava)." },
        { c: "1", s: "+12V", cat: "pwr", x: 0, y: 1, desc: "Alimentação +12V." },
        { c: "2", s: "+12V (ou NC)", cat: "pwr", x: 1, y: 1, desc: "Alimentação +12V (em fontes muito antigas podia ser sem fio, mas nas modernas é +12V)." },
        { c: "3", s: "+12V", cat: "pwr", x: 2, y: 1, desc: "Alimentação +12V." }
      ]
    },

    // ==================== HDMI 19 PINOS ====================
    {
      id: "gpu-hdmi",
      name: "Saída de Vídeo HDMI Tipo A (19 Pinos)",
      brand: "HDMI Forum",
      category: "gpu",
      family: "Placas de Vídeo / Placas-Mãe / Monitores (HDMI 1.4 a 2.1)",
      year: "Padrão Universal",
      source: "Especificação Oficial HDMI Tipo A (19 pinos)",
      pinCount: 19,
      layout: "connector",
      colsCount: 10,
      rowsCount: 2,
      viewNote: "Vista frontal do conector fêmea na Placa de Vídeo. Dica de reparo sem vídeo no HDMI: verifique +5V no pino 18 (fusível/diodo de proteção queima muito!), HPD no pino 19 e continuidade dos 4 pares TMDS.",
      pins: [
        { c: "1", s: "TMDS Data2+", cat: "disp", x: 0, y: 0, desc: "Canal de dados diferencial TMDS 2 (+) — vídeo/áudio digital." },
        { c: "3", s: "TMDS Data2-", cat: "disp", x: 1, y: 0, desc: "Canal de dados diferencial TMDS 2 (-)." },
        { c: "5", s: "TMDS Data1 Shield", cat: "gnd", x: 2, y: 0, desc: "Blindagem / GND do canal TMDS 1." },
        { c: "7", s: "TMDS Data0+", cat: "disp", x: 3, y: 0, desc: "Canal de dados diferencial TMDS 0 (+)." },
        { c: "9", s: "TMDS Data0-", cat: "disp", x: 4, y: 0, desc: "Canal de dados diferencial TMDS 0 (-)." },
        { c: "11", s: "TMDS Clock Shield", cat: "gnd", x: 5, y: 0, desc: "Blindagem / GND do clock TMDS." },
        { c: "13", s: "CEC", cat: "ctrl", x: 6, y: 0, desc: "Consumer Electronics Control (controle integrado com TVs)." },
        { c: "15", s: "DDC SCL", cat: "ctrl", x: 7, y: 0, desc: "Clock I2C (DDC) para leitura do EDID do monitor. Se abrir/curtar, não reconhece resolução ou não dá vídeo!" },
        { c: "17", s: "DDC/CEC GND", cat: "gnd", x: 8, y: 0, desc: "Terra de referência para DDC, CEC e +5V." },
        { c: "19", s: "HPD (Hot Plug)", cat: "ctrl", x: 9, y: 0, desc: "Hot Plug Detect! O monitor devolve +5V aqui quando conectado. Sem HPD a GPU acha que não há cabo plugado!" },
        { c: "2", s: "TMDS Data2 Shield", cat: "gnd", x: 0, y: 1, desc: "Blindagem / GND do canal TMDS 2." },
        { c: "4", s: "TMDS Data1+", cat: "disp", x: 1, y: 1, desc: "Canal de dados diferencial TMDS 1 (+)." },
        { c: "6", s: "TMDS Data1-", cat: "disp", x: 2, y: 1, desc: "Canal de dados diferencial TMDS 1 (-)." },
        { c: "8", s: "TMDS Data0 Shield", cat: "gnd", x: 3, y: 1, desc: "Blindagem / GND do canal TMDS 0." },
        { c: "10", s: "TMDS Clock+", cat: "clk", x: 4, y: 1, desc: "Clock TMDS (+) / FRL Lane 3 (+)." },
        { c: "12", s: "TMDS Clock-", cat: "clk", x: 5, y: 1, desc: "Clock TMDS (-) / FRL Lane 3 (-)." },
        { c: "14", s: "Utility / HEC", cat: "rsvd", x: 6, y: 1, desc: "Reservado / Canal Ethernet / Retorno de áudio (ARC/eARC)." },
        { c: "16", s: "DDC SDA", cat: "ctrl", x: 7, y: 1, desc: "Dados I2C (DDC) para leitura do EDID do monitor." },
        { c: "18", s: "+5V Power", cat: "pwr5", x: 8, y: 1, desc: "Saída +5V (mín. 55mA) da GPU para alimentar a EEPROM EDID do monitor. Muito comum queimar o fusível/diodo SMD dessa linha!" }
      ]
    },

    // ==================== DISPLAYPORT 20 PINOS ====================
    {
      id: "gpu-dp",
      name: "Saída de Vídeo DisplayPort (20 Pinos)",
      brand: "VESA",
      category: "gpu",
      family: "Placas de Vídeo / Monitores (DP 1.2 / 1.4 / 2.1)",
      year: "Padrão Universal",
      source: "Especificação Oficial VESA DisplayPort (20 pinos)",
      pinCount: 20,
      layout: "connector",
      colsCount: 10,
      rowsCount: 2,
      viewNote: "Vista frontal do conector fêmea DisplayPort na GPU. Atenção: o pino 20 (DP_PWR +3.3V) NÃO deve ser ligado entre cabo e monitor em cabos comuns (cabos fora do padrão com pino 20 ligado causam retorno de 3.3V que trava a placa-mãe!).",
      pins: [
        { c: "1", s: "ML_Lane 0 (+)", cat: "disp", x: 0, y: 0, desc: "Main Link Pista 0 (+). Par diferencial principal de vídeo." },
        { c: "3", s: "ML_Lane 0 (-)", cat: "disp", x: 1, y: 0, desc: "Main Link Pista 0 (-)." },
        { c: "5", s: "GND", cat: "gnd", x: 2, y: 0, desc: "Terra de blindagem." },
        { c: "7", s: "ML_Lane 2 (+)", cat: "disp", x: 3, y: 0, desc: "Main Link Pista 2 (+)." },
        { c: "9", s: "ML_Lane 2 (-)", cat: "disp", x: 4, y: 0, desc: "Main Link Pista 2 (-)." },
        { c: "11", s: "GND", cat: "gnd", x: 5, y: 0, desc: "Terra de blindagem." },
        { c: "13", s: "CONFIG1 (AUX)", cat: "ctrl", x: 6, y: 0, desc: "Config 1 (detecção de adaptador DP++ / HDMI passivo)." },
        { c: "15", s: "AUX CH (+)", cat: "ctrl", x: 7, y: 0, desc: "Canal Auxiliar (+) — negociação de link, EDID e áudio. Essencial para dar imagem!" },
        { c: "17", s: "AUX CH (-)", cat: "ctrl", x: 8, y: 0, desc: "Canal Auxiliar (-)." },
        { c: "19", s: "DP_PWR Return", cat: "gnd", x: 9, y: 0, desc: "Retorno (GND) da alimentação DP_PWR." },
        { c: "2", s: "GND", cat: "gnd", x: 0, y: 1, desc: "Terra de blindagem." },
        { c: "4", s: "ML_Lane 1 (+)", cat: "disp", x: 1, y: 1, desc: "Main Link Pista 1 (+)." },
        { c: "6", s: "ML_Lane 1 (-)", cat: "disp", x: 2, y: 1, desc: "Main Link Pista 1 (-)." },
        { c: "8", s: "GND", cat: "gnd", x: 3, y: 1, desc: "Terra de blindagem." },
        { c: "10", s: "ML_Lane 3 (+)", cat: "disp", x: 4, y: 1, desc: "Main Link Pista 3 (+)." },
        { c: "12", s: "ML_Lane 3 (-)", cat: "disp", x: 5, y: 1, desc: "Main Link Pista 3 (-)." },
        { c: "14", s: "CONFIG2", cat: "ctrl", x: 6, y: 1, desc: "Config 2 (aterrado na GPU)." },
        { c: "16", s: "GND", cat: "gnd", x: 7, y: 1, desc: "Terra de blindagem do canal AUX." },
        { c: "18", s: "HPD (Hot Plug)", cat: "ctrl", x: 8, y: 1, desc: "Hot Plug Detect (3.3V quando o monitor está conectado e pronto)." },
        { c: "20", s: "DP_PWR (+3.3V)", cat: "pwr33", x: 9, y: 1, desc: "Alimentação +3.3V (máx. 500mA) para adaptadores ativos. Não deve interligar GPU e monitor diretamente." }
      ]
    },

    // ==================== VGA DE-15 ====================
    {
      id: "gpu-vga",
      name: "Saída de Vídeo VGA (DE-15 — 15 Pinos)",
      brand: "VESA",
      category: "gpu",
      family: "Placas-Mãe / GPUs / Monitores Analógicos",
      year: "Padrão Universal",
      source: "Especificação Oficial VESA DE-15",
      pinCount: 15,
      layout: "connector",
      colsCount: 5,
      rowsCount: 3,
      viewNote: "Vista frontal do conector fêmea (azul) na placa. Se faltar uma cor (imagem amarelada, roxa ou verde), meça os pinos 1 (Red), 2 (Green) e 3 (Blue) — normalmente apresentam ~75 Ohms para o terra!",
      pins: [
        { c: "1", s: "RED", cat: "disp", x: 0, y: 0, desc: "Sinal analógico Vermelho (0–0.7V, impedância 75Ω). Se aberto, imagem fica ciano/esverdeada." },
        { c: "2", s: "GREEN", cat: "disp", x: 1, y: 0, desc: "Sinal analógico Verde (0–0.7V, 75Ω). Se aberto, imagem fica roxa/magenta." },
        { c: "3", s: "BLUE", cat: "disp", x: 2, y: 0, desc: "Sinal analógico Azul (0–0.7V, 75Ω). Se aberto, imagem fica amarelada." },
        { c: "4", s: "ID2 / RES", cat: "rsvd", x: 3, y: 0, desc: "Bit de identificação antigo / Reservado." },
        { c: "5", s: "GND (HSYNC)", cat: "gnd", x: 4, y: 0, desc: "Terra do sincronismo horizontal." },
        { c: "6", s: "RED_RTN (GND)", cat: "gnd", x: 0, y: 1, desc: "Retorno GND do canal Vermelho." },
        { c: "7", s: "GREEN_RTN (GND)", cat: "gnd", x: 1, y: 1, desc: "Retorno GND do canal Verde." },
        { c: "8", s: "BLUE_RTN (GND)", cat: "gnd", x: 2, y: 1, desc: "Retorno GND do canal Azul." },
        { c: "9", s: "+5V (DDC)", cat: "pwr5", x: 3, y: 1, desc: "Alimentação +5V para leitura EDID do monitor." },
        { c: "10", s: "GND (VSYNC)", cat: "gnd", x: 4, y: 1, desc: "Terra de sincronismo / DDC." },
        { c: "11", s: "ID0 / RES", cat: "rsvd", x: 0, y: 2, desc: "ID0 / Reservado." },
        { c: "12", s: "DDC SDA", cat: "ctrl", x: 1, y: 2, desc: "Dados I2C (EDID — nome e resoluções do monitor)." },
        { c: "13", s: "HSYNC", cat: "clk", x: 2, y: 2, desc: "Sincronismo Horizontal (TTL). Sem ele, o monitor fica em 'Sem Sinal'." },
        { c: "14", s: "VSYNC", cat: "clk", x: 3, y: 2, desc: "Sincronismo Vertical (TTL). Sem ele, a imagem rola ou não sincroniza." },
        { c: "15", s: "DDC SCL", cat: "ctrl", x: 4, y: 2, desc: "Clock I2C (EDID)." }
      ]
    },

    // ==================== ATX 24 PINOS (FONTE) ====================
    {
      id: "mobo-atx24",
      name: "Conector Fonte ATX 24 Pinos (Placa-Mãe)",
      brand: "Intel ATX12V",
      category: "mobo",
      family: "Fontes ATX & Placas-Mãe Desktop",
      year: "Padrão Universal",
      source: "Especificação Oficial Intel ATX12V Power Supply Design Guide",
      pinCount: 24,
      layout: "connector",
      colsCount: 12,
      rowsCount: 2,
      viewNote: "Vista de cima do conector na Placa-Mãe (trava na fileira inferior, entre os pinos 17 e 18). Dica clássica de bancada: para testar a fonte fora da placa, faça um jump entre o pino 16 (PS_ON#, fio verde) e qualquer pino GND (preto)!",
      pins: [
        { c: "1", s: "+3.3V", cat: "pwr33", x: 0, y: 0, desc: "Tensão +3.3V (fio laranja). Tolerância: 3.14V a 3.47V." },
        { c: "2", s: "+3.3V", cat: "pwr33", x: 1, y: 0, desc: "Tensão +3.3V (fio laranja)." },
        { c: "3", s: "GND", cat: "gnd", x: 2, y: 0, desc: "Terra / Comum (fio preto)." },
        { c: "4", s: "+5V", cat: "pwr5", x: 3, y: 0, desc: "Tensão +5V (fio vermelho). Tolerância: 4.75V a 5.25V." },
        { c: "5", s: "GND", cat: "gnd", x: 4, y: 0, desc: "Terra / Comum (fio preto)." },
        { c: "6", s: "+5V", cat: "pwr5", x: 5, y: 0, desc: "Tensão +5V (fio vermelho)." },
        { c: "7", s: "GND", cat: "gnd", x: 6, y: 0, desc: "Terra / Comum (fio preto)." },
        { c: "8", s: "PWR_OK (PG)", cat: "ctrl", x: 7, y: 0, desc: "Power Good (fio cinza, +5V quando todas as tensões estabilizam após 100–500ms). Sem PG, a placa-mãe não sai do reset!" },
        { c: "9", s: "+5VSB", cat: "pwr5", x: 8, y: 0, desc: "5V Standby (fio roxo). SEMPRE presente com a fonte na tomada! Alimenta o Super I/O, botão power e USB standby." },
        { c: "10", s: "+12V", cat: "pwr", x: 9, y: 0, desc: "Tensão +12V (fio amarelo). Tolerância: 11.40V a 12.60V." },
        { c: "11", s: "+12V", cat: "pwr", x: 10, y: 0, desc: "Tensão +12V (fio amarelo — parte destacável 20+4)." },
        { c: "12", s: "+3.3V", cat: "pwr33", x: 11, y: 0, desc: "Tensão +3.3V (fio laranja — parte destacável 20+4)." },
        { c: "13", s: "+3.3V", cat: "pwr33", x: 0, y: 1, desc: "Tensão +3.3V + Sense (fio laranja / marrom)." },
        { c: "14", s: "-12V", cat: "aux", x: 1, y: 1, desc: "Tensão -12V (fio azul, baixa corrente — opcional no ATX 3.0)." },
        { c: "15", s: "GND", cat: "gnd", x: 2, y: 1, desc: "Terra / Comum (fio preto)." },
        { c: "16", s: "PS_ON#", cat: "ctrl", x: 3, y: 1, desc: "Power Supply On (fio verde). Aterrar (ligar no GND) faz a fonte ligar! Em standby mede ~3.3V a 5V." },
        { c: "17", s: "GND", cat: "gnd", x: 4, y: 1, desc: "Terra / Comum (fio preto) — lado da trava." },
        { c: "18", s: "GND", cat: "gnd", x: 5, y: 1, desc: "Terra / Comum (fio preto) — lado da trava." },
        { c: "19", s: "GND", cat: "gnd", x: 6, y: 1, desc: "Terra / Comum (fio preto)." },
        { c: "20", s: "NC (-5V antigo)", cat: "rsvd", x: 7, y: 1, desc: "Sem conexão (NC) nas fontes modernas (antigo -5V removido no ATX 2.0)." },
        { c: "21", s: "+5V", cat: "pwr5", x: 8, y: 1, desc: "Tensão +5V (fio vermelho)." },
        { c: "22", s: "+5V", cat: "pwr5", x: 9, y: 1, desc: "Tensão +5V (fio vermelho)." },
        { c: "23", s: "+5V", cat: "pwr5", x: 10, y: 1, desc: "Tensão +5V (fio vermelho — parte destacável 20+4)." },
        { c: "24", s: "GND", cat: "gnd", x: 11, y: 1, desc: "Terra / Comum (fio preto — parte destacável 20+4)." }
      ]
    },

    // ==================== EPS 8-PIN CPU ====================
    {
      id: "mobo-eps8",
      name: "Conector CPU EPS 8 Pinos (ATX12V 4+4)",
      brand: "SSI / Intel",
      category: "mobo",
      family: "Alimentação do VRM do Processador (até 336W)",
      year: "Padrão Universal",
      source: "Especificação Oficial EPS12V / ATX12V",
      pinCount: 8,
      layout: "connector",
      colsCount: 4,
      rowsCount: 2,
      viewNote: "Vista de cima do conector na Placa-Mãe (trava na fileira superior: pinos 5–8 são +12V, fileira inferior: pinos 1–4 são GND). ATENÇÃO: polaridade OPOSTA ao PCIe 8 pinos da GPU! Se a placa desarma ao ligar, desconecte este cabo e meça curto entre pinos 5–8 e GND (curto típico de MOSFET de alta do VRM!).",
      pins: [
        { c: "5", s: "+12V", cat: "pwr", x: 0, y: 0, desc: "Alimentação +12V para o VRM da CPU (lado da trava!)." },
        { c: "6", s: "+12V", cat: "pwr", x: 1, y: 0, desc: "Alimentação +12V para o VRM da CPU (lado da trava!)." },
        { c: "7", s: "+12V", cat: "pwr", x: 2, y: 0, desc: "Alimentação +12V para o VRM da CPU (lado da trava!)." },
        { c: "8", s: "+12V", cat: "pwr", x: 3, y: 0, desc: "Alimentação +12V para o VRM da CPU (lado da trava!)." },
        { c: "1", s: "GND", cat: "gnd", x: 0, y: 1, desc: "Terra (retorno de corrente do VRM)." },
        { c: "2", s: "GND", cat: "gnd", x: 1, y: 1, desc: "Terra (retorno de corrente do VRM)." },
        { c: "3", s: "GND", cat: "gnd", x: 2, y: 1, desc: "Terra (retorno de corrente do VRM)." },
        { c: "4", s: "GND", cat: "gnd", x: 3, y: 1, desc: "Terra (retorno de corrente do VRM)." }
      ]
    },

    // ==================== SATA ENERGIA 15 PINOS ====================
    {
      id: "mobo-sata-pwr",
      name: "Conector SATA Energia (15 Pinos) + Dados (7 Pinos)",
      brand: "SATA-IO",
      category: "mobo",
      family: "SSDs SATA, HDs 2.5\"/3.5\" e Drives Ópticos",
      year: "Padrão Universal",
      source: "Especificação Oficial Serial ATA (SATA-IO)",
      pinCount: 22,
      layout: "edge",
      notchAfterCol: 7,
      rowLabels: ["Contatos SATA (7 Dados + 15 Energia)"],
      viewNote: "Esquerda: 7 pinos de Dados (S1–S7). Direita: 15 pinos de Energia (P1–P15). Dica famosa: em HDs Enterprise (WD White/Ultrastar) que não giram em fontes antigas, isolar o pino P3 (PWDIS — +3.3V) resolve na hora!",
      pins: [
        { c: "S1", s: "GND", cat: "gnd", x: 0, y: 0, desc: "Terra de blindagem (Dados)." },
        { c: "S2", s: "A+ (TX+)", cat: "io", x: 1, y: 0, desc: "Transmissão diferencial (+)." },
        { c: "S3", s: "A- (TX-)", cat: "io", x: 2, y: 0, desc: "Transmissão diferencial (-)." },
        { c: "S4", s: "GND", cat: "gnd", x: 3, y: 0, desc: "Terra central (Dados)." },
        { c: "S5", s: "B- (RX-)", cat: "io", x: 4, y: 0, desc: "Recepção diferencial (-)." },
        { c: "S6", s: "B+ (RX+)", cat: "io", x: 5, y: 0, desc: "Recepção diferencial (+)." },
        { c: "S7", s: "GND", cat: "gnd", x: 6, y: 0, desc: "Terra de blindagem (Dados)." },
        { c: "P1", s: "+3.3V", cat: "pwr33", x: 8, y: 0, desc: "Alimentação +3.3V (pré-carga)." },
        { c: "P2", s: "+3.3V", cat: "pwr33", x: 9, y: 0, desc: "Alimentação +3.3V." },
        { c: "P3", s: "+3.3V / PWDIS", cat: "pwr33", x: 10, y: 0, desc: "+3.3V (ou Power Disable em HDs SATA 3.3+ Enterprise — aplicar 3.3V aqui desliga o HD!)." },
        { c: "P4", s: "GND", cat: "gnd", x: 11, y: 0, desc: "Terra (pré-carga)." },
        { c: "P5", s: "GND", cat: "gnd", x: 12, y: 0, desc: "Terra." },
        { c: "P6", s: "GND", cat: "gnd", x: 13, y: 0, desc: "Terra." },
        { c: "P7", s: "+5V", cat: "pwr5", x: 14, y: 0, desc: "Alimentação +5V (pré-carga — essencial para SSDs e HDs 2.5\")." },
        { c: "P8", s: "+5V", cat: "pwr5", x: 15, y: 0, desc: "Alimentação +5V." },
        { c: "P9", s: "+5V", cat: "pwr5", x: 16, y: 0, desc: "Alimentação +5V." },
        { c: "P10", s: "GND", cat: "gnd", x: 17, y: 0, desc: "Terra." },
        { c: "P11", s: "DAS / DSS", cat: "ctrl", x: 18, y: 0, desc: "Device Activity Signal (LED) / Staggered Spinup." },
        { c: "P12", s: "GND", cat: "gnd", x: 19, y: 0, desc: "Terra." },
        { c: "P13", s: "+12V", cat: "pwr", x: 20, y: 0, desc: "Alimentação +12V (pré-carga — motor de HDs 3.5\")." },
        { c: "P14", s: "+12V", cat: "pwr", x: 21, y: 0, desc: "Alimentação +12V." },
        { c: "P15", s: "+12V", cat: "pwr", x: 22, y: 0, desc: "Alimentação +12V." }
      ]
    },

    // ==================== USB 3.0 HEADER (19 PINOS) ====================
    {
      id: "mobo-usb3",
      name: "Header USB 3.0 / 3.2 Gen 1 (19 Pinos)",
      brand: "USB-IF",
      category: "mobo",
      family: "Conector Interno da Placa-Mãe para USB Frontal",
      year: "Padrão Universal",
      source: "Especificação Oficial Intel / USB-IF 20-Pin Internal Connector",
      pinCount: 19,
      layout: "connector",
      colsCount: 10,
      rowsCount: 2,
      viewNote: "Vista de cima do header na placa-mãe (pino 20 é ausente/chave). Muito comum entortar pinos ao plugar o cabo rígido do gabinete — veja exatamente qual porta (1 ou 2) ou velocidade (USB 2.0 vs 3.0) o pino torto afeta!",
      pins: [
        { c: "1", s: "VBUS_1 (+5V)", cat: "pwr5", x: 0, y: 0, desc: "Alimentação +5V da Porta 1." },
        { c: "2", s: "SSRX1-", cat: "io", x: 1, y: 0, desc: "SuperSpeed 3.0 Recepção (-) Porta 1." },
        { c: "3", s: "SSRX1+", cat: "io", x: 2, y: 0, desc: "SuperSpeed 3.0 Recepção (+) Porta 1." },
        { c: "4", s: "GND", cat: "gnd", x: 3, y: 0, desc: "Terra." },
        { c: "5", s: "SSTX1-", cat: "io", x: 4, y: 0, desc: "SuperSpeed 3.0 Transmissão (-) Porta 1." },
        { c: "6", s: "SSTX1+", cat: "io", x: 5, y: 0, desc: "SuperSpeed 3.0 Transmissão (+) Porta 1." },
        { c: "7", s: "GND", cat: "gnd", x: 6, y: 0, desc: "Terra." },
        { c: "8", s: "D1- (USB 2.0)", cat: "io", x: 7, y: 0, desc: "Dados USB 2.0 (-) da Porta 1." },
        { c: "9", s: "D1+ (USB 2.0)", cat: "io", x: 8, y: 0, desc: "Dados USB 2.0 (+) da Porta 1." },
        { c: "10", s: "ID / Overcurrent", cat: "ctrl", x: 9, y: 0, desc: "ID / Reservado." },
        { c: "19", s: "VBUS_2 (+5V)", cat: "pwr5", x: 0, y: 1, desc: "Alimentação +5V da Porta 2." },
        { c: "18", s: "SSRX2-", cat: "io", x: 1, y: 1, desc: "SuperSpeed 3.0 Recepção (-) Porta 2." },
        { c: "17", s: "SSRX2+", cat: "io", x: 2, y: 1, desc: "SuperSpeed 3.0 Recepção (+) Porta 2." },
        { c: "16", s: "GND", cat: "gnd", x: 3, y: 1, desc: "Terra." },
        { c: "15", s: "SSTX2-", cat: "io", x: 4, y: 1, desc: "SuperSpeed 3.0 Transmissão (-) Porta 2." },
        { c: "14", s: "SSTX2+", cat: "io", x: 5, y: 1, desc: "SuperSpeed 3.0 Transmissão (+) Porta 2." },
        { c: "13", s: "GND", cat: "gnd", x: 6, y: 1, desc: "Terra." },
        { c: "12", s: "D2- (USB 2.0)", cat: "io", x: 7, y: 1, desc: "Dados USB 2.0 (-) da Porta 2." },
        { c: "11", s: "D2+ (USB 2.0)", cat: "io", x: 8, y: 1, desc: "Dados USB 2.0 (+) da Porta 2." }
      ]
    },

    // ==================== PAINEL FRONTAL F_PANEL + FAN PWM ====================
    {
      id: "mobo-fpanel",
      name: "Painel Frontal (F_PANEL Padrão Intel 9 Pinos)",
      brand: "Intel Standard",
      category: "mobo",
      family: "Botão Power, Reset, LED Power e LED HD/SSD",
      year: "Padrão Universal",
      source: "Intel Front Panel I/O Connectivity Design Guide",
      pinCount: 9,
      layout: "connector",
      colsCount: 5,
      rowsCount: 2,
      viewNote: "Padrão usado em 95% das placas-mãe ASUS, MSI, ASRock, Biostar e muitas Gigabyte (pino 10 ausente). Para ligar a placa na bancada com chave de fenda, dê um toque rápido nos pinos 6 e 8 (PWR_SW)!",
      pins: [
        { c: "2", s: "PWR_LED+", cat: "pwr5", x: 0, y: 0, desc: "Positivo (+) do LED de ligado." },
        { c: "4", s: "PWR_LED-", cat: "gnd", x: 1, y: 0, desc: "Negativo (-) do LED de ligado." },
        { c: "6", s: "PWR_SW (+)", cat: "ctrl", x: 2, y: 0, desc: "Botão Ligar (Power Switch). Encostar nos pinos 6 e 8 liga a placa-mãe! (Não tem polaridade)." },
        { c: "8", s: "PWR_SW (GND)", cat: "gnd", x: 3, y: 0, desc: "Terra do botão Power Switch (par do pino 6)." },
        { c: "1", s: "HDD_LED+", cat: "pwr5", x: 0, y: 1, desc: "Positivo (+) do LED de atividade do HD/SSD." },
        { c: "3", s: "HDD_LED-", cat: "gnd", x: 1, y: 1, desc: "Negativo (-) do LED de atividade do HD/SSD." },
        { c: "5", s: "RESET (GND)", cat: "gnd", x: 2, y: 1, desc: "Terra do botão Reset (par do pino 7)." },
        { c: "7", s: "RESET_SW", cat: "ctrl", x: 3, y: 1, desc: "Botão Reset (não tem polaridade)." },
        { c: "9", s: "NC / KEY", cat: "rsvd", x: 4, y: 1, desc: "Sem conexão (reservado)." }
      ]
    },

    {
      id: "mobo-fan4",
      name: "Conector Cooler / Fan PWM (4 Pinos)",
      brand: "Intel / VESA",
      category: "mobo",
      family: "Cooler CPU, Ventoinhas de GPU e Gabinete",
      year: "Padrão Universal",
      source: "Intel 4-Wire PWM Controlled Fan Specification",
      pinCount: 4,
      layout: "connector",
      colsCount: 4,
      rowsCount: 1,
      viewNote: "Padrão de placa-mãe (CPU_FAN / SYS_FAN). Atenção: em placas de vídeo (GPU), o mini conector de 4 pinos pode variar a ordem de cores entre fabricantes — meça sempre o GND e o +12V antes de adaptar!",
      pins: [
        { c: "1", s: "GND", cat: "gnd", x: 0, y: 0, desc: "Terra (normalmente fio preto)." },
        { c: "2", s: "+12V", cat: "pwr", x: 1, y: 0, desc: "Alimentação +12V do motor da ventoinha (normalmente fio amarelo ou vermelho)." },
        { c: "3", s: "TACH (Sense/RPM)", cat: "ctrl", x: 2, y: 0, desc: "Sensor de rotação (2 pulsos por volta). Informa o RPM para a BIOS (normalmente fio verde)." },
        { c: "4", s: "PWM (25 kHz)", cat: "clk", x: 3, y: 0, desc: "Sinal PWM 25 kHz (5V/3.3V) que controla a velocidade da ventoinha (normalmente fio azul)." }
      ]
    },

    // ==================== CHIP BIOS SPI 8 PINOS (SOIC-8) ====================
    {
      id: "mobo-bios-spi8",
      name: "Chip BIOS / VBIOS SPI Flash 8 Pinos (25Q64 / 25Q128)",
      brand: "Winbond / Macronix / GigaDevice",
      category: "mobo",
      family: "BIOS de Placa-Mãe & VBIOS de Placa de Vídeo (SOIC-8 / WSON-8)",
      year: "Padrão Universal",
      source: "Datasheet Oficial Winbond W25Q64 / W25Q128 (JEDEC SPI Flash)",
      pinCount: 8,
      layout: "connector",
      colsCount: 2,
      rowsCount: 4,
      viewNote: "Vista de cima do chip (bolinha/chanfro no canto superior esquerdo indica o PINO 1). ATENÇÃO CRÍTICA: chips com letra 'W' ou 'U' no final (ex.: W25Q128JW, MX25U6435F) são de 1.8V! Usar gravador CH341A sem adaptador 1.8V queima o chip!",
      pins: [
        { c: "1", s: "/CS (Chip Select)", cat: "ctrl", x: 0, y: 0, desc: "Chip Select (ativo baixo). Com osciloscópio aqui você vê na hora se o Chipset/GPU está tentando ler a BIOS ao ligar!" },
        { c: "8", s: "VCC (+3.3V / +1.8V)", cat: "pwr33", x: 1, y: 0, desc: "Alimentação do chip BIOS (+3.3V em placas padrão ou +1.8V em placas modernas e GPUs). Conferir tensão antes de gravar!" },
        { c: "2", s: "DO (MISO / IO1)", cat: "io", x: 0, y: 1, desc: "Saída de dados da BIOS para o Chipset/Gravador (Data Out / MISO)." },
        { c: "7", s: "/HOLD (/RESET)", cat: "ctrl", x: 1, y: 1, desc: "Pausa/Reset (normalmente puxado para VCC via resistor pull-up)." },
        { c: "3", s: "/WP (Write Protect)", cat: "ctrl", x: 0, y: 2, desc: "Proteção contra escrita (normalmente em nível alto / VCC)." },
        { c: "6", s: "CLK (Serial Clock)", cat: "clk", x: 1, y: 2, desc: "Clock de sincronismo SPI vindo do Chipset PCH ou do gravador." },
        { c: "4", s: "GND", cat: "gnd", x: 0, y: 3, desc: "Terra (0V)." },
        { c: "5", s: "DI (MOSI / IO0)", cat: "io", x: 1, y: 3, desc: "Entrada de comandos/dados vindos do Chipset/Gravador (Data In / MOSI)." }
      ]
    },

    // ==================== SLOT M.2 NVMe (CHAVE M — PINOS PRINCIPAIS) ====================
    {
      id: "mobo-m2-nvme",
      name: "Slot SSD M.2 NVMe (Chave M — Pinos Principais)",
      brand: "PCI-SIG M.2",
      category: "mobo",
      family: "SSDs M.2 NVMe PCIe x4 (2280 / 2242)",
      year: "Padrão Universal",
      source: "Especificação Oficial PCI Express M.2 (M-Key)",
      pinCount: 24,
      layout: "connector",
      colsCount: 12,
      rowsCount: 2,
      viewNote: "Resumo prático de bancada dos pinos vitais do Slot M.2 Chave M (alimentação +3.3V, PERST#, REFCLK 100 MHz e as 4 pistas PCIe x4). Se o SSD não é detectado, confira primeiro +3.3V (pinos 2, 4, 12, 14, 16, 18, 70, 72, 74) e PERST# (pino 50 = 3.3V)!",
      pins: [
        { c: "2", s: "+3.3V", cat: "pwr33", x: 0, y: 0, desc: "Alimentação +3.3V principal do SSD M.2 (compartilhada com pinos 4, 12, 14, 16, 18, 70, 72, 74)." },
        { c: "4", s: "+3.3V", cat: "pwr33", x: 1, y: 0, desc: "Alimentação +3.3V do SSD M.2." },
        { c: "12", s: "+3.3V", cat: "pwr33", x: 2, y: 0, desc: "Alimentação +3.3V do SSD M.2." },
        { c: "50", s: "PERST# (3.3V)", cat: "ctrl", x: 3, y: 0, desc: "Reset PCIe do SSD M.2! Deve medir ~3.3V com o PC ligado. Se ficar em 0V o SSD nunca inicia!" },
        { c: "52", s: "CLKREQ#", cat: "clk", x: 4, y: 0, desc: "Clock Request (economia de energia do clock PCIe)." },
        { c: "53", s: "REFCLK-", cat: "clk", x: 5, y: 0, desc: "Clock de referência PCIe 100 MHz (-)." },
        { c: "55", s: "REFCLK+", cat: "clk", x: 6, y: 0, desc: "Clock de referência PCIe 100 MHz (+)." },
        { c: "47", s: "PERp0 (TX SSD+)", cat: "pcie", x: 7, y: 0, desc: "Pista 0 Recepção da Placa-mãe (+)." },
        { c: "49", s: "PERn0 (TX SSD-)", cat: "pcie", x: 8, y: 0, desc: "Pista 0 Recepção da Placa-mãe (-)." },
        { c: "41", s: "PETp0 (RX SSD+)", cat: "pcie", x: 9, y: 0, desc: "Pista 0 Transmissão da Placa-mãe (+)." },
        { c: "43", s: "PETn0 (RX SSD-)", cat: "pcie", x: 10, y: 0, desc: "Pista 0 Transmissão da Placa-mãe (-)." },
        { c: "74", s: "+3.3V", cat: "pwr33", x: 11, y: 0, desc: "Alimentação +3.3V (extremidade do conector)." },
        { c: "1", s: "GND", cat: "gnd", x: 0, y: 1, desc: "Terra (GND)." },
        { c: "3", s: "GND", cat: "gnd", x: 1, y: 1, desc: "Terra (GND)." },
        { c: "10", s: "DAS / DSS (LED)", cat: "ctrl", x: 2, y: 1, desc: "Sinal do LED de atividade do SSD." },
        { c: "69", s: "PEDET (Modo)", cat: "ctrl", x: 3, y: 1, desc: "Indica se o SSD inserido é NVMe/PCIe (aberto/3.3V) ou SATA (aterrado)." },
        { c: "35", s: "PERp1", cat: "pcie", x: 4, y: 1, desc: "Pista 1 PCIe Recepção (+)." },
        { c: "37", s: "PERn1", cat: "pcie", x: 5, y: 1, desc: "Pista 1 PCIe Recepção (-)." },
        { c: "29", s: "PETp1", cat: "pcie", x: 6, y: 1, desc: "Pista 1 PCIe Transmissão (+)." },
        { c: "31", s: "PETn1", cat: "pcie", x: 7, y: 1, desc: "Pista 1 PCIe Transmissão (-)." },
        { c: "23", s: "PERp2 / L2", cat: "pcie", x: 8, y: 1, desc: "Pista 2 PCIe (+)." },
        { c: "17", s: "PETp2 / L2", cat: "pcie", x: 9, y: 1, desc: "Pista 2 PCIe (+)." },
        { c: "11", s: "PERp3 / L3", cat: "pcie", x: 10, y: 1, desc: "Pista 3 PCIe (+)." },
        { c: "75", s: "GND", cat: "gnd", x: 11, y: 1, desc: "Terra (GND)." }
      ]
    }
  ];
})();
