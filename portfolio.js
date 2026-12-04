const progress = document.querySelector('#progress');
const page = document.documentElement;

function updateProgress() {
  const scrollableHeight = page.scrollHeight - page.clientHeight;
  progress.style.width = scrollableHeight > 0 ? `${page.scrollTop / scrollableHeight * 100}%` : '0%';
}

window.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('resize', updateProgress);
updateProgress();

const cursorPreference = window.matchMedia('(any-pointer: fine) and (any-hover: hover) and (prefers-reduced-motion: no-preference)');
const cursorDot = document.querySelector('#cursor-dot');
const cursorPulse = document.querySelector('#cursor-pulse');
const cursorFollowers = [
  { element: document.querySelector('#cursor-ring'), ease: 0.32, x: 0, y: 0 },
  { element: document.querySelector('#cursor-trail-near'), ease: 0.22, x: 0, y: 0 },
  { element: document.querySelector('#cursor-trail-far'), ease: 0.15, x: 0, y: 0 },
];
let pointerX = 0;
let pointerY = 0;
let cursorFrame = 0;
let clickPulse;

function positionCursor(element, x, y) {
  element.style.left = `${x}px`;
  element.style.top = `${y}px`;
}

function followPointer() {
  let moving = false;

  for (const follower of cursorFollowers) {
    const dx = pointerX - follower.x;
    const dy = pointerY - follower.y;
    const hasDistance = Math.abs(dx) + Math.abs(dy) > 0.75;
    follower.x = hasDistance ? follower.x + dx * follower.ease : pointerX;
    follower.y = hasDistance ? follower.y + dy * follower.ease : pointerY;
    positionCursor(follower.element, follower.x, follower.y);
    moving ||= hasDistance;
  }

  const farTrail = cursorFollowers.at(-1);
  page.classList.toggle('cursor-moving', Math.hypot(pointerX - farTrail.x, pointerY - farTrail.y) > 11);
  cursorFrame = moving ? requestAnimationFrame(followPointer) : 0;
}

function hideCursor() {
  page.classList.remove('has-custom-cursor', 'cursor-over-control', 'cursor-moving');
  cancelAnimationFrame(cursorFrame);
  cursorFrame = 0;
  clickPulse?.cancel();
}

document.addEventListener('pointermove', event => {
  if (!cursorPreference.matches || event.pointerType !== 'mouse' || event.target.closest('input, textarea, select, [contenteditable]')) {
    hideCursor();
    return;
  }

  pointerX = event.clientX;
  pointerY = event.clientY;
  positionCursor(cursorDot, pointerX, pointerY);

  if (!page.classList.contains('has-custom-cursor')) {
    for (const follower of cursorFollowers) {
      follower.x = pointerX;
      follower.y = pointerY;
      positionCursor(follower.element, pointerX, pointerY);
    }
    page.classList.add('has-custom-cursor');
  }

  page.classList.toggle('cursor-over-control', Boolean(event.target.closest('a, button, label')));
  if (!cursorFrame) cursorFrame = requestAnimationFrame(followPointer);
}, { passive: true });

document.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || !page.classList.contains('has-custom-cursor')) return;

  positionCursor(cursorPulse, event.clientX, event.clientY);
  clickPulse?.cancel();
  clickPulse = cursorPulse.animate(
    [{ scale: 0.65, opacity: 0.85 }, { scale: 2.2, opacity: 0 }],
    { duration: 460, easing: 'cubic-bezier(0.18, 0.65, 0.4, 1)' },
  );
});

document.addEventListener('pointerout', event => {
  if (!event.relatedTarget) hideCursor();
});
document.addEventListener('pointercancel', hideCursor);
document.addEventListener('keydown', event => {
  if (event.key === 'Tab' || event.key === 'Escape') hideCursor();
});
window.addEventListener('blur', hideCursor);
cursorPreference.addEventListener('change', hideCursor);

const marquee = document.querySelector('#tech-marquee');
const marqueeTrack = marquee.querySelector('.marquee-track');
const marqueeCopy = marquee.querySelector('.marquee-items').cloneNode(true);
marqueeCopy.setAttribute('aria-hidden', 'true');
marqueeTrack.append(marqueeCopy);
marquee.setAttribute('data-animated', '');
const motionPreference = window.matchMedia('(prefers-reduced-motion: no-preference)');
function updateMarqueeFocus() {
  if (motionPreference.matches) {
    marquee.tabIndex = 0;
  } else {
    marquee.removeAttribute('tabindex');
  }
}
updateMarqueeFocus();
motionPreference.addEventListener('change', updateMarqueeFocus);

const terminalForm = document.querySelector('#terminal-form');
const terminalInput = document.querySelector('#terminal-input');
const terminalOutput = document.querySelector('#terminal-output');
const terminalShortcuts = document.querySelector('#terminal-shortcuts');
const commandDescriptions = {
  projects: 'Explore featured work',
  experience: 'See internships',
  skills: 'List technical skills',
  credentials: 'See certifications and simulations',
  resume: 'Find the resume PDF',
  about: 'Read my background',
  contact: 'Find my email address',
  github: 'Find my GitHub profile',
  linkedin: 'Find my LinkedIn profile',
  clear: 'Clear the terminal',
};

