import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'cloud', title: 'Graphs in the Cloud', lessons: [
    {
      slug: 'choosing-a-managed-graph', title: 'Choosing a Managed Graph',
      real: { name: 'Wikidata outgrows its graph engine', text: `Wikidata's public query service ran on Blazegraph, an engine that no longer scaled with the data. In 2022 its team scored possible replacements against written criteria. Blazegraph itself scored 0 out of 5 for holding 25 billion facts. They chose QLever, and opened the new service to everyone in November 2026.`,
        source: ['Wikidata: scoring the alternatives', 'https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service/WDQS_backend_update/WDQS_backend_alternatives'] },
      scene: {
        nep: node(-250, -110, 'Neptune DB', { badge: 'AWS' }), ana: node(-250, 100, 'Analytics', { badge: 'AWS Neptune' }),
        spa: node(0, -110, 'Spanner Graph', { badge: 'Google Cloud' }), aura: node(0, 100, 'Neo4j Aura', { badge: 'multi-cloud' }),
        cos: node(250, -110, 'Cosmos Gremlin', { badge: 'Azure' }), fab: node(250, 100, 'Fabric graph', { badge: 'Microsoft' }),
        lake: node(-260, -20, 'OneLake tables'), etl: node(-90, 130, 'Nightly copy'), app: node(290, -20, 'Auditors'),
        l1: edge('lake', 'etl', 'export'), l2: edge('etl', 'aura', 'load'), l3: edge('lake', 'fab', 'model over'), l4: edge('aura', 'app', 'report'), l5: edge('fab', 'app', 'report'),
      },
      steps: [
        { title: 'Six services, three questions', kind: 'Concept', add: 'nep ana spa aura cos fab',
          body: `An auditor asks who can open the payroll data. Your team wants a managed graph for that access review. Six services come up, and their feature pages look alike.\n\nThe Wikidata team wrote down its needs first, then scored engines. Do the same with three questions: which **data model** they store, how they **scale**, and whether they serve live requests or analysis.` },
        { title: 'Model and query language', kind: 'Compare', state: 'nep:found ana:active spa:active aura:active cos:active fab:active',
          tags: [['nep', 'RDF too', { dy: -76, tone: 'accent' }], ['spa', 'GQL + SQL', { dy: -76 }], ['cos', 'Gremlin', { dy: -76 }], ['ana', 'openCypher', { dy: 88 }], ['aura', 'Cypher', { dy: 88 }], ['fab', 'GQL', { dy: 88 }]],
          body: `All six store a property graph: nodes and edges that carry key-value properties. Only Neptune Database also stores RDF, the W3C triple model, and queries it with SPARQL.\n\nWikidata is RDF, so this question alone would leave it one of the six. The language is also a hiring and migration decision. GQL is the ISO standard. Gremlin and openCypher are open source projects.`,
          note: ['Watch out', 'In Neptune, property graph data and RDF data can share a cluster, but one query cannot read both.'] },
        { title: 'How each one scales', kind: 'Compare', state: 'nep:active aura:active ana:active spa:found cos:found fab:found',
          tags: [['nep', 'one writer', { dy: -76, tone: 'quiet' }], ['aura', 'read copies', { dy: 88, tone: 'quiet' }], ['ana', 'in memory', { dy: 88, tone: 'quiet' }], ['spa', 'splits', { dy: -76, tone: 'accent' }], ['cos', 'partitions', { dy: -76, tone: 'accent' }], ['fab', 'shards', { dy: 88, tone: 'accent' }]],
          body: `Neptune Database and Aura keep the whole graph behind a writer and add **read copies**. A hop stays local, and writes are bound by one machine.\n\nSpanner, Cosmos DB and Fabric spread data over many machines. They hold more, and a hop may cross the network.\n\nWikidata's old engine failed on size. Ask how big your graph will be in five years.` },
        { title: 'Live requests or analysis', kind: 'Compare', state: 'nep:active spa:active aura:active cos:active ana:out fab:out',
          tags: [['ana', 'whole-graph work', { dy: 88, tone: 'quiet' }], ['fab', 'read only', { dy: 88, tone: 'quiet' }]],
          body: `An access check inside an API call needs small, frequent reads and writes. Neptune Analytics and Fabric graph target queries that sweep large parts of a graph.\n\nFabric graph has no \`INSERT\`, \`UPDATE\` or \`DELETE\` in GQL. Data arrives from OneLake tables.`,
          facts: { title: 'Availability, from vendor docs', rows: [['Neptune Database', '3-zone storage', 'up to 15 replicas', true], ['Neptune Analytics', 'optional standby', 'other zone'], ['Aura Free, Pro', 'one zone', 'not HA'], ['Aura Business Critical', 'regional', 'HA', true]] } },
        { title: 'Vectors next to edges', kind: 'GenAI', state: 'ana:found spa:found aura:found nep:out cos:out fab:out',
          tags: [['ana', 'one index per graph', { dy: 88, tone: 'accent' }], ['spa', 'KNN and ANN', { dy: -76, tone: 'accent' }], ['aura', 'vector index', { dy: 88, tone: 'accent' }]],
          body: `GraphRAG often finds a start node by similarity, then follows edges. One engine for both saves a round trip and a sync job.\n\nNeptune Analytics, Spanner Graph and Neo4j do this. Neptune's vector index belongs to Analytics, must be created with the graph, and is not updated atomically with it. If a query fails midway, embeddings it already wrote stay, so make vector updates safe to retry.`,
          note: ['Trade-off', 'Your existing vector store can stay. Keep node ids in its metadata and join in the application.'] },
        { title: 'Picked on a feature list', kind: 'Avoid', drop: 'nep ana spa cos', add: 'lake etl l1 l2 app l4', move: { aura: [120, 90], fab: [20, -130] }, state: 'etl:active l1:hot l2:hot fab:out', run: 'lake etl aura app',
          tags: [['etl', 'one more thing to break', { dy: 88, tone: 'bad' }]],
          body: `The team picks the engine with the richest language. But the access data already sits in OneLake, and the auditors want one report a week.\n\nNow there is a copy job, a second permission model, and a graph that is a day old. If the copy fails on Sunday, Monday's audit report is wrong.` },
        { title: 'Start where the data lives', kind: 'Prefer', drop: 'etl aura', add: 'l3 l5', state: 'lake:active fab:found app:active l3:hot l5:hot', run: 'lake fab app',
          tags: [['fab', 'fits this job', { dy: -76, tone: 'good' }]],
          body: `Pick by workload and data gravity first, then check language and features. For this report, Fabric graph builds from the tables the team already governs.\n\nChange one fact and the answer changes: a live access check on every request rules Fabric graph out.`,
          note: ['Rule of thumb', 'List your two hardest requirements. If a service fails either one, its other features do not matter.'] },
      ],
      quiz: { q: 'A bank needs live fraud checks in milliseconds, and must also publish the same reference data to regulators as RDF. All workloads run on AWS. Which first choice is easiest to defend?', options: ['Neptune Analytics, because it runs algorithms and vector search in memory', 'Fabric graph, because GQL is an ISO standard and needs no copy jobs', 'Neptune Database, accepting that each model has its own data and queries', 'Cosmos DB for Gremlin, because partitions give it unlimited write scale'], answer: 2, why: 'Neptune Database serves live traffic and supports both models. The cost is real: a query cannot cross between property graph and RDF data, so you still need a sync between the two.' },
      sources: [['Wikidata: the move to QLever', 'https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service/WDQS_backend_update'], ['AWS: Amazon Neptune FAQs', 'https://aws.amazon.com/neptune/faqs/'], ['Microsoft: graph in Fabric overview', 'https://learn.microsoft.com/en-us/fabric/graph/overview'], ['Neo4j: AuraDB quotas and tiers', 'https://neo4j.com/docs/aura/quotas-and-limits/']],
    },
    {
      slug: 'neptune', title: 'Amazon Neptune',
      real: { name: 'Wiz and its Security Graph', text: `Security tools kept vulnerabilities, network exposure and identities in separate places. That made it hard to see which weak machine was a real danger. Wiz scans customers' clouds and puts all of it in one graph on Amazon Neptune, which now stores hundreds of billions of relationships.`,
        source: ['AWS case study: Wiz on Neptune', 'https://aws.amazon.com/solutions/case-studies/wiz-neptune'] },
      code: {
        ends: { title: 'Connect', tab: 'Endpoints', lang: 'python', src: `
# cluster endpoint: always the current writer
writer = GraphDatabase.driver(
    f"bolt://{CLUSTER_ENDPOINT}:8182", encrypted=True)

# reader endpoint: any replica, may lag
reader = GraphDatabase.driver(
    f"bolt://{READER_ENDPOINT}:8182", encrypted=True)` },
        load: { title: 'Load', tab: 'Loader', lang: 'python', src: `
client.start_loader_job(
  source='s3://graph-load/nodes/',
  format='opencypher',
  userProvidedEdgeIds=True,
  iamRoleArn=LOADER_ROLE,
  s3BucketRegion='eu-west-1',
  failOnError=False,
  parallelism='OVERSUBSCRIBE',
)` },
        bad: { title: 'Query', tab: 'Before', lang: 'cypher', tone: 'bad', src: `
MATCH (v:VM {name: 'vm-42'})--(k)
WHERE k.kind = 'key'
RETURN k.name` },
        good: { title: 'Query', tab: 'After', lang: 'cypher', tone: 'good', src: `
MATCH (v:VM {\`~id\`: $vmId})
      -[:HOLDS]->(k:SshKey)
WHERE k.name IS NOT NULL
RETURN k.name` },
      },
      scene: {
        app: node(-290, -20, 'Scanner'), w: node(-80, -130, 'Writer'), r1: node(-80, 20, 'Reader 1'), r2: node(-80, 160, 'Reader 2'), vol: node(160, 0, 'Cluster volume', { badge: '3 zones' }),
        s3: node(-290, -170, 'S3 files'), ana: node(300, 150, 'Analytics', { badge: 'in memory' }),
        aw: edge('app', 'w', 'write'), a1: edge('app', 'r1', 'read'), a2: edge('app', 'r2', 'read'), wv: edge('w', 'vol', 'log'), v1: edge('vol', 'r1', '', { dash: true }), v2: edge('vol', 'r2', '', { dash: true }), sw: edge('s3', 'w', 'load'), va: edge('vol', 'ana', 'copy'),
        pay: node(-60, 0, 'vm-42'), db: node(190, -90, 'admin ssh key'), q: node(190, 90, 'ticket'), team: node(-280, -90, 'web team'), dep: node(-280, 90, 'Log4j flaw'), host: node(-60, 170, 'public subnet'),
        e1: edge('pay', 'db', 'HOLDS'), e2: edge('q', 'pay', 'ABOUT'), e3: edge('team', 'pay', 'OWNS'), e4: edge('dep', 'pay', 'AFFECTS'), e5: edge('pay', 'host', 'IN'),
      },
      around: `
        pay: disk-7, port 443, port 22, <web-app, image v3, <backup job, <firewall rule, <scan 118
        host: <vm-43, <vm-44, <load balancer
        dep: vm-43, vm-51, web-app
        team: vm-44, web-app
        db: <vm-07, admin role
        q: engineer 5
        load balancer: port 443
        image v3: <vm-51
        backup job: storage bucket
        admin role: storage bucket
        vm-07: private subnet`,
      steps: [
        { title: 'One writer, shared storage', kind: 'Architecture', add: 'app w r1 r2 vol aw a1 a2 wv v1 v2', code: 'ends', focus: '1-3', state: 'w:found vol:active aw:hot wv:hot', run: 'app w vol',
          body: `Which unpatched machine is open to the internet and holds a powerful key? A scanner writes what it finds, and a security team asks. This is an example setup, not Wiz's own.\n\nA Neptune Database cluster has one writer and up to 15 readers. They all use the same storage volume, which keeps copies in three zones. Adding a reader copies no data. It adds memory and CPU for queries.`,
          note: ['Consequence', 'Reads scale out. Writes scale up, by choosing a larger writer.'] },
        { title: 'Reading your own write', kind: 'Avoid', code: 'ends', focus: '5-7', state: 'app:active r1:active aw:hot a1:hot', run: 'app w vol r1',
          tags: [['r1', 'may be behind', { dy: 85, tone: 'bad' }]],
          body: `Someone closes an open port. The scanner records that on the writer, then checks the machine on a reader. Readers lag, usually by tens of milliseconds, so the check can still say "open" and page a person for nothing.\n\nEach reader still sees a consistent snapshot. It may just be an older one.`,
          note: ['Fix', 'Send reads that must see a recent write to the **cluster endpoint**, which points at the writer.'] },
        { title: 'The writer fails', kind: 'Failure', code: 'ends', focus: '1-3', state: 'w:out aw:out wv:out r1:found vol:active a1:hot', 
          tags: [['r1', 'promoted', { dy: 85, tone: 'accent' }]],
          body: `A reader is promoted to writer. AWS quotes about 30 seconds in its FAQ and up to 120 in its user guide. With no reader, Neptune must build a new instance, which can take up to 15 minutes.\n\nOpen connections may keep pointing at the old writer. Close and recreate the driver after a failover.`,
          note: ['Rule of thumb', 'Give every instance the same size. A small reader can fall behind and restart in a loop.'] },
        { title: 'Bulk load from S3', kind: 'Loading', add: 's3 sw', drop: 'r2', code: 'load', focus: '2-4,7-8', state: 's3:active w:found sw:hot wv:hot', run: 's3 w vol',
          body: `A new customer's first scan is millions of rows. For that first load, use the bulk loader. It reads CSV from S3, nodes first and then edges when both sit under one prefix.\n\nGive every edge an explicit id. Without one, the loader cannot detect duplicate edges or resume after a corrected edge file.`,
          note: ['Trade-off', '`failOnError=False` skips bad rows and carries on. Read the error report or the graph has holes, and a risky path goes unseen.'] },
        { title: 'A query that says too little', near: 'pay', kind: 'Avoid', drop: 'app w r1 vol s3', add: 'pay db q team dep host e1 e2 e3 e4 e5', code: 'bad', focus: '1-2', state: 'pay:active db:active q:active team:active dep:active host:active e1:hot e2:hot e3:hot e4:hot e5:hot',
          tags: [['pay', 'reads all 13 edges', { dx: 10, dy: -66, tone: 'bad' }]],
          body: `Which key does this machine hold? The query gives no edge type, no direction, and no label on the far end. Neptune has to expand all 13 edges around \`vm-42\`, then throw most of them away.\n\nWriting the name into the query text also defeats Neptune's plan cache, which by default keeps plans for fast **parameterized** queries.` },
        { title: 'Say what you know', kind: 'Prefer', code: 'good', focus: '1-3', state: 'pay:found db:found e1:hot q:out team:out dep:out host:out e2:out e3:out e4:out e5:out', run: 'pay db',
          tags: [['pay', 'found by ~id', { dx: 0, dy: -66, tone: 'good' }]],
          body: `Name the edge type, its direction and the target label. Start from \`~id\`, Neptune's built-in unique id. A plain \`id\` property has no uniqueness rule. The other 12 edges are skipped.\n\nIf a property always exists, say so with \`IS NOT NULL\`. A bare property read behaves like an optional join.` },
        { title: 'Database or Analytics', kind: 'Decision', drop: 'pay db q team dep host', add: 'app w r1 vol ana aw a1 wv v1 va', code: 'ends', focus: '1', state: 'vol:active ana:found va:hot', run: 'vol ana',
          body: `Neptune Analytics is a separate engine that holds the graph in memory. Use it for algorithms, exploration and vector search, all in openCypher.\n\nLoad it from the Database, a snapshot or S3. Vectors come only from S3 or upserts. That is a second copy, so decide how old it may be. For short jobs or one graph per agent, Graph Sessions stop when idle.`,
          facts: { title: 'Which engine', rows: [['Access check in an API', 'Database', 'many small reads', true], ['Find communities', 'Analytics', 'whole graph'], ['Vector plus hops', 'Analytics', 'one query'], ['RDF and SPARQL', 'Database', 'only option']] } },
      ],
      quiz: { q: 'After a permission is revoked, a security check sometimes still passes for a moment. The check runs on the reader endpoint. What do you change first?', options: ['Send this one check to the cluster endpoint, so it runs on the writer', 'Add more readers so that each of them has less replication work', 'Move the permission graph to Neptune Analytics for faster queries', 'Raise the query timeout so that the reader has time to catch up'], answer: 0, why: 'Readers can lag behind the writer. Only a read on the writer is sure to see the latest commit. Keep other traffic on readers so the writer is not overloaded.' },
      sources: [['Wiz: cloud security as a graph in Neptune', 'https://aws.amazon.com/blogs/database/the-world-is-a-graph-how-wiz-reimagines-cloud-security-using-a-graph-in-amazon-neptune'], ['AWS: transaction isolation in Neptune', 'https://docs.aws.amazon.com/neptune/latest/userguide/transactions-neptune.html'], ['AWS: openCypher best practices', 'https://docs.aws.amazon.com/neptune/latest/userguide/best-practices-opencypher.html'], ['AWS: Neptune fault tolerance', 'https://docs.aws.amazon.com/neptune/latest/userguide/backup-restore-overview-fault-tolerance.html'], ['AWS: Neptune Analytics vector index', 'https://docs.aws.amazon.com/neptune-analytics/latest/userguide/vector-index.html'], ['AWS: Neptune loader request parameters', 'https://docs.aws.amazon.com/neptune/latest/userguide/load-api-reference-load.html']],
    },
    {
      slug: 'spanner-graph', title: 'Spanner Graph',
      real: { name: 'Google Ads and the fraud rings', text: `Fraud rings run many ad accounts that look harmless alone but share payment methods and domains. Google's batch jobs took an hour or more to trace those links, too slow to stop a live campaign. The Ads team defined a graph over its existing Spanner tables, and the same searches now take under a second.`,
        source: ['Google Cloud: how Spanner Graph detects ads fraud', 'https://cloud.google.com/blog/products/databases/how-spanner-graph-detects-google-ads-fraud-and-abuse'] },
      code: {
        graph: { title: 'Schema', tab: 'Graph', lang: 'sql', src: `
CREATE PROPERTY GRAPH AdsGraph
  NODE TABLES (Account, Card)
  EDGE TABLES (
    PaysWith
      SOURCE KEY (id) REFERENCES Account (id)
      DESTINATION KEY (card_id)
        REFERENCES Card (id)
      LABEL PAYS_WITH
  );` },
        gql: { title: 'Query', tab: 'GQL', lang: 'cypher', src: `
GRAPH AdsGraph
MATCH (a:Account {id: 7})-[:PAYS_WITH]->(c:Card)
RETURN c.id` },
        bad: { title: 'Edges', tab: 'Before', lang: 'sql', tone: 'bad', src: `
CREATE TABLE PaysWith (
  edge_id STRING(36) NOT NULL,
  id INT64 NOT NULL,
  card_id INT64 NOT NULL,
) PRIMARY KEY (edge_id);` },
        good: { title: 'Edges', tab: 'After', lang: 'sql', tone: 'good', src: `
CREATE TABLE PaysWith (
  id INT64 NOT NULL,
  card_id INT64 NOT NULL,
  added_at TIMESTAMP,
  CONSTRAINT FK_Card FOREIGN KEY (card_id)
    REFERENCES Card (id)
) PRIMARY KEY (id, card_id),
  INTERLEAVE IN PARENT Account ON DELETE CASCADE;` },
        idx: { title: 'Reverse', tab: 'Index', lang: 'sql', src: `
CREATE INDEX AccountsByCard
ON PaysWith (card_id)
STORING (added_at),
INTERLEAVE IN Card;` },
      },
      scene: {
        tw: panel(-270, -160, 'Account', ['7  Reef Shoes', '8  Palm Bags', '9  Dune Rugs', '12  Kite Toys', '… and many more'], { w: 130 }), tc: panel(-270, 15, 'PaysWith', ['7 → c1', '7 → c2', '8 → c2', '9 → c2', '12 → c1', '… and many more'], { w: 130 }), ts: panel(-270, 175, 'Card', ['c1  Card A', 'c2  Card B', 'c3  Card C', '… and many more'], { w: 130 }),
        g7: node(0, -110, 'Reef Shoes'), g8: node(0, 90, 'Palm Bags'), k1: node(230, -110, 'Card A'), k2: node(230, 90, 'Card B'),
        c1: edge('g7', 'k1', 'PAYS_WITH'), c2: edge('g7', 'k2', 'PAYS_WITH', { at: .4 }), c3: edge('g8', 'k2', 'PAYS_WITH'),
        sa: slab(-180, -70, 'Split A', { a: 270, b: 150 }), sb: slab(180, -70, 'Split B', { a: 270, b: 150 }), sc: slab(0, 120, 'Split C', { a: 270, b: 150 }),
        w7: node(-258, -108, 'Account 7'), x1: node(180, -80, '7 → c1'), x2: node(50, 125, '7 → c2'), s2: node(-60, 75, 'Card c2'), 
        h1: edge('w7', 'x1', 'hop'), h2: edge('w7', 'x2', 'hop', { at: .55 }), 
        i1: node(50, 125, 'c2 ← 7'),
      },
      around: `
        k1: <Kite Toys, <Fern Lamps
        k2: <Dune Rugs, <Moss Tea, <Kite Toys
        g8: Card C
        Kite Toys: Card D
        Fern Lamps: Card E
        Dune Rugs: Card C, Card F
        Moss Tea: Card G
        Card C: <Opal Rings
        Card D: <Pine Desks
        Card E: <Pine Desks, <Wren Books
        Card F: <Lark Bikes
        Card G: <Lark Bikes, <Cove Boats
        Opal Rings: Card H`,
      steps: [
        { title: 'The graph is a view of tables', kind: 'Concept', add: 'tw tc ts g7 g8 k1 k2 c1 c2 c3', code: 'graph', focus: '1-4', state: 'tc:row0:row1:row2 c1:hot c2:hot c3:hot',
          body: `An ad account is flagged for fraud. Which cards does it pay with, and who else uses them? The accounts here are made up.\n\nSpanner Graph maps tables to a property graph. A row in \`Account\` is a node. A row in \`PaysWith\` is an edge, because its two keys name both ends.\n\nThere is no copy to keep in sync. SQL and graph queries read the same rows.` },
        { title: 'Ask in GQL', kind: 'Query', code: 'gql', focus: '2', state: 'tw:row0 tc:row0:row1 g7:found k1:active k2:active c1:hot c2:hot g8:out c3:out', run: 'g7 k1',
          body: `GQL is the ISO graph query language. The pattern reads like the picture: start at account 7, follow \`PAYS_WITH\`, stop at the cards.\n\nUnderneath, each hop is still a lookup in the edge table. So the **physical layout** of that table decides the speed.` },
        { title: 'Edges stored far from nodes', kind: 'Avoid', drop: 'tw tc ts g7 g8 k1 k2', add: 'sa sb sc w7 x1 x2 h1 h2', code: 'bad', focus: '2,5', state: 'w7:found x1:active x2:active h1:hot h2:hot', run: 'w7 x1',
          tags: [['x2', 'another server', { dx: 90, dy: -56, tone: 'bad' }]],
          body: `Spanner shards tables into **splits** by primary key. Here each edge has a random id as its key, so the edges of account 7 land anywhere.\n\nOne hop with two edges touches three splits. A ring with hundreds of cards touches many more, while its ads keep running.` },
        { title: 'Interleave edges with the node', kind: 'Prefer', move: { x1: [-174, -67], x2: [-93, -30] }, drop: 'h1 h2', code: 'good', focus: '7-8', state: 'w7:found x1:found x2:found', run: 'w7 x1 x2',
          tags: [['w7', 'one split, one read', { dy: -60, tone: 'good' }]],
          body: `Start the edge key with the source node's key, and add \`INTERLEAVE IN PARENT\`. Edge rows are then stored right after their node.\n\nA forward hop becomes a short scan. The foreign key can also spare Spanner a scan of the target table.` },
        { title: 'Now ask it backwards', kind: 'Reverse edges', add: 's2 i1', code: 'idx', focus: '1-4', state: 's2:found i1:found w7:out x1:out x2:out sc:active', run: 's2 i1',
          tags: [['i1', 'interleaved index', { dx: 90, dy: -56, tone: 'good' }]],
          body: `"Who else pays with \`c2\`?" is the question that exposes the ring. It follows edges in reverse. Edges are stored with accounts, so without help this scans.\n\nAdd a secondary index on the target key, interleaved in \`Card\`. Store the edge properties you filter on. Each write now updates two places.`,
          note: ['Rule of thumb', 'Google advises optimizing the reverse direction unless your queries only go forward.'] },
        { title: 'What the keys cost you', kind: 'Trade-off', code: 'good', focus: '5-6', state: 'w7:active x1:active x2:active s2:active i1:active',
          body: `Enforced foreign keys stop **dangling edges**, meaning edges whose node is gone. They also make edge writes dearer, which hurts at hub nodes such as a widely shared card.\n\nAn informational key (\`NOT ENFORCED\`) is cheaper but guarantees nothing. Then your pipeline must do the checking.`,
          note: ['Whole-graph work', 'Spanner also has built-in graph algorithms, generally available since December 2026. They run on separate, on-demand compute, so live traffic barely notices.'],
          facts: { title: 'Two ways to define the schema', rows: [['Schematized', 'table per type', 'typed, enforced', true], ['Schemaless', 'one node, one edge table', 'flexible JSON'], ['Paths over many types', 'schemaless', 'fewer scans'], ['Stable domain', 'schematized', 'safer']] } },
      ],
      quiz: { q: 'A fraud page asks "which accounts pay with this card?" and is slow. Forward queries from an account are fast. What is the likely fix?', options: ['Drop the foreign key on the card so that the engine has less to check', 'Create an index on the card key and interleave it in the Card table', 'Give each edge a random id so that reads spread over all of the splits', 'Rewrite the GQL query as SQL, which uses a different storage layout'], answer: 1, why: 'Edges are stored with their source. The reverse direction needs its own index, placed next to the target node. SQL reads the same tables, so it would be just as slow.' },
      sources: [['Google Cloud: Spanner Graph schema best practices', 'https://cloud.google.com/spanner/docs/graph/best-practices-designing-schema'], ['Google Cloud: Spanner Graph overview', 'https://cloud.google.com/spanner/docs/graph/overview'], ['Google Cloud: Spanner Graph algorithms', 'https://docs.cloud.google.com/spanner/docs/graph/graph-algorithms-overview']],
    },
    {
      slug: 'graph-on-azure-and-fabric', title: 'Graph on Azure and Fabric',
      real: { name: 'Cash App: access after the job ended', text: `In April 2022, Block told the US regulator that a former employee had downloaded Cash App Investing reports. The person once needed them for work, but took them after leaving. Block had to contact 8.2 million current and former customers. Finding rights that should be gone is the job of an access review.`,
        source: ['CBS News, quoting the filing by Block', 'https://www.cbsnews.com/news/cash-app-hack-data-breach-potentially-affecting-millions-of-users'] },
      code: {
        gql: { title: 'Who still has access?', tab: 'GQL', lang: 'cypher', src: `
MATCH (u:User)-[:MEMBER_OF]->(g:EntraGroup)
      -[:CAN_READ]->(d:Dataset)
WHERE d.name = 'customer-reports'
RETURN u.name, g.name` },
        gone: { title: 'Revocation as a row', tab: 'Tombstone', lang: 'cypher', src: `
MATCH (u:User)-[m:MEMBER_OF]->(g:EntraGroup)
OPTIONAL MATCH (u)-[r:LEFT_GROUP]->(g)
LET person = u.name, team = g.name
RETURN person, team,
       max(m.at) AS joined_at, max(r.at) AS left_at
GROUP BY person, team` },
      },
      scene: {
        app: node(-270, -120, 'Live app'), cos: node(0, -120, 'Cosmos Gremlin', { badge: 'serving' }), 
        lake: node(-270, 80, 'OneLake', { badge: 'tables' }), fab: node(0, 80, 'Fabric graph', { badge: 'analysis' }), an: node(270, 10, 'Analyst'), ag: node(270, 150, 'Data Agent', { badge: 'preview' }),
        ac: edge('app', 'cos', 'traverse'), lf: edge('lake', 'fab', 'ingest'), fa: edge('fab', 'an', 'GQL'), fg: edge('fab', 'ag', 'NL to GQL'),
        tab: panel(-240, 60, 'report_readers', ['Analyst 14', 'Analyst 27', 'Analyst 33', 'Analyst 41', 'Analyst 52', '… and many more'], { w: 150 }),
        ana: node(-20, -90, 'Analyst 14'), ben: node(-20, 60, 'Analyst 27'), caz: node(-20, 190, 'Analyst 33'), pay: node(250, 60, 'report readers'),
        m1: edge('ana', 'pay', 'MEMBER_OF'), m2: edge('ben', 'pay', 'MEMBER_OF'), m3: edge('caz', 'pay', 'MEMBER_OF'), left: edge('ben', 'pay', 'LEFT_GROUP', { bend: 44, at: .3 }),
        ont: node(0, -130, 'Ontology', { badge: 'preview' }), sem: node(-270, -130, 'Power BI model'), so: edge('sem', 'ont', 'generate'), ol: edge('ont', 'lake', 'binds to', { dash: true }), of: edge('ont', 'fab', 'may run on', { dash: true }),
      },
      around: `
        pay: <Analyst 41, <Analyst 52, <Analyst 60, customer-reports, trade-summaries
        ana: finance staff
        ben: contractors
        caz: finance staff
        finance staff: <Analyst 41, <Manager 3, ledger-export
        contractors: <Analyst 71, wiki-pages
        Analyst 52: risk team
        risk team: <Manager 8, risk-scores
        Analyst 60: risk team
        Manager 3: payroll admins
        payroll admins: payroll-table, <Manager 5
        Analyst 71: test group`,
      steps: [
        { title: 'Two products, two jobs', kind: 'Concept', add: 'app cos lake fab an ac lf fa', code: 'gql', focus: '1-2', state: 'cos:active fab:active',
          body: `An auditor asks who can still open the customer reports. You run on Azure, so you look at Microsoft's two managed property graphs. **Cosmos DB for Apache Gremlin** serves small traversals inside an app. **Graph in Microsoft Fabric**, generally available since June 2026, analyzes data that already sits in OneLake, Fabric's shared storage.\n\nThey share no query language and no storage.` },
        { title: 'What Microsoft now recommends', kind: 'Status', code: 'gql', focus: '1-2', state: 'cos:out app:out ac:out fab:found lake:active lf:hot',
          tags: [['fab', 'analytical graphs', { dy: 88, tone: 'accent' }]],
          body: `The Gremlin docs now open with two pointers. For high-scale apps, consider Cosmos DB for **NoSQL**. For an analytical graph, or to migrate a Gremlin app, consider **Fabric**.\n\nAs of December 2026 we found no published retirement date. Still, treat Gremlin as a service to justify, and ask Microsoft about its roadmap.`,
          note: ['Mind the gap', 'Fabric graph cannot be written through GQL. An app that updates its graph on each request has no drop-in target there.'] },
        { title: 'How Fabric builds a graph', kind: 'Fabric', drop: 'app cos', add: 'ag fg', code: 'gql', focus: '1-4', state: 'lake:active fab:found lf:hot fa:hot fg:hot', run: 'lake fab an',
          body: `You map tables to node and edge types. Saving the model loads the rows into a read-optimized graph. People query it with GQL, and a Data Agent can turn questions into GQL.\n\nChanging the model reloads the whole graph in most cases. Microsoft says large graphs can take hours. Responses over 64 MB are cut, with a warning and no way to page on.` },
        { title: 'The revoked user who stays', kind: 'Avoid', drop: 'lake fab an ag', add: 'tab ana ben caz pay m1 m2 m3', code: 'gql', focus: '1-2', state: 'tab:row1 ben:active m2:hot pay:active', run: 'ben pay',
          tags: [['tab', '27: row deleted', { dy: -34, tone: 'quiet' }], ['pay', 'edge remains', { dy: -62, tone: 'bad' }]],
          body: `Analyst 27 leaves the company, and the row is deleted. (Example names.) Incremental updates in Fabric graph are **additive only**: they ignore changed and deleted rows.\n\nThe graph still shows Analyst 27 with access to customer reports. That is a wrong answer with no error. The auditor cannot tell this stale edge from access that was really left open.` },
        { title: 'Record the removal as a fact', kind: 'Prefer', add: 'left', code: 'gone', focus: '2,5', state: 'ben:out m2:out left:hot ana:active caz:active pay:active',
          tags: [['pay', 'left_at is set', { dy: -62, tone: 'good' }]],
          body: `Append a \`LEFT_GROUP\` row and never delete. Additions do flow through, and the query returns both times. Or reload the full graph on a schedule you have tested.\n\nEither way, keep live access decisions in the system that owns them.` },
        { title: 'Meaning above the tables', kind: 'Ontology', drop: 'tab ana ben caz pay', add: 'sem ont lake fab an ag so ol of lf fa fg', code: 'gql', focus: '1', state: 'ont:found so:hot ol:hot of:hot',
          body: `Fabric IQ adds an **ontology** item, in preview. It names business entities, relations and rules, then binds them to existing sources. It can start from a Power BI semantic model.\n\nThe ontology holds definitions and bindings. Graph is an optional engine beneath it, for multi-hop questions.`,
          note: ['Before you commit', 'Preview terms apply. The earlier ontology experience retires on March 31, 2027, so check which one a tutorial uses.'] },
      ],
      quiz: { q: 'You run a Gremlin app on Cosmos DB that adds edges on every user click and reads them back at once. Someone proposes moving it to Fabric graph. What is your main objection?', options: ['Fabric graph uses GQL, so every one of the queries would need to be rewritten', 'Fabric graph is available in fewer regions than Cosmos DB for the same data', 'Fabric graph shares its capacity with the other workloads in the workspace', 'Fabric graph takes no writes in GQL, so clicks must pass through OneLake first'], answer: 3, why: 'Rewriting queries is work you can plan. The missing write path breaks the app itself. For this workload, look at another serving database, and use Fabric for analysis of the same events.' },
      sources: [['Microsoft: Azure Cosmos DB for Apache Gremlin', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/introduction'], ['Microsoft: graph in Fabric limitations', 'https://learn.microsoft.com/en-us/fabric/graph/limitations'], ['Microsoft: ontology (preview) in Fabric IQ', 'https://learn.microsoft.com/en-us/fabric/iq/ontology/overview']],
    },
    {
      slug: 'partitioning-graphs', title: 'Partitioning Graphs',
      real: { name: 'Twitter stores every follow twice', text: `Twitter had to answer two questions quickly: whom does this user follow, and who follows them? By April 2010 its store, FlockDB, held more than 13 billion links and took 100,000 reads a second at peak. To answer both questions, it writes two rows for each follow, one per direction.`,
        source: ['Twitter: FlockDB README', 'https://github.com/twitter-archive/flockdb'] },
      code: {
        out: { title: 'Outgoing: one partition', tab: 'out()', lang: 'gremlin', src: `
g.V(['cycling', 'bikeclub'])
 .out('FOLLOWS')
 .values('name')` },
        inn: { title: 'Incoming: all partitions', tab: 'in()', lang: 'gremlin', src: `
g.V(['cycling', 'bikeclub'])
 .in('FOLLOWS')
 .values('name')` },
        rev: { title: 'Store the reverse edge', tab: 'Reverse', lang: 'gremlin', src: `
g.V(['cycling', 'bikeclub'])
 .out('FOLLOWED_BY')
 .values('name')` },
      },
      scene: {
        p1: slab(-190, -100, 'Partition 1', { a: 250, b: 160 }), p2: slab(190, -100, 'Partition 2', { a: 250, b: 160 }), p3: slab(0, 110, 'Partition 3', { a: 250, b: 160 }),
        ph: slab(-110, -40, 'Partition 1: country = US', { a: 380, b: 240 }), pi: slab(255, -110, 'Partition 2', { a: 130, b: 110 }), pj: slab(200, 120, 'Partition 3', { a: 130, b: 110 }),
        a: node(-245, -130, 'rider', { r: 30, fs: 11 }), b: node(-125, -75, 'bikeclub', { r: 30, fs: 11 }), c: node(135, -130, 'citynews', { r: 30, fs: 11 }), d: node(255, -75, 'mayor', { r: 30, fs: 11 }), e: node(-60, 80, 'bakery', { r: 30, fs: 11 }), f: node(60, 135, 'cook', { r: 30, fs: 11 }),
        ab: edge('a', 'b'), bc: edge('b', 'c', 'FOLLOWS'), cd: edge('c', 'd'), eb: edge('e', 'b', 'FOLLOWS'), bq: edge('b', 'c'), eq: edge('e', 'b'), ef: edge('e', 'f'), be: edge('b', 'e', 'FOLLOWED_BY', { bend: -50 }),
      },
      around: `
        @p1: bmx, trail, gear
        @p2: metro, park, hall
        @p3: tea, bread, wok
        @ph: bmx#2, trail#2, gear#2, metro#2, park#2, hall#2, tea#2, bread#2, wok#2
        a: <bmx, trail
        b: <gear
        c: metro, <park
        d: hall
        e: <tea, bread
        f: <wok
        a: <bmx#2, trail#2
        b: <gear#2
        c: metro#2, <park#2
        d: hall#2
        e: <tea#2, bread#2
        f: <wok#2`,
      steps: [
        { title: 'A graph cut into pieces', kind: 'Concept', add: 'p1 p2 p3 a b c d e f ab bc cd eb ef', code: 'out', focus: '1', state: 'bc:hot eb:hot',
          tags: [['bc', 'cut edge', { dy: -40, tone: 'accent' }]],
          body: `These made-up accounts follow each other. Billions of follows do not fit on one machine, so a sharded store splits them by a **partition key**. Tables split cleanly. A graph does not, because some edges always link two partitions.\n\nThose are **cut edges**. Each one turns a hop into a network call. The fewer you cross, the better.` },
        { title: 'Edges live with their source', kind: 'Mechanism', code: 'out', focus: '1-2', state: 'b:found c:active bc:hot a:out d:out e:out f:out ab:out cd:out eb:out ef:out', run: 'b c',
          body: `Cosmos DB for Gremlin stores each edge beside its source node, with the target's id and partition key. So \`out()\` knows exactly where to go next.\n\nPass the partition key with the id when you pick the start node. Otherwise the first step already asks every partition.` },
        { title: 'Going backwards asks everyone', kind: 'Avoid', near: 'gear', code: 'inn', focus: '2', state: 'b:found p1:active p2:active p3:active a:active ab:hot e:active eb:hot',
          tags: [['c', 'any followers?', { dy: -58, tone: 'bad' }], ['f', 'any followers?', { dx: 60, dy: 84, tone: 'bad' }]],
          body: `"Who follows \`bikeclub\`?" uses \`in()\`. The node does not know its incoming edges, so the query goes to **every** partition. This is **fan-out**.\n\nIt works in test with one partition. It gets slower and dearer each time the data grows and splits.` },
        { title: 'Store the edge both ways', kind: 'Prefer', add: 'be', code: 'rev', focus: '2', state: 'b:found e:active be:hot a:out c:out d:out f:out', run: 'b e',
          tags: [['b', 'one partition', { dx: -10, dy: -62, tone: 'good' }]],
          body: `Do what FlockDB did. For each follow, write a second edge, \`FOLLOWED_BY\`, stored with the account being followed. The picture shows one of them. Now both directions use \`out()\`.\n\nYou pay with double writes. Gremlin on Cosmos DB has no transactions across them, so make both writes repeatable and check for drift.` },
        { title: 'One key takes all the load', kind: 'Avoid', drop: 'be bc eb p1 p2 p3', add: 'ph pi pj bq eq', move: { a: [-259, -63], b: [-160, -110], c: [-60, -63], d: [39, -17], e: [-160, -17], f: [-60, 30] }, code: 'out', focus: '1', state: 'ph:active a:active b:active c:active d:active e:active f:active pi:out pj:out',
          tags: [['c', 'all traffic here', { dx: 60, dy: -66, tone: 'bad' }], ['pj', 'idle', { dy: 0, tone: 'quiet' }]],
          body: `Partition by \`country\`, and suppose most users are in one. Hops are local, but one partition takes all the traffic. That is a **hot partition**: you are throttled while others sit idle.\n\nCosmos DB also caps one key value at 20 GB, and you cannot change the key in place. Hierarchical keys, the usual way out, exist only in the NoSQL API.` },
        { title: 'Random keys cut everything', kind: 'Avoid', alone: true, drop: 'ph pi pj', add: 'p1 p2 p3', move: { a: [-245, -130], c: [-125, -75], b: [135, -130], e: [255, -75], d: [-60, 80], f: [60, 135] }, code: 'out', focus: '1', state: 'ab:hot bq:hot cd:hot eq:hot ef:hot', run: 'a b c d',
          tags: [['b', 'every hop travels', { dy: -58, tone: 'bad' }]],
          body: `Partition by a random id and the load is perfectly even. But neighbours no longer sit together. The path from \`rider\` to \`mayor\` crosses the network three times.\n\nEven load and local hops pull against each other. You are looking for a balance.` },
        { title: 'Cut between communities', kind: 'Prefer', move: { a: [-245, -130], b: [-125, -75], c: [135, -130], d: [255, -75], e: [-60, 80], f: [60, 135] }, code: 'out', focus: '1', state: 'a:active b:active ab:hot c:active d:active cd:hot e:active f:active ef:hot', run: 'a b',
          body: `Use a key with many values that also groups nodes queried together. Here that is the community: cycling, city, food. In your systems it is the application, customer or tenant. Most hops then stay inside.\n\nOne huge community or tenant can still run hot, so check the largest value first.`,
          facts: { title: 'Do you have this problem?', rows: [['Cosmos DB Gremlin', 'you pick the key', 'yes', true], ['Spanner Graph', 'splits by primary key', 'yes', true], ['Neptune Database', 'single shard', 'no edge cuts'], ['Neo4j Infinigraph', 'shards properties', 'topology whole']] } },
      ],
      quiz: { q: 'A SaaS service map has 3,000 customers of similar size. Queries always start inside one customer and rarely leave it. Which partition key do you choose?', options: ['A random id per node, to spread the writes as evenly as possible', 'The node type, so that services and databases are stored separately', 'The customer id, so that nearly every hop stays on one partition', 'The region, because the operations team already reports by region'], answer: 2, why: 'Customer id has many values and matches how queries move. A random id cuts nearly every edge. Type and region have few values, so they create hot partitions.' },
      sources: [['Microsoft: partitioning in the API for Gremlin', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/partitioning'], ['Microsoft: partitioning and horizontal scaling', 'https://learn.microsoft.com/en-us/azure/cosmos-db/partitioning'], ['Neo4j: sharded property databases', 'https://neo4j.com/docs/operations-manual/current/scalability/sharded-property-databases/overview/']],
    },
    {
      slug: 'ingestion-pipelines', title: 'Ingestion Pipelines',
      real: { name: 'Netflix keeps many databases in step', text: `Netflix services keep data in one database and search it in another. Writing to both had limits in robustness and upkeep. Reading the change log was better, but a log does not hold the full history. So Netflix built DBLog, which mixes full table reads into the live stream of changes.`,
        source: ['Netflix: the DBLog paper', 'https://arxiv.org/abs/2010.12597'] },
      code: {
        bad: { title: 'Apply a change event', tab: 'Before', lang: 'cypher', tone: 'bad', src: `
UNWIND $events AS e
CREATE (t:Title {id: e.id, name: e.name})` },
        good: { title: 'Apply a change event', tab: 'After', lang: 'cypher', tone: 'good', src: `
// $events: newest version per id only
UNWIND $events AS e
MERGE (t:Title {id: e.id})
  ON CREATE SET t.version = -1
WITH t, e
WHERE e.version > t.version
SET t.name = e.name, t.version = e.version` },
        edges: { title: 'Edges never invent nodes', tab: 'Edges', lang: 'cypher', src: `
UNWIND $events AS e
MATCH (a:Title {id: e.from})
MATCH (b:Person {id: e.to})
MERGE (a)-[f:FEATURES]->(b)
SET f.source = e.source
RETURN e.eventId AS applied` },
      },
      scene: {
        cmdb: node(-300, -110, 'Catalog DB', { badge: 'titles, people' }), k8s: node(-300, 90, 'Casting DB', { badge: 'owns links' }), log: node(-100, -10, 'Change log'), wr: node(90, -10, 'Graph writer'), 
        cl: edge('cmdb', 'log', 'changes'), kl: edge('k8s', 'log', 'changes'), lw: edge('log', 'wr', 'batch'),
        web: node(290, -130, 'Episode 4'), pay: node(290, 100, 'Actor 12'), wa: edge('wr', 'web'), wb: edge('wr', 'pay'), dep: edge('web', 'pay', 'FEATURES'),
        nf: node(-180, -120, 'Node files', { badge: '1' }), ef: node(-180, 80, 'Edge files', { badge: '2' }), ld: node(50, -20, 'Bulk loader'), n1: edge('nf', 'ld', 'first'), n2: edge('ef', 'ld', 'then'), l1: edge('ld', 'web'), l2: edge('ld', 'pay'),
        dup: node(150, -170, 'Episode 4'), wd: edge('wr', 'dup'),
        dlq: node(90, 160, 'Dead letters'), wq: edge('wr', 'dlq', 'no target'),
        rec: node(-10, -170, 'Reconciler'), rc: edge('rec', 'cmdb', 'count'), rg: edge('rec', 'web', 'count'),
        g1: node(290, -130, 'Graph v1', { badge: 'serving' }), g2: node(290, 100, 'Graph v2', { badge: 'building' }), w1: edge('wr', 'g1', 'live'), w2: edge('wr', 'g2', 'replay'),
      },
      steps: [
        { title: 'Load the past: nodes first', kind: 'Bulk load', add: 'nf ef ld web pay n1 n2 l1 l2 dep', code: 'edges', focus: '2-3', state: 'nf:active ld:active n1:hot l1:hot l2:hot dep:out', run: 'nf ld web',
          body: `A film studio wants one graph to search: which episodes feature this actor? The facts sit in databases owned by separate teams. The names here are examples.\n\nStart with a snapshot of those sources. Load **nodes, then edges**. An edge needs both ends to exist, or the loader rejects it.\n\nUse the bulk loader for this first pass. It is far cheaper than millions of small transactions.` },
        { title: 'Then follow the changes', kind: 'Streaming', drop: 'nf ef ld', add: 'cmdb k8s log wr cl kl lw wa wb', code: 'edges', focus: '1,4', state: 'cmdb:active k8s:active log:found lw:hot', run: 'cmdb log wr web',
          body: `After the snapshot, change data capture (**CDC**) sends each insert, update and delete to a log. One writer applies them to the graph.\n\nRecord the log position **before** the snapshot starts. Replaying a few extra events is harmless. A gap is not.` },
        { title: 'The same event, twice', kind: 'Avoid', add: 'dup wd', code: 'bad', focus: '2', state: 'web:active dup:active wa:hot wd:hot', run: 'log wr dup',
          tags: [['dup', 'a second Episode 4', { dy: -52, tone: 'bad' }]],
          body: `The writer crashes after its commit but before it saves its position. On restart it reads the event again and \`CREATE\` makes a second Episode 4.\n\nCast links now split between the two copies. A search for the full cast comes back short, and nothing reports an error.` },
        { title: 'Make every write repeatable', kind: 'Prefer', drop: 'dup', code: 'good', focus: '3,5-7', state: 'web:found wa:hot', run: 'log wr web',
          tags: [['web', 'same id, one node', { dy: -58, tone: 'good' }]],
          body: `\`MERGE\` on a stable id finds the node or creates it. The version check drops events that arrive late. Applying a batch twice gives the same graph.\n\nBack the id with a **uniqueness constraint**, or two parallel writers can still create duplicates.`,
          note: ['Deletes', 'Keep a deleted node with its version for a while. If you remove it at once, a late update brings it back.'] },
        { title: 'An edge with no target yet', kind: 'Failure', add: 'dlq wq', code: 'edges', focus: '2-3,6', state: 'dlq:active wq:hot wr:active pay:ghost dep:out wb:out', run: 'log wr dlq',
          body: `The casting team links Episode 4 to Actor 12 before the catalog has sent Actor 12. The \`MATCH\` finds nothing, so the edge is silently skipped.\n\nCompare the returned event ids with those you sent. Retry the missing ones, then park them in a **dead letter** queue and alert on its age.`,
          note: ['Trade-off', 'You can create a stub node instead. Mark it as a stub, or it will pass for a real person.'] },
        { title: 'Count both sides', kind: 'Reconcile', drop: 'dlq', add: 'rec rc rg', code: 'edges', focus: '5', state: 'rec:found rc:hot rg:hot cmdb:active web:active', run: 'rec web',
          body: `Streams lose events in ways you did not plan for. Netflix wanted to re-read a table at any time for repairs like this. Every night, compare counts and checksums per type and source. Then repair the differences.\n\nPut \`source\` on each edge. It tells you which system to ask, and which edges to remove when that source is retired.` },
        { title: 'Be able to rebuild it', kind: 'Prefer', drop: 'rec web pay', add: 'g1 g2 w1 w2', code: 'good', focus: '1-2', state: 'g1:active g2:found w2:hot w1:hot', run: 'log wr g2',
          body: `Treat the graph as a **projection**: a copy built from systems of record. To change the model, build v2 beside v1, compare answers, then switch readers.\n\nThis fails once people edit the graph directly. Give those edits their own source system, or back the graph up like one.` },
      ],
      quiz: { q: 'Your graph gets events at least once and sometimes out of order. Upserts use MERGE on a unique id. Users report that renamed episodes sometimes return to their old name. What is missing?', options: ['A larger batch size, so that more of the events commit together', 'A second unique constraint, placed on the episode name property', 'A dead letter queue for events that refer to an unknown episode', 'A version check, so that an older event cannot overwrite a newer one'], answer: 3, why: 'MERGE stops duplicate nodes, but it does not order updates. Without comparing versions, a late event wins just because it arrived last.' },
      sources: [['AWS: optimizing a Neptune bulk load', 'https://docs.aws.amazon.com/neptune/latest/userguide/bulk-load-optimize.html'], ['Debezium FAQ: duplicate events', 'https://debezium.io/documentation/faq/'], ['Microsoft: Materialized View pattern', 'https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view']],
    },
    {
      slug: 'operating-a-graph', title: 'Operating a Graph',
      real: { name: 'GitLab.com and the missing backups', text: `In January 2017, a slip during repair work wiped the main GitLab.com database. The daily backup did not exist: the job had been failing, and its alert emails were rejected. GitLab recovered from a copy that was six hours old. The site was down for about 18 hours.`,
        source: ['GitLab: postmortem of January 31', 'https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/'] },
      code: {
        conf: { title: 'Config', tab: 'Limits', lang: 'text', src: `
server.memory.pagecache.size=42g
server.memory.heap.initial_size=16g
server.memory.heap.max_size=16g
db.transaction.timeout=10s
db.memory.transaction.max=1g
dbms.memory.transaction.total.max=8g` },
        read: { title: 'Read', tab: 'Read', lang: 'python', src: `
driver.execute_query(
    "MATCH (s:Service {id: $id}) SET s.tier = 1",
    id="postgres", database_="ops")

# same driver: waits for a server that has the write
driver.execute_query(
    "MATCH (s:Service {id: $id}) RETURN s.tier",
    id="postgres", routing_="r", database_="ops")` },
        bad: { title: 'Query', tab: 'Before', lang: 'cypher', tone: 'bad', src: `
MATCH p = (:Service {id: 'postgres'})-[*]-(x)
RETURN p` },
        good: { title: 'Query', tab: 'After', lang: 'cypher', tone: 'good', src: `
MATCH (:Service {id: 'postgres'})
      <-[:DEPENDS_ON]-{1,4}(x:Service)
RETURN DISTINCT x.id
LIMIT 200` },
        role: { title: 'Role', tab: 'Access', lang: 'cypher', src: `
CREATE ROLE copilot IF NOT EXISTS;
GRANT ACCESS ON DATABASE ops TO copilot;
GRANT TRAVERSE ON GRAPH ops
  NODES Service TO copilot;
GRANT TRAVERSE ON GRAPH ops
  RELATIONSHIPS DEPENDS_ON TO copilot;
GRANT READ {id, name, tier} ON GRAPH ops
  NODES Service TO copilot;` },
      },
      scene: {
        q: node(-290, -30, 'Query'), mem: slab(-20, -90, 'Page cache (memory)', { a: 300, b: 150 }), disk: slab(-20, 120, 'Store files (disk)', { a: 300, b: 150 }),
        n1: node(-90, -120, 'postgres'), n2: node(50, -60, 'git-api'), n3: node(-20, 110, 'runners'), 
        h0: edge('q', 'n1'), h1: edge('n1', 'n2'), h2: edge('n2', 'n3', 'miss'),
        dash: panel(300, 10, 'Watch these', ['cache hit ratio', 'replica lag', 'queued requests', 'p95 and p99', 'open transactions'], { w: 160 }),
        app: node(-280, 0, 'App'), pri: node(-20, -110, 'Primary'), sec: node(-20, 110, 'Secondary'), aw: edge('app', 'pri', 'write'), ps: edge('pri', 'sec', 'replicate'), ar: edge('app', 'sec', 'read + bookmark'),
        s: node(-40, 0, 'postgres'), a: node(-230, -130, 'web'), b: node(-250, 40, 'git-api'), c: node(-60, 170, 'team'), d: node(170, -120, 'region'), e: node(150, 110, 'ticket'), f: node(320, -30, 'all else'),
        sa: edge('a', 's', 'DEPENDS_ON'), sb: edge('b', 's', 'DEPENDS_ON'), sc: edge('s', 'c'), sd: edge('s', 'd'), se: edge('s', 'e'), df: edge('d', 'f'), ef: edge('e', 'f'),
        wr: node(-240, -130, 'Pipeline', { badge: 'write' }), us: node(-240, 20, 'Dashboards', { badge: 'read' }), ag: node(-240, 165, 'LLM agent', { badge: 'read, short' }), g: node(20, 10, 'Graph'), bk: node(230, -110, 'Snapshot'), ng: node(230, 130, 'New cluster'),
        w1: edge('wr', 'g'), w2: edge('us', 'g'), w3: edge('ag', 'g'), gb: edge('g', 'bk', 'backup'), bn: edge('bk', 'ng', 'restore'),
      },
      around: `
        s: disk-12, <backup job
        a: <load balancer, pod web-1, pod web-2
        b: pod git-1, repo volume
        c: <on-call rota, runbook 9, <engineer 12
        d: <host-03, <host-07, <host-11, dns zone
        e: engineer 12, change 881, runbook 9
        f: object store, mail relay, dns zone, office wifi, vpn
        host-03: <pod web-1, <disk-12
        host-07: <pod web-2, <pod git-1
        host-11: <mail relay`,
      steps: [
        { title: 'Hops are fast in memory', kind: 'Memory', add: 'q mem disk n1 n2 n3 h0 h1 h2', code: 'conf', focus: '1-3', state: 'n1:found n2:found n3:active h0:hot h1:hot h2:hot', run: 'q n1 n2 n3',
          tags: [['n3', 'slow hop', { dx: 90, dy: -40, tone: 'accent' }]],
          body: `A code hosting site loses its database at night. The on-call engineer asks the service graph what depends on \`postgres\`, and needs the answer in seconds. The names are examples.\n\nTraversals jump around the store, so a hop that misses the cache waits for disk. Size memory for the part of the graph you actually walk.\n\nNeo4j suggests a **page cache** of data plus native indexes, plus about 20% for growth. For Neptune, AWS suggests a larger instance if \`BufferCacheHitRatio\` stays under 99.9.` },
        { title: 'Read copies and bookmarks', kind: 'Consistency', drop: 'q mem disk n1 n2 n3', add: 'app pri sec aw ps ar', code: 'read', focus: '5-8', state: 'app:active pri:found sec:active ps:hot ar:hot', run: 'app pri sec',
          body: `Read replicas add throughput but can lag. Neo4j solves this with **bookmarks**, a token for your last write. A replica waits until it has caught up to that token.\n\nThe Python driver passes them for you between \`execute_query\` calls on one driver. Across services, you must pass them on yourself.`,
          note: ['Neptune', 'AWS tells you to send reads that need the latest write to the writer.'] },
        { title: 'The query that never ends', near: 's a b c d e f', kind: 'Avoid', drop: 'app pri sec', add: 's a b c d e f sa sb sc sd se df ef', code: 'bad', focus: '1', state: 's:active a:active b:active c:active d:active e:active f:active sa:hot sb:hot sc:hot sd:hot se:hot df:hot ef:hot', run: 's d f',
          tags: [['f', 'the whole graph', { dy: -56, tone: 'bad' }]],
          body: `No edge type, no direction, no depth limit. The path leaves \`postgres\`, reaches \`region\`, and from there everything. The number of paths grows with every hop.\n\nOne analyst, or one LLM-written query, can take the memory that the on-call engineer needs during the outage.` },
        { title: 'Three layers of limits', kind: 'Prefer', code: 'good', focus: '2,4', state: 's:found a:active b:active sa:hot sb:hot c:out d:out e:out f:out sc:out sd:out se:out df:out ef:out', run: 's a',
          tags: [['s', 'typed, 4 hops max', { dx: 40, dy: -62, tone: 'good' }]],
          body: `First, bound the pattern: edge type, direction, depth, result size. Second, set a **timeout**. In Neo4j it is off by default. In Neptune it defaults to two minutes.\n\nThird, cap memory per transaction, so a bad query fails alone. \`SHOW TRANSACTIONS\` finds one and \`TERMINATE TRANSACTIONS\` stops it.`,
          note: ['Check', 'In Neo4j a timeout set by the client overrides the server default, even with a larger value.'] },
        { title: 'Separate the callers', kind: 'Access', drop: 's a b c d e f', add: 'wr us ag g w1 w2 w3', code: 'role', focus: '3-8', state: 'wr:active us:active ag:found w3:hot', 
          body: `Give the pipeline, dashboards and agent different identities. Only the pipeline writes. The agent gets read rights and the shortest timeout.\n\nNeptune has separate IAM actions to read, write and delete by query. Neo4j can also limit a role by label, edge type or property.` },
        { title: 'Restore is the real test', kind: 'Recovery', add: 'bk ng gb bn', code: 'role', focus: '1', state: 'bk:active ng:found gb:hot bn:hot', run: 'g bk ng',
          body: `GitLab learned during the outage that its daily backup was missing. Then copying the older data took 18 hours. Nobody had been given the job of testing it.\n\nA Neptune snapshot restores into a **new cluster** with a new endpoint. Time the full drill: restore, warm the cache, switch clients, catch up on missed events.\n\nIf you can rebuild from sources, time that too. Use the faster one, and keep the other as fallback.` },
        { title: 'The short list to watch', kind: 'Monitoring', drop: 'bk ng wr us ag g', add: 'dash q mem disk n1 n2 n3 h0 h1 h2', code: 'conf', focus: '1,4-6', state: 'dash:row0:row1:row2:row3:row4 h2:hot n3:active',
          body: `Five signals catch most graph incidents. Alert on trends, since a slow slide in cache hits often means the graph has outgrown its memory.\n\nTrack latency **per query shape**. An average over all queries hides the one that touches a hub.`,
          facts: { title: 'Signal and first action', rows: [['Cache hits fall', 'graph outgrew memory', 'resize'], ['Lag rises', 'write burst', 'slow the loader'], ['Queue grows', 'slow query', 'find and stop it', true], ['p99 up, p50 flat', 'hub node', 'bound the query']] } },
      ],
      quiz: { q: 'Median latency is steady at 8 ms, but p99 rose from 60 ms to 4 s this month. Cache hit ratio and replica lag have not moved. Where do you look first?', options: ['Queries that pass through a node whose number of edges is growing', 'The page cache, which must be too small for the size of the store', 'The replicas, which need to be larger to keep up with the writer', 'The backup window, which must overlap with the busiest hour now'], answer: 0, why: 'A steady median with a bad tail means most queries are fine and a few do far more work. A growing hub does exactly that. Memory or lag trouble would show in the metrics that stayed flat.' },
      sources: [['Neo4j: memory configuration', 'https://neo4j.com/docs/operations-manual/current/performance/memory-configuration/'], ['Neo4j: transaction management', 'https://neo4j.com/docs/operations-manual/current/database-internals/transaction-management/'], ['AWS: Neptune CloudWatch metrics', 'https://docs.aws.amazon.com/neptune/latest/userguide/cw-metrics.html']],
    },
  ],
};
