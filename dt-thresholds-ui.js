// DT Edu — Configurable Digital Twin Alert Thresholds Panel (Non-invasive Settings Addon)
(function(){
  function injectThresholdStyles() {
    if (document.getElementById('dt-thresholds-styles')) return;
    const st = document.createElement('style');
    st.id = 'dt-thresholds-styles';
    st.textContent = `
      #dt-thresholds-card {
        background: #ffffff; color: #1e293b; border: 1px solid #e2e8f0;
        border-radius: 14px; padding: 20px; margin: 20px 0;
        box-shadow: 0 4px 16px rgba(0,0,0,0.06); direction: rtl;
      }
      #dt-thresholds-card h3 { margin: 0 0 8px; color: #0a325c; font-size: 17px; }
      #dt-thresholds-card p { margin: 0 0 14px; color: #64748b; font-size: 13px; }
      #dt-thresholds-card .dt-th-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; }
      #dt-thresholds-card label { font-size: 13px; font-weight: 600; display: block; }
      #dt-thresholds-card input {
        width: 100%; padding: 8px; margin-top: 4px; border: 1px solid #cbd5e1;
        border-radius: 8px; background: #fff; color: #0f172a; box-sizing: border-box;
      }
      #dt-thresholds-card .dt-th-actions { margin-top: 14px; display: flex; gap: 10px; flex-wrap: wrap; }
      #dt-save-thresholds { background: #4a6cf7; color: #fff; border: none; padding: 10px 20px; border-radius: 9px; font-weight: 700; cursor: pointer; }
      #dt-reset-thresholds { background: #e2e8f0; color: #334155; border: none; padding: 10px 16px; border-radius: 9px; font-weight: 600; cursor: pointer; }
      body.dark-mode #dt-thresholds-card { background: #1e293b; color: #f1f5f9; border-color: #334155; }
      body.dark-mode #dt-thresholds-card h3 { color: #93c5fd; }
      body.dark-mode #dt-thresholds-card p { color: #94a3b8; }
      body.dark-mode #dt-thresholds-card input { background: #0f172a; color: #f8fafc; border-color: #475569; }
      body.dark-mode #dt-reset-thresholds { background: #334155; color: #f1f5f9; }
    `;
    document.head.appendChild(st);
  }

  async function initThresholdsCard() {
    const container = document.querySelector('.main-content') || document.body;
    if (!container || document.getElementById('dt-thresholds-card')) return;
    injectThresholdStyles();

    const defaults = window.DT_DEFAULT_THRESHOLDS || {
      tempMin: 18, tempMax: 28, lightMin: 300, lightMax: 850,
      noiseMax: 60, humidityMin: 30, humidityMax: 70
    };
    const current = Object.assign({}, defaults,
      typeof window.getDTThresholds === 'function' ? await window.getDTThresholds() : {}
    );

    const card = document.createElement('div');
    card.id = 'dt-thresholds-card';
    card.innerHTML = `
      <h3>⚙️ حدود التنبيهات البيئية للتوأم الرقمي (Digital Twin)</h3>
      <p>تُستخدم هذه الحدود القابلة للتعديل لإطلاق التنبيهات الذكية للمعلم داخل الفصل التفاعلي، ولا تُمثل معايير طبية ثابتة.</p>
      <div class="dt-th-grid">
        <label>الحد الأدنى للحرارة (°C)<input id="th-tempMin" type="number" step="0.5" value="${current.tempMin}"></label>
        <label>الحد الأقصى للحرارة (°C)<input id="th-tempMax" type="number" step="0.5" value="${current.tempMax}"></label>
        <label>الحد الأدنى للإضاءة (lux)<input id="th-lightMin" type="number" step="10" value="${current.lightMin}"></label>
        <label>الحد الأقصى للإضاءة (lux)<input id="th-lightMax" type="number" step="10" value="${current.lightMax}"></label>
        <label>الحد الأقصى للضوضاء (dB)<input id="th-noiseMax" type="number" step="1" value="${current.noiseMax}"></label>
        <label>الحد الأدنى للرطوبة (%)<input id="th-humidityMin" type="number" step="1" value="${current.humidityMin}"></label>
        <label>الحد الأقصى للرطوبة (%)<input id="th-humidityMax" type="number" step="1" value="${current.humidityMax}"></label>
      </div>
      <div class="dt-th-actions">
        <button id="dt-save-thresholds" type="button">حفظ حدود التنبيهات</button>
        <button id="dt-reset-thresholds" type="button">استعادة الافتراضي</button>
      </div>
    `;
    container.appendChild(card);

    document.getElementById('dt-save-thresholds').addEventListener('click', async () => {
      const cfg = {
        tempMin: Number(document.getElementById('th-tempMin').value),
        tempMax: Number(document.getElementById('th-tempMax').value),
        lightMin: Number(document.getElementById('th-lightMin').value),
        lightMax: Number(document.getElementById('th-lightMax').value),
        noiseMax: Number(document.getElementById('th-noiseMax').value),
        humidityMin: Number(document.getElementById('th-humidityMin').value),
        humidityMax: Number(document.getElementById('th-humidityMax').value)
      };
      if (Object.values(cfg).some(v => !Number.isFinite(v))) {
        if (window.showToast) window.showToast('error', 'يرجى إدخال قيم رقمية صالحة في جميع الحقول.');
        return;
      }
      if (cfg.tempMin >= cfg.tempMax || cfg.lightMin >= cfg.lightMax || cfg.humidityMin >= cfg.humidityMax) {
        if (window.showToast) window.showToast('error', 'يجب أن يكون الحد الأدنى أصغر من الحد الأقصى للحرارة والإضاءة والرطوبة.');
        return;
      }
      if (typeof window.saveDTThresholds === 'function') await window.saveDTThresholds(cfg);
      else localStorage.setItem('dt_alert_thresholds', JSON.stringify(cfg));
      if (window.showToast) window.showToast('success', 'تم حفظ حدود التنبيهات البيئية بنجاح!');
    });

    document.getElementById('dt-reset-thresholds').addEventListener('click', async () => {
      ['tempMin','tempMax','lightMin','lightMax','noiseMax','humidityMin','humidityMax'].forEach(k => {
        document.getElementById('th-' + k).value = defaults[k];
      });
      if (typeof window.saveDTThresholds === 'function') await window.saveDTThresholds(defaults);
      else localStorage.setItem('dt_alert_thresholds', JSON.stringify(defaults));
      if (window.showToast) window.showToast('info', 'تمت استعادة الحدود الافتراضية.');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initThresholdsCard);
  else initThresholdsCard();
})();
