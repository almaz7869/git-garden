(() => {
  const initialFiles = {
    'README.md': '# My little garden\n\nA place for ideas to grow.\n',
    'garden.py': 'plants = ["sage", "mint"]\n\ndef water(name):\n    return f"Watering {name} 🌱"\n\nfor plant in plants:\n    print(water(plant))\n',
    'notes.txt': 'Next: add a sunny window.\n'
  };
  const el = (id) => document.getElementById(id);
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const shortId = () => Math.random().toString(16).slice(2, 9);
  let commits, branches, currentBranch, working, staged, selectedFile = 'README.md', toastTimer;

  const seed = () => {
    const first = { id: 'a1b2c3d', message: 'Plant the first seed', author: 'you', time: Date.now() - 60000, parents: [], files: clone(initialFiles) };
    commits = [first]; branches = { main: first.id }; currentBranch = 'main'; working = clone(first.files); staged = {};
    render(); setCommand('git status');
  };
  const findCommit = (id) => commits.find((item) => item.id === id);
  const head = () => findCommit(branches[currentBranch]);
  const same = (left, right) => left === right;
  const dirtyFiles = () => Object.keys(working).filter((name) => !same(working[name], head().files[name]));
  const setCommand = (command) => { el('command-text').textContent = command; };

  function render() {
    const names = Object.keys(working).sort();
    if (!names.includes(selectedFile)) selectedFile = names[0];
    el('file-select').innerHTML = names.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
    el('file-select').value = selectedFile;
    el('file-editor').value = working[selectedFile] || '';
    const changed = dirtyFiles().includes(selectedFile);
    const isStaged = Object.hasOwn(staged, selectedFile);
    el('file-state').textContent = isStaged ? 'STAGED' : changed ? 'MODIFIED' : 'CLEAN';
    el('file-state').className = `file-state${changed || isStaged ? ' changed' : ''}`;
    el('stage-button').textContent = isStaged ? '✓ Staged' : '＋ Stage file';
    el('stage-button').disabled = !changed || isStaged;
    el('staged-count').textContent = `${Object.keys(staged).length} file${Object.keys(staged).length === 1 ? '' : 's'}`;
    const stagedNames = Object.keys(staged);
    el('staged-list').innerHTML = stagedNames.length ? stagedNames.map((name) => `<div class="staged-file"><span>＋ ${escapeHtml(name)}</span><button data-unstage="${escapeHtml(name)}">Unstage</button></div>`).join('') : '<span class="muted">Nothing staged yet.</span>';
    el('commit-button').disabled = !stagedNames.length || !el('commit-message').value.trim();
    el('branch-pill').textContent = `⑂ ${currentBranch}`;
    el('branch-select').innerHTML = Object.keys(branches).sort().map((name) => `<option value="${escapeHtml(name)}">⑂ ${escapeHtml(name)}</option>`).join('');
    el('branch-select').value = currentBranch;
    renderMap();
  }

  function renderMap() {
    const names = Object.keys(branches).sort((a, b) => a === 'main' ? -1 : b === 'main' ? 1 : a.localeCompare(b));
    el('commit-map').innerHTML = names.map((branch) => {
      const history = []; let cursor = findCommit(branches[branch]);
      const seen = new Set();
      while (cursor && !seen.has(cursor.id)) { history.push(cursor); seen.add(cursor.id); cursor = findCommit(cursor.parents[0]); }
      history.reverse();
      const lane = branch === 'main' ? 'branch-lane' : 'branch-lane feature-lane';
      const nodes = history.map((item) => `<div class="commit-node${item.id === branches[branch] && branch === currentBranch ? ' is-head' : ''}"><div class="node-content"><span class="node-message">${escapeHtml(item.message)}</span><span class="node-hash">${item.id}</span>${item.id === branches[branch] ? `<span class="node-branch">${escapeHtml(branch)}${branch === currentBranch ? ' · HEAD' : ''}</span>` : ''}</div></div>`).join('');
      return `<div class="${lane}">${nodes || '<div class="empty-branch">No commits yet</div>'}</div>`;
    }).join('');
  }

  function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
  function toast(message) { const node = el('toast'); node.textContent = message; node.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('show'), 2300); }
  function showDialog(title, copy, actions, content = '') {
    el('dialog-content').innerHTML = `<h2 class="dialog-content-title">${title}</h2><p class="dialog-copy">${copy}</p>${content}`;
    el('dialog-actions').innerHTML = actions; el('app-dialog').showModal();
  }
  function commonBase(leftId, rightId) {
    const ancestors = (id) => { const seen = new Set(); const queue = [id]; while (queue.length) { const next = findCommit(queue.shift()); if (!next || seen.has(next.id)) continue; seen.add(next.id); queue.push(...next.parents); } return seen; };
    const leftAncestors = ancestors(leftId); let cursor = findCommit(rightId);
    while (cursor) { if (leftAncestors.has(cursor.id)) return cursor; cursor = cursor.parents.length ? findCommit(cursor.parents[0]) : null; }
    return null;
  }
  function isAncestor(ancestorId, descendantId) { let cursor = findCommit(descendantId); const seen = new Set(); while (cursor && !seen.has(cursor.id)) { if (cursor.id === ancestorId) return true; seen.add(cursor.id); cursor = cursor.parents.length ? findCommit(cursor.parents[0]) : null; } return false; }

  el('file-select').addEventListener('change', (event) => { selectedFile = event.target.value; render(); setCommand(`git diff -- ${selectedFile}`); });
  el('file-editor').addEventListener('input', () => { const changed = el('file-editor').value !== working[selectedFile]; el('file-state').textContent = changed ? 'UNSAVED' : 'CLEAN'; el('file-state').className = `file-state${changed ? ' changed' : ''}`; });
  el('save-button').addEventListener('click', () => { working[selectedFile] = el('file-editor').value; render(); setCommand(`git diff -- ${selectedFile}`); toast(`${selectedFile} saved as a working change`); });
  el('stage-button').addEventListener('click', () => { if (working[selectedFile] === head().files[selectedFile]) return; staged[selectedFile] = working[selectedFile]; render(); setCommand(`git add ${selectedFile}`); toast(`${selectedFile} added to the staging area`); });
  el('staged-list').addEventListener('click', (event) => { const name = event.target.dataset.unstage; if (!name) return; delete staged[name]; render(); setCommand(`git restore --staged ${name}`); });
  el('commit-message').addEventListener('input', render);
  el('commit-button').addEventListener('click', () => {
    const message = el('commit-message').value.trim(); if (!message || !Object.keys(staged).length) return;
    const files = clone(head().files); Object.entries(staged).forEach(([name, value]) => { files[name] = value; working[name] = value; });
    const item = { id: shortId(), message, author: 'you', time: Date.now(), parents: [head().id], files };
    commits.push(item); branches[currentBranch] = item.id; staged = {}; el('commit-message').value = '';
    render(); setCommand(`git commit -m "${message.replaceAll('"', '\\"')}"`); toast(`Commit ${item.id} added to ${currentBranch}`);
  });
  el('branch-select').addEventListener('change', (event) => {
    const next = event.target.value;
    if (Object.keys(staged).length || dirtyFiles().length || el('file-editor').value !== working[selectedFile]) { event.target.value = currentBranch; toast('Stage or clean up your workspace before switching branches'); return; }
    currentBranch = next; working = clone(head().files); render(); setCommand(`git switch ${currentBranch}`); toast(`Now on ${currentBranch}`);
  });
  el('new-branch-button').addEventListener('click', () => {
    showDialog('Grow a new branch', 'A branch starts from the commit you are on now. Give your idea a short name.', '<button class="button secondary" value="cancel">Cancel</button><button class="button primary" id="create-branch" type="button">Create branch</button>', '<input id="branch-name" class="dialog-input" placeholder="e.g. feature/sunny-window" maxlength="32"><div class="branch-tip">Use letters, numbers, /, _ or -.</div>');
    el('create-branch').addEventListener('click', () => {
      const name = el('branch-name').value.trim();
      if (!/^[a-zA-Z0-9][a-zA-Z0-9/_-]{0,31}$/.test(name)) { toast('Enter a valid branch name'); return; }
      if (branches[name]) { toast('That branch already exists'); return; }
      branches[name] = head().id; currentBranch = name; working = clone(head().files); el('app-dialog').close(); render(); setCommand(`git switch -c ${name}`); toast(`Branch ${name} created`);
    });
    setTimeout(() => el('branch-name').focus(), 20);
  });
  el('merge-button').addEventListener('click', () => {
    const sources = Object.keys(branches).filter((name) => name !== currentBranch);
    if (!sources.length) { toast('Create another branch before merging'); setCommand('git branch'); return; }
    showDialog('Bring a branch into this one', `Choose a branch to merge into <b>${escapeHtml(currentBranch)}</b>.`, '<button class="button secondary" value="cancel">Cancel</button><button class="button primary" id="do-merge" type="button">Merge branch</button>', `<select id="merge-source" class="dialog-select">${sources.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('')}</select>`);
    el('do-merge').addEventListener('click', () => {
      const source = el('merge-source').value; const ours = head(); const theirs = findCommit(branches[source]);
      if (isAncestor(theirs.id, ours.id)) { el('app-dialog').close(); setCommand(`git merge ${source}`); toast(`${source} is already included`); return; }
      if (isAncestor(ours.id, theirs.id)) {
        branches[currentBranch] = theirs.id; working = clone(theirs.files); staged = {}; el('app-dialog').close(); render(); setCommand(`git merge ${source}`); toast(`Fast-forwarded ${currentBranch} to ${source}`); return;
      }
      const base = commonBase(ours.id, theirs.id); const mergedFiles = clone(ours.files); const conflicts = [];
      const allNames = new Set([...Object.keys(base.files), ...Object.keys(ours.files), ...Object.keys(theirs.files)]);
      for (const name of allNames) {
        const baseText = base.files[name]; const ourText = ours.files[name]; const theirText = theirs.files[name];
        const sourceChanged = theirText !== baseText; const oursChanged = ourText !== baseText;
        if (sourceChanged && oursChanged && theirText !== ourText) conflicts.push(name);
        else if (sourceChanged) { if (theirText === undefined) delete mergedFiles[name]; else mergedFiles[name] = theirText; }
      }
      if (conflicts.length) { el('app-dialog').close(); toast(`Merge conflict in ${conflicts.join(', ')} — edit one branch and try again`); setCommand(`git merge ${source}  # conflict`); return; }
      const item = { id: shortId(), message: `Merge ${source} into ${currentBranch}`, author: 'you', time: Date.now(), parents: [ours.id, theirs.id], files: mergedFiles };
      commits.push(item); branches[currentBranch] = item.id; working = clone(mergedFiles); staged = {}; el('app-dialog').close(); render(); setCommand(`git merge ${source}`); toast(`Merged ${source} into ${currentBranch}`);
    });
  });
  el('copy-command').addEventListener('click', async () => { try { await navigator.clipboard.writeText(el('command-text').textContent); toast('Git command copied'); } catch { toast('Copy is unavailable in this browser'); } });
  el('reset-button').addEventListener('click', () => { seed(); toast('Garden reset to its first commit'); });
  el('help-button').addEventListener('click', () => showDialog('A tiny Git sandbox', 'This project simulates the Git workbench in your browser. Save edits to create working changes, stage the files you want, then commit. Branching and merging update the visual history and show the matching Git command.', '<button class="button primary" value="close">Got it</button>', '<div class="branch-tip">Practice safely here—no local files or repositories are changed.</div>'));
  el('app-dialog').addEventListener('click', (event) => { if (event.target === el('app-dialog')) el('app-dialog').close(); });
  seed();
})();
