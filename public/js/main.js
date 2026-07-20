// Hero slayd-shou (fade, avto-almashinuv + nuqta bilan boshqarish)
(function () {
  const slider = document.getElementById("heroSlider");
  if (!slider) return;
  const slides = slider.querySelectorAll(".slide");
  const dots = slider.querySelectorAll(".dot");
  if (slides.length < 2) return;

  let cur = 0;
  let timer = null;

  function show(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle("on", k === cur));
    dots.forEach((d, k) => d.classList.toggle("on", k === cur));
  }
  function next() { show(cur + 1); }
  function start() { timer = setInterval(next, 5000); }
  function reset() { clearInterval(timer); start(); }

  dots.forEach((d) =>
    d.addEventListener("click", (e) => {
      e.preventDefault();
      show(Number(d.dataset.i));
      reset();
    })
  );
  start();
})();
