import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'ontologies', title: 'Ontologies', lessons: [
    {
      slug: 'what-an-ontology-is', title: 'What an Ontology Is',
      code: {
        glossary: { title: 'Definitions', tab: 'Glossary', lang: 'text', src: `
Service   A running workload that a named team
          operates and that others can call.
Product   What a customer buys. May use
          several services.
Cost line An amount on the cloud bill.` },
        thesaurus: { title: 'Word links', tab: 'Thesaurus', lang: 'turtle', src: `
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX t:    <https://id.acme.example/topic/>

t:Service a skos:Concept ;
  skos:prefLabel "service"@en ;
  skos:altLabel  "microservice"@en ;
  skos:broader   t:Asset ;
  skos:related   t:Incident .` },
        ontology: { title: 'Rules', tab: 'Ontology', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.acme.example/ont#>

ex:Service a owl:Class ;
  rdfs:subClassOf   ex:Asset ;
  owl:disjointWith  ex:Team .
ex:operates a owl:ObjectProperty ;
  rdfs:domain ex:Team ;
  rdfs:range  ex:Service .` },
      },
      scene: {
        plat: panel(-225, -70, 'Platform team', ['service =', 'a running workload'], { w: 160 }),
        fin: panel(0, 60, 'Finance team', ['service =', 'a line on the bill'], { w: 160 }),
        sup: panel(225, -70, 'Support team', ['service =', 'what a customer buys'], { w: 170 }),
        gloss: panel(0, -10, 'Glossary', ['Service: a running workload', 'Product: what a customer buys', 'Cost line: amount on the bill'], { w: 230 }),
        asset: node(0, -130, 'Asset'), svc: node(-140, -20, 'Service'), db: node(140, -20, 'Database'),
        s1: edge('svc', 'asset', 'broader'), s2: edge('db', 'asset', 'broader'),
        inc: node(-250, 110, 'Incident'), alt: panel(20, 105, 'also called', ['microservice', 'app'], { w: 120 }),
        rel: edge('svc', 'inc', 'related', { arrow: false }),
        team: node(-270, -110, 'Team'), op: edge('team', 'svc', 'operates'),
        dep: edge('svc', 'db', 'reads'), rules: panel(75, 125, 'Rules', ['Team and Service are disjoint', 'only a Team operates', 'every Service is an Asset'], { w: 230 }),
        mean: slab(-150, -90, 'Ontology: what it means', { a: 270, b: 130 }), store: slab(150, 90, 'Data model: how it is stored', { a: 270, b: 130 }),
        cls: node(-123, -96, 'Service'), pg: node(73, 52, 'Prop. graph'), rdf: node(213, 100, 'RDF graph'),
        m1: edge('cls', 'pg', 'guides'), m2: edge('cls', 'rdf', 'guides', { bend: -50 }),
      },
      steps: [
        { title: 'One word, three meanings', kind: 'Problem', add: 'plat fin sup', code: 'glossary',
          tags: [['fin', 'how many services do we run?', { dy: -34, tone: 'bad' }]],
          body: `Someone asks how many services the company runs. Three teams give three numbers, and each number is right for that team.\n\nNo schema catches this. Every table is valid. The **meaning** of the word is what differs.` },
        { title: 'Glossary: agree on words', kind: 'Rung 1', add: 'gloss', move: { fin: [0, 135], plat: [-235, -120], sup: [235, -120] }, code: 'glossary', focus: '1-2', state: 'gloss:row0:row1:row2 plat:out fin:out sup:out',
          body: `A glossary is a list of terms with definitions people have agreed on. It is cheap and it settles arguments.\n\nIt is written for people. Software cannot use it to tell that a database is also an asset.` },
        { title: 'Taxonomy: arrange the kinds', kind: 'Rung 2', drop: 'gloss plat fin sup', add: 'asset svc db s1 s2', state: 's1:new s2:new asset:active', code: 'thesaurus', focus: '4,7',
          body: `A taxonomy puts the terms in a hierarchy, from general to specific. Now a filter on \`Asset\` can also return services and databases.\n\nThere is one kind of link: broader or narrower. You cannot yet say who operates what.` },
        { title: 'Thesaurus: synonyms and links', kind: 'Rung 3', add: 'alt inc rel', state: 'alt:row0:row1 rel:new svc:active', code: 'thesaurus', focus: '5-8',
          body: `A thesaurus adds alternative names and a loose "related" link. A search for _microservice_ now finds _service_.\n\n"Related" does not say **how** two things are related. That is enough for search and too vague for decisions.` },
        { title: 'Ontology: state the rules', kind: 'Rung 4', drop: 'alt inc', add: 'team op dep rules', state: 'op:new dep:new rules:row0:row1:row2', code: 'ontology', focus: '5-10',
          body: `An ontology names the kinds of thing (**classes**), the relationships (**properties**) and the rules that hold between them. It is written in a formal language, so a program can draw conclusions from it.\n\nThink of a type system for facts about the business.` },
        { title: 'It does not replace the graph', kind: 'Key idea', drop: 'asset svc db team rules', add: 'mean store cls pg rdf m1 m2', state: 'cls:found m1:hot m2:hot', code: 'ontology',
          body: `A property graph is a **data model**: nodes, edges and key-value properties. An ontology is a **model of meaning**. They answer different questions, so they are not rivals.\n\nThe same ontology can guide a property graph, an RDF graph (facts stored as subject, property, object) or a warehouse.` },
        { title: 'Climb only as far as you need', kind: 'Rule of thumb', state: 'cls:active pg:active rdf:active', run: 'cls pg', code: 'ontology',
          body: `Each rung costs more to build and to keep correct. Stop at the lowest one that answers your questions.\n\nMost teams need a glossary today. You need an ontology when several systems, or an LLM agent, must interpret the same data the same way.`,
          facts: { title: 'Which rung?', rows: [['Glossary', 'people disagree on words', 'days'], ['Taxonomy', 'filter and roll up', 'a tree'], ['Thesaurus', 'search and tagging', 'SKOS'], ['Ontology', 'shared rules, inference', 'OWL', true]] } },
      ],
      quiz: { q: 'Search over your runbooks misses documents because people write "k8s", "Kubernetes" and "container platform". What should you build first?', options: ['A full ontology with rules about clusters', 'A property graph of every cluster and node', 'A thesaurus with preferred and other labels', 'A stricter schema on the document table'], answer: 2, why: 'The problem is vocabulary, so synonyms and broader terms solve it. Rules and inference add cost and do not improve this search.' },
      sources: [['OWL 2 Primer: what is OWL 2?', 'https://www.w3.org/TR/owl2-primer/'], ['SKOS Primer', 'https://www.w3.org/TR/skos-primer/'], ['gdotv: ontology engineering on RDF and property graphs', 'https://gdotv.com/blog/ontology-modelling-rdf-property-graphs/']],
    },

    {
      slug: 'classes-and-instances', title: 'Classes and Instances',
      code: {
        good: { title: 'Kinds and things', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX d:    <https://id.acme.example/data/>

ex:Server rdfs:subClassOf ex:Machine .
d:srv-7   a ex:Server .
d:srv-8   a ex:Server .` },
        bad: { title: 'Thing as a kind', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
# same prefixes
ex:Server rdfs:subClassOf ex:Machine .
ex:Srv7   rdfs:subClassOf ex:Server .
ex:Srv8   rdfs:subClassOf ex:Server .

# ?s a ex:Server  returns no rows` },
        level: { title: 'Model as a thing', tab: 'Models', lang: 'turtle', src: `
# same prefixes
d:gp-large a ex:MachineModel ;
  ex:memoryGb 32 .

d:srv-7 a ex:Server ;
  ex:hasModel d:gp-large .` },
      },
      scene: {
        mach: node(0, -150, 'Machine', { badge: 'class' }), serv: node(0, -20, 'Server', { badge: 'class' }),
        s7: node(-190, 90, 'srv-7'), s8: node(190, 90, 'srv-8'),
        sub: edge('serv', 'mach', 'subClassOf'), t7: edge('s7', 'serv', 'a'), t8: edge('s8', 'serv', 'a'),
        i7: edge('s7', 'mach', 'a', { dash: true, bend: -60 }), i8: edge('s8', 'mach', 'a', { dash: true, bend: 60 }),
        b7: edge('s7', 'serv', 'subClassOf'), b8: edge('s8', 'serv', 'subClassOf'),
        q: panel(0, 150, 'all servers?', ['0 rows'], { w: 120 }),
        mm: node(250, -100, 'MachineModel', { badge: 'class' }), gp: node(120, 90, 'gp-large'),
        tm: edge('gp', 'mm', 'a'), hm: edge('s7', 'gp', 'hasModel'), mem: node(280, 160, '32'), hg: edge('gp', 'mem', 'memoryGb'),
      },
      steps: [
        { title: 'Kinds and things', kind: 'Concept', add: 'serv s7 s8 t7 t8', code: 'good', focus: '6-7', state: 't7:new t8:new serv:active',
          body: `\`Server\` is a **class**: a kind of thing. \`srv-7\` is an **instance**: one particular thing you could unplug.\n\nIn Turtle, the text format for RDF, the word \`a\` links an instance to its class. It is short for \`rdf:type\`.` },
        { title: 'Kinds have broader kinds', kind: 'Concept', add: 'mach sub', code: 'good', focus: '5', state: 'sub:new mach:active serv:active',
          body: `\`subClassOf\` links a class to a more general class. It makes one promise: **every** instance of the first is also an instance of the second.\n\nTest it aloud. "Every server is a machine" is true, so the link is right.` },
        { title: 'Membership flows upward', kind: 'Inference', add: 'i7 i8', code: 'good', focus: '5-7', state: 'i7:new i8:new mach:found', run: 's7 serv mach',
          body: `Because of that promise, software can conclude that \`srv-7\` is a \`Machine\`. Nobody wrote it down.\n\nThis resembles inheritance in code, with one difference. Members flow **up** to the parent. The class does not hand down fields or methods.` },
        { title: 'Avoid: a thing as a subclass', kind: 'Avoid', drop: 'i7 i8 t7 t8', add: 'b7 b8 q', code: 'bad', focus: '3-4,6', state: 'b7:hot b8:hot q:row0',
          tags: [['s7', 'is srv-7 a kind of server?', { dy: 72, tone: 'bad' }]],
          body: `English uses "is a" for both links, so they get mixed up. Here each server became a subclass.\n\nThe file loads without error. But ask for all instances of \`Server\` and you get nothing, because there are no instances, only narrower kinds.` },
        { title: 'Prefer: one link for each meaning', kind: 'Prefer', drop: 'b7 b8 q', add: 't7 t8', code: 'good', focus: '5-7', state: 't7:new t8:new s7:found s8:found',
          tags: [['serv', '2 rows', { dx: 95, dy: 10, tone: 'good' }]],
          body: `Say both sentences. "\`srv-7\` is **one** server" gives an instance. "A server is **a kind of** machine" gives a subclass.\n\nIf you can have two of it, it is a class. If you can put a serial number on it, it is an instance.` },
        { title: 'The level is your decision', kind: 'Judgement', drop: 's8 mach', add: 'mm gp tm hm mem hg', move: { serv: [-190, -60], s7: [-130, 100] }, code: 'level', focus: '2-6', state: 'gp:found hm:new tm:new hg:new',
          body: `Is the model \`gp-large\` a kind of server or a thing? Here it has facts of its own, such as 32 GB of memory. So make it an instance of \`MachineModel\`.\n\n\`hasModel\` links two things: an **object property**. \`memoryGb\` holds a plain value: a **datatype property**.` },
        { title: 'Let the questions decide', kind: 'Rule of thumb', code: 'level', state: 's7:active gp:active', run: 's7 gp mem',
          body: `Instances are the most specific things you will ever ask about. A capacity planner may stop at models. An incident tool needs each server.\n\nPick the level from your questions, then keep to it. Mixing levels under one class gives wrong counts.`,
          facts: { title: 'Class or instance?', rows: [['Server', 'has many members', 'class'], ['srv-7', 'has a serial number', 'instance'], ['gp-large', 'has its own facts', 'instance', true], ['Production', 'a value, not a kind', 'instance']] } },
      ],
      quiz: { q: 'You model cloud regions. `eu-west` must carry a carbon score, and services link to it. How should `eu-west` appear?', options: ['As an instance of Region', 'As a subclass of Region', 'As a superclass of its services', 'As a class with no parent'], answer: 0, why: 'It is one particular region with its own facts and incoming links. A subclass would mean "a kind of region", whose members are other regions.' },
      sources: [['Ontology Development 101: class or instance', 'https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html'], ['RDF Schema 1.1', 'https://www.w3.org/TR/rdf-schema/']],
    },

    {
      slug: 'inference-with-rdfs', title: 'Inference with RDFS',
      code: {
        rules: { title: 'RDFS rules', tab: 'Rules', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX d:    <https://id.acme.example/data/>

ex:Api      rdfs:subClassOf    ex:Service .
ex:operates rdfs:subPropertyOf ex:answersFor .
ex:operates rdfs:domain        ex:Team .
ex:operates rdfs:range         ex:Service .` },
        wrong: { title: 'Wrong fact', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
# same prefixes, same ontology
d:cost-report ex:operates d:billing .

# what RDFS concludes, with no error:
d:cost-report a ex:Team .` },
        multi: { title: 'Two domains', tab: 'Two', lang: 'turtle', tone: 'bad', src: `
# same prefixes
ex:operates rdfs:domain ex:Team .
ex:operates rdfs:domain ex:Vendor .

d:payments-team ex:operates d:billing .
# concluded: a Team and also a Vendor` },
        fix: { title: 'One domain', tab: 'Good', lang: 'turtle', tone: 'good', src: `
# same prefixes
ex:Team     rdfs:subClassOf ex:Operator .
ex:Vendor   rdfs:subClassOf ex:Operator .
ex:operates rdfs:domain     ex:Operator .

# to reject bad data, add a SHACL shape` },
      },
      scene: {
        api: node(210, -130, 'Api', { badge: 'class' }), svc: node(30, -130, 'Service', { badge: 'class' }), teamC: node(-210, -130, 'Team', { badge: 'class' }),
        pay: node(-210, 80, 'payments-team'), bill: node(170, 80, 'billing'),
        sub: edge('api', 'svc', 'subClassOf'), tb: edge('bill', 'api', 'a'), op: edge('pay', 'bill', 'operates'),
        ib: edge('bill', 'svc', 'a', { dash: true }), ans: edge('pay', 'bill', 'answersFor', { dash: true, bend: 55 }), ip: edge('pay', 'teamC', 'a', { dash: true }),
        rep: node(-210, 80, 'cost-report'), wop: edge('rep', 'bill', 'operates'), wt: edge('rep', 'teamC', 'a', { dash: true }),
        ven: node(0, -40, 'Vendor', { badge: 'class' }), iv: edge('pay', 'ven', 'a', { dash: true }),
        oper: node(-90, -160, 'Operator', { badge: 'class' }), to: edge('teamC', 'oper', 'subClassOf'), vo: edge('ven', 'oper', 'subClassOf'), io: edge('pay', 'oper', 'a', { dash: true }),
        shacl: panel(190, 30, 'SHACL check', ['operator is a Team', 'or a Vendor'], { w: 150 }),
      },
      steps: [
        { title: 'A subclass adds a type', kind: 'Inference', add: 'api svc bill sub tb ib', code: 'rules', focus: '5', state: 'ib:new svc:found', run: 'bill api svc',
          body: `RDFS is a small vocabulary for describing classes and properties. Its statements are **rules that add facts**.\n\n\`billing\` is an \`Api\`, and every \`Api\` is a \`Service\`. So \`billing\` is a \`Service\`. The dashed edge is inferred: a reasoner added it, no pipeline wrote it.` },
        { title: 'A subproperty adds an edge', kind: 'Inference', add: 'pay op ans', code: 'rules', focus: '6', state: 'op:hot ans:new',
          body: `Properties can have parents too. Whoever \`operates\` a service also \`answersFor\` it.\n\nLoad the specific fact and query the general one. An audit that asks who answers for \`billing\` gets a result even though that edge was never loaded.` },
        { title: 'Domain and range add types', kind: 'Inference', add: 'teamC ip', code: 'rules', focus: '7-8', state: 'ip:new teamC:found op:hot',
          body: `\`domain\` names the class of whatever sits on the left of a property. \`range\` does the same for the right.\n\nThey read like column types, but they work in the other direction. Because \`payments-team\` operates something, it is concluded to be a \`Team\`.` },
        { title: 'Avoid: domain as a check', kind: 'Avoid', drop: 'pay', add: 'rep wop wt', code: 'wrong', focus: '2,5', state: 'rep:found wop:hot wt:new',
          tags: [['rep', 'now a Team', { dy: 72, tone: 'bad' }]],
          body: `A pipeline bug says a cost report operates \`billing\`. A database with typed columns would reject it.\n\nRDFS reports no error. It concludes that the report **is a team**. One bad row has now created a false fact, and every query over teams returns it.` },
        { title: 'Avoid: two domains', kind: 'Avoid', drop: 'rep api', add: 'pay op ip ven iv', code: 'multi', focus: '2-3,6', state: 'ip:new iv:new pay:found', move: { svc: [220, -130] },
          tags: [['ven', 'both, not either', { dy: 74, tone: 'bad' }]],
          body: `A vendor may also operate a service, so someone adds a second domain. That reads like "team or vendor".\n\nThe standard says **and**. Anything that operates a service is now both a team and a vendor. The payments team just became a supplier.` },
        { title: 'Prefer: general, then validate', kind: 'Prefer', drop: 'ip iv svc', add: 'oper to vo io shacl', code: 'fix', focus: '2-6', move: { teamC: [-280, -60], oper: [-90, -170], ven: [90, -80], pay: [-170, 110], bill: [170, 150] }, state: 'io:new to:new vo:new oper:found shacl:row0:row1',
          body: `Point the domain at one class that is true for every user of the property, or leave it out.\n\nThen put the rejecting rule in SHACL, a separate validation language. RDFS says what follows from the data. SHACL says whether the data is acceptable.` },
        { title: 'Pay on write or on read', kind: 'Trade-off', drop: 'shacl', code: 'rules', state: 'io:hot op:hot oper:active', run: 'pay oper',
          body: `Inferred facts have to be computed at some point. Do it on load and reads are fast, but storage grows and deletes need care. Do it per query and data stays small, but queries do more work.\n\nFind out which one your store does before you size it.`,
          facts: { title: 'What each statement adds', rows: [['subClassOf', 'instance', 'a type'], ['subPropertyOf', 'pair of things', 'an edge'], ['domain', 'left side', 'a type'], ['range', 'right side', 'a type']], note: 'None of the four can reject a fact.' } },
      ],
      quiz: { q: 'A property `approves` has domain `Manager`. An intern is loaded as approving an invoice. What does an RDFS reasoner do?', options: ['Rejects the approval at load time', 'Concludes that the intern is a Manager', 'Drops the domain for this one fact', 'Marks the approval as unverified'], answer: 1, why: 'Domain adds a type to the subject. If your access rules read the Manager type, this is a security defect, so check such facts with SHACL first.' },
      sources: [['RDF Schema 1.1: domain and range', 'https://www.w3.org/TR/rdf-schema/#ch_domain'], ['Neo4j: graph types compared with RDF and SHACL', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/'], ['OOPS! pitfall catalogue (P19)', 'https://oops.linkeddata.es/catalogue.jsp']],
    },

    {
      slug: 'owl-axioms', title: 'OWL Axioms',
      code: {
        props: { title: 'Axioms', tab: 'Axioms', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX d:    <https://id.acme.example/data/>

ex:memberOf a owl:TransitiveProperty ;
  owl:inverseOf ex:hasMember .
ex:Human owl:disjointWith ex:ServiceAccount .

d:ana    ex:memberOf d:sre .
d:sre    ex:memberOf d:platform .
d:ci-bot a ex:Human , ex:ServiceAccount .` },
        def: { title: 'Define', tab: 'Full', lang: 'turtle', tone: 'good', src: `
# same prefixes
ex:PrivilegedUser owl:equivalentClass [
  a owl:Restriction ;
  owl:onProperty     ex:hasRole ;
  owl:someValuesFrom ex:AdminRole ] .

d:ana     ex:hasRole d:db-admin .
d:db-admin a ex:AdminRole .
# concluded: d:ana a ex:PrivilegedUser` },
        prim: { title: 'Half', tab: 'Half', lang: 'turtle', tone: 'bad', src: `
# same prefixes
ex:PrivilegedUser rdfs:subClassOf [
  a owl:Restriction ;
  owl:onProperty     ex:hasRole ;
  owl:someValuesFrom ex:AdminRole ] .

# d:ana is not classified as privileged` },
        trust: { title: 'Trust', tab: 'Trust', lang: 'turtle', tone: 'bad', src: `
# same prefixes
ex:trusts a owl:ObjectProperty ,
            owl:TransitiveProperty .
d:prod   ex:trusts d:build .
d:build  ex:trusts d:vendor .
# concluded: d:prod ex:trusts d:vendor` },
      },
      scene: {
        ana: node(-260, 90, 'ana'), sre: node(-60, 0, 'sre'), plat: node(140, -90, 'platform'),
        m1: edge('ana', 'sre', 'memberOf'), m2: edge('sre', 'plat', 'memberOf'), m3: edge('ana', 'plat', 'memberOf', { dash: true, bend: 80 }),
        h1: edge('plat', 'sre', 'hasMember', { dash: true, bend: 60 }),
        hum: node(-160, -110, 'Human', { badge: 'class' }), sa: node(160, -110, 'ServiceAccount', { badge: 'class' }), bot: node(0, 90, 'ci-bot'),
        dj: edge('hum', 'sa', 'disjointWith', { arrow: false }), b1: edge('bot', 'sa', 'a'), b2: edge('bot', 'hum', 'a'),
        role: node(0, 100, 'db-admin'), adm: node(220, 10, 'AdminRole', { badge: 'class' }), priv: node(-120, -120, 'PrivilegedUser', { badge: 'class' }),
        hr: edge('ana', 'role', 'hasRole'), ra: edge('role', 'adm', 'a'), ip: edge('ana', 'priv', 'a', { dash: true }),
        cond: panel(110, -140, 'condition', ['hasRole some AdminRole'], { w: 180 }),
        prod: node(-230, 70, 'prod'), build: node(0, -20, 'build'), vend: node(230, 70, 'vendor'),
        t1: edge('prod', 'build', 'trusts'), t2: edge('build', 'vend', 'trusts'), t3: edge('prod', 'vend', 'trusts', { dash: true }),
      },
      steps: [
        { title: 'Let a property chain', kind: 'Property', add: 'ana sre plat m1 m2 m3', code: 'props', focus: '6,10-11', state: 'm1:hot m2:hot m3:new', run: 'ana sre plat',
          body: `OWL is a language that builds on RDFS and says more. Each statement in it is an **axiom**: something you declare to be true.\n\nMark \`memberOf\` as **transitive** and nested groups resolve. Ana is in \`sre\`, \`sre\` is in \`platform\`, so Ana is in \`platform\`.` },
        { title: 'Read it from both ends', kind: 'Property', drop: 'm3', add: 'h1', code: 'props', focus: '7', state: 'm2:hot h1:new', run: 'plat sre',
          body: `\`inverseOf\` says two properties are the same link seen from opposite ends. Load \`memberOf\` and queries can use \`hasMember\`.\n\nOther switches include **symmetric** (\`peersWith\` holds in both directions) and **functional** (at most one value).` },
        { title: 'Kinds that cannot overlap', kind: 'Class', drop: 'ana sre plat', add: 'hum sa bot dj b1 b2', code: 'props', focus: '8,12', state: 'dj:hot b1:new b2:new bot:found',
          tags: [['bot', 'contradiction', { dy: 72, tone: 'bad' }]],
          body: `OWL assumes that classes may overlap unless you say otherwise. **Disjoint** says they share no members.\n\nNow a contradiction can be detected. Fix it quickly: under standard OWL semantics anything follows from an inconsistent ontology, so one bad record can make every answer meaningless.` },
        { title: 'Define a class by a condition', kind: 'Prefer', drop: 'hum sa bot', add: 'ana role adm priv hr ra ip cond', code: 'def', focus: '2-5,9', state: 'cond:row0 hr:hot ra:hot ip:new priv:found',
          body: `A **restriction** is a class described by a property: everything with some \`hasRole\` link to an \`AdminRole\`.\n\n\`equivalentClass\` makes that a full definition. Whoever meets the condition is in the class. Ana gets the type without anyone maintaining a list.` },
        { title: 'Avoid: half a definition', kind: 'Avoid', drop: 'ip', code: 'prim', focus: '2,7', state: 'priv:out hr:hot ra:hot cond:row0 ana:active',
          tags: [['ana', 'never classified', { dy: 72, tone: 'bad' }]],
          body: `Swap in \`subClassOf\` and the arrow points one way. Privileged identities have an admin role, but having an admin role does **not** make you privileged.\n\nNothing fails. Your access review just comes back empty, which looks like good news.` },
        { title: 'Avoid: a rule that is not true', kind: 'Avoid', drop: 'ana role adm priv cond', add: 'prod build vend t1 t2 t3', code: 'trust', focus: '3,6', state: 't1:hot t2:hot t3:new vend:found', run: 'prod build vend',
          tags: [['vend', 'trusted by prod?', { dy: 72, tone: 'bad' }]],
          body: `Production trusts the build account. The build account trusts a vendor. A transitive \`trusts\` concludes that production trusts the vendor.\n\nAn IAM trust policy grants no such thing. The vendor may still reach production by chaining roles, but that is a path to query, with conditions at each step. An axiom applies to every present and future fact, so look for a counterexample first.` },
        { title: 'Add axioms that earn a place', kind: 'Rule of thumb', drop: 't3', code: 'props', state: 'prod:active build:active vend:active t1:hot t2:hot',
          tags: [['build', 'no shortcut edge', { dy: -62, tone: 'good' }]],
          body: `Each axiom should either answer a question you have or catch a mistake you fear. If it does neither, leave it out.\n\nRun a reasoner in CI and review the **new** inferred facts as you would review a policy diff.`,
          facts: { title: 'What the axiom gives you', rows: [['Transitive, inverse', 'new edges', 'infer'], ['equivalentClass', 'new types', 'classify', true], ['disjointWith', 'contradictions', 'detect'], ['functional', 'merged identities', 'careful']] } },
      ],
      quiz: { q: 'You want every workload that stores card data to be classified as `InScopeForPci` automatically. Which axiom does it?', options: ['InScopeForPci subClassOf (stores some CardData)', 'Range of stores is CardData', 'InScopeForPci disjointWith Workload', 'InScopeForPci equivalentClass (stores some CardData)'], answer: 3, why: 'Only the equivalence works in both directions, so meeting the condition is enough for membership. With subClassOf the class stays empty until someone fills it by hand.' },
      sources: [['OWL 2 Primer', 'https://www.w3.org/TR/owl2-primer/'], ['OOPS! pitfall catalogue (P16, P29)', 'https://oops.linkeddata.es/catalogue.jsp']],
    },

    {
      slug: 'open-world', title: 'The Open World',
      code: {
        sql: { title: 'Closed world', tab: 'SQL', lang: 'sql', src: `
SELECT b.name
FROM bucket b
WHERE NOT EXISTS (
  SELECT 1 FROM encryption e
  WHERE e.bucket_id = b.id )
-- logs` },
        owl: { title: 'Open world', tab: 'OWL', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX d:    <https://id.acme.example/data/>

ex:Bucket rdfs:subClassOf [
  a owl:Restriction ;
  owl:onProperty     ex:encryptedWith ;
  owl:someValuesFrom ex:Key ] .
d:logs a ex:Bucket .   # no key stated: no error` },
        same: { title: 'One or two?', tab: 'Names', lang: 'turtle', src: `
# same prefixes
ex:ownedBy a owl:ObjectProperty ,
             owl:FunctionalProperty .
d:logs ex:ownedBy d:team-red .
d:logs ex:ownedBy d:team-blue .
# concluded: d:team-red owl:sameAs d:team-blue

# add this, and two owners is a contradiction
[] a owl:AllDifferent ;
   owl:distinctMembers ( d:team-red d:team-blue ) .` },
        sparql: { title: 'Not recorded', tab: 'SPARQL', lang: 'sparql', src: `
PREFIX ex: <https://id.acme.example/ont#>
SELECT ?bucket WHERE {
  ?bucket a ex:Bucket .
  FILTER NOT EXISTS {
    ?bucket ex:encryptedWith ?key }
}` },
      },
      scene: {
        inv: node(-190, -100, 'invoices', { badge: 'Bucket' }), logs: node(-190, 90, 'logs', { badge: 'Bucket' }), k1: node(40, -100, 'key-1', { badge: 'Key' }),
        e1: edge('inv', 'k1', 'encryptedWith'),
        res: panel(210, 60, 'NOT EXISTS result', ['logs'], { w: 160 }), unk: panel(210, 60, 'is logs encrypted?', ['yes: not provable', 'no: not provable', 'so: unknown'], { w: 170 }),
        k2: node(40, 90, 'some key'), e2: edge('logs', 'k2', 'encryptedWith', { dash: true }),
        red: node(70, -90, 'team-red'), blue: node(70, 110, 'team-blue'), o1: edge('logs', 'red', 'ownedBy'), o2: edge('logs', 'blue', 'ownedBy'),
        sm: edge('red', 'blue', 'sameAs', { dash: true, arrow: false }), df: edge('red', 'blue', 'different', { arrow: false }),
      },
      steps: [
        { title: 'SQL: no row means no', kind: 'Closed world', add: 'inv logs k1 e1 res', code: 'sql', focus: '3-6', state: 'logs:found res:row0',
          body: `An auditor asks which buckets are not encrypted. There is no encryption row for \`logs\`, so SQL lists it as unencrypted.\n\nThis is the **closed-world assumption**: what the database does not contain is taken to be false. It fits data you own and keep complete.` },
        { title: 'OWL: no fact means unknown', kind: 'Open world', drop: 'res', add: 'unk', code: 'owl', focus: '10', state: 'logs:active unk:row2',
          body: `OWL makes the **open-world assumption**. A missing fact is missing, not false. Another system may know which key \`logs\` uses.\n\nThis suits data merged from many sources, where nobody holds the full picture. It is the wrong default for an audit.` },
        { title: 'A required value is not checked', kind: 'Surprise', drop: 'unk', add: 'k2 e2', code: 'owl', focus: '6-10', state: 'k2:ghost e2:new',
          tags: [['k2', 'some key exists', { dx: 0, dy: 72, tone: 'accent' }]],
          body: `You add an axiom: every bucket is encrypted with some key. It looks like \`NOT NULL\`.\n\nThe reasoner does not complain about \`logs\`. It concludes that a key **exists** and that we do not know which. An unknown key is a fine answer in an open world.` },
        { title: 'Two names can be one thing', kind: 'Avoid', drop: 'inv k1 k2', add: 'red blue o1 o2 sm', move: { logs: [-190, 10] }, code: 'same', focus: '3-6', state: 'o1:hot o2:hot sm:new red:found blue:found',
          tags: [['blue', 'merged', { dy: 74, tone: 'bad' }]],
          body: `You declare that a bucket has at most one owner, expecting a uniqueness check. Two owners arrive.\n\nOWL has **no unique name assumption**: two names may refer to the same thing. So it concludes the two teams are one team, and their facts are pooled.` },
        { title: 'Say that they are different', kind: 'Prefer', drop: 'sm', add: 'df', code: 'same', focus: '8-10', state: 'df:new o1:hot o2:hot logs:found',
          tags: [['logs', 'conflict found', { dy: 72, tone: 'good' }]],
          body: `State that the teams are distinct and the same data becomes a contradiction a reasoner can report.\n\nThis only covers teams you listed. If your aim is to stop bad records, use a SHACL shape instead. It counts names and needs no such list.` },
        { title: 'SPARQL reads what is stored', kind: 'In practice', drop: 'red blue', add: 'inv k1 e1 res', move: { logs: [-190, 90] }, code: 'sparql', focus: '4-5', state: 'logs:found res:row0', run: 'inv k1',
          body: `SPARQL, the RDF query language, does let you test for absence. \`FILTER NOT EXISTS\` returns \`logs\`.\n\nRead the result with care. It means "no key is **recorded**", and that is what your report should say.` },
        { title: 'Choose the world on purpose', kind: 'Rule of thumb', code: 'sparql', state: 'inv:active logs:active k1:active',
          body: `Ask one question of each dataset: if a fact is missing, whose problem is it?\n\nIf your own pipeline should have loaded it, close the world and validate. If the data comes from others, keep it open and treat gaps as gaps.`,
          facts: { title: 'Missing fact means', rows: [['SQL', 'NOT EXISTS', 'false'], ['OWL reasoner', 'axioms', 'unknown', true], ['SPARQL', 'NOT EXISTS', 'not stored'], ['SHACL', 'minCount', 'violation']] },
          note: ['With LLM agents', 'Pass "not recorded" to the model as those words. An empty result is easily read as "no".'] },
      ],
      quiz: { q: 'An OWL axiom says every Employee has some manager. You load 500 employees with no manager and run a reasoner. What do you see?', options: ['500 errors, one per employee', 'The employees lose their type', 'No errors, managers are assumed to exist', 'The load is rolled back'], answer: 2, why: 'In an open world the managers exist but are unnamed. To find the 500 gaps, use a SHACL minCount or a NOT EXISTS query.' },
      sources: [['OWL 2 Primer: OWL is not a database framework', 'https://www.w3.org/TR/owl2-primer/'], ['Neo4j: why OWL will not reject a write', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/'], ['SPARQL 1.1: negation', 'https://www.w3.org/TR/sparql11-query/#negation']],
    },

    {
      slug: 'shacl-shapes', title: 'SHACL Shapes',
      code: {
        data: { title: 'Input', tab: 'Data', lang: 'turtle', src: `
PREFIX ex:  <https://id.acme.example/ont#>
PREFIX d:   <https://id.acme.example/data/>

d:billing a ex:Service ;
  ex:tier 1 ;
  ex:ownedBy d:payments .
d:payments a ex:Team .

d:search a ex:Service ;
  ex:tier "high" .` },
        shape: { title: 'Shape', tab: 'Shape', lang: 'turtle', tone: 'good', src: `
PREFIX sh:  <http://www.w3.org/ns/shacl#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
PREFIX ex:  <https://id.acme.example/ont#>

ex:ServiceShape a sh:NodeShape ;
  sh:targetClass ex:Service ;
  sh:property [ sh:path ex:ownedBy ;
    sh:minCount 1 ; sh:maxCount 1 ;
    sh:class ex:Team ] ;
  sh:property [ sh:path ex:tier ;
    sh:datatype xsd:integer ;
    sh:minInclusive 1 ; sh:maxInclusive 3 ] .` },
        report: { title: 'Result', tab: 'Report', lang: 'turtle', src: `
PREFIX sh: <http://www.w3.org/ns/shacl#>
PREFIX ex: <https://id.acme.example/ont#>
PREFIX d:  <https://id.acme.example/data/>

[] a sh:ValidationReport ;
  sh:conforms false ;
  sh:result [ a sh:ValidationResult ;
    sh:focusNode    d:search ;
    sh:resultPath   ex:ownedBy ;
    sh:resultSeverity sh:Violation ;
    sh:sourceConstraintComponent
      sh:MinCountConstraintComponent ] .` },
        miss: { title: 'No-op', tab: 'Silent', lang: 'turtle', tone: 'bad', src: `
# same prefixes, subclass link is missing
d:ledger a ex:Api ;
  ex:tier "high" .

# in the data graph, add:
# ex:Api rdfs:subClassOf ex:Service .` },
      },
      scene: {
        bill: node(-250, -90, 'billing', { badge: 'Service' }), pay: node(-40, -140, 'payments', { badge: 'Team' }), srch: node(-250, 90, 'search', { badge: 'Service' }),
        o: edge('bill', 'pay', 'ownedBy'), t1: panel(-90, -26, 'billing', ['tier 1'], { w: 100 }), t2: panel(-90, 110, 'search', ['tier "high"', 'no owner'], { w: 110 }),
        shape: panel(190, -60, 'ServiceShape', ['target: every Service', 'ownedBy: exactly 1 Team', 'tier: integer, 1 to 3'], { w: 200 }),
        f1: edge('shape', 'bill', 'checks', { dash: true, at: 0.4 }), f2: edge('shape', 'srch', 'checks', { dash: true, at: 0.3 }),
        rep: panel(190, 120, 'Report: conforms false', ['search: ownedBy minCount', 'search: tier datatype', 'search: tier min, max'], { w: 210 }),
        ext: node(-270, 0, 'Extractor'), gate: node(-60, 0, 'SHACL'), graph: node(190, -90, 'Graph'), quar: node(190, 110, 'Quarantine'),
        g1: edge('ext', 'gate', 'facts'), g2: edge('gate', 'graph', 'conforms'), g3: edge('gate', 'quar', 'violations'),
        led: node(-200, 100, 'ledger', { badge: 'Api' }), nofo: panel(150, 120, 'Report: conforms true', ['focus nodes: 0'], { w: 190 }),
        rep2: panel(150, 120, 'Report: conforms false', ['focus nodes: 1', 'ledger: ownedBy minCount'], { w: 210 }), f3: edge('shape', 'led', 'checks', { dash: true }),
      },
      steps: [
        { title: 'Two records, one is broken', kind: 'Problem', add: 'bill pay srch o t1 t2', code: 'data', focus: '9-10', state: 'srch:found t2:row0:row1',
          body: `An LLM reads design documents and emits facts about services. \`search\` arrives with no owner and a tier of "high".\n\nAn OWL reasoner accepts the missing owner, because missing only means unknown. You need something that says **no**.` },
        { title: 'A shape picks its targets', kind: 'Concept', drop: 'pay t1 t2', add: 'shape f1 f2', code: 'shape', focus: '5-6', state: 'f1:new f2:new shape:row0 bill:active srch:active',
          body: `SHACL is the W3C language for validating RDF data. A **shape** is a set of conditions plus a target.\n\nHere the target is every \`Service\`. The nodes it selects are called **focus nodes**. SHACL looks at the data as given, so a missing value counts as missing.` },
        { title: 'Conditions on each property', kind: 'Prefer', add: 't1 t2', code: 'shape', focus: '7-12', state: 'shape:row1:row2 t1:row0 t2:row0:row1 srch:found',
          body: `Each property shape names a path and its limits: how many values, which class, which datatype, which range.\n\nCompare this with OWL. There, "at most one owner" could merge two teams. Here it is counted, and a second owner is a violation.` },
        { title: 'The result is a report', kind: 'Output', drop: 't1 t2 f1', add: 'rep', code: 'report', focus: '6-12', state: 'rep:row0:row1:row2 srch:found f2:hot bill:out',
          body: `Validation returns a report, and the report is RDF too. Each result names the node, the property and the constraint that failed.\n\nThat makes it usable by programs. You can send it to the owner, or back to the LLM as a precise request to try again.` },
        { title: 'A report stops nothing by itself', kind: 'Architecture', drop: 'bill srch shape rep', add: 'ext gate graph quar g1 g2 g3', code: 'report', focus: '6', state: 'gate:found g3:hot quar:active', run: 'ext gate quar',
          body: `The standard defines validation. It does not say when to run it. Some triplestores can validate inside the transaction. Otherwise you place the check yourself.\n\nPut it between the extractor and the graph, and send failures to a queue somebody owns.` },
        { title: 'Avoid: a check that checks nothing', kind: 'Avoid', drop: 'ext gate graph quar', add: 'led shape nofo', move: { shape: [150, -60] }, code: 'miss', focus: '2-3,6', state: 'led:found shape:row0 nofo:row0',
          tags: [['nofo', 'green, and wrong', { dy: 86, tone: 'bad' }]],
          body: `\`ledger\` is an \`Api\`. The shape targets \`Service\`, and the triple that says every \`Api\` is a \`Service\` is not in the data graph. SHACL finds no focus nodes.\n\nZero nodes, zero violations, so \`conforms true\`. A typo in the target class does the same.` },
        { title: 'Prefer: count what you checked', kind: 'Prefer', drop: 'nofo', add: 'f3 rep2', code: 'miss', focus: '6', state: 'f3:new led:found rep2:row0:row1',
          body: `Load the class hierarchy with the data, fail the build when a shape has no focus nodes, and keep one bad record per shape as a test.\n\nThe shapes above use the 2017 Recommendation. SHACL 1.2 Core is still a W3C Working Draft, dated 17 December 2026.`,
          facts: { title: 'Which tool says what', rows: [['RDFS, OWL', 'what else is true?', 'infer'], ['SHACL', 'is this acceptable?', 'validate', true], ['sh:Warning', 'softer severity', 'report']], note: 'Any result makes conforms false, including a warning, in the 2017 version.' } },
      ],
      quiz: { q: 'Your nightly SHACL job has reported `conforms true` for months, yet users find services without owners. What do you check first?', options: ['Whether the shape selects any focus nodes', 'Whether the reasoner is an OWL 2 EL one', 'Whether the report uses the right prefix', 'Whether owners are declared as disjoint'], answer: 0, why: 'A shape that targets nothing always conforms. A wrong class name or a missing subclass triple is the usual cause, so log the focus node count.' },
      sources: [['SHACL (W3C Recommendation, 2017)', 'https://www.w3.org/TR/shacl/'], ['SHACL 1.2 Core (Working Draft)', 'https://www.w3.org/TR/shacl12-core/'], ['Neo4j: a report is not a transactional gate', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/']],
    },

    {
      slug: 'owl-profiles', title: 'OWL Profiles',
      code: {
        el: { title: 'Large hierarchies', tab: 'EL', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.acme.example/ont#>

ex:PumpFault owl:equivalentClass [
  owl:intersectionOf ( ex:Fault
    [ a owl:Restriction ;
      owl:onProperty     ex:locatedIn ;
      owl:someValuesFrom ex:Pump ] ) ;
  a owl:Class ] .` },
        ql: { title: 'Rewrite to SQL', tab: 'QL', lang: 'sql', src: `
-- ontology:  Pump  subClassOf Asset
--            Valve subClassOf Asset
-- question:  all assets

SELECT id FROM pump
UNION
SELECT id FROM valve` },
        rl: { title: 'Rules on triples', tab: 'RL', lang: 'text', src: `
if   P is transitive
     x P y   and   y P z
then x P z

repeat until no new triples appear` },
        mix: { title: 'One axiom extra', tab: 'Mixed', lang: 'turtle', tone: 'bad', src: `
# same prefixes as EL
ex:locatedIn a owl:ObjectProperty ;
  owl:inverseOf ex:contains .

# inverse properties are not in OWL 2 EL
# transitive properties are not in OWL 2 QL` },
      },
      scene: {
        full: slab(0, 20, 'OWL 2 DL: everything', { a: 400, b: 260 }),
        el: node(-150, 0, 'EL'), ql: node(0, -60, 'QL'), rl: node(150, 0, 'RL'),
        root: node(0, -150, 'Fault', { badge: 'class' }), c1: node(-170, -50, 'PumpFault'), c2: node(170, -50, 'ValveFault'), g1: node(-260, 80, 'SealLeak'), g2: node(-80, 80, 'Cavitation'), g3: node(170, 90, 'StuckOpen'),
        r1: edge('c1', 'root', 'subClassOf', { dash: true }), r2: edge('c2', 'root', 'subClassOf', { dash: true }), r3: edge('g1', 'c1'), r4: edge('g2', 'c1'), r5: edge('g3', 'c2'),
        q: node(-250, -70, 'SPARQL'), rw: node(-60, 0, 'Rewriter'), ont: node(-60, -150, 'Ontology'), dbs: node(150, 80, 'SQL database'),
        q1: edge('q', 'rw', 'all assets'), q2: edge('ont', 'rw', 'axioms'), q3: edge('rw', 'dbs', 'UNION'),
        x: node(-230, 90, 'seal-4'), y: node(-20, 0, 'pump-2'), z: node(190, -90, 'plant-A'),
        p1: edge('x', 'y', 'partOf'), p2: edge('y', 'z', 'partOf'), p3: edge('x', 'z', 'partOf', { dash: true, bend: 75 }),
        inv: edge('root', 'c1', 'inverseOf', { bend: 45 }), eng: node(-190, 60, 'EL reasoner'), ax: panel(130, -40, 'your ontology', ['PumpFault = Fault and ...', 'SealLeak subClassOf ...', 'locatedIn inverseOf ...'], { w: 200 }), rd: edge('ax', 'eng', 'reads'),
      },
      steps: [
        { title: 'Full OWL is expensive', kind: 'Problem', add: 'full', code: 'el', focus: '5-10', state: 'full:active',
          tags: [['full', 'consistency: N2EXPTIME-complete', { dy: -40, tone: 'bad' }]],
          body: `OWL 2 DL is the full language that can still be decided by an algorithm. Decidable does not mean quick. In the worst case, checking consistency is harder than exponential time.\n\nReal ontologies often behave better than that, but you cannot promise it to an SRE.` },
        { title: 'Three smaller languages', kind: 'Concept', add: 'el ql rl', code: 'el', state: 'el:active ql:active rl:active full:out',
          body: `A **profile** is a restricted version of OWL. You give up some kinds of axiom and get a cost guarantee in return. The W3C defines three: EL, QL and RL.\n\nThey are restricted in different directions. None is simply a smaller copy of another.` },
        { title: 'EL: very large class trees', kind: 'Profile', drop: 'full el ql rl', add: 'root c1 c2 g1 g2 g3 r1 r2 r3 r4 r5', code: 'el', focus: '5-9', state: 'r1:new r2:new root:active c1:found c2:found',
          body: `Use EL when the **ontology itself** is huge. The reasoner places each defined class in the tree, in polynomial time. EL is expressive enough for SNOMED CT, a very large medical terminology.\n\nYou lose inverses, "only" restrictions, negation, cardinality and functional object properties.` },
        { title: 'QL: huge data, left in place', kind: 'Profile', drop: 'root c1 c2 g1 g2 g3', add: 'q rw ont dbs q1 q2 q3', code: 'ql', focus: '5-7', state: 'q1:hot q2:hot q3:hot dbs:found', run: 'q rw dbs',
          body: `Use QL when the **data** is huge and already sits in SQL. Each query is rewritten with the axioms, then the database runs plain SQL. No triples are copied.\n\nThe price is a tightly limited language: no transitive properties, no property chains, no \`sameAs\`.` },
        { title: 'RL: rules over a triple store', kind: 'Profile', drop: 'q rw ont dbs', add: 'x y z p1 p2 p3', code: 'rl', focus: '1-3', state: 'p1:hot p2:hot p3:new', run: 'x y z',
          body: `Use RL when you want useful inference over instance data with a rule engine. It keeps transitivity, inverses and \`sameAs\`.\n\nIt will not invent things. An axiom that says "every pump has some owner" cannot create an unnamed owner in RL, so that form is not allowed.` },
        { title: 'Avoid: drifting out of profile', kind: 'Avoid', drop: 'x y z', add: 'ax eng rd', code: 'mix', focus: '3,5', state: 'ax:row2 eng:found',
          tags: [['eng', 'no guarantee now', { dy: 72, tone: 'bad' }]],
          body: `Someone adds one inverse to an EL ontology. The file is still valid OWL, but it is no longer EL.\n\nThe guarantee is gone, and a reasoner built for EL may not act on that axiom. Missing answers look the same as true negatives. Check the profile in CI.` },
        { title: 'Pick by what is large', kind: 'Rule of thumb', drop: 'ax eng', add: 'full el ql rl', code: 'rl', state: 'rl:found el:active ql:active',
          body: `Ask which part grows: the classes, the rows, or the rules you want applied to them.\n\nFor a new project on a triplestore, start with RDFS plus a few RL features. Confirm in the product documentation exactly which rules your store runs.`,
          facts: { title: 'Which profile?', rows: [['EL', 'many classes', 'classify'], ['QL', 'many rows, in SQL', 'rewrite'], ['RL', 'triples and rules', 'default', true], ['Full DL', 'small, high value', 'offline']] } },
      ],
      quiz: { q: 'Ten billion sensor rows sit in a warehouse. You want queries to respect a small class hierarchy without copying data. Which profile?', options: ['OWL 2 EL', 'OWL 2 QL', 'OWL 2 RL', 'Full OWL 2 DL'], answer: 1, why: 'QL is designed so queries can be rewritten into SQL and answered by the database. EL targets large ontologies, and RL usually works on triples in a store.' },
      sources: [['OWL 2 Profiles', 'https://www.w3.org/TR/owl2-profiles/'], ['OWL 2 Primer', 'https://www.w3.org/TR/owl2-primer/']],
    },

    {
      slug: 'vocabularies-with-skos', title: 'Vocabularies with SKOS',
      code: {
        skos: { title: 'One topic', tab: 'SKOS', lang: 'turtle', tone: 'good', src: `
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX dct:  <http://purl.org/dc/terms/>
PREFIX t:    <https://id.acme.example/topic/>
PREFIX d:    <https://id.acme.example/data/>

t:kubernetes a skos:Concept ;
  skos:prefLabel "Kubernetes"@en ;
  skos:altLabel  "k8s"@en , "kube"@en ;
  skos:broader   t:containers ;
  skos:inScheme  t:platform-topics .
d:runbook-12 dct:subject t:kubernetes .` },
        cls: { title: 'As types', tab: 'Classes', lang: 'turtle', tone: 'bad', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX ex:   <https://id.acme.example/ont#>
PREFIX d:    <https://id.acme.example/data/>

ex:Kubernetes rdfs:subClassOf ex:Container .
d:runbook-12  a ex:Kubernetes .
# concluded: runbook-12 is a Container` },
        query: { title: 'Expand', tab: 'Query', lang: 'sparql', src: `
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX dct:  <http://purl.org/dc/terms/>
PREFIX t:    <https://id.acme.example/topic/>

SELECT ?doc WHERE {
  ?doc dct:subject ?topic .
  ?topic skos:broader* t:compute .
}` },
        map: { title: 'Map', tab: 'Map', lang: 'turtle', src: `
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX t:    <https://id.acme.example/topic/>
PREFIX v:    <https://vendor.example/tags/>

t:kubernetes skos:exactMatch v:k8s .
t:containers skos:closeMatch v:docker .
# owl:sameAs here would merge the records` },
      },
      scene: {
        d1: node(-240, 120, 'runbook-12'), d2: node(40, 175, 'postmortem-3'), d3: node(240, 120, 'design-8'),
        s1: panel(-240, -20, 'tag', ['k8s'], { w: 90 }), s2: panel(0, 10, 'tag', ['Kubernetes'], { w: 110 }), s3: panel(240, -20, 'tag', ['kube cluster'], { w: 110 }),
        k: node(40, 30, 'kubernetes', { badge: 'Concept' }), lab: panel(215, -30, 'labels', ['pref: Kubernetes', 'alt: k8s', 'alt: kube'], { w: 140 }),
        a1: edge('d1', 'k', 'subject'), a2: edge('d2', 'k', 'subject'), a3: edge('d3', 'k', 'subject'),
        cont: node(-125, -80, 'containers'), comp: node(-285, -185, 'compute'), b1: edge('k', 'cont', 'broader'), b2: edge('cont', 'comp', 'broader'),
        kc: node(0, 40, 'Kubernetes', { badge: 'class' }), cc: node(200, -130, 'Container', { badge: 'class' }), sc: edge('kc', 'cc', 'subClassOf'), ty: edge('d1', 'kc', 'a'), wr: edge('d1', 'cc', 'a', { dash: true, bend: -110 }),
        vk: node(210, 90, 'k8s', { badge: 'vendor' }), vd: node(170, -70, 'docker', { badge: 'vendor' }),
        x1: edge('k', 'vk', 'exactMatch'), x2: edge('cont', 'vd', 'closeMatch'),
      },
      steps: [
        { title: 'Free-text tags drift', kind: 'Problem', add: 'd1 d2 d3 s1 s2 s3', code: 'skos', focus: '7-8', state: 's1:row0 s2:row0 s3:row0',
          tags: [['s2', 'one topic, three tags', { dy: -30, tone: 'bad' }]],
          body: `Three documents about the same thing carry three tags. A filter on "Kubernetes" finds one of them.\n\nMore tags make it worse, and so does an LLM that invents its own. You need one identifier for the topic, with all its names attached.` },
        { title: 'One concept, many labels', kind: 'Prefer', drop: 's1 s2 s3', add: 'k lab a1 a2 a3', code: 'skos', focus: '6-8,11', state: 'a1:new a2:new a3:new k:found lab:row0:row1:row2',
          body: `SKOS is the W3C vocabulary for glossaries, taxonomies and thesauri. A topic is a **concept** with an identifier.\n\nIt has one preferred label per language and any number of alternatives. Documents link to the concept, so renaming it touches no document.` },
        { title: 'Broader points upward', kind: 'Concept', drop: 'lab d3', add: 'cont comp b1 b2', code: 'skos', focus: '9', state: 'b1:new b2:new cont:active comp:active',
          body: `\`broader\` arranges concepts into a hierarchy. Read it as "has broader concept", so the arrow runs from the specific topic to the general one.\n\nMany teams load it backwards. Check one pair by hand before you import ten thousand.` },
        { title: 'Expand a search by hierarchy', kind: 'In practice', code: 'query', focus: '6-7', state: 'comp:found b2:hot b1:hot a1:hot a2:hot d1:found d2:found', run: 'comp cont k d1',
          body: `Someone asks about _compute_. No document has that tag, but both sit two levels below it. Expand the topic first, then search.\n\nSKOS does **not** declare \`broader\` transitive, so ask for the whole chain. The \`*\` means zero or more steps.` },
        { title: 'Avoid: topics as classes', kind: 'Avoid', drop: 'k cont comp d2', add: 'kc cc sc ty wr', code: 'cls', focus: '5-7', state: 'wr:new d1:found ty:hot sc:hot',
          tags: [['d1', 'a runbook is a container?', { dy: 72, tone: 'bad' }]],
          body: `If topics become classes, tagging a document means giving it a type. The reasoner then concludes that the runbook **is** a container.\n\nA topic hierarchy says what a text is about. A class hierarchy says what a thing is. Many topic trees also mix parts, places and themes.` },
        { title: 'Map, do not merge', kind: 'Prefer', drop: 'd1 kc cc', add: 'k cont b1 vk vd x1 x2', move: { k: [-120, 100], cont: [-200, -50] }, code: 'map', focus: '5-7', state: 'x1:new x2:new',
          body: `A vendor uses its own tags. Link the two sets with mapping properties: \`exactMatch\` for the same idea, \`closeMatch\` for a near fit.\n\nAvoid \`owl:sameAs\`. It says both are one resource, so each gets the other's labels, dates and notes. \`exactMatch\` also chains, so use it sparingly.` },
        { title: 'Start here, not with OWL', kind: 'Rule of thumb', code: 'skos', state: 'k:found cont:active b1:hot',
          body: `For tagging, search, navigation and RAG query expansion, SKOS is often all you need. Domain experts can maintain it without learning logic.\n\nMove to OWL classes when you need to reason about the things themselves, and let the two link to each other.`,
          facts: { title: 'SKOS or classes?', rows: [['What is this about?', 'documents, tags', 'SKOS', true], ['What is this?', 'servers, orders', 'classes'], ['Same idea elsewhere', 'other vocabularies', 'exactMatch'], ['Same real thing', 'one resource', 'sameAs']] } },
      ],
      quiz: { q: 'You import a list of 4,000 product topics from a wiki to improve retrieval. "Braking" sits under "Trucks". How do you model that link?', options: ['Braking owl:sameAs Trucks', 'Braking rdfs:subClassOf Trucks', 'Braking a Trucks', 'Braking skos:broader Trucks'], answer: 3, why: 'Braking is a narrower topic, not a kind of truck. With subClassOf, anything typed as Braking would be inferred to be a truck.' },
      sources: [['SKOS Primer', 'https://www.w3.org/TR/skos-primer/'], ['SKOS Reference', 'https://www.w3.org/TR/skos-reference/']],
    },
  ],
};
