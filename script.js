(function () {
  'use strict';

  var FORM_ID = '8NeXNO';
  var GA_ID = 'G-Z353R56HH3';
  var PRICES = [9, 19, 39];
  var STORAGE_KEY = 'supperwheel_price';
  var SOON = "Supperwheel isn't quite ready yet. Join the early-access list and we'll let you know the moment it launches — with a launch discount.";
  var THANKS = "You're on the list! We'll let you know the moment Supperwheel launches.";

  // Price test: pick once with equal odds, then keep showing the same price.
  function getPrice() {
    try {
      var saved = Number(localStorage.getItem(STORAGE_KEY));
      if (PRICES.indexOf(saved) !== -1) return saved;
    } catch (e) { /* storage blocked: fall through to a fresh pick */ }

    var picked = PRICES[Math.floor(Math.random() * PRICES.length)];
    try { localStorage.setItem(STORAGE_KEY, String(picked)); } catch (e) { /* not remembered */ }
    return picked;
  }

  var price = getPrice();
  var source = new URLSearchParams(location.search).get('utm_source') || 'direct';

  // Google Analytics. Not loaded on a local copy, so testing never counts as a visit.
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  var isLocal = ['', 'localhost', '127.0.0.1'].indexOf(location.hostname) !== -1;
  if (!isLocal) {
    var ga = document.createElement('script');
    ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(ga);
  }
  gtag('js', new Date());
  gtag('config', GA_ID);

  function track(name) { gtag('event', name, { price: price }); }

  function setText(selector, text) {
    document.querySelectorAll(selector).forEach(function (el) { el.textContent = text; });
  }

  setText('.cta', 'Get early access — $' + price);
  setText('.price', '$' + price + '.');
  track('price_shown');

  var formUrl = 'https://tally.so/r/' + FORM_ID +
    '?price=' + price + '&source=' + encodeURIComponent(source);

  document.querySelectorAll('.cta').forEach(function (button) {
    button.href = formUrl;
    button.addEventListener('click', function (event) {
      track('cta_click');
      button.parentNode.querySelector('.soon').textContent = SOON;

      // If Tally's script is blocked, the link opens the form in a new tab instead.
      if (!window.Tally) return;
      event.preventDefault();
      window.Tally.openPopup(FORM_ID, {
        layout: 'modal',
        width: 600,
        hiddenFields: { price: price, source: source },
        onSubmit: function () {
          track('signup_submitted');
          setText('.soon', THANKS);
        }
      });
    });
  });

  // ---- Everything below is presentation: it does not affect the price test or the form ----

  setText('.faq-price', ' ($' + price + ')');

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelector('.hero .cta').addEventListener('click', function () {
    document.documentElement.classList.add('cta-clicked');
  });

  // Playable demo wheel
  var demo = document.querySelector('.demo');
  var wheel = demo.querySelector('.wheel');
  var pointer = demo.querySelector('.pointer');
  var result = demo.querySelector('.result');
  var confetti = demo.querySelector('.confetti');
  var status = demo.querySelector('.demo-result');
  var spinButton = demo.querySelector('.spin');
  var meals = Array.prototype.slice.call(demo.querySelectorAll('.meal'));
  var current = meals[0];
  var angle = 0;
  var spinning = false;
  var played = false;

  // Bigger slices win more often, like a real wheel. Never the same meal twice in a row.
  function pickMeal() {
    var others = meals.filter(function (meal) { return meal !== current; });
    var total = others.reduce(function (sum, meal) { return sum + Number(meal.dataset.size); }, 0);
    var roll = Math.random() * total;
    return others.find(function (meal) { return (roll -= Number(meal.dataset.size)) < 0; }) || others[0];
  }

  function burst() {
    var colours = ['#cf3227', '#ffd56b', '#2f7d5b', '#8cc7b5', '#f39a4a'];
    for (var i = 0; i < 28; i++) {
      var bit = document.createElement('i');
      var x = (Math.random() - 0.5) * 300;
      var up = -60 - Math.random() * 130;
      bit.style.background = colours[i % colours.length];
      confetti.appendChild(bit);
      bit.animate([
        { transform: 'translate(0, 0)', opacity: 1, easing: 'cubic-bezier(.1, .7, .4, 1)' },
        { transform: 'translate(' + x * 0.8 + 'px, ' + up + 'px) rotate(' + x * 2 + 'deg)', opacity: 1, offset: 0.4, easing: 'ease-in' },
        { transform: 'translate(' + x + 'px, 110px) rotate(' + x * 5 + 'deg)', opacity: 0 }
      ], { duration: 1100 + Math.random() * 500, fill: 'forwards' }).onfinish = bit.remove.bind(bit);
    }
  }

  function land(meal, byVisitor) {
    current.classList.remove('on');
    meal.classList.add('on');
    current = meal;
    spinning = false;
    demo.classList.remove('spinning');
    spinButton.removeAttribute('aria-disabled');
    pointer.style.transform = '';
    if (byVisitor) status.textContent = "Tonight it's " + meal.dataset.name + '.';
    if (calm.matches) return;
    result.classList.add('pop');
    if (byVisitor) burst();
  }

  function turnTo(degrees) {
    angle = degrees;
    wheel.style.transform = 'rotate(' + degrees + 'deg)';
  }

  function spin(meal, turns, duration, byVisitor) {
    var size = Number(meal.dataset.size);
    var offset = byVisitor ? (Math.random() - 0.5) * size * 0.7 : 0;
    var from = angle % 360;
    var goal = ((-Number(meal.dataset.mid) - offset - from) % 360 + 360) % 360;
    var to = from + turns * 360 + goal;

    if (calm.matches) {
      turnTo(to);
      land(meal, byVisitor);
      return;
    }

    spinning = true;
    demo.classList.add('spinning');
    spinButton.setAttribute('aria-disabled', 'true');
    result.classList.remove('pop');
    status.textContent = '';

    var start = null;
    var kick = 0;
    requestAnimationFrame(function frame(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / duration, 1);
      var before = Math.floor(angle / 20);
      turnTo(from + (to - from) * (1 - Math.pow(1 - t, 4)));
      // The pointer flicks as each peg passes under it.
      kick = Math.floor(angle / 20) !== before ? 16 : kick * 0.82;
      pointer.style.transform = 'rotate(' + -kick + 'deg)';
      if (t < 1) requestAnimationFrame(frame);
      else land(meal, byVisitor);
    });
  }

  function play() {
    if (spinning) return;
    played = true;
    track('demo_spin');
    spin(pickMeal(), 5, 3000, true);
  }
  spinButton.addEventListener('click', play);
  demo.querySelector('.demo-phone').addEventListener('click', play);

  if (!calm.matches && 'IntersectionObserver' in window) {
    // One short opening spin, as soon as the wheel is on screen.
    var opening = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
      opening.disconnect();
      if (!played) spin(meals[0], 2, 1800, false);
    }, { threshold: 0.3 });
    opening.observe(wheel);

    // Fade in anything that starts below the fold.
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        reveal.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('main h2, .how li, .features li, figure, .faq dl > div, .closing .offer').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('reveal');
      reveal.observe(el);
    });
  }
})();
