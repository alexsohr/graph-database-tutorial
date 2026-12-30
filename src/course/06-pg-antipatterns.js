import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'pg-antipatterns', title: 'Anti-patterns', lessons: [
    // ------------------------------------------------------------------
    {
      slug: 'the-supernode', title: 'The Supernode',
      code: {
        bad: { title: 'Any path', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
// no type, no direction: every edge qualifies
MATCH (s:Service {name: 'checkout'})
      -[*1..2]-(x:Service)
RETURN DISTINCT x.name` },
        good: { title: 'Typed path', tab: 'Good', lang: 'cypher', tone: 'good', src: `
// only ownership edges are followed
MATCH (s:Service {name: 'checkout'})
      -[:OWNED_BY]->(:Team)
      <-[:OWNED_BY]-(x:Service)
RETURN x.name` },
        write: { title: 'Tagging', tab: 'Write', lang: 'cypher', src: `
MATCH (v:Vm {id: $id})
MATCH (t:Tag {name: 'env:prod'})
// new edge: exclusive lock on v and on t
MERGE (v)-[:TAGGED]->(t)` },
        find: { title: 'Top degrees', tab: 'Find', lang: 'cypher', src: `
// reads every node: run it off-peak
MATCH (n)
WITH n, COUNT { (n)--() } AS degree
WHERE degree > 10000
RETURN labels(n) AS labels,
       elementId(n) AS id, degree
ORDER BY degree DESC
LIMIT 20` },
      },
      scene: {
        checkout: node(-260, 10, 'checkout'), team: node(-190, -160, 'Payments'), ledger: node(30, -165, 'ledger'),
        hub: node(30, 10, 'env:prod'),
        web: node(255, -130, 'web-1'), db: node(290, 20, 'db-7'), batch: node(215, 160, 'batch-3'), fresh: node(-130, 165, 'new-vm'),
        ct: edge('checkout', 'team', 'OWNED_BY'), lt: edge('ledger', 'team', 'OWNED_BY'),
        ch: edge('checkout', 'hub', 'TAGGED'), lh: edge('ledger', 'hub', 'TAGGED'), wh: edge('web', 'hub', 'TAGGED'), dh: edge('db', 'hub', 'TAGGED'), bh: edge('batch', 'hub', 'TAGGED'), fh: edge('fresh', 'hub', 'TAGGED'),
        report: panel(235, 20, 'degree report', ['Tag        412,000', 'Region     96,000', 'Account    41,000', 'Team            38'], { w: 170 }),
      },
      steps: [
        { title: 'It was fast in the test graph', kind: 'Symptom', add: 'checkout team ledger ct lt', code: 'good', focus: '2-4', run: 'checkout team ledger', state: 'checkout:found team:active ledger:active ct:hot lt:hot',
          body: `A platform team loads its cloud estate into a graph. "Which services share an owner with checkout?" touches a handful of edges and returns at once.\n\nThen the full estate is loaded. Some queries stay fast. Others, starting from the same small service, never finish.` },
        { title: 'One node holds the edges', kind: 'Cause', add: 'hub web db batch ch lh wh dh bh', state: 'hub:found', tags: [['hub', 'degree 412,000', { dx: -125, dy: -60, tone: 'accent' }]],
          body: `Every resource is linked to one \`env:prod\` tag. The number of edges on a node is its **degree**. A node whose degree is far above its peers is a **supernode**, or dense node.\n\nLow-variety values cause most of them: environment, country, status, "unknown".`,
          facts: { title: 'Degree in this graph', rows: [['checkout', 'service', '2'], ['Payments', 'team', '38'], ['env:prod', 'tag', '412,000', true]], note: 'Illustrative figures. No formal threshold exists.' } },
        { title: 'One hop in, 412,000 out', kind: 'Avoid', code: 'bad', focus: '2-3', run: 'checkout hub db', state: 'checkout:active hub:found ch:hot lh:hot wh:hot dh:hot bh:hot', tags: [['hub', '412,000 edges opened', { dx: -125, dy: -60, tone: 'bad' }]],
          body: `This pattern accepts any edge in any direction, so it walks into the tag and out to the whole estate.\n\nThe cost of a traversal is the edges it touches. A filter on the far side does not help much: each edge has to be followed before its neighbour can be rejected.` },
        { title: 'Keep the hub off the path', kind: 'Prefer', code: 'good', focus: '3-4', run: 'checkout team ledger', state: 'checkout:found team:active ledger:active ct:hot lt:hot hub:out web:out db:out batch:out ch:out lh:out wh:out dh:out bh:out', tags: [['team', 'degree 38', { dx: 120, dy: -30, tone: 'good' }]],
          body: `Name the edge type and direction. The same question now goes through a team with 38 edges and never opens the tag.\n\nThis repairs the query. If the business question really does pass **through** the hub, the model has to change.`,
          note: ['Limit', 'Types and directions cannot help when all the hub\'s edges share one type and direction.'] },
        { title: 'Writers meet there too', kind: 'Lock effects', code: 'write', focus: '3-4', add: 'fresh fh', state: 'fresh:active hub:found fh:new ch:out lh:out wh:out dh:out bh:out web:out db:out batch:out', tags: [['hub', 'shared by every import', { dx: 40, dy: 118, tone: 'bad' }]],
          body: `Every new resource writes an edge to the same tag. Neo4j has softened this: creating an edge on a dense node takes a shared lock.\n\n\`MERGE\` on a new relationship still locks **both** ends exclusively, and so does changing a property on the hub. Parallel imports then queue.` },
        { title: 'Look for the outliers', kind: 'Detect', code: 'find', focus: '3-4', drop: 'web db batch fresh', add: 'report', state: 'report:row0 hub:found',
          body: `List the highest degrees, then compare each one with typical nodes of the **same label**. A maximum thousands of times above the median is a warning.\n\nIn a slow query, \`PROFILE\` shows it as an \`Expand\` step whose row count jumps.`,
          note: ['In a design review', 'Ask of every node type: how many edges will the busiest one have in two years?'] },
        { title: 'A dense node can be harmless', kind: 'Judgement', code: 'good', drop: 'report', add: 'web db batch wh dh bh', state: 'web:active hub:active wh:hot', run: 'web hub', tags: [['hub', 'a stop, not a junction', { dx: -130, dy: -65, tone: 'good' }]],
          body: `Reading the tag **from** one resource is a single hop. A hub is fine when queries end there and writes to it are rare.\n\nWhen paths must cross it, the fixes are: turn it into a property or label, split it by time or region, or use more specific edge types. See Taming Supernodes.` },
      ],
      quiz: { q: 'A Country node has 3 million incoming LIVES_IN edges. Which finding makes it an urgent problem?', options: ['It has the highest degree of any node in the graph', 'Profile pages read a customer\'s country in one hop', 'A fraud query goes customer to country to customer', 'It was loaded once in bulk and never written since'], answer: 2, why: 'Degree alone is only a warning. The damage comes from passing through the node, because each customer then fans out to 3 million others. Ending at the hub costs one hop.' },
      sources: [['Boylan-Toomey: super node performance issues', 'https://jboylantoomey.com/post/neo4j-super-node-performance-issues'], ['Neo4j: concurrent data access', 'https://neo4j.com/docs/operations-manual/current/database-internals/concurrent-data-access/'], ['Neo4j: MERGE and concurrent relationships', 'https://neo4j.com/docs/cypher-manual/current/clauses/merge/']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'the-generic-edge', title: 'The Generic Edge',
      code: {
        bad: { title: 'Hidden meaning', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
MATCH (:Service {name: 'checkout'})
      (()-[r:RELATED_TO]->()
        WHERE r.kind = 'depends_on'){1,5}
      (d:Service)
RETURN DISTINCT d.name` },
        good: { title: 'Typed edges', tab: 'Good', lang: 'cypher', tone: 'good', src: `
MATCH (:Service {name: 'checkout'})
      -[:DEPENDS_ON]->{1,5}(d:Service)
RETURN DISTINCT d.name` },
        find: { title: 'Type census', tab: 'Find', lang: 'cypher', src: `
MATCH ()-[r]->()
RETURN type(r) AS type,
       count(*) AS edges,
       count(DISTINCT r.kind) AS kinds,
       collect(DISTINCT r.kind)[..8] AS sample
ORDER BY edges DESC` },
      },
      scene: {
        checkout: node(-60, 0, 'checkout'), ledger: node(170, -120, 'ledger'), fx: node(200, 90, 'fx-rates'), team: node(-270, -90, 'Payments'), region: node(-260, 110, 'eu-west-1'), run: node(-10, 185, 'Runbook 12'), cart: node(-60, -170, 'cart'), sim: edge('checkout', 'cart', 'SIMILAR_TO'),
        gl: edge('checkout', 'ledger', 'RELATED_TO'), gf: edge('checkout', 'fx', 'RELATED_TO'), gt: edge('checkout', 'team', 'RELATED_TO'), gr: edge('checkout', 'region', 'RELATED_TO'), gb: edge('checkout', 'run', 'RELATED_TO'),
        dl: edge('checkout', 'ledger', 'DEPENDS_ON'), df: edge('checkout', 'fx', 'DEPENDS_ON'), dt: edge('checkout', 'team', 'OWNED_BY'), dr: edge('checkout', 'region', 'RUNS_IN'), db: edge('checkout', 'run', 'DOCUMENTED_IN'),
        kinds: panel(-215, -175, 'r.kind', ['depends_on    2,140', 'dependsOn       310', 'DEPENDS-ON       45'], { w: 180 }),
      },
      steps: [
        { title: 'Every line says the same thing', kind: 'Symptom', add: 'checkout ledger fx team region run gl gf gt gr gb', state: 'checkout:active',
          body: `An incident copilot stores its service map with one relationship type, \`RELATED_TO\`. The schema looks flexible and never needs a change.\n\nNow read the picture. Which of these does checkout **need** in order to run? The graph cannot say without opening each edge.` },
        { title: 'The meaning is in a property', kind: 'Avoid', code: 'bad', focus: '2-3', state: 'checkout:found gl:hot gf:hot gt:hot gr:hot gb:hot', tags: [['checkout', '5 edges opened, 2 useful', { dx: -20, dy: -85, tone: 'bad' }]],
          body: `The real type sits in \`r.kind\`. To find dependencies, the query expands every edge, reads the property, and throws most of them away. It repeats that at each hop.\n\nThe waste grows with the node's degree. On a busy node it turns a small question into a large scan.` },
        { title: 'Spelling drifts, answers shrink', kind: 'Bad outcome', code: 'bad', focus: '3', drop: 'team gt', add: 'kinds', state: 'kinds:row1 checkout:active fx:active gf:hot ledger:ghost gl:out', tags: [['ledger', 'stored as dependsOn', { dy: -62, tone: 'bad' }]],
          body: `Two pipelines write the property in different spellings. The filter on \`depends_on\` misses the ledger, and no error is raised.\n\nThe on-call engineer is told that checkout has one dependency. A **missing row** in an impact analysis is worse than a slow one.` },
        { title: 'Put the meaning in the type', kind: 'Prefer', code: 'good', focus: '2', drop: 'kinds gl gf gr gb', add: 'team dl df dt dr db', state: 'checkout:found ledger:active fx:active dl:new df:new', run: 'checkout ledger',
          body: `Give each meaning its own relationship type. The database can now select edges by type before following them. Neo4j's block format keeps a dense node's edges sorted by type and direction.\n\nReaders gain too: the pattern in the query is the sentence you would say aloud.` },
        { title: 'Do not swing to the other end', kind: 'Rule of thumb', code: 'good', state: 'dl:hot df:hot dt:hot dr:hot db:hot', facts: { title: 'Type or property?', rows: [['Which edges do I follow?', 'type', 'DEPENDS_ON', true], ['How strong or when?', 'property', 'since, score'], ['Which exact thing?', 'node', 'never a type']], note: 'Neo4j\'s aligned format stops at 65,536 types. Block format allows about a billion, so the reason to stay short is clarity.' },
          body: `A type like \`DEPENDS_ON_LEDGER\` names an instance, and queries can no longer ask for dependencies in general.\n\nAim for a short list of verbs. Keep as properties the details you filter **after** choosing the edge: \`since\`, \`weight\`, \`confidence\`.`,
          note: ['Rule of thumb', 'If most queries filter an edge property that has a few fixed values, it wants to be a type. Dates and scores stay properties.'] },
        { title: 'Find it, and know when it is fine', kind: 'Detect', code: 'find', focus: '2-5', add: 'cart sim', state: 'cart:active sim:new', tags: [['cart', 'score: 0.82', { dx: 100, dy: -25, tone: 'good' }]],
          body: `In a review, look for one type that holds most edges and a \`kind\` or \`type\` property with several values.\n\nLLM extraction often produces this: give the model a closed list of types. A generic edge is acceptable in a **staging** area for unreviewed facts, or when the meaning truly is "similar", with a score.` },
      ],
      quiz: { q: 'An LLM pipeline writes ASSOCIATED_WITH edges with a free-text "relation" property. What do you change first?', options: ['Index the relation property so filters run faster', 'Create one relationship type per distinct phrase', 'Lowercase the phrases before they are written', 'Map phrases to a short list of types at ingestion'], answer: 3, why: 'A closed list fixes both meaning and traversal. One type per phrase copies the drift into the schema. Lowercasing does not merge "depends on" with "relies on", and an index leaves the ambiguity in place.' },
      sources: [['Neo4j: worst practices', 'https://neo4j.com/blog/cypher-and-gql/dark-side-neo4j-worst-practices/'], ['Azure Cosmos DB: relationship labels', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling'], ['Neo4j: store formats', 'https://neo4j.com/docs/operations-manual/current/database-internals/store-formats/']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'tables-in-disguise', title: 'Tables in Disguise',
      code: {
        bad: { title: 'A join', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
MATCH (u:User {name: 'Ana'})
MATCH (ur:UserRole {userId: u.id})
MATCH (r:Role {id: ur.roleId})
RETURN r.name` },
        good: { title: 'A traversal', tab: 'Good', lang: 'cypher', tone: 'good', src: `
MATCH (:User {name: 'Ana'})
      -[g:HAS_ROLE]->(r:Role)
RETURN r.name, g.grantedAt` },
        find: { title: 'No edges', tab: 'Find', lang: 'cypher', src: `
MATCH (n)
WITH labels(n) AS labels,
     COUNT { (n)--() } AS degree
RETURN labels, count(*) AS nodes,
       sum(CASE WHEN degree = 0
           THEN 1 ELSE 0 END) AS isolated
ORDER BY isolated DESC` },
        fk: { title: 'Stray keys', tab: 'Keys', lang: 'cypher', src: `
CALL db.schema.nodeTypeProperties()
YIELD nodeType, propertyName
WHERE propertyName =~ '.+(Id|_id)'
RETURN nodeType,
       collect(propertyName) AS keys` },
      },
      scene: {
        tu: panel(-230, -110, 'user', ['7  Ana', '8  Ben'], { w: 120 }), tur: panel(0, 0, 'user_role', ['7 → 3   Jan', '8 → 3   Mar', '7 → 5   Jun'], { w: 140 }), tr: panel(230, 110, 'role', ['3  Admin', '5  Auditor'], { w: 130 }),
        ana: node(-250, -70, 'Ana'), ben: node(-250, 110, 'Ben'),
        j1: node(0, 0, 'UserRole 7·3'), j2: node(0, 160, 'UserRole 8·3'), j3: node(0, -160, 'UserRole 7·5'),
        admin: node(250, 110, 'Admin'), audit: node(250, -70, 'Auditor'),
        a1: edge('ana', 'j1', 'HAS'), b1: edge('ben', 'j2', 'HAS'), a3: edge('ana', 'j3', 'HAS'), r1: edge('j1', 'admin', 'FOR'), r2: edge('j2', 'admin', 'FOR'), r3: edge('j3', 'audit', 'FOR'),
        ea: edge('ana', 'admin', 'HAS_ROLE', { at: 0.3 }), eb: edge('ben', 'admin', 'HAS_ROLE'), eu: edge('ana', 'audit', 'HAS_ROLE'),
        grant: node(0, 20, 'Grant 881'), boss: node(0, -160, 'Dana'), tick: node(0, 185, 'CHG-4410'),
        g1: edge('ana', 'grant', 'RECEIVED'), g2: edge('grant', 'admin', 'OF_ROLE'), g3: edge('boss', 'grant', 'APPROVED'), g4: edge('grant', 'tick', 'UNDER'),
      },
      steps: [
        { title: 'Three tables to import', kind: 'Starting point', add: 'tu tur tr', state: 'tur:row0:row1:row2', code: 'bad',
          body: `An IAM team moves its access data into a graph to answer "who can reach what?". The source has users, roles, and a **join table** that pairs them.\n\nThe import job is written the quick way: for each table a label, for each row a node.` },
        { title: 'One node per row, no edges', kind: 'Avoid', drop: 'tu tur tr', add: 'ana ben j1 j2 j3 admin audit', code: 'bad', focus: '2-3', state: 'j1:found j2:found j3:found', tags: [['j3', 'userId: 7, roleId: 5', { dy: -58, tone: 'bad' }]],
          body: `The nodes are all there and nothing connects them. The links are still **foreign keys**, now stored as properties called \`userId\` and \`roleId\`.\n\nEach hop is a lookup by value, the same work a relational join does. You have paid for a graph database and kept the joins.` },
        { title: 'Edges added, join node kept', kind: 'Still a table', add: 'a1 b1 a3 r1 r2 r3', run: 'ana j3 audit', state: 'ana:active audit:active j3:found a3:hot r3:hot', tags: [['j3', 'carries nothing of its own', { dy: -52, tone: 'bad' }]],
          body: `Someone adds relationships but keeps the join table as a label. It works, and every question now takes two hops where one would do.\n\nFive levels of access become ten hops. The graph also holds one extra node per grant, and diagrams are full of boxes nobody can name in a meeting.` },
        { title: 'The join row becomes an edge', kind: 'Prefer', drop: 'j1 j2 j3', add: 'ea eb eu', code: 'good', focus: '2-3', run: 'ana audit', state: 'ana:found audit:active admin:active ea:new eu:new eb:new',
          body: `A pure join row states that two things are related. That is what an edge is for. Extra columns such as the grant date become **properties of the edge**.\n\nThe pattern now reads as the question: Ana has role Auditor.` },
        { title: 'Find the leftovers', kind: 'Detect', code: 'find', focus: '3-6', state: 'ana:active admin:active audit:active', facts: { title: 'Signs of a copied schema', rows: [['Isolated nodes', 'whole label', 'missing edges', true], ['userId, role_id', 'property', 'hidden edge'], ['UserRole, OrderItem', 'label', 'check it'], ['MATCH on a.x = b.y', 'query', 'a join']] },
          body: `Run the query and look for labels where most nodes have no edges at all. Then list properties that look like keys to **other** records.\n\nKeep a node's own source key. You need it to reload and trace data. The smell is a key that points somewhere else.` },
        { title: 'When the middle node is right', kind: 'Judgement', drop: 'ben audit ea eb eu', add: 'grant boss tick g1 g2 g3 g4', code: 'good', state: 'grant:found g3:new g4:new', tags: [['grant', 'has its own edges', { dx: 135, dy: -45, tone: 'good' }]],
          body: `Suppose a grant has an approver and a change ticket. It now relates to four things, and an edge can only join two.\n\nMake it a node, and name it for the business event: \`Grant\`, never \`UserRole\`. The test is whether **something else needs to point at it**.` },
      ],
      quiz: { q: 'You review a model with an OrderItem node between Order and Product. It holds quantity and price. Returns must reference a specific item. What do you advise?', options: ['Replace it with an edge, since it came from a join table', 'Keep it, because returns need something to point at', 'Move the quantity and price onto the Product node', 'Keep it, but store orderId and productId on it as well'], answer: 1, why: 'Quantity and price alone would fit on an edge. The return needs a target, and in a property graph an edge cannot point at another edge, so the item earns its node.' },
      sources: [['Neo4j: modeling designs', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/'], ['Neo4j: data modeling pitfalls', 'https://neo4j.com/blog/graph-data-science/data-modeling-pitfalls/'], ['Neo4j: built-in procedures', 'https://neo4j.com/docs/operations-manual/current/reference/procedures/']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'everything-in-properties', title: 'Everything in Properties',
      code: {
        bad: { title: 'Heavy node', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
MERGE (c:Contract {id: 'C-17'})
SET c.pdf      = $bytes,
    c.supplier = 'Acme Ltd',
    c.cites    = ['C-03', 'C-09'],
    c.reads    = c.reads + $readsToday` },
        good: { title: 'Light node', tab: 'Good', lang: 'cypher', tone: 'good', src: `
MERGE (c:Contract {id: 'C-17'})
SET c.title = $title, c.pdfUri = $uri
MERGE (s:Supplier {name: 'Acme Ltd'})
MERGE (c)-[:SIGNED_WITH]->(s)
WITH c
UNWIND $cites AS id
MERGE (d:Contract {id: id})
MERGE (c)-[:CITES]->(d)` },
        find: { title: 'Id lists, size', tab: 'Find', lang: 'cypher', src: `
// lists that look like hidden edges
CALL db.schema.nodeTypeProperties()
YIELD nodeType, propertyName, propertyTypes
WHERE propertyName =~ '.+(Ids|_ids|List)'
RETURN nodeType, propertyName, propertyTypes;

// how long do the strings get?
MATCH (c:Contract)
RETURN max(size(c.body)), avg(size(c.body))` },
      },
      scene: {
        heavy: panel(-190, 0, 'Contract C-17', ['title: Hosting terms', 'pdf: <18 MB of bytes>', "supplier: 'Acme Ltd'", "cites: ['C-03', 'C-09']", 'reads: [41, 38, 55, ...]'], { w: 200 }),
        other: panel(170, 30, 'Contract C-22', ['title: Support plan', "supplier: 'ACME Ltd.'", "cites: ['C-03']"], { w: 180 }),
        v1: node(50, -130, 'record 1'), v2: node(170, 0, 'record 2'), v3: node(290, 130, 'record 3'), vh: edge('heavy', 'v1', 'pdf'), v12: edge('v1', 'v2', 'next'), v23: edge('v2', 'v3', 'next'),
        c17: node(-120, 20, 'C-17'), c03: node(90, 140, 'C-03'), c09: node(-120, 180, 'C-09'), acme: node(90, -110, 'Acme Ltd'), c22: node(270, 10, 'C-22'),
        s1: edge('c17', 'acme', 'SIGNED_WITH'), s2: edge('c22', 'acme', 'SIGNED_WITH'), q1: edge('c17', 'c03', 'CITES'), q2: edge('c17', 'c09', 'CITES'), q3: edge('c22', 'c03', 'CITES'),
        blob: slab(-290, -120, 'Object store', { a: 105, b: 80, h: 30 }), ts: slab(-300, 130, 'Metrics store', { a: 105, b: 80, h: 30 }),
        chunk: node(270, 175, 'Chunk 4'), pc: edge('c03', 'chunk', 'HAS_CHUNK'), cb: edge('c17', 'blob', '', { dash: true }), cm: edge('c17', 'ts', '', { dash: true }),
      },
      steps: [
        { title: 'The contract that holds it all', kind: 'Symptom', add: 'heavy other', code: 'bad', state: 'heavy:row1:row2:row3:row4',
          body: `A contract assistant loads each document as one node: the PDF, the supplier name, the ids of cited contracts, and a daily read count.\n\nThe graph has thousands of nodes and almost no edges. It behaves as a document store with an unusual query language.` },
        { title: 'A list of ids is a hidden edge', kind: 'Avoid', code: 'bad', focus: '3-4', add: 'c03', move: { c03: [10, 170] }, state: 'heavy:row2:row3 other:row1:row2 c03:ghost', tags: [['c03', 'who cites me?', { dx: 130, dy: 10, tone: 'bad' }]],
          body: `"Who else cites C-03?" means reading the \`cites\` list of **every** contract. There is no edge to follow back.\n\nThe same goes for the supplier. The two contracts already spell it differently, and a string cannot be corrected once or linked to an address. A value that other things have in common is usually a node.` },
        { title: 'Blobs and growing arrays', kind: 'Avoid', code: 'bad', focus: '2,5', drop: 'c03 other', add: 'v1 v2 v3 vh v12 v23', state: 'heavy:row1:row4 v1:found v2:found v3:found vh:hot v12:hot v23:hot', tags: [['heavy', 'one lock per counter update', { dx: 0, dy: -34, tone: 'bad' }]],
          facts: { title: 'Neo4j block format', rows: [['Up to about 31 B', 'per value', 'inline'], ['Larger values', 'own file', 'extra read'], ['Above 8,192 B', 'per value', 'chained records', true]], note: 'From the store formats page.' },
          body: `The PDF is stored away from the node and split into linked records. Backups and memory carry them too.\n\nThe counter array is worse: each update writes a new, longer value and locks the contract. Readers of the text and writers of the metric now share one record.` },
        { title: 'Split by how it is used', kind: 'Prefer', code: 'good', focus: '2-4,8', drop: 'heavy v1 v2 v3', add: 'c17 c03 c09 acme c22 s1 s2 q1 q2 q3 blob ts cb cm', move: { c03: [90, 140] }, state: 'c17:found c22:active c03:active q1:hot q3:hot', run: 'c22 c03', tags: [['blob', 'c.pdfUri points here', { dy: -48, tone: 'good' }]],
          body: `Things you ask about become nodes. References become edges, so "who cites C-03?" is one hop. The PDF goes to object storage and the node keeps its URI. Counters go to a metrics store.\n\nThe node keeps small facts that **describe** it.` },
        { title: 'Four questions for a property', kind: 'Rule of thumb', code: 'find', focus: '2-5', state: 'c17:active acme:active s1:hot s2:hot', run: 'c17 acme c22',
          facts: { title: 'Where should it live?', rows: [['Shared or linked?', 'supplier', 'node'], ['Refers to a record?', 'cites', 'edge'], ['Large and opaque?', 'pdf', 'object store'], ['Grows with time?', 'reads', 'metrics store']] },
          body: `Ask these in a review. In production, look for list properties named after other records, and measure how long strings get.\n\nDo not split everything. A title or a status as its own node adds hops and helps nobody. Embed by default, and extract when a query needs to **meet** at the value.` },
        { title: 'Text and vectors for RAG', kind: 'Judgement', code: 'good', drop: 'ts', add: 'chunk pc', state: 'chunk:found pc:new c03:active', tags: [['chunk', 'text + embedding', { dy: -58, tone: 'good' }]],
          body: `Passages for an LLM are a fair exception. Store the chunk text and its embedding on a small \`Chunk\` node, so one query can search, traverse and return the evidence.\n\nKeep them off the \`Contract\` node. A short list that is only displayed, such as tags, can also stay a property.` },
      ],
      quiz: { q: 'A Device node stores its last 90 days of temperature readings as an array. Analysts chart them. Engineers ask which devices share a faulty supplier. What is the best design?', options: ['Create a Reading node per sample, chained by NEXT', 'Keep the array and add an index on it for charts', 'Send readings to a time series store, link suppliers', 'Move both the readings and supplier to a document store'], answer: 2, why: 'The charts never traverse, so readings belong in a store built for them. The supplier question is about shared connections, which is graph work. A node per reading adds volume with no path to follow.' },
      sources: [['Neo4j: worst practices for BLOBs', 'https://neo4j.com/blog/cypher-and-gql/dark-side-neo4j-worst-practices/'], ['Neo4j: store formats', 'https://neo4j.com/docs/operations-manual/current/database-internals/store-formats/'], ['Azure Cosmos DB: graph modeling', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'cartesian-explosions', title: 'Cartesian Explosions',
      code: {
        cross: { title: 'No link', tab: 'Cross', lang: 'cypher', tone: 'bad', src: `
// every service paired with every team
MATCH (s:Service), (t:Team)
RETURN s.name, t.name` },
        bad: { title: 'Stacked', tab: 'Stack', lang: 'cypher', tone: 'bad', src: `
MATCH (s:Service {name: 'checkout'})
OPTIONAL MATCH (s)<-[:ON]-(a:Alert)
OPTIONAL MATCH (s)<-[:TO]-(d:Deploy)
RETURN s.name,
       count(a) AS alerts,   // 6, not 3
       count(d) AS deploys   // 6, not 2` },
        good: { title: 'Subqueries', tab: 'Split', lang: 'cypher', tone: 'good', src: `
MATCH (s:Service {name: 'checkout'})
RETURN s.name,
  COUNT { (s)<-[:ON]-(:Alert) } AS alerts,
  COLLECT {
    MATCH (s)<-[:TO]-(d:Deploy)
    RETURN d.version
  } AS deploys` },
        collect: { title: 'Collect', tab: 'Fold', lang: 'cypher', tone: 'good', src: `
MATCH (s:Service {name: 'checkout'})
OPTIONAL MATCH (s)<-[:ON]-(a:Alert)
WITH s, collect(a) AS alerts  // back to 1 row
OPTIONAL MATCH (s)<-[:TO]-(d:Deploy)
RETURN s.name, alerts,
       collect(d) AS deploys` },
      },
      scene: {
        s1: node(-240, -110, 'checkout'), s2: node(-240, 20, 'ledger'), s3: node(-240, 150, 'search'), t1: node(60, -50, 'Payments'), t2: node(60, 100, 'Platform'),
        x1: edge('s1', 't1', '', { dash: true, arrow: false }), x2: edge('s1', 't2', '', { dash: true, arrow: false }), x3: edge('s2', 't1', '', { dash: true, arrow: false }), x4: edge('s2', 't2', '', { dash: true, arrow: false }), x5: edge('s3', 't1', '', { dash: true, arrow: false }), x6: edge('s3', 't2', '', { dash: true, arrow: false }),
        svc: node(-90, 10, 'checkout'), a1: node(-280, -120, 'Alert 1'), a2: node(-300, 10, 'Alert 2'), a3: node(-280, 140, 'Alert 3'), d1: node(-60, -160, 'v41'), d2: node(-60, 175, 'v42'),
        e1: edge('a1', 'svc', 'ON'), e2: edge('a2', 'svc', 'ON'), e3: edge('a3', 'svc', 'ON'), f1: edge('d1', 'svc', 'TO'), f2: edge('d2', 'svc', 'TO'),
        rows1: panel(190, 0, 'rows after alerts', ['Alert 1', 'Alert 2', 'Alert 3'], { w: 150 }),
        rows2: panel(190, 0, 'rows after deploys', ['Alert 1   v41', 'Alert 1   v42', 'Alert 2   v41', 'Alert 2   v42', 'Alert 3   v41', 'Alert 3   v42'], { w: 160 }),
        prof: panel(190, 0, 'PROFILE, rows', ['find service: 1', 'match alerts: 3', 'match deploys: 6'], { w: 170 }),
        rows3: panel(190, 0, 'one row', ['alerts: 3', 'deploys: [v41, v42]'], { w: 170 }),
      },
      steps: [
        { title: 'Two patterns with no link', kind: 'Avoid', add: 's1 s2 s3 t1 t2 x1 x2 x3 x4 x5 x6', code: 'cross', focus: '2', state: 'x1:hot x2:hot x3:hot x4:hot x5:hot x6:hot', tags: [['t1', '3 × 2 = 6 pairs', { dx: 110, dy: -60, tone: 'bad' }]],
          body: `A comma between two patterns that share no variable pairs everything with everything. This is a **Cartesian product**.\n\nSix pairs are harmless. With 5,000 services and 400 teams it is two million rows. Often the author meant \`(s)-[:OWNED_BY]->(t)\` and left out the edge.` },
        { title: 'A clause passes rows on', kind: 'How it works', drop: 's1 s2 s3 t1 t2', add: 'svc a1 a2 a3 d1 d2 e1 e2 e3 f1 f2 rows1', code: 'bad', focus: '1-2', state: 'svc:active a1:active a2:active a3:active e1:hot e2:hot e3:hot rows1:row0:row1:row2 d1:out d2:out f1:out f2:out',
          body: `The second form is harder to spot. An incident page wants a service with its alerts and its deploys.\n\nCypher feeds each clause a table of rows. The first \`OPTIONAL MATCH\`, Cypher's outer join, finds three alerts. One row has become **three**, and the next clause runs once for each.` },
        { title: 'The second branch multiplies', kind: 'Avoid', code: 'bad', focus: '3', drop: 'rows1', add: 'rows2', state: 'svc:active d1:active d2:active f1:hot f2:hot rows2:row0:row1:row2:row3:row4:row5',
          body: `Two deploys match for each of three alerts, so there are six rows. Alerts and deploys have nothing to do with each other, but every combination is now in the result.\n\nAdd a third branch and it multiplies again.`,
          facts: { title: 'Rows for one busy service', rows: [['Alerts', 'branch 1', '40'], ['Deploys', 'branch 2', '40 × 30 = 1,200'], ['Runbooks', 'branch 3', '1,200 × 20 = 24,000', true]] } },
        { title: 'The totals are wrong as well', kind: 'Bad outcome', code: 'bad', focus: '5-6', state: 'rows2:row0:row1 a1:found e1:hot svc:active', tags: [['rows2', 'Alert 1 counted twice', { dy: -30, tone: 'bad' }]],
          body: `\`count(a)\` counts rows, so three alerts are reported as six. A dashboard shows this with no error.\n\n\`count(DISTINCT a)\` repairs the number but not the work: all the rows are still built first. With \`sum()\`, \`DISTINCT\` can be wrong too, because two real amounts may be equal.` },
        { title: 'Give each branch its own scope', kind: 'Prefer', code: 'good', focus: '3-7', drop: 'rows2', add: 'rows3', state: 'svc:found rows3:row0:row1 a1:active a2:active a3:active d1:active d2:active',
          body: `A \`COUNT\` or \`COLLECT\` subquery runs one branch, returns one value, and leaves the row count alone. The work becomes 3 **plus** 2.\n\nThe older style also works: \`collect()\` after each match, in the Fold tab, folds the rows back to one before the next branch starts.` },
        { title: 'Catch it before production', kind: 'Detect', code: 'bad', focus: '2-3', drop: 'rows3', add: 'prof', state: 'svc:active prof:row2 d1:active d2:active f1:hot f2:hot', facts: { title: 'What to look for', rows: [['CartesianProduct', 'in EXPLAIN', 'disconnected'], ['03N90', 'notification', 'disconnected'], ['Rows that jump', 'in PROFILE', 'stacked', true]] },
          body: `Neo4j warns about disconnected patterns. Stacked branches are connected, so expect **no warning**: read the \`Rows\` column in \`PROFILE\`.\n\nA product is fine when each side returns one row, such as finding a user and a role by unique key before linking them.`,
          note: ['In a review', 'Two OPTIONAL MATCH clauses from the same node, each able to return many rows, deserve a question.'] },
      ],
      quiz: { q: 'A customer page stacks OPTIONAL MATCH for orders, tickets and devices. It is slow only for large customers, and order totals are too high. What is the right repair?', options: ['Compute each branch in its own subquery', 'Add DISTINCT to every aggregate returned', 'Index the order, ticket and device keys', 'Put a LIMIT on the final result of the page'], answer: 0, why: 'Both symptoms come from the row multiplication. DISTINCT hides part of the wrong totals after the work is done, indexes do not change the number of rows, and LIMIT applies after the aggregation.' },
      sources: [['Neo4j: Cartesian product notification', 'https://neo4j.com/docs/status-codes/current/notifications/all-notifications/'], ['Neo4j: COLLECT subqueries', 'https://neo4j.com/docs/cypher-manual/current/subqueries/collect/'], ['Neo4j: OPTIONAL MATCH', 'https://neo4j.com/docs/cypher-manual/current/clauses/optional-match/']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'lock-contention', title: 'Lock Contention',
      code: {
        bad: { title: 'Contended', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
// 8 workers, events in arrival order
UNWIND $events AS e
MATCH (u:User {id: e.user})
MATCH (g:Gateway {id: e.gateway})
MERGE (u)-[:SIGNED_IN_TO]->(g)
SET u.lastSeen = e.at,
    g.signIns = g.signIns + 1  // everyone waits` },
        good: { title: 'Ordered', tab: 'Good', lang: 'python', tone: 'good', src: `
def write(tx, rows):
    tx.run("""
      UNWIND $rows AS e
      MATCH (u:User {id: e.user})
      SET u.lastSeen = e.at
    """, rows=rows).consume()

for batch in chunks(events, 1000):
    # every worker locks in the same order
    rows = sorted(batch,
                  key=lambda e: e["user"])
    # retries transient errors
    session.execute_write(write, rows)` },
        parts: { title: 'Bucket pairs', tab: 'Split', lang: 'python', tone: 'good', src: `
N = 8
def bucket(key):
    return zlib.crc32(key.encode()) % N

# load_pair(p) writes the edges whose source is
# in bucket p[0] and whose target is in p[1]
for shift in range(N):
    # in one round no bucket is used twice
    pairs = [(s, (s + shift) % N)
             for s in range(N)]
    with ThreadPoolExecutor(N) as pool:
        list(pool.map(load_pair, pairs))` },
        find: { title: 'Who waits?', tab: 'Find', lang: 'cypher', src: `
SHOW TRANSACTIONS
YIELD transactionId, status, elapsedTime,
      activeLockCount, currentQueryId,
      currentQuery
WHERE status STARTS WITH 'Blocked'
RETURN *;

// needs admin rights, Enterprise Edition
CALL dbms.listActiveLocks('query-614')` },
      },
      scene: {
        w1: slab(-245, -125, 'Worker 1', { a: 105, b: 85, h: 30 }), w2: slab(-245, 125, 'Worker 2', { a: 105, b: 85, h: 30 }),
        ana: node(10, -120, 'Ana'), ben: node(10, 120, 'Ben'), gw: node(240, 0, 'vpn-gw'),
        p1: edge('w1', 'ana', 'holds'), p2: edge('w2', 'ben', 'holds'), q1: edge('w1', 'ben', 'waits', { dash: true, at: 0.3 }), q2: edge('w2', 'ana', 'waits', { dash: true, at: 0.3 }),
        q3: edge('w2', 'ana', 'waits', { dash: true }),
        sa: edge('ana', 'gw', 'SIGNED_IN_TO'),
        cat: node(240, 120, 'Cal'), dee: node(240, -120, 'Dee'), p3: edge('w1', 'dee', '', { bend: -75 }), p4: edge('w2', 'cat', '', { bend: 75 }),
        h1: edge('w1', 'gw', 'holds', { at: 0.3 }), h2: edge('w2', 'gw', 'waits', { dash: true, at: 0.3 }),
        txs: panel(225, 0, 'SHOW TRANSACTIONS', ['tx-61  Running', 'tx-62  Blocked', 'tx-63  Blocked'], { w: 170 }),
        log: panel(225, 0, 'driver log', ['commit   812 ms', 'commit   1,940 ms', 'DeadlockDetected', 'retry 1  commit'], { w: 170 }),
      },
      steps: [
        { title: 'More workers, less throughput', kind: 'Symptom', add: 'w1 w2 ana ben log', state: 'log:row2',
          body: `A security team streams sign-in events into a graph. One worker keeps up on quiet days. They move to eight, throughput falls, and the log fills with deadlock errors.\n\nReads are fine. The CPU is mostly idle. The workers are **waiting for each other**.` },
        { title: 'A write holds its nodes', kind: 'Cause', drop: 'log', add: 'gw p1 q3 sa', code: 'bad', focus: '6', state: 'w1:active ana:found p1:hot q3:hot sa:new', tags: [['ana', 'locked until commit', { dy: -52, tone: 'accent' }]],
          body: `Neo4j locks a node when you change one of its properties. Creating an edge on an ordinary node locks **both ends**. The lock lasts until the transaction ends.\n\nWorker 2 wants Ana as well, so it waits. A long transaction makes everyone behind it slow.` },
        { title: 'Everyone needs the gateway', kind: 'Avoid', code: 'bad', focus: '5,7', drop: 'p1 q3 sa', add: 'h1 h2', state: 'gw:found h1:hot h2:hot w1:active', tags: [['gw', 'signIns + 1', { dy: -58, tone: 'bad' }]],
          facts: { title: 'Lock on a dense gateway', rows: [['CREATE an edge', 'shared', 'parallel'], ['MERGE a new edge', 'exclusive', 'queue'], ['SET a property', 'exclusive', 'queue', true]], note: 'Neo4j. Other engines differ.' },
          body: `The counter on \`vpn-gw\` forces every worker through one lock, one at a time.\n\nNeo4j lets several transactions **create** edges on a dense node together, but \`MERGE\` and \`SET\` give that up. Count edges when you read, or total the counter in one separate job.` },
        { title: 'Two workers, opposite order', kind: 'Avoid', code: 'bad', focus: '1-2', drop: 'gw', add: 'p1 p2 q1 q2', state: 'w1:active w2:active ana:found ben:found p1:hot p2:hot q1:hot q2:hot', tags: [['ben', 'DeadlockDetected', { dx: 130, dy: -30, tone: 'bad' }]],
          body: `Worker 1 holds Ana and wants Ben. Worker 2 holds Ben and wants Ana. Neither can move: a **deadlock**.\n\nNeo4j notices and ends one transaction with a transient error. An ordinary wait is different. The lock timeout is off by default, so a blocked query can wait without limit.` },
        { title: 'Same order, short, with retry', kind: 'Prefer', code: 'good', focus: '8-13', drop: 'p2 q1 q2', add: 'q3', state: 'w1:active ana:found p1:hot q3:hot', tags: [['ana', 'everyone starts here', { dx: 60, dy: -52, tone: 'good' }]],
          body: `If all workers take users in the same order, one waits briefly and a cycle cannot form. Small batches shorten the wait. A bounded retry with a pause handles the rest: the driver's \`execute_write\` does this for transient errors.\n\nSorting helps less with \`MERGE\`, which takes locks out of order.` },
        { title: 'Give each worker its own nodes', kind: 'Prefer', code: 'parts', focus: '7-12', drop: 'q3', add: 'p2 cat dee p3 p4', state: 'w1:active w2:active p1:new p2:new p3:new p4:new', tags: [['dee', 'partition 0', { dy: -56, tone: 'good' }], ['cat', 'partition 1', { dy: 72, tone: 'good' }]],
          body: `The stronger fix is to share nothing. Partition by user id, so two workers never touch the same user.\n\nFor edges both ends matter. Bucket sources and targets, then run together only the bucket pairs that have **no source and no target in common**. Neo4j engineers call this "mix and batch".`,
          note: ['Limit', 'If both ends are the same kind of node, a source bucket can equal another pair\'s target. That needs a different schedule.'] },
        { title: 'Measure, then decide', kind: 'Detect', code: 'find', focus: '1-6', drop: 'dee cat p2', add: 'txs q3', state: 'txs:row1:row2 w1:active ana:found p1:hot q3:hot',
          body: `List blocked transactions while it is slow, and count deadlock retries. The occasional retry is normal. A steady stream means the write pattern is wrong.\n\nIf one worker keeps up with peak load, use one worker. A **single writer** has no contention and is far easier to operate.` },
      ],
      quiz: { q: 'A parallel import of BOUGHT edges fails with frequent deadlocks. Retries now hide the errors, but the load takes three times longer than planned. What next?', options: ['Raise the retry limit and lengthen the backoff', 'Partition so no two workers share a customer or product', 'Put the whole import in one large transaction', 'Double the worker count to make up the lost time'], answer: 1, why: 'Every retry is work done twice. Removing the overlap removes the cause. More workers add collisions, and one large transaction holds every lock until the end.' },
      sources: [['Neo4j: locks and deadlocks', 'https://neo4j.com/docs/operations-manual/current/database-internals/concurrent-data-access/'], ['Neo4j: mix and batch loading', 'https://neo4j.com/blog/developer/mix-and-batch-relationship-load/'], ['Neo4j Python driver: transactions', 'https://neo4j.com/docs/python-manual/current/transactions/']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'redundant-edges', title: 'Redundant Edges',
      code: {
        bad: { title: 'Twice', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
// one fact, written twice
MATCH (a:Vpc {id: 'vpc-a'})
MATCH (b:Vpc {id: 'vpc-b'})
CREATE (a)-[:PEERED_WITH]->(b),
       (b)-[:PEERED_WITH]->(a)` },
        good: { title: 'Once', tab: 'Good', lang: 'cypher', tone: 'good', src: `
MATCH (a:Vpc {id: 'vpc-a'})
MATCH (b:Vpc {id: 'vpc-b'})
MERGE (a)-[:PEERED_WITH]-(b);

// no arrow: matches from either end
MATCH (:Vpc {id: 'vpc-b'})-[:PEERED_WITH]-(p)
RETURN p.id` },
        path: { title: 'Path', tab: 'Path', lang: 'cypher', tone: 'good', src: `
MATCH (u:User {name: 'Ana'})
RETURN EXISTS {
  (u)-[:MEMBER_OF]->(:Group)
     -[:GRANTS]->(:Bucket {name: 'payroll'})
} AS allowed` },
        rebuild: { title: 'Rebuild', tab: 'Cache', lang: 'cypher', src: `
MATCH (u:User {id: $id})
CALL (u) {
  MATCH (u)-[old:CAN_ACCESS]->()
  DELETE old
}
WITH u
MATCH (u)-[:MEMBER_OF]->()-[:GRANTS]->(b:Bucket)
WITH DISTINCT u, b
CREATE (u)-[c:CAN_ACCESS]->(b)
SET c.derivedAt = datetime(), c.rule = 'v2'` },
        find: { title: 'Checks', tab: 'Find', lang: 'cypher', src: `
// the same peering stored twice
MATCH (a:Vpc)-[:PEERED_WITH]->(b:Vpc)
WHERE elementId(a) < elementId(b)
  AND EXISTS { (b)-[:PEERED_WITH]->(a) }
RETURN a.id, b.id;

// shortcuts with no path behind them
MATCH (u:User)-[:CAN_ACCESS]->(b:Bucket)
WHERE NOT EXISTS {
  (u)-[:MEMBER_OF]->()-[:GRANTS]->(b) }
RETURN u.name, b.name` },
      },
      scene: {
        a: node(-230, -70, 'vpc-a'), b: node(30, -70, 'vpc-b'), c: node(210, 90, 'vpc-c'),
        ab: edge('a', 'b', 'PEERED_WITH', { bend: -34 }), ba: edge('b', 'a', 'PEERED_WITH', { bend: -34 }), bc: edge('b', 'c', 'PEERED_WITH', { bend: -30 }), cb: edge('c', 'b', 'PEERED_WITH', { bend: -30 }),
        one: edge('a', 'b', 'PEERED_WITH'), two: edge('b', 'c', 'PEERED_WITH'),
        ana: node(-250, 60, 'Ana'), grp: node(-60, -120, 'Finance'), pay: node(210, -20, 'payroll'), rep: node(150, -170, 'reports'),
        m: edge('ana', 'grp', 'MEMBER_OF'), g: edge('grp', 'pay', 'GRANTS'), g2: edge('grp', 'rep', 'GRANTS'),
        s: edge('ana', 'pay', 'CAN_ACCESS', { bend: 60, dash: true }), job: slab(-60, 185, 'Rebuild job', { a: 110, b: 75, h: 26 }),
      },
      steps: [
        { title: 'One fact, stored twice', kind: 'Avoid', add: 'a b c ab ba bc cb', code: 'bad', focus: '4-5', state: 'ab:hot ba:hot', tags: [['a', 'which one is true?', { dy: -62, tone: 'bad' }]],
          body: `Network peering has no direction: if A is peered with B, then B is peered with A. A property graph edge always has a direction, so someone stores **both**.\n\nIt looks thorough. It also doubles the storage and the writes, and every count of peerings is now twice the truth.` },
        { title: 'Half of a fact is deleted', kind: 'Bad outcome', drop: 'ba', code: 'bad', state: 'ab:hot b:active a:found', tags: [['b', 'b says: no peering with a', { dy: -62, tone: 'bad' }]],
          body: `A cleanup job removes one of the two edges. From A, the peering exists. From B, it does not.\n\nTwo queries that should agree now give different answers. Nothing in the database links the two copies, so nothing notices.` },
        { title: 'Store once, ignore direction', kind: 'Prefer', drop: 'ab bc cb', add: 'one two', code: 'good', focus: '3,6', state: 'b:found one:new two:new', run: 'c b a',
          body: `Keep a single edge and leave the arrow out of the pattern. Neo4j then matches it from either end. \`MERGE\` without an arrow checks both directions before creating anything.\n\nThis is for symmetric facts. If Ana follows Ben and Ben follows Ana, those are **two facts** and both edges stay.` },
        { title: 'A shortcut that outlives its path', kind: 'Avoid', drop: 'a b c', add: 'ana grp pay rep g g2 s', code: 'path', state: 'ana:found pay:found s:hot grp:out rep:out g:out g2:out', tags: [['ana', 'left Finance on Monday', { dy: 74, tone: 'bad' }]],
          body: `To speed up checks, a job once added \`CAN_ACCESS\` from Ana to payroll, copied from the group's grant. This is a **derived edge**.\n\nThen Ana left the group. The membership edge is gone, the shortcut is not. The graph still says yes, and an auditor finds it before you do.` },
        { title: 'Compute it first', kind: 'Prefer', drop: 's', add: 'm', code: 'path', focus: '3-4', state: 'ana:found grp:active pay:active m:new g:hot', run: 'ana grp pay',
          body: `Suppose Ana rejoins. Two typed hops from one user are cheap, and the answer always matches the source facts. Remove the membership and access ends in the same moment.\n\nMeasure this before adding a shortcut. Many are built for a slowness nobody has seen.` },
        { title: 'When a shortcut is right', kind: 'Trade-off', add: 's job', code: 'rebuild', focus: '3-4,9-10', state: 's:new job:active m:hot g:hot', tags: [['job', 'the only writer', { dx: 110, dy: -30, tone: 'good' }]],
          facts: { title: 'Conditions for a derived edge', rows: [['Path is long and hot', 'measured', 'yes'], ['Staleness is agreed', 'in minutes', 'yes'], ['One job owns it', 'rebuildable', 'yes'], ['Final access decision?', 'IAM', 'no', true]] },
          body: `Treat it like a cache. Use a separate type, record when and by which rule it was derived, and let **one job** replace it.\n\nSome engines change the sums. In Azure Cosmos DB for Gremlin, following an edge backwards is a cross-partition query, and Microsoft advises edges in both directions if you do it often.` },
        { title: 'Check for lies', kind: 'Detect', code: 'find', focus: '8-11', drop: 'job m', state: 's:hot ana:active pay:active', tags: [['ana', 'no path, still allowed', { dy: 74, tone: 'bad' }]],
          body: `Both faults can be found with a query. The first lists pairs stored twice. The second lists shortcuts with no path behind them.\n\nRun them on a schedule and alert on any row. In a review, ask of each edge type: is this **observed or derived**, and who removes it?` },
      ],
      quiz: { q: 'A recommendation page needs a "bought together" score that takes a four-hop aggregation. Traffic is high and day-old data is acceptable. What do you approve?', options: ['Compute the four hops live, so the score is never stale', 'Let each service add BOUGHT_WITH edges when it sees one', 'Store the score as BOUGHT_WITH in both directions', 'A nightly job that owns and rebuilds BOUGHT_WITH edges'], answer: 3, why: 'The path is long, hot and tolerant of staleness, so a derived edge pays off. A single owner that rebuilds it keeps it correct. Many writers with no cleanup is how shortcuts go stale.' },
      sources: [['Neo4j: MERGE undirected relationships', 'https://neo4j.com/docs/cypher-manual/current/clauses/merge/'], ['Neo4j: modeling designs', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/'], ['Azure Cosmos DB: edge directions', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling']],
    },
  ],
};
