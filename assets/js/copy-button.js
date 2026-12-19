/* ==========================================================================
   생활비 절감 허브 — 한 번에 복사 버튼 (2026-12-19)
   사용법:
     <button type="button" data-copy-target="#prompt-1">복사</button>
     <button type="button" data-copy-text="복사할 문장">복사</button>
     <button type="button" data-copy-target="#code" data-copy-toast="복사했어요"><svg>…</svg><span data-copy-label>복사</span></button>
   같은 상자 안에 <span data-copy-status aria-live="polite"></span> 를 두면
   복사 결과를 한 줄로 알려 줍니다. (상자는 [data-copy-box] 또는 버튼의 부모)
   버튼에 data-copy-toast 가 있으면 화면 아래에 토스트를 띄우고,
   버튼 안에 [data-copy-label] 이 있으면 그 글자만 바꿔 아이콘을 지키지 않습니다.
   서버로 보내는 값은 없습니다. 클립보드에만 씁니다.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__hubCopyButton) return;
  window.__hubCopyButton = true;

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return fallbackCopy(text); }
      );
    }
    return Promise.resolve(fallbackCopy(text));
  }

  var toastEl = null;
  var toastTimer = null;

  function showToast(msg) {
    if (!msg) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'copy-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      toastEl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg><span></span>';
      document.body.appendChild(toastEl);
    }
    toastEl.lastChild.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 2200);
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-copy-target],[data-copy-text]') : null;
    if (!btn) return;

    var text = btn.getAttribute('data-copy-text');
    if (!text) {
      var sel = btn.getAttribute('data-copy-target');
      var el = sel ? document.querySelector(sel) : null;
      text = el ? (el.innerText || el.textContent || '') : '';
    }
    text = String(text || '').replace(/\s+$/, '');
    if (!text) return;
    e.preventDefault();

    var box = btn.closest('[data-copy-box]') || btn.parentNode;
    var status = box ? box.querySelector('[data-copy-status]') : null;

    copyText(text).then(function (ok) {
      if (ok) {
        var labelEl = btn.querySelector ? btn.querySelector('[data-copy-label]') : null;
        btn.classList.add('is-copied');
        if (labelEl) {
          var oldLabel = labelEl.getAttribute('data-label') || labelEl.textContent;
          labelEl.setAttribute('data-label', oldLabel);
          labelEl.textContent = '복사됨 ✓';
          setTimeout(function () {
            labelEl.textContent = labelEl.getAttribute('data-label');
            btn.classList.remove('is-copied');
          }, 1800);
        } else {
          var old = btn.getAttribute('data-label') || btn.textContent;
          btn.setAttribute('data-label', old);
          btn.textContent = '복사됨 ✓';
          setTimeout(function () {
            btn.textContent = btn.getAttribute('data-label');
            btn.classList.remove('is-copied');
          }, 1800);
        }
        var toastMsg = btn.getAttribute('data-copy-toast');
        if (toastMsg) {
          showToast(toastMsg);
          if (status) {
            status.textContent = toastMsg;
            setTimeout(function () {
              if (status.textContent === toastMsg) status.textContent = '';
            }, 4000);
          }
        } else if (status) {
          status.textContent = '클립보드에 복사했어요. 대화창에 붙여넣으세요.';
          setTimeout(function () {
            if (status.textContent.indexOf('클립보드') === 0) status.textContent = '';
          }, 4000);
        }
      } else if (status) {
        status.textContent = '자동 복사가 안 됐어요. 글을 길게 눌러 전체 선택한 뒤 복사해 주세요.';
      }
    });
  });
})();
