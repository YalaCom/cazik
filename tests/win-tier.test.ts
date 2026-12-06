import { expect,test } from 'vitest'
import { winTier } from '../src/ui/win-tier'

test('bonus win messages are based on the payout in multiples of the active bet',()=>{
  expect(winTier(0,20)).toBeNull()
  expect(winTier(20,0)).toBeNull()
  expect(winTier(99,20)?.label).toBe('COOL!')
  expect(winTier(100,20)?.label).toBe('MEGA!')
  expect(winTier(299,20)?.label).toBe('MEGA!')
  expect(winTier(300,20)?.label).toBe('MEGA WIN!')
  expect(winTier(699,20)?.label).toBe('MEGA WIN!')
  expect(winTier(700,20)?.label).toBe('SENSATIONAL!')
})