function printLine(text, tone = 'val', href) {
  const line = document.createElement('div');
  line.className = `t-ol t-${tone}`;

  if (href) {
    const link = document.createElement('a');
    link.className = 't-lnk';
    link.href = href;
    link.textContent = text;
    line.append(link);
  } else {
    line.textContent = text;
  }

  terminalOutput.append(line);
}

function printLink(selector, label) {
  const link = document.querySelector(selector);
  printLine(label ?? link.textContent, 'val', link.href);
}

const commands = {
  help() {
    printLine('Available commands', 'ok');
    const list = document.createElement('dl');
    list.className = 't-help';
    for (const [command, description] of Object.entries(commandDescriptions)) {
      const row = document.createElement('div');
      const name = document.createElement('dt');
      const detail = document.createElement('dd');
      name.className = 't-key';
      name.textContent = command;
      detail.className = 't-val';
      detail.textContent = description;
      row.append(name, detail);
      list.append(row);
    }
    terminalOutput.append(list);
  },
  about() {
    printLine(document.querySelector('#about-summary').textContent);
  },
  skills() {
    document.querySelectorAll('.s-chip').forEach(skill => printLine(skill.textContent));
  },
  projects() {
    document.querySelectorAll('.featured-project-card').forEach(project => {
      const title = project.querySelector('.featured-p-title').textContent;
      const role = project.querySelector('.featured-p-role').textContent;
      printLine(`${title} | ${role}`, 'val', `#${project.id}`);
    });
  },
  experience() {
    document.querySelectorAll('.exp-card').forEach(card => {
      const title = card.querySelector('.exp-title').textContent;
      const company = card.querySelector('.exp-company').textContent;
      const date = card.querySelector('.exp-date').textContent;
      printLine(`${title} · ${company} · ${date}`);
      printLine(card.querySelector('.exp-project-title').textContent, 'key', `#${card.id}`);
    });
  },
  credentials() {
    document.querySelectorAll('.credential-card').forEach(card => {
      const title = card.querySelector('.credential-name').textContent;
      const issuer = card.querySelector('.credential-issuer').textContent;
      printLine(`${title} · ${issuer}`);
    });
  },
  resume() {
    printLink('#resume-link', 'Open Gourav Singh’s resume (PDF)');
  },
  github() {
    printLink('#github-link', 'Open GitHub profile');
  },
  linkedin() {
    printLink('#linkedin-link', 'Open LinkedIn profile');
  },
  contact() {
    printLink('#email-link');
  },
  clear() {
    terminalOutput.replaceChildren();
  },
};

function runCommand(value) {
  const command = value.trim().toLowerCase();
  terminalInput.value = '';
  if (!command) return;

  terminalOutput.setAttribute('aria-live', 'polite');
  printLine(`gourav@portfolio:~$ ${command}`, 'key');
  if (Object.hasOwn(commands, command)) {
    commands[command]();
  } else {
    printLine(`Unknown command: ${command}. Type help for the command list.`, 'err');
  }
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

commands.help();
terminalShortcuts.hidden = false;

terminalForm.addEventListener('submit', event => {
  event.preventDefault();
  runCommand(terminalInput.value);
});

terminalShortcuts.addEventListener('click', event => {
  const button = event.target.closest('button[data-command]');
  if (button) runCommand(button.dataset.command);
});

const projectVideos = document.querySelectorAll('.project-film video');
const filmSoundObserver = new IntersectionObserver(entries => {
  for (const { target: video, isIntersecting } of entries) {
    if (!isIntersecting) video.muted = true;
  }
});

for (const video of projectVideos) {
  const soundButton = video.parentElement.querySelector('[data-film-sound]');
  const title = video.getAttribute('aria-label');

  function updateSoundControl() {
    const sound = video.muted ? 'Unmute' : 'Mute';
    soundButton.setAttribute('aria-label', `${sound} ${title}`);
    soundButton.toggleAttribute('data-muted', video.muted);
    soundButton.title = sound;
  }

  soundButton.addEventListener('click', () => {
    if (video.muted) {
      for (const other of projectVideos) {
        if (other !== video) other.muted = true;
      }
    }
    video.muted = !video.muted;
    if (video.paused) video.play().catch(updateSoundControl);
    updateSoundControl();
  });

  video.addEventListener('volumechange', updateSoundControl);
  filmSoundObserver.observe(video);
  updateSoundControl();
  soundButton.hidden = false;
}

const contactProfiles = document.querySelector('.contact-socials');
const profileObserver = new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  contactProfiles.classList.add('profiles-in-view');
  observer.disconnect();
}, { threshold: 0.5 });
profileObserver.observe(contactProfiles);

const copyEmail = document.querySelector('#copy-email');
if (navigator.clipboard?.writeText) {
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    const email = document.querySelector('#email-link');
    const status = document.querySelector('#copy-status');
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      status.textContent = 'Email address copied.';
    } catch {
      status.textContent = 'Couldn’t copy automatically. Select the address to copy it.';
    }
  });
}

document.querySelector('#contact-form').addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  const subject = encodeURIComponent(fields.get('subject').trim());
  const body = encodeURIComponent(`${fields.get('message').trim()}\n\nFrom: ${fields.get('name').trim()} (${fields.get('email').trim()})`);
  window.location.href = `${event.currentTarget.action}?subject=${subject}&body=${body}`;
});
