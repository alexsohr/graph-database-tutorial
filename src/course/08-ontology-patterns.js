import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'ontology-design', title: 'Ontology Design', lessons: [
    {
      slug: 'competency-questions', title: 'Competency Questions',
      code: {
        cq: { title: 'The questions', tab: 'Questions', lang: 'text', src: `
CQ1  Which services are affected if the
     component C fails?
CQ2  Which customers use those services?
CQ3  Who is on call for a service right now?
CQ4  Which change was deployed to it last?

Out of scope: cost, capacity, HR data` },
        test: { title: 'CQ3 as a test', tab: 'Test', lang: 'sparql', src: `
PREFIX ex: <https://id.acme.example/ont#>
PREFIX d:  <https://id.acme.example/data/>

SELECT ?person WHERE {
  d:checkout ex:operatedBy ?team .
  ?team  ex:hasRota     ?rota .
  ?rota  ex:currentLead ?person .
}
# expected on the test data: d:ana` },
      },
      scene: {
        src: panel(-230, 0, 'CMDB export', ['ci_id', 'ci_class_cd', 'loc_id', 'cost_ctr', 'warranty_dt', '... 140 more'], { w: 130 }),
        x1: node(-20, -120, 'Location'), x2: node(140, -150, 'CostCenter'), x3: node(260, -30, 'Warranty'), x4: node(20, 20, 'ConfigItem'), x5: node(180, 110, 'Vendor'), x6: node(-20, 150, 'Rack'),
        q: panel(-215, -60, 'Questions', ['1 what is affected?', '2 which customers?', '3 who is on call?', '4 what changed last?'], { w: 170 }),
        w1: node(-240, -90, 'Incident lead'), w2: node(240, -90, 'Support'), w3: node(0, 150, 'Release mgr'), k1: edge('w1', 'q', 'asks 1, 3'), k2: edge('w2', 'q', 'asks 2'), k3: edge('w3', 'q', 'asks 4'),
        comp: node(20, -130, 'Component'), svc: node(150, -20, 'Service'), cust: node(290, -130, 'Customer'), team: node(20, 90, 'Team'), chg: node(290, 90, 'Change'),
        e1: edge('svc', 'comp', 'dependsOn'), e2: edge('cust', 'svc', 'uses'), e3: edge('svc', 'team', 'operatedBy'), e4: edge('chg', 'svc', 'deployedTo'),
        rota: node(-140, 150, 'Rota'), ana: node(-300, 90, 'Person'), e5: edge('team', 'rota', 'hasRota'), e6: edge('rota', 'ana', 'currentLead'),
      },
      steps: [
        { title: 'Avoid: start from the source', kind: 'Avoid', add: 'src x1 x2 x3 x4 x5 x6', code: 'cq', state: 'src:row1:row2:row3:row4',
          tags: [['x4', 'who is this for?', { dy: 74, tone: 'bad' }]],
          body: `A team turns its CMDB export into an ontology, one class per column group. After three months it has 90 classes.\n\nThen an incident happens. Someone asks who to call, and the model cannot say. It copied how one system stores data, and nobody had written down what it was for.` },
        { title: 'Prefer: write the questions first', kind: 'Prefer', drop: 'src x1 x2 x3 x4 x5 x6', add: 'q w1 w2 w3 k1 k2 k3', move: { q: [0, -10] }, code: 'cq', focus: '1-5,7', state: 'q:row0:row1:row2:row3',
          body: `**Competency questions** are the questions the finished ontology must be able to answer. Collect them from the people who will use it, in their words.\n\nAsk incident leads, not modellers. A short list is enough to start. Write down what is out of scope too.` },
        { title: 'Nouns and verbs become the model', kind: 'Method', drop: 'w1 w2 w3', add: 'comp svc cust e1 e2', move: { q: [-215, -60] }, code: 'cq', focus: '1-3', state: 'q:row0:row1 e1:new e2:new comp:active svc:active cust:active',
          body: `Read each question and mark the words. Nouns suggest classes: _service_, _component_, _customer_. Verbs suggest properties: _uses_, _depends on_.\n\nQuestions 1 and 2 need three classes and two properties. Add nothing else yet.` },
        { title: 'Grow it question by question', kind: 'Method', add: 'team chg e3 e4', code: 'cq', focus: '4-5', state: 'q:row2:row3 e3:new e4:new team:active chg:active',
          body: `Questions 3 and 4 add teams and changes. You start from the central concepts and work outward, both to more general and to more specific ones. This is usually easier than starting at "Thing" or at the smallest detail.` },
        { title: 'Turn each question into a test', kind: 'Test', code: 'test', focus: '5-7', state: 'q:row2 svc:found team:found e3:hot chg:out cust:out comp:out e1:out e2:out e4:out', run: 'svc team',
          tags: [['team', 'path ends here', { dy: 72, tone: 'bad' }]],
          body: `Write every question as a query with sample data and an expected answer, **before** you add the terms it needs. Question 3 fails: the model knows the team, but not who is on call now.\n\nThat is the point. You found the gap in a test run, before an incident found it for you.` },
        { title: 'Fix the gap, keep the test', kind: 'Fix', add: 'rota ana e5 e6', code: 'test', focus: '6-7,9', state: 'e3:hot e5:new e6:new ana:found q:row2', run: 'svc team rota ana',
          body: `Add a rota with a current lead, and the test passes. Run all the tests in CI, so a later refactor cannot remove an answer unnoticed. They can also score an LLM agent that writes queries.`,
          note: ['Two kinds of test', 'A plain SPARQL test sees only stored facts. If an answer depends on inference, run the reasoner first, and also test that the ontology is still consistent.'] },
        { title: 'Use questions to say no', kind: 'Rule of thumb', code: 'cq', focus: '7', state: 'svc:active comp:active cust:active team:active chg:active rota:active ana:active',
          body: `When somebody proposes a class, ask which question needs it. If none does, leave it out or add the question first.\n\nThe method is weaker for vocabularies published to unknown users. There you cover the common concepts and keep the rules light.`,
          facts: { title: 'Good competency questions', rows: [['Real', 'someone asks it today', 'yes'], ['Testable', 'has a known answer', 'yes'], ['Hard', 'needs two or more links', 'some'], ['"Tell me about X"', 'too vague to test', 'rewrite', true]] } },
      ],
      quiz: { q: 'A stakeholder wants a `Warranty` class added "because the data is there". What is the best reply?', options: ['Add it now, storage is cheap', 'Add it as a subclass of Component', 'Ask which question it helps to answer', 'Refuse, the ontology is finished'], answer: 2, why: 'A concrete question decides both whether the class belongs and how it should be shaped. "The data exists" tells you neither, and each unused class still has to be maintained.' },
      sources: [['Ontology Development 101', 'https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html'], ['Test-driven development for ontologies', 'https://arxiv.org/abs/1812.06015'], ['Palantir: validating an ontology with real questions', 'https://www.palantir.com/docs/foundry/ontology/ontology-design-validation']],
    },

    {
      slug: 'reuse-before-you-invent', title: 'Reuse Before You Invent',
      code: {
        bad: { title: 'Private copies', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
PREFIX ex: <https://id.acme.example/ont#>
PREFIX d:  <https://id.acme.example/data/>

d:rb-12 a ex:Document ;
  ex:topic      d:kubernetes ;
  ex:madeFrom   d:postmortem-3 ;
  ex:madeByTeam d:sre .` },
        good: { title: 'Shared terms', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX prov: <http://www.w3.org/ns/prov#>
PREFIX dct:  <http://purl.org/dc/terms/>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX d:    <https://id.acme.example/data/>

ex:Runbook rdfs:subClassOf prov:Entity .
d:rb-12 a ex:Runbook ;
  dct:subject          d:kubernetes ;
  prov:wasDerivedFrom  d:postmortem-3 ;
  prov:wasAttributedTo d:sre ;
  ex:severity          2 .` },
        hijack: { title: 'Hijacking', tab: 'Hijack', lang: 'turtle', tone: 'bad', src: `
# same prefixes
# prov: is not ours, and has no such term
d:rb-12 prov:severity 2 .

# this changes a shared term in your store
prov:Entity rdfs:subClassOf ex:Document .` },
      },
      scene: {
        rb: node(-60, 20, 'rb-12'), k8: node(-250, -100, 'kubernetes'), pm: node(-230, 140, 'postmortem-3'), sre: node(150, 120, 'sre'),
        b1: edge('rb', 'k8', 'ex:topic'), b2: edge('rb', 'pm', 'ex:madeFrom'), b3: edge('rb', 'sre', 'ex:madeByTeam'),
        g1: edge('rb', 'k8', 'dct:subject'), g2: edge('rb', 'pm', 'wasDerivedFrom'), g3: edge('rb', 'sre', 'wasAttributedTo'),
        tool: node(190, -110, 'Lineage tool'), t1: edge('tool', 'rb', 'reads'),
        std: panel(-200, -30, 'Already defined', ['PROV-O: who made what', 'ORG: teams, posts, roles', 'SKOS: topics and labels', 'DCAT: datasets, catalogs', 'Dublin Core: title, date'], { w: 200 }),
        yours: panel(150, -60, 'Only yours', ['Runbook', 'severity', 'escalation rules'], { w: 150 }), app: node(150, 110, 'Your ontology'), u1: edge('app', 'std', 'refers to'), u2: edge('app', 'yours', 'defines'),
        sev: node(-60, -140, '2'), h1: edge('rb', 'sev', 'prov:severity'), h2: edge('rb', 'sev', 'ex:severity'),
        big: slab(170, 0, 'Imported ontology', { a: 230, b: 220 }), i1: node(75, -5, 'Class A'), i2: node(185, -50, 'Class B'), i3: node(210, 45, 'Class C'), mine: node(-190, 20, 'Your ontology'), imp: edge('mine', 'i1', 'owl:imports'), im2: edge('mine', 'i1', 'owl:imports'), repo: panel(130, 115, 'In your repository', ['only the classes used', 'version pinned', 'license noted'], { w: 180 }),
      },
      steps: [
        { title: 'Avoid: private words for all of it', kind: 'Avoid', add: 'rb k8 pm sre b1 b2 b3 tool t1', code: 'bad', focus: '4-7', state: 'b1:hot b2:hot b3:hot t1:out tool:out',
          tags: [['tool', 'cannot read ex: terms', { dy: -46, tone: 'bad' }]],
          body: `A documentation team invents its own terms for topic, source and author. The model works until a lineage tool arrives that understands PROV, the W3C provenance vocabulary.\n\nEvery new tool now needs a mapping, for ideas that were standardised years ago.` },
        { title: 'Look at what exists', kind: 'Method', drop: 'rb k8 pm sre tool b1 b2 b3', add: 'std yours app u1 u2', code: 'good', focus: '1-3', state: 'std:row0:row1:row2:row3:row4 u1:new',
          body: `General ideas are mostly covered: provenance, organisations, topics, datasets, document metadata.\n\nSearch before you define. What remains is the part only your business knows, and that is where modelling time is well spent.` },
        { title: 'Prefer: refer, then extend', kind: 'Prefer', drop: 'std yours app', add: 'rb k8 pm sre g1 g2 g3 tool t1 sev h2', code: 'good', focus: '7-12', state: 'g1:new g2:new g3:new h2:new tool:found t1:hot', run: 'tool rb pm',
          body: `Use the shared term where the meaning fits. Put your own terms in **your own namespace**, the web address prefix you control, and connect them with \`subClassOf\`.\n\nThe lineage tool now follows \`wasDerivedFrom\` with no mapping. \`Runbook\` and \`severity\` stay yours.` },
        { title: 'Avoid: adding to their namespace', kind: 'Avoid', drop: 'h2 tool', add: 'h1', code: 'hijack', focus: '3,6', state: 'h1:hot sev:found g1:out g2:out g3:out',
          tags: [['sev', 'not in PROV', { dx: 110, dy: 10, tone: 'bad' }]],
          body: `\`prov:severity\` looks official, but PROV defines no such term. Anyone who looks it up finds nothing.\n\nChanging a shared class is worse. Line 6 makes every PROV entity in your store one of your documents. Define new terms only in a namespace you control.` },
        { title: 'Avoid: importing everything', kind: 'Avoid', drop: 'rb k8 pm sre sev', add: 'big i1 i2 i3 mine imp', code: 'good', state: 'imp:hot i1:active i2:active i3:active mine:found',
          tags: [['i2', 'all its axioms come too', { dy: -70, tone: 'bad' }]],
          body: `\`owl:imports\` brings in the whole ontology, and everything **that** imports. You wanted one class and got every axiom behind it, plus slower reasoning.\n\nReferring to a term's address does not import anything. Often that is enough.` },
        { title: 'Import on purpose', kind: 'Prefer', drop: 'i2 i3 imp big', add: 'im2 repo', move: { i1: [130, -40] }, code: 'good', focus: '7', state: 'im2:new i1:found mine:active repo:row0:row1:row2',
          tags: [['i1', 'pinned extract', { dy: 74, tone: 'good' }]],
          body: `If you need the axioms, extract the few you use, pin the version and keep a copy in your repository. Treat it like any third-party dependency.\n\nWhen meanings only roughly match, choose the weaker link. \`subClassOf\` claims less than \`equivalentClass\`.` },
        { title: 'Is this vocabulary worth using?', kind: 'Rule of thumb', code: 'good', state: 'i1:active mine:active', run: 'mine i1',
          body: `Reuse has a price. You accept definitions you did not write, and a term used against its definition misleads more than a private one.\n\nRead the definition, not only the name. If it does not fit, define your own and document why.`,
          facts: { title: 'Check before you adopt', rows: [['Definition fits', 'read the text', 'must'], ['Address resolves', 'stable, documented', 'must'], ['License stated', 'you may use it', 'must'], ['Few axioms', 'light commitment', 'better', true]] } },
      ],
      quiz: { q: 'PROV has `wasAttributedTo`, but you also need an approval date that PROV does not cover. What do you do?', options: ['Define prov:approvedOn in your file', 'Define ex:approvedOn in your namespace', 'Fork PROV under a new namespace', 'Store the date in an rdfs:comment'], answer: 1, why: 'Reuse what fits and extend in a namespace you control. A term invented under prov: cannot be looked up and may clash with the real vocabulary later.' },
      sources: [['W3C Data on the Web: reuse vocabularies', 'https://www.w3.org/TR/dwbp/#dataVocabularies'], ['PROV-O', 'https://www.w3.org/TR/prov-o/'], ['OOPS! pitfall catalogue (P40)', 'https://oops.linkeddata.es/catalogue.jsp']],
    },

    {
      slug: 'n-ary-relations', title: 'N-ary Relations',
      code: {
        bad: { title: 'Flat', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
PREFIX ex: <https://id.acme.example/ont#>
PREFIX d:  <https://id.acme.example/data/>

d:acme ex:supplies   d:chip-7 , d:chip-9 ;
       ex:deliversTo d:plant-a , d:plant-b ;
       ex:unitPrice  12 , 15 .` },
        good: { title: 'Deal', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
PREFIX ex:  <https://id.acme.example/ont#>
PREFIX d:   <https://id.acme.example/data/>

d:sa-1 a ex:SupplyAgreement ;
  ex:supplier  d:acme ;
  ex:item      d:chip-7 ;
  ex:site      d:plant-a ;
  ex:unitPrice 12 ;
  ex:validFrom "2026-03-01"^^xsd:date .` },
        shape: { title: 'Shape', tab: 'Shape', lang: 'turtle', src: `
PREFIX sh: <http://www.w3.org/ns/shacl#>
# plus the same prefixes
ex:SupplyShape a sh:NodeShape ;
  sh:targetClass ex:SupplyAgreement ;
  sh:property
    [ sh:path ex:supplier ;
      sh:minCount 1 ; sh:maxCount 1 ] ,
    [ sh:path ex:item ;
      sh:minCount 1 ; sh:maxCount 1 ] .` },
        short: { title: 'Derive', tab: 'Rule', lang: 'sparql', src: `
PREFIX ex: <https://id.acme.example/ont#>

CONSTRUCT { ?supplier ex:supplies ?item }
WHERE {
  ?deal a ex:SupplyAgreement ;
    ex:supplier ?supplier ;
    ex:item     ?item .
}` },
      },
      scene: {
        ac: node(-240, 0, 'acme'), c7: node(130, -120, 'chip-7'), s1: edge('ac', 'c7', 'supplies'),
        c9: node(250, 0, 'chip-9'), pa: node(130, 110, 'plant-a'), pb: node(-60, 160, 'plant-b'),
        s2: edge('ac', 'c9', 'supplies'), s3: edge('ac', 'pa', 'deliversTo'), s4: edge('ac', 'pb', 'deliversTo'), pr: panel(-240, -125, 'acme', ['unitPrice 12, 15'], { w: 130 }),
        sa: node(-50, -70, 'sa-1', { badge: 'SupplyAgreement' }), sb: node(-50, 80, 'sa-2', { badge: 'SupplyAgreement' }),
        g1: edge('sa', 'ac', 'supplier'), g2: edge('sa', 'c7', 'item'), pa2: node(250, -30, 'plant-a'), g3: edge('sa', 'pa2', 'site'),
        c92: node(150, 75, 'chip-9'), pb2: node(130, 185, 'plant-b'),
        h1: edge('sb', 'ac', 'supplier'), h2: edge('sb', 'c92', 'item'), h3: edge('sb', 'pb2', 'site'),
        p1: panel(-240, -125, 'sa-1', ['price 12, from March'], { w: 150 }), p2: panel(-215, 160, 'sa-2', ['price 15, from June'], { w: 150 }),
        sc: edge('ac', 'c7', 'supplies', { dash: true, bend: 150 }),
      },
      steps: [
        { title: 'A property joins two things', kind: 'Concept', add: 'ac c7 s1', code: 'bad', focus: '4', state: 's1:new',
          body: `Acme supplies chip-7. One fact, two participants. RDF properties always link exactly two things, so this fits.\n\nThen purchasing asks: to which plant, at what price, from when? The fact now has five parts. That is an **n-ary relation**.` },
        { title: 'Avoid: spread it over the supplier', kind: 'Avoid', add: 'c9 pa pb s2 s3 s4 pr', code: 'bad', focus: '4-6', state: 's1:hot s2:hot s3:hot s4:hot pr:row0 ac:found',
          tags: [['pr', 'which price for which chip?', { dx: 10, dy: -32, tone: 'bad' }]],
          body: `Each extra detail becomes another property on Acme. With one deal it still reads well. With two, you cannot tell which chip goes to which plant at which price.\n\nThe pairing was never stored, so no query can recover it.` },
        { title: 'Prefer: make the relation a thing', kind: 'Prefer', drop: 'c9 pa pb s1 pr', add: 'sa g1 g2 pa2 g3 p1', code: 'good', focus: '5-10', state: 'g1:new g2:new g3:new sa:found p1:row0',
          body: `Give the deal its own node. Each participant hangs off it through a two-ended property.\n\nPrice and start date now belong to the **deal**, which is where they were true. Property graph modellers know this shape as an intermediate node.` },
        { title: 'A second deal stays separate', kind: 'Result', add: 'sb c92 pb2 h1 h2 h3 p2', code: 'good', focus: '5-10', state: 'h1:new h2:new h3:new sb:found p2:row0',
          body: `Add the second agreement and nothing gets mixed up. You can end one, reprice it or attach its contract without touching the other.\n\nThe cost is one more hop in every query, and more nodes. That is a fair price if anyone asks about the deal itself.` },
        { title: 'Say what a complete deal has', kind: 'Validate', drop: 'c92 p1', code: 'shape', focus: '6-9', state: 'sb:found h1:hot',
          tags: [['sb', 'item missing', { dx: 115, dy: 10, tone: 'bad' }]],
          body: `Splitting a fact into parts means a part can go missing. Here a load failed halfway and \`sa-2\` lost its item.\n\nPin it down with a SHACL shape: exactly one supplier and one item. Without that, incomplete deals look like valid ones.` },
        { title: 'Keep a shortcut if you need it', kind: 'Trade-off', drop: 'sb p2 pb2', add: 'sc', code: 'short', focus: '3', state: 'sc:new g1:hot g2:hot', run: 'ac sa c7',
          body: `Many queries only ask who supplies what. Derive the direct edge from the deals with a rule and mark it as derived. Never edit it by hand.\n\nThe W3C organisation vocabulary takes the same approach: \`org:Membership\` nodes, plus a simple \`memberOf\` property.` },
        { title: 'When to add the node', kind: 'Rule of thumb', drop: 'sc', code: 'good', state: 'sa:active ac:active c7:active pa2:active',
          body: `Name the node after a real thing: agreement, assignment, diagnosis, shipment. If the only name you can find is \`AcmeChipLink\`, you may not need it.\n\nFor notes about a single fact, such as its source or confidence, consider annotating the statement instead.`,
          facts: { title: 'Node or plain property?', rows: [['Three or more participants', 'supply deal', 'node', true], ['Starts, ends, has an ID', 'membership', 'node'], ['Order matters', 'flight stops', 'list'], ['Two things, no details', 'chip partOf board', 'property']] } },
      ],
      quiz: { q: 'You record that a doctor prescribed a drug to a patient, with a dose and a date. Which model holds up?', options: ['Prescription node linked to all of them', 'Drug properties on the patient node', 'Three separate two-way properties', 'A Prescribed subclass of Drug'], answer: 0, why: 'The prescription has several participants and its own facts, and a patient can have many. Separate properties lose track of which dose belongs to which drug.' },
      sources: [['W3C: defining n-ary relations', 'https://www.w3.org/TR/swbp-n-aryRelations/'], ['W3C Organization Ontology: membership', 'https://www.w3.org/TR/vocab-org/']],
    },

    {
      slug: 'roles-are-not-subclasses', title: 'Roles Are Not Subclasses',
      code: {
        bad: { title: 'Role as class', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX d:    <https://id.acme.example/data/>

ex:Employee rdfs:subClassOf ex:Person .
ex:Customer rdfs:subClassOf ex:Person ;
  owl:disjointWith ex:Employee .

d:ana a ex:Employee , ex:Customer .
# inconsistent, and nothing says since when` },
        good: { title: 'Role as fact', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX org: <http://www.w3.org/ns/org#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
PREFIX ex:  <https://id.acme.example/ont#>
PREFIX d:   <https://id.acme.example/data/>

d:ana a ex:Person .
d:m-1 a org:Membership ;
  org:member       d:ana ;
  org:organization d:acme ;
  org:role         ex:employee ;
  ex:startDate "2021-04-01"^^xsd:date ;
  ex:endDate   "2026-09-30"^^xsd:date .` },
        query: { title: 'Who is active', tab: 'Query', lang: 'sparql', src: `
PREFIX org: <http://www.w3.org/ns/org#>
PREFIX ex:  <https://id.acme.example/ont#>

SELECT ?person WHERE {
  ?m org:member ?person ;
     org:role   ex:employee .
  FILTER NOT EXISTS { ?m ex:endDate ?end }
}
# planned future end dates need a date test` },
      },
      scene: {
        per: node(0, -150, 'Person', { badge: 'class' }), emp: node(-170, -30, 'Employee', { badge: 'class' }), cus: node(170, -30, 'Customer', { badge: 'class' }), ana: node(0, 110, 'ana'),
        s1: edge('emp', 'per', 'subClassOf'), s2: edge('cus', 'per', 'subClassOf'), t1: edge('ana', 'emp', 'a'), t2: edge('ana', 'cus', 'a'), dj: edge('emp', 'cus', 'disjointWith', { arrow: false }),
        test: panel(210, 135, 'Can it stop, and remain?', ['Employee: yes, she resigns', 'Customer: yes, she leaves', 'Person: no'], { w: 220 }),
        m1: node(-20, -60, 'm-1', { badge: 'Membership' }), acme: node(200, -140, 'acme'), r1: node(210, 0, 'employee', { badge: 'Role' }),
        e1: edge('m1', 'ana', 'member'), e2: edge('m1', 'acme', 'organization'), e3: edge('m1', 'r1', 'role'),
        m2: node(-20, 130, 'm-2', { badge: 'Membership' }), r2: node(210, 150, 'customer', { badge: 'Role' }), f1: edge('m2', 'ana', 'member'), f3: edge('m2', 'r2', 'role'),
        d1: panel(-150, -170, 'm-1', ['2021-04 to 2026-09'], { w: 145 }),
      },
      steps: [
        { title: 'Avoid: a class for every role', kind: 'Avoid', add: 'per emp cus s1 s2', code: 'bad', focus: '6-8', state: 's1:hot s2:hot emp:active cus:active',
          body: `Employee is a kind of person. Customer is a kind of person. The sentences sound right, so both become subclasses, and someone adds that they are disjoint.\n\nThe diagram looks tidy in the review. Real people have not been loaded yet.` },
        { title: 'Ana breaks it', kind: 'Avoid', add: 'ana t1 t2 dj', code: 'bad', focus: '8,10-11', state: 't1:hot t2:hot dj:hot ana:found',
          tags: [['ana', 'both, since when?', { dy: 72, tone: 'bad' }]],
          body: `Ana works for Acme and buys from Acme. With disjoint classes the data is now contradictory.\n\nWithout them there is still trouble. When she resigns you must delete a type, and the history goes with it. A type also cannot hold a start date.` },
        { title: 'The test: can it stop?', kind: 'Method', drop: 'dj', add: 'test', code: 'bad', focus: '6-7', state: 'test:row0:row1:row2 emp:out cus:out per:found',
          body: `Ask whether a thing can stop being X and still exist. Ana can stop being an employee. She cannot stop being a person.\n\nIf it can stop, X is a **role** or a **state**. If it cannot, X is a kind, and a subclass is fine.` },
        { title: 'Prefer: the role is a fact', kind: 'Prefer', drop: 'per emp cus test', add: 'm1 acme r1 e1 e2 e3 d1', move: { ana: [-230, 40] }, code: 'good', focus: '6-12', state: 'e1:new e2:new e3:new m1:found d1:row0',
          body: `Ana is a \`Person\`, always. Her employment is a separate node that links her, the organisation and the role, with dates.\n\nIAM works the same way. You do not create a new kind of user for each permission. You **bind** a user to a role, in a scope.` },
        { title: 'Two roles, no conflict', kind: 'Result', add: 'm2 r2 f1 f3', code: 'good', focus: '7-12', state: 'f1:new f3:new m2:found ana:active',
          body: `Her purchases get a second membership. Both can be true together, and a third role needs no change to the ontology.\n\nIn this model a role is an instance, so the list of roles is data. Someone can add one without a schema release.` },
        { title: 'Ending a role keeps the past', kind: 'Result', code: 'query', focus: '5-7', state: 'm1:out r1:out acme:out e1:out e2:out e3:out d1:out m2:active f1:hot f3:hot ana:found', run: 'ana m2 r2',
          body: `Ana resigns, so the first membership gets an end date. Nothing is deleted. You can still answer "who worked here in March?"\n\nThe cost is that "all current employees" is now a query with a condition on dates. Put it behind a view so that each team does not write its own.` },
        { title: 'Where else this shows up', kind: 'Rule of thumb', code: 'good', state: 'ana:active m1:active m2:active',
          body: `The same mistake appears as \`ProductionServer\`, \`SuspendedAccount\` or \`LateOrder\`. Each is a state that changes.\n\nSubclasses are right when the kind is permanent and has its own properties. And if you need no dates and no history, a plain \`status\` property is enough.`,
          facts: { title: 'Kind, role or state?', rows: [['Person, Company', 'permanent', 'subclass'], ['Employee, Supplier', 'role in a relation', 'membership', true], ['Suspended', 'changes over time', 'status'], ['Truck, Forklift', 'permanent', 'subclass']] } },
      ],
      quiz: { q: 'Which of these is safe to model as a subclass of `Server`?', options: ['ProductionServer', 'PatchedServer', 'IdleServer', 'BareMetalServer'], answer: 3, why: 'A bare metal machine stays one for life and has its own properties. The other three describe how a server is used, or its state today, and all of them change.' },
      sources: [['W3C Organization Ontology: membership and roles', 'https://www.w3.org/TR/vocab-org/'], ['Ontology Development 101', 'https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html']],
    },

    {
      slug: 'naming-and-uris', title: 'Naming and URIs',
      code: {
        bad: { title: 'Fragile', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX red: <https://red-team.acme.example/v2/crm.ttl#>

red:payments_services a owl:Class .
red:Operates a owl:ObjectProperty .
red:payments-api a red:payments_services .` },
        good: { title: 'Stable', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX s:    <https://id.acme.example/service/>

ex:Service a owl:Class ;
  rdfs:label "Service"@en ;
  rdfs:comment "A running workload others call."@en .
ex:operatedBy a owl:ObjectProperty .
s:4821 a ex:Service ;
  rdfs:label "Payments API"@en .` },
        version: { title: 'Versions', tab: 'Version', lang: 'turtle', src: `
PREFIX dct: <http://purl.org/dc/terms/>
# plus the same prefixes as in Good
<https://id.acme.example/ont> a owl:Ontology ;
  owl:versionIRI
    <https://id.acme.example/ont/2.1.0> ;
  owl:versionInfo "2.1.0" .

ex:ownedBy a owl:ObjectProperty ;
  owl:deprecated true ;
  dct:isReplacedBy ex:operatedBy .` },
      },
      scene: {
        old: node(0, -10, 'payments-api', { badge: 'red-team/v2' }), g1: node(-240, -110, 'Dashboard'), g2: node(-240, 100, 'Policy engine'), g3: node(240, -110, 'LLM agent'), g4: node(240, 100, 'Data lake'),
        a1: edge('g1', 'old', 'refers to'), a2: edge('g2', 'old', 'refers to'), a3: edge('g3', 'old', 'refers to'), a4: edge('g4', 'old', 'refers to'),
        neu: node(0, -10, 's/4821', { badge: 'id.acme' }), lab: panel(0, 130, 'labels can change', ['Payments API', 'was: Billing API'], { w: 150 }),
        b1: edge('g1', 'neu', 'refers to'), b2: edge('g2', 'neu', 'refers to'), b3: edge('g3', 'neu', 'refers to'), b4: edge('g4', 'neu', 'refers to'),
        nb: panel(-175, 0, 'Mixed styles', ['payments_services', 'Operates', 'has-Owner', 'svcOwnr', 'Services, Team'], { w: 160 }), ng: panel(175, 0, 'One convention', ['Service', 'operatedBy', 'hasOwner', 'serviceOwner', 'Service, Team'], { w: 160 }), fix: edge('nb', 'ng', 'rename once'),
        hash: panel(-170, -110, 'Hash:  /ont#Service', ['one request, whole file', 'small, stable vocabularies'], { w: 220 }), slash: panel(170, -110, 'Slash:  /service/4821', ['one request per thing', 'large, growing data'], { w: 210 }),
        cl: node(0, 110, 'Client'), c1: edge('cl', 'hash', 'GET /ont'), c2: edge('cl', 'slash', 'GET, then 303'),
        v1: node(-220, -60, 'ownedBy', { badge: 'deprecated' }), v2: node(50, -60, 'operatedBy'), rep: edge('v1', 'v2', 'isReplacedBy'), o1: node(-220, 120, 'Old consumer'), o2: node(50, 120, 'New consumer'), u1: edge('o1', 'v1', 'uses'), u2: edge('o2', 'v2', 'uses'), ver: panel(245, 30, 'ontology', ['version 2.1.0', 'terms: no version'], { w: 150 }),
      },
      steps: [
        { title: 'Avoid: facts inside the address', kind: 'Avoid', add: 'old g1 g2 g3 g4 a1 a2 a3 a4', code: 'bad', focus: '2', state: 'old:found',
          tags: [['old', 'team, version, file type', { dy: 78, tone: 'bad' }]],
          body: `In RDF every thing is named by a **URI**, a web address used as an identifier. Other systems store that address.\n\nThis one contains the owning team, a version, a file extension and the service's name. All four can change, and each change breaks every reference.` },
        { title: 'Then the team is renamed', kind: 'Failure', code: 'bad', focus: '2,6', state: 'old:ghost a1:out a2:out a3:out a4:out g1:active g2:active g3:active g4:active',
          tags: [['old', 'nothing here now', { dy: 78, tone: 'bad' }]],
          body: `Red team becomes the payments group and the data is reloaded under a new host name. Four consumers now point at nothing.\n\nThe policy engine is the serious case. A rule that matches no resource may raise no error. It just stops applying.` },
        { title: 'Prefer: dull and permanent', kind: 'Prefer', drop: 'old', add: 'neu b1 b2 b3 b4 lab', code: 'good', focus: '3-4,10-11', state: 'b1:new b2:new b3:new b4:new neu:found lab:row0',
          body: `Use a domain set aside for identifiers and a number that means nothing. Put the readable name in \`rdfs:label\`, where it can change freely.\n\nIt is the same reasoning as a surrogate key in SQL, except that this key is shared across systems and companies.` },
        { title: 'One naming convention', kind: 'Bad and good', drop: 'neu g1 g2 g3 g4 lab', add: 'nb ng fix', code: 'good', focus: '6-9', state: 'ng:row0:row1:row2:row3:row4 fix:new',
          body: `Classes: singular nouns, \`UpperCamel\`. Properties: \`lowerCamel\`, and readable as a sentence: "service operatedBy team". No abbreviations.\n\nTerms of the ontology may be readable, because people type them in queries. Give each one a label and a one-line definition.` },
        { title: 'Hash or slash', kind: 'Trade-off', drop: 'nb ng', add: 'hash slash cl c1 c2', code: 'good', focus: '3-4', state: 'c1:hot c2:hot hash:row1 slash:row1',
          body: `The part after \`#\` is never sent to the server, so a client fetches the whole vocabulary at once. That suits an ontology.\n\nWith \`/\` each thing has its own address, and the server can redirect (HTTP 303) to a page about it. That suits large data. You can use both.` },
        { title: 'Version the file, not the term', kind: 'Prefer', drop: 'hash slash cl', add: 'v1 v2 rep o1 o2 u1 u2 ver', code: 'version', focus: '3-6,8-10', state: 'v1:out rep:new v2:found u2:hot ver:row0:row1',
          body: `Put the version on the ontology with \`versionIRI\`. With \`/v2/\` inside every term, each release would create a new, unrelated \`Service\`.\n\nNever delete a published term, and never reuse one for a new meaning. Mark it deprecated and point to its successor.` },
        { title: 'Decide this before you load', kind: 'Rule of thumb', code: 'good', state: 'v2:active o2:active v1:active o1:active',
          body: `Identifiers are among the hardest parts of a graph to change later. Agree on the pattern in the first week, and review it like a public API.\n\nFor a throwaway prototype, any prefix will do. Just do not let another system store it.`,
          facts: { title: 'Where does it go?', rows: [['Display name', 'rdfs:label', 'changes'], ['Owner, status', 'a property', 'changes'], ['Ontology version', 'versionIRI', 'per release'], ['The URI', 'opaque, permanent', 'never', true]] } },
      ],
      quiz: { q: 'You release version 3 of an internal ontology. `Service` keeps its meaning and two properties are renamed. What happens to the URIs?', options: ['All terms move to a /v3/ address', 'Old properties are deleted from the file', 'Service stays, old properties are deprecated', 'Service gets a new URI and a sameAs link'], answer: 2, why: 'A term that means the same keeps its address. Renamed properties stay published and point to their replacements, so existing queries and data keep working.' },
      sources: [['W3C: Cool URIs for the Semantic Web', 'https://www.w3.org/TR/cooluris/'], ['OWL 2: ontology versions and annotations', 'https://www.w3.org/TR/owl2-syntax/'], ['OOPS! pitfall catalogue (P8, P22, P36)', 'https://oops.linkeddata.es/catalogue.jsp']],
    },

    {
      slug: 'ontology-pitfalls', title: 'Ontology Pitfalls',
      code: {
        is: { title: 'Home-made "is"', tab: 'Is', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX d:    <https://id.acme.example/data/>

# avoid: a word no reasoner understands
ex:Vm    ex:is ex:Server .
d:vm-9   ex:is ex:Vm .

# prefer: terms with a defined meaning
ex:Vm    rdfs:subClassOf ex:Server .
d:vm-9   a ex:Vm .` },
        only: { title: 'Only or some', tab: 'Only', lang: 'turtle', src: `
# same prefixes
# avoid: "all its owners are teams"
ex:OwnedService owl:equivalentClass [
  a owl:Restriction ; owl:onProperty ex:ownedBy ;
  owl:allValuesFrom ex:Team ] .

# prefer: "it has an owner that is a team"
ex:OwnedService owl:equivalentClass [
  a owl:Restriction ; owl:onProperty ex:ownedBy ;
  owl:someValuesFrom ex:Team ] .` },
        inv: { title: 'False inverse', tab: 'Inverse', lang: 'turtle', src: `
# same prefixes
# avoid: not the same link in reverse
ex:monitors owl:inverseOf ex:dependsOn .

# prefer: the true reverse, or no axiom
ex:monitors  owl:inverseOf ex:monitoredBy .
ex:dependsOn owl:inverseOf ex:requiredBy .` },
      },
      scene: {
        sv: node(80, -110, 'Server', { badge: 'class' }), vm: node(-90, 0, 'Vm', { badge: 'class' }), v9: node(-250, 120, 'vm-9'),
        i1: edge('vm', 'sv', 'ex:is'), i2: edge('v9', 'vm', 'ex:is'), j1: edge('vm', 'sv', 'subClassOf'), j2: edge('v9', 'vm', 'a'), j3: edge('v9', 'sv', 'a', { dash: true, bend: 100 }), q: panel(230, 60, 'all servers?', ['0 rows'], { w: 130 }), q2: panel(230, 60, 'all servers?', ['vm-9'], { w: 130 }),
        os: node(0, -140, 'OwnedService', { badge: 'class' }), bi: node(-170, 20, 'billing'), or: node(170, 20, 'orphan'), pt: node(-170, 170, 'payments'), ow: edge('bi', 'pt', 'ownedBy'), o1: edge('bi', 'os', 'a', { dash: true }), o2: edge('or', 'os', 'a', { dash: true }), zero: panel(170, 135, 'orphan', ['owners: none'], { w: 120 }),
        pr: node(-200, -40, 'probe'), ck: node(60, -60, 'checkout'), m1: edge('pr', 'ck', 'monitors'), m2: edge('ck', 'pr', 'dependsOn', { dash: true, bend: 75 }), pg: node(250, 110, 'postgres'), m3: edge('ck', 'pg', 'dependsOn'), m4: edge('pg', 'ck', 'monitors', { dash: true, bend: 75 }),
        res: node(0, -130, 'Resource', { badge: 'class' }), r1: node(-230, 0, 'Database'), r2: node(-75, 60, 'Queue'), r3: node(75, 60, 'Bucket'), r4: node(240, 0, 'OtherResource'), k1: edge('r1', 'res'), k2: edge('r2', 'res'), k3: edge('r3', 'res'), k4: edge('r4', 'res'), oth: panel(230, 135, 'in OtherResource', ['cache-1', 'topic-4', '312 more'], { w: 150 }),
      },
      steps: [
        { title: 'Avoid: a home-made "is"', kind: 'Avoid', add: 'sv vm v9 i1 i2 q', code: 'is', focus: '6-8', state: 'i1:hot i2:hot q:row0',
          tags: [['vm', 'no rule attached', { dx: 10, dy: 74, tone: 'bad' }]],
          body: `A modeller adds an \`is\` property. People read it without trouble. To a reasoner it is a property like any other, with no rule attached.\n\nSo \`vm-9\` never becomes a server. The OOPS! catalogue, a list of 41 common pitfalls, rates this one critical (P03).` },
        { title: 'Prefer: the built-in terms', kind: 'Prefer', drop: 'i1 i2 q', add: 'j1 j2 j3 q2', code: 'is', focus: '10-12', state: 'j1:new j2:new j3:new q2:row0 v9:found', run: 'v9 vm sv',
          body: `English "is" hides three meanings. Use \`subClassOf\` for a kind of, \`a\` for an instance of, and \`sameAs\` for the very same thing.\n\nThat \`vm-9\` is a server now follows from the data, and tools that support the standard agree on it.` },
        { title: 'Avoid: "only" when you mean "some"', kind: 'Avoid', drop: 'sv vm v9 q2', add: 'os bi or pt ow zero o2', code: 'only', focus: '3-5', state: 'or:found o2:hot zero:row0',
          tags: [['os', 'no owner, still fits', { dx: 150, dy: 0, tone: 'bad' }]],
          body: `\`allValuesFrom\` says: **if** there are owners, all are teams. A service known to have no owners passes, because nothing contradicts it.\n\nYour class of owned services can now contain an orphan. Pitfall P14, also critical.` },
        { title: 'Prefer: "some" as the default', kind: 'Prefer', drop: 'o2', add: 'o1', code: 'only', focus: '8-10', state: 'o1:new bi:found ow:hot or:out zero:out',
          body: `\`someValuesFrom\` needs at least one owner that is a team. \`billing\` qualifies and the orphan does not.\n\nMost everyday rules mean "some". Use "only" as an addition when you must exclude other values, and say it in words before you write it.` },
        { title: 'Avoid: a false inverse', kind: 'Avoid', drop: 'os bi or pt zero', add: 'pr ck pg m1 m2 m3 m4', code: 'inv', focus: '3', state: 'm1:hot m2:new m3:hot m4:new pr:found',
          tags: [['pr', 'checkout needs its probe?', { dx: 0, dy: 74, tone: 'bad' }]],
          body: `\`monitors\` and \`dependsOn\` often run in opposite directions, so someone links them as inverses. Now checkout depends on its own probe, and Postgres monitors checkout.\n\nAn impact query then reports an outage whenever a probe stops (P05).` },
        { title: 'Avoid: the leftover class', kind: 'Avoid', drop: 'pr ck pg', add: 'res r1 r2 r3 r4 k1 k2 k3 k4 oth', code: 'is', state: 'r4:found oth:row0:row1:row2 k4:hot',
          body: `\`OtherResource\` holds whatever fits nowhere else (P21). It becomes false the day you add a \`Cache\` class, because its members should move and nobody moves them.\n\nType such items as plain \`Resource\`. The most general class that is true is a correct answer.` },
        { title: 'Scan before every release', kind: 'Rule of thumb', drop: 'r4 oth', code: 'inv', state: 'res:active r1:active r2:active r3:active',
          body: `Tools can find many of these. Run a pitfall scanner and a reasoner in CI, then have a domain expert read the **inferred** facts aloud.\n\nScanners mostly judge form. It takes a person who knows the domain to say that \`monitors\` is the wrong inverse.`,
          facts: { title: 'Fix these first (OOPS!)', rows: [['P05 Wrong inverse', 'invents facts', 'critical', true], ['P14 Misused "only"', 'admits orphans', 'critical'], ['P19 Several domains', 'means AND', 'critical'], ['P10 No disjointness', 'hides errors', 'important'], ['P08 No labels', 'hard to use', 'minor']] } },
      ],
      quiz: { q: 'Impact analysis shows databases "depending on" the apps that use them. The loaded data is correct. Where do you look first?', options: ['Missing labels on the properties', 'A wrong inverse or symmetric axiom', 'The hash or slash choice in the URIs', 'Too many subclasses of Database'], answer: 1, why: 'If loaded facts are right and answers contain reversed ones, an axiom is generating them. A false inverseOf, or marking dependsOn as symmetric, produces exactly this.' },
      sources: [['OOPS! ontology pitfall catalogue', 'https://oops.linkeddata.es/catalogue.jsp'], ['Ontology Development 101', 'https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html'], ['OWL 2 Primer: property restrictions', 'https://www.w3.org/TR/owl2-primer/']],
    },

    {
      slug: 'operational-ontologies', title: 'Operational Ontologies',
      code: {
        action: { title: 'One action', tab: 'Action', lang: 'text', tone: 'good', src: `
ACTION  Reroute Shipment
input   shipment, newCarrier, reason
allowed role = LogisticsLead
check   shipment.status is not "delivered"
change  shipment.carrier   = newCarrier
        shipment.status    = "rerouted"
        link shipment to new RerouteEvent
then    notify the customer's account team
audit   who, when, reason, before, after` },
        sprawl: { title: 'Too many', tab: 'Sprawl', lang: 'text', tone: 'bad', src: `
Set Shipment Carrier
Set Shipment Status
Set Shipment ETA
Set Reroute Reason
Create Reroute Event
Notify Account Team
... 20 more, in an order nobody wrote down` },
        change: { title: 'Changes', tab: 'Change', lang: 'text', src: `
safe      add a property, add a link type
careful   tighten a rule, change a default
breaking  rename, remove, change a key

breaking changes: add the new one, move the
readers, stop writing the old one, remove it` },
      },
      scene: {
        cust: node(-240, -120, 'Customer'), ord: node(-60, -50, 'Order'), shp: node(120, 30, 'Shipment'), car: node(280, -70, 'Carrier'),
        l1: edge('cust', 'ord', 'placed'), l2: edge('ord', 'shp', 'fulfilled by'), l3: edge('shp', 'car', 'carried by'),
        act: node(-70, 130, 'Reroute', { badge: 'action' }), usr: node(-270, 50, 'Lead'), agt: node(-270, 180, 'LLM agent'), a1: edge('usr', 'act', 'submits'), a3: edge('agt', 'act', 'proposes'), a2: edge('act', 'shp', 'edits'),
        c1: node(-220, -110, 'CRM Customer'), c2: node(0, -140, 'ERP Customer'), c3: node(220, -110, 'Web Customer'), rep: node(0, 60, 'Open orders?'), q1: edge('rep', 'c1', 'asks', { dash: true }), q2: edge('rep', 'c2', 'asks', { dash: true }), q3: edge('rep', 'c3', 'asks', { dash: true }),
        one: node(0, 60, 'Customer'), p1: edge('c1', 'one', 'feeds'), p2: edge('c2', 'one', 'feeds'), p3: edge('c3', 'one', 'feeds'), key: panel(220, 100, 'Merge rules', ['key: customer_id', 'address: ERP wins', 'email: CRM wins'], { w: 150 }),
        b1: node(-250, -110, 'Set carrier'), b2: node(-250, 0, 'Set status'), b3: node(-250, 110, 'Set reason'), sh2: node(0, 0, 'Shipment'), t1: edge('b1', 'sh2', 'edits'), t2: edge('b2', 'sh2', ''), t3: edge('b3', 'sh2', ''), half: panel(210, 0, 'shipment 77', ['carrier: new', 'status: in transit', 'reason: missing'], { w: 150 }),
        pro: node(-250, 40, 'Proposal'), rev: node(-80, -50, 'Review'), tst: node(90, 40, 'Test run'), rel: node(260, -50, 'Release'), w1: edge('pro', 'rev', 'diff'), w2: edge('rev', 'tst', 'approve'), w3: edge('tst', 'rel', 'pass'), own: panel(-80, 110, 'Every type has', ['an owner', 'a definition', 'known consumers'], { w: 150 }),
      },
      steps: [
        { title: 'The same word, another meaning', kind: 'Concept', add: 'cust ord shp car l1 l2 l3', code: 'action', state: 'cust:active ord:active shp:active car:active',
          body: `In Palantir Foundry and similar platforms, "ontology" means a live layer over company data. **Object types** map to datasets, and **link types** connect them.\n\nIt is closer to an application model than to OWL. The aim is to run daily work on shared definitions, not to derive facts by logic.` },
        { title: 'Actions make it operational', kind: 'Key idea', add: 'act usr a1 a2', code: 'action', focus: '1-9', state: 'act:found a1:hot a2:hot shp:active', run: 'usr act shp',
          body: `An **action type** defines a set of edits that a user can make at once, with its inputs, checks and side effects.\n\nSo writes go through business operations with permissions. OWL has no counterpart. It describes facts and has nothing to say about changing them.` },
        { title: 'A safe surface for agents', kind: 'Agents', add: 'agt a3', code: 'action', focus: '3-4,9', state: 'agt:found a3:new act:active a1:hot', run: 'agt act',
          body: `An LLM agent with raw write access can do anything its credentials allow. An agent limited to actions can only do what the business has defined, with the same checks as a person.\n\nLet it propose, and let a person submit when a mistake would be costly.` },
        { title: 'Avoid: one type per source system', kind: 'Avoid', drop: 'cust ord shp car act usr agt', add: 'c1 c2 c3 rep q1 q2 q3', code: 'change', state: 'c1:active c2:active c3:active rep:found',
          tags: [['rep', 'three partial answers', { dy: 74, tone: 'bad' }]],
          body: `Three systems hold customers, so three object types appear. Every link, action and report must now be built three times, and the numbers disagree.\n\nPalantir's own guide calls this **System Silos**. Types split by department are the same mistake.` },
        { title: 'Prefer: one type, merged upstream', kind: 'Prefer', drop: 'rep', add: 'one p1 p2 p3 key', code: 'change', state: 'one:found p1:new p2:new p3:new key:row0:row1:row2',
          body: `Model the real customer once. Join the sources in a pipeline, on a shared key, with written rules for which source wins each field.\n\nDo not overcorrect. A single \`Asset\` type for trucks, licences and buildings is the **God Object**: mostly empty fields and rules full of exceptions.` },
        { title: 'Avoid: one action per field', kind: 'Avoid', drop: 'c1 c2 c3 one key', add: 'b1 b2 b3 sh2 t1 t2 t3 half', code: 'sprawl', focus: '1-7', state: 't1:hot b2:out b3:out t2:out t3:out half:row1:row2',
          tags: [['sh2', 'stopped halfway', { dy: 74, tone: 'bad' }]],
          body: `Actions that each set one property are database updates with a button. A user runs the first and forgets the rest, and the shipment is left half rerouted.\n\nName actions after the operation: Reroute Shipment, Approve Order. Bundle all the edits that belong together.` },
        { title: 'Govern it like a public API', kind: 'Rule of thumb', drop: 'b1 b2 b3 sh2 half', add: 'pro rev tst rel own w1 w2 w3', code: 'change', focus: '1-6', state: 'w1:hot w2:hot w3:hot own:row0:row1:row2', run: 'pro rev tst rel',
          body: `Applications, reports and agents all read this model, so a rename is a breaking change. Review the diff, test against known consumers, then release.\n\nIt also ties you to a platform. Keep the definitions in a form you can take with you.`,
          facts: { title: 'Two things called ontology', rows: [['Main purpose', 'OWL: meaning', 'ops: running work'], ['Built from', 'classes, axioms', 'objects, links'], ['Changes', 'not covered', 'actions', true], ['Access control', 'not covered', 'roles']] } },
      ],
      quiz: { q: 'Your platform team proposes 26 actions on `Employee`, such as "Update Manager" and "Update Department". What do you ask for?', options: ['The same actions, with better labels', 'A separate Employee type for each team', 'Direct table access for the HR users', 'Actions such as "Transfer Employee"'], answer: 3, why: 'A transfer changes the manager, department and location together, with one check and one audit entry. Field-level actions leave records half changed.' },
      sources: [['Palantir: ontology anti-patterns', 'https://www.palantir.com/docs/foundry/ontology/ontology-anti-patterns'], ['Palantir: ontology core concepts', 'https://www.palantir.com/docs/foundry/ontology/core-concepts'], ['Palantir: ontology overview', 'https://www.palantir.com/docs/foundry/ontology/overview']],
    },

    {
      slug: 'ontology-on-a-property-graph', title: 'Ontology on a Property Graph',
      code: {
        ont: { title: 'The meaning', tab: 'OWL', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.acme.example/ont#>

ex:Engineer rdfs:subClassOf ex:Person .
ex:memberOf a owl:TransitiveProperty ;
  owl:inverseOf ex:hasMember .` },
        type: { title: 'The gate', tab: 'Type', lang: 'cypher', src: `
ALTER CURRENT GRAPH TYPE SET {
  (:Engineer => :Person {
     id :: STRING IS KEY,
     name :: STRING NOT NULL }),
  (:Group => { id :: STRING IS KEY }),
  (:Person)-[:MEMBER_OF =>
     { since :: DATE }]->(:Group),
  (:Group)-[:PART_OF =>]->(:Group)
}` },
        query: { title: 'The rule', tab: 'Query', lang: 'cypher', src: `
// transitive membership, worked out on read
MATCH (p:Person {id: 'ana'})
      -[:MEMBER_OF]->(:Group)
      -[:PART_OF]->*(g:Group)
RETURN DISTINCT g.id;

// inverse: read the same edge backwards
MATCH (g:Group {id: 'sre'})<-[:MEMBER_OF]-(p)
RETURN p.id;` },
      },
      scene: {
        top: slab(-150, -90, 'Ontology', { a: 270, b: 140 }), bot: slab(150, 90, 'Property graph', { a: 270, b: 140 }),
        cE: node(-215, -125, 'Engineer'), cP: node(-80, -80, 'Person'), sub: edge('cE', 'cP', ''),
        lE: node(80, 52, 'Engineer'), lP: node(220, 100, 'Person'),
        map: edge('top', 'bot', 'how?', { dash: true, bend: -70 }), mE: edge('cE', 'lE', 'label', { bend: 50 }), mP: edge('cP', 'lP', 'label', { bend: -50 }),
        ana: node(-240, 80, 'ana', { badge: 'Person' }), sre: node(-50, 0, 'sre', { badge: 'Group' }), plat: node(140, -80, 'platform', { badge: 'Group' }),
        e1: edge('ana', 'sre', 'MEMBER_OF'), e2: edge('sre', 'plat', 'PART_OF'), inf: edge('ana', 'plat', 'not inferred', { dash: true, bend: 110 }),
        inv: node(180, 110, 'inv-31', { badge: 'Invoice' }), bad: edge('inv', 'sre', 'MEMBER_OF'),
        doc: node(-240, -90, 'Wiki diagram'), a1: node(20, -120, 'Pipeline A'), a2: node(20, 100, 'Pipeline B'), g: node(240, 0, 'Graph'), d1: edge('a1', 'g', 'Engineer'), d2: edge('a2', 'g', 'Engnr'), d0: edge('doc', 'a1', 'read once'),
        git: node(-250, 0, 'Model in git'), ci: node(-70, 0, 'CI'), n1: edge('git', 'ci', 'build'), o1: node(90, -110, 'Graph type'), o2: node(90, 110, 'LLM prompt'), k1: edge('ci', 'o1', 'generate'), k2: edge('ci', 'o2', 'generate'), k3: edge('o1', 'g', 'enforce'),
      },
      steps: [
        { title: 'You have a graph, not a reasoner', kind: 'Problem', add: 'top bot cE cP sub map', code: 'ont', focus: '5-7', state: 'map:hot cP:active cE:active',
          body: `Your team runs a property graph and wants shared meaning. Property graphs have no standard ontology language, and databases such as Neo4j do not run OWL reasoning.\n\nThe modelling work still applies. Write the ontology down, then decide how each part reaches the graph.` },
        { title: 'What maps cleanly', kind: 'Mapping', drop: 'map', add: 'lE lP mE mP', code: 'ont', focus: '5', state: 'mE:new mP:new cE:active cP:active lE:found lP:found',
          body: `Classes become node labels. Links between things become relationship types. Plain values become properties, and relationships can have properties too.\n\nA subclass becomes a second label: an engineer carries both \`Engineer\` and \`Person\`. Something has to make sure that both are written.` },
        { title: 'Enforce the shape on write', kind: 'Prefer', drop: 'top bot cE cP lE lP', add: 'ana sre plat inv e1 e2 bad', code: 'type', focus: '2,6-7', state: 'inv:out bad:out ana:active sre:active',
          tags: [['inv', 'write rejected', { dy: 72, tone: 'good' }]],
          body: `A **graph type** is a schema for a property graph, an idea from the GQL standard. In Neo4j Enterprise Edition it became generally available in release 2026.06.\n\nLine 2 rejects an engineer without the \`Person\` label. Lines 6 and 7 stop an invoice from joining a group. An RDFS domain would have made it a person.` },
        { title: 'What you lose', kind: 'Trade-off', drop: 'inv', add: 'inf', code: 'ont', focus: '6-7', state: 'inf:out plat:out e1:hot e2:hot',
          tags: [['plat', 'ana is in here too', { dx: 30, dy: 76, tone: 'bad' }]],
          body: `Nothing derives new facts. No transitive edge, no inverse, no automatic classification, no contradiction found by logic.\n\nYou also lose global identifiers. A label called \`Person\` in two databases is the same word, with nothing to say it is the same concept.` },
        { title: 'Put the rules in queries', kind: 'Prefer', drop: 'inf', code: 'query', focus: '2-5', state: 'ana:found e1:hot e2:hot plat:found sre:active', run: 'ana sre plat',
          body: `Most useful inference has a query form. Transitive becomes a variable-length path. An inverse is the same edge read backwards.\n\nThe risk is that each team writes its own version. Keep these as shared, tested queries, or run a job that writes the derived edges and marks them.` },
        { title: 'Avoid: the ontology on a wiki', kind: 'Avoid', drop: 'ana sre plat', add: 'doc a1 a2 g d0 d1 d2', code: 'type', state: 'doc:out d0:out d2:hot d1:hot g:found',
          tags: [['g', 'two spellings', { dy: 72, tone: 'bad' }]],
          body: `The model was drawn once, on a page. Pipeline A followed it. Pipeline B was written a year later from memory.\n\nNow the graph has two labels for one idea, and a query for engineers misses some of them. A graph type alone does not help here: it leaves labels it does not mention unconstrained.` },
        { title: 'One source, generated outputs', kind: 'Prefer', drop: 'doc a1 a2', add: 'git ci o1 o2 n1 k1 k2 k3', code: 'type', focus: '1', state: 'k1:new k2:new k3:hot git:found', run: 'git ci o1 g',
          body: `Keep the model in version control. Generate the graph type, the loader mappings and the schema text in your text-to-query prompt from it, so pipelines, database and LLM agree.\n\nMove to RDF when you need formal inference or have to share meaning with other organisations.`,
          facts: { title: 'On a property graph you', rows: [['Labels, types, values', 'map directly', 'keep'], ['Endpoint and key rules', 'graph type', 'keep'], ['Transitive, inverse', 'write queries', 'rebuild', true], ['Global identifiers', 'add a uri property', 'rebuild'], ['Open-world logic', 'use RDF', 'lose']] } },
      ],
      quiz: { q: 'A Neo4j team needs nested group membership and strict write checks. They do not exchange data outside the company. What do you recommend?', options: ['Graph type plus a shared path query', 'Move to RDF with an OWL DL reasoner', 'Keep the rules on a reviewed wiki page', 'Export to OWL and validate each night'], answer: 0, why: 'A path query covers the one inference they need, and the graph type rejects bad writes. A second stack would add cost without answering a question they have.' },
      sources: [['gdotv: ontology engineering on RDF and property graphs', 'https://gdotv.com/blog/ontology-modelling-rdf-property-graphs/'], ['Neo4j: graph types', 'https://neo4j.com/docs/cypher-manual/current/schema/graph-types/'], ['Neo4j: graph types compared with RDF and SHACL', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/']],
    },
  ],
};
