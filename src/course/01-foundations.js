import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'foundations', title: 'Foundations', lessons: [
    {
      slug: 'why-graphs', title: 'Why Graphs?',
      code: {
        sql: { title: 'The same question', tab: 'SQL', lang: 'sql', src: `
SELECT DISTINCT p3.name
FROM person p1
JOIN knows k1 ON k1.src = p1.id
JOIN knows k2 ON k2.src = k1.dst
JOIN person p3 ON p3.id = k2.dst
WHERE p1.name = 'Ana'` },
        cypher: { title: 'The same question', tab: 'Cypher', lang: 'cypher', src: `
MATCH (:Person {name: 'Ana'})
      -[:KNOWS]->{2}(p3:Person)
RETURN DISTINCT p3.name` },
      },
      scene: {
        person: panel(-190, -70, 'person', ['1  Ana', '2  Ben', '3  Caz', '4  Dee'], { w: 110 }),
        knows: panel(-20, 60, 'knows', ['1 → 2', '1 → 3', '2 → 4', '3 → 4'], { w: 110 }),
        a: node(-210, 10, 'Ana'), b: node(-40, -80, 'Ben'), c: node(-40, 100, 'Caz'), d: node(150, 10, 'Dee'), e: node(290, -80, 'Eli'),
        ab: edge('a', 'b', 'KNOWS'), ac: edge('a', 'c', 'KNOWS'), bd: edge('b', 'd', 'KNOWS'), cd: edge('c', 'd', 'KNOWS'), de: edge('d', 'e', 'KNOWS'),
      },
      steps: [
        { title: 'A question about connections', kind: 'Concept', add: 'person knows', code: 'sql', focus: '1-2',
          body: `Who are the friends of Ana's friends? The facts sit in two tables: one of people, one of who knows whom.\n\nNothing in \`person\` says who Ana is linked to. The links exist only as **matching values** in another table.`,
          state: 'person:row0' },
        { title: 'Each hop is a join', kind: 'Relational', code: 'sql', focus: '3-4', state: 'person:row0 knows:row0:row1:row2:row3',
          tags: [['knows', 'join, then join again', { dx: 110, dy: -46, tone: 'accent' }]],
          body: `To take one hop, the database matches Ana's id against \`knows\`. To take the second, it matches again.\n\nTwo hops is fine. Six hops is six self-joins, and the planner has to guess the size of each intermediate result.`,
          note: ['Notice', 'Relational databases are not bad at relationships. They **recompute** them on every query.'] },
        { title: 'Store the links as links', kind: 'Graph', drop: 'person knows', add: 'a b c d e ab ac bd cd de', code: 'cypher', focus: '1-3',
          body: `A graph database keeps each relationship as a stored record that points at both of its ends.\n\nThe picture you would draw on a whiteboard is now the data model.` },
        { title: 'Follow, do not match', kind: 'Graph', code: 'cypher', focus: '2', state: 'a:found b:active c:active d:active ab:hot ac:hot bd:hot cd:hot e:out de:out', run: 'a b d',
          body: `Start at Ana, follow \`KNOWS\` twice, stop at Dee. The work depends on how many edges you touch, **not** on how many people are in the database.\n\nEli is never read.` },
        { title: 'Where it pays off', kind: 'Rule of thumb', code: 'cypher', state: 'a:active b:active c:active d:active e:active ab:hot bd:hot de:hot', run: 'a b d e',
          body: `Reach for a graph when the **path** is the answer: fraud rings, access rights, supply chains, dependency impact, or evidence an LLM has to join across documents.`,
          note: ['Rule of thumb', 'If your hardest queries have a variable number of joins, you have a graph problem.'],
          facts: { title: 'Graph-shaped questions', rows: [['Who can reach this secret?', 'IAM', 'path'], ['What breaks if this fails?', 'ops', 'reach'], ['Which accounts share a device?', 'fraud', 'cluster'], ['Total sales by month?', 'BI', 'use SQL']] } },
      ],
      quiz: { q: 'Which workload gains the most from a graph database?', options: ['Summing revenue per region per month', 'Finding every service affected, at any depth, when one component fails', 'Fetching a user profile by its id', 'Appending clickstream events'], answer: 1, why: 'Impact analysis has a variable number of hops. The others are aggregation, key lookup and append, which columnar, key-value and log stores do better.' },
      sources: [['Neo4j: graph database concepts', 'https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/'], ['Azure: when do I need a graph database?', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling']],
    },
    {
      slug: 'nodes-edges-properties', title: 'Nodes, Edges, Properties',
      code: {
        build: { title: 'Estate', tab: 'Create', lang: 'cypher', src: `
CREATE (co:Service {name: 'Checkout'})
CREATE (pay:Service {name: 'Payments', tier: 1})
CREATE (odb:Database {name: 'Orders DB'})
CREATE (ldb:Database {name: 'Ledger DB'})
CREATE (t:Team {name: 'Platform'})
CREATE (co)-[:CALLS {protocol: 'grpc'}]->(pay)
CREATE (co)-[:WRITES_TO]->(odb)
CREATE (pay)-[:WRITES_TO]->(ldb)
CREATE (t)-[:OWNS]->(pay)` },
        twice: { title: 'Mirrored', tab: 'Two edges', lang: 'cypher', tone: 'bad', src: `
MATCH (co:Service {name: 'Checkout'}),
      (pay:Service {name: 'Payments'})
CREATE (co)-[:CALLS]->(pay)
CREATE (pay)-[:CALLED_BY]->(co)` },
        once: { title: 'Both ways', tab: 'One edge', lang: 'cypher', tone: 'good', src: `
// What does Checkout call?
MATCH (:Service {name: 'Checkout'})-[:CALLS]->(x)
RETURN x.name;

// Who calls Payments? Same edge, other end.
MATCH (:Service {name: 'Payments'})<-[:CALLS]-(x)
RETURN x.name;` },
      },
      scene: {
        co: node(-250, 80, 'Checkout', { badge: 'Service' }), pay: node(10, -30, 'Payments', { badge: 'Service' }),
        odb: node(20, 180, 'Orders DB', { badge: 'Database' }), ldb: node(280, -140, 'Ledger DB', { badge: 'Database' }), team: node(-210, -160, 'Platform', { badge: 'Team' }),
        calls: edge('co', 'pay', 'CALLS'), w1: edge('co', 'odb', 'WRITES_TO'), w2: edge('pay', 'ldb', 'WRITES_TO'), owns: edge('team', 'pay', 'OWNS'),
        back: edge('pay', 'co', 'CALLED_BY', { bend: 62 }),
        pp: panel(230, 50, 'Payments', ['name: Payments', 'tier: 1'], { w: 140 }),
        ep: panel(-60, 85, 'CALLS', ['protocol: grpc'], { w: 130 }),
      },
      steps: [
        { title: 'Things become nodes', kind: 'Node', add: 'co pay odb ldb team', code: 'build', focus: '1-5',
          body: `Someone asks what your payment path depends on. Start with the things in the answer: services, databases, teams. Each one is a **node**.\n\nThe pill above a node is its **label**, the kind of thing it is. A query uses labels to say where to start, for example every \`Service\`.` },
        { title: 'Connections become edges', kind: 'Edge', add: 'calls w1 w2 owns', code: 'build', focus: '6-9', state: 'calls:new w1:new w2:new owns:new',
          body: `An **edge** joins two nodes. Property graph products usually call it a **relationship**.\n\nEach edge has one **type**, such as \`CALLS\`, and a **direction**. Together they read as a sentence: Checkout calls Payments. If you cannot read the edge aloud, its type is too vague.` },
        { title: 'Details become properties', kind: 'Property', add: 'pp ep', code: 'build', focus: '2,6', state: 'pay:active calls:hot team:out ldb:out odb:out w1:out w2:out owns:out',
          body: `A **property** is a key and a value. Nodes can carry them, and so can edges.\n\nTier describes the Payments service, so it sits on the node. Protocol describes the call between two services, so it sits on the edge. On either node it would be wrong as soon as Checkout calls something else over HTTP.`,
          note: ['Rule of thumb', 'Nouns become nodes, verbs become edges, adjectives become properties.'] },
        { title: 'Storing both directions', kind: 'Avoid', drop: 'pp ep', add: 'back', code: 'twice', focus: '3-4', state: 'back:hot calls:hot team:out ldb:out odb:out w1:out w2:out owns:out',
          tags: [['pay', 'two writes, one fact', { dx: 120, dy: 80, tone: 'bad' }]],
          body: `A common first instinct is to add \`CALLED_BY\` so the question works from the other end.\n\nNow one fact lives in two edges. A deploy removes one and forgets the other, and two reports disagree about who calls Payments.` },
        { title: 'One edge, read from either end', kind: 'Prefer', drop: 'back', code: 'once', focus: '2,6', state: 'pay:found calls:hot co:active team:out ldb:out odb:out w1:out w2:out owns:out', run: 'pay co',
          body: `Store the edge once, in the direction the sentence reads. A query can follow it forwards or backwards.\n\nAdd a second edge only when it states a **different** fact. "Ana follows Ben" and "Ben follows Ana" are two facts. "Calls" and "called by" are one.` },
        { title: 'Paths and degree', kind: 'Vocabulary', code: 'build', focus: '6,8', state: 'co:active pay:found ldb:active calls:hot w2:hot', run: 'co pay ldb',
          tags: [['pay', 'degree 3', { tone: 'accent', dx: 0, dy: 74 }]],
          body: `A **path** is a chain of nodes and edges. Its **length** is the number of edges: Checkout to Ledger DB is two. Walking it is a **traversal**.\n\nA node's **degree** is how many edges touch it. Watch this number in design reviews, because following every edge of a high-degree node costs more.`,
          facts: { title: 'The whole vocabulary', rows: [['Label', 'kind of node', 'Service'], ['Type', 'kind of edge', 'CALLS'], ['Property', 'key and value', 'tier: 1'], ['Path length', 'edges walked', '2'], ['Degree', 'edges at a node', '3', true]] } },
      ],
      quiz: { q: 'Traffic from Checkout to Payments has a timeout of 800 ms. Other callers of Payments use different timeouts. Where does the value belong?', options: ['On the Payments node, as the service that enforces it', 'On the Checkout node, as the service that sets it', 'On the CALLS edge between the two services', 'On a new Timeout label shared by all callers'], answer: 2, why: 'The value describes this one connection. On either node it would be ambiguous once a second caller or a second target exists.' },
      sources: [['Neo4j: graph database concepts', 'https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/']],
    },
    {
      slug: 'how-graphs-are-stored', title: 'How Graphs Are Stored',
      code: {
        table: { title: 'Edges in a table', tab: 'Edge table', lang: 'sql', src: `
CREATE TABLE calls (
  src BIGINT NOT NULL,
  dst BIGINT NOT NULL,
  PRIMARY KEY (src, dst)
);
CREATE INDEX calls_by_dst ON calls (dst);

-- one hop out of service 1
SELECT dst FROM calls WHERE src = 1;` },
        hop: { title: 'Find once, then follow', tab: 'Graph query', lang: 'cypher', src: `
CREATE INDEX svc_name FOR (s:Service) ON (s.name);

MATCH (s:Service {name: 'Checkout'})  // index lookup
      -[:CALLS]->{1,3}(x)             // follow edges
RETURN DISTINCT x.name` },
      },
      scene: {
        ix: panel(-240, -90, 'key on src', ['1 → rows 0, 1, 2', '2 → row 3', '3 → row 4'], { w: 150 }),
        tbl: panel(0, 10, 'calls', ['1 → 2', '1 → 3', '1 → 4', '2 → 5', '3 → 5'], { w: 110 }),
        svc: panel(240, 90, 'service', ['2  Payments', '3  Orders', '4  Auth', '5  Ledger'], { w: 130 }),
        i1: edge('ix', 'tbl', 'rows'), i2: edge('tbl', 'svc', 'ids'),
        co: node(-290, -110, 'Checkout'), r1: node(-130, -20, 'rel 1'), r2: node(30, 70, 'rel 2'), r3: node(190, 160, 'rel 3'),
        pay: node(40, -130, 'Payments'), ord: node(200, -40, 'Orders'), auth: node(320, 60, 'Auth'),
        n0: edge('co', 'r1', 'first'), n1: edge('r1', 'r2', 'next'), n2: edge('r2', 'r3', 'next'),
        t1: edge('r1', 'pay'), t2: edge('r2', 'ord'), t3: edge('r3', 'auth'),
        blk: panel(-190, -10, 'Checkout block', ['labels, properties', '→ Payments', '→ Orders', '→ Auth'], { w: 160 }),
        b1: edge('blk', 'pay'), b2: edge('blk', 'ord'), b3: edge('blk', 'auth'),
        tree: node(10, 160, 'Dense store', { badge: 'B+ tree' }), ov: edge('blk', 'tree', 'overflow', { dash: true }),
        start: node(-270, 0, 'Checkout'),
        neo: panel(80, -160, 'Neo4j block format', ['edges kept in the node block', 'tree when a node is dense'], { w: 220 }),
        spa: panel(200, 0, 'Spanner Graph', ['edge rows interleaved', 'under the source node row'], { w: 210 }),
        nep: panel(80, 160, 'Neptune Database', ['every fact is a quad', 'range scan on sorted indexes'], { w: 220 }),
        s1: edge('start', 'neo', 'read block'), s2: edge('start', 'spa', 'read range'), s3: edge('start', 'nep', 'read index'),
      },
      steps: [
        { title: 'Edges as rows', kind: 'Edge table', add: 'ix tbl svc i1 i2', code: 'table', focus: '1-5', state: 'ix:row0 tbl:row0:row1:row2',
          body: `Ask what Checkout calls. In a relational design the edges are rows, and an index on \`src\` finds the ones that start at service 1.\n\nThis is a perfectly good way to store a graph. One hop is one index lookup plus the matching rows.` },
        { title: 'The lookup repeats per node', kind: 'Edge table', code: 'table', focus: '8-9', state: 'ix:row1:row2 tbl:row3:row4 svc:row0:row1:row3 i1:hot i2:hot',
          tags: [['ix', 'back here for every hop', { tone: 'accent', dx: 10, dy: -34 }]],
          body: `For the second hop you go back to the index with Payments and Orders, then again with whatever they return.\n\nAn index lookup grows slowly with table size, and hot pages sit in memory. The cost becomes visible when a query makes hundreds of thousands of them.` },
        { title: 'Nodes that point at their edges', kind: 'Index-free adjacency', drop: 'ix tbl svc', add: 'co r1 r2 r3 pay ord auth n0 n1 n2 t1 t2 t3', code: 'hop', focus: '4', run: 'co r1 r2 r3 auth', state: 'co:found r1:active r2:active r3:active n0:hot n1:hot n2:hot',
          body: `In **index-free adjacency**, a node holds direct references to its edges. A hop follows a reference and needs no global index.\n\nNeo4j's older record formats do this with linked lists on disk, called **relationship chains**. Reaching the third edge means reading the first two, and each read can land on a different page.` },
        { title: 'Keep neighbours in one block', kind: 'Locality', drop: 'co r1 r2 r3', add: 'blk pay ord auth b1 b2 b3', code: 'hop', focus: '4', state: 'blk:row1:row2:row3 b1:hot b2:hot b3:hot',
          body: `Following pointers is slow when they scatter across the disk. Neo4j's newer \`block\` format packs a node's labels, properties and a few relationships into one small block.\n\nOne page read can answer the hop. It is the default in Enterprise Edition and, since Neo4j 2026.11, for new Community databases, where the limit stays at about 34 billion nodes. Check which format an old database uses before you benchmark it.` },
        { title: 'Big nodes get a tree again', kind: 'Reality check', add: 'tree ov', code: 'hop', focus: '4', state: 'blk:active tree:found ov:hot b1:out b2:out b3:out pay:out ord:out auth:out',
          body: `A node with very many edges cannot fit in a block. Its edges overflow to a dense store, a **B+ tree** sorted by relationship type and direction.\n\nSo asking for one type stays selective. Asking for every edge of that node still reads every edge, whatever the engine.`,
          note: ['Adjacency is not magic', 'It removes the lookup. It does not remove the edges you asked to read.'] },
        { title: 'Three stores, one hop', kind: 'Rule of thumb', drop: 'blk pay ord auth tree', add: 'start neo spa nep s1 s2 s3', code: 'hop', focus: '1,3', state: 'start:found',
          body: `Products solve the hop differently, and index-based ones are real graph databases too. All of them use an index to find the **start** node.\n\nIn a review, skip the word "native". Ask how many pages a hop reads, what happens at your highest-degree node, and what the reverse direction costs.`,
          facts: { title: 'What a hop reads', rows: [['Edge table + index', 'any SQL engine', 'lookup + rows'], ['Relationship chain', 'Neo4j record formats', 'linked records'], ['Block', 'Neo4j block format', 'one block or tree'], ['Interleaved rows', 'Spanner Graph', 'adjacent rows'], ['Quad index', 'Neptune Database', 'range scan']] } },
      ],
      quiz: { q: 'A vendor says index-free adjacency makes traversals constant time. Your access graph has a group with two million members. What do you test?', options: ['How fast the group node is found by name, with a warm cache', 'Expanding the group in both directions, with and without a type filter', 'Average hop time across randomly sampled nodes in the graph', 'Total database size on disk before and after a bulk import'], answer: 1, why: 'The cost of a hop follows the edges you read. An average over random nodes hides the group, and a name lookup measures the start index, which every engine has.' },
      sources: [['Neo4j: store formats', 'https://neo4j.com/docs/operations-manual/current/database-internals/store-formats/'], ['Neptune: how statements are indexed', 'https://docs.aws.amazon.com/neptune/latest/userguide/feature-overview-storage-indexing.html'], ['Spanner Graph: schema best practices', 'https://cloud.google.com/spanner/docs/graph/best-practices-designing-schema']],
    },
    {
      slug: 'when-not-to-use-a-graph', title: 'When Not to Use a Graph',
      code: {
        bad: { title: 'Full scan', tab: 'Aggregate', lang: 'cypher', tone: 'bad', src: `
MATCH (o:Order)
RETURN o.month AS month, sum(o.total) AS revenue
ORDER BY month` },
        sql: { title: 'Fits SQL', tab: 'SQL', lang: 'sql', src: `
-- aggregation: one column scan
SELECT month, SUM(total) FROM orders GROUP BY month;

-- fixed, shallow join: depth known in advance
SELECT o.id, l.sku, l.qty
FROM orders o
JOIN order_line l ON l.order_id = o.id
WHERE o.id = 9001;` },
        good: { title: 'Fits a graph', tab: 'Graph', lang: 'cypher', tone: 'good', src: `
MATCH (:Service {name: 'Auth'})
      <-[:DEPENDS_ON]-{1,6}(hit:Service)
RETURN DISTINCT hit.name;

// large files stay outside, the node keeps the pointer
MERGE (r:Receipt {id: 'r-9001'})
SET r.url = 's3://receipts/9001.pdf'` },
      },
      scene: {
        g: node(0, 0, 'Graph DB', { a: 88, b: 56, h: 42 }),
        rev: node(-140, -110, 'Monthly sales'), ses: node(140, -110, 'Session by id'), clk: node(-140, 105, 'Click log'), pdf: node(140, 105, 'Receipt PDFs'), ord: node(0, 135, 'Order + lines'), imp: node(0, -170, 'Impact of Auth'),
        wh: node(-300, -190, 'Warehouse'), kv: node(300, -190, 'Key-value'), log: node(-300, 190, 'Event log'), obj: node(300, 190, 'Object store'), sql: node(0, 235, 'Relational'),
        a1: edge('rev', 'g'), a2: edge('ses', 'g'), a3: edge('clk', 'g'), a4: edge('pdf', 'g'), a5: edge('ord', 'g'), a6: edge('imp', 'g'),
        b1: edge('rev', 'wh'), b2: edge('ses', 'kv'), b3: edge('clk', 'log'), b4: edge('pdf', 'obj'), b5: edge('ord', 'sql'),
        url: edge('g', 'pdf', '', { dash: true }),
      },
      steps: [
        { title: 'Everything in the graph', kind: 'Avoid', add: 'g rev ses clk pdf ord imp a1 a2 a3 a4 a5 a6', code: 'bad', state: 'g:active',
          tags: [['g', 'one store for all six', { tone: 'bad', dx: 180, dy: 28 }]],
          body: `The first graph project works, so the team moves the whole shop into it: sales reports, sessions, clicks, receipts, orders.\n\nSix workloads now share one memory cache and one write path. Only one of them, the impact question, needs to follow connections.` },
        { title: 'Aggregation reads everything', kind: 'Wrong fit', drop: 'a1', add: 'wh b1', code: 'bad', focus: '1-2', state: 'rev:found wh:active b1:new ses:out clk:out pdf:out ord:out imp:out a2:out a3:out a4:out a5:out a6:out',
          body: `Sales per month has no path in it. The query visits every order to read two values, and pushes the pages your traversals need out of memory.\n\nA columnar warehouse reads just those two columns. Send scans, group-bys and dashboards there.` },
        { title: 'Lookups and fixed joins', kind: 'Wrong fit', drop: 'a2 a5', add: 'kv sql b2 b5', code: 'sql', focus: '4-8', state: 'ses:found ord:found kv:active sql:active b2:new b5:new rev:out wh:out b1:out clk:out pdf:out imp:out a3:out a4:out a6:out',
          body: `A session fetched by id has no connections to follow, so a key-value store is simpler.\n\nAn order with its lines is a join of **known depth**. A relational database does it well, with foreign keys and tooling your team already runs. "We have relationships" is no reason to move it.` },
        { title: 'Logs and large files', kind: 'Wrong fit', drop: 'a3 a4', add: 'log obj b3 b4 url', code: 'good', focus: '5-7', state: 'clk:found pdf:found log:active obj:active b3:new b4:new url:hot rev:out ses:out ord:out imp:out wh:out kv:out sql:out b1:out b2:out b5:out a6:out',
          tags: [['pdf', 'node keeps the URL', { tone: 'good', dx: 60 }]],
          body: `Clicks arrive as an append-only stream, and nobody traverses single clicks. Keep them in a log and load only the connections you derive.\n\nLarge binaries bloat property storage. Put the file in object storage and keep its **URL** on the node.` },
        { title: 'The graph keeps the paths', kind: 'Prefer', code: 'good', focus: '1-2', state: 'g:found imp:found a6:hot url:hot rev:out ses:out clk:out ord:out wh:out kv:out log:out sql:out b1:out b2:out b3:out b5:out', run: 'imp g',
          body: `What stays is the question that needs it: which services break, at any depth, if Auth fails.\n\nThe graph holds ids, connections and the few properties used to filter while walking. Everything else is fetched by id from the store that owns it.` },
        { title: 'Splitting has a price', kind: 'Trade-off', code: 'good', state: 'g:active wh:active kv:active log:active obj:active sql:active',
          body: `Each extra store adds a pipeline, a lag and another access policy. With a small dataset and one team, a few aggregations inside the graph are cheaper than a second system.\n\nThe same logic runs the other way: if two fixed hops answer everything, stay in SQL.`,
          facts: { title: 'Match shape to store', rows: [['Totals over all rows', 'scan', 'warehouse'], ['One record by id', 'lookup', 'key-value'], ['Known, shallow join', 'fixed depth', 'relational'], ['Ordered appends', 'stream', 'event log'], ['Large files', 'binary', 'object store'], ['Unknown depth', 'path', 'graph', true]], note: 'Count the hops in your top ten queries before you choose.' } },
      ],
      quiz: { q: 'An order system joins customer, order and line item. Reports are slow. An engineer proposes a graph because "it is all relationships". Your best reply?', options: ['Agree, since three related entities already form a graph', 'Agree, but only if the graph also stores the invoice files', 'Decline, because graph databases cannot aggregate values', 'Decline, since depth is fixed and the slow part is scanning'], answer: 3, why: 'The joins have a known, shallow depth, and slow reports point to scans and aggregation. Graph databases can aggregate, but it is not what they are built to do fast.' },
      sources: [['Azure: when do I need a graph database?', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling'], ['Neo4j: worst practices, including BLOBs', 'https://neo4j.com/blog/cypher-and-gql/dark-side-neo4j-worst-practices/']],
    },
  ],
};
