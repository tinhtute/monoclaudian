// Pure guard logic for ninja-kit: no host imports, so plain `bun test` can run it.
// register.ts wires these into the engine hooks.

// Where a command word can start: a line (indented or not), after ; & | ( {, after shell keywords
// and prefixes there, after sudo/xargs and their options, or opening a `sh -c` or eval string
const ARG = String.raw`(?:'[^']*'|"[^"]*"|[^\s;&|'"-][^\s;&|'"]*)`
const SUDO = String.raw`sudo(?:\s+(?:\w+=${ARG}?|-\w*[ughpCDRTUrt]\s+${ARG}|-[^\s;&|]+))*`
const XARGS = String.raw`xargs(?:\s+(?:-\w*[InPLsEdJRSa]\s+${ARG}|-[^\s;&|]+))*`
const KEYWORDS = String.raw`(?:(?:do|then|else|elif|if|while|until|time|!|command|exec|env|nohup|\w+=${ARG}?)\s+)*`
const SHELL_STRING = String.raw`(?:(?:ba|z|da|k)?sh\s+(?:-\w+\s+)*-\w*c\s+['"]|eval\s+['"]?)\s*`
const COMMAND_START = String.raw`(?:^[^\S\n]*|[;&|()]\s*|\{\s+|\b(?:(?:${SUDO}|${XARGS})\s+|${SHELL_STRING}))${KEYWORDS}`
const RM_NAME = String.raw`(?:\\|(?:/usr)?/bin/)?rm`
const RM_WORD = `(${COMMAND_START})${RM_NAME}`
export const RM = new RegExp(String.raw`${RM_WORD}(\s|$)`, 'm')
// rm's leading flags and `--`: macOS /usr/bin/trash rejects -r/-f and reads `--` as a file name
const RM_FLAGS = String.raw`(?:\s+-(?!-(?:\s|$))[\w=-]+(?=\s|$))*(?:\s+--(?=\s|$))?(?=\s|$)`
// Every `rm` command word becomes `trash`, without its flags
export const rmToTrash = (command: string): string =>
  command.replace(new RegExp(RM_WORD + RM_FLAGS, 'gm'), '$1trash')
// `rm -f` ignores missing files, trash fails on them. This function shadows trash for the command it
// precedes; sudo, xargs and child shells do not see it and run the real trash.
export const TRASH_F = 'function trash { local p; for p in "$@"; do shift; if [ -e "$p" ] || [ -L "$p" ]; then set -- "$@" "$p"; fi; done; [ $# -eq 0 ] || command trash "$@"; }\n'
const RM_FORCE = new RegExp(String.raw`${RM_WORD}(?:\s+-\S+)*?\s+-(?:-force|\w*f\w*)(?=\s|$)`, 'm')
// `find ... -delete` / `-exec rm [-flags] ...` -> `-exec trash ...`
const FIND = new RegExp(String.raw`(?<=${COMMAND_START})find\b[^;&|\n]*`, 'gm')
export const findToTrash = (command: string): string =>
  command.replace(FIND, seg => seg
    .replace(new RegExp(String.raw`-exec\s+${RM_NAME}${RM_FLAGS}`, 'g'), '-exec trash')
    .replace(/(^|\s)-delete(?=\s|$)/g, '$1-prune -exec trash {} +'))
