// Dexie Unified Database Management — DT Edu Digital Twin (v8)
(function(){
  if (!window.Dexie) {
    console.error('Dexie.js not loaded. Please include Dexie before db.js');
    return;
  }

  const db = new Dexie('SchoolDB');

  // Keep v7 schema for smooth upgrade
  db.version(7).stores({
    users: '++id, name, email, type, class, status, registrationDate, avatar, password',
    logs: '++id, userId, action, details, timestamp',
    statistics: 'id, value',
    fees: '++id, studentName, amount, description, dueDate',
    payments: '++id, studentName, amountPaid, datePaid, parentName',
    homework: '++id, childId, title, subject, desc, teacher, assigned, due, submitted, grade, feedback',
    homeworkStats: 'childId, pending, submitted, overdue, completion',
    calendarMarks: '++id, childId, day',
    calendarUpcoming: '++id, childId, type, title, time, desc',
    attendanceStats: 'childId, rate, presentDays, absentDays, lateDays',
    attendanceRecords: '++id, childId, date, checkIn, checkOut, status, dayAr, dayEn, noteAr, noteEn',
    gradesGpa: 'childName, gpa',
    gradesSubjects: '++id, childName, key, total, exam, homework, participation',
    reportSummary: 'childName, overall, rank, attendance, behavior',
    reportSubjects: '++id, childName, key, exam, mid, final, total',
    reportSkills: 'childName, math, language, critical, teamwork, creativity',
    reportAchievements: '++id, childName, icon, titleAr, titleEn, descAr, descEn',
    onlineClasses: '++id, title, subject, date, startTime, endTime, teacherName, status',
    'admin-schedule': 'classId, updatedAt',
    classroomMessages: '++id, classId, sender, text, time, timestamp',
    notifications: '++id, title, message, type, timestamp, status'
  });

  // v8: Digital Twin tables (studentSurveys, sensorLogs, alertThresholds)
  db.version(8).stores({
    users: '++id, name, email, type, class, status, registrationDate, avatar, password',
    logs: '++id, userId, action, details, timestamp',
    statistics: 'id, value',
    fees: '++id, studentName, amount, description, dueDate',
    payments: '++id, studentName, amountPaid, datePaid, parentName',
    homework: '++id, childId, title, subject, desc, teacher, assigned, due, submitted, grade, feedback',
    homeworkStats: 'childId, pending, submitted, overdue, completion',
    calendarMarks: '++id, childId, day',
    calendarUpcoming: '++id, childId, type, title, time, desc',
    attendanceStats: 'childId, rate, presentDays, absentDays, lateDays',
    attendanceRecords: '++id, childId, date, checkIn, checkOut, status, dayAr, dayEn, noteAr, noteEn',
    gradesGpa: 'childName, gpa',
    gradesSubjects: '++id, childName, key, total, exam, homework, participation',
    reportSummary: 'childName, overall, rank, attendance, behavior',
    reportSubjects: '++id, childName, key, exam, mid, final, total',
    reportSkills: 'childName, math, language, critical, teamwork, creativity',
    reportAchievements: '++id, childName, icon, titleAr, titleEn, descAr, descEn',
    onlineClasses: '++id, title, subject, date, startTime, endTime, teacherName, status',
    'admin-schedule': 'classId, updatedAt',
    classroomMessages: '++id, classId, sender, text, time, timestamp',
    notifications: '++id, title, message, type, timestamp, status',
    studentSurveys: 'studentKey, studentName, updatedAt',
    sensorLogs: '++id, timestamp, temperature, humidity, light, noise, buzzer, connected, alertTriggered',
    alertThresholds: 'id'
  });

  window.db = db;

  // --- Default Alert Thresholds (Editable from System Settings) ---
  window.DT_DEFAULT_THRESHOLDS = {
    id: 'default',
    tempMin: 18,
    tempMax: 28,
    lightMin: 300,
    lightMax: 850,
    noiseMax: 60,
    humidityMin: 30,
    humidityMax: 70
  };

  window.getDTThresholds = async function() {
    try {
      const saved = localStorage.getItem('dt_alert_thresholds');
      if (saved) return Object.assign({}, window.DT_DEFAULT_THRESHOLDS, JSON.parse(saved));
      const row = await db.alertThresholds.get('default');
      if (row) return Object.assign({}, window.DT_DEFAULT_THRESHOLDS, row);
    } catch (e) {}
    return Object.assign({}, window.DT_DEFAULT_THRESHOLDS);
  };

  window.saveDTThresholds = async function(cfg) {
    const merged = Object.assign({}, window.DT_DEFAULT_THRESHOLDS, cfg, { id: 'default', updatedAt: new Date().toISOString() });
    try { localStorage.setItem('dt_alert_thresholds', JSON.stringify(merged)); } catch (e) {}
    try { await db.alertThresholds.put(merged); } catch (e) {}
    return merged;
  };

  // --- 20 Classroom Students Directory (Synced to SchoolDB.users & Digital Twin) ---
  window.DT_20_STUDENTS = [
    { key: 'student1',  name: 'أحمد محمد',         email: 'student1@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student2',  name: 'سما سالم',          email: 'student2@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student3',  name: 'حسين يحي',          email: 'student3@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student4',  name: 'ألاء السيد',        email: 'student4@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student5',  name: 'احمد نيمو',         email: 'student5@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student6',  name: 'ملك',               email: 'student6@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student7',  name: 'مهند تامر',         email: 'student7@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student8',  name: 'حبيبة طلال',        email: 'student8@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student9',  name: 'يوسف صياد',         email: 'student9@dtedu.edu',  class: 'الصف الأول - أ' },
    { key: 'student10', name: 'عمر خالد',          email: 'student10@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student11', name: 'مريم حسن',          email: 'student11@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student12', name: 'يوسف إبراهيم',      email: 'student12@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student13', name: 'نور الهدى طارق',    email: 'student13@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student14', name: 'كريم محمود',        email: 'student14@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student15', name: 'جنى أحمد',          email: 'student15@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student16', name: 'زياد مصطفى',        email: 'student16@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student17', name: 'سلمى عبد الرحمن',   email: 'student17@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student18', name: 'أدهم سامي',         email: 'student18@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student19', name: 'حبيبة علاء',        email: 'student19@dtedu.edu', class: 'الصف الأول - أ' },
    { key: 'student20', name: 'آدم شريف',          email: 'student20@dtedu.edu', class: 'الصف الأول - أ' }
  ];

  // Deterministic, non-diagnostic AI analyzer for the 11-question student survey
  window.analyzeStudentSurvey = function(answers) {
    const prefs = [];
    const sensory = [];
    const envTriggers = [];
    const teacherTips = [];
    const activities = [];

    if (answers.q1) prefs.push('طريقة التعلم المفضلة: ' + answers.q1);
    if (answers.q2 && answers.q2 !== 'لا أحتاج ذلك غالبًا') prefs.push('دعم الشرح بالأمثلة والصور: ' + answers.q2);
    if (answers.q3) prefs.push('مدة الشرح المفضلة قبل النشاط: ' + answers.q3);
    if (answers.q4) activities.push(answers.q4);
    if (answers.q5) prefs.push('نمط العمل المفضل: ' + answers.q5);
    if (answers.q6) prefs.push('عامل التركيز الأهم: ' + answers.q6);
    if (answers.q10) activities.push('عند صعوبة الدرس: ' + answers.q10);

    // Sensory & environmental preferences (strictly advisory, non-medical)
    if (answers.q7 === 'نعم، بشكل واضح') {
      sensory.push('تأثر واضح بالأصوات المحيطة أثناء التركيز');
      envTriggers.push('noise');
      teacherTips.push('توفير بيئة هادئة قدر الإمكان أثناء الأنشطة الفردية، أو تقليل الضوضاء غير الضرورية.');
    } else if (answers.q7 === 'أحيانًا') {
      sensory.push('تأثر جزئي بالأصوات المحيطة أحيانًا');
    }

    if (answers.q8 === 'إضاءة هادئة') {
      sensory.push('تفضيل الإضاءة الهادئة وتجنب الإضاءة القوية المباشرة');
      envTriggers.push('light_high');
      teacherTips.push('مراعاة موضع المقعد بعيدًا عن الوهج المباشر أو تعديل الإضاءة عند الحاجة.');
    } else if (answers.q8 === 'إضاءة قوية') {
      sensory.push('تفضيل الإضاءة القوية والواضحة');
      envTriggers.push('light_low');
      teacherTips.push('التأكد من كفاية الإضاءة حول مقعد الطالب أثناء القراءة والكتابة.');
    }

    if (answers.q9 === 'نعم') {
      sensory.push('حساسية تجاه ارتفاع الحرارة أو ضعف التهوية');
      envTriggers.push('temp');
      teacherTips.push('مراجعة التهوية ودرجة الحرارة عند ارتفاعها للحفاظ على راحة الطالب.');
    }

    if (Array.isArray(answers.q11)) {
      if (answers.q11.includes('الأصوات المرتفعة') && !envTriggers.includes('noise')) {
        envTriggers.push('noise');
        sensory.push('أشار إلى أن الأصوات المرتفعة تصعّب التركيز');
      }
      if (answers.q11.includes('الإضاءة') && !envTriggers.includes('light_high')) {
        envTriggers.push('light_high');
        sensory.push('أشار إلى تأثر التركيز بظروف الإضاءة');
      }
      if (answers.q11.includes('درجة الحرارة') && !envTriggers.includes('temp')) {
        envTriggers.push('temp');
        sensory.push('أشار إلى تأثر الراحة بدرجة الحرارة');
      }
      if (answers.q11.includes('كثرة الحركة والمشتتات')) {
        sensory.push('يفضّل تقليل المشتتات البصرية والحركية المحيطة');
        teacherTips.push('تنظيم الانتقال بين الأنشطة واختيار مقعد يقلل المشتتات.');
      }
    }
    if (answers.q11Other && answers.q11Other.trim()) {
      sensory.push('ملاحظة إضافية من الطالب: ' + answers.q11Other.trim());
    }

    if (answers.q3 === 'أقل من 10 دقائق') {
      teacherTips.push('تقسيم الشرح إلى فقرات قصيرة (7-10 دقائق) تتخللها أسئلة أو أنشطة تفاعلية.');
    }
    if (answers.q1 && answers.q1.includes('صور')) {
      teacherTips.push('استخدام خرائط مفاهيم ورسوم توضيحية بصرية لدعم الشرح.');
    }
    if (answers.q1 && answers.q1.includes('عملي')) {
      teacherTips.push('إشراك الطالب في تطبيقات وتجارب عملية قصيرة لترسيخ الفهم.');
    }
    if (teacherTips.length === 0) {
      teacherTips.push('تنويع أساليب العرض بين الشرح المختصر والأمثلة التطبيقية والتفاعل الصفي.');
    }

    return {
      summary: prefs.join(' • '),
      sensoryNeeds: sensory.length ? sensory : ['لم يُسجّل الطالب تفضيلات حسية خاصة'],
      envTriggers: envTriggers,
      teacherTips: teacherTips,
      suggestedActivities: activities.length ? activities : ['أمثلة تطبيقية ومناقشة موجهة'],
      disclaimer: 'ملاحظة: هذا الملخص إرشادي مبني على إجابات الطالب لفهم تفضيلاته ولا يمثل تشخيصًا طبيًا أو تصنيفًا ثابتًا.'
    };
  };

  // Auto-seed the 20 students into SchoolDB.users & baseline survey profiles on DB open (non-destructive)
  db.open().then(async () => {
    try {
      const existingUsers = await db.users.toArray();
      const existingEmails = new Set(existingUsers.map(u => (u.email || '').toLowerCase()));
      const existingNames = new Set(existingUsers.map(u => (u.name || '').trim()));
      const toAdd = [];
      for (const s of window.DT_20_STUDENTS) {
        if (!existingEmails.has(s.email) && !existingNames.has(s.name)) {
          toAdd.push({
            name: s.name,
            email: s.email,
            type: 'student',
            class: s.class,
            status: 'active',
            registrationDate: new Date().toISOString().slice(0, 10),
            avatar: '',
            password: 'student123'
          });
        }
      }
      if (toAdd.length > 0) {
        await db.users.bulkAdd(toAdd);
        const totalStudents = await db.users.where('type').equals('student').count();
        const totalAll = await db.users.count();
        await db.statistics.put({ id: 'students', value: totalStudents });
        await db.statistics.put({ id: 'totalUsers', value: totalAll });
      }

      // Seed initial realistic survey responses for classroom demo if empty
      const surveyCount = await db.studentSurveys.count();
      if (surveyCount === 0) {
        const sampleTemplates = [
          { q1:'مشاهدة صور ورسومات توضيحية', q2:'دائمًا', q3:'من 10 إلى 20 دقيقة', q4:'حل الأسئلة والتدريبات', q5:'بمفردي', q6:'الهدوء', q7:'نعم، بشكل واضح', q8:'إضاءة متوسطة', q9:'أحيانًا', q10:'فيديو أو رسم توضيحي', q11:['الأصوات المرتفعة'] },
          { q1:'تنفيذ تجربة أو نشاط عملي', q2:'دائمًا', q3:'أقل من 10 دقائق', q4:'الأنشطة العملية', q5:'ضمن مجموعة', q6:'الأنشطة التفاعلية', q7:'أحيانًا', q8:'إضاءة قوية', q9:'نعم', q10:'نشاط عملي', q11:['درجة الحرارة'] },
          { q1:'مشاهدة فيديو تعليمي', q2:'أحيانًا', q3:'من 10 إلى 20 دقيقة', q4:'مشاهدة الشرح والأمثلة', q5:'مع زميل واحد', q6:'الشرح المنظم', q7:'نعم، بشكل واضح', q8:'إضاءة هادئة', q9:'نعم', q10:'أمثلة إضافية', q11:['الأصوات المرتفعة','الإضاءة'] },
          { q1:'الجمع بين أكثر من طريقة', q2:'دائمًا', q3:'تختلف حسب الموضوع', q4:'المناقشة والحوار', q5:'حسب طبيعة النشاط', q6:'وجود أمثلة وتطبيقات', q7:'لا، غالبًا', q8:'إضاءة متوسطة', q9:'أحيانًا', q10:'إعادة الشرح بطريقة مختلفة', q11:['لا توجد مشكلة محددة'] },
          { q1:'الاستماع إلى شرح المعلم', q2:'أحيانًا', q3:'أكثر من 20 دقيقة', q4:'الألعاب التعليمية', q5:'مع زميل واحد', q6:'فترات راحة قصيرة', q7:'نعم، بشكل واضح', q8:'إضاءة هادئة', q9:'نعم', q10:'مساعدة مباشرة من المعلم', q11:['الأصوات المرتفعة','كثرة الحركة والمشتتات'] }
        ];
        const rows = window.DT_20_STUDENTS.map((s, idx) => {
          const ans = Object.assign({ q11Other: '' }, sampleTemplates[idx % sampleTemplates.length]);
          return {
            studentKey: s.key,
            studentName: s.name,
            answers: ans,
            analysis: window.analyzeStudentSurvey(ans),
            updatedAt: new Date().toISOString(),
            source: 'initial_profile'
          };
        });
        await db.studentSurveys.bulkPut(rows);
      }

      // Ensure default alertThresholds exists
      const th = await db.alertThresholds.get('default');
      if (!th) await db.alertThresholds.put(window.DT_DEFAULT_THRESHOLDS);
    } catch (e) {
      console.warn('DT Edu Digital Twin seed warning:', e);
    }
  }).catch(e => console.warn('SchoolDB open warning:', e));

  // --- Messaging Database ---
  const messagingDB = new Dexie('messagingDB');
  messagingDB.version(1).stores({ messages: "++id,sender,receiver,timestamp,status" });
  window.messagingDB = messagingDB;

  // --- Course Videos Database ---
  const courseVideosDB = new Dexie('courseVideosDB');
  courseVideosDB.version(1).stores({ videos: "++id, title, subject, description, filename, fileBlob, createdAt, teacherName" });
  window.courseVideosDB = courseVideosDB;

  // --- Payments Database ---
  const paymentsDB = new Dexie('PaymentsDB');
  paymentsDB.version(2).stores({ payments: '++id, parentName, studentName, amount, status, date, invoiceId, description, paymentMethod, timestamp' });
  window.paymentsDB = paymentsDB;
})();
