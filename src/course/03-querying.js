import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'querying', title: 'Querying Graphs', lessons: [
    {
      slug: 'cypher-patterns', title: 'Cypher Patterns',
      real: { name: 'Midnight Blizzard at Microsoft', text: `In January 2024 Microsoft found state-sponsored attackers in its corporate email. They had taken over an old test app and used it to grant themselves a role that allows access to mailboxes. Each grant looks small alone. The danger is the chain: app, role, data. Defenders were told to review which apps hold such roles.`,
        source: ['Microsoft: guidance for responders', 'https://www.microsoft.com/en-us/security/blog/2024/01/25/midnight-blizzard-guidance-for-responders-on-nation-state-attack/'] },
      code: {
        match: { title: 'What can this app read?', tab: 'Match', lang: 'cypher', src: `
MATCH (a:App {name: 'test app'})
      -[:HAS_ROLE]->(r:Role)
      -[:CAN_READ]->(d:Store)
RETURN DISTINCT d.name` },
        flipped: { title: 'What can this app read?', tab: 'Flipped', lang: 'cypher', tone: 'bad', src: `
MATCH (a:App {name: 'test app'})
      <-[:HAS_ROLE]-(r:Role)
RETURN r.name
// 0 rows, no error` },
        late: { title: 'Which apps hold full_access?', tab: 'Late', lang: 'cypher', tone: 'bad', src: `
MATCH (a:App)
OPTIONAL MATCH (a)-[:HAS_ROLE]->(r:Role)
WITH a, r
WHERE r.name = 'full_access'
RETURN a.name, r.name` },
        inside: { title: 'Which apps hold full_access?', tab: 'Inside', lang: 'cypher', tone: 'good', src: `
MATCH (a:App)
OPTIONAL MATCH (a)-[:HAS_ROLE]->(r:Role)
WHERE r.name = 'full_access'
RETURN a.name, r.name
// test app full_access
// HR app null | wiki app null` },
      },
      scene: {
        ana: node(-280, -110, 'test app', { badge: 'App' }), ben: node(-280, 40, 'HR app', { badge: 'App' }), cy: node(-140, 170, 'wiki app', { badge: 'App' }),
        ops: node(-20, -110, 'full_access', { badge: 'Role' }), dev: node(-20, 40, 'mail_read', { badge: 'Role' }),
        orders: node(260, -110, 'calendars', { badge: 'Store' }), logs: node(260, 40, 'mailboxes', { badge: 'Store' }),
        ao: edge('ana', 'ops', 'HAS_ROLE'), ad: edge('ana', 'dev', 'HAS_ROLE', { at: 0.45 }), bd: edge('ben', 'dev', 'HAS_ROLE'),
        oo: edge('ops', 'orders', 'CAN_READ'), ol: edge('ops', 'logs', 'CAN_READ', { at: 0.45 }), dl: edge('dev', 'logs', 'CAN_READ'),
      },
      around: `
        ana: Secret 07, Old tenant, Dev team
        ben: hr_read, HR team
        cy: wiki_edit, Docs team
        ops: <Admin group, <Role policy
        dev: <Helpdesk
        orders: <User 118, Room 4
        logs: <User 204, <User 90, <Retention rule
        hr_read: staff records
        wiki_edit: wiki pages
        Dev team: <User 12, <User 40
        HR team: <User 331
        Docs team: <User 77
        Admin group: <User 12
        Helpdesk: <User 204, <User 52
        wiki pages: Storage B
        staff records: Storage B`,
      steps: [
        { title: 'Round brackets are nodes', kind: 'Syntax', code: 'match', focus: '1', add: 'ana ben cy ops dev orders logs', state: 'ana:found',
          tags: [['ana', "(a:App {name: 'test app'})", { dx: 95, dy: -66, tone: 'accent' }]],
          body: `An old test app has been taken over. The responder must know what it can read, before the attacker reads it. Cypher answers by drawing the shape you want and letting the database find it.\n\nA node goes in round brackets. \`a\` is a variable, \`App\` is a **label** (the kind of node), and the braces filter on a property.\n\nThe apps and roles here are a made-up example. The small discs are the rest of the directory: teams, users, secrets, other roles.` },
        { title: 'Arrows are relationships', kind: 'Syntax', code: 'match', focus: '2-3', add: 'ao ad bd oo ol dl', state: 'ana:found ops:active dev:active orders:active logs:active ao:hot ad:hot oo:hot ol:hot dl:hot', run: 'ana ops orders',
          body: `A relationship goes in square brackets inside an arrow. \`HAS_ROLE\` is its **type**. Chain two arrows, app to role to data, and you have a two-hop **path pattern**.\n\nYou describe the shape. The planner picks which end to start from, so the reading order in the query is not the execution order.` },
        { title: 'One row per match', kind: 'Semantics', code: 'match', focus: '4', state: 'ana:found ops:active dev:active logs:found ao:hot ad:hot ol:hot dl:hot', run: 'ana dev logs', tags: [['logs', 'matched twice', { dx: 0, dy: 100, tone: 'accent' }]],
          body: `The pattern is matched in **every** way it fits. The test app reaches \`mailboxes\` through \`full_access\` and again through \`mail_read\`, so \`mailboxes\` is two rows.\n\n\`DISTINCT\` removes the repeat. Without it, any \`count()\` or \`sum()\` counts paths, and the incident report overstates what was exposed.` },
        { title: 'Reversed arrow, silent zero', kind: 'Avoid', code: 'flipped', focus: '2,4', drop: 'oo ol dl', state: 'ana:found ao:out ad:out bd:out ops:out dev:out', tags: [['ana', 'no incoming HAS_ROLE', { dx: 110, dy: -66, tone: 'bad' }]],
          body: `Every stored relationship has one direction. Ask for \`HAS_ROLE\` pointing into the test app and nothing fits. You get an empty result and no error.\n\nThe responder reads zero rows as "this app has no roles" and moves on, while the app can still open mailboxes. LLM-written Cypher can fail the same way.`,
          note: ['Rule of thumb', 'Test a new pattern on a case you know returns rows before you trust an empty answer.'] },
        { title: 'The late filter drops apps', kind: 'Avoid', alone: true, code: 'late', focus: '3-4', state: 'ana:found ops:found ao:hot ben:ghost cy:ghost dev:out ad:out bd:out', tags: [['ben', 'gone', { tone: 'bad', dx: -10, dy: 92 }], ['cy', 'gone', { tone: 'bad', dx: 95, dy: 10 }]],
          body: `Next, the review: list all apps and mark which hold \`full_access\`. \`OPTIONAL MATCH\` is Cypher's outer join: missing parts come back as \`null\`.\n\nBut the filter after \`WITH\` runs on finished rows. A \`null\` role is not equal to \`full_access\`, so the HR and wiki apps vanish. Nobody can tell if they were checked.` },
        { title: 'Filter as part of the pattern', kind: 'Prefer', alone: true, code: 'inside', focus: '2-3', state: 'ana:found ops:found ao:hot ben:active cy:active dev:out ad:out bd:out', tags: [['ben', 'null', { tone: 'good', dx: -10, dy: 92 }], ['cy', 'null', { tone: 'good', dx: 95, dy: 10 }]],
          body: `A \`WHERE\` directly under \`OPTIONAL MATCH\` belongs to that pattern. It limits what may match, then unmatched apps stay with \`null\`. The report now shows every app as checked.\n\nThe late filter is right when you do want to discard rows. Choose on purpose: is this a condition on the match, or on the result?`,
          facts: { title: 'Reading Cypher', rows: [['(n:Label)', 'node', 'round'], ['-[:TYPE]->', 'relationship', 'arrow'], ['OPTIONAL MATCH', 'outer join', 'null'], ['WHERE', 'part of its MATCH', 'pattern', true]] } },
      ],
      quiz: { q: 'A report counts the stores each app can read and returns 14 for one app. The responder finds only 9. What is the first thing to check?', options: ['Whether the index on App.name is stale', 'Whether an arrow in the pattern is reversed', 'Whether the count is over paths instead of distinct stores', 'Whether OPTIONAL MATCH added null stores'], answer: 2, why: 'A store reachable through several roles is one row per path. count(DISTINCT d) fixes it. A reversed arrow would give too few rows, and count(d) ignores nulls.' },
      sources: [['Cypher Manual: MATCH', 'https://neo4j.com/docs/cypher-manual/current/clauses/match/'], ['Cypher Manual: OPTIONAL MATCH', 'https://neo4j.com/docs/cypher-manual/current/clauses/optional-match/'], ['Cypher Manual: WHERE', 'https://neo4j.com/docs/cypher-manual/current/clauses/where/']],
    },
    {
      slug: 'safe-writes-with-merge', title: 'Safe Writes with MERGE',
      real: { name: 'Santander pays twice on Christmas Day', text: `On 25 December 2021, Santander UK processed payments from about 2,000 business accounts twice. 75,000 payments worth £130 million went out a second time, and some staff got double wages. The bank blamed a scheduling issue and had to try to recover the money. A job that runs twice must not write twice.`,
        source: ['NBC News: Santander duplicate payments', 'https://www.nbcnews.com/business/business-news/bank-accidentally-deposits-176-million-peoples-accounts-christmas-day-rcna10538'] },
      code: {
        create: { title: 'Loading payments', tab: 'Create', lang: 'cypher', tone: 'bad', src: `
CREATE (:Account {number: 'Acct 20'})
       -[:SENT]->(:Payment {ref: 'Pay 501'})` },
        whole: { title: 'Loading payments', tab: 'Whole', lang: 'cypher', tone: 'bad', src: `
// Acct 20 exists, Pay 502 does not
MERGE (a:Account {number: 'Acct 20'})
      -[:SENT]->(p:Payment {ref: 'Pay 502'})` },
        parts: { title: 'Loading payments', tab: 'Parts', lang: 'cypher', tone: 'good', src: `
MERGE (a:Account {number: $account})
MERGE (p:Payment {ref: $ref})
  ON CREATE SET p.firstSeen = datetime()
  ON MATCH  SET p.lastSeen = datetime()
SET p.status = $status
MERGE (a)-[:SENT]->(p)` },
        constraint: { title: 'Loading payments', tab: 'Key', lang: 'cypher', tone: 'good', src: `
CREATE CONSTRAINT payment_ref IF NOT EXISTS
FOR (p:Payment) REQUIRE p.ref IS UNIQUE;

CREATE CONSTRAINT account_number IF NOT EXISTS
FOR (a:Account) REQUIRE a.number IS UNIQUE;` },
      },
      scene: {
        t: node(-120, -70, 'Acct 20', { badge: 'Account' }), c: node(110, -170, 'Pay 501', { badge: 'Payment' }),
        t2: node(-120, 110, 'Acct 20', { badge: 'Account' }), c2: node(110, 10, 'Pay 501', { badge: 'Payment' }),
        r: node(110, 190, 'Pay 502', { badge: 'Payment' }),
        tc: edge('t', 'c', 'SENT'), tc2: edge('t2', 'c2', 'SENT'), t2r: edge('t2', 'r', 'SENT'), tr: edge('t', 'r', 'SENT'),
        w1: panel(-300, -140, 'worker 1', ['MERGE Pay 502'], { w: 130 }), w2: panel(-300, 60, 'worker 2', ['MERGE Pay 502'], { w: 130 }),
        ra: node(20, -130, 'Pay 502', { badge: 'Payment' }), rb: node(20, 80, 'Pay 502', { badge: 'Payment' }),
        wa: edge('w1', 'ra', 'creates'), wb: edge('w2', 'rb', 'creates'), wm: edge('w2', 'ra', 'matches'),
        key: panel(250, -30, 'UNIQUE Payment.ref', ['Pay 501', 'Pay 502'], { w: 160 }),
      },
      steps: [
        { title: 'The same job runs twice', kind: 'Avoid', code: 'create', focus: '1-2', add: 't c tc t2 c2 tc2', state: 't2:lifted c2:lifted tc2:new', tags: [['t2', 'same account, new node', { tone: 'bad', dx: -90, dy: 100 }]],
          body: `Picture a bank that loads its payments into a graph every night, to trace money. The job times out and runs again. \`CREATE\` always creates, so \`Acct 20\` and \`Pay 501\` now exist twice. An investigator sees two payments where there was one.\n\nA graph has no primary key unless you declare one. Nothing objects.` },
        { title: 'MERGE matches all or nothing', kind: 'Avoid', code: 'whole', focus: '2-3', drop: 't2 c2', state: 't:active c:active tc:hot',
          tags: [['t', 'Acct 20 is here', { tone: 'quiet', dx: -70, dy: -64 }], ['c', 'but it sent no Pay 502', { tone: 'accent', dx: 20, dy: 108 }]],
          body: `\`MERGE\` means match, else create. The unit is the **whole pattern**.\n\nHere \`Acct 20\` exists, but no \`Acct 20\` that sent \`Pay 502\` exists. So the pattern as a whole does not match, and \`MERGE\` prepares to create all of it.` },
        { title: 'The duplicate appears', kind: 'Bad result', code: 'whole', focus: '2-3', add: 't2 r t2r', state: 't2:lifted r:lifted t2r:new t:active', tags: [['t2', 'second Acct 20', { tone: 'bad', dx: -100, dy: 20 }]],
          body: `A second \`Acct 20\` is created next to the first. Its history is now split: ask what the account sent and each copy gives half the answer.\n\nWith a uniqueness constraint in place this same statement fails with an error. That is better, but the write still needs fixing.` },
        { title: 'Merge parts, then connect', kind: 'Prefer', code: 'parts', focus: '1-2,6', drop: 't2', add: 'tr', state: 't:found r:found tr:new', run: 't r',
          body: `Merge each node on its key alone. Then merge the relationship between the two bound variables.\n\nBound nodes cannot be created again, so the last \`MERGE\` can only add the missing \`SENT\`. Run the job ten times and you still have one \`Acct 20\`, one \`Pay 502\` and one \`SENT\`: the load is **idempotent**.` },
        { title: 'Key in, everything else out', kind: 'Prefer', code: 'parts', focus: '2-5', state: 'r:found', tags: [['r', 'ref = key\nstatus = SET', { tone: 'good', dx: 130, dy: -20 }]],
          body: `Put only the identifying property in the braces. \`MERGE (p:Payment {ref, status})\` creates a new node when a payment goes from pending to settled, because the old status no longer matches.\n\n\`ON CREATE\` runs for a new node, \`ON MATCH\` for an existing one. A plain \`SET\` runs in both cases.` },
        { title: 'Two workers, one gap', kind: 'Avoid', code: 'parts', focus: '2', drop: 't c r', add: 'w1 w2 ra rb wa wb', state: 'w1:row0 w2:row0 ra:lifted rb:lifted wa:new wb:new', tags: [['rb', 'both saw nothing, both created', { tone: 'bad', dx: 0, dy: 104 }]],
          body: `The schedule starts the job twice, and two workers merge \`Pay 502\` at the same moment. Neither sees the other's uncommitted node, so both create one.\n\nOn its own, \`MERGE\` guarantees that the pattern exists. It does **not** guarantee that it exists once.` },
        { title: 'Let a constraint decide', kind: 'Prefer', code: 'constraint', focus: '1-2', drop: 'rb', add: 'key wm', move: { ra: [20, -30] }, state: 'w1:row0 w2:row0 ra:found key:row1 wa:new wm:hot', tags: [['ra', 'one Pay 502', { tone: 'good', dx: 0, dy: 100 }]],
          body: `A uniqueness constraint closes the race, and its index makes each \`MERGE\` lookup fast. The second run finds the payment and adds nothing.\n\nThe cost: existing duplicates must be cleaned before you can create it, and writers contend on hot keys. For a one-time load of data you know is unique, plain \`CREATE\` does less work.`,
          note: ['Rule of thumb', 'No MERGE on a node without a uniqueness or key constraint on the merged property.'] },
      ],
      quiz: { q: 'A pipeline runs MERGE (p:Payment {ref: $r, bank: $b, status: $s}). There is one payment per reference and bank. What do you change?', options: ['Merge on ref and bank, constrain that pair, and SET status', 'Merge on status only, since it is the newest value', 'Keep the pattern and add a nightly job that removes duplicates', 'Replace MERGE with CREATE and add an index on ref'], answer: 0, why: 'The key is ref plus bank, so both belong in the braces and in a composite uniqueness constraint. The status changes as the payment is processed and would create a new node every time.' },
      sources: [['Cypher Manual: MERGE', 'https://neo4j.com/docs/cypher-manual/current/clauses/merge/'], ['Cypher Manual: constraints', 'https://neo4j.com/docs/cypher-manual/current/constraints/']],
    },
    {
      slug: 'variable-length-paths', title: 'Variable-Length Paths',
      real: { name: 'Log4Shell: the flaw five levels down', text: `In December 2021 a severe flaw was found in log4j, a Java logging library. Google counted more than 35,000 affected Java packages. Most did not use log4j directly: in over 80% it was more than one level deep, and in some nine levels. Teams could not fix what they could not see.`,
        source: ['Google: the impact of the log4j vulnerability', 'https://security.googleblog.com/2021/12/understanding-impact-of-apache-log4j.html'] },
      code: {
        quant: { title: 'How does log4j get in?', tab: 'Range', lang: 'cypher', src: `
MATCH p = (:Package {name: 'my-app'})
          -[:DEPENDS_ON]->{1,4}
          (:Package {name: 'log4j'})
RETURN [n IN nodes(p) | n.name]
// {3}    exactly three hops
// {1,4}  one to four
// +      one or more, no upper bound` },
        modes: { title: 'How does log4j get in?', tab: 'Modes', lang: 'cypher', src: `
// default: no relationship twice per match
MATCH p = (:Package {name: 'my-app'})
          -[:DEPENDS_ON]->+(:Package {name: 'log4j'})
RETURN count(p);   // 6

// Cypher 25: no node twice in a path
MATCH p = ACYCLIC (:Package {name: 'my-app'})
          -[:DEPENDS_ON]->+(:Package {name: 'log4j'})
RETURN count(p);   // 4` },
        bad: { title: 'A deeper app', tab: 'All', lang: 'cypher', tone: 'bad', src: `
MATCH p = (:Package {name: 'app'})
          -[:DEPENDS_ON]->+(:Package {name: 'log4j'})
RETURN p` },
        good: { title: 'A deeper app', tab: 'One', lang: 'cypher', tone: 'good', src: `
MATCH p = SHORTEST 1 (:Package {name: 'app'})
          -[:DEPENDS_ON]->+(:Package {name: 'log4j'})
RETURN p` },
      },
      scene: {
        web: node(-290, 10, 'my-app'), cart: node(-90, -120, 'report-lib'), auth: node(-90, 130, 'search-lib'), pay: node(120, -120, 'pdf-lib'), users: node(120, 130, 'index-lib'), db: node(300, 10, 'log4j'),
        wc: edge('web', 'cart', ''), wa: edge('web', 'auth', ''), cp: edge('cart', 'pay', 'DEPENDS_ON'), au: edge('auth', 'users', 'DEPENDS_ON'), pd: edge('pay', 'db', ''), ud: edge('users', 'db', ''),
        ca: edge('cart', 'auth', '', { bend: -26 }), ac: edge('auth', 'cart', '', { bend: -26 }),
        s0: node(-310, 0, 'app'), a1: node(-200, -100, 'a'), b1: node(-200, 100, 'b'), s1: node(-100, 0, 'core'), a2: node(5, -100, 'c'), b2: node(5, 100, 'd'), s2: node(110, 0, 'utils'), a3: node(215, -100, 'e'), b3: node(215, 100, 'f'), s3: node(320, 0, 'log4j'),
        e1: edge('s0', 'a1'), e2: edge('s0', 'b1'), e3: edge('a1', 's1'), e4: edge('b1', 's1'), e5: edge('s1', 'a2'), e6: edge('s1', 'b2'), e7: edge('a2', 's2'), e8: edge('b2', 's2'), e9: edge('s2', 'a3'), e10: edge('s2', 'b3'), e11: edge('a3', 's3'), e12: edge('b3', 's3'),
      },
      around: `
        web: http-lib, auth-lib, cache-lib
        cart: chart-lib, date-lib, csv-lib
        auth: text-lib, http-lib
        pay: font-lib, image-lib, zip-lib
        users: file-lib, zip-lib, hash-lib
        db: <batch-app, <audit-app, <queue-lib
        auth-lib: crypto-lib, token-lib
        http-lib: socket-lib
        chart-lib: color-lib
        image-lib: color-lib
        text-lib: locale-lib
        date-lib: locale-lib
        token-lib: json-lib
        queue-lib: <mail-app`,
      steps: [
        { title: 'A fixed length misses routes', kind: 'Real case', code: 'quant', focus: '5', add: 'web cart auth pay users db wc wa cp au pd ud ca ac', state: 'web:found db:found cart:active pay:active wc:hot cp:hot pd:hot auth:active users:active wa:hot au:hot ud:hot', run: 'web cart pay db',
          body: `The alert is out. You never installed \`log4j\`, so how does it get into \`my-app\`? Ask for exactly three hops with \`{3}\` and you get two routes, one along the top and one along the bottom.\n\n\`report-lib\` and \`search-lib\` also use each other. Routes through those links are longer, so a fixed length does not see them.\n\nExcept for \`log4j\`, the packages are made up.` },
        { title: 'A quantifier repeats the hop', kind: 'Syntax', code: 'quant', focus: '2,6', state: 'web:found db:found cart:active auth:active users:active wc:hot ca:hot au:hot ud:hot', run: 'web cart auth users db', near: 'web cart auth pay users crypto-lib token-lib json-lib socket-lib color-lib locale-lib',
          body: `\`{1,4}\` after the arrow means one to four repeats. Now four routes match, including \`my-app, report-lib, search-lib, index-lib, log4j\`. Searching from \`my-app\` also means trying the other packages these use, and those are dead ends.\n\nThis is a **quantified relationship**. The older \`-[:DEPENDS_ON*1..4]->\` form still works in Neo4j, but it is not part of the GQL standard.` },
        { title: 'No edge twice, nodes may repeat', kind: 'Semantics', code: 'modes', focus: '1-4', state: 'web:active cart:found auth:active pay:active db:active wc:hot ca:hot ac:hot cp:hot pd:hot', run: 'web cart auth cart pay db', tags: [['cart', 'visited twice', { dx: -40, dy: -56, tone: 'accent' }]],
          body: `Log4j sat up to nine levels down, so you cannot guess a bound. With \`+\` there is none, yet the query ends. By default Cypher never uses the same **relationship** twice in one match.\n\nNodes are different: the bead passes \`report-lib\` twice. Six routes match, and two of them loop back like this.` },
        { title: 'Choose what may repeat', kind: 'Match modes', code: 'modes', focus: '6-9', state: 'web:active cart:active auth:active pay:active db:active wa:hot ac:hot cp:hot pd:hot ca:out', run: 'web auth cart pay db',
          body: `A route that loops back tells the fixing team nothing new. \`ACYCLIC\` forbids repeated nodes and drops those routes during the search. Four remain.\n\n\`REPEATABLE ELEMENTS\` goes the other way and lets edges repeat. It requires an upper bound, since a loop would otherwise give endless routes. Both need Cypher 25.`,
          facts: { title: 'What may repeat', rows: [['REPEATABLE ELEMENTS', 'nodes and edges', 'needs bound'], ['Default', 'nodes only', '6 routes'], ['ACYCLIC', 'nothing', '4 routes', true]], note: 'ACYCLIC arrived in Neo4j 2026.03, REPEATABLE ELEMENTS in 2025.06.' } },
        { title: 'Routes multiply', kind: 'Avoid', code: 'bad', focus: '2-3', drop: 'web cart auth pay users db', add: 's0 a1 b1 s1 a2 b2 s2 a3 b3 s3 e1 e2 e3 e4 e5 e6 e7 e8 e9 e10 e11 e12', state: 's0:active s3:active', run: 's0 b1 s1 a2 s2 b3 s3', tags: [['s1', '2 routes', { tone: 'accent' }], ['s2', '4 routes', { tone: 'accent' }], ['s3', '8 routes', { tone: 'bad' }]],
          body: `A deeper app: at every stage, two libraries share the next dependency. Each stage doubles the number of routes. Three stages give 8. Twenty stages have 61 nodes and **1,048,576** routes.\n\nThe graph is small. The answer is huge. An unbounded "all paths" query works in test data, then runs out of memory or time during the real incident.` },
        { title: 'Ask a smaller question', kind: 'Prefer', code: 'good', focus: '1-2', state: 's0:found a1:active s1:active a2:active s2:active a3:active s3:found e1:hot e3:hot e5:hot e7:hot e9:hot e11:hot b1:out b2:out b3:out e2:out e4:out e6:out e8:out e10:out e12:out', run: 's0 a1 s1 a2 s2 a3 s3',
          body: `"Are we affected?" needs a yes. "Which library do we upgrade?" needs one route. \`SHORTEST 1\` returns one route with the fewest hops, and \`ANY\` states that you only care about reachability.\n\nIf you need several routes, set a bound from the domain and put filters **inside** the pattern, so dead ends are cut early.`,
          note: ['Watch the filter', 'A WHERE after SHORTEST filters the chosen path. It can return nothing even though a longer valid path exists.'],
          facts: { title: 'Pick the smallest question', rows: [['Can A reach B?', 'ANY', 'yes or no'], ['Best route by hops', 'SHORTEST 1', 'one path', true], ['All ties', 'ALL SHORTEST', 'can still multiply'], ['Best route by cost', 'graph algorithm', 'Dijkstra']] } },
      ],
      quiz: { q: 'You need the shortest route from your app to log4j that avoids packages you have already patched. SHORTEST 1 with a WHERE after the pattern returns nothing, but you know an unpatched route exists. Why?', options: ['SHORTEST ignores packages that have extra labels', 'The upper bound on the quantifier is too low', 'Cypher refuses to visit the same package twice', 'The filter ran after the shortest path was chosen'], answer: 3, why: 'The shortest path went through a patched package, was selected, then filtered away. Put the predicate inside the quantified pattern so that patched packages are never eligible.' },
      sources: [['Cypher Manual: variable-length paths', 'https://neo4j.com/docs/cypher-manual/current/patterns/variable-length-patterns/'], ['Cypher Manual: shortest paths', 'https://neo4j.com/docs/cypher-manual/current/patterns/shortest-paths/'], ['Cypher Manual: repeated elements', 'https://neo4j.com/docs/cypher-manual/current/patterns/match-modes/']],
    },
    {
      slug: 'gql-and-sql-pgq', title: 'GQL and SQL/PGQ',
      real: { name: 'PostgreSQL 19 drops graph queries', text: `Early betas of PostgreSQL 19 could run graph patterns over normal tables, using the SQL/PGQ standard. On 24 September 2026, Beta 4 reverted that support. A team that had planned on it now needs another engine. The useful question becomes: which parts of our queries are standard, and which will change?`,
        source: ['PostgreSQL 19 Beta 4 announcement', 'https://www.postgresql.org/about/news/postgresql-19-beta-4-released-3386/'] },
      code: {
        gql: { title: 'Where did the money go?', tab: 'GQL', lang: 'cypher', src: `
MATCH (a:Account WHERE a.name = 'Main')
      -[:PAID]->{1,3}(b:Account)
RETURN DISTINCT b.name` },
        pgq: { title: 'Where did the money go?', tab: 'PGQ', lang: 'sql', src: `
SELECT DISTINCT name
FROM GRAPH_TABLE (bank
  MATCH (a IS account)
        -[IS paid]->{1,3}(b IS account)
  WHERE a.name = 'Main'
  COLUMNS (b.name AS name)
)` },
        ddl: { title: 'Where did the money go?', tab: 'DDL', lang: 'sql', src: `
CREATE PROPERTY GRAPH bank
  VERTEX TABLES (
    account KEY (id) PROPERTIES (id, name)
  )
  EDGE TABLES (
    paid KEY (id)
      SOURCE KEY (src) REFERENCES account (id)
      DESTINATION KEY (dst) REFERENCES account (id)
  )` },
        modes: { title: 'How many routes?', tab: 'Modes', lang: 'cypher', src: `
MATCH p = TRAIL
  (a:Account WHERE a.name = 'Main')
  -[:PAID]->{1,6}
  (b:Account WHERE b.name = 'Abroad')
RETURN COUNT(*) AS routes
// WALK 3   TRAIL 2   ACYCLIC 1` },
      },
      scene: {
        web: node(-250, 70, 'Main'), cart: node(-40, -30, 'Broker'), auth: node(150, -130, 'Escrow'), db: node(170, 90, 'Abroad'),
        wc: edge('web', 'cart', 'PAID'), ca: edge('cart', 'auth', 'PAID', { bend: -24 }), ac: edge('auth', 'cart', 'PAID', { bend: -24 }), cd: edge('cart', 'db', 'PAID'),
        pg: panel(-230, -120, 'GQL', ['a language of its own', 'read, write, schema'], { w: 175 }), ps: panel(-20, 150, 'SQL/PGQ', ['a table function in SQL', 'read only'], { w: 185 }),
        svc: panel(-250, -120, 'account', ['1  Main', '2  Broker', '3  Escrow', '4  Abroad', '5  Shop 31', '6  Client 12', '… and many more'], { w: 130 }), calls: panel(-90, 175, 'paid', ['1 → 2', '2 → 3', '3 → 2', '2 → 4', '5 → 1', '6 → 2', '… and many more'], { w: 130 }),
        mode: panel(-230, -120, 'path mode', ['WALK', 'TRAIL', 'SIMPLE', 'ACYCLIC'], { w: 120 }),
        sg: slab(-165, -20, 'ISO GQL', { a: 250, b: 210 }), sq: slab(200, 70, 'SQL/PGQ', { a: 200, b: 150 }),
        neo: node(-255, -38, 'Neo4j'), span: node(-165, -95, 'Spanner'), bq: node(-70, -38, 'BigQuery'), fab: node(-155, 20, 'Fabric'),
        ora: node(130, 50, 'Oracle'), duck: node(250, 50, 'DuckPGQ'), pgs: node(250, 210, 'Postgres 19'),
      },
      around: `
        web: <Shop 31, <Shop 47, <Payroll 2
        cart: <Client 12, <Client 19
        auth: <Buyer 8, <Buyer 21, <Client 19
        db: <Trader 5, <Trader 9, <Export 14
        Shop 31: <Card 660, <Card 712
        Shop 47: <Card 712
        Payroll 2: <Employer 3
        Client 12: <Card 815
        Buyer 8: <Savings 3
        Buyer 21: <Loan 40
        Trader 5: <Loan 40
        Trader 9: <Fund 6
        Export 14: <Fund 6, <Client 73`,
      steps: [
        { title: 'One pattern, two standards', kind: 'Concept', code: 'gql', focus: '1-2', add: 'web cart auth db wc ca ac cd pg ps', state: 'web:found cart:active wc:hot', run: 'web cart db',
          body: `A fraud analyst asks where money from the \`Main\` account went. The query must survive a change of database.\n\nVendors used to set graph query languages. ISO then published two standards that share one pattern syntax: **SQL/PGQ** in 2023, as a new part of SQL, and **GQL** in 2024, as a separate language. Only the wrapping differs.\n\nThe accounts are made up.` },
        { title: 'GQL: a full graph language', kind: 'GQL', code: 'gql', focus: '1-3', drop: 'ps', state: 'pg:row0:row1 web:found cart:active auth:active db:active wc:hot ca:hot cd:hot', run: 'web cart auth',
          body: `GQL reads, writes and defines graphs. It took much of its form from Cypher, so \`MATCH ... RETURN\` is valid in both.\n\nThey are not identical. Neo4j's Cypher covers most mandatory GQL features, says so in its docs, and adds its own extras. Treat "GQL compatible" as a claim to test on your queries.` },
        { title: 'SQL/PGQ: a view over tables', kind: 'SQL/PGQ', code: 'ddl', focus: '2-9', drop: 'pg', add: 'svc calls', state: 'svc:row0:row1:row2:row3 calls:row0:row1:row2:row3 wc:new ca:new ac:new cd:new',
          body: `The bank already has \`account\` and \`paid\` tables. In SQL/PGQ they stay as they are. \`CREATE PROPERTY GRAPH\` declares which tables are nodes and which are edges, like a view.\n\n\`GRAPH_TABLE\` then runs a pattern and returns rows you can join to other tables. You write with normal \`INSERT\` and \`UPDATE\`.` },
        { title: 'Path modes: walk and trail', kind: 'Semantics', alone: true, code: 'modes', focus: '1,6', drop: 'svc calls', add: 'mode', state: 'mode:row0:row1 web:active cart:found auth:active db:active wc:hot ca:hot ac:hot cd:hot', run: 'web cart auth cart db',
          body: `\`Broker\` and \`Escrow\` pay each other. May a route from \`Main\` to \`Abroad\` go round? The **path mode** decides.\n\n\`WALK\` allows anything to repeat. \`TRAIL\` allows each edge once, so the route shown is legal: it visits \`Broker\` twice but reuses no payment.` },
        { title: 'Path modes: simple and acyclic', kind: 'Semantics', alone: true, code: 'modes', focus: '1,6', state: 'mode:row2:row3 web:active cart:active db:active auth:out wc:hot cd:hot ca:out ac:out', run: 'web cart db',
          body: `\`ACYCLIC\` allows each node once, which leaves the direct route.\n\n\`SIMPLE\` is the same with one exception: the first and last node may be equal. The analyst needs it to find closed loops, where money returns to its origin account.`,
          facts: { title: 'What may repeat', rows: [['WALK', 'nodes and edges', '3 routes'], ['TRAIL', 'nodes', '2 routes'], ['SIMPLE', 'first = last only', '1 route'], ['ACYCLIC', 'nothing', '1 route', true]], note: 'Routes from Main to Abroad with one to six hops.' } },
        { title: 'Same query, different answer', kind: 'Avoid', alone: true, code: 'modes', focus: '1,6', state: 'mode:row0:row1 cart:found auth:found web:active db:active ca:hot ac:hot', run: 'web cart auth cart auth cart db', tags: [['auth', 'Spanner counts this lap\nNeo4j does not', { tone: 'bad', dx: 60, dy: -66 }]],
          body: `Leave the mode out and you get the engine's default. Spanner, BigQuery and Fabric default to \`WALK\`. Cypher forbids repeated relationships, which acts like \`TRAIL\`.\n\nSo this query counts 3 routes on Spanner and 2 on Neo4j. No error, just a fraud report whose numbers change after a migration.`,
          note: ['Rule of thumb', 'If a graph can contain cycles, write the path mode and an upper bound in every variable-length query.'] },
        { title: 'Who supports what', kind: 'December 2026', code: 'pgq', focus: '2-6', drop: 'web cart auth db mode', add: 'sg sq neo span bq fab ora duck pgs', state: 'neo:active span:active bq:active fab:active ora:active duck:active pgs:ghost', tags: [['pgs', 'reverted before release', { tone: 'bad', dx: -170, dy: 20 }]],
          body: `GQL is the choice of Spanner, BigQuery and Fabric, with Neo4j converging through Cypher. SQL/PGQ is in Oracle and in DuckDB's community extension.\n\nPostgreSQL 19 was announced with SQL/PGQ, then removed it in September 2026. Older articles still list it. Check release notes before you plan on a feature.`,
          note: ['DuckDB 2.0 and later', 'After loading DuckPGQ, run `SET active_grammar_extensions = [\'duckpgq\'];` on each connection.'],
          facts: { title: 'Path modes documented', rows: [['Neo4j', 'Cypher 25', 'no SIMPLE'], ['Spanner, BigQuery', 'GQL', 'no SIMPLE'], ['Fabric', 'GQL', 'all four'], ['PostgreSQL 19', 'SQL/PGQ', 'not shipped']] } },
      ],
      quiz: { q: 'Your payment data is in Oracle, five SQL teams use it, and two reports need three-hop money trails joined to customer tables. Which is the best first step?', options: ['Export to a graph database and rewrite the reports in GQL', 'Define a property graph over the tables and use GRAPH_TABLE', 'Wait until every vendor supports the same GQL features', 'Write the paths as recursive SQL to stay portable'], answer: 1, why: 'The hops are few, the results join to tables and the teams know SQL. SQL/PGQ adds the pattern syntax with no copy to keep in sync. A separate engine must be justified by deeper or heavier traversals.' },
      sources: [['Cypher Manual: GQL conformance', 'https://neo4j.com/docs/cypher-manual/current/appendix/gql-conformance/'], ['Spanner Graph: patterns and path modes', 'https://cloud.google.com/spanner/docs/reference/standard-sql/graph-patterns'], ['PostgreSQL 19 Beta 4: SQL/PGQ reverted', 'https://www.postgresql.org/about/news/postgresql-19-beta-4-released-3386/'], ['DuckDB: DuckPGQ extension', 'https://duckdb.org/community_extensions/extensions/duckpgq']],
    },
    {
      slug: 'gremlin-traversals', title: 'Gremlin Traversals',
      real: { name: "Amazon's treasury on Neptune", text: `Amazon's finance team manages hundreds of legal entities. For each cash movement it must find the chain of companies the money passes through, in real time. Cash can flow both ways between companies, so a simple walk could go in circles. The team walks the chain with Gremlin and blocks repeat visits.`,
        source: ['AWS: financial hierarchies with Neptune', 'https://aws.amazon.com/blogs/database/building-financial-hierarchies-with-amazon-neptune-for-treasury-operations/'] },
      code: {
        loop: { title: 'Where does the cash go?', tab: 'Steps', lang: 'gremlin', src: `
// direct sweeps
g.V().has('Company', 'code', 'SUB-4').
  out('SWEEP').
  values('code')

// up to three hops deep
g.V().has('Company', 'code', 'SUB-4').
  repeat(out('SWEEP')).
    emit().
    times(3).
  dedup().
  values('code')` },
        bad: { title: 'The chain to CORP-A', tab: 'Loop', lang: 'gremlin', tone: 'bad', src: `
g.V().has('Company', 'code', 'SUB-4').
  repeat(out('SWEEP')).
    until(has('code', 'CORP-A')).
  path().by('code')` },
        good: { title: 'The chain to CORP-A', tab: 'Safe', lang: 'gremlin', tone: 'good', src: `
g.V().has('Company', 'code', 'SUB-4').
  repeat(out('SWEEP').simplePath()).
    until(has('code', 'CORP-A').or().loops().is(5)).
  has('code', 'CORP-A').
  path().by('code')` },
        cypher: { title: 'Compare', tab: 'Cypher', lang: 'cypher', src: `
MATCH (:Company {code: 'SUB-4'})
      -[:SWEEP]->{1,3}(c:Company)
RETURN DISTINCT c.code` },
      },
      scene: {
        web: node(-290, 20, 'SUB-4'), cart: node(-90, -110, 'CORP-C'), auth: node(-90, 140, 'CORP-D'), pay: node(110, -110, 'CORP-B'), db: node(280, 20, 'CORP-A'),
        wc: edge('web', 'cart', 'SWEEP'), wa: edge('web', 'auth', 'SWEEP'), cp: edge('cart', 'pay', 'SWEEP'), pd: edge('pay', 'db', 'SWEEP'), ad: edge('auth', 'db', 'SWEEP'),
        ca: edge('cart', 'auth', 'SWEEP', { bend: -26 }), ac: edge('auth', 'cart', 'SWEEP', { bend: -26 }),
      },
      around: `
        web: <Bank acct 41, <Ledger EU
        cart: <SUB-7, <SUB-9, <SUB-12
        auth: <SUB-15, <SUB-18, <Ledger EU
        pay: <CORP-E, <SUB-21, <Ledger US
        db: <CORP-F, <SUB-30, <Bank acct 2
        CORP-E: <SUB-22, <SUB-23
        CORP-F: <SUB-31, <SUB-33, <Ledger US
        SUB-7: <Bank acct 44
        SUB-9: <Bank acct 44
        SUB-15: <Bank acct 52
        SUB-31: <Bank acct 60`,
      steps: [
        { title: 'Put a traverser on a node', kind: 'Real case', code: 'loop', focus: '2', add: 'web cart auth pay db wc wa cp pd ad', state: 'web:found', tags: [['web', '1 traverser', { tone: 'accent' }]],
          body: `A subsidiary, \`SUB-4\`, moves its spare cash up to a central company. This is a **sweep**. Accounting must record every company on the way, or the books do not match.\n\nIn **Gremlin**, the language of Apache TinkerPop, you describe the walk step by step. \`g.V()\` starts at all nodes, called **vertices**. \`has()\` keeps one. A **traverser** now sits on \`SUB-4\`.\n\n\`CORP-D\` and the small discs are our addition: companies that sweep up, bank accounts, ledgers.` },
        { title: 'Each step moves them all', kind: 'Traversal', code: 'loop', focus: '3-4', state: 'web:active cart:found auth:found wc:hot wa:hot', run: 'web cart', tags: [['cart', 'traverser', { tone: 'accent' }], ['auth', 'traverser', { tone: 'accent', dx: 0, dy: 98 }]],
          body: `\`out('SWEEP')\` follows every outgoing edge. One traverser becomes two, one on \`CORP-C\` and one on \`CORP-D\`.\n\nThe output of each step feeds the next, like a Unix pipe. \`in()\` walks edges backwards, and \`both()\` ignores direction.` },
        { title: 'repeat() goes deeper', kind: 'Traversal', code: 'loop', focus: '8-10', state: 'web:active cart:active auth:active pay:active db:found wc:hot wa:hot cp:hot ad:hot pd:hot', run: 'web cart pay db',
          body: `\`repeat()\` applies a step again and again. \`times(3)\` stops after three rounds.\n\nWithout \`emit()\` you only get where traversers stand at the end. With it, every company reached on the way is returned too. Accounting needs that, since each one gets its own entry.` },
        { title: 'Two arrivals are two results', kind: 'Semantics', code: 'loop', focus: '11', state: 'web:active auth:active db:found wa:hot ad:hot pd:hot pay:active', run: 'web auth db', tags: [['db', 'arrived twice', { tone: 'accent' }]],
          body: `\`CORP-A\` is reached through \`CORP-D\` and through \`CORP-B\`. That is two traversers, so two results.\n\n\`dedup()\` keeps one. If you want the routes instead, use \`path()\`, but the engine must then carry the history of every traverser, which costs memory.` },
        { title: 'A cycle never finishes', kind: 'Avoid', code: 'bad', focus: '2-3', add: 'ca ac', state: 'web:active cart:found auth:found ca:hot ac:hot', run: 'web cart auth cart auth cart auth', tags: [['auth', 'round again', { tone: 'bad', dx: 0, dy: 98 }]],
          body: `Then treasury allows cash to flow both ways between \`CORP-C\` and \`CORP-D\`. \`until()\` only stops traversers that reach \`CORP-A\`. At every lap a copy also goes round again.\n\nGremlin has no default rule against reusing an edge. This loop runs until a timeout or memory limit ends it, and the payment waits.` },
        { title: 'Always give the loop an exit', kind: 'Prefer', code: 'good', focus: '2-4', state: 'web:found cart:active pay:active db:found wc:hot cp:hot pd:hot ca:out ac:out auth:active wa:hot ad:hot', run: 'web auth db',
          body: `\`simplePath()\` drops a traverser that returns to a node it has already visited. Amazon's sweep query uses it for this reason. \`loops().is(5)\` stops the rest after five hops.\n\nThe last \`has()\` removes those that stopped at the limit without finding \`CORP-A\`. Use both guards: one handles cycles, the other handles sheer size.`,
          note: ['Rule of thumb', 'In review, reject any repeat() that has neither times() nor a loops() limit.'] },
        { title: 'When to choose Gremlin', kind: 'Trade-off', code: 'cypher', focus: '1-3', state: 'web:found cart:active auth:active pay:active db:active wc:hot wa:hot cp:hot pd:hot ad:hot', run: 'web cart pay db',
          body: `The same question in Cypher is shorter, and the planner chooses the order. In Gremlin your step order is a strong hint, although engines still optimise it.\n\nGremlin fits code that builds traversals in the host language, and stores that offer it, such as Neptune and Cosmos DB. For ad hoc analysis, most teams read Cypher or GQL faster.`,
          facts: { title: 'Same idea, two languages', rows: [["out('SWEEP')", 'Cypher', '-[:SWEEP]->'], ['repeat().times(3)', 'Cypher', '->{3}'], ['simplePath()', 'Cypher 25', 'ACYCLIC'], ['dedup()', 'Cypher', 'DISTINCT']] } },
      ],
      quiz: { q: 'A Gremlin query repeat(out("SWEEP")).until(has("code","CORP-A")) has run well for a year. After a change to the cash agreements it times out for one subsidiary only. What is the most likely cause?', options: ['A new cycle is reachable from that subsidiary', 'The code property lost its index', 'The subsidiary now has no outgoing sweeps', 'dedup() is missing at the end'], answer: 0, why: 'until() only stops traversers that reach CORP-A. A cycle keeps creating traversers that never stop. No outgoing sweeps would end quickly, and a dedup() after an endless loop never gets to help.' },
      sources: [['Apache TinkerPop reference: repeat, emit, simplePath', 'https://tinkerpop.apache.org/docs/current/reference/'], ['Amazon Neptune FAQs: query languages', 'https://aws.amazon.com/neptune/faqs/'], ['Cosmos DB for Gremlin: introduction', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/introduction']],
    },
    {
      slug: 'sparql-queries', title: 'SPARQL Queries',
      real: { name: 'Wikidata: the books that vanish', text: `Wikidata publishes its facts as a graph that anyone can query. Its own SPARQL tutorial shows a trap. Ask for books by Arthur Conan Doyle with title, illustrator, publisher and date, and only two came back. Every book that lacked one of those facts was silently dropped from the list.`,
        source: ['Wikidata: SPARQL tutorial', 'https://www.wikidata.org/wiki/Wikidata:SPARQL_tutorial'] },
      code: {
        join: { title: 'Ask Wikidata', tab: 'Triples', lang: 'sparql', src: `
# Q55452824 ESLint, P1547 depends on software
# P275 copyright license
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
SELECT ?s ?license
WHERE {
  wd:Q55452824 wdt:P1547 ?s .
  ?s wdt:P275 ?license .
}` },
        path: { title: 'Ask Wikidata', tab: 'Paths', lang: 'sparql', src: `
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
SELECT ?s
WHERE {
  wd:Q55452824 wdt:P1547+ ?s .
}

# second query: links from ESLint to estraverse
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
CONSTRUCT { ?a wdt:P1547 ?b }
WHERE {
  wd:Q55452824 wdt:P1547* ?a .
  ?a wdt:P1547 ?b .
  ?b wdt:P1547* wd:Q95961079 .
}` },
        bad: { title: 'Ask Wikidata', tab: 'Plain', lang: 'sparql', tone: 'bad', src: `
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
SELECT ?s ?license
WHERE {
  wd:Q55452824 wdt:P1547+ ?s .
  ?s wdt:P275 ?license .
}` },
        good: { title: 'Ask Wikidata', tab: 'Optional', lang: 'sparql', tone: 'good', src: `
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
SELECT ?s ?license
WHERE {
  wd:Q55452824 wdt:P1547+ ?s .
  OPTIONAL { ?s wdt:P275 ?license }
}` },
      },
      scene: {
        tri: panel(-225, -155, 'triples', ['ESLint  uses  scope', 'ESLint  uses  esutils', 'scope  license  BSD'], { w: 175 }),
        web: node(-290, 40, 'ESLint'), cart: node(-70, -30, 'eslint-scope'), auth: node(-70, 160, 'esutils'), pay: node(130, -30, 'esrecurse'), db: node(290, 70, 'estraverse'), utils: node(-290, 190, 'eslint-utils'),
        shop: node(60, -190, 'BSD', { badge: 'License' }), mit: node(-160, -190, 'MIT', { badge: 'License' }),
        wc: edge('web', 'cart', 'uses'), wa: edge('web', 'auth', 'uses'), cp: edge('cart', 'pay', 'uses'), pd: edge('pay', 'db', 'uses'), cd: edge('cart', 'db', 'uses'),
        wu: edge('web', 'utils', '', { bend: -26 }), uw: edge('utils', 'web', '', { bend: -26 }),
        cs: edge('cart', 'shop', 'license'), wm: edge('web', 'mit', 'license'),
      },
      steps: [
        { title: 'Everything is a triple', kind: 'Concept', code: 'join', focus: '7', add: 'tri web cart auth shop wc wa cs', state: 'tri:row0:row1 web:found cart:active auth:active wc:hot wa:hot', run: 'web cart',
          body: `Your product ships \`ESLint\`. Legal asks which libraries come with it, and under which licenses. Wikidata has an answer, a small part of which is shown here.\n\nRDF stores a graph as **triples**: subject, predicate, object. In SPARQL you write triples with holes. The hole \`?s\` is filled by each library that fits: \`eslint-scope\`, \`esutils\`. Wikidata uses codes for names, so \`wdt:P1547\` means "depends on software".` },
        { title: 'A repeated variable is a join', kind: 'Syntax', code: 'join', focus: '7-8', state: 'tri:row0:row2 web:found cart:found shop:found wc:hot cs:hot auth:out wa:out', run: 'web cart shop',
          body: `Two patterns that share \`?s\` must agree on its value. That is the only join syntax you need.\n\n\`eslint-scope\` has a license, so it is returned with \`BSD\`. Wikidata has none for \`esutils\`, so it drops out. Hold on to that detail: it returns as a bug later.` },
        { title: 'Property paths go deep', kind: 'Path', code: 'path', focus: '5', drop: 'tri shop', add: 'pay db utils cp pd cd wu uw', state: 'web:active cart:found auth:found pay:found db:found utils:found wc:hot wa:hot cp:hot pd:hot cd:hot wu:hot uw:hot', run: 'web cart pay db',
          body: `Legal needs the libraries behind the libraries too. \`wdt:P1547+\` means one or more links. \`*\` also includes zero.\n\n\`ESLint\` and \`eslint-utils\` really do depend on each other in Wikidata. That is harmless. The standard defines \`+\` and \`*\` as "is it connected?", so each node comes back once and loops cannot run forever. No bound is needed for correctness.` },
        { title: 'You get ends, not routes', kind: 'Limit', code: 'path', focus: '11-15', state: 'web:found db:found cart:active auth:out pay:active utils:active wc:hot cp:hot pd:hot cd:hot wa:out wu:hot uw:hot',
          body: `The price: a property path tells you **that** \`ESLint\` reaches \`estraverse\`, never through what. Path length is not available either.\n\nA workaround is to return every link that lies between the two. \`CONSTRUCT\` gives you that as a small graph. For ranked or shortest routes, use a vendor extension or a property graph.` },
        { title: 'The missing license hides risk', kind: 'Avoid', code: 'bad', focus: '6', drop: 'utils', add: 'shop mit cs wm', state: 'web:found cart:found shop:active mit:active cs:hot wm:hot auth:ghost pay:ghost db:ghost', tags: [['auth', 'no license, no row', { tone: 'bad', dx: 0, dy: 96 }], ['db', 'no license, no row', { tone: 'bad', dx: 0, dy: 96 }]],
          body: `List every library with its license. Written as a plain pattern, the license triple is **required**. \`esutils\`, \`esrecurse\` and \`estraverse\` had no license in Wikidata in December 2026, so they disappear, like the Conan Doyle books.\n\nLegal gets a clean list. The libraries it most needed to check are the ones not on it.` },
        { title: 'Make the gap visible', kind: 'Prefer', code: 'good', focus: '6', state: 'web:found cart:found pay:found auth:found db:found shop:active mit:active cs:hot wm:hot', tags: [['auth', 'license unbound', { tone: 'good', dx: 0, dy: 96 }], ['db', 'license unbound', { tone: 'good', dx: 0, dy: 96 }]],
          body: `\`OPTIONAL\` keeps the row and leaves \`?license\` unbound. Now legal has a list of three libraries to look up.\n\nRDF data is often partial, so ask of every pattern: is this a filter, or just extra information? Extra information goes in \`OPTIONAL\`. Keep required patterns for facts the question cannot do without.` },
        { title: 'When SPARQL is the right tool', kind: 'Trade-off', code: 'path', focus: '1-6', drop: 'shop mit', state: 'web:active cart:active auth:active pay:active db:active wc:hot cp:hot pd:hot', run: 'web cart pay db',
          body: `Choose SPARQL when data comes from many sources with shared URIs, or when an ontology gives the terms meaning.\n\nSPARQL 1.1 is the current W3C Recommendation. Version 1.2 is still a Working Draft in December 2026, so check what your store supports before you use its new syntax.`,
          facts: { title: 'Any-depth dependencies', rows: [['SPARQL', 'wdt:P1547+', 'ends only', true], ['Cypher', '-[:USES]->+', 'full routes'], ['Gremlin', 'repeat(out())', 'your loop'], ['GQL', '->{1,n}', 'by path mode']] } },
      ],
      quiz: { q: 'A security tool must show the exact chain of libraries from a product to a vulnerable package. The data is in an RDF store. What should you flag?', options: ['Property paths loop forever when libraries depend on each other', 'SPARQL cannot express queries of unknown depth', 'Property paths confirm the connection but do not return the chain', 'OPTIONAL is needed or the vulnerable package will be missing'], answer: 2, why: 'A path with + returns connected ends and is safe with cycles, but the nodes in between are not in the result. You need CONSTRUCT for the links between, a vendor path feature, or a store that returns paths.' },
      sources: [['W3C: SPARQL 1.1 Query Language', 'https://www.w3.org/TR/sparql11-query/'], ['W3C: SPARQL 1.2 Query Language (draft)', 'https://www.w3.org/TR/sparql12-query/']],
    },
    {
      slug: 'query-plans', title: 'Reading Query Plans',
      real: { name: "Clerk's 90-minute outage", text: `On 19 February 2026 the login service Clerk went down for about 90 minutes. Its Postgres database had refreshed its statistics and guessed that part of a query would return no rows. It returned over 17,000. The new plan was so slow that over 95% of traffic was refused.`,
        source: ['Clerk: postmortem, 19 February 2026', 'https://clerk.com/blog/2026-02-19-system-outage-postmortem'] },
      code: {
        profile: { title: 'Whose session is this?', tab: 'Query', lang: 'cypher', src: `
PROFILE
MATCH (s:Session {id: $id})
      -[:BELONGS_TO]->(u:User)
RETURN u.name
// EXPLAIN plans only, PROFILE also runs

PROFILE
MATCH (:App {name: 'shop'})
      <-[:USES]-(u:User)
      <-[:BELONGS_TO]-(s:Session {id: $id})
RETURN u.name` },
        index: { title: 'Find a session fast', tab: 'Index', lang: 'cypher', src: `
CREATE INDEX session_id IF NOT EXISTS
FOR (s:Session) ON (s.id)` },
        param: { title: 'Pass the session id', tab: 'Params', lang: 'python', src: `
# bad: the value is part of the text
driver.execute_query(
  f"MATCH (s:Session {{id: '{sid}'}}) "
  "RETURN s.expires")

# good: the value travels beside the text
driver.execute_query(
  "MATCH (s:Session {id: $id}) "
  "RETURN s.expires", id=sid)` },
        eager: { title: 'Import who invited whom', tab: 'Eager', lang: 'cypher', src: `
UNWIND $rows AS row
MERGE (a:User {id: row.src})
MERGE (b:User {id: row.dst})
MERGE (a)-[:INVITED]->(b)
// often split: all nodes first,
// then MATCH both ends and MERGE the edge` },
      },
      scene: {
        plan: panel(-235, -110, 'plan, read bottom up', ['ProduceResults', 'Expand(All)', 'Filter', 'NodeByLabelScan'], { w: 180 }),
        plan2: panel(-235, -110, 'plan, read bottom up', ['ProduceResults', 'Expand(All)', 'NodeIndexSeek'], { w: 180 }),
        s1: node(-40, -160, 's-101'), s2: node(-40, -60, 's-102'), s3: node(-40, 40, 's-103', { badge: 'id = s-103' }), s4: node(-40, 150, 's-104'),
        h: node(180, -20, 'user-7', { badge: 'User' }), eu: node(310, 130, 'shop', { badge: 'App' }),
        r3: edge('s3', 'h', 'BELONGS_TO'), r1: edge('s1', 'h', 'BELONGS_TO'), r4: edge('s4', 'h', 'BELONGS_TO'), he: edge('h', 'eu', 'USES'),
        est: panel(-235, 90, 'Expand(All)', ['Estimated rows  12', 'Rows  480,000'], { w: 180 }),
        q1: panel(-180, -140, 'query text 1', ["id: 's-101'"], { w: 150 }), q2: panel(-180, -20, 'query text 2', ["id: 's-102'"], { w: 150 }), q3: panel(-180, 100, 'query text 3', ["id: 's-103'"], { w: 150 }),
        cache: panel(160, -20, 'plan cache', ['plan 1', 'plan 2', 'plan 3'], { w: 140 }), cache1: panel(160, -20, 'plan cache', ['one plan, reused'], { w: 150 }),
        c1: edge('q1', 'cache'), c2: edge('q2', 'cache'), c3: edge('q3', 'cache'), 
        v1: panel(-180, -140, 'same text', ["$id = 's-101'"], { w: 150 }), v2: panel(-180, -20, 'same text', ["$id = 's-102'"], { w: 150 }), v3: panel(-180, 100, 'same text', ["$id = 's-103'"], { w: 150 }),
        d1: edge('v1', 'cache1'), d2: edge('v2', 'cache1'), d3: edge('v3', 'cache1'),
        rows: node(-260, 20, 'rows'), rd: node(-90, -60, 'MERGE a'), wall: node(90, 20, 'Eager'), wr: node(270, -60, 'MERGE b'),
        f1: edge('rows', 'rd'), f2: edge('rd', 'wall'), f3: edge('wall', 'wr'),
      },
      around: `
        h: <s-105, <s-106, <s-107, <s-108, <s-109
        s1: laptop-9
        s2: phone-2
        s3: laptop-9, 10.0.3.7
        s4: phone-2, 10.0.8.1
        eu: <user-12, <user-19, <user-23, <user-31, <user-46
        user-12: laptop-3, team-ops
        user-19: phone-5, team-ops
        user-23: phone-8, team-sales
        user-31: laptop-6
        user-46: tablet-1, team-sales`,
      steps: [
        { title: 'Every query starts somewhere', kind: 'Concept', code: 'profile', focus: '1-3,5', add: 'plan s1 s2 s3 s4 h r1 r3 r4', state: 'plan:row3 s3:found r3:hot h:active', run: 's3 h',
          body: `Imagine a login service like Clerk's, on a graph database. Each page load asks whose session this is. That query is slow, so users cannot sign in. Put \`PROFILE\` in front and read the plan from the bottom up.\n\nThe bottom line is the **anchor**: how the engine finds its first nodes. From there it **expands** along relationships. Most slow graph queries have a poor anchor or expand too widely.` },
        { title: 'Scanning a label', kind: 'Avoid', code: 'profile', focus: '2', state: 'plan:row3:row2 s1:active s2:active s3:found s4:active r1:out r3:out r4:out h:out', run: 's1 s2 s3 s4', near: 's-105 s-106 s-107 s-108 s-109', tags: [['s4', 'reads them all', { tone: 'bad', dx: 0, dy: 90 }]],
          body: `\`NodeByLabelScan\` reads every \`Session\`, then \`Filter\` throws away all but one. With 50,000 sessions that is 50,000 nodes read to keep one, on every page load. Users, devices and addresses are not part of the scan.\n\n**DB hits** count this storage work. Compare them with the rows returned. A big gap means the engine reads far more than it needs.` },
        { title: 'Seeking with an index', kind: 'Prefer', code: 'index', focus: '1-2', drop: 'plan', add: 'plan2', state: 'plan2:row2 s3:found r3:hot h:active s1:out s2:out s4:out r1:out r4:out', run: 's3 h',
          body: `With an index on \`id\`, the anchor becomes \`NodeIndexSeek\`: straight to \`s-103\`, then one hop.\n\nThe index only finds the **starting point**. The hop itself follows stored links. So index the properties you start from, and leave out the rest, since every index slows down writes.` },
        { title: 'When the estimate is wrong', kind: 'Cardinality', code: 'profile', focus: '8-10', drop: 'plan2', add: 'eu he est', move: { s1: [-20, -150], s2: [-60, -40], s3: [-20, 60], s4: [-20, 180] }, state: 'eu:found h:active he:hot s1:active s3:active s4:active r1:hot r3:hot r4:hot est:row1', run: 'eu h s1', near: 'eu h',
          body: `A wrong guess is what took Clerk down. The planner picks an anchor by estimating row counts, or **cardinality**. This query can start at the \`shop\` app or at the session. From \`shop\` it fans out to every user and session there.\n\nCompare **Estimated Rows** with **Rows**. A gap this large says the planner worked from a wrong picture, often because the data is skewed. The numbers here are an example.`,
          note: ['What to do', 'Make the pattern more selective or add an index first. Force a start with a USING hint only as a last resort.'] },
        { title: 'Values pasted into text', kind: 'Avoid', code: 'param', focus: '1-4', drop: 'est s1 s2 s3 s4 h eu', add: 'q1 q2 q3 cache c1 c2 c3', state: 'cache:row0:row1:row2', tags: [['cache', 'planned three times', { tone: 'bad', dx: 0, dy: -34 }]],
          body: `Planning costs time, so plans are cached. A new query text misses the fastest cache. Paste session ids into the string and every session makes a new text.\n\nNeo4j can extract some literals itself, but its docs advise against relying on that. String building also opens the door to **Cypher injection**, and in a login service that is an open door to accounts.` },
        { title: 'Send values as parameters', kind: 'Prefer', code: 'param', focus: '6-9', drop: 'q1 q2 q3 cache', add: 'v1 v2 v3 cache1 d1 d2 d3', state: 'cache1:row0 d1:hot d2:hot d3:hot', tags: [['cache1', 'planned once', { tone: 'good', dx: 0, dy: -34 }]],
          body: `With \`$id\` the text never changes, so the plan is reused and input stays data.\n\nOne trade-off: a single plan serves all values. If one value matches ten nodes and another ten million, that plan may suit only one of them. Profile with your worst real value, such as your largest customer, not a random one.` },
        { title: 'Eager: the hidden wall', kind: 'Failure mode', code: 'eager', focus: '2-6', drop: 'v1 v2 v3 cache1', add: 'rows rd wall wr f1 f2 f3', state: 'wall:found f1:hot f2:hot f3:out wr:out', run: 'rows rd wall', tags: [['wall', 'holds every row', { tone: 'accent' }]],
          body: `Now you import users and who invited them. Rows normally stream. If a later write could change what an earlier read finds, the planner inserts \`Eager\`: finish everything so far, then go on.\n\nThat keeps results correct, but a large import can exhaust memory. Split it into nodes first, relationships second.`,
          facts: { title: 'Operators to look for', rows: [['AllNodesScan', 'no label given', 'add label'], ['NodeByLabelScan', 'no usable index', 'add index'], ['CartesianProduct', 'unconnected parts', 'connect'], ['Eager', 'read and write clash', 'split', true]] } },
      ],
      quiz: { q: 'PROFILE shows NodeIndexSeek returning 1 app, then Expand(All) with 2 million rows, then Filter keeping 5. What do you work on?', options: ['Add an index on the starting node property', 'Replace the literal with a parameter', 'Make the hop narrower: a more specific type or another anchor', 'Give the server a larger page cache'], answer: 2, why: 'The anchor is already perfect. The cost is one very connected node. Use a more specific relationship type, or start from the selective end and expand towards it. Cache only makes the wasted reads cheaper.' },
      sources: [['Cypher Manual: understanding query plans', 'https://neo4j.com/docs/cypher-manual/current/planning-and-tuning/execution-plans/'], ['Cypher Manual: operators', 'https://neo4j.com/docs/cypher-manual/current/planning-and-tuning/operators/operators-detail/'], ['Cypher Manual: parameters', 'https://neo4j.com/docs/cypher-manual/current/syntax/parameters/']],
    },
    {
      slug: 'graph-algorithms', title: 'Graph Algorithms',
      real: { name: 'Why Anchorage matters to air travel', text: `Researchers mapped the world's flights to learn which cities hold the network together. The best-connected cities are not always the most central. Anchorage has few links, yet ranks among the most central cities, because it provides the main links between Alaska's many airports and the outside world. No single flight record shows that.`,
        source: ['Guimerà et al.: air transportation network', 'https://arxiv.org/pdf/cond-mat/0312535'] },
      code: {
        query: { title: 'Local query', tab: 'Query', lang: 'cypher', src: `
MATCH (:City {name: 'Miami'})
      -[:FLIGHT]-{1,2}(c:City)
RETURN DISTINCT c.name` },
        project: { title: 'Pipeline', tab: 'Run', lang: 'cypher', src: `
MATCH (a:City)-[:FLIGHT]->(b:City)
WITH gds.graph.project('air', a, b, {},
  {undirectedRelationshipTypes: ['*']}) AS g
RETURN g.nodeCount, g.relationshipCount;

CALL gds.betweenness.write.estimate('air',
  {writeProperty: 'bridge'})
YIELD requiredMemory;

CALL gds.betweenness.write('air',
  {writeProperty: 'bridge'})
YIELD nodePropertiesWritten;

CALL gds.graph.drop('air');` },
        read: { title: 'Stored score', tab: 'Read', lang: 'cypher', tone: 'good', src: `
MATCH (c:City)
RETURN c.name, c.bridge
ORDER BY c.bridge DESC
LIMIT 10` },
      },
      scene: {
        web: node(-300, 0, 'Miami'), cart: node(-150, -130, 'Seattle'), pay: node(-150, 130, 'Chicago'), auth: node(10, 0, 'Anchorage'), hr: node(170, -130, 'Fairbanks'), docs: node(170, 130, 'Bethel'), wiki: node(310, 0, 'Nome'),
        e1: edge('web', 'cart', '', { arrow: false }), e2: edge('web', 'pay', '', { arrow: false }), e3: edge('cart', 'pay', '', { arrow: false }), e4: edge('cart', 'auth', '', { arrow: false }), e5: edge('pay', 'auth', '', { arrow: false }),
        e6: edge('auth', 'hr', '', { arrow: false }), e7: edge('auth', 'docs', '', { arrow: false }), e8: edge('hr', 'docs', '', { arrow: false }), e9: edge('hr', 'wiki', '', { arrow: false }), e10: edge('docs', 'wiki', '', { arrow: false }),
        w1: edge('web', 'auth', '$600'), w2: edge('web', 'cart', '$50'), w3: edge('cart', 'auth', '$400'), w4: edge('web', 'pay', '$100'), w5: edge('pay', 'auth', '$100'),
        store: slab(-190, 60, 'Graph database', { a: 170, b: 150 }), mem: slab(190, 60, 'In-memory graph', { a: 170, b: 150 }),
        p1: node(-240, 40, 'Miami'), p2: node(-140, 40, 'Nome'), m1: node(140, 40, 'Miami'), m2: node(240, 40, 'Nome'),
        pj: edge('p2', 'm1', '1. project', { bend: -45 }), wb: edge('m1', 'p2', '3. write back', { bend: -60 }),
        algo: panel(190, -130, '2. estimate, then run', ['betweenness', 'Leiden', 'FastRP'], { w: 175 }),
        api: node(-200, -150, 'request'),
        ra: edge('api', 'm1', '', { bend: -40 }),
      },
      steps: [
        { title: 'A query looks out from one node', kind: 'Concept', code: 'query', focus: '1-2', add: 'web cart pay auth hr docs wiki e1 e2 e3 e4 e5 e6 e7 e8 e9 e10', state: 'web:found cart:active pay:active auth:active hr:out docs:out wiki:out e1:hot e2:hot e4:hot e5:hot e6:out e7:out e8:out e9:out e10:out', run: 'web cart auth',
          body: `Where can you fly from Miami with one stop? That is a query: it has a start, touches a small area and returns quickly.\n\nWhich airport, if closed by a storm, hurts the whole network most? No start is given. Every city matters to the answer. That is the job of a **graph algorithm**.\n\nThis map is a small made-up version of the real one.` },
        { title: 'Centrality: who matters', kind: 'Centrality', code: 'project', focus: '10-12', state: 'auth:found e4:hot e5:hot e6:hot e7:hot cart:active pay:active hr:active docs:active', run: 'web cart auth hr wiki', tags: [['auth', 'betweenness 9', { tone: 'accent' }], ['cart', '2', { tone: 'quiet' }], ['hr', '2', { tone: 'quiet' }], ['web', '0', { tone: 'quiet' }], ['wiki', '0', { tone: 'quiet' }]],
          body: `**Betweenness** counts how many shortest paths run through a node. All nine pairs across this map must pass Anchorage, so it scores highest. A high score marks a busy crossing. To prove that removing a node splits the graph, run **articulation points**: Anchorage is one.\n\n**PageRank** asks a different question: who is pointed to by important nodes? Pick the measure that matches your meaning of "important".` },
        { title: 'Community: who belongs together', kind: 'Community', code: 'project', focus: '1-4', state: 'web:found cart:found pay:found hr:active docs:active wiki:active auth:ghost e1:hot e2:hot e3:hot e8:hot e9:hot e10:hot e4:out e5:out e6:out e7:out', tags: [['cart', 'community 1', { tone: 'accent' }], ['hr', 'community 2', { tone: 'quiet' }]],
          body: `Why is Anchorage a bridge? Because there are two groups to connect. Community detection finds groups with many links inside and few outside. **Leiden** and **Louvain** do this. On this map Anchorage could land in either.\n\n**WCC** (weakly connected components) is stricter and simpler: are two nodes connected at all? Run it first. Here it returns one component.` },
        { title: 'Similarity and embeddings', kind: 'Similarity', code: 'project', focus: '1-4', state: 'cart:found pay:found web:active auth:active e1:hot e2:hot e4:hot e5:hot hr:out docs:out wiki:out e6:out e7:out e8:out e9:out e10:out', tags: [['cart', 'Miami, Anchorage, Chicago', { tone: 'accent', dx: 10 }], ['pay', 'Miami, Anchorage, Seattle', { tone: 'accent', dx: 10, dy: 98 }]],
          body: `If Seattle closes, which city can take its place? **Node similarity** compares neighbours. Seattle and Chicago share Miami and Anchorage.\n\n**Node embeddings** such as FastRP turn a node's position into a vector. Here, close means "similar place in the graph". A text embedding means "similar words". Keep the two in separate indexes.` },
        { title: 'Pathfinding with weights', kind: 'Pathfinding', code: 'query', drop: 'hr docs wiki e1 e2 e3 e4 e5', add: 'w1 w2 w3 w4 w5', state: 'web:found pay:active auth:found w4:hot w5:hot w1:out', run: 'web pay auth', tags: [['pay', '2 hops, $200', { tone: 'good', dx: 0, dy: 98 }]],
          body: `Add a direct flight for $600. \`SHORTEST\` in Cypher counts hops, so it picks that one. **Dijkstra** adds up a weight, here the fare, and finds the $200 route through Chicago.\n\nCount hops with a query. Use an algorithm when the measure is cost, distance or risk. Dijkstra needs positive weights. Some engines blur this line: Spanner has \`ANY CHEAPEST\` in the query itself.` },
        { title: 'Project, run, write back', kind: 'Workflow', code: 'project', focus: '1-4,6-8,10-12,14', drop: 'web cart pay auth', add: 'store mem p1 p2 m1 m2 pj wb algo', state: 'm1:active m2:active p1:found p2:found pj:hot wb:hot algo:row0', run: 'p2 m1 p2',
          body: `Neo4j GDS runs algorithms on a **projection**: a copy in memory with only the nodes and edges you name.\n\nEstimate memory first. Then run, write the scores back as properties, and drop the copy. The projection is a snapshot, so a flight cancelled after it is still counted in the result.` },
        { title: 'Not on the request path', kind: 'Avoid', code: 'read', focus: '2-4', drop: 'algo pj wb', add: 'api ra', state: 'api:active m1:active m2:active ra:hot p1:out p2:out', tags: [['api', 'whole-graph job per click', { tone: 'bad', dx: 70, dy: -58 }]],
          body: `An algorithm takes as many CPU cores and as much memory as its settings allow. Betweenness grows with nodes times edges. Started by each traveler's click on the main server, it slows down everyone.\n\nSchedule it, store the score, and let requests read the property. Accept that scores are as old as the last run.`,
          facts: { title: 'Which tool?', rows: [['What is near X?', 'a start node', 'query'], ['Single points of failure', 'articulation points', 'algorithm'], ['Fraud rings, clusters', 'WCC, Leiden', 'algorithm'], ['Cheapest route', 'Dijkstra', 'algorithm']] } },
      ],
      quiz: { q: 'An airport page should show "cities within two flights" and a "network importance" score based on betweenness. How do you serve them?', options: ['Compute both nightly and store them, to keep the page simple', 'Query the flights live and read a precomputed importance score', 'Run both live so that the page is always up to date', 'Turn both into embeddings and use vector search'], answer: 1, why: 'Two hops from a known city is a cheap local query and should be fresh. Betweenness reads the whole graph, so run it on a schedule and store the score, together with the time it was computed.' },
      sources: [['Neo4j GDS: algorithms', 'https://neo4j.com/docs/graph-data-science/current/algorithms/'], ['Neo4j GDS: common usage', 'https://neo4j.com/docs/graph-data-science/current/common-usage/'], ['Neo4j GDS: betweenness centrality', 'https://neo4j.com/docs/graph-data-science/current/algorithms/betweenness-centrality/']],
    },
  ],
};
