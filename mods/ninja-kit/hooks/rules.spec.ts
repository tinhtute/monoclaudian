import { expect, test } from 'bun:test'

import { bypassed, COMPACT_RULES, RM, rmToTrash, TRASH_F, findToTrash, forceToLease, saferCommand, compactInstructions, guard, guardDeny, privateUrl, rmDeny } from './rules.ts'

test('RM matches rm as a command word', () => {
  for (const c of ['rm -rf build', 'cd x && rm a', 'sudo rm f', 'ls; rm a', 'a | xargs rm', '(rm a)', 'echo hi\nrm a', 'rm']) {
    expect(RM.test(c)).toBe(true)
  }
})

test('RM lets non-rm commands through', () => {
  for (const c of ['ls', 'trash build', 'git rm --cached a', 'echo form', 'rmdir x', 'npm run rm-all']) {
    expect(RM.test(c)).toBe(false)
  }
})

test('deny messages are unchanged', () => {
  expect(rmDeny('ninja-kit')).toBe('ninja-kit: `rm` is blocked. Use `trash <path>` instead.')
  expect(guardDeny('ninja-kit', 'Read', 'why')).toBe('ninja-kit: blocked Read — why')
})

test('privateUrl blocks private hosts, credentials, secrets, odd schemes', () => {
  expect(privateUrl('http://localhost:3000/x')).toBe('private host localhost')
  expect(privateUrl('https://10.0.0.5/a')).toBe('private host 10.0.0.5')
  expect(privateUrl('https://192.168.1.2/')).toBe('private host 192.168.1.2')
  expect(privateUrl('https://172.16.0.1/')).toBe('private host 172.16.0.1')
  expect(privateUrl('http://169.254.169.254/latest')).toBe('private host 169.254.169.254')
  expect(privateUrl('https://git.corp/x')).toBe('private host git.corp')
  expect(privateUrl(['https://', 'user', ':', 'pw', '@a.com/'].join(''))).toBe('credentials in URL')
  expect(privateUrl('https://a.com/?token=abc')).toBe('token-bearing query string')
  expect(privateUrl('https://a.com/?x=1&X-Amz-Signature=abc')).toBe('token-bearing query string')
  expect(privateUrl('ftp://a.com/')).toBe('non-web scheme ftp:')
})

test('privateUrl allows public URLs and non-URLs', () => {
  expect(privateUrl('https://claude.dev/blog')).toBeUndefined()
  expect(privateUrl('https://172.32.0.1/')).toBeUndefined()
  expect(privateUrl('not a url')).toBeUndefined()
})

test('guard denies sensitive files', () => {
  for (const call of [
    { tool: 'Read', file_path: '/repo/.env' },
    { tool: 'Edit', file_path: '/repo/.env.local' },
    { tool: 'Write', file_path: 'C:\\u\\credentials.json' },
    { tool: 'Grep', pattern: 'x', path: '/home/u/.ssh/id_ed25519' },
    { tool: 'Read', file_path: '/repo/server.pem' },
  ]) {
    expect(guard(call)).toContain('sensitive file')
  }
  expect(guard({ tool: 'Read', file_path: '/repo/.env' })).toBe(
    'sensitive file /repo/.env. Ask the user for approval, then read it with Bash.',
  )
})

test('guard denies private URLs in web tools, nested anywhere', () => {
  const calls = [
    { tool: 'WebFetch', url: 'http://localhost:3000/x', prompt: 'read' },
    { tool: 'mcp__plugin_tinyfish_tinyfish__fetch_content', urls: ['https://10.0.0.5/a'] },
    { tool: 'mcp__claude_ai_Exa__web_fetch_exa', url: 'https://a.com/?token=abc' },
    { tool: 'mcp__plugin_tinyfish_tinyfish__search', query: 'see https://git.corp/x' },
  ]
  for (const call of calls) expect(guard(call)).toContain('Never send private or internal URLs to a third party; read it locally.')
  expect(guard(calls[0]!)).toBe(
    'private host localhost (http://localhost:3000/x). Never send private or internal URLs to a third party; read it locally.',
  )
})

test('guard lets ordinary files, public URLs, and other tools through', () => {
  expect(guard({ tool: 'Read', file_path: '/repo/src/main.rs' })).toBeUndefined()
  expect(guard({ tool: 'Read' })).toBeUndefined()
  expect(guard({ tool: 'WebFetch', url: 'https://claude.dev/blog', prompt: 'read' })).toBeUndefined()
  expect(guard({ tool: 'mcp__plugin_tinyfish_tinyfish__fetch_content', urls: ['https://arxiv.org/abs/2512.24601'] })).toBeUndefined()
  expect(guard({ tool: 'Bash', command: 'curl http://localhost' })).toBeUndefined()
})

