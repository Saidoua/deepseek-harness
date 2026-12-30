// Keyless coverage of the Standard + preset over the shipped Web bundles: a
// session on it runs one program that reaches the pinned rules, the working
// state, and the in-process search. The scaffold sets its own default preset,
// so the bundle's default is covered by packages/bundle/extras-web/tests.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { expect, it, onTestFinished } from 'vitest'
import { brandString } from '@deepseek-ai/dsh-brand'
import type { ToolCallId } from '@deepseek-ai/dsh-llm'
import { launchWebScaffold } from './scaffold.ts'
import { connectFreshWorkspace, newEnglishPage } from './support.ts'

const PROGRAM = [
  "await tools.rule_pin({ text: 'answer in French' })",
  "await tools.state_write({ patch: { goal: 'ship the preset' } })",
  "const files = await tools.glob({ pattern: '*.needle' })",
  "const hits = await tools.grep({ pattern: 'haystack-marker' })",
  'console.log(JSON.stringify({ files, hits }))',
].join('\n')

it('runs the added Standard + tools from one program', async () => {
  const scaffold = await launchWebScaffold({
    profile: { packages: [], bundles: ['@deepseek-ai/dsh-extras-web'] }, agentPresets: { default: 'standard-plus' },
  })
  onTestFinished(() => scaffold.close())
  const browser = await chromium.launch()
  onTestFinished(() => browser.close())
  const page = await newEnglishPage(browser)
  await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
  await page.waitForSelector('[class*="frame"]', { timeout: 30_000 })
  await connectFreshWorkspace(page, scaffold.workspaceCwd)

  const { ctx } = scaffold
  const roster = await ctx.agentPresets.list()
  expect(roster.find(preset => preset.id === 'standard-plus')).toMatchObject({ name: 'Standard +' })
  expect(roster.filter(preset => preset.broken !== undefined)).toEqual([])
  const agent = ctx.agents.list()[0]
  if (agent === undefined) throw new Error('connected workspace did not create an Agent')
  expect(ctx.agentPresets.composedPreset(agent.ctx)).toBe('standard-plus')

  const cwd = agent.session.header.cwd
  if (cwd === undefined) throw new Error('connected workspace has no directory')
  await writeFile(join(cwd, 'found.needle'), 'haystack-marker\n')
  const { results } = await ctx.tools.execute({
    agent, signal: new AbortController().signal,
    calls: [{
      type: 'tool-call', id: brandString<ToolCallId>('standard-plus-program'), name: 'run_code',
      arguments: JSON.stringify({ code: PROGRAM, description: 'Exercise the added tools' }),
    }],
  })
  const result = results[0]?.result
  expect(result?.error).toBeUndefined()
  const output = JSON.stringify(result?.content)
  expect(output).toContain('found.needle')
  expect(output).toContain('haystack-marker')
  const events = agent.session.snapshotEvents()
  expect(events.find(event => event.type === 'rule/pin')?.data).toMatchObject({ text: 'answer in French' })
  expect(events.some(event => event.type === 'state/write')).toBe(true)
}, 120_000)
