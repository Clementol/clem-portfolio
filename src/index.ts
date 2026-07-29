// Mobile nav is handled in React now (Home.tsx).
// The previous DOM-based listener caused the toggle to attach only on initial load
// and become stale after client-side navigation. Keep these helpers commented
// for reference or remove the file if unused.
// const mobileBtn = document.getElementById("mobileBtn");
// const mobileNav = document.getElementById("mobileNav");
// mobileBtn?.addEventListener("click", () => mobileNav.classList.toggle("open"));

//  document.querySelectorAll('a[href^="#"]').forEach(a => {
//       a.addEventListener('click', e => {
//         const id = a.getAttribute('href');
//         if (id.length > 1) {
//           e.preventDefault();
//           const el = document.querySelector(id);
//           if (el) {
//             const y = el.getBoundingClientRect().top + window.pageYOffset - 80;
//             window.scrollTo({ top: y, behavior: 'smooth' });
//             mobileNav.classList.remove('open');
//           }
//         }
//       });
//     });

//     // Filter tabs
    // const filterBtns = document.querySelectorAll('.filter-btn');
    // const cards = document.querySelectorAll('.design-card');
    // filterBtns.forEach(btn => {
    //   btn.addEventListener('click', () => {
    //     filterBtns.forEach(b => b.classList.remove('active'));
    //     btn.classList.add('active');
    //     const f = btn.dataset.filter;
    //     cards.forEach(card => {
    //       const show = f === 'all' || card.dataset.category.includes(f);
    //       card.style.display = show ? 'flex' : 'none';
    //     });
    //   });
    // });

//     // Card glow follow
//     document.querySelectorAll('.design-card').forEach(card => {
//       card.addEventListener('pointermove', e => {
//         const r = card.getBoundingClientRect();
//         card.style.setProperty('--mx', `${e.clientX - r.left}px`);
//         card.style.setProperty('--my', `${e.clientY - r.top}px`);
//       });
//     });

//     // Fade in on scroll
    // const io = new IntersectionObserver((entries) => {
    //   entries.forEach(entry => {
    //     if (entry.isIntersecting) {
    //       entry.target.classList.add('visible');
    //       io.unobserve(entry.target);
    //     }
    //   });
    // }, { threshold: 0.12 });
    // document.querySelectorAll('.fade-in').forEach(el => io.observe(el));