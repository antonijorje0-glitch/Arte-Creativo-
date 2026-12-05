/**
 * Barra de navegación adaptable al scroll y menú móvil.
 */

export function initNavbar() {
  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 36);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (menuToggle && mobileNav) {
    const closeMenu = () => {
      menuToggle.classList.remove('is-open');
      mobileNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileNav.setAttribute('aria-hidden', 'true');
    };

    menuToggle.addEventListener('click', () => {
      const opening = !mobileNav.classList.contains('is-open');
      menuToggle.classList.toggle('is-open', opening);
      mobileNav.classList.toggle('is-open', opening);
      menuToggle.setAttribute('aria-expanded', String(opening));
      mobileNav.setAttribute('aria-hidden', String(!opening));
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }
}
