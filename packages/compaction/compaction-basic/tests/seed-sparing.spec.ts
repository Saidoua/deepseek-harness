/** Automatic pressure compaction keeps the first user message verbatim unless `spareSeedUserTurn` is false. */

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import { createDetachedSession } from '@deepseek-ai/dsh-agent-loop-testkit'
import { brandString } from '@deepseek-ai/dsh-brand'
import BasicCompactionEngine from '@deepseek-ai/dsh-compaction-basic'
import type { BasicCompactionConfig, SummarizationInput, SummaryResult } from '@deepseek-ai/dsh-compaction-basic'
import { resolveConfig } from '@deepseek-ai/dsh-compaction-basic/src/config.ts'
import { selectCompactableRange } from '@deepseek-ai/dsh-compaction-basic/src/region.ts'
import LlmRuntime, { createMessage, createSystemMessage, createUserMessage, LlmAdapter } from '@deepseek-ai/dsh-llm'
import type { LlmResolvedModelInfo, StreamChunk } from '@deepseek-ai/dsh-llm'
import type { SessionId } from '@deepseek-ai/dsh-session'
import PersistedSessionDataService from '@deepseek-ai/dsh-session-data-persisted'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import SessionStore from '@deepseek-ai/dsh-session-store'
import type { Session } from '@deepseek-ai/dsh-session-store'
import TokenMeter from '@deepseek-ai/dsh-token-meter'

const MODEL = 'test-model'

class WindowAdapter extends LlmAdapter {
  override resolveModel(provider: string, model: string): Promise<LlmResolvedModelInfo> {
    return Promise.resolve({ provider, id: model, name: model, context: { contextWindow: 4_000 } })
  }

  override async * stream(): AsyncIterable<StreamChunk> {
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

class FixedSummaryEngine extends BasicCompactionEngine {
  readonly inputs: SummarizationInput[] = []

  protected override summarize(input: SummarizationInput): Promise<SummaryResult> {
    this.inputs.push(input)
    return Promise.resolve({ summary: [{ type: 'text', text: 'SUMMARY' }], provider: MODEL, model: MODEL })
  }
}

let ctx!: Context
beforeEach(() => {
  ctx = new Context()
  void new LlmRuntime(ctx)
  new PersistedSessionDataService(ctx)
  new SessionStore(ctx)
  new SessionProjectionRegistry(ctx)
  void new TokenMeter(ctx)
  ctx.llm.registerAdapter([MODEL], new WindowAdapter())
})
afterEach(async () => {
  await ctx.fiber.dispose()
})

function engine(config: BasicCompactionConfig = {}): FixedSummaryEngine {
  return new FixedSummaryEngine(ctx, {
    auto: false, headroomTokens: 0, maxTokens: 512, thresholdRatio: 0.5, quoteTokens: 0, ...config,
  })
}

/** One closed turn per entry of `[user text length, assistant text length]`, then one open turn. */
async function conversation(turns: readonly (readonly [number, number])[], system?: string): Promise<Session> {
  const session = await createDetachedSession(ctx, { id: brandString<SessionId>('seed') })
  for (const [index, [userChars, assistantChars]] of turns.entries()) {
    const turn = index + 1
    session.append('turn/start', { turn })
    if (turn === 1 && system !== undefined) {
      session.append('system/message', { turn, step: 1, message: createSystemMessage(system) }, { surfaceOp: 'append' })
    }
    session.append('user/message', createUserMessage({
      content: [{ type: 'text', text: `user ${turn} ${'x'.repeat(userChars)}` }],
      source: { kind: 'user' },
    }), { surfaceOp: 'append' })
    session.append('step/start', { turn, step: 1 })
    if (turn === 1) {
      session.append('request/header', { header: { config: { provider: MODEL, model: MODEL } }, reason: 'initial' })
    }
    session.append('assistant/message', {
      stream: [],
      turn,
      step: 1,
      message: createMessage({
        role: 'assistant',
        content: [{ type: 'text', text: `assistant ${turn} ${'y'.repeat(assistantChars)}` }],
        source: { kind: 'model', provider: MODEL, model: MODEL },
      }),
    }, { surfaceOp: 'append' })
    session.append('step/end', { turn, step: 1 })
    session.append('turn/end', { turn, reason: { kind: 'completed' } })
  }
  session.append('turn/start', { turn: turns.length + 1 })
  return session
}

const compact = (
  target: FixedSummaryEngine,
  session: Session,
  trigger: 'pressure' | 'context-overflow' = 'pressure',
) => {
  const agent: Partial<Agent> = { session, options: {} }
  return target.compactIfNeeded(agent as Agent, trigger, new AbortController().signal)
}

const sources = (session: Session): string[] => session.deriveMessages().map(message => message.source.kind)

describe('seed user turn sparing', () => {
  it('rejects a value that is not a boolean', () => {
    expect(() => resolveConfig(JSON.parse('{ "spareSeedUserTurn": "yes" }') as BasicCompactionConfig))
      .toThrow(/spareSeedUserTurn must be a boolean/)
  })

  it('keeps the first user message before the checkpoint, across repeated compactions', async () => {
    const target = engine()
    const session = await conversation([[400, 4_000], [400, 4_000]], 'SYSTEM')
    const [head, seed, firstAnswer] = session.surface.nodes
    const seedMessage = session.deriveMessages()[1]

    const result = await compact(target, session)

    expect(result?.shadowedSeqs[0]).toBe(firstAnswer)
    expect(session.surface.nodes.slice(0, 2)).toEqual([head, seed])
    expect(session.deriveMessages()[1]).toEqual(seedMessage)
    expect(sources(session).slice(1)).toEqual(['user', 'compact-checkpoint'])
    expect(JSON.stringify(target.inputs[0]?.messages)).not.toContain('user 1 ')
    // Only the checkpoint follows the seed: no answered history is left for a second summary.
    expect(selectCompactableRange(session, ctx.tokenMeter.measure(session), 0, true, true)).toBeNull()
  })

  it('condenses the first user message when spareSeedUserTurn is false', async () => {
    const session = await conversation([[400, 4_000], [400, 4_000]])
    const seed = session.surface.nodes[0]

    const result = await compact(engine({ spareSeedUserTurn: false }), session)

    expect(result?.shadowedSeqs[0]).toBe(seed)
    expect(sources(session)).toEqual(['compact-checkpoint'])
  })

  it('condenses the first user message when keeping it leaves the request at the threshold', async () => {
    const session = await conversation([[9_000, 400]])
    const seed = session.surface.nodes[0]

    const result = await compact(engine(), session)

    expect(result?.shadowedSeqs[0]).toBe(seed)
    expect(sources(session)).toEqual(['compact-checkpoint'])
  })

  it('condenses the first user message on context overflow', async () => {
    const session = await conversation([[400, 4_000], [400, 4_000]])
    const seed = session.surface.nodes[0]

    const result = await compact(engine(), session, 'context-overflow')

    expect(result?.shadowedSeqs[0]).toBe(seed)
    expect(sources(session)).toEqual(['compact-checkpoint'])
  })
})
