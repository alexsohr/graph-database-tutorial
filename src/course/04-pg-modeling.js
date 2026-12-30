import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'pg-modeling', title: 'Graph Modeling', lessons: [
    {
      slug: 'start-from-questions', title: 'Start From Questions',
      code: {
        bad: { title: 'Model copied from the CMDB', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (db:Asset {name: 'payments-db'})
MATCH (db)<-[:TARGET]-(l:AssetLink)
          -[:SOURCE]->(a:Asset)
WHERE l.kind = 'depends_on'
MATCH (a)-[:HAS_ATTR]->(o:Attribute)
WHERE o.key = 'owner'
RETURN a.name, o.value
// one level only, and owner is just text` },
        good: { title: 'Model shaped by the question', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (:Database {name: 'payments-db'})
      <-[:DEPENDS_ON]-{1,5}(s:Service)
      -[:OWNED_BY]->(t:Team)
RETURN t.name AS page,
       collect(DISTINCT s.name) AS because` },
      },
      scene: {
        q: panel(0, -165, 'the question, asked at 3 am', ['which teams own the services', 'that depend on the failed database?'], { w: 270 }),
        a1: node(-250, 70, 'Asset'), l: node(-80, 0, 'AssetLink'), a2: node(90, 70, 'Asset '), at: node(260, 0, 'Attribute'),
        e1: edge('l', 'a1', 'TARGET'), e2: edge('l', 'a2', 'SOURCE'), e3: edge('a2', 'at', 'HAS_ATTR'),
        db: node(-300, 110, 'payments-db'), api: node(-70, 40, 'ledger'), web: node(110, 150, 'checkout'), t1: node(90, -50, 'Finance'), t2: node(310, 50, 'Storefront'),
        d1: edge('api', 'db', 'DEPENDS_ON'), d2: edge('web', 'api', 'DEPENDS_ON'), o1: edge('api', 't1', 'OWNED_BY'), o2: edge('web', 't2', 'OWNED_BY'),
        cu: node(-90, 190, 'Contract'), cu1: edge('cu', 'web', 'COVERS'),
      },
      steps: [
        { title: 'Begin with one real question', kind: 'Concept', add: 'q',
          body: `A database fails at night. The incident lead asks who to page.\n\nWrite that question down in plain words before drawing anything. A graph model is good or bad only in relation to the questions it must answer, so the questions come first and the boxes second.`,
          note: ['Do this', 'Collect five to ten questions from the people who will use the graph. Rank them.'] },
        { title: 'The source system is not a model', kind: 'Avoid', add: 'a1 l a2 at e1 e2 e3', code: 'bad', focus: '1-6', state: 'at:active l:active',
          tags: [['at', 'the owner is a text value', { dy: 125, dx: -20, tone: 'bad' }]],
          body: `The quick start is to load the CMDB tables as they are. Every thing is an \`Asset\`, every link is a node, every owner is a string.\n\nThe data is all there, yet the question needs several hops per dependency and ends on text you cannot follow.` },
        { title: 'Nouns become nodes', kind: 'Prefer', drop: 'a1 l a2 at', add: 'db api web t1 t2', code: 'good', focus: '1-3', state: 'q:row0:row1 db:active api:active web:active t1:active t2:active',
          body: `Read the question again and mark the nouns: **teams**, **services**, **database**. Each becomes a node label.\n\nA label is the type tag on a node. Use the words the incident lead uses, so a model review can happen with people who never write queries.` },
        { title: 'Verbs become relationships', kind: 'Prefer', add: 'd1 d2 o1 o2', code: 'good', focus: '2-3', state: 'q:row0:row1 d1:new d2:new o1:new o2:new',
          body: `Now mark the verbs: services **depend on** things, teams **own** services. Each verb becomes a relationship type with a direction.\n\nNothing else has been added. Two node types would have been too few and ten would be guesses.` },
        { title: 'Walk the question', kind: 'Test', code: 'good', state: 'db:found api:active web:active t1:found t2:found d1:hot d2:hot o1:hot o2:hot', run: 'db api web t2',
          body: `Test the model by tracing the question with a finger. Start at \`payments-db\`, go back along \`DEPENDS_ON\`, then across to the owners.\n\nThe path reads like the sentence. When you need a detour or a text comparison on the way, the model is wrong for this question.` },
        { title: 'Let the next question extend it', kind: 'Grow', add: 'cu cu1', code: 'good', state: 'cu:active cu1:new web:active', run: 'db api web cu',
          body: `Legal asks which customer contracts an outage touches. One new label and one relationship answer it, and the first query still works.\n\nAdding is cheap in a property graph. Changing the meaning of something already in use is the expensive part.` },
        { title: 'Know what to leave out', kind: 'Rule of thumb', state: 'db:active api:active web:active t1:active t2:active cu:active', code: 'good',
          body: `The CMDB also holds rack numbers and purchase orders. If no ranked question touches them, leave them in the CMDB and keep the asset id as a pointer.\n\nThe risk of this method is a narrow model. Review the question list each quarter.`,
          facts: { title: 'From sentence to model', rows: [['noun', 'team, service', 'node label'], ['verb', 'depends on', 'relationship'], ['adjective', 'tier 1', 'property'], ['never asked', 'rack number', 'leave out']] } },
      ],
      quiz: { q: 'A colleague proposes loading all 140 CMDB tables one to one, "so we can answer anything later". What is the best reply?', options: ['Agree, since storage is cheap and the graph can be cleaned up later', 'Agree, but rename the tables to business terms first', 'Rank the questions, model the few that matter, and keep ids back to the CMDB', 'Refuse, because CMDB data does not belong in a graph'], answer: 2, why: 'A one to one copy keeps the shape that made the questions hard. Modeling the ranked questions gives short paths now, and the ids let you bring in more when a question needs it.' },
      sources: [['Neo4j: data modeling tips', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-tips/'], ['Neo4j: tutorial, create a graph data model', 'https://neo4j.com/docs/getting-started/data-modeling/tutorial-data-modeling/']],
    },

    {
      slug: 'node-property-or-label', title: 'Node, Property or Label?',
      code: {
        bad: { title: 'Match on text', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (a:Service {name: 'checkout'})
MATCH (b:Service)
WHERE b.runtime = a.runtime
  AND b <> a
RETURN b.name
// 'go1.21' and 'Go 1.21' never match` },
        good: { title: 'Shared node', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (a:Service {name: 'checkout'})
      -[:RUNS_ON]->(r:Runtime)
      <-[:RUNS_ON]-(b:Service)
RETURN r.version, b.name` },
        label: { title: 'Start by category', tab: 'Label', lang: 'cypher', src: `
// Public is a second label on some services
MATCH (s:Service&Public)-[:RUNS_ON]->(r:Runtime)
WHERE r.endOfLife < date()
RETURN s.name, r.version` },
      },
      scene: {
        s: node(-250, 0, 'checkout'), p: panel(-110, -150, 'checkout: facts', ['tier: 1', 'runtime: Go 1.21', 'public: true'], { w: 150 }),
        p2: panel(150, -150, 'search: facts', ['tier: 2', 'runtime: go1.21'], { w: 150 }),
        b: node(260, 0, 'search'), c: node(0, 150, 'billing'), r: node(0, 0, 'Go 1.21'), v: node(230, 145, 'Advisory'),
        sr: edge('s', 'r', 'RUNS_ON'), br: edge('b', 'r', 'RUNS_ON'), cr: edge('c', 'r', 'RUNS_ON'), vr: edge('v', 'r', 'AFFECTS'),
        lab: panel(-235, 150, 'labels on checkout', ['Service', 'Public'], { w: 150 }),
        many: panel(-235, 163, 'labels on checkout', ['Service', 'Tier1', 'Go1_21', 'EuWest1'], { w: 150 }),
      },
      steps: [
        { title: 'Three places for one fact', kind: 'Concept', add: 's p', state: 's:active',
          body: `You know three facts about \`checkout\`: its tier, its runtime, and that it faces the internet.\n\nEach could be a **property** (a value on the node), a **node** of its own, or a **label** (a type tag). The choice decides which questions are cheap.` },
        { title: 'Default to a property', kind: 'Default', state: 's:active p:row0',
          body: `Tier is a small value you read after you arrive at the service. Nobody travels from one service to another through "tier 1".\n\nKeep it as a property and index it if you filter on it. Start here for every fact, and move it only when a question asks you to.` },
        { title: 'Equal text is not a link', kind: 'Avoid', add: 'b p2', code: 'bad', focus: '2-4', state: 'p:row1 p2:row1 s:active b:active',
          tags: [['b', 'same runtime, no match', { dy: 100, dx: -40, tone: 'bad' }]],
          body: `Now security asks which services share a runtime. With a property, the query compares \`checkout\` with every other service.\n\nIt also trusts spelling. Two pipelines wrote the version differently, so \`search\` is missing from the answer and nobody sees an error.` },
        { title: 'A thing you travel through', kind: 'Prefer', drop: 'p p2', add: 'r c sr br cr', code: 'good', focus: '2-3', state: 'r:found sr:hot br:hot cr:hot', run: 's r b',
          body: `Make the runtime a node. All three services point at one \`Runtime\`, and "who shares it" is two hops.\n\nSpelling is settled once, when the node is created. Afterwards every reader follows the same link.` },
        { title: 'It has facts of its own', kind: 'Prefer', add: 'v vr', code: 'good', state: 'v:active vr:new r:found', run: 'v r c',
          body: `A security advisory affects the runtime, and the runtime has an end of life date. A property on \`checkout\` has no place to hang those facts.\n\nThis is the clearest sign of a node: other things need to connect to it.` },
        { title: 'A label is a way in', kind: 'Label', add: 'lab', code: 'label', focus: '1-2', state: 'lab:row1 s:found',
          body: `Public services are a small, fixed category, and many queries begin with them. Give them a second label.\n\nThe database can go straight to nodes with a label. Labels suit categories with few members in the list: \`Public\`, \`Deprecated\`, \`Critical\`.` },
        { title: 'Labels are not values', kind: 'Avoid', drop: 'lab', add: 'many', code: 'label', state: 'many:row1:row2:row3',
          body: `Tier, version and region as labels turn every new value into a schema change, and "tier above 2" cannot be asked.\n\nIf the list of values grows each month, it belongs in a property or a node.`,
          facts: { title: 'Which one?', rows: [['Read after arriving', 'tier', 'property'], ['Shared and travelled', 'runtime', 'node'], ['Has its own facts', 'runtime', 'node'], ['Fixed way in', 'public', 'label']], note: 'A shared node with millions of links becomes a hub. See the lesson on taming supernodes.' } },
      ],
      quiz: { q: 'Services carry a `costCenter` code. Finance now wants budgets, a manager and a parent for each cost center. What changes?', options: ['Make CostCenter a node and link services to it', 'Add budget and manager as more properties on each service', 'Add one label per cost center to each service', 'Keep the code and index it so lookups are fast'], answer: 0, why: 'The cost center now has facts and links of its own. As a property, budget and manager would be copied onto every service and drift apart. An index makes the lookup faster but gives those facts no home.' },
      sources: [['Neo4j: tutorial, refactor a graph data model', 'https://neo4j.com/docs/getting-started/data-modeling/tutorial-refactoring/'], ['Neo4j: data modeling worst practices', 'https://neo4j.com/blog/cypher-and-gql/dark-side-neo4j-worst-practices/']],
    },

    {
      slug: 'naming-relationships', title: 'Naming Relationships',
      code: {
        bad: { title: 'Vague type', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (s)-[r:HAS]-(p:Part {id: 'P-608'})
WHERE r.kind = 'supply'
RETURN s.name
// which way? supplier of it, or made from it?` },
        good: { title: 'Clear verb', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (s:Supplier)-[:SUPPLIES]->
      (:Part {id: 'P-608'})
RETURN s.name

// start at the target, follow it backwards
MATCH (:Supplier {name: 'Acme'})
      <-[:AUDITED]-(a:Auditor)
RETURN a.name` },
        scope: { title: 'Value beside it', tab: 'Values', lang: 'cypher', src: `
MATCH (s:Supplier)-[r:SUPPLIES]->(p:Part)
WHERE r.since >= date('2026-01-01')
RETURN s.name, p.id, r.leadDays` },
      },
      scene: {
        ac: node(-260, -60, 'Acme'), pa: node(-40, 40, 'Bearing'), pr: node(180, 140, 'Pump'), pl: node(200, -60, 'Leipzig'), au: node(-60, -160, 'Auditor'),
        h1: edge('ac', 'pa', 'HAS'), h2: edge('pr', 'pa', 'HAS'), h3: edge('pl', 'pa', 'HAS'),
        s1: edge('ac', 'pa', 'SUPPLIES'), s2: edge('pr', 'pa', 'CONTAINS'), s3: edge('pl', 'pa', 'STOCKS'), s4: edge('au', 'ac', 'AUDITED'),
        inv: edge('pa', 'ac', 'SUPPLIED_BY', { bend: 62 }),
        types: panel(-230, 130, 'relationship types', ['SUPPLIES_2025', 'SUPPLIES_2026', 'SUPPLIES_FAST'], { w: 170 }),
        props: panel(-230, 130, 'SUPPLIES: properties', ['since: 2026-02-01', 'leadDays: 12'], { w: 170 }),
      },
      steps: [
        { title: 'Say it as a sentence', kind: 'Concept', add: 'ac pa s1', code: 'good', focus: '1-2', state: 's1:hot',
          body: `A relationship is a sentence: start node, verb, end node. "Acme supplies Bearing."\n\nRead every pattern aloud. If the sentence is odd or ambiguous, the name or the direction is wrong. Neo4j's convention for types is upper case with underscores.` },
        { title: 'HAS hides three meanings', kind: 'Avoid', drop: 's1', add: 'pr pl h1 h2 h3', code: 'bad', focus: '1-2', state: 'h1:hot h2:hot h3:hot pa:active',
          tags: [['pa', 'supplied, contained or stocked?', { dx: 0, dy: -86, tone: 'bad' }]],
          body: `Here a supplier, a pump and a warehouse all \`HAS\` the same bearing. Every query must open each relationship and check a \`kind\` property to learn what it means.\n\nForget the check once and a pump is reported as a supplier.` },
        { title: 'One verb per meaning', kind: 'Prefer', drop: 'h1 h2 h3', add: 's1 s2 s3', code: 'good', focus: '1-3', state: 's1:hot s2:out s3:out ac:found pr:out pl:out', run: 'ac pa',
          body: `With three verbs, the query names the one it wants and the others are never followed.\n\nThe type is the cheapest filter a graph has. The engine can pick relationships by type without opening their properties.` },
        { title: 'Pick one direction, read both', kind: 'Prefer', add: 'au s4', code: 'good', focus: '5-8', state: 's4:hot s1:hot pr:out pl:out s2:out s3:out', run: 'au ac pa',
          body: `Point the arrow the way the active verb reads: the auditor audited Acme. You can still ask from either end, because a stored relationship can be followed in both directions.\n\nDirection carries meaning. It does not limit where a query starts.` },
        { title: 'Skip the mirror edge', kind: 'Avoid', add: 'inv', code: 'good', focus: '5-7', state: 'inv:hot s1:hot',
          tags: [['ac', 'one fact, stored twice', { dx: -10, dy: 100, tone: 'bad' }]],
          body: `People add \`SUPPLIED_BY\` next to \`SUPPLIES\` so both directions feel natural. Now each change needs two writes, and one of them will be missed.\n\nStore the fact once. Use the backward arrow in the pattern when you read it from the part.` },
        { title: 'Too precise is also wrong', kind: 'Avoid', drop: 'inv', add: 'types', code: 'scope', state: 'types:row0:row1:row2 s1:hot',
          body: `The opposite mistake is a type per year or per grade. "All suppliers" now needs a list of types, and the list grows every January.\n\nThere is a real use for this: a very busy node where every query needs one slice.` },
        { title: 'Verb in the type, value beside it', kind: 'Rule of thumb', drop: 'types', add: 'props', code: 'scope', focus: '1-2', state: 'props:row0:row1 s1:hot ac:active pa:active',
          body: `Split types when the **meaning** differs. Use a property when only a **value** differs: date, amount, score.`,
          facts: { title: 'Name check', rows: [['HAS, RELATED_TO', 'no meaning', 'rename'], ['SUPPLIED_BY', 'mirror', 'drop'], ['SUPPLIES_2026', 'value in type', 'property'], ['SUPPLIES', 'clear verb', 'keep']] } },
      ],
      quiz: { q: 'Three teams want `OWNS`, `OPERATES` and `PAYS_FOR` between Team and Service. One architect suggests a single `RESPONSIBLE_FOR` with a `role` property. When is the architect right?', options: ['Always, because fewer types keep the schema simple', 'Never, because properties on relationships are slow', 'When there are more than two teams involved', 'When most queries want every kind of responsibility and roles keep being added'], answer: 3, why: 'If readers nearly always ask "who is responsible in any way", one type with a role fits. If queries usually want exactly one of the three, separate types let the engine skip the rest.' },
      sources: [['Cypher manual: naming rules and recommendations', 'https://neo4j.com/docs/cypher-manual/current/syntax/naming/'], ['Neo4j: modeling designs', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/'], ['Neo4j: tutorial, refactor a graph data model', 'https://neo4j.com/docs/getting-started/data-modeling/tutorial-refactoring/']],
    },

    {
      slug: 'intermediate-nodes', title: 'Intermediate Nodes',
      code: {
        bad: { title: 'An event squeezed into an edge', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (e:Engineer)-[d:DEPLOYED]->(s:Service)
WHERE d.environment = 'prod'
  AND d.incidentId = 'INC-88'
MATCH (a:Engineer {id: d.approverId})
RETURN e.name, a.name, s.name` },
        good: { title: 'The event is a node', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (:Incident {id: 'INC-88'})
      -[:CAUSED_BY]->(d:Deployment)
MATCH (e:Engineer)<-[:STARTED_BY]-(d)
MATCH (a:Engineer)<-[:APPROVED_BY]-(d)
MATCH (d)-[:OF]->(s:Service)
RETURN e.name, a.name, s.name, d.at` },
      },
      scene: {
        an: node(-260, -80, 'Ana'), s: node(230, 80, 'checkout'), e: edge('an', 's', 'DEPLOYED'),
        pr: panel(-110, 120, 'DEPLOYED: properties', ['version: 42', 'environment: prod', 'approverId: u-17', 'incidentId: INC-88'], { w: 175 }),
        d: node(-10, 0, 'Deployment'), bo: node(-250, 110, 'Ben'), en: node(180, -120, 'prod'), inc: node(-10, 160, 'INC-88'),
        d1: edge('d', 'an', 'STARTED_BY'), d2: edge('d', 's', 'OF'), d3: edge('d', 'bo', 'APPROVED_BY'), d4: edge('d', 'en', 'TO'), d5: edge('inc', 'd', 'CAUSED_BY'),
      },
      steps: [
        { title: 'An edge joins two things', kind: 'Concept', add: 'an s e', code: 'bad', focus: '1', state: 'e:hot', run: 'an s',
          body: `Ana deployed \`checkout\`. A relationship with a timestamp on it says that well.\n\nKeep it this way while the fact has exactly two participants and a few values. Most relationships never need more.` },
        { title: 'Then the event grows', kind: 'Avoid', add: 'pr', code: 'bad', focus: '2-4', state: 'e:hot pr:row2:row3',
          tags: [['pr', 'ids that point at nothing', { dx: 190, dy: 70, tone: 'bad' }]],
          body: `Audit wants the approver, and operations wants the incident it caused. An edge has two ends, so the extra participants become ids in its properties.\n\nThe graph holds the facts but cannot follow them. You are back to matching ids by value.` },
        { title: 'Put a node in the middle', kind: 'Prefer', drop: 'e pr', add: 'd d1 d2', code: 'good', focus: '3,5', state: 'd:found d1:new d2:new', run: 'an d s',
          body: `Turn the verb into a noun: "deployed" becomes a \`Deployment\`. This is an **intermediate node**, a node that stands for the event itself.\n\nTime and version live on it. Ana and \`checkout\` are now two participants among several.` },
        { title: 'Every participant gets a link', kind: 'Prefer', add: 'bo en d3 d4', code: 'good', focus: '3-5', state: 'd:found bo:active en:active d3:new d4:new',
          body: `The approver and the environment connect in their own right, each with a type that names the role.\n\n"What has Ben approved for production?" is now a short path from Ben. Before, it was a scan over the properties of every \`DEPLOYED\` edge.` },
        { title: 'Events can link to events', kind: 'Payoff', add: 'inc d5', code: 'good', focus: '1-2', state: 'inc:active d5:hot d:found d3:hot bo:active', run: 'inc d bo',
          body: `An incident points at the deployment that caused it. In Neo4j a relationship cannot point at another relationship, so only the node version can carry this link.\n\nThe postmortem reads straight off the path: incident, deployment, approver.` },
        { title: 'The price is one more hop', kind: 'Trade-off', code: 'good', state: 'an:active d:active s:active d1:hot d2:hot bo:out en:out inc:out d3:out d4:out d5:out', run: 'an d s',
          body: `"Which services did Ana deploy?" now takes two hops where one was enough, and there is a node and several edges per event.\n\nUse the node when a third participant appears, when the event has its own identity, or when something must refer to it.`,
          facts: { title: 'Edge or node?', rows: [['Two ends, few values', 'KNOWS since', 'edge'], ['Third participant', 'approver', 'node'], ['Has an id or status', 'order, ticket', 'node'], ['Something cites it', 'incident', 'node']] } },
      ],
      quiz: { q: 'A graph stores `(:Supplier)-[:SHIPPED {qty, date}]->(:Plant)`. Customs now asks for the carrier, the documents and the parts in each shipment. What do you do?', options: ['Add carrierId, documentIds and partIds to the relationship', 'Introduce a Shipment node linked to supplier, plant, carrier, documents and parts', 'Add separate edges from Supplier to Carrier, Document and Part'], answer: 1, why: 'The shipment now has many participants, so it needs to be a node. Separate edges from the supplier lose which carrier, document and part belonged to which shipment.' },
      sources: [['Neo4j: modeling designs, intermediate nodes', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/']],
    },

    {
      slug: 'constraints-and-schema', title: 'Constraints and Schema',
      code: {
        bad: { title: 'Loose', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
// CMDB sync
MERGE (:Service {id: 'svc-7', tier: 1})

// CI pipeline: whole pattern differs, so
// MERGE creates a second node
MERGE (:Service {id: 'svc-7', tier: '1'})` },
        good: { title: 'Unique id', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
CREATE CONSTRAINT service_id IF NOT EXISTS
FOR (s:Service) REQUIRE s.id IS UNIQUE;

// match on the key, then set the rest
MERGE (s:Service {id: $id})
SET s.tier = $tier` },
        more: { title: 'More rules', tab: 'Rules', lang: 'cypher', src: `
// a key replaces service_id: drop that one first
CREATE CONSTRAINT service_key
FOR (s:Service) REQUIRE s.id IS KEY;

CREATE CONSTRAINT service_name
FOR (s:Service) REQUIRE s.name IS NOT NULL;

CREATE CONSTRAINT service_tier
FOR (s:Service) REQUIRE s.tier IS :: INTEGER` },
        type: { title: 'Graph type', tab: 'Type', lang: 'cypher', src: `
ALTER CURRENT GRAPH TYPE SET {
  (s:Service => {
    id :: STRING,
    name :: STRING NOT NULL,
    tier :: INTEGER
  }) REQUIRE s.id IS KEY,
  (t:Team => {
    id :: STRING
  }) REQUIRE t.id IS KEY,
  (:Service)-[:OWNED_BY =>
    {since :: DATE}]->(:Team)
}` },
      },
      scene: {
        p1: node(-280, -110, 'CMDB sync'), p2: node(-280, 90, 'CI pipeline'),
        a: node(20, -110, 'svc-7', { badge: 'tier 1' }), b: node(20, 90, 'svc-7 ', { badge: "tier '1'" }),
        w1: edge('p1', 'a', 'writes', { dash: true }), w2: edge('p2', 'b', 'writes', { dash: true }),
        inc: node(240, -110, 'INC-88'), t: node(240, 90, 'Payments'), i1: edge('inc', 'a', 'HIT'), o1: edge('b', 't', 'OWNED_BY'),
        i2: edge('inc', 's', 'HIT'), o2: edge('s', 't', 'OWNED_BY'),
        s: node(40, 0, 'svc-7  '), g1: edge('p1', 's', 'MERGE', { dash: true, at: 0.62 }), g2: edge('p2', 's', 'MERGE', { dash: true, at: 0.62 }),
        rules: panel(-40, -165, 'Service', ['id: unique', 'id: must exist', 'name: must exist', 'tier: INTEGER'], { w: 150 }),
        gt: panel(-60, 165, 'graph type', ['Service: id key, name, tier', 'Team: id key', 'Service OWNED_BY Team'], { w: 210 }),
        x: node(270, -10, 'Region'),
      },
      steps: [
        { title: 'Two writers, two truths', kind: 'Avoid', add: 'p1 p2 a b w1 w2', code: 'bad', state: 'a:active b:active',
          tags: [['b', 'same service, twice', { dx: 150, dy: 10, tone: 'bad' }]],
          body: `A property graph usually accepts whatever you write. Two pipelines load service \`svc-7\`, one with a number for the tier and one with text.\n\n\`MERGE\` matches the whole pattern or creates it. The patterns differ, so you now have two nodes.` },
        { title: 'The damage is a missing path', kind: 'Failure', add: 'inc t i1 o1', code: 'bad', state: 'inc:active a:active i1:hot b:out t:out o1:out', run: 'inc a',
          tags: [['t', 'owner never found', { dx: 0, dy: 105, tone: 'bad' }]],
          body: `The incident is attached to one copy, the owning team to the other. "Who owns the service this incident hit?" returns nothing.\n\nNo query fails. In a graph, a duplicate node silently cuts paths, which is worse than a duplicate row.` },
        { title: 'Make the id unique first', kind: 'Fix', drop: 'a b', add: 's g1 g2 i2 o2', code: 'good', state: 's:found i2:hot o2:hot', run: 'inc s t',
          body: `Add a uniqueness constraint and \`MERGE\` on the id alone. Both pipelines now land on the same node and the path is whole.\n\nThe constraint also creates an index on the id, so the lookup inside \`MERGE\` is fast. This one is in every Neo4j edition.` },
        { title: 'Say what must be there', kind: 'Enterprise', add: 'rules', code: 'more', state: 'rules:row1:row2:row3 s:active',
          body: `A unique constraint ignores nodes that have no id at all. A **key** constraint requires the id to exist and to be unique. Existence and type constraints cover the other properties.\n\nIn Neo4j these three need Enterprise Edition. On Community, check them in the pipeline.` },
        { title: 'Describe the whole model', kind: 'Graph type', drop: 'rules', add: 'gt', code: 'type', state: 'gt:row0:row1:row2 o2:hot s:active t:active',
          body: `Single constraints cannot say which nodes a relationship may join. A **graph type** can: labels, property types, keys and the ends of \`OWNED_BY\` in one statement.\n\nIt became generally available in Neo4j 2026.06, for Cypher 25 on Enterprise Edition.` },
        { title: 'SET replaces everything', kind: 'Watch out', code: 'type', focus: '1', state: 'gt:active',
          tags: [['gt', 'old constraints are gone', { dx: -190, dy: 70, tone: 'accent' }]],
          body: `\`ALTER CURRENT GRAPH TYPE SET\` overwrites the previous graph type **and** existing constraints. Keep the full definition in version control and review it like a migration.\n\nExisting data that breaks a rule blocks the rule, so clean up first.`,
          note: ['Merging duplicates', 'APOC\'s `apoc.refactor.mergeNodes` moves all relationships to one node. Say how to treat each property: with a per-property map, any you do not list are overwritten by the last node in the list.'] },
        { title: 'Strict core, open edge', kind: 'Rule of thumb', add: 'x', code: 'type', state: 's:active t:active x:ghost o2:hot',
          tags: [['x', 'not in the type: allowed', { dx: -20, dy: 170, tone: 'quiet' }]],
          body: `Graph types are **open**: anything you do not mention stays free. Lock the labels that many systems write and leave exploratory data loose until it settles.`,
          facts: { title: 'Neo4j schema tools', rows: [['Unique', 'all editions', 'start here'], ['Key, exists, type', 'Enterprise', 'core labels'], ['Graph type', '2026.06+, Ent.', 'whole model']] } },
      ],
      quiz: { q: 'You inherit a graph with five writers and no constraints. What do you do first?', options: ['Set a full graph type on day one so that every rule holds at once', 'Ask each team to validate its own writes before sending them', 'Find duplicate ids on the most used labels, merge them, then add unique or key constraints', 'Add existence constraints on all properties'], answer: 2, why: 'A rule cannot be created while existing data breaks it, so cleanup comes first. Identity matters most because duplicates cut paths. Relying on five teams to stay careful is what produced the problem.' },
      sources: [['Cypher manual: create constraints', 'https://neo4j.com/docs/cypher-manual/current/schema/constraints/create-constraints/'], ['Cypher manual: set graph types', 'https://neo4j.com/docs/cypher-manual/current/schema/graph-types/set-graph-types/'], ['APOC: merge nodes', 'https://neo4j.com/docs/apoc/current/graph-refactoring/merge-nodes']],
    },

    {
      slug: 'tables-to-graph', title: 'From Tables to a Graph',
      code: {
        sql: { title: 'The tables', tab: 'SQL', lang: 'sql', src: `
CREATE TABLE service (
  pk INT PRIMARY KEY, code TEXT UNIQUE,
  name TEXT, team_fk INT REFERENCES team,
  tag1 TEXT, tag2 TEXT, tag3 TEXT);

CREATE TABLE service_dependency (
  caller_fk INT REFERENCES service,
  callee_fk INT REFERENCES service,
  protocol TEXT);` },
        bad: { title: 'Tables again', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (a:Service {code: 'checkout'})
MATCH (d:ServiceDependency {callerFk: a.pk})
MATCH (b:Service {pk: d.calleeFk})
MATCH (t:Team {pk: b.teamFk})
RETURN b.name, t.name` },
        load: { title: 'Nodes, then links', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
UNWIND $services AS row
MERGE (s:Service {code: row.code})
SET s.name = row.name;

UNWIND $dependencies AS row
MATCH (a:Service {code: row.caller})
MATCH (b:Service {code: row.callee})
MERGE (a)-[c:CALLS]->(b)
SET c.protocol = row.protocol` },
      },
      scene: {
        ts: panel(-220, -130, 'service', ['1  checkout  team 9', '2  ledger  team 9', '3  search  team 4'], { w: 170 }),
        tt: panel(50, -140, 'team', ['9  Payments', '4  Discovery'], { w: 130 }),
        td: panel(-170, 90, 'service_dependency', ['1 → 2  grpc', '1 → 3  http'], { w: 170 }),
        ch: node(-60, 30, 'checkout'), le: node(130, 130, 'ledger'), se: node(130, -70, 'search'), pa: node(300, 40, 'Payments'), di: node(300, -160, 'Discovery'),
        dn: node(30, 130, 'ServiceDep'),
        c1: edge('ch', 'le', 'CALLS grpc'), c2: edge('ch', 'se', 'CALLS http'), o1: edge('le', 'pa', 'OWNED_BY'), o2: edge('se', 'di', 'OWNED_BY'), o3: edge('ch', 'pa', 'OWNED_BY', { at: 0.4 }),
        tg: node(-230, -90, 'pci'), t1: edge('ch', 'tg', 'TAGGED'),
        idp: panel(-230, 130, 'checkout: properties', ['code: checkout', 'name: Checkout API'], { w: 170 }),
      },
      steps: [
        { title: 'A schema you know well', kind: 'Relational', add: 'ts tt td', code: 'sql', state: 'td:active',
          body: `Three tables: services, teams, and a join table for calls between services. Foreign keys hold the links.\n\nTranslation is mostly mechanical. The value comes from the few places where you should **not** translate one to one.` },
        { title: 'Do not carry the keys across', kind: 'Avoid', add: 'dn', code: 'bad', focus: '2-4', state: 'dn:active ts:row0 td:row0:row1',
          tags: [['dn', 'joins by value, again', { dx: 90, dy: -75, tone: 'bad' }]],
          body: `The common first import makes one label per table, join tables included, and keeps foreign keys as properties.\n\nEvery hop still matches ids by value. You pay for a graph database and still run the same joins.` },
        { title: 'Entity rows become nodes', kind: 'Prefer', drop: 'ts tt td dn', add: 'ch le se pa di', code: 'load', focus: '1-3', state: 'ch:active le:active se:active pa:active di:active',
          body: `A table that describes a thing becomes a label, and each row a node.\n\nUse the business key, here \`code\`, as the identity. Drop the technical key when a business key exists. Put a unique constraint on it before loading, or each \`MERGE\` scans the label.` },
        { title: 'Foreign keys become edges', kind: 'Prefer', add: 'o1 o2 o3', code: 'load', focus: '6-7', state: 'o1:new o2:new o3:new',
          body: `\`team_fk\` was only ever a pointer. Replace it with an \`OWNED_BY\` relationship and delete the column.\n\nLoad all nodes first and the links in a second pass, so both ends exist when a link is created.` },
        { title: 'Join tables become edges too', kind: 'Prefer', add: 'c1 c2', code: 'load', focus: '5-9', state: 'c1:hot c2:hot ch:found', run: 'ch le pa',
          body: `\`service_dependency\` joins two rows and adds a protocol. That is a relationship with a property.\n\nThe exception: if other tables reference the join table, or it links three things, it was an entity all along. Make it a node.` },
        { title: 'Clean up what SQL forced', kind: 'Prefer', add: 'tg t1 idp', code: 'sql', focus: '4', state: 'tg:active t1:new idp:row0',
          body: `Columns \`tag1\` to \`tag3\` were a list in disguise. Make tags nodes if you travel through them, or a list property if you only show them.\n\nLeave out null and default values. In a graph a missing property simply is not there.` },
        { title: 'Keep the system of record', kind: 'Rule of thumb', code: 'load', state: 'ch:active le:active se:active pa:active di:active',
          body: `Often the tables stay in charge and the graph is a view fed from them. Then every node needs the source key, and deletes in SQL must reach the graph too.`,
          facts: { title: 'Translation table', rows: [['Entity table', 'row', 'node'], ['Foreign key', 'column', 'edge'], ['Join table', 'two keys', 'edge'], ['Join table, cited', 'own id', 'node'], ['Lookup value', 'tier', 'property']], note: 'If the questions stop at one or two joins, the tables may be all you need.' } },
      ],
      quiz: { q: 'Table `enrollment(student_fk, course_fk, grade)` is referenced by `appeal(enrollment_fk, reason)`. How should enrollment be modeled?', options: ['As a node, because an appeal has to connect to it', 'As a relationship, because it is a join table', 'As a relationship that stores a list of appeal ids', 'As a property on the student node'], answer: 0, why: 'A pure join table becomes a relationship. This one is cited by another table, so something must be able to link to it, and relationships cannot be the end of another relationship in a property graph such as Neo4j.' },
      sources: [['Neo4j: relational to graph data modeling', 'https://neo4j.com/docs/getting-started/data-modeling/relational-to-graph-modeling/'], ['Cypher manual: MERGE with constraints', 'https://neo4j.com/docs/cypher-manual/current/clauses/merge/']],
    },

    {
      slug: 'refactoring-a-live-graph', title: 'Refactoring a Live Graph',
      code: {
        bad: { title: 'One transaction', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (s:Service)
MERGE (t:Team {name: s.ownerTeam})
MERGE (s)-[:OWNED_BY]->(t)
REMOVE s.ownerTeam
// one huge transaction, and every reader
// of ownerTeam breaks when it commits` },
        fill: { title: 'Batched backfill', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (s:Service)
WHERE s.ownerTeam IS NOT NULL
  AND NOT EXISTS { (s)-[:OWNED_BY]->(:Team) }
CALL (s) {
  MERGE (t:Team {name: s.ownerTeam})
  MERGE (s)-[:OWNED_BY]->(t)
} IN TRANSACTIONS OF 1000 ROWS
  ON ERROR RETRY` },
        read: { title: 'Compare shapes', tab: 'Check', lang: 'cypher', src: `
MATCH (s:Service)
OPTIONAL MATCH (s)-[:OWNED_BY]->(t:Team)
WITH s, collect(t.name) AS teams
WHERE s.ownerTeam IS NOT NULL
  AND teams <> [s.ownerTeam]
RETURN s.id, s.ownerTeam, teams` },
      },
      scene: {
        app: node(-280, -130, 'Pager app'), wr: node(-280, 120, 'Catalog sync'),
        s1: node(-30, -110, 'checkout', { badge: 'ownerTeam' }), s2: node(-30, 10, 'ledger', { badge: 'ownerTeam' }), s3: node(-30, 130, 'refunds', { badge: 'ownerTeam' }),
        n1: node(-30, -110, 'checkout '), n2: node(-30, 10, 'ledger '), n3: node(-30, 130, 'refunds '),
        t: node(230, 10, 'Payments'),
        r1: edge('app', 's1', 'reads'), w1: edge('wr', 's3', 'writes'),
        r2: edge('app', 'n1', 'reads'), w2: edge('wr', 'n3', 'writes'),
        o1: edge('s1', 't', 'OWNED_BY'), o2: edge('s2', 't', 'OWNED_BY'), o3: edge('s3', 't', 'OWNED_BY'),
        p1: edge('n1', 't', 'OWNED_BY'), p2: edge('n2', 't', 'OWNED_BY'), p3: edge('n3', 't', 'OWNED_BY'),
      },
      steps: [
        { title: 'A string that must become a node', kind: 'Situation', add: 'app wr s1 s2 s3 r1 w1', code: 'bad', focus: '1-2', state: 's1:active s2:active s3:active',
          body: `Each service stores its owner as text in \`ownerTeam\`. Teams now need on-call rotas, so \`Team\` should be a node.\n\nThe pager reads this property all day and the catalog sync writes it. You cannot stop either of them.` },
        { title: 'The one-shot rewrite', kind: 'Avoid', code: 'bad', state: 'app:active r1:hot s1:active s2:active s3:active',
          tags: [['app', 'reads a missing property', { dx: 60, dy: 115, tone: 'bad' }]],
          body: `One statement can do it all. On millions of nodes it keeps every change in memory and holds its locks until it commits.\n\nWhen it does commit, the pager finds no \`ownerTeam\` and pages nobody. There is no step to go back to.` },
        { title: 'Expand: add the new shape', kind: 'Prefer', add: 't o3', code: 'fill', focus: '5-6', state: 'wr:active s3:active o3:new t:found', run: 'wr s3 t',
          body: `First add, and remove nothing. Create a unique constraint on \`Team.name\`, then change the writer to store both the property **and** the relationship.\n\nOld readers notice nothing. New and changed services are correct in both shapes from now on.` },
        { title: 'Backfill in batches', kind: 'Prefer', add: 'o1 o2', code: 'fill', focus: '2-3,7-8', state: 'o1:new o2:new s1:active s2:active t:found',
          body: `Now fill in the old services. \`IN TRANSACTIONS\` commits every 1000 rows, so locks are short and memory stays flat.\n\nThe filter skips finished services, so after a failure you run it again and it continues. Committed batches are not rolled back.` },
        { title: 'Dual read and compare', kind: 'Check', code: 'read', focus: '4-5', state: 'app:active r1:hot s1:active o1:hot t:active', run: 'app s1 t',
          body: `Let the reader fetch both shapes, use the old one, and log every difference. Run the check query until it returns no rows.\n\nThen switch the reader to the relationship behind a flag. Going back is a flag change, because the property is still there.` },
        { title: 'Contract: remove the old shape', kind: 'Prefer', drop: 's1 s2 s3', add: 'n1 n2 n3 r2 w2 p1 p2 p3', code: 'read', state: 't:found p1:hot p2:hot p3:hot', run: 'app n1 t',
          body: `When no reader uses \`ownerTeam\`, stop writing it and remove it, again in batches.\n\nDo not skip this. A forgotten old property goes stale, and a year later somebody builds a report on it. Put the removal date in the plan at the start.` },
        { title: 'Four small releases', kind: 'Rule of thumb', code: 'fill', state: 'n1:active n2:active n3:active t:active',
          body: `Each step can ship and be undone alone. For a small graph with one application and a maintenance window, the one-shot rewrite is fine and far less work.`,
          facts: { title: 'Expand and contract', rows: [['Expand', 'write both', 'undo: drop new'], ['Backfill', 'batches', 'rerun'], ['Dual read', 'compare', 'undo: flag'], ['Contract', 'drop old', 'no undo']], note: 'In Neo4j Browser, start a batched query with :auto.' } },
      ],
      quiz: { q: 'The backfill has finished with no errors. A teammate wants to remove `ownerTeam` right away. What is missing?', options: ['A larger batch size, so the removal is quicker', 'Proof that readers use the new shape and that both shapes agree', 'A second backfill, in case the first missed some rows', 'A full export of the graph to CSV'], answer: 1, why: 'Backfill proves that the data was written. It does not prove that it is right or that nobody still reads the old property. Compare both shapes, move the readers, then remove.' },
      sources: [['Cypher manual: CALL subqueries in transactions', 'https://neo4j.com/docs/cypher-manual/current/subqueries/subqueries-in-transactions/'], ['Martin Fowler: Parallel Change', 'https://martinfowler.com/bliki/ParallelChange.html'], ['Neo4j: tutorial, refactor a graph data model', 'https://neo4j.com/docs/getting-started/data-modeling/tutorial-refactoring/']],
    },
  ],
};
