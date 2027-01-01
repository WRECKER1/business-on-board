// All marketing copy for modules and plans lives here. Edit text freely; keep `id` and `slug` stable.
export const MODULES = [
  {
    id: 1, slug: 'comprehensive', title: 'Comprehensive', themes: ['Comprehensive'],
    line: 'Run the whole business, not just your corner of it.',
    summary: 'Take charge of a complete business from the first move. Marketing, operations, people and finance all compete for the same limited resources, and every choice you make shows up somewhere else.',
    practise: ['Reading a business as one connected system', 'Allocating scarce cash across competing needs', 'Linking everyday decisions to profit and cash flow', 'Working as a leadership team under time pressure'],
    questions: ['Where should the first rupee go?', 'What does growth in one area cost in another?', 'When is a profitable business still at risk?'],
    skills: ['Integrated thinking', 'Resource allocation', 'Financial awareness'],
  },
  {
    id: 2, slug: 'strategy', title: 'Strategy', themes: ['Strategy', 'Optimisation'],
    line: 'Choose a position, then make every resource serve it.',
    summary: 'Good strategy is a set of choices your rivals would find hard to copy. Pick a direction, commit resources to it, and adjust as competitors respond to what you do.',
    practise: ['Choosing where to compete and where not to', 'Anticipating how rivals will respond', 'Sequencing investments for long-term advantage', 'Getting the most from the resources you commit'],
    questions: ['Do you move first or wait and learn?', 'When should you abandon a plan?', 'Which advantage will still matter at the end?'],
    skills: ['Strategic positioning', 'Competitive analysis', 'Optimisation'],
  },
  {
    id: 3, slug: 'identifying-objectives', title: 'Identifying Objectives', themes: ['Objectives'],
    line: 'Work out what winning means before you start playing.',
    summary: 'Teams often work hard at the wrong goal. Learn to separate what is urgent from what matters, define success clearly, and keep a team aligned when the situation changes.',
    practise: ['Defining a clear, measurable objective', 'Prioritising when goals conflict', 'Aligning a team around one definition of success', 'Revising objectives as new information arrives'],
    questions: ['What are you really trying to achieve?', 'Which goals can you afford to drop?', 'How will you know you are on track?'],
    skills: ['Goal setting', 'Prioritisation', 'Team alignment'],
  },
  {
    id: 4, slug: 'negotiations-and-dealmaking', title: 'Negotiations & Dealmaking', themes: ['Negotiation'],
    line: 'Create value at the table, then claim your share.',
    summary: 'Few businesses succeed alone. Trade, bargain and build alliances with people whose interests differ from yours, and find out what your reputation is worth when you come back for the next deal.',
    practise: ['Preparing your limits and alternatives', 'Finding trades that help both sides', 'Valuing a deal before you agree to it', 'Building trust across repeated negotiations'],
    questions: ['What does the other side need most?', 'When is walking away the best move?', 'Is a good deal today worth a lost partner tomorrow?'],
    skills: ['Negotiation', 'Deal valuation', 'Influence'],
  },
  {
    id: 5, slug: 'optimisation', title: 'Optimisation', themes: ['Comprehensive', 'Optimisation'],
    line: 'Bring everything together and make it work better.',
    summary: 'Return to the whole business with sharper tools. Find the bottleneck, remove waste and squeeze more from what you already have, while strategy, objectives and deals all stay in play.',
    practise: ['Finding the constraint that limits results', 'Balancing efficiency against flexibility', 'Improving returns without adding resources', 'Integrating lessons from across the journey'],
    questions: ['What is really holding the business back?', 'Where does efficiency become fragility?', 'What would you do differently from move one?'],
    skills: ['Process optimisation', 'Trade-off analysis', 'Integrated decisions'],
  },
];
export const moduleById = (id) => MODULES.find((m) => m.id === Number(id));
export const num = (id) => String(id).padStart(2, '0');

export const PLANS = {
  base: { name: 'Base', count: 1, tag: 'Start with one challenge', points: ['Any 1 of the 5 modules', 'Rule video and resources for your module', 'Team placement in a cohort', 'Game standings and progress tracking'] },
  intermediate: { name: 'Intermediate', count: 3, tag: 'Build range across the business', points: ['Any 3 of the 5 modules', 'Rule videos and resources for all three', 'Team placement in a cohort', 'Game standings and progress tracking'] },
  advanced: { name: 'Advanced', count: 5, tag: 'Take the complete journey', points: ['All 5 modules', 'The full library of rule videos and resources', 'Team placement in a cohort', 'Standings across the whole journey'] },
};

