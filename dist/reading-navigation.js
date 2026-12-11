const practice = document.getElementById('practice');
const returnLink = practice.querySelector('[data-return-to-lesson]');

function plainClick(event) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

for (const link of document.querySelectorAll('a[href="#practice"]')) {
  link.addEventListener('click', (event) => {
    if (!plainClick(event) || location.hash === '#practice') return;
    event.preventDefault();
    history.replaceState({ ...history.state, lessonReadingY: window.scrollY }, '', location.href);
    history.pushState({ lessonPracticeReturn: true }, '', '#practice');
    practice.scrollIntoView();
    returnLink.focus({ preventScroll: true });
  });
}

returnLink.addEventListener('click', (event) => {
  if (!plainClick(event) || location.hash !== '#practice' || !history.state?.lessonPracticeReturn) return;
  event.preventDefault();
  history.back();
});

window.addEventListener('popstate', (event) => {
  const position = event.state?.lessonReadingY;
  if (typeof position === 'number') window.requestAnimationFrame(() => window.scrollTo(0, position));
});
