import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'foundations', title: 'Foundations', lessons: [
    {
      slug: 'why-graphs', title: 'Why Graphs?',
      real: { name: 'The Panama Papers', text: `In 2016, journalists had 11.5 million leaked files from one offshore law firm. The stories were in the links: which person stands behind which company, and which middleman set it up. The ICIJ loaded those links into a graph database so that reporters could follow them.`,
        source: ['ICIJ: about the investigation', 'https://www.icij.org/investigations/panama-papers/pages/panama-papers-about-the-investigation/'] },
      code: {
        sql: { title: 'Who set up the companies?', tab: 'SQL', lang: 'sql', src: `
SELECT DISTINCT m.name
FROM officer o
JOIN officer_of oo ON oo.officer = o.id
JOIN set_up_by su ON su.company = oo.company
JOIN middleman m ON m.id = su.middleman
WHERE o.name = 'Officer 12'` },
        cypher: { title: 'Who set up the companies?', tab: 'Cypher', lang: 'cypher', src: `
MATCH (:Officer {name: 'Officer 12'})
      -[:OFFICER_OF]->(:Entity)
      <-[:INTERMEDIARY_OF]-(m)
RETURN DISTINCT m.name` },
      },
      scene: {
        officerOf: panel(-190, 0, 'officer_of', ['12 → Reef Ltd', '12 → Palm Ltd', '31 → Gull Ltd', '31 → Tern Ltd', '44 → Reef Ltd', '58 → Mako Ltd', '63 → Coral Ltd', '… and many more'], { w: 150 }),
        setUpBy: panel(40, 0, 'set_up_by', ['Reef → Law firm', 'Palm → Law firm', 'Gull → Law firm', 'Tern → Law firm', 'Mako → Law firm', 'Coral → Law firm', 'Dune → Agent B', '… and many more'], { w: 160 }),
        a: node(-230, 10, 'Officer 12'), b: node(-40, -100, 'Reef Ltd'), c: node(-40, 120, 'Palm Ltd'), d: node(160, 10, 'Law firm'), e: node(320, -90, 'Gull Ltd'),
        ab: edge('a', 'b', 'OFFICER_OF'), ac: edge('a', 'c', 'OFFICER_OF'), db: edge('d', 'b', 'INTERMEDIARY_OF'), dc: edge('d', 'c', 'INTERMEDIARY_OF'), de: edge('d', 'e', ''),
      },
      around: `
        d: Tern Ltd, Mako Ltd, Coral Ltd, Heron Ltd, Kelp Ltd, Opal Ltd, Sable Ltd
        a: 4 Hill Road
        b: <Officer 44, <Officer 47, PO Box 90
        c: <Officer 52, PO Box 90
        e: <Officer 31, <Officer 36, 8 Bay Street
        Tern Ltd: <Officer 31, <Officer 70
        Mako Ltd: <Officer 58, 8 Bay Street
        Coral Ltd: <Officer 63, Suite 200
        Heron Ltd: <Officer 63, <Officer 66
        Kelp Ltd: <Officer 71, Suite 200
        Opal Ltd: <Officer 75
        Sable Ltd: <Officer 77, <Officer 78
        Officer 44: Dune Ltd
        Dune Ltd: <Agent B, <Officer 81
        Agent B: Finch Ltd, Lark Ltd
        Officer 52: Wren Ltd
        Wren Ltd: <Agent C, <Officer 84`,
      steps: [
        { title: 'A reporter has one name', kind: 'Real case', add: 'officerOf setUpBy', code: 'sql', focus: '1-2',
          body: `A reporter finds one name in the leak, a company officer. Who set up the companies behind that name?\n\nIn tables, the answer is spread out: one lists who runs which company, another lists who set each company up. They are linked only by **matching values**.\n\nThe names here are made up. The structure is the one ICIJ published.`,
          state: 'officerOf:row0:row1' },
        { title: 'Each hop is a join', kind: 'Relational', code: 'sql', focus: '3-5', state: 'officerOf:row0:row1 setUpBy:row0:row1',
          tags: [['setUpBy', 'join, then join again', { dx: 60, dy: -34, tone: 'accent' }]],
          body: `From officer to company is one join. From company to middleman is another.\n\nTwo is fine. But a hidden owner often sits behind a company that owns a company. The reporter does not know how many layers there are, so nobody can say how many joins to write.`,
          note: ['Notice', 'Relational databases are not bad at relationships. They **recompute** them on every query.'] },
        { title: 'Store the links as links', kind: 'Graph', drop: 'officerOf setUpBy', add: 'a b c d e ab ac db dc de', code: 'cypher', focus: '1-3',
          body: `A graph database keeps each relationship as a stored record that points at both of its ends.\n\nThe large discs are our story: a person, two companies, and the law firm that connects them. The small ones are what surrounds it: other officers, shared addresses, more companies. The leak is this picture, many thousands of times larger.` },
        { title: 'Follow, do not match', kind: 'Graph', code: 'cypher', focus: '2-3', state: 'a:found b:active c:active d:active ab:hot ac:hot db:hot dc:hot e:out de:out', run: 'a b d',
          body: `Start at the officer, follow the links to both companies, then to the law firm. The work depends on how many links you touch, **not** on how many millions of records were leaked.\n\nEverything faded here is never read. It could be forty nodes or forty million.` },
        { title: 'One more hop finds the story', kind: 'Rule of thumb', code: 'cypher', state: 'a:active b:active c:active d:active e:found ab:hot db:hot de:hot', run: 'a b d e', near: 'd',
          body: `Go one link further and Gull Ltd appears, with seven more companies from the same law firm. None were in the first question.\n\nReach for a graph when the **path** is the answer. That also covers fraud rings, access rights, supply chains and outage impact.`,
          note: ['Rule of thumb', 'If your hardest queries have a variable number of joins, you have a graph problem.'],
          facts: { title: 'Graph-shaped questions', rows: [['Who is behind this company?', 'journalism', 'path'], ['What breaks if this fails?', 'ops', 'reach'], ['Which accounts share a device?', 'fraud', 'cluster'], ['Total sales by month?', 'BI', 'use SQL']] } },
      ],
      quiz: { q: 'Which workload gains the most from a graph database?', options: ['Summing revenue per region per month', 'Finding every service affected, at any depth, when one component fails', 'Fetching a user profile by its id', 'Appending clickstream events'], answer: 1, why: 'Impact analysis has a variable number of hops. The others are aggregation, key lookup and append, which columnar, key-value and log stores do better.' },
      sources: [['ICIJ: how the offshore data is modeled', 'https://offshoreleaks-data.icij.org/offshoreleaks/neo4j/guide/datashape.html'], ['Neo4j: graph database concepts', 'https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/'], ['Azure: when do I need a graph database?', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling']],
    },
    {
      slug: 'nodes-edges-properties', title: 'Nodes, Edges, Properties',
      real: { name: 'The October 2025 AWS outage', text: `In October 2025, a fault in DNS automation left the DynamoDB endpoint in us-east-1 with an empty record. New connections failed. The system that manages EC2 servers needed DynamoDB for its state checks, so new EC2 launches failed too. Load balancers and Lambda also had errors. AWS explained the outage one dependency at a time.`,
        source: ['AWS: summary of the DynamoDB disruption', 'https://aws.amazon.com/message/101925/'] },
      code: {
        build: { title: 'The dependency map', tab: 'Create', lang: 'cypher', src: `
CREATE (dm:Service {name: 'Droplet manager'})
CREATE (ddb:Service {name: 'DynamoDB', region: 'us-east-1'})
CREATE (ec2:Fleet {name: 'EC2 servers'})
CREATE (dns:DnsRecord {name: 'Endpoint DNS'})
CREATE (t:Team {name: 'DynamoDB team'})
CREATE (dm)-[:CALLS {purpose: 'state checks'}]->(ddb)
CREATE (dm)-[:MANAGES]->(ec2)
CREATE (ddb)-[:RESOLVED_BY]->(dns)
CREATE (t)-[:OWNS]->(ddb)` },
        twice: { title: 'Mirrored', tab: 'Two edges', lang: 'cypher', tone: 'bad', src: `
MATCH (dm:Service {name: 'Droplet manager'}),
      (ddb:Service {name: 'DynamoDB'})
CREATE (dm)-[:CALLS]->(ddb)
CREATE (ddb)-[:CALLED_BY]->(dm)` },
        once: { title: 'Both ways', tab: 'One edge', lang: 'cypher', tone: 'good', src: `
// What does the droplet manager call?
MATCH (:Service {name: 'Droplet manager'})-[:CALLS]->(x)
RETURN x.name;

// Who calls DynamoDB? Same edge, other end.
MATCH (:Service {name: 'DynamoDB'})<-[:CALLS]-(x)
RETURN x.name;` },
      },
      scene: {
        co: node(-250, 80, 'Droplet manager', { badge: 'Service' }), pay: node(10, -30, 'DynamoDB', { badge: 'Service' }),
        odb: node(20, 180, 'EC2 servers', { badge: 'Fleet' }), ldb: node(280, -140, 'Endpoint DNS', { badge: 'DnsRecord' }), team: node(-210, -160, 'DynamoDB team', { badge: 'Team' }),
        calls: edge('co', 'pay', 'CALLS'), w1: edge('co', 'odb', 'MANAGES'), w2: edge('pay', 'ldb', 'RESOLVED_BY'), owns: edge('team', 'pay', 'OWNS'),
        back: edge('pay', 'co', 'CALLED_BY', { bend: 62 }),
        pp: panel(230, 50, 'DynamoDB', ['name: DynamoDB', 'region: us-east-1'], { w: 150 }),
        ep: panel(-60, 85, 'CALLS', ['purpose: state checks'], { w: 172 }),
      },
      around: `
        pay: <Order API, <Cart API, <Session API, <Login API, <Audit writer, <Price feed, <Report job
        co: <Launch API, Launch queue
        Launch API: <Auto Scaling, <Web console
        odb: host-17, host-18, host-22
        ldb: <DNS enactor 1, <DNS enactor 2, <DNS enactor 3
        DNS enactor 1: <DNS planner
        DNS enactor 2: <DNS planner
        DNS enactor 3: <DNS planner
        Order API: <Checkout
        Cart API: <Checkout
        Session API: <Checkout
        Login API: <Web shop
        Report job: Sales report`,
      steps: [
        { title: 'Things become nodes', kind: 'Node', alone: true, add: 'co pay odb ldb team', code: 'build', focus: '1-5',
          body: `It is midnight and new EC2 servers will not start. The on-call engineer asks what the launch path depends on. Start with the things in the answer: services, servers, a DNS record, a team. Each one is a **node**.\n\nThe pill above a node is its **label**, the kind of thing it is. A query uses labels to say where to start, for example every \`Service\`.\n\nThis map is a simplified version of AWS's report.` },
        { title: 'Connections become edges', kind: 'Edge', alone: true, add: 'calls w1 w2 owns', code: 'build', focus: '6-9', state: 'calls:new w1:new w2:new owns:new',
          body: `An **edge** joins two nodes. Property graph products usually call it a **relationship**.\n\nEach edge has one **type**, such as \`CALLS\`, and a **direction**. Together they read as a sentence: the droplet manager, which looks after EC2's physical servers, calls DynamoDB. If you cannot read the edge aloud, its type is too vague.` },
        { title: 'Details become properties', kind: 'Property', alone: true, add: 'pp ep', code: 'build', focus: '2,6', state: 'pay:active calls:hot team:out ldb:out odb:out w1:out w2:out owns:out',
          body: `A **property** is a key and a value. Nodes can carry them, and so can edges.\n\nRegion describes DynamoDB, so it sits on the node. Purpose describes one call: the droplet manager needs DynamoDB for its state checks. On either node it would be wrong as soon as another service calls DynamoDB for another reason.`,
          note: ['Rule of thumb', 'Nouns become nodes, verbs become edges, adjectives become properties.'] },
        { title: 'Storing both directions', kind: 'Avoid', drop: 'pp ep', add: 'back', code: 'twice', focus: '3-4', state: 'back:hot calls:hot team:out ldb:out odb:out w1:out w2:out owns:out',
          tags: [['pay', 'two writes, one fact', { dx: 120, dy: 80, tone: 'bad' }]],
          body: `The next question comes from the other end: DynamoDB is down, so who calls it? A common first instinct is to add \`CALLED_BY\`.\n\nNow one fact lives in two edges. A deploy removes one and forgets the other. During the outage two reports disagree about who is affected.\n\nThe small services around it are made up. DynamoDB has many callers, and each would need the same double write.` },
        { title: 'One edge, read from either end', kind: 'Prefer', drop: 'back', code: 'once', focus: '2,6', state: 'pay:found calls:hot co:active team:out ldb:out odb:out w1:out w2:out owns:out', run: 'pay co', near: 'pay',
          body: `Store the edge once, in the direction the sentence reads. A query can follow it forwards or backwards, so the same edge finds the cause and the victims. Here DynamoDB has eight callers: the droplet manager and seven small ones.\n\nAdd a second edge only when it states a **different** fact. "Lambda calls DynamoDB" and "DynamoDB calls Lambda" would be two facts. "Calls" and "called by" are one.` },
        { title: 'Paths and degree', kind: 'Vocabulary', code: 'build', focus: '6,8', state: 'co:active pay:found ldb:active calls:hot w2:hot', run: 'co pay ldb', near: 'pay',
          tags: [['pay', 'degree 10', { tone: 'accent', dx: 0, dy: 74 }]],
          body: `A **path** is a chain of nodes and edges. Its **length** is the number of edges: from the droplet manager to the DNS record is two. Walking it is a **traversal**, and here it leads to the root cause.\n\nA node's **degree** is how many edges touch it. DynamoDB has ten here, and the path needed two of them. Watch this number in design reviews, because following every edge of a high-degree node costs more.`,
          facts: { title: 'The whole vocabulary', rows: [['Label', 'kind of node', 'Service'], ['Type', 'kind of edge', 'CALLS'], ['Property', 'key and value', 'region: us-east-1'], ['Path length', 'edges walked', '2'], ['Degree', 'edges at a node', '10', true]] } },
      ],
      quiz: { q: 'The droplet manager calls DynamoDB with a timeout of 800 ms. Other callers of DynamoDB use different timeouts. Where does the value belong?', options: ['On the DynamoDB node, as the service that is called', 'On the droplet manager node, as the service that sets it', 'On the CALLS edge between the two services', 'On a new Timeout label shared by all callers'], answer: 2, why: 'The value describes this one connection. On either node it would be ambiguous once a second caller or a second target exists.' },
      sources: [['Neo4j: graph database concepts', 'https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/']],
    },
    {
      slug: 'how-graphs-are-stored', title: 'How Graphs Are Stored',
      real: { name: 'Facebook TAO', text: `A Facebook page can pull hundreds of items from the social graph. MySQL with a memcache cache in front handled lists of edges badly: a query had to fetch the whole list, even for a few edges. Facebook built TAO, which stores each edge on the same shard as its start node. It serves a billion reads per second.`,
        source: ['USENIX ATC 2013: the TAO paper', 'https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf'] },
      code: {
        table: { title: 'Edges in a table', tab: 'Edge table', lang: 'sql', src: `
CREATE TABLE follows (
  src BIGINT NOT NULL,
  dst BIGINT NOT NULL,
  PRIMARY KEY (src, dst)
);
CREATE INDEX follows_by_dst ON follows (dst);

-- one hop out of Alice, who is person 1
SELECT dst FROM follows WHERE src = 1;` },
        hop: { title: 'Find once, then follow', tab: 'Graph query', lang: 'cypher', src: `
CREATE INDEX person_name FOR (p:Person) ON (p.name);

MATCH (p:Person {name: 'Alice'})  // index lookup
      -[:FOLLOWS]->{1,3}(x)       // follow edges
RETURN DISTINCT x.name` },
      },
      scene: {
        ix: panel(-240, -90, 'key on src', ['1 → rows 0, 1, 2', '2 → row 3', '3 → row 4', '4 → rows 5, 6', '5 → row 7', '… and many more'], { w: 150 }),
        tbl: panel(0, 10, 'follows', ['1 → 2', '1 → 3', '1 → 4', '2 → 5', '3 → 5', '4 → 2', '4 → 6', '5 → 7', '… and more'], { w: 110 }),
        svc: panel(240, 90, 'person', ['2  Bob', '3  Cathy', '4  David', '5  Erin', '6  Farah', '7  Goran', '… and many more'], { w: 130 }),
        i1: edge('ix', 'tbl', 'rows'), i2: edge('tbl', 'svc', 'ids'),
        co: node(-290, -110, 'Alice'), r1: node(-130, -20, 'follow 1'), r2: node(30, 70, 'follow 2'), r3: node(190, 160, 'follow 3'),
        pay: node(40, -130, 'Bob'), ord: node(200, -40, 'Cathy'), auth: node(320, 60, 'David'),
        n0: edge('co', 'r1', 'first'), n1: edge('r1', 'r2', 'next'), n2: edge('r2', 'r3', 'next'),
        t1: edge('r1', 'pay'), t2: edge('r2', 'ord'), t3: edge('r3', 'auth'),
        blk: panel(-190, -10, 'Alice block', ['labels, properties', '→ Bob', '→ Cathy', '→ David'], { w: 160 }),
        b1: edge('blk', 'pay'), b2: edge('blk', 'ord'), b3: edge('blk', 'auth'),
        tree: node(10, 160, 'Dense store', { badge: 'B+ tree' }), ov: edge('blk', 'tree', 'overflow', { dash: true }),
        start: node(-270, 0, 'Alice'),
        neo: panel(80, -160, 'Neo4j block format', ['edges kept in the node block', 'tree when a node is dense'], { w: 220 }),
        spa: panel(200, 0, 'Spanner Graph', ['edge rows interleaved', 'under the source node row'], { w: 210 }),
        nep: panel(80, 160, 'Neptune Database', ['every fact is a quad', 'range scan on sorted indexes'], { w: 220 }),
        s1: edge('start', 'neo', 'read block'), s2: edge('start', 'spa', 'read range'), s3: edge('start', 'nep', 'read index'),
      },
      around: `
        pay: Erin, Photo 12, Group 5
        ord: Erin, Photo 31, Event 8
        auth: Farah, Group 5, Post 77
        Erin: Goran, Photo 40
        Farah: Event 8
        tree: <Fan 101, <Fan 102, <Fan 103, <Fan 104, <Fan 105, <Fan 106, <Fan 107, Post 901, Post 902, Photo 903, Tour page
        Fan 103: Post 901
        Fan 105: Post 902
        Fan 106: Tour page`,
      steps: [
        { title: 'Edges as rows', kind: 'Edge table', add: 'ix tbl svc i1 i2', code: 'table', focus: '1-5', state: 'ix:row0 tbl:row0:row1:row2',
          body: `Alice opens the app. Her page must show whom she follows, and it must load in well under a second. In a relational design the edges are rows, and an index on \`src\` finds the ones that start at person 1.\n\nThis is a perfectly good way to store a graph. TAO itself keeps its data in MySQL. One hop is one index lookup plus the matching rows. The people here are made up.` },
        { title: 'The lookup repeats per node', kind: 'Edge table', code: 'table', focus: '8-9', state: 'ix:row1:row2 tbl:row3:row4 svc:row0:row1:row3 i1:hot i2:hot',
          tags: [['ix', 'back here for every hop', { tone: 'accent', dx: 10, dy: -34 }]],
          body: `The page also suggests people that Alice's contacts follow. For this second hop you go back to the index with Bob and Cathy, then again with whatever they return.\n\nAn index lookup grows slowly with table size, and hot pages sit in memory. The cost becomes visible when a query makes hundreds of thousands of them, and Alice waits for her page.` },
        { title: 'Nodes that point at their edges', kind: 'Index-free adjacency', drop: 'ix tbl svc', add: 'co r1 r2 r3 pay ord auth n0 n1 n2 t1 t2 t3', code: 'hop', focus: '4', run: 'co r1 r2 r3 auth', state: 'co:found r1:active r2:active r3:active n0:hot n1:hot n2:hot',
          body: `In **index-free adjacency**, a node holds direct references to its edges. A hop follows a reference and needs no global index.\n\nNeo4j's older record formats do this with linked lists on disk, called **relationship chains**. Reaching the third edge means reading the first two, and each read can land on a different page.` },
        { title: 'Keep neighbours in one block', kind: 'Locality', drop: 'co r1 r2 r3', add: 'blk pay ord auth b1 b2 b3', code: 'hop', focus: '4', state: 'blk:row1:row2:row3 b1:hot b2:hot b3:hot',
          body: `Following pointers is slow when they scatter across the disk. Neo4j's newer \`block\` format packs a node's labels, properties and a few relationships into one small block.\n\nOne page read can answer the hop. It is the default in Enterprise Edition and, since Neo4j 2026.11, for new Community databases, where the limit stays at about 34 billion nodes. Check which format an old database uses before you benchmark it.` },
        { title: 'Big nodes get a tree again', kind: 'Reality check', add: 'tree ov', code: 'hop', focus: '4', state: 'blk:active tree:found ov:hot b1:out b2:out b3:out pay:out ord:out auth:out', near: 'tree',
          body: `Now replace Alice with a celebrity. A node with very many edges cannot fit in a block. The small discs stand for a few of them. They overflow to a dense store, a **B+ tree** sorted by relationship type and direction.\n\nSo asking for one type stays selective. Asking for every edge of that node still reads every edge, whatever the engine. TAO has the same problem: past about 6,000 edges of one type, it does not cache the complete list.`,
          note: ['Adjacency is not magic', 'It removes the lookup. It does not remove the edges you asked to read.'] },
        { title: 'Three stores, one hop', kind: 'Rule of thumb', drop: 'blk pay ord auth tree', add: 'start neo spa nep s1 s2 s3', code: 'hop', focus: '1,3', state: 'start:found',
          body: `Products solve the hop differently, and index-based ones are real graph databases too. All of them use an index to find the **start** node, here Alice.\n\nIn a review, skip the word "native". Ask how many pages a hop reads, what happens at your celebrity, the highest-degree node, and what the reverse direction costs.`,
          facts: { title: 'What a hop reads', rows: [['Edge table + index', 'any SQL engine', 'lookup + rows'], ['Relationship chain', 'Neo4j record formats', 'linked records'], ['Block', 'Neo4j block format', 'one block or tree'], ['Interleaved rows', 'Spanner Graph', 'adjacent rows'], ['Quad index', 'Neptune Database', 'range scan']] } },
      ],
      quiz: { q: 'A vendor says index-free adjacency makes traversals constant time. Your social graph has a singer with two million followers. What do you test?', options: [`How fast the singer's node is found by name, with a warm cache`, 'Expanding the singer in both directions, with and without a type filter', 'Average hop time across randomly sampled nodes in the graph', 'Total database size on disk before and after a bulk import'], answer: 1, why: 'The cost of a hop follows the edges you read. An average over random nodes hides the singer, and a name lookup measures the start index, which every engine has.' },
      sources: [['Neo4j: store formats', 'https://neo4j.com/docs/operations-manual/current/database-internals/store-formats/'], ['Neptune: how statements are indexed', 'https://docs.aws.amazon.com/neptune/latest/userguide/feature-overview-storage-indexing.html'], ['Spanner Graph: schema best practices', 'https://cloud.google.com/spanner/docs/graph/best-practices-designing-schema']],
    },
    {
      slug: 'when-not-to-use-a-graph', title: 'When Not to Use a Graph',
      real: { name: 'Why Amazon built DynamoDB', text: `Amazon.com pushed a leading commercial database to its limits and could not keep the availability, scale and speed it needed. When the team looked at the work, about 70 percent of operations were key-value lookups that returned a single row. That led to DynamoDB. A graph database can be used beyond its purpose in the same way.`,
        source: ['Werner Vogels: purpose-built databases', 'https://www.allthingsdistributed.com/2018/06/purpose-built-databases-in-aws.html'] },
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
MATCH (:Service {name: 'Login'})
      <-[:DEPENDS_ON]-{1,6}(hit:Service)
RETURN DISTINCT hit.name;

// large files stay outside, the node keeps the pointer
MERGE (r:Receipt {id: 'r-9001'})
SET r.url = 's3://receipts/9001.pdf'` },
      },
      scene: {
        g: node(0, 0, 'Graph DB', { a: 88, b: 56, h: 42 }),
        rev: node(-140, -110, 'Monthly sales'), ses: node(140, -110, 'Session by id'), clk: node(-140, 105, 'Click log'), pdf: node(140, 105, 'Receipt PDFs'), ord: node(0, 135, 'Order + lines'), imp: node(0, -170, 'Login outage'),
        wh: node(-300, -190, 'Warehouse'), kv: node(300, -190, 'Key-value'), log: node(-300, 190, 'Event log'), obj: node(300, 190, 'Object store'), sql: node(0, 235, 'Relational'),
        a1: edge('rev', 'g'), a2: edge('ses', 'g'), a3: edge('clk', 'g'), a4: edge('pdf', 'g'), a5: edge('ord', 'g'), a6: edge('imp', 'g'),
        b1: edge('rev', 'wh'), b2: edge('ses', 'kv'), b3: edge('clk', 'log'), b4: edge('pdf', 'obj'), b5: edge('ord', 'sql'),
        url: edge('g', 'pdf', '', { dash: true }),
      },
      steps: [
        { title: 'Everything in the graph', kind: 'Avoid', add: 'g rev ses clk pdf ord imp a1 a2 a3 a4 a5 a6', code: 'bad', state: 'g:active',
          tags: [['g', 'one store for all six', { tone: 'bad', dx: 180, dy: 28 }]],
          body: `You run an online shop. The first graph project works, so the team moves the whole shop into it: sales reports, sessions, clicks, receipts, orders.\n\nSix workloads now share one memory cache and one write path. Only one of them needs to follow connections: what breaks if the login service fails? On a busy sale day, a sales report can slow down the page that takes the money.` },
        { title: 'Aggregation reads everything', kind: 'Wrong fit', drop: 'a1', add: 'wh b1', code: 'bad', focus: '1-2', state: 'rev:found wh:active b1:new ses:out clk:out pdf:out ord:out imp:out a2:out a3:out a4:out a5:out a6:out',
          body: `Sales per month has no path in it. The query visits every order to read two values, and pushes the pages your traversals need out of memory.\n\nA columnar warehouse reads just those two columns. Send scans, group-bys and dashboards there.` },
        { title: 'Lookups and fixed joins', kind: 'Wrong fit', drop: 'a2 a5', add: 'kv sql b2 b5', code: 'sql', focus: '4-8', state: 'ses:found ord:found kv:active sql:active b2:new b5:new rev:out wh:out b1:out clk:out pdf:out imp:out a3:out a4:out a6:out',
          body: `A session fetched by id has no connections to follow, so a key-value store is simpler. This is the shape Amazon found in about 70 percent of its operations.\n\nAn order with its lines is a join of **known depth**. A relational database does it well, with foreign keys and tooling your team already runs. "We have relationships" is no reason to move it.` },
        { title: 'Logs and large files', kind: 'Wrong fit', drop: 'a3 a4', add: 'log obj b3 b4 url', code: 'good', focus: '5-7', state: 'clk:found pdf:found log:active obj:active b3:new b4:new url:hot rev:out ses:out ord:out imp:out wh:out kv:out sql:out b1:out b2:out b5:out a6:out',
          tags: [['pdf', 'node keeps the URL', { tone: 'good', dx: 60 }]],
          body: `Clicks arrive as an append-only stream, and nobody traverses single clicks. Keep them in a log and load only the connections you derive.\n\nLarge binaries bloat property storage. Put the file in object storage and keep its **URL** on the node.` },
        { title: 'The graph keeps the paths', kind: 'Prefer', code: 'good', focus: '1-2', state: 'g:found imp:found a6:hot url:hot rev:out ses:out clk:out ord:out wh:out kv:out log:out sql:out b1:out b2:out b3:out b5:out', run: 'imp g',
          body: `What stays is the question that needs it. Login is down: which services break, at any depth, and which teams do you page?\n\nThe graph holds ids, connections and the few properties used to filter while walking. Everything else is fetched by id from the store that owns it.` },
        { title: 'Splitting has a price', kind: 'Trade-off', code: 'good', state: 'g:active wh:active kv:active log:active obj:active sql:active',
          body: `Each extra store adds a pipeline, a lag and another access policy. With a small dataset and one team, a few aggregations inside the graph are cheaper than a second system.\n\nThe same logic runs the other way: if two fixed hops answer everything, stay in SQL.`,
          facts: { title: 'Match shape to store', rows: [['Totals over all rows', 'scan', 'warehouse'], ['One record by id', 'lookup', 'key-value'], ['Known, shallow join', 'fixed depth', 'relational'], ['Ordered appends', 'stream', 'event log'], ['Large files', 'binary', 'object store'], ['Unknown depth', 'path', 'graph', true]], note: 'Count the hops in your top ten queries before you choose.' } },
      ],
      quiz: { q: 'An order system joins customer, order and line item. Reports are slow. An engineer proposes a graph because "it is all relationships". Your best reply?', options: ['Agree, since three related entities already form a graph', 'Agree, but only if the graph also stores the invoice files', 'Decline, because graph databases cannot aggregate values', 'Decline, since depth is fixed and the slow part is scanning'], answer: 3, why: 'The joins have a known, shallow depth, and slow reports point to scans and aggregation. Graph databases can aggregate, but it is not what they are built to do fast.' },
      sources: [['Azure: when do I need a graph database?', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling'], ['Neo4j: worst practices, including BLOBs', 'https://neo4j.com/blog/cypher-and-gql/dark-side-neo4j-worst-practices/']],
    },
  ],
};
