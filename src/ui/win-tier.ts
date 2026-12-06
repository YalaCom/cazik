export function winTier(payout: number, bet: number) {
  if (payout <= 0 || bet <= 0) return null
  const multiple = payout / bet
  if (multiple >= 35) return {id:'sensational',label:'SENSATIONAL!'}
  if (multiple >= 15) return {id:'mega-win',label:'MEGA WIN!'}
  if (multiple >= 5) return {id:'mega',label:'MEGA!'}
  return {id:'cool',label:'COOL!'}
}
