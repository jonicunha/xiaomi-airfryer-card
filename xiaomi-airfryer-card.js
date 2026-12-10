class XiaomiAirfryerCard extends HTMLElement {
  static get MODES() {
    return [
      { key: "manual", label: "Manual", icon: "mdi:tune-variant" },
      { key: "french fries", label: "Batatas", icon: "mdi:french-fries" },
      { key: "chicken wing", label: "Frango", icon: "mdi:food-drumstick" },
      { key: "steak", label: "Bife", icon: "mdi:food-steak" },
      { key: "fish", label: "Peixe", icon: "mdi:fish" },
      { key: "shrimp", label: "Camarão", icon: "mdi:shrimp" },
      { key: "vegetables", label: "Legumes", icon: "mdi:carrot" },
      { key: "cake", label: "Bolo", icon: "mdi:cupcake" },
      { key: "defrost", label: "Descongelar", icon: "mdi:snowflake-melt" },
      { key: "dried fruit", label: "Fruta Seca", icon: "mdi:fruit-cherries" },
      { key: "yogurt", label: "Iogurte", icon: "mdi:cup" },
    ];
  }

  setConfig(config) {
    if (!config.entity) {
      throw new Error("Define a entidade principal 'entity' (ex: sensor.xiaomi_maf14_920f_air_fryer)");
    }
    this._config = {
      name: "Air Fryer",
      ...config,
    };
    this._activePanel = null; // 'temp' | 'time' | 'mode' | null
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this._buildDOM();
    }
  }

  getCardSize() {
    return 5;
  }

  getGridOptions() {
    return {
      columns: 12,
      min_columns: 6,
      rows: 5,
    };
  }

  _buildDOM() {
    const modeButtonsHtml = XiaomiAirfryerCard.MODES.map(
      (m) => `
        <button class="mode-chip" data-mode="${m.key}">
          <ha-icon icon="${m.icon}"></ha-icon>
          <span>${m.label}</span>
        </button>
      `
    ).join("");

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --accent-teal: #1de9b6;
          --accent-warm: #ff9100;
          --accent-hot: #ff6d00;
          --accent-gold: #ffd54f;
          display: block;
        }
        ha-card {
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          user-select: none;
          -webkit-user-select: none;
        }

        /* Cabeçalho */
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px 0 20px;
          gap: 8px;
        }
        .title {
          font-size: 20px;
          font-weight: 400;
          color: var(--primary-text-color, #ffffff);
          letter-spacing: 0.2px;
          white-space: nowrap;
        }
        .header-right {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .mini-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.08);
          color: rgba(255, 255, 255, 0.5);
          cursor: pointer;
          transition: all 0.2s ease;
          -webkit-tap-highlight-color: transparent;
        }
        .mini-toggle ha-icon {
          --mdc-icon-size: 16px;
        }
        .mini-toggle.active {
          background: rgba(29, 233, 182, 0.16);
          color: var(--accent-teal);
          border: 1px solid rgba(29, 233, 182, 0.4);
        }
        .mini-toggle:active {
          transform: scale(0.9);
        }

        /* Pílulas de Alerta */
        .alert-pill {
          display: none;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 600;
          padding: 3px 9px;
          border-radius: 12px;
          white-space: nowrap;
        }
        .alert-pill.turn {
          color: #ffb74d;
          background: rgba(255, 152, 0, 0.18);
          border: 1px solid rgba(255, 152, 0, 0.45);
          animation: pulseAlert 1.2s ease-in-out infinite;
        }
        .alert-pill.fault {
          color: #ff6b6b;
          background: rgba(255, 82, 82, 0.18);
          border: 1px solid rgba(255, 82, 82, 0.45);
        }
        .alert-pill.visible {
          display: inline-flex;
        }
        @keyframes pulseAlert {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }

        /* Zona Visual SVG */
        .visual-wrap {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 2px 0 6px 0;
          position: relative;
        }
        .fryer-svg {
          width: 185px;
          height: 185px;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: transform 0.15s ease;
        }
        .fryer-svg:active {
          transform: scale(0.97);
        }

        /* Efeitos de Estado no SVG */
        .heat-seam {
          stroke: rgba(255, 255, 255, 0.45);
          transition: stroke 0.4s ease, filter 0.4s ease;
        }
        ha-card.is-cooking .heat-seam {
          stroke: var(--accent-warm);
          filter: drop-shadow(0 0 6px var(--accent-hot)) drop-shadow(0 0 12px var(--accent-warm));
          animation: heatPulse 2.2s ease-in-out infinite;
        }
        ha-card.is-keep-warm .heat-seam {
          stroke: var(--accent-gold);
          filter: drop-shadow(0 0 5px var(--accent-gold));
        }
        ha-card.is-done .heat-seam {
          stroke: var(--accent-teal);
          filter: drop-shadow(0 0 5px var(--accent-teal));
        }

        @keyframes heatPulse {
          0%, 100% { opacity: 0.85; }
          50% { opacity: 1; stroke-width: 3.2; }
        }

        /* Anel OLED */
        .oled-ring-active {
          opacity: 0;
          stroke: var(--accent-teal);
          stroke-dasharray: 48 115;
          transform-origin: 110px 82px;
          transition: opacity 0.3s ease, stroke 0.3s ease;
        }
        ha-card.is-cooking .oled-ring-active {
          opacity: 1;
          stroke: var(--accent-warm);
          animation: spinRing 3s linear infinite;
        }
        ha-card.is-paused .oled-ring-active {
          opacity: 0.85;
          stroke: var(--accent-gold);
          stroke-dasharray: 8 8;
        }
        ha-card.is-keep-warm .oled-ring-active {
          opacity: 0.9;
          stroke: var(--accent-gold);
          stroke-dasharray: none;
        }
        ha-card.is-done .oled-ring-active {
          opacity: 1;
          stroke: var(--accent-teal);
          stroke-dasharray: none;
        }

        @keyframes spinRing {
          100% { transform: rotate(360deg); }
        }

        /* Abanar Cesto quando pede para Virar */
        ha-card.need-turn .basket-group {
          transform-origin: 110px 148px;
          animation: basketShake 1.8s ease-in-out infinite;
        }
        @keyframes basketShake {
          0%, 100% { transform: translateX(0); }
          15% { transform: translateX(-3px) rotate(-0.8deg); }
          30% { transform: translateX(3px) rotate(0.8deg); }
          45% { transform: translateX(-2px); }
          60% { transform: translateX(2px); }
          75% { transform: translateX(0); }
        }

        .oled-time {
          font-family: inherit;
          font-size: 13px;
          font-weight: 700;
          fill: #ffffff;
          text-anchor: middle;
        }
        .oled-sub {
          font-family: inherit;
          font-size: 8.5px;
          font-weight: 500;
          fill: rgba(255, 255, 255, 0.78);
          text-anchor: middle;
        }
        ha-card.is-off .oled-time,
        ha-card.is-off .oled-sub {
          opacity: 0.35;
        }

        /* Mini-Painel Expansível (Temperatura / Tempo / Modo) */
        .inline-drawer {
          display: none;
          background: rgba(0, 0, 0, 0.28);
          border-top: 1px solid rgba(255, 255, 255, 0.14);
          border-bottom: 1px solid rgba(255, 255, 255, 0.14);
          padding: 8px 12px;
          animation: fadeSlide 0.16s ease-out;
        }
        .inline-drawer.open {
          display: block;
        }
        @keyframes fadeSlide {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .drawer-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 6px;
          font-size: 11px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.75);
        }
        .drawer-close {
          cursor: pointer;
          padding: 2px 6px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.1);
          color: #fff;
          font-size: 10px;
        }
        .step-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .step-btn {
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #ffffff;
          font-size: 12.5px;
          font-weight: 600;
          padding: 6px 12px;
          border-radius: 10px;
          cursor: pointer;
          transition: background 0.15s ease, transform 0.1s ease;
          -webkit-tap-highlight-color: transparent;
        }
        .step-btn:active {
          transform: scale(0.93);
          background: rgba(29, 233, 182, 0.25);
        }
        .step-current {
          min-width: 72px;
          text-align: center;
          font-size: 15px;
          font-weight: 700;
          color: var(--accent-teal);
        }

        /* Grelha de Modos em Português */
        .modes-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
          max-height: 155px;
          overflow-y: auto;
          padding-right: 2px;
        }
        .mode-chip {
          display: flex;
          align-items: center;
          gap: 5px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: rgba(255, 255, 255, 0.9);
          border-radius: 9px;
          padding: 6px 7px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          text-align: left;
          -webkit-tap-highlight-color: transparent;
        }
        .mode-chip ha-icon {
          --mdc-icon-size: 15px;
          flex-shrink: 0;
        }
        .mode-chip span {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .mode-chip.selected {
          background: rgba(29, 233, 182, 0.2);
          border-color: var(--accent-teal);
          color: var(--accent-teal);
        }

        /* Faixa de Informação (3 Colunas) */
        .info-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          padding: 4px 0 10px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.28);
        }
        .info-col {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          position: relative;
          padding: 2px 6px;
        }
        .info-col:not(:last-child)::after {
          content: "";
          position: absolute;
          right: 0;
          top: 10%;
          height: 80%;
          width: 1px;
          background: #00bfa5;
          opacity: 0.85;
        }
        .info-col.clickable {
          cursor: pointer;
          border-radius: 8px;
          -webkit-tap-highlight-color: transparent;
        }
        .info-col.clickable.editing .info-val {
          color: var(--accent-teal);
        }
        .info-label {
          font-size: 11px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.85);
          margin-bottom: 3px;
        }
        .info-val {
          font-size: 13.5px;
          font-weight: 700;
          color: #ffffff;
          text-align: center;
        }
        .info-val.cooking {
          color: var(--accent-warm);
        }
        .info-val.done {
          color: var(--accent-teal);
        }

        /* Barra Inferior com 3 Botões */
        .controls-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          background: rgba(0, 0, 0, 0.14);
          padding: 10px 0 12px 0;
        }
        .ctrl-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 5px;
          cursor: pointer;
          color: rgba(255, 255, 255, 0.9);
          -webkit-tap-highlight-color: transparent;
          transition: color 0.2s ease, opacity 0.2s ease, transform 0.1s ease;
        }
        .ctrl-btn:active {
          transform: scale(0.92);
        }
        .ctrl-btn ha-icon {
          --mdc-icon-size: 22px;
        }
        .ctrl-label {
          font-size: 12px;
          font-weight: 600;
        }
        .ctrl-btn.active {
          color: var(--accent-teal);
        }
        .ctrl-btn.warm-active {
          color: var(--accent-warm);
        }
        .ctrl-btn.disabled {
          opacity: 0.38;
          pointer-events: none;
        }
      </style>

      <ha-card id="card">
        <!-- Cabeçalho + Alertas + Toggles Rápidos -->
        <div class="header">
          <div class="title" id="title">Air Fryer</div>
          <div class="header-right">
            <div class="alert-pill turn" id="pillTurn">🔄 Virar</div>
            <div class="alert-pill fault" id="pillFault">⚠ Erro</div>
            <div class="mini-toggle" id="btnToggleTurn" title="Aviso automático para virar alimentos">
              <ha-icon icon="mdi:rotate-3d-variant"></ha-icon>
            </div>
            <div class="mini-toggle" id="btnToggleWarm" title="Manter quente automaticamente">
              <ha-icon icon="mdi:heat-wave"></ha-icon>
            </div>
          </div>
        </div>

        <!-- Ilustração Vetorial Minimalista da Xiaomi MAF14 -->
        <div class="visual-wrap">
          <svg class="fryer-svg" id="fryerSvg" viewBox="0 0 220 205" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="fryerBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="rgba(255,255,255,0.22)" />
                <stop offset="50%" stop-color="rgba(255,255,255,0.10)" />
                <stop offset="100%" stop-color="rgba(255,255,255,0.18)" />
              </linearGradient>
              <linearGradient id="handleFill" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="rgba(255,255,255,0.32)" />
                <stop offset="50%" stop-color="rgba(255,255,255,0.16)" />
                <stop offset="100%" stop-color="rgba(255,255,255,0.28)" />
              </linearGradient>
            </defs>

            <!-- Pés da base -->
            <rect x="68" y="186" width="14" height="4.5" rx="2" fill="rgba(255,255,255,0.75)" />
            <rect x="138" y="186" width="14" height="4.5" rx="2" fill="rgba(255,255,255,0.75)" />

            <!-- Topo em perspetiva suave da MAF14 -->
            <ellipse cx="110" cy="26" rx="55" ry="7.5" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.75)" stroke-width="2" />

            <!-- Corpo exterior arredondado -->
            <path
              d="M 55 26
                 L 55 154
                 C 55 174, 67 186, 88 186
                 L 132 186
                 C 153 186, 165 174, 165 154
                 L 165 26
                 Q 110 34, 55 26 Z"
              fill="url(#fryerBody)"
              stroke="#ffffff"
              stroke-width="2.8"
              stroke-linejoin="round"
            />

            <!-- Pequeno botão Power touch acima do mostrador -->
            <circle cx="110" cy="46" r="5" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.3" />
            <path d="M 110 43.2 L 110 46 M 108.1 44.3 A 2.3 2.3 0 1 0 111.9 44.3" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="1.1" stroke-linecap="round" />

            <!-- Mostrador Redondo OLED da Xiaomi -->
            <circle cx="110" cy="82" r="28" fill="rgba(0,0,0,0.42)" stroke="rgba(255,255,255,0.85)" stroke-width="2.4" />
            <circle cx="110" cy="82" r="25" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.2" />
            <circle class="oled-ring-active" cx="110" cy="82" r="25.5" fill="none" stroke-width="2.4" stroke-linecap="round" />

            <!-- Texto Vivo dentro do OLED -->
            <text class="oled-time" id="oledTime" x="110" y="81">00:15</text>
            <text class="oled-sub" id="oledMode" x="110" y="93">Manual</text>

            <!-- Grupo do Cesto + Pega Vertical -->
            <g class="basket-group">
              <!-- Linha divisória da gaveta / brilho de calor -->
              <path class="heat-seam" d="M 55.5 119 Q 110 124 164.5 119" fill="none" stroke-width="2.4" stroke-linecap="round" />

              <!-- Contorno subtil do cesto inferior -->
              <path
                d="M 61 121 L 61 155 C 61 169, 71 178, 88 178 L 132 178 C 149 178, 159 169, 159 155 L 159 121"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                stroke-width="1.4"
              />

              <!-- Pega Vertical Icónica da MAF14 -->
              <rect
                x="100"
                y="121"
                width="20"
                height="53"
                rx="9"
                fill="url(#handleFill)"
                stroke="#ffffff"
                stroke-width="2.2"
              />
              <line x1="102" y1="127" x2="118" y2="127" stroke="rgba(255,255,255,0.45)" stroke-width="1.3" />
            </g>
          </svg>
        </div>

        <!-- Mini-Painel Integrado (Abre ao tocar em Temperatura, Tempo ou Modo) -->
        <div class="inline-drawer" id="drawer">
          <div class="drawer-head">
            <span id="drawerTitle">Ajustar</span>
            <span class="drawer-close" id="drawerClose">Fechar ✕</span>
          </div>

          <!-- Controlos Temperatura -->
          <div class="step-row" id="panelTemp" style="display:none;">
            <button class="step-btn" data-temp="-10">-10°</button>
            <button class="step-btn" data-temp="-5">-5°</button>
            <span class="step-current" id="drawerTempVal">200 °C</span>
            <button class="step-btn" data-temp="5">+5°</button>
            <button class="step-btn" data-temp="10">+10°</button>
          </div>

          <!-- Controlos Tempo -->
          <div class="step-row" id="panelTime" style="display:none;">
            <button class="step-btn" data-time="-5">-5m</button>
            <button class="step-btn" data-time="-1">-1m</button>
            <span class="step-current" id="drawerTimeVal">15 min</span>
            <button class="step-btn" data-time="1">+1m</button>
            <button class="step-btn" data-time="5">+5m</button>
          </div>

          <!-- Grelha de Modos -->
          <div class="modes-grid" id="panelMode" style="display:none;">
            ${modeButtonsHtml}
          </div>
        </div>

        <!-- Faixa Intermédia de Estado (3 Colunas) -->
        <div class="info-row">
          <div class="info-col">
            <span class="info-label">Estado</span>
            <span class="info-val" id="valStatus">Em Espera</span>
          </div>
          <div class="info-col clickable" id="colTemp" title="Toca para ajustar a temperatura">
            <span class="info-label">Temperatura</span>
            <span class="info-val" id="valTemp">200 °C</span>
          </div>
          <div class="info-col clickable" id="colTime" title="Toca para ajustar o tempo">
            <span class="info-label" id="lblTime">Tempo</span>
            <span class="info-val" id="valTime">15 min</span>
          </div>
        </div>

        <!-- Barra Inferior com 3 Botões -->
        <div class="controls-row">
          <div class="ctrl-btn" id="btnMode">
            <ha-icon id="iconMode" icon="mdi:silverware-fork-knife"></ha-icon>
            <span class="ctrl-label" id="lblMode">Modo</span>
          </div>
          <div class="ctrl-btn" id="btnAction">
            <ha-icon id="iconAction" icon="mdi:play"></ha-icon>
            <span class="ctrl-label" id="lblAction">Iniciar</span>
          </div>
          <div class="ctrl-btn" id="btnCancel">
            <ha-icon icon="mdi:stop-circle-outline"></ha-icon>
            <span class="ctrl-label">Cancelar</span>
          </div>
        </div>
      </ha-card>
    `;

    this._els = {
      card: this.shadowRoot.getElementById("card"),
      title: this.shadowRoot.getElementById("title"),
      pillTurn: this.shadowRoot.getElementById("pillTurn"),
      pillFault: this.shadowRoot.getElementById("pillFault"),
      btnToggleTurn: this.shadowRoot.getElementById("btnToggleTurn"),
      btnToggleWarm: this.shadowRoot.getElementById("btnToggleWarm"),
      fryerSvg: this.shadowRoot.getElementById("fryerSvg"),
      oledTime: this.shadowRoot.getElementById("oledTime"),
      oledMode: this.shadowRoot.getElementById("oledMode"),
      drawer: this.shadowRoot.getElementById("drawer"),
      drawerTitle: this.shadowRoot.getElementById("drawerTitle"),
      drawerClose: this.shadowRoot.getElementById("drawerClose"),
      panelTemp: this.shadowRoot.getElementById("panelTemp"),
      panelTime: this.shadowRoot.getElementById("panelTime"),
      panelMode: this.shadowRoot.getElementById("panelMode"),
      drawerTempVal: this.shadowRoot.getElementById("drawerTempVal"),
      drawerTimeVal: this.shadowRoot.getElementById("drawerTimeVal"),
      valStatus: this.shadowRoot.getElementById("valStatus"),
      colTemp: this.shadowRoot.getElementById("colTemp"),
      valTemp: this.shadowRoot.getElementById("valTemp"),
      colTime: this.shadowRoot.getElementById("colTime"),
      lblTime: this.shadowRoot.getElementById("lblTime"),
      valTime: this.shadowRoot.getElementById("valTime"),
      btnMode: this.shadowRoot.getElementById("btnMode"),
      iconMode: this.shadowRoot.getElementById("iconMode"),
      lblMode: this.shadowRoot.getElementById("lblMode"),
      btnAction: this.shadowRoot.getElementById("btnAction"),
      iconAction: this.shadowRoot.getElementById("iconAction"),
      lblAction: this.shadowRoot.getElementById("lblAction"),
      btnCancel: this.shadowRoot.getElementById("btnCancel"),
    };

    this._bindEvents();
  }

  _bindEvents() {
    // Toque no desenho da Air Fryer -> Iniciar / Pausar / Retomar
    this._els.fryerSvg.addEventListener("click", () => {
      this._haptic("light");
      this._triggerPrimaryAction();
    });

    // Toggles de topo (Virar Auto & Manter Quente Auto)
    this._els.btnToggleTurn.addEventListener("click", () => {
      if (!this._config.turn_pot_config_entity || !this._hass) return;
      this._haptic("light");
      this._hass.callService("switch", "toggle", {
        entity_id: this._config.turn_pot_config_entity,
      });
    });

    this._els.btnToggleWarm.addEventListener("click", () => {
      if (!this._config.auto_keep_warm_entity || !this._hass) return;
      this._haptic("light");
      this._hass.callService("switch", "toggle", {
        entity_id: this._config.auto_keep_warm_entity,
      });
    });

    // Abrir / Fechar Mini-Painéis
    this._els.colTemp.addEventListener("click", () => {
      this._haptic("light");
      this._togglePanel("temp");
    });

    this._els.colTime.addEventListener("click", () => {
      this._haptic("light");
      this._togglePanel("time");
    });

    this._els.btnMode.addEventListener("click", () => {
      this._haptic("light");
      this._togglePanel("mode");
    });

    this._els.drawerClose.addEventListener("click", () => {
      this._haptic("light");
      this._togglePanel(null);
    });

    // Botões de passo da Temperatura
    this.shadowRoot.querySelectorAll("[data-temp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._haptic("light");
        this._stepTemperature(parseInt(btn.dataset.temp, 10));
      });
    });

    // Botões de passo do Tempo
    this.shadowRoot.querySelectorAll("[data-time]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._haptic("light");
        this._stepTime(parseInt(btn.dataset.time, 10));
      });
    });

    // Seleção de Modo na Grelha
    this.shadowRoot.querySelectorAll(".mode-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        this._haptic("light");
        this._selectMode(chip.dataset.mode);
        this._togglePanel(null);
      });
    });

    // Botão 2: Iniciar / Pausar / Retomar
    this._els.btnAction.addEventListener("click", () => {
      this._haptic("medium");
      this._triggerPrimaryAction();
    });

    // Botão 3: Cancelar
    this._els.btnCancel.addEventListener("click", () => {
      if (!this._config.cancel_button || !this._hass) return;
      this._haptic("medium");
      this._pressButton(this._config.cancel_button);
    });
  }

  _togglePanel(panel) {
    this._activePanel = this._activePanel === panel ? null : panel;
    this._els.drawer.classList.toggle("open", Boolean(this._activePanel));
    this._els.panelTemp.style.display = this._activePanel === "temp" ? "flex" : "none";
    this._els.panelTime.style.display = this._activePanel === "time" ? "flex" : "none";
    this._els.panelMode.style.display = this._activePanel === "mode" ? "grid" : "none";

    this._els.colTemp.classList.toggle("editing", this._activePanel === "temp");
    this._els.colTime.classList.toggle("editing", this._activePanel === "time");
    this._els.btnMode.classList.toggle("active", this._activePanel === "mode");

    if (this._activePanel === "temp") {
      this._els.drawerTitle.textContent = "Temperatura Alvo (40 °C – 200 °C)";
    } else if (this._activePanel === "time") {
      this._els.drawerTitle.textContent = "Tempo Alvo (minutos)";
    } else if (this._activePanel === "mode") {
      this._els.drawerTitle.textContent = "Escolher Programa";
    }
  }

  _haptic(type) {
    const ev = new Event("haptic", { bubbles: true, composed: true });
    ev.detail = type;
    this.dispatchEvent(ev);
  }

  _pressButton(entityId) {
    if (!this._hass || !entityId) return;
    this._hass.callService("button", "press", { entity_id: entityId });
  }

  _stepTemperature(delta) {
    if (!this._hass || !this._config.target_temp_entity) return;
    const obj = this._hass.states[this._config.target_temp_entity];
    if (!obj) return;
    const min = obj.attributes.min ?? 40;
    const max = obj.attributes.max ?? 200;
    const cur = parseFloat(obj.state) || 180;
    const next = Math.max(min, Math.min(max, Math.round((cur + delta) / 5) * 5));
    this._els.drawerTempVal.textContent = `${next} °C`;
    this._hass.callService("number", "set_value", {
      entity_id: this._config.target_temp_entity,
      value: next,
    });
  }

  _stepTime(delta) {
    if (!this._hass || !this._config.target_time_entity) return;
    const obj = this._hass.states[this._config.target_time_entity];
    if (!obj) return;
    const min = obj.attributes.min ?? 1;
    const max = obj.attributes.max ?? 1440;
    const cur = parseInt(obj.state, 10) || 15;
    const next = Math.max(min, Math.min(max, cur + delta));
    this._els.drawerTimeVal.textContent = `${next} min`;
    this._hass.callService("number", "set_value", {
      entity_id: this._config.target_time_entity,
      value: next,
    });
  }

  _selectMode(normalizedKey) {
    if (!this._hass || !this._config.mode_entity) return;
    const modeObj = this._hass.states[this._config.mode_entity];
    if (!modeObj) return;
    const rawOptions = modeObj.attributes.options || [];
    // Encontra a opção exata mesmo com espaços invisíveis ("Steak ", "Vegetables ")
    const exactMatch = rawOptions.find((opt) => this._normMode(opt) === normalizedKey);
    if (exactMatch) {
      this._hass.callService("select", "select_option", {
        entity_id: this._config.mode_entity,
        option: exactMatch,
      });
    }
  }

  _normMode(str) {
    const s = (str || "").trim().toLowerCase();
    if (s === "chicken wings") return "chicken wing";
    return s;
  }

  _getModeMeta(rawMode) {
    const norm = this._normMode(rawMode);
    return (
      XiaomiAirfryerCard.MODES.find((m) => m.key === norm) || {
        key: norm,
        label: (rawMode || "Manual").trim(),
        icon: "mdi:silverware-fork-knife",
      }
    );
  }

  _resolveStatusCode(statusEntity) {
    if (!statusEntity || ["unavailable", "unknown"].includes(statusEntity.state)) {
      return -1;
    }
    const attrCode = statusEntity.attributes["air_fryer.status"];
    if (typeof attrCode === "number") return attrCode;

    const s = (statusEntity.state || "").toLowerCase().trim();
    if (s === "off" || s === "shutdown" || s === "desligado") return 0;
    if (s === "idle") return 1;
    if (s.includes("delay") || s.includes("reserv") || s.includes("appoint")) return 2;
    if (s === "cooking") return 3;
    if (s.includes("turn pot") && s.includes("pause")) return 5;
    if (s.includes("pause")) return 4;
    if (s.includes("keep warm") && s.includes("complet")) return 7;
    if (s.includes("keep warm")) return 6;
    if (s.includes("complet") || s.includes("cooked") || s.includes("finish")) return 8;
    return 1;
  }

  _triggerPrimaryAction() {
    if (!this._hass) return;
    const code = this._currentStatusCode ?? 1;
    if (code === 3) {
      this._pressButton(this._config.pause_button);
    } else if (code === 4 || code === 5) {
      this._pressButton(this._config.resume_button);
    } else if (code >= 0) {
      this._pressButton(this._config.start_button);
    }
  }

  _formatMinutesToClock(mins) {
    const m = Math.max(0, parseInt(mins, 10) || 0);
    const hh = Math.floor(m / 60);
    const mm = m % 60;
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config || !this._els) return;

    const statusObj = hass.states[this._config.entity];
    const modeObj = this._config.mode_entity ? hass.states[this._config.mode_entity] : null;
    const targetTempObj = this._config.target_temp_entity ? hass.states[this._config.target_temp_entity] : null;
    const targetTimeObj = this._config.target_time_entity ? hass.states[this._config.target_time_entity] : null;
    const leftTimeObj = this._config.left_time_entity ? hass.states[this._config.left_time_entity] : null;
    const resLeftObj = this._config.reservation_left_entity ? hass.states[this._config.reservation_left_entity] : null;
    const turnPotObj = this._config.turn_pot_sensor ? hass.states[this._config.turn_pot_sensor] : null;
    const faultObj = this._config.fault_entity ? hass.states[this._config.fault_entity] : null;
    const turnCfgObj = this._config.turn_pot_config_entity ? hass.states[this._config.turn_pot_config_entity] : null;
    const warmCfgObj = this._config.auto_keep_warm_entity ? hass.states[this._config.auto_keep_warm_entity] : null;

    const sig = JSON.stringify([
      statusObj?.state,
      statusObj?.attributes?.["air_fryer.status"],
      statusObj?.attributes?.["air_fryer.fault"],
      modeObj?.state,
      targetTempObj?.state,
      targetTimeObj?.state,
      leftTimeObj?.state,
      resLeftObj?.state,
      turnPotObj?.state,
      turnPotObj?.attributes?.["air_fryer.turn_pot"],
      faultObj?.state,
      turnCfgObj?.state,
      warmCfgObj?.state,
    ]);
    if (sig === this._lastSig) return;
    this._lastSig = sig;

    this._els.title.textContent = this._config.name || "Air Fryer";

    // 1. Resolver código de estado MIoT (0..8)
    const code = this._resolveStatusCode(statusObj);
    this._currentStatusCode = code;

    const statusMap = {
      [-1]: "Indisponível",
      0: "Desligada",
      1: "Em Espera",
      2: "Agendada",
      3: "A Cozinhar",
      4: "Em Pausa",
      5: "Cesto Retirado",
      6: "Manter Quente",
      7: "Pronta!",
      8: "Pronta!",
    };

    const isOff = code <= 0;
    const isCooking = code === 3;
    const isPaused = code === 4 || code === 5;
    const isKeepWarm = code === 6;
    const isDone = code === 7 || code === 8;
    const isActiveSession = [2, 3, 4, 5, 6].includes(code);

    this._els.card.classList.toggle("is-off", isOff);
    this._els.card.classList.toggle("is-cooking", isCooking);
    this._els.card.classList.toggle("is-paused", isPaused);
    this._els.card.classList.toggle("is-keep-warm", isKeepWarm);
    this._els.card.classList.toggle("is-done", isDone);

    this._els.valStatus.textContent = statusMap[code] || "Em Espera";
    this._els.valStatus.classList.toggle("cooking", isCooking);
    this._els.valStatus.classList.toggle("done", isDone);

    // 2. Modo / Programa Atual
    const modeMeta = this._getModeMeta(modeObj?.state);
    this._els.iconMode.setAttribute("icon", modeMeta.icon);
    this._els.lblMode.textContent = modeMeta.label;
    this._els.oledMode.textContent = code === -1 ? "Offline" : modeMeta.label;

    this.shadowRoot.querySelectorAll(".mode-chip").forEach((chip) => {
      chip.classList.toggle("selected", chip.dataset.mode === modeMeta.key);
    });

    // 3. Temperatura Alvo
    const tempVal = parseInt(targetTempObj?.state, 10);
    const tempText = !isNaN(tempVal) ? `${tempVal} °C` : "—";
    this._els.valTemp.textContent = tempText;
    this._els.drawerTempVal.textContent = tempText;

    // 4. Tempo (Alvo vs Restante)
    const targetMins = parseInt(targetTimeObj?.state, 10);
    const leftMins = parseInt(leftTimeObj?.state, 10);
    const resMins = parseInt(resLeftObj?.state, 10);

    if (!isNaN(targetMins)) {
      this._els.drawerTimeVal.textContent = `${targetMins} min`;
    }

    let displayMins = !isNaN(targetMins) ? targetMins : 0;
    if (code === 2 && !isNaN(resMins) && resMins > 0) {
      this._els.lblTime.textContent = "Inicia em";
      this._els.valTime.textContent = `${resMins} min`;
      displayMins = resMins;
    } else if ([3, 4, 5].includes(code) && !isNaN(leftMins)) {
      this._els.lblTime.textContent = "Restante";
      this._els.valTime.textContent = `${leftMins} min`;
      displayMins = leftMins;
    } else {
      this._els.lblTime.textContent = "Tempo";
      this._els.valTime.textContent = !isNaN(targetMins) ? `${targetMins} min` : "—";
    }

    this._els.oledTime.textContent = isDone
      ? "FIM"
      : code === 0
      ? "OFF"
      : this._formatMinutesToClock(displayMins);

    // 5. Botão Dinâmico (Iniciar / Pausar / Retomar) + Cancelar
    if (isCooking) {
      this._els.iconAction.setAttribute("icon", "mdi:pause");
      this._els.lblAction.textContent = "Pausar";
      this._els.btnAction.classList.add("warm-active");
      this._els.btnAction.classList.remove("active", "disabled");
    } else if (isPaused) {
      this._els.iconAction.setAttribute("icon", "mdi:play-pause");
      this._els.lblAction.textContent = "Retomar";
      this._els.btnAction.classList.add("active");
      this._els.btnAction.classList.remove("warm-active", "disabled");
    } else {
      this._els.iconAction.setAttribute("icon", "mdi:play");
      this._els.lblAction.textContent = "Iniciar";
      this._els.btnAction.classList.remove("active", "warm-active");
      this._els.btnAction.classList.toggle("disabled", code === -1);
    }

    this._els.btnCancel.classList.toggle("disabled", !isActiveSession);

    // 6. Alertas (Virar Alimentos & Avarias NTC)
    const turnAttr = turnPotObj?.attributes?.["air_fryer.turn_pot"];
    const turnState = (turnPotObj?.state || "").toLowerCase();
    const needTurn =
      turnAttr === 2 ||
      (turnState.includes("need") && !turnState.includes("no need"));

    this._els.pillTurn.classList.toggle("visible", needTurn);
    this._els.card.classList.toggle("need-turn", needTurn);

    const faultCode = statusObj?.attributes?.["air_fryer.fault"];
    const faultState = (faultObj?.state || "").toLowerCase();
    const hasFault =
      (typeof faultCode === "number" && faultCode > 0) ||
      (faultState && !["no faults", "0", "unavailable", "unknown", "none"].includes(faultState));
    this._els.pillFault.classList.toggle("visible", Boolean(hasFault));

    // 7. Toggles Rápidos no Topo
    if (turnCfgObj) {
      this._els.btnToggleTurn.style.display = "inline-flex";
      this._els.btnToggleTurn.classList.toggle("active", turnCfgObj.state === "on");
    } else {
      this._els.btnToggleTurn.style.display = "none";
    }

    if (warmCfgObj) {
      this._els.btnToggleWarm.style.display = "inline-flex";
      this._els.btnToggleWarm.classList.toggle("active", warmCfgObj.state === "on");
    } else {
      this._els.btnToggleWarm.style.display = "none";
    }
  }
}

customElements.define("xiaomi-airfryer-card", XiaomiAirfryerCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "xiaomi-airfryer-card",
  name: "Xiaomi Air Fryer Card",
  description: "Card minimalista vetorial para Xiaomi Smart Air Fryer (MAF14)",
});