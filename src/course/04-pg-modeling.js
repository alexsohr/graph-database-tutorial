import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'pg-modeling', title: 'Graph Modeling', lessons: [
    {
      slug: 'start-from-questions', title: 'Start From Questions',
      real: { name: 'Equifax, 2017', text: `An alert told more than 400 people at Equifax to patch Apache Struts within 48 hours. The scans found no vulnerable copy. One was running in the public dispute portal, and data on 148 million people was exposed. The company had no complete inventory of the software it ran, so it did not know everywhere it had to patch.`,
        source: ['US House Oversight Committee: The Equifax Data Breach (PDF)', 'https://oversight.house.gov/wp-content/uploads/2018/12/Equifax-Report.pdf'] },
      code: {
        bad: { title: 'Model copied from the CMDB', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (lib:Asset {name: 'Apache Struts'})
MATCH (lib)<-[:TARGET]-(l:AssetLink)
          -[:SOURCE]->(a:Asset)
WHERE l.kind = 'depends_on'
MATCH (a)-[:HAS_ATTR]->(o:Attribute)
WHERE o.key = 'owner'
RETURN a.name, o.value
// one level only, and owner is just text` },
        good: { title: 'Model shaped by the question', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (:Library {name: 'Apache Struts'})
      <-[:DEPENDS_ON]-{1,5}(a:Application)
      -[:OWNED_BY]->(t:Team)
RETURN t.name AS must_patch,
       collect(DISTINCT a.name) AS because` },
      },
      scene: {
        q: panel(0, -165, 'the question, asked after the alert', ['which teams own the applications', 'that depend on Apache Struts?'], { w: 270 }),
        a1: node(-250, 70, 'Asset'), l: node(-80, 0, 'AssetLink'), a2: node(90, 70, 'Asset '), at: node(260, 0, 'Attribute'),
        e1: edge('l', 'a1', 'TARGET'), e2: edge('l', 'a2', 'SOURCE'), e3: edge('a2', 'at', 'HAS_ATTR'),
        db: node(-300, 110, 'Apache Struts'), api: node(-70, 40, 'Dispute API'), web: node(110, 150, 'Dispute portal'), t1: node(90, -50, 'Platform team'), t2: node(310, 50, 'Portal team'),
        d1: edge('api', 'db', 'DEPENDS_ON'), d2: edge('web', 'api', 'DEPENDS_ON'), o1: edge('api', 't1', 'OWNED_BY'), o2: edge('web', 't2', 'OWNED_BY'),
        cu: node(-90, 190, 'Credit files'), cu1: edge('web', 'cu', 'READS'),
      },
      around: `
        api: XML library, JSON library
        web: XML library, PDF library
        t1: <Login API, <Search API, <Nightly batch
        t2: <Help centre, <Fraud alerts
        Login API: Crypto library, JSON library
        Search API: Search library, Logging library
        Nightly batch: Logging library, Score API
        Help centre: Template library, Search library
        Fraud alerts: Mail library, Template library
        Score API: Data team, Math library
        Data team: <Report builder, <Data exports
        Report builder: PDF library, Math library
        Data exports: Crypto library
        cu: <Score API, <Data exports`,
      steps: [
        { title: 'Begin with one real question', kind: 'Concept', add: 'q',
          body: `An alert arrives: Apache Struts has a critical flaw, patch within 48 hours. The security lead asks which teams must act. If the answer is late, a public application stays open to attack.\n\nWrite that question in plain words before drawing anything. A graph model is good or bad only in relation to the questions it must answer.`,
          note: ['Do this', 'Collect five to ten questions from the people who will use the graph. Rank them.'] },
        { title: 'The source system is not a model', kind: 'Avoid', add: 'a1 l a2 at e1 e2 e3', code: 'bad', focus: '1-6', state: 'at:active l:active',
          tags: [['at', 'the owner is a text value', { dy: 125, dx: -20, tone: 'bad' }]],
          body: `The quick start is to load the CMDB, the company's asset database, as it is. Every thing is an \`Asset\`, every link is a node, every owner is a string.\n\nThe data is all there, yet the question needs several hops per dependency. It ends on text you cannot follow to a team.` },
        { title: 'Nouns become nodes', kind: 'Prefer', alone: true, drop: 'a1 l a2 at', add: 'db api web t1 t2', code: 'good', focus: '1-3', state: 'q:row0:row1 db:active api:active web:active t1:active t2:active',
          body: `Read the question again and mark the nouns: **teams**, **applications**, **library**. Each becomes a node label, the type tag on a node.\n\nUse the words the security lead uses, so people who never write queries can review the model. The applications and teams here are illustrative, not Equifax's real records.` },
        { title: 'Verbs become relationships', kind: 'Prefer', alone: true, add: 'd1 d2 o1 o2', code: 'good', focus: '2-3', state: 'q:row0:row1 d1:new d2:new o1:new o2:new',
          body: `Now mark the verbs: applications **depend on** libraries, teams **own** applications. Each verb becomes a relationship type with a direction.\n\nNothing else has been added. Two node types would have been too few and ten would be guesses.` },
        { title: 'Walk the question', kind: 'Test', code: 'good', state: 'db:found api:active web:active t1:found t2:found d1:hot d2:hot o1:hot o2:hot', run: 'db api web t2',
          body: `Trace the question with a finger. Start at \`Apache Struts\`, go back along \`DEPENDS_ON\` to the dispute portal, then across to its team. That team gets the patch order by name, not one email among 400. The faded applications do not depend on Struts, so the query never reads them.\n\nWhen you need a detour or a text comparison on the way, the model is wrong for this question.` },
        { title: 'Let the next question extend it', kind: 'Grow', add: 'cu cu1', code: 'good', state: 'cu:active cu1:new web:active', run: 'db api web cu',
          body: `Legal now asks what data an attacker could reach through the portal. One new label and one relationship answer it, and the first query still works.\n\nAdding is cheap in a property graph. Changing the meaning of something already in use is the expensive part.` },
        { title: 'Know what to leave out', kind: 'Rule of thumb', state: 'db:active api:active web:active t1:active t2:active cu:active', code: 'good',
          body: `The CMDB also holds rack numbers and purchase orders. If no ranked question touches them, leave them in the CMDB and keep the asset id as a pointer.\n\nThe risk of this method is a narrow model. Review the question list each quarter.`,
          facts: { title: 'From sentence to model', rows: [['noun', 'team, application', 'node label'], ['verb', 'depends on', 'relationship'], ['adjective', 'public-facing', 'property'], ['never asked', 'rack number', 'leave out']] } },
      ],
      quiz: { q: 'A colleague proposes loading all 140 CMDB tables one to one, "so we can answer anything later". What is the best reply?', options: ['Agree, since storage is cheap and the graph can be cleaned up later', 'Agree, but rename the tables to business terms first', 'Rank the questions, model the few that matter, and keep ids back to the CMDB', 'Refuse, because CMDB data does not belong in a graph'], answer: 2, why: 'A one to one copy keeps the shape that made the questions hard. Modeling the ranked questions gives short paths now, and the ids let you bring in more when a question needs it.' },
      sources: [['Neo4j: data modeling tips', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-tips/'], ['Neo4j: tutorial, create a graph data model', 'https://neo4j.com/docs/getting-started/data-modeling/tutorial-data-modeling/']],
    },

    {
      slug: 'node-property-or-label', title: 'Node, Property or Label?',
      real: { name: 'Log4j, December 2021', text: `When the Log4j flaw became public, organizations scrambled to find out where they used it. The US review board found that there was no full list of where Log4j was built in, and that this slowed the defense. One federal department spent 33,000 hours on its response.`,
        source: ['Cyber Safety Review Board: Log4j report (PDF)', 'https://www.cisa.gov/sites/default/files/publications/CSRB-Report-on-Log4-July-11-2022_508.pdf'] },
      code: {
        bad: { title: 'Match on text', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (a:Service {name: 'Claims portal'})
MATCH (b:Service)
WHERE b.library = a.library
  AND b <> a
RETURN b.name
// 'Log4j 2.14.1' never equals 'log4j-2.14.1'` },
        good: { title: 'Shared node', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (a:Service {name: 'Claims portal'})
      -[:USES]->(v:LibraryVersion)
      <-[:USES]-(b:Service)
RETURN v.version, b.name` },
        label: { title: 'Start by category', tab: 'Label', lang: 'cypher', src: `
// Public is a second label on some services
MATCH (s:Service&Public)
      -[:USES]->(v:LibraryVersion)
      <-[:AFFECTS]-(a:Advisory)
WHERE a.id = 'CVE-2021-44228'
RETURN s.name, v.version` },
      },
      scene: {
        s: node(-250, 0, 'Claims portal'), p: panel(-110, -150, 'Claims portal: facts', ['tier: 1', 'library: Log4j 2.14.1', 'public: true'], { w: 165 }),
        p2: panel(150, -150, 'Case search: facts', ['tier: 2', 'library: log4j-2.14.1'], { w: 165 }),
        b: node(260, 0, 'Case search'), c: node(0, 150, 'Payroll'), r: node(0, 0, 'Log4j 2.14.1'), v: node(230, 145, 'CVE-2021-44228'),
        sr: edge('s', 'r', 'USES'), br: edge('b', 'r', 'USES'), cr: edge('c', 'r', 'USES'), vr: edge('v', 'r', 'AFFECTS'),
        lab: panel(-235, 150, 'labels on Claims portal', ['Service', 'Public'], { w: 165 }),
        many: panel(-235, 163, 'labels on Claims portal', ['Service', 'Tier1', 'Log4j2_14_1', 'EuWest1'], { w: 165 }),
      },
      around: `
        s: Team Claims
        r: <Claims intake, <Address lookup, <Tax forms, <Letter printing, <ID check, <Case archive
        b: Team Cases, host-17
        c: Team Finance, host-22
        Claims intake: Team Claims, host-17
        Address lookup: Team Data, host-31
        Tax forms: Team Finance, host-22
        Letter printing: Team Output, host-40
        ID check: Team Identity, host-31
        Case archive: Team Cases, host-40
        Team Identity: <Badge system
        Badge system: Log4j 2.17.1
        Team Data: <Map viewer
        Map viewer: Log4j 2.17.1`,
      steps: [
        { title: 'Three places for one fact', kind: 'Concept', add: 's p', state: 's:active',
          body: `The Log4j news breaks, and a department must find every service that uses it. Its claims portal has three recorded facts: a tier, a library version, and that it faces the internet. (The services here are made up.)\n\nEach fact could be a **property** (a value on the node), a **node** of its own, or a **label** (a type tag). The choice decides which questions are cheap.` },
        { title: 'Default to a property', kind: 'Default', state: 's:active p:row0',
          body: `Tier is a small value you read after you arrive at the service. Nobody travels from one service to another through "tier 1".\n\nKeep it as a property and index it if you filter on it. Start here for every fact, and move it only when a question asks you to.` },
        { title: 'Equal text is not a link', kind: 'Avoid', add: 'b p2', code: 'bad', focus: '2-4', state: 'p:row1 p2:row1 s:active b:active',
          tags: [['b', 'same library, no match', { dy: 100, dx: -40, tone: 'bad' }]],
          body: `Security asks which other services use the same Log4j version. With a property, the query compares the claims portal with every other service.\n\nIt also trusts spelling. Two pipelines wrote the version differently, so \`Case search\` is missing from the answer. It stays unpatched and nobody sees an error.` },
        { title: 'A thing you travel through', kind: 'Prefer', drop: 'p p2', add: 'r c sr br cr', code: 'good', focus: '2-3', state: 'r:found sr:hot br:hot cr:hot', run: 's r b', near: 'r',
          body: `Make the library version a node. All nine services that use it point at one \`LibraryVersion\`, and "who shares it" is two hops.\n\nSpelling is settled once, when the node is created. Afterwards every reader follows the same link, and Case search is on the patch list.` },
        { title: 'It has facts of its own', kind: 'Prefer', add: 'v vr', code: 'good', state: 'v:active vr:new r:found', run: 'v r c', near: 'r',
          body: `The advisory CVE-2021-44228 affects the library version, and that version has a release date. A property on the claims portal has no place to hang those facts.\n\nThis is the clearest sign of a node: other things need to connect to it.` },
        { title: 'A label is a way in', kind: 'Label', add: 'lab', code: 'label', focus: '1-2', state: 'lab:row1 s:found',
          body: `Which services do you patch first? The ones that face the internet, here only the claims portal. They are a small, fixed category, and many queries begin with them, so give them a second label.\n\nThe database can go straight to nodes with a label. Labels suit categories with few members in the list: \`Public\`, \`Deprecated\`, \`Critical\`.` },
        { title: 'Labels are not values', kind: 'Avoid', alone: true, drop: 'lab', add: 'many', code: 'label', state: 'many:row1:row2:row3',
          body: `Tier, version and region as labels turn every new value into a schema change. Each Log4j release would add a label, and "tier above 2" cannot be asked.\n\nIf the list of values grows each month, it belongs in a property or a node.`,
          facts: { title: 'Which one?', rows: [['Read after arriving', 'tier', 'property'], ['Shared and travelled', 'library version', 'node'], ['Has its own facts', 'library version', 'node'], ['Fixed way in', 'public', 'label']], note: 'A shared node with millions of links becomes a hub. See the lesson on taming supernodes.' } },
      ],
      quiz: { q: 'Services carry a `costCenter` code. Finance now wants budgets, a manager and a parent for each cost center. What changes?', options: ['Make CostCenter a node and link services to it', 'Add budget and manager as more properties on each service', 'Add one label per cost center to each service', 'Keep the code and index it so lookups are fast'], answer: 0, why: 'The cost center now has facts and links of its own. As a property, budget and manager would be copied onto every service and drift apart. An index makes the lookup faster but gives those facts no home.' },
      sources: [['Neo4j: tutorial, refactor a graph data model', 'https://neo4j.com/docs/getting-started/data-modeling/tutorial-refactoring/'], ['Neo4j: data modeling worst practices', 'https://neo4j.com/blog/cypher-and-gql/dark-side-neo4j-worst-practices/']],
    },

    {
      slug: 'naming-relationships', title: 'Naming Relationships',
      real: { name: 'Toyota after the 2011 earthquake', text: `Before the 2011 earthquake, Toyota had no information on suppliers beyond the second tier. Finding out which suppliers were hit took around two weeks. Toyota then built a supply chain database that records who makes each item, and where. By 2021 the same check took half a day.`,
        source: ['Automotive Logistics: a stronger supply chain since Fukushima', 'https://www.automotivelogistics.media/oems/a-stronger-supply-chain-since-fukushima/189342'] },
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
MATCH (:Supplier {name: 'Supplier 14'})
      <-[:AUDITED]-(a:Auditor)
RETURN a.name` },
        scope: { title: 'Value beside it', tab: 'Values', lang: 'cypher', src: `
MATCH (s:Supplier)-[r:SUPPLIES]->(p:Part)
WHERE r.since >= date('2026-01-01')
RETURN s.name, p.id, r.leadDays` },
      },
      scene: {
        ac: node(-260, -60, 'Supplier 14'), pa: node(-40, 40, 'Engine chip'), pr: node(180, 140, 'Engine unit'), pl: node(200, -60, 'Parts depot'), au: node(-60, -160, 'Auditor'),
        h1: edge('ac', 'pa', 'HAS'), h2: edge('pr', 'pa', 'HAS'), h3: edge('pl', 'pa', 'HAS'),
        s1: edge('ac', 'pa', 'SUPPLIES'), s2: edge('pr', 'pa', 'CONTAINS'), s3: edge('pl', 'pa', 'STOCKS'), s4: edge('au', 'ac', 'AUDITED'),
        inv: edge('pa', 'ac', 'SUPPLIED_BY', { bend: 62 }),
        types: panel(-230, 130, 'relationship types', ['SUPPLIES_2025', 'SUPPLIES_2026', 'SUPPLIES_FAST'], { w: 170 }),
        props: panel(-230, 130, 'SUPPLIES: properties', ['since: 2026-02-01', 'leadDays: 12'], { w: 170 }),
      },
      steps: [
        { title: 'Say it as a sentence', kind: 'Concept', add: 'ac pa s1', code: 'good', focus: '1-2', state: 's1:hot',
          body: `An earthquake hits, and a car maker must know who supplies the engine chip. The graph should answer in a sentence: "Supplier 14 supplies the engine chip." (Names here are illustrative.)\n\nA relationship is that sentence: start node, verb, end node. Read each one aloud. If it sounds odd, the name or direction is wrong. Neo4j's convention for types is upper case with underscores.` },
        { title: 'HAS hides three meanings', kind: 'Avoid', drop: 's1', add: 'pr pl h1 h2 h3', code: 'bad', focus: '1-2', state: 'h1:hot h2:hot h3:hot pa:active',
          tags: [['pa', 'supplied, contained or stocked?', { dx: 0, dy: -86, tone: 'bad' }]],
          body: `Here a supplier, an engine unit and a depot all \`HAS\` the same chip. Every query must open each relationship and check a \`kind\` property to learn what it means.\n\nForget the check once and the depot is reported as a supplier. The crisis team calls the wrong people while the production line waits.` },
        { title: 'One verb per meaning', kind: 'Prefer', drop: 'h1 h2 h3', add: 's1 s2 s3', code: 'good', focus: '1-3', state: 's1:hot s2:out s3:out ac:found pr:out pl:out', run: 'ac pa',
          body: `With three verbs, "who supplies this chip?" names the one it wants, and the others are never followed.\n\nThe type is the cheapest filter a graph has. The engine can pick relationships by type without opening their properties.` },
        { title: 'Pick one direction, read both', kind: 'Prefer', add: 'au s4', code: 'good', focus: '5-8', state: 's4:hot s1:hot pr:out pl:out s2:out s3:out', run: 'au ac pa',
          body: `Point the arrow the way the active verb reads: the auditor audited Supplier 14. You can still ask from either end, because a stored relationship can be followed in both directions.\n\nSo one \`SUPPLIES\` link answers "who makes this chip?" and "what do we lose if this supplier stops?". Direction carries meaning. It does not limit where a query starts.` },
        { title: 'Skip the mirror edge', kind: 'Avoid', add: 'inv', code: 'good', focus: '5-7', state: 'inv:hot s1:hot',
          tags: [['ac', 'one fact, stored twice', { dx: -10, dy: 100, tone: 'bad' }]],
          body: `People add \`SUPPLIED_BY\` next to \`SUPPLIES\` so both directions feel natural. Now each change of supplier needs two writes, and one of them will be missed. Then two teams get two different supplier lists.\n\nStore the fact once. Use the backward arrow in the pattern when you read it from the part.` },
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
      real: { name: 'Knight Capital, 2012', text: `New trading code was not copied to one of eight servers. No second technician reviewed the deployment, and no written procedure required it. On August 1 that server ran old code. Millions of unwanted orders went out in 45 minutes, and Knight lost over $460 million. To explain it, you must link the deployment, the server and the missing review.`,
        source: ['SEC order against Knight Capital, 2013 (PDF)', 'https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf'] },
      code: {
        bad: { title: 'An event squeezed into an edge', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (e:Engineer)-[d:DEPLOYED]->(s:System)
WHERE d.release = 'RLP'
  AND d.incidentId = 'INC-0801'
MATCH (v:Server {id: d.missedServer})
RETURN e.name, s.name, v.id` },
        good: { title: 'The event is a node', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (:Incident {id: 'INC-0801'})
      -[:CAUSED_BY]->(d:Deployment)
MATCH (e:Engineer)<-[:STARTED_BY]-(d)
MATCH (d)-[:MISSED]->(v:Server)
MATCH (d)-[:OF]->(s:System)
OPTIONAL MATCH (d)-[:REVIEWED_BY]->(r:Engineer)
RETURN e.name, s.name, v.id, r.name, d.at` },
      },
      scene: {
        an: node(-260, -80, 'Engineer'), s: node(230, 80, 'SMARS'), e: edge('an', 's', 'DEPLOYED'),
        pr: panel(-110, 120, 'DEPLOYED: properties', ['release: RLP', 'at: 2012-07-27', 'missedServer: srv-8', 'incidentId: INC-0801'], { w: 175 }),
        d: node(-10, 0, 'Deployment'), bo: node(-250, 110, 'Reviewer'), en: node(180, -120, 'Server 8'), inc: node(-10, 160, 'INC-0801'),
        d1: edge('d', 'an', 'STARTED_BY'), d2: edge('d', 's', 'OF'), d3: edge('d', 'bo', 'REVIEWED_BY'), d4: edge('d', 'en', 'MISSED'), d5: edge('inc', 'd', 'CAUSED_BY'),
      },
      steps: [
        { title: 'An edge joins two things', kind: 'Concept', add: 'an s e', code: 'bad', focus: '1', state: 'e:hot', run: 'an s',
          body: `An engineer deployed new code to SMARS, Knight's order router. A relationship with a date on it says that well. (Ids in this lesson are illustrative.)\n\nKeep it this way while the fact has exactly two participants and a few values. Most relationships never need more.` },
        { title: 'Then the event grows', kind: 'Avoid', add: 'pr', code: 'bad', focus: '2-4', state: 'e:hot pr:row2:row3',
          tags: [['pr', 'ids that point at nothing', { dx: 190, dy: 70, tone: 'bad' }]],
          body: `After the loss, investigators ask which server was missed, who reviewed the work and what it caused. An edge has two ends, so the extra participants become ids in its properties.\n\nThe graph holds the facts but cannot follow them. You are back to matching ids by value.` },
        { title: 'Put a node in the middle', kind: 'Prefer', drop: 'e pr', add: 'd d1 d2', code: 'good', focus: '3,5', state: 'd:found d1:new d2:new', run: 'an d s',
          body: `Turn the verb into a noun: "deployed" becomes a \`Deployment\`. This is an **intermediate node**, a node that stands for the event itself.\n\nTime and release live on it. The engineer and SMARS are now two participants among several.` },
        { title: 'Every participant gets a link', kind: 'Prefer', add: 'bo en d3 d4', code: 'good', focus: '4,6', state: 'd:found bo:ghost en:active d3:ghost d4:new',
          body: `The missed server connects in its own right, with a type that names its role. The reviewer has a place too, and here it is empty: nobody reviewed this deployment.\n\n"Which deployments have no reviewer?" is now a check for a missing link. You can run it every day, **before** the market opens.` },
        { title: 'Events can link to events', kind: 'Payoff', add: 'inc d5', code: 'good', focus: '1-2', state: 'inc:active d5:hot d:found d4:hot en:active bo:ghost d3:ghost', run: 'inc d en',
          body: `The incident points at the deployment that caused it. In Neo4j a relationship cannot point at another relationship, so only the node version can carry this link.\n\nThe postmortem reads straight off the path: incident, deployment, the server that was missed.` },
        { title: 'The price is one more hop', kind: 'Trade-off', code: 'good', state: 'an:active d:active s:active d1:hot d2:hot bo:out en:out inc:out d3:out d4:out d5:out', run: 'an d s',
          body: `"Which systems did this engineer deploy?" now takes two hops where one was enough, and there is a node and several edges per event.\n\nUse the node when a third participant appears, when the event has its own identity, or when something must refer to it.`,
          facts: { title: 'Edge or node?', rows: [['Two ends, few values', 'KNOWS since', 'edge'], ['Third participant', 'reviewer', 'node'], ['Has an id or status', 'order, ticket', 'node'], ['Something cites it', 'incident', 'node']] } },
      ],
      quiz: { q: 'A graph stores `(:Supplier)-[:SHIPPED {qty, date}]->(:Plant)`. Customs now asks for the carrier, the documents and the parts in each shipment. What do you do?', options: ['Add carrierId, documentIds and partIds to the relationship', 'Introduce a Shipment node linked to supplier, plant, carrier, documents and parts', 'Add separate edges from Supplier to Carrier, Document and Part'], answer: 1, why: 'The shipment now has many participants, so it needs to be a node. Separate edges from the supplier lose which carrier, document and part belonged to which shipment.' },
      sources: [['Neo4j: modeling designs, intermediate nodes', 'https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/']],
    },

    {
      slug: 'constraints-and-schema', title: 'Constraints and Schema',
      real: { name: 'Patient records that do not match', text: `US auditors heard that one patient can appear under a nickname in one record and a legal name in another. When two records of the same patient are not matched, a doctor may not see current allergies or earlier test results. The audit cites a study where as few as 50 percent of exchanged records matched.`,
        source: ['GAO-19-197: matching patient records (PDF)', 'https://www.gao.gov/assets/gao-19-197.pdf'] },
      code: {
        bad: { title: 'Loose', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
// Hospital feed
MERGE (:Patient {id: 'P-7', name: 'Elizabeth Hall'})

// Clinic feed: whole pattern differs, so
// MERGE creates a second node
MERGE (:Patient {id: 'P-7', name: 'Liz Hall'})` },
        good: { title: 'Unique id', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
CREATE CONSTRAINT patient_id IF NOT EXISTS
FOR (p:Patient) REQUIRE p.id IS UNIQUE;

// match on the key, then set the rest
MERGE (p:Patient {id: $id})
SET p.name = $name` },
        more: { title: 'More rules', tab: 'Rules', lang: 'cypher', src: `
// a key replaces patient_id: drop that one first
CREATE CONSTRAINT patient_key
FOR (p:Patient) REQUIRE p.id IS KEY;

CREATE CONSTRAINT patient_name
FOR (p:Patient) REQUIRE p.name IS NOT NULL;

CREATE CONSTRAINT patient_birth_date
FOR (p:Patient) REQUIRE p.birthDate IS :: DATE` },
        type: { title: 'Graph type', tab: 'Type', lang: 'cypher', src: `
ALTER CURRENT GRAPH TYPE SET {
  (p:Patient => {
    id :: STRING,
    name :: STRING NOT NULL,
    birthDate :: DATE
  }) REQUIRE p.id IS KEY,
  (d:Drug => {
    id :: STRING
  }) REQUIRE d.id IS KEY,
  (:Patient)-[:PRESCRIBED =>
    {since :: DATE}]->(:Drug)
}` },
      },
      scene: {
        p1: node(-280, -110, 'Hospital feed'), p2: node(-280, 90, 'Clinic feed'),
        a: node(20, -110, 'Patient P-7', { badge: 'Elizabeth' }), b: node(20, 90, 'Patient P-7 ', { badge: 'Liz' }),
        w1: edge('p1', 'a', 'writes', { dash: true }), w2: edge('p2', 'b', 'writes', { dash: true }),
        inc: node(240, -110, 'Penicillin'), t: node(240, 90, 'Amoxicillin'), i1: edge('a', 'inc', 'ALLERGIC_TO'), o1: edge('b', 't', 'PRESCRIBED'),
        i2: edge('s', 'inc', 'ALLERGIC_TO'), o2: edge('s', 't', 'PRESCRIBED'),
        s: node(40, 0, 'Patient P-7  '), g1: edge('p1', 's', 'MERGE', { dash: true, at: 0.62 }), g2: edge('p2', 's', 'MERGE', { dash: true, at: 0.62 }),
        rules: panel(-40, -165, 'Patient', ['id: unique', 'id: must exist', 'name: must exist', 'birthDate: DATE'], { w: 150 }),
        gt: panel(-60, 165, 'graph type', ['Patient: id key, name, birthDate', 'Drug: id key', 'Patient PRESCRIBED Drug'], { w: 215 }),
        x: node(270, -10, 'Visit note'),
      },
      around: `
        a: Asthma, Dr 12, Blood test 88, Visit Mar 3
        b: Ear infection, Dr 40, Visit Jun 9
        s: Asthma, Dr 12, Blood test 88, Visit Mar 3, Ear infection, Dr 40, Visit Jun 9
        p1: Patient P-12, Patient P-31
        p2: Patient P-44, Patient P-52
        Patient P-12: Dr 12, Diabetes
        Patient P-31: Dr 15, Latex allergy
        Patient P-44: Dr 40, Migraine
        Patient P-52: Dr 41, Ibuprofen
        Dr 15: Ward 3
        Dr 41: Room 6`,
      steps: [
        { title: 'Two writers, two truths', kind: 'Avoid', add: 'p1 p2 a b w1 w2', code: 'bad', state: 'a:active b:active',
          tags: [['b', 'same patient, twice', { dx: 150, dy: 10, tone: 'bad' }]],
          body: `A hospital and a clinic both send data about patient \`P-7\`. One uses the legal name, the other a nickname. (All patients here are made up.) A property graph usually accepts whatever you write.\n\n\`MERGE\` matches the whole pattern or creates it. The patterns differ, so you now have two nodes for one person.` },
        { title: 'The damage is a missing path', kind: 'Failure', add: 'inc t i1 o1', code: 'bad', state: 'inc:active a:active i1:hot b:out t:out o1:out', run: 'inc a',
          tags: [['t', 'allergy never seen', { dx: 0, dy: 105, tone: 'bad' }]],
          body: `The allergy is attached to one copy, the prescription to the other. Amoxicillin is a kind of penicillin, but "is this patient allergic to what we prescribed?" finds nothing.\n\nNo query fails. In a graph, a duplicate node silently cuts paths, which is worse than a duplicate row.` },
        { title: 'Make the id unique first', kind: 'Fix', drop: 'a b', add: 's g1 g2 i2 o2', code: 'good', state: 's:found i2:hot o2:hot', run: 'inc s t', near: 's',
          body: `Add a uniqueness constraint and \`MERGE\` on the id alone. Both feeds land on one node with the visits, tests and doctors from both sides, and the doctor sees the allergy. Deciding that two people are the same, and giving them one id, is a separate job done before this.\n\nThe constraint also creates an index on the id, so the lookup inside \`MERGE\` is fast. This one is in every Neo4j edition.` },
        { title: 'Say what must be there', kind: 'Enterprise', alone: true, add: 'rules', code: 'more', state: 'rules:row1:row2:row3 s:active',
          body: `A unique constraint ignores nodes that have no id at all, so a patient without one can still be loaded twice. A **key** constraint requires the id to exist and to be unique. Existence and type constraints cover the other properties.\n\nIn Neo4j these three need Enterprise Edition. On Community, check them in the pipeline.` },
        { title: 'Describe the whole model', kind: 'Graph type', alone: true, drop: 'rules', add: 'gt', code: 'type', state: 'gt:row0:row1:row2 o2:hot s:active t:active',
          body: `Single constraints cannot say which nodes a relationship may join. A **graph type** can: labels, property types, keys and the ends of \`PRESCRIBED\` in one statement.\n\nIt became generally available in Neo4j 2026.06, for Cypher 25 on Enterprise Edition.` },
        { title: 'SET replaces everything', kind: 'Watch out', alone: true, code: 'type', focus: '1', state: 'gt:active',
          tags: [['gt', 'old constraints are gone', { dx: -190, dy: 70, tone: 'accent' }]],
          body: `\`ALTER CURRENT GRAPH TYPE SET\` overwrites the previous graph type **and** existing constraints. Keep the full definition in version control and review it like a migration.\n\nExisting data that breaks a rule blocks the rule, so clean up first.`,
          note: ['Merging duplicates', 'APOC\'s `apoc.refactor.mergeNodes` moves all relationships to one node. Say how to treat each property: with a per-property map, any you do not list are overwritten by the last node in the list.'] },
        { title: 'Strict core, open edge', kind: 'Rule of thumb', alone: true, add: 'x', code: 'type', state: 's:active t:active x:ghost o2:hot',
          tags: [['x', 'not in the type: allowed', { dx: -20, dy: 170, tone: 'quiet' }]],
          body: `Graph types are **open**: anything you do not mention stays free. Lock the labels that many systems write, such as \`Patient\`, and leave exploratory data like visit notes loose until it settles.`,
          facts: { title: 'Neo4j schema tools', rows: [['Unique', 'all editions', 'start here'], ['Key, exists, type', 'Enterprise', 'core labels'], ['Graph type', '2026.06+, Ent.', 'whole model']] } },
      ],
      quiz: { q: 'You inherit a graph with five writers and no constraints. What do you do first?', options: ['Set a full graph type on day one so that every rule holds at once', 'Ask each team to validate its own writes before sending them', 'Find duplicate ids on the most used labels, merge them, then add unique or key constraints', 'Add existence constraints on all properties'], answer: 2, why: 'A rule cannot be created while existing data breaks it, so cleanup comes first. Identity matters most because duplicates cut paths. Relying on five teams to stay careful is what produced the problem.' },
      sources: [['Cypher manual: create constraints', 'https://neo4j.com/docs/cypher-manual/current/schema/constraints/create-constraints/'], ['Cypher manual: set graph types', 'https://neo4j.com/docs/cypher-manual/current/schema/graph-types/set-graph-types/'], ['APOC: merge nodes', 'https://neo4j.com/docs/apoc/current/graph-refactoring/merge-nodes']],
    },

    {
      slug: 'tables-to-graph', title: 'From Tables to a Graph',
      real: { name: 'Facebook TAO', text: `Facebook first kept its social graph in MySQL tables with a cache in front. The cache was a poor fit for lists of links: changing one link meant reloading the whole list. So engineers built TAO, which offers typed objects and typed associations instead. MySQL still stores the data underneath.`,
        source: ['Facebook: TAO paper, USENIX ATC 2013 (PDF)', 'https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf'] },
      code: {
        sql: { title: 'The tables', tab: 'SQL', lang: 'sql', src: `
CREATE TABLE person (
  pk INT PRIMARY KEY, handle TEXT UNIQUE,
  name TEXT, city_fk INT REFERENCES city,
  like1 TEXT, like2 TEXT, like3 TEXT);

CREATE TABLE follow (
  follower_fk INT REFERENCES person,
  followee_fk INT REFERENCES person,
  since INT);` },
        bad: { title: 'Tables again', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (a:Person {handle: 'alice'})
MATCH (f:Follow {followerFk: a.pk})
MATCH (b:Person {pk: f.followeeFk})
MATCH (c:City {pk: b.cityFk})
RETURN b.name, c.name` },
        load: { title: 'Nodes, then links', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
UNWIND $people AS row
MERGE (p:Person {handle: row.handle})
SET p.name = row.name;

UNWIND $follows AS row
MATCH (a:Person {handle: row.follower})
MATCH (b:Person {handle: row.followee})
MERGE (a)-[f:FOLLOWS]->(b)
SET f.since = row.since` },
      },
      scene: {
        ts: panel(-240, -30, 'person', ['1  alice  city 9', '2  bob  city 9', '3  cathy  city 4', '4  dana  city 9', '5  erik  city 7', '6  femi  city 7', '7  goran  city 4', '… and many more'], { w: 170 }),
        tt: panel(160, -30, 'city', ['9  Oakland', '4  San Jose', '7  Fresno', '2  Reno', '… and many more'], { w: 130 }),
        td: panel(-30, -30, 'follow', ['1 → 2  2011', '1 → 3  2012', '4 → 2  2012', '4 → 5  2013', '6 → 2  2013', '7 → 3  2014', '… and many more'], { w: 170 }),
        ch: node(-60, 30, 'Alice'), le: node(130, 130, 'Bob'), se: node(130, -70, 'Cathy'), pa: node(300, 40, 'Oakland'), di: node(300, -160, 'San Jose'),
        dn: node(100, 150, 'Follow row'),
        c1: edge('ch', 'le', 'FOLLOWS'), c2: edge('ch', 'se', 'FOLLOWS'), o1: edge('le', 'pa', 'LIVES_IN'), o2: edge('se', 'di', 'LIVES_IN'), o3: edge('ch', 'pa', 'LIVES_IN', { at: 0.4 }),
        tg: node(-230, -90, 'Hiking'), t1: edge('ch', 'tg', 'LIKES'),
        idp: panel(-230, 130, 'Alice: properties', ['handle: alice', 'name: Alice'], { w: 170 }),
      },
      around: `
        le: <Dana, <Femi
        se: <Goran
        pa: <Dana, <Hana
        di: <Goran, <Ivan
        Dana: Erik, Climbing
        Erik: Fresno, Cooking
        Femi: Fresno, Chess
        Hana: Ivan, Jazz
        Ivan: Chess
        Goran: Cooking
        tg: <Erik, <Hana, <Karim
        Karim: Fresno, Lena
        Lena: Reno, Jazz
        Reno: <Milo
        Milo: Climbing`,
      steps: [
        { title: 'A schema you know well', kind: 'Relational', add: 'ts tt td', code: 'sql', state: 'td:active',
          body: `You run a social app on SQL. To show Alice her page, you need the people she follows and where they live. This small schema is an illustration, not Facebook's own.\n\nThere are three tables: people, cities, and a join table for who follows whom. Translation is mostly mechanical. The value comes from the few places where you should **not** translate one to one.` },
        { title: 'Do not carry the keys across', kind: 'Avoid', add: 'dn', code: 'bad', focus: '2-4', state: 'dn:active ts:row0 td:row0:row1',
          tags: [['dn', 'joins by value, again', { dx: 90, dy: -75, tone: 'bad' }]],
          body: `The common first import makes one label per table, join tables included, and keeps foreign keys as properties.\n\nEvery hop from Alice to a friend still matches ids by value. You pay for a graph database and still run the same joins on every page view.` },
        { title: 'Entity rows become nodes', kind: 'Prefer', alone: true, drop: 'ts tt td dn', add: 'ch le se pa di', code: 'load', focus: '1-3', state: 'ch:active le:active se:active pa:active di:active',
          body: `A table that describes a thing becomes a label, and each row a node. TAO calls these typed objects.\n\nUse the business key, here \`handle\`, as the identity. Drop the technical key when a business key exists. Put a unique constraint on it before loading, or each \`MERGE\` scans the label.` },
        { title: 'Foreign keys become edges', kind: 'Prefer', alone: true, add: 'o1 o2 o3', code: 'load', focus: '6-7', state: 'o1:new o2:new o3:new',
          body: `\`city_fk\` was only ever a pointer. Replace it with a \`LIVES_IN\` relationship and delete the column.\n\nLoad all nodes first and the links in a second pass, so both ends exist when a link is created.` },
        { title: 'Join tables become edges too', kind: 'Prefer', add: 'c1 c2', code: 'load', focus: '5-9', state: 'c1:hot c2:hot ch:found', run: 'ch le pa',
          body: `\`follow\` joins two people and adds a year. That is a relationship with a property. Alice's page now reads her own links. The faded rest of the network stays unread.\n\nThe exception: if other tables reference the join table, or it links three things, it was an entity all along. In the TAO paper, a check-in links a person, a place and comments, so it is an object. Make it a node.` },
        { title: 'Clean up what SQL forced', kind: 'Prefer', add: 'tg t1 idp', code: 'sql', focus: '4', state: 'tg:active t1:new idp:row0', near: 'tg',
          body: `Columns \`like1\` to \`like3\` were a list in disguise. Make likes nodes if you travel through them, as in "who else likes hiking?", or a list property if you only show them.\n\nLeave out null and default values. In a graph a missing property simply is not there.` },
        { title: 'Keep the system of record', kind: 'Rule of thumb', code: 'load', state: 'ch:active le:active se:active pa:active di:active',
          body: `Facebook kept MySQL as the storage under TAO. In your case too, the tables often stay in charge and the graph is a view fed from them. Then every node needs the source key, and deletes in SQL must reach the graph too. Otherwise a deleted account still shows up as a friend.`,
          facts: { title: 'Translation table', rows: [['Entity table', 'row', 'node'], ['Foreign key', 'column', 'edge'], ['Join table', 'two keys', 'edge'], ['Join table, cited', 'own id', 'node'], ['Plain value', 'name', 'property']], note: 'If the questions stop at one or two joins, the tables may be all you need.' } },
      ],
      quiz: { q: 'Table `enrollment(student_fk, course_fk, grade)` is referenced by `appeal(enrollment_fk, reason)`. How should enrollment be modeled?', options: ['As a node, because an appeal has to connect to it', 'As a relationship, because it is a join table', 'As a relationship that stores a list of appeal ids', 'As a property on the student node'], answer: 0, why: 'A pure join table becomes a relationship. This one is cited by another table, so something must be able to link to it, and relationships cannot be the end of another relationship in a property graph such as Neo4j.' },
      sources: [['Neo4j: relational to graph data modeling', 'https://neo4j.com/docs/getting-started/data-modeling/relational-to-graph-modeling/'], ['Cypher manual: MERGE with constraints', 'https://neo4j.com/docs/cypher-manual/current/clauses/merge/']],
    },

    {
      slug: 'refactoring-a-live-graph', title: 'Refactoring a Live Graph',
      real: { name: 'Stripe moves its subscriptions', text: `Stripe stored subscriptions inside each customer record. Then customers needed several, and every change rewrote the whole record. Stripe had to move hundreds of millions of subscriptions to their own table while businesses kept charging. It could not pause the service, so it wrote to both places, compared reads, switched, and only then deleted the old data.`,
        source: ['Stripe: online migrations at scale', 'https://stripe.com/blog/online-migrations'] },
      code: {
        bad: { title: 'One transaction', tab: 'Avoid', lang: 'cypher', tone: 'bad', src: `
MATCH (c:Customer)
MERGE (p:Plan {name: c.planName})
MERGE (c)-[:SUBSCRIBES_TO]->(p)
REMOVE c.planName
// one huge transaction, and every reader
// of planName breaks when it commits` },
        fill: { title: 'Batched backfill', tab: 'Prefer', lang: 'cypher', tone: 'good', src: `
MATCH (c:Customer)
WHERE c.planName IS NOT NULL
  AND NOT EXISTS { (c)-[:SUBSCRIBES_TO]->(:Plan) }
CALL (c) {
  MERGE (p:Plan {name: c.planName})
  MERGE (c)-[:SUBSCRIBES_TO]->(p)
} IN TRANSACTIONS OF 1000 ROWS
  ON ERROR RETRY` },
        read: { title: 'Compare shapes', tab: 'Check', lang: 'cypher', src: `
MATCH (c:Customer)
OPTIONAL MATCH (c)-[:SUBSCRIBES_TO]->(p:Plan)
WITH c, collect(p.name) AS plans
WHERE c.planName IS NOT NULL
  AND plans <> [c.planName]
RETURN c.id, c.planName, plans` },
      },
      scene: {
        app: node(-280, -130, 'Billing app'), wr: node(-280, 120, 'Signup page'),
        s1: node(-30, -110, 'Customer 1', { badge: 'planName' }), s2: node(-30, 10, 'Customer 2', { badge: 'planName' }), s3: node(-30, 130, 'Customer 3', { badge: 'planName' }),
        n1: node(-30, -110, 'Customer 1 '), n2: node(-30, 10, 'Customer 2 '), n3: node(-30, 130, 'Customer 3 '),
        t: node(230, 10, 'Pro plan'),
        r1: edge('app', 's1', 'reads'), w1: edge('wr', 's3', 'writes'),
        r2: edge('app', 'n1', 'reads'), w2: edge('wr', 'n3', 'writes'),
        o1: edge('s1', 't', 'SUBSCRIBES_TO'), o2: edge('s2', 't', 'SUBSCRIBES_TO'), o3: edge('s3', 't', 'SUBSCRIBES_TO'),
        p1: edge('n1', 't', 'SUBSCRIBES_TO'), p2: edge('n2', 't', 'SUBSCRIBES_TO'), p3: edge('n3', 't', 'SUBSCRIBES_TO'),
      },
      steps: [
        { title: 'A string that must become a node', kind: 'Situation', add: 'app wr s1 s2 s3 r1 w1', code: 'bad', focus: '1-2', state: 's1:active s2:active s3:active',
          body: `Here is a problem like Stripe's, in a small made-up graph. Each customer stores one plan as text in \`planName\`. Now customers want several plans, so \`Plan\` should be a node.\n\nThe billing app reads this property all day and the signup page writes it. You cannot stop either of them.` },
        { title: 'The one-shot rewrite', kind: 'Avoid', code: 'bad', state: 'app:active r1:hot s1:active s2:active s3:active',
          tags: [['app', 'reads a missing property', { dx: 60, dy: 115, tone: 'bad' }]],
          body: `One statement can do it all. On millions of nodes it keeps every change in memory and holds its locks until it commits.\n\nWhen it does commit, the billing app finds no \`planName\` and charges nobody. There is no step to go back to.` },
        { title: 'Expand: add the new shape', kind: 'Prefer', add: 't o3', code: 'fill', focus: '5-6', state: 'wr:active s3:active o3:new t:found', run: 'wr s3 t',
          body: `First add, and remove nothing. Create a unique constraint on \`Plan.name\`, then change the writer to store both the property **and** the relationship.\n\nThe billing app notices nothing. New and changed customers are correct in both shapes from now on.` },
        { title: 'Backfill in batches', kind: 'Prefer', add: 'o1 o2', code: 'fill', focus: '2-3,7-8', state: 'o1:new o2:new s1:active s2:active t:found',
          body: `Now fill in the old customers. \`IN TRANSACTIONS\` commits every 1000 rows, so locks are short and memory stays flat.\n\nThe filter skips finished customers, so after a failure you run it again and it continues. Committed batches are not rolled back.` },
        { title: 'Dual read and compare', kind: 'Check', code: 'read', focus: '4-5', state: 'app:active r1:hot s1:active o1:hot t:active', run: 'app s1 t',
          body: `Let the billing app fetch both shapes, use the old one, and log every difference. Stripe did this with live experiments that raised an alert on a mismatch. Run the check query until it returns no rows.\n\nThen switch the reader to the relationship behind a flag. Going back is a flag change, because the property is still there.` },
        { title: 'Contract: remove the old shape', kind: 'Prefer', drop: 's1 s2 s3', add: 'n1 n2 n3 r2 w2 p1 p2 p3', code: 'read', state: 't:found p1:hot p2:hot p3:hot', run: 'app n1 t',
          body: `When no reader uses \`planName\`, stop writing it and remove it, again in batches. Only now can a customer safely have a second plan.\n\nDo not skip this. A forgotten old property goes stale, and a year later somebody builds a revenue report on it. Put the removal date in the plan at the start.` },
        { title: 'Four small releases', kind: 'Rule of thumb', code: 'fill', state: 'n1:active n2:active n3:active t:active',
          body: `Each step can ship and be undone alone. For a small graph with one application and a maintenance window, the one-shot rewrite is fine and far less work.`,
          facts: { title: 'Expand and contract', rows: [['Expand', 'write both', 'undo: drop new'], ['Backfill', 'batches', 'rerun'], ['Dual read', 'compare', 'undo: flag'], ['Contract', 'drop old', 'no undo']], note: 'In Neo4j Browser, start a batched query with :auto.' } },
      ],
      quiz: { q: 'The backfill has finished with no errors. A teammate wants to remove `planName` right away. What is missing?', options: ['A larger batch size, so the removal is quicker', 'Proof that readers use the new shape and that both shapes agree', 'A second backfill, in case the first missed some rows', 'A full export of the graph to CSV'], answer: 1, why: 'Backfill proves that the data was written. It does not prove that it is right or that nobody still reads the old property. Compare both shapes, move the readers, then remove.' },
      sources: [['Cypher manual: CALL subqueries in transactions', 'https://neo4j.com/docs/cypher-manual/current/subqueries/subqueries-in-transactions/'], ['Martin Fowler: Parallel Change', 'https://martinfowler.com/bliki/ParallelChange.html'], ['Neo4j: tutorial, refactor a graph data model', 'https://neo4j.com/docs/getting-started/data-modeling/tutorial-refactoring/']],
    },
  ],
};
