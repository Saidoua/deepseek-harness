// Proves the plugin composes through the real Loader from a cordis.yml row —
// the same path the dsh-base bundle's `tool-state` row takes at boot — and
// that the configured budget is real configurability, not a constant.
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { Context, FiberState } from '@deepseek-ai/cordis'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import Include from '@deepseek-ai/cordis-plugin-include'
import { ToolCallId } from '@deepseek-ai/dsh-llm'
import { type Session, SessionId } from '@deepseek-ai/dsh-session'
import { createUnpublishedSession, MemorySessionDataService } from '@deepseek-ai/dsh-agent-loop-testkit'
import AgentRegistry from '@deepseek-ai/dsh-agent'
import { AgentModel } from '@deepseek-ai/dsh-agent'
import { unsupportedInbox } from '@deepseek-ai/dsh-agent-loop-testkit'
import type { Agent } from '@deepseek-ai/dsh-agent'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import * as ToolState from '@deepseek-ai/dsh-tool-state'
import * as NativeToolRegistry from '@deepseek-ai/dsh-tool-registry-native'

let root: string | undefined
let context: Context | undefined

afterEach(async () => {
  await context?.fiber.dispose()
  context = undefined
  if (root !== undefined) await rm(root, { recursive: true, force: true })
  root = undefined
})

async function agent(ctx: Context): Promise<Agent> {
  const scope = ctx.plugin(() => {})
  const id = SessionId('state-loader-agent')
  const session: Session = await createUnpublishedSession(ctx, { id })
  const value: Agent = {
    id, options: {}, session, model: new AgentModel(() => ({ lastUsed: null, pending: null }), session, {}), inbox: unsupportedInbox(),
    status: 'idle', ctx: scope.ctx,
    followup: () => {}, steer: () => {}, inject: () => {}, send: () => {}, cancel() {},
    runMaintenance: task => task(new AbortController().signal),
    whenIdle: () => Promise.resolve(),
  }
  ctx.agents.register(value)
  return value
}

/**
 * Boot a cordis.yml carrying the given tool-state config block.
 * @param configLines - YAML lines nested under the tool's `config:` key.
 * @returns the booted context.
 */
async function boot(configLines: readonly string[]): Promise<Context> {
  root = await mkdtemp(join(tmpdir(), 'dsh-state-loader-'))
  const configPath = join(root, 'cordis.yml')
  await writeFile(configPath, [
    "- name: '@deepseek-ai/dsh-agent'",
    "- name: '@deepseek-ai/dsh-system-prompt'",
    "- name: '@deepseek-ai/dsh-tools'",
    "- name: '@deepseek-ai/dsh-tool-registry-native'",
    "- name: '@deepseek-ai/dsh-session-projection'",
    "- name: '@deepseek-ai/dsh-tool-state'",
    ...configLines.length > 0 ? ['  config:', ...configLines] : [],
    '',
  ].join('\n'))

  const ctx = new Context()
  context = ctx
  await ctx.plugin(MemorySessionDataService)
  ctx.baseUrl = pathToFileURL(root).href + '/'
  await ctx.plugin(Loader)
  ctx.loader.builtins.include = Include
  const modules = new Map<string, unknown>([
    ['@deepseek-ai/dsh-agent', AgentRegistry],
    ['@deepseek-ai/dsh-system-prompt', SystemPrompt],
    ['@deepseek-ai/dsh-tools', ToolRuntime],
    ['@deepseek-ai/dsh-tool-registry-native', NativeToolRegistry],
    ['@deepseek-ai/dsh-session-projection', SessionProjectionRegistry],
    ['@deepseek-ai/dsh-tool-state', ToolState],
  ])
  type LoaderV2 = Extract<NonNullable<typeof ctx.loader.internal>, { version: 'v2' }>
  const loaderStub: Partial<LoaderV2> = {
    version: 'v2',
    async import(specifier: string) {
      if (!modules.has(specifier)) throw new Error(`unexpected Loader import: ${specifier}`)
      return modules.get(specifier)
    },
  }
  ctx.loader.internal = loaderStub as LoaderV2
  await ctx.loader.create({ name: 'cordis:include', config: { path: pathToFileURL(configPath).href } })
  await ctx.loader.await()
  return ctx
}

describe('tool-state real Loader composition through cordis.yml', () => {
  it('boots with defaults and state_write lands end to end', async () => {
    const ctx = await boot([])
    const owner = await agent(ctx)
    const batch = await ctx.tools.execute({
      signal: new AbortController().signal,
      calls: [{ type: 'tool-call', id: ToolCallId('loader-ok'), name: 'state_write', arguments: JSON.stringify({ patch: { goal: 'ship' } }) }],
      agent: owner,
    })
    expect(batch.results[0]!.result.isError).toBe(false)
    expect(owner.session.snapshotEvents().findLast(event => event.type === 'state/write')?.type === 'state/write'
      && owner.session.snapshotEvents().findLast(event => event.type === 'state/write')!.data.state).toEqual({ goal: 'ship' })
  }, 30_000)

  it('maxStateChars from the YAML row is enforced at write time', async () => {
    const ctx = await boot(['    maxStateChars: 16'])
    const owner = await agent(ctx)
    const batch = await ctx.tools.execute({
      signal: new AbortController().signal,
      calls: [{ type: 'tool-call', id: ToolCallId('loader-budget'), name: 'state_write', arguments: JSON.stringify({ patch: { goal: 'a goal far too long for a 16 char budget' } }) }],
      agent: owner,
    })
    expect(batch.results[0]!.result.isError).toBe(true)
    expect(owner.session.snapshotEvents().some(event => event.type === 'state/write')).toBe(false)
  }, 30_000)

  it('leaves the entry failed and registers no tool when the budget is not a number', async () => {
    const ctx = await boot(['    maxStateChars: "huge"'])
    const entry = [...ctx.loader.entries()].find(candidate => candidate.options.name === '@deepseek-ai/dsh-tool-state')
    expect(entry?.fiber?.state).toBe(FiberState.FAILED)
    expect(ctx.tools.getAll().map(tool => tool.name)).not.toContain('state_write')
  }, 30_000)
})
