import { JOBS } from './content.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normaliseJob(job, index) {
  if (!job || typeof job !== 'object') return null;
  const title = String(job.title || '').trim();
  if (!title) return null;
  return {
    id: String(job.id || `JOB-${index + 1}`),
    title,
    department: String(job.department || 'General').trim(),
    type: String(job.type || 'Full-time').trim(),
    location: String(job.location || 'Hyderabad, Telangana').trim(),
    experience: String(job.experience || '').trim(),
    summary: String(job.summary || '').trim(),
    responsibilities: Array.isArray(job.responsibilities) ? job.responsibilities.filter(Boolean).map(String) : [],
    requirements: Array.isArray(job.requirements) ? job.requirements.filter(Boolean).map(String) : [],
    applyEmail: String(job.applyEmail || 'asfinancialservicesandsolution@gmail.com').trim(),
    applyPhone: String(job.applyPhone || '+91 91827 03079').trim(),
    active: job.active !== false,
    published: job.published !== false,
    order: Number(job.order || index + 1)
  };
}

function jobCard(job) {
  const meta = [job.type, job.location, job.experience].filter(Boolean);
  const responsibilities = job.responsibilities.slice(0, 3);
  const requirements = job.requirements.slice(0, 3);
  return `
    <article class="career-card" data-reveal>
      <div class="career-card__top">
        <span class="career-card__dept">${esc(job.department || 'Open role')}</span>
        <span class="career-card__type">${esc(job.type || 'Full-time')}</span>
      </div>
      <h3 class="career-card__title">${esc(job.title)}</h3>
      <p class="career-card__meta">${esc(meta.join(' • '))}</p>
      ${job.summary ? `<p class="career-card__summary">${esc(job.summary)}</p>` : ''}
      ${responsibilities.length ? `
        <div class="career-card__block">
          <p class="career-card__label">What you'll do</p>
          <ul class="career-card__list">${responsibilities.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        </div>` : ''}
      ${requirements.length ? `
        <div class="career-card__block">
          <p class="career-card__label">What we're looking for</p>
          <ul class="career-card__list career-card__list--muted">${requirements.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        </div>` : ''}
      <div class="career-card__actions">
        <a class="btn btn--primary" href="#applyTitle">Apply now <span class="btn__arrow" aria-hidden="true">→</span></a>
        <a class="text-link" href="tel:${esc(job.applyPhone.replace(/[^\d+]/g, ''))}">Call ${esc(job.applyPhone)}</a>
      </div>
    </article>`;
}

function renderJobs(jobs) {
  const list = document.getElementById('jobsList');
  const empty = document.getElementById('jobsEmpty');
  if (!list) return;
  const visible = (Array.isArray(jobs) ? jobs : [])
    .map(normaliseJob)
    .filter((job) => job && job.active && job.published)
    .sort((a, b) => (a.order - b.order) || a.title.localeCompare(b.title));

  if (!visible.length) {
    list.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';
  list.innerHTML = visible.map(jobCard).join('');
}

async function loadJobs() {
  try {
    const res = await fetch('/api/content', { headers: { 'Accept': 'application/json' } });
    if (!res.ok) throw new Error('content fetch failed');
    const data = await res.json();
    const jobs = Array.isArray(data.jobs) && data.jobs.length ? data.jobs : JOBS;
    renderJobs(jobs);
  } catch (_) {
    renderJobs(JOBS);
  }
}

export function initCareersPage() {
  loadJobs();
}
