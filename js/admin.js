// ============================================================
// TrafficBoost – Admin Panel JavaScript (API version)
// ============================================================

const API_BASE = '/api';
const ADMIN_PASS_KEY  = 'tb_admin_pass';
const ADMIN_SESSION   = 'tb_admin_session';
const DEFAULT_PASSWORD = 'admin123';

/* ═══════════════════════════════
   LOGIN
═══════════════════════════════ */
function checkLogin() {
  return sessionStorage.getItem(ADMIN_SESSION) === 'true';
}

function login(password) {
  const stored = localStorage.getItem(ADMIN_PASS_KEY) || DEFAULT_PASSWORD;
  if (password === stored) {
    sessionStorage.setItem(ADMIN_SESSION, 'true');
    return true;
  }
  return false;
}

function logout() {
  sessionStorage.removeItem(ADMIN_SESSION);
  location.reload();
}

/* ═══════════════════════════════
   API FETCH HELPERS
═══════════════════════════════ */
async function getPosts() {
  try {
    const res = await fetch(`${API_BASE}/posts`);
    if (!res.ok) throw new Error('API Error');
    return await res.json();
  } catch (err) {
    console.error(err);
    showToast('Failed to load posts from database', 'error');
    return [];
  }
}

async function getSubscribers() {
  try {
    const res = await fetch(`${API_BASE}/subscribers`);
    if (!res.ok) throw new Error('API Error');
    return await res.json();
  } catch (err) {
    console.error(err);
    return [];
  }
}

