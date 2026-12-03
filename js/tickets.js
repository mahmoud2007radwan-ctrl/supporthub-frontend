/* ============================================================
   SupportHub — tickets.js
   The client-side "data layer" and all ticket rendering.

   There is no backend and no database: sample tickets live in
   this file (mirrored in data/sample-tickets.json) and any
   ticket you create is kept in the browser's localStorage so
   the prototype feels real while you click through it.
   ============================================================ */

var SHTickets = (function () {
  'use strict';

  var STORE_KEY = 'sh-tickets';

  /* ----------------------------------------------------------
     1. LOOK-UP TABLES
     ---------------------------------------------------------- */
  var STATUS = {
    open:     { ar: 'مفتوحة',      en: 'Open',        css: 'is-open' },
    progress: { ar: 'قيد التنفيذ', en: 'In Progress', css: 'is-progress' },
    resolved: { ar: 'محلولة',      en: 'Resolved',    css: 'is-resolved' },
    closed:   { ar: 'مغلقة',       en: 'Closed',      css: 'is-closed' }
  };

  var PRIORITY = {
    low:      { ar: 'منخفضة', en: 'Low',      css: 'is-low' },
    medium:   { ar: 'متوسطة', en: 'Medium',   css: 'is-medium' },
    high:     { ar: 'عالية',  en: 'High',     css: 'is-high' },
    critical: { ar: 'حرجة',   en: 'Critical', css: 'is-critical' }
  };

  var CATEGORY = {
    hardware: { ar: 'عتاد', en: 'Hardware' },
    software: { ar: 'برمجيات', en: 'Software' },
    network:  { ar: 'شبكة', en: 'Network' },
    account:  { ar: 'حساب ودخول', en: 'Account & Access' },
    email:    { ar: 'بريد إلكتروني', en: 'Email' },
    other:    { ar: 'أخرى', en: 'Other' }
  };

  /* ----------------------------------------------------------
     2. SAMPLE DATA  (simulates server data)
     ---------------------------------------------------------- */
  var SEED = [
    {
      id: 'TK-1048',
      title: { ar: 'لا يمكن الاتصال بشبكة الواي فاي في المبنى B', en: 'Cannot connect to Wi-Fi in Building B' },
      description: {
        ar: 'انقطع الاتصال بشبكة الواي فاي صباح اليوم في الطابق الثاني من المبنى B. الجهاز يرى الشبكة لكنه يفشل في المصادقة.',
        en: 'Wi-Fi dropped this morning on the second floor of Building B. The device sees the network but authentication fails.'
      },
      category: 'network', priority: 'high', status: 'progress',
      created: '2026-11-28', updated: '2026-12-01',
      requester: { ar: 'محمود رضوان', en: 'Mahmoud Radwan' },
      agent:     { ar: 'سارة خالد', en: 'Sara Khaled' },
      messages: [
        { role: 'user',   author: { ar: 'محمود رضوان', en: 'Mahmoud Radwan' }, date: '2026-11-28',
          text: { ar: 'الشبكة تظهر لكن كلمة المرور تُرفض باستمرار.', en: 'The network shows up but the password keeps being rejected.' } },
        { role: 'system', author: { ar: 'النظام', en: 'System' }, date: '2026-11-28',
          text: { ar: 'تم إسناد التذكرة إلى سارة خالد.', en: 'Ticket assigned to Sara Khaled.' } },
        { role: 'agent',  author: { ar: 'سارة خالد', en: 'Sara Khaled' }, date: '2026-12-01',
          text: { ar: 'نعيد تشغيل نقطة الوصول في الطابق الثاني. هل يمكنك المحاولة بعد ساعة؟', en: 'We are restarting the access point on floor two. Could you try again in an hour?' } }
      ]
    },
    {
      id: 'TK-1047',
      title: { ar: 'طلب ترقية ذاكرة الحاسب المكتبي', en: 'Request to upgrade desktop memory' },
      description: {
        ar: 'الحاسب يتوقف عند تشغيل عدة تطبيقات تصميم. أطلب ترقية الذاكرة إلى 16 جيجابايت.',
        en: 'The machine freezes when several design applications run together. Requesting an upgrade to 16 GB.'
      },
      category: 'hardware', priority: 'medium', status: 'open',
      created: '2026-11-27', updated: '2026-11-27',
      requester: { ar: 'لينا عبد الله', en: 'Lina Abdullah' },
      agent: null,
      messages: [
        { role: 'user', author: { ar: 'لينا عبد الله', en: 'Lina Abdullah' }, date: '2026-11-27',
          text: { ar: 'أرفقت تقرير الأداء من مدير المهام.', en: 'I have attached the performance report from Task Manager.' } }
      ]
    },
    {
      id: 'TK-1046',
      title: { ar: 'الطابعة المشتركة لا تستجيب', en: 'Shared printer is not responding' },
      description: {
        ar: 'الطابعة في قسم المحاسبة تقبل المهام لكنها لا تطبع، والطابور يتراكم.',
        en: 'The printer in Accounting accepts jobs but never prints, and the queue keeps building up.'
      },
      category: 'hardware', priority: 'high', status: 'resolved',
      created: '2026-11-24', updated: '2026-11-26',
      requester: { ar: 'عمر حسن', en: 'Omar Hassan' },
      agent:     { ar: 'يوسف ناصر', en: 'Youssef Nasser' },
      messages: [
        { role: 'user',  author: { ar: 'عمر حسن', en: 'Omar Hassan' }, date: '2026-11-24',
          text: { ar: 'الطابور فيه 14 مهمة متوقفة.', en: 'There are 14 stuck jobs in the queue.' } },
        { role: 'agent', author: { ar: 'يوسف ناصر', en: 'Youssef Nasser' }, date: '2026-11-26',
          text: { ar: 'أفرغنا الطابور وأعدنا تثبيت التعريف. تعمل الآن بشكل طبيعي.', en: 'We cleared the queue and reinstalled the driver. It now works normally.' } }
      ]
    },
    {
      id: 'TK-1045',
      title: { ar: 'إعادة تعيين كلمة مرور الحساب', en: 'Reset account password' },
      description: {
        ar: 'الحساب مقفل بعد عدة محاولات دخول خاطئة. أحتاج إعادة تعيين كلمة المرور.',
        en: 'The account is locked after several failed sign-in attempts. A password reset is needed.'
      },
      category: 'account', priority: 'critical', status: 'resolved',
      created: '2026-11-23', updated: '2026-11-23',
      requester: { ar: 'هدى مراد', en: 'Huda Murad' },
      agent:     { ar: 'سارة خالد', en: 'Sara Khaled' },
      messages: [
        { role: 'agent', author: { ar: 'سارة خالد', en: 'Sara Khaled' }, date: '2026-11-23',
          text: { ar: 'تم فتح الحساب وإرسال رابط إعادة التعيين.', en: 'The account has been unlocked and a reset link sent.' } }
      ]
    },
    {
      id: 'TK-1044',
      title: { ar: 'بريد القسم لا يستقبل المرفقات الكبيرة', en: 'Department mailbox rejects large attachments' },
      description: {
        ar: 'المرفقات التي يزيد حجمها عن 5 ميجابايت تُرفض مع رسالة خطأ من الخادم.',
        en: 'Attachments above 5 MB are rejected with a server error message.'
      },
      category: 'email', priority: 'medium', status: 'progress',
      created: '2026-11-22', updated: '2026-11-30',
      requester: { ar: 'كريم فؤاد', en: 'Karim Fouad' },
      agent:     { ar: 'يوسف ناصر', en: 'Youssef Nasser' },
      messages: [
        { role: 'user',  author: { ar: 'كريم فؤاد', en: 'Karim Fouad' }, date: '2026-11-22',
          text: { ar: 'الرسالة تعود بعد دقيقتين تقريباً.', en: 'The message bounces back after about two minutes.' } },
        { role: 'agent', author: { ar: 'يوسف ناصر', en: 'Youssef Nasser' }, date: '2026-11-30',
          text: { ar: 'نراجع حدود الحجم على الخادم مع فريق البنية التحتية.', en: 'We are reviewing the server size limits with the infrastructure team.' } }
      ]
    },
    {
      id: 'TK-1043',
      title: { ar: 'تثبيت ترخيص برنامج التحليل الإحصائي', en: 'Install statistics software licence' },
      description: {
        ar: 'أحتاج تثبيت الترخيص الجديد على جهازي قبل بداية الفصل الدراسي.',
        en: 'The new licence needs installing on my machine before the semester starts.'
      },
      category: 'software', priority: 'low', status: 'closed',
      created: '2026-11-18', updated: '2026-11-21',
      requester: { ar: 'نور الدين', en: 'Nour Aldin' },
      agent:     { ar: 'سارة خالد', en: 'Sara Khaled' },
      messages: [
        { role: 'agent',  author: { ar: 'سارة خالد', en: 'Sara Khaled' }, date: '2026-11-21',
          text: { ar: 'تم التثبيت والتحقق من الترخيص.', en: 'Installed and the licence has been verified.' } },
        { role: 'system', author: { ar: 'النظام', en: 'System' }, date: '2026-11-21',
          text: { ar: 'أُغلقت التذكرة بعد تأكيد المستخدم.', en: 'Ticket closed after the user confirmed.' } }
      ]
    },
    {
      id: 'TK-1042',
      title: { ar: 'شاشة العرض الثانية لا تعمل', en: 'Second display does not work' },
      description: {
        ar: 'الشاشة الثانية لا تظهر أي صورة عند التوصيل بكابل HDMI.',
        en: 'The second monitor shows no image when connected over HDMI.'
      },
      category: 'hardware', priority: 'medium', status: 'open',
      created: '2026-11-17', updated: '2026-11-17',
      requester: { ar: 'سلمى طارق', en: 'Salma Tarek' },
      agent: null,
      messages: [
        { role: 'user', author: { ar: 'سلمى طارق', en: 'Salma Tarek' }, date: '2026-11-17',
          text: { ar: 'جربت كابلاً آخر ولم يتغير شيء.', en: 'I tried a different cable and nothing changed.' } }
      ]
    },
    {
      id: 'TK-1041',
      title: { ar: 'بطء شديد في نظام إدارة الطلبة', en: 'Student management system is very slow' },
      description: {
        ar: 'تحميل صفحات النظام يستغرق أكثر من 30 ثانية خلال ساعات الذروة.',
        en: 'System pages take more than 30 seconds to load during peak hours.'
      },
      category: 'software', priority: 'critical', status: 'progress',
      created: '2026-11-15', updated: '2026-12-02',
      requester: { ar: 'أحمد سمير', en: 'Ahmed Samir' },
      agent:     { ar: 'ريم جابر', en: 'Reem Jaber' },
      messages: [
        { role: 'user',  author: { ar: 'أحمد سمير', en: 'Ahmed Samir' }, date: '2026-11-15',
          text: { ar: 'المشكلة تتكرر يومياً بين 10 و12 صباحاً.', en: 'The problem repeats daily between 10 am and noon.' } },
        { role: 'agent', author: { ar: 'ريم جابر', en: 'Reem Jaber' }, date: '2026-12-02',
          text: { ar: 'نراقب استخدام الخادم ونعمل على تحسين الاستعلامات.', en: 'We are monitoring server load and optimising the queries.' } }
      ]
    },
    {
      id: 'TK-1040',
      title: { ar: 'طلب صلاحية الوصول إلى مجلد المشروع', en: 'Request access to the project folder' },
      description: {
        ar: 'أحتاج صلاحية قراءة وكتابة على مجلد المشروع المشترك على الشبكة.',
        en: 'I need read and write permission on the shared project folder.'
      },
      category: 'account', priority: 'low', status: 'closed',
      created: '2026-11-11', updated: '2026-11-12',
      requester: { ar: 'ياسمين علي', en: 'Yasmin Ali' },
      agent:     { ar: 'ريم جابر', en: 'Reem Jaber' },
      messages: [
        { role: 'agent', author: { ar: 'ريم جابر', en: 'Reem Jaber' }, date: '2026-11-12',
          text: { ar: 'تمت إضافتك إلى المجموعة المخصصة للمشروع.', en: 'You have been added to the project group.' } }
      ]
    },
    {
      id: 'TK-1039',
      title: { ar: 'تحديث نظام التشغيل فشل في منتصف العملية', en: 'Operating system update failed midway' },
      description: {
        ar: 'الجهاز يعيد التشغيل في حلقة بعد فشل التحديث ولا يدخل إلى سطح المكتب.',
        en: 'The machine reboots in a loop after a failed update and never reaches the desktop.'
      },
      category: 'software', priority: 'high', status: 'resolved',
      created: '2026-11-08', updated: '2026-11-10',
      requester: { ar: 'طارق منير', en: 'Tarek Mounir' },
      agent:     { ar: 'يوسف ناصر', en: 'Youssef Nasser' },
      messages: [
        { role: 'agent', author: { ar: 'يوسف ناصر', en: 'Youssef Nasser' }, date: '2026-11-10',
          text: { ar: 'أرجعنا النظام إلى نقطة استعادة ثم أعدنا التحديث بنجاح.', en: 'We rolled back to a restore point and re-ran the update successfully.' } }
      ]
    },
    {
      id: 'TK-1038',
      title: { ar: 'إضافة موظف جديد إلى النظام', en: 'Add a new employee to the system' },
      description: {
        ar: 'إنشاء حساب وبريد إلكتروني لموظفة جديدة في قسم الموارد البشرية.',
        en: 'Create an account and mailbox for a new member of the HR department.'
      },
      category: 'account', priority: 'medium', status: 'open',
      created: '2026-11-05', updated: '2026-11-05',
      requester: { ar: 'منى صبري', en: 'Mona Sabry' },
      agent: null,
      messages: [
        { role: 'user', author: { ar: 'منى صبري', en: 'Mona Sabry' }, date: '2026-11-05',
          text: { ar: 'تاريخ المباشرة الأحد القادم.', en: 'The start date is next Sunday.' } }
      ]
    },
    {
      id: 'TK-1037',
      title: { ar: 'استفسار عن سياسة النسخ الاحتياطي', en: 'Question about the backup policy' },
      description: {
        ar: 'أرغب في معرفة عدد مرات النسخ الاحتياطي لملفات القسم ومدة الاحتفاظ بها.',
        en: 'I would like to know how often department files are backed up and how long copies are kept.'
      },
      category: 'other', priority: 'low', status: 'closed',
      created: '2026-10-30', updated: '2026-11-02',
      requester: { ar: 'خالد إبراهيم', en: 'Khaled Ibrahim' },
      agent:     { ar: 'ريم جابر', en: 'Reem Jaber' },
      messages: [
        { role: 'agent', author: { ar: 'ريم جابر', en: 'Reem Jaber' }, date: '2026-11-02',
          text: { ar: 'النسخ الاحتياطي يومي، ومدة الاحتفاظ 90 يوماً.', en: 'Backups run daily and copies are kept for 90 days.' } }
      ]
    }
  ];

  /* ----------------------------------------------------------
     3. STORAGE
     ---------------------------------------------------------- */

  /** @returns {Array} every ticket, newest first. */
  function all() {
    var raw = null;

    try {
      raw = window.localStorage.getItem(STORE_KEY);
    } catch (e) {
      raw = null;
    }

    if (!raw) {
      return SEED.slice();          // a copy, so callers cannot mutate SEED
    }

    try {
      var parsed = JSON.parse(raw);
      if (parsed instanceof Array && parsed.length > 0) {
        return parsed;
      }
    } catch (e) {
      /* Corrupt data — fall back to the samples. */
    }

    return SEED.slice();
  }

  /** Persists the list. Silently does nothing if storage is blocked. */
  function save(list) {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(list));
    } catch (e) {
      /* ignore */
    }
  }

  /** Finds one ticket by its id, or null. */
  function byId(id) {
    var list = all();

    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        return list[i];
      }
    }

    return null;
  }

  /** Builds the next ticket number, e.g. TK-1049. */
  function nextId() {
    var list   = all();
    var highest = 1000;

    for (var i = 0; i < list.length; i++) {
      var number = parseInt(String(list[i].id).replace(/\D/g, ''), 10);
      if (!isNaN(number) && number > highest) {
        highest = number;
      }
    }

    return 'TK-' + (highest + 1);
  }

  /** Adds a new ticket to the front of the list and returns it. */
  function add(ticket) {
    var list = all();
    list.unshift(ticket);
    save(list);
    return ticket;
  }

  /** Changes a ticket's status and records it in the thread. */
  function setStatus(id, status) {
    var list = all();
    var today = new Date().toISOString().split('T')[0];

    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) {
        continue;
      }

      list[i].status  = status;
      list[i].updated = today;
      list[i].messages = list[i].messages || [];
      list[i].messages.push({
        role: 'system',
        author: { ar: 'النظام', en: 'System' },
        date: today,
        text: {
          ar: 'تغيّرت حالة التذكرة إلى: ' + STATUS[status].ar,
          en: 'Status changed to: ' + STATUS[status].en
        }
      });

      save(list);
      return list[i];
    }

    return null;
  }

  /**
   * Assigns a ticket to an agent and records it in the thread.
   * @param {string} id
   * @param {Object} agent  {ar, en}
   */
  function assign(id, agent) {
    var list  = all();
    var today = new Date().toISOString().split('T')[0];

    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) {
        continue;
      }

      list[i].agent   = agent;
      list[i].updated = today;

      /* Picking a ticket up also starts work on it. */
      if (list[i].status === 'open') {
        list[i].status = 'progress';
      }

      list[i].messages = list[i].messages || [];
      list[i].messages.push({
        role: 'system',
        author: { ar: 'النظام', en: 'System' },
        date: today,
        text: {
          ar: 'أُسندت التذكرة إلى ' + agent.ar + '.',
          en: 'Ticket assigned to ' + agent.en + '.'
        }
      });

      save(list);
      return list[i];
    }

    return null;
  }

  /** Appends a reply to a ticket's conversation. */
  function addMessage(id, role, author, text) {
    var list = all();
    var today = new Date().toISOString().split('T')[0];

    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) {
        continue;
      }

      list[i].messages = list[i].messages || [];
      list[i].messages.push({ role: role, author: author, date: today, text: text });
      list[i].updated = today;
      save(list);
      return list[i];
    }

    return null;
  }

  /** Restores the original sample data. */
  function reset() {
    try {
      window.localStorage.removeItem(STORE_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  /* ----------------------------------------------------------
     4. SEARCH, FILTER AND STATISTICS
     ---------------------------------------------------------- */

  /**
   * Filters the ticket list.
   * @param {Object} q  {text, status, priority, category, agent}
   * @returns {Array}
   */
  function filter(q) {
    var list   = all();
    var result = [];
    var needle = (q.text || '').trim().toLowerCase();

    for (var i = 0; i < list.length; i++) {
      var t = list[i];

      /* Each test must pass — an `if` chain with `continue`. */
      if (q.status && q.status !== 'all' && t.status !== q.status) {
        continue;
      }
      if (q.priority && q.priority !== 'all' && t.priority !== q.priority) {
        continue;
      }
      if (q.category && q.category !== 'all' && t.category !== q.category) {
        continue;
      }
      if (q.unassigned === true && t.agent) {
        continue;
      }

      if (needle !== '') {
        var haystack = (
          t.id + ' ' +
          SH.pick(t.title) + ' ' +
          SH.pick(t.description) + ' ' +
          SH.pick(t.requester) + ' ' +
          (t.agent ? SH.pick(t.agent) : '')
        ).toLowerCase();

        if (haystack.indexOf(needle) === -1) {
          continue;
        }
      }

      result.push(t);
    }

    return result;
  }

  /** Counts tickets per status, plus the total. */
  function stats(list) {
    var source = list || all();
    var out = { total: source.length, open: 0, progress: 0, resolved: 0, closed: 0, unassigned: 0 };

    for (var i = 0; i < source.length; i++) {
      var status = source[i].status;

      if (out[status] !== undefined) {
        out[status] = out[status] + 1;      /* operator: addition */
      }
      if (!source[i].agent) {
        out.unassigned = out.unassigned + 1;
      }
    }

    return out;
  }

  /** Counts tickets per category — used by the admin bar chart. */
  function byCategory() {
    var list = all();
    var out  = {};
    var key;

    for (key in CATEGORY) {
      if (Object.prototype.hasOwnProperty.call(CATEGORY, key)) {
        out[key] = 0;
      }
    }

    for (var i = 0; i < list.length; i++) {
      key = list[i].category;
      if (out[key] === undefined) {
        out[key] = 0;
      }
      out[key] = out[key] + 1;
    }

    return out;
  }

  /* ----------------------------------------------------------
     5. RENDERING HELPERS
     ---------------------------------------------------------- */

  function statusBadge(status) {
    var meta = STATUS[status] || STATUS.open;
    return '<span class="badge-status ' + meta.css + '">' + SH.pick(meta) + '</span>';
  }

  function priorityBadge(priority) {
    var meta = PRIORITY[priority] || PRIORITY.medium;
    return '<span class="badge-prio ' + meta.css + '">' + SH.pick(meta) + '</span>';
  }

  function categoryLabel(category) {
    return SH.pick(CATEGORY[category] || CATEGORY.other);
  }

  function statusLabel(status)     { return SH.pick(STATUS[status] || STATUS.open); }
  function priorityLabel(priority) { return SH.pick(PRIORITY[priority] || PRIORITY.medium); }

  /** Relative path from the current page to pages/ticket-details.html */
  function detailsHref(id) {
    var inPages = window.location.pathname.indexOf('/pages/') !== -1;
    var base    = inPages ? 'ticket-details.html' : 'pages/ticket-details.html';
    return base + '?id=' + encodeURIComponent(id);
  }

  /** Relative path to the images folder from the current page. */
  function assetBase() {
    return (window.location.pathname.indexOf('/pages/') !== -1) ? '../' : '';
  }

  /**
   * Builds the <tbody> rows for a ticket table.
   * @param {Array} list
   * @param {Object} [options] {showAgent:boolean, showActions:boolean}
   * @returns {string} HTML
   */
  function rowsHtml(list, options) {
    var opts = options || {};
    var html = '';
    var lang = SH.getLang();

    /* A loop is the right tool here: one row per ticket. */
    for (var i = 0; i < list.length; i++) {
      var t = list[i];

      html += '<tr>';
      html += '<td><span class="ticket-id">' + SH.escapeHtml(t.id) + '</span></td>';
      html += '<td class="cell-title"><a href="' + detailsHref(t.id) + '">' +
              SH.escapeHtml(SH.pick(t.title)) + '</a></td>';
      html += '<td>' + SH.escapeHtml(categoryLabel(t.category)) + '</td>';
      html += '<td>' + priorityBadge(t.priority) + '</td>';
      html += '<td>' + statusBadge(t.status) + '</td>';

      if (opts.showAgent) {
        var agentText = t.agent
          ? SH.escapeHtml(SH.pick(t.agent))
          : '<span class="pill">' + (lang === 'ar' ? 'غير مُسندة' : 'Unassigned') + '</span>';
        html += '<td>' + agentText + '</td>';
      }

      html += '<td><time datetime="' + SH.escapeHtml(t.created) + '">' +
              SH.formatDate(t.created) + '</time></td>';

      if (opts.showActions) {
        html += '<td><a class="btn btn-outline btn-sm" href="' + detailsHref(t.id) + '">' +
                (lang === 'ar' ? 'فتح' : 'Open') + '</a></td>';
      }

      html += '</tr>';
    }

    return html;
  }

  /**
   * Writes rows into a table body, or shows an empty state.
   * @param {string} tbodyId
   * @param {Array} list
   * @param {Object} [options]
   */
  function renderInto(tbodyId, list, options) {
    var tbody = document.getElementById(tbodyId);
    if (!tbody) { return; }

    var opts    = options || {};
    var columns = 6 + (opts.showAgent ? 1 : 0) + (opts.showActions ? 1 : 0);
    var lang    = SH.getLang();

    if (list.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="' + columns + '">' +
          '<div class="empty-state">' +
            '<img src="' + assetBase() + 'images/illustrations/empty-tickets.svg" alt="">' +
            '<h3>' + (lang === 'ar' ? 'لا توجد تذاكر مطابقة' : 'No matching tickets') + '</h3>' +
            '<p class="text-muted-sh">' +
              (lang === 'ar'
                ? 'جرّب تغيير كلمة البحث أو إعادة ضبط عوامل التصفية.'
                : 'Try a different search term or reset the filters.') +
            '</p>' +
          '</div>' +
        '</td></tr>';
      return;
    }

    tbody.innerHTML = rowsHtml(list, opts);
  }

  /** Updates the "showing N of M" line. */
  function renderCount(elementId, shown, total) {
    var el = document.getElementById(elementId);
    if (!el) { return; }

    var lang = SH.getLang();
    el.innerHTML = (lang === 'ar')
      ? 'يتم عرض <strong>' + shown + '</strong> من إجمالي <strong>' + total + '</strong> تذكرة'
      : 'Showing <strong>' + shown + '</strong> of <strong>' + total + '</strong> tickets';
  }

  /** Fills [data-stat="open"] style elements with their count. */
  function renderStats(scope) {
    var s     = stats();
    var nodes = (scope || document).querySelectorAll('[data-stat]');

    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-stat');
      if (s[key] !== undefined) {
        nodes[i].textContent = s[key];
      }
    }
  }

  /* ----------------------------------------------------------
     6. PUBLIC API
     ---------------------------------------------------------- */
  return {
    STATUS: STATUS,
    PRIORITY: PRIORITY,
    CATEGORY: CATEGORY,
    SEED: SEED,

    all: all,
    byId: byId,
    nextId: nextId,
    add: add,
    setStatus: setStatus,
    assign: assign,
    addMessage: addMessage,
    reset: reset,

    filter: filter,
    stats: stats,
    byCategory: byCategory,

    statusBadge: statusBadge,
    priorityBadge: priorityBadge,
    statusLabel: statusLabel,
    priorityLabel: priorityLabel,
    categoryLabel: categoryLabel,
    detailsHref: detailsHref,
    assetBase: assetBase,
    rowsHtml: rowsHtml,
    renderInto: renderInto,
    renderCount: renderCount,
    renderStats: renderStats
  };
})();
