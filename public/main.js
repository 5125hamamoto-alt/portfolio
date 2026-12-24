/* ==========================================================
   SHIRO HAMAMOTO Portfolio — Top page
   1) 見出しの手書き風アンダーラインを、画面に入ったときに描く
   2) スクロール位置に合わせてヘッダーナビの現在地を示す
   ========================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 0) ローディング ----------
     流れ（合計 約3.8秒）
       0.0〜1.0秒  写真7枚を順番につなぐ
       1.0〜1.5秒  ホワイトアウト
       1.5〜3.2秒  「響く。広がる。」が現れて止まる
       3.2〜3.6秒  文字が白に溶けて終わる → そのままサイトへ
     表示するかどうかは index.html の <head> 内スクリプトで判定 */
  var root = document.documentElement;
  var loading = document.getElementById('loading');

  /* ---------- フェードアップ（スクロール／外部ライブラリ AOS） ----------
     AOS は各ページの <head> で CDN（jsDelivr）から読み込む。
     対象の要素には、HTML 側で data-aos="fade-up" をつけてある。
     ・画面に入った順に、リロードのたびに1回ずつ動く（状態は保存しない）
     ・index.html はローディングが終わる瞬間に開始、下層ページはすぐ開始
     ・OS の「動きを減らす」設定の人には、動かさず最初から表示
     ・CDN に接続できない場合は、要素が隠れたままにならないよう表示に切り替える */
  var aosStarted = false;

  function startAOS() {
    if (aosStarted) return;
    aosStarted = true;
    if (!window.AOS) { root.classList.add('aos-failed'); return; }
    window.AOS.init({
      startEvent: 'aos:start',   // この名前のイベントを送るまで待機（ローディング後に開始するため）
      duration: 1000,            // 動きの長さ(ms)
      easing: 'ease-out-cubic',
      offset: 60,                // 画面の下端から何px入ったら動かすか
      once: true,                // スクロールで戻っても、もう一度は動かさない（リロードで再び動く）
      disable: function () { return reduceMotion; }
    });
    document.dispatchEvent(new Event('aos:start'));
  }

  if (loading && root.classList.contains('is-loading')) {
    var TOTAL_MS = 3800;         // アニメーション全体の長さ
    var MAX_MS = 14000;          // 何があってもこれ以上は待たない
    var photos = loading.querySelectorAll('.loading-photos img');
    var whiteLayer = loading.querySelector('.loading-white');
    var textEl = loading.querySelector('.loading-text');

    var pageLoaded = false;
    var animDone = false;
    var finished = false;

    var finishLoading = function () {
      if (finished) return;
      finished = true;
      loading.classList.add('is-leaving');
      startAOS();
      setTimeout(function () {
        root.classList.remove('is-loading');
        loading.classList.remove('is-leaving');
      }, 700);
    };

    var checkLoading = function () {
      if (pageLoaded && animDone) finishLoading();
    };

    if (document.readyState === 'complete') {
      pageLoaded = true;
    } else {
      window.addEventListener('load', function () { pageLoaded = true; checkLoading(); });
    }
    setTimeout(finishLoading, MAX_MS);

    if (typeof loading.animate !== 'function') {
      // 古いブラウザ：アニメーションなしで閉じる
      animDone = true;
      checkLoading();
    } else {
      var started = false;

      var play = function () {
        if (started) return;
        started = true;

        // 1) 写真7枚を1秒で（2枚目以降を順に重ねてクロスフェード）
        var step = 1000 / 7;
        Array.prototype.forEach.call(photos, function (img, i) {
          if (i === 0) return;
          img.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 150,
            delay: Math.max(0, i * step - 140),
            easing: 'ease-in-out',
            fill: 'forwards'
          });
        });

        // 2) ホワイトアウト
        whiteLayer.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 500, delay: 1000, easing: 'ease-in-out', fill: 'forwards'
        });

        // 3) 文字が現れる
        textEl.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 300, delay: 1500, easing: 'ease-out', fill: 'forwards'
        });

        // 4) 文字が白に溶ける
        textEl.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 400, delay: 3200, easing: 'ease-in', fill: 'forwards'
        });

        setTimeout(function () { animDone = true; checkLoading(); }, TOTAL_MS);
      };

      // 7枚の写真と文字用フォントがそろってから開始（最大5秒待つ）
      var waiting = photos.length;
      var onReady = function () { waiting -= 1; if (waiting <= 0) play(); };
      Array.prototype.forEach.call(photos, function (img) {
        if (img.complete && img.naturalWidth > 0) {
          onReady();
        } else {
          img.addEventListener('load', onReady, { once: true });
          img.addEventListener('error', onReady, { once: true });
        }
      });
      if (document.fonts && document.fonts.load) {
        document.fonts.load('200 40px "Noto Serif JP"', '響く。広がる。').catch(function () {});
      }
      setTimeout(play, 5000);
    }
  }

  if (!(loading && root.classList.contains('is-loading'))) startAOS();

  /* ---------- 1) アンダーライン描画 ---------- */
  var scribbles = document.querySelectorAll('.scribble');

  if (scribbles.length && 'IntersectionObserver' in window && !reduceMotion) {
    var drawObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-drawn');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    scribbles.forEach(function (svg) {
      var path = svg.querySelector('path');
      if (path) path.setAttribute('pathLength', '1'); // 長さを1に正規化
      svg.classList.add('will-draw');
      drawObserver.observe(svg);
    });
  }

  /* ---------- 2) ナビの現在地表示 ---------- */
  var navLinks = document.querySelectorAll('.global-nav .nav-circle');
  var targets = [
    { el: document.querySelector('.hero'), href: '#top' },
    { el: document.getElementById('works'), href: '#works' },
    { el: document.getElementById('about'), href: '#about' }
  ].filter(function (t) { return t.el; });

  function setCurrent(href) {
    navLinks.forEach(function (link) {
      if (link.getAttribute('href') === href) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && targets.length) {
    // 画面の上から 1/3 あたりを通過しているセクションを「現在地」とする
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var hit = targets.filter(function (t) { return t.el === entry.target; })[0];
        if (hit) setCurrent(hit.href);
      });
    }, { rootMargin: '-33% 0px -60% 0px', threshold: 0 });

    targets.forEach(function (t) { navObserver.observe(t.el); });
  }
})();
