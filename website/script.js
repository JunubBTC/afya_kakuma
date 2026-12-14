const menuToggle = document.querySelector('.menu-toggle');
const primaryNav = document.querySelector('.primary-nav');

function closeMenu() {
  if (!menuToggle || !primaryNav) return;
  menuToggle.setAttribute('aria-expanded', 'false');
  primaryNav.classList.remove('is-open');
}

if (menuToggle && primaryNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    primaryNav.classList.toggle('is-open', !isOpen);
  });

  primaryNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });
}

const demoForm = document.querySelector('#demo-form');
const formStatus = document.querySelector('#form-status');
const preferredDate = demoForm?.elements.namedItem('date');
const submitButton = demoForm?.querySelector('button[type="submit"]');

if (preferredDate) {
  const today = new Date();
  const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
  preferredDate.min = localToday;
}

if (demoForm && submitButton && formStatus) {
  const openedFromFile = window.location.protocol === 'file:';

  if (openedFromFile) {
    const hostedLink = document.createElement('a');
    hostedLink.href = 'https://kakumaafyawebsite.vercel.app/#demo';
    hostedLink.target = '_blank';
    hostedLink.rel = 'noopener noreferrer';
    hostedLink.textContent = 'open the hosted demo request form';

    formStatus.replaceChildren(
      document.createTextNode('This local file cannot submit bookings. Please '),
      hostedLink,
      document.createTextNode(' or run vercel dev from the website folder. Your details have not been sent.'),
    );
    formStatus.classList.add('form-status-error');
    formStatus.hidden = false;
    submitButton.disabled = true;
  } else {
    submitButton.disabled = false;
  }

  demoForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (openedFromFile) return;
    if (!demoForm.reportValidity()) return;

    const values = new FormData(demoForm);
    const originalButtonText = submitButton.innerHTML;
    formStatus.hidden = true;
    formStatus.classList.remove('form-status-error');
    submitButton.disabled = true;
    submitButton.textContent = 'Submitting…';
    demoForm.setAttribute('aria-busy', 'true');

    try {
      const response = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.get('name'),
          email: values.get('email'),
          country: values.get('country'),
          phone: values.get('phone'),
          facility: values.get('facility'),
          role: values.get('role'),
          date: values.get('date'),
          time: values.get('time'),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          consent: values.get('consent') === 'on',
        }),
      });
      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error('We could not submit your request right now. Please try again shortly.');
      }
      if (!response.ok) {
        throw new Error(result.error || 'We could not submit your request right now. Please try again shortly.');
      }

      demoForm.reset();
      formStatus.textContent = result.message || 'Thank you. Your demo request has been submitted successfully.';
    } catch (error) {
      formStatus.textContent = error.message || 'We could not submit your request right now. Please try again shortly.';
      formStatus.classList.add('form-status-error');
    } finally {
      formStatus.hidden = false;
      submitButton.disabled = false;
      submitButton.innerHTML = originalButtonText;
      demoForm.removeAttribute('aria-busy');
    }
  });
}
