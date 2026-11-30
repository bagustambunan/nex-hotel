import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseCreators } from '../src/parseCreators'

const messy = readFileSync('data/creators-messy.csv', 'utf8')

describe('parseCreators', () => {
  it('imports the 3 good rows of the sample file', () => {
    const { valid } = parseCreators(messy)
    expect(valid).toEqual([
      { line: 2, name: 'Somchai Jaidee', email: 'somchai@example.com', tiktokHandle: '@somchai.travel', city: 'Bangkok' },
      { line: 3, name: 'Nguyen, Linh', email: 'linh@example.com', tiktokHandle: '@linhtrips', city: 'Chiang Mai, TH' },
      { line: 4, name: 'สมศรี ใจดี', email: 'somsri@example.com', tiktokHandle: '@somsri_th', city: 'Phuket' },
    ])
  })

  it('reports each bad row of the sample file with its line and reason', () => {
    expect(parseCreators(messy).errors).toEqual([
      { line: 5, reason: 'duplicate:2' },
      { line: 6, reason: 'name' },
      { line: 7, reason: 'formula' },
      { line: 8, reason: 'handle' },
    ])
  })

  it('strips a BOM, trims values and lowercases emails', () => {
    const { valid } = parseCreators('\uFEFFname,email,tiktok_handle,city\r\n  Ann , ANN@Example.com ,@ann, Krabi \r\n')
    expect(valid).toEqual([{ line: 2, name: 'Ann', email: 'ann@example.com', tiktokHandle: '@ann', city: 'Krabi' }])
  })

  it('rejects an invalid email', () => {
    expect(parseCreators('name,email,tiktok_handle,city\nAnn,ann@,@ann,Krabi').errors).toEqual([{ line: 2, reason: 'email' }])
  })

  it('throws when a column is missing', () => {
    expect(() => parseCreators('name,email\nAnn,ann@example.com')).toThrow('Missing columns: tiktok_handle, city')
  })
})
