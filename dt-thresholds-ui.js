// DT Edu — Configurable Digital Twin Alert Thresholds Panel (Non-invasive Settings Addon)
(function(){
  async function initThresholdsCard() {
    const container = document.querySelector('.main-content') || document.body;
    if (!container || document.getElementById('dt-thresholds-card')) return;

    const current = typeof window.getDTThresholds === 'function'
      ? await window.getDTThresholds()
      : { tempMin:18, tempMax:28, lightMin:300, lightMax:850, noiseMax:60, humidityMin:30, humidityMax:70 };

    const card = document.createElement('div');
    card.id = 'dt-thresholds-card';
    card.style.cssText = 'background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:20px;margin:20px 0;box-shadow:0 4px 16px rgba(0,0,0,0.06);direction:rtl;';
    card.innerHTML = `
      <h3 style="margin:0 0 8px;color:#0a325c;font-size:17px;">⚙️ حدود التنبيهات البيئية للتوأم الرقمي (Digital Twin)</h3>
      <p style="margin:0 0 14px;color:#64748b;font-size:13px;">تُستخدم هذه الحدود القابلة للتعديل لإطلاق التنبيهات الذكية للمعلم داخل الفصل التفاعلي، ولا تُمثل معايير طبية ثابتة.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px;">
        <label style="font-size:13px;font-weight:600;">الحد الأدنى للحرارة (°C)<input id="th-tempMin" type="number" value="${current.tempMin}" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"></label>
        <label style="font-size:13px;font-weight:600;">الحد الأقصى للحرارة (°C)<input id="th-tempMax" type="number" value="${current.tempMax}" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"></label>
        <label style="font-size:13px;font-weight:600;">الحد الأدنى للإضاءة (lux)<input id="th-lightMin" type="number" value="${current.lightMin}" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"></label>
        <label style="font-size:13px;font-weight:600;">الحد الأقصى للإضاءة (lux)<input id="th-lightMax" type="number" value="${current.lightMax}" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"></label>
        <label style="font-size:13px;font-weight:600;">الحد الأقصى للضوضاء (dB)<input id="th-noiseMax" type="number" value="${current.noiseMax}" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"></label>
        <label style="font-size:13px;font-weight:600;">الحد الأقصى للرطوبة (%)<input id="th-humidityMax" type="number" value="${current.humidityMax}" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"></label>
      </div>
      <div style="margin-top:14px;display:flex;gap:10px;">
        <button id="dt-save-thresholds" style="background:#4a6cf7;color:#fff;border:none;padding:10px 20px;border-radius:9px;font-weight:700;cursor:pointer;">حفظ حدود التنبيهات</button>
        <button id="dt-reset-thresholds" style="background:#e2e8f0;color:#334155;border:none;padding:10px 16px;border-radius:9px;font-weight:600;cursor:pointer;">استعادة الافتراضي</button>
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
        humidityMax: Number(document.getElementById('th-humidityMax').value)
      };
      if (typeof window.saveDTThresholds === 'function') await window.saveDTThresholds(cfg);
      else localStorage.setItem('dt_alert_thresholds', JSON.stringify(cfg));
      if (window.showToast) window.showToast('success', 'تم حفظ حدود التنبيهات البيئية بنجاح!');
    });

    document.getElementById('dt-reset-thresholds').addEventListener('click', async () => {
      const def = window.DT_DEFAULT_THRESHOLDS || { tempMin:18, tempMax:28, lightMin:300, lightMax:850, noiseMax:60, humidityMax:70 };
      ['tempMin','tempMax','lightMin','lightMax','noiseMax','humidityMax'].forEach(k => {
        document.getElementById('th-' + k).value = def[k];
      });
      if (typeof window.saveDTThresholds === 'function') await window.saveDTThresholds(def);
      if (window.showToast) window.showToast('info', 'تمت استعادة الحدود الافتراضية.');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initThresholdsCard);
  else initThresholdsCard();
})();
