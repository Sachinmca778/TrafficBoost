// ============================================================
// TrafficBoost – Main JavaScript (API version)
// ============================================================

const API_BASE = '/api';

/* ── Storage helpers ── */

async function getPosts() {
  try {
    const res = await fetch(`${API_BASE}/posts`);
    if (!res.ok) throw new Error('Failed to fetch posts');
    return await res.json();
  } catch (error) {
    console.error(error);
    return []; // Return empty if backend is down
  }
}

async function subscribe(email) {
  try {
    const res = await fetch(`${API_BASE}/subscribers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    if (!res.ok) throw new Error('Failed to subscribe');
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

/* ── Header scroll effect ── */
function initHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
  });
}

/* ── Mobile nav toggle ── */
function initNav() {
  const toggle = document.getElementById('nav-toggle');
  const links  = document.getElementById('nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', links.classList.contains('open'));
  });

  // Close on link click
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => links.classList.remove('open'));
  });

  // Highlight current page
  const path = window.location.pathname.split('/').filter(Boolean).pop() || 'index.html';
  links.querySelectorAll('a').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (href.includes(path) || (path === 'index.html' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
}

/* ── Scroll animations ── */
function initAnimations() {
  const els = document.querySelectorAll('[data-animate]');
  if (!els.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('animated');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  els.forEach(el => observer.observe(el));
}

/* ── Cookie banner ── */
function initCookieBanner() {
  if (localStorage.getItem('tb_cookies_accepted')) return;
  const banner = document.getElementById('cookie-banner');
  if (!banner) return;

  setTimeout(() => banner.classList.add('show'), 1500);

  document.getElementById('cookie-accept')?.addEventListener('click', () => {
    localStorage.setItem('tb_cookies_accepted', '1');
    banner.classList.remove('show');
  });

  document.getElementById('cookie-decline')?.addEventListener('click', () => {
    banner.classList.remove('show');
  });
}

/* ── Newsletter form ── */
function initNewsletter() {
  document.querySelectorAll('.subscribe-form, .footer-newsletter-form').forEach(form => {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const btn = form.querySelector('button');
      if (!input?.value) return;

      const originalText = btn.textContent;
      btn.textContent = '...';
      btn.disabled = true;

      const success = await subscribe(input.value);
      
      if (success) {
        showToast('🎉 Thanks for subscribing!', 'success');
        input.value = '';
      } else {
        showToast('Error subscribing. Try again.', 'error');
      }
      
      btn.textContent = originalText;
      btn.disabled = false;
    });
  });
}

/* ── Toast notification ── */
function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✓' : '✕'}</span> ${message}`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all .3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/* ── Render blog posts on homepage ── */
async function renderHomePosts() {
  const grid = document.getElementById('home-posts-grid');
  if (!grid) return;

  const allPosts = await getPosts();
  const posts = allPosts.slice(0, 2);

  if (!posts.length) {
    grid.innerHTML = `<div class="empty-state">
      <div class="icon">📝</div>
      <h3>No Posts Yet</h3>
      <p>Check back soon for expert SEO tips!</p>
    </div>`;
    return;
  }

  grid.innerHTML = posts.map(post => renderPostCard(post)).join('');
}

/* ── Render all posts on blog page ── */
async function renderBlogPosts(filter = 'All') {
  const grid = document.getElementById('blog-posts-grid');
  if (!grid) return;

  // Show loading skeleton
  grid.innerHTML = `
    <div class="post-card" style="min-height:200px"><div class="post-card-img-placeholder skeleton" style="height:200px"></div><div class="post-card-body"><div class="skeleton" style="height:16px;width:60%;margin-bottom:12px"></div><div class="skeleton" style="height:20px;width:90%;margin-bottom:8px"></div></div></div>
    <div class="post-card" style="min-height:200px"><div class="post-card-img-placeholder skeleton" style="height:200px"></div><div class="post-card-body"><div class="skeleton" style="height:16px;width:60%;margin-bottom:12px"></div><div class="skeleton" style="height:20px;width:90%;margin-bottom:8px"></div></div></div>
  `;

  let posts = await getPosts();
  if (filter !== 'All') {
    posts = posts.filter(p => p.category === filter);
  }

  if (!posts.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="icon">🔍</div>
      <h3>No Posts in "${filter}"</h3>
      <p>Try a different category or check back later.</p>
    </div>`;
    return;
  }

  grid.innerHTML = posts.map(post => renderPostCard(post)).join('');
  initAnimations();
}

function renderPostCard(post) {
  const emoji = getCategoryEmoji(post.category);
  return `
  <article class="post-card" data-animate>
    <div class="post-card-img-placeholder">${emoji}</div>
    <div class="post-card-body">
      <div class="post-card-meta">
        <span class="post-cat">${post.category || 'General'}</span>
        <span class="post-date">📅 ${post.date}</span>
      </div>
      <h3 class="post-card-title">
        <a href="post.html?id=${post.id}">${post.title}</a>
      </h3>
      <p class="post-card-excerpt">${post.excerpt}</p>
      <div class="post-card-footer">
        <a href="post.html?id=${post.id}" class="read-more">
          Read More
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </a>
        <div class="author-chip">
          <div class="author-avatar">${(post.author || 'TB').charAt(0)}</div>
          ${post.author || 'TrafficBoost'}
        </div>
      </div>
    </div>
  </article>`;
}

function getCategoryEmoji(cat) {
  const map = {
    'SEO': '🔍',
    'Traffic': '📈',
    'WordPress': '⚙️',
    'AdSense': '💰',
    'Social': '📱',
    'General': '📝'
  };
  return map[cat] || '📝';
}

/* ── Single post page ── */
async function renderSinglePost() {
  const wrapper = document.getElementById('post-wrapper');
  if (!wrapper) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) { window.location.href = 'blog.html'; return; }

  const posts = await getPosts();
  const post  = posts.find(p => p.id === id);

  if (!post) {
    wrapper.innerHTML = `<div class="empty-state" style="padding:80px 0">
      <div class="icon">😕</div>
      <h3>Post Not Found</h3>
      <p><a href="blog.html" style="color:var(--clr-primary)">← Back to Blog</a></p>
    </div>`;
    return;
  }

  document.title = `${post.title} – TrafficBoost`;

  wrapper.innerHTML = `
    <div class="article-layout container">
      <article class="article-content">
        <div class="post-card-meta" style="margin-bottom:20px">
          <span class="post-cat">${post.category || 'General'}</span>
          <span class="post-date">📅 ${post.date}</span>
        </div>
        <h1 style="font-size:clamp(26px,3.5vw,40px);margin-bottom:24px;line-height:1.2">${post.title}</h1>
        <div class="author-chip" style="margin-bottom:32px;padding-bottom:24px;border-bottom:1px solid rgba(83,130,45,.12)">
          <div class="author-avatar">${(post.author || 'TB').charAt(0)}</div>
          <div>
            <div style="font-weight:600">${post.author || 'TrafficBoost'}</div>
            <div style="font-size:12px;color:var(--clr-muted)">Author</div>
          </div>
        </div>
        ${post.content}
      </article>
      <aside>
        <div class="sidebar-widget">
          <h3>Categories</h3>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${['SEO','Traffic','WordPress','AdSense','Social'].map(c =>
              `<a href="blog.html?cat=${c}" class="read-more">${getCategoryEmoji(c)} ${c}</a>`
            ).join('')}
          </div>
        </div>
        <div class="sidebar-widget">
          <h3>Recent Posts</h3>
          <div style="display:flex;flex-direction:column;gap:12px">
            ${posts.slice(0,4).map(p =>
              `<a href="post.html?id=${p.id}" style="font-size:14px;color:var(--clr-text);display:block;transition:var(--transition)"
                 onmouseover="this.style.color='var(--clr-primary)'" onmouseout="this.style.color='var(--clr-text)'">${p.title}</a>`
            ).join('')}
          </div>
        </div>
        <div class="sidebar-widget" style="background:var(--clr-primary);border:none">
          <h3 style="color:white">Subscribe</h3>
          <p style="font-size:14px;color:rgba(255,255,255,.8);margin-bottom:16px">Get weekly SEO & traffic tips.</p>
          <form class="subscribe-form" style="flex-direction:column;gap:10px" onsubmit="sidebarSubscribe(event)">
            <input type="email" placeholder="Your email" required style="padding:10px 14px;border:none;border-radius:8px;font-size:14px;width:100%">
            <button type="submit" class="btn btn-white" style="justify-content:center;width:100%;padding:10px">Subscribe</button>
          </form>
        </div>
      </aside>
    </div>`;
}

window.sidebarSubscribe = async function(e) {
  e.preventDefault();
  const input = e.target.querySelector('input');
  const btn = e.target.querySelector('button');
  
  btn.textContent = '...';
  const success = await subscribe(input.value);
  
  if (success) {
    showToast('🎉 Subscribed successfully!', 'success');
    e.target.reset();
  } else {
    showToast('Error. Try again.', 'error');
  }
  btn.textContent = 'Subscribe';
};

/* ── Filter buttons on blog page ── */
function initBlogFilters() {
  const btns = document.querySelectorAll('.filter-btn');
  if (!btns.length) return;

  const params = new URLSearchParams(window.location.search);
  const cat    = params.get('cat') || 'All';

  btns.forEach(btn => {
    if (btn.dataset.cat === cat) {
      btn.classList.add('active');
    }
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderBlogPosts(btn.dataset.cat);
    });
  });

  renderBlogPosts(cat);
}

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initNav();
  initAnimations();
  initCookieBanner();
  initNewsletter();
  renderHomePosts();
  renderSinglePost();
  initBlogFilters();
});