test('compaction keeps the hard rules and the user instructions', () => {
  expect(COMPACT_RULES).toContain('trash not rm')
  expect(compactInstructions('focus on the plan')).toBe(`focus on the plan\n\n${COMPACT_RULES}`)
  expect(compactInstructions(undefined)).toBe(COMPACT_RULES)
  expect(compactInstructions('')).toBe(COMPACT_RULES)
})

test('bypassed matches listed projects and their subdirs only', () => {
  const list = '# bypass\n/home/u/Lab/a/\n\n/home/u/b # note\n'
  expect(bypassed(list, '/home/u/Lab/a')).toBe(true)
  expect(bypassed(list, '/home/u/Lab/a/sub')).toBe(true)
  expect(bypassed(list, '/home/u/b')).toBe(true)
  expect(bypassed(list, '/home/u/Lab/ab')).toBe(false)
  expect(bypassed(list, '/home/u')).toBe(false)
  expect(bypassed('', '/home/u/b')).toBe(false)
})

test('rmToTrash rewrites every rm command word, nothing else', () => {
  expect(rmToTrash('rm -rf dist')).toBe('trash dist')
  expect(rmToTrash('cd x && rm a; sudo rm b | xargs rm')).toBe('cd x && trash a; sudo trash b | xargs trash')
  expect(rmToTrash('echo rm; git rm x; npm run rmdir')).toBe('echo rm; git rm x; npm run rmdir')
})

test('rmToTrash drops the rm flags that macOS trash rejects', () => {
  expect(rmToTrash('rm -r -f a -b')).toBe('trash a -b')
  expect(rmToTrash('rm --recursive --interactive=never a; ls | xargs rm -f')).toBe('trash a; ls | xargs trash')
  expect(rmToTrash('rm -f a\nrm -rf "b c"')).toBe('trash a\ntrash "b c"')
  expect(rmToTrash('rm -rf -- a')).toBe('trash a')
  // a file named like a flag stays, so trash fails loudly instead of doing nothing
  expect(rmToTrash('rm -- -dash')).toBe('trash -dash')
})

test('rmToTrash reaches indented, keyword-led and option-led rm', () => {
  expect(rmToTrash('if x; then\n  rm -rf a\nfi')).toBe('if x; then\n  trash a\nfi')
  expect(rmToTrash('for i in a b; do rm -rf $i; done')).toBe('for i in a b; do trash $i; done')
  expect(rmToTrash('if ! rm a; then rm b; else rm c; fi')).toBe('if ! trash a; then trash b; else trash c; fi')
  expect(rmToTrash('f() { rm a; }')).toBe('f() { trash a; }')
  expect(rmToTrash('ls | xargs -0 rm -rf')).toBe('ls | xargs -0 trash')
  expect(rmToTrash('ls | xargs -0 -n 1 -I {} rm {}')).toBe('ls | xargs -0 -n 1 -I {} trash {}')
  expect(rmToTrash("ls | xargs -d ' ' -P4 rm")).toBe("ls | xargs -d ' ' -P4 trash")
  expect(rmToTrash('sudo -n -u bob rm a')).toBe('sudo -n -u bob trash a')
  for (const c of ['echo do rm x', 'git commit -m "then rm it"', 'ls | xargs -0 echo rm', 'ls | xargs -n 1 git rm', 'sudo -u bob ls rm'])
    expect(rmToTrash(c)).toBe(c)
})

test('rmToTrash reaches paths, prefixes, case arms and shell -c strings', () => {
  for (const [from, to] of [
    ['/bin/rm -rf a', 'trash a'], ['/usr/bin/rm a', 'trash a'], ['\\rm a', 'trash a'],
    ['command rm a', 'command trash a'], ['A=1 B="x y" rm a', 'A=1 B="x y" trash a'],
    ['sudo env A=1 rm a', 'sudo env A=1 trash a'],
    ['case $x in a) rm b;; *) rm c;; esac', 'case $x in a) trash b;; *) trash c;; esac'],
    ["sh -c 'rm -rf a'", "sh -c 'trash a'"], ['bash -e -lc "rm a"', 'bash -e -lc "trash a"'],
    ["ls | xargs -I{} sh -c 'rm {}'", "ls | xargs -I{} sh -c 'trash {}'"], ['eval "rm a"', 'eval "trash a"'],
  ]) expect(rmToTrash(from!)).toBe(to!)
  for (const c of ['ls /bin/rm', 'echo A=1 rm', 'git commit -m "rm a"', 'command -v rm']) expect(rmToTrash(c)).toBe(c)
  expect(findToTrash('find . -exec /bin/rm -f {} +')).toBe('find . -exec trash {} +')
})

