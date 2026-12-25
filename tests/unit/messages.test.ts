import { createTranslator } from 'next-intl'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { messagesByLocale } from '@/i18n/messages'
import { locales } from './locales'

type Tree = { [key: string]: string | Tree }

function flatten(tree: Tree, prefix = ''): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value] as [string, string]] : flatten(value, `${prefix}${key}.`),
  )
}

const texts = Object.fromEntries(locales.map((locale) => [locale, new Map(flatten(messagesByLocale[locale]))]))
const placeholders = (text: string) => [...new Set(text.match(/\{\w+/g) ?? [])].sort()

describe.each(locales)('%s texts', (locale) => {
  it('has the same keys and placeholders as English', () => {
    expect([...texts[locale].keys()].sort()).toEqual([...texts.en.keys()].sort())
    for (const [key, text] of texts[locale]) {
      expect(text.trim(), key).not.toBe('')
      expect(placeholders(text), key).toEqual(placeholders(texts.en.get(key)!))
    }
  })

  it('can be displayed', () => {
    const t = createTranslator({
      locale,
      messages: messagesByLocale[locale],
      onError: (error) => {
        throw error
      },
    })
    for (const [key, text] of texts[locale]) {
      const values = Object.fromEntries(placeholders(text).map((name) => [name.slice(1), 'x']))
      expect(t(key as never, values as never), key).not.toMatch(/[{}]/)
    }
  })
})

it('never uses gambling words', () => {
  // The prediction game must not be presented as betting, in any language.
  const words =
    /\b(bet|bets|betting|bettor|wager\w*|stakes?|gambl\w*|casino|odds|payouts?|jackpot|pari|paris|parier|parieur\w*|cote|cotes|mise)\b|رهان|مراهن|قمار|راهن/i
  for (const locale of locales) {
    for (const [key, text] of texts[locale]) expect(text, `${locale} ${key}`).not.toMatch(words)
  }
})

it('has a text for every error code used by the rules', () => {
  const root = path.resolve(__dirname, '../..')
  const files = [
    'lib/account-schema.ts',
    'lib/teams/schema.ts',
    'lib/teams/service.ts',
    ...readdirSync(path.join(root, 'lib/admin')).map((name) => `lib/admin/${name}`),
  ]
  const source = files.map((file) => readFileSync(path.join(root, file), 'utf8')).join('\n')
  const codes = [
    ...source.matchAll(/\.(?:min|max|int|regex|refine)\([^\n]*, '(\w+)'\)/g),
    ...source.matchAll(/(?:error|message): '(\w+)'/g),
    ...source.matchAll(/errors[.[][^\n]*= '(\w+)'/g),
    ...source.matchAll(/refuse\('\w+', \{ \w+: '(\w+)' \}\)/g),
  ].map((match) => match[1])
  expect(codes.length).toBeGreaterThan(25)
  for (const code of codes) expect(texts.en.has(`fieldErrors.${code}`), code).toBe(true)
})
