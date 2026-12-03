/* ============================================================
   SupportHub — validation.js
   Client-side form validation.

   Rules are declared in the HTML with data-rule-* attributes,
   so one small engine validates every form on the site:

     <input class="input" id="email" name="email"
            data-rule-required data-rule-email>
     <p class="field__error" id="email-error"></p>

   Supported rules:
     data-rule-required            field must not be empty
     data-rule-minlength="8"       minimum number of characters
     data-rule-maxlength="600"     maximum number of characters
     data-rule-email               must look like an email address
     data-rule-phone               digits, spaces, + and - only
     data-rule-match="password"    must equal another field's value
     data-rule-checked             checkbox must be ticked
     data-rule-radio="priority"    one radio in the group must be chosen
   ============================================================ */

var SHValidate = (function () {
  'use strict';

  /* ----------------------------------------------------------
     MESSAGES  (both languages live together)
     ---------------------------------------------------------- */
  var MESSAGES = {
    required:  { ar: 'هذا الحقل مطلوب.',                      en: 'This field is required.' },
    minlength: { ar: 'يجب أن يحتوي على {n} حرفاً على الأقل.',  en: 'Please use at least {n} characters.' },
    maxlength: { ar: 'الحد الأقصى {n} حرفاً.',                 en: 'Please use no more than {n} characters.' },
    email:     { ar: 'أدخل بريداً إلكترونياً صحيحاً، مثل name@example.com.', en: 'Enter a valid email address, for example name@example.com.' },
    phone:     { ar: 'أدخل رقم هاتف صحيحاً (أرقام فقط).',      en: 'Enter a valid phone number (digits only).' },
    match:     { ar: 'القيمتان غير متطابقتين.',                en: 'The two values do not match.' },
    checked:   { ar: 'يجب الموافقة للمتابعة.',                 en: 'You must agree in order to continue.' },
    radio:     { ar: 'اختر أحد الخيارات.',                     en: 'Please choose one of the options.' },
    summaryOne:  { ar: 'يوجد خطأ واحد في النموذج. راجع الحقل المُعلَّم بالأحمر.', en: 'There is 1 problem with the form. Please check the field marked in red.' },
    summaryMany: { ar: 'يوجد {n} أخطاء في النموذج. راجع الحقول المُعلَّمة بالأحمر.', en: 'There are {n} problems with the form. Please check the fields marked in red.' }
  };

  /* A simple, readable email pattern — enough for a prototype. */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  var PHONE_RE = /^[0-9+\-\s()]{7,20}$/;

  /* ----------------------------------------------------------
     SMALL HELPERS
     ---------------------------------------------------------- */

  /** Picks the message for the active language and fills {n}. */
  function message(key, n) {
    var lang = (typeof SH !== 'undefined') ? SH.getLang() : 'ar';
    var text = MESSAGES[key][lang] || MESSAGES[key].en;

    if (n !== undefined) {
      text = text.replace('{n}', n);
    }

    return text;
  }

  /** Walks up from a control to its .field wrapper. */
  function fieldOf(control) {
    var node = control;

    while (node && node !== document.body) {
      if (node.classList && node.classList.contains('field')) {
        return node;
      }
      node = node.parentNode;
    }

    return null;
  }

  /** Marks a field as invalid and writes the message under it. */
  function showError(control, text) {
    var field = fieldOf(control);
    if (!field) { return; }

    field.classList.add('has-error');
    field.classList.remove('is-valid');

    var box = field.querySelector('.field__error');
    if (box) {
      box.textContent = text;
    }

    control.setAttribute('aria-invalid', 'true');
  }

  /** Clears the invalid state from a field. */
  function clearError(control) {
    var field = fieldOf(control);
    if (!field) { return; }

    field.classList.remove('has-error');

    var box = field.querySelector('.field__error');
    if (box) {
      box.textContent = '';
    }

    control.removeAttribute('aria-invalid');

    /* Only mark it green once something has actually been typed. */
    if (control.value && String(control.value).trim().length > 0) {
      field.classList.add('is-valid');
    } else {
      field.classList.remove('is-valid');
    }
  }

  /* ----------------------------------------------------------
     THE RULE ENGINE
     ---------------------------------------------------------- */

  /**
   * Checks one control against its declared rules.
   * @param {HTMLElement} control
   * @param {HTMLFormElement} form
   * @returns {boolean} true when the control is acceptable
   */
  function checkControl(control, form) {
    var value = (control.value === undefined) ? '' : String(control.value).trim();
    var type  = control.getAttribute('type');

    /* --- checkbox that must be ticked --- */
    if (control.hasAttribute('data-rule-checked')) {
      if (control.checked === true) {
        clearError(control);
        return true;
      } else {
        showError(control, message('checked'));
        return false;
      }
    }

    /* --- radio group: at least one selected --- */
    if (control.hasAttribute('data-rule-radio')) {
      var groupName = control.getAttribute('data-rule-radio');
      var radios    = form.querySelectorAll('input[type="radio"][name="' + groupName + '"]');
      var chosen    = false;

      for (var r = 0; r < radios.length; r++) {
        if (radios[r].checked) {
          chosen = true;
          break;
        }
      }

      if (chosen) {
        clearError(control);
        return true;
      } else {
        showError(control, message('radio'));
        return false;
      }
    }

    /* --- required --- */
    if (control.hasAttribute('data-rule-required') && value.length === 0) {
      showError(control, message('required'));
      return false;
    }

    /* An empty optional field passes every remaining rule. */
    if (value.length === 0) {
      clearError(control);
      return true;
    }

    /* --- minimum length --- */
    if (control.hasAttribute('data-rule-minlength')) {
      var min = parseInt(control.getAttribute('data-rule-minlength'), 10);

      if (value.length < min) {              /* comparison operator */
        showError(control, message('minlength', min));
        return false;
      }
    }

    /* --- maximum length --- */
    if (control.hasAttribute('data-rule-maxlength')) {
      var max = parseInt(control.getAttribute('data-rule-maxlength'), 10);

      if (value.length > max) {
        showError(control, message('maxlength', max));
        return false;
      }
    }

    /* --- email --- */
    if (control.hasAttribute('data-rule-email') || type === 'email') {
      if (!EMAIL_RE.test(value)) {
        showError(control, message('email'));
        return false;
      }
    }

    /* --- phone --- */
    if (control.hasAttribute('data-rule-phone')) {
      if (!PHONE_RE.test(value)) {
        showError(control, message('phone'));
        return false;
      }
    }

    /* --- must match another field --- */
    if (control.hasAttribute('data-rule-match')) {
      var otherId = control.getAttribute('data-rule-match');
      var other   = document.getElementById(otherId);

      if (other && value !== String(other.value).trim()) {
        showError(control, message('match'));
        return false;
      }
    }

    clearError(control);
    return true;
  }

  /**
   * Validates a whole form.
   * @param {HTMLFormElement} form
   * @returns {{valid: boolean, errors: number, first: HTMLElement|null}}
   */
  function validateForm(form) {
    var controls = form.querySelectorAll(
      '[data-rule-required], [data-rule-minlength], [data-rule-maxlength],' +
      '[data-rule-email], [data-rule-phone], [data-rule-match],' +
      '[data-rule-checked], [data-rule-radio]'
    );

    var errors = 0;
    var first  = null;

    for (var i = 0; i < controls.length; i++) {
      var ok = checkControl(controls[i], form);

      if (!ok) {
        errors = errors + 1;                 /* operator: addition */

        if (first === null) {
          first = controls[i];
        }
      }
    }

    return { valid: errors === 0, errors: errors, first: first };
  }

  /** Shows the form-level summary banner. */
  function showSummary(form, tone, text) {
    var box = form.querySelector('.form-message');
    if (!box) { return; }

    box.classList.remove('is-success', 'is-error', 'is-info');
    box.classList.add('is-visible', 'is-' + tone);
    box.textContent = text;

    if (tone === 'error') {
      box.setAttribute('role', 'alert');
    } else {
      box.setAttribute('role', 'status');
    }
  }

  /** Hides the summary banner. */
  function hideSummary(form) {
    var box = form.querySelector('.form-message');
    if (box) {
      box.classList.remove('is-visible');
      box.textContent = '';
    }
  }

  /* ----------------------------------------------------------
     ATTACH
     ---------------------------------------------------------- */

  /**
   * Wires validation to a form.
   * @param {string} formId
   * @param {Object} [options]
   *        onValid(form)       runs after a successful check
   *        successMessage      {ar, en} shown in the banner
   *        resetOnSuccess      boolean
   */
  function attach(formId, options) {
    var form = document.getElementById(formId);
    if (!form) { return; }

    var opts = options || {};

    /* The browser's own bubbles are replaced by our bilingual messages. */
    form.setAttribute('novalidate', 'novalidate');

    /* Live feedback: re-check a field once the user leaves it. */
    var live = form.querySelectorAll('.input, .textarea, .select');
    for (var i = 0; i < live.length; i++) {
      live[i].addEventListener('blur', function () {
        checkControl(this, form);
      });

      live[i].addEventListener('input', function () {
        var field = fieldOf(this);
        if (field && field.classList.contains('has-error')) {
          checkControl(this, form);
        }
      });
    }

    /* Choice controls clear their error as soon as one is picked. */
    var choices = form.querySelectorAll('input[type="radio"], input[type="checkbox"]');
    for (var c = 0; c < choices.length; c++) {
      choices[c].addEventListener('change', function () {
        var holder = form.querySelector(
          '[data-rule-radio="' + this.name + '"], [data-rule-checked][name="' + this.name + '"]'
        );
        if (holder) {
          checkControl(holder, form);
        }
      });
    }

    /* The submit event is where the real decision is made. */
    form.addEventListener('submit', function (event) {
      event.preventDefault();          /* no backend — nothing to post to */

      var result = validateForm(form);

      if (!result.valid) {
        var summary = (result.errors === 1)
          ? message('summaryOne')
          : message('summaryMany', result.errors);

        showSummary(form, 'error', summary);

        if (result.first) {
          result.first.focus();
        }

        return;
      }

      /* --- the form is valid --- */
      if (opts.successMessage) {
        showSummary(form, 'success', SH.pick(opts.successMessage));
      } else {
        hideSummary(form);
      }

      if (typeof opts.onValid === 'function') {
        opts.onValid(form);
      }

      if (opts.resetOnSuccess === true) {
        form.reset();

        var fields = form.querySelectorAll('.field');
        for (var f = 0; f < fields.length; f++) {
          fields[f].classList.remove('is-valid', 'has-error');
        }
      }
    });
  }

  /**
   * A small password strength meter used on the registration page.
   * Counts length, letters, digits and symbols, then scores 0–4.
   * @param {string} password
   * @returns {{score: number, label: string, percent: number}}
   */
  function strength(password) {
    var value = String(password || '');
    var score = 0;

    if (value.length >= 8)         { score = score + 1; }
    if (value.length >= 12)        { score = score + 1; }
    if (/[0-9]/.test(value))       { score = score + 1; }
    if (/[^A-Za-z0-9]/.test(value)) { score = score + 1; }

    var labelsAr = ['ضعيفة جداً', 'ضعيفة', 'متوسطة', 'جيدة', 'قوية'];
    var labelsEn = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
    var lang     = (typeof SH !== 'undefined') ? SH.getLang() : 'ar';
    var labels   = (lang === 'ar') ? labelsAr : labelsEn;

    return {
      score:   score,
      label:   labels[score],
      percent: (score / 4) * 100          /* operators: division, multiplication */
    };
  }

  /* ----------------------------------------------------------
     PUBLIC API
     ---------------------------------------------------------- */
  return {
    attach: attach,
    validateForm: validateForm,
    checkControl: checkControl,
    showSummary: showSummary,
    hideSummary: hideSummary,
    strength: strength,
    message: message
  };
})();
