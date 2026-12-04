// DT Edu — 11-Question Student Educational & Sensory Preferences Survey
(function(){
  const QUESTIONS = [
    { id:'q1', type:'radio', text:'1. ما الطريقة التي تفضل أن تتعلم بها موضوعًا جديدًا؟',
      options:['مشاهدة صور ورسومات توضيحية','الاستماع إلى شرح المعلم','مشاهدة فيديو تعليمي','تنفيذ تجربة أو نشاط عملي','الجمع بين أكثر من طريقة'] },
    { id:'q2', type:'radio', text:'2. هل تفضل أن يكون الشرح مصحوبًا بأمثلة وصور؟',
      options:['دائمًا','أحيانًا','لا أحتاج ذلك غالبًا'] },
    { id:'q3', type:'radio', text:'3. ما المدة التي تفضل أن يستمر فيها الشرح قبل الانتقال إلى نشاط آخر؟',
      options:['أقل من 10 دقائق','من 10 إلى 20 دقيقة','أكثر من 20 دقيقة','تختلف حسب الموضوع'] },
    { id:'q4', type:'radio', text:'4. ما نوع الأنشطة التي تساعدك على فهم المعلومات؟',
      options:['حل الأسئلة والتدريبات','الأنشطة العملية','المناقشة والحوار','الألعاب التعليمية','مشاهدة الشرح والأمثلة'] },
    { id:'q5', type:'radio', text:'5. هل تفضل العمل بمفردك أم مع مجموعة؟',
      options:['بمفردي','مع زميل واحد','ضمن مجموعة','حسب طبيعة النشاط'] },
    { id:'q6', type:'radio', text:'6. ما أكثر ما يساعدك على التركيز أثناء التعلم؟',
      options:['الهدوء','الشرح المنظم','الأنشطة التفاعلية','فترات راحة قصيرة','وجود أمثلة وتطبيقات'] },
    { id:'q7', type:'radio', text:'7. هل تؤثر الأصوات المحيطة على تركيزك؟',
      options:['نعم، بشكل واضح','أحيانًا','لا، غالبًا'] },
    { id:'q8', type:'radio', text:'8. كيف تفضل الإضاءة داخل الفصل؟',
      options:['إضاءة قوية','إضاءة متوسطة','إضاءة هادئة','لا توجد لدي تفضيلات محددة'] },
    { id:'q9', type:'radio', text:'9. هل تؤثر درجة الحرارة أو التهوية على راحتك أثناء الدراسة؟',
      options:['نعم','أحيانًا','لا','لا أعرف'] },
    { id:'q10', type:'radio', text:'10. عندما تواجه صعوبة في فهم درس، ما الذي تفضله؟',
      options:['إعادة الشرح بطريقة مختلفة','أمثلة إضافية','فيديو أو رسم توضيحي','مساعدة مباشرة من المعلم','نشاط عملي'] },
    { id:'q11', type:'checkbox', text:'11. هل توجد ظروف داخل الفصل تجعل التركيز أو التعلم أكثر صعوبة بالنسبة لك؟ (يمكن اختيار أكثر من إجابة)',
      options:['الأصوات المرتفعة','الإضاءة','درجة الحرارة','كثرة الحركة والمشتتات','لا توجد مشكلة محددة'] }
  ];

  function getStudentIdentity() {
    try {
      const u = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const name = u.name || u.username || 'طالب';
      const key = u.studentKey || (u.id ? ('student' + u.id) : ('student_' + name.replace(/\s+/g,'_')));
      return { key, name };
    } catch (e) {
      return { key: 'student1', name: 'أحمد محمد' };
    }
  }

  function injectStyles() {
    if (document.getElementById('dt-survey-styles')) return;
    const st = document.createElement('style');
    st.id = 'dt-survey-styles';
    st.textContent = `
      .dt-survey-fab {
        position: fixed; bottom: 22px; left: 22px; z-index: 1500;
        background: linear-gradient(135deg, #4a6cf7, #6c5ce7); color: #fff;
        border: none; padding: 11px 18px; border-radius: 28px; cursor: pointer;
        font-weight: 700; font-size: 13px; box-shadow: 0 8px 22px rgba(74,108,247,0.38);
        display: flex; align-items: center; gap: 8px; font-family: inherit;
      }
      .dt-survey-fab:hover { transform: translateY(-2px); filter: brightness(1.06); }
      .dt-survey-overlay {
        position: fixed; inset: 0; background: rgba(15,23,42,0.72); backdrop-filter: blur(6px);
        z-index: 2500; display: none; align-items: center; justify-content: center; padding: 16px;
      }
      .dt-survey-overlay.open { display: flex; }
      .dt-survey-modal {
        background: #ffffff; color: #1e293b; width: 680px; max-width: 96vw; max-height: 90vh;
        border-radius: 18px; overflow: hidden; display: flex; flex-direction: column;
        box-shadow: 0 24px 60px rgba(0,0,0,0.35); direction: rtl; font-family: 'Segoe UI', Tahoma, sans-serif;
      }
      .dt-survey-header {
        background: linear-gradient(135deg, #0a325c, #4a6cf7); color: #fff;
        padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;
      }
      .dt-survey-header h2 { margin: 0; font-size: 18px; }
      .dt-survey-header p { margin: 4px 0 0; font-size: 12px; opacity: 0.9; }
      .dt-survey-close { background: rgba(255,255,255,0.18); border: none; color: #fff; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-size: 18px; }
      .dt-survey-body { padding: 18px 22px; overflow-y: auto; flex: 1; }
      .dt-q-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 12px; }
      .dt-q-title { font-weight: 700; font-size: 14px; margin-bottom: 10px; color: #0f172a; }
      .dt-opt-list { display: flex; flex-direction: column; gap: 7px; }
      .dt-opt-label { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; padding: 6px 10px; border-radius: 8px; transition: background 0.15s; }
      .dt-opt-label:hover { background: #e0e7ff; }
      .dt-other-input { width: 100%; margin-top: 8px; padding: 8px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box; }
      .dt-survey-footer { padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc; gap: 10px; }
      .dt-survey-note { font-size: 11.5px; color: #64748b; }
      .dt-survey-submit { background: #00b894; color: #fff; border: none; padding: 10px 22px; border-radius: 10px; font-weight: 700; cursor: pointer; font-size: 14px; }
      .dt-survey-submit:hover { background: #009e7f; }
      body.dark-mode .dt-survey-modal { background: #1e293b; color: #f1f5f9; border: 1px solid #334155; }
      body.dark-mode .dt-q-card { background: #0f172a; border-color: #334155; }
      body.dark-mode .dt-q-title { color: #f8fafc; }
      body.dark-mode .dt-opt-label:hover { background: rgba(74,108,247,0.22); }
      body.dark-mode .dt-other-input { background: #1e293b; color: #f8fafc; border-color: #475569; }
      body.dark-mode .dt-survey-footer { background: #0f172a; border-top-color: #334155; }
      body.dark-mode .dt-survey-note { color: #94a3b8; }
    `;
    document.head.appendChild(st);
  }

  function buildModal(existingAnswers) {
    let overlay = document.getElementById('dt-survey-overlay');
    if (overlay) overlay.remove();

    overlay = document.createElement('div');
    overlay.id = 'dt-survey-overlay';
    overlay.className = 'dt-survey-overlay';

    let questionsHtml = '';
    QUESTIONS.forEach(q => {
      let optsHtml = q.options.map(opt => {
        const checked = q.type === 'radio'
          ? (existingAnswers && existingAnswers[q.id] === opt ? 'checked' : '')
          : (existingAnswers && Array.isArray(existingAnswers[q.id]) && existingAnswers[q.id].includes(opt) ? 'checked' : '');
        return `<label class="dt-opt-label"><input type="${q.type}" name="${q.id}" value="${opt}" ${checked}/> <span>${opt}</span></label>`;
      }).join('');
      if (q.id === 'q11') {
        const otherVal = (existingAnswers && existingAnswers.q11Other) ? existingAnswers.q11Other : '';
        optsHtml += `<input type="text" id="dt-q11-other" class="dt-other-input" placeholder="أخرى (اختياري): اكتب أي ظروف أخرى تؤثر على تركيزك..." value="${otherVal.replace(/"/g,'&quot;')}" />`;
      }
      questionsHtml += `<div class="dt-q-card"><div class="dt-q-title">${q.text}</div><div class="dt-opt-list">${optsHtml}</div></div>`;
    });

    overlay.innerHTML = `
      <div class="dt-survey-modal">
        <div class="dt-survey-header">
          <div>
            <h2>📋 استبيان التفضيلات التعليمية والحسية (11 سؤالًا)</h2>
            <p>إجاباتك تساعد المعلم على تنويع أساليب الشرح وتهيئة بيئة فصل مريحة لك — ويمكنك تحديثها في أي وقت.</p>
          </div>
          <button class="dt-survey-close" id="dt-survey-close" title="إغلاق">&times;</button>
        </div>
        <form id="dt-survey-form" class="dt-survey-body">${questionsHtml}</form>
        <div class="dt-survey-footer">
          <span class="dt-survey-note">تُستخدم الإجابات لأغراض إرشادية تعليمية فقط ولا تمثل تقييمًا طبيًا.</span>
          <button type="button" id="dt-survey-submit" class="dt-survey-submit">حفظ وتحليل التفضيلات</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('dt-survey-close').addEventListener('click', () => overlay.classList.remove('open'));
    document.getElementById('dt-survey-submit').addEventListener('click', async () => {
      const form = document.getElementById('dt-survey-form');
      const answers = { q11: [], q11Other: (document.getElementById('dt-q11-other')?.value || '').trim() };
      let unanswered = 0;
      QUESTIONS.forEach(q => {
        if (q.type === 'radio') {
          const sel = form.querySelector(`input[name="${q.id}"]:checked`);
          if (sel) answers[q.id] = sel.value;
          else unanswered++;
        } else {
          const sels = Array.from(form.querySelectorAll(`input[name="${q.id}"]:checked`)).map(el => el.value);
          answers[q.id] = sels;
        }
      });
      if (unanswered > 0) {
        if (window.showToast) window.showToast('error', 'يرجى الإجابة على جميع الأسئلة من 1 إلى 10 قبل الحفظ.');
        return;
      }

      const ident = getStudentIdentity();
      const analysis = typeof window.analyzeStudentSurvey === 'function'
        ? window.analyzeStudentSurvey(answers)
        : { summary: answers.q1, sensoryNeeds: [], envTriggers: [], teacherTips: [], suggestedActivities: [] };

      const record = {
        studentKey: ident.key,
        studentName: ident.name,
        answers,
        analysis,
        updatedAt: new Date().toISOString(),
        source: 'student_submitted'
      };

      try {
        localStorage.setItem('dt_student_survey_' + ident.key, JSON.stringify(record));
        localStorage.setItem('dt_survey_completed_' + ident.key, 'true');
      } catch(e){}
      try { if (window.db && window.db.studentSurveys) await window.db.studentSurveys.put(record); } catch(e){}

      overlay.classList.remove('open');
      if (window.showToast) window.showToast('success', 'تم حفظ استبيانك وتحديث ملفك التعليمي بنجاح!');
    });

    return overlay;
  }

  async function initStudentSurvey() {
    injectStyles();
    const ident = getStudentIdentity();
    let existing = null;
    try {
      const raw = localStorage.getItem('dt_student_survey_' + ident.key);
      if (raw) existing = JSON.parse(raw);
    } catch(e){}
    if (!existing && window.db && window.db.studentSurveys) {
      try { existing = await window.db.studentSurveys.get(ident.key); } catch(e){}
    }

    // Add persistent floating button to open/update survey anytime
    if (!document.getElementById('dt-survey-fab')) {
      const btn = document.createElement('button');
      btn.id = 'dt-survey-fab';
      btn.className = 'dt-survey-fab';
      btn.innerHTML = '<span>📋</span><span>تحديث استبيان التفضيلات</span>';
      btn.addEventListener('click', () => {
        let latest = existing;
        try {
          const freshRaw = localStorage.getItem('dt_student_survey_' + ident.key);
          if (freshRaw) latest = JSON.parse(freshRaw);
        } catch (e) {}
        const ov = buildModal(latest ? latest.answers : null);
        ov.classList.add('open');
      });
      document.body.appendChild(btn);
    }

    // Auto-open on first login if student hasn't submitted yet
    const alreadyCompleted = localStorage.getItem('dt_survey_completed_' + ident.key) === 'true' || (existing && existing.source === 'student_submitted');
    if (!alreadyCompleted) {
      setTimeout(() => {
        const ov = buildModal(existing ? existing.answers : null);
        ov.classList.add('open');
      }, 1200);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initStudentSurvey);
  else initStudentSurvey();
})();
