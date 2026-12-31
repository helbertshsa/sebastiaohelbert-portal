import{s as h}from"./index-CWbOWC7y.js";const a={V:{V:1,mV:.001,kV:1e3},I:{A:1,mA:.001,kA:1e3},R:{Ω:1,kΩ:1e3,MΩ:1e6},P:{W:1,kW:1e3,mW:.001}};function u(t,i){if(!Number.isFinite(t))return"—";const s=Math.abs(t);return s===0?`0 ${i}`:s>=1e6?`${(t/1e6).toFixed(3)} M${i}`:s>=1e3?`${(t/1e3).toFixed(3)} k${i}`:s<.01?`${(t*1e3).toFixed(3)} m${i}`:`${t.toFixed(3)} ${i}`}function f({V:t,I:i,R:s,P:n}){if([t!==null?"V":null,i!==null?"I":null,s!==null?"R":null,n!==null?"P":null].filter(Boolean).length!==2)throw new Error("Preencha exatamente 2 grandezas para calcular as outras 2.");let o=t,l=i,e=s,r=n;if(o!==null&&l!==null){if(l===0)throw new Error("A corrente (I) não pode ser zero para calcular R.");e=o/l,r=o*l}else if(o!==null&&e!==null){if(e<=0)throw new Error("A resistência (R) deve ser maior que zero.");l=o/e,r=o*o/e}else if(o!==null&&r!==null){if(o===0)throw new Error("A tensão (V) não pode ser zero.");if(l=r/o,l===0)throw new Error("A potência não pode ser zero ao calcular R.");e=o*o/r}else if(l!==null&&e!==null){if(e<0)throw new Error("A resistência (R) não pode ser negativa.");o=l*e,r=l*l*e}else if(l!==null&&r!==null){if(l===0)throw new Error("A corrente (I) não pode ser zero.");o=r/l,e=r/(l*l)}else if(e!==null&&r!==null){if(e<=0||r<0)throw new Error("Resistência deve ser > 0 e Potência >= 0.");o=Math.sqrt(r*e),l=Math.sqrt(r/e)}return{V:o,I:l,R:e,P:r}}function y(t){t.innerHTML=`
    <div class="card">
      <div class="section-header">
        <div>
          <h3>⚡ Calculadora de Lei de Ohm e Potência</h3>
          <p class="section-subtitle">Preencha <strong>exatamente 2 campos</strong> abaixo e clique em Calcular.</p>
        </div>
        <button id="ohm-clear-btn" class="btn btn-ghost btn-sm" type="button">Limpar</button>
      </div>

      <form id="ohm-form" novalidate>
        <div class="form-grid">
          <div class="field">
            <label for="ohm-v">Tensão (V)</label>
            <div style="display:flex; gap:8px;">
              <input id="ohm-v" class="input" type="number" step="any" placeholder="Ex: 220" />
              <select id="ohm-v-unit" class="select" style="max-width:84px;">
                <option value="V" selected>V</option>
                <option value="mV">mV</option>
                <option value="kV">kV</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="ohm-i">Corrente (I)</label>
            <div style="display:flex; gap:8px;">
              <input id="ohm-i" class="input" type="number" step="any" placeholder="Ex: 25" />
              <select id="ohm-i-unit" class="select" style="max-width:84px;">
                <option value="A" selected>A</option>
                <option value="mA">mA</option>
                <option value="kA">kA</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="ohm-r">Resistência (R)</label>
            <div style="display:flex; gap:8px;">
              <input id="ohm-r" class="input" type="number" step="any" placeholder="Ex: 8.8" />
              <select id="ohm-r-unit" class="select" style="max-width:84px;">
                <option value="Ω" selected>Ω</option>
                <option value="kΩ">kΩ</option>
                <option value="MΩ">MΩ</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="ohm-p">Potência (P)</label>
            <div style="display:flex; gap:8px;">
              <input id="ohm-p" class="input" type="number" step="any" placeholder="Ex: 5500" />
              <select id="ohm-p-unit" class="select" style="max-width:84px;">
                <option value="W" selected>W</option>
                <option value="kW">kW</option>
                <option value="mW">mW</option>
              </select>
            </div>
          </div>
        </div>

        <div style="margin-top:16px; display:flex; flex-wrap:wrap; gap:10px;">
          <button type="submit" class="btn btn-primary">Calcular Grandezas</button>
          <button type="button" id="ohm-example-btn" class="btn btn-secondary">Exemplo Chuveiro 220V / 5500W</button>
        </div>
      </form>

      <div id="ohm-results" class="calc-results-grid hidden" aria-live="polite"></div>
    </div>
  `;const i=t.querySelector("#ohm-form"),s=t.querySelector("#ohm-results"),n=t.querySelector("#ohm-clear-btn"),p=t.querySelector("#ohm-example-btn"),o=(e,r,c)=>{const d=t.querySelector(`#${e}`).value.trim();if(d==="")return null;const m=Number(d);if(!Number.isFinite(m))throw new Error("Insira apenas números válidos.");const v=c[t.querySelector(`#${r}`).value]||1;return m*v},l=e=>{s.classList.remove("hidden"),s.innerHTML=`
      <div class="metric-box">
        <span>Tensão (V)</span>
        <strong>${u(e.V,"V")}</strong>
      </div>
      <div class="metric-box">
        <span>Corrente (I)</span>
        <strong>${u(e.I,"A")}</strong>
      </div>
      <div class="metric-box">
        <span>Resistência (R)</span>
        <strong>${u(e.R,"Ω")}</strong>
      </div>
      <div class="metric-box">
        <span>Potência (P)</span>
        <strong>${u(e.P,"W")}</strong>
      </div>
    `};i.addEventListener("submit",e=>{e.preventDefault();try{const r={V:o("ohm-v","ohm-v-unit",a.V),I:o("ohm-i","ohm-i-unit",a.I),R:o("ohm-r","ohm-r-unit",a.R),P:o("ohm-p","ohm-p-unit",a.P)},c=f(r);l(c),h("Cálculo concluído!","success",2200)}catch(r){h(r.message,"warning")}}),n.addEventListener("click",()=>{["ohm-v","ohm-i","ohm-r","ohm-p"].forEach(e=>{t.querySelector(`#${e}`).value=""}),s.classList.add("hidden"),s.innerHTML=""}),p.addEventListener("click",()=>{t.querySelector("#ohm-v").value="220",t.querySelector("#ohm-v-unit").value="V",t.querySelector("#ohm-i").value="",t.querySelector("#ohm-r").value="",t.querySelector("#ohm-p").value="5500",t.querySelector("#ohm-p-unit").value="W",i.requestSubmit()})}export{y as renderTool};