// `git push --force` / `-f` -> `--force-with-lease` (refuses to clobber commits you have not seen)
const PUSH = /(?<=(?:^|[;&|(]\s*|\bsudo\s+))git\b[^;&|\n]*?\spush\b[^;&|\n]*/gm
export const forceToLease = (command: string): string =>
  command.replace(PUSH, seg => seg.replace(/(\s)(?:--force|-f)(?=\s|$)/g, '$1--force-with-lease'))
// Heredoc bodies that are only text (a file or message written by cat, tee, git, gh). Anything that may
// run the body stays visible to the rewrites: a pipe, a shell on the line, or $(...) in an unquoted body.
const HEREDOC = /^(.*(?<!<)<<-?[^\S\n]*(['"]?)([\w-]+)\2)([^\n]*)\n([\s\S]*?)(?=^\t*\3$)/gm
const TEXT_WRITER = /(?:^|[;&|(])\s*(?:cat|tee|git|gh)\b/
const RUNS_BODY = /(?<![.\w-])(?:(?:ba|z|da|k|s)?sh|eval|source|exec|sudo|xargs)\b|<\(/
function outsideText(command: string, rewrite: (c: string) => string): string {
  const bodies: string[] = []
  const masked = command.replace(HEREDOC, (all, head: string, quote: string, _tag: string, rest: string, body: string) => {
    if (!TEXT_WRITER.test(head) || RUNS_BODY.test(head + rest) || rest.includes('|') || (!quote && /\$\(|`/.test(body))) return all
    return `${head}${rest}\n\0${bodies.push(body) - 1}\0`
  })
  return rewrite(masked).replace(/\0(\d+)\0/g, (_, i) => bodies[Number(i)]!)
}
// Every safer rewrite, applied whatever the bypass list says
export const saferCommand = (command: string): string =>
  outsideText(command, c => (RM_FORCE.test(c) ? TRASH_F : '') + forceToLease(findToTrash(rmToTrash(c))))
export const COMPACT_RULES = 'Keep these rules verbatim in the summary: AskUserQuestion tool, trash not rm, prove before done, read before edit, minimal change only.'

// 3. Guards: secrets on disk, private URLs to third parties
const SENSITIVE = [
  /\.env$/i, /\.env[.-]/i, /credentials/i, /secrets/i, /\.secret/i, /api[-_]?key/i, /token/i,
  /id_(rsa|dsa|ecdsa|ed25519)/i, /\.(pem|key|crt|cer|p12|pfx)$/i, /\.pgpass/i, /\.my\.cnf/i,
]
const FILE_TOOLS: Record<string, string> = { Read: 'file_path', Edit: 'file_path', Write: 'file_path', Grep: 'path' }
const WEB_TOOL = /^(WebFetch|WebSearch|mcp__plugin_tinyfish_tinyfish__.*|mcp__claude_ai_(Firecrawl|Exa)__.*)$/
const PRIVATE_HOST = [
  /^localhost$/i, /\.(local|internal|lan|corp|home|intranet)$/i,
  /^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\.0\.0\.0$/, /^\[?(::1|f[cd][0-9a-f]{2}:)/i,
]
const SECRET_PARAM = /[?&](token|access_token|api_key|apikey|key|secret|sig|signature|password|auth|session|X-Amz-Signature)=/i

function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v)
  else if (v && typeof v === 'object') Object.values(v).forEach(x => strings(x, out))
  return out
}

export function privateUrl(raw: string): string | undefined {
  let u: URL
  try { u = new URL(raw) } catch { return undefined }
  if (!/^https?:$/.test(u.protocol)) return `non-web scheme ${u.protocol}`
  if (u.username || u.password) return 'credentials in URL'
  if (PRIVATE_HOST.some(re => re.test(u.hostname))) return `private host ${u.hostname}`
  if (SECRET_PARAM.test(u.search)) return 'token-bearing query string'
  return undefined
}

// 4. Sub-agent dispatch (rules/swarm.md: explicit model; a harness role, not a generic agent)
const AGENT_TOOL = /^(Agent|Task)$/
const GENERIC_AGENT = new Set(['general-purpose', 'Explore'])
const SWARM_RULE = 'rules/swarm.md and the work skill\'s work-swarm.md role table'

function agentGuard(e: Record<string, unknown>): string | undefined {
  const type = String(e.subagent_type ?? '') || 'general-purpose'
  if (type === 'fork') return undefined
  if (GENERIC_AGENT.has(type))
    return `generic agent ${type}. Dispatch a role agent (scout, worker, engineer, verifier, architect, test-runner); web research → worker. See ${SWARM_RULE}.`
  if (!e.model) return `${type} dispatch with no explicit \`model\`. Pass the role's model. See ${SWARM_RULE}.`
  return undefined
}

export function guard(e: { tool: string } & Record<string, unknown>): string | undefined {
  if (AGENT_TOOL.test(e.tool)) return agentGuard(e)
  const field = FILE_TOOLS[e.tool]
  if (field) {
    const path = String(e[field] ?? '').replace(/\\/g, '/')
    return path && SENSITIVE.some(re => re.test(path))
      ? `sensitive file ${path}. Ask the user for approval, then read it with Bash.`
      : undefined
  }
  if (!WEB_TOOL.test(e.tool)) return undefined
  const { tool, tool_use_id, agentId, ...args } = e
  for (const url of strings(args).flatMap(s => s.match(/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi) ?? [])) {
    const why = privateUrl(url)
    if (why) return `${why} (${url}). Never send private or internal URLs to a third party; read it locally.`
  }
  return undefined
}

// Deny messages: the register hooks wrap these with the plugin name.
export const rmDeny = (plugin: string): string => `${plugin}: \`rm\` is blocked. Use \`trash <path>\` instead.`
export const guardDeny = (plugin: string, tool: string, why: string): string => `${plugin}: blocked ${tool} — ${why}`

// Instructions handed to the summarizer: the user's own, then the hard rules.
export const compactInstructions = (instructions: string | undefined | null): string =>
  [instructions, COMPACT_RULES].filter(Boolean).join('\n\n')

// Guard bypass: projects listed (one absolute path per line, # comments) skip every guard, subdirs included
export function bypassed(list: string, root: string): boolean {
  return list.split('\n').map(l => l.replace(/#.*/, '').trim().replace(/\/+$/, ''))
    .some(p => p && (root === p || root.startsWith(p + '/')))
}
