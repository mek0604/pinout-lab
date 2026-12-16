// ============================================================================
// PinoutLab — Plataforma Web Interativa de Pinouts (Soquetes CPU, GPUs & Placas)
// Motor vetorial Canvas High-DPI + Classificador PT-BR + Marcador de Reparos
// ============================================================================

(function () {
  "use strict";

  // ==================== CATEGORIAS & PALETA DE CORES ====================
  const CATEGORIES = {
    pwr:     { label: "Alimentação / VCore / +12V", color: "#ef4444", text: "#ffffff" },
    pwr5:    { label: "Alimentação +5V / +5VSB",    color: "#f97316", text: "#ffffff" },
    pwr33:   { label: "Alimentação +3.3V / Aux",    color: "#f59e0b", text: "#111827" },
    "pwr-aux": { label: "Energia Aux / IO / SA / RAM", color: "#f59e0b", text: "#111827" },
    gnd:     { label: "Terra (VSS / GND)",          color: "#334155", text: "#e2e8f0" },
    "mem-a": { label: "Memória RAM — Canal A",      color: "#10b981", text: "#042f2e" },
    "mem-b": { label: "Memória RAM — Canal B",      color: "#06b6d4", text: "#083344" },
    pcie:    { label: "PCIe / Placa de Vídeo",      color: "#3b82f6", text: "#ffffff" },
    dmi:     { label: "Chipset DMI / FSB",          color: "#6366f1", text: "#ffffff" },
    disp:    { label: "Vídeo / Display / HDMI / DP",color: "#a855f7", text: "#ffffff" },
    clk:     { label: "Clock & Sincronismo",        color: "#eab308", text: "#111827" },
    ctrl:    { label: "Controle / Reset / Sense",   color: "#ec4899", text: "#ffffff" },
    io:      { label: "Dados USB / SATA / Áudio",   color: "#14b8a6", text: "#042f2e" },
    debug:   { label: "Teste / Debug / JTAG",       color: "#a16207", text: "#ffffff" },
    aux:     { label: "Tensão Negativa / Aux",      color: "#0ea5e9", text: "#ffffff" },
    rsvd:    { label: "Reservado / NC",             color: "#64748b", text: "#f8fafc" }
  };

  // ==================== CATÁLOGO DE SOQUETES (JSONs VERIFICADOS) ====================
  const BUILTIN_SOCKETS = [
    {
      id: "lga1155",
      name: "Intel LGA 1155 (Socket H2)",
      brand: "Intel",
      category: "cpu-intel",
      family: "2ª e 3ª Geração Core i3/i5/i7 (Sandy Bridge / Ivy Bridge)",
      year: "2011–2013",
      pinCount: 1155,
      source: "Datasheet Oficial Intel Vol. 1 (Doc. 326768)",
      dataUrl: "./data/sockets/lga1155.json"
    },
    {
      id: "lga1150",
      name: "Intel LGA 1150 (Socket H3)",
      brand: "Intel",
      category: "cpu-intel",
      family: "4ª Geração Core i3/i5/i7 (Haswell / Broadwell)",
      year: "2013–2015",
      pinCount: 1150,
      source: "Datasheet Oficial Intel Vol. 1 (Doc. 328897)",
      dataUrl: "./data/sockets/lga1150.json"
    },
    {
      id: "lga1156",
      name: "Intel LGA 1156 (Socket H1)",
      brand: "Intel",
      category: "cpu-intel",
      family: "1ª Geração Core i3/i5/i7 (Lynnfield / Clarkdale)",
      year: "2009–2011",
      pinCount: 1156,
      source: "Datasheet Oficial Intel Vol. 1 (Doc. 322164)",
      dataUrl: "./data/sockets/lga1156.json"
    },
    {
      id: "lga775",
      name: "Intel LGA 775 (Socket T)",
      brand: "Intel",
      category: "cpu-intel",
      family: "Core 2 Duo / Quad / Pentium 4 / D / Xeon 775",
      year: "2004–2011",
      pinCount: 775,
      source: "Datasheet Oficial Intel Core 2 Duo (Doc. 318732)",
      dataUrl: "./data/sockets/lga775.json"
    },
    {
      id: "am4",
      name: "AMD AM4 (PGA 1331)",
      brand: "AMD",
      category: "cpu-amd",
      family: "Ryzen 1000 / 2000 / 3000 / 4000 / 5000 & Athlon",
      year: "2016–2025",
      pinCount: 1331,
      source: "Open Hardware YeaTheMen/am4-motherboard (1.331 pinos)",
      dataUrl: "./data/sockets/am4.json"
    },
    {
      id: "am5",
      name: "AMD AM5 (LGA 1718)",
      brand: "AMD",
      category: "cpu-amd",
      family: "Ryzen 7000 / 8000G / 9000 (Zen 4 / Zen 5)",
      year: "2022–Atual",
      pinCount: 1718,
      source: "Pinmap Vetorial Wikimedia Commons (1.718 pinos)",
      dataUrl: "./data/sockets/am5.json"
    }
  ];

  // ==================== GUIA DE SINAIS DE BANCADA ====================
  const SIGNAL_GUIDE = [
    { sig: "VSS / GND", cat: "gnd", title: "Terra (Ground)", desc: "Referência de 0V e retorno de corrente. Ocupa cerca de 30% a 40% dos pinos de um soquete CPU para blindagem e distribuição de corrente.", impact: "1 pino isolado quebrado geralmente não impede o PC de ligar (alta redundância), mas se encostar torto em um pino de energia causa curto direto!" },
    { sig: "VCC / VDDCR / VCCIN", cat: "pwr", title: "Alimentação Principal do Processador (VCore)", desc: "Recebe a tensão principal do VRM da placa-mãe (~0.8V a 1.4V em CPUs modernas) para alimentar os núcleos.", impact: "Há dezenas/centenas de pinos redundantes, então 1 pino ausente pode não impedir de ligar; porém, se encostar em VSS gera curto imediato no VRM!" },
    { sig: "SA_DQ / MA_DATA / DDR0", cat: "mem-a", title: "Memória RAM — Canal A", desc: "Linhas de dados (DQ), endereço (MA/BS), clock (CLK) e strobes (DQS) dos slots de memória do Canal A (normalmente A1/A2).", impact: "Se um pino desse grupo quebrar ou não der contato, o Canal A deixa de funcionar (PC só liga com memória nos slots B1/B2 ou trava no LED DRAM)." },
    { sig: "SB_DQ / MB_DATA / DDR1", cat: "mem-b", title: "Memória RAM — Canal B", desc: "Linhas de dados, endereço e clock dos slots de memória do Canal B (normalmente B1/B2).", impact: "Falha aqui desativa os slots B1/B2 ou impede Dual Channel. Muito comum após entortar pinos no soquete ao trocar o processador!" },
    { sig: "PEG_RX / PEG_TX / P_GFX", cat: "pcie", title: "Pistas PCIe x16 da Placa de Vídeo", desc: "16 pares diferenciais de transmissão (TX) e recepção (RX) que ligam a CPU diretamente ao slot PCIe x16 da GPU.", impact: "Pino sem contato pode derrubar a GPU de x16 para x8/x4 ou impedir de reconhecer a placa de vídeo (enquanto o vídeo onboard continua normal)." },
    { sig: "DMI_RX / DMI_TX", cat: "dmi", title: "Barramento DMI (CPU ↔ Chipset PCH)", desc: "Link de alta velocidade entre o processador e o chipset da placa-mãe (onde ficam USB, SATA, Rede, Áudio, BIOS).", impact: "CRÍTICO: sem contato aqui a placa-mãe normalmente não dá vídeo (não passa do POST) ou perde portas SATA/USB/NVMe." },
    { sig: "DDI / FDI / DP / HDMI", cat: "disp", title: "Saídas de Vídeo Integrado (iGPU)", desc: "Sinais digitais de vídeo gerados pela GPU integrada da CPU para as portas HDMI/DP/DVI/VGA da placa-mãe.", impact: "Afeta apenas o vídeo onboard da placa-mãe. Com placa de vídeo dedicada (offboard) o PC continua funcionando normalmente." },
    { sig: "VDDQ / VDDIO_MEM / VCCSA / VCCIO", cat: "pwr-aux", title: "Alimentação do Controlador de Memória & System Agent", desc: "Alimenta o controlador de memória integrado (IMC) e o barramento de I/O da CPU (~1.0V a 1.35V).", impact: "Essencial para estabilidade da RAM e PCIe. Curto nessa linha impede a inicialização do controlador de memória." },
    { sig: "BCLK / REFCLK / CLK", cat: "clk", title: "Clock Base (100 MHz)", desc: "Sinal diferencial de clock (geralmente 100 MHz) que sincroniza toda a CPU ou a placa de vídeo no slot PCIe.", impact: "CRÍTICO (sem redundância): sem o sinal de clock o processador ou a GPU simplesmente não inicializam." },
    { sig: "RESET# / PERST# / PWRGOOD", cat: "ctrl", title: "Reset & Power Good", desc: "Sinais lógicos que liberam a CPU ou a GPU para iniciar somente depois que todas as tensões do VRM estão estáveis.", impact: "CRÍTICO: se ficar em 0V ou sem continuidade, a placa liga os coolers mas nunca dá vídeo (fica travada em reset)." },
    { sig: "PROCHOT# / THERMTRIP#", cat: "ctrl", title: "Proteção Térmica", desc: "PROCHOT# reduz o clock da CPU ao mínimo em superaquecimento; THERMTRIP# desliga a fonte imediatamente em emergência térmica.", impact: "Se PROCHOT# ficar travado em nível baixo (curto/pino torto), o PC liga mas fica travado em ~0.8 GHz (extremamente lento)." },
    { sig: "SVID / VID / SVI2 / SVI3", cat: "ctrl", title: "Comunicação CPU ↔ Controlador PWM do VRM", desc: "Barramento serial pelo qual o processador solicita ao VRM qual tensão exata (VCore) precisa receber.", impact: "CRÍTICO: sem comunicação SVID/SVI, o VRM da placa-mãe não sobe a tensão do VCore (fica em 0V na bobina da CPU!)." },
    { sig: "RSVD / NC / NCTF", cat: "rsvd", title: "Reservado / Não Conectado", desc: "Pinos reservados pela fabricante para futuras gerações ou suporte mecânico (Non-Critical To Function).", impact: "NENHUM impacto se quebrar! Apenas garanta que o pino não esteja encostando em outro pino ativo." },
    { sig: "SENSE0 / SENSE1 (GPU)", cat: "ctrl", title: "Detecção de Potência (12VHPWR / PCIe 8-pin)", desc: "Pinos ligados ao GND no cabo da fonte para avisar à placa de vídeo quantos watts o cabo suporta (150W, 300W, 450W ou 600W).", impact: "Mau contato faz a GPU recusar ligar (tela preta ou aviso de cabo desconectado) ou limitar o consumo." },
    { sig: "HPD / DDC (HDMI & DP)", cat: "ctrl", title: "Hot Plug Detect & Leitura EDID", desc: "HPD avisa à GPU que existe um monitor plugado; DDC (SCL/SDA) lê a resolução suportada pelo monitor.", impact: "Se queimar o fusível de +5V (pino 18 HDMI) ou abrir o HPD (pino 19), a GPU não envia sinal para aquela porta." },
    { sig: "PS_ON# (ATX pino 16)", cat: "ctrl", title: "Acionamento da Fonte ATX", desc: "Fio verde da fonte. Em standby mede ~3.3V a 5V; quando aterrado pela placa-mãe (ou por um jumper), liga todas as saídas da fonte.", impact: "Usado na bancada para testar fontes fora do PC (jumper entre pino 16 e qualquer pino GND/preto)." }
  ];

  // ==================== CLASSIFICADOR & TRADUTOR INTELIGENTE ====================
  function classifySignal(signalRaw, presetCat) {
    if (presetCat && CATEGORIES[presetCat]) return presetCat;
    const s = (signalRaw || "").toUpperCase().trim();
    if (!s || s === "NC" || s === "KEY" || s.startsWith("RSVD") || s.startsWith("RESERVED") || s.startsWith("FC_") || /^FC\d/.test(s) || s.includes("NCTF") || s === "SKTOCC#" || s === "SKTOCC") {
      return "rsvd";
    }
    if (s === "VSS" || s === "GND" || s.startsWith("VSS_") || s.startsWith("VSS[") || s.startsWith("GND")) {
      return "gnd";
    }
    // Memória Canal A
    if (/^(SA_|MA_|M_A_|DDR0|DDRA|CHA_|MEM_A)/.test(s)) return "mem-a";
    // Memória Canal B
    if (/^(SB_|MB_|M_B_|DDR1|DDRB|CHB_|MEM_B)/.test(s)) return "mem-b";
    // PCIe / GPU
    if (/^(PEG_|PCIE|P_GFX|P_GPP|GPP_|PET|PER|GFX_)/.test(s)) return "pcie";
    // DMI / FSB
    if (/^(DMI_|FCH_|FSB|BSEL|A\[|D\[|DBI|DSTB|DRDY|ADS#|BNR#|HIT|LOCK#|REQ\[|RS\[|TRDY#)/.test(s)) return "dmi";
    // Vídeo / Display
    if (/^(DDI|FDI|DP\d|DP_|EDP|HDMI|TMDS|ML_LANE|DISP_|VGA|DAC_|LVDS)/.test(s)) return "disp";
    // Clocks
    if (/^(BCLK|CLK|REFCLK|DPLL|X48M|X32K|HSYNC|VSYNC|PWM|COMPCLK|ITP_CLK)/.test(s) || s.includes("_CLK")) return "clk";
    // Alimentação Principal (VCore / SoC / +12V)
    if (/^(\+12V|VCC$|VCC\[|VCC_|VAXG|VCCIN|VDDCR|VDD_CORE|VCORE)/.test(s)) {
      if (/(VCCIO|VCCSA|VCCPLL|VDDQ|VCCST|VCCU|VCC_IO|VCC_SA|VTT|VPP|VDDIO|VDD_18|VDD_33|VDD_MISC|VDDP|VDDG|VCCA)/.test(s)) {
        return "pwr-aux";
      }
      return "pwr";
    }
    // Alimentação Auxiliar / IO / RAM / +3.3V / +5V
    if (/^(VDD|VCC|VTT|VPP|VREF|\+3\.3V|\+5V|VBUS|V_)/.test(s)) return "pwr-aux";
    // Dados USB / SATA / Audio
    if (/^(USB|USBC|SATA|AZ_|HDA|DMIC|SW\d_|SSRX|SSTX|A\+|A-|B\+|B-)/.test(s)) return "io";
    // Debug / JTAG / Test
    if (/^(BPM|ITP|JTAG|TDI|TDO|TMS|TCK|TRST|TEST|PRDY|PREQ|DBR|DBG|IST_|OBS|MBIST)/.test(s)) return "debug";
    // Controle / Energia / Gerenciamento
    return "ctrl";
  }

  function explainPin(pin, diagram) {
    const s = (pin.s || "").toUpperCase();
    const cat = pin.cat;
    // Se já veio com descrição específica (conectores oficiais), enriquece com severidade/dica
    if (pin.desc) {
      let sev = "med", sevLabel = "Moderado", impact = "Pode causar falha na função associada a este pino.";
      let tip = "Verifique continuidade e aparência física do contato antes de energizar.";
      if (cat === "gnd") {
        sev = "low"; sevLabel = "Baixo (se isolado)";
        impact = "Pino de terra (GND). Um contato isolado raramente impede de ligar, mas falta de terra em cabos de alta potência (GPU) sobrecarrega os demais pinos e causa superaquecimento.";
        tip = "Na escala de continuidade (bip) do multímetro, deve apitar direto com a carcaça/terra da placa.";
      } else if (cat === "rsvd") {
        sev = "low"; sevLabel = "Nulo (Reservado)";
        impact = "Pino reservado ou sem conexão (NC). Não afeta o funcionamento.";
        tip = "Nenhuma medição necessária.";
      } else if (cat === "pwr" || cat === "pwr5" || cat === "pwr33") {
        sev = "high"; sevLabel = "Crítico (Energia)";
        impact = "Linha de alimentação. Curto com GND desarma a fonte imediatamente; mau contato em conectores de GPU pode aquecer e derreter o plástico.";
        tip = "Com a placa DESLIGADA, meça resistência contra o terra (ohms) e escala de diodo antes de ligar na fonte!";
      } else if (cat === "clk" || cat === "ctrl") {
        sev = "high"; sevLabel = "Crítico";
        impact = "Sinal essencial de controle, reset, clock ou detecção. Se aberto ou em curto, o dispositivo normalmente não inicializa ou não dá vídeo.";
        tip = "Meça em escala de diodo (ponta vermelha no GND, preta no pino) comparando com uma placa boa ou verificando resistores/fusíveis SMD na linha.";
      } else if (cat === "pcie" || cat === "disp" || cat === "io") {
        sev = "med"; sevLabel = "Alto (Dados)";
        impact = "Par diferencial de dados de alta velocidade. Pode derrubar velocidade (ex.: PCIe x16 → x8) ou impedir vídeo/detecção se for a pista 0.";
        tip = "Verifique os pequenos capacitores SMD de acoplamento em série próximos ao conector e compare a leitura de diodo entre os pinos (+) e (-).";
      }
      return { desc: pin.desc, sev, sevLabel, impact, tip };
    }

    // Explicações detalhadas para soquetes de CPU (Intel & AMD)
    if (cat === "gnd") {
      return {
        desc: `Pino de Terra / Referência 0V (${pin.s}). Atua como retorno de corrente para a alimentação do processador e blindagem contra ruído eletromagnético entre sinais de alta frequência.`,
        sev: "low",
        sevLabel: "Baixo (Redundante)",
        impact: "Existem centenas de pinos VSS interligados internamente. Se apenas 1 pino quebrar, o PC quase sempre liga normalmente. Porém, se estiver TORTO encostando no pino vizinho, pode fechar curto e impedir o PC de ligar!",
        tip: "Na placa-mãe desligada, deve apresentar continuidade direta (~0 Ω) com o terra da carcaça/parafusos."
      };
    }
    if (cat === "rsvd") {
      return {
        desc: `Pino Reservado / Não Conectado (${pin.s}). Mantido pela fabricante para compatibilidade futura, depuração de fábrica ou apoio mecânico (NCTF).`,
        sev: "low",
        sevLabel: "Nulo (Sem impacto)",
        impact: "Se este pino quebrar ou faltar, NÃO afeta em nada o funcionamento do computador. Apenas verifique no microscópio se ele não está torto encostando em algum pino ativo ao lado.",
        tip: "Não precisa de reparo caso esteja ausente; apenas alinhe se houver risco de tocar no vizinho."
      };
    }
    if (cat === "pwr") {
      const isGfx = s.includes("VAXG") || s.includes("GT") || s.includes("GFX");
      const isSoc = s.includes("SOC");
      return {
        desc: isGfx
          ? `Alimentação do Gráfico Integrado (${pin.s}). Fornece energia do VRM para a GPU integrada dentro do processador.`
          : isSoc
          ? `Alimentação do SoC / Uncore (${pin.s}). Alimenta o controlador de memória, PCIe e I/O integrados no processador AMD.`
          : `Alimentação Principal dos Núcleos / VCore (${pin.s}). Recebe alta corrente em baixa tensão (~0.8V–1.4V) diretamente das fases do VRM da placa-mãe.`,
        sev: "med",
        sevLabel: "Moderado (Curto é Crítico!)",
        impact: "Como há dezenas de pinos paralelos na mesma malha, 1 único pino quebrado geralmente não impede de ligar. MAS se encostar em um pino VSS vizinho gera curto direto no VCore/VRM!",
        tip: "Meça impedância em relação ao GND com o processador fora do soquete (não pode dar 0 Ω). Com CPU instalada, a resistência natural do VCore é baixa (poucos ohms)."
      };
    }
    if (cat === "pwr-aux") {
      const isRam = s.includes("VDDQ") || s.includes("VDDIO_MEM");
      return {
        desc: isRam
          ? `Alimentação da Interface de Memória RAM (${pin.s}). Fornece a tensão DDR (1.5V DDR3 / 1.2V DDR4 / 1.1V DDR5) para os buffers de memória do processador.`
          : `Alimentação Auxiliar do Processador (${pin.s}). Alimenta circuitos internos como System Agent (VCCSA), I/O (VCCIO), PLL (VCCPLL) ou tensão auxiliar 1.8V/3.3V.`,
        sev: "med",
        sevLabel: "Moderado a Crítico",
        impact: "Algumas linhas auxiliares têm poucos pinos (ex.: VCCPLL ou VREF). Falta de contato pode causar instabilidade na RAM, falha de boot ou não reconhecimento de memória.",
        tip: "Verifique se há outros pinos com o mesmo nome clicando em 'Mesma malha' acima — se houver apenas 1 ou 2 pinos iguais, este pino é crítico!"
      };
    }
    if (cat === "mem-a" || cat === "mem-b") {
      const ch = cat === "mem-a" ? "Canal A (slots A1/A2)" : "Canal B (slots B1/B2)";
      const isData = /DQ|DATA/.test(s);
      const isClk = /CLK|CK/.test(s);
      const isDqs = /DQS/.test(s);
      const detail = isData ? "linha de dado (DQ)" : isDqs ? "strobe de sincronização de dados (DQS)" : isClk ? "sinal de clock da RAM" : "linha de endereço/comando/controle";
      return {
        desc: `Barramento de Memória RAM — ${ch} (${pin.s}): ${detail} ligada diretamente entre o processador e os slots DIMM do ${ch}.`,
        sev: "high",
        sevLabel: "Alto (Afeta Canal de RAM)",
        impact: `Sem redundância! Se este pino estiver torto ou quebrado, o ${ch} deixará de reconhecer pentes de memória (ou a placa-mãe travará no LED DRAM / bipes de memória). Testar com apenas 1 pente no outro canal confirma o sintoma na hora!`,
        tip: "Na placa-mãe sem CPU e sem RAM, meça continuidade desse pino até o slot de memória correspondente ou compare a queda de tensão (diodo) com um pino de dados vizinho."
      };
    }
    if (cat === "pcie") {
      const isTx = /TX|PET/.test(s);
      const isRx = /RX|PER/.test(s);
      return {
        desc: `Barramento PCI Express da Placa de Vídeo (${pin.s}): linha diferencial de ${isTx ? "transmissão (CPU → GPU)" : isRx ? "recepção (GPU → CPU)" : "controle/compensação PCIe"} ligada ao slot PCIe x16 principal (ou M.2 NVMe conectado à CPU).`,
        sev: "high",
        sevLabel: "Alto (Afeta GPU / PCIe)",
        impact: "Se for da pista 0, a placa de vídeo dedicada pode nem ser detectada (tela preta no PCIe, mas vídeo onboard funciona). Em pistas mais altas (4–15), a GPU pode cair de x16 para x8/x4 ou gerar travamentos em jogos.",
        tip: "Confira continuidade até o slot PCIe x16 (lembrando que os pares TX passam por capacitores SMD de acoplamento na placa-mãe)."
      };
    }
    if (cat === "dmi") {
      return {
        desc: `Barramento de Comunicação com o Chipset / FSB (${pin.s}). Conecta o processador diretamente ao chipset (PCH/Northbridge) da placa-mãe.`,
        sev: "high",
        sevLabel: "Crítico (Não dá POST)",
        impact: "Sinal vital sem redundância! Um pino quebrado no barramento DMI/FSB geralmente impede completamente a placa-mãe de dar vídeo ou inicializar portas USB, SATA e rede.",
        tip: "Prioridade máxima de alinhamento no microscópio. Compare a leitura de escala de diodo com os pinos vizinhos da mesma família."
      };
    }
    if (cat === "disp") {
      return {
        desc: `Interface de Vídeo Integrado (${pin.s}). Transporta sinais digitais de vídeo da GPU integrada (iGPU) para as saídas HDMI/DisplayPort/DVI/VGA da placa-mãe.`,
        sev: "low",
        sevLabel: "Baixo (Apenas vídeo onboard)",
        impact: "Se quebrar, apenas uma saída de vídeo integrada da placa-mãe pode falhar ou ficar sem imagem. Se você usa placa de vídeo dedicada (offboard), o sistema funciona normalmente!",
        tip: "Se o cliente usa GPU dedicada e não precisa do vídeo integrado, um pino danificado aqui não exige troca do soquete."
      };
    }
    if (cat === "clk") {
      return {
        desc: `Sinal de Clock / Sincronismo (${pin.s}). Fornece o pulso de referência (ex.: 100 MHz BCLK ou 48 MHz) que sincroniza o funcionamento interno do processador.`,
        sev: "high",
        sevLabel: "Crítico (Sem redundância)",
        impact: "Sem sinal de clock a CPU não executa nenhuma instrução — a placa liga os coolers, aquece pouco ou nada e nunca dá vídeo.",
        tip: "Verifique continuidade e resistores de terminação ligados ao gerador de clock / chipset."
      };
    }
    if (cat === "io") {
      return {
        desc: `Interface Integrada USB / SATA / Áudio (${pin.s}). Gerenciada diretamente pelo bloco I/O do processador (muito comum em AMD Ryzen AM4/AM5).`,
        sev: "med",
        sevLabel: "Moderado (Periférico específico)",
        impact: "Um pino danificado aqui geralmente faz parar uma porta USB específica, o áudio onboard (HDA) ou uma porta SATA, mas o PC ainda costuma ligar normalmente.",
        tip: "Teste todas as portas USB traseiras/frontais e o som onboard após alinhar o pino."
      };
    }
    if (cat === "debug") {
      return {
        desc: `Sinal de Teste / Depuração / JTAG (${pin.s}). Utilizado em fábrica e em ferramentas de engenharia (ITP/XDP/Boundary Scan) para diagnóstico do chip.`,
        sev: "low",
        sevLabel: "Baixo (Depuração)",
        impact: "Na maioria dos casos não impede o boot normal, desde que não esteja em curto com outro pino ou travando um sinal de reset/halt.",
        tip: "Garanta que não esteja encostando nos pinos adjacentes."
      };
    }
    return {
      desc: `Sinal de Controle / Gerenciamento / Energia (${pin.s}). Responsável por funções vitais como Reset, Power Good, comunicação SVID/SVI com o VRM, proteção térmica (PROCHOT#/THERMTRIP#), SMBus/I2C ou configuração (CFG).`,
      sev: "high",
      sevLabel: "Crítico (Controle do sistema)",
      impact: "Sinais de controle raramente têm redundância. Um pino sem contato aqui pode impedir o VRM de gerar VCore (SVID), travar a CPU em reset, travar o clock no mínimo (PROCHOT#) ou impedir o boot.",
      tip: "Verifique a trilha com cuidado no microscópio e confira resistores pull-up/pull-down próximos ao soquete."
    };
  }

  // ==================== ESTADO GLOBAL ====================
  const STORAGE_MARKS_KEY = "pinoutlab_marks_v1";
  const STORAGE_CUSTOM_KEY = "pinoutlab_custom_diagrams_v1";
  const STORAGE_BV_NOTES_KEY = "pinoutlab_bv_notes_v1";
  const STORAGE_BV_SAVED_KEY = "pinoutlab_bv_saved_v1";
  const STORAGE_BV_FZKEY = "pinoutlab_fzkey_v1";
  const STORAGE_THEME_KEY = "pinoutlab_theme_v1";
  const STORAGE_SKIP_AUTH_KEY = "pinoutlab_skip_auth_v1";

  const supaCfg = window.SUPABASE_CONFIG || {};
  const isCloudConfigured = Boolean(
    supaCfg.url &&
    supaCfg.anonKey &&
    String(supaCfg.url).trim() !== "" &&
    String(supaCfg.anonKey).trim() !== ""
  );
  let supabaseClient = null;
  let currentUser = null;
  let authMode = "login";
  let isCloudSyncing = false;
  let cloudSaveTimer = null;

  const state = {
    tab: "catalogo",
    catalogFilter: "all",
    catalogQuery: "",
    socketCache: {},
    customDiagrams: loadJson(STORAGE_CUSTOM_KEY, []),
    marks: loadJson(STORAGE_MARKS_KEY, {}), // { "diagramId::coord": { status, note, diagramId, diagramName, coord, signal, updatedAt } }
    currentDiagram: null,
    selectedPin: null,
    hoveredPin: null,
    activeCatFilter: null,
    sameNetHighlight: null,
    pinSearchQuery: "",
    searchMatches: new Set(),
    // Transformação da câmera do Canvas
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    mirrored: false,
    rotation: 0, // 0, 90, 180, 270
    // Layout calculado dos pinos no mundo (para hit-test rápido)
    renderedPins: [],
    worldBounds: { minX: 0, maxX: 100, minY: 0, maxY: 100 },
    // Interação drag / pinch
    isDragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    dragOrigOffX: 0,
    dragOrigOffY: 0,
    lastPinchDist: 0,
    pendingMarkStatus: ""
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      showToast("Aviso: armazenamento local cheio.");
    }
  }

  // ==================== ELEMENTOS DOM ====================
  const $ = (id) => document.getElementById(id);
  const canvas = $("pinCanvas");
  const ctx = canvas.getContext("2d");

  // ==================== INICIALIZAÇÃO ====================
  function init() {
    initTheme();
    bindNavigation();
    bindCatalog();
    bindViewerControls();
    bindInspector();
    bindGuide();
    bindMarksView();
    bindImporter();
    bindAuthUI();
    initBoardViewUI();
    renderCatalog();
    renderGuide();
    renderMarkedList();
    updateCounts();
    initCloudAuth();

    // Suporte a redimensionamento da tela
    window.addEventListener("resize", () => {
      if (state.tab === "visualizador" && state.currentDiagram) {
        resizeCanvas();
        drawCanvas();
      }
      if (state.tab === "placas" && bvState.board) {
        resizeBvCanvas();
        drawBvCanvas();
      }
    });
  }

  // ==================== AUTENTICAÇÃO & NUVEM (SUPABASE) ====================
  function bindAuthUI() {
    document.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        authMode = tab.dataset.authMode;
        document.querySelectorAll(".auth-tab").forEach((t) => t.classList.toggle("active", t === tab));
        $("btnAuthSubmit").textContent = authMode === "login" ? "Entrar" : "Criar conta";
        $("authPassword").setAttribute("autocomplete", authMode === "login" ? "current-password" : "new-password");
        hideAuthMsg();
      });
    });

    $("formAuth").addEventListener("submit", handleAuthSubmit);

    $("btnContinueOffline").addEventListener("click", () => {
      sessionStorage.setItem(STORAGE_SKIP_AUTH_KEY, "1");
      showAppShell();
      updateCloudBadges("Modo local", false);
      showToast("Usando em modo local. Você pode entrar na nuvem quando quiser!");
    });

    const handleAuthAction = async () => {
      if (currentUser && supabaseClient) {
        if (!confirm(`Sair da conta ${currentUser.email}?`)) return;
        await supabaseClient.auth.signOut();
        currentUser = null;
        sessionStorage.removeItem(STORAGE_SKIP_AUTH_KEY);
        updateCloudBadges("Desconectado", false);
        showAuthScreen();
      } else {
        sessionStorage.removeItem(STORAGE_SKIP_AUTH_KEY);
        showAuthScreen();
      }
    };
    $("btnAuthActionSidebar").addEventListener("click", handleAuthAction);
    $("btnAuthActionMobile").addEventListener("click", handleAuthAction);
  }

  async function initCloudAuth() {
    if (!isCloudConfigured || !window.supabase || typeof window.supabase.createClient !== "function") {
      showAppShell();
      updateCloudBadges(null, false);
      return;
    }

    try {
      supabaseClient = window.supabase.createClient(supaCfg.url, supaCfg.anonKey);
      $("btnAuthActionSidebar").hidden = false;
      $("btnAuthActionMobile").hidden = false;

      const { data, error } = await supabaseClient.auth.getSession();
      if (error) throw error;

      if (data && data.session && data.session.user) {
        currentUser = data.session.user;
        showAppShell();
        await syncFromCloud();
      } else if (sessionStorage.getItem(STORAGE_SKIP_AUTH_KEY) === "1") {
        showAppShell();
        updateCloudBadges("Modo local", false);
      } else {
        showAuthScreen();
      }

      supabaseClient.auth.onAuthStateChange(async (event, session) => {
        if (event === "SIGNED_IN" && session && session.user) {
          currentUser = session.user;
          showAppShell();
          await syncFromCloud();
        } else if (event === "SIGNED_OUT") {
          currentUser = null;
          updateCloudBadges("Modo local", false);
        }
      });
    } catch (err) {
      console.warn("Supabase init fallback:", err);
      showAppShell();
      updateCloudBadges("Modo local", false);
    }
  }

  function showAuthScreen() {
    $("authScreen").hidden = false;
    $("appShell").hidden = true;
    hideAuthMsg();
  }

  function showAppShell() {
    $("authScreen").hidden = true;
    $("appShell").hidden = false;
    if (state.tab === "visualizador" && state.currentDiagram) {
      setTimeout(() => { resizeCanvas(); drawCanvas(); }, 25);
    }
  }

  function showAuthMsg(msg, isError) {
    const el = $("authMsg");
    el.textContent = msg;
    el.className = `auth-msg ${isError ? "error" : "success"}`;
    el.hidden = false;
  }

  function hideAuthMsg() {
    $("authMsg").hidden = true;
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    if (!supabaseClient) return;
    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;
    const btn = $("btnAuthSubmit");
    hideAuthMsg();
    btn.disabled = true;
    btn.textContent = authMode === "login" ? "Entrando..." : "Criando conta...";

    try {
      if (authMode === "login") {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data && data.user) {
          currentUser = data.user;
          showAppShell();
          await syncFromCloud();
          showToast("Conectado à nuvem!");
        }
      } else {
        const { data, error } = await supabaseClient.auth.signUp({ email, password });
        if (error) throw error;
        if (data && data.session && data.user) {
          currentUser = data.user;
          showAppShell();
          await syncFromCloud();
          showToast("Conta criada e conectada!");
        } else {
          showAuthMsg("Conta criada! Verifique seu e-mail para confirmar (ou desative 'Confirm email' no Supabase) e faça login.", false);
        }
      }
    } catch (err) {
      let msg = err.message || "Falha ao autenticar.";
      if (/Invalid login credentials/i.test(msg)) msg = "E-mail ou senha incorretos.";
      else if (/User already registered/i.test(msg)) msg = "Este e-mail já tem conta. Clique em Entrar.";
      else if (/Email not confirmed/i.test(msg)) msg = "Confirme seu e-mail ou desative 'Confirm email' no painel do Supabase.";
      showAuthMsg(msg, true);
    } finally {
      btn.disabled = false;
      btn.textContent = authMode === "login" ? "Entrar" : "Criar conta";
    }
  }

  function updateCloudBadges(statusText, loggedIn) {
    const all = getAllCatalogItems();
    const totalPins = all.reduce((acc, it) => acc + (it.pinCount || (it.pins ? it.pins.length : 0)), 0);
    $("cloudStatusBadge").textContent = statusText || `${totalPins.toLocaleString("pt-BR")} pinos`;
    $("mobileCloudBadge").textContent = statusText || "Pinouts Vetoriais";
    if (loggedIn && currentUser) {
      $("sidebarUserEmail").hidden = false;
      $("sidebarUserEmail").textContent = `👤 ${currentUser.email}`;
      $("btnAuthActionSidebar").hidden = false;
      $("btnAuthActionSidebar").textContent = "🚪 Sair da conta";
      $("btnAuthActionMobile").hidden = false;
      $("btnAuthActionMobile").textContent = "🚪";
      $("btnAuthActionMobile").title = `Sair (${currentUser.email})`;
    } else {
      $("sidebarUserEmail").hidden = true;
      if (isCloudConfigured && supabaseClient) {
        $("btnAuthActionSidebar").hidden = false;
        $("btnAuthActionSidebar").textContent = "☁️ Entrar na Nuvem";
        $("btnAuthActionMobile").hidden = false;
        $("btnAuthActionMobile").textContent = "☁️";
        $("btnAuthActionMobile").title = "Entrar na nuvem";
      }
    }
  }

  async function syncFromCloud() {
    if (!supabaseClient || !currentUser || isCloudSyncing) return;
    isCloudSyncing = true;
    updateCloudBadges("☁️ Sincronizando...", true);
    try {
      const { data, error } = await supabaseClient
        .from("pinoutlab_dados")
        .select("dados")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (error) {
        if (/relation .* does not exist|Could not find the table/i.test(error.message || "")) {
          updateCloudBadges("☁️ Criar tabela SQL", true);
          showToast("Execute o arquivo supabase-setup.sql no SQL Editor do Supabase para ativar a sincronização!");
          return;
        }
        throw error;
      }

      if (data && data.dados) {
        const cloud = data.dados;
        if (cloud.marks && typeof cloud.marks === "object") {
          state.marks = { ...state.marks, ...cloud.marks };
          saveJson(STORAGE_MARKS_KEY, state.marks);
        }
        if (Array.isArray(cloud.customDiagrams)) {
          const byId = new Map();
          state.customDiagrams.forEach((d) => byId.set(d.id, d));
          cloud.customDiagrams.forEach((d) => byId.set(d.id, d));
          state.customDiagrams = Array.from(byId.values());
          saveJson(STORAGE_CUSTOM_KEY, state.customDiagrams);
        }
        if (cloud.bvNotes && typeof cloud.bvNotes === "object") {
          bvState.notes = { ...bvState.notes, ...cloud.bvNotes };
          saveJson(STORAGE_BV_NOTES_KEY, bvState.notes);
        }
        if (Array.isArray(cloud.savedBoards)) {
          const bMap = new Map();
          bvState.savedBoards.forEach((b) => bMap.set(b.id, b));
          cloud.savedBoards.forEach((b) => bMap.set(b.id, b));
          bvState.savedBoards = Array.from(bMap.values());
          saveJson(STORAGE_BV_SAVED_KEY, bvState.savedBoards);
          mergeSavedBoardsIntoCatalog();
        }
        updateCounts();
        renderCatalog();
        renderMarkedList();
        if (state.currentDiagram) drawCanvas();
        if (bvState.board) {
          if (bvState.selectedPart) renderBvInspector(bvState.selectedPart);
          drawBvCanvas();
        }
      } else if (Object.keys(state.marks).length > 0 || state.customDiagrams.length > 0 || Object.keys(bvState.notes).length > 0 || bvState.savedBoards.length > 0) {
        await pushToCloudNow();
      }

      updateCloudBadges("☁️ Nuvem ativa", true);
    } catch (err) {
      console.error("Erro ao sincronizar nuvem:", err);
      updateCloudBadges("⚠️ Erro na nuvem", true);
    } finally {
      isCloudSyncing = false;
    }
  }

  function scheduleCloudSync() {
    if (!supabaseClient || !currentUser) return;
    clearTimeout(cloudSaveTimer);
    cloudSaveTimer = setTimeout(() => { pushToCloudNow(); }, 450);
  }

  async function pushToCloudNow() {
    if (!supabaseClient || !currentUser) return;
    updateCloudBadges("☁️ Salvando...", true);
    try {
      const payload = {
        marks: state.marks,
        customDiagrams: state.customDiagrams,
        bvNotes: bvState.notes,
        savedBoards: bvState.savedBoards
      };
      const { error } = await supabaseClient
        .from("pinoutlab_dados")
        .upsert({
          user_id: currentUser.id,
          dados: payload,
          atualizado_em: new Date().toISOString()
        }, { onConflict: "user_id" });

      if (error) {
        if (/relation .* does not exist|Could not find the table/i.test(error.message || "")) {
          updateCloudBadges("☁️ Criar tabela SQL", true);
          showToast("Salvo localmente. Rode o supabase-setup.sql no Supabase para salvar na nuvem!");
          return;
        }
        throw error;
      }
      updateCloudBadges("☁️ Nuvem salva", true);
    } catch (err) {
      console.error("Erro ao salvar na nuvem:", err);
      updateCloudBadges("⚠️ Salvo só local", true);
    }
  }

  function getAllCatalogItems() {
    const connectors = (window.PINOUT_CONNECTORS || []).map((c) => ({ ...c, isConnector: true }));
    const custom = state.customDiagrams.map((c) => ({ ...c, isCustom: true }));
    return [...BUILTIN_SOCKETS, ...connectors, ...custom];
  }

  function updateCounts() {
    const all = getAllCatalogItems();
    $("navCatalogCount").textContent = all.length;
    const totalPins = all.reduce((acc, it) => acc + (it.pinCount || (it.pins ? it.pins.length : 0)), 0);
    if (!currentUser) {
      $("cloudStatusBadge").textContent = isCloudConfigured && supabaseClient ? "Modo local" : `${totalPins.toLocaleString("pt-BR")} pinos`;
    }
    $("statSockets").textContent = all.filter((x) => x.category === "cpu-intel" || x.category === "cpu-amd").length;
    $("statGpus").textContent = all.filter((x) => x.category === "gpu").length;
    $("statMobo").textContent = all.filter((x) => x.category === "mobo").length;
    const markCount = Object.keys(state.marks).length;
    $("navMarkedCount").textContent = markCount;
  }

  // ==================== TEMA CLARO / ESCURO ====================
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME_KEY) || "dark";
    applyTheme(saved);
    const toggle = () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem(STORAGE_THEME_KEY, next);
      if (state.currentDiagram) drawCanvas();
    };
    $("btnToggleThemeSidebar").addEventListener("click", toggle);
    $("btnToggleThemeMobile").addEventListener("click", toggle);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const isDark = theme === "dark";
    $("btnToggleThemeSidebar").textContent = isDark ? "☀️ Mudar para Claro" : "🌙 Mudar para Escuro";
    $("btnToggleThemeMobile").textContent = isDark ? "☀️" : "🌙";
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", isDark ? "#0b1120" : "#f3f6f9");
  }

  // ==================== NAVEGAÇÃO ====================
  function switchTab(tabName) {
    state.tab = tabName;
    document.body.classList.toggle("bv-mode", tabName === "placas");
    if (tabName !== "placas") document.body.classList.remove("sidebar-collapsed");
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
    document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    if (tabName === "visualizador") {
      setTimeout(() => {
        resizeCanvas();
        if (state.currentDiagram) drawCanvas();
      }, 20);
    }
    if (tabName === "placas") {
      setTimeout(() => {
        if (!bvState.board && !bvState.isLoading && bvState.catalog.length > 0) {
          const preferred = bvState.catalog.find((b) => b.id === "real-gb-h61m-ds2") || bvState.catalog[0];
          loadAndOpenBoardById(preferred.id);
        } else {
          resizeBvCanvas();
          drawBvCanvas();
        }
      }, 25);
    }
    if (tabName === "marcados") renderMarkedList();
  }

  function bindNavigation() {
    document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    document.querySelectorAll(".quick-link").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.openBoard) {
          openBoardById(btn.dataset.openBoard);
        } else {
          openDiagramById(btn.dataset.openId);
        }
      });
    });
    $("btnBackCatalog").addEventListener("click", () => switchTab("catalogo"));
    $("btnGoImportSidebar").addEventListener("click", () => switchTab("importar"));
    $("btnGoImportMobile").addEventListener("click", () => switchTab("importar"));
  }

  // ==================== CATÁLOGO ====================
  function bindCatalog() {
    $("catalogSearch").addEventListener("input", (e) => {
      state.catalogQuery = e.target.value.trim().toLowerCase();
      renderCatalog();
    });
    $("catalogFilters").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.catalogFilter = pill.dataset.cat;
      $("catalogFilters").querySelectorAll(".pill").forEach((p) => p.classList.toggle("active", p === pill));
      renderCatalog();
    });
  }

  function categoryBadge(cat, isCustom) {
    if (isCustom) return `<span class="badge badge-amber">⭐ Importado</span>`;
    switch (cat) {
      case "cpu-intel": return `<span class="badge badge-blue">🔷 Soquete Intel</span>`;
      case "cpu-amd":   return `<span class="badge badge-red">🔴 Soquete AMD</span>`;
      case "gpu":       return `<span class="badge badge-purple">🎮 GPU &amp; Vídeo</span>`;
      default:          return `<span class="badge badge-teal">🔌 Placa &amp; Fonte</span>`;
    }
  }

  function renderCatalog() {
    const items = getAllCatalogItems().filter((it) => {
      if (state.catalogFilter === "custom" && !it.isCustom) return false;
      if (state.catalogFilter !== "all" && state.catalogFilter !== "custom" && it.category !== state.catalogFilter) return false;
      if (state.catalogQuery) {
        const hay = `${it.name} ${it.brand || ""} ${it.family || ""} ${it.source || ""} ${it.id}`.toLowerCase();
        if (!hay.includes(state.catalogQuery)) return false;
      }
      return true;
    });

    const grid = $("catalogGrid");
    if (!items.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Nenhum diagrama encontrado para este filtro. Tente outra busca ou importe um novo na aba <strong>Importar Soquete</strong>.</div>`;
      return;
    }

    grid.innerHTML = items.map((it) => {
      const count = it.pinCount || (it.pins ? it.pins.length : 0);
      const markedHere = Object.values(state.marks).filter((m) => m.diagramId === it.id).length;
      return `
        <article class="diagram-card" data-id="${escapeHtml(it.id)}">
          <div class="diagram-card-top">
            ${categoryBadge(it.category, it.isCustom)}
            <span class="badge badge-teal">${count.toLocaleString("pt-BR")} pinos</span>
          </div>
          <h3>${escapeHtml(it.name)}</h3>
          <p class="diagram-card-family">${escapeHtml(it.family || "")}</p>
          <div class="diagram-card-meta">
            <span>${markedHere ? `🛠️ ${markedHere} marcado(s)` : escapeHtml(it.year || "Oficial")}</span>
            <div style="display:flex;align-items:center;gap:8px">
              ${it.isCustom ? `<button class="card-delete-btn" data-del-custom="${escapeHtml(it.id)}" title="Excluir importado">Excluir</button>` : ""}
              <span class="diagram-card-cta">Abrir mapa →</span>
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll(".diagram-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        const delBtn = e.target.closest("[data-del-custom]");
        if (delBtn) {
          e.stopPropagation();
          deleteCustomDiagram(delBtn.dataset.delCustom);
          return;
        }
        openDiagramById(card.dataset.id);
      });
    });
  }

  function deleteCustomDiagram(id) {
    if (!confirm("Remover este diagrama importado?")) return;
    state.customDiagrams = state.customDiagrams.filter((d) => d.id !== id);
    saveJson(STORAGE_CUSTOM_KEY, state.customDiagrams);
    scheduleCloudSync();
    updateCounts();
    renderCatalog();
    showToast("Diagrama removido.");
  }

  // ==================== ABRIR & NORMALIZAR DIAGRAMA ====================
  async function openDiagramById(id, focusCoord) {
    const item = getAllCatalogItems().find((x) => x.id === id);
    if (!item) {
      showToast("Diagrama não encontrado.");
      return;
    }

    switchTab("visualizador");
    $("canvasLoading").hidden = false;

    try {
      let fullData = item;
      if (window.PINOUT_SOCKETS_DATA && window.PINOUT_SOCKETS_DATA[id]) {
        fullData = window.PINOUT_SOCKETS_DATA[id];
      } else if (item.dataUrl) {
        if (!state.socketCache[id]) {
          const resp = await fetch(item.dataUrl);
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          state.socketCache[id] = await resp.json();
        }
        fullData = state.socketCache[id];
      }

      const normalized = normalizeDiagram(fullData);
      state.currentDiagram = normalized;
      state.selectedPin = null;
      state.hoveredPin = null;
      state.activeCatFilter = null;
      state.sameNetHighlight = null;
      state.pinSearchQuery = "";
      state.searchMatches.clear();
      state.mirrored = false;
      state.rotation = 0;

      $("pinSearchInput").value = "";
      $("pinSearchCount").textContent = "";
      $("viewerTitle").textContent = normalized.name;
      $("viewerPinCountBadge").textContent = `${normalized.pins.length.toLocaleString("pt-BR")} pinos`;
      $("viewerSubtitle").textContent = `${normalized.family || ""} • Fonte: ${normalized.source || "Verificada"}`;
      $("viewerNote").textContent = normalized.viewNote || "";
      $("navActiveDiagramTag").hidden = false;
      $("navActiveDiagramTag").textContent = normalized.id.toUpperCase().slice(0, 8);

      updateOrientationUI();
      buildLegend(normalized);
      prepareWorldGeometry(normalized);
      resizeCanvas();
      fitToScreen();
      resetInspector();

      if (focusCoord) {
        const target = normalized.pins.find((p) => p.c.toUpperCase() === focusCoord.toUpperCase());
        if (target) {
          selectPin(target);
          centerOnPin(target);
        }
      }
      drawCanvas();
    } catch (err) {
      console.error(err);
      showToast("Erro ao carregar o mapa de pinos. Se abriu o HTML direto por arquivo, use o Iniciar-PinoutLab.bat ou GitHub Pages!");
    } finally {
      $("canvasLoading").hidden = true;
    }
  }

  function normalizeDiagram(raw) {
    // Suporta formato compacto de sockets (pins = [[coord, sig, colIdx, rowIdx, buf, dir], ...])
    // e formato de conectores (pins = [{c, s, cat, x, y, desc}, ...])
    const isCompact = Array.isArray(raw.pins) && raw.pins.length > 0 && Array.isArray(raw.pins[0]);
    const pins = isCompact
      ? raw.pins.map((arr) => {
          const sig = arr[1] || "";
          return {
            c: arr[0],
            s: sig,
            x: arr[2],
            y: arr[3],
            buf: arr[4] || "",
            dir: arr[5] || "",
            cat: classifySignal(sig, null)
          };
        })
      : (raw.pins || []).map((p) => ({
          ...p,
          cat: classifySignal(p.s, p.cat)
        }));

    return {
      ...raw,
      layout: raw.layout || "grid",
      pins
    };
  }

  // ==================== GEOMETRIA VETORIAL & TRANSFORMAÇÕES ====================
  function prepareWorldGeometry(diagram) {
    const pins = diagram.pins;
    const isEdge = diagram.layout === "edge";
    const isConnector = diagram.layout === "connector";

    const pitchX = isEdge ? 38 : isConnector ? 88 : 34;
    const pitchY = isEdge ? 72 : isConnector ? 64 : 34;
    const pinW = isEdge ? 30 : isConnector ? 76 : 28;
    const pinH = isEdge ? 54 : isConnector ? 52 : 28;

    let minCol = Infinity, maxCol = -Infinity, minRow = Infinity, maxRow = -Infinity;
    for (const p of pins) {
      if (p.x < minCol) minCol = p.x;
      if (p.x > maxCol) maxCol = p.x;
      if (p.y < minRow) minRow = p.y;
      if (p.y > maxRow) maxRow = p.y;
    }
    const cx = ((minCol + maxCol) / 2) * pitchX;
    const cy = ((minRow + maxRow) / 2) * pitchY;

    const rendered = pins.map((p) => {
      // Coordenada centrada na origem
      let wx = p.x * pitchX - cx;
      let wy = p.y * pitchY - cy;

      // Espelhamento horizontal (Vista Soquete <-> Vista CPU)
      if (state.mirrored) wx = -wx;

      // Rotação em passos de 90°
      const rad = (state.rotation * Math.PI) / 180;
      const cos = Math.round(Math.cos(rad));
      const sin = Math.round(Math.sin(rad));
      const rx = wx * cos - wy * sin;
      const ry = wx * sin + wy * cos;

      const swapWH = state.rotation === 90 || state.rotation === 270;
      return {
        pin: p,
        wx: rx,
        wy: ry,
        w: swapWH ? pinH : pinW,
        h: swapWH ? pinW : pinH
      };
    });

    let bMinX = Infinity, bMaxX = -Infinity, bMinY = Infinity, bMaxY = -Infinity;
    for (const r of rendered) {
      if (r.wx - r.w / 2 < bMinX) bMinX = r.wx - r.w / 2;
      if (r.wx + r.w / 2 > bMaxX) bMaxX = r.wx + r.w / 2;
      if (r.wy - r.h / 2 < bMinY) bMinY = r.wy - r.h / 2;
      if (r.wy + r.h / 2 > bMaxY) bMaxY = r.wy + r.h / 2;
    }

    state.renderedPins = rendered;
    state.worldBounds = {
      minX: bMinX - 58,
      maxX: bMaxX + 58,
      minY: bMinY - 58,
      maxY: bMaxY + 58,
      pitchX,
      pitchY,
      cx,
      cy,
      minCol,
      maxCol,
      minRow,
      maxRow
    };
  }

  function resizeCanvas() {
    const stage = $("canvasStage");
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function fitToScreen() {
    const stage = $("canvasStage");
    const rect = stage.getBoundingClientRect();
    const wb = state.worldBounds;
    const worldW = Math.max(wb.maxX - wb.minX, 1);
    const worldH = Math.max(wb.maxY - wb.minY, 1);
    const pad = 28;
    const scaleX = (rect.width - pad * 2) / worldW;
    const scaleY = (rect.height - pad * 2) / worldH;
    state.scale = Math.max(0.15, Math.min(scaleX, scaleY, 3.2));
    const midX = (wb.minX + wb.maxX) / 2;
    const midY = (wb.minY + wb.maxY) / 2;
    state.offsetX = rect.width / 2 - midX * state.scale;
    state.offsetY = rect.height / 2 - midY * state.scale;
    updateZoomButtonLabel();
  }

  function centerOnPin(pin) {
    const rp = state.renderedPins.find((r) => r.pin === pin);
    if (!rp) return;
    const rect = $("canvasStage").getBoundingClientRect();
    if (state.scale < 1.35) state.scale = 1.65;
    state.offsetX = rect.width / 2 - rp.wx * state.scale;
    state.offsetY = rect.height / 2 - rp.wy * state.scale;
    updateZoomButtonLabel();
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - state.offsetX) / state.scale,
      y: (sy - state.offsetY) / state.scale
    };
  }

  function hitTestPin(sx, sy) {
    const w = screenToWorld(sx, sy);
    for (let i = state.renderedPins.length - 1; i >= 0; i--) {
      const r = state.renderedPins[i];
      if (w.x >= r.wx - r.w / 2 && w.x <= r.wx + r.w / 2 && w.y >= r.wy - r.h / 2 && w.y <= r.wy + r.h / 2) {
        return r;
      }
    }
    return null;
  }

  // ==================== RENDERIZAÇÃO VETORIAL NO CANVAS ====================
  function drawCanvas(targetCtx, customWidth, customHeight) {
    const c = targetCtx || ctx;
    const rect = $("canvasStage").getBoundingClientRect();
    const width = customWidth || rect.width;
    const height = customHeight || rect.height;
    const isDark = document.documentElement.getAttribute("data-theme") !== "light";

    c.save();
    c.fillStyle = isDark ? "#070c18" : "#edf2f7";
    c.fillRect(0, 0, width, height);

    if (!state.currentDiagram) {
      c.restore();
      return;
    }

    const diagram = state.currentDiagram;
    const wb = state.worldBounds;

    c.translate(state.offsetX, state.offsetY);
    c.scale(state.scale, state.scale);

    // 1. Corpo físico (substrato PCB / carcaça do conector)
    const padFrame = 28;
    const fx = wb.minX + 30 - padFrame;
    const fy = wb.minY + 30 - padFrame;
    const fw = (wb.maxX - wb.minX) - 60 + padFrame * 2;
    const fh = (wb.maxY - wb.minY) - 60 + padFrame * 2;

    c.fillStyle = isDark ? "#0f172a" : "#ffffff";
    c.strokeStyle = isDark ? "#334155" : "#cbd5e1";
    c.lineWidth = 2 / Math.sqrt(state.scale);
    roundRect(c, fx, fy, fw, fh, 16);
    c.fill();
    c.stroke();

    // Se for conector PCIe / SATA com chanfro físico (notch), desenhar indicador do chanfro
    if (diagram.layout === "edge" && typeof diagram.notchAfterCol === "number") {
      let nx = diagram.notchAfterCol * wb.pitchX - wb.cx;
      let ny = 0;
      if (state.mirrored) nx = -nx;
      const rad = (state.rotation * Math.PI) / 180;
      const rnx = nx * Math.round(Math.cos(rad)) - ny * Math.round(Math.sin(rad));
      const rny = nx * Math.round(Math.sin(rad)) + ny * Math.round(Math.cos(rad));
      c.save();
      c.fillStyle = isDark ? "#070c18" : "#cbd5e1";
      c.strokeStyle = "#fbbf24";
      c.lineWidth = 2;
      if (state.rotation === 0 || state.rotation === 180) {
        c.fillRect(rnx - 12, fy, 24, fh);
        c.strokeRect(rnx - 12, fy + 4, 24, fh - 8);
        c.fillStyle = "#fbbf24";
        c.font = "bold 10px sans-serif";
        c.textAlign = "center";
        c.fillText("CHANFRO", rnx, fy - 8);
      } else {
        c.fillRect(fx, rny - 12, fw, 24);
      }
      c.restore();
    }

    // 2. Indicador dourado do Pino 1 (Triângulo de referência)
    if (state.renderedPins.length > 0) {
      const first = state.renderedPins[0];
      c.save();
      c.fillStyle = "#fbbf24";
      c.beginPath();
      const tx = first.wx - first.w / 2 - 8;
      const ty = first.wy - first.h / 2 - 8;
      c.moveTo(tx, ty);
      c.lineTo(tx + 14, ty);
      c.lineTo(tx, ty + 14);
      c.closePath();
      c.fill();
      c.restore();
    }

    // 3. Eixos de Coordenadas para Soquetes CPU (Letras nas linhas e Números nas colunas)
    if (diagram.layout === "grid" && Array.isArray(diagram.rows) && Array.isArray(diagram.cols)) {
      c.save();
      c.fillStyle = isDark ? "#94a3b8" : "#475569";
      c.font = "bold 11px ui-monospace, Consolas, monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      const rad = (state.rotation * Math.PI) / 180;
      const cos = Math.round(Math.cos(rad));
      const sin = Math.round(Math.sin(rad));

      const mapPt = (colIdx, rowIdx) => {
        let wx = colIdx * wb.pitchX - wb.cx;
        let wy = rowIdx * wb.pitchY - wb.cy;
        if (state.mirrored) wx = -wx;
        return { x: wx * cos - wy * sin, y: wx * sin + wy * cos };
      };

      // Colunas (topo e base)
      for (let i = 0; i < diagram.cols.length; i++) {
        const ptTop = mapPt(i, wb.minRow - 1.1);
        const ptBot = mapPt(i, wb.maxRow + 1.1);
        c.fillText(String(diagram.cols[i]), ptTop.x, ptTop.y);
        c.fillText(String(diagram.cols[i]), ptBot.x, ptBot.y);
      }
      // Linhas (esquerda e direita)
      for (let j = 0; j < diagram.rows.length; j++) {
        const ptL = mapPt(wb.minCol - 1.15, j);
        const ptR = mapPt(wb.maxCol + 1.15, j);
        c.fillText(String(diagram.rows[j]), ptL.x, ptL.y);
        c.fillText(String(diagram.rows[j]), ptR.x, ptR.y);
      }
      c.restore();
    }

    // 4. Desenhar cada pino com LOD (nível de detalhe adaptativo ao zoom!)
    const hasSearch = state.pinSearchQuery.length > 0;
    const hasFilter = !!state.activeCatFilter;
    const hasSameNet = !!state.sameNetHighlight;
    const diagId = diagram.id;

    const screenPinSize = (state.renderedPins[0] ? state.renderedPins[0].w : 28) * state.scale;
    const showCoord = screenPinSize >= 18;
    const showSignal = screenPinSize >= 38;

    for (const r of state.renderedPins) {
      const p = r.pin;
      const catInfo = CATEGORIES[p.cat] || CATEGORIES.ctrl;
      const mark = state.marks[`${diagId}::${p.c}`];
      const isSelected = state.selectedPin === p;
      const isHovered = state.hoveredPin === p;
      const isSearchHit = hasSearch && state.searchMatches.has(p.c);
      const isNetHit = hasSameNet && p.s.toUpperCase() === state.sameNetHighlight;

      // Verificar se este pino deve ficar esmaecido (dimmed)
      let alpha = 1;
      if (hasFilter && p.cat !== state.activeCatFilter) alpha = 0.14;
      if (hasSearch && !isSearchHit) alpha = Math.min(alpha, 0.15);
      if (hasSameNet && !isNetHit) alpha = Math.min(alpha, 0.15);
      if (isSelected || isHovered || isSearchHit || isNetHit) alpha = 1;

      c.globalAlpha = alpha;
      const x0 = r.wx - r.w / 2;
      const y0 = r.wy - r.h / 2;
      const radius = diagram.layout === "grid" ? 5 : 7;

      // Fundo do pino
      c.fillStyle = catInfo.color;
      roundRect(c, x0, y0, r.w, r.h, radius);
      c.fill();

      // Borda de destaque (selecionado, hover, busca, marcado)
      if (isSelected) {
        c.lineWidth = 3.2 / Math.sqrt(Math.max(state.scale, 0.4));
        c.strokeStyle = "#ffffff";
        c.stroke();
        c.lineWidth = 1.6 / Math.sqrt(Math.max(state.scale, 0.4));
        c.strokeStyle = "#14b8a6";
        roundRect(c, x0 - 2.5, y0 - 2.5, r.w + 5, r.h + 5, radius + 2);
        c.stroke();
      } else if (isHovered || isSearchHit || isNetHit) {
        c.lineWidth = 2.4 / Math.sqrt(Math.max(state.scale, 0.4));
        c.strokeStyle = "#ffffff";
        c.stroke();
      } else if (mark) {
        c.lineWidth = 2.6;
        c.strokeStyle = mark.status === "bent" ? "#fbbf24" : "#ef4444";
        c.stroke();
      } else {
        c.lineWidth = 0.8;
        c.strokeStyle = isDark ? "rgba(0,0,0,0.45)" : "rgba(15,23,42,0.2)";
        c.stroke();
      }

      // Textos internos (coordenada e sinal)
      if (showCoord) {
        c.fillStyle = catInfo.text;
        c.textAlign = "center";
        c.textBaseline = "middle";
        if (showSignal) {
          c.font = `700 ${diagram.layout === "connector" ? 11 : 7.5}px ui-monospace, Consolas, monospace`;
          c.fillText(p.c, r.wx, r.wy - (diagram.layout === "connector" ? 9 : 6));
          c.font = `800 ${diagram.layout === "connector" ? 10 : 6.2}px ui-monospace, Consolas, monospace`;
          const maxChars = diagram.layout === "connector" ? 11 : 8;
          const shortSig = p.s.length > maxChars ? p.s.slice(0, maxChars - 1) + "…" : p.s;
          c.fillText(shortSig, r.wx, r.wy + (diagram.layout === "connector" ? 8 : 5));
        } else {
          c.font = `700 ${diagram.layout === "connector" ? 11 : 8.5}px ui-monospace, Consolas, monospace`;
          c.fillText(p.c, r.wx, r.wy);
        }
      }

      // Badge visual de pino marcado (Torto / Quebrado / Curto)
      if (mark && mark.status) {
        c.globalAlpha = 1;
        c.fillStyle = mark.status === "bent" ? "#fbbf24" : "#ef4444";
        c.beginPath();
        c.arc(x0 + r.w - 3, y0 + 3, 5.5, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#0b1120";
        c.lineWidth = 1.4;
        c.stroke();
      }
    }

    c.globalAlpha = 1;
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  // ==================== LEGENDA INTERATIVA ====================
  function buildLegend(diagram) {
    const counts = {};
    for (const p of diagram.pins) {
      counts[p.cat] = (counts[p.cat] || 0) + 1;
    }
    const bar = $("legendBar");
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);

    bar.innerHTML =
      `<button class="legend-chip ${!state.activeCatFilter ? "active" : ""}" data-legend-cat="">
         <span>Todos</span> <span class="legend-count">(${diagram.pins.length})</span>
       </button>` +
      entries
        .map(([cat, cnt]) => {
          const info = CATEGORIES[cat] || CATEGORIES.ctrl;
          return `
            <button class="legend-chip" data-legend-cat="${cat}">
              <span class="legend-dot" style="background:${info.color}"></span>
              <span>${info.label}</span>
              <span class="legend-count">(${cnt})</span>
            </button>
          `;
        })
        .join("");

    bar.querySelectorAll(".legend-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const cat = chip.dataset.legendCat || null;
        state.activeCatFilter = state.activeCatFilter === cat ? null : cat;
        state.sameNetHighlight = null;
        updateLegendActiveStates();
        drawCanvas();
      });
    });
  }

  function updateLegendActiveStates() {
    $("legendBar").querySelectorAll(".legend-chip").forEach((chip) => {
      const c = chip.dataset.legendCat || null;
      const active = state.activeCatFilter === c;
      chip.classList.toggle("active", active);
      chip.classList.toggle("dimmed", !!state.activeCatFilter && !active && c !== null);
    });
  }

  // ==================== CONTROLES DO VISUALIZADOR (ZOOM, PAN, ESPELHAR, GIRAR) ====================
  function bindViewerControls() {
    $("btnZoomIn").addEventListener("click", () => zoomBy(1.28));
    $("btnZoomOut").addEventListener("click", () => zoomBy(1 / 1.28));
    $("btnZoomReset").addEventListener("click", () => {
      if (!state.currentDiagram) return;
      fitToScreen();
      drawCanvas();
    });

    $("btnMirror").addEventListener("click", () => {
      if (!state.currentDiagram) return;
      state.mirrored = !state.mirrored;
      prepareWorldGeometry(state.currentDiagram);
      updateOrientationUI();
      drawCanvas();
    });

    $("btnRotate").addEventListener("click", () => {
      if (!state.currentDiagram) return;
      state.rotation = (state.rotation + 90) % 360;
      prepareWorldGeometry(state.currentDiagram);
      fitToScreen();
      updateOrientationUI();
      drawCanvas();
    });

    $("btnExportPng").addEventListener("click", exportCurrentPng);

    // Busca de pinos em tempo real
    $("pinSearchInput").addEventListener("input", (e) => {
      const q = e.target.value.trim().toUpperCase();
      state.pinSearchQuery = q;
      state.searchMatches.clear();
      state.sameNetHighlight = null;
      if (state.currentDiagram && q) {
        let firstHit = null;
        let exactHit = null;
        for (const p of state.currentDiagram.pins) {
          const cu = p.c.toUpperCase();
          const su = p.s.toUpperCase();
          if (cu === q || su === q) exactHit = exactHit || p;
          if (cu.includes(q) || su.includes(q)) {
            state.searchMatches.add(p.c);
            if (!firstHit) firstHit = p;
          }
        }
        $("pinSearchCount").textContent = `${state.searchMatches.size} pino(s)`;
        const targetPin = exactHit || (state.searchMatches.size <= 3 ? firstHit : null);
        if (targetPin) {
          selectPin(targetPin);
          centerOnPin(targetPin);
        }
      } else {
        $("pinSearchCount").textContent = "";
      }
      drawCanvas();
    });

    // Mouse wheel zoom focado no cursor
    canvas.addEventListener("wheel", (e) => {
      if (!state.currentDiagram) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      zoomAt(mx, my, factor);
    }, { passive: false });

    // Arrastar e clicar com mouse
    canvas.addEventListener("mousedown", (e) => {
      if (!state.currentDiagram || e.button !== 0) return;
      state.isDragging = true;
      state.dragMoved = false;
      state.dragStartX = e.clientX;
      state.dragStartY = e.clientY;
      state.dragOrigOffX = state.offsetX;
      state.dragOrigOffY = state.offsetY;
    });

    window.addEventListener("mousemove", (e) => {
      if (!state.currentDiagram) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (state.isDragging) {
        const dx = e.clientX - state.dragStartX;
        const dy = e.clientY - state.dragStartY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) state.dragMoved = true;
        state.offsetX = state.dragOrigOffX + dx;
        state.offsetY = state.dragOrigOffY + dy;
        hideTooltip();
        drawCanvas();
        return;
      }

      if (mx >= 0 && my >= 0 && mx <= rect.width && my <= rect.height && state.tab === "visualizador") {
        const hit = hitTestPin(mx, my);
        const nextHover = hit ? hit.pin : null;
        if (nextHover !== state.hoveredPin) {
          state.hoveredPin = nextHover;
          canvas.style.cursor = nextHover ? "pointer" : "grab";
          drawCanvas();
        }
        if (nextHover) {
          showTooltip(nextHover, mx, my, rect);
        } else {
          hideTooltip();
        }
      } else if (state.hoveredPin) {
        state.hoveredPin = null;
        hideTooltip();
        drawCanvas();
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (!state.isDragging) return;
      state.isDragging = false;
      if (!state.dragMoved && state.currentDiagram) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const hit = hitTestPin(mx, my);
        if (hit) {
          selectPin(hit.pin);
          drawCanvas();
        }
      }
    });

    // Touch pan + pinch-to-zoom (celular/tablet na bancada)
    canvas.addEventListener("touchstart", (e) => {
      if (!state.currentDiagram) return;
      if (e.touches.length === 1) {
        state.isDragging = true;
        state.dragMoved = false;
        state.dragStartX = e.touches[0].clientX;
        state.dragStartY = e.touches[0].clientY;
        state.dragOrigOffX = state.offsetX;
        state.dragOrigOffY = state.offsetY;
      } else if (e.touches.length === 2) {
        state.isDragging = false;
        state.lastPinchDist = getTouchDist(e.touches);
      }
    }, { passive: false });

    canvas.addEventListener("touchmove", (e) => {
      if (!state.currentDiagram) return;
      e.preventDefault();
      if (e.touches.length === 1 && state.isDragging) {
        const dx = e.touches[0].clientX - state.dragStartX;
        const dy = e.touches[0].clientY - state.dragStartY;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) state.dragMoved = true;
        state.offsetX = state.dragOrigOffX + dx;
        state.offsetY = state.dragOrigOffY + dy;
        drawCanvas();
      } else if (e.touches.length === 2) {
        const dist = getTouchDist(e.touches);
        if (state.lastPinchDist > 0) {
          const rect = canvas.getBoundingClientRect();
          const cx = ((e.touches[0].clientX + e.touches[1].clientX) / 2) - rect.left;
          const cy = ((e.touches[0].clientY + e.touches[1].clientY) / 2) - rect.top;
          zoomAt(cx, cy, dist / state.lastPinchDist);
        }
        state.lastPinchDist = dist;
      }
    }, { passive: false });

    canvas.addEventListener("touchend", (e) => {
      if (e.touches.length === 0) {
        if (state.isDragging && !state.dragMoved && state.currentDiagram && e.changedTouches.length === 1) {
          const rect = canvas.getBoundingClientRect();
          const mx = e.changedTouches[0].clientX - rect.left;
          const my = e.changedTouches[0].clientY - rect.top;
          const hit = hitTestPin(mx, my);
          if (hit) {
            selectPin(hit.pin);
            drawCanvas();
          }
        }
        state.isDragging = false;
        state.lastPinchDist = 0;
      }
    });
  }

  function getTouchDist(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  }

  function zoomBy(factor) {
    const rect = canvas.getBoundingClientRect();
    zoomAt(rect.width / 2, rect.height / 2, factor);
  }

  function zoomAt(sx, sy, factor) {
    const prev = state.scale;
    const next = Math.max(0.12, Math.min(prev * factor, 12));
    const ratio = next / prev;
    state.offsetX = sx - (sx - state.offsetX) * ratio;
    state.offsetY = sy - (sy - state.offsetY) * ratio;
    state.scale = next;
    updateZoomButtonLabel();
    drawCanvas();
  }

  function updateZoomButtonLabel() {
    $("btnZoomReset").textContent = `${Math.round(state.scale * 100)}%`;
  }

  function updateOrientationUI() {
    const mirrorTxt = state.mirrored ? "Espelhada (Inversa)" : "Padrão";
    $("orientationPill").textContent = `Vista: ${mirrorTxt} • ${state.rotation}°`;
    $("btnMirror").classList.toggle("active", state.mirrored);
  }

  function showTooltip(pin, mx, my, rect) {
    const tt = $("hoverTooltip");
    const catInfo = CATEGORIES[pin.cat] || CATEGORIES.ctrl;
    const mark = state.marks[`${state.currentDiagram.id}::${pin.c}`];
    const markTxt = mark ? ` • ${formatStatusLabel(mark.status)}` : "";
    tt.innerHTML = `<strong>Pino ${escapeHtml(pin.c)}</strong><span class="tt-sig">${escapeHtml(pin.s)}</span><span class="tt-cat">${escapeHtml(catInfo.label)}${escapeHtml(markTxt)}</span>`;
    tt.hidden = false;
    const left = Math.min(mx + 14, rect.width - 245);
    const top = Math.max(8, my - 58);
    tt.style.left = `${Math.max(8, left)}px`;
    tt.style.top = `${top}px`;
  }

  function hideTooltip() {
    $("hoverTooltip").hidden = true;
  }

  function exportCurrentPng() {
    if (!state.currentDiagram) return;
    const off = document.createElement("canvas");
    const wb = state.worldBounds;
    const worldW = wb.maxX - wb.minX;
    const worldH = wb.maxY - wb.minY;
    const targetW = 2400;
    const scale = targetW / worldW;
    const targetH = Math.round(worldH * scale);
    off.width = targetW;
    off.height = targetH;
    const octx = off.getContext("2d");

    const saved = { scale: state.scale, ox: state.offsetX, oy: state.offsetY };
    state.scale = scale;
    state.offsetX = -wb.minX * scale;
    state.offsetY = -wb.minY * scale;
    drawCanvas(octx, targetW, targetH);
    state.scale = saved.scale;
    state.offsetX = saved.ox;
    state.offsetY = saved.oy;

    const a = document.createElement("a");
    a.download = `pinoutlab-${state.currentDiagram.id}.png`;
    a.href = off.toDataURL("image/png");
    a.click();
    showToast("Imagem PNG em alta resolução baixada!");
  }

  // ==================== INSPETOR LATERAL & MARCAÇÃO DE PINOS ====================
  function bindInspector() {
    $("btnHighlightSameNet").addEventListener("click", () => {
      if (!state.selectedPin) return;
      const sig = state.selectedPin.s.toUpperCase();
      state.sameNetHighlight = state.sameNetHighlight === sig ? null : sig;
      $("btnHighlightSameNet").classList.toggle("active", !!state.sameNetHighlight);
      if (state.sameNetHighlight) {
        const cnt = state.currentDiagram.pins.filter((p) => p.s.toUpperCase() === sig).length;
        showToast(`${cnt} pino(s) com sinal ${state.selectedPin.s} destacados.`);
      }
      drawCanvas();
    });

    $("markButtons").addEventListener("click", (e) => {
      const btn = e.target.closest(".mark-btn");
      if (!btn) return;
      state.pendingMarkStatus = btn.dataset.status;
      updateMarkButtonsUI();
    });

    $("btnSavePinMark").addEventListener("click", saveCurrentPinMark);
  }

  function resetInspector() {
    $("inspectorEmpty").hidden = false;
    $("inspectorDetail").hidden = true;
    $("btnHighlightSameNet").classList.remove("active");
  }

  function selectPin(pin) {
    state.selectedPin = pin;
    $("inspectorEmpty").hidden = true;
    $("inspectorDetail").hidden = false;

    const catInfo = CATEGORIES[pin.cat] || CATEGORIES.ctrl;
    const info = explainPin(pin, state.currentDiagram);

    $("inspCoord").textContent = pin.c;
    const catBadge = $("inspCategory");
    catBadge.textContent = catInfo.label;
    catBadge.style.background = catInfo.color + "28";
    catBadge.style.color = catInfo.color === "#334155" ? "var(--text)" : catInfo.color;
    catBadge.style.borderColor = catInfo.color;

    $("inspSignal").textContent = pin.s;

    const sameCount = state.currentDiagram.pins.filter((p) => p.s.toUpperCase() === pin.s.toUpperCase()).length;
    const tags = [`${sameCount} pino(s) na malha`];
    if (pin.buf) tags.push(`Buffer: ${pin.buf}`);
    if (pin.dir) tags.push(`Direção: ${pin.dir}`);
    $("inspMetaTags").innerHTML = tags.map((t) => `<span class="meta-tag">${escapeHtml(t)}</span>`).join("");

    $("inspDescription").textContent = info.desc;
    $("inspImpact").textContent = info.impact;
    $("inspBenchTip").textContent = info.tip;

    const sevBadge = $("inspSeverityBadge");
    sevBadge.textContent = info.sevLabel;
    sevBadge.className = `severity-badge sev-${info.sev}`;

    $("btnHighlightSameNet").classList.toggle("active", state.sameNetHighlight === pin.s.toUpperCase());

    // Carregar marcação salva se existir
    const key = `${state.currentDiagram.id}::${pin.c}`;
    const existing = state.marks[key];
    state.pendingMarkStatus = existing ? existing.status : "";
    $("inspNoteInput").value = existing ? (existing.note || "") : "";
    updateMarkButtonsUI();
  }

  function updateMarkButtonsUI() {
    $("markButtons").querySelectorAll(".mark-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.status === state.pendingMarkStatus);
    });
  }

  function saveCurrentPinMark() {
    if (!state.currentDiagram || !state.selectedPin) return;
    const key = `${state.currentDiagram.id}::${state.selectedPin.c}`;
    const note = $("inspNoteInput").value.trim();
    if (!state.pendingMarkStatus && !note) {
      delete state.marks[key];
      showToast(`Marcação removida do pino ${state.selectedPin.c}.`);
    } else {
      state.marks[key] = {
        diagramId: state.currentDiagram.id,
        diagramName: state.currentDiagram.name,
        coord: state.selectedPin.c,
        signal: state.selectedPin.s,
        status: state.pendingMarkStatus || "bent",
        note,
        updatedAt: new Date().toLocaleString("pt-BR")
      };
      showToast(`Pino ${state.selectedPin.c} marcado como ${formatStatusLabel(state.marks[key].status)}!`);
    }
    saveJson(STORAGE_MARKS_KEY, state.marks);
    scheduleCloudSync();
    updateCounts();
    renderCatalog();
    drawCanvas();
  }

  function formatStatusLabel(status) {
    if (status === "bent") return "⚠️ Torto";
    if (status === "broken") return "❌ Quebrado";
    if (status === "short") return "⚡ Em Curto";
    return "Normal";
  }

  // ==================== GUIA DE SINAIS ====================
  function bindGuide() {
    $("guideSearch").addEventListener("input", () => renderGuide());
  }

  function renderGuide() {
    const q = ($("guideSearch").value || "").trim().toLowerCase();
    const list = SIGNAL_GUIDE.filter((g) => {
      if (!q) return true;
      return `${g.sig} ${g.title} ${g.desc} ${g.impact}`.toLowerCase().includes(q);
    });
    const grid = $("guideGrid");
    grid.innerHTML = list.map((g) => {
      const catInfo = CATEGORIES[g.cat] || CATEGORIES.ctrl;
      return `
        <article class="guide-card">
          <div class="guide-card-head">
            <span class="guide-sig">${escapeHtml(g.sig)}</span>
            <span class="legend-dot" style="background:${catInfo.color};width:14px;height:14px" title="${escapeHtml(catInfo.label)}"></span>
          </div>
          <strong style="display:block;font-size:0.88rem;margin-bottom:6px">${escapeHtml(g.title)}</strong>
          <p>${escapeHtml(g.desc)}</p>
          <div class="guide-impact"><strong>Se danificar:</strong> ${escapeHtml(g.impact)}</div>
        </article>
      `;
    }).join("");
  }

  // ==================== ABA PINOS MARCADOS ====================
  function bindMarksView() {
    $("btnClearAllMarks").addEventListener("click", () => {
      if (!Object.keys(state.marks).length) return;
      if (!confirm("Deseja apagar todas as marcações de pinos salvas?")) return;
      state.marks = {};
      saveJson(STORAGE_MARKS_KEY, state.marks);
      scheduleCloudSync();
      updateCounts();
      renderMarkedList();
      renderCatalog();
      if (state.currentDiagram) drawCanvas();
      showToast("Todas as marcações foram limpas.");
    });

    $("btnExportMarks").addEventListener("click", () => {
      const items = Object.values(state.marks);
      if (!items.length) {
        showToast("Não há pinos marcados para exportar.");
        return;
      }
      const lines = [
        "RELATORIO DE PINOS MARCADOS - PINOUTLAB",
        `Gerado em: ${new Date().toLocaleString("pt-BR")}`,
        "======================================================",
        ...items.map((m) => `[${m.diagramName}] Pino ${m.coord} (${m.signal}) -> ${formatStatusLabel(m.status)}${m.note ? ` | Nota: ${m.note}` : ""}`)
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.download = "relatorio-pinos-pinoutlab.txt";
      a.href = URL.createObjectURL(blob);
      a.click();
      showToast("Relatório exportado!");
    });
  }

  function renderMarkedList() {
    const items = Object.values(state.marks);
    const box = $("markedListContainer");
    if (!items.length) {
      box.innerHTML = `<div class="empty-state">Você ainda não marcou nenhum pino.<br><small>Abra qualquer soquete ou placa de vídeo no <strong>Visualizador</strong>, clique em um pino e marque como Torto, Quebrado ou Em Curto.</small></div>`;
      return;
    }
    box.innerHTML = items.map((m) => `
      <div class="marked-item">
        <div class="marked-item-info">
          <div class="marked-item-top">
            <span class="pin-coord-badge">${escapeHtml(m.coord)}</span>
            <strong>${escapeHtml(m.signal)}</strong>
            <span class="badge ${m.status === "bent" ? "badge-amber" : "badge-red"}">${formatStatusLabel(m.status)}</span>
            <span class="badge badge-teal">${escapeHtml(m.diagramName)}</span>
          </div>
          ${m.note ? `<p style="font-size:0.84rem;color:var(--text-muted)">📝 ${escapeHtml(m.note)}</p>` : ""}
          <small style="color:var(--text-muted);font-size:0.74rem">Atualizado em ${escapeHtml(m.updatedAt || "")}</small>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" data-jump-diag="${escapeHtml(m.diagramId)}" data-jump-coord="${escapeHtml(m.coord)}">🔬 Ver no Mapa</button>
          <button class="btn btn-outline btn-sm" data-del-mark="${escapeHtml(m.diagramId)}::${escapeHtml(m.coord)}">Remover</button>
        </div>
      </div>
    `).join("");

    box.querySelectorAll("[data-jump-diag]").forEach((btn) => {
      btn.addEventListener("click", () => openDiagramById(btn.dataset.jumpDiag, btn.dataset.jumpCoord));
    });
    box.querySelectorAll("[data-del-mark]").forEach((btn) => {
      btn.addEventListener("click", () => {
        delete state.marks[btn.dataset.delMark];
        saveJson(STORAGE_MARKS_KEY, state.marks);
        scheduleCloudSync();
        updateCounts();
        renderMarkedList();
        renderCatalog();
        if (state.currentDiagram) drawCanvas();
      });
    });
  }

  // ==================== IMPORTADOR DE NOVOS SOQUETES (CSV / TSV / JSON / EAGLE .LBR) ====================
  function bindImporter() {
    $("impFile").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const text = await file.text();
      $("impText").value = text;
      if (!$("impName").value.trim()) {
        $("impName").value = file.name.replace(/\.(csv|tsv|txt|json|lbr)$/i, "");
      }
      showImportFeedback(`Arquivo "${file.name}" carregado (${text.length.toLocaleString("pt-BR")} caracteres). Clique em Gerar Mapa!`, true);
    });

    $("btnLoadSampleImport").addEventListener("click", () => {
      $("impName").value = "Exemplo Mini BGA / Soquete Teste";
      $("impCategory").value = "cpu-intel";
      $("impFamily").value = "Exemplo de importação CSV (Coord, Sinal)";
      $("impText").value = [
        "A1, VSS", "A2, VCC", "A3, VCC", "A4, SA_DQ[0]", "A5, SA_DQ[1]", "A6, VSS",
        "B1, VCC", "B2, VSS", "B3, PEG_RXP[0]", "B4, PEG_RXN[0]", "B5, SB_DQ[0]", "B6, SB_DQ[1]",
        "C1, BCLKP", "C2, BCLKN", "C3, DMI_TXP[0]", "C4, DMI_TXN[0]", "C5, RSVD", "C6, PROCHOT#",
        "D1, VSS", "D2, VDDQ", "D3, DDIB_TXP0", "D4, DDIB_TXN0", "D5, RESET#", "D6, PWRGOOD"
      ].join("\n");
    });

    $("btnRunImport").addEventListener("click", runImport);
  }

  function showImportFeedback(msg, ok) {
    const el = $("impFeedback");
    el.textContent = msg;
    el.className = `feedback-msg ${ok ? "ok" : "err"}`;
    el.hidden = false;
  }

  function runImport() {
    const name = $("impName").value.trim();
    const category = $("impCategory").value;
    const family = $("impFamily").value.trim() || "Importado pelo usuário";
    const raw = $("impText").value.trim();

    if (!name) return showImportFeedback("Informe um nome para o diagrama.", false);
    if (!raw) return showImportFeedback("Cole os pinos ou selecione um arquivo primeiro.", false);

    let parsedPairs = [];
    try {
      // 1) JSON direto no formato PinoutLab
      if (raw.startsWith("{")) {
        const obj = JSON.parse(raw);
        if (Array.isArray(obj.pins)) {
          const customObj = {
            ...obj,
            id: `custom-${Date.now()}`,
            name,
            category,
            family,
            source: "Importado (JSON)",
            pinCount: obj.pins.length
          };
          saveImportedDiagram(customObj);
          return;
        }
      }
      // 2) Biblioteca Eagle XML (.lbr)
      if (raw.startsWith("<?xml") || raw.includes("<eagle")) {
        const doc = new DOMParser().parseFromString(raw, "text/xml");
        const connects = doc.querySelectorAll("device connects connect");
        const seen = new Set();
        connects.forEach((c) => {
          const pad = (c.getAttribute("pad") || "").trim();
          let pin = (c.getAttribute("pin") || "").trim();
          pin = pin.replace(new RegExp(`^${pad}\\.`), "");
          if (/^[A-Z]{1,2}\d{1,3}$/i.test(pad) && !seen.has(pad.toUpperCase())) {
            seen.add(pad.toUpperCase());
            parsedPairs.push([pad.toUpperCase(), pin || "NC"]);
          }
        });
      } else {
        // 3) CSV / TSV / texto copiado de PDF ou Excel
        const lines = raw.split(/\r?\n/);
        const coordRe = /^[A-Z]{1,2}\d{1,3}$/i;
        const seen = new Set();
        for (const line of lines) {
          const clean = line.trim();
          if (!clean || clean.startsWith("#")) continue;
          const parts = clean.split(/[\t,;]+|\s{2,}/).map((x) => x.replace(/^["']|["']$/g, "").trim()).filter(Boolean);
          if (parts.length < 2) continue;
          let coord = "", sig = "";
          if (coordRe.test(parts[0])) {
            coord = parts[0].toUpperCase();
            sig = parts[1];
          } else if (coordRe.test(parts[1])) {
            sig = parts[0];
            coord = parts[1].toUpperCase();
          } else {
            continue;
          }
          if (!seen.has(coord)) {
            seen.add(coord);
            parsedPairs.push([coord, sig]);
          }
        }
      }

      if (parsedPairs.length < 2) {
        return showImportFeedback("Não foi possível identificar pares de Coordenada + Sinal (ex.: A1, VSS). Confira o formato.", false);
      }

      // Montar matriz JEDEC automaticamente a partir das coordenadas
      const rowSet = new Set();
      const colSet = new Set();
      for (const [c] of parsedPairs) {
        const m = c.match(/^([A-Z]{1,2})(\d{1,3})$/);
        if (m) {
          rowSet.add(m[1]);
          colSet.add(parseInt(m[2], 10));
        }
      }
      const rows = Array.from(rowSet).sort((a, b) => a.length - b.length || a.localeCompare(b));
      const cols = Array.from(colSet).sort((a, b) => a - b);
      const rMap = Object.fromEntries(rows.map((r, i) => [r, i]));
      const cMap = Object.fromEntries(cols.map((c, i) => [c, i]));

      const pins = [];
      for (const [coord, sig] of parsedPairs) {
        const m = coord.match(/^([A-Z]{1,2})(\d{1,3})$/);
        if (m) pins.push([coord, sig, cMap[parseInt(m[2], 10)], rMap[m[1]]]);
      }

      const customObj = {
        id: `custom-${Date.now()}`,
        name,
        brand: "Importado",
        category,
        family,
        year: "Personalizado",
        source: "Importado pelo usuário",
        pinCount: pins.length,
        rows,
        cols,
        viewNote: "Diagrama importado pelo usuário com classificação automática de sinais.",
        pins
      };
      saveImportedDiagram(customObj);
    } catch (err) {
      showImportFeedback(`Erro ao importar: ${err.message}`, false);
    }
  }

  function saveImportedDiagram(obj) {
    state.customDiagrams.unshift(obj);
    saveJson(STORAGE_CUSTOM_KEY, state.customDiagrams);
    scheduleCloudSync();
    updateCounts();
    renderCatalog();
    showImportFeedback(`Sucesso! ${obj.pinCount} pinos importados. Abrindo visualizador...`, true);
    setTimeout(() => openDiagramById(obj.id), 450);
  }

  // ==================== MOTOR INTERATIVO DE PLACAS-MÃE & BOARDVIEW (MODO BANCADA CAD) ====================
  const bvCanvas = $("bvCanvas");
  const bvCtx = bvCanvas ? bvCanvas.getContext("2d") : null;
  const bvState = {
    catalog: [],       // Metadados das placas reais + Biblioteca Pessoal
    loadedBoards: {},  // Cache id -> board inflado
    loadingPromises: {},
    savedBoards: loadJson(STORAGE_BV_SAVED_KEY, []), // Placas salvas pelo usuário (compactas)
    notes: loadJson(STORAGE_BV_NOTES_KEY, {}),       // { "boardId::ref": { status, diode, volt, text, updatedAt } }
    pendingNoteStatus: "",
    isLoading: false,
    board: null,
    activeSocket: "all",
    modelFilter: "",
    side: "top",      // "top" | "bottom"
    splitSides: false,// Split View Frente + Verso lado a lado
    cadStyle: true,   // true = CAD Wireframe limpo (OpenBoardView/FlexBV), false = blocos coloridos
    rotation: 0,      // 0 | 90 | 180 | 270
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    selectedPart: null,
    focusedPin: null,
    hoveredPart: null,
    hoveredPin: null,
    activeNet: null,
    activeTypeFilter: null,
    searchQuery: "",
    searchHits: new Set(),
    isDragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    dragOrigX: 0,
    dragOrigY: 0,
    lastPinchDist: 0,
    pdfUrl: null
  };

  function shortBoardLabel(name) {
    return String(name || "")
      .replace(/\s*\(Rev[^)]*\)/i, "")
      .replace(/\s*\/\s*AB350M-HDV/i, "")
      .trim();
  }

  function shortSocketTag(socket) {
    return String(socket || "")
      .replace(/^Intel\s+/i, "")
      .replace(/^AMD\s+/i, "")
      .trim();
  }

  function isGndNet(n) {
    const u = String(n || "").toUpperCase().trim();
    return u === "GND" || u === "VSS" || u === "AGND" || u === "DGND" || u === "PGND" || u === "SGND" || u.startsWith("GND_");
  }

  function mergeSavedBoardsIntoCatalog() {
    const existingIds = new Set(bvState.catalog.map((b) => b.id));
    for (const sb of bvState.savedBoards) {
      if (existingIds.has(sb.id)) continue;
      bvState.catalog.unshift({
        id: sb.id,
        file: null,
        brand: "Minha Biblioteca",
        name: sb.name,
        socket: "⭐ Minha Biblioteca",
        chipset: sb.chipset || "",
        source: sb.source || "BoardView Salvo na Nuvem",
        partCount: (sb.parts || []).length,
        pinCount: (sb.pins || []).length,
        netCount: (sb.nets || []).length,
        isSavedUser: true,
        isLocalFile: false
      });
      existingIds.add(sb.id);
    }
    const navBadge = $("navBoardsCount");
    if (navBadge) navBadge.textContent = String(bvState.catalog.length);
    renderBvSocketFilters();
    renderBvBoardPills();
  }

  function initBoardViewUI() {
    if (!window.PinoutBoardView || !bvCanvas) return;
    const rawIdx = Array.isArray(window.PINOUT_REAL_BOARDS_INDEX) ? window.PINOUT_REAL_BOARDS_INDEX : [];
    bvState.catalog = rawIdx.map((item) => ({
      id: item.Id || item.id,
      file: item.File || item.file,
      brand: item.Brand || item.brand || "",
      name: item.Name || item.name || "",
      socket: item.Socket || item.socket || "",
      chipset: item.Chipset || item.chipset || "",
      source: item.Source || item.source || "BoardView Real de Fábrica",
      partCount: item.PartCount || item.partCount || 0,
      pinCount: item.PinCount || item.pinCount || 0,
      netCount: item.NetCount || item.netCount || 0,
      isSavedUser: false,
      isLocalFile: false
    }));
    mergeSavedBoardsIntoCatalog();

    // Toggle sidebar (Modo Bancada amplo)
    const sbBtn = $("btnBvToggleSidebar");
    if (sbBtn) {
      sbBtn.addEventListener("click", () => {
        document.body.classList.toggle("sidebar-collapsed");
        setTimeout(() => { resizeBvCanvas(); drawBvCanvas(); }, 40);
      });
    }

    // Modal / Gaveta de Seleção de Placas
    const openPicker = () => {
      const m = $("bvPickerModal");
      if (!m) return;
      m.hidden = false;
      renderBvSocketFilters();
      renderBvBoardPills();
      if ($("bvModelFilterInput")) {
        $("bvModelFilterInput").focus();
      }
    };
    const closePicker = () => {
      if ($("bvPickerModal")) $("bvPickerModal").hidden = true;
    };
    if ($("btnBvBoardPicker")) $("btnBvBoardPicker").addEventListener("click", openPicker);
    if ($("btnCloseBvPicker")) $("btnCloseBvPicker").addEventListener("click", closePicker);
    if ($("bvPickerModal")) {
      $("bvPickerModal").addEventListener("click", (e) => {
        if (e.target === $("bvPickerModal")) closePicker();
      });
    }

    const modelFilterEl = $("bvModelFilterInput");
    if (modelFilterEl) {
      modelFilterEl.addEventListener("input", (e) => {
        bvState.modelFilter = e.target.value.trim().toLowerCase();
        renderBvBoardPills();
      });
    }

    // Abrir arquivo BoardView (.brd/.bdv/.asc/.bvr/.cad/.fz/.json)
    let pendingBvFile = null;
    const updateFzKeyBtn = () => {
      const k = localStorage.getItem(STORAGE_BV_FZKEY) || "";
      const ok = Boolean(k && window.PinoutBoardView.validateFzKey && window.PinoutBoardView.validateFzKey(window.PinoutBoardView.parseFzKeyString(k)));
      if ($("btnFzKeyModal")) {
        $("btnFzKeyModal").classList.toggle("active", ok);
        $("btnFzKeyModal").textContent = ok ? "🔑 FZKey ✓" : "🔑 FZKey";
      }
    };
    updateFzKeyBtn();

    const openFzKeyModal = (msg) => {
      if (!$("bvFzKeyModal")) return;
      $("bvFzKeyInput").value = localStorage.getItem(STORAGE_BV_FZKEY) || "";
      const st = $("bvFzKeyStatus");
      if (msg) { st.textContent = msg; st.className = "feedback-msg err"; st.hidden = false; }
      else { st.hidden = true; }
      $("bvFzKeyModal").hidden = false;
      $("bvFzKeyInput").focus();
    };

    const tryOpenLocalBoardFile = async (file) => {
      const loadingEl = $("bvLoading");
      const loadingTxt = $("bvLoadingText");
      if (loadingTxt) loadingTxt.textContent = `Lendo ${file.name}...`;
      if (loadingEl) loadingEl.hidden = false;
      try {
        const buf = await file.arrayBuffer();
        const fzKey = localStorage.getItem(STORAGE_BV_FZKEY) || "";
        const parsed = await window.PinoutBoardView.parseBoardViewBuffer(buf, file.name, { fzKey });
        pendingBvFile = null;
        bvState.loadedBoards[parsed.id] = parsed;
        bvState.catalog.unshift({
          id: parsed.id,
          file: null,
          brand: "Arquivo Local",
          name: parsed.name,
          socket: "📂 Arquivo Local",
          chipset: "",
          source: parsed.source || "Arquivo Local",
          partCount: parsed.parts.length,
          pinCount: parsed.pins.length,
          netCount: 0,
          isSavedUser: false,
          isLocalFile: true
        });
        if ($("navBoardsCount")) $("navBoardsCount").textContent = String(bvState.catalog.length);
        renderBvSocketFilters();
        openBoard(parsed);
        showToast(`BoardView "${parsed.name}" aberto (${parsed.parts.length} peças, ${parsed.pins.length} pinos)! Clique em ☁️ Salvar para guardar na sua conta.`);
      } catch (err) {
        if (err && err.code === "FZ_KEY_REQUIRED") {
          pendingBvFile = file;
          openFzKeyModal(err.message);
        } else {
          showToast(`Erro ao ler BoardView: ${err.message}`);
        }
      } finally {
        if (loadingEl) loadingEl.hidden = true;
      }
    };

    if ($("btnFzKeyModal")) $("btnFzKeyModal").addEventListener("click", () => openFzKeyModal(""));
    if ($("btnCloseFzKey")) $("btnCloseFzKey").addEventListener("click", () => { $("bvFzKeyModal").hidden = true; });
    if ($("bvFzKeyModal")) {
      $("bvFzKeyModal").addEventListener("click", (e) => {
        if (e.target === $("bvFzKeyModal")) $("bvFzKeyModal").hidden = true;
      });
    }
    if ($("btnClearFzKey")) {
      $("btnClearFzKey").addEventListener("click", () => {
        localStorage.removeItem(STORAGE_BV_FZKEY);
        $("bvFzKeyInput").value = "";
        $("bvFzKeyStatus").hidden = true;
        updateFzKeyBtn();
        showToast("Chave FZKey removida.");
      });
    }
    if ($("btnSaveFzKey")) {
      $("btnSaveFzKey").addEventListener("click", async () => {
        const raw = ($("bvFzKeyInput").value || "").trim();
        const arr = window.PinoutBoardView.parseFzKeyString(raw);
        const st = $("bvFzKeyStatus");
        if (!arr || !window.PinoutBoardView.validateFzKey(arr)) {
          st.textContent = "Chave inválida: é necessário colar os 44 blocos hexadecimais corretos da FZKey do OpenBoardView.";
          st.className = "feedback-msg err";
          st.hidden = false;
          return;
        }
        localStorage.setItem(STORAGE_BV_FZKEY, raw);
        updateFzKeyBtn();
        st.textContent = "Chave FZKey validada e salva neste navegador!";
        st.className = "feedback-msg ok";
        st.hidden = false;
        $("bvFzKeyModal").hidden = true;
        showToast("Chave FZKey salva! Agora arquivos .fz da ASUS abrem direto.");
        if (pendingBvFile) {
          const f = pendingBvFile;
          await tryOpenLocalBoardFile(f);
        }
      });
    }

    $("btnOpenBoardFile").addEventListener("click", () => $("bvFileInput").click());
    $("bvFileInput").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      await tryOpenLocalBoardFile(file);
      e.target.value = "";
    });

    // Salvar arquivo aberto na Biblioteca Pessoal (localStorage + Supabase)
    if ($("btnSaveBoardCloud")) {
      $("btnSaveBoardCloud").addEventListener("click", () => {
        if (!bvState.board) return;
        const compact = window.PinoutBoardView.compactRealBoard(bvState.board);
        const approxKb = Math.round(JSON.stringify(compact).length / 1024);
        if (approxKb > 1600) {
          showToast(`Este BoardView é muito grande (${approxKb} KB) para salvar na nuvem.`);
          return;
        }
        bvState.savedBoards = bvState.savedBoards.filter((b) => b.id !== compact.id);
        bvState.savedBoards.unshift(compact);
        saveJson(STORAGE_BV_SAVED_KEY, bvState.savedBoards);
        const catEntry = bvState.catalog.find((c) => c.id === compact.id);
        if (catEntry) {
          catEntry.isSavedUser = true;
          catEntry.isLocalFile = false;
          catEntry.socket = "⭐ Minha Biblioteca";
          catEntry.brand = "Minha Biblioteca";
        }
        $("btnSaveBoardCloud").hidden = true;
        renderBvSocketFilters();
        renderBvBoardPills();
        scheduleCloudSync();
        showToast(`"${compact.name}" salvo na sua Biblioteca (${approxKb} KB) e sincronizado na nuvem!`);
      });
    }

    // Esquema Elétrico PDF lado a lado
    $("btnOpenPdfSchematic").addEventListener("click", () => $("bvPdfInput").click());
    $("bvPdfInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (bvState.pdfUrl) URL.revokeObjectURL(bvState.pdfUrl);
      bvState.pdfUrl = URL.createObjectURL(file);
      $("bvPdfTitle").textContent = `📄 ${file.name}`;
      $("bvPdfFrame").src = bvState.pdfUrl;
      $("bvPdfPane").hidden = false;
      $("btnClosePdfSchematic").hidden = false;
      $("bvWorkspace").classList.add("with-pdf");
      setTimeout(() => { resizeBvCanvas(); drawBvCanvas(); }, 40);
      showToast("Esquema elétrico PDF aberto lado a lado!");
      e.target.value = "";
    });

    const closePdf = () => {
      $("bvPdfPane").hidden = true;
      $("btnClosePdfSchematic").hidden = true;
      $("bvWorkspace").classList.remove("with-pdf");
      $("bvPdfFrame").src = "about:blank";
      setTimeout(() => { resizeBvCanvas(); drawBvCanvas(); }, 40);
    };
    $("btnClosePdfSchematic").addEventListener("click", closePdf);
    $("btnClosePdfInline").addEventListener("click", closePdf);

    // Zoom / Fit
    $("bvZoomIn").addEventListener("click", () => bvZoomBy(1.28));
    $("bvZoomOut").addEventListener("click", () => bvZoomBy(1 / 1.28));
    $("bvZoomReset").addEventListener("click", () => { fitBvToScreen(); drawBvCanvas(); });

    // Frente / Verso
    $("bvFlipSide").addEventListener("click", () => {
      if (bvState.splitSides) {
        bvState.splitSides = false;
        $("bvSplitSides").classList.remove("active");
        $("bvSplitLabels").hidden = true;
        fitBvToScreen();
      }
      bvState.side = bvState.side === "top" ? "bottom" : "top";
      $("bvFlipSide").textContent = bvState.side === "top" ? "⇄ Frente" : "⇄ Verso";
      $("bvFlipSide").classList.toggle("active", bvState.side === "bottom");
      drawBvCanvas();
    });

    // Split View (Frente + Verso lado a lado)
    if ($("bvSplitSides")) {
      $("bvSplitSides").addEventListener("click", () => {
        bvState.splitSides = !bvState.splitSides;
        $("bvSplitSides").classList.toggle("active", bvState.splitSides);
        $("bvSplitLabels").hidden = !bvState.splitSides;
        fitBvToScreen();
        drawBvCanvas();
      });
    }

    // Rotação 90°
    if ($("bvRotate")) {
      $("bvRotate").addEventListener("click", () => {
        if (!bvState.board) return;
        bvState.rotation = (bvState.rotation + 90) % 360;
        $("bvRotate").textContent = bvState.rotation === 0 ? "↻ 90°" : `↻ ${bvState.rotation}°`;
        $("bvRotate").classList.toggle("active", bvState.rotation !== 0);
        fitBvToScreen();
        drawBvCanvas();
      });
    }

    // Estilo CAD Wireframe vs Blocos Coloridos
    if ($("bvStyleToggle")) {
      $("bvStyleToggle").addEventListener("click", () => {
        bvState.cadStyle = !bvState.cadStyle;
        $("bvStyleToggle").classList.toggle("active", bvState.cadStyle);
        $("bvStyleToggle").textContent = bvState.cadStyle ? "✦ CAD" : "◼ Blocos";
        drawBvCanvas();
      });
    }

    // Ocultar / Mostrar Inspetor Lateral
    if ($("bvToggleInspector")) {
      $("bvToggleInspector").addEventListener("click", () => {
        $("bvWorkspace").classList.toggle("inspector-hidden");
        $("bvToggleInspector").classList.toggle("active", !$("bvWorkspace").classList.contains("inspector-hidden"));
        setTimeout(() => { resizeBvCanvas(); drawBvCanvas(); }, 40);
      });
    }

    // Tela Cheia de Bancada
    if ($("bvFullscreen")) {
      $("bvFullscreen").addEventListener("click", () => {
        const panel = $("tab-placas");
        if (!document.fullscreenElement) {
          if (panel && panel.requestFullscreen) {
            panel.requestFullscreen().catch(() => {
              document.body.classList.toggle("sidebar-collapsed");
              setTimeout(() => { resizeBvCanvas(); drawBvCanvas(); }, 50);
            });
          } else {
            document.body.classList.toggle("sidebar-collapsed");
            setTimeout(() => { resizeBvCanvas(); drawBvCanvas(); }, 50);
          }
        } else if (document.exitFullscreen) {
          document.exitFullscreen();
        }
      });
      document.addEventListener("fullscreenchange", () => {
        $("bvFullscreen").classList.toggle("active", !!document.fullscreenElement);
        setTimeout(() => { resizeBvCanvas(); fitBvToScreen(); drawBvCanvas(); }, 80);
      });
    }

    $("bvClearNet").addEventListener("click", () => {
      bvState.activeNet = null;
      bvState.focusedPin = null;
      $("bvClearNet").hidden = true;
      if (bvState.selectedPart) renderBvInspector(bvState.selectedPart);
      drawBvCanvas();
    });

    // Atalho ESC limpa malha ou fecha modal
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if ($("bvPickerModal") && !$("bvPickerModal").hidden) {
          $("bvPickerModal").hidden = true;
          return;
        }
        if ($("bvSearchDropdown") && !$("bvSearchDropdown").hidden) {
          $("bvSearchDropdown").hidden = true;
          return;
        }
        if (state.tab === "placas" && bvState.activeNet) {
          bvState.activeNet = null;
          bvState.focusedPin = null;
          $("bvClearNet").hidden = true;
          if (bvState.selectedPart) renderBvInspector(bvState.selectedPart);
          drawBvCanvas();
        }
      }
    });

    // Busca Inteligente com Autocomplete clicável (Peças + Malhas)
    $("bvSearchInput").addEventListener("input", (e) => {
      const q = e.target.value.trim().toUpperCase();
      bvState.searchQuery = q;
      bvState.searchHits.clear();
      const dd = $("bvSearchDropdown");
      if (bvState.board && q) {
        const partMatches = [];
        const netMatches = new Map();
        for (const pt of bvState.board.parts) {
          const ru = pt.ref.toUpperCase();
          const du = (pt.dev || "").toUpperCase();
          if (ru.includes(q) || du.includes(q)) {
            bvState.searchHits.add(pt.ref);
            partMatches.push(pt);
          }
          for (const n of (pt.nets || [])) {
            const nu = n.toUpperCase();
            if (nu.includes(q)) {
              bvState.searchHits.add(pt.ref);
              netMatches.set(n, (netMatches.get(n) || 0) + 1);
            }
          }
        }
        partMatches.sort((a, b) => {
          const ae = a.ref.toUpperCase() === q ? 0 : a.ref.toUpperCase().startsWith(q) ? 1 : 2;
          const be = b.ref.toUpperCase() === q ? 0 : b.ref.toUpperCase().startsWith(q) ? 1 : 2;
          return ae - be || a.ref.localeCompare(b.ref);
        });
        const sortedNets = Array.from(netMatches.entries()).sort((a, b) => {
          const ae = a[0].toUpperCase() === q ? 0 : a[0].toUpperCase().startsWith(q) ? 1 : 2;
          const be = b[0].toUpperCase() === q ? 0 : b[0].toUpperCase().startsWith(q) ? 1 : 2;
          return ae - be || b[1] - a[1];
        });

        $("bvSearchCount").textContent = `${bvState.searchHits.size}`;

        if (dd) {
          let html = "";
          if (partMatches.length) {
            html += `<div class="bv-sd-section">Componentes (${partMatches.length})</div>`;
            html += partMatches.slice(0, 8).map((pt) =>
              `<button type="button" class="bv-sd-item" data-sd-part="${escapeHtml(pt.ref)}"><strong>${escapeHtml(pt.ref)}</strong><small>${escapeHtml(pt.dev || (pt.side === "bottom" ? "Verso" : "Frente"))}</small></button>`
            ).join("");
          }
          if (sortedNets.length) {
            html += `<div class="bv-sd-section">Malhas Elétricas (${sortedNets.length})</div>`;
            html += sortedNets.slice(0, 8).map(([n, cnt]) =>
              `<button type="button" class="bv-sd-item" data-sd-net="${escapeHtml(n)}"><strong>⚡ ${escapeHtml(n)}</strong><small>${cnt} peça(s)</small></button>`
            ).join("");
          }
          dd.innerHTML = html || `<div class="bv-sd-section">Nenhum resultado</div>`;
          dd.hidden = false;

          dd.querySelectorAll("[data-sd-part]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const pt = bvState.board.parts.find((x) => x.ref === btn.dataset.sdPart);
              if (pt) {
                if (!bvState.splitSides && pt.side !== "both" && pt.side !== bvState.side) {
                  bvState.side = pt.side;
                  $("bvFlipSide").textContent = bvState.side === "top" ? "⇄ Frente" : "⇄ Verso";
                  $("bvFlipSide").classList.toggle("active", bvState.side === "bottom");
                }
                selectBvPart(pt);
                centerOnBvPart(pt);
                drawBvCanvas();
              }
              dd.hidden = true;
            });
          });
          dd.querySelectorAll("[data-sd-net]").forEach((btn) => {
            btn.addEventListener("click", () => {
              setBvActiveNet(btn.dataset.sdNet);
              drawBvCanvas();
              dd.hidden = true;
            });
          });
        }
      } else {
        $("bvSearchCount").textContent = "";
        if (dd) dd.hidden = true;
      }
      drawBvCanvas();
    });

    document.addEventListener("click", (e) => {
      const dd = $("bvSearchDropdown");
      if (dd && !dd.hidden && !e.target.closest(".bv-cad-search-wrap")) {
        dd.hidden = true;
      }
    });

    // Medições de Bancada (Status + Diodo + Tensão + Anotação)
    if ($("bvNoteStatusBtns")) {
      $("bvNoteStatusBtns").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-bv-status]");
        if (!btn) return;
        bvState.pendingNoteStatus = btn.dataset.bvStatus;
        $("bvNoteStatusBtns").querySelectorAll("[data-bv-status]").forEach((b) => {
          b.classList.toggle("active", b.dataset.bvStatus === bvState.pendingNoteStatus);
        });
      });
    }
    if ($("btnSaveBvNote")) {
      $("btnSaveBvNote").addEventListener("click", () => {
        if (!bvState.board || !bvState.selectedPart) return;
        const key = `${bvState.board.id}::${bvState.selectedPart.ref}`;
        const diode = ($("bvNoteDiode").value || "").trim();
        const volt = ($("bvNoteVolt").value || "").trim();
        const text = ($("bvNoteText").value || "").trim();
        const status = bvState.pendingNoteStatus;
        if (!status && !diode && !volt && !text) {
          delete bvState.notes[key];
          showToast(`Medição de ${bvState.selectedPart.ref} removida.`);
        } else {
          bvState.notes[key] = {
            status, diode, volt, text,
            boardId: bvState.board.id,
            boardName: bvState.board.name,
            ref: bvState.selectedPart.ref,
            updatedAt: new Date().toISOString()
          };
          showToast(`Medição de ${bvState.selectedPart.ref} salva!`);
        }
        saveJson(STORAGE_BV_NOTES_KEY, bvState.notes);
        scheduleCloudSync();
        drawBvCanvas();
      });
    }

    // Interações de mouse e touch no canvas BoardView
    bvCanvas.addEventListener("wheel", (e) => {
      if (!bvState.board) return;
      e.preventDefault();
      const rect = bvCanvas.getBoundingClientRect();
      bvZoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.18 : 1 / 1.18);
    }, { passive: false });

    bvCanvas.addEventListener("dblclick", (e) => {
      if (!bvState.board) return;
      const rect = bvCanvas.getBoundingClientRect();
      const hit = hitTestBv(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) {
        selectBvPart(hit.part);
        centerOnBvPart(hit.part);
        drawBvCanvas();
      } else {
        fitBvToScreen();
        drawBvCanvas();
      }
    });

    bvCanvas.addEventListener("mousedown", (e) => {
      if (!bvState.board || e.button !== 0) return;
      bvState.isDragging = true;
      bvState.dragMoved = false;
      bvState.dragStartX = e.clientX;
      bvState.dragStartY = e.clientY;
      bvState.dragOrigX = bvState.offsetX;
      bvState.dragOrigY = bvState.offsetY;
    });

    window.addEventListener("mousemove", (e) => {
      if (!bvState.board || state.tab !== "placas") return;
      const rect = bvCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      if (bvState.isDragging) {
        const dx = e.clientX - bvState.dragStartX;
        const dy = e.clientY - bvState.dragStartY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) bvState.dragMoved = true;
        bvState.offsetX = bvState.dragOrigX + dx;
        bvState.offsetY = bvState.dragOrigY + dy;
        $("bvTooltip").hidden = true;
        drawBvCanvas();
        return;
      }
      if (mx >= 0 && my >= 0 && mx <= rect.width && my <= rect.height) {
        const hit = hitTestBv(mx, my);
        const nextPart = hit ? hit.part : null;
        const nextPin = hit ? hit.pin : null;
        if (nextPart !== bvState.hoveredPart || nextPin !== bvState.hoveredPin) {
          bvState.hoveredPart = nextPart;
          bvState.hoveredPin = nextPin;
          bvCanvas.style.cursor = nextPart ? "pointer" : "grab";
          drawBvCanvas();
        }
        if (hit) {
          const tt = $("bvTooltip");
          const note = bvState.notes[`${bvState.board.id}::${hit.part.ref}`];
          const noteBadge = note && (note.diode || note.volt) ? ` • 📟 ${[note.diode, note.volt].filter(Boolean).join(" / ")}` : "";
          const netLine = hit.pin && hit.pin.net ? `Pino ${hit.pin.num} • Malha: ${hit.pin.net}` : (hit.part.nets || []).slice(0, 3).join(" • ");
          tt.innerHTML = `<strong>${escapeHtml(hit.part.ref)}</strong><span class="tt-sig">${escapeHtml(hit.part.dev || hit.part.title || "")}${escapeHtml(noteBadge)}</span><span class="tt-cat">${escapeHtml(netLine)}</span>`;
          tt.hidden = false;
          tt.style.left = `${Math.max(8, Math.min(mx + 14, rect.width - 265))}px`;
          tt.style.top = `${Math.max(8, my - 60)}px`;
        } else {
          $("bvTooltip").hidden = true;
        }
      } else if (bvState.hoveredPart) {
        bvState.hoveredPart = null;
        bvState.hoveredPin = null;
        $("bvTooltip").hidden = true;
        drawBvCanvas();
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (!bvState.isDragging) return;
      bvState.isDragging = false;
      if (!bvState.dragMoved && bvState.board && state.tab === "placas") {
        const rect = bvCanvas.getBoundingClientRect();
        const hit = hitTestBv(e.clientX - rect.left, e.clientY - rect.top);
        if (hit) {
          bvState.focusedPin = hit.pin || null;
          selectBvPart(hit.part);
          if (hit.pin && hit.pin.net && !isGndNet(hit.pin.net)) {
            setBvActiveNet(hit.pin.net);
          } else if (hit.part.nets && hit.part.nets.length === 1) {
            setBvActiveNet(hit.part.nets[0]);
          }
          drawBvCanvas();
        }
      }
    });

    bvCanvas.addEventListener("touchstart", (e) => {
      if (!bvState.board) return;
      if (e.touches.length === 1) {
        bvState.isDragging = true;
        bvState.dragMoved = false;
        bvState.dragStartX = e.touches[0].clientX;
        bvState.dragStartY = e.touches[0].clientY;
        bvState.dragOrigX = bvState.offsetX;
        bvState.dragOrigY = bvState.offsetY;
      } else if (e.touches.length === 2) {
        bvState.isDragging = false;
        bvState.lastPinchDist = getTouchDist(e.touches);
      }
    }, { passive: false });

    bvCanvas.addEventListener("touchmove", (e) => {
      if (!bvState.board) return;
      e.preventDefault();
      if (e.touches.length === 1 && bvState.isDragging) {
        const dx = e.touches[0].clientX - bvState.dragStartX;
        const dy = e.touches[0].clientY - bvState.dragStartY;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) bvState.dragMoved = true;
        bvState.offsetX = bvState.dragOrigX + dx;
        bvState.offsetY = bvState.dragOrigY + dy;
        drawBvCanvas();
      } else if (e.touches.length === 2) {
        const dist = getTouchDist(e.touches);
        if (bvState.lastPinchDist > 0) {
          const rect = bvCanvas.getBoundingClientRect();
          const cx = ((e.touches[0].clientX + e.touches[1].clientX) / 2) - rect.left;
          const cy = ((e.touches[0].clientY + e.touches[1].clientY) / 2) - rect.top;
          bvZoomAt(cx, cy, dist / bvState.lastPinchDist);
        }
        bvState.lastPinchDist = dist;
      }
    }, { passive: false });

    bvCanvas.addEventListener("touchend", (e) => {
      if (e.touches.length === 0) {
        if (bvState.isDragging && !bvState.dragMoved && e.changedTouches.length === 1) {
          const rect = bvCanvas.getBoundingClientRect();
          const hit = hitTestBv(e.changedTouches[0].clientX - rect.left, e.changedTouches[0].clientY - rect.top);
          if (hit) {
            bvState.focusedPin = hit.pin || null;
            selectBvPart(hit.part);
            drawBvCanvas();
          }
        }
        bvState.isDragging = false;
        bvState.lastPinchDist = 0;
      }
    });
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Falha ao carregar ${src}`));
      document.head.appendChild(s);
    });
  }

  async function loadAndOpenBoardById(id) {
    const meta = bvState.catalog.find((b) => b.id === id);
    if (!meta) return;

    if (bvState.loadedBoards[id]) {
      openBoard(bvState.loadedBoards[id]);
      return;
    }

    // Se for placa salva na Biblioteca Pessoal (localStorage / Supabase)
    if (meta.isSavedUser) {
      const rawSaved = bvState.savedBoards.find((b) => b.id === id);
      if (rawSaved) {
        const inflated = window.PinoutBoardView.inflateRealBoard(rawSaved);
        bvState.loadedBoards[id] = inflated;
        openBoard(inflated);
        return;
      }
    }

    bvState.isLoading = true;
    const loadingEl = $("bvLoading");
    const loadingTxt = $("bvLoadingText");
    if (loadingTxt) loadingTxt.textContent = `Carregando ${shortBoardLabel(meta.name)}...`;
    if (loadingEl) loadingEl.hidden = false;

    try {
      if (!window.PINOUT_REAL_BOARDS || !window.PINOUT_REAL_BOARDS[id]) {
        if (!bvState.loadingPromises[id]) {
          bvState.loadingPromises[id] = loadScriptOnce(`./${meta.file}?v=10`);
        }
        await bvState.loadingPromises[id];
      }
      const raw = window.PINOUT_REAL_BOARDS && window.PINOUT_REAL_BOARDS[id];
      if (!raw) throw new Error("Dados do BoardView não encontrados no arquivo.");
      const inflated = window.PinoutBoardView.inflateRealBoard(raw);
      bvState.loadedBoards[id] = inflated;
      openBoard(inflated);
    } catch (err) {
      console.error(err);
      showToast(`Erro ao carregar placa "${shortBoardLabel(meta.name)}": ${err.message}`);
    } finally {
      bvState.isLoading = false;
      if (loadingEl) loadingEl.hidden = true;
    }
  }

  function openBoardById(id) {
    switchTab("placas");
    setTimeout(() => loadAndOpenBoardById(id), 25);
  }

  function renderBvSocketFilters() {
    const box = $("bvSocketFilters");
    if (!box) return;
    const counts = {};
    bvState.catalog.forEach((b) => {
      const s = b.socket || "Outros";
      counts[s] = (counts[s] || 0) + 1;
    });
    const order = ["⭐ Minha Biblioteca", "GPU AMD", "GPU NVIDIA", "Intel LGA 1155", "AMD AM4", "Intel LGA 1150", "Intel LGA 1151", "Intel LGA 1156", "Intel LGA 2011", "Intel LGA 2011-v3", "AMD AM3+", "AMD FM2+", "Intel LGA 775", "📂 Arquivo Local"];
    const sockets = Object.keys(counts).sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    const chipHtml = (val, label, count) =>
      `<button class="bv-socket-chip ${bvState.activeSocket === val ? "active" : ""}" data-bv-socket="${escapeHtml(val)}">${label} (${count})</button>`;

    box.innerHTML =
      chipHtml("all", "Todas", bvState.catalog.length) +
      sockets
        .map((s) => {
          const icon = s.startsWith("⭐") || s.startsWith("📂") ? "" : s.startsWith("GPU") ? "🎮 " : s.startsWith("AMD") ? "🔴 " : "🔷 ";
          return chipHtml(s, `${icon}${escapeHtml(shortSocketTag(s))}`, counts[s]);
        })
        .join("");

    box.querySelectorAll("[data-bv-socket]").forEach((btn) => {
      btn.addEventListener("click", () => {
        bvState.activeSocket = btn.dataset.bvSocket;
        renderBvSocketFilters();
        renderBvBoardPills();
      });
    });
  }

  function renderBvBoardPills() {
    const realBox = $("bvRealBoardPills");
    if (!realBox) return;
    const q = bvState.modelFilter;
    const list = bvState.catalog.filter((b) => {
      if (bvState.activeSocket !== "all" && b.socket !== bvState.activeSocket) return false;
      if (q) {
        const hay = `${b.name} ${b.brand} ${b.socket} ${b.chipset}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!list.length) {
      realBox.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Nenhuma placa encontrada para este filtro.</div>`;
      return;
    }

    realBox.innerHTML = list
      .map((b) => {
        const icon = b.isSavedUser ? "⭐" : b.isLocalFile ? "📂" : b.socket.startsWith("GPU") ? "🎮" : b.socket.startsWith("AMD") ? "🔴" : "🔷";
        const isActive = bvState.board && bvState.board.id === b.id;
        return `
          <div class="bv-board-card ${isActive ? "active" : ""}" data-bv-id="${escapeHtml(b.id)}">
            <div class="bv-bc-top">
              <span>${icon} ${escapeHtml(shortSocketTag(b.socket))}</span>
              <span>${escapeHtml(b.chipset || b.brand)}</span>
            </div>
            <div class="bv-bc-name">${escapeHtml(b.name)}</div>
            <div class="bv-bc-meta">
              <span>${Number(b.partCount || 0).toLocaleString("pt-BR")} peças • ${Number(b.pinCount || 0).toLocaleString("pt-BR")} pinos</span>
              ${b.isSavedUser ? `<button type="button" class="bv-bc-del" data-del-saved-bv="${escapeHtml(b.id)}">Excluir</button>` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    realBox.querySelectorAll("[data-bv-id]").forEach((card) => {
      card.addEventListener("click", (e) => {
        const delBtn = e.target.closest("[data-del-saved-bv]");
        if (delBtn) {
          e.stopPropagation();
          deleteSavedBoard(delBtn.dataset.delSavedBv);
          return;
        }
        if ($("bvPickerModal")) $("bvPickerModal").hidden = true;
        loadAndOpenBoardById(card.dataset.bvId);
      });
    });
  }

  function deleteSavedBoard(id) {
    if (!confirm("Remover este BoardView da sua Biblioteca na nuvem?")) return;
    bvState.savedBoards = bvState.savedBoards.filter((b) => b.id !== id);
    bvState.catalog = bvState.catalog.filter((c) => c.id !== id);
    delete bvState.loadedBoards[id];
    saveJson(STORAGE_BV_SAVED_KEY, bvState.savedBoards);
    scheduleCloudSync();
    if ($("navBoardsCount")) $("navBoardsCount").textContent = String(bvState.catalog.length);
    renderBvSocketFilters();
    renderBvBoardPills();
    showToast("BoardView removido da Biblioteca.");
  }

  function openBoard(board) {
    bvState.board = board;
    bvState.selectedPart = null;
    bvState.focusedPin = null;
    bvState.hoveredPart = null;
    bvState.hoveredPin = null;
    bvState.activeNet = null;
    bvState.activeTypeFilter = null;
    bvState.searchQuery = "";
    bvState.searchHits.clear();
    bvState.side = "top";
    bvState.rotation = 0;

    $("bvSearchInput").value = "";
    $("bvSearchCount").textContent = "";
    if ($("bvSearchDropdown")) $("bvSearchDropdown").hidden = true;
    $("bvClearNet").hidden = true;
    $("bvFlipSide").textContent = "⇄ Frente";
    $("bvFlipSide").classList.remove("active");
    if ($("bvRotate")) {
      $("bvRotate").textContent = "↻ 90°";
      $("bvRotate").classList.remove("active");
    }

    const catMeta = bvState.catalog.find((c) => c.id === board.id);
    if ($("bvSelDot")) {
      const sock = (catMeta && catMeta.socket) || board.socket || "";
      $("bvSelDot").textContent = sock.startsWith("GPU") ? "🎮" : sock.startsWith("AMD") ? "🔴" : sock.startsWith("⭐") ? "⭐" : "🔷";
    }
    $("bvTitle").textContent = board.name;
    $("bvSubtitle").textContent = `${board.socket || board.brand} • ${board.parts.length.toLocaleString("pt-BR")} peças • ${board.pins.length.toLocaleString("pt-BR")} pinos`;
    $("bvStatsBadge").textContent = `${board.parts.length.toLocaleString("pt-BR")} peças • ${board.pins.length.toLocaleString("pt-BR")} pinos`;

    if ($("btnSaveBoardCloud")) {
      $("btnSaveBoardCloud").hidden = !(catMeta && catMeta.isLocalFile);
    }

    $("bvInspEmpty").hidden = false;
    $("bvInspDetail").hidden = true;

    renderBvBoardPills();
    buildBvTypeFilters(board);
    resizeBvCanvas();
    fitBvToScreen();
    drawBvCanvas();
  }

  function buildBvTypeFilters(board) {
    const counts = {};
    board.parts.forEach((pt) => { counts[pt.type] = (counts[pt.type] || 0) + 1; });
    const types = window.PinoutBoardView.COMP_TYPES;
    const bar = $("bvTypeFilterBar");
    bar.innerHTML =
      `<button class="legend-chip active" data-bv-type=""><span>Todos</span> <span class="legend-count">(${board.parts.length})</span></button>` +
      Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([t, cnt]) => {
          const info = types[t] || types.other;
          const shortLbl = info.label.split("(")[0].trim();
          return `<button class="legend-chip" data-bv-type="${t}"><span class="legend-dot" style="background:${info.color}"></span><span>${shortLbl}</span> <span class="legend-count">(${cnt})</span></button>`;
        })
        .join("");

    bar.querySelectorAll("[data-bv-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = btn.dataset.bvType || null;
        bvState.activeTypeFilter = bvState.activeTypeFilter === t ? null : t;
        bar.querySelectorAll("[data-bv-type]").forEach((c) => {
          const ct = c.dataset.bvType || null;
          const act = bvState.activeTypeFilter === ct;
          c.classList.toggle("active", act);
          c.classList.toggle("dimmed", !!bvState.activeTypeFilter && !act && ct !== null);
        });
        drawBvCanvas();
      });
    });
  }

  function resizeBvCanvas() {
    if (!bvCanvas) return;
    const rect = $("bvCanvasStage").getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bvCanvas.width = Math.round(rect.width * dpr);
    bvCanvas.height = Math.round(rect.height * dpr);
    bvCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function bvTransformPt(x, y, sideOverride) {
    const b = bvState.board.bounds;
    const side = sideOverride || bvState.side;
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    let dx = (side === "bottom" ? (b.minX + b.maxX - x) : x) - cx;
    let dy = y - cy;
    let rx = dx, ry = dy;
    if (bvState.rotation === 90) { rx = -dy; ry = dx; }
    else if (bvState.rotation === 180) { rx = -dx; ry = -dy; }
    else if (bvState.rotation === 270) { rx = dy; ry = -dx; }
    return { x: rx + cx, y: ry + cy };
  }

  function bvTransformedBounds(sideOverride) {
    const b = bvState.board.bounds;
    const c1 = bvTransformPt(b.minX, b.minY, sideOverride);
    const c2 = bvTransformPt(b.maxX, b.minY, sideOverride);
    const c3 = bvTransformPt(b.maxX, b.maxY, sideOverride);
    const c4 = bvTransformPt(b.minX, b.maxY, sideOverride);
    return {
      minX: Math.min(c1.x, c2.x, c3.x, c4.x),
      maxX: Math.max(c1.x, c2.x, c3.x, c4.x),
      minY: Math.min(c1.y, c2.y, c3.y, c4.y),
      maxY: Math.max(c1.y, c2.y, c3.y, c4.y)
    };
  }

  function fitBvToScreen() {
    if (!bvState.board) return;
    const rect = $("bvCanvasStage").getBoundingClientRect();
    const paneW = bvState.splitSides ? rect.width / 2 : rect.width;
    const b = bvTransformedBounds("top");
    const w = Math.max(b.maxX - b.minX, 1);
    const h = Math.max(b.maxY - b.minY, 1);
    const pad = 22;
    bvState.scale = Math.max(0.02, Math.min((paneW - pad * 2) / w, (rect.height - pad * 2) / h));
    bvState.offsetX = paneW / 2 - ((b.minX + b.maxX) / 2) * bvState.scale;
    bvState.offsetY = rect.height / 2 - ((b.minY + b.maxY) / 2) * bvState.scale;
    $("bvZoomReset").textContent = `${Math.round(bvState.scale * 100)}%`;
  }

  function bvZoomBy(factor) {
    const rect = bvCanvas.getBoundingClientRect();
    const paneW = bvState.splitSides ? rect.width / 2 : rect.width;
    bvZoomAt(paneW / 2, rect.height / 2, factor);
  }

  function bvZoomAt(sx, sy, factor) {
    const rect = bvCanvas.getBoundingClientRect();
    const localX = bvState.splitSides && sx > rect.width / 2 ? sx - rect.width / 2 : sx;
    const prev = bvState.scale;
    const next = Math.max(0.01, Math.min(prev * factor, 30));
    const ratio = next / prev;
    bvState.offsetX = localX - (localX - bvState.offsetX) * ratio;
    bvState.offsetY = sy - (sy - bvState.offsetY) * ratio;
    bvState.scale = next;
    $("bvZoomReset").textContent = `${Math.round(bvState.scale * 100)}%`;
    drawBvCanvas();
  }

  function centerOnBvPart(part) {
    const rect = $("bvCanvasStage").getBoundingClientRect();
    const paneW = bvState.splitSides ? rect.width / 2 : rect.width;
    const targetScale = Math.max(bvState.scale, Math.min(paneW / Math.max(part.w * 7, 240), 2.8));
    bvState.scale = targetScale;
    const side = bvState.splitSides ? (part.side === "bottom" ? "bottom" : "top") : bvState.side;
    const tp = bvTransformPt(part.x + part.w / 2, part.y + part.h / 2, side);
    bvState.offsetX = paneW / 2 - tp.x * bvState.scale;
    bvState.offsetY = rect.height / 2 - tp.y * bvState.scale;
    $("bvZoomReset").textContent = `${Math.round(bvState.scale * 100)}%`;
  }

  function hitTestBv(sx, sy) {
    if (!bvState.board) return null;
    const rect = bvCanvas.getBoundingClientRect();
    let activeSide = bvState.side;
    let localSx = sx;
    if (bvState.splitSides) {
      const half = rect.width / 2;
      if (sx > half) { activeSide = "bottom"; localSx = sx - half; }
      else { activeSide = "top"; }
    }
    const wx = (localSx - bvState.offsetX) / bvState.scale;
    const wy = (sy - bvState.offsetY) / bvState.scale;
    const board = bvState.board;
    const pinTol = 7 / bvState.scale;
    const pinTolSq = pinTol * pinTol;
    const typeFilter = bvState.activeTypeFilter;

    let bestPin = null, bestPinD2 = pinTolSq;
    for (let i = 0; i < board.pins.length; i++) {
      const p = board.pins[i];
      if (p.side !== "both" && p.side !== activeSide) continue;
      const tp = bvTransformPt(p.x, p.y, activeSide);
      const dx = wx - tp.x, dy = wy - tp.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= bestPinD2) { bestPinD2 = d2; bestPin = p; }
    }
    if (bestPin) {
      const part = board.parts.find((pt) => pt.ref === bestPin.partName);
      if (part && (!typeFilter || part.type === typeFilter)) return { part, pin: bestPin };
    }

    let bestPart = null, bestArea = Infinity;
    for (let i = 0; i < board.parts.length; i++) {
      const pt = board.parts[i];
      if (pt.side !== "both" && pt.side !== activeSide) continue;
      if (typeFilter && pt.type !== typeFilter) continue;
      const p1 = bvTransformPt(pt.x, pt.y, activeSide);
      const p2 = bvTransformPt(pt.x + pt.w, pt.y + pt.h, activeSide);
      const minX = Math.min(p1.x, p2.x), maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y), maxY = Math.max(p1.y, p2.y);
      if (wx >= minX && wx <= maxX && wy >= minY && wy <= maxY) {
        const area = pt.w * pt.h;
        if (area < bestArea) { bestArea = area; bestPart = pt; }
      }
    }
    return bestPart ? { part: bestPart, pin: null } : null;
  }

  function setBvActiveNet(netName) {
    bvState.activeNet = netName || null;
    $("bvClearNet").hidden = !bvState.activeNet;
    if (bvState.activeNet) {
      const allOnNet = bvState.board.pins.filter((p) => p.net === bvState.activeNet);
      const topCnt = allOnNet.filter((p) => p.side !== "bottom").length;
      const botCnt = allOnNet.filter((p) => p.side === "bottom").length;
      const sideTxt = botCnt > 0 ? `${topCnt}F / ${botCnt}V` : `${allOnNet.length} pinos`;
      $("bvClearNet").textContent = `✕ ${bvState.activeNet} (${sideTxt})`;
    }
    if (bvState.selectedPart) renderBvInspector(bvState.selectedPart);
  }

  function selectBvPart(part) {
    bvState.selectedPart = part;
    renderBvInspector(part);
  }

  function renderBvInspector(part) {
    $("bvInspEmpty").hidden = true;
    $("bvInspDetail").hidden = false;
    const info = window.PinoutBoardView.COMP_TYPES[part.type] || window.PinoutBoardView.COMP_TYPES.other;

    $("bvInspRef").textContent = part.ref;
    const badge = $("bvInspType");
    badge.textContent = `${info.icon} ${info.label.split("(")[0].trim()}`;
    badge.style.background = info.color + "24";
    badge.style.borderColor = info.color;
    badge.style.color = info.color;
    $("bvInspSide").textContent = part.side === "bottom" ? "Verso" : part.side === "both" ? "Ambos" : "Frente";
    $("bvInspTitle").textContent = part.title || part.ref;

    const devCard = $("bvInspDevCard");
    if (devCard) {
      devCard.hidden = !part.dev;
      if (part.dev) $("bvInspDev").textContent = part.dev;
    }

    const nets = part.nets || [];
    $("bvInspNets").innerHTML = nets.length
      ? nets.map((n) => `<button class="net-pill ${isGndNet(n) ? "net-gnd" : ""} ${bvState.activeNet === n ? "active" : ""}" data-trace-net="${escapeHtml(n)}">${escapeHtml(n)}</button>`).join("")
      : `<span class="meta-tag">Sem malhas listadas</span>`;

    $("bvInspNets").querySelectorAll("[data-trace-net]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const net = btn.dataset.traceNet;
        setBvActiveNet(bvState.activeNet === net ? null : net);
        drawBvCanvas();
      });
    });

    const pList = part.pins || [];
    $("bvInspPinsCard").hidden = pList.length === 0;
    if (pList.length > 0) {
      $("bvInspPinsList").innerHTML = pList.slice(0, 120).map((p, idx) => `
        <div class="bv-pin-row ${bvState.focusedPin === p ? "active" : ""}" data-pin-idx="${idx}" data-trace-net="${escapeHtml(p.net || "")}">
          <strong>Pino ${escapeHtml(p.num)}</strong>
          <span style="color:${isGndNet(p.net) ? "var(--text-muted)" : "var(--primary)"}">${escapeHtml(p.net || "NC")}</span>
        </div>
      `).join("");
      $("bvInspPinsList").querySelectorAll("[data-pin-idx]").forEach((row) => {
        row.addEventListener("click", () => {
          const p = pList[parseInt(row.dataset.pinIdx, 10)];
          bvState.focusedPin = p;
          if (p && p.net) setBvActiveNet(bvState.activeNet === p.net ? null : p.net);
          else renderBvInspector(part);
          drawBvCanvas();
        });
      });
    }

    // Carregar medições de bancada salvas para este componente
    const key = `${bvState.board.id}::${part.ref}`;
    const saved = bvState.notes[key] || { status: "", diode: "", volt: "", text: "" };
    bvState.pendingNoteStatus = saved.status || "";
    if ($("bvNoteStatusBtns")) {
      $("bvNoteStatusBtns").querySelectorAll("[data-bv-status]").forEach((b) => {
        b.classList.toggle("active", b.dataset.bvStatus === bvState.pendingNoteStatus);
      });
    }
    if ($("bvNoteDiode")) $("bvNoteDiode").value = saved.diode || "";
    if ($("bvNoteVolt")) $("bvNoteVolt").value = saved.volt || "";
    if ($("bvNoteText")) $("bvNoteText").value = saved.text || "";
  }

  function drawBvPane(paneX, paneW, paneH, activeSide, isDark) {
    const board = bvState.board;
    const types = window.PinoutBoardView.COMP_TYPES;
    const cad = bvState.cadStyle;

    bvCtx.save();
    bvCtx.beginPath();
    bvCtx.rect(paneX, 0, paneW, paneH);
    bvCtx.clip();

    // Fundo CAD escuro estilo OpenBoardView / FlexBV
    bvCtx.fillStyle = isDark ? (cad ? "#090d13" : "#070c18") : "#edf2f7";
    bvCtx.fillRect(paneX, 0, paneW, paneH);

    bvCtx.translate(paneX + bvState.offsetX, bvState.offsetY);
    bvCtx.scale(bvState.scale, bvState.scale);

    // 1. Contorno real da PCB
    if (board.outline && board.outline.length >= 3) {
      bvCtx.beginPath();
      board.outline.forEach(([ox, oy], idx) => {
        const tp = bvTransformPt(ox, oy, activeSide);
        if (idx === 0) bvCtx.moveTo(tp.x, tp.y);
        else bvCtx.lineTo(tp.x, tp.y);
      });
      bvCtx.closePath();
      bvCtx.fillStyle = isDark ? (cad ? "#0b1615" : "#0a1e1c") : "#e2f1ec";
      bvCtx.fill();
      bvCtx.strokeStyle = isDark ? "#10b981" : "#0f766e";
      bvCtx.lineWidth = Math.max(1.8 / bvState.scale, (board.bounds.maxX - board.bounds.minX) * 0.0018);
      bvCtx.stroke();
    }

    const hasTypeFilter = !!bvState.activeTypeFilter;
    const hasSearch = bvState.searchQuery.length > 0;
    const activeNet = bvState.activeNet;

    const viewMinX = -bvState.offsetX / bvState.scale - 200;
    const viewMaxX = (paneW - bvState.offsetX) / bvState.scale + 200;
    const viewMinY = -bvState.offsetY / bvState.scale - 200;
    const viewMaxY = (paneH - bvState.offsetY) / bvState.scale + 200;

    // 2. Componentes (Wireframe CAD limpo por padrão ou Blocos Coloridos)
    for (let i = 0; i < board.parts.length; i++) {
      const pt = board.parts[i];
      if (pt.side !== "both" && pt.side !== activeSide) continue;

      const p1 = bvTransformPt(pt.x, pt.y, activeSide);
      const p2 = bvTransformPt(pt.x + pt.w, pt.y + pt.h, activeSide);
      const rx = Math.min(p1.x, p2.x);
      const ry = Math.min(p1.y, p2.y);
      const rw = Math.abs(p2.x - p1.x);
      const rh = Math.abs(p2.y - p1.y);
      if (rx + rw < viewMinX || rx > viewMaxX || ry + rh < viewMinY || ry > viewMaxY) continue;

      const info = types[pt.type] || types.other;
      const isSelected = bvState.selectedPart === pt;
      const isHovered = bvState.hoveredPart === pt;
      const hasActiveNet = activeNet && (pt.nets || []).includes(activeNet);
      const isSearchHit = hasSearch && bvState.searchHits.has(pt.ref);
      const note = bvState.notes[`${board.id}::${pt.ref}`];

      let alpha = 0.92;
      if (hasTypeFilter && pt.type !== bvState.activeTypeFilter) alpha = 0.08;
      if (hasSearch && !isSearchHit) alpha = Math.min(alpha, 0.12);
      if (activeNet && !hasActiveNet) alpha = Math.min(alpha, 0.15);
      if (isSelected || isHovered || hasActiveNet || isSearchHit || note) alpha = 1;

      const isLarge = rw * rh > 450000;
      bvCtx.globalAlpha = alpha;

      if (cad) {
        // Modo CAD profissional (wireframe nítido, preenchimento ultra-sutil)
        bvCtx.fillStyle = isSelected
          ? "rgba(56, 189, 248, 0.22)"
          : isHovered
          ? "rgba(255, 255, 255, 0.12)"
          : hasActiveNet
          ? "rgba(56, 189, 248, 0.14)"
          : info.color + (isLarge ? "0b" : "16");
        bvCtx.strokeStyle = isSelected
          ? "#ffffff"
          : isHovered
          ? "#e2e8f0"
          : hasActiveNet
          ? "#38bdf8"
          : note && note.status === "short"
          ? "#ef4444"
          : note && note.status === "suspect"
          ? "#f59e0b"
          : note && note.status === "fixed"
          ? "#10b981"
          : info.color;
        bvCtx.lineWidth = (isSelected || hasActiveNet || note ? 2.1 : 1.0) / bvState.scale;
        bvCtx.fillRect(rx, ry, rw, rh);
        bvCtx.strokeRect(rx, ry, rw, rh);
      } else {
        bvCtx.fillStyle = info.color + (isLarge ? "1c" : "48");
        bvCtx.strokeStyle = isSelected || isHovered ? "#ffffff" : (hasActiveNet ? "#38bdf8" : info.color);
        bvCtx.lineWidth = (isSelected || hasActiveNet ? 2.5 : 1.1) / bvState.scale;
        if (rw * bvState.scale < 12) {
          bvCtx.fillRect(rx, ry, rw, rh);
          bvCtx.strokeRect(rx, ry, rw, rh);
        } else {
          roundRect(bvCtx, rx, ry, rw, rh, Math.min(6 / bvState.scale, rw / 5, rh / 5));
          bvCtx.fill();
          bvCtx.stroke();
        }
      }

      // Selo de medição salva no componente
      if (note) {
        bvCtx.fillStyle = note.status === "short" ? "#ef4444" : note.status === "fixed" ? "#10b981" : "#f59e0b";
        bvCtx.beginPath();
        bvCtx.arc(rx + rw, ry, Math.max(4.2 / bvState.scale, 10), 0, Math.PI * 2);
        bvCtx.fill();
      }

      // Silkscreen (Nome do componente nítido quando cabe na tela)
      const scrW = rw * bvState.scale;
      const scrH = rh * bvState.scale;
      if (scrW > 26 && scrH > 13) {
        const fontPx = Math.max(8.5 / bvState.scale, Math.min(12.5 / bvState.scale, Math.min(rw * 0.25, rh * 0.44)));
        bvCtx.font = `700 ${fontPx}px ui-monospace, Consolas, monospace`;
        bvCtx.textAlign = "center";
        bvCtx.textBaseline = "middle";
        bvCtx.fillStyle = isDark ? (isSelected || hasActiveNet ? "#ffffff" : "#cbd5e1") : "#0f172a";
        bvCtx.fillText(pt.ref, rx + rw / 2, ry + rh / 2);
      }
    }

    // 3. Rastreador de Malha Elétrica (Net Tracing)
    if (activeNet) {
      const netPins = board.pins.filter((p) => p.net === activeNet && (p.side === "both" || p.side === activeSide));
      if (netPins.length > 1 && netPins.length <= 90) {
        bvCtx.globalAlpha = 0.85;
        bvCtx.strokeStyle = "#38bdf8";
        bvCtx.lineWidth = 2.0 / bvState.scale;
        bvCtx.setLineDash([7 / bvState.scale, 4 / bvState.scale]);
        bvCtx.beginPath();
        for (let i = 0; i < netPins.length; i++) {
          const tp = bvTransformPt(netPins[i].x, netPins[i].y, activeSide);
          if (i === 0) bvCtx.moveTo(tp.x, tp.y);
          else bvCtx.lineTo(tp.x, tp.y);
        }
        bvCtx.stroke();
        bvCtx.setLineDash([]);
      }
    }

    // 4. Pads / Pinos CAD (Pino 1 quadrado em destaque, GND discreto, número do pino dentro do pad no zoom!)
    const padR = Math.max(2.6 / bvState.scale, 7.5);
    const padScreenR = padR * bvState.scale;
    const showRegularPads = bvState.scale * 22 >= 2.8;
    const showPinNums = padScreenR >= 7.5;

    for (let i = 0; i < board.pins.length; i++) {
      const p = board.pins[i];
      if (p.side !== "both" && p.side !== activeSide) continue;
      const isOnNet = activeNet && p.net === activeNet;
      const isFocused = bvState.focusedPin === p;
      if (!isOnNet && !isFocused && !showRegularPads) continue;
      const tp = bvTransformPt(p.x, p.y, activeSide);
      if (tp.x < viewMinX || tp.x > viewMaxX || tp.y < viewMinY || tp.y > viewMaxY) continue;

      const isGnd = isGndNet(p.net);
      const isPin1 = p.num === "1" || p.num === "A1";
      bvCtx.globalAlpha = activeNet ? (isOnNet || isFocused ? 1 : 0.16) : 0.92;
      bvCtx.fillStyle = isOnNet ? "#38bdf8" : (isGnd ? "#475569" : (isPin1 ? "#f97316" : "#eab308"));
      const rDraw = isOnNet || isFocused ? Math.max(4.6 / bvState.scale, padR * 1.4) : padR;

      if (isPin1 && !isOnNet) {
        bvCtx.fillRect(tp.x - rDraw, tp.y - rDraw, rDraw * 2, rDraw * 2);
      } else {
        bvCtx.beginPath();
        bvCtx.arc(tp.x, tp.y, rDraw, 0, Math.PI * 2);
        bvCtx.fill();
      }
      if (isOnNet || isFocused) {
        bvCtx.strokeStyle = "#ffffff";
        bvCtx.lineWidth = (isFocused ? 2.2 : 1.3) / bvState.scale;
        bvCtx.stroke();
      }
      if (isFocused) {
        // Mira de foco no pino selecionado
        bvCtx.strokeStyle = "#fbbf24";
        bvCtx.lineWidth = 1.6 / bvState.scale;
        bvCtx.beginPath();
        bvCtx.arc(tp.x, tp.y, rDraw * 2.1, 0, Math.PI * 2);
        bvCtx.stroke();
      }
      if (showPinNums && p.num && p.num.length <= 4) {
        bvCtx.fillStyle = isOnNet || isGnd ? "#ffffff" : "#090d13";
        bvCtx.font = `800 ${Math.max(rDraw * 0.92, 6 / bvState.scale)}px ui-monospace, Consolas, monospace`;
        bvCtx.textAlign = "center";
        bvCtx.textBaseline = "middle";
        bvCtx.fillText(p.num, tp.x, tp.y);
      }
    }

    bvCtx.globalAlpha = 1;
    bvCtx.restore();
  }

  function drawBvCanvas() {
    if (!bvCtx || !bvState.board) return;
    const rect = $("bvCanvasStage").getBoundingClientRect();
    const isDark = document.documentElement.getAttribute("data-theme") !== "light";

    if (bvState.splitSides) {
      const half = Math.floor(rect.width / 2);
      drawBvPane(0, half, rect.height, "top", isDark);
      drawBvPane(half, rect.width - half, rect.height, "bottom", isDark);
      bvCtx.save();
      bvCtx.strokeStyle = "#14b8a6";
      bvCtx.lineWidth = 2;
      bvCtx.beginPath();
      bvCtx.moveTo(half, 0);
      bvCtx.lineTo(half, rect.height);
      bvCtx.stroke();
      bvCtx.restore();
    } else {
      drawBvPane(0, rect.width, rect.height, bvState.side, isDark);
    }
  }

  // ==================== UTILS ====================
  let toastTimer = null;
  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  init();
})();
