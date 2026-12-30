import { node, edge, panel } from '../scene.js';

export default {
  id: 'types', title: 'Database Types', lessons: [
    {
      slug: 'the-graph-landscape', title: 'The Graph Landscape',
      real: { name: 'Wikidata outgrows its graph database', text: `Wikidata answers public queries from an RDF database called Blazegraph. It no longer scales efficiently as Wikidata grows, so the team is moving to another RDF engine, QLever. The new service opened to everyone in November 2026. Users must switch to new endpoints, and queries that use Blazegraph-only features must be rewritten.`,
        source: ['Wikidata: query service backend update', 'https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service/WDQS_backend_update'] },
      scene: {
        pg: node(-170, -160, 'Property graph', { badge: 'Model' }), rdf: node(190, -160, 'RDF', { badge: 'Model' }),
        nat: node(-290, 30, 'Graph engine', { badge: 'Neo4j' }), rel: node(50, 20, 'On relational', { badge: 'Spanner Graph' }), tri: node(280, 30, 'Triplestore', { badge: 'GraphDB' }),
        mul: node(-50, 190, 'Multi-model', { badge: 'ArangoDB' }), ana: node(-270, 200, 'Analytics', { badge: 'Neptune Analytics' }),
        e1: edge('nat', 'pg'), e2: edge('tri', 'rdf'), e3: edge('rel', 'pg'), e4: edge('rel', 'rdf', 'Ontop', { dash: true }), e5: edge('mul', 'pg'), e6: edge('nat', 'ana', 'load a copy', { dash: true, at: 0.42 }),
      },
      steps: [
        { title: 'Two models, many engines', kind: 'Map', add: 'pg rdf',
          body: `Your graph database cannot keep up, as happened to Wikidata. You ask for a replacement and get a shortlist of products that barely resemble each other. Split the choice in two: the **data model**, then the **engine** that runs it.\n\nTwo models dominate. A **property graph** has nodes and typed edges that carry key-value properties. **RDF** is a W3C standard that writes every fact as subject, predicate, object.` },
        { title: 'Dedicated engines', kind: 'Family', add: 'nat tri e1 e2', state: 'nat:active tri:active e1:new e2:new',
          body: `These products own their storage and planner and exist to run graph queries.\n\nOn the property graph side, Neo4j is the familiar name. On the RDF side they are called **triplestores**, such as GraphDB or Apache Jena TDB. Wikidata's old and new engines both belong here, so its data model did not have to change. You get mature graph tooling, and one more database to feed and operate.` },
        { title: 'Graph on relational', kind: 'Family', add: 'rel e3 e4', state: 'rel:found e3:new e4:new nat:out tri:out e1:out e2:out',
          body: `Suppose your data is not in a graph store at all, but in company tables. Here it stays there and a graph is declared over it. Spanner Graph, BigQuery Graph and Oracle do it inside the SQL engine. PuppyGraph sits outside and queries your sources.\n\nOntop does the same for RDF: it translates SPARQL, the RDF query language, into SQL.` },
        { title: 'Multi-model', kind: 'Family', add: 'mul e5', state: 'mul:found e5:new nat:out tri:out rel:out e1:out e2:out e3:out e4:out',
          body: `A multi-model engine stores documents, key-values and graphs together. ArangoDB is one, and Azure Cosmos DB offers a Gremlin graph API next to its document API.\n\nIt is convenient when the graph is one feature among several. Test your deepest traversal early, because the engine was designed for more than one job.` },
        { title: 'Analytics engines', kind: 'Family', add: 'ana e6', state: 'ana:found nat:active e6:hot tri:out rel:out mul:out e1:out e2:out e3:out e4:out e5:out',
          body: `Ranking every Wikidata item by its links, or finding communities, touches the whole graph. Engines such as Neptune Analytics and Neo4j Graph Data Science load the graph into memory for this.\n\nThey complement the transactional store. Plan for the load step and for results that are as old as the last copy.` },
        { title: 'Place the product first', kind: 'Rule of thumb', state: 'pg:active rdf:active',
          body: `For every product, ask three things: which model, who owns the data, and is it built for many small traversals or a few huge ones? Wikidata stayed with RDF, so its users keep SPARQL. A change of model would mean rewriting every query.\n\nLabels blur. Amazon Neptune Database serves both models. You may also meet **hypergraphs**, where one edge joins more than two nodes. In both main models you get that effect with an extra node.`,
          note: ['Failure to avoid', 'Benchmarking a transactional store with whole-graph algorithms, then rejecting it for being slow.'],
          facts: { title: 'Five families', rows: [['Graph engine', 'Neo4j', 'live traversals'], ['Triplestore', 'GraphDB, QLever', 'shared meaning'], ['On relational', 'Spanner Graph', 'data stays put'], ['Multi-model', 'ArangoDB', 'one of several'], ['Analytics', 'Neptune Analytics', 'whole graph']] } },
      ],
      quiz: { q: 'All your entities already live in a governed warehouse. Analysts want weekly 3-hop fraud queries. What do you evaluate first?', options: ['A graph layer over the warehouse tables', 'A dedicated graph engine fed by streaming', 'A triplestore with a company-wide ontology', 'A multi-model database that replaces the warehouse'], answer: 0, why: 'Weekly, moderate-depth queries on data that is already governed do not justify a second copy. Move to a dedicated engine if a test shows the layer is too slow.' },
      sources: [['gdotv: graph on relational landscape', 'https://gdotv.com/blog/graph-on-relational-engines-landscape/'], ['AWS: what is Neptune Analytics?', 'https://docs.aws.amazon.com/neptune-analytics/latest/userguide/what-is-neptune-analytics.html'], ['Neptune FAQs', 'https://aws.amazon.com/neptune/faqs/']],
    },
    {
      slug: 'labeled-property-graphs', title: 'Labeled Property Graphs',
      real: { name: 'The LastPass breach of 2022', text: `An attacker stole the login of a senior DevOps engineer at LastPass and reached its cloud backups. The credentials were valid, so investigators could not tell the attacker's activity from the engineer's normal work. AWS GuardDuty alerts exposed it when the attacker tried to use cloud IAM roles for unauthorized activity.`,
        source: ['Cybersecurity Dive: LastPass breach timeline', 'https://www.cybersecuritydive.com/news/lastpass-cyberattack-timeline/643958/'] },
      code: {
        one: { title: 'Lossy', tab: 'One', lang: 'cypher', tone: 'bad', src: `
MATCH (p:Person {id: 'eng-4'}), (r:Role {id: 'backup-admin'})
MERGE (p)-[a:ASSUMED]->(r)
SET a.at = datetime(), a.ip = $ip` },
        many: { title: 'Safe', tab: 'Many', lang: 'cypher', tone: 'good', src: `
MATCH (p:Person {id: 'eng-4'}), (r:Role {id: 'backup-admin'})
MERGE (p)-[a:ASSUMED {session: $session}]->(r)
SET a.at = datetime($at), a.ip = $ip` },
        labels: { title: 'Labels', tab: 'Labels', lang: 'cypher', src: `
CREATE (:Person:Engineer {id: 'eng-4', team: 'DevOps'})
CREATE (:Role {id: 'backup-admin'});

MATCH (e:Engineer)-[:ASSUMED]->(r:Role)
RETURN e.id, r.id` },
        typo: { title: 'Typo', tab: 'Typo', lang: 'cypher', src: `
// creates a new label without complaint
CREATE (:Rloe {id: 'key-admin'});

// and this never finds it
MATCH (r:Role) RETURN r.id` },
      },
      scene: {
        dana: node(-230, 60, 'Engineer 4', { badge: 'Person : Engineer' }), role: node(200, -60, 'backup-admin', { badge: 'Role' }),
        a: edge('dana', 'role', 'ASSUMED'), a1: edge('dana', 'role', 'ASSUMED', { bend: -75 }), a2: edge('dana', 'role', 'ASSUMED', { bend: 75 }),
        pd: panel(-230, 180, 'Engineer 4', ['id: eng-4', 'team: DevOps'], { w: 130 }),
        pa: panel(30, 130, 'ASSUMED', ['type: ASSUMED', 'eng-4 to backup-admin', 'at: 09:14', 'ip: 10.0.4.7'], { w: 200 }),
        p1: panel(-150, -145, 'session s-101', ['at: 09:14', 'ip: 10.0.4.7'], { w: 140 }),
        p2: panel(110, 160, 'session s-102', ['at: 23:51', 'ip: 203.0.113.9'], { w: 150 }),
        typo: node(210, 100, 'key-admin', { badge: 'Rloe' }),
        app2: node(-10, 200, 'Engineer 4', { badge: 'Employee' }),
      },
      around: `
        dana: DevOps team, Laptop 31, log-reader, deployer
        role: Backup bucket, Snapshot store, <Engineer 9, <Backup job
        DevOps team: <Engineer 12
        log-reader: Audit logs, <Engineer 12
        deployer: Build server, App cluster
        Backup bucket: Backup key
        typo: Backup key, Database key, Vault key, <Engineer 2
        Database key: <Customer DB
        app2: Contract 88, Payroll, Manager 6, Berlin office
        Manager 6: <Employee 51, <Employee 52
        Berlin office: <Employee 52`,
      steps: [
        { title: 'Labels are sets', kind: 'Node', add: 'dana role pd', code: 'labels', focus: '1-2', state: 'dana:active',
          body: `An investigator asks who assumed the role that opens the backups, and when. You build an access graph, with made-up names and times here. In a **labeled property graph** a node can carry several labels at once. Engineer 4 is a \`Person\` and an \`Engineer\`.\n\nTo the database, labels are tags with no meaning. It does not know that every engineer is a person unless you write both.` },
        { title: 'An edge is a full record', kind: 'Edge', alone: true, drop: 'pd', add: 'a pa', code: 'labels', focus: '4', state: 'a:hot pa:row0:row1:row2:row3',
          body: `A relationship has an identity of its own, exactly one type, a start, an end and its own properties.\n\nSo the context of a connection has an obvious home. Time and source address describe this act of assuming the role. They describe neither the engineer nor the role. For the investigator, they are the evidence.` },
        { title: 'One edge for many events', kind: 'Avoid', alone: true, code: 'one', focus: '2-3', state: 'a:hot pa:row2:row3 dana:active role:active',
          tags: [['pa', '09:14 is lost at 23:51', { tone: 'bad', dx: 30, dy: 156 }]],
          body: `This \`MERGE\`, which means "find or create", matches any \`ASSUMED\` edge between the two nodes. The second session finds the first edge and overwrites it.\n\nThe engineer logs in at 09:14. Someone with the stolen password logs in at 23:51 from an unknown address. Only one edge remains, so the investigator cannot compare the two. Nothing fails, so nobody notices.` },
        { title: 'Parallel edges', kind: 'Prefer', alone: true, drop: 'a pa', add: 'a1 a2 p1 p2', code: 'many', focus: '2', state: 'a1:new a2:new p2:row0:row1',
          body: `Two edges of the same type may join the same two nodes. Put the session id in the \`MERGE\` pattern so each session gets one edge and a retry does not add another. Now the odd address at 23:51 stands out.\n\nThe limit: nothing can point **at** an edge. When an alert or an approval must refer to the session, make it a node.` },
        { title: 'Schema is optional', kind: 'Production failure', near: 'typo', drop: 'a1 a2 p1 p2', add: 'a typo', code: 'typo', focus: '1-2,5', state: 'typo:found dana:out a:out role:active',
          tags: [['typo', 'invisible to :Role queries', { tone: 'bad', dx: 0, dy: 82 }]],
          body: `By default, Neo4j creates any label you name. A loader with a typo produces \`Rloe\` nodes. The access review misses a role that opens three encryption keys, and no error appears.\n\nThat freedom helps on day one and hurts with the third team. Declare constraints, or a graph type where your version has it, and check for unexpected labels in CI.` },
        { title: 'Meaning stays local', kind: 'Trade-off', near: 'app2', drop: 'typo', add: 'app2', code: 'labels', focus: '1', state: 'dana:active app2:active role:out a:out',
          tags: [['app2', 'same person, other app', { tone: 'accent', dx: 0, dy: 62 }]],
          body: `The HR team loads the same person as \`Employee\`. The model has no global names, so nothing says the two are one. The HR facts form an island, and the investigator sees half the picture. You need a shared key and an agreed label list.\n\nInside one application this is a fair price for a compact model that reads like your domain.`,
          facts: { title: 'What the model gives you', rows: [['Labels per node', 'a set', 'zero or more'], ['Types per edge', 'fixed at creation', 'exactly one'], ['Edge properties', 'built in', 'yes'], ['Parallel edges', 'same type and ends', 'yes'], ['Edge to an edge', 'needs a node', 'no', true], ['Global names', 'by convention', 'no']] } },
      ],
      quiz: { q: 'Each role assumption now needs a reviewer, and alerts must link to it. You store it as an ASSUMED edge. What changes?', options: ['Add a reviewer name and a list of alert ids to the edge', 'Add a REVIEWED edge from the reviewer to the role', 'Turn the assumption into a Session node with its own edges', 'Add a second label to the engineer for each reviewed session'], answer: 2, why: 'Reviewers and alerts must connect to the event itself, and an edge cannot be the end of another edge. A name on the edge hides a connection inside text.' },
      sources: [['Neo4j: graph database concepts', 'https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/'], ['Neo4j: GRAPH TYPE compared with SHACL', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/']],
    },
    {
      slug: 'rdf-triples', title: 'RDF Triples',
      real: { name: 'BBC World Cup 2010 website', text: `The BBC needed more than 700 pages for teams, groups and players, with little manual work from journalists. It stored tags and facts as RDF triples, and queries filled each page. Match statistics came from outside suppliers with their own ids. The BBC had to map those ids to its own names before the facts could join up.`,
        source: ['BBC: World Cup 2010 semantic publishing', 'https://www.bbc.co.uk/blogs/bbcinternet/2010/07/bbc_world_cup_2010_dynamic_sem.html'] },
      code: {
        ttl: { title: 'Turtle', tab: 'Facts', lang: 'turtle', src: `
PREFIX ply: <https://id.example.com/player/>
PREFIX team: <https://id.example.com/team/>
PREFIX fb: <https://id.example.com/football#>

ply:lampard fb:playsFor team:england .
ply:lampard fb:shirt 8 .
ply:lampard fb:label "Frank Lampard"@en .` },
        bad: { title: 'Turtle', tab: 'Split', lang: 'turtle', tone: 'bad', src: `
PREFIX fb: <https://id.example.com/football#>

# newsroom
<https://news.example.com/lampard>
    fb:playsFor <https://news.example.com/england> .

# statistics supplier
<https://stats.example.com/p/4711>
    fb:playedIn <https://stats.example.com/m/eng-ger> .` },
        good: { title: 'Turtle', tab: 'Shared', lang: 'turtle', tone: 'good', src: `
PREFIX ply: <https://id.example.com/player/>
PREFIX team: <https://id.example.com/team/>
PREFIX game: <https://id.example.com/match/>
PREFIX fb: <https://id.example.com/football#>

# newsroom
ply:lampard fb:playsFor team:england .

# statistics supplier
ply:lampard fb:playedIn game:eng-ger .` },
        trig: { title: 'TriG', tab: 'Graphs', lang: 'turtle', src: `
PREFIX ply: <https://id.example.com/player/>
PREFIX team: <https://id.example.com/team/>
PREFIX game: <https://id.example.com/match/>
PREFIX fb: <https://id.example.com/football#>
PREFIX src: <https://id.example.com/source/>

GRAPH src:news { ply:lampard fb:playsFor team:england . }
GRAPH src:stats { ply:lampard fb:playedIn game:eng-ger . }

src:stats fb:loadedOn "2010-06-28" .` },
      },
      scene: {
        co: node(-150, 0, 'ply:lampard'), db: node(130, -120, 'team:england'), pii: node(130, 130, 'game:eng-ger'),
        dep: edge('co', 'db', 'fb:playsFor'), exp: edge('co', 'pii', 'fb:playedIn'),
        iri: panel(-90, 140, 'ply:lampard is short for', ['https://id.example.com', '/player/lampard'], { w: 200 }),
        t1: node(130, 20, '8', { badge: 'integer' }), lb: node(-30, 170, '"Frank Lampard"', { badge: 'English text' }),
        te: edge('co', 't1', 'fb:shirt'), le: edge('co', 'lb', 'fb:label'),
        co2: node(-150, 170, 'p/4711', { badge: 'stats supplier' }), exp2: edge('co2', 'pii', 'fb:playedIn'),
        g1: panel(-250, -145, 'graph src:news', ['lampard playsFor england'], { w: 220 }),
        g2: panel(-230, 140, 'graph src:stats', ['lampard playedIn eng-ger'], { w: 200 }),
      },
      around: `
        co: Chelsea
        db: <Terry, <Cole, <Milner, <Rooney, Group C
        Terry: Chelsea
        Cole: Chelsea
        Milner: Aston Villa
        Group C: <USA, <Algeria, <Slovenia
        pii: Germany, Last 16, Bloemfontein, 27 June 2010
        Germany: <Klose, <Müller, <Özil
        Klose: Bayern Munich
        Müller: Bayern Munich`,
      steps: [
        { title: 'One fact, three parts', kind: 'Triple', alone: true, add: 'co db dep', code: 'ttl', focus: '5', state: 'dep:new',
          body: `The newsroom knows who plays for England. A supplier knows who played in which match. Every player page needs both, and nobody has time to design a joint schema before the tournament.\n\n**RDF** breaks everything into **triples**: subject, predicate, object. Lampard, plays for, England. A set of triples is a graph.\n\nThe names and addresses in this lesson are simplified.` },
        { title: 'Names are global', kind: 'IRI', alone: true, add: 'iri', code: 'ttl', focus: '1-3', state: 'co:found db:active',
          body: `Things and predicates are named with **IRIs**, which look like web addresses. An IRI is an identifier. It does not have to open a page, though it helps if it does.\n\n**Turtle**, a text format for RDF, shortens them with prefixes. The full name is what the database compares.` },
        { title: 'Values are triples too', kind: 'Literal', alone: true, drop: 'iri', add: 't1 lb te le', code: 'ttl', focus: '6-7', state: 't1:active lb:active te:new le:new db:out dep:out',
          body: `RDF has no property box on a node. A shirt number or a name is one more triple whose object is a **literal**: a plain value with a datatype, or text with a language tag.\n\nThis is uniform and easy to merge. It also means one player record with ten fields becomes about ten triples.` },
        { title: 'Each team invents a name', kind: 'Avoid', drop: 't1 lb', add: 'co2 pii exp2', code: 'bad', focus: '4-5,8-9', state: 'co:active co2:found exp2:hot dep:hot',
          tags: [['co2', 'same player, second node', { tone: 'bad', dx: -10, dy: 82 }]],
          body: `Loading two files into one store always works. Whether they **connect** depends on the names.\n\nThe supplier called Lampard \`p/4711\`. The merged graph has two islands, England's players in one, matches in the other, and "which matches did England's players appear in?" returns nothing. The England page is published with an empty results box, and no error is logged.` },
        { title: 'Agree on the names', kind: 'Prefer', drop: 'co2', add: 'exp', code: 'good', focus: '7,10', state: 'co:found dep:new exp:new', run: 'db co pii',
          body: `When both sources use the same IRI, merging is a plain union of triples. The England page fills itself. The BBC mapped supplier ids to its own names as the feeds came in.\n\nThe work moves to governance: someone owns the namespace, ids come from a stable key, and names never contain things that change, such as a player's club or a version.`,
          note: ['Rule of thumb', 'Agree on identifiers before you agree on an ontology. It costs less and pays back sooner.'] },
        { title: 'Remember who said it', kind: 'Named graph', alone: true, add: 'g1 g2', code: 'trig', focus: '7-8,10', state: 'g1:row0 g2:row0 dep:hot exp:hot',
          body: `The supplier sends a corrected file after the match. Which triples do you replace? After a merge, a triple does not say where it came from. A **named graph** groups triples under an IRI of its own.\n\nUse one per source or per load. You can then describe the load, query one source, or replace yesterday's statistics without touching the newsroom's facts.`,
          facts: { title: 'RDF building blocks', rows: [['IRI', 'global name', 'ply:lampard'], ['Literal', 'object only', '8, "England"@en'], ['Blank node', 'thing with no name', '_:b0'], ['Triple', 'one fact', 's p o'], ['Named graph', 'group of triples', 'src:stats', true]] } },
      ],
      quiz: { q: 'You merge RDF from the newsroom and the statistics supplier. Both load cleanly, but a query across them returns no rows. What do you check first?', options: ['Whether the triplestore has enough memory for both files', 'Whether both sources use the same IRIs for the same players', 'Whether each file was loaded in its own named graph', 'Whether both files use Turtle with identical prefixes'], answer: 1, why: 'RDF joins on identical IRIs. Prefix names are only shorthand and may differ. Named graphs can matter for how you query, but mismatched identifiers are the usual cause.' },
      sources: [['W3C: RDF 1.1 Primer', 'https://www.w3.org/TR/rdf11-primer/'], ['W3C: RDF 1.1 Turtle', 'https://www.w3.org/TR/turtle/'], ['W3C: RDF 1.1 TriG', 'https://www.w3.org/TR/trig/']],
    },
    {
      slug: 'facts-about-facts', title: 'Facts About Facts',
      real: { name: 'Pluto in Wikidata', text: `In 2006, Pluto stopped being classed as a planet. Wikidata needs more than the bare fact, or a reader who finds "planet" elsewhere cannot tell which is current. It keeps both statements with dates and a source. "Dwarf planet" is marked preferred, and "planet" is marked deprecated. A default query returns only the first one.`,
        source: ['Wikidata: Pluto', 'https://www.wikidata.org/wiki/Q339#P31'] },
      code: {
        pg: { title: 'Cypher', tab: 'Edge', lang: 'cypher', src: `
MATCH (p:Body {id: 'pluto'}),
      (c:Class {id: 'dwarf-planet'})
CREATE (p)-[:INSTANCE_OF {
  source: 'iau-8747',
  since: 2006
}]->(c)` },
        nary: { title: 'Turtle', tab: 'Node', lang: 'turtle', tone: 'good', src: `
PREFIX : <https://id.example.com/sky#>

:st17 a :Classification ;
    :body :pluto ;
    :class :dwarf-planet ;
    :source :iau-8747 ;
    :since 2006 .` },
        old: { title: 'Turtle', tab: 'Old', lang: 'turtle', tone: 'bad', src: `
PREFIX : <https://id.example.com/sky#>
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>

:stmt1 a rdf:Statement ;
    rdf:subject :pluto ;
    rdf:predicate :instanceOf ;
    rdf:object :dwarf-planet ;
    :source :iau-8747 .
# :pluto :instanceOf :dwarf-planet  is still not stated` },
        r12: { title: 'Turtle', tab: '1.2', lang: 'turtle', src: `
VERSION "1.2"
PREFIX : <https://id.example.com/sky#>

# states the fact and describes it, twice
:pluto :instanceOf :dwarf-planet
    ~ :obs1 {| :source :iau-8747 ; :since 2006 |}
    ~ :obs2 {| :source :atlas ; :since 2008 |} .

# describes a claim without stating it
<< :pluto :instanceOf :planet ~ :obs3 >>
    :source :old-book .` },
      },
      scene: {
        co: node(-220, 90, 'pluto'), db: node(200, -70, 'dwarf-planet'), dep: edge('co', 'db', 'instanceOf', { at: 0.62 }),
        props: panel(30, 140, 'INSTANCE_OF', ['source: iau-8747', 'since: 2006'], { w: 160 }),
        d17: node(-10, 10, 'st17', { badge: 'Classification' }), fr: edge('d17', 'co', 'body'), to: edge('d17', 'db', 'class'),
        src: node(-150, -140, 'iau-8747'), cf: node(110, 150, '2006'), se: edge('d17', 'src', 'source'), ce: edge('d17', 'cf', 'since'),
        st: node(0, -130, 'stmt1', { badge: 'rdf:Statement' }), s1: edge('st', 'co', 'rdf:subject'), s3: edge('st', 'db', 'rdf:object'),
        prd: node(200, 110, 'instanceOf'), s2: edge('st', 'prd', 'rdf:predicate'),
        tt: panel(20, 70, 'triple term', ['pluto instanceOf dwarf-planet'], { w: 230 }),
        o1: node(-150, -90, 'obs1', { badge: 'iau-8747, 2006' }), o2: node(190, 175, 'obs2', { badge: 'atlas, 2008' }),
        r1: edge('o1', 'tt', 'rdf:reifies', { at: 0.45 }), r2: edge('o2', 'tt', 'rdf:reifies'),
        tl: panel(-20, 200, 'triple term, not stated', ['pluto instanceOf planet'], { w: 210 }),
        o3: node(-260, 215, 'obs3', { badge: 'old-book' }), r3: edge('o3', 'tl'),
      },
      steps: [
        { title: 'Facts need context', kind: 'Problem', add: 'co db dep', code: 'pg', focus: '3', state: 'dep:hot',
          tags: [['dep', 'says who? since when?', { tone: 'accent', dx: 0, dy: -52 }]],
          body: `A pupil asks an assistant built on your graph whether Pluto is a planet. It says "dwarf planet". The pupil's old book says "planet". Who is right, and since when?\n\nYou need facts about the fact: source, date, sometimes confidence. The two graph models handle this differently, and the choice is painful to change once data is loaded.` },
        { title: 'Property graph: on the edge', kind: 'Edge property', add: 'props', code: 'pg', focus: '3-6', state: 'dep:hot props:row0:row1',
          body: `Here it is easy. The edge is a record, so source and date become its properties. The source is a circular from the International Astronomical Union (IAU).\n\nIt holds simple values only. When \`source\` should be a real node that other facts link to, or a second source confirms the same fact, you need one edge per observation or a node in the middle.` },
        { title: 'Make the fact a thing', kind: 'N-ary relation', drop: 'dep props', add: 'd17 fr to src cf se ce', code: 'nary', focus: '3-7', state: 'd17:found fr:new to:new se:new ce:new',
          body: `A plain RDF triple has no room for extras. The classic answer is an **n-ary relation**: a resource for the classification, linked to every participant. Wikidata gives each statement its own node in this way.\n\nIt works in any triplestore, and the same shape works in a property graph. The cost is that one hop becomes two, so many teams, Wikidata included, also keep the direct triple for traversal.` },
        { title: 'Four triples to quote one', kind: 'Avoid', drop: 'd17 src cf', add: 'st prd s1 s2 s3', code: 'old', focus: '4-7,9', state: 'st:found',
          tags: [['db', 'describes it, never states it', { tone: 'bad', dx: 20, dy: -62 }]],
          body: `**Reification** means turning a statement into something you can describe. The original RDF vocabulary spells out subject, predicate and object by hand.\n\nIt is verbose, and it does **not** assert the fact. Teams load it, ask what Pluto is and get nothing. RDF 1.2 Schema lists this vocabulary as legacy.` },
        { title: 'RDF 1.2: triple terms', kind: 'Reifier', drop: 'st prd', add: 'dep tt o1 r1', move: { co: [-270, 60], db: [230, -100] }, code: 'r12', focus: '5-6', state: 'tt:row0 o1:found r1:new',
          body: `RDF 1.2 lets a triple be the object of another triple. That quoted triple is a **triple term**.\n\nYou do not describe the term directly. A **reifier**, here \`obs1\`, points at it with \`rdf:reifies\` and carries the context. The \`{| |}\` syntax states the fact and describes it in one go.` },
        { title: 'Many sources, open claims', kind: 'Prefer', add: 'o2 r2 tl o3 r3', code: 'r12', focus: '7,10-11', state: 'o1:active o2:active o3:found r3:hot tt:row0 tl:row0',
          body: `A second source, an atlas we made up, says the same, so the fact gets two reifiers. Each keeps its own source and date.\n\nThe old book says "planet". \`<< >>\` records that claim **without** stating it, so a normal query will not return it as true. Wikidata reaches a similar result with its deprecated rank. That also suits facts extracted by an LLM and awaiting review.` },
        { title: 'What you can ship today', kind: 'Status', drop: 'tl o3 o2', code: 'r12', focus: '1', state: 'tt:row0 o1:active',
          body: `RDF 1.2 is not a finished standard. In December 2026 its Concepts document is a Candidate Recommendation Draft, while Turtle 1.2 and SPARQL 1.2 are Working Drafts. RDF 1.1 remains the current Recommendation.\n\nTest your store with your own data before you depend on it. N-ary nodes are the portable choice, and they stay valid later.`,
          facts: { title: 'Ways to describe a fact', rows: [['Edge property', 'property graph', 'simple values'], ['N-ary node', 'both models', 'portable', true], ['rdf:Statement', 'RDF', 'legacy'], ['Reifier', 'RDF 1.2', 'draft'], ['Named graph', 'RDF', 'per batch']], note: 'W3C status checked on 30 December 2026.' } },
      ],
      quiz: { q: 'An extraction pipeline proposes supplier links between companies that a human must approve. Several documents may support the same one. You must run on any RDF 1.1 store. What do you model?', options: ['A direct triple for each proposal, deleted if it is rejected', 'A direct triple for each proposal, plus a confidence triple on the company', 'An rdf:Statement for each proposal, read by production queries as a fact', 'A Proposal node linked to both companies and its documents'], answer: 3, why: 'A node holds many sources and a review state in plain triples, and does not claim the link is true. Add the direct triple on approval. A confidence on the company would not say which link it describes.' },
      sources: [['W3C: RDF 1.2 Concepts', 'https://www.w3.org/TR/rdf12-concepts/'], ['W3C: RDF 1.2 Turtle', 'https://www.w3.org/TR/rdf12-turtle/'], ['W3C: defining n-ary relations', 'https://www.w3.org/TR/swbp-n-aryRelations/'], ['Wikibase: how statements become RDF', 'https://www.mediawiki.org/wiki/Wikibase/Indexing/RDF_Dump_Format']],
    },
    {
      slug: 'native-or-layered', title: 'Native or Layered',
      real: { name: 'LinkedIn: People You May Know', text: `LinkedIn used to compute its connection suggestions offline, so they were limited and only updated periodically. It moved them to LIquid, the graph database it built itself. Query volume went from 120 to 18,000 per second, and latency fell from over 1 second to under 50 ms on average. A connection made seconds ago now counts.`,
        source: ['LinkedIn Engineering: LIquid', 'https://www.linkedin.com/blog/engineering/graph-systems/how-liquid-connects-everything-so-our-members-can-do-anything'] },
      code: {
        ddl: { title: 'Declare it', tab: 'Spanner DDL', lang: 'sql', src: `
CREATE OR REPLACE PROPERTY GRAPH Network
  NODE TABLES (Member)
  EDGE TABLES (
    MemberKnows
      SOURCE KEY (id) REFERENCES Member (id)
      DESTINATION KEY (to_id) REFERENCES Member (id)
      LABEL Knows
  );` },
        cy: { title: 'Any engine', tab: 'Cypher', lang: 'cypher', src: `
MATCH (a:Member {name: 'Priya'})
      -[:KNOWS*1..5]->(b:Member)
RETURN DISTINCT b.name` },
        gql: { title: 'Query it', tab: 'GQL', lang: 'sql', src: `
GRAPH Network
MATCH (a:Member {name: 'Priya'})-[:Knows]->(b:Member)
RETURN b.name` },
      },
      scene: {
        app: node(-290, -130, 'Member app'), tbl: panel(-110, 40, 'relational store', ['Member', 'MemberKnows', 'Employer'], { w: 150 }), wr: edge('app', 'tbl', 'writes'),
        q: node(270, -150, 'Graph query'),
        etl: node(60, 170, 'Pipeline'), nat: node(260, 80, 'Graph store', { badge: 'own storage' }), c1: edge('tbl', 'etl', 'changes'), c2: edge('etl', 'nat', 'load'), qn: edge('q', 'nat'),
        inn: node(80, -40, 'Graph view', { badge: 'same engine' }), i1: edge('inn', 'tbl'), qi: edge('q', 'inn', 'GQL'),
        lay: node(240, 60, 'Graph layer', { badge: 'separate engine' }), l1: edge('lay', 'tbl', 'SQL'), ql: edge('q', 'lay', 'Cypher'),
        lake: panel(-10, 190, 'lakehouse', ['Page views', 'Job posts'], { w: 120 }), l2: edge('lay', 'lake', 'scan'),
      },
      steps: [
        { title: 'The data already has a home', kind: 'Starting point', add: 'app tbl wr q', code: 'cy', focus: '1-3', state: 'tbl:row0:row1 q:active',
          tags: [['q', 'where does this run?', { tone: 'accent', dx: -10, dy: 82 }]],
          body: `You run a professional network. Members and their connections live in a relational store that the app writes to. Now the home page must suggest people Priya may know, which is a path query.\n\nThree architectures can answer it. They differ in one thing that shapes everything else: **who owns the bytes** the graph query reads. Priya and the tables are made up.` },
        { title: 'Native: a second store', kind: 'Native', add: 'etl nat c1 c2 qn', code: 'cy', focus: '2', state: 'nat:found c1:new c2:new qn:new', run: 'etl nat',
          body: `A **native** graph database owns its storage and lays it out for graph work. You copy the data in through a pipeline.\n\nIt suits deep, frequent, low-latency traversals, such as suggestions on every page view. In exchange you run a second system, a feed that can fall behind, and a second copy of the access rules. If the feed is late, Priya is offered someone she added this morning.` },
        { title: 'In-engine: a view on tables', kind: 'Graph in relational', drop: 'etl nat', add: 'inn i1 qi', code: 'ddl', focus: '1-8', state: 'inn:found tbl:row0:row1 i1:new qi:new', run: 'q inn',
          body: `The SQL engine itself understands graph patterns. You declare that \`Member\` holds the nodes and \`MemberKnows\` the edges, and nothing is copied.\n\nSpanner Graph, BigQuery Graph and Oracle work this way. Fresh data, one backup, one set of permissions. You accept that engine's query language and its table layout.` },
        { title: 'Layered: an engine in front', kind: 'Layered', drop: 'inn', add: 'lay lake l1 l2 ql', code: 'cy', focus: '2', state: 'lay:found l1:new l2:new ql:new', run: 'q lay',
          body: `A **layered** engine sits outside and turns graph queries into SQL or scans on the source. PuppyGraph does this for property graphs, Ontop for RDF.\n\nIt can span several sources, such as the member tables and job posts in the lakehouse, and it avoids the copy. PuppyGraph targets analytics and does not write back to the sources.` },
        { title: 'Unplanned load on the source', kind: 'Avoid', drop: 'lake', code: 'cy', focus: '2', state: 'tbl:row0:row1:row2 lay:active l1:hot app:active wr:hot',
          tags: [['tbl', 'app slows down', { tone: 'bad', dx: -20, dy: 138 }], ['lay', '5-hop query', { tone: 'accent', dx: 10, dy: 104 }]],
          body: `"Zero copy" means the source does the reading. Point a layer at the database behind the live app, run one wide five-hop query, and members feel it.\n\nThe graph team sees a slow query. The app team sees sign-ins and messages time out, and gets paged for an incident it did not cause.` },
        { title: 'Start close to the data', kind: 'Prefer', drop: 'lay', add: 'inn i1 qi etl nat c1 c2', move: { nat: [270, 100], etl: [70, 180] }, code: 'gql', focus: '1-3', state: 'inn:found qi:hot i1:hot nat:out etl:out c1:out c2:out qn:out',
          body: `If the platform already offers graph queries, prove value there or on a replica. Move to a native store when a measured query misses its target after you have fixed the layout.\n\nGo native at once if deep traversal **is** the product, such as inline fraud scoring. LinkedIn's suggestions are such a case: thousands of graph queries a second, with a member waiting.`,
          note: ['Careful with the word', '"Native" describes ownership of storage. It says nothing about speed on your queries. Measure those.'],
          facts: { title: 'Who owns the bytes?', rows: [['Native', 'fast hops', 'pipeline, lag'], ['In-engine', 'fresh, one system', 'host limits', true], ['Layered', 'many sources', 'source load']] } },
      ],
      quiz: { q: 'A payment check needs a 4-hop traversal inside a tight latency budget, thousands of times a second. The data is in an operational SQL database with no graph support. What fits?', options: ['A native graph store fed by change capture, with lag monitored', 'A layered engine that queries the operational database directly', 'A nightly export into an in-memory graph analytics engine', 'A layered engine over the data lake, refreshed every hour'], answer: 0, why: 'Frequent, deep, low-latency traversal is where owning the storage pays. A layer would load the live database, and nightly or hourly copies are too old for a payment check.' },
      sources: [['gdotv: graph on relational landscape', 'https://gdotv.com/blog/graph-on-relational-engines-landscape/'], ['Spanner Graph: schema best practices', 'https://cloud.google.com/spanner/docs/graph/best-practices-designing-schema'], ['Ontop: introduction', 'https://ontop-vkg.org/guide/']],
    },
    {
      slug: 'one-fact-two-models', title: 'One Fact, Two Models',
      real: { name: 'Amazon Neptune customers', text: `Amazon Neptune supports both property graphs and RDF, but a customer must pick one, and that choice decides which query languages work on the data. The Neptune team wrote in 2021 that customers often struggle with it. Some made the wrong choice and had no easy way to reverse it later.`,
        source: ['Neptune team: Graph? Yes! Which one? Help!', 'https://arxiv.org/abs/2110.13348'] },
      code: {
        pg: { title: 'Property graph', tab: 'Cypher', lang: 'cypher', src: `
MERGE (g:Company {id: 'github'})
MERGE (m:Company {id: 'microsoft'})
MERGE (g)-[o:OWNED_BY]->(m)
SET o.since = date('2018-10-26')` },
        rdf: { title: 'RDF 1.1', tab: 'Turtle', lang: 'turtle', src: `
PREFIX : <https://id.example.com/org#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

:github :ownedBy :microsoft .

:o1 a :Ownership ;
    :owned :github ;
    :owner :microsoft ;
    :since "2018-10-26"^^xsd:date .` },
        rule: { title: 'A rule stored as data', tab: 'Schema rule', lang: 'turtle', src: `
PREFIX : <https://id.example.com/org#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

:ownedBy rdfs:range :Company .

# with RDFS inference on, this follows:
# :microsoft a :Company .` },
      },
      scene: {
        d: node(-290, -70, 'GitHub', { badge: 'Company' }), t: node(-90, 50, 'Microsoft', { badge: 'Company' }), m: edge('d', 't', 'OWNED_BY'),
        mp: panel(-270, 90, 'OWNED_BY', ['since: 2018-10-26'], { w: 150 }),
        rd: node(80, -80, ':github'), rt: node(290, 40, ':microsoft'), rm: edge('rd', 'rt', ':ownedBy'),
        m1: node(120, 100, ':o1', { badge: 'Ownership' }), e1: edge('m1', 'rd', ':owned'), e2: edge('m1', 'rt', ':owner'),
        sd: node(170, 215, '2018-10-26'), e3: edge('m1', 'sd', ':since'),
        hr: node(290, -170, ':contract-77', { badge: 'Contracts' }), eh: edge('rd', 'hr', ':signed'),
        hp: node(-90, -170, 'GitHub', { badge: 'Contracts' }),
        cls: node(290, 180, ':Company', { badge: 'inferred type' }), ty: edge('rt', 'cls', 'a', { dash: true }),
      },
      steps: [
        { title: 'The same sentence twice', kind: 'Side by side', add: 'd t m rd rt rm', code: 'pg', focus: '1-3', state: 'm:new rm:new',
          body: `Procurement asks which of your suppliers belong to the same parent company. You must pick a model before you load anything. One fact to store: "GitHub has been owned by Microsoft since 26 October 2018." On the left is a property graph, on the right RDF.\n\nWithout the date they look alike: two things and an arrow. Most arguments about the models start from this picture and miss where they part.` },
        { title: 'Add the date', kind: 'Edge properties', add: 'mp m1 sd e1 e2 e3', code: 'rdf', focus: '6-9', state: 'm:hot mp:row0 m1:found sd:active e3:new',
          body: `An auditor asks who owned GitHub when a contract was signed, so the date matters. On the left, it is one property on the edge. On the right, RDF 1.1 needs an \`Ownership\` resource, plus the direct triple if you want to keep the short hop.\n\nRDF 1.2 can annotate the triple instead. Where edges carry a lot of context, the property graph stays smaller and easier to read.` },
        { title: 'Add a second source', kind: 'Identity', drop: 'mp m1 sd', add: 'hr eh hp', code: 'rdf', focus: '1,4', state: 'hp:found d:active rd:found hr:active eh:new',
          tags: [['hp', 'match on a key first', { tone: 'accent', dx: 0, dy: 62 }]],
          body: `The contracts system arrives, with a made-up contract 77. On the left, it creates another GitHub unless the loader matches on a shared key. You write that logic for each source, or procurement counts one supplier twice.\n\nOn the right, the contracts data used the same IRI, so the facts attach on load. If it had minted its own IRI, you would face the same matching work.` },
        { title: 'Add a rule', kind: 'Inference', drop: 'hr hp', add: 'cls ty', code: 'rule', focus: '4,6-7', state: 'rt:active cls:found ty:new t:active d:out m:out',
          body: `In RDF the schema is data too. Say that whatever \`:ownedBy\` points at is a \`:Company\`, and a store with RDFS **inference** derives the type.\n\nIt derives, it does not validate. Point \`:ownedBy\` at a person by mistake and the person becomes a company. Rejecting bad data is the job of SHACL, a separate standard.\n\nOn the left, someone wrote \`Company\` by hand. Only a graph type or your loader rejects a wrong target.` },
        { title: 'What each makes easy', kind: 'Compare', drop: 'cls', add: 'mp', code: 'pg', focus: '3-4', state: 'm:hot rm:hot d:active t:active rd:active rt:active',
          body: `The property graph makes one application's traversals easy: compact edges and queries that read like the domain. RDF makes **agreement** easy: shared names, standard files and rules that travel with the data.\n\nEach can imitate the other, with effort. Neptune's customers found that switching later is hard, so decide with your second and third data source in mind. Chapter 11 turns this into a decision.`,
          note: ['Failure to avoid', 'Picking RDF for its standards, then giving nobody ownership of the IRIs. You pay the cost and lose the benefit.'],
          facts: { title: 'Property graph vs RDF', rows: [['Identity', 'your key per database', 'global IRI'], ['Schema', 'constraints, graph types', 'RDFS, OWL, SHACL'], ['Missing fact', 'read as false', 'unknown under OWL'], ['Edge properties', 'built in', 'extra node or 1.2'], ['Inference', 'your own code', 'standard rules'], ['Interchange', 'product tools, CSV', 'Turtle, JSON-LD'], ['Query language', 'Cypher, GQL, Gremlin', 'SPARQL']], note: 'Middle column: property graph. Right column: RDF.' } },
      ],
      quiz: { q: 'Twelve agencies publish supplier data. No one controls all the pipelines, and new publishers join each quarter. Which property matters most?', options: ['Compact edges that carry dates and amounts as properties', 'Query syntax that developers can read on the first day', 'Shared global identifiers and a standard exchange format', 'Fast multi-hop traversal inside a single application'], answer: 2, why: 'The hard part is combining data from parties you do not control. Shared IRIs and standard files address it directly. The other options help one team inside one system.' },
      sources: [['Microsoft completes the GitHub acquisition', 'https://blogs.microsoft.com/blog/2018/10/26/microsoft-completes-github-acquisition/'], ['W3C: RDF 1.1 Primer', 'https://www.w3.org/TR/rdf11-primer/'], ['W3C: OWL 2 Primer', 'https://www.w3.org/TR/owl2-primer/'], ['Neo4j: graph database concepts', 'https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/']],
    },
  ],
};
