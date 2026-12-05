/**
 * Animaciones suaves al hacer scroll (IntersectionObserver).
 * Puede llamarse varias veces después de renderizar elementos dinámicos.
 */

let observer = null;

export function observeReveals(root = document) {
  const elements = root.querySelectorAll('.reveal:not([data-observed])');
  if (!elements.length) return;

  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => {
      el.dataset.observed = 'true';
      el.classList.add('is-visible');
    });
    return;
  }

  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
  }

  elements.forEach((el) => {
    el.dataset.observed = 'true';
    observer.observe(el);
  });
}
