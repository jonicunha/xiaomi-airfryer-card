# 🍟 Xiaomi Air Fryer Card

Um card personalizado e minimalista para o **Home Assistant** (Lovelace), desenhado especificamente para a **Xiaomi Smart Air Fryer 4.5L (`xiaomi.fryer.maf14`)** via integração **Xiaomi Miot Auto**.

Combina uma ilustração vetorial em SVG fiel ao equipamento real com **ecrã OLED animado**, **efeitos térmicos dinâmicos**, **alertas visuais para virar os alimentos** e mini-painéis táteis integrados.

---

## ✨ Funcionalidades

* **Ilustração Vetorial Interativa (MAF14):**
  * **Ecrã OLED Vivo:** Exibe o tempo restante (`MM:SS`), `OFF` ou `FIM` e o programa ativo em Português, com anel de progresso animado durante a cozedura.
  * **Efeito Térmico Dinâmico:** Brilho laranja pulsante na fresta do cesto enquanto cozinha (`Cooking`), dourado suave em *Manter Quente* (`Keep Warm`) e ciano ao concluir.
  * **Toque Direto no Desenho:** Inicia, pausa ou retoma a confeção com um único toque.
* **Mini-Painéis Táteis Integrados:**
  * **Temperatura:** Toca na coluna da temperatura para abrir os controlos rápidos (`-10°`, `-5°`, `+5°`, `+10°` entre `40 °C` e `200 °C`).
  * **Tempo:** Toca na coluna do tempo para ajustar os minutos (`-5m`, `-1m`, `+1m`, `+5m`).
  * **Programas (Modos):** Abre uma grelha visual dentro do próprio card com os 11 programas ordenados e traduzidos (*Manual, Batatas, Frango, Bife, Peixe, Camarão, Legumes, Bolo, Descongelar, Fruta Seca, Iogurte*).
* **Alertas & Atalhos Rápidos:**
  * **Aviso de Virar Alimentos:** Pílula animada no topo direito + animação subtil de abanar o cesto quando a Air Fryer pede para agitar os alimentos.
  * **Botões de Topo:** Atalhos discretos para ativar/desativar o aviso automático de virar (`Turn Pot Config`) e o modo *Manter Quente* (`Auto Keep Warm`).

---

## 📦 Instalação

### Via HACS (Recomendado)
1. Abre o **HACS** no teu Home Assistant.
2. Clica nos **3 pontos** no canto superior direito e seleciona **Repositórios personalizados**.
3. Cola o URL deste repositório (`https://github.com/jonicunha/xiaomi-airfryer-card`) e escolhe a categoria **Dashboard**.
4. Procura por **Xiaomi Air Fryer Card** e clica em **Transferir**.
5. Recarrega a página do teu dashboard (`Ctrl + F5` ou *Reload* no Fully Kiosk Browser).

### Instalação Manual
1. Faz o download do ficheiro `xiaomi-airfryer-card.js`.
2. Copia-o para a pasta `/config/www/` do teu Home Assistant.
3. Vai a **Definições** ➔ **Painéis** ➔ **3 pontos** ➔ **Recursos** e adiciona `/local/xiaomi-airfryer-card.js` como **Módulo JavaScript**.

---

## ⚙️ Configuração

Adiciona um card manual no teu dashboard com a seguinte configuração YAML:

```yaml
type: custom:xiaomi-airfryer-card
name: Air Fryer
entity: sensor.xiaomi_maf14_920f_air_fryer
mode_entity: select.xiaomi_maf14_920f_mode
target_temp_entity: number.xiaomi_maf14_920f_target_temperature
target_time_entity: number.xiaomi_maf14_920f_target_time
left_time_entity: sensor.xiaomi_maf14_920f_left_time
reservation_left_entity: number.xiaomi_maf14_920f_reservation_left_time
turn_pot_sensor: sensor.xiaomi_maf14_920f_turn_pot
fault_entity: sensor.xiaomi_maf14_920f_device_fault
start_button: button.xiaomi_maf14_920f_start_cook
pause_button: button.xiaomi_maf14_920f_pause
resume_button: button.xiaomi_maf14_920f_resume_cook
cancel_button: button.xiaomi_maf14_920f_cancel_cooking
turn_pot_config_entity: switch.xiaomi_maf14_920f_turn_pot_config
auto_keep_warm_entity: switch.xiaomi_maf14_920f_auto_keep_warm
```

### Opções Disponíveis

| Opção | Tipo | Obrigatório | Descrição |
| :--- | :--- | :---: | :--- |
| `entity` | `string` | **Sim** | Sensor principal de estado da Air Fryer (`sensor.*_air_fryer`). |
| `name` | `string` | Não | Título exibido no topo esquerdo do card (por defeito: `Air Fryer`). |
| `mode_entity` | `string` | Não | Entidade `select` dos programas/modos de confeção. |
| `target_temp_entity` | `string` | Não | Entidade `number` da temperatura alvo (`40 °C` a `200 °C`). |
| `target_time_entity` | `string` | Não | Entidade `number` do tempo alvo configurado (em minutos). |
| `left_time_entity` | `string` | Não | Sensor `sensor` com os minutos restantes durante a confeção. |
| `reservation_left_entity` | `string` | Não | Entidade `number` com o tempo restante para início agendado. |
| `turn_pot_sensor` | `string` | Não | Sensor que indica quando é necessário virar/agitar os alimentos. |
| `fault_entity` | `string` | Não | Sensor de diagnóstico de avarias do equipamento. |
| `start_button` | `string` | Não | Botão `button` para iniciar a confeção. |
| `pause_button` | `string` | Não | Botão `button` para pausar a confeção. |
| `resume_button` | `string` | Não | Botão `button` para retomar a confeção. |
| `cancel_button` | `string` | Não | Botão `button` para cancelar/parar a confeção. |
| `turn_pot_config_entity` | `string` | Não | Switch para ativar/desativar os avisos de virar alimentos. |
| `auto_keep_warm_entity` | `string` | Não | Switch para ativar/desativar a função *Manter Quente* automática. |

---

## 📸 Pré-visualização

![Xiaomi Air Fryer Card](screenshot.png)
