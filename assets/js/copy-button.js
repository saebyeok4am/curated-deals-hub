/* ==========================================================================
   생활비 절감 허브 — 한 번에 복사 버튼 (2026-12-19)
   사용법:
     <button type="button" data-copy-target="#prompt-1">복사</button>
     <button type="button" data-copy-text="복사할 문장">복사</button>
   같은 상자 안에 <span data-copy-status aria-live="polite"></span> 를 두면
   복사 결과를 한 줄로 알려 줍니다. (상자는 [data-copy-box] 또는 버튼의 부모)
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
        var old = btn.getAttribute('data-label') || btn.textContent;
        btn.setAttribute('data-label', old);
        btn.textContent = '복사됨 ✓';
        btn.classList.add('is-copied');
        setTimeout(function () {
          btn.textContent = btn.getAttribute('data-label');
          btn.classList.remove('is-copied');
        }, 1800);
        if (status) {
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
