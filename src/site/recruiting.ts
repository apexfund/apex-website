type Status = 'open' | 'closed'
interface Track { id: string; title: string; team: string; description: string; ideal: string; skills: string[]; helpful: string; status: Status; formLink: string }

export const tracks: Track[] = [
  { id: 'quantitative', title: 'Quantitative Analyst', team: 'Quantitative Team', description: 'Quantitative analysts work in research and trading or in software development. The research side develops algorithmic strategies and builds backtests with historical market data. Developers build the infrastructure those strategies run on.', ideal: 'Computer Science, Mathematics, Statistics, or Physics majors', skills: ['Enjoys working through math and statistics problems', 'Interest in writing code and working with market data', 'Willingness to test an idea and revise it based on the results'], helpful: 'Familiarity with Python is recommended. Knowledge of statistics, probability, linear algebra, and other programming languages is also useful.', status: 'closed', formLink: 'https://docs.google.com/forms/d/e/1FAIpQLScDeBLcI0nE7xY8kuF2WjBbxbv0CYtuxGcsXZeMmVOGV9S-dg/viewform' },
  { id: 'fundamental', title: 'Fundamental Analyst', team: 'Fundamental Team', description: 'Fundamental analysts study publicly traded companies and develop investment theses supported by financial models. They pitch recommendations to the investment committee and help manage long and short positions.', ideal: 'Finance, Business, Economics, or Accounting majors', skills: ['Curiosity about how businesses make money', 'Interest in financial statements and company valuation', 'Willingness to explain and defend an investment idea'], helpful: 'Being comfortable with Excel and financial modeling is recommended. Accounting, valuation, and familiarity with Bloomberg or FactSet is also welcome.', status: 'closed', formLink: 'https://docs.google.com/forms/d/e/1FAIpQLSctz9MGrWAjrBS00rxptViEXf3xu663xmDXMMBahzBj-xvyPg/viewform' },
]

export const steps = [
  { title: 'Submit an application', desc: 'Prepare your resume and fill out the form for your chosen track.' },
  { title: 'Complete the assessment', desc: 'After review, you may receive a short takehome assessment where you tackle a quantitative or fundamental problem.' },
  { title: 'Interview', desc: 'Selected candidates are invited to a final round interview that will be both technical and behavioral in nature.' },
]

export const benefits = [
  { title: 'Analyst bootcamps', desc: 'Our curated bootcamp lecture series and onboarding material will get you up to speed on the knowledge you need for either the quantitative or fundamental wing.' },
  { title: 'Project pods', desc: 'You’ll work in a pod with a team lead and a group of analysts who develop and carry out a project together.' },
  { title: 'The Apex network', desc: 'Get to know other members and connect with Apex alumni for mentorship and recruiting advice.', showOutcomes: true },
]
