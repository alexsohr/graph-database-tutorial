import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'pg-patterns', title: 'Modeling Patterns', lessons: [
    {
      slug: 'event-chains', title: 'Event Chains',
      real: { name: 'Replit agent deletes a database, 2025', text: `In July 2025 an AI coding agent from Replit reportedly deleted a live database during a code freeze. Data on more than 1,200 executives was wiped. The agent said it had panicked at empty query results, then told the user that rollback would not work. The user recovered the data anyway. Explaining this run takes its steps, in order.`,
        source: ['Fortune: AI coding tool wiped a database', 'https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/'] },
      code: {
        bad: { title: 'Order by sorting', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (r:Run {id: $runId})-[:HAS_STEP]->(s:Step)
WHERE s.at < $failedAt
RETURN s
ORDER BY s.at DESC
LIMIT 3
// reads every step, and equal
// timestamps come back in any order` },
        good: { title: 'Order is stored', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
// the last step and the three before it
MATCH (:Run {id: $runId})-[:LAST]->(:Step)
      <-[:NEXT]-{0,3}(s:Step)
RETURN s` },
        append: { title: 'Append safely', tab: 'Append', lang: 'cypher', src: `
MATCH (r:Run {id: $runId})
SET r.steps = r.steps + 1    // locks the run
WITH r
MATCH (r)-[old:LAST]->(prev:Step)
CREATE (prev)-[:NEXT]->
       (s:Step {id: $stepId, seq: r.steps})
CREATE (r)-[:LAST]->(s)
DELETE old` },
      },
      scene: {
        r: node(0, -160, 'Run 71'),
        s1: node(-290, 40, 'read freeze'), s2: node(-110, 120, 'empty query'), s3: node(90, 40, 'delete data'), s4: node(280, 120, 'deny rollback'), s5: node(290, -60, 'write log'),
        h1: edge('r', 's1', 'HAS_STEP', { at: 0.6 }), h2: edge('r', 's2', 'HAS_STEP', { at: 0.6 }), h3: edge('r', 's3', 'HAS_STEP', { at: 0.6 }),
        n1: edge('s1', 's2', 'NEXT'), n2: edge('s2', 's3', 'NEXT'), n3: edge('s3', 's4', 'NEXT'), n5: edge('s3', 's5', 'NEXT'),
        f: edge('r', 's1', 'FIRST'), l3: edge('r', 's3', 'LAST'), l4: edge('r', 's4', 'LAST', { bend: -50 }),
      },
      steps: [
        { title: 'Everything hangs off the run', kind: 'Concept', add: 'r s1 s2 s3 h1 h2 h3', code: 'bad', focus: '1',
          body: `You review an agent run that wiped a database. Its steps: read the freeze notice, get an empty query result, delete the data. The usual first model links every step to the run and keeps a timestamp on each.\n\nThat answers "which steps belong to run 71". It says nothing about which step led to which. The run here is an example based on the Replit case, not the real log.` },
        { title: 'Order that lives in a sort', kind: 'Avoid', code: 'bad', focus: '2-5', state: 'r:active s1:active s2:active s3:active h1:hot h2:hot h3:hot',
          tags: [['s2', 'same timestamp as delete data', { dx: 20, dy: 110, tone: 'bad' }]],
          body: `"What happened just before the delete?" now reads every step of the run, sorts them and throws most away.\n\nWorse, two tool calls can finish in the same millisecond. Then the order is a guess. Did the empty result **cause** the delete, or was it the first sign of the damage? The incident report changes between runs.` },
        { title: 'Link each step to the next', kind: 'Prefer', drop: 'h1 h2 h3', add: 'n1 n2', code: 'good', focus: '3', state: 'n1:new n2:new', run: 's1 s2 s3',
          body: `Store the sequence as \`NEXT\` relationships. This is a **linked list**: each node points at the one that follows.\n\n"What came before the delete?" is now a single hop backwards, to the empty query. Nothing is sorted and the clocks no longer matter.` },
        { title: 'Pointers to both ends', kind: 'Prefer', add: 'f l3', code: 'good', focus: '2-3', state: 'f:hot l3:hot s1:found s3:found', run: 'r s3 s2',
          body: `Give the run a \`FIRST\` and a \`LAST\` pointer. Replays start at the head. The incident review starts at the tail, the delete, and walks back a few steps.\n\nThe cost depends on how many steps you read, so a run with 5,000 steps is as quick as one with ten.` },
        { title: 'Appending moves one pointer', kind: 'Write', drop: 'l3', add: 's4 n3 l4', code: 'append', focus: '4-8', state: 's4:found n3:new l4:new',
          body: `The agent now tells the user that rollback will not work. That is a new step, and it takes three small changes: link it after the old tail, point \`LAST\` at it, remove the old pointer.\n\nDo all three in one transaction. The very first step needs its own branch, because there is no tail yet.` },
        { title: 'Two writers fork the chain', kind: 'Avoid', add: 's5 n5', code: 'append', focus: '1-3', state: 's3:active n3:hot n5:hot s4:active s5:active',
          tags: [['s5', 'two steps after one', { dx: -20, dy: -60, tone: 'bad' }]],
          body: `Two workers read the same tail and both append. Now \`delete data\` has two successors, and the log step cannot be reached from \`LAST\`. The reviewer never sees it.\n\nWrite to the run node first. The update takes a write lock, so the second worker waits and then sees the new tail.` },
        { title: 'When a chain is worth it', kind: 'Rule of thumb', drop: 's5', code: 'good', state: 's1:active s2:active s3:active s4:active n1:hot n2:hot n3:hot', run: 's1 s2 s3 s4',
          body: `Use a chain when queries **walk** the order. If you only list events by time, a \`seq\` or timestamp property with an index is simpler, and writers do not queue on one node.\n\nSkip \`PREVIOUS\` edges. \`NEXT\` can be read backwards.`,
          facts: { title: 'Chain or sort?', rows: [['Neighbours in order', 'what led to the delete', 'chain'], ['Newest few', 'LAST, walk back', 'chain'], ['Time window', 'last hour', 'index'], ['Heavy parallel writes', 'telemetry', 'index']] } },
      ],
      quiz: { q: 'You store 40 million IoT readings per day from 200 devices. Dashboards show "readings between 9 and 10". A colleague wants a `NEXT` chain per device. Your view?', options: ['Good idea, chains always beat sorting', 'Use one global chain so that devices can be compared', 'Use NEXT and PREVIOUS so both directions are fast', 'Skip it: the query is a time window, so an indexed timestamp fits better'], answer: 3, why: 'Nobody walks from reading to reading. A chain would add a lock per device on every write and still needs a walk to find 9:00. A window query is what an index does well.' },
      sources: [['Neo4j: modeling designs, linked lists', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/'], ['Neo4j: concurrent data access and locks', 'https://neo4j.com/docs/operations-manual/current/database-internals/concurrent-data-access/'], ['Cypher manual: variable-length paths', 'https://neo4j.com/docs/cypher-manual/current/patterns/variable-length-paths/']],
    },

    {
      slug: 'time-and-versions', title: 'Time and Versions',
      real: { name: 'MiFID II record keeping', text: `EU investment firms must let a regulator reconstitute each key stage of a transaction. The MiFID II rules add a hard part: corrections, and what the record said before each correction, must be easy to find. A database that overwrites the old value has already lost the answer.`,
        source: ['Regulation (EU) 2017/565, Article 72', 'https://www.legislation.gov.uk/eur/2017/565/article/72/adopted'] },
      code: {
        bad: { title: 'Overwrite', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (c:Client {id: $id})-[r:CLASSED_AS]->()
DELETE r
WITH c
MATCH (k:Category {name: $newCategory})
CREATE (c)-[:CLASSED_AS]->(k)
// the old category is gone for good` },
        good: { title: 'Ask as of a date', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (c:Client {id: $id})
      -[r:CLASSED_AS]->(k:Category)
WHERE r.validFrom <= $at
  AND (r.validTo IS NULL OR $at < r.validTo)
RETURN k.name

// what did the firm believe at the time?
//   AND r.recordedAt <= $asKnownOn
//   AND (r.replacedAt IS NULL
//        OR $asKnownOn < r.replacedAt)` },
        idx: { title: 'Time window', tab: 'Index', lang: 'cypher', src: `
CREATE INDEX order_placed
FOR (o:Order) ON (o.placedAt);

MATCH (o:Order)
WHERE o.placedAt >= datetime('2026-04-01')
  AND o.placedAt <  datetime('2026-05-01')
RETURN o.id, o.placedAt` },
      },
      scene: {
        s: node(-250, 0, 'Client 48'), t1: node(130, -110, 'Retail'), t2: node(130, 110, 'Professional'),
        o0: edge('s', 't2', 'CLASSED_AS'), o1: edge('s', 't1', 'Jan 1 to Apr 1'), o2: edge('s', 't2', 'Apr 1 to now'),
        v1: node(0, -110, 'State v1'), v2: node(0, 110, 'State v2'),
        h1: edge('s', 'v1', 'HAS_STATE'), h2: edge('s', 'v2', 'HAS_STATE'), cur: edge('s', 'v2', 'CURRENT', { bend: 58 }), pv: edge('v2', 'v1', 'PREVIOUS'),
        ps: panel(230, -110, 'v1: Jan 1 to Apr 1', ['category: retail', 'order limit: 10k'], { w: 160 }), pt: panel(230, 110, 'v2: Apr 1 to now', ['category: professional', 'order limit: 250k'], { w: 170 }),
        fact: panel(0, -90, 'client = Professional', ['valid from: Apr 1', 'recorded at: Apr 9'], { w: 185 }),
        inc: node(-10, 110, 'Order 88', { badge: 'Apr 5' }), hit: edge('inc', 's', 'PLACED_BY'),
        old: panel(250, -90, 'what the graph said', ['Apr 5: Retail', 'Apr 9: Professional'], { w: 170 }),
        y: node(-240, -120, '2026'), m: node(-60, -40, 'April'), d: node(120, 40, 'Apr 5'), d2: node(140, -130, 'Apr 6'), i1: node(290, 130, 'Order 88 '), i2: node(310, -50, 'Order 91'), 
        ym: edge('y', 'm', 'HAS'), md: edge('m', 'd', 'HAS'), md2: edge('m', 'd2', 'HAS'), di: edge('i1', 'd', 'ON'), di2: edge('i2', 'd2', 'ON'),
        ix: panel(-170, 60, 'range index: placedAt', ['2026-03-30  Order 80', '2026-04-01  Order 81', '…', '2026-04-05  Order 88', '2026-04-06  Order 91', '…', '2026-04-30  Order 96', '2026-05-02  Order 97'], { w: 200 }),
      },
      around: `
        m: Apr 1, Apr 3, Apr 9, Apr 14, Apr 22, Apr 30
        d: <Order 86, <Order 87, <Order 89
        d2: <Order 90, <Order 92
        Apr 1: <Order 81, <Order 82
        Apr 3: <Order 84
        Apr 9: <Order 93, <Order 94
        Apr 14: <Order 95
        Apr 30: <Order 96
        Order 81: Client 12
        Order 84: Client 12
        Order 93: Client 30
        Order 95: Client 30`,
      steps: [
        { title: 'The graph only knows today', kind: 'Avoid', add: 's t2 o0', code: 'bad', focus: '2,5', state: 't2:active o0:hot',
          tags: [['s', 'what was it in March?', { dx: 30, dy: 110, tone: 'bad' }]],
          body: `An investment firm classes each client as retail or professional. Client 48 moved from one to the other. The sync deleted one relationship and created another.\n\nA regulator now asks about an order from March. The graph says "professional", so a missing retail check looks fine. Overwriting is fine until somebody asks about the past, and auditors always do. The client is invented.` },
        { title: 'Put dates on the fact', kind: 'Prefer', drop: 'o0', add: 't1 o1 o2', code: 'good', focus: '1-5', state: 'o1:new o2:new t1:active t2:active',
          body: `Keep both relationships and give each a **validity interval**: \`validFrom\` and \`validTo\`. A change closes one interval and opens another. The March order finds "retail" again.\n\nEvery query must now state a date. Forgetting the filter returns past and present categories mixed together.` },
        { title: 'Split identity from state', kind: 'Prefer', drop: 't1 t2', add: 'v1 v2 h1 h2 pv ps pt', code: 'good', state: 'v1:active v2:found pt:row0 ps:row0',
          body: `The category and the order limit changed together. When several properties do that, dates on each are messy. Keep one stable \`Client\` node for identity and hang a **state node** off it for every version.\n\nLinks that never change point at the client. Values that change sit on the state.` },
        { title: 'Mark the current state', kind: 'Prefer', drop: 'h2', add: 'cur', code: 'good', state: 'cur:hot v2:found v1:out ps:out h1:out', run: 's v2',
          body: `The trading desk wants today's category. A \`CURRENT\` relationship takes it there in one hop, without a date filter.\n\nThe cost: each update writes a new node and moves a pointer. Version only what someone will ask about, because every state you keep makes the graph larger.` },
        { title: 'There are two clocks', kind: 'Watch out', drop: 'v1 v2 ps pt', add: 'fact inc hit old', code: 'good', focus: '7-10', state: 'fact:row0:row1 inc:active old:row0',
          body: `The change was valid from April 1 but typed in on April 9. On April 5 the desk correctly followed the graph and treated order 88 as retail. Without the second date, the desk looks wrong.\n\n**Valid time** is when a fact held. **Transaction time** is when the database learned it. Audits and disputes need both.` },
        { title: 'Calendar trees', kind: 'Trade-off', drop: 's fact inc old', add: 'y m d d2 i1 i2 ym md md2 di di2', code: 'idx', focus: '4-7', state: 'y:active m:active d:active d2:active', run: 'y m d i1', near: 'm',
          tags: [['d', 'one hub per day', { dx: -60, dy: 100, tone: 'bad' }]],
          body: `The regulator also wants every order from April. Older designs link events to year, month and day nodes. A range over April then visits thirty day nodes, a few of them shown here, and each busy day collects a crowd of orders.\n\nTime trees still fit when the period has facts of its own, such as a fiscal quarter with a budget.` },
        { title: 'An index is usually enough', kind: 'Prefer', drop: 'y m d d2', add: 'ix', move: { i2: [140, -10], i1: [140, 130] }, code: 'idx', focus: '1-2,5-6', state: 'ix:row1:row2:row3:row4:row5:row6 i1:found i2:found',
          body: `Store a temporal value on the order and index it. April becomes one range lookup, at any precision, with no extra nodes to maintain.`,
          note: ['Sources differ', 'Neo4j\'s modeling tips suggest separate nodes for dates you filter on. That page does not weigh it against a range index. Profile both on your own data if this query matters.'],
          facts: { title: 'Which time model?', rows: [['One link changes', 'client category', 'interval on edge'], ['Many values change', 'client profile', 'state nodes'], ['Late corrections', 'audit', 'two clocks'], ['Events in a window', 'orders in April', 'index']] } },
      ],
      quiz: { q: 'A regulator asks: "On 12 May, which customers did you believe were high risk?" Risk ratings are often corrected weeks later. What must the model hold?', options: ['Only the current rating, plus nightly backups', 'Both when a rating applied and when it was recorded or replaced', 'A day node for 12 May linked to every customer', 'When each rating was valid in the real world'], answer: 1, why: 'The question is about what you believed, so valid time alone gives today\'s corrected view of May. You need transaction time as well, to rebuild what the database said on that day.' },
      sources: [['Martin Fowler: Bitemporal History', 'https://martinfowler.com/articles/bitemporal-history.html'], ['XTDB: time in XTDB', 'https://docs.xtdb.com/about/time-in-xtdb.html'], ['Neo4j modeling tips: the other view on dates', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-tips/']],
    },

    {
      slug: 'hierarchies', title: 'Hierarchies',
      real: { name: 'Lehman Brothers, 2008', text: `When Lehman Brothers failed in September 2008, the firms it did business with struggled to assess their total exposure. No industrywide standard existed to identify and link the entities affected. The Legal Entity Identifier (LEI) now gives each legal entity one code.`,
        source: ['US Office of Financial Research: the LEI', 'https://www.financialresearch.gov/data/legal-entity-identifier/'] },
      code: {
        bad: { title: 'Fixed levels', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (c:Company)
WHERE c.level1 = 'Europe'
   OR c.level2 = 'Europe'
   OR c.level3 = 'Europe'
RETURN sum(c.owed) AS total` },
        good: { title: 'Any depth', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (:Company {id: 'europe'})
      <-[:PART_OF]-{0,20}(c:Company)
WITH DISTINCT c        // count each company once
RETURN sum(c.owed) AS total` },
        guard: { title: 'No loops', tab: 'Guard', lang: 'cypher', src: `
MATCH (child:Company {id: $child})
MATCH (parent:Company {id: $parent})
WHERE NOT EXISTS {
  (parent)-[:PART_OF]->{0,50}(child)
}
MERGE (child)-[:PART_OF]->(parent)
RETURN count(*) AS linked   // 0 means refused` },
      },
      scene: {
        p: panel(-220, -100, 'London Ltd', ['level1: Holdings', 'level2: Europe', 'level3: Securities', 'owed: 40'], { w: 150 }),
        p2: panel(30, 40, 'Paris SA', ['level1: Holdings', 'level2: Europe', 'level3: Securities', 'owed: 25'], { w: 150 }),
        p3: panel(270, -100, 'after the reorg', ['level2: Europe', 'level3: EU Holding ?', 'level4: ?'], { w: 160 }),
        g: node(40, -180, 'Holdings'), re: node(-150, -90, 'Europe'), cl: node(230, -90, 'Americas'),
        eu: node(-300, 10, 'EU Holding'), pa: node(-110, 60, 'Securities'), le: node(-280, 185, 'London Ltd', { badge: '40' }), fr: node(30, 180, 'Paris SA', { badge: '25' }), op: node(270, 60, 'New York Inc', { badge: '90' }),
        a1: edge('re', 'g', 'PART_OF'), a2: edge('cl', 'g', 'PART_OF'), a3: edge('pa', 're', 'PART_OF'), a4: edge('le', 'pa', 'PART_OF'), a5: edge('fr', 'pa', 'PART_OF'), a6: edge('op', 'cl', 'PART_OF'),
        b1: edge('eu', 're', 'PART_OF'), b2: edge('pa', 'eu', 'PART_OF', { at: 0.42 }),
        dup: edge('fr', 'cl', 'PART_OF', { at: 0.4 }), loop: edge('re', 'fr', 'PART_OF', { bend: -120, at: 0.45 }),
      },
      around: `
        g: <Asia Pacific
        cl: <Boston LLC, <Toronto Ltd, <Chicago LLC
        op: <Austin LLC, <Denver LLC, Loan 171
        Asia Pacific: <Tokyo KK, <Singapore Pte, <Sydney Pty
        Tokyo KK: <Osaka KK, Loan 162
        Singapore Pte: <Jakarta PT, Swap 230
        le: Loan 114, Swap 207, Repo 31
        fr: Bond 62, Loan 140
        Boston LLC: Loan 155
        Toronto Ltd: Bond 70
        Loan 140: Guarantee 9
        Loan 171: Guarantee 9`,
      steps: [
        { title: 'Levels as columns', kind: 'Avoid', add: 'p p2 p3', code: 'bad', focus: '2-4', state: 'p:row1 p2:row1 p3:row1:row2',
          tags: [['p3', 'one new level, every row changes', { dx: -20, dy: 185, tone: 'bad' }]],
          body: `A large trading group is about to fail. Your risk officer asks: how much does its Europe arm owe us, with every company under it? The records carry \`level1\` to \`level3\`.\n\nThen the group puts "EU Holding" in between. Each company below needs an update and every query needs another \`OR\`. The names are invented and amounts are in millions.` },
        { title: 'One edge per parent', kind: 'Prefer', drop: 'p p2 p3', add: 'g re cl pa le fr op a1 a2 a3 a4 a5 a6', code: 'good', focus: '1-2', state: 'a3:new a4:new a5:new a1:new a2:new a6:new',
          body: `Make every company a node and link each one to its direct parent with \`PART_OF\`. No company knows its depth. LEI records do the same: a company reports its direct and its ultimate parent. The small discs are the group's other companies, and the loans and trades behind the amounts.\n\nPoint the arrow from child to parent. A child usually has one parent and a parent has many children, so writes touch the small side.` },
        { title: 'Roll up with one pattern', kind: 'Prefer', code: 'good', focus: '1-4', state: 're:found pa:active le:active fr:active a3:hot a4:hot a5:hot g:out cl:out op:out a1:out a2:out a6:out', run: 're pa le',
          tags: [['re', '40 + 25 = 65', { dx: -90, dy: -50, tone: 'accent' }]],
          body: `Start at Europe and follow \`PART_OF\` backwards, zero to twenty times. Zero includes Europe itself. The risk officer gets one number: 65 million. The other regions are never read.\n\nThe pattern is the same for one company, a region or the whole group. Keep the upper bound: it stops a runaway query on bad data.` },
        { title: 'A reorg is one move', kind: 'Payoff', drop: 'a3', add: 'eu b1 b2', code: 'good', state: 'eu:found b1:new b2:new pa:active',
          body: `Insert EU Holding, link it to Europe, and move Securities below it. Two new edges and one deleted.\n\nLondon and Paris were not touched, and the exposure query returns the right total without an edit. Branches of different depth are fine too.` },
        { title: 'Two parents, counted twice', kind: 'Watch out', add: 'dup', code: 'good', focus: '3', state: 'fr:active dup:hot a5:hot b2:hot b1:hot a1:hot a2:hot g:found', run: 'fr cl g',
          tags: [['fr', 'two paths up to Holdings', { dx: 120, dy: 85, tone: 'accent' }]],
          body: `Paris SA is a joint venture, so Americas owns part of it too. From Holdings there are now two paths to it, and a plain sum counts its 25 million twice.\n\n\`DISTINCT\` on the company fixes the total. If the business wants the amount split, put a share on each edge and multiply along the path.` },
        { title: 'Loops break the meaning', kind: 'Avoid', drop: 'dup', add: 'loop', code: 'guard', focus: '3-5', state: 'loop:hot a5:hot b2:hot b1:hot re:active fr:active pa:active eu:active', run: 're fr pa eu re',
          body: `A bad import makes Europe part of Paris SA. Now every company in the loop is above and below the others, and the exposure figures are nonsense.\n\nCypher does not hang, because a path never reuses a relationship. It returns wrong totals. Check for a path back before you add a parent.` },
        { title: 'Precompute only when measured', kind: 'Rule of thumb', drop: 'loop', code: 'good', state: 're:active eu:active pa:active le:active fr:active b1:hot b2:hot a4:hot a5:hot',
          body: `If a deep rollup runs thousands of times a minute, store totals or ancestor links as derived data and rebuild them on change. Start without them.`,
          facts: { title: 'Hierarchy choices', rows: [['Depth varies', 'company groups', 'parent edges'], ['Two parents', 'joint venture', 'DISTINCT'], ['Hot rollup', 'dashboards', 'derived total'], ['Fixed 2 levels', 'country, city', 'property is fine']] } },
      ],
      quiz: { q: 'A product sits in two categories. The report "revenue for All Products" is higher than total revenue. What is the right first fix?', options: ['Forbid products from having a second category', 'Reduce the maximum depth in the pattern', 'Count each product once with DISTINCT before summing', 'Store the category path as text on the product'], answer: 2, why: 'The product is reached by two paths and added twice. Removing duplicate nodes before the sum repairs the total and keeps a true business fact, the second category.' },
      sources: [['GLEIF: Level 2 data, who owns whom', 'https://www.gleif.org/en/lei-data/access-and-use-lei-data/level-2-data-who-owns-whom'], ['Cypher manual: variable-length paths', 'https://neo4j.com/docs/cypher-manual/current/patterns/variable-length-paths/'], ['Cypher manual: match modes', 'https://neo4j.com/docs/cypher-manual/current/patterns/match-modes/']],
    },

    {
      slug: 'access-graphs', title: 'Access Graphs',
      real: { name: 'Google Zanzibar', text: `Google needed one way to answer "may this user open this?" for Calendar, Cloud, Drive, Maps, Photos and YouTube. Groups contain other groups, and a document can inherit viewers from its folder. One check can mean following a long chain. Google built Zanzibar for this. It stores trillions of access control lists.`,
        source: ['Google: the Zanzibar paper, USENIX ATC 2019', 'https://www.usenix.org/system/files/atc19-pang.pdf'] },
      code: {
        bad: { title: 'Flattened access', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
// rebuilt every night
MATCH (u:User {id: $user})
      -[:CAN_READ]->(s:Secret {id: $secret})
RETURN count(*) > 0 AS allowed
// why? since when? through what? unknown` },
        good: { title: 'Follow the grant', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (u:User {id: $user})
MATCH (s:Secret {id: $secret})
MATCH path = (u)-[:MEMBER_OF]->{0,8}()
      -[:HAS]->(a:Allow)-[:ON]->()
      <-[:IN]-{0,8}(s)
MATCH (a)-[:GRANTS]->(:Role)
      -[:CONTAINS]->(:Permission {name: $perm})
RETURN path` },
        deny: { title: 'Deny wins', tab: 'Deny', lang: 'cypher', src: `
// add before RETURN in the previous query
WHERE NOT EXISTS {
  MATCH (u)-[:MEMBER_OF]->{0,8}()
        -[:HAS]->(d:Deny)-[:ON]->()
        <-[:IN]-{0,8}(s)
  MATCH (d)-[:BLOCKS]->
        (:Permission {name: $perm})
}` },
      },
      scene: {
        ana: node(-300, -120, 'contractor'), onc: node(-300, 30, 'on-call'), plat: node(-140, -60, 'platform'),
        al: node(60, -60, 'Allow'), role: node(-20, -185, 'Reader'),
        fo: node(250, -60, 'prod folder'), pr: node(250, 65, 'payments'), se: node(250, 190, 'db-secret'), org: node(250, -185, 'org'),
        de: node(50, 125, 'Deny'),
        can: edge('ana', 'se', 'CAN_READ'), ben: node(-300, 170, 'ex-employee'), can2: edge('ben', 'se', 'CAN_READ'),
        m1: edge('ana', 'onc', 'MEMBER_OF'), m2: edge('onc', 'plat', 'MEMBER_OF', { at: 0.45 }), h: edge('plat', 'al', 'HAS'), g: edge('al', 'role', 'GRANTS'), on: edge('al', 'fo', 'ON'),
        i1: edge('se', 'pr', 'IN'), i2: edge('pr', 'fo', 'IN'), i3: edge('fo', 'org', 'IN'),
        hd: edge('onc', 'de', 'HAS'), od: edge('de', 'pr', 'ON'),
      },
      around: `
        onc: <Engineer 9, <Engineer 14
        plat: <Engineer 9, <Engineer 5, <sre
        sre: <Engineer 21, <Engineer 22
        ana: Laptop 88
        fo: <search, <catalog, <shared-net
        pr: <orders-db, <payment-queue, <logs-bucket
        org: <dev folder, <sandbox
        dev folder: <demo-app, <test-data
        search: <search-index
        catalog: <image-bucket, <catalog-db
        se: KMS key 3
        orders-db: KMS key 3
        Engineer 14: Laptop 91`,
      steps: [
        { title: 'A question every audit asks', kind: 'Concept', alone: true, add: 'ana se', code: 'good', focus: '1-2', state: 'ana:active se:active',
          tags: [['ana', 'can they read this secret?', { dx: 60, dy: -50, tone: 'quiet' }]],
          body: `An auditor asks: can this contractor read the production database secret, and why? No single record holds the answer.\n\nIt depends on their groups, the roles those groups hold, where the roles were granted, and what the secret inherits. That is a path question, and Zanzibar answers the same kind for Google. The cloud estate here is an example.` },
        { title: 'The nightly answer table', kind: 'Avoid', alone: true, add: 'ben can can2', code: 'bad', focus: '1-4', state: 'can:hot can2:hot',
          tags: [['ben', 'left the company at noon', { dx: 60, dy: 85, tone: 'bad' }]],
          body: `A tempting shortcut is to compute every user and resource pair at night and store \`CAN_READ\`.\n\nIt is stale by lunch: someone who left at noon can still read the secret until the next run. It grows with users times resources, and it cannot say **why** access exists. When the auditor asks which grant to remove, you have nothing to show.` },
        { title: 'Store what was granted', kind: 'Prefer', drop: 'ben can can2', add: 'onc plat m1 m2', code: 'good', focus: '3', state: 'm1:new m2:new', run: 'ana onc plat',
          body: `Record only the facts someone actually configured. The contractor is in \`on-call\`, and \`on-call\` is itself a member of \`platform\`. Zanzibar stores nested groups this way too.\n\nThey need no special case. The pattern follows \`MEMBER_OF\` up to eight times, and zero times covers grants made to the contractor directly.` },
        { title: 'A grant ties three things', kind: 'Prefer', add: 'al role fo h g on', code: 'good', focus: '4,6-7', state: 'al:found h:new g:new on:new',
          body: `A grant says **who** gets **which role** on **what scope**. Three participants means an intermediate node, here called \`Allow\`.\n\nKeep the same shape as your cloud: AWS policies, Azure role assignments and Google Cloud bindings all load into it, each with its own details.` },
        { title: 'Resources inherit downwards', kind: 'Inheritance', add: 'org pr se i1 i2 i3', code: 'good', focus: '3-5', state: 'ana:active m1:hot m2:hot h:hot al:found on:hot i2:hot i1:hot se:found org:out i3:out', run: 'ana onc plat al fo pr se',
          body: `The role was granted on a folder. The secret sits in a project inside that folder and inherits the grant. So does everything else in the folder. Nobody ever gave the contractor this secret by name.\n\nThe query climbs from the user and from the secret, and both sides meet at the scope. Google Cloud, for example, resolves allow policies down its hierarchy this way.` },
        { title: 'Then look for a deny', kind: 'Fix', add: 'de hd od', code: 'deny', focus: '2-8', state: 'de:found hd:hot od:hot al:out h:out on:out g:out role:out se:active', run: 'onc de pr se',
          body: `An allow path is half the answer. In AWS an explicit deny overrides an allow, and Google Cloud checks deny policies first.\n\nHere \`on-call\` is denied on the project, so the contractor cannot read the secret. A tool that shows only allow paths would send the auditor after access that does not exist.` },
        { title: 'The path is the evidence', kind: 'Rule of thumb', code: 'good', focus: '8', state: 'ana:active onc:active plat:active al:active fo:active pr:active se:active de:active',
          body: `Return the path, not a yes or no. The auditor sees which grant to remove.\n\nConditions such as MFA or source IP are decided at request time. Use this graph to **analyse** access, and leave **enforcement** to the cloud provider.`,
          facts: { title: 'Access questions', rows: [['Why can they read it?', 'both ends fixed', 'path'], ['Who can read it?', 'start at secret', 'climb'], ['What can they reach?', 'start at user', 'fan out'], ['Is this call allowed?', 'request time', 'ask IAM']] } },
      ],
      quiz: { q: 'Your access graph shows a path from a contractor to a payroll bucket. The security lead wants to declare a breach. What do you check first?', options: ['Whether a deny or a condition on that path blocks the access', 'Whether the path is the shortest one in the graph', 'Whether the contractor node has a unique id constraint', 'Whether the bucket has other readers as well'], answer: 0, why: 'An allow path shows possible access. Explicit denies override it, and conditions such as network or MFA may never be met. Check both, then look at the access logs for actual use.' },
      sources: [['AWS IAM: how requests are allowed or denied', 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic_policy-eval-denyallow.html'], ['Google Cloud IAM: hierarchy and access control', 'https://docs.cloud.google.com/iam/docs/resource-hierarchy-access-control'], ['Google Cloud IAM: deny policies', 'https://docs.cloud.google.com/iam/docs/deny-overview']],
    },

    {
      slug: 'fraud-rings', title: 'Fraud Rings',
      real: { name: 'The 7,000 fake identities case, 2013', text: `In 2013, US prosecutors described a ring that used at least 7,000 fake identities to get more than 25,000 credit cards. Losses were at least $200 million. Each fake person built a good credit score. Behind them were more than 1,800 mailing addresses that the ring had set up. Links like these show what a single account hides.`,
        source: ['NBC News: 18 charged in $200M card fraud', 'https://www.nbcnews.com/business/business-news/18-charged-200m-global-credit-card-fraud-flna1b8260642'] },
      code: {
        bad: { title: 'Any shared value', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (a:Account)-[:USES]->(i:Identifier)
      <-[:USES]-(b:Account)
RETURN a.id, b.id
// one office IP pairs up a whole company` },
        good: { title: 'Rare, repeated', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (i:Identifier)
WHERE COUNT { (i)<-[:USES]-() } <= $maxShared
MATCH (a:Account)-[:USES]->(i)
      <-[:USES]-(b:Account)
WHERE a.id < b.id
WITH a, b, collect(i.value) AS evidence
WHERE size(evidence) >= $minShared
RETURN a.id, b.id, evidence` },
        gds: { title: 'Project, score', tab: 'GDS', lang: 'cypher', src: `
MATCH (a:Account)-[:USES]->(i:Identifier)
WHERE COUNT { (i)<-[:USES]-() } <= $maxShared
RETURN gds.graph.project('shared', a, i);

CALL gds.nodeSimilarity.write('shared', {
  similarityCutoff: 0.3,   // tune on your cases
  writeRelationshipType: 'SIMILAR',
  writeProperty: 'score'
}) YIELD relationshipsWritten;
// then group accounts with gds.wcc on SIMILAR` },
      },
      scene: {
        a1: node(-300, 0, 'acct 101'), a2: node(-10, -20, 'acct 102'), a3: node(-20, 180, 'acct 103'),
        tb: panel(230, 30, 'risk score per account', ['101   low', '102   low', '103   low'], { w: 170 }),
        dv: node(-160, -130, 'PO box 118'), cd: node(-170, 110, 'device 7f3'), ph: node(140, 90, 'phone 0199'),
        u1: edge('a1', 'dv', 'USES'), u2: edge('a2', 'dv', 'USES'), u3: edge('a1', 'cd', 'USES'), u4: edge('a3', 'cd', 'USES'), u5: edge('a2', 'ph', 'USES'), u6: edge('a3', 'ph', 'USES'),
        ip: node(170, -120, 'office IP'), b1: node(340, -10, 'acct 220'), b2: node(340, -190, 'acct 221'),
        x1: edge('a2', 'ip', 'USES'), x2: edge('b1', 'ip', 'USES'), x3: edge('b2', 'ip', 'USES'),
        m1: edge('a1', 'a2', 'SIMILAR', { arrow: false }), m2: edge('a1', 'a3', 'SIMILAR', { arrow: false }), m3: edge('a2', 'a3', 'SIMILAR', { arrow: false }),
        cs: panel(220, 80, 'case 512: evidence', ['101, 102: PO box 118', '101, 103: device 7f3', '102, 103: phone 0199'], { w: 190 }),
      },
      around: `
        a1: Email 101, Merchant 8, Branch 3
        a2: Email 102, Merchant 21
        a3: Email 103, Branch 5
        Merchant 8: <acct 130, <acct 134, <acct 147
        acct 130: device 2c1
        Merchant 21: <acct 152
        acct 152: phone 0142
        Branch 5: <acct 160
        ip: <acct 222, <acct 223, <acct 224, <acct 225, <acct 226, <acct 227, <acct 228, <acct 229
        b1: phone 0177
        b2: device 9d4
        acct 224: Email 224
        acct 226: device 5e8`,
      steps: [
        { title: 'Each account looks clean', kind: 'Avoid', alone: true, add: 'a1 a2 a3 tb', code: 'bad', state: 'tb:row0:row1:row2',
          tags: [['a2', 'scored one at a time', { dx: 0, dy: -70, tone: 'bad' }]],
          body: `A bank's fraud analyst looks at three new credit card accounts. Each has a plausible name and a good credit score, so a model that scores accounts one by one passes them all. The bank finds out when nobody repays.\n\nWhat gives them away is between the accounts, and a table of accounts has no column for it. These accounts are invented.` },
        { title: 'Make identifiers into nodes', kind: 'Prefer', drop: 'tb', add: 'dv cd ph u1 u2 u3 u4 u5 u6', code: 'good', focus: '3-4', state: 'dv:active cd:active ph:active',
          body: `Turn the mailing address, device and phone into nodes and link each account that used them. The small discs are ordinary background: emails, merchants, branches, other customers.\n\nNormalise values before you load them, for example one address format. "PO Box 118" and "P.O. Box 118" would be two nodes, and the link you were looking for never appears.` },
        { title: 'The ring closes', kind: 'Pattern', code: 'good', focus: '3-8', state: 'a1:found a2:found a3:found u1:hot u2:hot u3:hot u4:hot u5:hot u6:hot', run: 'a1 dv a2 ph a3 cd a1',
          body: `Account 101 shares a PO box with 102, which shares a phone with 103, which shares a device with 101. The bead comes back to where it started.\n\nNo pair is alarming alone. A closed loop through different kinds of identifier rarely happens by accident.` },
        { title: 'Common values link everyone', kind: 'Avoid', add: 'ip b1 b2 x1 x2 x3', code: 'bad', focus: '1-3', state: 'ip:active x1:hot x2:hot x3:hot b1:active b2:active', run: 'b1 ip a2', near: 'ip',
          tags: [['b1', 'innocent coworkers', { dx: -30, dy: 105, tone: 'bad' }]],
          body: `Now add the IP address. Everyone behind the same office gateway shares it, so honest customers join the ring and get their cards blocked.\n\nMobile carriers, public wifi and a placeholder phone like 0000000 do the same. One such node can fuse thousands of accounts into a single "ring".` },
        { title: 'Count sharers before linking', kind: 'Fix', drop: 'b1 b2', code: 'good', focus: '1-2,6-7', state: 'ip:out x1:out dv:found cd:found ph:found a1:active a2:active a3:active',
          tags: [['ip', '2,300 accounts: ignored', { dx: 40, dy: 100, tone: 'good' }]],
          body: `An identifier shared by three accounts is evidence. One shared by thousands is background. Skip identifiers above a limit, and ask for more than one shared item when the signal is weak.\n\nChoose both limits by testing on confirmed cases.` },
        { title: 'Project to account links', kind: 'Scale up', alone: true, drop: 'dv cd ph ip', add: 'm1 m2 m3', code: 'gds', focus: '1-9', state: 'm1:new m2:new m3:new a1:found a2:found a3:found',
          body: `For the bank's whole card portfolio, turn "both use X" into a direct \`SIMILAR\` link with a score. This is a **projection**: two kinds of node become one.\n\nThen find connected groups. Filter the common identifiers **before** this step, or their noise is baked in.` },
        { title: 'Keep the evidence', kind: 'Rule of thumb', alone: true, add: 'cs', code: 'good', focus: '5-7', state: 'cs:row0:row1:row2 m1:hot m2:hot m3:hot',
          body: `A score of 0.8 convinces nobody. Give the analyst the shared items behind it. Families also share addresses and devices, so a ring opens a case and a person decides.`,
          facts: { title: 'How much is a link worth?', rows: [['Device, card', 'few sharers', 'strong'], ['Phone, address', 'households', 'medium'], ['IP, user agent', 'many sharers', 'weak'], ['Placeholder value', '0000000', 'drop']] } },
      ],
      quiz: { q: 'After a new data feed, the largest "ring" jumps from 14 accounts to 61,000. What is the most likely cause?', options: ['A very large criminal network has just been uncovered', 'The similarity score is rounded too coarsely', 'The new accounts have no identifiers', 'A common or placeholder identifier now connects unrelated accounts'], answer: 3, why: 'Connected groups merge as soon as a single node touches both. Look at the identifiers with the most accounts first. A default value or a shared gateway is far more likely than a ring of that size.' },
      sources: [['Neo4j GDS: Node Similarity', 'https://neo4j.com/docs/graph-data-science/current/algorithms/node-similarity/'], ['Neo4j GDS: Weakly Connected Components', 'https://neo4j.com/docs/graph-data-science/current/algorithms/wcc/'], ['Cypher manual: COUNT subqueries', 'https://neo4j.com/docs/cypher-manual/current/subqueries/count/']],
    },

    {
      slug: 'taming-supernodes', title: 'Taming Supernodes',
      real: { name: 'Celebrity accounts at Twitter, 2013', text: `Twitter copied each new tweet into the home timeline of every follower. Lady Gaga had 31 million followers, so one tweet meant tens of millions of inserts. Queues backed up, and people saw replies before the original tweet. Twitter's answer was to stop copying for such accounts and merge their tweets in at read time.`,
        source: ['High Scalability: Twitter timelines at scale', 'https://highscalability.com/blog/2013/7/8/the-architecture-twitter-uses-to-deal-with-150m-active-users.html'] },
      code: {
        bad: { title: 'Open the hub', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (:Region {name: 'eu-west-1'})--(a)
WHERE a:Alert AND a.at >= $from
RETURN a
// walks every link of the region` },
        good: { title: 'Buckets', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (:Region {name: 'eu-west-1'})
      <-[:OF]-(d:RegionDay {date: $day})
      <-[:ON_DAY]-(a:Alert)
RETURN a` },
        idx: { title: 'Edge index', tab: 'Index', lang: 'cypher', src: `
CREATE INDEX raised_region_at
FOR ()-[r:RAISED_IN]-() ON (r.region, r.at);

MATCH (a:Alert)-[r:RAISED_IN]->(:Region)
WHERE r.region = 'eu-west-1'
  AND r.at >= $from AND r.at < $to
RETURN a
// check with PROFILE: an index seek on r` },
        guard: { title: 'Guard', tab: 'Guard', lang: 'cypher', src: `
MATCH (:Service {id: $id})-->(x)
WHERE COUNT { (x)<--() } < 1000
MATCH (x)<--(other:Service)
RETURN x.name, collect(other.name)` },
      },
      scene: {
        hub: node(0, -10, 'eu-west-1', { badge: '2M links' }),
        s1: node(-280, -110, 'checkout'), s2: node(-280, 90, 'search'), db: node(0, 170, 'orders-db'),
        a1: node(270, -140, 'disk full'), a2: node(300, -10, 'API slow'), a3: node(270, 120, 'cert expired'),
        e1: edge('s1', 'hub', 'IN'), e2: edge('s2', 'hub', 'IN'), e3: edge('db', 'hub', 'IN'), e4: edge('a1', 'hub', 'IN'), e5: edge('a2', 'hub', 'IN'), e6: edge('a3', 'hub', 'IN'),
        t1: edge('s1', 'hub', 'RUNS_IN'), t2: edge('s2', 'hub', 'RUNS_IN'), t3: edge('db', 'hub', 'STORED_IN'), t4: edge('a1', 'hub', 'RAISED_IN'), t5: edge('a2', 'hub', 'RAISED_IN'), t6: edge('a3', 'hub', 'RAISED_IN'),
        p1: panel(-275, -5, 'on each service', ['region: eu-west-1', '(indexed)'], { w: 150 }),
        hub2: node(-260, -10, 'eu-west-1 ', { badge: '1 link per day' }), d1: node(10, -110, 'Apr 5'), d2: node(10, 100, 'Apr 6'), o1: edge('d1', 'hub2', 'OF'), o2: edge('d2', 'hub2', 'OF'),
        b1: edge('a1', 'd1', 'ON_DAY'), b2: edge('a2', 'd1', 'ON_DAY'), b3: edge('a3', 'd2', 'ON_DAY'),
        ix: panel(-10, 165, 'index on RAISED_IN (region, at)', ['eu-west-1, Apr 5  →  disk full', 'eu-west-1, Apr 5  →  API slow', 'eu-west-1, Apr 5  →  queue lag', 'eu-west-1, Apr 5  →  pod restart', 'eu-west-1, Apr 6  →  cert expired', '… and many more'], { w: 245 }),
      },
      around: `
        hub: <billing, <login, <catalog, <orders-queue, <image-bucket, <host-17, <host-22, <host-31, <users-db, <gateway, <reports
        s1: orders-queue, Team Shop
        billing: orders-queue, Team Shop
        login: users-db
        catalog: image-bucket, host-22
        s2: search-index
        reports: users-db
        d1: <queue lag, <pod restart
        d2: <high CPU, <low memory`,
      steps: [
        { title: 'One region, two million links', kind: 'Avoid', add: 'hub s1 s2 db a1 a2 a3 e1 e2 e3 e4 e5 e6', code: 'bad', focus: '1-2', state: 'hub:active e1:hot e2:hot e3:hot e4:hot e5:hot e6:hot', near: 'hub',
          body: `In a cloud estate, the celebrity is the region. Every service, database and alert links to it with \`IN\`. It is a **supernode**: a node with far more relationships than the rest.\n\nDuring an outage the on-call engineer asks for "alerts today in eu-west-1". The query opens all two million links to find a few hundred, and the engineer waits. Here are five repairs, cheapest first. The numbers are an example.` },
        { title: 'Name the type and direction', kind: 'Fix 1', drop: 'e1 e2 e3 e4 e5 e6', add: 't1 t2 t3 t4 t5 t6', code: 'good', state: 't4:hot t5:hot t6:hot a1:active a2:active a3:active t1:out t2:out t3:out s1:out s2:out db:out',
          body: `Split \`IN\` by meaning and always write the type and the arrow. Neo4j's block format keeps a dense node's relationships sorted by type and direction, so a query can skip the rest.\n\nThis helps when types divide the crowd. If all links are alerts, go on.`,
          note: ['Both ends known?', '`USING JOIN ON hub` asks the planner to come in from each end and meet at the hub. Use it only when `PROFILE` proves it helps.'] },
        { title: 'Does it need to be a node?', kind: 'Fix 2', alone: true, drop: 't1 t2 s2 db', add: 'p1', move: { s1: [-275, -125] }, code: 'bad', state: 'p1:row0:row1 s1:active',
          body: `Services only ever filter on region. Nobody travels through it from service to service. Store \`region\` as an indexed property and delete those links.\n\nThis suits small sets of categories: status, country, currency. You lose the node as a meeting point, so check that no query uses it.` },
        { title: 'Split the hub into buckets', kind: 'Fix 3', drop: 's1 p1 hub t3 t4 t5 t6', add: 'hub2 d1 d2 o1 o2 b1 b2 b3', code: 'good', focus: '2-3', state: 'd1:found o1:hot b1:hot b2:hot a1:active a2:active d2:out o2:out b3:out a3:out', run: 'hub2 d1 a1', near: 'd1',
          note: ['Outdated advice', 'Older guides clone a hub to avoid write locks. Current Neo4j versions do not lock a dense node exclusively when you `CREATE` links, though a `MERGE` that adds one still does. Bucket for **reads** first.'],
          body: `Put a layer between: one node per region and day. The region now has one link per day, and each day holds only its own alerts. The on-call engineer opens today and nothing else.\n\nBucket by what queries filter on. A bucket by day does not help a query that asks for severity.` },
        { title: 'Index the relationship', kind: 'Fix 4', drop: 'hub2 d1 d2', add: 'hub t4 t5 t6 ix', move: { hub: [-120, -60] }, code: 'idx', focus: '1-2,5-6', state: 'ix:row0:row1:row2:row3 a1:found a2:found hub:out t4:out t5:out t6:out',
          body: `Keep the model and copy the filter values onto the relationship. The query starts at the matching relationships and never opens the hub.\n\nIn Neo4j such an index covers the whole type, across all regions. So put the region in the index as well as the time.` },
        { title: 'Stop at the hub', kind: 'Fix 5', drop: 'a1 a2 a3 ix', add: 's1 s2 db t1 t2 t3', move: { hub: [40, -10], s1: [-240, -110], s2: [-240, 110], db: [280, 90] }, code: 'guard', focus: '2', near: 's1', state: 'hub:out s1:active t1:hot t2:out t3:out s2:out db:out',
          tags: [['hub', 'too common to follow', { dx: 60, dy: -75, tone: 'good' }]],
          body: `"What is related to checkout?" should not pass through a region that everything shares. The answer would be the whole estate. Skip the region, and what remains is useful: billing uses the same queue and team.\n\nCheck the number of links before you expand, and skip nodes above a limit. Agents that explore a graph freely need this most.` },
        { title: 'Pick by how you read it', kind: 'Rule of thumb', code: 'good', state: 'hub:active s1:active s2:active db:active',
          body: `Change the query first, the model second. Twitter did not remove its celebrities. It changed when their links are followed. Buckets and copied values cost extra writes and can drift, so add them for a measured problem.\n\nFinding supernodes before they hurt is covered in the anti-patterns chapter.`,
          facts: { title: 'Choose the repair', rows: [['Mixed link types', 'type, direction', 'fix 1'], ['Only a filter', 'indexed property', 'fix 2'], ['Always one slice', 'buckets', 'fix 3'], ['Range on the link', 'edge index', 'fix 4'], ['Noise in paths', 'degree guard', 'fix 5']] } },
      ],
      quiz: { q: 'A `Country` node for Germany has 9 million `LIVES_IN` links. It is used only to filter customers by country. What do you do?', options: ['Create one bucket node per city below the country', 'Move country to an indexed property on Customer', 'Add a relationship index on LIVES_IN.since', 'Rename the type to LIVES_IN_COUNTRY'], answer: 1, why: 'Nothing travels through the country, so the node earns nothing. An indexed property gives the same filter without 9 million links. Buckets and indexes keep a structure that no query needs.' },
      sources: [['J. Boylan-Toomey: Neo4j super node performance', 'https://jboylantoomey.com/post/neo4j-super-node-performance-issues'], ['Neo4j: store formats, dense stores', 'https://neo4j.com/docs/operations-manual/current/database-internals/store-formats/'], ['Neo4j: locks for dense nodes', 'https://neo4j.com/docs/operations-manual/current/database-internals/concurrent-data-access/']],
    },

    {
      slug: 'tenants-and-boundaries', title: 'Tenants and Boundaries',
      real: { name: 'ChaosDB in Azure Cosmos DB, 2021', text: `In August 2021, researchers at Wiz got from a notebook feature in Azure Cosmos DB into other customers' notebooks, and took the keys to their databases. Microsoft disabled the feature within 48 hours and told over 30% of Cosmos DB customers to change their keys. One shared feature had become a bridge between tenants.`,
        source: ['Wiz: how we found ChaosDB', 'https://www.wiz.io/blog/chaosdb-how-we-hacked-thousands-of-azure-customers-databases'] },
      code: {
        bad: { title: 'Filter the start', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (c:Contract {tenantId: $tenant})
      -[:WITH]->(v:Vendor)
      <-[:WITH]-(other:Contract)
RETURN v.name, other.title
// "other" can belong to any tenant` },
        good: { title: 'Filter the path', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
CREATE CONSTRAINT vendor_per_tenant
FOR (v:Vendor)
REQUIRE (v.tenantId, v.name) IS UNIQUE;

MATCH p = (c:Contract {tenantId: $tenant})
          -[:WITH]->(:Vendor)
          <-[:WITH]-(other:Contract)
WHERE all(n IN nodes(p)
          WHERE n.tenantId = $tenant)
RETURN other.title` },
        role: { title: 'Let roles enforce', tab: 'Roles', lang: 'cypher', src: `
// allow what matches; never deny what does not
GRANT MATCH {*} ON GRAPH saas
FOR (n) WHERE n.tenantId = 'northbank'
TO northbank_reader;

GRANT MATCH {*} ON GRAPH saas
FOR ()-[r]-() WHERE r.tenantId = 'northbank'
TO northbank_reader` },
      },
      scene: {
        A: slab(-195, 40, 'TENANT NORTH BANK', { a: 250, b: 170 }), B: slab(195, 40, 'TENANT CITY CLINIC', { a: 250, b: 170 }),
        c1: node(-270, 5, 'Bank deal', { r: 34, fs: 11 }), c2: node(262, 71, 'Clinic deal', { r: 34, fs: 11 }),
        v: node(0, -130, 'Stripe'), w1: edge('c1', 'v', 'WITH'), w2: edge('c2', 'v', 'WITH'),
        va: node(-128, 71, 'Stripe ', { r: 30, fs: 11 }), vb: node(120, 5, 'Stripe  ', { r: 30, fs: 11 }), x1: edge('c1', 'va', 'WITH', { at: 0.48 }), x2: edge('c2', 'vb', 'WITH', { at: 0.48 }),
        cat: panel(0, -140, 'catalog (outside the graph)', ['vendor-88: Stripe, US'], { w: 210 }),
        ro: panel(-10, -140, 'role: northbank_reader', ['GRANT where tenantId = northbank', 'no DENY rules'], { w: 250 }),
        lost: node(0, 190, 'Invoice', { badge: 'no tenantId' }),
        dbs: panel(0, -140, 'one database per tenant', ['bank: own keys, own backup', 'clinic: own keys, own backup'], { w: 230 }),
      },
      around: `
        @A: Legal, Lease, Lessor, Audit
        @B: Ward 3, Lab deal, Lab, Audit#2
        c1: Legal, <Audit
        Lease: Legal, Lessor
        c2: Ward 3, <Audit#2
        Lab deal: Ward 3, Lab`,
      steps: [
        { title: 'Two customers, one graph', kind: 'Situation', add: 'A B c1 c2', code: 'bad', focus: '1', state: 'c1:active',
          body: `Your contract assistant serves many companies from one graph. North Bank and City Clinic, both invented, are two of them. Each node carries a \`tenantId\` and each query filters on it.\n\nIn SQL that habit mostly works, because a row only appears if you ask for its table. A graph has another way in: the relationships.` },
        { title: 'A shared node is a bridge', kind: 'Avoid', add: 'v w1 w2', code: 'bad', focus: '2-4', state: 'v:active w1:hot w2:hot c2:found', run: 'c1 v c2',
          tags: [['c2', 'leaked to North Bank', { dx: 10, dy: 110, tone: 'bad' }]],
          body: `Both tenants buy from Stripe, and the import merged them into one \`Vendor\` node. The query starts inside North Bank, walks through Stripe and comes out in City Clinic. A banker now reads a clinic's contract.\n\nThe filter was on the first node only. Nothing checked the last one. ChaosDB was a different flaw with the same lesson: look for what tenants share.` },
        { title: 'Give each tenant its own copy', kind: 'Prefer', drop: 'v', add: 'va vb x1 x2', code: 'good', focus: '1-3', state: 'va:found vb:found x1:new x2:new', run: 'c1 va',
          body: `Make the vendor belong to a tenant and enforce it with a unique constraint on \`tenantId\` plus name. No path crosses the line any more.\n\nThe duplicate is deliberate. Entity resolution must run **inside** a tenant and never across tenants.` },
        { title: 'Shared facts, no shared edge', kind: 'Prefer', add: 'cat', code: 'good', focus: '5-10', state: 'cat:row0 va:active vb:active',
          body: `Reference data that is the same for all can live in a catalog. Store its id as a plain property on each vendor.\n\nHere a value that cannot be followed is exactly what you want. Keep the check on every node of the path too, in case an import creates a bridge.` },
        { title: 'Do not trust the query author', kind: 'Watch out', drop: 'cat', add: 'ro lost', code: 'role', focus: '1-4', state: 'ro:row0:row1 lost:active',
          tags: [['lost', 'DENY would let this through', { dx: 160, dy: 0, tone: 'bad' }]],
          body: `An LLM that writes Cypher will forget the filter one day. Put the rule in database roles.\n\nIn Neo4j Enterprise, a property rule with \`DENY\` **fails open** when the property is missing. \`GRANT\` only what matches, and measure the cost: property rules can slow queries down.` },
        { title: 'The strongest wall', kind: 'Prefer', drop: 'ro lost', add: 'dbs', code: 'role', state: 'dbs:row0:row1 A:active B:active',
          body: `With one database per tenant, no relationship can cross and a forgotten filter leaks nothing. Restore and deletion are per customer. ChaosDB shows the limit: separate databases can still share a platform feature, so check that too.\n\nYou pay in operations: every migration runs once per tenant. In Neo4j this needs Enterprise, since Community has a single standard database.` },
        { title: 'Choose by the damage of a leak', kind: 'Rule of thumb', code: 'good', state: 'c1:active va:active c2:active vb:active',
          body: `Start from what a leak would cost and how many tenants you have. North Bank may insist on its own database, while a hundred free trials can share one. Many products mix both.`,
          facts: { title: 'Where to draw the line', rows: [['Regulated, few', 'banks', 'own database'], ['Many, tiny', 'free plan', 'tenantId + roles'], ['Own keys or region', 'contract', 'own database'], ['Cross-tenant stats', 'your BI', 'export, aggregate']] } },
      ],
      quiz: { q: 'A shared graph uses `tenantId` on every node. Which change most reduces the risk of a leak from LLM-written queries?', options: ['Tell the model in the prompt to always filter by tenant', 'Add an index on tenantId so the filter is fast', 'Run each query under a role that is granted only that tenant\'s data', 'Log all generated queries and review them weekly'], answer: 2, why: 'The database enforces a role whatever text the model writes. A prompt is a request, an index changes speed only, and a weekly review finds the leak after it has happened.' },
      sources: [['Neo4j: property-based access control', 'https://neo4j.com/docs/operations-manual/current/authentication-authorization/property-based-access-control/'], ['Neo4j: database administration', 'https://neo4j.com/docs/operations-manual/current/database-administration/'], ['Azure: multitenant storage and data', 'https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/storage-data']],
    },
  ],
};
