import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'pg-antipatterns', title: 'Anti-patterns', lessons: [
    // ------------------------------------------------------------------
    {
      slug: 'the-supernode', title: 'The Supernode',
      real: { name: 'Instagram and the celebrity post', text: `Instagram used a Justin Bieber post as its example of a hot object. Counting its likes in the database took hundreds of milliseconds, and in the first minutes both views and likes spike. Engineers had to store the count on the post and limit how many servers asked for it at once. One very popular thing needed its own design.`,
        source: ['Instagram Engineering: Instagration Pt. 2 (archived)', 'https://web.archive.org/web/20210112134648/https://instagram-engineering.com/instagration-pt-2-scaling-our-infrastructure-to-multiple-data-centers-5745cbad7834'] },
      code: {
        bad: { title: 'Any path', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
// no type, no direction: every edge qualifies
MATCH (u:User {id: 12})
      -[*1..2]-(x:User)
RETURN DISTINCT x.id` },
        good: { title: 'Typed path', tab: 'Good', lang: 'cypher', tone: 'good', src: `
// only membership edges are followed
MATCH (u:User {id: 12})
      -[:MEMBER_OF]->(:Group)
      <-[:MEMBER_OF]-(x:User)
RETURN x.id` },
        write: { title: 'A new like', tab: 'Write', lang: 'cypher', src: `
MATCH (u:User {id: $userId})
MATCH (p:Post {id: $postId})
// new edge: exclusive lock on u and on p
MERGE (u)-[:LIKED]->(p)` },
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
        checkout: node(-260, 10, 'User 12'), team: node(-190, -160, 'Photo club'), ledger: node(30, -165, 'User 31'),
        hub: node(30, 10, 'Star post'),
        web: node(255, -130, 'User 80'), db: node(290, 20, 'User 81'), batch: node(215, 160, 'User 82'), fresh: node(-130, 165, 'New fan'),
        ct: edge('checkout', 'team', 'MEMBER_OF'), lt: edge('ledger', 'team', 'MEMBER_OF'),
        ch: edge('checkout', 'hub', 'LIKED'), lh: edge('ledger', 'hub', 'LIKED'), wh: edge('web', 'hub', 'LIKED'), dh: edge('db', 'hub', 'LIKED'), bh: edge('batch', 'hub', 'LIKED'), fh: edge('fresh', 'hub', 'LIKED'),
        report: panel(235, 20, 'degree report', ['Post      412,000', 'Place       96,000', 'Hashtag   41,000', 'Group            38'], { w: 170 }),
      },
      around: `
        team: <User 14, <User 19, <User 27, <User 44, <User 52
        hub: <User 44, <User 83, <User 85, <User 88, <User 90, <User 91, <User 94, <User 97, <User 99, <User 103, <User 108, <User 112
        User 19: Beach post
        User 27: Food club
        User 85: Food club
        User 90: Travel club
        User 97: Travel club
        User 103: Sunset post
        User 112: Sunset post
        Food club: <User 61`,
      steps: [
        { title: 'It was fast in the test graph', kind: 'Symptom', add: 'checkout team ledger ct lt', code: 'good', focus: '2-4', run: 'checkout team ledger', near: 'team', state: 'checkout:found team:active ledger:active ct:hot lt:hot',
          body: `Take a photo app like Instagram, loaded into a graph. "Who shares a group with user 12?" suggests people to follow. In the test data it touches a handful of edges and returns at once.\n\nThen the real data is loaded, with celebrity posts in it. For some users the suggestions still appear. For others the page never finishes.` },
        { title: 'One node holds the edges', kind: 'Cause', add: 'hub web db batch ch lh wh dh bh', state: 'hub:found', tags: [['hub', 'degree 412,000', { dx: -125, dy: -60, tone: 'accent' }]],
          body: `User 12 also liked one celebrity's post. That post has 412,000 likes, each one an edge. The picture has room for a few. The number of edges on a node is its **degree**. A node whose degree is far above its peers is a **supernode**, or dense node.\n\nFame is one cause. Low-variety values are another: country, status, "unknown".`,
          facts: { title: 'Degree in this graph', rows: [['User 12', 'user', '2'], ['Photo club', 'group', '38'], ['Star post', 'post', '412,000', true]], note: 'Illustrative figures. No formal threshold exists.' } },
        { title: 'One hop in, 412,000 out', kind: 'Avoid', code: 'bad', focus: '2-3', run: 'checkout hub db', near: 'hub team', state: 'checkout:active hub:found ch:hot lh:hot wh:hot dh:hot bh:hot', tags: [['hub', '412,000 edges opened', { dx: -125, dy: -60, tone: 'bad' }]],
          body: `This pattern accepts any edge in any direction, so it walks into the post and out to every fan. User 12 waits for suggestions while the database reads strangers.\n\nThe cost of a traversal is the edges it touches. A filter on the far side does not help much: each edge has to be followed before its neighbour can be rejected.` },
        { title: 'Keep the hub off the path', kind: 'Prefer', code: 'good', focus: '3-4', run: 'checkout team ledger', near: 'team', state: 'checkout:found team:active ledger:active ct:hot lt:hot hub:out web:out db:out batch:out ch:out lh:out wh:out dh:out bh:out', tags: [['team', 'degree 38', { dx: 120, dy: -30, tone: 'good' }]],
          body: `Name the edge type and direction. The same question now goes through a group with 38 edges and never opens the post.\n\nThis repairs the query. If the business question really does pass **through** the hub, such as "what else did these fans like?", the model has to change.`,
          note: ['Limit', 'Types and directions cannot help when all the hub\'s edges share one type and direction.'] },
        { title: 'Writers meet there too', kind: 'Lock effects', code: 'write', focus: '3-4', add: 'fresh fh', state: 'fresh:active hub:found fh:new ch:out lh:out wh:out dh:out bh:out web:out db:out batch:out', tags: [['hub', 'every like lands here', { dx: 40, dy: 118, tone: 'bad' }]],
          body: `In the first minutes of a celebrity post, likes arrive together and all write to one node. Neo4j has softened this: creating an edge on a dense node takes a shared lock.\n\n\`MERGE\` on a new relationship still locks **both** ends exclusively, and so does changing a property on the hub, such as a like count. The likes then queue.` },
        { title: 'Look for the outliers', kind: 'Detect', code: 'find', focus: '3-4', drop: 'web db batch fresh', add: 'report', state: 'report:row0 hub:found',
          body: `List the highest degrees, then compare each one with typical nodes of the **same label**. A maximum thousands of times above the median is a warning.\n\nIn a slow query, \`PROFILE\` shows it as an \`Expand\` step whose row count jumps.`,
          note: ['In a design review', 'Ask of every node type: how many edges will the busiest one have in two years?'] },
        { title: 'A dense node can be harmless', kind: 'Judgement', code: 'good', drop: 'report', add: 'web db batch wh dh bh', state: 'web:active hub:active wh:hot', run: 'web hub', tags: [['hub', 'a stop, not a junction', { dx: -130, dy: -65, tone: 'good' }]],
          body: `"Did user 80 like this post?" is a single hop **from** the user. A hub is fine when queries end there and writes to it are rare.\n\nWhen paths must cross it, the fixes are: turn it into a property or label, split it by time or region, or use more specific edge types. See Taming Supernodes.` },
      ],
      quiz: { q: 'A Country node has 3 million incoming LIVES_IN edges. Which finding makes it an urgent problem?', options: ['It has the highest degree of any node in the graph', 'Profile pages read a customer\'s country in one hop', 'A fraud query goes customer to country to customer', 'It was loaded once in bulk and never written since'], answer: 2, why: 'Degree alone is only a warning. The damage comes from passing through the node, because each customer then fans out to 3 million others. Ending at the hub costs one hop.' },
      sources: [['Boylan-Toomey: super node performance issues', 'https://jboylantoomey.com/post/neo4j-super-node-performance-issues'], ['Neo4j: concurrent data access', 'https://neo4j.com/docs/operations-manual/current/database-internals/concurrent-data-access/'], ['Neo4j: MERGE and concurrent relationships', 'https://neo4j.com/docs/cypher-manual/current/clauses/merge/']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'the-generic-edge', title: 'The Generic Edge',
      real: { name: 'The Facebook outage of October 2021', text: `A maintenance command took down the network that joins Facebook's data centers. Its DNS servers then became unreachable. The loss of DNS broke many of the internal tools that engineers would normally use to fix an outage. To plan for that, a map must say which links mean "cannot work without".`,
        source: ['Meta: more details about the outage', 'https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/'] },
      code: {
        bad: { title: 'Hidden meaning', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
MATCH (:Service {name: 'debug-tools'})
      (()-[r:RELATED_TO]->()
        WHERE r.kind = 'depends_on'){1,5}
      (d:Service)
RETURN DISTINCT d.name` },
        good: { title: 'Typed edges', tab: 'Good', lang: 'cypher', tone: 'good', src: `
MATCH (:Service {name: 'debug-tools'})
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
        checkout: node(-60, 0, 'Debug tools'), ledger: node(170, -120, 'DNS'), fx: node(200, 90, 'Backbone'), team: node(-270, -90, 'Network team'), region: node(-260, 110, 'Data center 1'), run: node(-10, 185, 'Runbook 12'), cart: node(-60, -170, 'Log viewer'), sim: edge('checkout', 'cart', 'SIMILAR_TO'),
        gl: edge('checkout', 'ledger', 'RELATED_TO'), gf: edge('checkout', 'fx', 'RELATED_TO'), gt: edge('checkout', 'team', 'RELATED_TO'), gr: edge('checkout', 'region', 'RELATED_TO'), gb: edge('checkout', 'run', 'RELATED_TO'),
        dl: edge('checkout', 'ledger', 'DEPENDS_ON'), df: edge('checkout', 'fx', 'DEPENDS_ON'), dt: edge('checkout', 'team', 'OWNED_BY'), dr: edge('checkout', 'region', 'RUNS_IN'), db: edge('checkout', 'run', 'DOCUMENTED_IN'),
        kinds: panel(-215, -175, 'r.kind', ['depends_on    2,140', 'dependsOn       310', 'DEPENDS-ON       45'], { w: 180 }),
      },
      around: `
        ledger: <Mail gateway, <Chat, <Login, <Name server 2
        fx: <Edge router 3, <Edge router 7, <Peering 12, <Data center 2
        team: <Edge router 3, <Config store, <On-call rota
        region: <Rack 14, <Rack 15, <Photo store, Power feed B
        run: Wiki, On-call rota
        Data center 2: <Rack 40, <Video store
        Chat: Chat team
        Login: User store
        Rack 14: <host-17, <host-22
        Photo store: Image cache
        Config store: Audit log`,
      steps: [
        { title: 'Every line says the same thing', kind: 'Symptom', add: 'checkout ledger fx team region run gl gf gt gr gb', state: 'checkout:active',
          body: `Put yourself on call that day. The backbone is down, and you ask an incident copilot: what do our debug tools need in order to run?\n\nIts service map has one relationship type, \`RELATED_TO\`. The debug tools have five links, and everything around them is linked the same way. The graph cannot say which ones matter without opening each edge. This map is illustrative, not Facebook's own.` },
        { title: 'The meaning is in a property', kind: 'Avoid', code: 'bad', focus: '2-3', state: 'checkout:found gl:hot gf:hot gt:hot gr:hot gb:hot', tags: [['checkout', '5 edges opened, 2 useful', { dx: -20, dy: -85, tone: 'bad' }]],
          body: `The real type sits in \`r.kind\`. To find dependencies, the query expands every edge, reads the property, and throws most of them away. It repeats that at each hop.\n\nThe waste grows with the node's degree. On a busy node it turns a small question into a large scan.` },
        { title: 'Spelling drifts, answers shrink', kind: 'Bad outcome', code: 'bad', focus: '3', drop: 'team gt', add: 'kinds', state: 'kinds:row1 checkout:active fx:active gf:hot ledger:ghost gl:out', tags: [['ledger', 'stored as dependsOn', { dy: -62, tone: 'bad' }]],
          body: `Two pipelines write the property in different spellings. The filter on \`depends_on\` misses DNS, and no error is raised.\n\nThe on-call engineer is told that the debug tools need only the backbone. Nobody prepares for losing DNS, and the tools fail when they are needed. A **missing row** in an impact analysis is worse than a slow one.` },
        { title: 'Put the meaning in the type', kind: 'Prefer', code: 'good', focus: '2', drop: 'kinds gl gf gr gb', add: 'team dl df dt dr db', state: 'checkout:found ledger:active fx:active dl:new df:new', run: 'checkout ledger',
          body: `Give each meaning its own relationship type. The database can now select edges by type before following them. Neo4j's block format keeps a dense node's edges sorted by type and direction.\n\nReaders gain too: the pattern in the query is the sentence you would say aloud.` },
        { title: 'Do not swing to the other end', kind: 'Rule of thumb', code: 'good', state: 'dl:hot df:hot dt:hot dr:hot db:hot', facts: { title: 'Type or property?', rows: [['Which edges do I follow?', 'type', 'DEPENDS_ON', true], ['How strong or when?', 'property', 'since, score'], ['Which exact thing?', 'node', 'never a type']], note: 'Neo4j\'s aligned format stops at 65,536 types. Block format allows about a billion, so the reason to stay short is clarity.' },
          body: `A type like \`DEPENDS_ON_DNS\` names an instance, and queries can no longer ask for dependencies in general.\n\nAim for a short list of verbs. Keep as properties the details you filter **after** choosing the edge: \`since\`, \`weight\`, \`confidence\`.`,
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
      real: { name: 'Hidden access paths in AWS', text: `An AWS user may have no permission to read a file in S3, yet be able to launch a server that can read it. A list of permissions does not show that route. Principal Mapper, an open source tool from NCC Group, looks for it by modeling users and roles as a directed graph.`,
        source: ['NCC Group: Principal Mapper', 'https://github.com/nccgroup/PMapper'] },
      code: {
        bad: { title: 'A join', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
MATCH (u:User {name: 'dev-7'})
MATCH (ur:UserRole {userId: u.id})
MATCH (r:Role {id: ur.roleId})
RETURN r.name` },
        good: { title: 'A traversal', tab: 'Good', lang: 'cypher', tone: 'good', src: `
MATCH (:User {name: 'dev-7'})
      -[g:CAN_ASSUME]->(r:Role)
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
        tu: panel(-230, -110, 'user', ['7  dev-7', '8  ops-8'], { w: 120 }), tur: panel(0, 0, 'user_role', ['7 → 3   Jan', '8 → 3   Mar', '7 → 5   Jun'], { w: 140 }), tr: panel(230, 110, 'role', ['3  AdminRole', '5  AuditRole'], { w: 130 }),
        ana: node(-250, -70, 'dev-7'), ben: node(-250, 110, 'ops-8'),
        j1: node(0, 0, 'UserRole 7·3'), j2: node(0, 160, 'UserRole 8·3'), j3: node(0, -160, 'UserRole 7·5'),
        admin: node(250, 110, 'AdminRole'), audit: node(250, -70, 'AuditRole'),
        a1: edge('ana', 'j1', 'HAS'), b1: edge('ben', 'j2', 'HAS'), a3: edge('ana', 'j3', 'HAS'), r1: edge('j1', 'admin', 'FOR'), r2: edge('j2', 'admin', 'FOR'), r3: edge('j3', 'audit', 'FOR'),
        ea: edge('ana', 'admin', 'CAN_ASSUME', { at: 0.3 }), eb: edge('ben', 'admin', 'CAN_ASSUME'), eu: edge('ana', 'audit', 'CAN_ASSUME'),
        grant: node(0, 20, 'Grant 881'), boss: node(0, -160, 'Team lead'), tick: node(0, 185, 'CHG-4410'),
        g1: edge('ana', 'grant', 'RECEIVED'), g2: edge('grant', 'admin', 'OF_ROLE'), g3: edge('boss', 'grant', 'APPROVED'), g4: edge('grant', 'tick', 'UNDER'),
      },
      steps: [
        { title: 'Three tables to import', kind: 'Starting point', add: 'tu tur tr', state: 'tur:row0:row1:row2', code: 'bad',
          body: `A security team must answer an auditor: who can reach the admin role? They export AWS access data to load into a graph. The export has users, roles, and a **join table** that pairs them.\n\nThe import job is written the quick way: for each table a label, for each row a node. The records here are illustrative.` },
        { title: 'One node per row, no edges', kind: 'Avoid', drop: 'tu tur tr', add: 'ana ben j1 j2 j3 admin audit', code: 'bad', focus: '2-3', state: 'j1:found j2:found j3:found', tags: [['j3', 'userId: 7, roleId: 5', { dy: -58, tone: 'bad' }]],
          body: `The nodes are all there and nothing connects them. The links are still **foreign keys**, now stored as properties called \`userId\` and \`roleId\`.\n\nEach hop is a lookup by value, the same work a relational join does. The auditor's question is no easier than before. You have paid for a graph database and kept the joins.` },
        { title: 'Edges added, join node kept', kind: 'Still a table', add: 'a1 b1 a3 r1 r2 r3', run: 'ana j3 audit', state: 'ana:active audit:active j3:found a3:hot r3:hot', tags: [['j3', 'carries nothing of its own', { dy: -52, tone: 'bad' }]],
          body: `Someone adds relationships but keeps the join table as a label. It works, and every question now takes two hops where one would do.\n\nA chain of five roles becomes ten hops. The graph also holds one extra node per grant, and the auditor sees diagrams full of boxes nobody can name.` },
        { title: 'The join row becomes an edge', kind: 'Prefer', drop: 'j1 j2 j3', add: 'ea eb eu', code: 'good', focus: '2-3', run: 'ana audit', state: 'ana:found audit:active admin:active ea:new eu:new eb:new',
          body: `A pure join row states that two things are related. That is what an edge is for. Extra columns such as the grant date become **properties of the edge**.\n\nThe pattern now reads as the question: dev-7 can assume AuditRole. Principal Mapper draws the same picture, with users and roles as nodes and access between them as edges.` },
        { title: 'Find the leftovers', kind: 'Detect', code: 'find', focus: '3-6', state: 'ana:active admin:active audit:active', facts: { title: 'Signs of a copied schema', rows: [['Isolated nodes', 'whole label', 'missing edges', true], ['userId, role_id', 'property', 'hidden edge'], ['UserRole, OrderItem', 'label', 'check it'], ['MATCH on a.x = b.y', 'query', 'a join']] },
          body: `Run the query and look for labels where most nodes have no edges at all. Then list properties that look like keys to **other** records.\n\nKeep a node's own source key. You need it to reload and trace data. The smell is a key that points somewhere else.` },
        { title: 'When the middle node is right', kind: 'Judgement', drop: 'ben audit ea eb eu', add: 'grant boss tick g1 g2 g3 g4', code: 'good', state: 'grant:found g3:new g4:new', tags: [['grant', 'has its own edges', { dx: 135, dy: -45, tone: 'good' }]],
          body: `Now the auditor asks who approved dev-7's admin access, and under which change ticket. The grant relates to four things, and an edge can only join two.\n\nMake it a node, and name it for the business event: \`Grant\`, never \`UserRole\`. The test is whether **something else needs to point at it**.` },
      ],
      quiz: { q: 'You review a model with an OrderItem node between Order and Product. It holds quantity and price. Returns must reference a specific item. What do you advise?', options: ['Replace it with an edge, since it came from a join table', 'Keep it, because returns need something to point at', 'Move the quantity and price onto the Product node', 'Keep it, but store orderId and productId on it as well'], answer: 1, why: 'Quantity and price alone would fit on an edge. The return needs a target, and in a property graph an edge cannot point at another edge, so the item earns its node.' },
      sources: [['Neo4j: modeling designs', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/'], ['Neo4j: data modeling pitfalls', 'https://neo4j.com/blog/graph-data-science/data-modeling-pitfalls/'], ['Neo4j: built-in procedures', 'https://neo4j.com/docs/operations-manual/current/reference/procedures/']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'everything-in-properties', title: 'Everything in Properties',
      real: { name: 'CUAD: 510 contracts, read by hand', text: `Lawyers at large US firms typically bill $500 to $900 an hour, and much contract review is searching for a few clauses in hundreds of pages. CUAD is a public dataset built to train models for that search: more than 500 contracts with over 13,000 expert labels. A file stored whole does not answer the lawyer's question.`,
        source: ['CUAD paper, Hendrycks et al. 2021', 'https://arxiv.org/abs/2103.06268'] },
      code: {
        bad: { title: 'Heavy node', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
MERGE (c:Contract {id: 'C-17'})
SET c.pdf      = $bytes,
    c.supplier = 'Harbor Ltd',
    c.cites    = ['C-03', 'C-09'],
    c.reads    = c.reads + $readsToday` },
        good: { title: 'Light node', tab: 'Good', lang: 'cypher', tone: 'good', src: `
MERGE (c:Contract {id: 'C-17'})
SET c.title = $title, c.pdfUri = $uri
MERGE (s:Supplier {name: 'Harbor Ltd'})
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
        heavy: panel(-190, 0, 'Contract C-17', ['title: Hosting terms', 'pdf: <18 MB of bytes>', "supplier: 'Harbor Ltd'", "cites: ['C-03', 'C-09']", 'reads: [41, 38, 55, ...]'], { w: 200 }),
        other: panel(170, 30, 'Contract C-22', ['title: Support plan', "supplier: 'HARBOR Limited'", "cites: ['C-03']"], { w: 180 }),
        v1: node(50, -130, 'record 1'), v2: node(170, 0, 'record 2'), v3: node(290, 130, 'record 3'), vh: edge('heavy', 'v1', 'pdf'), v12: edge('v1', 'v2', 'next'), v23: edge('v2', 'v3', 'next'),
        c17: node(-120, 20, 'C-17'), c03: node(90, 140, 'C-03'), c09: node(-120, 180, 'C-09'), acme: node(90, -110, 'Harbor Ltd'), c22: node(270, 10, 'C-22'),
        s1: edge('c17', 'acme', 'SIGNED_WITH'), s2: edge('c22', 'acme', 'SIGNED_WITH'), q1: edge('c17', 'c03', 'CITES'), q2: edge('c17', 'c09', 'CITES'), q3: edge('c22', 'c03', 'CITES'),
        blob: slab(-290, -120, 'Object store', { a: 105, b: 80, h: 30 }), ts: slab(-300, 130, 'Metrics store', { a: 105, b: 80, h: 30 }),
        chunk: node(270, 175, 'Exclusivity'), pc: edge('c03', 'chunk', 'HAS_CHUNK'), cb: edge('c17', 'blob', '', { dash: true }), cm: edge('c17', 'ts', '', { dash: true }),
      },
      around: `
        acme: <C-40, <C-44, <C-51, Harbor Group
        c22: Support team, C-31
        c17: IT department
        c03: Cloud North, Legal team
        c09: Cloud North, C-12
        C-40: C-52, Finance team
        C-44: Legal team
        C-31: Dock Systems
        C-12: C-60
        C-51: Finance team
        Harbor Group: <Harbor Labs
        Harbor Labs: <C-66`,
      steps: [
        { title: 'The contract that holds it all', kind: 'Symptom', add: 'heavy other', code: 'bad', state: 'heavy:row1:row2:row3:row4',
          body: `A lawyer asks a contract assistant: "If we end C-03, which other contracts are affected?" The assistant stores each document as one node: the PDF, the supplier name, the ids of cited contracts, and a daily read count.\n\nThere are thousands of nodes and almost no edges, so it cannot say. A person has to read. These contracts are made up.` },
        { title: 'A list of ids is a hidden edge', kind: 'Avoid', alone: true, code: 'bad', focus: '3-4', add: 'c03', move: { c03: [10, 170] }, state: 'heavy:row2:row3 other:row1:row2 c03:ghost', tags: [['c03', 'who cites me?', { dx: 130, dy: 10, tone: 'bad' }]],
          body: `"Who else cites C-03?" means reading the \`cites\` list of **every** contract. There is no edge to follow back.\n\nThe same goes for the supplier. The two contracts already spell it differently, so the lawyer finds one and misses the other. A string cannot be corrected once or linked to an address. A value that other things have in common is usually a node.` },
        { title: 'Blobs and growing arrays', kind: 'Avoid', code: 'bad', focus: '2,5', drop: 'c03 other', add: 'v1 v2 v3 vh v12 v23', state: 'heavy:row1:row4 v1:found v2:found v3:found vh:hot v12:hot v23:hot', tags: [['heavy', 'one lock per counter update', { dx: 0, dy: -34, tone: 'bad' }]],
          facts: { title: 'Neo4j block format', rows: [['Up to about 31 B', 'per value', 'inline'], ['Larger values', 'own file', 'extra read'], ['Above 8,192 B', 'per value', 'chained records', true]], note: 'From the store formats page.' },
          body: `The PDF is stored away from the node and split into linked records. Backups and memory carry them too.\n\nThe counter array is worse: each update writes a new, longer value and locks the contract. Readers of the text and writers of the metric now share one record.` },
        { title: 'Split by how it is used', kind: 'Prefer', code: 'good', focus: '2-4,8', drop: 'heavy v1 v2 v3', add: 'c17 c03 c09 acme c22 s1 s2 q1 q2 q3 blob ts cb cm', move: { c03: [90, 140] }, state: 'c17:found c22:active c03:active q1:hot q3:hot', run: 'c22 c03', tags: [['blob', 'c.pdfUri points here', { dy: -48, tone: 'good' }]],
          body: `Things you ask about become nodes. References become edges, so "who cites C-03?" is one hop and the lawyer gets a short list to read: C-17 and C-22, out of everything here. The PDF goes to object storage and the node keeps its URI. Counters go to a metrics store.\n\nThe node keeps small facts that **describe** it.` },
        { title: 'Four questions for a property', kind: 'Rule of thumb', code: 'find', focus: '2-5', state: 'c17:active acme:active s1:hot s2:hot', run: 'c17 acme c22', near: 'acme',
          facts: { title: 'Where should it live?', rows: [['Shared or linked?', 'supplier', 'node'], ['Refers to a record?', 'cites', 'edge'], ['Large and opaque?', 'pdf', 'object store'], ['Grows with time?', 'reads', 'metrics store']] },
          body: `Ask these in a review. In production, look for list properties named after other records, and measure how long strings get.\n\nDo not split everything. A title or a status as its own node adds hops and helps nobody. Embed by default, and extract when a query needs to **meet** at the value.` },
        { title: 'Text and vectors for RAG', kind: 'Judgement', code: 'good', drop: 'ts', add: 'chunk pc', state: 'chunk:found pc:new c03:active', tags: [['chunk', 'Chunk: text + embedding', { dy: -58, tone: 'good' }]],
          body: `To find an exclusivity clause, the assistant needs the text. Passages for an LLM are a fair exception. Store the chunk text and its embedding on a small \`Chunk\` node, so one query can search, traverse and return the evidence.\n\nKeep them off the \`Contract\` node. A short list that is only displayed, such as tags, can also stay a property.` },
      ],
      quiz: { q: 'A Device node stores its last 90 days of temperature readings as an array. Analysts chart them. Engineers ask which devices share a faulty supplier. What is the best design?', options: ['Create a Reading node per sample, chained by NEXT', 'Keep the array and add an index on it for charts', 'Send readings to a time series store, link suppliers', 'Move both the readings and supplier to a document store'], answer: 2, why: 'The charts never traverse, so readings belong in a store built for them. The supplier question is about shared connections, which is graph work. A node per reading adds volume with no path to follow.' },
      sources: [['Neo4j: worst practices for BLOBs', 'https://neo4j.com/blog/cypher-and-gql/dark-side-neo4j-worst-practices/'], ['Neo4j: store formats', 'https://neo4j.com/docs/operations-manual/current/database-internals/store-formats/'], ['Azure Cosmos DB: graph modeling', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling']],
    },
    // ------------------------------------------------------------------
    {
      slug: 'cartesian-explosions', title: 'Cartesian Explosions',
      real: { name: 'The Cloudflare outage of November 2025', text: `A database permissions change made one internal query return more than double its usual rows. The extra rows were duplicates. They went into a file used by Cloudflare's bot detection, which had a limit of 200 features. The software failed, and visitors to customer sites saw error pages. A query that returns too many rows can still look normal.`,
        source: ['Cloudflare: outage on November 18, 2025', 'https://blog.cloudflare.com/18-november-2025-outage/'] },
      code: {
        cross: { title: 'No link', tab: 'Cross', lang: 'cypher', tone: 'bad', src: `
// every service paired with every team
MATCH (s:Service), (t:Team)
RETURN s.name, t.name` },
        bad: { title: 'Stacked', tab: 'Stack', lang: 'cypher', tone: 'bad', src: `
MATCH (s:Service {name: 'bot-module'})
OPTIONAL MATCH (s)<-[:ON]-(a:Alert)
OPTIONAL MATCH (s)<-[:TO]-(d:Deploy)
RETURN s.name,
       count(a) AS alerts,   // 6, not 3
       count(d) AS deploys   // 6, not 2` },
        good: { title: 'Subqueries', tab: 'Split', lang: 'cypher', tone: 'good', src: `
MATCH (s:Service {name: 'bot-module'})
RETURN s.name,
  COUNT { (s)<-[:ON]-(:Alert) } AS alerts,
  COLLECT {
    MATCH (s)<-[:TO]-(d:Deploy)
    RETURN d.version
  } AS deploys` },
        collect: { title: 'Collect', tab: 'Fold', lang: 'cypher', tone: 'good', src: `
MATCH (s:Service {name: 'bot-module'})
OPTIONAL MATCH (s)<-[:ON]-(a:Alert)
WITH s, collect(a) AS alerts  // back to 1 row
OPTIONAL MATCH (s)<-[:TO]-(d:Deploy)
RETURN s.name, alerts,
       collect(d) AS deploys` },
      },
      scene: {
        s1: node(-240, -110, 'Core proxy'), s2: node(-240, 20, 'Bot module'), s3: node(-240, 150, 'Dashboard'), t1: node(60, -50, 'Proxy team'), t2: node(60, 100, 'Bots team'),
        x1: edge('s1', 't1', '', { dash: true, arrow: false }), x2: edge('s1', 't2', '', { dash: true, arrow: false }), x3: edge('s2', 't1', '', { dash: true, arrow: false }), x4: edge('s2', 't2', '', { dash: true, arrow: false }), x5: edge('s3', 't1', '', { dash: true, arrow: false }), x6: edge('s3', 't2', '', { dash: true, arrow: false }),
        svc: node(-90, 10, 'Bot module'), a1: node(-280, -120, 'Alert 1'), a2: node(-300, 10, 'Alert 2'), a3: node(-280, 140, 'Alert 3'), d1: node(-60, -160, 'v41'), d2: node(-60, 175, 'v42'),
        e1: edge('a1', 'svc', 'ON'), e2: edge('a2', 'svc', 'ON'), e3: edge('a3', 'svc', 'ON'), f1: edge('d1', 'svc', 'TO'), f2: edge('d2', 'svc', 'TO'),
        rows1: panel(190, 0, 'rows after alerts', ['Alert 1', 'Alert 2', 'Alert 3'], { w: 150 }),
        rows2: panel(190, 0, 'rows after deploys', ['Alert 1   v41', 'Alert 1   v42', 'Alert 2   v41', 'Alert 2   v42', 'Alert 3   v41', 'Alert 3   v42'], { w: 160 }),
        prof: panel(190, 0, 'PROFILE, rows', ['find service: 1', 'match alerts: 3', 'match deploys: 6'], { w: 170 }),
        rows3: panel(190, 0, 'one row', ['alerts: 3', 'deploys: [v41, v42]'], { w: 170 }),
      },
      around: `
        svc: Bots team, Feature file, host-17, host-22, <Runbook 8, Score API
        a1: Rule 5xx, Engineer 7
        a2: Rule latency
        a3: Rule memory, Engineer 12
        d1: Build 880, Engineer 12
        d2: Build 893, Commit 4be1
        Bots team: <Engineer 7, <Engineer 15
        Score API: <Core proxy
        Feature file: <Query job
        host-17: Rack 14
        host-22: Rack 14`,
      steps: [
        { title: 'Two patterns with no link', kind: 'Avoid', add: 's1 s2 s3 t1 t2 x1 x2 x3 x4 x5 x6', code: 'cross', focus: '2', state: 'x1:hot x2:hot x3:hot x4:hot x5:hot x6:hot', tags: [['t1', '3 × 2 = 6 pairs', { dx: 110, dy: -60, tone: 'bad' }]],
          body: `After an outage like this, someone asks which team owns which service. A comma between two patterns that share no variable pairs everything with everything. This is a **Cartesian product**.\n\nSix pairs are harmless. With 5,000 services and 400 teams it is two million rows. Often the author meant \`(s)-[:OWNED_BY]->(t)\` and left out the edge.` },
        { title: 'A clause passes rows on', kind: 'How it works', drop: 's1 s2 s3 t1 t2', add: 'svc a1 a2 a3 d1 d2 e1 e2 e3 f1 f2 rows1', code: 'bad', focus: '1-2', state: 'svc:active a1:active a2:active a3:active e1:hot e2:hot e3:hot rows1:row0:row1:row2 d1:out d2:out f1:out f2:out',
          body: `Cloudflare's extra rows came from a missing filter, not from this. The trap is the same: more rows than the author expected. Here an incident page wants a service with its alerts and deploys. The data is illustrative, and the small discs are what else hangs off that service.\n\nCypher feeds each clause a table of rows. The first \`OPTIONAL MATCH\`, Cypher's outer join, finds three alerts. One row has become **three**, and the next clause runs once for each.` },
        { title: 'The second branch multiplies', kind: 'Avoid', code: 'bad', focus: '3', drop: 'rows1', add: 'rows2', state: 'svc:active d1:active d2:active f1:hot f2:hot rows2:row0:row1:row2:row3:row4:row5',
          body: `Two deploys match for each of three alerts, so there are six rows. Alerts and deploys have nothing to do with each other, but every combination is now in the result.\n\nAdd a third branch and it multiplies again.`,
          facts: { title: 'Rows for one busy service', rows: [['Alerts', 'branch 1', '40'], ['Deploys', 'branch 2', '40 × 30 = 1,200'], ['Runbooks', 'branch 3', '1,200 × 20 = 24,000', true]] } },
        { title: 'The totals are wrong as well', kind: 'Bad outcome', code: 'bad', focus: '5-6', state: 'rows2:row0:row1 a1:found e1:hot svc:active', tags: [['rows2', 'Alert 1 counted twice', { dy: -30, tone: 'bad' }]],
          body: `\`count(a)\` counts rows, so three alerts are reported as six. The incident page shows this with no error, and the responder looks for three alerts that do not exist.\n\n\`count(DISTINCT a)\` repairs the number but not the work: all the rows are still built first. With \`sum()\`, \`DISTINCT\` can be wrong too, because two real amounts may be equal.` },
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
      real: { name: 'Shopify and the last item in stock', text: `When a buyer clicks "Complete purchase", Shopify must hold the item so that two people do not buy the last one. In earlier attempts, a single database row held the quantity, and it could not handle the contention. The new design has one row per unit, and a checkout skips rows that another one has locked.`,
        source: ['Shopify: scaling inventory reservations', 'https://shopify.engineering/scaling-inventory-reservations'] },
      code: {
        bad: { title: 'Contended', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
// 8 workers, events in arrival order
UNWIND $events AS e
MATCH (b:Buyer {id: e.buyer})
MATCH (i:Item {id: e.item})
MERGE (b)-[:RESERVED]->(i)
SET b.lastSeen = e.at,
    i.reserved = i.reserved + 1  // everyone waits` },
        good: { title: 'Ordered', tab: 'Good', lang: 'python', tone: 'good', src: `
def write(tx, rows):
    tx.run("""
      UNWIND $rows AS e
      MATCH (b:Buyer {id: e.buyer})
      SET b.lastSeen = e.at
    """, rows=rows).consume()

for batch in chunks(events, 1000):
    # every worker locks in the same order
    rows = sorted(batch,
                  key=lambda e: e["buyer"])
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
        ana: node(10, -120, 'Buyer 12'), ben: node(10, 120, 'Buyer 31'), gw: node(240, 0, 'Sale item'),
        p1: edge('w1', 'ana', 'holds'), p2: edge('w2', 'ben', 'holds'), q1: edge('w1', 'ben', 'waits', { dash: true, at: 0.3 }), q2: edge('w2', 'ana', 'waits', { dash: true, at: 0.3 }),
        q3: edge('w2', 'ana', 'waits', { dash: true }),
        sa: edge('ana', 'gw', 'RESERVED'),
        cat: node(240, 120, 'Buyer 58'), dee: node(240, -120, 'Buyer 44'), p3: edge('w1', 'dee', '', { bend: -75 }), p4: edge('w2', 'cat', '', { bend: 75 }),
        h1: edge('w1', 'gw', 'holds', { at: 0.3 }), h2: edge('w2', 'gw', 'waits', { dash: true, at: 0.3 }),
        txs: panel(225, 0, 'SHOW TRANSACTIONS', ['tx-61  Running', 'tx-62  Blocked', 'tx-63  Blocked'], { w: 170 }),
        log: panel(225, 0, 'driver log', ['commit   812 ms', 'commit   1,940 ms', 'DeadlockDetected', 'retry 1  commit'], { w: 170 }),
      },
      steps: [
        { title: 'More workers, less throughput', kind: 'Symptom', add: 'w1 w2 ana ben log', state: 'log:row2',
          body: `A shop streams reservations into a graph during a flash sale. One worker keeps up on quiet days. They move to eight, throughput falls, and the log fills with deadlock errors. Buyers watch a spinner at checkout.\n\nReads are fine. The CPU is mostly idle. The workers are **waiting for each other**. Shopify's system runs on MySQL. This one is an illustration in Neo4j.` },
        { title: 'A write holds its nodes', kind: 'Cause', drop: 'log', add: 'gw p1 q3 sa', code: 'bad', focus: '6', state: 'w1:active ana:found p1:hot q3:hot sa:new', tags: [['ana', 'locked until commit', { dy: -52, tone: 'accent' }]],
          body: `Neo4j locks a node when you change one of its properties. Creating an edge on an ordinary node locks **both ends**. The lock lasts until the transaction ends.\n\nWorker 2 has another event for buyer 12, so it waits. A long transaction makes everyone behind it slow.` },
        { title: 'Everyone wants the sale item', kind: 'Avoid', code: 'bad', focus: '5,7', drop: 'p1 q3 sa', add: 'h1 h2', state: 'gw:found h1:hot h2:hot w1:active', tags: [['gw', 'reserved + 1', { dy: -58, tone: 'bad' }]],
          facts: { title: 'Lock on a dense item', rows: [['CREATE an edge', 'shared', 'parallel'], ['MERGE a new edge', 'exclusive', 'queue'], ['SET a property', 'exclusive', 'queue', true]], note: 'Neo4j. Other engines differ.' },
          body: `The counter on the sale item forces every worker through one lock, one at a time. This is Shopify's single row with a quantity.\n\nNeo4j lets several transactions **create** edges on a dense node together, but \`MERGE\` and \`SET\` give that up. Count edges when you read, or total the counter in one separate job.` },
        { title: 'Two workers, opposite order', kind: 'Avoid', code: 'bad', focus: '1-2', drop: 'gw', add: 'p1 p2 q1 q2', state: 'w1:active w2:active ana:found ben:found p1:hot p2:hot q1:hot q2:hot', tags: [['ben', 'DeadlockDetected', { dx: 130, dy: -30, tone: 'bad' }]],
          body: `Worker 1 holds buyer 12 and wants buyer 31. Worker 2 holds 31 and wants 12. Neither can move: a **deadlock**. Shopify hit this too, when two steps touched two tables in different orders.\n\nNeo4j notices and ends one transaction with a transient error. An ordinary wait is different. The lock timeout is off by default, so a blocked query can wait without limit.` },
        { title: 'Same order, short, with retry', kind: 'Prefer', code: 'good', focus: '8-13', drop: 'p2 q1 q2', add: 'q3', state: 'w1:active ana:found p1:hot q3:hot', tags: [['ana', 'everyone starts here', { dx: 60, dy: -52, tone: 'good' }]],
          body: `If all workers take buyers in the same order, one waits briefly and a cycle cannot form. A fixed order was Shopify's fix as well. Small batches shorten the wait. A bounded retry with a pause handles the rest: the driver's \`execute_write\` does this for transient errors.\n\nSorting helps less with \`MERGE\`, which takes locks out of order.` },
        { title: 'Give each worker its own nodes', kind: 'Prefer', code: 'parts', focus: '7-12', drop: 'q3', add: 'p2 cat dee p3 p4', state: 'w1:active w2:active p1:new p2:new p3:new p4:new', tags: [['dee', 'partition 0', { dy: -56, tone: 'good' }], ['cat', 'partition 1', { dy: 72, tone: 'good' }]],
          body: `The stronger fix is to share nothing. Partition by buyer id, so two workers never touch the same buyer.\n\nFor edges both ends matter. Bucket sources and targets, then run together only the bucket pairs that have **no source and no target in common**. Neo4j engineers call this "mix and batch".`,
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
      real: { name: 'Facebook TAO and its hanging edges', text: `Facebook's TAO store keeps a friendship as two edges, one for each person. The two can sit on different database shards, and they are not written as one atomic step. If a write fails between them, one edge exists without the other. Facebook calls these "hanging associations" and has a background job to repair them.`,
        source: ['Facebook: TAO paper, USENIX ATC 2013', 'https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf'] },
      code: {
        bad: { title: 'Twice', tab: 'Bad', lang: 'cypher', tone: 'bad', src: `
// one fact, written twice
MATCH (a:User {name: 'Alice'})
MATCH (b:User {name: 'Bob'})
CREATE (a)-[:FRIEND]->(b),
       (b)-[:FRIEND]->(a)` },
        good: { title: 'Once', tab: 'Good', lang: 'cypher', tone: 'good', src: `
MATCH (a:User {name: 'Alice'})
MATCH (b:User {name: 'Bob'})
MERGE (a)-[:FRIEND]-(b);

// no arrow: matches from either end
MATCH (:User {name: 'Bob'})-[:FRIEND]-(f)
RETURN f.name` },
        path: { title: 'Path', tab: 'Path', lang: 'cypher', tone: 'good', src: `
MATCH (u:User {name: 'David'})
RETURN EXISTS {
  (u)-[:MEMBER_OF]->(:Group)
     -[:SHARES]->(:Album {name: 'Club trip'})
} AS allowed` },
        rebuild: { title: 'Rebuild', tab: 'Cache', lang: 'cypher', src: `
MATCH (u:User {id: $id})
CALL (u) {
  MATCH (u)-[old:CAN_VIEW]->()
  DELETE old
}
WITH u
MATCH (u)-[:MEMBER_OF]->()-[:SHARES]->(b:Album)
WITH DISTINCT u, b
CREATE (u)-[c:CAN_VIEW]->(b)
SET c.derivedAt = datetime(), c.rule = 'v2'` },
        find: { title: 'Checks', tab: 'Find', lang: 'cypher', src: `
// the same friendship stored twice
MATCH (a:User)-[:FRIEND]->(b:User)
WHERE elementId(a) < elementId(b)
  AND EXISTS { (b)-[:FRIEND]->(a) }
RETURN a.name, b.name;

// shortcuts with no path behind them
MATCH (u:User)-[:CAN_VIEW]->(b:Album)
WHERE NOT EXISTS {
  (u)-[:MEMBER_OF]->()-[:SHARES]->(b) }
RETURN u.name, b.name` },
      },
      scene: {
        a: node(-230, -70, 'Alice'), b: node(30, -70, 'Bob'), c: node(210, 90, 'Cathy'),
        ab: edge('a', 'b', 'FRIEND', { bend: -34 }), ba: edge('b', 'a', 'FRIEND', { bend: -34 }), bc: edge('b', 'c', 'FRIEND', { bend: -30 }), cb: edge('c', 'b', 'FRIEND', { bend: -30 }),
        one: edge('a', 'b', 'FRIEND'), two: edge('b', 'c', 'FRIEND'),
        ana: node(-250, 60, 'David'), grp: node(-60, -120, 'Climbing club'), pay: node(210, -20, 'Club trip'), rep: node(150, -170, 'Training day'),
        m: edge('ana', 'grp', 'MEMBER_OF'), g: edge('grp', 'pay', 'SHARES'), g2: edge('grp', 'rep', 'SHARES'),
        s: edge('ana', 'pay', 'CAN_VIEW', { bend: 60, dash: true }), job: slab(-60, 185, 'Rebuild job', { a: 110, b: 75, h: 26 }),
      },
      steps: [
        { title: 'One fact, stored twice', kind: 'Avoid', add: 'a b c ab ba bc cb', code: 'bad', focus: '4-5', state: 'ab:hot ba:hot', tags: [['a', 'which one is true?', { dy: -62, tone: 'bad' }]],
          body: `Friendship on a social network has no direction: if Alice is Bob's friend, Bob is Alice's friend. A property graph edge always has a direction, so someone stores **both**.\n\nIt looks thorough. It also doubles the storage and the writes, and every count of friendships is now twice the truth.` },
        { title: 'Half of a fact is deleted', kind: 'Bad outcome', drop: 'ba', code: 'bad', state: 'ab:hot b:active a:found', tags: [['b', 'Bob: Alice is no friend', { dy: -62, tone: 'bad' }]],
          body: `A write fails halfway, or a cleanup job removes one of the two edges. Alice still sees Bob as a friend. Bob's list does not show Alice.\n\nFacebook's TAO pairs the two edges and has a job to repair them. Here nothing in the database links the two copies, so nothing notices, and the first report comes from a confused user.` },
        { title: 'Store once, ignore direction', kind: 'Prefer', drop: 'ab bc cb', add: 'one two', code: 'good', focus: '3,6', state: 'b:found one:new two:new', run: 'c b a',
          body: `Keep a single edge and leave the arrow out of the pattern. Neo4j then matches it from either end. \`MERGE\` without an arrow checks both directions before creating anything.\n\nThis is for symmetric facts. If Alice follows Bob and Bob follows Alice, those are **two facts** and both edges stay.` },
        { title: 'A shortcut that outlives its path', kind: 'Avoid', drop: 'a b c', add: 'ana grp pay rep g g2 s', code: 'path', state: 'ana:found pay:found s:hot grp:out rep:out g:out g2:out', tags: [['ana', 'left the club on Monday', { dy: 74, tone: 'bad' }]],
          body: `David's climbing club shares a private album. To speed up privacy checks, a job once added \`CAN_VIEW\` from David to the album, copied from the club's share. This is a **derived edge**.\n\nThen David left the club. The membership edge is gone, the shortcut is not. The graph still says yes, and David can still open the private photos.` },
        { title: 'Compute it first', kind: 'Prefer', drop: 's', add: 'm', code: 'path', focus: '3-4', state: 'ana:found grp:active pay:active m:new g:hot', run: 'ana grp pay',
          body: `Suppose David rejoins. Two typed hops from one user are cheap, and the answer always matches the source facts. Remove the membership and access ends in the same moment.\n\nMeasure this before adding a shortcut. Many are built for a slowness nobody has seen.` },
        { title: 'When a shortcut is right', kind: 'Trade-off', add: 's job', code: 'rebuild', focus: '3-4,9-10', state: 's:new job:active m:hot g:hot', tags: [['job', 'the only writer', { dx: 110, dy: -30, tone: 'good' }]],
          facts: { title: 'Conditions for a derived edge', rows: [['Path is long and hot', 'measured', 'yes'], ['Staleness is agreed', 'in minutes', 'yes'], ['One job owns it', 'rebuildable', 'yes'], ['Final access decision?', 'live path', 'no', true]] },
          body: `Treat it like a cache. Use a separate type, record when and by which rule it was derived, and let **one job** replace it.\n\nSome engines change the sums. TAO stores inverse edges so that pages can read from either end. In Azure Cosmos DB for Gremlin, following an edge backwards is a cross-partition query, and Microsoft advises edges in both directions if you do it often.` },
        { title: 'Check for lies', kind: 'Detect', code: 'find', focus: '8-11', drop: 'job m', state: 's:hot ana:active pay:active', tags: [['ana', 'no path, still can view', { dy: 74, tone: 'bad' }]],
          body: `Both faults can be found with a query. The first lists pairs stored twice. The second lists shortcuts with no path behind them.\n\nRun them on a schedule and alert on any row. In a review, ask of each edge type: is this **observed or derived**, and who removes it?` },
      ],
      quiz: { q: 'A recommendation page needs a "bought together" score that takes a four-hop aggregation. Traffic is high and day-old data is acceptable. What do you approve?', options: ['Compute the four hops live, so the score is never stale', 'Let each service add BOUGHT_WITH edges when it sees one', 'Store the score as BOUGHT_WITH in both directions', 'A nightly job that owns and rebuilds BOUGHT_WITH edges'], answer: 3, why: 'The path is long, hot and tolerant of staleness, so a derived edge pays off. A single owner that rebuilds it keeps it correct. Many writers with no cleanup is how shortcuts go stale.' },
      sources: [['Neo4j: MERGE undirected relationships', 'https://neo4j.com/docs/cypher-manual/current/clauses/merge/'], ['Neo4j: modeling designs', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/'], ['Azure Cosmos DB: edge directions', 'https://learn.microsoft.com/en-us/azure/cosmos-db/gremlin/modeling']],
    },
  ],
};
