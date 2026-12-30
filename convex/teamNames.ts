export const teamNames = ['Quantitative Team', 'Fundamental Team'] as const

export function hasInvestmentTeam(team: string | null | undefined) {
  return teamNames.some(name => name === team)
}
