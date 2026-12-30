export const sheets = [
  {
    id: 'choose', title: 'Choose',
    lead: 'Which model and which engine for which workload. Start from the shape of the hardest question, then from the platform you already run.',
    tables: [
      { title: 'Do you need a graph?', cols: ['The hard question looks like', 'Use', 'Why'], rows: [
        ['What can reach X, at any depth?', 'Graph', 'Number of hops is unknown when you write the query'],
        ['Which path connects A to B, and why?', 'Graph', 'The path is the answer and the evidence'],
        ['Who shares two or more identifiers?', 'Graph', 'Overlap is a pattern match on shared nodes'],
        ['Totals by region and month', 'Warehouse', 'Aggregation over columns, no traversal'],
        ['Fetch one record by id', 'Key-value or SQL', 'No relationship is followed'],
        ['One or two fixed joins', 'SQL', 'The planner handles it, and you avoid a second store'],
        ['A tree with a few fixed levels', 'SQL, recursive CTE', 'Revisit when depth or edge types start to vary'],
        ['Passages similar to this text', 'Vector or hybrid search', 'Similarity needs no explicit relationships'],
      ] },
      { title: 'Property graph or RDF?', note: 'Property graphs optimise for application queries. RDF optimises for shared meaning across systems.', cols: ['You need', 'Property graph', 'RDF'], rows: [
        ['Attributes on a relationship', 'Built in', 'Extra node, or RDF 1.2 reifiers where supported'],
        ['Global identity across datasets', 'Your own key convention', 'Built in, IRIs'],
        ['Merging data from many owners', 'Mapping code per source', 'Union of triples, then align the terms'],
        ['Inference from class axioms', 'Write it as queries', 'RDFS and OWL, if the engine has a reasoner'],
        ['Validation', 'Constraints, graph types', 'SHACL'],
        ['Paths returned as values', 'Yes', 'No in SPARQL 1.1, reachability only'],
        ['Industry vocabularies', 'Import and flatten', 'Use directly'],
        ['Developer ramp-up', 'Shorter for SQL teams', 'Longer: IRIs, open world, reasoning'],
      ] },
      { title: 'Engine by situation', note: 'As of December 2026. Check region, edition and preview status before you commit.', cols: ['Situation', 'Look at first', 'Know before you choose'], rows: [
        ['Graph is the core of an online product', 'Neo4j, Neptune Database', 'A second store means a sync pipeline to own'],
        ['AWS, online traversals', 'Neptune Database', 'Gremlin and openCypher share data. SPARQL data is separate'],
        ['AWS, algorithms plus vectors', 'Neptune Analytics', 'In memory, openCypher, one vector index per graph'],
        ['Google Cloud, transactional data', 'Spanner Graph', 'GQL over Spanner tables, needs Enterprise edition or higher'],
        ['Data already in BigQuery', 'BigQuery Graph', 'Analytical. A logical layer over tables and views'],
        ['Data already in OneLake', 'Graph in Microsoft Fabric', 'Incremental refresh adds rows, it does not apply updates or deletes'],
        ['Azure, existing Gremlin app', 'Cosmos DB for Gremlin', 'Partition key is decisive. Microsoft points OLAP graphs to Fabric'],
        ['Data already in Oracle', 'SQL property graphs', 'SQL/PGQ through `GRAPH_TABLE`. Paths need an upper bound, and there is no shortest-path search'],
        ['Data in PostgreSQL 19', 'Recursive CTEs', 'Release 19 shipped without `CREATE PROPERTY GRAPH`'],
        ['Shared meaning, standards, reasoning', 'An RDF store', 'Test the reasoner and SHACL support, both vary by product'],
      ] },
      { title: 'Signals that settle the choice', cols: ['Signal', 'Leans to', 'Because'], rows: [
        ['Source of truth is relational, freshness in seconds', 'Graph in the same engine', 'No copy, no lag'],
        ['Deep traversals at high request rates', 'Dedicated graph database', 'Storage and planner are built for expansion'],
        ['Nightly whole-graph scoring', 'Analytics engine', 'Do not run algorithms on the serving cluster'],
        ['Many publishers, no central schema', 'RDF', 'Identity and meaning travel with the data'],
        ['A team of three, one use case', 'What you already operate', 'A new database costs more than an awkward query'],
      ] },
    ],
  },
  {
    id: 'cypher', title: 'Cypher',
    lead: 'Cypher 25 on Neo4j. A server with no version setting still defaults to Cypher 5, so start a query with `CYPHER 25` to be sure. Other openCypher engines cover a subset, so test path selectors, `SEARCH` and subqueries before you port.',
    tables: [
      { title: 'Patterns', cols: ['Pattern', 'Meaning', 'Watch for'], rows: [
        ['`(s:Service {id: $id})`', 'Node by label and property', 'Needs an index on `Service.id`'],
        ['`(a)-[:DEPENDS_ON]->(b)`', 'One directed hop', 'Omit the arrow only when direction has no meaning'],
        ['`(a)-[:READS|WRITES]->(b)`', 'Either type', 'Both types are expanded'],
        ['`(a)-[:DEPENDS_ON]->{1,4}(b)`', 'One to four hops', 'One row per path. Use `DISTINCT` for nodes'],
        ['`(a)-[:DEPENDS_ON]->+(b)`', 'One or more hops', 'No upper bound, so anchor both the start and the type'],
        ['`(a)-[:DEPENDS_ON]->*(b)`', 'Zero or more hops', 'Includes the start node'],
        ['`((x)-[:CALLS]->(y) WHERE y.tier = 1)+`', 'Predicate on every hop', 'Prunes during expansion'],
        ['`(s:Service&!Retired)`', 'Label expression', '`&` and, `|` or, `!` not'],
      ] },
      { title: 'Path selectors and modes', cols: ['Syntax', 'Returns', 'Use when'], rows: [
        ['`SHORTEST 1`', 'One shortest path per start and end pair', 'You need an explanation, not every route'],
        ['`ALL SHORTEST`', 'Every path tied for shortest', 'Redundant routes matter'],
        ['`SHORTEST 3 GROUPS`', 'All paths in the three shortest lengths', 'Alternatives beyond the best'],
        ['`ANY`', 'Any one path', 'You only need to know it exists'],
        ['`ACYCLIC`', 'Paths with no repeated node', 'Cycles would add noise'],
        ['`REPEATABLE ELEMENTS`', 'Paths that may reuse relationships', 'Rare. Requires an upper bound'],
      ] },
      { title: 'Read: impact with evidence', code: `
// What does checkout depend on, and by which route?
MATCH p = SHORTEST 1
  (:Service {id: 'checkout'})-[:DEPENDS_ON]->{1,6}(d:Service)
WHERE d.tier = 1
RETURN d.id AS dependency,
       length(p) AS hops,
       [n IN nodes(p) | n.id] AS route
ORDER BY hops
LIMIT 50`, lang: 'cypher' },
      { title: 'Write: idempotent batch', note: 'Create the constraint first. Run `CALL ... IN TRANSACTIONS` in an implicit transaction (`:auto` in Browser and cypher-shell).', code: `
CREATE CONSTRAINT service_id IF NOT EXISTS
FOR (s:Service) REQUIRE s.id IS UNIQUE;

UNWIND $rows AS row
CALL (row) {
  MERGE (a:Service {id: row.from})
  MERGE (b:Service {id: row.to})
  MERGE (a)-[r:DEPENDS_ON]->(b)
  SET r.lastSeen = datetime(row.seenAt)
} IN TRANSACTIONS OF 1000 ROWS`, lang: 'cypher' },
      { title: 'Write rules', cols: ['Do', 'Instead of', 'Reason'], rows: [
        ['`MERGE` each node by key, then the relationship', '`MERGE` on a whole new path', 'A partial match creates duplicates of the full pattern'],
        ['`ON CREATE SET`, `ON MATCH SET`', 'Extra properties inside `MERGE`', 'Every property in the pattern is part of the match'],
        ['Uniqueness constraint on the key', '`MERGE` alone', 'Concurrent merges can both create'],
        ['Parameters', 'String concatenation', 'Plan reuse and no injection'],
        ['Sort rows by key before writing', 'Random order across workers', 'Consistent lock order lowers deadlocks'],
        ['`DETACH DELETE` in batches', 'One huge delete', 'Transaction memory'],
      ] },
      { title: 'Constraints and indexes', cols: ['Need', 'Statement'], rows: [
        ['Unique key', '`CREATE CONSTRAINT svc FOR (s:Service) REQUIRE s.id IS UNIQUE`'],
        ['Unique and present (Enterprise)', '`CREATE CONSTRAINT svc_key FOR (s:Service) REQUIRE s.id IS NODE KEY`'],
        ['Present (Enterprise)', '`CREATE CONSTRAINT svc_name FOR (s:Service) REQUIRE s.name IS NOT NULL`'],
        ['Typed (Enterprise)', '`CREATE CONSTRAINT svc_tier FOR (s:Service) REQUIRE s.tier IS :: INTEGER`'],
        ['Range lookup', '`CREATE INDEX svc_region FOR (s:Service) ON (s.region)`'],
        ['Relationship property', '`CREATE INDEX dep_seen FOR ()-[r:DEPENDS_ON]-() ON (r.lastSeen)`'],
        ['Full text', '`CREATE FULLTEXT INDEX doc_text FOR (c:Chunk) ON EACH [c.text]`'],
      ] },
      { title: 'Reading a plan', note: '`EXPLAIN` plans without running. `PROFILE` runs the query and reports rows and db hits.', cols: ['Operator', 'What it tells you', 'Usual fix'], rows: [
        ['`AllNodesScan`', 'No label or index was usable', 'Add a label and an indexed predicate'],
        ['`NodeByLabelScan`', 'Every node of the label is read', 'Index the filtered property'],
        ['`NodeUniqueIndexSeek`', 'Good anchor', 'None'],
        ['`Expand(All)` with a jump in rows', 'High-degree node', 'Filter by type, start from the other end'],
        ['`Expand(Into)`', 'Checks a link between two known nodes', 'Usually fine'],
        ['`CartesianProduct`', 'Two patterns are not connected', 'Join them through a shared variable'],
        ['`Eager`', 'Rows are buffered to isolate reads from writes', 'Split reads and writes, batch'],
      ] },
    ],
  },
  {
    id: 'languages', title: 'Languages',
    lead: 'The same eight tasks in five languages. The data is services that depend on services, with teams that own them.',
    tables: [
      { title: 'At a glance', note: 'GQL is ISO/IEC 39075. SQL/PGQ is part 16 of SQL:2023. Both share the pattern syntax that came from Cypher. SPARQL queries below assume `PREFIX ex: <https://example.com/ns#>`. SQL/PGQ queries assume a property graph named `estate`.', cols: ['Language', 'Data model', 'Style', 'Where you meet it'], rows: [
        ['Cypher', 'Property graph', 'Declarative patterns', 'Neo4j, and openCypher on Neptune'],
        ['GQL', 'Property graph', 'Declarative patterns, ISO standard', 'Spanner Graph, BigQuery Graph, Fabric'],
        ['SQL/PGQ', 'Graph view over tables', 'Patterns inside a `FROM` clause', 'Oracle, DuckPGQ extension for DuckDB'],
        ['Gremlin', 'Property graph', 'Step-by-step traversal', 'Neptune, Cosmos DB, TinkerPop engines'],
        ['SPARQL', 'RDF', 'Declarative triple patterns', 'RDF stores, Neptune'],
      ] },
      { title: '1. Look up one node', cols: ['Language', 'Query', 'Watch for'], rows: [
        ['Cypher', "`MATCH (s:Service {name: 'checkout'}) RETURN s.tier`", 'Index the property'],
        ['GQL', "`MATCH (s:Service {name: 'checkout'}) RETURN s.tier`", 'Spanner needs `GRAPH estate` first'],
        ['SQL/PGQ', "`SELECT tier FROM GRAPH_TABLE (estate MATCH (s IS service WHERE s.name = 'checkout') COLUMNS (s.tier AS tier))`", 'Plain SQL is simpler here'],
        ['Gremlin', "`g.V().has('Service', 'name', 'checkout').values('tier')`", 'Add the partition key on Cosmos DB'],
        ['SPARQL', "`SELECT ?tier WHERE { ?s ex:name 'checkout' ; ex:tier ?tier }`", 'Prefer the IRI when you know it'],
      ] },
      { title: '2. One hop with a filter', cols: ['Language', 'Query', 'Watch for'], rows: [
        ['Cypher', "`MATCH (:Service {name: 'checkout'})-[:DEPENDS_ON]->(d:Service) WHERE d.tier = 1 RETURN d.name`", 'State the direction'],
        ['GQL', "`MATCH (:Service {name: 'checkout'})-[:DEPENDS_ON]->(d:Service) WHERE d.tier = 1 RETURN d.name`", 'Same text as Cypher'],
        ['SQL/PGQ', "`SELECT name FROM GRAPH_TABLE (estate MATCH (a IS service WHERE a.name = 'checkout') -[IS depends_on]-> (d IS service WHERE d.tier = 1) COLUMNS (d.name AS name))`", 'Index both keys of the edge table'],
        ['Gremlin', "`g.V().has('Service', 'name', 'checkout').out('DEPENDS_ON').has('tier', 1).values('name')`", 'Always pass the edge label'],
        ['SPARQL', "`SELECT ?name WHERE { ?s ex:name 'checkout' ; ex:dependsOn ?d . ?d ex:tier 1 ; ex:name ?name }`", 'A missing `ex:name` drops the row'],
      ] },
      { title: '3. One to four hops', cols: ['Language', 'Query', 'Watch for'], rows: [
        ['Cypher', "`MATCH (:Service {name: 'checkout'})-[:DEPENDS_ON]->{1,4}(d:Service) RETURN DISTINCT d.name`", 'Rows are paths until `DISTINCT`'],
        ['GQL', "`MATCH (:Service {name: 'checkout'})-[:DEPENDS_ON]->{1,4}(d:Service) RETURN DISTINCT d.name`", 'Default mode is `WALK`, so edges can repeat'],
        ['SQL/PGQ', "`SELECT DISTINCT name FROM GRAPH_TABLE (estate MATCH (a IS service WHERE a.name = 'checkout') -[IS depends_on]->{1,4} (d IS service) COLUMNS (d.name AS name))`", 'Upper bounds vary by engine'],
        ['Gremlin', "`g.V().has('Service', 'name', 'checkout').repeat(out('DEPENDS_ON').simplePath()).emit().times(4).dedup().values('name')`", '`emit()` keeps the shorter depths'],
        ['SPARQL', "`SELECT DISTINCT ?d WHERE { ?s ex:name 'checkout' ; ex:dependsOn/ex:dependsOn?/ex:dependsOn?/ex:dependsOn? ?d }`", 'No `{1,4}` in SPARQL 1.1'],
      ] },
      { title: '4. Reach at any depth', cols: ['Language', 'Query', 'Watch for'], rows: [
        ['Cypher', "`MATCH (:Service {name: 'checkout'})-[:DEPENDS_ON]->+(d:Service) RETURN DISTINCT d.name`", 'Dense graphs explode. Bound it if you can'],
        ['GQL', "`MATCH TRAIL (:Service {name: 'checkout'})-[:DEPENDS_ON]->+(d:Service) RETURN DISTINCT d.name`", 'Unbounded needs a path mode or `ANY SHORTEST`'],
        ['SQL/PGQ', "`SELECT name FROM GRAPH_TABLE (estate MATCH ANY SHORTEST (a IS service WHERE a.name = 'checkout') -[IS depends_on]->+ (d IS service) COLUMNS (d.name AS name))`", 'DuckPGQ syntax. Oracle needs an upper bound and has no `ANY SHORTEST`'],
        ['Gremlin', "`g.V().has('Service', 'name', 'checkout').repeat(out('DEPENDS_ON').simplePath()).emit().dedup().values('name')`", '`simplePath()` ends cycles, not explosion'],
        ['SPARQL', "`SELECT ?d WHERE { ?s ex:name 'checkout' ; ex:dependsOn+ ?d }`", 'Set semantics, so each node appears once'],
      ] },
      { title: '5. Shortest path', cols: ['Language', 'Query', 'Watch for'], rows: [
        ['Cypher', "`MATCH p = SHORTEST 1 (:Service {name: 'checkout'})-[:DEPENDS_ON]->+(:Service {name: 'ledger'}) RETURN [n IN nodes(p) | n.name]`", 'Put filters inside the pattern'],
        ['GQL', "`MATCH p = ANY SHORTEST (:Service {name: 'checkout'})-[:DEPENDS_ON]->{1,8}(:Service {name: 'ledger'}) RETURN PATH_LENGTH(p)`", 'Post-filters can remove the chosen path'],
        ['SQL/PGQ', "`SELECT hops FROM GRAPH_TABLE (estate MATCH p = ANY SHORTEST (a IS service WHERE a.name = 'checkout') -[e IS depends_on]->{1,8} (b IS service WHERE b.name = 'ledger') COLUMNS (PATH_LENGTH(p) AS hops))`", 'DuckPGQ syntax. Oracle has no `ANY SHORTEST`'],
        ['Gremlin', "`g.V().has('Service', 'name', 'checkout').repeat(out('DEPENDS_ON').simplePath()).until(has('name', 'ledger')).limit(1).path().by('name')`", 'Relies on breadth-first `repeat()`'],
        ['SPARQL', '`ASK { ex:checkout ex:dependsOn+ ex:ledger }`', 'Yes or no only. The path is not returned'],
      ] },
      { title: '6. Most depended-on services', cols: ['Language', 'Query', 'Watch for'], rows: [
        ['Cypher', '`MATCH (s:Service)<-[:DEPENDS_ON]-(d) RETURN s.name AS name, count(d) AS n ORDER BY n DESC LIMIT 10`', 'Grouping is implicit'],
        ['GQL', '`MATCH (s:Service)<-[:DEPENDS_ON]-(d:Service) LET name = s.name RETURN name, COUNT(*) AS n GROUP BY name ORDER BY n DESC LIMIT 10`', 'Write `GROUP BY` out'],
        ['SQL/PGQ', '`SELECT name, COUNT(*) AS n FROM GRAPH_TABLE (estate MATCH (d IS service) -[IS depends_on]-> (s IS service) COLUMNS (s.name AS name)) GROUP BY name ORDER BY n DESC FETCH FIRST 10 ROWS ONLY`', 'Aggregate in the outer SQL'],
        ['Gremlin', "`g.V().hasLabel('Service').project('name', 'n').by('name').by(__.in('DEPENDS_ON').count()).order().by(select('n'), desc).limit(10)`", 'Touches every service'],
        ['SPARQL', '`SELECT ?s (COUNT(?d) AS ?n) WHERE { ?d ex:dependsOn ?s } GROUP BY ?s ORDER BY DESC(?n) LIMIT 10`', 'Count `DISTINCT` if patterns multiply rows'],
      ] },
      { title: '7. Services nobody owns', cols: ['Language', 'Query', 'Watch for'], rows: [
        ['Cypher', '`MATCH (s:Service) WHERE NOT EXISTS { (:Team)-[:OWNS]->(s) } RETURN s.name`', 'Clearer than `OPTIONAL MATCH` plus `IS NULL`'],
        ['GQL', '`MATCH (s:Service) WHERE NOT EXISTS { MATCH (:Team)-[:OWNS]->(s) } RETURN s.name`', 'Subquery support varies'],
        ['SQL/PGQ', '`SELECT s.name FROM service s WHERE NOT EXISTS (SELECT 1 FROM owns o WHERE o.service_id = s.id)`', 'Use the base tables directly'],
        ['Gremlin', "`g.V().hasLabel('Service').not(__.in('OWNS')).values('name')`", '`in` needs `__.` in Groovy'],
        ['SPARQL', '`SELECT ?s WHERE { ?s a ex:Service FILTER NOT EXISTS { ?team ex:owns ?s } }`', 'Means not stated, which is weaker than false'],
      ] },
      { title: '8. Create if missing', cols: ['Language', 'Query', 'Watch for'], rows: [
        ['Cypher', "`MERGE (s:Service {name: 'ledger'}) ON CREATE SET s.tier = 1`", 'Needs a uniqueness constraint to be safe'],
        ['GQL', "`INSERT (:Service {name: 'ledger', tier: 1})`", 'The 2024 standard has no `MERGE`'],
        ['SQL/PGQ', "`INSERT INTO service (id, name, tier) VALUES (42, 'ledger', 1)`", 'Read-only patterns. Write to the tables'],
        ['Gremlin', "`g.mergeV([(T.label): 'Service', name: 'ledger']).option(onCreate, [tier: 1])`", 'TinkerPop 3.6 and later'],
        ['SPARQL', "`INSERT DATA { ex:ledger a ex:Service ; ex:name 'ledger' ; ex:tier 1 }`", 'Repeating it changes nothing, a new value adds a second one'],
      ] },
    ],
  },
  {
    id: 'modeling', title: 'Modeling',
    lead: 'Write the ten questions first. Every modeling choice below is a choice about how those questions start, expand and filter.',
    tables: [
      { title: 'Node, property, label or relationship?', cols: ['Make it a', 'When', 'Example'], rows: [
        ['Node', 'You start from it, share it, or link it to other things', '`(:Region)` when you ask what runs there'],
        ['Property', 'You only filter or display it', '`service.version`'],
        ['Label', 'It splits the graph into a few stable sets you query by', '`:Service:Retired`'],
        ['Relationship', 'It is a verb between exactly two things', '`(:Role)-[:CAN_ASSUME]->(:Role)`'],
        ['Relationship property', 'It describes that link and is rarely an entry point', '`since`, `weight`, `source`'],
        ['Intermediate node', 'The fact has three or more participants, or needs its own links', '`(:Deployment)` with version, actor and target'],
      ] },
      { title: 'Naming', cols: ['Element', 'Convention', 'Avoid'], rows: [
        ['Label', '`UpperCamelCase`, singular noun', '`Services`, `tbl_service`'],
        ['Relationship type', '`UPPER_SNAKE_CASE`, a verb that reads left to right', '`HAS`, `RELATED_TO`, `LINK`'],
        ['Property', '`lowerCamelCase`, with the unit if any', '`val`, `latency`'],
        ['Direction', 'One direction per meaning', 'A mirrored `DEPENDED_ON_BY`'],
        ['Key', 'Stable business or generated id', 'Internal element ids, mutable names'],
      ] },
      { title: 'Relationship type or property?', cols: ['Question', 'Type per value', 'One type plus property'], rows: [
        ['Few, stable values?', 'Yes: `READS`, `WRITES`', 'Fine too, slightly slower to filter'],
        ['Many or user-defined values?', 'No, the schema grows without limit', 'Yes: `ACCESSES {action}`'],
        ['Queries usually want one value?', 'Yes, expansion skips the rest', 'Reads then discards'],
        ['Queries usually want all values?', 'Needs a union of types', 'Yes'],
      ] },
      { title: 'Patterns', cols: ['Pattern', 'Shape', 'Use for', 'Cost'], rows: [
        ['Intermediate node', '`(Person)-[:HELD]->(Employment)-[:AT]->(Company)`', 'Facts with dates, roles, evidence', 'One more hop'],
        ['Validity interval', '`[:MEMBER_OF {validFrom, validTo}]`', 'What was true on a date', 'Every query must filter on time'],
        ['Current plus history', '`[:CURRENT]` and `[:PREVIOUS]` chain', 'Fast latest state, full audit', 'Writes move a pointer'],
        ['Event chain', '`(Event)-[:NEXT]->(Event)`', 'Ordered steps per entity', 'Late events need splicing'],
        ['Shared identifier', '`(Account)-[:USES]->(Device)`', 'Rings, entity resolution', 'Common identifiers become supernodes'],
        ['Bucketed fan-out', '`(Topic)-[:HAS_MONTH]->(Bucket)<-[:IN]-(Post)`', 'Supernodes with a natural split', 'Queries must know the bucket'],
        ['Hierarchy', '`(Team)-[:PART_OF]->+(Org)`', 'Roll-up at any depth', 'Guard against cycles'],
        ['Provenance', '`(Fact)-[:SUPPORTED_BY]->(Source)`', 'GenAI answers, regulated data', 'Extra write per fact'],
      ] },
      { title: 'Relationship becomes a node', note: 'The first form cannot say who approved the access or attach a ticket. The second can.', code: `
// Before: the grant is a relationship
MATCH (:User {id: 'ana'})-[g:HAS_ACCESS]->(:Database {id: 'ledger'})
RETURN g.level, g.expires;

// After: the grant is a thing with its own links
MATCH (:User {id: 'ana'})-[:HOLDS]->(g:Grant)-[:ON]->(:Database {id: 'ledger'})
MATCH (g)-[:APPROVED_BY]->(a:User)
OPTIONAL MATCH (g)-[:REQUESTED_IN]->(t:Ticket)
RETURN g.level, g.expires, a.id AS approver, t.id AS ticket;`, lang: 'cypher' },
      { title: 'From tables to a graph', cols: ['Relational', 'Graph', 'Check'], rows: [
        ['Entity table row', 'Node with one main label', 'Drop columns no question uses'],
        ['Foreign key', 'Relationship', 'Name it by meaning, not by column'],
        ['Join table with only keys', 'Relationship', 'Do not make it a node by reflex'],
        ['Join table with its own life', 'Intermediate node', 'It has an id, a status or its own children'],
        ['Lookup table', 'Property, or node if you traverse it', 'A `Status` node is a supernode'],
        ['Nullable column', 'Leave the property out', 'Null is not stored'],
      ] },
    ],
  },
  {
    id: 'anti-patterns', title: 'Anti-patterns',
    lead: 'What you see in production, what causes it, how to fix it, and how to find it before users do.',
    tables: [
      { title: 'Model', cols: ['Anti-pattern', 'Symptom', 'Cause', 'Fix', 'Detection'], rows: [
        ['Supernode', 'One query slow only for some ids', 'A node with very many relationships of one type', 'Split types, bucket, start from the other end, or make it a property', 'Degree histogram, top 20 nodes'],
        ['Generic edge', 'Every query filters `r.kind`', 'One `RELATED_TO` for all meanings', 'One type per verb', 'Few types, one property with many values'],
        ['Tables in disguise', 'Join nodes everywhere, extra hops', 'Schema copied from SQL', 'Turn key-only join tables into relationships', 'Nodes with two links and no properties'],
        ['Everything in properties', 'String matching to connect data', 'Shared values stored as text or JSON', 'Promote shared values to nodes', 'Same value on many nodes, `CONTAINS` in queries'],
        ['Redundant edges', 'Two answers to one question', 'Mirrored or derived edges stored by hand', 'Keep one direction, own the derivation job', 'Pairs stored both ways, shortcuts with no path'],
        ['Label explosion', 'Labels nobody can list', 'Ids or values used as labels', 'Use a property', 'Label count grows with data'],
        ['No identity', 'Duplicate entities', 'No key or constraint', 'Stable key plus uniqueness constraint', 'Group by key, count above one'],
      ] },
      { title: 'Query and write', cols: ['Anti-pattern', 'Symptom', 'Cause', 'Fix', 'Detection'], rows: [
        ['Cartesian product', 'Rows multiply, memory climbs', 'Disconnected patterns in one `MATCH`', 'Connect them, or aggregate between', '`CartesianProduct` in the plan'],
        ['Unbounded expansion', 'Timeouts on dense areas', '`+` or `*` without limits', 'Bound the hops, use `SHORTEST`', 'Queries with open quantifiers'],
        ['Unanchored start', 'Slow at any size', 'No index on the first predicate', 'Index and label the anchor', '`AllNodesScan`, `NodeByLabelScan`'],
        ['Whole-path `MERGE`', 'Duplicate nodes', 'The pattern did not match in full', '`MERGE` node, node, relationship', 'Duplicates that share a key'],
        ['Hot-node writes', 'Deadlocks, retries', 'Parallel writers link to one node', 'Partition work by that node, sort, retry', 'Deadlock count by query'],
        ['One transaction per row', 'Slow loads', 'No batching', '`UNWIND` batches', 'Transactions far above expected batches'],
      ] },
      { title: 'Ontology and GenAI', cols: ['Anti-pattern', 'Symptom', 'Cause', 'Fix', 'Detection'], rows: [
        ['Role as subclass', 'A person needs two conflicting types', '`Manager` modelled as a kind of `Person`', 'Model the role as its own node with dates', 'Instances that change class'],
        ['Domain as validation', 'Wrong types appear', '`rdfs:domain` infers, it does not reject', 'SHACL for checks', 'Unexpected inferred types'],
        ['`owl:sameAs` for similar', 'Facts leak between records', 'Two things declared identical', '`skos:closeMatch` or a mapping node', 'Entities with two values for a unique key'],
        ['Unreviewed extraction', 'Confident wrong answers', 'LLM output written without checks', 'Closed schema, evidence link, sampling', 'Facts without a source'],
        ['Graph for every question', 'Higher cost, same quality', 'No vector baseline', 'Route by question type', 'Compare per question class'],
        ['Late access filter', 'Restricted text in prompts or logs', 'Permissions checked after retrieval', 'Filter inside every retrieval step', 'Test with a low-privilege user'],
      ] },
      { title: 'Find supernodes', note: 'Run on a replica or a sample if the graph is large.', code: `
MATCH (n)
WITH n, count { (n)--() } AS degree
ORDER BY degree DESC
LIMIT 20
RETURN labels(n) AS labels, elementId(n) AS node, degree;

// Duplicate keys
MATCH (s:Service)
WITH s.id AS id, count(*) AS copies
WHERE copies > 1
RETURN id, copies
ORDER BY copies DESC;`, lang: 'cypher' },
    ],
  },
  {
    id: 'ontology', title: 'Ontology',
    lead: 'RDFS and OWL say what follows from the data. SHACL says whether the data is acceptable. SKOS organises terms.',
    tables: [
      { title: 'Which one do I need?', cols: ['I want to', 'Use', 'Result'], rows: [
        ['Derive new facts from a class tree', 'RDFS', 'Extra triples'],
        ['State disjointness, inverses, class definitions', 'OWL 2', 'Extra triples, or an inconsistency'],
        ['Reject or report bad data', 'SHACL', 'A validation report'],
        ['Publish a thesaurus or taxonomy', 'SKOS', 'Concepts with labels and broader links'],
        ['Say who claims a fact and when', 'Named graph, reifier or n-ary node', 'Statements about statements'],
      ] },
      { title: 'RDFS terms', cols: ['Term', 'Means', 'Trap'], rows: [
        ['`rdf:type` (`a`)', 'Is an instance of', 'A thing can have many types'],
        ['`rdfs:subClassOf`', 'Every instance of A is also a B', 'Not part-of, not role-of'],
        ['`rdfs:subPropertyOf`', 'Every A link is also a B link', 'Runs one way only'],
        ['`rdfs:domain`', 'The subject is inferred to have this class', 'It never rejects data'],
        ['`rdfs:range`', 'The object is inferred to have this class', 'Two ranges mean both apply'],
        ['`rdfs:label`', 'Human-readable name', 'Add a language tag'],
      ] },
      { title: 'OWL terms', cols: ['Term', 'Means', 'Trap'], rows: [
        ['`owl:disjointWith`', 'No instance is in both classes', 'Without it, few errors can be found'],
        ['`owl:inverseOf`', 'Each link implies the reverse', 'Store one side only'],
        ['`owl:TransitiveProperty`', 'A to B and B to C gives A to C', 'Can materialise very many triples'],
        ['`owl:FunctionalProperty`', 'At most one value', 'Two values are inferred to be the same thing'],
        ['`owl:equivalentClass`', 'Same members, both directions', 'Use `subClassOf` if only one direction holds'],
        ['`owl:someValuesFrom`', 'At least one value of this class', 'Open world: absence is no error'],
        ['`owl:sameAs`', 'Two names, one thing', 'All facts merge. Not for similar'],
      ] },
      { title: 'Classes and axioms', code: `
@prefix ex:   <https://example.com/ns#> .
@prefix owl:  <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

ex:Service   a owl:Class .
ex:Datastore a owl:Class ; owl:disjointWith ex:Service .
ex:CriticalService a owl:Class ;
  rdfs:subClassOf ex:Service .

ex:dependsOn a owl:ObjectProperty , owl:TransitiveProperty .
ex:directlyDependsOn a owl:ObjectProperty ;
  rdfs:subPropertyOf ex:dependsOn .

ex:checkout a ex:CriticalService ;
  ex:directlyDependsOn ex:ledger .`, lang: 'turtle' },
      { title: 'SHACL shape', note: 'A closed check over the data you have. `sh:severity` classifies the result, the validator still reports it.', code: `
@prefix ex:  <https://example.com/ns#> .
@prefix sh:  <http://www.w3.org/ns/shacl#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

ex:ServiceShape a sh:NodeShape ;
  sh:targetClass ex:Service ;
  sh:property [
    sh:path ex:tier ;
    sh:datatype xsd:integer ;
    sh:minCount 1 ; sh:maxCount 1 ;
    sh:in ( 1 2 3 )
  ] ;
  sh:property [
    sh:path [ sh:inversePath ex:owns ] ;
    sh:class ex:Team ;
    sh:minCount 1 ;
    sh:severity sh:Warning ;
    sh:message "Every service needs an owning team."
  ] .`, lang: 'turtle' },
      { title: 'SHACL constraints', cols: ['Constraint', 'Checks'], rows: [
        ['`sh:minCount`, `sh:maxCount`', 'How many values'],
        ['`sh:datatype`, `sh:class`, `sh:nodeKind`', 'What kind of value'],
        ['`sh:in`, `sh:hasValue`, `sh:pattern`', 'Allowed values, a required value, a regular expression'],
        ['`sh:node`', 'The value conforms to another shape'],
        ['`sh:qualifiedValueShape`', 'Counts only values that match a shape'],
        ['`sh:closed`, `sh:ignoredProperties`', 'No properties beyond those listed'],
        ['`sh:and`, `sh:or`, `sh:not`, `sh:xone`', 'Combine shapes'],
      ] },
      { title: 'SKOS concepts', note: 'Concepts are instances, not classes. `skos:broader` is not transitive. Use `skos:broaderTransitive` for that.', code: `
@prefix ex:   <https://example.com/ns#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

ex:incidents a skos:ConceptScheme .

ex:outage a skos:Concept ;
  skos:inScheme  ex:incidents ;
  skos:prefLabel "Outage"@en ;
  skos:altLabel  "Downtime"@en ;
  skos:broader   ex:availability ;
  skos:closeMatch <https://vendor.example/terms/service-down> .

ex:availability a skos:Concept ;
  skos:inScheme  ex:incidents ;
  skos:prefLabel "Availability incident"@en .`, lang: 'turtle' },
      { title: 'OWL 2 profiles', cols: ['Profile', 'Built for', 'Give up', 'Typical use'], rows: [
        ['EL', 'Very large class hierarchies, polynomial time', 'Inverses, negation', 'Biomedical terminologies'],
        ['QL', 'Queries over very large instance data', 'Transitivity, `sameAs`', 'Rewriting to SQL over a relational store'],
        ['RL', 'Rule engines over instance data', 'Inferring unnamed individuals', 'Materialised inference in a triple store'],
      ] },
      { title: 'Standards status', note: 'As of December 2026. Build on the Recommendations and check engine support for the drafts.', cols: ['Standard', 'Status', 'What it means for you'], rows: [
        ['RDF 1.1, SPARQL 1.1', 'W3C Recommendation', 'Safe baseline'],
        ['OWL 2, SKOS', 'W3C Recommendation', 'Safe baseline'],
        ['SHACL (2017)', 'W3C Recommendation', 'Safe baseline'],
        ['RDF 1.2 Concepts', 'Candidate Recommendation Draft', 'Triple terms and reifiers, engine support varies'],
        ['SHACL 1.2 Core', 'Working Draft', 'Do not depend on it yet'],
      ] },
    ],
  },
  {
    id: 'graphrag', title: 'GraphRAG',
    lead: 'Pick retrieval by question type, keep a vector baseline, and make every fact point back to its source text.',
    tables: [
      { title: 'Retrieval by question type', cols: ['Question', 'Pattern', 'How it works', 'Fails when'], rows: [
        ['What does the policy say about X?', 'Vector or hybrid', 'Top passages by similarity and keyword', 'The answer spans documents'],
        ['How does X affect Y?', 'Vector, then expand', 'Find entry chunks, follow typed edges one or two hops', 'Entry points are wrong or hubs flood the context'],
        ['Which services does Ana own?', 'Text to query', 'LLM writes Cypher or SPARQL against a schema', 'The schema is vague or values do not match'],
        ['The same ten questions, daily', 'Query templates', 'LLM picks a template and fills parameters', 'A question falls outside the set'],
        ['What are the main themes?', 'Community summaries', 'Map-reduce over precomputed summaries', 'Data changes often, or access differs by user'],
        ['What did we know in March?', 'Temporal graph', 'Filter facts by validity interval', 'Dates were not extracted'],
        ['Open-ended investigation', 'Agent with several tools', 'The model chooses and chains retrievers', 'No step limit, no trace'],
      ] },
      { title: 'Vector entry, then graph expansion', note: 'Cypher 25 `SEARCH`. A property used in its `WHERE` must be listed in the index. Pass `$groups` from the verified user token, never from the model. The search over-fetches because the group filter runs after it.', code: `
CREATE VECTOR INDEX chunk_embedding IF NOT EXISTS
FOR (c:Chunk) ON c.embedding
WITH [c.status]
OPTIONS { indexConfig: {
  \`vector.dimensions\`: 1024,
  \`vector.similarity_function\`: 'cosine'
} };

MATCH (c:Chunk)
  SEARCH c IN (
    VECTOR INDEX chunk_embedding
    FOR $embedding
    WHERE c.status = 'in_force'
    LIMIT 40
  ) SCORE AS score
MATCH (c)-[:PART_OF]->(d:Document)
WHERE EXISTS { (d)-[:READABLE_BY]->(g:Group) WHERE g.id IN $groups }
WITH c, d, score ORDER BY score DESC LIMIT 8
OPTIONAL MATCH (c)-[:MENTIONS]->(e:Entity)
RETURN d.id, c.text, score, collect(e.name)[..10] AS entities;`, lang: 'cypher' },
      { title: 'Pipeline checklist', cols: ['Stage', 'Do', 'Check'], rows: [
        ['Scope', 'Collect 50 to 100 real questions, label each by type', 'Enough of them span documents to justify a graph'],
        ['Baseline', 'Hybrid search with reranking first', 'You know its score per question type'],
        ['Schema', 'Small closed list of node and edge types', 'Each type serves a listed question'],
        ['Chunk', 'Keep document, section and position', 'Any fact can open its source passage'],
        ['Extract', 'Structured output against the schema', 'Precision on a hand-labelled sample'],
        ['Resolve', 'Block, compare, merge with a reversible link', 'Duplicate rate and wrong-merge rate'],
        ['Load', 'Idempotent writes with extraction version', 'Re-running changes nothing'],
        ['Retrieve', 'Route by question type, cap hops and tokens', 'Trace shows nodes and edges used'],
        ['Secure', 'Filter in every step, read-only credentials', 'Low-privilege tests in CI'],
        ['Refresh', 'Re-extract changed documents, retire old facts', 'Lag from document change to graph'],
      ] },
      { title: 'Evaluation', cols: ['Layer', 'Measure', 'Points to'], rows: [
        ['Extraction', 'Precision and recall of facts on a sample', 'Prompt, schema, model'],
        ['Resolution', 'Duplicates left, wrong merges', 'Blocking keys, thresholds'],
        ['Retrieval', 'Evidence recall, context relevance', 'Entry points, expansion rules'],
        ['Text to query', 'Execution accuracy, empty results', 'Schema text, examples, value lookup'],
        ['Answer', 'Correctness, faithfulness to evidence', 'Prompt, model, context size'],
        ['Refusal', 'Says it does not know when evidence is absent', 'Prompt, thresholds'],
        ['Operations', 'Latency, tokens, indexing cost per document', 'Pattern choice, caching'],
      ] },
      { title: 'What the evidence says', note: 'Sources: arXiv 2506.05690 (GraphRAG-Bench), 2311.07509 (enterprise SQL benchmark). Results depend on dataset and model, so rerun on yours.', cols: ['Finding', 'Consequence'], rows: [
        ['Plain RAG matches or beats GraphRAG on simple fact lookup', 'Route simple questions away from the graph'],
        ['GraphRAG gains on multi-step reasoning and summarising', 'Spend the build cost where those questions are'],
        ['Graph retrieval can lengthen prompts a lot, global search most', 'Budget tokens per pattern'],
        ['On one enterprise benchmark, questions over a knowledge graph scored 54.2% against 16.7% over SQL', 'Explicit semantics help generated queries, and still leave many wrong'],
      ] },
      { title: 'Safe text to query', cols: ['Control', 'Why'], rows: [
        ['Read-only database role', 'The prompt is not a security boundary'],
        ['Tenant and group filter added by code', 'The model can forget a `WHERE` clause'],
        ['Timeout, row limit, hop limit', 'A valid query can still scan the graph'],
        ['Parse and plan before running', 'Catches syntax errors and unbounded paths'],
        ['Return the query with the answer', 'Reviewers can check it'],
      ] },
    ],
  },
  {
    id: 'review', title: 'Review',
    lead: 'Questions to ask in a design review and before go-live, with the evidence that counts as an answer.',
    tables: [
      { title: 'Design review', cols: ['Ask', 'Good answer', 'Red flag'], rows: [
        ['Which questions need a graph?', 'A list with depth, latency and frequency', '"Our data is connected"'],
        ['What did the SQL version cost?', 'A measured baseline', 'Nobody tried'],
        ['Where is the source of truth?', 'One named system per entity', 'The graph and the app both write'],
        ['What is the identity of each node?', 'Key, owner, constraint', 'Matching by name'],
        ['Which nodes will grow without limit?', 'Expected degree and a plan', '"We will see"'],
        ['How do you represent time?', 'Validity or versions, chosen by question', 'Overwritten in place while audit is required'],
        ['Why this engine?', 'Fits platform, language and scale, tested', 'Chosen from a vendor benchmark'],
        ['Property graph or RDF, and why?', 'Tied to interchange or reasoning needs', 'Both, with no owner for the mapping'],
        ['How do you leave?', 'Export format and query portability known', 'Proprietary procedures in every query'],
      ] },
      { title: 'Model review', cols: ['Check', 'Pass when'], rows: [
        ['Every question has a start point', 'It maps to an indexed property'],
        ['Relationship types read as sentences', 'No `HAS` or `RELATED_TO` without a reason'],
        ['Each type is used by a question', 'Unused types are removed'],
        ['Relationship facts fit on a relationship', 'Facts with three participants are nodes'],
        ['Derived edges are marked', 'A job owns them and can rebuild them'],
        ['Provenance is stored', 'Each imported or extracted fact names its source'],
      ] },
      { title: 'Production readiness', cols: ['Area', 'Ready when', 'Evidence'], rows: [
        ['Performance', 'p95 meets target at expected data size', 'Load test with production-like degree distribution'],
        ['Query safety', 'Timeouts, row limits and hop limits set', 'Configuration, a killed test query'],
        ['Plans', 'Top queries anchored on an index', 'Saved `PROFILE` output'],
        ['Ingestion', 'Idempotent, replayable, handles deletes', 'Replay test, reconciliation counts'],
        ['Freshness', 'Lag is measured and has an alert', 'Dashboard, last breach'],
        ['Data quality', 'Constraint or SHACL checks run on load', 'Report trend, owner for failures'],
        ['Recovery', 'Restore or full rebuild has been timed', 'Drill date and duration'],
        ['Failover', 'Clients reconnect to the new writer', 'Failover test in staging'],
        ['Access', 'Least privilege, tenant filter enforced server-side', 'Negative tests for cross-tenant paths'],
        ['Observability', 'Slow queries, memory, locks, degree growth', 'Alerts with runbooks'],
        ['Change', 'Schema migrations are scripted and reversible', 'Last migration record'],
        ['Cost', 'Cost per query class is known', 'Budget alert'],
      ] },
      { title: 'Proof of concept', cols: ['Rule', 'Reason'], rows: [
        ['Use the three hardest questions', 'Easy ones run anywhere'],
        ['Use real data with real hubs', 'Synthetic graphs hide supernodes'],
        ['Include one update and one delete flow', 'Sync is where projects slip'],
        ['Compare with the best SQL or RAG baseline', 'Otherwise there is no decision to defend'],
        ['Write the stop criteria first', 'Sunk cost changes minds later'],
      ] },
      { title: 'Ontology and GenAI additions', cols: ['Check', 'Pass when'], rows: [
        ['Competency questions exist', 'Each is a query that runs in CI'],
        ['Reuse was considered', 'Chosen and rejected vocabularies are listed with reasons'],
        ['Inference scope is known', 'Profile named, materialised size measured'],
        ['Terms have an owner', 'A change process and versioned IRIs'],
        ['Extraction quality is known', 'Precision measured on a labelled sample'],
        ['Answers cite evidence', 'Each claim links to a passage the user may read'],
        ['Baseline is kept running', 'Vector-only results tracked beside graph results'],
      ] },
    ],
  },
];
