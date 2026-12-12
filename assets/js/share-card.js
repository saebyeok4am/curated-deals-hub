/* ==========================================================================
   생활비 절감 허브 — 공유 카드 (1080×1350 PNG), 외부 라이브러리 0개
   사용법: <div class="share" data-share data-title="제목" data-points="한 줄|한 줄|한 줄">
             <button type="button" data-share-save>공유 카드 저장</button>
             <button type="button" data-share-send>공유하기</button>
             <span data-share-status aria-live="polite"></span>
           </div>
   카드에는 제목·3줄·주소만 담습니다. 방문자 정보·기기 정보는 담지 않습니다.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__hubShareCard) return;
  window.__hubShareCard = true;

  var W = 1080, H = 1350;
  var SITE = '생활비 절감 허브';
  var FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
  var INK = '#14161a', INK2 = '#343a42', MUTED = '#5f6674',
      BRAND = '#0e6f52', BRAND_SOFT = '#e4f3ec', PAPER = '#f7f5f0',
      LINE = '#e3ded2', ACCENT = '#d98022';

  function wrap(ctx, text, maxW) {
    var out = [], para = String(text || '').split('\n');
    for (var p = 0; p < para.length; p++) {
      var words = para[p].split(/\s+/).filter(Boolean), line = '';
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { line = test; continue; }
        if (line) { out.push(line); line = ''; }
        // 단어 하나가 폭을 넘으면 글자 단위로 자릅니다(한국어 긴 단어 대비).
        while (ctx.measureText(w).width > maxW && w.length > 1) {
          var cut = w.length;
          while (cut > 1 && ctx.measureText(w.slice(0, cut)).width > maxW) cut--;
          out.push(w.slice(0, cut));
          w = w.slice(cut);
        }
        line = w;
      }
      out.push(line);
    }
    return out;
  }

  function fitLines(ctx, text, maxW, maxLines, size, weight, family) {
    var s = size;
    for (;;) {
      ctx.font = weight + ' ' + s + 'px ' + (family || FONT);
      var ls = wrap(ctx, text, maxW);
      if (ls.length <= maxLines || s <= size * 0.72) return { size: s, lines: ls };
      s -= 4;
    }
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }

  function canonical() {
    var l = document.querySelector('link[rel="canonical"]');
    if (l && l.href) return l.href;
    return location.href.split('#')[0].split('?')[0];
  }

  function draw(spec) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    // 종이 바탕 + 위쪽 은은한 빛
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(W * 0.15, 0, 0, W * 0.15, 0, H * 0.9);
    g.addColorStop(0, 'rgba(18,151,108,0.10)');
    g.addColorStop(1, 'rgba(18,151,108,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 테두리
    ctx.strokeStyle = LINE; ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    var pad = 96, left = pad, maxW = W - pad * 2;

    // 머리글
    ctx.fillStyle = BRAND;
    ctx.font = '800 34px ' + FONT;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(SITE, left, 132);
    ctx.fillStyle = MUTED;
    ctx.font = '500 27px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(today(), W - pad, 132);
    ctx.textAlign = 'left';
    ctx.strokeStyle = LINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(left, 168); ctx.lineTo(W - pad, 168); ctx.stroke();

    // 제목
    var t = fitLines(ctx, spec.title, maxW, 3, 72, '800');
    var y = 262;
    ctx.fillStyle = INK; ctx.font = '800 ' + t.size + 'px ' + FONT;
    for (var i = 0; i < t.lines.length; i++) {
      ctx.fillText(t.lines[i], left, y);
      y += t.size * 1.26;
    }

    // 강조 밑줄
    y += 6;
    ctx.fillStyle = ACCENT; ctx.fillRect(left, y, 132, 8);
    y += 62;

    // 3줄 포인트
    var pts = spec.points.slice(0, 3);
    ctx.textBaseline = 'top';
    for (var k = 0; k < pts.length; k++) {
      // 번호 원
      ctx.fillStyle = BRAND_SOFT;
      ctx.beginPath(); ctx.arc(left + 27, y + 27, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = BRAND; ctx.font = '800 27px ' + FONT;
      ctx.textAlign = 'center'; ctx.fillText(String(k + 1), left + 27, y + 12);
      ctx.textAlign = 'left';

      var f = fitLines(ctx, pts[k], maxW - 84, 3, 40, '600');
      ctx.fillStyle = INK2; ctx.font = '600 ' + f.size + 'px ' + FONT;
      var ly = y + 6;
      for (var j = 0; j < f.lines.length; j++) {
        ctx.fillText(f.lines[j], left + 84, ly);
        ly += f.size * 1.42;
      }
      y = Math.max(ly, y + 88) + 30;
    }

    // 아래 주소 띠
    var barY = H - 172;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = LINE; ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(left, barY, maxW, 100, 16); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(left, barY, maxW, 100); ctx.strokeRect(left, barY, maxW, 100); }
    ctx.fillStyle = INK; ctx.font = '700 30px ' + FONT;
    ctx.textBaseline = 'middle';
    ctx.fillText('전체 표·계산기', left + 28, barY + 50);
    var url = spec.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (/\/$|^saebyeok4am\.github\.io\/curated-deals-hub$/.test(url)) url += '/';
    var room = maxW - 300; // '전체 표·계산기' 자리
    var fs = 25;
    ctx.textAlign = 'right';
    for (;;) {
      ctx.font = '500 ' + fs + 'px ' + FONT;
      if (ctx.measureText(url).width <= room || fs <= 17) break;
      fs -= 1;
    }
    ctx.fillStyle = MUTED;
    var shown = url;
    if (ctx.measureText(shown).width > room) {
      while (shown.length > 8 && ctx.measureText(shown + '…').width > room) shown = shown.slice(0, -1);
      shown += '…';
    }
    ctx.fillText(shown, W - pad - 26, barY + 50);
    ctx.textAlign = 'left';

    ctx.fillStyle = MUTED; ctx.font = '500 23px ' + FONT;
    ctx.fillText('숫자의 출처와 기준일은 글 안에 적었습니다.', left, H - 52);

    return cv;
  }

  function specOf(box) {
    var title = box.getAttribute('data-title') || (document.querySelector('h1') ? document.querySelector('h1').textContent : document.title);
    var raw = box.getAttribute('data-points') || '';
    var pts = raw.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!pts.length) {
      var h = document.querySelector('h1');
      pts = [h ? h.textContent.trim() : document.title];
    }
    return { title: title.trim(), points: pts, url: canonical() };
  }

  function setStatus(box, msg) {
    var s = box.querySelector('[data-share-status]');
    if (s) { s.textContent = msg; }
  }

  function toBlob(cv) {
    return new Promise(function (res) {
      if (cv.toBlob) cv.toBlob(function (b) { res(b); }, 'image/png');
      else {
        try {
          var d = cv.toDataURL('image/png'), bin = atob(d.split(',')[1]), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          res(new Blob([arr], { type: 'image/png' }));
        } catch (e) { res(null); }
      }
    });
  }

  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  function fileName(spec) {
    var base = (spec.url.split('/').pop() || 'hub').replace(/\.html$/, '');
    if (!base || base === 'curated-deals-hub') base = 'hub';
    var d = new Date();
    var ymd = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return 'hub-card-' + base + '-' + ymd + '.png';
  }

  function busy(box, on) {
    var bs = box.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].disabled = !!on;
  }

  function card(box) {
    return draw(specOf(box));
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-share-save],[data-share-send]') : null;
    if (!btn) return;
    var box = btn.closest('[data-share]');
    if (!box) return;
    e.preventDefault();
    var spec = specOf(box);
    var cv;
    try { cv = draw(spec); }
    catch (err) { setStatus(box, '카드를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.'); return; }

    busy(box, true);
    toBlob(cv).then(function (blob) {
      if (!blob) { busy(box, false); setStatus(box, '카드를 만들지 못했어요. 화면을 새로 고친 뒤 다시 시도해 주세요.'); return; }
      var file = null;
      try { file = new File([blob], fileName(spec), { type: 'image/png' }); } catch (err) { file = null; }

      if (btn.hasAttribute('data-share-save')) {
        download(blob, fileName(spec));
        busy(box, false);
        setStatus(box, '카드를 저장했어요. 사진첩에서 확인해 보세요.');
        return;
      }

      // 공유하기: 파일 공유 → 안 되면 링크 복사 → 그래도 안 되면 이미지 저장
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: spec.title, text: spec.title })
          .then(function () { busy(box, false); setStatus(box, '공유 창을 열었어요.'); })
          .catch(function () { busy(box, false); setStatus(box, '공유를 취소했어요. 카드 저장을 눌러 이미지로 남길 수 있어요.'); });
        return;
      }
      var link = spec.url;
      if (navigator.share) {
        navigator.share({ title: spec.title, text: spec.title, url: link })
          .then(function () { busy(box, false); setStatus(box, '공유 창을 열었어요.'); })
          .catch(function () { busy(box, false); setStatus(box, '공유를 취소했어요.'); });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () {
          busy(box, false);
          setStatus(box, '이 브라우저는 이미지 공유를 지원하지 않아 주소를 복사했어요.');
        }).catch(function () { busy(box, false); download(blob, fileName(spec)); setStatus(box, '카드를 이미지로 저장했어요.'); });
        return;
      }
      busy(box, false);
      download(blob, fileName(spec));
      setStatus(box, '카드를 이미지로 저장했어요.');
    });
  });

  // 카드 그림을 미리 만들어 두면 첫 탭이 빨라집니다(탭 뒤 1회).
  var warmed = false;
  document.addEventListener('pointerdown', function () {
    if (warmed) return;
    var box = document.querySelector('[data-share]');
    if (!box) return;
    warmed = true;
    try { card(box); } catch (e) {}
  }, { once: true, passive: true });
})();
