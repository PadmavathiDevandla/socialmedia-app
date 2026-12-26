(function () {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (!user) {
    window.location.href = '/login.html';
    return;
  }

  // Header
  document.getElementById('userName').textContent = user.fullName;
  document.getElementById('avatar').textContent = (user.fullName || '?')
    .trim().charAt(0).toUpperCase();

  document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('user');
    window.location.href = '/login.html';
  });

  // Helpers
  const escapeHtml = (str) => String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  const timeAgo = (iso) => {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  };

  const postsContainer = document.getElementById('postsContainer');

  function renderPost(post) {
    const initial = (post.author.fullName || '?').trim().charAt(0).toUpperCase();
    return `
      <article class="post-card">
        <div class="post-header">
          <div class="avatar">${escapeHtml(initial)}</div>
          <div class="meta">
            <div class="name">${escapeHtml(post.author.fullName)}</div>
            <div class="handle">@${escapeHtml(post.author.username)}</div>
          </div>
        </div>
        <div class="post-content">${escapeHtml(post.content)}</div>
        <div class="post-footer">${timeAgo(post.createdAt)}</div>
      </article>
    `;
  }

  async function loadPosts() {
    try {
      const res = await fetch('/api/posts');
      const posts = await res.json();

      if (!posts.length) {
        postsContainer.innerHTML =
          '<div class="empty-state">No posts yet. Be the first to share something! 🎉</div>';
        return;
      }
      postsContainer.innerHTML = posts.map(renderPost).join('');
    } catch (err) {
      postsContainer.innerHTML =
        '<div class="empty-state">Failed to load posts.</div>';
    }
  }

  // Post composer
  const postBtn = document.getElementById('postBtn');
  const postContent = document.getElementById('postContent');

  postBtn.addEventListener('click', async () => {
    const content = postContent.value.trim();
    if (!content) return;

    postBtn.disabled = true;
    postBtn.textContent = 'Sharing...';

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, content })
      });

      if (res.ok) {
        postContent.value = '';
        await loadPosts();
      } else {
        const err = await res.json();
        alert(err.error || 'Could not create post');
      }
    } catch (e) {
      alert('Network error. Could not create post.');
    } finally {
      postBtn.disabled = false;
      postBtn.textContent = 'Share';
    }
  });

  // Auto-refresh posts every 15s
  loadPosts();
  setInterval(loadPosts, 15000);
})();
