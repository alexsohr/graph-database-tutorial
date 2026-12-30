import { node, edge, panel } from '../scene.js';

export default {
  id: 'types', title: 'Database Types', lessons: [
    {
      slug: 'the-graph-landscape', title: 'The Graph Landscape',
      scene: {
        pg: node(-170, -160, 'Property graph', { badge: 'Model' }), rdf: node(190, -160, 'RDF', { badge: 'Model' }),
        nat: node(-290, 30, 'Graph engine', { badge: 'Neo4j' }), rel: node(50, 20, 'On relational', { badge: 'Spanner Graph' }), tri: node(280, 30, 'Triplestore', { badge: 'GraphDB' }),
        mul: node(-50, 190, 'Multi-model', { badge: 'ArangoDB' }), ana: node(-270, 200, 'Analytics', { badge: 'Neptune Analytics' }),
        e1: edge('nat', 'pg'), e2: edge('tri', 'rdf'), e3: edge('rel', 'pg'), e4: edge('rel', 'rdf', 'Ontop', { dash: true }), e5: edge('mul', 'pg'), e6: edge('nat', 'ana', 'load a copy', { dash: true, at: 0.42 }),
      },
      steps: [
        { title: 'Two models, many engines', kind: 'Map', add: 'pg rdf',
          body: `Your team asks for "a graph database" and gets a shortlist of products that barely resemble each other. Split the choice in two: the **data model**, then the **engine** that runs it.\n\nTwo models dominate. A **property graph** has nodes and typed edges that carry key-value properties. **RDF** is a W3C standard that writes every fact as subject, predicate, object.` },
        { title: 'Dedicated engines', kind: 'Family', add: 'nat tri e1 e2', state: 'nat:active tri:active e1:new e2:new',
          body: `These products own their storage and planner and exist to run graph queries.\n\nOn the property graph side, Neo4j is the familiar name. On the RDF side they are called **triplestores**, such as GraphDB or Apache Jena TDB. You get mature graph tooling, and one more database to feed and operate.` },
        { title: 'Graph on relational', kind: 'Family', add: 'rel e3 e4', state: 'rel:found e3:new e4:new nat:out tri:out e1:out e2:out',
          body: `Here the data stays in tables and a graph is declared over them. Spanner Graph, BigQuery Graph and Oracle do it inside the SQL engine. PuppyGraph sits outside and queries your sources.\n\nOntop does the same for RDF: it translates SPARQL, the RDF query language, into SQL.` },
        { title: 'Multi-model', kind: 'Family', add: 'mul e5', state: 'mul:found e5:new nat:out tri:out rel:out e1:out e2:out e3:out e4:out',
          body: `A multi-model engine stores documents, key-values and graphs together. ArangoDB is one, and Azure Cosmos DB offers a Gremlin graph API next to its document API.\n\nIt is convenient when the graph is one feature among several. Test your deepest traversal early, because the engine was designed for more than one job.` },
        { title: 'Analytics engines', kind: 'Family', add: 'ana e6', state: 'ana:found nat:active e6:hot tri:out rel:out mul:out e1:out e2:out e3:out e4:out e5:out',
          body: `Ranking every node or finding communities touches the whole graph. Engines such as Neptune Analytics and Neo4j Graph Data Science load the graph into memory for this.\n\nThey complement the transactional store. Plan for the load step and for results that are as old as the last copy.` },
        { title: 'Place the product first', kind: 'Rule of thumb', state: 'pg:active rdf:active',
          body: `For every product, ask three things: which model, who owns the data, and is it built for many small traversals or a few huge ones?\n\nLabels blur. Amazon Neptune Database serves both models. You may also meet **hypergraphs**, where one edge joins more than two nodes. In both main models you get that effect with an extra node.`,
          note: ['Failure to avoid', 'Benchmarking a transactional store with whole-graph algorithms, then rejecting it for being slow.'],
          facts: { title: 'Five families', rows: [['Graph engine', 'Neo4j', 'live traversals'], ['Triplestore', 'GraphDB', 'shared meaning'], ['On relational', 'Spanner Graph', 'data stays put'], ['Multi-model', 'ArangoDB', 'one of several'], ['Analytics', 'Neptune Analytics', 'whole graph']] } },
      ],
      quiz: { q: 'All your entities already live in a governed warehouse. Analysts want weekly 3-hop fraud queries. What do you evaluate first?', options: ['A graph layer over the warehouse tables', 'A dedicated graph engine fed by streaming', 'A triplestore with a company-wide ontology', 'A multi-model database that replaces the warehouse'], answer: 0, why: 'Weekly, moderate-depth queries on data that is already governed do not justify a second copy. Move to a dedicated engine if a test shows the layer is too slow.' },
      sources: [['gdotv: graph on relational landscape', 'https://gdotv.com/blog/graph-on-relational-engines-landscape/'], ['AWS: what is Neptune Analytics?', 'https://docs.aws.amazon.com/neptune-analytics/latest/userguide/what-is-neptune-analytics.html'], ['Neptune FAQs', 'https://aws.amazon.com/neptune/faqs/']],
    },
    {
      slug: 'labeled-property-graphs', title: 'Labeled Property Graphs',
      code: {
        one: { title: 'Lossy', tab: 'One', lang: 'cypher', tone: 'bad', src: `
MATCH (p:Person {id: 'dana'}), (r:Role {id: 'prod-admin'})
MERGE (p)-[a:ASSUMED]->(r)
SET a.at = datetime(), a.ip = $ip` },
        many: { title: 'Safe', tab: 'Many', lang: 'cypher', tone: 'good', src: `
MATCH (p:Person {id: 'dana'}), (r:Role {id: 'prod-admin'})
MERGE (p)-[a:ASSUMED {session: $session}]->(r)
SET a.at = datetime($at), a.ip = $ip` },
        labels: { title: 'Labels', tab: 'Labels', lang: 'cypher', src: `
CREATE (:Person:Contractor {id: 'dana', name: 'Dana'})
CREATE (:Role {id: 'prod-admin'});

MATCH (c:Contractor)-[:ASSUMED]->(r:Role)
RETURN c.name, r.id` },
        typo: { title: 'Typo', tab: 'Typo', lang: 'cypher', src: `
// creates a new label without complaint
CREATE (:Rloe {id: 'billing-admin'});

// and this never finds it
MATCH (r:Role) RETURN r.id` },
      },
      scene: {
        dana: node(-230, 60, 'Dana', { badge: 'Person : Contractor' }), role: node(200, -60, 'prod-admin', { badge: 'Role' }),
        a: edge('dana', 'role', 'ASSUMED'), a1: edge('dana', 'role', 'ASSUMED', { bend: -75 }), a2: edge('dana', 'role', 'ASSUMED', { bend: 75 }),
        pd: panel(-230, 180, 'Dana', ['id: dana', 'name: Dana'], { w: 130 }),
        pa: panel(30, 130, 'ASSUMED', ['type: ASSUMED', 'from Dana, to prod-admin', 'at: 09:14', 'ip: 10.0.4.7'], { w: 200 }),
        p1: panel(-150, -145, 'session s-101', ['at: 09:14', 'ip: 10.0.4.7'], { w: 140 }),
        p2: panel(110, 160, 'session s-102', ['at: 23:51', 'ip: 203.0.113.9'], { w: 150 }),
        typo: node(210, 100, 'billing-admin', { badge: 'Rloe' }),
        app2: node(-10, 200, 'Dana', { badge: 'Employee' }),
      },
      steps: [
        { title: 'Labels are sets', kind: 'Node', add: 'dana role pd', code: 'labels', focus: '1-2', state: 'dana:active',
          body: `You are building an access graph: who assumed which cloud role. In a **labeled property graph** a node can carry several labels at once. Dana is a \`Person\` and a \`Contractor\`.\n\nTo the database, labels are tags with no meaning. It does not know that every contractor is a person unless you write both.` },
        { title: 'An edge is a full record', kind: 'Edge', drop: 'pd', add: 'a pa', code: 'labels', focus: '4', state: 'a:hot pa:row0:row1:row2:row3',
          body: `A relationship has an identity of its own, exactly one type, a start, an end and its own properties.\n\nSo the context of a connection has an obvious home. Time and source address describe this act of assuming the role. They describe neither Dana nor the role.` },
        { title: 'One edge for many events', kind: 'Avoid', code: 'one', focus: '2-3', state: 'a:hot pa:row2:row3 dana:active role:active',
          tags: [['pa', '09:14 is lost at 23:51', { tone: 'bad', dx: 30, dy: 156 }]],
          body: `This \`MERGE\`, which means "find or create", matches any \`ASSUMED\` edge between the two nodes. The second session finds the first edge and overwrites it.\n\nThe late-night login from an unknown address replaces the morning one, and the audit trail is gone. Nothing fails, so nobody notices.` },
        { title: 'Parallel edges', kind: 'Prefer', drop: 'a pa', add: 'a1 a2 p1 p2', code: 'many', focus: '2', state: 'a1:new a2:new p2:row0:row1',
          body: `Two edges of the same type may join the same two nodes. Put the session id in the \`MERGE\` pattern so each session gets one edge and a retry does not add another.\n\nThe limit: nothing can point **at** an edge. When an alert or an approval must refer to the session, make it a node.` },
        { title: 'Schema is optional', kind: 'Production failure', drop: 'a1 a2 p1 p2', add: 'a typo', code: 'typo', focus: '1-2,5', state: 'typo:found dana:out a:out role:active',
          tags: [['typo', 'invisible to :Role queries', { tone: 'bad', dx: 0, dy: 82 }]],
          body: `By default, Neo4j creates any label you name. A loader with a typo produces \`Rloe\` nodes, and access reviews miss them without an error.\n\nThat freedom helps on day one and hurts with the third team. Declare constraints, or a graph type where your version has it, and check for unexpected labels in CI.` },
        { title: 'Meaning stays local', kind: 'Trade-off', drop: 'typo', add: 'app2', code: 'labels', focus: '1', state: 'dana:active app2:active role:out a:out',
          tags: [['app2', 'same person, other app', { tone: 'accent', dx: 0, dy: 62 }]],
          body: `Another team loads the same person as \`Employee\`. The model has no global names, so nothing says the two are one. You need a shared key and an agreed label list.\n\nInside one application this is a fair price for a compact model that reads like your domain.`,
          facts: { title: 'What the model gives you', rows: [['Labels per node', 'a set', 'zero or more'], ['Types per edge', 'fixed at creation', 'exactly one'], ['Edge properties', 'built in', 'yes'], ['Parallel edges', 'same type and ends', 'yes'], ['Edge to an edge', 'needs a node', 'no', true], ['Global names', 'by convention', 'no']] } },
      ],
      quiz: { q: 'Each role assumption now needs a reviewer, and alerts must link to it. You store it as an ASSUMED edge. What changes?', options: ['Add a reviewer name and a list of alert ids to the edge', 'Add a REVIEWED edge from the reviewer to the role', 'Turn the assumption into a Session node with its own edges', 'Add a second label to Dana for each reviewed session'], answer: 2, why: 'Reviewers and alerts must connect to the event itself, and an edge cannot be the end of another edge. A name on the edge hides a connection inside text.' },
      sources: [['Neo4j: graph database concepts', 'https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/'], ['Neo4j: GRAPH TYPE compared with SHACL', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/']],
    },
    {
      slug: 'rdf-triples', title: 'RDF Triples',
      code: {
        ttl: { title: 'Turtle', tab: 'Facts', lang: 'turtle', src: `
PREFIX svc: <https://id.example.com/service/>
PREFIX ops: <https://id.example.com/ops#>

svc:checkout ops:dependsOn svc:orders-db .
svc:checkout ops:tier 1 .
svc:checkout ops:label "Checkout"@en .` },
        bad: { title: 'Turtle', tab: 'Split', lang: 'turtle', tone: 'bad', src: `
PREFIX ops: <https://id.example.com/ops#>

# platform team
<https://platform.example.com/checkout>
    ops:dependsOn <https://platform.example.com/orders-db> .

# security team
<https://sec.example.com/asset/4711>
    ops:exposes <https://sec.example.com/data/pii> .` },
        good: { title: 'Turtle', tab: 'Shared', lang: 'turtle', tone: 'good', src: `
PREFIX svc: <https://id.example.com/service/>
PREFIX dat: <https://id.example.com/data/>
PREFIX ops: <https://id.example.com/ops#>

# platform team
svc:checkout ops:dependsOn svc:orders-db .

# security team
svc:checkout ops:exposes dat:pii .` },
        trig: { title: 'TriG', tab: 'Graphs', lang: 'turtle', src: `
PREFIX svc: <https://id.example.com/service/>
PREFIX dat: <https://id.example.com/data/>
PREFIX ops: <https://id.example.com/ops#>
PREFIX src: <https://id.example.com/source/>

GRAPH src:cmdb { svc:checkout ops:dependsOn svc:orders-db . }
GRAPH src:scan { svc:checkout ops:exposes dat:pii . }

src:scan ops:loadedOn "2026-12-01" .` },
      },
      scene: {
        co: node(-150, 0, 'svc:checkout'), db: node(130, -120, 'svc:orders-db'), pii: node(130, 130, 'dat:pii'),
        dep: edge('co', 'db', 'ops:dependsOn'), exp: edge('co', 'pii', 'ops:exposes'),
        iri: panel(-90, 140, 'svc:checkout is short for', ['https://id.example.com', '/service/checkout'], { w: 200 }),
        t1: node(130, 20, '1', { badge: 'integer' }), lb: node(-30, 170, '"Checkout"', { badge: 'English text' }),
        te: edge('co', 't1', 'ops:tier'), le: edge('co', 'lb', 'ops:label'),
        co2: node(-150, 170, 'asset/4711', { badge: 'sec' }), exp2: edge('co2', 'pii', 'ops:exposes'),
        g1: panel(-250, -145, 'graph src:cmdb', ['checkout dependsOn orders-db'], { w: 220 }),
        g2: panel(-230, 140, 'graph src:scan', ['checkout exposes pii'], { w: 200 }),
      },
      steps: [
        { title: 'One fact, three parts', kind: 'Triple', add: 'co db dep', code: 'ttl', focus: '4', state: 'dep:new',
          body: `Platform, security and finance each describe the same services in their own tool. You want to combine the facts without designing a joint schema first.\n\n**RDF** breaks everything into **triples**: subject, predicate, object. Checkout, depends on, Orders DB. A set of triples is a graph.` },
        { title: 'Names are global', kind: 'IRI', add: 'iri', code: 'ttl', focus: '1-2', state: 'co:found db:active',
          body: `Things and predicates are named with **IRIs**, which look like web addresses. An IRI is an identifier. It does not have to open a page, though it helps if it does.\n\n**Turtle**, a text format for RDF, shortens them with prefixes. The full name is what the database compares.` },
        { title: 'Values are triples too', kind: 'Literal', drop: 'iri', add: 't1 lb te le', code: 'ttl', focus: '5-6', state: 't1:active lb:active te:new le:new db:out dep:out',
          body: `RDF has no property box on a node. A tier or a name is one more triple whose object is a **literal**: a plain value with a datatype, or text with a language tag.\n\nThis is uniform and easy to merge. It also means one record with ten fields becomes about ten triples.` },
        { title: 'Each team invents a name', kind: 'Avoid', drop: 't1 lb', add: 'co2 pii exp2', code: 'bad', focus: '4-5,8-9', state: 'co:active co2:found exp2:hot dep:hot',
          tags: [['co2', 'same service, second node', { tone: 'bad', dx: -10, dy: 82 }]],
          body: `Loading two files into one store always works. Whether they **connect** depends on the names.\n\nSecurity called Checkout \`asset/4711\`. The merged graph has two islands, and "what depends on a database and exposes personal data?" returns nothing. It looks like good news.` },
        { title: 'Agree on the names', kind: 'Prefer', drop: 'co2', add: 'exp', code: 'good', focus: '6,9', state: 'co:found dep:new exp:new', run: 'db co pii',
          body: `When both teams use the same IRI, merging is a plain union of triples. No mapping job, no join key.\n\nThe work moves to governance: someone owns the namespace, ids come from a stable key, and names never contain things that change, such as a team or a version.`,
          note: ['Rule of thumb', 'Agree on identifiers before you agree on an ontology. It costs less and pays back sooner.'] },
        { title: 'Remember who said it', kind: 'Named graph', add: 'g1 g2', code: 'trig', focus: '6-7,9', state: 'g1:row0 g2:row0 dep:hot exp:hot',
          body: `After a merge, a triple does not say where it came from. A **named graph** groups triples under an IRI of its own.\n\nUse one per source or per load. You can then describe the load, query one source, or replace yesterday's scan without touching the rest.`,
          facts: { title: 'RDF building blocks', rows: [['IRI', 'global name', 'svc:checkout'], ['Literal', 'object only', '1, "Checkout"@en'], ['Blank node', 'thing with no name', '_:b0'], ['Triple', 'one fact', 's p o'], ['Named graph', 'group of triples', 'src:scan', true]] } },
      ],
      quiz: { q: 'You merge RDF from the CMDB and the security scanner. Both load cleanly, but a query across them returns no rows. What do you check first?', options: ['Whether the triplestore has enough memory for both files', 'Whether both sources use the same IRIs for the same services', 'Whether each file was loaded in its own named graph', 'Whether both files use Turtle with identical prefixes'], answer: 1, why: 'RDF joins on identical IRIs. Prefix names are only shorthand and may differ. Named graphs can matter for how you query, but mismatched identifiers are the usual cause.' },
      sources: [['W3C: RDF 1.1 Primer', 'https://www.w3.org/TR/rdf11-primer/'], ['W3C: RDF 1.1 Turtle', 'https://www.w3.org/TR/turtle/'], ['W3C: RDF 1.1 TriG', 'https://www.w3.org/TR/trig/']],
    },
    {
      slug: 'facts-about-facts', title: 'Facts About Facts',
      code: {
        pg: { title: 'Cypher', tab: 'Edge', lang: 'cypher', src: `
MATCH (c:Service {id: 'checkout'}),
      (d:Database {id: 'orders-db'})
CREATE (c)-[:DEPENDS_ON {
  source: 'tracing',
  confidence: 0.9
}]->(d)` },
        nary: { title: 'Turtle', tab: 'Node', lang: 'turtle', tone: 'good', src: `
PREFIX : <https://id.example.com/ops#>

:dep17 a :Dependency ;
    :from :checkout ;
    :to :orders-db ;
    :source :tracing ;
    :confidence 0.9 .` },
        old: { title: 'Turtle', tab: 'Old', lang: 'turtle', tone: 'bad', src: `
PREFIX : <https://id.example.com/ops#>
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>

:stmt1 a rdf:Statement ;
    rdf:subject :checkout ;
    rdf:predicate :dependsOn ;
    rdf:object :orders-db ;
    :source :tracing .
# :checkout :dependsOn :orders-db  is still not stated` },
        r12: { title: 'Turtle', tab: '1.2', lang: 'turtle', src: `
VERSION "1.2"
PREFIX : <https://id.example.com/ops#>

# states the fact and describes it, twice
:checkout :dependsOn :orders-db
    ~ :obs1 {| :source :tracing ; :confidence 0.9 |}
    ~ :obs2 {| :source :cmdb ; :confidence 0.6 |} .

# describes a claim without stating it
<< :checkout :dependsOn :legacy-db ~ :obs3 >>
    :source :wiki .` },
      },
      scene: {
        co: node(-220, 90, 'checkout'), db: node(200, -70, 'orders-db'), dep: edge('co', 'db', 'dependsOn', { at: 0.62 }),
        props: panel(30, 140, 'DEPENDS_ON', ['source: tracing', 'confidence: 0.9'], { w: 160 }),
        d17: node(-10, 10, 'dep17', { badge: 'Dependency' }), fr: edge('d17', 'co', 'from'), to: edge('d17', 'db', 'to'),
        src: node(-150, -140, 'tracing'), cf: node(110, 150, '0.9'), se: edge('d17', 'src', 'source'), ce: edge('d17', 'cf', 'confidence'),
        st: node(0, -130, 'stmt1', { badge: 'rdf:Statement' }), s1: edge('st', 'co', 'rdf:subject'), s3: edge('st', 'db', 'rdf:object'),
        prd: node(200, 110, 'dependsOn'), s2: edge('st', 'prd', 'rdf:predicate'),
        tt: panel(20, 70, 'triple term', ['checkout dependsOn orders-db'], { w: 210 }),
        o1: node(-150, -90, 'obs1', { badge: 'tracing, 0.9' }), o2: node(190, 175, 'obs2', { badge: 'cmdb, 0.6' }),
        r1: edge('o1', 'tt', 'rdf:reifies', { at: 0.45 }), r2: edge('o2', 'tt', 'rdf:reifies'),
        tl: panel(-20, 200, 'triple term, not stated', ['checkout dependsOn legacy-db'], { w: 210 }),
        o3: node(-260, 215, 'obs3', { badge: 'wiki' }), r3: edge('o3', 'tl'),
      },
      steps: [
        { title: 'Facts need context', kind: 'Problem', add: 'co db dep', code: 'pg', focus: '3', state: 'dep:hot',
          tags: [['dep', 'says who? how sure?', { tone: 'accent', dx: 0, dy: -52 }]],
          body: `An LLM agent answers "Checkout depends on Orders DB". The on-call engineer asks where that came from.\n\nYou need facts about the fact: source, confidence, time. The two graph models handle this differently, and the choice is painful to change once data is loaded.` },
        { title: 'Property graph: on the edge', kind: 'Edge property', add: 'props', code: 'pg', focus: '3-6', state: 'dep:hot props:row0:row1',
          body: `Here it is easy. The edge is a record, so source and confidence become its properties.\n\nIt holds simple values only. When \`source\` should be a real node that other facts link to, or a second system confirms the same fact, you need one edge per observation or a node in the middle.` },
        { title: 'Make the fact a thing', kind: 'N-ary relation', drop: 'dep props', add: 'd17 fr to src cf se ce', code: 'nary', focus: '3-7', state: 'd17:found fr:new to:new se:new ce:new',
          body: `A plain RDF triple has no room for extras. The classic answer is an **n-ary relation**: a resource for the dependency, linked to every participant.\n\nIt works in any triplestore, and the same shape works in a property graph. The cost is that one hop becomes two, so many teams also keep the direct triple for traversal.` },
        { title: 'Four triples to quote one', kind: 'Avoid', drop: 'd17 src cf', add: 'st prd s1 s2 s3', code: 'old', focus: '4-7,9', state: 'st:found',
          tags: [['db', 'describes it, never states it', { tone: 'bad', dx: 20, dy: -62 }]],
          body: `**Reification** means turning a statement into something you can describe. The original RDF vocabulary spells out subject, predicate and object by hand.\n\nIt is verbose, and it does **not** assert the fact. Teams load it, query the plain triple and get nothing. RDF 1.2 Schema lists this vocabulary as legacy.` },
        { title: 'RDF 1.2: triple terms', kind: 'Reifier', drop: 'st prd', add: 'dep tt o1 r1', move: { co: [-270, 60], db: [230, -100] }, code: 'r12', focus: '5-6', state: 'tt:row0 o1:found r1:new',
          body: `RDF 1.2 lets a triple be the object of another triple. That quoted triple is a **triple term**.\n\nYou do not describe the term directly. A **reifier**, here \`obs1\`, points at it with \`rdf:reifies\` and carries the context. The \`{| |}\` syntax states the fact and describes it in one go.` },
        { title: 'Many sources, open claims', kind: 'Prefer', add: 'o2 r2 tl o3 r3', code: 'r12', focus: '7,10-11', state: 'o1:active o2:active o3:found r3:hot tt:row0 tl:row0',
          body: `Two systems report the same dependency, so it gets two reifiers. Each keeps its own source and confidence.\n\nThe wiki claims a legacy database that nobody verified. \`<< >>\` records the claim **without** stating it, so a normal query will not return it as true. That suits facts extracted by an LLM and awaiting review.` },
        { title: 'What you can ship today', kind: 'Status', drop: 'tl o3 o2', code: 'r12', focus: '1', state: 'tt:row0 o1:active',
          body: `RDF 1.2 is not a finished standard. In December 2026 its Concepts document is a Candidate Recommendation Draft, while Turtle 1.2 and SPARQL 1.2 are Working Drafts. RDF 1.1 remains the current Recommendation.\n\nTest your store with your own data before you depend on it. N-ary nodes are the portable choice, and they stay valid later.`,
          facts: { title: 'Ways to describe a fact', rows: [['Edge property', 'property graph', 'simple values'], ['N-ary node', 'both models', 'portable', true], ['rdf:Statement', 'RDF', 'legacy'], ['Reifier', 'RDF 1.2', 'draft'], ['Named graph', 'RDF', 'per batch']], note: 'W3C status checked on 30 December 2026.' } },
      ],
      quiz: { q: 'An extraction pipeline proposes dependencies that a human must approve. Several documents may support the same one. You must run on any RDF 1.1 store. What do you model?', options: ['A direct triple for each proposal, deleted if it is rejected', 'A direct triple for each proposal, plus a confidence triple on the service', 'An rdf:Statement for each proposal, read by production queries as a fact', 'A Proposal node linked to both services and its documents'], answer: 3, why: 'A node holds many sources and a review state in plain triples, and does not claim the dependency is true. Add the direct triple on approval. A confidence on the service would not say which dependency it describes.' },
      sources: [['W3C: RDF 1.2 Concepts', 'https://www.w3.org/TR/rdf12-concepts/'], ['W3C: RDF 1.2 Turtle', 'https://www.w3.org/TR/rdf12-turtle/'], ['W3C: defining n-ary relations', 'https://www.w3.org/TR/swbp-n-aryRelations/']],
    },
    {
      slug: 'native-or-layered', title: 'Native or Layered',
      code: {
        ddl: { title: 'Declare it', tab: 'Spanner DDL', lang: 'sql', src: `
CREATE OR REPLACE PROPERTY GRAPH Estate
  NODE TABLES (Service)
  EDGE TABLES (
    ServiceCalls
      SOURCE KEY (id) REFERENCES Service (id)
      DESTINATION KEY (to_id) REFERENCES Service (id)
      LABEL Calls
  );` },
        cy: { title: 'Any engine', tab: 'Cypher', lang: 'cypher', src: `
MATCH (a:Service {name: 'Checkout'})
      -[:CALLS*1..5]->(b:Service)
RETURN DISTINCT b.name` },
        gql: { title: 'Query it', tab: 'GQL', lang: 'sql', src: `
GRAPH Estate
MATCH (a:Service {name: 'Checkout'})-[:Calls]->(b:Service)
RETURN b.name` },
      },
      scene: {
        app: node(-290, -130, 'Inventory app'), tbl: panel(-110, 40, 'relational store', ['Service', 'ServiceCalls', 'Owner'], { w: 150 }), wr: edge('app', 'tbl', 'writes'),
        q: node(270, -150, 'Graph query'),
        etl: node(60, 170, 'Pipeline'), nat: node(260, 80, 'Graph store', { badge: 'own storage' }), c1: edge('tbl', 'etl', 'changes'), c2: edge('etl', 'nat', 'load'), qn: edge('q', 'nat'),
        inn: node(80, -40, 'Graph view', { badge: 'same engine' }), i1: edge('inn', 'tbl'), qi: edge('q', 'inn', 'GQL'),
        lay: node(240, 60, 'Graph layer', { badge: 'separate engine' }), l1: edge('lay', 'tbl', 'SQL'), ql: edge('q', 'lay', 'Cypher'),
        lake: panel(-10, 190, 'lakehouse', ['Alerts', 'Cost'], { w: 120 }), l2: edge('lay', 'lake', 'scan'),
      },
      steps: [
        { title: 'The data already has a home', kind: 'Starting point', add: 'app tbl wr q', code: 'cy', focus: '1-3', state: 'tbl:row0:row1 q:active',
          tags: [['q', 'where does this run?', { tone: 'accent', dx: -10, dy: 82 }]],
          body: `Your service inventory lives in a relational store that an application writes to. Now you want path queries over it.\n\nThree architectures can answer them. They differ in one thing that shapes everything else: **who owns the bytes** the graph query reads.` },
        { title: 'Native: a second store', kind: 'Native', add: 'etl nat c1 c2 qn', code: 'cy', focus: '2', state: 'nat:found c1:new c2:new qn:new', run: 'etl nat',
          body: `A **native** graph database owns its storage and lays it out for graph work. You copy the data in through a pipeline.\n\nIt suits deep, frequent, low-latency traversals. In exchange you run a second system, a feed that can fall behind, and a second copy of the access rules.` },
        { title: 'In-engine: a view on tables', kind: 'Graph in relational', drop: 'etl nat', add: 'inn i1 qi', code: 'ddl', focus: '1-8', state: 'inn:found tbl:row0:row1 i1:new qi:new', run: 'q inn',
          body: `The SQL engine itself understands graph patterns. You declare which tables are nodes and which are edges, and nothing is copied.\n\nSpanner Graph, BigQuery Graph and Oracle work this way. Fresh data, one backup, one set of permissions. You accept that engine's query language and its table layout.` },
        { title: 'Layered: an engine in front', kind: 'Layered', drop: 'inn', add: 'lay lake l1 l2 ql', code: 'cy', focus: '2', state: 'lay:found l1:new l2:new ql:new', run: 'q lay',
          body: `A **layered** engine sits outside and turns graph queries into SQL or scans on the source. PuppyGraph does this for property graphs, Ontop for RDF.\n\nIt can span several sources, and it avoids the copy. PuppyGraph targets analytics and does not write back to the sources.` },
        { title: 'Unplanned load on the source', kind: 'Avoid', drop: 'lake', code: 'cy', focus: '2', state: 'tbl:row0:row1:row2 lay:active l1:hot app:active wr:hot',
          tags: [['tbl', 'app slows down', { tone: 'bad', dx: -20, dy: 138 }], ['lay', '5-hop query', { tone: 'accent', dx: 10, dy: 104 }]],
          body: `"Zero copy" means the source does the reading. Point a layer at the database behind a live application, run one wide five-hop query, and the application feels it.\n\nThe graph team sees a slow query. The inventory team sees an incident.` },
        { title: 'Start close to the data', kind: 'Prefer', drop: 'lay', add: 'inn i1 qi etl nat c1 c2', move: { nat: [270, 100], etl: [70, 180] }, code: 'gql', focus: '1-3', state: 'inn:found qi:hot i1:hot nat:out etl:out c1:out c2:out qn:out',
          body: `If the platform already offers graph queries, prove value there or on a replica. Move to a native store when a measured query misses its target after you have fixed the layout.\n\nGo native at once if deep traversal **is** the product, such as inline fraud scoring.`,
          note: ['Careful with the word', '"Native" describes ownership of storage. It says nothing about speed on your queries. Measure those.'],
          facts: { title: 'Who owns the bytes?', rows: [['Native', 'fast hops', 'pipeline, lag'], ['In-engine', 'fresh, one system', 'host limits', true], ['Layered', 'many sources', 'source load']] } },
      ],
      quiz: { q: 'A payment check needs a 4-hop traversal inside a tight latency budget, thousands of times a second. The data is in an operational SQL database with no graph support. What fits?', options: ['A native graph store fed by change capture, with lag monitored', 'A layered engine that queries the operational database directly', 'A nightly export into an in-memory graph analytics engine', 'A layered engine over the data lake, refreshed every hour'], answer: 0, why: 'Frequent, deep, low-latency traversal is where owning the storage pays. A layer would load the live database, and nightly or hourly copies are too old for a payment check.' },
      sources: [['gdotv: graph on relational landscape', 'https://gdotv.com/blog/graph-on-relational-engines-landscape/'], ['Spanner Graph: schema best practices', 'https://cloud.google.com/spanner/docs/graph/best-practices-designing-schema'], ['Ontop: introduction', 'https://ontop-vkg.org/guide/']],
    },
    {
      slug: 'one-fact-two-models', title: 'One Fact, Two Models',
      code: {
        pg: { title: 'Property graph', tab: 'Cypher', lang: 'cypher', src: `
MERGE (d:Person {id: 'dana'})
MERGE (t:Team {id: 'platform'})
MERGE (d)-[m:MEMBER_OF]->(t)
SET m.since = date('2024-03-01')` },
        rdf: { title: 'RDF 1.1', tab: 'Turtle', lang: 'turtle', src: `
PREFIX : <https://id.example.com/org#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

:dana :memberOf :platform .

:m1 a :Membership ;
    :member :dana ;
    :team :platform ;
    :since "2024-03-01"^^xsd:date .` },
        rule: { title: 'A rule stored as data', tab: 'Schema rule', lang: 'turtle', src: `
PREFIX : <https://id.example.com/org#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

:memberOf rdfs:range :Team .

# with RDFS inference on, this follows:
# :platform a :Team .` },
      },
      scene: {
        d: node(-290, -70, 'Dana', { badge: 'Person' }), t: node(-90, 50, 'Platform', { badge: 'Team' }), m: edge('d', 't', 'MEMBER_OF'),
        mp: panel(-270, 90, 'MEMBER_OF', ['since: 2024-03-01'], { w: 150 }),
        rd: node(80, -80, ':dana'), rt: node(290, 40, ':platform'), rm: edge('rd', 'rt', ':memberOf'),
        m1: node(120, 100, ':m1', { badge: 'Membership' }), e1: edge('m1', 'rd', ':member'), e2: edge('m1', 'rt', ':team'),
        sd: node(170, 215, '2024-03-01'), e3: edge('m1', 'sd', ':since'),
        hr: node(290, -170, ':badge-77', { badge: 'HR data' }), eh: edge('rd', 'hr', ':holds'),
        hp: node(-90, -170, 'Dana', { badge: 'HR data' }),
        cls: node(290, 180, ':Team', { badge: 'inferred type' }), ty: edge('rt', 'cls', 'a', { dash: true }),
      },
      steps: [
        { title: 'The same sentence twice', kind: 'Side by side', add: 'd t m rd rt rm', code: 'pg', focus: '1-3', state: 'm:new rm:new',
          body: `"Dana has been a member of the Platform team since March 2024." On the left is a property graph, on the right RDF.\n\nWithout the date they look alike: two things and an arrow. Most arguments about the models start from this picture and miss where they part.` },
        { title: 'Add the date', kind: 'Edge properties', add: 'mp m1 sd e1 e2 e3', code: 'rdf', focus: '6-9', state: 'm:hot mp:row0 m1:found sd:active e3:new',
          body: `On the left, the date is one property on the edge. On the right, RDF 1.1 needs a \`Membership\` resource, plus the direct triple if you want to keep the short hop.\n\nRDF 1.2 can annotate the triple instead. Where edges carry a lot of context, the property graph stays smaller and easier to read.` },
        { title: 'Add a second source', kind: 'Identity', drop: 'mp m1 sd', add: 'hr eh hp', code: 'rdf', focus: '1,4', state: 'hp:found d:active rd:found hr:active eh:new',
          tags: [['hp', 'match on a key first', { tone: 'accent', dx: 0, dy: 62 }]],
          body: `HR data arrives. On the left, it creates another Dana unless the loader matches on a shared key. You write that logic for each source.\n\nOn the right, HR used the same IRI, so the facts attach on load. If HR had minted its own IRI, you would face the same matching work.` },
        { title: 'Add a rule', kind: 'Inference', drop: 'hr hp', add: 'cls ty', code: 'rule', focus: '4,6-7', state: 'rt:active cls:found ty:new t:active d:out m:out',
          body: `In RDF the schema is data too. Say that whatever \`:memberOf\` points at is a \`:Team\`, and a store with RDFS **inference** derives the type.\n\nIt derives, it does not validate. Point \`:memberOf\` at a printer by mistake and the printer becomes a team. Rejecting bad data is the job of SHACL, a separate standard.\n\nOn the left, someone wrote \`Team\` by hand. Only a graph type or your loader rejects a wrong target.` },
        { title: 'What each makes easy', kind: 'Compare', drop: 'cls', add: 'mp', code: 'pg', focus: '3-4', state: 'm:hot rm:hot d:active t:active rd:active rt:active',
          body: `The property graph makes one application's traversals easy: compact edges and queries that read like the domain. RDF makes **agreement** easy: shared names, standard files and rules that travel with the data.\n\nEach can imitate the other, with effort. Chapter 11 turns this into a decision.`,
          note: ['Failure to avoid', 'Picking RDF for its standards, then giving nobody ownership of the IRIs. You pay the cost and lose the benefit.'],
          facts: { title: 'Property graph vs RDF', rows: [['Identity', 'your key per database', 'global IRI'], ['Schema', 'constraints, graph types', 'RDFS, OWL, SHACL'], ['Missing fact', 'read as false', 'unknown under OWL'], ['Edge properties', 'built in', 'extra node or 1.2'], ['Inference', 'your own code', 'standard rules'], ['Interchange', 'product tools, CSV', 'Turtle, JSON-LD'], ['Query language', 'Cypher, GQL, Gremlin', 'SPARQL']], note: 'Middle column: property graph. Right column: RDF.' } },
      ],
      quiz: { q: 'Twelve agencies publish supplier data. No one controls all the pipelines, and new publishers join each quarter. Which property matters most?', options: ['Compact edges that carry dates and amounts as properties', 'Query syntax that developers can read on the first day', 'Shared global identifiers and a standard exchange format', 'Fast multi-hop traversal inside a single application'], answer: 2, why: 'The hard part is combining data from parties you do not control. Shared IRIs and standard files address it directly. The other options help one team inside one system.' },
      sources: [['W3C: RDF 1.1 Primer', 'https://www.w3.org/TR/rdf11-primer/'], ['W3C: OWL 2 Primer', 'https://www.w3.org/TR/owl2-primer/'], ['Neo4j: graph database concepts', 'https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/']],
    },
  ],
};