function generateId() {
  return 'post-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

function generateSlug(title) {
  return title.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

/* ═══════════════════════════════
   UI HELPERS
═══════════════════════════════ */
let editingPostId = null;

function showToast(msg, type = 'success') {
  document.querySelectorAll('.admin-toast').forEach(t => t.remove());
  const toast = document.createElement('div');
  toast.className = `admin-toast ${type}`;
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  toast.innerHTML = `<span>${icons[type] || '✓'}</span> ${msg}`;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all .3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function setSection(id) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
  document.querySelectorAll('.sidebar-link').forEach(l => {
    l.classList.toggle('active', l.dataset.section === id);
  });
  document.querySelector('.topbar-title').textContent = {
    'section-dashboard': 'Dashboard',
    'section-posts':     'All Posts',
    'section-new-post':  'New Post',
    'section-subscribers': 'Subscribers',
    'section-settings':  'Settings'
  }[id] || '';
}

/* ═══════════════════════════════
   DASHBOARD
═══════════════════════════════ */
async function renderDashboard() {
  const posts = await getPosts();
  const subs  = await getSubscribers();

  document.getElementById('stat-posts').textContent    = posts.length;
  document.getElementById('stat-subs').textContent     = subs.length;
  document.getElementById('stat-cats').textContent     = [...new Set(posts.map(p => p.category))].length;
  document.getElementById('stat-featured').textContent = posts.filter(p => p.featured).length;

  const tbody = document.getElementById('recent-posts-body');
  if (!posts.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--admin-muted)">No posts found</td></tr>`;
    return;
  }
  
  tbody.innerHTML = posts.slice(0, 5).map(p => `
    <tr>
      <td class="post-title-cell">
        <a href="post.html?id=${p.id}" target="_blank">${p.title}</a>
      </td>
      <td><span class="cat-badge cat-${p.category}">${p.category}</span></td>
      <td style="color:var(--admin-muted)">${p.date}</td>
      <td>
        <div class="table-actions">
          <button class="action-btn action-edit" onclick="editPost('${p.id}')">Edit</button>
          <button class="action-btn action-delete" onclick="confirmDelete('${p.id}')">Delete</button>
        </div>
      </td>
    </tr>`).join('');
}

/* ═══════════════════════════════
   ALL POSTS
═══════════════════════════════ */
async function renderPostsTable() {
  const posts = await getPosts();
  const tbody = document.getElementById('posts-table-body');
  const count = document.getElementById('posts-count');
  count.textContent = posts.length;
  document.getElementById('posts-badge').textContent = posts.length;

  if (!posts.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="admin-empty"><div class="icon">📝</div><h3>No Posts Yet</h3><p>Create your first post to get started.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = posts.map(p => `
    <tr>
      <td class="post-title-cell" style="max-width:320px">
        <a href="post.html?id=${p.id}" target="_blank">${p.title}</a>
        ${p.featured ? '<span style="background:rgba(237,137,54,.2);color:#fbd38d;font-size:10px;padding:2px 8px;border-radius:50px;font-weight:700;margin-left:8px">⭐ FEATURED</span>' : ''}
      </td>
      <td><span class="cat-badge cat-${p.category}">${p.category || 'General'}</span></td>
      <td style="color:var(--admin-muted);font-size:13px">${p.date}</td>
      <td style="color:var(--admin-muted);font-size:13px">${p.author || 'TrafficBoost'}</td>
      <td>
        <div class="table-actions">
          <button class="action-btn action-edit" onclick="editPost('${p.id}')">✏️ Edit</button>
          <button class="action-btn action-delete" onclick="confirmDelete('${p.id}')">🗑️ Delete</button>
        </div>
      </td>
    </tr>`).join('');
}

/* ═══════════════════════════════
   NEW POST / EDIT POST
═══════════════════════════════ */
function showNewPostForm() {
  editingPostId = null;
  clearPostForm();
  document.getElementById('post-form-title').textContent = '✍️ Create New Post';
  document.getElementById('post-submit-btn').textContent = 'Publish Post 🚀';
  setSection('section-new-post');
}

async function editPost(id) {
  const posts = await getPosts();
  const post = posts.find(p => p.id === id);
  if (!post) { showToast('Post not found', 'error'); return; }

  editingPostId = id;
  document.getElementById('post-form-title').textContent = '✏️ Edit Post';
  document.getElementById('post-submit-btn').textContent = 'Update Post ✓';

  document.getElementById('post-title').value    = post.title || '';
  document.getElementById('post-excerpt').value  = post.excerpt || '';
  document.getElementById('post-content').value  = post.content || '';
  document.getElementById('post-category').value = post.category || 'General';
  document.getElementById('post-author').value   = post.author || 'TrafficBoost';
  document.getElementById('post-date').value     = post.date || new Date().toLocaleDateString('en-US', {month:'long',day:'numeric',year:'numeric'});
  document.getElementById('post-featured').checked = post.featured || false;

  setSection('section-new-post');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function clearPostForm() {
  document.getElementById('post-title').value    = '';
  document.getElementById('post-excerpt').value  = '';
  document.getElementById('post-content').value  = '';
  document.getElementById('post-category').value = 'SEO';
  document.getElementById('post-author').value   = 'TrafficBoost';
  document.getElementById('post-date').value     = new Date().toLocaleDateString('en-US', {month:'long',day:'numeric',year:'numeric'});
  document.getElementById('post-featured').checked = false;
}

async function savePost(e) {
  e.preventDefault();

  const title    = document.getElementById('post-title').value.trim();
  const excerpt  = document.getElementById('post-excerpt').value.trim();
  const content  = document.getElementById('post-content').value.trim();
  const category = document.getElementById('post-category').value;
  const author   = document.getElementById('post-author').value.trim() || 'TrafficBoost';
  const date     = document.getElementById('post-date').value.trim() || new Date().toLocaleDateString('en-US', {month:'long',day:'numeric',year:'numeric'});
  const featured = document.getElementById('post-featured').checked;

  if (!title || !excerpt || !content) { 
    showToast('Please fill in all required fields', 'error'); 
    return; 
  }

  const btn = document.getElementById('post-submit-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  const payload = { title, slug: generateSlug(title), excerpt, content, category, author, date, featured };

  try {
    if (editingPostId) {
      await fetch(`${API_BASE}/posts?id=${editingPostId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      showToast('✅ Post updated successfully!', 'success');
    } else {
      payload.id = generateId();
      await fetch(`${API_BASE}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      showToast('🚀 Post published successfully!', 'success');
    }

    editingPostId = null;
    clearPostForm();
    await renderPostsTable();
    await renderDashboard();
    setSection('section-posts');
  } catch (err) {
    console.error(err);
    showToast('Failed to save post', 'error');
  } finally {
    btn.disabled = false;
  }
}

/* ═══════════════════════════════
   DELETE POST
═══════════════════════════════ */
let pendingDeleteId = null;

async function confirmDelete(id) {
  const posts = await getPosts();
  const post = posts.find(p => p.id === id);
  if (!post) return;

  pendingDeleteId = id;
  document.getElementById('delete-post-title').textContent = post.title;
  document.getElementById('delete-modal').classList.add('open');
}

async function doDelete() {
  if (!pendingDeleteId) return;
  
  try {
    await fetch(`${API_BASE}/posts?id=${pendingDeleteId}`, { method: 'DELETE' });
    showToast('🗑️ Post deleted.', 'info');
  } catch (err) {
    console.error(err);
    showToast('Failed to delete post', 'error');
  }

  pendingDeleteId = null;
  document.getElementById('delete-modal').classList.remove('open');
  await renderPostsTable();
  await renderDashboard();
}

function cancelDelete() {
  pendingDeleteId = null;
  document.getElementById('delete-modal').classList.remove('open');
}

/* ═══════════════════════════════
   SUBSCRIBERS
═══════════════════════════════ */
async function renderSubscribers() {
  const subs = await getSubscribers();
  document.getElementById('subs-count').textContent = subs.length;
  document.getElementById('subs-badge').textContent = subs.length;
  
  const list = document.getElementById('subscribers-list');

  if (!subs.length) {
    list.innerHTML = `<div class="admin-empty"><div class="icon">📭</div><h3>No Subscribers Yet</h3><p>Subscribers will appear here when people sign up.</p></div>`;
    return;
  }

  list.innerHTML = subs.map(email => `
    <div class="subscriber-row">
      <div class="subscriber-email">📧 ${email}</div>
      <button class="action-btn action-delete" onclick="removeSubscriber('${email}')" style="padding:4px 10px;font-size:12px">Remove</button>
    </div>`).join('');
}

window.removeSubscriber = async function(email) {
  try {
    await fetch(`${API_BASE}/subscribers?email=${encodeURIComponent(email)}`, { method: 'DELETE' });
    showToast('Subscriber removed', 'info');
    renderSubscribers();
    renderDashboard();
  } catch (err) {
    console.error(err);
    showToast('Failed to remove subscriber', 'error');
  }
};

async function exportSubscribers() {
  const subs = await getSubscribers();
  if (!subs.length) { showToast('No subscribers to export', 'error'); return; }
  const csv  = 'Email\n' + subs.join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = 'trafficboost-subscribers.csv';
  a.click();
  showToast('✅ Exported ' + subs.length + ' subscribers', 'success');
}

/* ═══════════════════════════════
   SETTINGS
═══════════════════════════════ */
function saveSettings(e) {
  e.preventDefault();
  const newPass  = document.getElementById('new-password').value;
  const confirm  = document.getElementById('confirm-password').value;

  if (newPass) {
    if (newPass !== confirm) { showToast('Passwords do not match', 'error'); return; }
    if (newPass.length < 6)  { showToast('Password must be at least 6 characters', 'error'); return; }
    localStorage.setItem(ADMIN_PASS_KEY, newPass);
    showToast('🔐 Password changed successfully!', 'success');
  }

  document.getElementById('new-password').value     = '';
  document.getElementById('confirm-password').value = '';
}

/* ═══════════════════════════════
   INIT
═══════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  const loginScreen = document.getElementById('login-screen');
  const adminApp    = document.getElementById('admin-app');

  if (checkLogin()) {
    loginScreen.style.display = 'none';
    adminApp.style.display    = 'block';
    initAdmin();
  } else {
    loginScreen.style.display = 'flex';
    adminApp.style.display    = 'none';
  }

  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const pass = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');

    btn.textContent = 'Logging in...';
    btn.disabled = true;

    setTimeout(() => {
      if (login(pass)) {
        loginScreen.style.display = 'none';
        adminApp.style.display = 'block';
        initAdmin();
      } else {
        errEl.style.display = 'block';
        errEl.textContent = '❌ Incorrect password.';
        btn.textContent = 'Login';
        btn.disabled = false;
        document.getElementById('login-password').value = '';
      }
    }, 600);
  });
});

async function initAdmin() {
  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', () => setSection(link.dataset.section));
  });

  document.querySelectorAll('.quick-action-btn').forEach(btn => {
    btn.addEventListener('click', () => setSection(btn.dataset.section));
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) logout();
  });

  document.getElementById('post-form').addEventListener('submit', savePost);
  document.getElementById('new-post-btn')?.addEventListener('click', showNewPostForm);
  document.getElementById('new-post-btn-2')?.addEventListener('click', showNewPostForm);

  document.getElementById('post-cancel-btn').addEventListener('click', () => {
    editingPostId = null;
    clearPostForm();
    setSection('section-posts');
  });

  document.getElementById('post-title').addEventListener('input', (e) => {
    document.getElementById('post-slug-preview').textContent = generateSlug(e.target.value) || 'your-post-title';
  });

  document.getElementById('delete-confirm-btn').addEventListener('click', doDelete);
  document.getElementById('delete-cancel-btn').addEventListener('click', cancelDelete);

  document.getElementById('export-subs-btn')?.addEventListener('click', exportSubscribers);
  document.getElementById('settings-form').addEventListener('submit', saveSettings);

  // Initial load
  await renderDashboard();
  await renderPostsTable();
  await renderSubscribers();
  setSection('section-dashboard');
}

window.editPost = editPost;
window.confirmDelete = confirmDelete;