test('saferCommand leaves text heredocs alone, but not ones a shell runs', () => {
  for (const c of [
    "cat > a.sh <<'EOF'\n  rm -rf dist\ngit push -f\nEOF",
    'tee Dockerfile <<EOF\nRUN x && rm -rf /y\nEOF',
    'git commit -m "$(cat <<\'EOF\'\nrm -rf is gone\nEOF\n)"',
  ]) expect(saferCommand(c)).toBe(c)
  expect(saferCommand("cat > a <<'EOF'\nrm x\nEOF\nrm y")).toBe("cat > a <<'EOF'\nrm x\nEOF\ntrash y")
  for (const head of ["bash <<'EOF'", "cat <<'EOF' | bash", "cat > a.sh <<'EOF' && bash a.sh", "ssh h <<'EOF'"])
    expect(saferCommand(`${head}\nrm x\nEOF`)).toBe(`${head}\ntrash x\nEOF`)
  expect(saferCommand('cat <<EOF\n$(cd a; rm x)\nEOF')).toBe('cat <<EOF\n$(cd a; trash x)\nEOF')
})

test('long option lists do not blow up the matcher', () => {
  const c = `xargs ${'-n 1 -0 '.repeat(5000)}ls`
  const t = performance.now()
  expect(saferCommand(c)).toBe(c)
  expect(performance.now() - t).toBeLessThan(1000)
})

test('saferCommand keeps rm -f quiet about missing files', () => {
  for (const c of ['rm -f a', 'rm -rf a', 'rm -r --force a', 'cd x && rm -v -fr a']) expect(saferCommand(c)).toStartWith(TRASH_F)
  expect(saferCommand('rm -rf a && b')).toBe(`${TRASH_F}trash a && b`)
  for (const c of ['rm a', 'rm -r a-f', 'rm --interactive=never a', 'cp -f a b']) expect(saferCommand(c)).not.toContain(TRASH_F)
})

test('findToTrash rewrites find deletes only', () => {
  expect(findToTrash('find . -name __pycache__ -exec rm -rf {} +')).toBe('find . -name __pycache__ -exec trash {} +')
  expect(findToTrash('find dist -type f -delete')).toBe('find dist -type f -prune -exec trash {} +')
  expect(findToTrash('find . -name "*.log" -delete; echo done')).toBe('find . -name "*.log" -prune -exec trash {} +; echo done')
  expect(findToTrash('for d in a; do find $d -delete; done')).toBe('for d in a; do find $d -prune -exec trash {} +; done')
  expect(findToTrash('  find a -exec rm {} +')).toBe('  find a -exec trash {} +')
  expect(findToTrash('find . -name x -print; grep -delete y')).toBe('find . -name x -print; grep -delete y')
})

test('forceToLease rewrites only git push force flags', () => {
  expect(forceToLease('git push --force origin feat')).toBe('git push --force-with-lease origin feat')
  expect(forceToLease('git -C repo push -f')).toBe('git -C repo push --force-with-lease')
  expect(forceToLease('git push --force-with-lease')).toBe('git push --force-with-lease')
  expect(forceToLease('git push origin x && cp -f a b')).toBe('git push origin x && cp -f a b')
  expect(forceToLease('git checkout -f main')).toBe('git checkout -f main')
  expect(forceToLease('probe \'{"command":"git push -f x"}\'')).toBe('probe \'{"command":"git push -f x"}\'')
  expect(forceToLease('assert(bash("git push --force"))')).toBe('assert(bash("git push --force"))')
})

test('saferCommand composes every rewrite and leaves harmless commands alone', () => {
  expect(saferCommand('rm a && find . -delete && git push -f')).toBe('trash a && find . -prune -exec trash {} + && git push --force-with-lease')
  for (const c of ['git rm x', 'echo rm', 'ls -f', 'git fetch -f', 'npm run rmdir']) expect(saferCommand(c)).toBe(c)
})

test('guard blocks Agent dispatches that break rules/swarm.md', () => {
  expect(guard({ tool: 'Agent', subagent_type: 'worker' })).toContain('no explicit `model`')
  expect(guard({ tool: 'Agent', model: 'sonnet' })).toContain('generic agent general-purpose')
  expect(guard({ tool: 'Agent', subagent_type: 'general-purpose', model: 'sonnet' })).toContain('generic agent general-purpose')
  expect(guard({ tool: 'Agent', subagent_type: 'Explore', model: 'haiku' })).toContain('generic agent Explore')
  expect(guard({ tool: 'Task', subagent_type: 'scout' })).toContain('no explicit `model`')
})

test('guard allows role agents with a model, and forks', () => {
  expect(guard({ tool: 'Agent', subagent_type: 'verifier', model: 'opus' })).toBeUndefined()
  expect(guard({ tool: 'Agent', subagent_type: 'web-fetch', model: 'haiku' })).toBeUndefined()
  expect(guard({ tool: 'Agent', subagent_type: 'fork' })).toBeUndefined()
})