export const FAQ = [
  ['Who is Business on Board for?', 'Students, working professionals and teams who want to understand how a business works as a whole. It suits people who learn best by making decisions and seeing what happens.'],
  ['Do I need a business background?', 'No. The rule video for each module explains how play works, and the learning comes from your decisions and the discussion around them.'],
  ['Can I choose my modules?', 'Yes. Base covers one module and Intermediate covers three. Tell us your preference when you enquire. Advanced includes all five.'],
  ['How do I find out the fee?', 'Send a request from the Pricing page. We reply to you personally by email with the fee and cohort details.'],
  ['What happens after I enrol?', 'You receive a login by email. Inside, you will find your resources, team, cohort, progress and game standings.'],
];

// Logos belong to each publication and are used only to link to their own coverage.
export const PRESS = [
  { name: 'Unstop', logo: '/press/unstop.svg', title: 'Meet Mrityunjay Tiwary, the IIM professor who teaches Business Simulation with board games!', url: 'https://unstop.com/blog/meet-mrityunjay-tiwary-the-iim-professor-who-teaches-business-simulation-with-board-games' },
  { name: 'Careerindia', logo: '/press/careerindia.svg', title: 'Board Game, A Tool To Teach MBA Course, Says IIM Professor Mrityunjay Tiwary', url: 'https://www.careerindia.com/news/board-game-a-tool-to-teach-mba-course-says-iim-professor-mrityunjay-tiwary-029258.html' },
  { name: 'PaGaLGuY', logo: '/press/pagalguy.webp', title: 'IIM professor uses board games for teaching the class', url: 'https://www.pagalguy.com/articles/iim-professor-uses-board-games-for-teaching-the-class' },
];

// Facts below come from his IIM Lucknow profile page and CV, and from the press articles above.
export const PROFESSOR = {
  role: 'Associate Professor, Finance & Accounting, Indian Institute of Management Lucknow',
  highlights: [['IIM Bangalore Fellow', 'Doctoral programme in Finance'], ['CFA and FRM', 'Global finance qualifications'], ['Since 2016', 'Teaching at IIM Lucknow'], ['Award-winning course', 'Most Unconventional Course, IIM Lucknow']],
  career: [
    ['2016 to present', 'Indian Institute of Management Lucknow', 'Faculty, Finance & Accounting'],
    ['2015', 'Kotak Mahindra Investment Banking', 'Associate'],
    ['2014 to 2015', 'Indian Institute of Management Bangalore', 'Research Assistant'],
    ['2008 to 2009', 'Chicago Research Partners', 'Senior Analyst'],
    ['2007 to 2008', 'Copal Partners', 'Senior Analyst'],
  ],
  education: [
    ['Fellow Programme in Management (Finance)', 'IIM Bangalore, 2015'],
    ['M.Com', 'Delhi School of Economics, 2007'],
    ['B.Com (Hons.)', 'Satyawati College, University of Delhi, 2005'],
    ['CFA', 'CFA Institute'],
    ['FRM', 'Global Association of Risk Professionals'],
  ],
  teaches: ['Financial Reporting & Analysis', 'Financial Management', 'Management Accounting', 'Investment Management', 'Business Simulation'],
  research: ['Banking', 'Financial markets', 'Accounting', 'Financial development and growth', 'Cryptocurrencies'],
  papers: [
    ['Local banking and manufacturing growth: Evidence from India', 'With Ashok Thampy. IIMB Management Review, 2021'],
    ['Do Lower Foreign Flows and Higher Domestic Flows Reduce Indian Equity Market Volatility?', 'With Vaibhav Aggarwal and Adesh Doifode, 2022', 'https://doi.org/10.1177/0972262921990981'],
    ['Do stock markets witness instantaneous reaction to changes in dividend tax laws? Evidence from India', 'With Shobhit Aggarwal. International Journal of Indian Culture and Business Management, 2019'],
  ],
  profile: 'https://www.iiml.ac.in/faculty-data?n=Mjk%3D',
  scholar: 'https://scholar.google.co.in/citations?user=3rlU1IsAAAAJ&hl=en',
};

export const COLORS = ['Red', 'Blue', 'Green', 'Yellow', 'Black', 'White'];
export const MODULE_STATUS = { not_started: 'Not started', in_progress: 'In progress', completed: 'Completed' };
export const COHORT_STATUS = { upcoming: 'Upcoming', active: 'In progress', completed: 'Completed' };
export const COURSE_STATUS = { enrolled: 'Enrolled', in_progress: 'In progress', completed: 'Completed', withdrawn: 'Withdrawn' };
export const RESOURCE_KIND = { rule_video: 'Rule video', recap_video: 'Recap video', document: 'Document or link' };
export const NAME_DISPLAY = { initial: 'First name and initial', full: 'Full name', hidden: 'Hide my name' };
